/* MXP Planos · N40-C (28/12/2026) · LAS NOTAS DEL RISER. Puro: ni la app ni el DOM. Va después de js/riser.js, que le presta lo suyo en RISER_.
 *
 * En el dibujo van números; lo que dice cada uno, en RISER NOTES. CADA DATO VIVE EN UN SOLO SITIO: el del equipo en su símbolo y el del tubo en su línea (`le`). RISER NOTES, la tabla,
 * los números y los letreros GROUPED CONDUITS son VISTAS: se vuelven a escribir de ahí. Un tubo nunca guarda un nombre: guarda a quiénes une.
 *
 *   notaEq(key, le) · notaTubo(le)     el texto de una nota: sus oraciones, una por renglón
 *   lista(T, modo) → [{ k, t, m }]     en qué orden van, y qué dice cada una. k: la clave de su pieza ('t:' y el tubo); m: las de los paneles que comparten su número;
 *                                      .nT: cuántos son de la tabla (los primeros) · .todo: el orden completo, sin juntar · .u: lo común · .dicen: las notas de los tubos que van en la tabla · .exs: los que ya existen
 *   columnas(N, s, m, c)               cómo se reparten en c columnas de ancho m, con letra s
 *   comun(P) → { volts, aic, extra, spd }     lo que dicen casi todos los paneles: va una sola vez, con U.O.N.
 *   ata(T, P)                          al armar el papel: cada tubo se lleva sus letras, su clase y a quiénes une
 *   vistas(V, o)                       volver a escribirlas, de lo que dicen HOY las piezas de la obra */
(function (raiz) {
  'use strict';
  if (!raiz.RISER_ && typeof require !== 'undefined') require('./riser.js');
  var H = raiz.RISER_; if (!H) return;      // (js/riser.js no cargó: la app lo dice)
  var V = H.V, ancho = H.ancho, corta = H.corta, red = H.red, mez = H.mez;

  /* ================================================================== el texto */
  // de qué letras se arma cada nota: cada lista es una oración, con sus letras separadas por comas
  var ORACION = {
    rd_util: [['acom', 'volts'], ['nota']],
    rd_med: [['nom', 't', 'main', 'disc', 'volts'], ['tip'], ['est'], ['rol'], ['ct'], ['falla'], ['spd'], ['ng'], ['nota']],
    rd_ct: [['nom', 't'], ['nota']],
    rd_disc: [['nom', 't', 'donde'], ['est'], ['rol'], ['tip'], ['falla'], ['spd'], ['ng'], ['nota']],
    rd_panel: [['nom', 'main', 'extra', 'volts', 'aic'], ['est'], ['rol'], ['disc'], ['de'], ['falla'], ['spd'], ['trafo'], ['ng'], ['lib'], ['nota']],
    rd_xf: [['nom', 'kva', 'volts'], ['tierra'], ['nota']],
    rd_ats: [['nom', 't', 'donde'], ['rol'], ['falla'], ['spd'], ['ng'], ['nota']],
    rd_gen: [['nom', 'kw'], ['nota']],
    rd_eq: [['nom', 'carga', 'extra'], ['disc'], ['est'], ['nota']],
    rd_tierra: [['gec', 'ele'], ['nota']]
  };
  function punto(t) { t = String(t).replace(/[\s.,]+$/, ''); return t ? t + '.' : ''; }
  // la nota de un equipo. '' si no tiene nada que decir fuera de su nombre
  function notaEq(key, le) {
    var L = (ORACION[key] || []).map(function (g) { return g.map(function (c) { return String(le[c] || '').replace(/\s*\u00b7\s*/g, ', '); }).filter(Boolean); });
    if (key === 'rd_tierra') {      // «GEC: #6 CU TO (2) 5/8" X 10' GROUND RODS»; sin saber los electrodos, dos oraciones
      if (L[0].length > 1 && !/^ELECTRODES:/.test(le.ele)) L[0] = [L[0].join(' TO ')]; else L = L[0].map(function (t) { return [t]; }).concat(L.slice(1));
    } else if (key === 'rd_eq' && L[2].length && !/^BOTH\b/.test(le.est)) L.splice(1, 2, L[2], L[1]);      // (existente el equipo, y no su desconectivo: lo dice antes de nombrarlo)
    if (key !== 'rd_tierra' && key !== 'rd_util' && !L.some(function (g, i) { return g.length > (i || !le.nom ? 0 : 1); })) return '';
    return L.filter(function (g) { return g.length; }).map(function (g) { return punto(g.join(', ')); }).join('\n');
  }
  // la de un tubo: qué es, su breaker y su circuito; después, el hilo y el tubo
  function notaTubo(le) {
    var nada = le.hilo === V && le.tubo === V, a, b, sc = /SERVICE CONDUCTORS$/.test(le.que || '');
    a = [le.bk === '-' ? '' : le.bk === V ? 'BRKR: ' + V : le.bk, !le.ckt || le.ckt === '-' ? '' : le.ckt === V ? 'CKT: ' + V : 'CKT ' + le.ckt].filter(Boolean).join(', ');
    if (sc && nada && !a) return [punto(le.que + ' AND CONDUIT: ' + V), punto(le.nota || '')].filter(Boolean).join('\n');      // («SERVICE CONDUCTORS: CONDUCTORS…» lo decía dos veces)
    b = nada ? 'CONDUCTORS AND CONDUIT: ' + V : [le.hilo === V ? (sc ? '' : 'CONDUCTORS: ') + V : le.hilo === '-' ? '' : le.hilo, le.tubo === V ? 'CONDUIT: ' + V : le.tubo === '-' ? '' : le.tubo].filter(Boolean).join(', ');
    return [punto(le.que + (a || b ? ': ' + (a || b) : '')), a ? punto(b) : '', punto(le.nota || '')].filter(Boolean).join('\n');
  }

  /* la del gutter: él, y lo que lleva cada uno de sus dos niples, que en el dibujo no tienen número. Z: [{ gu: 1, el que entra al ATS (LINE); 2, el que sale (LOAD) · le: las letras del tubo · xf: ya existe ·
     de, a: los nombres de sus puntas, como se leen aquí }…]. El dato vive en cada tubo: aquí solo se lee */
  function notaGut(le, Z) {
    var n = le.nom === 'GUTTER' ? 'GUTTER (WIREWAY)' : le.nom, t = notaEq('rd_eq', mez(le, { nom: n, nota: '' })) || punto(n || ''), S = Z.filter(function (z) { return z.gu === 2; });
    return [t].concat(Z.slice().sort(function (a, b) { return a.gu - b.gu; }).map(function (z) {
      return notaTubo(mez(z.le, { que: z.le.que || (z.xf ? 'EXISTING ' : '') + z.de + ' TO ' + (z.gu === 2 && S.length < 2 ? 'PANEL' : z.a) + (z.gu === 1 ? ' (LINE)' : ' (LOAD)') }));
    }), punto(le.nota || '')).filter(Boolean).join('\n');
  }

  /* ---- los tubos: su clase es lo que se guarda, y su nombre se arma con el que tengan sus dos puntas ---- */
  function claseDe(T, q) {
    return q.de.k === 'util' ? (T.aereo ? 'mast' : 'serv') : q.clase === 'serv' ? 'tramo' : /^(sec|sal|gen)$/.test(q.clase) ? q.clase : T.casa && (q.de.edi || {}).b !== (q.a.edi || {}).b ? 'uf' : q.a.k === 'eq' || q.a.k === 'local' ? 'cir' : 'fdr';
  }
  function deCuantos(n) { return n > 1 ? ' (1 PER UNIT, ' + n + ' TOTAL)' : ''; }
  function queEs(cl, de, a, ex, tip) {
    var t = cl === 'mast' ? 'SERVICE MAST' : cl === 'serv' ? 'SERVICE CONDUCTORS' : /^(tramo|sal|gen)$/.test(cl) ? de + ' TO ' + a : ({ sec: 'TRANSFORMER SECONDARY TO ', uf: 'UNDERGROUND FEEDER TO ', cir: 'CIRCUIT TO ' }[cl] || 'FEEDER TO ') + a;
    return (ex ? 'EXISTING ' : '') + t + deCuantos(tip);
  }
  // las letras que se guardan en un tubo: sus datos, nunca un nombre
  var DATOS_T = ['bk', 'ckt', 'hilo', 'tubo', 'nota'];
  function suyasT(le) { var r = {}; DATOS_T.forEach(function (c) { if (le[c]) r[c] = le[c]; }); return r; }
  // todo lo que dice un tubo, con los nombres de sus puntas
  function leTubo(T, q) { var f = H.filaDe(T, q); return { que: queEs(claseDe(T, q), H.nombreDe(q.de), H.nombreDe(q.a), q.ex, q.tip), de: f.de, a: f.a, bk: f.bk, ckt: f.ckt, hilo: f.hilo, tubo: f.tubo, nota: q.nota || '' }; }

  /* ---- LO QUE SE REPITE en casi todos los paneles va una sola vez, en GENERAL NOTES. P: las letras de cada panel. Solo si lo llevan 4 o más, y más de la mitad, y si TODOS dicen ese dato:
     si a uno le falta, «U.O.N.» afirmaría por él algo que nadie dijo ---- */
  function comun(P) {
    var U = {};
    ['volts', 'aic', 'extra', 'spd'].forEach(function (c) {
      var C = {}, mas = '', todos = true;
      P.forEach(function (le) {
        var t = le[c]; if (!t || c === 'extra' && !/\d+ SPACES/.test(t)) { todos = false; return; }
        if (c === 'extra' && !/^\d+ SPACES$/.test(t)) return; C[t] = (C[t] || 0) + 1; if (!mas || C[t] > C[mas]) mas = t;
      });
      if (todos && mas && C[mas] >= 4 && C[mas] >= P.length * 0.55) U[c] = mas;
    });
    return U;
  }
  function sinComun(le, U) { var r = mez(le, {}), c; for (c in U) if (r[c] === U[c]) delete r[c]; return r; }
  /* lo que GENERAL NOTES dice de esto, si la hoja lleva tabla. nT: cuántas filas tiene; n: hasta qué número llegan las notas; dicen: [[el número de un tubo, su nota]…], que en la tabla no tiene
     casilla (el hilo de control del generador); exs: los números de los tubos que ya existen, que en la tabla tampoco se veía */
  function lineasTabla(U, nT, n, dicen, exs) {
    var u = [U.volts, U.extra, U.aic, U.spd].filter(Boolean);
    return (u.length ? ['PANELS ' + u.join('; ') + ' U.O.N.'] : []).concat(nT && n > nT ? 'NUMBERS 1' + (nT > 1 ? '-' + nT : '') + ': FEEDER SCHEDULE. ' + (nT + 1) + (n > nT + 1 ? '-' + n : '') + ': RISER NOTES.' : [], (dicen || []).filter(function (d) { return d[1]; }).map(function (d) { return 'NO. ' + d[0] + ': ' + punto(d[1]); }), exs && exs.length ? 'EXISTING FEEDER' + (exs.length > 1 ? 'S' : '') + ': NO. ' + H.grupos(exs) + '.' : []);
  }
  var RE_LINEA = /^(PANELS .* U\.O\.N\.|NUMBERS 1(-\d+)?: FEEDER SCHEDULE\..*|NO\. \d+: .*|EXISTING FEEDERS?: NO\. .*)$/;

  /* los paneles que dicen lo mismo comparten número, como las notas numeradas de un plano: tres o más. x.r: su nota sin el nombre; x.m: las claves de los demás */
  function agrupa(L) {
    var G = {}; L.forEach(function (x) { if (x.r) (G[x.r] = G[x.r] || []).push(x); });
    return L.filter(function (x) {
      var g = x.r && G[x.r]; if (!g || g.length < 3) return true; if (g[0] !== x) return false;
      x.m = g.slice(1).map(function (z) { return z.k; }); x.t = x.r.replace(/^#,?\s*/, '(' + g.length + ') PANELS, EACH: '); return true;
    });
  }
  function sinNombre(key, le) { return key === 'rd_panel' ? notaEq(key, mez(le, { nom: '#' })) : ''; }

  /* EL ORDEN: de la acometida hacia adentro. Con notas, cada tubo y después lo que alimenta; la tierra, detrás de su equipo. Con tabla, primero los tubos (la tabla) y después los equipos. Lo que
     él escribió (M.suyo) ya va contado: el acomodo le guarda su sitio */
  function dichoT(mio, nota) { return [mio.que, nota].filter(Boolean).map(punto).join(' '); }      // lo de un tubo que en la tabla no tiene casilla: «Qué es», si él lo cambió, y su nota
  function lista(T, modo) {
    var tb = modo === 'tabla', S = (T.M || {}).suyo || {}, dicen = [], exs = [], TU = [], EQ = [], L = [], ya = {}, X = {}, U, donde = tb ? EQ : L;
    (T.extra || []).forEach(function (n) { X[n.clave] = n; });
    function con(le, k) { return S[k] ? mez(le, S[k]) : le; }
    U = tb ? comun(T.N.filter(function (n) { return n.k === 'panel'; }).map(function (n) { return con(n.le, n.clave); })) : {};
    function pon(k, key, le) { var t; if (ya[k]) return; ya[k] = 1; le = con(le, k); if (tb && key === 'rd_panel') le = sinComun(le, U); t = notaEq(key, le); if (t) donde.push({ k: k, t: t, r: tb ? sinNombre(key, le) : '' }); }
    function deNiples() { return T.orden.filter(function (q) { return q.gut; }).map(function (q) { var k = 't:' + q.id, l = con(leTubo(T, q), k); return { gu: q.a.k === 'ats' ? 1 : 2, le: mez(l, { que: (S[k] || {}).que || '' }), xf: q.ex, de: q.de.k === 'med' ? 'METER' : H.nombreDe(q.de), a: H.nombreDe(q.a) }; }); }
    function ponGut() { var k = 'gut', le = con(X.gut.le, k); if (ya[k]) return; if (T.viejo) { pon(k, X.gut.key, X.gut.le); return; } ya[k] = 1; donde.push({ k: k, t: notaGut(le, deNiples()), r: '' }); }
    function eq(n) { if (ya[n.clave]) return; pon(n.clave, n.key, n.le); if (T.gec.some(function (g) { return g.n === n; })) pon('tierra', 'rd_tierra', T.tierra); }
    if (T.util) eq(T.util);
    T.orden.forEach(function (q) {
      if (q.de.k !== 'util' && q.de.k !== 'gen' && !q.de.padre) eq(q.de);      // uno que no dice de dónde viene: él, y después lo que cuelga de él
      var le = q.n && con(leTubo(T, q), 't:' + q.id); if (le) (tb ? TU : L).push({ k: 't:' + q.id, t: notaTubo(le) }); if (le && tb) { dicen.push([TU.length, dichoT(S['t:' + q.id] || {}, le.nota)]); if (q.ex && !(S['t:' + q.id] || {}).que) exs.push(TU.length); }
      if (X.gut && q.a.k === 'ats' && q.a.serv) ponGut();      // el gutter, detrás del primer tubo que entra en él
      eq(q.a.k === 'local' ? q.a.hijos[0] : q.a);
    });
    T.N.forEach(function (n) { if (n.k !== 'local') eq(n); });      // los que no dicen de dónde vienen
    (T.extra || []).forEach(function (n) { if (n.clave === 'gut') ponGut(); else if (!/^spd:/.test(n.clave)) pon(n.clave, n.key, n.le); });      // la caja de la compañía, y la tierra de cada edificio aparte. (El SPD no: lo suyo lo dice la nota de su equipo)
    var todo = TU.concat(L, EQ).map(function (x) { return x.k; }); if (tb) EQ = agrupa(EQ);
    L = TU.concat(L, EQ); L.nT = TU.length; L.todo = todo; L.u = U; L.dicen = dicen; L.exs = exs; return L;
  }

  /* ================================================================== cómo se reparten en la hoja */
  // lo que no se separa: el calibre de su AL o su CU, los juegos de su hilo, «1Ø, 3W», los amperes de su clase, el tubo de su medida
  var JUNTOS = [[/(\dV), (?=\d\u00d8)/g, '$1,\u00a0'], [/(\d\u00d8), (\d\s?W\b)/g, '$1,\u00a0$2'], [/\b(\d+) (SETS?:?) (?=\(?\d)/g, '$1\u00a0$2\u00a0'], [/(#\d+(?:\/0)?) (AL|CU|G)\b/g, '$1\u00a0$2'], [/(#?\d+) (KCMIL|MCM)(?: (AL|CU)\b)?/g, function (x) { return x.replace(/ /g, '\u00a0'); }], [/\u00a0(AL|CU) G\b/g, '\u00a0$1\u00a0G'], [/\+ #/g, '+\u00a0#'],
    [/(\d+A(?:\/\dP)?) (MCB|MLO|FUSED|NF|MAIN)\b/g, '$1\u00a0$2'], [/(AIC: [\d.,]+) (kA)/g, function (x) { return x.replace(/ /g, '\u00a0'); }], [/(\d") (PVC SCH \d+|PVC|EMT|RMC|IMC|ENT|LFMC|FMC)\b/g, function (x) { return x.replace(/ /g, '\u00a0'); }], [/: \(VERIFY\)/g, ':\u00a0(VERIFY)']];
  /* una oración más larga que el renglón se parte en una coma; si un pedazo solo no cabe, después de los dos puntos («SERVICE CONDUCTORS:» y abajo «2 SETS: 3#4/0 AL, …»); y si no, en un espacio. Así no queda
     «AIC: 10» arriba y «kA» abajo, ni «3#4/0» sin su «AL» */
  function enComas(o, s, m) {
    var i, r; JUNTOS.forEach(function (j) { o = o.replace(j[0], j[1]); }); r = enComas0(o, s, m); for (i = 0; i < r.length; i++) r[i] = r[i].replace(/\u00a0/g, ' '); return r;
  }
  function enComas0(o, s, m) {
    var P = o.split(', '), R = [], l = '';
    P.forEach(function (p, i) {
      if (i < P.length - 1) p += ','; if (l && ancho(l + ' ' + p, s) <= m) { l += ' ' + p; return; }
      if (l) R.push(l); if (ancho(p, s) <= m) { l = p; return; }
      var j = p.indexOf(': ') + 1, Q; if (j > 0 && ancho(p.slice(0, j), s) <= m) { R.push(p.slice(0, j)); Q = enComas0(p.slice(j + 1), s, m); } else Q = corta(p, s, m).slice(); l = Q.pop(); R = R.concat(Q);
    });
    if (l) R.push(l); return R;
  }
  // las oraciones van seguidas mientras quepan enteras; si no, la que sigue baja de renglón
  function renglones(t, s, m) {
    var R = [], l = '';
    String(t).split('\n').forEach(function (o) { var P; if (l && ancho(l + ' ' + o, s) <= m) { l += ' ' + o; return; } if (l) R.push(l); P = enComas(o, s, m); l = P.pop() || ''; R = R.concat(P); });
    if (l) R.push(l); return R;
  }
  // las medidas, con letra s: r, el círculo · x0, dónde empiezan las letras · ren, el renglón · aire entre notas · tit, el título
  function med(s) { return { r: red(s * 0.86), x0: red(s * 0.86 * 2 + s * 0.75), ren: s * 1.24, aire: s * 0.62, tit: s * 1.32 }; }
  function altoNota(n, s) { var g = med(s); return Math.max(n * g.ren, 2 * g.r - 0.4) + g.aire; }
  /* c columnas parejas: cada una se llena hasta el alto menor con que caben todas. N: los textos. → { H: el alto, con su título · col: [[desde, hasta]…] · R: los renglones de cada nota · h: su alto } */
  function columnas(N, s, m, c) {
    c = Math.max(1, Math.min(5, Math.round(c) || 1));
    var g = med(s), R = N.map(function (t) { return renglones(t, s, Math.max(40, m - g.x0)); }), h = R.map(function (r) { return altoNota(r.length, s); }), tot = h.reduce(function (a, b) { return a + b; }, 0), alto = Math.max(tot / c, Math.max.apply(null, [0].concat(h))), col, i, y, a, v;
    for (v = 0; v < 4000; v++, alto += 1.5) {
      col = []; a = 0; y = 0; for (i = 0; i < h.length; i++) { if (y && y + h[i] > alto + 0.01) { col.push([a, i]); a = i; y = 0; } y += h[i]; }
      col.push([a, h.length]); if (col.length <= c) break;
    }
    return { H: g.tit * 1.17 + s * 0.9 + alto - g.aire, col: col, R: R, h: h };
  }

  /* ================================================================== LAS VISTAS */
  /* al armar el papel: el primer pedazo de cada tubo lleva sus letras y, en su receta, qué clase es (`cl`), a quiénes une (`va`) y, si toca, cuál de los dos del gutter es (`gu`), cuántos iguales (`tip`), que es existente (`xf`) y en qué
     nivel está a quien alimenta (`nv`). (`de` y `a` son las puntas de ESE pedazo: el del gutter llega al gutter) */
  function ata(T, P) {
    var Q = {}; T.orden.forEach(function (q) { if (H.dato(q)) Q['t:' + q.id] = q; });
    P.forEach(function (p) {
      var q = p.c === 'areas' && Q[p.k], a; if (!q) return; a = q.a.k === 'local' ? q.a.hijos[0] : q.a; p.le = suyasT(leTubo(T, q)); p.rd = mez(p.rd, { va: [q.de.clave, a.clave], cl: claseDe(T, q) });
      if (q.gut) p.rd.gu = q.a.k === 'ats' ? 1 : 2; if (q.tip > 1) p.rd.tip = q.tip; if (q.ex) p.rd.xf = 1; if (T.pisos.length > 1) p.rd.nv = a.piso === H.AZOTEA ? 'ROOF' : 'LVL ' + a.piso;
    });
  }
  function claveNum(k) { return /^t:/.test(k) ? 'b:' + k.slice(2) : 'n:' + k; }      // la pieza que lleva el número de k
  // un Planos de antes les quita `gu` a los niples del gutter: los que no tienen su número son esos. Se les devuelve al abrir la obra (saneaOne) y al volver a escribir las notas. Los de un riser hecho allá sí llevan número: ni se tocan
  function niples(V9) {
    var I = {}; V9.forEach(function (v) { I[v.e.one.k] = 1; });
    V9.forEach(function (v) { var d = v.e.rd || {}, k = v.e.one.k; if (v.c === 'areas' && d.t === 'tubo' && !d.gu && d.a === 'gut' && Array.isArray(d.va) && v.e.le && !I[claveNum(k)]) { if (/^a:/.test(d.va[1])) d.gu = 1; else if (/^a:/.test(d.va[0])) d.gu = 2; } });
  }
  /* VOLVER A ESCRIBIRLAS. V: las piezas de la obra ([{ c, e }]) · o: { f: el orden completo del último acomodo (lista.todo), alto: hasta dónde llega el papel, en unidades del dibujo }. No mueve nada.
     → { corridos: cambió algún número · pasa: cuánto se sale por abajo · saca: [los GROUPED CONDUITS que se quedaron sin tubos] } */
  function vistas(V9, o) {
    var I = {}, out = { corridos: false, pasa: 0, saca: [] }, rn, tb, no, F, TU, EQ, L, U = {}, num = {};
    H.rayas(V9); V9.forEach(function (v) { I[v.e.one.k] = v.e; }); rn = I.rnotas;
    niples(V9);
    tb = I.tabla; no = I.notas; if (!rn && !tb) return out;
    F = (o && o.f || []).filter(function (k) { return I[k] && I[claveNum(k)]; });      // solo los que siguen en el dibujo, con su número
    function letras(k) { return mez((I[k] || {}).le || {}, {}); }
    function nomDe(k) {      // como nombreDe, con el nombre que tiene hoy
      var t; if (k === 'util') return 'UTILITY'; t = letras(k).nom || ''; if (!/^d:/.test(k)) return t; t = t.replace(/DISCONNECT$/, 'DISC.');
      return t + (I['p:' + k.slice(2)] && V9.filter(function (v) { return /^d:/.test(v.e.one.k); }).length > 1 ? ', ' + nomDe('p:' + k.slice(2)) : '');
    }
    function deTubo(k) {      // las letras de un tubo con los nombres de hoy; si él escribió otra cosa en «Qué es», «De» o «A», manda la suya
      var le = letras(k), rd = I[k].rd || {}, va = rd.va || ['', ''], de = nomDe(va[0]), a = nomDe(va[1]), key = (I[va[1]] || {}).key, otro;
      otro = !!rd.nv && V9.some(function (v) { var r = v.e.rd || {}; return v.c === 'areas' && r.va && r.va[1] !== va[1] && r.nv && r.nv !== rd.nv && (I[r.va[1]] || {}).key === key && nomDe(r.va[1]) === a; });      // dos que se llaman igual, en otro piso
      if (!le.que) le.que = queEs(rd.cl, de, a, rd.xf, rd.tip); if (!le.de) le.de = de; if (!le.a) le.a = a + (otro ? ', ' + rd.nv : '') + deCuantos(rd.tip); return le;
    }
    if (tb) U = comun(V9.filter(function (v) { return v.e.key === 'rd_panel'; }).map(function (v) { return v.e.le || {}; }));
    function deEquipo(k) {
      var key = I[k].key, le = letras(k), G9; if (tb && key === 'rd_panel') le = sinComun(le, U);
      if (k === 'gut') { G9 = V9.filter(function (v) { return v.c === 'areas' && (v.e.rd || {}).gu && v.e.le && v.e.rd.va; }); if (G9.length) return { k: k, t: notaGut(le, G9.map(function (v) { var d = v.e.rd, m = I[d.va[0]]; return { gu: d.gu, le: letras(v.e.one.k), xf: d.xf, de: m && m.key === 'rd_med' ? 'METER' : nomDe(d.va[0]), a: nomDe(d.va[1]) }; })), r: '' }; }
      return { k: k, t: notaEq(key, le) || punto(le.nom || '') || '-', r: tb ? sinNombre(key, le) : '' };      // (si él le vació todo, queda su nombre: su número sigue en el dibujo)
    }
    TU = F.filter(function (k) { return /^t:/.test(k); }); EQ = F.filter(function (k) { return !/^t:/.test(k); }).map(deEquipo);
    if (tb) { EQ = agrupa(EQ); L = TU.map(function (k) { return { k: k }; }).concat(EQ); }
    else L = F.map(function (k) { return /^t:/.test(k) ? { k: k, t: notaTubo(deTubo(k)) } : EQ.filter(function (x) { return x.k === k; })[0]; });
    L.forEach(function (x, i) { [x.k].concat(x.m || []).forEach(function (k) { num[k] = String(i + 1); }); });
    /* los números */
    Object.keys(num).forEach(function (k) {
      ['', ':2'].forEach(function (j) { var e = I[claveNum(k) + j]; if (!e || j && !/^t:/.test(k)) return; if ((e.le || {}).n !== num[k]) out.corridos = true; e.le = { n: num[k] }; e.one = mez(e.one, { a: { n: num[k] } }); });
    });
    // lo que escribe la app va también en one.a: no cuenta como «lo cambió él». El título, si él lo cambió, se queda
    function escribe(e, le, rd) { var t = (e.le || {}).tit, t0 = (e.one.a || {}).tit, a = mez(t0 == null ? {} : { tit: t0 }, le); le = mez(t == null ? {} : { tit: t }, le); e.le = le; e.rd = mez(e.rd, rd); e.one = mez(e.one, { a: a }); }
    if (rn) {
      var N = tb ? EQ : L, le = {}; N.forEach(function (x) { le[x.k] = x.t; });
      escribe(rn, le, { f: N.map(function (x) { return [x.k].concat(x.m || []).join('|'); }), n: tb ? TU.length + 1 : 1 }); if (tb) rn.rd.u = U;
    }
    if (tb) { le = {}; TU.forEach(function (k) { var q = deTubo(k); H.COLS.forEach(function (c) { var t = c[0] === 'no' ? num[k] : q[c[0]] || ''; if (t) le[k + '.' + c[0]] = t; }); }); escribe(tb, le, { f: TU }); }
    if (no) { no.le = mez(no.le, { t: deHoy((no.le || {}).t) }); no.one = mez(no.one, { a: mez(no.one.a, { t: deHoy((no.one.a || {}).t) }) }); }
    /* GENERAL NOTES habla solo de lo que queda en el dibujo: sin el generador se va su ruta; sin el corte, la suya; y la de los (VERIFY), cuando no queda ninguno */
    function deHoy(t) {
      var h = { gen: 0, cor: 0, ent: I.util && I.util.rd && !/^poste/.test(I.util.rd.f), ex: 0, mat: 0 }, ver = false, n9, L9 = String(t || '').split('\n');
      V9.forEach(function (v) {
        var e = v.e, k = e.one.k, d = e.rd || {}, le = e.le || {}; if (/^g:/.test(k)) h.gen = h.ent = 1; if (/^cor:/.test(k)) h.cor = 1; if (d.cl === 'uf') h.ent = 1; if (v.c === 'symbols' && d.ex) h.ex = 1;
        if (/^t:/.test(k) && (I[claveNum(k)] || d.gu) && /#/.test(le.hilo || '') && !H.RE_MAT.test(le.hilo)) h.mat = 1; if (!/^([bn]:|(notas|rnotas|tabla|tit)$)/.test(k)) Object.keys(le).forEach(function (c) { if (/\(VERIFY\)/.test(le[c])) ver = true; });
      });
      L9 = L9.filter(function (l) { return !(/^GENERATOR CONDUIT ROUTING:/.test(l) && !h.gen || /^HOUSE WALL SHOWN CUT/.test(l) && !h.cor || /^DASHED CONDUIT = /.test(l) && !h.ent || /^DASHED OUTLINE = /.test(l) && !h.ex || /^CONDUCTOR MATERIAL AND/.test(l) && !h.mat); });
      if (h.ex && L9[0] && !L9.some(function (l) { return /^DASHED OUTLINE = /.test(l); })) {      // (él escribió «Existente» en algo, y nada más lo era: las rayas se explican)
        n9 = 0; L9.forEach(function (l, i) { if (/^(DIAGRAM IS|ITEMS MARKED|EXISTING .* REMOVED\.$|PANELS |NUMBERS |NO\. |EXISTING FEEDER|OUTDOOR ENCLOSURES|DASHED CONDUIT|HOUSE WALL)/.test(l)) n9 = i + 1; }); L9.splice(n9, 0, 'DASHED OUTLINE = EXISTING EQUIPMENT TO REMAIN.');
      }
      L9.forEach(function (l) { if (/\(VERIFY\)/.test(l) && !/^ITEMS MARKED/.test(l)) ver = true; }); if (!ver) return L9.filter(function (l) { return !/^ITEMS MARKED/.test(l); }).join('\n');
      if (L9[0] && !L9.some(function (l) { return /^ITEMS MARKED/.test(l); })) L9.splice(1, 0, 'ITEMS MARKED ' + V + ' TO BE CONFIRMED BEFORE INSTALLATION.'); return L9.join('\n');
    }
    if (no && tb) {
      var dicen = TU.map(function (k) { return [num[k], dichoT(letras(k), letras(k).nota)]; }), exs = TU.filter(function (k) { return (I[k].rd || {}).xf && !letras(k).que; }).map(function (k) { return +num[k]; });
      var pone = function (t) {      // las líneas de la tabla, en su sitio: donde estaban o, si no, delante de la primera que habla del dibujo
        var A = String(t || '').split('\n'), i = 0, B = A.filter(function (l) { return !RE_LINEA.test(l); }); while (i < A.length && !RE_LINEA.test(A[i])) i++;
        if (i === A.length) { i = 0; while (i < B.length && !/^(OUTDOOR ENCLOSURES|HOUSE WALL|DASHED |ALL CONDUCTORS|CONDUCTOR MATERIAL)/.test(B[i])) i++; } B.splice.apply(B, [i, 0].concat(lineasTabla(U, TU.length, L.length, dicen, exs))); return B.join('\n');
      };
      no.le = mez(no.le, { t: pone((no.le || {}).t) }); no.one = mez(no.one, { a: mez(no.one.a, { t: pone((no.one.a || {}).t) }) });
    }
    V9.forEach(function (v) {
      var e = v.e, n; if (!/^rk:/.test(e.one.k) || !Array.isArray(e.one.f)) return;
      n = e.one.f.filter(function (k) { return num[k]; }).map(function (k) { return +num[k]; }).sort(function (a, b) { return a - b; }); if (!n.length) { out.saca.push(e); return; }
      e.text = 'GROUPED CONDUITS: ' + H.grupos(n); e.one = mez(e.one, { a: mez(e.one.a, { t: e.text }) });
    });
    /* ¿cabe hasta el borde del papel? Si no, con más columnas en el mismo ancho */
    if (o && o.alto) {
      var fin = function (e, rd) { return e.y + H.cajaSym(e.key, rd || e.rd, e.le).h * (e.scale || 1); };
      if (rn && fin(rn) > o.alto + 0.5) {
        var W = rn.rd.m * rn.rd.c + rn.rd.g * (rn.rd.c - 1), mejor = rn.rd, c, m, r;
        for (c = 1; c <= 5; c++) { m = Math.min(600, red((W - rn.rd.g * (c - 1)) / c)); if (m < 200) break; r = mez(rn.rd, { c: c, m: m }); if (fin(rn, r) < fin(rn, mejor) - 0.5) mejor = r; } rn.rd = mejor;
      }
      [rn, no, tb].forEach(function (e) { if (e) out.pasa = Math.max(out.pasa, red(fin(e) - o.alto)); }); if (out.pasa < 0.5) out.pasa = 0;
    }
    return out;
  }

  raiz.RISER_N = { ORACION: ORACION, notaEq: notaEq, notaTubo: notaTubo, notaGut: notaGut, claseDe: claseDe, queEs: queEs, leTubo: leTubo, suyasT: suyasT, comun: comun, lineasTabla: lineasTabla, lista: lista,
    renglones: renglones, med: med, altoNota: altoNota, columnas: columnas, ata: ata, niples: niples, vistas: vistas };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.RISER_N;
})(typeof window !== 'undefined' ? window : globalThis);

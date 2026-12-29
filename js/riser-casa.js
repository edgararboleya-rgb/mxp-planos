/* MXP Planos · N40-C (28/12/2026) · LA CASA DEL RISER: una sola, de frente. Puro: ni la app ni el DOM. Va después de js/riser.js y js/riser-notas.js.
 *
 * Lo de afuera va montado en la pared; lo de adentro se ve por un corte en esa misma pared, uno por piso. De izquierda a derecha:
 *
 *   [edificio de este lado] [compañía] [generador, si él lo dijo] [patio] | desconectivos · lo del servicio · CORTE · lo de afuera · desconectivos | [patio] [generador] [edificio del otro lado]
 *
 * Todo se acomoda con la compañía a la izquierda («de este lado», S; el otro es F). Si llega por la derecha, al final se voltea el dibujo entero; las letras y los equipos, no.
 * Puntos de papel; `e` = puntos por pulgada de verdad; y = 0 en el suelo, hacia arriba negativo.
 *
 *   traza(T, G) · compone(R)      lo mismo que traza y compone de js/riser.js, y el mismo R: la búsqueda, el papel, el acomodo congelado y el DXF no se enteran
 *   corteCasa(c, G, piso, vol)    el borde roto de la pared · trazosCorte: ese borde, en los trazos de una pieza
 *   antesCasa · alGutter · trasCasa      al mover: el corte sigue a lo de adentro, y el gutter se estira hasta sus tubos
 *
 * LO QUE NADIE DIJO NO SE DIBUJA: ni gutter, ni caja de la compañía, ni edificio aparte, ni varillas, ni un soporte o una zanja en el patio. */
(function (raiz) {
  'use strict';
  if (!raiz.RISER_ && typeof require !== 'undefined') require('./riser.js');
  if (!raiz.RISER_N && typeof require !== 'undefined') require('./riser-notas.js');
  var H = raiz.RISER_, RN = raiz.RISER_N; if (!H || !RN) return;      // (faltó un archivo: la app lo dice)
  var suelto = H.suelto, red = H.red, r1 = H.r1, toca = H.toca, esV = H.esV, largoDe = H.largoDe, arte = H.arte, mez = H.mez, suma = H.suma, rec = H.rec, AZOTEA = H.AZOTEA;
  var RAYA = 11;      // lo que mide la raya del número a su equipo
  var SPDZ = 11 / 12;      // la cajita del SPD, contra lo demás de la pared del servicio (en la hoja aprobada, 2.2 contra 2.4)
  function plano(P) { return [].concat.apply([], P); }
  function minimo(L) { return Math.min.apply(null, L); }
  function maximo(L) { return Math.max.apply(null, L); }
  function esPatio(n) { return /^patio/.test(n.zz || ''); }

  /* ================================================================== EL CORTE: el borde roto de la pared. DES: cuánto se sale cada punto, en puntos; el patrón se repite y siempre sale igual */
  var DES = [2.2, -3, 1.2, -2.1, 3, -1.2, 2.4, -2.1, 2.7, -0.9, 3.4, -2.4, 0.9, 3, -1.8];
  function borde(x0, y0, x1, y1, piso) {      // piso: por abajo llega al suelo, derecho
    var P = [], k = 0;
    function lado(ax, ay, bx, by) {
      var n = Math.max(4, Math.round((Math.abs(bx - ax) + Math.abs(by - ay)) / 21)), i, t, d;
      for (i = 0; i < n; i++) { t = (i + 0.5) / n; d = DES[k++ % DES.length]; P.push(ay === by ? [ax + (bx - ax) * t, ay + d] : [ax + d, ay + (by - ay) * t]); }
    }
    if (piso) { P.push([x0, y1]); lado(x0, y1, x0, y0); lado(x0, y0, x1, y0); lado(x1, y0, x1, y1); P.push([x1, y1]); } else { lado(x0, y0, x1, y0); lado(x1, y0, x1, y1); lado(x1, y1, x0, y1); lado(x0, y1, x0, y0); }
    return P;
  }
  /* c = [x0, y0, x1, y1] por fuera; G: el grueso de la pared; vol: se va a voltear, y se raya al revés para que quede como los demás. → { f: el borde de afuera, d: el de adentro, ray: el rayado } */
  function corteCasa(c, G, piso, vol) {
    var f = borde(c[0], c[1], c[2], c[3], piso), cx = (c[0] + c[2]) / 2, cy = piso ? c[3] : (c[1] + c[3]) / 2, sx = 1 - 2 * G / (c[2] - c[0]), sy = 1 - (piso ? 1 : 2) * G / (c[3] - c[1]), ray = [], sg = vol ? -1 : 1, k0 = Math.min(sg * c[0], sg * c[2]), k1 = Math.max(sg * c[0], sg * c[2]), d, k, X, i;
    d = f.map(function (p, i) { var o = i % 2 ? 0.7 : -0.7; return [cx + (p[0] - cx) * sx + o, piso && p[1] === c[3] ? c[3] : cy + (p[1] - cy) * sy - o]; });
    function cruza(P, k) {      // dónde corta una raya a 45° a ese borde
      var X = [], n = P.length, i, a, b, u, v;
      for (i = 0; i < n; i++) { a = P[i]; b = P[(i + 1) % n]; u = sg * a[0] + a[1] - k; v = sg * b[0] + b[1] - k; if ((u < 0) !== (v < 0)) X.push(a[0] + (b[0] - a[0]) * u / (u - v)); }
      return X;
    }
    for (k = k0 + c[1] - 8; k < k1 + c[3] + 8; k += 6.4) {
      X = cruza(f, k).concat(cruza(d, k)).sort(function (a, b) { return a - b; });
      for (i = 0; i + 1 < X.length; i += 2) if (X[i + 1] - X[i] > 0.6) ray.push([X[i], k - sg * X[i], X[i + 1], k - sg * X[i + 1]]);
    }
    return { f: f, d: d, ray: ray };
  }
  // la pared en blanco con su borde, el rayado (de 96 en 96 rayitas) y el borde de adentro
  function trazosCorte(k) {
    var Q = [['m', 'c'].concat(plano(k.f))], S = plano(k.ray); while (S.length) Q.push(['f', 's'].concat(S.splice(0, 384)));
    Q.push(['f', 'c'].concat(plano(k.d))); return Q;
  }
  function dentroDe(P, x, y) { var v = false, i, j; for (i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) v = !v; return v; }

  /* ================================================================== DE QUÉ LADO DE LA CASA queda cada cosa de afuera: S, el de la compañía; F, el otro. Manda lo que él contestó (`cara`, 29/12/2026).
     Sin contestar: con la pared del servicio (PS), el equipo del panel de afuera, del lado de ese panel, y el generador, del de la compañía; sin ella, como siempre (también en un riser que se dibujó antes) */
  function ladosDe(T, PS) {
    return function (n) {
      var m = n.k === 'local' ? n.para : n, p = n.padre; if (m.cara) return m.cara; if (n.k === 'gen') return PS ? 'S' : 'F';
      if (!PS && n.k !== 'local' && (n.k !== 'eq' || n.dib.f === 'ev' || n.pega)) return 'F'; while (p && p.k === 'local') p = p.padre; return (!!p && T.fach.indexOf(p) >= 0) === !PS ? 'S' : 'F';
    };
  }
  // y lo que da eso, por clave: lo que va afuera y tiene lado. La ventana pregunta por estos, y con esto se sabe si quedó viejo
  function lados(T, PA) { var f = ladosDe(T, PA && T.gut), o = {}; T.N.forEach(function (n) { if (n.k === 'gen' || n.k === 'eq' && n.zona === 'der' && !n.edi && n.piso !== AZOTEA) o[n.clave] = f(n); }); return o; }

  /* ================================================================== DÓNDE VA CADA COSA.
     Cada equipo lleva: zz, su sitio ('gear', lo del servicio en la pared; 'int', adentro; 'muro', lo demás de la pared; 'patio'; 'techo' y 'locT', su desconectivo; 'edi', 'patioE', 'muroE' y
     'fueE', en un edificio aparte) · x, su centro · t.y0, su piso · base y top, sobre él · cw, su gabinete; di y dd, del centro a cada orilla del dibujo · tp y bt, los tubos de arriba y de abajo ·
     nipI y nipD, el niple de cada lado · blk, su nombre; pos, dónde va · sb, de qué lado va su número · l y r, cuánto pide a cada lado.
     Cada tubo lleva `m`, por dónde va: nip · sup · supP · supB · sub · lat · tec · muE · pila · sot · sube · corte · aereo · gut · pega · bajo (docs/disenos-v38/N40-C.md, 2.4). supB: del panel de un piso de
     arriba a su equipo del patio, bajando por afuera de la pared; pila: del ATS al panel, uno encima del otro en el muro de un edificio aparte; bajo: del panel de afuera, por su fondo, derecho a lo de su lado

     LA PARED DEL SERVICIO CON GUTTER (29/12/2026, la hoja que aprobó Edgar; PS). De la compañía hacia el otro lado:
       compañía · generador | CORTE · la acometida que sube · ATS · 24" · medidor · 2.5" · panel · 2" · módulo | A/C
     todo a UNA escala y con el fondo a la misma altura; el gutter, de 48", a 7" por debajo del panel, del niple del panel a los del ATS. Si algo no cabe, crece lo justo. Los nombres, al lado de su gabinete.
     Un riser que se dibujó antes (sin G.pared) se vuelve a armar como estaba */
  function trazaCasa(T, G) {
    var e = G.e, L = G.L, W = G.W, rb = Math.max(6, L * 0.9), pap = G.pap || 1, N = T.N, E = T.E, serv = T.M.serv || {}, angosto = !!G.angosto, dmin = 2.4, MU = 14, LO = 6, aire = G.aire || 26;
    var PA = G.pared ? 1 : 0, P3 = G.pared >= 3 ? 1 : 0, PS = PA && T.gut ? 1 : 0, cos9 = [], lado9 = ladosDe(T, PS), zP = 1, ew = e, pF = null, qS = E.filter(function (q) { return T.sube && q.de === T.util; })[0];      // zP: el tamaño de todo lo de esa pared, y ew: sus puntos por pulgada; pF: su panel, el más lejos de la compañía; qS: la acometida que sube; P3: con lo del 29/12 (`arbol`); cos9: lo que sale del medidor por su costado, si encima tiene la caja de la compañía
    var GM = Math.max(5, Math.min(9, 3.3 * e)), PW = Math.max(6, Math.min(12, 5 * e)), R = { e: e, L: L, rb: rb, G: G, T: T, PS: PS, mal: 0, por: [], cortes: 0, dudas: 0, cruces: 0, casa: 1, GM: GM, PW: PW, LO: LO };      // GM: el grueso de la pared; PW: el de un muro en corte y el alero
    function mal(t) { R.mal += 100; R.por.push(t); }
    function dw(q) { return q.cable ? 1.05 : Math.min(q.dv || 1e3, Math.max(dmin, (q.d || 0) * e * 0.75)); }      // lo que se ve de ancho un tubo
    function sep(q) { return dw(q) * 0.35 + (PS && q.gut ? 1.3 : 2.4); }
    function anchoT(q) { var s = q.m === 'aereo' ? 1 : q.sets || 1; return s * dw(q) + (s - 1) * sep(q); }      // (la bajada del poste, una sola con su mufa: los juegos los dice su nota)
    function boca9(q) { return anchoT(q) * 1.35 + 1.6; }      // con su conector

    /* LA PALANCA DE UN DESCONECTIVO queda siempre a la derecha, también en un dibujo que al final se voltea: aquí, entonces, a la izquierda (lv). pal: lo que sobresale de su gabinete por el lado s. Un tubo
       que le entra por ese lado va por debajo de ella: bajoPal, lo más alto que puede ir, del suelo, en pulgadas; m, la mitad de lo que mide el tubo (28/12/2026: la palanca le quedaba encima) */
    var lv = serv.lado === 'der' ? -1 : 1;
    function conPal(n, s) { return !!n.esp && !!n.esp.lev && s === lv; }
    function pal(n, s) { return conPal(n, s) ? n.w - n.cw : 0; }
    function bajoPal(n, m) { return n.b + n.art.h * 0.4 - m * 1.35 - 0.6 / e; }

    /* 1. quién va en qué sitio */
    var util = T.util && T.util.dib.f !== 'corte' ? T.util : null, afuera = [], patioS = [], patioF = [], locS = [], locF = [], muroS = [], muroF = [], techoN = [], dentro = {}, edi = [], gS = T.gens.filter(function (n) { return lado9(n) === 'S'; }), gen = T.gens.filter(function (n) { return gS.indexOf(n) < 0; });
    function enFach(n) { return !!n && T.fach.indexOf(n) >= 0; }
    N.forEach(function (n) { if (!n.pega) return; n.zona = n.pega.zona; if (enFach(n.pega) && !enFach(n)) T.fach.splice(T.fach.indexOf(n.pega) + 1, 0, n); });
    N.forEach(function (n) {
      var b, cerca, ev = n.dib.f === 'ev' || n.k === 'local' && n.para.dib.f === 'ev';
      n.lv = lv; n.x = null; n.pisoC = n.piso === AZOTEA ? AZOTEA : Math.min(3, n.piso || 1); n.lejos = n.ord = n.nipE = n.ent = n.top9 = n.mur = 0; n.zz = ''; n.ed = null; if (n === T.util || n.k === 'gen') return;
      if (n.edi) {      // un edificio aparte: lo de adentro (it), lo de su patio (pat) con sus desconectivos en la cara de afuera del muro (loc), y un panel que va afuera (fue), del lado de la casa
        b = edi.filter(function (z) { return z.id === n.edi.b; })[0]; if (!b) edi.push(b = { id: n.edi.b, o: n.edi, it: [], pat: [], loc: [], fue: [] }); n.ed = b;
        if (n.zona !== 'der' || n.pega) { n.zz = 'edi'; b.it.push(n); } else if (ev || n.k !== 'local' && n.k !== 'eq') { n.zz = 'fueE'; b.fue.push(n); } else if (n.k === 'local') { n.zz = 'muroE'; b.loc.push(n); } else { n.zz = 'patioE'; b.pat.push(n); }
        return;
      }
      if (n.piso === AZOTEA) { n.zz = n.k === 'local' ? 'locT' : 'techo'; if (n.k !== 'local') techoN.push(n); return; }
      if (enFach(n)) { n.zz = 'gear'; afuera.push(n); return; }
      if (n.zona === 'der') {      // al lado que él dijo o, sin decirlo, al patio de quien lo alimenta
        cerca = lado9(n) === 'S'; n.zz = 'muro';
        if (n.k === 'eq' && n.dib.f !== 'ev' && !n.pega) { n.zz = 'patio'; (cerca ? patioS : patioF).push(n); } else if (n.k === 'local') (cerca ? locS : locF).push(n); else (cerca ? muroS : muroF).push(n);
        return;
      }
      n.zz = 'int'; (dentro[n.pisoC] = dentro[n.pisoC] || []).push(n);
    });
    /* TODOS LOS DESCONECTIVOS DEL PATIO EN LA PARED, en fila: el del equipo más lejano, el más adentro. El tubo del primero va derecho a él; el de los demás baja al pie de la pared y corre a ras del
       suelo por detrás de los que están delante. Así no se cruzan, y no se dibuja ni un soporte ni una zanja que nadie dijo */
    function enFila(P, D) {
      P.forEach(function (n, i) { n.ord = i; n.lejos = i ? 1 : 0; n.detras = P.slice(0, i); n.nP = P.length; });
      var suyos = P.filter(function (n) { return n.local && D.indexOf(n.local) >= 0; }).map(function (n) { return n.local; }).reverse(); return D.filter(function (l) { return suyos.indexOf(l) < 0; }).concat(suyos);
    }
    locF = enFila(patioF, locF); locS = enFila(patioS, locS).reverse(); patioS.reverse(); edi.forEach(function (b) { b.loc = enFila(b.pat, b.loc); });
    /* lo que va afuera de un edificio aparte, del lado de la casa, va pegado a su muro: el panel, y si lo lleva, el ATS debajo de él (b.mur, de abajo arriba). Lo demás, delante (b.fue). b.tn: el
       panel que recibe el feeder, de donde baja su tierra */
    edi.forEach(function (b) {
      function uno(k) { return b.fue.filter(function (n) { return n.k === k; })[0]; } var p = uno('panel'), a = uno('ats'); b.mur = a && p && p.padre === a ? [a, p] : [p || a || b.fue[0]].filter(Boolean);
      b.fue = b.fue.filter(function (n) { return b.mur.indexOf(n) < 0; }); b.mur.forEach(function (n) { n.mur = b.o.l === 'S' ? 1 : -1; }); b.tn = N.filter(function (n) { return n.ed === b && n.k === 'panel'; })[0] || null; b.lat = 0; b.gs = b.o.l === 'S' ? -1 : 1;
    });
    if (PS) (function () {      // de la compañía hacia el otro lado: el ATS, lo que le llega (el medidor) y los paneles que salen de él
      var a = afuera.filter(function (n) { return n.k === 'ats' && n.serv; })[0], A = [a], p; function suyo(n) { for (; n; n = n.padre) if (n === a) return true; return false; } for (p = a.padre; p && afuera.indexOf(p) >= 0; p = p.padre) A.push(p); afuera = A.concat(afuera.filter(function (n) { return A.indexOf(n) < 0; }));
      /* un segundo panel que sale del medidor, sin pasar por el ATS: afuera, al lado del medidor y antes de los del gutter; adentro, lo más cerca de ellos. Así su tubo no cruza los de los demás */
      if (P3) { afuera = afuera.filter(function (n) { return A.indexOf(n) >= 0 || !suyo(n); }).concat(afuera.filter(function (n) { return A.indexOf(n) < 0 && suyo(n); })); R.suyo = suyo; } pF = afuera.filter(function (n) { return n.k === 'panel'; }).pop();
    })();
    else if (T.gut) afuera = afuera.filter(function (n) { return n.k !== 'ats'; }).concat(afuera.filter(function (n) { return n.k === 'ats'; }));      // el ATS, el último: el tubo del generador y la tierra bajan por fuera del gutter
    function pegados(D) { D.slice().forEach(function (n) { if (!n.pega || D.indexOf(n.pega) < 0) return; D.splice(D.indexOf(n), 1); D.splice(D.indexOf(n.pega) + 1, 0, n); }); return D; }      // el módulo de cargas, al lado de su panel
    Object.keys(dentro).forEach(function (p) { var D = dentro[p]; dentro[p] = pegados(T.DFS.filter(function (n) { return D.indexOf(n) >= 0; }).concat(D.filter(function (n) { return T.DFS.indexOf(n) < 0; }))); });      // en el orden en que cuelgan
    var pisos = Object.keys(dentro).map(Number).sort(), niveles = Math.max(1, pisos.length ? pisos[pisos.length - 1] : 1), ARRIBA = [2, 3].slice(0, niveles - 1), D1 = dentro[1] || [], fila;
    if (PS && dentro[1]) { D1 = D1.slice().reverse(); if (P3) D1 = D1.filter(R.suyo).concat(D1.filter(function (n) { return !R.suyo(n); })); dentro[1] = D1; }      // el corte queda del lado de la compañía: lo primero que cuelga del panel, lo más cerca de él
    pegados(afuera); pegados(muroF); fila = PS ? locS.concat(muroS, D1, afuera, muroF, locF) : locS.concat(muroS, afuera, D1, muroF, locF); fila.forEach(function (n, j) { n.j = j; });

    /* 2. a qué tamaño y a qué altura va cada uno */
    var solo9 = locF.filter(function (n) { return n.padre === pF; })[0];      // el desconectivo que va primero en la pared del lado del panel: a él se llega por debajo
    function porAbajo(q) { return PS && !!pF && q.de === pF && (q.a === solo9 || patioF.indexOf(q.a) >= 0); }
    /* esa pared, como en la hoja aprobada: del tamaño que pida su letra (2.4 pt por pulgada con letra de 8.38), aunque lo demás vaya más chico. Así UTILITY METER cabe en las 24" del ATS y el gutter no se alarga. Y el
       panel, con todo lo que le sale por arriba. Un ATS de más de 200 A es alto: crece hasta 74", que si no la letra se achica */
    if (pF) { zP = Math.max(1, Math.min(1.5, 74 / afuera[0].art0.h, Math.max(L * 0.2864 / e, (E.filter(function (q) { return q.de === pF && !q.gut && !q.a.pega && !q.a.edi && !porAbajo(q); }).length * 4.9 + 3) / (pF.art0.cuerpo.w * e)))); ew = e * zP; }
    function ed9(n) { return PS && n.zz === 'gear' ? ew : e; }
    N.forEach(function (n) {
      var c = n.art0.cuerpo, w = c.w * e, z = 1, nb, ps = PS && n.zz === 'gear' && n.k !== 'lm';
      if (PS && n.zz === 'gear') z = zP; else if (n.k === 'med' || /^metermain/.test(n.dib.f)) z = Math.min(1.5, 34 * pap / w);
      else if (n.k === 'local') z = Math.min(1.4, 13 * pap / w);
      else if (n.k === 'ats' && n.serv && T.gut) z = Math.max(1, Math.min(1.7, (5 * rb + 18) / w));
      else if (n.k === 'panel' || n.k === 'disc') {      // con cuatro tubos o más, lo que pidan
        nb = E.filter(function (q) { return (q.de === n || q.a === n) && !q.a.edi === !q.de.edi; }).length; z = Math.min(1.35, 24 * pap / w); if (nb > 3) z = Math.max(z, Math.min(2.1, (nb * 4.9 + 3) / w));
      }
      if (!ps && (T.aereo || T.sube) && E.some(function (q) { return q.de === T.util && q.a === n; })) {      // la bajada va en el centro: para los demás queda la mitad de cada lado
        nb = n.hijos.filter(function (h) { return !h.pega && !h.edi === !n.edi; }).length - 1; if (nb > 1) z = Math.max(z, Math.min(2.4, (2 * nb * 4.9 + 12) / w)); if (T.sube && nb > 0) z = Math.max(z, Math.min(2.4, (5 * e + 17.4 + 4.9 * nb) / w));
      }
      n.z = Math.max(1, z); n.art = n.z > 1 ? H.agranda(n.art0, n.z) : n.art0; n.b = n.z > 1 ? Math.max(14, n.b0 + n.art0.h / 2 * (1 - n.z)) : n.b0; if (n.k === 'lm') n.b = 50; if (n.k === 'local') n.b = Math.max(n.b, 40); if (n.zz === 'locT') n.b = 10; if (ps) n.b = n.k === 'ats' ? Math.max(24, Math.min(36, 90 - n.art.h)) : 36;      // (con el fondo parejo; un ATS alto baja un poco)
      n.w = n.art.w * e; n.h = n.art.h * e; n.cw = n.art.cuerpo.w * e; n.di = (n.art.cuerpo.x + n.art.cuerpo.w / 2) * e; n.dd = n.w - n.di; if (n.k !== 'eq') n.di = n.dd = n.cw / 2;
      n.hue = n.k === 'eq' ? 7 : Math.max(7, n.w - n.art.cuerpo.x * e - n.cw + 0.6);      // del gabinete a su nombre, si va al lado: en papel grande la palanca de un desconectivo pide más
      n.base = n.b * e; n.top = n.base + n.h; n.tp = []; n.bt = []; n.nipI = n.nipD = null; n.t = { y0: 0 };
      n.max = r1(L * (ps && n.k !== 'panel' ? 7.8 : angosto && n.k !== 'util' ? 8.2 : n.zz === 'gear' && n.k !== 'ats' ? 14 : 13)); n.blk = n.k === 'local' ? { R: [], w: 0, h: 0 } : H.letrero(n.key, { s: L, m: n.max }, n.le); if (n.blk.R.length) n.blk = { R: n.blk.R, h: n.blk.h, w: H.holgado(n, n.blk.w, G, 1) }; n.tieneN = n.k !== 'local' && !!RN.notaEq(n.key, n.le);
    });
    N.forEach(function (n) { var p = n.para, y; if (n.zz !== 'locT' || !p) return; y = p.base + p.h / 2 - n.h / 2; if (y <= n.base) return; n.base = y; n.b = y / e; n.top = y + n.h; });      // en el techo, a la altura de su equipo
    // con la palanca del lado del medidor, el desconectivo del servicio sube lo que haga falta para que el tubo le entre por debajo de ella
    E.forEach(function (q) { var n = q.a, m = q.de, a = anchoT(q) / 2 / e, y; if (lv > 0 || n.k !== 'disc' || m.k !== 'med') return; y = rango(m)[0] + a + 1.4 - (bajoPal(n, a) - n.b); if (y > n.b && y < n.b + 16) { n.b = y; n.base = y * e; n.top = n.base + n.h; } });
    edi.forEach(function (b) { var y = 40 * e; b.loc.forEach(function (n, i) { n.oE = i; n.base = y; n.b = n.base / e; n.top = n.base + n.h; y = n.top + 5; }); if (b.mur.length > 1) { y = Math.max(16, 14 * e); b.mur.forEach(function (n) { n.base = y; n.b = y / e; n.top = y + n.h; y = n.top + Math.max(13, 8 * e); }); } });      // en el muro, uno encima de otro

    /* 3. por dónde va cada tubo */
    function rango(n) { return [n.b + Math.min(3, n.art.h * 0.1), n.b + n.art.h - n.art.cuerpo.y - 3]; }
    // a qué altura va el tubo derecho entre dos que se ven de costado; null si no se ven. (s: de qué lado de `a` queda `b`)
    function niple(a, b, q) {
      var x = rango(a), y = rango(b), m = anchoT(q) / 2 / e, s = (a.j != null && b.j != null && a.ed === b.ed && !a.ed ? a.j < b.j : (a.ed || {}).o && a.ed.o.l === 'F') ? 1 : -1, lo = Math.max(x[0], y[0]) + m, hi = Math.min(x[1], y[1]) - m, p = 1e9; if (hi < lo + 1) return null;
      [[a, s], [b, -s]].forEach(function (z) { if (conPal(z[0], z[1])) p = Math.min(p, bajoPal(z[0], m)); }); return p < lo ? null : Math.min(p, lo + (hi - lo) * 0.3);
    }
    function enPared(n) { return fila.indexOf(n) >= 0; }
    function modo(q) {
      var a = q.de, b = q.a;
      if (a === T.util) return T.aereo ? 'aereo' : a.dib.f === 'corte' ? 'corte' : T.sube ? 'sube' : 'sot';
      if (b.pega) return 'pega';
      if (a.k === 'gen' || a.ed !== b.ed) return 'sot';      // de la casa a un edificio aparte, de uno a otro, o de vuelta a la casa
      if (a.mur && b.mur) return 'pila';
      if (a.zz === 'locT') return 'pega';
      if (b.zz === 'locT' || b.zz === 'techo') return 'tec';
      if (a.k === 'local' && esPatio(b)) return 'lat';
      if (b.zz === 'muroE') return 'muE';
      if (b.zz === 'patioE') return 'supP';
      if (PS ? q.gut : T.gut && a.zz === 'gear' && b.zz === 'gear') return 'gut';
      if (enPared(a) && enPared(b) && Math.abs(a.j - b.j) === 1 && !b.uno && !b.lado && niple(a, b, q) != null) return 'nip';
      if (porAbajo(q)) return 'bajo';
      if (a.ed && b.ed) return 'sup';
      return a.pisoC !== b.pisoC ? b.zz === 'patio' ? 'supB' : 'sub' : b.zz === 'patio' ? 'supP' : 'sup';
    }
    E.forEach(function (q) {
      var a = q.de, b = q.a, iz; q.dv = 0; q.trz = null; q.nip = false; q.tras = null; q.xa = q.xb = q.xw = q.xe = q.pozo = q.jp = q.y2 = null; q.m = modo(q); q.sv = q.m === 'aereo' && q.sets > 1 ? 1 : 0;
      if (q.m === 'nip') { q.y = niple(a, b, q) * e; iz = a.j < b.j ? a : b; iz.nipD = q; (iz === a ? b : a).nipI = q; }
      if (q.m === 'sot' || q.m === 'gut') { a.bt.push(q); b.bt.push(q); } else if (q.m === 'corte') b.bt.push(q); else if (q.m === 'aereo' || q.m === 'sube') b.tp.push(q); else if (q.m === 'lat') a.bt.push(q); else if (q.m === 'bajo') { a.bt.push(q); if (!esPatio(b)) b.bt.push(q); }
      else if (q.m === 'sub') { (a.pisoC < b.pisoC ? a.tp : a.bt).push(q); (a.pisoC < b.pisoC && !b.uno ? b.bt : b.tp).push(q); }      // (a uno de una sola boca se le llega siempre por arriba)
      else if (q.m === 'supB') a.bt.push(q); else if (q.m === 'pila') { a.tp.push(q); b.bt.push(q); }
      else if (/^(sup|supP|muE|tec)$/.test(q.m)) {
        if (q.m === 'muE') q.nip = b.oE === 0 && a.ed.it[a.ed.o.l === 'S' ? 0 : a.ed.it.length - 1] === a && niple(a, b, q) != null;      // cruza el muro derecho, si se ven
        if (q.nip) { q.y = Math.max(b.base + 3, Math.min(b.top - 3, niple(a, b, q) * e)); a.nipE = 1; } else a.tp.push(q);
        if (q.m === 'sup' && !b.lado) b.tp.push(q);
      }
    });
    /* CON LA CAJA DE LA COMPAÑÍA ENCIMA DEL MEDIDOR, lo demás que sale de él y va por arriba le sale por el costado contrario a la compañía y sube al lado de la caja: por arriba la atravesaba */
    E.forEach(function (q) { q.cl = 0; }); if (P3 && PS && qS) { cos9 = qS.a.tp.filter(function (q) { return q !== qS; }); qS.a.tp = [qS]; cos9.forEach(function (q, i) { q.cl = i + 1; }); }
    function cosW() { return 4 + suma(cos9, function (q) { return anchoT(q) + 4; }); }
    var G0 = T.gec.length ? T.gec[0].n : null, gq = { gec: 1, d: 0 }, gG = PS && G0 && G0.zz === 'gear' ? 1 : 0; if (G0 && !gG) G0.bt.push(gq);      // el hilo a tierra, del desconectivo del servicio; en la pared con gutter baja del gutter (gG), por donde no hay tubos
    // y el de cada edificio aparte, de su panel. Si por debajo no cabe al lado de los tubos (o tiene el ATS debajo), sale por un costado (lat)
    edi.forEach(function (b) {
      var n = b.tn; if (!n || n === G0) return; b.gq = { gec: 1, d: 0, ed: b }; b.lat = b.mur.length > 1 && b.mur[1] === n || suma(n.bt, function (q) { return Math.min(boca9(q), dmin * 1.35 + 1.6); }) + 7 > n.cw ? 1 : 0; if (n.mur) b.gs = n.mur; if (!b.lat) n.bt.push(b.gq);
    });
    // los tubos que no caben en su gabinete, más finos
    N.forEach(function (n) {
      [n.tp, n.bt].forEach(function (l) {
        var k = 0, x, ps = PS && n.zz === 'gear' && l === n.bt; function tot() { return suma(l, function (q) { return q.gec ? 5 : boca9(q); }); } function fino(q) { return ps && q.gut ? 2.2 : dmin; }
        while (l.length > 1 && tot() > n.cw - (ps ? 7 : 2) && k++ < 60) { x = null; l.forEach(function (q) { if (!q.gec && dw(q) > fino(q) + 0.05 && (!x || dw(q) > dw(x))) x = q; }); if (!x) break; x.dv = Math.max(fino(x), dw(x) * 0.9); }
      });
    });

    var cajaS = suelto(['UTILITY', 'PULL BOX'], L * 1.28, 1);
    /* 4. cuánto pide cada uno a cada lado, con su nombre y su número. pos: el nombre va encima ('arr'); al lado, si algo sale por arriba ('lado'); o debajo, en la segunda manera ('aba') */
    N.forEach(function (n) {
      var h = n.cw / 2, num = n.tieneN ? RAYA + 2 * rb + 2 : 4, a; if (n.k === 'local') { n.l = n.r = h + 3; n.pos = 'arr'; return; }
      if (PS && n.zz === 'gear' && n.k !== 'lm') {      // en la pared del servicio, el nombre al lado de su gabinete, hacia la compañía; el del panel, hacia el otro lado. Entre dos, su sitio lo da `hueco`
        n.pos = 'lado'; n.sb = n === pF ? 1 : -1; a = h + Math.max(n.hue + n.blk.w, num); n.l = n === afuera[0] ? a : h; n.r = n === pF ? a : h;
        if (n === afuera[0] && qS) { n.sub9 = n.l + 6 + anchoT(qS) / 2; n.l = n.sub9 + anchoT(qS) / 2 + 5; } return;      // la acometida que sube, entre el ATS y el corte
      }
      n.pos = n.tp.length || n.mur || n.uno && (esPatio(n) || n.zz === 'techo') ? 'lado' : 'arr';
      if (angosto && n.pos === 'lado' && !(PA && N.some(function (z) { return z.pega === n; })) && !n.bt.length && !n.nipE && n.zz === 'int' && (n.k === 'panel' && !n.uno || n.dib.f === 'ev')) {      // debajo, sin caer en el piso: el equipo sube hasta 8 pt si le hace falta
        a = 8 + n.blk.h - n.base; if (a <= 8 && ![n.nipI, n.nipD].some(function (q) { return q && a > 0 && q.y < n.base + a + 4; })) { n.pos = 'aba'; if (a > 0) { n.base += a; n.top += a; n.b = n.base / e; } }
      }
      if (n.zz === 'techo') { n.sb = 1; if (n.pos === 'arr') { n.l = Math.max(n.di, n.blk.w / 2); n.r = Math.max(n.dd + num, n.blk.w / 2); } else { n.l = n.di; n.r = n.dd + Math.max(7 + n.blk.w, num); } return; }
      if (n.pos !== 'lado') { a = n.blk.w / 2; n.sb = n.nipI && !n.nipD ? 1 : -1; n.l = Math.max(h + (n.sb < 0 ? num : 3), a); n.r = Math.max(h + (n.sb > 0 ? num : 3), a); }
      else {
        n.sb = n.zz === 'gear' && n.nipD && !n.nipI ? -1 : 1; if (n.uno && esPatio(n)) n.sb = patioS.indexOf(n) >= 0 || n.ed && n.ed.o.l === 'S' ? -1 : 1;
        if (n.mur) { n.sb = n.mur; if (n.ed.mur.length > 1) n.hue += maximo(n.ed.mur.map(function (z) { return z.cw; })) - n.cw + 4; }      // (en el muro, el nombre hacia la casa; si son dos, por ahí baja el hilo a tierra)
        a = Math.max(n.di, n.dd) + Math.max(n.hue + n.blk.w, num); n.l = n.sb < 0 ? a : n.di + 3; n.r = n.sb > 0 ? a : n.dd + 3;
      }
      if (n.ed && n.ed.tn === n && n.ed.lat) { if (!n.mur && n.pos === 'lado') n.ed.gs = -n.sb; if (n.ed.gs < 0) n.l = Math.max(n.l, h + 12); else n.r = Math.max(n.r, h + 12); }
      // ent: a cuánto del centro baja el tubo que entra por su costado
      if ((n.lado || esPatio(n)) && E.some(function (q) { return q.a === n && /^sup/.test(q.m); })) { n.ent = Math.max(h + 9, n.pos === 'arr' && !n.lejos ? n.blk.w / 2 + 7 : 0); if (!n.uno) { n.l = Math.max(n.l, n.ent + 4); n.r = Math.max(n.r, n.ent + 4); } }
      if (n.uno && n.tp.some(function (q) { return q.m === 'sub' && q.a === n && q.de.pisoC < n.pisoC; })) { n.ent = (n.sb > 0 ? n.di : n.dd) + 9; if (n.sb > 0) n.l = Math.max(n.l, n.ent + 4); else n.r = Math.max(n.r, n.ent + 4); }      // de abajo: sube por el lado sin nombre y entra por arriba
      E.forEach(function (q) { if (q.m !== 'sube' || q.a !== n) return; n.sub9 = Math.max(n.l, 14 * e) + 6 + anchoT(q) / 2; n.l = Math.max(n.sub9 + anchoT(q) / 2 + 5, cajaS.w - 10 - 5 * e - (n.tp.length > 1 ? 2 + Math.max(boca9(q) / 2, 3) - h : 0)); });      // el que sube a la caja de la compañía: su sitio, sin tocar la palanca de al lado; y el del nombre de la caja, si va encima
      if (n.lejos) { n.ent = h + 9; n.l = Math.max(n.l, n.ent + 3); n.r = Math.max(n.r, n.ent + 3); }
      n.l = Math.max(n.l, n.di); n.r = Math.max(n.r, n.dd);
    });
    /* EL MÓDULO DE CARGAS, PEGADO A SU PANEL: un niple de 2", del lado que queda libre del medidor. Su nombre va debajo de él, sin montarse en el panel, y su número y lo que sobre del nombre, hacia afuera. gl: de qué lado de su
       panel va · nx: del centro del módulo a donde empieza su nombre */
    function lista9(n) { return [fila].concat(ARRIBA.map(function (p) { return dentro[p] || []; }), edi.map(function (b) { return b.it; })).filter(function (D) { return D.indexOf(n) >= 0; })[0] || []; }
    if (PA) N.forEach(function (n) {
      var p = n.pega, D = p ? lista9(n) : [], s = p && D.indexOf(p) >= 0 ? D.indexOf(n) - D.indexOf(p) : 0, off, afu, mt, w = n.blk.w, x; n.gl = 0; if (Math.abs(s) !== 1) return; n.gl = s;
      off = 2 * ed9(n) + (p.cw + n.cw) / 2; afu = (s > 0 ? p.r : p.l) - off; mt = p.top - (p.sb === s ? (p.pos === 'lado' ? p.blk.h + 3 : 0) + 2 * rb + 8 : 2);
      n.base = Math.max(p.base + 2, 7 + n.blk.h, Math.min(p.base + p.h * 0.55 - n.h / 2, mt - n.h)); n.b = n.base / e; n.top = n.base + n.h;
      x = Math.max(-w / 2, 3 - n.cw / 2 - 2 * ed9(n)); n.nx = s > 0 ? x : -x - w; n.pos = 'aba'; n.sb = s; x = Math.max(n.cw / 2 + (n.tieneN ? RAYA + 2 * rb + 2 : 4), x + w, afu);
      if (s > 0) { n.l = n.cw / 2; n.r = x; p.r = p.cw / 2; } else { n.r = n.cw / 2; n.l = x; p.l = p.cw / 2; }
    });
    function pegadito(a, b) { return !!a && !!b && (b.gl > 0 && b.pega === a || a.gl < 0 && a.pega === b); }
    function aireDe(D, m) { return D.reduce(function (t, n, i) { return t + (i ? pegadito(D[i - 1], n) ? 2 * e : m : 0); }, 0); }      // lo que queda entre todos los de una fila, a m puntos uno de otro
    /* hasta dónde sube el tubo de la acometida que sube: por encima del ATS, y a la caja de la compañía por un costado. El nombre de la caja, por encima del ATS: si hace falta la caja sube hasta 14" más, que separar el ATS
       alarga el gutter. Si ni así, cabe entre los dos (cajaN) */
    var cajaY = 0, cajaN = 0, a9; if (PS && qS) { cajaY = Math.max(qS.a.top + 29 * ew, afuera[0].top + anchoT(qS) / 2 + 4); a9 = afuera[0].top + 3 + cajaS.h + 3 + anchoT(qS) / 2; if (cajaY < a9 && a9 - cajaY <= 14 * ew) cajaY = a9; if (cajaY < a9) cajaN = cajaS.w + 12 + 5 * ew - qS.a.cw / 2; }
    R.lab = suelto([(fila.some(function (n) { return n.ex; }) ? 'EXISTING HOUSE, ' : '') + 'EXTERIOR WALL'], L, 1);
    edi.forEach(function (b) {
      b.nom = suelto([(b.it.concat(b.fue, b.mur).some(function (n) { return n.ex && n.k === 'panel'; }) ? 'EXISTING ' : '') + (b.o.n || 'DETACHED BUILDING')], L, 1);
      b.su = b.loc.filter(function (n) { return E.some(function (q) { return q.a === n && !q.nip; }); }).length;      // cuántos tubos bajan junto al muro, por dentro
      b.bajan = b.su ? 5 + 9 * b.su : 0; b.ancho = Math.max(suma(b.it, function (n) { return n.l + n.r; }) + aireDe(b.it, 12) + 32 + b.bajan, b.nom.w + 16, 70 * e);
      b.wl = b.loc.length ? maximo(b.loc.map(function (n) { return n.w; })) + 4 + 6 * b.loc.length : 0;      // lo que piden sus desconectivos, por fuera
    });

    /* 5. el sitio de cada uno, con `ex` puntos de más entre equipos. Devuelve el ancho */
    var x0, x1, gMufa = N.filter(function (n) { return n.tp.some(function (q) { return q.m === 'aereo'; }); })[0] || null;      // gMufa: a quien le baja la acometida del techo
    function hueco(a, b) {      // entre dos vecinos de la pared
      var q = E.filter(function (z) { return z.de === a && z.a === b || z.de === b && z.a === a; })[0], borde = a.zz !== b.zz, m = borde && (a.zz === 'int' || b.zz === 'int') ? GM + 22 : 9; if (pegadito(a, b)) return 2 * ed9(a);
      if (PS && !borde) { m = Math.max(a.k === 'ats' ? 24 * ew : b.k === 'panel' ? 2.5 * ew : 6 * ew, b.sb < 0 ? b.hue + b.blk.w + 5 : 0, b.sb < 0 && a.k === 'ats' ? cajaN : 0, P3 && q && q.m === 'nip' && q.n ? 2 * rb + 14 : 0); return cos9.length && a === qS.a ? b.sb < 0 ? m + cosW() : Math.max(m, cosW()) : m; }      // el ATS, a 24" del medidor, y el panel pegado a él. (Si el nombre no cabe entre los dos, lo justo)
      return q && q.m === 'nip' && q.n ? Math.max(m, 2 * rb + 14 + (borde ? GM + 14 : 0) - (a.r - a.cw / 2) - (b.l - b.cw / 2)) : m;      // (el número del niple va encima de él)
    }
    function orilla(P) { var k = P.filter(function (n) { return n.lejos && !n.local; }).length; return k ? 6 * k - 3 : 0; }      // los que bajan junto a la esquina de la pared, a ras del suelo: su sitio
    function izqTecho(n) { return Math.max(n.l, n.di + (n.local ? n.local.w + 2 : n.uno ? 0 : 13)); }
    function coloca(ex) {
      var x = 4, k, n, g, xT;
      function patio(P, s) { P.forEach(function (n) { x += n.l; n.x = x; x += n.r + s; }); }
      function ponEdi(b) {      // de este lado (S) el patio queda a la izquierda; del otro (F), a la derecha. El panel de afuera, siempre del lado de la casa. (zap: lo que la zapata sale del muro)
        var S9 = b.o.l === 'S', P = S9 ? b.pat.slice().reverse() : b.pat, s = suma(b.it, function (n) { return n.l + n.r; }) + aireDe(b.it, 12), zap = b.o.g === 'zap' ? Math.max(5 * e, 9 * e - PW / 2 - 4) : 0, wl = b.wl + (b.pat.some(function (n) { return n.lejos && !n.local; }) ? 9 : 0), z, mu = b.mur.length ? maximo(b.mur.map(function (n) { return S9 ? n.r + n.di : n.l + n.dd; })) + 7 + ex * 0.3 : 0;      // mu: lo que piden los del muro, hacia la casa
        x += S9 ? zap : Math.max(0, zap - mu); if (S9) { patio(P, 9 + ex * 0.3); x += wl; } else { patio(b.fue, 9 + ex * 0.3); x += mu; }
        b.x0 = x + PW; b.x1 = b.x0 + b.ancho; z = b.x0 + (S9 ? b.bajan : 0) + (b.ancho - s - b.bajan) / 2; b.it.forEach(function (n, i) { z += (i ? pegadito(b.it[i - 1], n) ? 2 * e : 12 : 0) + n.l; n.x = z; z += n.r; });
        b.loc.forEach(function (n) { n.x = S9 ? b.x0 - PW - n.cw / 2 - pal(n, 1) - 0.6 : b.x1 + PW + n.cw / 2 + pal(n, -1) + 0.6; }); x = b.x1 + PW;
        b.mur.forEach(function (n) { n.x = S9 ? x + n.di + 0.6 : b.x0 - PW - n.dd - (n.k === 'local' ? n.w - n.cw : 0) - 0.6; });
        if (S9) { x += Math.max(3, mu); patio(b.fue, 9 + ex * 0.3); } else { x += wl; if (P.length) x += 6; patio(P, 9 + ex * 0.3); } x += PW + 10 + ex * 0.4 + (S9 ? Math.max(0, zap - mu) : zap);
      }
      edi.forEach(function (b) { if (b.o.l === 'S') ponEdi(b); });
      if (util) {
        n = util; x += Math.max(n.w / 2, n.blk.w / 2); n.x = x; x += Math.max(n.w / 2, n.blk.w / 2) + 12 + ex * 0.6;
        if (T.aereo) x = Math.max(x, n.x + (angosto ? 40 : 60) * e - (locS.length || patioS.length || gS.length ? 40 * e : 0));
      }
      patio(gS, 10 + ex * 0.4);
      patio(patioS, 10 + ex * 0.4); x += PW + 2; x0 = x; x += MU + orilla(patioS);
      for (k = 0; k < fila.length; k++) {      // la pared
        n = fila[k]; g = fila[k - 1];
        if (g) x += hueco(g, n) + ex * (pegadito(g, n) || PS && n.zz === 'gear' && g.zz === 'gear' ? 0 : n.zz === 'int' && g.zz === 'int' ? 0.8 : T.gut && n.zz === 'gear' && g.zz === 'gear' ? 0.25 : 1); else if (n.zz === 'int') x += GM + 14;
        x += n.l; n.x = x; x += n.r;
      }
      if (fila.length && fila[fila.length - 1].zz === 'int') x += GM + 14; x += MU + orilla(patioF);
      // que quepan los pisos de arriba, lo del techo y el letrero, sin que la bajada del poste les pase por encima
      R.palo = gMufa ? gMufa.x : null; R.anT = suma(techoN, function (n) { return izqTecho(n) + n.r + 10; });
      ARRIBA.forEach(function (p) { var D = dentro[p] || []; if (PS && gMufa && R.palo - x0 > suma(D, function (n) { return n.l + n.r; }) + aireDe(D, 10) + 2 * GM + 40) return; x = Math.max(x, (gMufa ? R.palo + 12 : x0) + 2 * MU + suma(dentro[p] || [], function (n) { return n.l + n.r + 10; }) + 2 * GM + 40 + R.anT); });
      if (techoN.length) x = Math.max(x, (gMufa ? R.palo + 16 : x0 + 8) + R.anT + 8, (gMufa && R.palo - 12 < x0 + 9 + R.lab.w ? R.palo + 12 : x0 + 9) + R.lab.w + 9 + R.anT);
      x1 = Math.max(x, x0 + R.lab.w + 24, x0 + 150); if (gMufa && R.palo - 12 < x0 + 9 + R.lab.w) x1 = Math.max(x1, R.palo + 12 + R.lab.w + 9);
      xT = x1 - 4 - R.anT; techoN.forEach(function (n) { xT += izqTecho(n); n.x = xT; if (n.local) n.local.x = xT - n.di - pal(n.local, 1) - n.local.cw / 2 - 1.5; xT += n.r + 10; });
      x = x1 + PW + 6 + ex * 0.4; if (patioF.length) x += 6; patio(patioF, 10 + ex * 0.4);
      gen.forEach(function (n) { x += Math.max(n.w / 2, n.blk.w / 2) + 6; n.x = x; x += Math.max(n.w / 2, n.blk.w / 2) + 10; });
      edi.forEach(function (b) { if (b.o.l === 'S') return; x += 12 + ex; ponEdi(b); });
      return x - 4;
    }
    var justo = coloca(0), huecos; if (justo > W + 0.5) { mal('no cabe a lo ancho'); R.fatal = 1; return R; }
    huecos = Math.max(1, fila.length + 0.4 * (patioS.length + patioF.length) + 1.4 * edi.length + 0.3 * suma(edi, function (b) { return b.pat.length; })); R.W = coloca(Math.min(aire, (W - justo) / huecos)); if (R.W > W + 0.6) R.W = coloca(0);
    R.zP = zP; R.lejos9 = PS && afuera[1] ? Math.max(0, (Math.abs(afuera[0].x - afuera[1].x) - (afuera[0].cw + afuera[1].cw) / 2) / ew - 26) : 0;      // lo que el ATS se alejó de más del medidor, en pulgadas: la búsqueda prefiere una letra un poco más chica

    /* 6. LAS BOCAS, sin que se crucen: de izquierda a derecha, los que van a la izquierda (el más cercano primero), los que suben, los que van a otro piso (en el orden en que quedan allá), y los que van a la
       derecha (el más lejano primero) */
    function lugar(o) { return (dentro[o.pisoC] || []).indexOf(o); }
    function haciaDonde(q, n) {      // la x a la que va ese tubo, visto desde n
      var o = q.de === n ? q.a : q.de, dos = q.m === 'sub' && Math.abs(q.de.pisoC - q.a.pisoC) > 1;
      if (q.m === 'muE') return n.x + (n.ed.o.l === 'S' ? -1 : 1) * (900 + q.a.oE);
      if (dos && n.pisoC === Math.min(q.de.pisoC, q.a.pisoC)) return -1e4 - lugar(o);      // (al pozo, que va a la izquierda)
      return o.x != null ? o.x : q.m === 'sub' && !dos ? n.x + 0.01 * (1 + lugar(o)) : n.x;
    }
    function bocaU(n) { var c = n.art.cuerpo, a = n.art.entra.arriba[0] || { x: c.x + c.w / 2 }; return n.x + (a.x - c.x - c.w / 2) * e; }      // los de una sola boca, arriba: su boca de verdad
    function ponBoca(q, n, x) { if (q.gec) q.x = x; else q[q.a === n ? 'xb' : 'xa'] = x; }
    function bocas(n, l) {
      var x0 = n.x - n.cw / 2, w = n.cw, P, tot, x, a, k, m; if (!l.length) return; if (PS && n.zz === 'gear' && l === n.bt) { fondoPared(n, l); return; }
      P = l.map(function (q) {
        var X = q.gec ? 1e6 : haciaDonde(q, n), sube = /^(aereo|sube|tec)$/.test(q.m) || q.m === 'corte' && !T.gut; return { q: q, X: X, h: q.gec ? 2.4 : boca9(q) / 2, c: q.gec ? ((q.ed ? q.ed.gs : R.gLado) < 0 ? -1 : 9) : sube ? 1 : /^su[bp]B?$/.test(q.m) && q.m !== 'sup' && X > -9e3 ? 1.5 : X < n.x ? 0 : 2 };
      });
      tot = suma(P, function (p) { return 2 * p.h; });
      if (T.gut && !PS && l === n.bt) P.forEach(function (p) { p.c = p.q.m === 'gut' ? (n.k === 'ats' ? 0 : 5) : p.q.gec ? (n.k === 'ats' ? 9 : -1) : n.k === 'ats' ? 7 : -1; });
      P.sort(function (a, b) { return a.c - b.c || (a.c === 1.5 ? a.X - b.X : b.X - a.X); });
      if (T.gut && !PS && n.k === 'ats' && n.serv && l === n.bt) {      // los dos del gutter, separados: cada uno con su número encima
        x = 4; P.forEach(function (p, i) { if (i) x += p.q.m === 'gut' ? 2 * rb + 3 : P[i - 1].q.m === 'gut' ? rb + 2.6 + (p.q.gec ? 1 : anchoT(p.q)) : 5.5; p.x = x; });
        k = x > w - 2 ? (w - 6) / (x - 4) : 1; P.forEach(function (p) { ponBoca(p.q, n, x0 + 4 + (p.x - 4) * k); }); return;
      }
      if (P.length === 1) { ponBoca(P[0].q, n, n.x); return; }
      a = Math.max(0, (w - 4 - tot) / P.length); x = x0 + 2 + a / 2; P.forEach(function (p) { x += p.h; ponBoca(p.q, n, x); x += p.h + a; }); if (tot > w) mal('tubos apretados en ' + n.clave);
      // la bajada del poste va en el centro del medidor, y cada grupo se queda de su lado
      m = P.filter(function (p) { return p.q.m === 'aereo' || p.q.m === 'sube' || p.q.m === 'corte' && !T.gut; })[0]; if (!m) return; m.q.xb = n.x;
      if (m.q.m === 'sube') {      // con la caja de la compañía encima: ella, del lado por donde llega; los demás suben por el otro, a 2.5 pt de ella. Centrada, se le montaban en el borde o la atravesaban (28/12/2026)
        P = P.filter(function (p) { return p !== m; }); m.q.xb = x0 + 2 + Math.max(m.h, 3); k = m.q.xb + 5 * e + 2.5; a = (x0 + w - 2 - k - suma(P, function (p) { return 2 * p.h; })) / P.length; if (a < -0.05) mal('no caben al lado de la caja de la compañía, en ' + n.clave);
        k += Math.max(0, a) / 2; P.forEach(function (p) { k += p.h; ponBoca(p.q, n, k); k += p.h + Math.max(0, a); }); return;
      }
      [-1, 1].forEach(function (s) {
        var g = P.filter(function (p) { return p !== m && (s < 0 ? p.c < 1 : p.c > 1); }), k = n.x + s * m.h, a = Math.max(0, (n.cw / 2 - 2 - m.h - suma(g, function (p) { return 2 * p.h; })) / (g.length + 1));
        if (s < 0) g.reverse(); g.forEach(function (p) { k += s * (a + p.h); ponBoca(p.q, n, k); k += s * p.h; }); if ((k - n.x) * s > n.cw / 2 + 1) mal('tubos apretados en ' + n.clave);
      });
    }
    /* LAS BOCAS DE ABAJO EN LA PARED DEL SERVICIO. El ATS, de la compañía hacia el medidor: el generador (y lo demás que va enterrado), el LOAD y el LINE; el gutter acaba entre los primeros y ellos. El panel, al revés: su LOAD del
       lado del medidor, y del otro, por fuera del gutter, los que van derecho a lo de su lado: el que corre más bajo, más cerca del gutter. Con dos juegos de tubos todo se aprieta, y el generador, si no cabe, sale por un costado. Si el
       panel lleva SPD, su cajita cuelga de la esquina de afuera (spdO: a cuántas pulgadas del centro), y los tubos acaban antes de ella. Si así no caben, la cajita va donde quepa (`componeCasa`) */
    function fondoPared(n, l) {
      var i0 = n.x - n.cw / 2 + 1.5, i1 = n.x + n.cw / 2 - 1.5, h = function (q) { return boca9(q) / 2; }, G9 = l.filter(function (q) { return q.gut; }), O9 = l.filter(function (q) { return !q.gut; }), x, a, s, X = function (q) { return (q.de === n ? q.a : q.de).x; };
      function mide(L) { return suma(L, function (q) { return 2 * h(q); }); }
      n.spdO = 0; if (n.k === 'ats') {
        G9.sort(function (a, b) { return (a.a === n) - (b.a === n) || X(a) - X(b); }); O9.sort(function (a, b) { return X(b) - X(a); }); s = i1 - i0 - mide(l) - (O9.length ? 3.5 : 0); O9.forEach(function (q) { q.cos = 0; });      // (cada acomodo empieza de cero: el de otra letra o de otro papel lo dejaba puesto, y al armarlo congelado el tubo del generador cambiaba de sitio)
        if (s < 0 && O9.length) { O9.forEach(function (q, i) { q.cos = 1; ponBoca(q, n, n.x - n.cw / 2 - 6 - dw(q) / 2 - i * 9); }); O9 = []; s = i1 - i0 - mide(G9); } if (s < -0.1) mal('tubos apretados en ' + n.clave);
        a = Math.min(1.2 * ew, Math.max(0, s) / (G9.length + (O9.length ? 1 : 0))); x = i1; G9.slice().reverse().forEach(function (q) { x -= h(q); ponBoca(q, n, x); x -= h(q) + a; }); x = i0; O9.forEach(function (q) { x += h(q); ponBoca(q, n, x); x += h(q) + 1; }); return;
      }
      if (n === pF && G9.length && O9.length) {
        a = function (q) { return q.m !== 'bajo' ? 0 : q.a.lejos ? 100 - q.a.ord : esPatio(q.a) ? 200 : 300; }; O9.sort(function (p, q) { return a(p) - a(q); }); s = mide(O9);
        if (n.spdK) { a = spdMax(n); [5.5, 6].some(function (o) { o = Math.min(o, a); x = n.x + (o - 2.75) * ew - 1.7; if (x - s - 3 - 2 * h(G9[0]) < i0) return false; i1 = x; return (n.spdO = o); }); }
        x = Math.max(i0 + h(G9[0]), Math.min(n.x - 4 * ew, i1 - s - 3 - 1.2 * ew - h(G9[0]))); ponBoca(G9[0], n, x);
        x += h(G9[0]); a = i1 - s - x - 3; if (a < -0.1) mal('tubos apretados en ' + n.clave); x = Math.max(x + 3 + Math.min(1.2 * ew, Math.max(0, a)), Math.min(n.x + 0.6 * ew, i1 - s)); a = Math.min(2 * ew, Math.max(0, i1 - s - x) / Math.max(1, O9.length - 1)); O9.forEach(function (q) { x += h(q); ponBoca(q, n, x); x += h(q) + a; }); return;
      }
      if (n.spdK && n === pF) n.spdO = Math.min(5.5, spdMax(n));
      if (n === pF && G9.length === 1) { ponBoca(G9[0], n, n.x - Math.min(4 * ew, Math.max(0, n.cw / 2 - 1.5 - h(G9[0])))); return; }
      if (l.length === 1) { ponBoca(l[0], n, n.x); return; }
      l.sort(function (a, b) { return !!a.gut - !!b.gut || X(b) - X(a); }); a = (i1 - i0 - mide(l)) / l.length; if (a < -0.1) mal('tubos apretados en ' + n.clave); x = i0 + Math.max(0, a) / 2; l.forEach(function (q) { x += h(q); ponBoca(q, n, x); x += h(q) + Math.max(0, a); });
    }
    function spdMax(n) { var m = N.filter(function (z) { return z.pega === n && z.gl > 0; })[0]; return m && m.base - 5 - m.blk.h < n.base + 1.6 ? (m.x + m.nx - 1.7 - n.x) / ew - 2.75 : 9; }      // hasta dónde puede ir la cajita sin tocar el nombre del módulo
    R.gLado = PS ? 1 : afuera.length > 1 && G0 === afuera[0] ? -1 : 1;
    // la x por la que baja el tubo a un equipo que le entra por el costado (el lado más cercano a quien lo alimenta), o por su única boca
    function baja9(q) { var b = q.a; return b.x + (b.x > q.de.x ? -1 : 1) * (b.ent || b.cw / 2 + 9); }
    function bajadas(D) { E.forEach(function (q) { if (q.m === 'sub' && q.a.uno && q.a.x != null) q.xb = q.de.pisoC < q.a.pisoC ? q.a.x - q.a.sb * q.a.ent : bocaU(q.a); if (q.m !== 'sup' || D && D.indexOf(q.a) < 0) return; if (q.a.uno) q.xb = bocaU(q.a); else if (q.a.lado) q.xb = baja9(q); }); E.forEach(function (q) { if (q.m === 'pila') q.xa = q.xb = Math.abs(q.de.cw) < q.a.cw ? q.xa : q.xb; }); }
    N.forEach(function (n) { bocas(n, n.tp); bocas(n, n.bt); }); bajadas(null);
    (function () { var m = qS && qS.a, x = m && m.x + m.cw / 2 + 4; cos9.forEach(function (q) { q.xa = x + anchoT(q) / 2; q.yL = m.base + m.h * 0.8 - (q.cl - 1) * (anchoT(q) + 5); x += anchoT(q) + 4; }); })();      // (el de más afuera, el más bajo: no se cruzan)

    /* 7. LOS CARRILES por arriba. Primero los de adentro (el corte los encierra), después los que salen de ahí */
    function arrDe(n) { return n.top9 || (n.pos === 'arr' && n.blk.R.length ? n.top + 7 + n.blk.h : n.top); }      // hasta dónde llega, con su nombre
    function abaDe(n) { return n.pos === 'aba' ? n.base - 6 - n.blk.h : n.base; }
    function carriles(Q, cosas) {      // a cada tubo, su altura (yc): por encima de lo que cruza y de los otros tubos. Devuelve la más alta
      var hechos = [];
      Q.sort(function (a, b) { return Math.abs(a.xa - a.xb) - Math.abs(b.xa - b.xb); }).forEach(function (q) {
        var l = Math.min(q.xa, q.xb), r = Math.max(q.xa, q.xb), y = 0;
        cosas.forEach(function (n) { if (n.x + n.r > l - 4 && n.x - n.l < r + 4) y = Math.max(y, arrDe(n) + (n.tp.length ? 15 : 9) + anchoT(q) / 2); });
        hechos.forEach(function (m) { if (l < m.r + 6 && r > m.l - 6) y = Math.max(y, m.y + (m.w + anchoT(q)) / 2 + rb + 4); }); q.yc = y; hechos.push({ l: l, r: r, y: y, w: anchoT(q) });
      });
      return maximo([0].concat(hechos.map(function (m) { return m.y + m.w / 2; })));
    }
    // la caja de la compañía, encima del medidor
    var qs = E.filter(function (q) { return q.m === 'sube'; })[0], m9, enPatio = [0, 0];
    if (qs && PS) {      // en la pared del servicio: el tubo le entra por el costado de la compañía, y su nombre va debajo de él
      m9 = qs.a; R.caja = { x: qs.xb = m9.x, w: 10 * ew, h: 24 * ew, y: cajaY - 20 * ew, S: cajaS, solo: 1, e: ew }; qs.xa = util.x; qs.xr = afuera[0].x - afuera[0].sub9; m9.top9 = R.caja.y + R.caja.h + 6 * e;
    } else if (qs) {      // su nombre (S), al lado; encima, si suben otros por ahí o si al lado caería sobre el corte de adentro
      m9 = qs.a; R.caja = { x: qs.xb, w: 10 * e, h: 24 * e, y: m9.top + 9 * e, S: cajaS, solo: m9.tp.length < 2, e: e };
      if (D1.some(function (n) { return n.x > m9.x && n.x - n.l - 14 - GM < qs.xb + 5 * e + 7 + cajaS.w; }) && maximo(D1.map(arrDe)) + 15 + GM + (E.some(deInt) ? 20 + 2 * rb : 0) > R.caja.y + R.caja.h - cajaS.h) R.caja.solo = 0; qs.xa = util.x; qs.xr = m9.x - m9.sub9;
      m9.top9 = R.caja.y + R.caja.h + 6 * e + (R.caja.solo ? 0 : R.caja.S.h + 2);
    }
    R.junto = maximo([0].concat(patioS.map(function (n) { return n.top + (n.pos === 'arr' ? 6 + n.blk.h : 2); })));
    // a ras del suelo (hg): el del más lejano, el más bajo. xw: por dónde baja junto a la pared el que no lleva desconectivo
    // (y el que va al primero del patio por lo alto, igual: baja por la pared antes de la esquina, el más cerca de ella, y sale a la altura de su equipo. Bajaba suelto en el aire, por fuera de la casa. fr: del lado contrario a la compañía. El sitio de un panel de arriba no se sabe todavía, y el suyo podía bajar por la otra esquina)
    (P3 ? E.slice().sort(function (p, q) { return (p.a.ord || 0) - (q.a.ord || 0) || E.indexOf(p) - E.indexOf(q); }) : E).forEach(function (q) {
      var b = q.a, d9, fr = patioF.indexOf(b) >= 0; if (P3 && b.zz === 'patio' && !b.lejos && /^sup[PB]$/.test(q.m)) { q.xw = fr ? x1 - 5 - 6 * enPatio[1]++ : x0 + 5 + 6 * enPatio[0]++; }
      if (esPatio(b) && b.lejos && /^(lat|sup[PB]|bajo)$/.test(q.m)) {
        q.hg = 5 + (b.nP - 1 - b.ord) * (anchoT(q) + 3.6); q.tras = b.detras; d9 = P3 && b.zz === 'patio' ? fr : b.x > q.de.x;
        if (q.m !== 'lat' && q.m !== 'bajo') { q.xw = b.ed ? (d9 ? b.ed.x1 + PW + b.ed.wl + 5 : b.ed.x0 - PW - b.ed.wl - 5) : d9 ? x1 - 5 - 6 * enPatio[1]++ : x0 + 5 + 6 * enPatio[0]++; }
      }
      if (/^sup[PB]$/.test(q.m)) q.xb = q.xw != null ? q.xw : b.uno ? bocaU(b) : baja9(q);
      // el que sale del panel por debajo: a qué altura corre, por debajo de todo lo que tiene en medio y de su nombre
      if (q.m === 'bajo') q.hr = Math.max(10, minimo(fila.slice(q.de.j).filter(function (n) { return esPatio(b) || n.j <= b.j; }).map(function (n) { return n.pos === 'aba' ? n.base - 5 - n.blk.h : n.base; }).concat(q.de.spdO ? spdAba(q.de, q) + 6 + anchoT(q) / 2 : [])) - 6 - anchoT(q) / 2);
      if (q.m === 'tec') q.xb = b.k === 'local' ? b.x : b.uno ? bocaU(b) : b.x - b.di - 9;
      if (q.m === 'muE' && !q.nip) { d9 = 7 + 9 * (b.ed.loc.length - 1 - b.oE); q.xb = b.ed.o.l === 'S' ? b.ed.x0 + d9 : b.ed.x1 - d9; }
    });
    // lo más alto a que puede correr un tubo por debajo de la cajita del SPD que cuelga del panel n: con su codo entero
    function spdAba(n, q) { return n.base - 10.2 * SPDZ * ew - Math.max(6, Math.min(15, 4 * dw(q))) - 1; }
    function deInt(q) { return q.m === 'sup' && q.de.zz === 'int' && q.a.zz === 'int'; }
    var adentro = E.filter(function (q) { return deInt(q) && q.de.pisoC === 1; }), salen = E.filter(function (q) { return (q.m === 'sup' || q.m === 'supP') && !deInt(q) && !q.de.ed; }), alTecho = E.filter(function (q) { return q.m === 'tec'; }), suben = E.filter(function (q) { return q.m === 'sub' || q.m === 'supB'; }), C = [], alto, h1, yP, tapa = [];
    // el corte de un piso: lo de adentro con sus nombres, sus números y sus tubos. y: su piso; alto: hasta dónde llegan
    function cortaPiso(p, D, y, alto) { var ba = minimo(D.map(abaDe)), pisa = ba < 12; C.push({ p: p, x0: minimo(D.map(function (n) { return n.x - n.l; })) - 12 - GM, x1: maximo(D.map(function (n) { return n.x + n.r; })) + 12 + GM, y0: y - (alto + 11 + GM), y1: pisa ? y : y - Math.max(6, ba - 16 - GM), piso: pisa, suelo: y }); }
    if (D1.length) {
      carriles(adentro, D1); alto = maximo(D1.map(arrDe).concat(adentro.map(function (q) { return q.yc + anchoT(q) / 2 + rb; }))); cortaPiso(1, D1, 0, alto);
      tapa.push({ x: (C[0].x0 + C[0].x1) / 2, l: (C[0].x1 - C[0].x0) / 2, r: (C[0].x1 - C[0].x0) / 2, top: -C[0].y0, pos: 'x', blk: { R: [] }, tp: [] });      // los de la pared pasan por encima de él
    }
    h1 = maximo([carriles(salen, fila.filter(function (n) { return n.zz !== 'int'; }).concat(tapa)), C.length ? -C[0].y0 : 0].concat(fila.map(arrDe)));
    alTecho.filter(function (q) { return q.de.pisoC === 1; }).sort(function (a, b) { return Math.abs(a.xa - a.xb) - Math.abs(b.xa - b.xb); }).forEach(function (q) { h1 += anchoT(q) / 2 + rb + 4; q.yc = h1; h1 += anchoT(q) / 2; });      // lo que va al techo, por encima de todo lo de su piso

    /* 8. LOS PISOS DE ARRIBA, cada uno con su corte. Entre dos, dos rayas a 4 pt. R.nom: [su suelo, su techo], para los letreros */
    yP = Math.max(96 * e, h1 + 14 + R.lab.h + 5); R.niv = []; R.nom = [[0, -yP]];
    ARRIBA.forEach(function (p) {
      var D = dentro[p], y = -(yP + 4), w, qx, xx, x9, en, al = 0; R.niv.push(yP + 2);
      if (D) {
        D.forEach(function (n) { n.t = { y0: y }; }); w = suma(D, function (n) { return n.l + n.r; }) + aireDe(D, 10); qx = suben.filter(function (q) { return q.a === D[0]; })[0]; xx = (qx ? qx.xa : D[0].padre && D[0].padre.x || x0) - D[0].l;      // encima de quien lo alimenta
        xx = Math.max(x0 + 12 + GM, x0 + MU + GM + 14 + (niveles > p ? 26 : 0), Math.min(x1 - R.anT - MU - GM - 14 - w, xx));
        if (gMufa && xx - 14 - GM < R.palo + 10 && xx + w + 14 + GM > R.palo - 10) { x9 = R.palo - 12 - GM - 14 - w; xx = x9 > x0 + 12 + GM && (PS || xx + w / 2 < R.palo) ? x9 : R.palo + 12 + GM + 14; }      // y nunca donde pasa la bajada del poste
        D.forEach(function (n, i) { xx += (i ? pegadito(D[i - 1], n) ? 2 * e : 10 : 0) + n.l; n.x = xx; xx += n.r; }); D.forEach(function (n) { bocas(n, n.tp); bocas(n, n.bt); }); bajadas(D);
        x9 = qx && qx.xb != null ? qx.xa - qx.xb : 0; if (Math.abs(x9) > 0.1 && Math.abs(x9) < 14 && D[0].x - D[0].l + x9 > x0 + 12 + GM && D[D.length - 1].x + D[D.length - 1].r + x9 < x1 - R.anT - MU - GM - 14 && (!gMufa || D[0].x > R.palo)) { D.forEach(function (n) { n.x += x9; }); D.forEach(function (n) { bocas(n, n.tp); bocas(n, n.bt); }); bajadas(D); }      // y que su feeder suba derecho
        N.forEach(function (n) { if (n.pisoC < p && n.x != null && n.tp.filter(function (q) { return q.m === 'sub' && q.a.pisoC === p; }).length > 1) bocas(n, n.tp); }); bajadas(null);      // y las de quien los alimenta, ya con el sitio de cada uno
        en = E.filter(function (q) { return deInt(q) && q.de.pisoC === p && q.a.pisoC === p; }); carriles(en, D); al = maximo(D.map(arrDe).concat(en.map(function (q) { return q.yc + rb; }))); cortaPiso(p, D, y, al);
        alTecho.filter(function (q) { return q.de.pisoC === p; }).forEach(function (q) { al += rb + 6; q.yc = al + 11 + GM + 6; }); C[C.length - 1].y0 = y - (al + 11 + GM);
      }
      yP += 4 + Math.max(88 * e, D ? al + 11 + GM + 16 + R.lab.h : 0); R.nom.push([y, -yP]);      // (un piso sin nada se dibuja vacío, con su letrero)
    });
    /* los tubos de un piso a otro. A dos pisos o más, por un pozo a la izquierda de los cortes, y dobla por debajo del piso adonde va: el que llega más lejos, el más pegado */
    suben.forEach(function (q) { var sube = q.de.pisoC < q.a.pisoC; q.lo = sube ? q.de : q.a; q.hi = sube ? q.a : q.de; q.xl = sube ? q.xa : q.xb; q.xh = sube ? q.xb : q.xa; });
    var pozo = suben.filter(function (q) { return q.hi.pisoC - q.lo.pisoC > 1; }).sort(function (a, b) { return b.xh - a.xh; }), xPozo = minimo(C.map(function (c) { return c.x0; })), van = {}; pozo.forEach(function (q, j) { q.jp = j; q.pozo = xPozo - 9 - j * 9; });
    suben.sort(function (a, b) { return (a.jp == null ? -1 : 9 - a.jp) - (b.jp == null ? -1 : 9 - b.jp) || Math.abs(a.xl - a.xh) - Math.abs(b.xl - b.xh); });
    // cuál va por debajo de cuál: el más corto, menos cuando así se cruzan más. cruzan(a, b): cuántas veces, si a va debajo de b
    function cruzan(a, b) { var xa = a.pozo != null ? a.pozo : a.xh, xb = b.pozo != null ? b.pozo : b.xh; function en(x, u, v) { return x > Math.min(u, v) - 1 && x < Math.max(u, v) + 1 ? 1 : 0; } return a.lo.pisoC !== b.lo.pisoC ? 0 : en(xa, b.xl, xb) + en(b.xl, a.xl, xa); }
    function cuestan(L, i, q) { return suma(L, function (z) { var k = L.indexOf(z); return k < i ? cruzan(z, q) : cruzan(q, z); }); }      // lo que cruza q si entra en el sitio i de L
    var i8, j8, k8, z8, v8, m8; for (v8 = 0; v8 < 4 && suben.length > 1; v8++) for (i8 = 0, m8 = 0; i8 < suben.length; i8++) { z8 = suben.splice(i8, 1)[0]; k8 = i8; for (j8 = 0; j8 <= suben.length; j8++) if (cuestan(suben, j8, z8) < cuestan(suben, k8, z8)) k8 = j8; suben.splice(k8, 0, z8); if (k8 !== i8) m8 = 1; if (i8 === suben.length - 1 && !m8) v8 = 4; }
    suben.forEach(function (q) {
      var p = q.lo.pisoC, c = C.filter(function (c) { return c.p === p; })[0], y0 = q.lo.t.y0, i = van[p] = (van[p] || 0) + 1; q.y1 = y0 - Math.max((c ? y0 - c.y0 : h1) + 8, p === 1 ? h1 + 9 : 0) - (i - 1) * (rb + 5); if (q.pozo != null) q.y2 = q.hi.t.y0 + 9 + (pozo.length - 1 - q.jp) * (rb + 5);
    });
    // si con esos tubos un piso no alcanza, todo lo de arriba sube
    [1].concat(ARRIBA).forEach(function (p) {
      var Y = suben.filter(function (q) { return q.lo.pisoC === p; }).map(function (q) { return q.y1; }), falta = Y.length && R.niv[p - 1] != null ? 8 - minimo(Y) - R.niv[p - 1] : 0; if (falta <= 0) return;
      C.forEach(function (c) { if (c.p > p) { c.y0 -= falta; c.y1 -= falta; c.suelo -= falta; } }); N.forEach(function (n) { if (n.zz === 'int' && n.pisoC > p) n.t = { y0: n.t.y0 - falta }; }); R.niv = R.niv.map(function (y, i) { return i < p - 1 ? y : y + falta; });
      suben.forEach(function (q) { if (q.y2 != null && q.hi.pisoC > p) q.y2 -= falta; if (q.lo.pisoC > p) q.y1 -= falta; }); yP += falta; R.nom = R.nom.map(function (z, i) { return [i < p ? z[0] : z[0] - falta, i < p - 1 ? z[1] : z[1] - falta]; });
    });
    /* el techo: de agua, o plano si hay algo encima */
    R.techo = -yP; R.plano = T.plano ? 1 : 0; R.tj = R.plano ? Math.max(9, 10 * e) : Math.max(24, Math.min(38, (x1 - x0) * 0.075)); techoN.forEach(function (n) { n.t = { y0: R.techo - 7 - R.tj }; if (n.local) n.local.t = n.t; });

    /* 9. los edificios aparte, en corte, con el alto que pidan */
    edi.forEach(function (b) {
      var Q = E.filter(function (q) { return /^(sup|supP|muE)$/.test(q.m) && !q.nip && q.de.ed === b && q.a.ed === b; }), D = b.it.concat(b.fue, b.mur); carriles(Q, D); Q.forEach(function (q) { if (q.m === 'muE' && q.yc < q.a.base + q.a.h / 2 + 7) q.yc = q.a.base + q.a.h / 2; });
      b.h = Math.max(88 * e, maximo(D.map(arrDe).concat(b.loc.map(function (n) { return n.top; }), Q.map(function (q) { return q.yc + rb; }))) + 14 + b.nom.h + 5); b.tj = Math.max(20, Math.min(34, (b.x1 - b.x0) * 0.09));
    });

    /* 10. el gutter, por debajo de lo más bajo de lo que une; de la primera boca a la última, sin tapar el tubo del generador ni el de la compañía */
    var GQ = E.filter(function (q) { return q.m === 'gut'; }), g9, GX; R.gut = null;
    if (GQ.length && PS) (function () {      // en la pared del servicio: de 48", a 7" por debajo del más bajo, del niple del panel a los del ATS. Los demás tubos bajan por fuera de sus puntas
      var a = 1e9, b = -1e9, k = 1.2 * ew, i0, i1, f, u, g = afuera.filter(function (n) { return GQ.some(function (q) { return q.de === n || q.a === n; }); }), A9 = afuera[0], x;
      GQ.forEach(function (q) { [q.xa, q.xb].forEach(function (x) { a = Math.min(a, x - boca9(q) / 2); b = Math.max(b, x + boca9(q) / 2); }); }); i0 = A9.x - A9.cw / 2; i1 = pF.x + pF.cw / 2;
      A9.bt.forEach(function (q) { if (!q.gut && !q.cos) i0 = Math.max(i0, (q.de === A9 ? q.xa : q.xb) + boca9(q) / 2 + 1.4); }); pF.bt.forEach(function (q) { if (!q.gut) i1 = Math.min(i1, (q.de === pF ? q.xa : q.xb) - boca9(q) / 2 - 1.4); }); if (pF.spdO) i1 = Math.min(i1, pF.x + (pF.spdO - 2.75) * ew - 1.7);
      g9 = R.gut = { e: ew, y: Math.max(9 * ew, minimo(g.map(function (n) { return n.base; })) - 7 * ew), x0: Math.max(Math.min(i0, a), a - k), x1: Math.min(Math.max(i1, b), b + k) };
      f = 48 * ew - (g9.x1 - g9.x0); if (f > 0) { u = Math.max(0, Math.min(f, i1 - g9.x1)); g9.x1 += u; g9.x0 = Math.max(Math.min(i0, g9.x0), g9.x0 - f + u); } g9.w = (g9.x1 - g9.x0) / ew;
      // por dónde baja la tierra: entre el medidor y el ATS o, si por ahí llega la compañía, del otro lado de su tubo
      if (gG) { x = E.filter(function (q) { return (q.m === 'sot' || q.m === 'corte') && q.de === T.util && q.a.zz === 'gear'; })[0]; gq.x = x ? x.xb + anchoT(x) / 2 + 7 : (A9.padre && A9.padre.zz === 'gear' ? A9.padre.x : g9.x1) - 4.4 * ew; gq.x = Math.max(g9.x0 + 4, Math.min(g9.x1 - 4, gq.x)); }
    })();
    else if (GQ.length) {
      GX = plano(GQ.map(function (q) { return [q.xa, q.xb]; })); g9 = afuera.filter(function (n) { return GQ.some(function (q) { return q.de === n || q.a === n; }); });
      g9 = R.gut = { e: e, y: Math.max(10 * e, minimo(g9.map(function (n) { return n.base; })) - Math.max(12 * e, 6 * e + 2 * rb + 13)), x0: minimo(GX) - 5 * e, x1: maximo(GX) + 5 * e };
      E.forEach(function (q) {
        if (q.m !== 'sot' && q.m !== 'corte') return;
        [q.xa, q.xb].forEach(function (x) { if (x == null) return; if (x > g9.x1 - 5 * e && x < g9.x1 + 5) g9.x1 = x - 5 - anchoT(q) / 2; if (x < g9.x0 + 5 * e && x > g9.x0 - 5) g9.x0 = x + 5 + anchoT(q) / 2; });
      });
      g9.w = (g9.x1 - g9.x0) / e;
    }

    /* 11. lo enterrado. Las varillas, hacia donde choquen con menos tubos y sin salirse del papel; los tubos, el más corto arriba y por debajo de las varillas y de la zapata */
    var nv = T.varN, dos = nv > 1, ve = e * 0.8, bajanX = [], s9, va = null, hechos = []; R.hondo = 14;
    if (G0) {
      E.forEach(function (q) { if (q.m === 'sot') bajanX.push([q.xa, anchoT(q)], [q.xb, anchoT(q)]); if (q.m === 'corte') bajanX.push([q.xb, anchoT(q)]); }); s9 = R.gLado;
      // hacia un lado o hacia el otro y, si en los dos hay un tubo, un poco más juntas. (En la pared con gutter cuenta también el tubo que pasa entre las dos: el del garaje aparte cruzaba el hilo a tierra)
      var choca = function (s, v) { var xv = gq.x + s * (dos ? 82 : 9) * v; return (xv > R.W || xv < 0 ? 50 : 0) + bajanX.filter(function (x) { return [6, dos ? 78 : 6].some(function (d) { return Math.abs(x[0] - gq.x - s * d * v) < Math.max(9, 4 * v + x[1] / 2 + 2); }); }).length + (gG && dos ? 0.4 * bajanX.filter(function (x) { var d = (x[0] - gq.x) * s / v; return d > 0 && d < 78; }).length : 0); }, me9 = null, k9;
      [0.8, 0.68, 0.58].forEach(function (z) { [s9, -s9].forEach(function (s) { k9 = choca(s, e * z); if (!me9 || k9 < me9[0]) me9 = [k9, s, e * z]; }); }); s9 = me9[1]; ve = me9[2];
      va = R.va = { n: nv, x: gq.x, s: s9, e: ve, x1: nv ? gq.x + s9 * (dos ? 78 : 6) * ve : aparta(gq.x, s9), h: nv ? 40 * ve : 24 }; R.hondo = va.h + 3;
      if (!nv && (va.x1 < 7 || va.x1 > R.W - 7)) { va.s = -s9; va.x1 = aparta(gq.x, -s9); }
    }
    // el signo de tierra mide 11 de ancho: se corre hacia s hasta quedar a 1.5 pt de los tubos que bajan por ahí
    function aparta(x, s) {
      var k = 0, y; function pega9() { y = null; E.forEach(function (q) { if (!/^(sot|sube|corte)$/.test(q.m)) return; [q.m === 'corte' ? null : q.xa, q.m === 'sube' ? q.xr : q.xb].forEach(function (z) { if (y == null && z != null && Math.abs(z - x) < 7 + anchoT(q) / 2 - 0.01) y = z + s * (7 + anchoT(q) / 2); }); }); return y != null; }
      while (k++ < 40 && pega9()) x = y; return x;
    }
    // y el de cada edificio aparte: x, por dónde baja su hilo; x9, dónde queda el signo
    edi.forEach(function (b) {
      var n = b.tn; if (!n) return; b.gx = b.lat ? n.x + b.gs * n.cw / 2 : b.gq ? b.gq.x : n.x; if (b.lat) b.gx = (b.gs > 0 ? maximo : minimo)((n.mur ? b.mur : [n]).map(function (z) { return z.x + b.gs * z.cw / 2; })) + b.gs * 5; b.gx9 = aparta(b.gx, b.gs);
    });
    E.filter(function (q) { return q.m === 'sot' || q.m === 'sube'; }).sort(function (a, b) { return Math.abs(a.xa - a.xb) - Math.abs(b.xa - b.xb); }).forEach(function (q) {
      var xb = q.m === 'sube' ? q.xr : q.xb, l = Math.min(q.xa, xb), r = Math.max(q.xa, xb), w = anchoT(q), h = Math.max(22, 14 * e) + w / 2;
      if (va && l < Math.max(va.x, va.x1) + 6 && r > Math.min(va.x, va.x1) - 6) h = Math.max(h, va.h + 8 + w / 2);
      if (P3) E.forEach(function (c) { if (c.m === 'corte' && l < c.xb - 1 && r > c.xb + 1) h = Math.max(h, 48 + suelto(['UTILITY'], L * 1.28, 1).h + w / 2); });      // por debajo del tubo cortado de la compañía, de su nombre y de su número: pasaba por encima del corte
      edi.forEach(function (b) { if (b.o.g && l < b.x1 + 14 && r > b.x0 - 14) h = Math.max(h, 24 * e + 6); });
      hechos.forEach(function (m) { if (l < m.r + 5 && r > m.l - 5) h = Math.max(h, m.h + (m.w + w) / 2 + rb + 5); }); q.hh = h; hechos.push({ l: l, r: r, h: h, w: w }); R.hondo = Math.max(R.hondo, h + w / 2 + rb + 2);
    });
    edi.forEach(function (b) { if (b.o.g === 'zap') R.hondo = Math.max(R.hondo, LO + 14 * e + 4); });

    /* 12. la acometida aérea: la mufa a 17" del techo, y el poste con el largo que haga falta para que sus cables queden un poco más altos */
    R.arriba = R.techo - R.tj - (R.plano ? 6 : 0); techoN.forEach(function (n) { R.arriba = Math.min(R.arriba, n.t.y0 - n.top - (n.pos === 'arr' ? n.blk.h + 8 : n.uno ? 13 : 0) - 2); });
    var qa = E.filter(function (q) { return q.m === 'aereo'; })[0], ma;
    if (util && qa) {
      ma = R.mufa = { x: qa.a.x, y: R.techo - R.tj - 17 * e, d: Math.max(3, Math.min(8, (qa.d || 2.375) * e)) }; ma.anc = [ma.x - 24 * e, ma.y - 5 * e];
      util.ep = 0.8 * e; util.palo = Math.max(112, Math.round((Math.max(12, 0.035 * (ma.anc[0] - util.x)) - ma.anc[1] + (util.dib.f === 'poste' ? 63 : 46) * util.ep) / util.ep + 4)); R.arriba = Math.min(R.arriba, ma.y - 32 * e - H.cabezaMufa(ma.d / e) * e, -(util.palo - 4) * util.ep);
    }
    R.x0 = x0; R.x1 = x1; R.C = C; R.edi = edi; R.dw = dw; R.anchoT = anchoT; R.ew = ew; R.spdAba = spdAba; R.sep = sep; R.conPal = conPal; R.fila = fila; R.G0 = G0; R.gG = gG; R.util9 = util; R.afuera = afuera; R.alto = R.hondo - R.arriba + 14; return R;
  }

  /* ================================================================== LAS PIEZAS, en puntos y con el origen del trazado. O: lo que ocupa sitio, para que nada se pise; una cosa no choca con lo suyo (q) */
  function componeCasa(R) {
    var T = R.T, e = R.e, L = R.L, rb = R.rb, W = R.W, E = T.E, N = T.N, PW = R.PW, LO = R.LO, x0 = R.x0, x1 = R.x1, yT = R.techo, tj = R.tj, serv = T.M.serv || {}, vol = serv.lado === 'der', Z = { hi: [], tu: [], eq: [], tx: [], bu: [] }, O = [], QE = {}, fal = [], top = R.arriba, bot = R.hondo, NUM = {}, EXT = {};
    RN.lista(T, 'notas').forEach(function (x, i) { NUM[x.k] = i + 1; }); T.orden.forEach(function (q) { if (q.n) q.n = NUM['t:' + q.id] || q.n; }); (T.extra || []).forEach(function (n) { EXT[n.clave] = n.le; }); R.X = []; R.cruces = 0;
    function obst(b, t, q) { O.push({ b: b, t: t, q: q }); }
    function libre(b, m, sinQ, no) { for (var i = 0; i < O.length; i++) { if (sinQ && O[i].q === sinQ || no && no[O[i].t]) continue; if (toca(b, O[i].b, m)) return false; } return true; }      // no: las clases de cosas que no cuentan
    function trazo(en, g, t, n) { (QE[en] = QE[en] || []).push([g, t].concat(n)); }      // `en`: en qué pieza va
    function caja(en, g, x, y, w, h) { trazo(en, g, 'c', plano(rec(x, y, w, h))); }
    function texto(k, x, y, S) { Z.tx.push({ k: k, c: 'texts', x: x, w: S.w, y: y + S.s * 0.93, txt: S.L.join('\n'), s: r1(S.s * 10) / 10, b: S.b, al: 'left' }); obst([x, y, S.w, S.h], 'txt', k); }
    function cy(n) { return n.py + n.art.cuerpo.y * (n.ep || e); }      // el tope y el fondo de un gabinete
    function fondo(n) { return n.py + (n.art.cuerpo.y + n.art.cuerpo.h) * (n.ep || e); }
    function receta(n, ep) { return Math.round(ep * (n.z || 1) * 1e4) / 1e4; }

    /* la pared, sus pisos y sus cortes */
    caja('fa', 'm', x0, yT, x1 - x0, -yT); obst([x0 - 0.5, yT, 1, -yT], 'muro'); obst([x1 - 0.5, yT, 1, -yT], 'muro');
    R.niv.forEach(function (y) { trazo('fa', 'f', 's', [x0, -y, x1, -y, x0, -y + 4, x1, -y + 4]); obst([x0, -y - 0.5, x1 - x0, 5], 'losa'); });
    var K = R.C.map(function (c) {
      var k = corteCasa([c.x0, c.y0, c.x1, c.y1], R.GM, c.piso, vol), a = R.GM + 6, h = c.y1 - c.y0, w = c.x1 - c.x0; k.c = c;
      [[c.x0 - 3, c.y0, a, h], [c.x1 - R.GM - 3, c.y0, a, h], [c.x0, c.y0 - 3, w, a]].concat(c.piso ? [] : [[c.x0, c.y1 - R.GM - 3, w, a]]).forEach(function (b) { obst(b, 'corte'); }); return k;
    });

    /* los equipos, con su nombre */
    N.forEach(function (n) {
      var c, ep = n.ep || e, y, xs, rd, bx, by; if (n === T.util && !R.util9) return;
      if (n === T.util && T.aereo) { n.dib = { f: n.dib.f, o: { alto: n.palo } }; n.art = arte(n); n.h = n.art.h * ep; n.w = n.art.w * ep; n.top = n.h - 4 * ep; }
      c = n.art.cuerpo; n.px = n.x - (n === T.util && T.aereo ? 24 : c.x + c.w / 2) * ep; n.py = n.t.y0 - n.top; xs = n.px + (c.x + c.w / 2) * ep; y = n.py + (c.y + c.h / 2) * ep;
      rd = { f: n.dib.f, o: H.recetaDe(n.dib.o), e: receta(n, ep), s: r1(L * 10) / 10, m: n.max }; if (n.ex) rd.ex = 1; if (n.esp1) rd.esp = 1;
      if (n.blk.R.length) {
        if (n === T.util && T.aereo) { rd.an = 'i'; bx = n.x + 9 * ep; by = -n.blk.h - Math.max(40 * e, R.junto + 9); }      // (R.junto: hasta dónde llega el nombre del equipo que tiene al lado: a la misma altura se leían juntos)
        else if (n.pos === 'aba') { rd.an = 'c'; bx = n.gl ? n.x + n.nx : n.x - n.blk.w / 2; by = (n.dib.f === 'ev' ? n.py + n.h : fondo(n)) + (n.gl ? 5 : 6); }
        else if (n.pos !== 'lado') { rd.an = 'c'; rd.ab = 1; bx = n.x - n.blk.w / 2; by = n.py - 6 - n.blk.h; }
        else { rd.an = n.sb > 0 ? 'i' : 'd'; bx = n.sb > 0 ? n.x + n.dd + n.hue : n.x - n.di - n.hue - n.blk.w; by = cy(n) - 2; }
        n.bx = bx; n.by = by; rd.lx = r1((rd.an === 'c' ? bx + n.blk.w / 2 : rd.an === 'd' ? bx + n.blk.w : bx) - xs); rd.ly = r1((rd.ab ? by + n.blk.h : by) - y); obst([bx, by, n.blk.w, n.blk.h], 'txt', 'n:' + n.id); top = Math.min(top, by - 1);
      }
      Z.eq.push({ k: n.clave, c: 'symbols', key: n.key, x: xs, y: y, rd: rd, le: n.le, n: n });
      H.cajas(n, ep).forEach(function (b) { obst(b, b[4] || 'eq', n); });
    });
    var g = R.gut, cj = R.caja, S9; function r4(v) { return Math.round(v * 1e4) / 1e4; }
    if (g) { Z.eq.push(g.k = { k: 'gut', c: 'symbols', key: 'rd_eq', x: (g.x0 + g.x1) / 2, y: -g.y + 3 * g.e, rd: { f: 'gutter_liso', o: { w: r1(g.w) }, e: r4(g.e), s: r1(L * 10) / 10, m: 200, an: 'c', lx: 0, ly: r1(3 * g.e + 5) }, le: EXT.gut }); obst([g.x0, -g.y, g.x1 - g.x0, 6 * g.e], 'eq', 'gut'); }
    if (cj) {
      S9 = cj.S; if (R.PS) cj.d9 = 4 * cj.e + R.anchoT(E.filter(function (q) { return q.m === 'sube'; })[0]) / 2 + 3;      // (en la pared del servicio su nombre va del lado de la compañía, por debajo del tubo que le entra)
      Z.eq.push({ k: 'caja', c: 'symbols', key: 'rd_eq', x: cj.x, y: -cj.y - cj.h / 2, rd: mez({ f: 'caja_cia', o: {}, e: r4(cj.e), s: r1(L * 10) / 10, m: r1(S9.w + 4) }, R.PS ? { an: 'd', lx: r1(-cj.w / 2 - 7), ly: r1(cj.d9 - cj.h / 2) } : cj.solo ? { an: 'i', lx: r1(cj.w / 2 + 7), ly: r1(-cj.h / 2) } : { an: 'd', ab: 1, lx: r1(cj.w / 2), ly: r1(-cj.h / 2 - 4) }), le: EXT.caja });
      cj.t = R.PS ? [cj.x - cj.w / 2 - 7 - S9.w, -cj.y - cj.h + cj.d9] : cj.solo ? [cj.x + cj.w / 2 + 7, -cj.y - cj.h] : [cj.x + cj.w / 2 - S9.w, -cj.y - cj.h - 4 - S9.h]; obst([cj.x - cj.w / 2, -cj.y - cj.h, cj.w, cj.h], 'eq', 'n:caja'); obst([cj.t[0], cj.t[1], S9.w, S9.h], 'txt', 'n:caja');      // (cj.t: dónde va su nombre)
    }

    /* los edificios aparte, en corte: sus muros, su piso, su techo y su nombre */
    function techo(en, a, b, y, tj) {      // cuatro aguas vistas de frente
      var c = Math.min(tj * 2.6, (b - a) * 0.36), i, S = []; trazo(en, 'g', 'c', [a, y - 4, a + c, y - 4 - tj, b - c, y - 4 - tj, b, y - 4]);
      for (i = 1; i < 5; i++) S.push(a + c * i / 5 + 3, y - 4 - tj * i / 5, b - c * i / 5 - 3, y - 4 - tj * i / 5); trazo(en, 'f', 's', S); caja(en, 'm', a - 1.5, y - 4, b - a + 3, 4); obst([a - 1.5, y - 4 - tj, b - a + 3, tj + 4], 'losa');
    }
    function techoPlano(en, a, b, y, tj) { caja(en, 'm', a, y - 4 - tj, b - a, tj + 4); caja(en, 'g', a - 2, y - 7 - tj, b - a + 4, 3); obst([a - 2, y - 7 - tj, b - a + 4, tj + 7], 'losa'); }      // el pretil de frente, con su remate
    R.edi.forEach(function (b) {
      var en = 'ed:b:' + b.id, a = b.x0 - PW, w = b.x1 - b.x0 + 2 * PW;
      [a, b.x1].forEach(function (x) { caja(en, 'm', x, -b.h, PW, b.h); trazo(en, 'f', 'r', [x, -b.h, PW, b.h, 5.6]); obst([x, -b.h, PW, b.h], 'muro'); });
      trazo(en, 'f', 'r', [a, 0, w, LO, 9]); trazo(en, 'g', 'l', [a, 0, a + w, 0]); trazo(en, 'm', 'l', [a, LO, a + w, LO]); obst([a, -0.5, w, LO + 1], 'losa');
      if (b.o.g === 'zap') (function (x, y) {      // la zapata del otro muro, sin hilo ni número: se va con el edificio. (La del hilo es una pieza aparte)
        caja(en, 'm', x, y, 18 * e, 14 * e); trazo(en, 'f', 's', [x + e, y + 14 * e, x + 17 * e, y, x, y + 7.7 * e, x + 9 * e, y, x + 9 * e, y + 14 * e, x + 18 * e, y + 6.3 * e]); [5, 11].forEach(function (d) { caja(en, 'm', x + d * e, y + 6 * e, 2 * e, 2 * e); });
      })((b.gs > 0 ? b.x0 - PW / 2 : b.x1 + PW / 2) - 9 * e, LO);
      techo(en, a - 9, a + w + 9, -b.h, b.tj); top = Math.min(top, -b.h - b.tj - 6); texto('piso:b:' + b.id, vol ? b.x1 - 7 - b.nom.w : b.x0 + 7, -b.h + 6, b.nom);
    });

    /* LOS TUBOS. La punta sale siempre de la boca de verdad del dibujo */
    function lado(n, s) { return n.x + s * n.cw / 2; }
    function yBoca(n) { return n.py + (n.art.entra.arriba[0] || { y: 0 }).y * e; }
    function bocaX(n) { return n.px + n.art.entra.arriba[0].x * e; }
    function deLado(n, s) { return fondo(n) - n.h * (R.conPal(n, s) ? 0.2 : 0.5); }      // por dónde le entra un tubo a un desconectivo por el lado s: a media altura o, si ahí está su palanca, por debajo de ella
    function yCosta(n, z) { var b = n.art.entra.izq[0]; return n.py + (b ? b.y : n.art.h * z) * e; }
    // de xw (pegado a la pared) a la boca del equipo b, que queda hacia s: por su costado, o por arriba si solo tiene esa. El que no es el primero, a ras del suelo por detrás de los que están delante
    function entraPatio(q, xw, s) {
      var b = q.a, yb = yCosta(b, 0.6), x8 = b.x - s * (b.ent || b.cw / 2 + 9), xu = b.uno ? b.px + b.art.entra.arriba[0].x * e : 0, yu = b.uno ? Math.min(yBoca(b) - 9, -14) : 0; if (b.uno && R.G.pared >= 3 && (b.x - xu) * s < -2) yu = Math.min(yu, -b.base - b.h - 5);      // (la bomba, con el motor del otro lado: por encima de ella, no por delante de su colador)
      if (!b.lejos) return b.uno ? [[xw, yu], [xu, yu], [xu, yBoca(b)]] : [[xw, yb], [lado(b, -s), yb]];
      return [[xw, -q.hg], [x8, -q.hg]].concat(b.uno ? [[x8, yu], [xu, yu], [xu, yBoca(b)]] : [[x8, yb], [lado(b, -s), yb]]);
    }
    // el final de uno que llega por arriba: a la boca de su equipo, o a su costado
    function alPatio(q) { var b = q.a, y; if (q.xw != null) return entraPatio(q, q.xw, b.x > q.xw ? 1 : -1); if (b.uno) return [[q.xb, yBoca(b)]]; y = yCosta(b, 0.5); return [[q.xb, y], [lado(b, q.xb < b.x ? -1 : 1), y]]; }
    function deCaja(q) { var a = q.de; return q.cl ? [[lado(a, 1), a.t.y0 - q.yL], [q.xa, a.t.y0 - q.yL]] : [[q.xa, cy(a)]]; }      // de dónde sale uno que va por arriba: del tope o, del medidor con la caja de la compañía encima, de su costado
    function ruta(q) {      // → [{ p: sus puntos, c0, c1: si lleva conector en cada punta, v: el grade, z: el techo }]: un tramo, o los dos del gutter
      var a = q.de, b = q.a, s = a.x < b.x ? 1 : -1, m = R.caja, y, P, x9, v = [], c0 = 1, c1 = 1, abajo;
      if (q.m === 'nip' || q.m === 'muE' && q.nip) return [{ p: [[lado(a, s), -q.y], [lado(b, -s), -q.y]] }];
      if (q.m === 'pega' && b.uno) return [{ p: [[a.x, cy(a)], [a.x, yBoca(b) - 9], [bocaX(b), yBoca(b) - 9], [bocaX(b), yBoca(b)]] }];
      if (q.m === 'pega') { y = (Math.max(cy(a), cy(b)) + Math.min(fondo(a), fondo(b))) / 2; if (R.conPal(a, s)) y = Math.max(cy(b) + 3, Math.min(fondo(b) - 3, deLado(a, s))); return [{ p: [[lado(a, s), y], [lado(b, -s), y]] }]; }
      if (q.m === 'gut') return [{ p: [[q.xa, fondo(a)], [q.xa, -g.y]], c1: R.PS }, { p: [[q.xb, -g.y], [q.xb, fondo(b)]], c0: R.PS }];      // (en la pared del servicio, con su conector también en el gutter, como en la hoja aprobada)
      if (q.m === 'lat') {      // de los apilados en un edificio aparte, el de más abajo sale por su fondo y los otros por su costado
        abajo = (a.zz !== 'muroE' || a.oE === 0) && entraPatio(q, a.x, s)[0][1] > fondo(a) + 3; x9 = abajo ? a.x : a.x + s * (a.w / 2 + 5 + 6 * Math.max(0, (a.oE || 0) - 1));      // (a uno con su boca más alta que ese fondo, una manejadora, tampoco le baja: subía por dentro del desconectivo)
        if (abajo && a.bt.length > 1) x9 = q.xa;      // (al que le llega el suyo por debajo: cada uno por su boca)
        y = deLado(a, s); return [{ p: (abajo ? [[x9, fondo(a)]] : [[lado(a, s), y], [x9, y]]).concat(entraPatio(q, x9, s)) }];
      }
      if (q.m === 'bajo') {      // del fondo del panel, derecho a lo de su lado: al fondo de un desconectivo, o al costado de un equipo (si su boca queda más alta que ese fondo, sube junto a él)
        if (!esPatio(b)) return [{ p: [[q.xa, fondo(a)], [q.xa, -q.hr], [q.xb, -q.hr], [q.xb, fondo(b)]] }];
        P = entraPatio(q, q.xa, s); if (P[0][1] > (a.spdO ? -R.spdAba(a, q) : fondo(a) + 6)) return [{ p: [[q.xa, fondo(a)]].concat(P) }];
        x9 = b.x - s * (b.ent || b.cw / 2 + 9); return [{ p: [[q.xa, fondo(a)], [q.xa, -q.hr], [x9, -q.hr], [x9, P[0][1]]].concat(P.slice(1)) }];
      }
      if (q.m === 'muE') { y = deLado(b, -s); return [{ p: [[q.xa, cy(a)], [q.xa, -q.yc], [q.xb, -q.yc], [q.xb, y], [lado(b, -s), y]] }]; }
      if (q.m === 'sup' || q.m === 'supP') {
        P = deCaja(q).concat([[q.xa, a.t.y0 - q.yc], [q.xb, a.t.y0 - q.yc]]); if (q.m === 'supP' || b.lado || b.uno) return [{ p: P.concat(alPatio(q)) }]; P.push([q.xb, cy(b)]); return [{ p: P }];
      }
      if (q.m === 'tec') {
        y = a.t.y0 - q.yc; P = deCaja(q).concat([[q.xa, y]]); x9 = b.x - b.di - 5;
        if (b.k === 'local') P.push([q.xb, y], [q.xb, fondo(b)]); else if (b.uno) P.push([x9, y], [x9, yBoca(b) - 9], [q.xb, yBoca(b) - 9], [q.xb, yBoca(b)]); else P.push([q.xb, y], [q.xb, yCosta(b, 0.5)], [lado(b, -1), yCosta(b, 0.5)]); return [{ p: P }];
      }
      if (q.m === 'pila') return [{ p: [[q.xa, cy(a)], [q.xa, fondo(b)]] }];
      if (q.m === 'sub' || q.m === 'supB') {      // de abajo hacia arriba: P. A uno de una sola boca se le entra por ella
        P = [[q.xl, q.y1]]; if (q.m === 'sub') P = (q.cl && q.lo === a ? deCaja(q) : [[q.xl, b.uno && q.lo === b ? yBoca(b) : cy(q.lo)]]).concat(P);
        if (q.pozo != null) P.push([q.pozo, q.y1], [q.pozo, q.y2], [q.xh, q.y2]); else P.push([q.xh, q.y1]);
        if (b.uno && q.hi === b) P.push([q.xh, yBoca(b) - 9], [bocaX(b), yBoca(b) - 9], [bocaX(b), yBoca(b)]); else P.push([q.xh, fondo(q.hi)]);
        if (q.lo !== a) P.reverse(); return [{ p: q.m === 'supB' ? P.concat(alPatio(q)) : P }];
      }
      if (q.m === 'sot') {
        P = [[a, q.xa], [b, q.xb]].map(function (z, i) { var n = z[0], y; if (q.cos && n.k === 'ats') { y = fondo(n) - Math.min(9, n.h * 0.15); return [[lado(n, -1), y], [z[1], y], [z[1], 0], [z[1], q.hh]]; } y = esPatio(n) || n === T.util || n.k === 'gen' ? 0 : fondo(n); if (y < -2) return [[z[1], y], [z[1], 0], [z[1], q.hh]]; if (i) c1 = 0; else c0 = 0; return [[z[1], 0], [z[1], q.hh]]; });
        P = P[0].concat(P[1].reverse()); if (P[1][1] === 0) v.push(0); if (P[P.length - 2][1] === 0) v.push(P.length - 2); return [{ p: P, v: v, c0: c0, c1: c1 }];
      }
      if (q.m === 'sube') { y = -(m.y + m.h - 4 * m.e); return [{ p: [[q.xa, 0], [q.xa, q.hh], [q.xr, q.hh], [q.xr, 0], [q.xr, y], [m.x - m.w / 2, y]], v: [3, 4], c0: 0 }, { p: [[m.x, -m.y], [m.x, cy(b)]] }]; }
      if (q.m === 'corte') return [{ p: [[q.xb, 36], [q.xb, 0], [q.xb, fondo(b)]], c0: 3, v: [1] }];
      if (q.m === 'aereo') { m = R.mufa; return R.plano ? [{ p: [[m.x, m.y - 0.5], [m.x, cy(b)]], c0: 0 }] : [{ p: [[m.x, m.y - 0.5], [m.x, yT - 4 - tj * 0.42], [m.x, yT], [m.x, cy(b)]], z: [1], c0: 0 }]; }      // (con techo de agua, un tramo queda escondido; con techo plano va por delante)
      return [];
    }
    function limpia(P) {      // sin puntos repetidos ni a mitad de una recta
      P = P.filter(function (p, i) { return !i || Math.abs(p[0] - P[i - 1][0]) > 0.05 || Math.abs(p[1] - P[i - 1][1]) > 0.05; });
      return P.filter(function (p, i) { var a = P[i - 1], b = P[i + 1]; return !a || !b || !(Math.abs(a[0] - p[0]) < 0.05 && Math.abs(b[0] - p[0]) < 0.05 || Math.abs(a[1] - p[1]) < 0.05 && Math.abs(b[1] - p[1]) < 0.05); });
    }
    var TU = R.TU = [];
    E.forEach(function (q) {
      var t = ruta(q); if (!t.length) { fal.push('sin tubo ' + q.id); return; } q.dw = q.m === 'aereo' ? R.mufa.d : R.dw(q); q.dt = q.m === 'aereo' ? R.mufa.d : R.anchoT(q); if ((q.m === 'sot' || R.PS && q.m === 'corte') && g) q.tras = (q.tras || []).concat('gut');      // (uno enterrado que baja por detrás del gutter)
      q.trz = t.map(function (z) { return { pts: z.v || z.z ? z.p : limpia(z.p), z: z.z || null, v: z.v, c0: z.c0 != null ? z.c0 : 1, c1: z.c1 != null ? z.c1 : 1 }; });
      q.trz.forEach(function (z, j) { TU.push({ q: q, pts: z.pts, z: z, d: q.dt, id: q.id + (j ? ':' + (j + 1) : ''), j: j, g: q.id }); });
    });
    function capa9(q) { return q.m === 'sot' ? 0 : R.PS && q.m === 'aereo' ? 2 : 1; }      // (en la pared del servicio la bajada del poste va por delante de los que cruzan: por detrás se veía a pedacitos)
    TU.sort(function (a, b) { return capa9(a.q) - capa9(b.q) || (a.q.yc || 0) - (b.q.yc || 0); });
    function cruce(a, b) { var h = a.v ? b : a, v = a.v ? a : b; if (a.v !== b.v && v.x > h.a + 0.5 && v.x < h.b - 0.5 && h.y > v.a + 0.5 && h.y < v.b - 0.5) { R.X.push([v.x, h.y]); R.cruces++; } }
    TU.forEach(function (t, k) {
      var q = t.q, s = H.segs2(t.pts), S = H.segCajas(t.pts, t.d), rd = { t: 'tubo', d: r1(q.dw * 100) / 100, r: r1(Math.max(6, Math.min(15, 4 * q.dw))), de: q.m === 'aereo' ? 'mufa' : q.m === 'gut' && t.j ? 'gut' : q.m === 'sube' && t.j ? 'caja' : q.de.clave, a: q.m === 'gut' && !t.j ? 'gut' : q.m === 'sube' && !t.j ? 'caja' : q.a.clave }, tr;
      TU.slice(0, k).forEach(function (p) { if (p.g !== t.g) H.segs2(p.pts).forEach(function (a) { s.forEach(function (b) { cruce(a, b); }); }); });
      if (q.cable) rd.cab = 1; if (q.sets > 1 && !q.sv) { rd.s = q.sets; rd.sp = r1(R.sep(q) * 10) / 10; } if (t.z.v) rd.v = t.z.v; if (t.z.z) rd.z = t.z.z; ['c0', 'c1'].forEach(function (c) { if (t.z[c] === 3) rd[c] = 3; else if (t.z[c] === 1 && q.dw >= 2) rd[c] = 1; });
      // por detrás de quién pasa: en la pantalla lo tapa el equipo; en el DXF, que no pinta blanco, se corta ahí
      tr = (q.tras || []).filter(function (n) { return O.some(function (o) { return o.q === n && (o.t === 'eq' || o.t === 'pad') && S.some(function (c) { return toca(c, o.b, 0); }); }); }).map(function (n) { return n.clave || n; }); if (tr.length) rd.tr = tr;
      Z.tu.push({ k: 't:' + t.id, c: 'areas', pts: t.pts, rd: rd }); t.cj = S;
    });
    TU.forEach(function (t) { t.cj.forEach(function (c) { obst(c, 'tubo', t.q); bot = Math.max(bot, c[1] + c[3] + 2); }); });

    /* EL PROTECTOR CONTRA PICOS (SPD), como en la hoja aprobada: una cajita un poco más chica que lo demás de esa pared, pegada a su equipo con un niple corto, y su nombre al lado. Del panel cuelga por el lado del módulo (su sitio
       se lo guardó `fondoPared`). El ATS lleva todas sus bocas por debajo: ahí va a su costado, hacia el medidor. Si algo estorba, el primer sitio que quede limpio. No lleva número: lo suyo lo dice la nota de su equipo */
    function ponSpd(n) {
      if (!n.spdK) return; var u = r4(R.ew * SPDZ), w = 6 * u, h = 9 * u, k = 1.2 * u, S = suelto([EXT[n.spdK].nom], L * 1.28, 1), yf = fondo(n), A = [], C = [], ok = null, i, rd;
      if (n.spdO) A.push([n.x + n.spdO * R.ew, 0]); for (i = 6; i >= -6; i -= 0.5) A.push([n.x + i * R.ew, 0]); [1, -1].forEach(function (s) { for (i = 0; i < n.h - h; i += 4) C.push([lado(n, s) + s * (k + w / 2), s, i]); }); C = n.k === 'ats' ? C.concat(A) : A.concat(C);
      function nombre(x, y, s) {      // al lado, hacia afuera; si no, debajo; si no, del otro lado
        var X = []; [s, 0, -s].forEach(function (z) { if (z) [0, 2, 4, -2, -4, 7, -7, 10, 14].forEach(function (d) { X.push([z > 0 ? x + w / 2 + 3.5 : x - w / 2 - 3.5 - S.w, y - S.h / 2 + d, z]); }); else X.push([x - S.w / 2, y + h / 2 + 3, 0]); });
        return X.filter(function (c) { return c[1] + S.h < -3 && libre([c[0], c[1], S.w, S.h], 1.6); })[0];
      }
      C.some(function (c) {
        var s = c[1], y = s ? yf - c[2] - h / 2 : yf + k + h / 2, t; if (y + h / 2 > -6 || !libre([c[0] - w / 2 - (s > 0 ? k : 0), y - h / 2 - (s ? 0 : k), w + (s ? k : 0), h + (s ? 0 : k)], 1.6, n)) return false;
        t = nombre(c[0], y, s || (c[0] < n.x ? -1 : 1)); if (t) ok = [c[0], y, s, t]; return !!t;
      });
      if (!ok) { fal.push('el SPD'); ok = [A[0][0], yf + k + h / 2, 0, [A[0][0] + w / 2 + 3.5, yf + k + h / 2 - S.h / 2, 1]]; }
      rd = { f: 'spd', o: ok[2] ? { sb: ok[2] > 0 ? 1 : 2 } : {}, e: u, s: r1(L * 10) / 10, m: Math.max(60, Math.ceil(S.w + 4)), an: ok[3][2] ? ok[3][2] > 0 ? 'i' : 'd' : 'c' }; rd.lx = r1(ok[3][0] + (ok[3][2] ? ok[3][2] > 0 ? 0 : S.w : S.w / 2) - ok[0]); rd.ly = r1(ok[3][1] - ok[1]);
      if (n.ex) rd.ex = 1; Z.eq.push({ k: n.spdK, c: 'symbols', key: 'rd_eq', x: ok[0], y: ok[1], rd: rd, le: EXT[n.spdK] }); obst([ok[0] - w / 2, ok[1] - h / 2, w, h], 'eq', n.spdK); obst([ok[3][0], ok[3][1], S.w, S.h], 'txt', n.spdK);
    }
    N.forEach(function (n) { if (n.k !== 'ats') ponSpd(n); });

    /* los letreros: el de la pared en la primera esquina libre, el del gutter y el de cada nivel */
    (function () {
      var a = x0 + 9, b = x1 - 9 - R.lab.w, X = vol ? [b, a] : [a, b], x, ok = null; for (x = a; x < b; x += 6) X.push(vol ? b - (x - a) : x);
      X.some(function (x) { if (libre([x, yT + 6, R.lab.w, R.lab.h], 2)) ok = x; return ok != null; }); if (ok == null) fal.push('letrero de la pared'); texto('piso:fa', ok == null ? X[0] : ok, yT + 6, R.lab);
    })();
    if (R.gG) obst([R.va.x - 1, -g.y + 6 * g.e, 2, g.y - 6 * g.e], 'gec', 'n:tierra');
    if (g) (function () {      // debajo, si no pisa el suelo; si no, encima
      var b = suelto([EXT.gut.nom], L * 1.28, 1), cx = (g.x0 + g.x1) / 2, yg = -g.y + 3 * g.e, X = [], x, ok = null; for (x = g.x0; x <= g.x1 - b.w + 1; x += 4) X.push(x); if (!X.length) X.push(cx - b.w / 2); X.sort(function (p, q) { return Math.abs(p + b.w / 2 - cx) - Math.abs(q + b.w / 2 - cx); });
      [-g.y + 6 * g.e + 5, -g.y - 5 - b.h].some(function (y, i) { if (!i && y + b.h > -3) return false; return X.some(function (x) { if (libre([x, y, b.w, b.h], 1.5)) ok = [x, y, i]; return !!ok; }); });
      if (!ok) { fal.push('letrero del gutter'); ok = [X[0], -g.y - 5 - b.h, 1]; } g.k.rd.lx = r1(ok[0] + b.w / 2 - cx); g.k.rd.ly = r1(ok[1] + (ok[2] ? b.h : 0) - yg); if (ok[2]) g.k.rd.ab = 1; g.k.rd.m = Math.max(200, Math.ceil(b.w + 4)); g.bl = [ok[0], ok[1], b.w, b.h]; obst(g.bl, 'txt', 'gut');
    })();
    N.forEach(function (n) { if (n.k === 'ats') ponSpd(n); });      // (después del nombre del gutter, que a veces solo cabe ahí arriba)
    if (R.nom.length > 1) R.nom.forEach(function (z, i) {
      var S = suelto(['LEVEL ' + (i + 1)], L, 1), ok = null, x, x9, y;
      [6, 8 + S.h, 10 + 2 * S.h].forEach(function (dy) { y = z[1] + dy; for (x = x0 + 9; x < x1 - 9 - S.w && !ok; x += 6) { x9 = vol ? x0 + x1 - x - S.w : x; if (libre([x9, y, S.w, S.h], 2)) ok = [x9, y]; } });
      if (!ok) { fal.push('letrero LEVEL ' + (i + 1)); ok = [x0 + 9, z[1] + 6]; } texto('piso:n' + (i + 1), ok[0], ok[1], S);
    });

    /* la mufa y los tres cables, con 17 puntos de caída como mucho */
    if (R.mufa) (function () {
      var ma = R.mufa, d = red(ma.d / e), c = arte({ dib: { f: 'mufa_plana', o: { d: d } } }).cuerpo, u = R.util9, ptx = u.dib.f === 'poste', A = [u.px + (ptx ? 66 : 33.8) * u.ep, u.py + (ptx ? 63 : 46) * u.ep], B = ma.anc, i, a, b;
      Z.eq.push({ k: 'mufa', c: 'symbols', key: 'rd_mufa', x: B[0] + (c.x + c.w / 2) * e, y: ma.y + (c.y + c.h / 2 - 30) * e, rd: { f: 'mufa_plana', o: { d: d }, e: e }, le: {} }); obst([B[0], ma.y - 30 * e - H.cabezaMufa(d) * e, 30 * e, 30 * e + H.cabezaMufa(d) * e], 'mufa', 'mufa');
      var cb = { t: 'caida', n: 3, a0: r1((ptx ? Math.max(1.3, 2 / u.ep) : 4) * u.ep * 10) / 10, a1: r1(Math.max(1, 1.8 / e) * e * 10) / 10, p1: -0.18, de: 'util', a: 'mufa' }, me; if (ptx) cb.p0 = 1; Z.hi.push({ k: 'h:caida', c: 'areas', pts: [A, B], rd: cb }); me = H.cableDe(A, B, cb, 1, 1);
      R.cable = function (t) { var s = 1 - t, c = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; return [0, 1].map(function (j) { return suma([0, 1, 2, 3], function (i) { return c[i] * me[i][j]; }); }); };      // un punto del cable de en medio for (i = 0; i < 6; i++) { a = R.cable(i / 6); b = R.cable((i + 1) / 6); obst([a[0], Math.min(a[1], b[1]) - 5 * u.ep, b[0] - a[0], 10 * u.ep], 'cable', 'n:util'); }
    })();
    /* la tierra del servicio: sus varillas o, sin saberlas, el signo */
    var va = R.va, y9, ar, me, g0; function signo(k, x, y, le, p) { Z.eq.push({ k: k, c: 'symbols', key: 'rd_tierra', x: x, y: y, rd: { f: 'signo', o: p && Math.abs(p[0] - x) < 0.3 ? H.hiloSigno(-p[1], e, y - 3) : {}, e: 1 }, le: le }); }      // (p: de dónde baja su hilo. De un gabinete parado en el piso, por delante de su losa)
    // de su gabinete derecho a tierra o, si ahí hay un tubo, corrido hasta x9 antes de llegar al suelo
    function baja9(p, x9, y) { var m = -Math.min(5 * e, -p[1] * 0.6); return Math.abs(x9 - p[0]) < 0.3 ? [p, [p[0], y]] : [p, [p[0], m], [x9, m], [x9, y]]; }      // (de uno parado en el piso, por debajo de él)
    function hilo(k, P, de, a) { Z.hi.push({ k: k, c: 'areas', pts: P, rd: { t: 'hilo', r: 5, de: de, a: a } }); }
    if (va) {
      y9 = R.gG ? -g.y + 6 * g.e : fondo(R.G0); g0 = R.gG ? 'gut' : R.G0.clave; if (!R.gG) obst([va.x - 1, y9, 2, -y9], 'gec', 'n:tierra');
      if (!va.n) { hilo('h:gec', baja9([va.x, y9], va.x1, 12), g0, 'tierra'); signo('tierra', va.x1, 15, T.tierra, [va.x, y9]); obst([va.x1 - 5.5, 12, 11, 7, 'sig'], 'var', 'n:tierra'); }
      else {
        ar = arte({ dib: { f: va.n > 1 ? 'varilla2' : 'varilla1', o: {} } }); me = H.cableTierra(-y9, va.e, 0); hilo('h:gec', [[va.x, y9], [va.x, me ? -me.h : -7.9 * va.e]], g0, 'tierra');
        Z.eq.push({ k: 'tierra', c: 'symbols', key: 'rd_tierra', x: va.x + va.s * (ar.w / 2 - 7) * va.e, y: (-8 + ar.h / 2) * va.e, rd: mez({ f: va.n > 1 ? 'varilla2' : 'varilla1', o: me ? { sb: me.o } : {}, e: r4(va.e) }, va.s < 0 ? { esp: 1 } : {}), le: T.tierra });
        [7.5].concat(va.n > 1 ? 79.5 : []).forEach(function (d) { obst([va.x + (va.s * d - 3.5) * va.e, 1, 7 * va.e, 38 * va.e], 'var', 'n:tierra'); }); if (va.n > 1) obst([Math.min(va.x + va.s * 7 * va.e, va.x + va.s * 79 * va.e), 3 * va.e, 72 * va.e, 6 * va.e], 'gec', 'n:tierra');
      }
    }
    /* de la compañía no se sabe cómo llega: el tubo cortado bajo tierra, y su nombre. Nunca un poste ni un pad */
    var qc = T.util && !R.util9 && E.filter(function (q) { return q.m === 'corte'; })[0], izq, yu;
    if (qc) {
      S9 = suelto(['UTILITY'], L * 1.28, 1); izq = qc.xb - 11 - S9.w >= 2; [8, 14, 22, 30].some(function (y) { yu = y; return [izq, !izq].some(function (i) { var x = i ? qc.xb - 9 - S9.w : qc.xb + 9; if (x < 2 || !libre([x, 36 + y, S9.w, S9.h], 3)) return false; izq = i; return true; }); });
      Z.eq.push({ k: 'util', c: 'symbols', key: 'rd_util', x: qc.xb, y: 36, rd: { f: 'corte', o: {}, e: 1, s: r1(L * 10) / 10, m: 120, an: izq ? 'd' : 'i', lx: izq ? -9 : 9, ly: yu }, le: T.util.le });
      obst([qc.xb - 9, 33, 18, 7], 'var', qc); if (R.G.pared >= 3) obst([qc.xb - R.anchoT(qc) / 2, 33, R.anchoT(qc), 7, 'sig'], 'var', qc);      // (el segundo: ningún tubo le pasa por encima)
      obst([izq ? qc.xb - 9 - S9.w : qc.xb + 9, 36 + yu, S9.w, S9.h], 'txt', 'n:util'); bot = Math.max(bot, 38 + yu + S9.h);
    }

    /* LOS NÚMEROS. Cada uno, donde no toque nada; su raya tampoco. c = [x, y] o, con raya, [x, y, a dónde llega] */
    function hayNum(k) { return NUM[k] != null; }
    function ponNum(k, n, c, q) {
      var rd = { r: r1(rb * 10) / 10 }; if (c.length > 2) rd.l = [r1(c[2] - c[0]), r1(c[3] - c[1])]; obst([c[0] - rb, c[1] - rb, 2 * rb, 2 * rb], 'bur', q || k);
      Z.bu.push({ k: k, c: 'symbols', key: 'rd_bur', x: c[0], y: c[1], rd: rd, le: { n: String(n) } }); top = Math.min(top, c[1] - rb - 1); bot = Math.max(bot, c[1] + rb + 1);
    }
    function busca(C, sinQ, no, cruza) {      // el primer sitio de C que sirve, o null. cruza: lo que su raya sí puede cruzar
      var ok = null; C.some(function (c) {
        var dx, dy, l, t; if (c[0] - rb < 0 || c[0] + rb > W || !libre([c[0] - rb, c[1] - rb, 2 * rb, 2 * rb], 1.4, null, no)) return false;
        if (c.length > 2) { dx = c[2] - c[0]; dy = c[3] - c[1]; l = Math.sqrt(dx * dx + dy * dy); for (t = rb + 1; t < l - 1; t += 2.5) if (!libre([c[0] + dx * t / l - 0.6, c[1] + dy * t / l - 0.6, 1.2, 1.2], 0.5, sinQ, cruza)) return false; } ok = c; return true;
      }); return ok;
    }
    function numera(k, C, ok, q) { if (!ok) { fal.push('burbuja ' + NUM[k]); ok = C[0]; } ponNum('n:' + k, NUM[k], ok, q); }      // el de un equipo; sin sitio, encima, y se dice
    // 1. la tierra de cada edificio aparte, con su número
    R.edi.forEach(function (b) {
      var n = b.tn, g = b.o.g, k, x = b.gx, x9, y, s = b.gs, xo, C = [], P, yl; if (!n) return; k = 'tierra:b:' + b.id;
      // de su fondo, al lado de los tubos; o de un costado, si por debajo no cabe
      P = [[x, fondo(n)]]; if (b.lat) { yl = fondo(n) - Math.min(6, n.h * 0.2); P = [[lado(n, s), yl], [x, yl]]; obst([Math.min(lado(n, s), x), yl - 1, Math.abs(x - lado(n, s)), 2], 'gec', 'n:' + k); }
      if (g === 'zap') {      // la zapata, debajo de los dos muros, y el hilo a una (la otra va con el edificio)
        xo = s > 0 ? b.x1 + PW / 2 : b.x0 - PW / 2; x9 = xo + (x < xo ? -3 : 3) * e; y = LO + 7 * e; [b.x0 - PW / 2, b.x1 + PW / 2].forEach(function (x) { obst([x - 9 * e, LO, 18 * e, 14 * e], 'var', 'n:' + k); });
        hilo('h:gec:' + n.clave, P.slice(0, -1).concat(baja9(P[P.length - 1], x9, y)), n.clave, k); Z.eq.push({ k: k, c: 'symbols', key: 'rd_tierra', x: xo, y: y, rd: { f: 'zapata', o: {}, e: r4(e) }, le: EXT[k] }); xo += s * 9 * e;
      } else { y = g === 'var' ? 16 : 12; x9 = b.gx9; hilo('h:gec:' + n.clave, P.slice(0, -1).concat(baja9(P[P.length - 1], x9, y)), n.clave, k); y += 3; signo(k, x9, y, EXT[k], P.length < 2 && P[0]); obst([x9 - 5.5, y - 3, 11, 7, 'sig'], 'var', 'n:' + k); obst([x9 - 1, -5 * e, 2, 5 * e + y - 3], 'gec', 'n:' + k); xo = x9 + s * 5.5; }
      obst([x - 1, P[P.length - 1][1], 2, -P[P.length - 1][1] - (Math.abs(x9 - x) < 0.3 ? 0 : 5 * e)], 'gec', 'n:' + k); x9 = g === 'zap' ? xo - s * 18 * e : x9 - s * 5.5;
      [12, 18, 26, 36].forEach(function (d) { [0, 8, 16, 26].forEach(function (dy) { C.push([xo + s * (d + rb * 0.6), y + dy, xo, y], [x9 - s * (d + rb * 0.6), y + dy, x9, y]); }); }); numera(k, C, busca(C, 'n:' + k, { losa: 1 }));
    });
    // 2. los equipos: al lado, con su raya; primero del lado sin niple. Si no, a sesgo
    N.forEach(function (n) {
      var C, ya, yb, h, y0, S, pis = n.dib.f === 'ev' ? 11.2 * e : 0; if (!hayNum(n.clave) || n === T.util && (T.aereo || !R.util9)) return; C = []; ya = cy(n); yb = fondo(n); h = n.cw / 2; y0 = n.pos === 'lado' && n.blk.R.length ? n.by + n.blk.h + rb + 4 : ya + Math.min(n.h * 0.45, 22); S = [n.sb || -1, -(n.sb || -1)];
      // la raya llega al cuerpo de verdad: el transformador de la compañía es más angosto arriba, y el motor de una bomba no llega al borde de su base (28/12/2026)
      var f0 = n.dib.f, z0 = ya + 4, z1 = yb - 4, bom = f0 === 'bomba'; if (f0 === 'padmount1') z0 = Math.max(z0, ya + 8.5 * n.art.h / n.art0.h * (n.ep || e)); if (bom) { z0 = ya + 10.6 * e; z1 = ya + 18.6 * e; }
      function borde9(s) { return h - (bom && s * (n.esp1 ? -1 : 1) > 0 ? 2 * e : 0); }
      S.forEach(function (s) { var y1 = R.conPal(n, s) ? Math.max(y0, ya + n.h * 0.62 + 4) : y0; [0, 7, 16, 28].forEach(function (d) { [0, 7, -7, 14, -14, 22, -22, 32, 44].forEach(function (dy) { var y = y1 + dy; C.push([n.x + s * ((s > 0 ? n.dd : n.di) + RAYA + d + rb), y, n.x + s * (pis && s > 0 ? pis : borde9(s)), pis && s > 0 ? ya + 8 * e : Math.max(z0, Math.min(z1, y))]); }); }); });      // (del lado de la pistola de un cargador, hasta ella: es parte de él)
      if (n.k === 'eq' || n.k === 'gen' || n === T.util) [-1, 1].forEach(function (s) { [6, 14, 24].forEach(function (d) { C.push([n.x + s * (h + d + rb * 0.6), ya + d * 0.4 + 6, n.x + s * borde9(s), Math.max(ya + 14, Math.min(z0, z1))]); }); });
      numera(n.clave, C, busca(C, n, null, n.mur ? { gec: 1 } : null) || busca([0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { var w = Math.PI / 4 * i + 0.4, c = Math.cos(w), s = Math.sin(w), m = (ya + yb) / 2; return [n.x + (h + 34) * c, m + (n.h / 2 + 30) * s, n.x + h * c, m + n.h / 2 * s]; }), n));
    });
    // 3. la compañía, en sus cables; la tierra, en el hilo entre las dos varillas; el gutter, al lado de su nombre
    if (hayNum('util') && qc) (function () { var x = qc.xb, C = [[x + 18 + rb, 40, x + 9, 37], [x + 30 + rb, 40, x + 9, 37], [x - 18 - rb, 46, x - 9, 37], [x, 52 + rb, x, 41]];
      // (sin caer sobre la varilla ni el signo de tierra, que con papel chico quedan al lado)
      if (R.G.pared >= 3) C = C.concat([[x - 18 - rb, 34, x - 9, 37], [x - 30 - rb, 34, x - 9, 37], [x + 18 + rb, 50, x + 9, 38]]).filter(function (c, i) { return !i || !O.some(function (o) { return o.t === 'var' && o.q !== qc && (toca([c[0] - rb, c[1] - rb, 2 * rb, 2 * rb], o.b, 1.4) || toca([Math.min(c[0], c[2]), Math.min(c[1], c[3]), Math.abs(c[0] - c[2]), Math.abs(c[1] - c[3])], o.b, 0.5)); }); }); numera('util', C, busca(C, 'n:util', { 'var': 1 })); })();
    if (hayNum('util') && R.cable) (function () { var C = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26].map(R.cable); numera('util', C, busca(C, null, { cable: 1 })); })();
    if (hayNum('tierra') && va) (function () {
      var C = [], t, ok, dos = va.n > 1;
      if (dos) for (t = 0.5; t < 0.9; t += 0.08) C.push([va.x + va.s * (7 + 72 * t) * va.e, 7 * va.e], [va.x + va.s * (7 + 72 * (1 - t)) * va.e, 7 * va.e]);
      else [1, -1].forEach(function (s) { [16, 24, 34].forEach(function (d) { var y = va.n ? Math.max(rb + 4, 14.5 * va.e) : 16, xr = va.x + va.s * 7 * va.e; C.push(va.n ? [xr + s * va.s * (rb + d - 7), y, xr, y] : [va.x + s * va.s * d, 16 + rb, va.x, y]); }); });      // (al lado de la varilla, no encima)
      ok = busca(C, 'n:tierra', dos ? { gec: 1, losa: 1 } : { 'var': 1 }) || busca(C.map(function (c) { return c.length > 2 ? [c[0], c[1] + 14, c[2], c[3]] : [c[0], c[1] + 14, c[0], 9 * va.e]; }), 'n:tierra'); numera('tierra', C, ok);
    })();
    if (hayNum('gut') && g) (function () {
      var y = -g.y + 3 * g.e, m = g.bl[1] + g.bl[3] / 2, C = [[g.bl[0] + g.bl[2] + 4 + rb, m], [g.bl[0] - 4 - rb, m]];
      [[g.x0, -1], [g.x1, 1]].forEach(function (z) { [RAYA, 18, 28].forEach(function (d) { [0, 8, -8, 16].forEach(function (dy) { C.push([z[0] + z[1] * (d + rb), y + dy, z[0], y]); }); }); }); numera('gut', C, busca(C, 'gut'), 'gut');
    })();
    // la caja de la compañía solo lleva número si él le escribió algo: al lado de su nombre, debajo, o del otro lado
    if (hayNum('caja') && cj) (function () {
      var x = cj.x + cj.w / 2, x0 = cj.x - cj.w / 2, y0 = -cj.y - cj.h, C = R.PS ? [[cj.t[0] + S9.w - rb, cj.t[1] + S9.h + 3 + rb], [cj.t[0] - 4 - rb, cj.t[1] + S9.h / 2]] : cj.solo ? [[x + 11 + S9.w + rb, y0 + S9.h / 2], [x + 7 + rb, y0 + S9.h + 3 + rb], [x + 7 + rb, y0 - 3 - rb]] : [[cj.t[0] - 4 - rb, cj.t[1] + S9.h / 2]];
      [RAYA, 18, 28].forEach(function (d) { [0.5, 0.2, 0.8].forEach(function (t) { C.push([x0 - d - rb, y0 + cj.h * t, x0, y0 + cj.h * t], [x + d + rb, y0 + cj.h * t, x, y0 + cj.h * t]); }); }); numera('caja', C, busca(C, 'n:caja'), 'n:caja');
    })();
    // 4. los tubos: encima de él, en su tramo más largo, a 5 pt de los codos y a más de 1/4" de un cruce. Si no, con raya. Los dos pedazos del gutter llevan el suyo
    function lejos9(c) { return !R.X.some(function (x) { return Math.abs(x[0] - c[0]) < H.CUARTO + 0.5 && Math.abs(x[1] - c[1]) < H.CUARTO + 0.5; }); }
    function numTubo(q, z, j) {
      var P = q.m === 'aereo' ? [[z.pts[0][0], yT], z.pts[z.pts.length - 1]] : z.pts, best = null, C = [], i, k, a, b, l, v, c, co;
      for (i = 1; i < P.length; i++) {
        a = P[i - 1]; b = P[i]; l = largoDe(a, b); v = esV(a, b);
        for (k = rb + 5; k <= l - rb - 5; k += 2) {
          c = [a[0] + (b[0] - a[0]) * k / l, a[1] + (b[1] - a[1]) * k / l]; co = Math.abs(k - l / 2) / l * 5 + (v ? 0.8 : 0) - Math.min(l, 160) / 40; if (best && co >= best.co) continue;
          if (q.m === 'sot' && Math.abs(c[1]) < rb + 4 || !lejos9(c) || !libre([c[0] - rb, c[1] - rb, 2 * rb, 2 * rb], 1.1, q)) continue; best = { co: co, c: c };
        }
      }
      if (!best) {
        for (i = 1; i < z.pts.length; i++) { a = z.pts[i - 1]; b = z.pts[i]; [0.5, 0.35, 0.65, 0.2, 0.8].forEach(function (t) { var x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; [7, 14, 24, 36, 50].forEach(function (d) { for (var g = 0; g < 12; g++) C.push([x + (rb + d) * Math.cos(Math.PI / 6 * g), y + (rb + d) * Math.sin(Math.PI / 6 * g), x, y]); }); }); }
        C.forEach(function (c) { c.d = largoDe(c, [c[2], c[3]]); }); C.sort(function (a, b) { return a.d - b.d; }); c = busca(C, q, null, q.m === 'pila' ? { gec: 1 } : null); if (c) best = { c: c };
      }
      if (!best) { fal.push('burbuja ' + q.n); best = { c: [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2] }; } ponNum('b:' + q.id + (j ? ':2' : ''), q.n, best.c, 'b' + q.n);
    }
    E.forEach(function (q) { if (q.n && q.trz) q.trz.forEach(function (z, j) { if (!j || q.m === 'gut') numTubo(q, z, j); }); });

    /* LOS BLOQUES, a su medida (8 x 16), a pedazos en escalera y al final: donde no hay nada. (En la pared del servicio, hiladas enteras hasta el techo: la de arriba quedaba con las juntas en el aire) */
    function bloques() {
      var n = (R.PS ? Math.round : Math.floor)(-yT / (8 * e)), hi = R.PS ? -yT / n : 8 * e, bl = 16 * e, F = [], S = [], V = O.filter(function (o) { return !(R.PS ? /^(muro|losa)$/ : /^(muro|losa|gec)$/).test(o.t); }), pg = R.afuera[0], c, x;
      function limpio(x, y) { return !K.some(function (k) { return dentroDe(k.f, x, y) || dentroDe(k.f, x + 5, y) || dentroDe(k.f, x - 5, y); }) && !V.some(function (o) { var m = o.t === 'txt' || o.t === 'bur' ? 6 : 3; return x > o.b[0] - m && x < o.b[0] + o.b[2] + m && y > o.b[1] - m && y < o.b[1] + o.b[3] + m; }); }
      function deArriba(x, y0, y1) { for (var y = y0 + 1; y < y1; y += 3) if (!limpio(x, y)) return false; return true; }      // la junta parada, entera
      function junta(c, a, b) {      // la raya de una hilada, de a hasta b, en los pedazos que queden libres
        var de = null, y = -c * hi, x, si, fin; a = Math.max(x0, a); b = Math.min(x1, b);
        for (x = a; x <= b + 0.01; x += 1.5) { si = limpio(x, y); fin = x + 1.5 > b + 0.01; if (si && de == null) de = x; if ((!si || fin) && de != null) { if (x - de > bl * 0.4) F.push([c, de, si ? x : x - 1.5]); de = null; } }
      }
      [[1, 3.9], [2, 2.6], [3, 0.9]].forEach(function (q) { junta(q[0], x0, x0 + q[1] * bl); junta(q[0], x1 - (q[1] + 0.6) * bl, x1); }); junta(4, x1 - 1.1 * bl, x1); [[1, 5.2], [2, 4.4], [3, 2.9], [4, 1]].forEach(function (q) { junta(n - q[0], x1 - q[1] * bl, x1); });      // las esquinas
      if (pg) { [[1, 4.6], [2, 3.4], [3, 2]].forEach(function (q) { junta(q[0], pg.x - q[1] * bl * 0.6, pg.x + q[1] * bl * 0.4); }); [[1, 3], [2, 2.6], [3, 1.4]].forEach(function (q) { junta(n - q[0], pg.x - q[1] * bl * 0.8 - 14, pg.x + q[1] * bl * 0.7 + 14); }); }      // y arriba y abajo de lo primero del servicio
      if (R.PS) [[1, 5], [2, 4.2], [3, 3], [4, 1.4]].forEach(function (q) { junta(n - q[0], x0, x0 + q[1] * bl); });      // y la esquina de arriba del lado de la compañía
      F.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); F = F.reduce(function (L, f) { var u = L[L.length - 1]; if (u && u[0] === f[0] && f[1] <= u[2] + 1) u[2] = Math.max(u[2], f[2]); else L.push(f); return L; }, []);      // (los solapados, en uno)
      function hay(c, x) { return c === 0 || c === n || F.some(function (f) { return f[0] === c && x > f[1] + 1 && x < f[2] - 1; }); }
      var JP = []; for (c = 0; c < n; c++) for (x = x0 + (c % 2 ? bl / 2 : bl); x < x1 - 4; x += bl) if (hay(c, x) && hay(c + 1, x) && deArriba(x, -(c + 1) * hi, -c * hi)) JP.push([c, x]);
      F.forEach(function (f) { if (JP.some(function (j) { return (j[0] === f[0] || j[0] === f[0] - 1) && j[1] > f[1] && j[1] < f[2]; })) S.push(f[1], -f[0] * hi, f[2], -f[0] * hi); });      // (una raya sin ninguna junta parada no forma bloques: parecía un error)
      JP.forEach(function (j) { S.push(j[1], -j[0] * hi, j[1], -(j[0] + 1) * hi); });
      while (S.length) trazo('fa', 'f', 's', S.splice(0, 384));
    }
    if (serv.pared !== 'lisa') bloques(); K.forEach(function (k) { QE['cor:' + k.c.p] = trazosCorte(k); });
    if (R.plano) techoPlano('fa', x0, x1, yT, tj); else techo('fa', x0 - PW, x1 + PW, yT, tj); top = Math.min(top, yT - tj - 8);

    /* el suelo, con su rayado, donde no hay un edificio en corte ni sale nada de la tierra */
    var salen = O.filter(function (o) { return o.b[1] < 9 && o.b[1] + o.b[3] > 1 && !/^(muro|losa|eq|pad)$/.test(o.t); }), TI = [], CX = [0].concat(plano(R.edi.map(function (b) { return [b.x0 - PW, b.x1 + PW]; }).sort(function (a, b) { return a[0] - b[0]; })), W), i9, j9;
    for (i9 = 0; i9 + 1 < CX.length; i9 += 2) { trazo('gr', 'g', 'l', [CX[i9], 0, CX[i9 + 1], 0]); for (j9 = CX[i9] + 6; j9 < CX[i9 + 1] - 14; j9 += 26) if (!salen.some(function (o) { return j9 + 13 > o.b[0] - 1 && j9 < o.b[0] + o.b[2] + 1; })) TI.push(j9); }
    if (TI.length) trazo('gr', 'f', 't', [0].concat(TI));

    /* las piezas, en su orden. Un corte y un edificio aparte guardan lo que tienen adentro (d) */
    R.Z = ['gr', 'fa'].concat(Object.keys(QE).filter(function (k) { return /^(cor|ed)/.test(k); })).filter(function (k) { return QE[k]; }).map(function (k) { return H.edificio(k, QE[k]); }).concat(Z.hi, Z.tu, Z.eq, Z.tx, Z.bu);
    R.Z.forEach(function (p) {
      var o = p.pts && p.pts[0], c, clave = function (n) { return n.clave; };
      if (/^cor:/.test(p.k)) { c = R.C.filter(function (z) { return 'cor:' + z.p === p.k; })[0]; p.rd.d = N.filter(function (n) { return n.zz === 'int' && n.pisoC === c.p; }).map(clave); p.rd.cj = [r1(c.x0 - o[0]), r1(c.y0 - o[1]), r1(c.x1 - o[0]), r1(c.y1 - o[1]), r1(R.GM), c.piso ? 1 : 0, r1(c.suelo - o[1])]; }      // cj: su caja, el grueso, si llega al suelo y dónde está el suelo
      if (/^ed:b:/.test(p.k)) p.rd.d = N.filter(function (n) { return n.ed && 'ed:b:' + n.ed.id === p.k; }).map(clave);
    });
    if (vol) voltea(R, O, W); R.O = O; R.top = top; R.bot = bot; R.fal = fal; R.altoReal = bot - top; return R;
  }
  /* LA LUZ LLEGA POR LA DERECHA: cambia de lado el dibujo entero. Las letras y los equipos no se voltean, salvo los que miran hacia un lado: el poste, la mufa, las varillas y el que no es parejo (la bomba,
     con su boca a un lado; el cargador, con su pistola): si no, el tubo o lo que sobresale quedaba en el lado contrario */
  function voltea(R, O, W) {
    function otra(d) { if (d.esp) delete d.esp; else d.esp = 1; }
    R.Z.forEach(function (p) {
      var d = p.rd, w, a, u;
      if (p.c === 'texts') { p.x = W - p.x - p.w; return; }
      if (p.c === 'areas') {
        if (d.t !== 'ed') { p.pts = p.pts.map(function (q) { return [W - q[0], q[1]]; }); return; }
        w = d.w; a = p.pts; p.pts = [[W - a[1][0], a[0][1]], [W - a[0][0], a[0][1]], [W - a[0][0], a[2][1]], [W - a[1][0], a[2][1]], [W - a[1][0], a[0][1]]]; if (d.cj) d.cj = [r1(w - d.cj[2]), d.cj[1], r1(w - d.cj[0])].concat(d.cj.slice(3));
        d.q = d.q.map(function (q) { return q[1] === 'r' ? ['f', 'r', r1(w - q[2] - q[4])].concat(q.slice(3)) : q[1] === 't' ? q.slice(0, 3).concat(q.slice(3).map(function (x) { return r1(w - x - 13); })) : q.slice(0, 2).concat(q.slice(2).map(function (n, i) { return i % 2 ? n : r1(w - n); })); }); return;
      }
      p.x = W - p.x; u = p.n && (p.n.uno || p.n.k === 'eq') && p.n.art0; if (u && (Math.abs(u.cuerpo.x + u.cuerpo.w / 2 - u.w / 2) > 0.5 || p.n.uno && Math.abs(u.entra.arriba[0].x - u.cuerpo.x - u.cuerpo.w / 2) > 0.5)) otra(d);
      if (d.l) d.l = [-d.l[0], d.l[1]]; if (d.lx) d.lx = -d.lx; if (d.an === 'i') d.an = 'd'; else if (d.an === 'd') d.an = 'i'; if (/^(mufa|util|tierra(:b:.*)?)$/.test(p.k) && d.f !== 'signo' && !/padmount/.test(d.f)) otra(d); if (/^spd:/.test(p.k) && d.o.sb) d.o = { sb: 3 - d.o.sb };
    });
    O.forEach(function (o) { o.b = [W - o.b[0] - o.b[2], o.b[1], o.b[2], o.b[3], o.b[4]]; }); R.X = R.X.map(function (x) { return [W - x[0], x[1]]; }); R.TU.forEach(function (t) { t.pts = t.pts.map(function (q) { return [W - q[0], q[1]]; }); });
  }

  /* ================================================================== MOVER, en una casa (lo llama `sigue`). I: las piezas por su clave; M: lo que se movió; D: cuánto corrió él el dibujo entero */
  function cajaE(e) {      // un equipo con su nombre, en el plano
    var c = H.cajaDe(e), k = e.scale || 1; H.letrasSym(e.key, e.rd, e.le).forEach(function (q) { c = [Math.min(c[0], e.x + q[0] * k), Math.min(c[1], e.y + q[1] * k), Math.max(c[2], e.x + q[2] * k), Math.max(c[3], e.y + q[3] * k)]; }); return c;
  }
  function une(C) { return C.reduce(function (a, b) { return a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b; }, null); }
  // antes de mover: cuánto aire tiene cada corte alrededor de lo de adentro, y cuánto sale el gutter (gut) por fuera del primero y del último de sus tubos
  function antesCasa(I, M, V) {
    var L = [], X = [], G = I.gut, gu = 0, c, d; L.gut = null;
    V.forEach(function (v) { var m = M[v.e.one.k]; if (v.c === 'areas' && v.e.rd && (v.e.rd.de === 'gut' || v.e.rd.a === 'gut')) { X.push(v.e.pts[0][0] - (m ? m.d[0] : 0)); if (v.e.rd.gu) gu = 1; } });
    if (G && X.length) { c = H.cajaDe(G.e); d = M.gut ? M.gut.d[0] : 0; L.gut = [minimo(X) - c[0] + d, c[2] - d - maximo(X), gu && !M.gut]; }      // (el de la pared del servicio también se encoge: si no, al arrimar el ATS se quedaba por delante del tubo del generador)
    V.forEach(function (v) {
      var e = v.e, rd = e.rd, B, f; if (!/^cor:/.test(e.one.k) || !rd || !rd.cj || !rd.d || M[e.one.k] || !rd.d.some(function (k) { return M[k]; })) return; f = H.U * (rd.k || 1);
      B = une(rd.d.filter(function (k) { return I[k]; }).map(function (k) { var c = cajaE(I[k].e), d = M[k] ? M[k].d : [0, 0]; return [c[0] - d[0], c[1] - d[1], c[2] - d[0], c[3] - d[1]]; })); if (B) L.push({ v: v, f: f, m: B.map(function (b, i) { return e.pts[0][i % 2] + rd.cj[i] * f - b; }) });
    });
    return L;
  }
  // el pedazo que llega al gutter se queda derecho, encima de la boca de su equipo. Null si nada de lo suyo se movió
  function alGutter(I, v, punta, M) {
    var P = v.e.pts, i = v.e.rd.a === 'gut' ? 0 : P.length - 1, k = i ? v.e.rd.a : v.e.rd.de, B, Q; if (!I.gut || !M.gut && !M[k]) return null; B = punta(k, P[i]); Q = [[B[0], B[1]], [B[0], H.cajaDe(I.gut.e)[1]]]; return i ? Q.reverse() : Q;
  }
  // después: el gutter se estira hasta sus tubos, con lo mismo que salía por fuera de ellos: con 5" fijas, mover cualquier cosa lo alargaba y se metía en el tubo del generador (su letrero no se corre) y el corte se vuelve a trazar con el mismo aire. Devuelve cuántas piezas cambió
  function trasCasa(I, V, L, D) {
    var n = 0, G = I.gut, X = [];
    V.forEach(function (v) { if (v.c === 'areas' && (v.e.rd.de === 'gut' || v.e.rd.a === 'gut')) X.push(v.e.pts[0][0]); });
    if (G && X.length) (function () {
      var e = G.e, c = H.cajaDe(e), esc = e.scale || 1, f = H.U * esc * e.rd.e, q = L.gut || [5 * f, 5 * f], sale = function (v) { return Math.max(1.2 * f, Math.min(5 * f, v)); }, a = Math.min(q[2] ? 1e9 : c[0], minimo(X) - sale(q[0])), b = Math.max(q[2] ? -1e9 : c[2], maximo(X) + sale(q[1])), suyo = H.movida(G, [[e.x, e.y]], D), x = e.x; if (q[2] ? Math.abs(a - c[0]) < 0.15 && Math.abs(b - c[2]) < 0.15 : a > c[0] - 0.05 && b < c[2] + 0.05) return;
      e.x = r1((a + b) / 2); e.rd = mez(e.rd, { o: mez(e.rd.o, { w: r1((b - a) / f) }) }); if (e.rd.lx != null) e.rd.lx = r1(e.rd.lx + (x - e.x) / H.U / esc); e.one = mez(e.one, { g: [suyo ? [e.one.g[0][0] + e.x - x, e.one.g[0][1]] : [e.x - D[0], e.y - D[1]]] }); n++;      // (el que él corrió lleva su sitio con lo que se estiró: si no, cada vez que se ponía al día perdía la mitad de lo corrido)
    })();
    L.forEach(function (z) {
      var e = z.v.e, cj = e.rd.cj, o = e.pts[0], c = une(e.rd.d.filter(function (k) { return I[k]; }).map(function (k) { return cajaE(I[k].e); })).map(function (b, i) { return (b + z.m[i] - o[i % 2]) / z.f; }), pisa = !!cj[5] || c[3] > cj[6] - 4, suyo = H.movida(z.v, e.pts, D), p;
      if (pisa) c[3] = cj[6]; p = H.edificio(e.one.k, trazosCorte(corteCasa(c, cj[4], pisa, 0)));      // nunca baja de su piso
      e.rd = mez(e.rd, { w: p.rd.w, h: p.rd.h, q: p.rd.q, cj: c.map(function (v, i) { return r1(v - p.pts[0][i % 2]); }).concat(cj[4], pisa ? 1 : 0, r1(cj[6] - p.pts[0][1])) }); e.pts = p.pts.map(function (q) { return [r1(o[0] + q[0] * z.f), r1(o[1] + q[1] * z.f)]; });
      if (!suyo) e.one = mez(e.one, { g: e.pts.map(function (q) { return [q[0] - D[0], q[1] - D[1]]; }) }); n++;
    });
    return n;
  }

  raiz.RISER_CASA = { lados: lados, traza: trazaCasa, compone: componeCasa, corteCasa: corteCasa, trazosCorte: trazosCorte, antesCasa: antesCasa, alGutter: alGutter, trasCasa: trasCasa };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.RISER_CASA;
})(typeof window !== 'undefined' ? window : globalThis);

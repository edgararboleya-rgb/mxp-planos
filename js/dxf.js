/* MXP Planos · N32 · LEER UN DXF (pura: ni pantalla ni estado de la app).
   MXP_DXF.lee(bytes o texto)      → el archivo, en objetos: capas, bloques, entidades, unidades
   MXP_DXF.despliega(doc, op)      → lo que se ve (trazos, textos, rellenos) y cada bloque puesto (puestos)
   MXP_DXF.filas(plano, op)        → los puestos, juntos por símbolo (lo que enseña el panel)
   MXP_DXF.pdf(plano, hoja, titulo) → el dibujo en un PDF de una página, a escala y por capas
   Todo en las unidades del archivo y con la Y para arriba; quien llama pasa a pulgadas y voltea. ES5. */
(function (raiz) {
  'use strict';
  var UDS = { 0: ['', 0], 1: ['pulgadas', 1], 2: ['pies', 12], 3: ['millas', 63360], 4: ['milímetros', 1 / 25.4], 5: ['centímetros', 1 / 2.54], 6: ['metros', 1000 / 25.4],
    7: ['kilómetros', 1e6 / 25.4], 10: ['yardas', 36], 14: ['decímetros', 100 / 25.4], 21: ['pies', 12] };
  var RAD = Math.PI / 180;
  function copia(t) { return t.length > 12 ? JSON.parse(JSON.stringify(t)) : t; }      // un pedazo de texto largo no deja soltar el archivo entero (V8): se copia

  /* ---------- 1. de bytes a texto ---------- */
  function texto(ab) {
    if (typeof ab === 'string') return { txt: ab };
    var u = new Uint8Array(ab), cab = '', i;
    for (i = 0; i < Math.min(u.length, 4096); i++) cab += String.fromCharCode(u[i]);
    if (/^AutoCAD Binary DXF/.test(cab)) return { err: 'binario' };
    if (/^AC1[0-9]{3}/.test(cab)) return { err: 'dwg' };
    if (/^PK\x03\x04/.test(cab)) return { err: 'zip' };
    if (/^%PDF/.test(cab)) return { err: 'pdf' };
    if (!/(^|[\r\n])\s*0\s*[\r\n]+\s*SECTION/.test(cab)) return { err: 'nodxf' };
    var v = /\$ACADVER\s*[\r\n]+\s*1\s*[\r\n]+\s*(AC\d+)/.exec(cab), utf = (u[0] === 0xEF && u[1] === 0xBB) || (v && v[1] >= 'AC1021');
    // R2007 en adelante: UTF-8. Antes, la página de códigos de Windows (ANSI_1252 en Estados Unidos)
    var cp = /\$DWGCODEPAGE\s*[\r\n]+\s*3\s*[\r\n]+\s*(\S+)/.exec(cab), tabla = utf ? 'utf-8' : cp && /125\d$/.test(cp[1]) ? 'windows-' + cp[1].slice(-4) : 'windows-1252';
    try { return { txt: new TextDecoder(tabla).decode(u) }; } catch (e) { return { txt: new TextDecoder('utf-8').decode(u) }; }
  }
  /* ---------- 2. los pares código / valor, uno por uno (sin partir el texto entero en renglones: con 60 MB no cabe en un iPad) ---------- */
  function lector(s) {
    if (s.indexOf('\n') < 0) s = s.replace(/\r/g, '\n');
    var i = 0, n = s.length, L = { c: 0, v: '', at: function () { return i / n; } };
    function linea() {
      if (i >= n) return null;
      var j = s.indexOf('\n', i), k; if (j < 0) j = n;
      k = j; if (k > i && s.charCodeAt(k - 1) === 13) k--;
      var t = s.slice(i, k); i = j + 1; return t;
    }
    L.sig = function () {
      for (;;) {
        var a = linea(); if (a === null) return false;
        var c = parseInt(a, 10); if (c !== c) continue;      // renglón suelto: se vuelve a acomodar, como hoy
        var v = linea(); if (v === null) return false;
        L.c = c; L.v = c === 1 || c === 3 ? v : v.trim(); return true;
      }
    };
    return L;
  }
  // el texto de CAD, limpio: %%d, %%c, %%p, \U+00B0, y el formato de MTEXT
  function limpiaTxt(t, m) {
    t = String(t).replace(/\\U\+([0-9A-Fa-f]{4})/g, function (q, h) { return String.fromCharCode(parseInt(h, 16)); });
    if (m) t = t.replace(/\\P/g, '\n').replace(/\\~/g, ' ').replace(/\\S([^;^#\/]*)[\^#\/]([^;]*);/g, '$1/$2').replace(/\\[ACcFfHhQTWpKkLlOoNX][^;\\{}]*;/g, '').replace(/\\[LlOoKkNX]/g, '').replace(/\\([\\{}])/g, '\u0001$1').replace(/[{}]/g, '').replace(/\u0001/g, '');
    return t.replace(/%%[dD]/g, '°').replace(/%%[cC]/g, 'Ø').replace(/%%[pP]/g, '±').replace(/%%[uUoOkK]/g, '').replace(/%%(\d{3})/g, function (q, n) { return String.fromCharCode(+n); }).replace(/\^I/g, ' ');
  }
  // el contorno de un relleno hecho de pedazos (1 recta, 2 arco, 3 elipse, 4 curva), en una sola vuelta de puntos: [x, y, 0…]
  function lazoDe(B) {
    var o = [], alReves = function (p, n) { var q = [], i, j; for (i = p.length - n; i >= 0; i -= n) for (j = 0; j < n; j++) q.push(p[i + j]); return q; }, zip = function (a, b) { return (a || []).map(function (x, i) { return [x, (b || [])[i] || 0]; }); };
    function par(a, k) { var t = Math.atan2(Math.sin(a) / (k || 1), Math.cos(a)); return t + 2 * Math.PI * Math.round((a - t) / 2 / Math.PI); }      // en una elipse, del ángulo a su parámetro
    B.map(function (q) {
      var g = function (c) { return q[c] ? q[c][0] : 0; }, cw = q[73] && !q[73][0], a = cw ? [-g(51), -g(50)] : [g(50), g(51)], p = [];      // al revés del reloj; si no, sus ángulos vienen cambiados de signo
      if (q.t === 1) return [g(10), g(20), g(11), g(21)];
      if (q.t === 2 && g(40) > 0) p = puntosDe({ t: 'A', x: g(10), y: g(20), r: g(40), a: a });
      if (q.t === 3) p = puntosDe({ t: 'E', x: g(10), y: g(20), mx: g(11), my: g(21), k: g(40) || 1, u: [par(a[0] * RAD, g(40)), par(a[1] * RAD, g(40))] });
      if (q.t === 4) return puntosDe({ t: 'S', g: g(94) || 3, kn: q[40] || [], cp: zip(q[10], q[20]), fit: zip(q[11], q[21]) });
      return cw ? alReves(p, 2) : p;
    }).filter(function (p) { return p.length > 3; }).forEach(function (p, i) {      // cada pedazo empieza donde acabó el de antes; si viene volteado, se voltea
      var n = o.length, z = p.length, d = function (k, m) { return Math.hypot(o[k] - p[m], o[k + 1] - p[m + 1]); }, k;
      if (i === 1 && Math.min(d(0, 0), d(0, z - 2)) < Math.min(d(n - 3, 0), d(n - 3, z - 2))) o = alReves(o, 3);
      if (i && d(n - 3, z - 2) < d(n - 3, 0)) p = alReves(p, 2);
      for (k = 0; k < z; k += 2) o.push(p[k], p[k + 1], 0);
    });
    return o;
  }
  /* ---------- 3. una entidad: de sus pares a un objeto chico ---------- */
  function num(v) { var x = parseFloat(v); return isFinite(x) ? x : 0; }
  function hace(t, C, V) {
    var e = { t: t, capa: '0' }, i, c, v, g = {}, esp = 0, n = C.length;
    function val(k, d) { return g[k] === undefined ? d : num(g[k]); }
    for (i = 0; i < n; i++) {      // lo que llevan todas; de lo que se repite, la primera vez (lo de XDATA, de 1000 para arriba, no se mira aquí)
      c = C[i]; if (c >= 1000) break;
      if (g[c] === undefined) g[c] = V[i];
    }
    if (g[5]) e.h = copia(g[5]);
    if (g[8] !== undefined) e.capa = copia(g[8]);
    if (g[62] !== undefined) e.col = parseInt(g[62], 10);
    if (g[420] !== undefined) e.rgb = parseInt(g[420], 10);
    if (g[6] !== undefined && !/^(BYLAYER|CONTINUOUS)$/i.test(g[6])) { e.lt = copia(g[6].toUpperCase()); if (g[48]) e.lts = num(g[48]); }
    if (g[60] === '1') e.inv = 1;
    if (g[67] === '1') e.papel = 1;
    if (val(230, 1) < 0) esp = 1;
    if (t === 'LINE') { e.t = 'L'; e.p = [val(10, 0), val(20, 0), val(11, 0), val(21, 0)]; return e; }
    if (t === 'CIRCLE' || t === 'ARC') { e.t = 'A'; e.x = val(10, 0); e.y = val(20, 0); e.r = val(40, 0); e.a = t === 'ARC' ? [val(50, 0), val(51, 360)] : null; if (esp) e.esp = 1; return e.r > 0 ? e : null; }
    if (t === 'LWPOLYLINE' || t === 'LEADER') {
      e.t = 'P'; e.p = []; e.z = (val(70, 0) & 1) && t === 'LWPOLYLINE' ? 1 : 0; if (esp && t === 'LWPOLYLINE') e.esp = 1;
      for (i = 0; i < n && C[i] < 1000; i++) { c = C[i]; if (c === 10) e.p.push(num(V[i]), 0, 0); else if (c === 20 && e.p.length) e.p[e.p.length - 2] = num(V[i]); else if (c === 42 && e.p.length) e.p[e.p.length - 1] = num(V[i]); }
      return e.p.length > 3 ? e : null;
    }
    if (t === 'ELLIPSE') { e.t = 'E'; e.x = val(10, 0); e.y = val(20, 0); e.mx = val(11, 1); e.my = val(21, 0); e.k = val(40, 1) * (esp ? -1 : 1); e.u = [val(41, 0), val(42, 2 * Math.PI)]; return e; }
    if (t === 'SPLINE') {
      e.t = 'S'; e.g = val(71, 3); e.kn = []; e.cp = []; e.fit = [];
      for (i = 0; i < n && C[i] < 1000; i++) { c = C[i]; v = V[i]; if (c === 40) e.kn.push(num(v)); else if (c === 10) e.cp.push([num(v), 0]); else if (c === 20 && e.cp.length) e.cp[e.cp.length - 1][1] = num(v); else if (c === 11) e.fit.push([num(v), 0]); else if (c === 21 && e.fit.length) e.fit[e.fit.length - 1][1] = num(v); }
      return e.cp.length > 1 || e.fit.length > 1 ? e : null;
    }
    if (t === 'SOLID' || t === 'TRACE') { e.t = 'F'; if (esp) e.esp = 1; e.p = [val(10, 0), val(20, 0), val(11, 0), val(21, 0), val(13, val(12, 0)), val(23, val(22, 0)), val(12, 0), val(22, 0)]; return e; }
    if (t === 'HATCH') {      // solo el sólido: es el relleno de medio receptáculo. Su contorno, una polilínea o una vuelta de rectas y arcos. Los de rayas no se dibujan (sus bordes casi siempre están dibujados aparte)
      if (val(70, 0) !== 1) return null;
      e.t = 'H'; e.lazos = []; if (esp) e.esp = 1;
      var laz = null, quedan = 0, bor = null;
      for (i = 0; i < n && C[i] < 1000; i++) {
        c = C[i]; v = V[i];
        if (c === 92) { laz = bor = null; quedan = 0; if (parseInt(v, 10) & 2) laz = []; else bor = []; e.lazos.push(laz || { bor: bor }); }
        else if (c === 75) laz = bor = null;      // aquí se acaban los contornos
        else if (bor) { if (c === 72) bor.push({ t: parseInt(v, 10) }); else if (bor.length) (bor[bor.length - 1][c] = bor[bor.length - 1][c] || []).push(num(v)); }
        else if (c === 93 && laz) quedan = parseInt(v, 10);
        else if (c === 10 && laz && quedan > 0) { laz.push(num(v), 0, 0); quedan--; }
        else if (c === 20 && laz && laz.length && !laz.y) laz[laz.length - 2] = num(v);
        else if (c === 42 && laz && laz.length) laz[laz.length - 1] = num(v);
        else if (c === 97) laz = null;
      }
      e.lazos = e.lazos.map(function (l) { return l.bor ? lazoDe(l.bor) : l; }).filter(function (l) { return l.length > 6 || l.length === 6 && (l[2] || l[5]); });      // dos puntas con panza: un círculo
      return e.lazos.length ? e : null;
    }
    if (t === 'TEXT' || t === 'ATTRIB' || t === 'ATTDEF') {
      e.t = t === 'TEXT' ? 'T' : t; e.x = val(10, 0); e.y = val(20, 0); e.al = val(40, 1); e.rot = val(50, 0); e.txt = copia(limpiaTxt(g[1] || '')); if (esp) e.esp = 1;
      e.j = val(72, 0); e.jv = t === 'TEXT' ? val(73, 0) : val(74, 0);
      if ((e.j || e.jv) && g[11] !== undefined && e.j !== 3 && e.j !== 5) { e.x = val(11, 0); e.y = val(21, 0); }
      if (t !== 'TEXT') { e.tag = copia(String(g[2] || '').toUpperCase()); e.fl = val(70, 0); }
      return e;
    }
    if (t === 'MTEXT') {
      e.t = 'T'; e.x = val(10, 0); e.y = val(20, 0); e.al = val(40, 1); e.m = val(71, 1); v = '';
      for (i = 0; i < n && C[i] < 1000; i++) if (C[i] === 3 || C[i] === 1) v += V[i];
      e.txt = copia(limpiaTxt(v, 1)); e.rot = g[11] !== undefined ? Math.atan2(val(21, 0), val(11, 1)) / RAD : val(50, 0);
      return e;
    }
    if (t === 'INSERT') {
      e.t = 'I'; e.n = copia(String(g[2] || '')); e.x = val(10, 0); e.y = val(20, 0); e.sx = val(41, 1) || 1; e.sy = val(42, 1) || 1; e.rot = val(50, 0); if (esp) e.esp = 1;
      e.nc = Math.max(1, val(70, 1)); e.nr = Math.max(1, val(71, 1)); e.dc = val(44, 0); e.dr = val(45, 0); if (g[66] === '1') e.at = [];
      return e.n ? e : null;
    }
    if (t === 'DIMENSION' || t === 'ACAD_TABLE') { e.t = 'I'; e.n = copia(String(g[2] || '')); e.x = t === 'ACAD_TABLE' ? val(10, 0) : 0; e.y = t === 'ACAD_TABLE' ? val(20, 0) : 0; e.sx = e.sy = 1; e.rot = 0; e.nc = e.nr = 1; e.dib = 1; if (t === 'DIMENSION') e.cota = 1; return e.n ? e : null; }
    if (t === 'POLYLINE') { e.t = 'P'; e.p = []; e.fl = val(70, 0); e.z = e.fl & 1; if (esp && !(e.fl & 8)) e.esp = 1; return e; }
    if (t === 'VERTEX') { e.x = val(10, 0); e.y = val(20, 0); e.b = val(42, 0); e.fl = val(70, 0); return e; }
    return null;
  }
  var MUDAS = { POINT: 1, VIEWPORT: 1, SEQEND: 1, ENDBLK: 1, XLINE: 1, RAY: 1, ATTDEF: 1 };      // no se dibujan y no hace falta decirlo

  /* ---------- 4. el archivo entero ---------- */
  function lee(ab, op) {
    var T = texto(ab), R, D, sec = '', tab = '', C, V, bloq = null, abierto = null, tipo = '', L, fin = false, hayEnts = false;
    if (T.err) return { err: T.err };
    op = op || {};
    D = { ver: '', uds: 0, uTxt: '', capas: {}, bloques: {}, ents: [], papel: [], fuera: {}, lts: 1, rayas: {}, regs: {}, dePadre: {}, revit: false, n: 0 };
    L = R = lector(T.txt); T = null;
    function capaDe(n) { var k = n.toUpperCase(); return D.capas[k] || (D.capas[k] = { nom: n, col: 7 }); }
    function acaba() {      // se acabó una cosa: C y V tienen sus pares
      if (!tipo) return;
      var i, e, g;
      if (sec === 'HEADER') { tipo = ''; return; }
      if (sec === 'TABLES') {
        g = {}; for (i = 0; i < C.length; i++) if (g[C[i]] === undefined) g[C[i]] = V[i];
        if (tipo === 'LAYER' && g[2]) { e = capaDe(copia(g[2])); e.col = Math.abs(parseInt(g[62], 10)) || 7; if (parseInt(g[62], 10) < 0) e.apagada = 1; if (parseInt(g[70], 10) & 1) e.congelada = 1; if (g[420]) e.rgb = parseInt(g[420], 10); if (g[6] && !/^CONTINUOUS$/i.test(g[6])) e.lt = copia(g[6].toUpperCase()); }
        else if (tipo === 'LTYPE' && g[2]) { e = []; for (i = 0; i < C.length; i++) if (C[i] === 49) e.push(num(V[i])); if (e.length > 1) D.rayas[g[2].toUpperCase()] = e; }
        else if (tipo === 'APPID' && g[2] === 'REVIT') D.revit = true;
        else if (tipo === 'BLOCK_RECORD' && g[2]) {
          var n = copia(g[2]).toUpperCase(); if (g[5]) D.regs[g[5].toUpperCase()] = n;
          // el bloque sin nombre (*U12) de uno dinámico apunta a su dueño en el XDATA «AcDbBlockRepBTag» (1005 = el número del BLOCK_RECORD de verdad)
          for (i = 0; i < C.length; i++) if (C[i] === 1001 && V[i] === 'AcDbBlockRepBTag') { for (i++; i < C.length && C[i] !== 1001; i++) if (C[i] === 1005) { D.dePadre[n] = V[i].toUpperCase(); break; } break; }
        }
        tipo = ''; return;
      }
      if (sec !== 'BLOCKS' && sec !== 'ENTITIES') { tipo = ''; return; }
      if (tipo === 'BLOCK') {
        g = {}; for (i = 0; i < C.length; i++) if (g[C[i]] === undefined) g[C[i]] = V[i];
        bloq = { nom: copia(g[2] || g[3] || ''), x: num(g[10]), y: num(g[20]), fl: parseInt(g[70], 10) || 0, ents: [], xref: '' };
        if (bloq.fl & 4) bloq.xref = copia(g[1] || '?');
        D.bloques[bloq.nom.toUpperCase()] = bloq; tipo = ''; return;
      }
      if (tipo === 'ENDBLK') { bloq = null; abierto = null; tipo = ''; return; }
      if (tipo === 'SEQEND') { abierto = null; tipo = ''; return; }
      e = hace(tipo, C, V); D.n++;
      if (!e) { if (!MUDAS[tipo] && tipo !== 'HATCH') D.fuera[tipo] = (D.fuera[tipo] || 0) + 1; else if (tipo === 'HATCH') D.fuera.HATCH = (D.fuera.HATCH || 0) + 1;
        // dentro de un bloque se apunta que ahí hay algo: su símbolo se ve en el CAD, aunque aquí no se sepa dibujar. (Un WIPEOUT solo tapa, y un INSERT sin nombre no es nada)
        if (bloq && !MUDAS[tipo] && tipo !== 'WIPEOUT' && tipo !== 'INSERT') { g = { t: 'X', capa: '0' }; for (i = C.length - 1; i >= 0; i--) if (C[i] === 8) g.capa = copia(V[i]); else if (C[i] === 60 && V[i] === '1') g.inv = 1; bloq.ents.push(g); }
        tipo = ''; return; }
      if (tipo === 'VERTEX') { if (abierto && abierto.t === 'P' && !(abierto.fl & 80) && !((abierto.fl & 4) && (e.fl & 16))) abierto.p.push(e.x, e.y, e.b); tipo = ''; return; }
      if (tipo === 'ATTRIB') { if (abierto && abierto.t === 'I') (abierto.at = abierto.at || []).push(e); tipo = ''; return; }      // hay quien no pone el 66 en su INSERT
      var va = bloq ? bloq.ents : e.papel ? D.papel : D.ents;
      if (tipo === 'POLYLINE') abierto = e; else if (tipo === 'INSERT') abierto = e; else abierto = null;
      va.push(e); tipo = '';
    }
    C = []; V = [];
    while (R.sig()) {
      if (R.c === 0) {
        acaba(); C = []; V = [];
        if (R.v === 'SECTION') { sec = '?'; tipo = ''; } else if (R.v === 'ENDSEC') { if (sec === 'ENTITIES') hayEnts = true; sec = ''; tipo = ''; } else if (R.v === 'EOF') { fin = true; break; }
        else if (R.v !== 'TABLE' && R.v !== 'ENDTAB') tipo = sec === 'OBJECTS' || sec === 'CLASSES' ? '' : R.v;
        continue;
      }
      if (sec === '?' && R.c === 2) { sec = R.v; continue; }
      if (sec === 'HEADER') {
        if (R.c === 9) tab = R.v;
        else if (tab === '$ACADVER' && R.c === 1) D.ver = R.v.trim();
        else if (tab === '$INSUNITS' && R.c === 70) D.uds = parseInt(R.v, 10) || 0;
        else if (tab === '$LUNITS' && R.c === 70) D.lun = parseInt(R.v, 10) || 0;
        else if (tab === '$MEASUREMENT' && R.c === 70) D.metrico = parseInt(R.v, 10) === 1;
        else if (tab === '$LTSCALE' && R.c === 40) D.lts = num(R.v) || 1;
        continue;
      }
      if (tipo) { C.push(R.c); V.push(R.v); }
    }
    acaba();
    D.trunco = fin && !sec ? 0 : hayEnts ? 2 : 1;      // un archivo entero acaba en 0/EOF. 1: se cortó antes de acabar el dibujo. 2: el dibujo llegó, falta lo de después
    if (!UDS[D.uds]) D.uds = 0;
    D.uTxt = UDS[D.uds][0];
    return D;
  }

  /* ---------- 5. lo que se ve, y cada bloque puesto ---------- */
  // el color de AutoCAD (1 a 255) en rojo, verde y azul; y oscurecido si en papel blanco no se vería
  function colorCad(i) {
    var F = { 1: [255, 0, 0], 2: [255, 255, 0], 3: [0, 255, 0], 4: [0, 255, 255], 5: [0, 0, 255], 6: [255, 0, 255], 7: [0, 0, 0], 8: [65, 65, 65], 9: [128, 128, 128] };
    if (F[i]) return F[i];
    if (i >= 250) return [[51, 51, 51], [80, 80, 80], [105, 105, 105], [130, 130, 130], [190, 190, 190], [0, 0, 0]][Math.min(5, i - 250)];
    var h = Math.floor((i - 10) / 10) * 15, k = i % 10, v = [1, 0.74, 0.5, 0.41, 0.31][k >> 1] * 255, s = k & 1 ? 0.5 : 1, a = h / 60, x = [0, 0, 0], f = a - Math.floor(a), p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
    x = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][Math.floor(a) % 6];
    return x.map(Math.round);
  }
  function enPapel(c) {
    var l = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255, k = l > 0.55 ? 0.55 / l : 1;
    return c.map(function (v) { return Math.round(v * k); });
  }
  function firmaDe(D, nom, vistos) {      // qué dibuja un bloque: cuántas cosas de cada clase y qué letras. Dos medidas del mismo dinámico dan igual; dos «estados» distintos, no
    var b = D.bloques[nom], m = {}, t = [];
    if (!b) return '';
    if (b.firma !== undefined) return b.firma;
    vistos = vistos || {}; if (vistos[nom]) return '~'; vistos[nom] = 1;
    b.ents.forEach(function (e) { if (e.inv || e.t === 'ATTDEF') return; var k = e.t === 'I' ? 'I(' + claveNom(D, e.n) + ')' : e.t; m[k] = (m[k] || 0) + 1; if (e.t === 'T') t.push(e.txt.trim()); });
    b.firma = Object.keys(m).sort().map(function (k) { return k + m[k]; }).join('') + (t.length ? ':' + t.sort().join('|') : '');
    return b.firma;
  }
  // el nombre de verdad de un bloque: el del dinámico si es *U; sin el del xref delante; y en uno de Revit, sin el número de la pieza
  function dueno(D, n) { var k = n.toUpperCase(), h = D.dePadre[k]; return h && D.regs[h] ? D.regs[h] : k; }
  function claveNom(D, n) {
    var k = dueno(D, n);
    if (k.charAt(0) === '*') return '*';
    k = k.replace(/^.*\$\d+\$(?=.)/, '').replace(/^.*\|(?=.)/, '');
    // «Troffer - 2x4-4000-LM-123456-Level 1»: el número de la pieza es el último de 5 cifras o más. El 4000 es del tipo
    if (D.revit) { var z = /^(.+)-\d{5,}(-.*)?$/.exec(k); k = z ? z[1] : k.replace(/-V\d+-[^-].*$/, ''); }
    return k.replace(/\s+/g, ' ').trim();
  }
  function huellaTxt(s) { var h = 5381, i; for (i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function mult(M, N) { return [M[0] * N[0] + M[2] * N[1], M[1] * N[0] + M[3] * N[1], M[0] * N[2] + M[2] * N[3], M[1] * N[2] + M[3] * N[3], M[0] * N[4] + M[2] * N[5] + M[4], M[1] * N[4] + M[3] * N[5] + M[5]]; }
  var ESPEJO = [-1, 0, 0, 1, 0, 0];
  function curva(P, z) {      // [x, y, panza…] → puntos; la panza (42) es la tangente de un cuarto del arco
    var out = [], n = P.length / 3, i, k, j;
    for (i = 0; i < n; i++) {
      var x = P[i * 3], y = P[i * 3 + 1], b = P[i * 3 + 2]; out.push(x, y);
      if (i === n - 1 && !z) break;
      if (Math.abs(b) < 1e-6) continue;
      j = (i + 1) % n; var X = P[j * 3], Y = P[j * 3 + 1], dx = X - x, dy = Y - y, c = Math.hypot(dx, dy); if (!(c > 0)) continue;
      var th = 4 * Math.atan(b), r = c / 2 / Math.sin(th / 2), cx = (x + X) / 2 - dy / c * r * Math.cos(th / 2), cy = (y + Y) / 2 + dx / c * r * Math.cos(th / 2), a0 = Math.atan2(y - cy, x - cx), ps = Math.max(2, Math.ceil(Math.abs(th) / (Math.PI / 12)));
      for (k = 1; k < ps; k++) out.push(cx + Math.abs(r) * Math.cos(a0 + th * k / ps), cy + Math.abs(r) * Math.sin(a0 + th * k / ps));
    }
    if (z && out.length) out.push(out[0], out[1]);
    return out;
  }
  function puntosDe(e) {
    var o = [], i, n, a, b;
    if (e.t === 'L') return e.p;
    if (e.t === 'P') return curva(e.p, e.z && (e.p.length > 6 || Math.abs(e.p[5]) > 1e-6));      // con dos puntos y panza en los dos es un círculo: el DONUT
    if (e.t === 'A') {
      a = e.a ? e.a[0] * RAD : 0; b = e.a ? e.a[1] * RAD : 2 * Math.PI; while (b <= a + 1e-9) b += 2 * Math.PI;
      n = Math.max(6, Math.round((b - a) / (Math.PI / 18))); for (i = 0; i <= n; i++) { var t = a + (b - a) * i / n; o.push(e.x + e.r * Math.cos(t), e.y + e.r * Math.sin(t)); }
      return o;
    }
    if (e.t === 'E') {
      a = e.u[0]; b = e.u[1]; while (b <= a + 1e-9) b += 2 * Math.PI; n = Math.max(4, Math.ceil((b - a) / (Math.PI / 16)));
      for (i = 0; i <= n; i++) { t = a + (b - a) * i / n; o.push(e.x + e.mx * Math.cos(t) - e.my * e.k * Math.sin(t), e.y + e.my * Math.cos(t) + e.mx * e.k * Math.sin(t)); }
      return o;
    }
    if (e.t === 'S') {
      if (e.cp.length < 2 || e.kn.length !== e.cp.length + e.g + 1) { (e.fit.length ? e.fit : e.cp).forEach(function (q) { o.push(q[0], q[1]); }); return o; }
      var g = e.g, K = e.kn, C = e.cp, m = C.length; n = Math.min(400, Math.max(8, m * 6)); a = K[g]; b = K[m];
      for (i = 0; i <= n; i++) {
        var u = a + (b - a) * i / n, k = g, d = [], j, r; while (k < m - 1 && u >= K[k + 1]) k++;
        for (j = 0; j <= g; j++) d.push(C[j + k - g].slice());
        for (r = 1; r <= g; r++) for (j = g; j >= r; j--) { var w = K[j + 1 + k - r] - K[j + k - g], f = w ? (u - K[j + k - g]) / w : 0; d[j][0] = (1 - f) * d[j - 1][0] + f * d[j][0]; d[j][1] = (1 - f) * d[j - 1][1] + f * d[j][1]; }
        o.push(d[g][0], d[g][1]);
      }
      return o;
    }
    return o;
  }
  /* op.tope: cuántos trazos como mucho · op.espacio: 'modelo' (de fábrica) o 'papel'
     puestos: { i, padre, n: el nombre en el archivo, k: su clave, f: su firma, capa, x, y (donde se puso), cx, cy (el medio de su dibujo), w, h (lo que ocupa), rot, esp, id: el camino de sus números, at: {ETIQUETA: valor}, ve: ¿se ve?, sinDib: se ve en el CAD, pero no se sabe dibujar, hijos }
     resto: el primer punto de cada trazo que pasó del tope (cajaBuena los necesita: sin ellos, el mismo archivo daba otra cuenta en el iPad) */
  function despliega(D, op) {
    op = op || {};
    var S = { trazos: [], textos: [], rellenos: [], puestos: [], capas: {}, xref: {}, sinBloque: {}, cortado: false, resto: [], caja: null, revit: D.revit }, tope = op.tope || 400000, nT = 0, pila = [], anti = [];
    function caja(b, x, y) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
    function CP(n) { return D.capas[n.toUpperCase()] || { nom: n, col: 7 }; }
    function tinta(e, cp, col) { var c = e.rgb !== undefined ? [e.rgb >> 16 & 255, e.rgb >> 8 & 255, e.rgb & 255] : e.col === 0 && col ? col : e.col > 0 && e.col < 256 ? colorCad(e.col) : cp.rgb !== undefined ? [cp.rgb >> 16 & 255, cp.rgb >> 8 & 255, cp.rgb & 255] : colorCad(cp.col); return c; }
    function lleva(M, p) { var o = new Array(p.length), i; for (i = 0; i < p.length; i += 2) { o[i] = M[0] * p[i] + M[2] * p[i + 1] + M[4]; o[i + 1] = M[1] * p[i] + M[3] * p[i + 1] + M[5]; } return o; }
    function anota(p, hayP) { var i, j; S.caja = S.caja || [Infinity, Infinity, -Infinity, -Infinity]; for (i = 0; i < p.length; i += 2) { caja(S.caja, p[i], p[i + 1]); if (hayP) for (j = 0; j < pila.length; j++) caja(pila[j], p[i], p[i + 1]); } }
    function una(e, M, ctx) {
      if (e.inv) return;
      var capa = e.capa === '0' && ctx.capa ? ctx.capa : e.capa, cp = CP(capa), MM = e.esp ? mult(M, ESPEJO) : M, p, est;
      if (e.t === 'I') { puesto(e, MM, capa, cp, ctx, M); return; }
      if (cp.apagada || cp.congelada || ctx.oculto) { S.ocultos = (S.ocultos || 0) + 1; return; }
      if (e.t === 'X') { ctx.ve.x++; return; }      // está a la vista, pero no se sabe dibujar
      var lleno = nT >= tope; if (lleno) S.cortado = true;      // pasado el tope no se guarda el trazo, pero el símbolo se mide y se cuenta igual
      nT++; S.capas[cp.nom] = (S.capas[cp.nom] || 0) + 1; ctx.ve.n++;
      est = { capa: cp.nom, c: enPapel(tinta(e, cp, ctx.col)) };
      if (e.t === 'T' || e.t === 'ATTRIB' || e.t === 'ATTDEF') {
        var k = Math.sqrt(Math.abs(MM[0] * MM[3] - MM[1] * MM[2])), a = e.rot * RAD, vx = MM[0] * Math.cos(a) + MM[2] * Math.sin(a), vy = MM[1] * Math.cos(a) + MM[3] * Math.sin(a);
        p = lleva(MM, [e.x, e.y]); if (!e.txt.trim() || !(e.al * k > 0)) return;
        // un texto en un bloque volteado se lee al derecho: se gira, no se voltea (como el MIRRTEXT = 0 de AutoCAD)
        if (MM[0] * MM[3] - MM[1] * MM[2] < 0 && vx < 0) { vx = -vx; vy = -vy; }
        if (!lleno) S.textos.push({ capa: est.capa, c: est.c, x: p[0], y: p[1], al: e.al * k, rot: Math.atan2(vy, vx) / RAD, txt: e.txt, j: e.j || 0, jv: e.jv || 0, m: e.m || 0 }); else S.resto.push(p[0], p[1]); anota(p, 0); return;
      }
      if (e.t === 'F' || e.t === 'H') {      // mas: sus otros contornos. Un hueco sigue siendo un hueco
        p = (e.t === 'F' ? [e.p] : e.lazos.map(function (l) { return curva(l, 1); })).map(function (l) { l = lleva(MM, l); anota(l, 1); return l; });
        if (!lleno) { est.p = p[0]; if (p.length > 1) est.mas = p.slice(1); S.rellenos.push(est); } return;
      }
      p = lleva(MM, puntosDe(e)); if (p.length < 4) return;
      var lt = e.lt && e.lt !== 'BYBLOCK' ? e.lt : cp.lt, r = lt && D.rayas[lt]; if (r) est.raya = r.map(function (v) { return Math.abs(v) * D.lts * (e.lts || 1); });
      est.p = p; if (!lleno) S.trazos.push(est); else S.resto.push(p[0], p[1]); anota(p, 1);
    }
    function puesto(e, M, capa, cp, ctx, M0) {      // M0: la de antes de voltear
      var K = e.n.toUpperCase(), B = D.bloques[K], c, r, a = e.rot * RAD, oculto = ctx.oculto || !!cp.congelada, cota = ctx.cota || !!e.cota;      // las puntas de una cota (_ARCHTICK, _DOT) son bloques, pero no símbolos: se dibujan y ya
      if (!B) { S.sinBloque[e.n] = (S.sinBloque[e.n] || 0) + 1; return; }
      if (anti.indexOf(K) >= 0 || anti.length > 24) return;      // un bloque que se lleva a sí mismo: se corta
      if (B.xref && !B.ents.length) { S.xref[B.nom] = { n: ((S.xref[B.nom] || {}).n || 0) + 1, ruta: B.xref }; return; }
      if (e.nc * e.nr > 5000) { S.sinContar = (S.sinContar || 0) + e.nc * e.nr; return; }      // una cuadrícula así no es de aparatos: no se dibuja ni se cuenta, y se dice
      for (r = 0; r < e.nr; r++) for (c = 0; c < e.nc; c++) {
        var co = Math.cos(a), si = Math.sin(a), ox = c * (e.dc || 0), oy = r * (e.dr || 0), N = mult(M, [co, si, -si, co, e.x + ox * co - oy * si, e.y + ox * si + oy * co]), q = null, ve = { n: 0, x: 0 }, cajaB = [Infinity, Infinity, -Infinity, -Infinity];
        N = mult(N, [e.sx, 0, 0, e.sy, 0, 0]);
        if (!e.dib && !cota && S.puestos.length >= 50000) S.sinContar = (S.sinContar || 0) + 1;
        if (!e.dib && !cota && S.puestos.length < 50000) {
          q = { i: S.puestos.length, padre: ctx.i, n: B.nom, k: claveNom(D, e.n), f: '', capa: cp.nom, x: N[4], y: N[5], rot: Math.round(Math.atan2(N[1], N[0]) / RAD), esp: N[0] * N[3] - N[1] * N[2] < 0 ? 1 : 0, id: e.h ? (ctx.id ? ctx.id + '/' : '') + e.h + (e.nc * e.nr > 1 ? ':' + r + ',' + c : '') : '', at: null, ve: false, hijos: 0, u: 0 };
          if (e.at) e.at.forEach(function (t) { if (t.tag && t.txt.trim()) (q.at = q.at || {})[t.tag] = t.txt.trim(); });
          q.f = huellaTxt(firmaDe(D, K)); q.u = dueno(D, e.n) !== K ? 1 : 0; S.puestos.push(q); if (ctx.i >= 0) S.puestos[ctx.i].hijos++;
        }
        anti.push(K); pila.push(cajaB);
        var cx2 = { capa: capa, col: tinta(e, cp, ctx.col), oculto: oculto, i: q ? q.i : ctx.i, id: q ? q.id || (ctx.id ? ctx.id + '/?' : '?') : ctx.id, ve: ve, cota: cota }, MB = mult(N, [1, 0, 0, 1, -B.x, -B.y]);
        B.ents.forEach(function (x) { if (x.t === 'ATTDEF' && !(x.fl & 2)) return; una(x, MB, cx2); });
        if (e.at && !r && !c) e.at.forEach(function (x) { if (!(x.fl & 1)) una(x, M0, cx2); });      // las etiquetas van en su sitio de verdad, no en el del bloque; y cada una trae ya su propio eje
        anti.pop(); pila.pop(); ctx.ve.n += ve.n; ctx.ve.x += ve.x;
        if (q) { q.ve = ve.n + ve.x > 0; if (q.ve && !ve.n) { q.sinDib = 1; anota([q.x, q.y], 0); } if (cajaB[2] >= cajaB[0]) { q.cx = (cajaB[0] + cajaB[2]) / 2; q.cy = (cajaB[1] + cajaB[3]) / 2; q.w = cajaB[2] - cajaB[0]; q.h = cajaB[3] - cajaB[1]; } else { q.cx = q.x; q.cy = q.y; q.w = q.h = 0; } }
      }
    }
    (op.espacio === 'papel' ? D.papel : D.ents).forEach(function (e) { una(e, [1, 0, 0, 1, 0, 0], { capa: '', col: null, oculto: false, i: -1, id: '', ve: { n: 0, x: 0 } }); });
    return S;
  }

  var ANCHO_M = 0.66;      // lo que ocupa una mayúscula, en su tamaño: para que quepa
  function jOriz(t) { return t.m ? (t.m - 1) % 3 : t.j === 4 ? 1 : t.j > 2 ? 0 : t.j; }      // por dónde se agarra un texto: 0 izquierda, 1 centro, 2 derecha
  /* el dibujito de un bloque, en un cuadro de lado `lado`: { d: el «d» de un <path>, r: el de lo relleno, t: [[x, y, tamaño, letras]…] }. Para la miniatura del panel */
  function mini(D, nombre, lado) {
    var S = despliega({ capas: {}, bloques: D.bloques, rayas: {}, regs: D.regs, dePadre: D.dePadre, revit: D.revit, lts: 1, papel: [], ents: [{ t: 'I', capa: '0', n: nombre, x: 0, y: 0, sx: 1, sy: 1, rot: 0, nc: 1, nr: 1 }] }, { tope: 400 }), c = S.caja;
    if (!c) return null;
    // las letras ocupan lo suyo: al lado del círculo, «GFI» salía cortado. [x, y, alto, letras], por la izquierda y por abajo
    var LT = S.textos.slice(0, 4).map(function (t) {
      var s = t.txt.split('\n')[0].slice(0, 8), an = s.length * t.al / 0.72 * ANCHO_M, x = t.x - an * jOriz(t) / 2, y = t.y - (t.m && t.m < 4 || t.jv === 3 ? t.al : t.m && t.m < 7 || t.jv === 2 || t.j === 4 ? t.al / 2 : 0);
      c = [Math.min(c[0], x), Math.min(c[1], y), Math.max(c[2], x + an), Math.max(c[3], y + t.al)]; return [x, y, t.al, s];
    });
    var w = c[2] - c[0], h = c[3] - c[1], k = (lado - 4) / Math.max(w, h, 1e-9), X = function (x) { return Math.round(((x - c[0]) * k + (lado - w * k) / 2) * 10) / 10; }, Y = function (y) { return Math.round(((c[3] - y) * k + (lado - h * k) / 2) * 10) / 10; };
    function tr(p) { var o = '', i; for (i = 0; i < p.length; i += 2) o += (i ? 'L' : 'M') + X(p[i]) + ' ' + Y(p[i + 1]); return o; }
    return { d: S.trazos.map(function (t) { return tr(t.p); }).join(''), r: S.rellenos.map(function (t) { return [t.p].concat(t.mas || []).map(function (p) { return tr(p) + 'Z'; }).join(''); }).join(''),
      t: LT.map(function (t) { var z = Math.min(Math.max(5, Math.min(12, t[2] * k / 0.72)), (lado - 2) / Math.max(1, t[3].length) / ANCHO_M), an = t[3].length * z * ANCHO_M; return [Math.max(1, Math.min(X(t[0]), Math.round((lado - 1 - an) * 10) / 10)), Math.min(Math.max(Y(t[1]), Math.ceil(z * 0.75)), lado - 1), z, t[3]]; }) };
  }

  /* ---------- 6. las filas del panel ----------
     op.u: pulgadas por unidad · op.caja: la caja buena; lo de fuera va en `lejos` y no cuenta · op.abre: {clave: true|false} (contar lo de adentro) · op.parte: {clave: {capa: bool, atr: 'TYPE'|''}}
     Un bloque «abierto» no cuenta él: cuentan los que lleva dentro. De fábrica se abre el que mide más de 15 pies, o lleva más de 3 bloques dentro. Se decide para cada
     dibujo de un bloque, no para todos los que se llaman igual: un dinámico lleva piezas dentro en un estado y en otro no. El que no lleva nada dentro cuenta siempre él.
     En `abre`, un bloque sin nombre va con su dibujo: '*#firma' (en su fila, `ka`) */
  var TIPO_FIJO = /^(TYPE|TIPO|FIXT(URE)?(_?TYPE)?|LTG_?TYPE|LUM(INAIRE)?_?TYPE)$/;      // la etiqueta que dice el tipo…
  var TIPO_ATR = /^(MARK|MARCA|TAG|SYM(BOL)?|FIXT(URE)?_?(NO|ID))$/;      // …y las que a veces lo dicen, y a veces son un número distinto en cada pieza
  // RELO, RELOC, RELOCATED…: solo como pedazo de la capa (E-LITE-RELO), y antes que lo existente (E-EXST-RELO: es de la obra, pero va en otro sitio)
  function estadoCapa(c) {
    c = c.toUpperCase().replace(/^.*(\$\d+\$|\|)/, '');
    return /DEMO|REMOV|(^|[-_])DM($|[-_])|-D$|\(D\)/.test(c) ? 'demolición' : /(^|[^A-Z0-9])RELO(C[A-Z]*)?($|[^A-Z])/.test(c) ? 'reubicado' : /EXIST|EXST|(^|[-_])EX($|[-_])|-E$|\(E\)|(^|[-_ ])(EXG|(EXIS|ETR)($|[-_ ]))/.test(c) ? 'existente' : /FUTUR|-F$/.test(c) ? 'futuro' : /(^|[-_])NIC($|[-_])|-X$/.test(c) ? 'fuera de contrato' : '';
  }
  function filas(S, op) {
    op = op || {}; var u = op.u || 1, abre = op.abre || {}, parte = op.parte || {}, porK = {}, porA = {}, G = {}, orden = [], cuenta = [], P = S.puestos, rep = 0, vistos = {}, B = op.caja, EC = {}, EL = {}, C = {};
    function estado(c) { return EC[c] === undefined ? EC[c] = estadoCapa(c) : EC[c]; }
    function elec(c) { if (EL[c] === undefined) EL[c] = /^(E|EL|EP|FA|T|LTG|LT)[-_]|ELEC|POWER|POWR|LITE|LIGHT|LTG|RECEP|FIRE|ALARM|DATA|COMM|SWITCH|DEVICE/.test(c.toUpperCase().replace(/^.*(\$\d+\$|\|)/, '')); return EL[c]; }      // ¿es una capa eléctrica?
    P.forEach(function (q) {      // el que lo lleva va siempre antes en la lista
      var h = q.padre >= 0 ? P[q.padre].est : '', a = porA[q.k + '#' + q.f] = porA[q.k + '#' + q.f] || { w: 0, hijos: 0 };
      q.est = estado(q.capa); if (h && (!q.est || h === 'demolición')) q.est = h;      // una unidad puesta en una capa de demolición se lleva lo de adentro
      q.ka = q.k === '*' ? '*#' + q.f : q.k; porK[q.k] = porK[q.k] || { f: {}, est: {}, at: {}, v: 0 };
      a.w = Math.max(a.w, Math.max(q.w, q.h) * u); a.hijos = Math.max(a.hijos, q.hijos);
    });
    P.forEach(function (q) {      // ab: se abre · sue: todos los que lo llevan se abren
      var a = porA[q.k + '#' + q.f], p = P[q.padre], k = C[q.ka] = C[q.ka] || { k: q.ka, nom: q.k === '*' ? '' : q.k, n: 0, de: 0, con: 0, abierto: false, hijos: 0 };
      q.ab = q.hijos > 0 && (q.ka in abre ? !!abre[q.ka] : a.w > 180 || a.hijos > 3); q.sue = !p || p.ab && p.sue;
      k.de++; k.hijos = Math.max(k.hijos, q.hijos); if (q.hijos) k.con++; if (q.ab && q.sue) { k.n++; k.abierto = true; }
    });
    /* el mismo bloque puesto dos veces en el mismo punto (pasa mucho): cuenta uno. Por la distancia (media pulgada), y solo entre los que se ven, o entre los que no.
       También el medio de su dibujo: dos receptáculos espalda con espalda se ponen en el mismo punto de la pared, uno volteado (MIRROR), y son dos. Y con otro TYPE, también */
    function tipoDe(q) { return q.at ? Object.keys(q.at).filter(function (t) { return TIPO_FIJO.test(t); }).sort().map(function (t) { return t + '=' + q.at[t].toUpperCase(); }).join() : ''; }
    function repetido(q) {
      var s = [q.k, q.f, q.capa, q.ve ? 1 : 0, tipoDe(q)].join('|') + '|', X = q.x * u, Y = q.y * u, i = Math.floor(X), j = Math.floor(Y), a = X - i < 0.5 ? i - 1 : i + 1, b = Y - j < 0.5 ? j - 1 : j + 1, si;
      si = [[i, j], [a, j], [i, b], [a, b]].some(function (c) { return (vistos[s + c.join()] || []).some(function (o) { var g = Math.abs(o.rot - q.rot) % 360; return Math.hypot(o.x * u - X, o.y * u - Y) <= 0.5 && Math.hypot(o.cx - q.cx, o.cy - q.cy) * u <= 0.5 && (g < 2 || g > 358); }); });
      if (!si) (vistos[s + i + ',' + j] = vistos[s + i + ',' + j] || []).push(q);
      return si;
    }
    P.forEach(function (q) {
      if (q.ab || !q.sue) return;
      if (repetido(q)) { rep++; q.rep = 1; return; } q.rep = 0;
      cuenta.push(q);
      if (q.ve) { var a = porK[q.k]; a.f[q.f] = 1; a.est[q.est] = 1; if (q.at) Object.keys(q.at).forEach(function (t) { var m = a.at[t] = a.at[t] || {}, v = q.at[t].toUpperCase(); m[v] = (m[v] || 0) + 1; }); a.v++; }
    });
    /* de: la etiqueta por la que se separa de fábrica. La que dice el tipo (TYPE antes que las demás), siempre: aunque todas sean A (en otra hoja serán B), aunque haya
       veinte y aunque a alguna le falte. MARK, TAG y parecidas, con 2 a 12 valores en 8 de cada 10; o con uno solo. tipo: la que trae varios.
       hay: por las que se puede separar. n: cuántos valores tiene cada una */
    function atrDe(k) {
      var a = porK[k], N = {}, V = {}, T = Object.keys(a.at), fijo, otro, varias = function (t) { return V[t] > 1 || N[t] < a.v; }, justa = function (t) { return V[t] > 1 && V[t] < 13 && N[t] >= a.v * 0.8; };
      T.forEach(function (t) { var v = Object.keys(a.at[t]); V[t] = v.length; N[t] = v.reduce(function (s, x) { return s + a.at[t][x]; }, 0); });
      function va(t) { return t === 'TYPE' ? 0 : t === 'TIPO' ? 1 : /^FIXT/.test(t) ? 2 : 3; }
      fijo = T.filter(function (t) { return TIPO_FIJO.test(t); }).sort(function (x, y) { return va(x) - va(y); }); otro = T.filter(function (t) { return TIPO_ATR.test(t); });
      return { de: fijo.filter(varias)[0] || otro.filter(function (t) { return justa(t) && (V[t] < N[t] || !fijo.length); })[0] || fijo[0] || otro.filter(function (t) { return V[t] === 1 && N[t] >= a.v * 0.8; })[0] || '', tipo: fijo.concat(otro).filter(function (t) { return V[t] > 1; })[0] || '',
        hay: T.filter(function (t) { return fijo.indexOf(t) >= 0 ? varias(t) : justa(t) || V[t] > 1 && otro.indexOf(t) >= 0; }), n: V };
    }
    var A = {}; Object.keys(porK).forEach(function (k) { A[k] = atrDe(k); });
    cuenta.forEach(function (q) {
      var a = porK[q.k], t = A[q.k], o = parte[q.k] || {}, varios = Object.keys(a.f).length > 1, dib = varios || q.k === '*', capa = 'capa' in o ? o.capa : Object.keys(a.est).length > 1, atr = 'atr' in o ? o.atr : t.de, val = atr && q.at ? q.at[atr] || '' : '';
      q.d = q.est + '|' + q.f + (varios ? '*' : '') + '|' + (t.de ? t.de + '=' + (q.at && q.at[t.de] || '').toUpperCase() : '');      // qué era al contarlo (ver `cambio`). No depende de cómo él separó las filas
      var c = q.k + (dib ? '#' + q.f : '') + (atr ? '@' + atr + '=' + val.toUpperCase() : '') + (capa ? '/' + q.capa.toUpperCase().replace(/^.*(\$\d+\$|\|)/, '') + (q.est !== estado(q.capa) ? '!' + q.est : '') : '');
      var g = G[c]; if (!g) { g = G[c] = { c: c, k: q.k, ka: q.ka, f: dib ? q.f : '', atr: atr, val: val, capa: capa ? q.capa : '', q: [], ocultos: [], lejos: [], capas: {}, nombres: {}, w: 0, hijos: 0, sinDib: 0, hayAtr: t.hay, tipo: t.tipo, nAtr: t.n }; orden.push(g); }
      if (!q.ve) { g.ocultos.push(q); return; }
      if (B && (q.cx < B[0] || q.cx > B[2] || q.cy < B[1] || q.cy > B[3])) { g.lejos.push(q); return; }
      g.q.push(q); g.capas[q.capa] = (g.capas[q.capa] || 0) + 1; g.nombres[q.n] = (g.nombres[q.n] || 0) + 1; g.w = Math.max(g.w, Math.max(q.w, q.h) * u); g.hijos = Math.max(g.hijos, q.hijos); if (q.sinDib) g.sinDib++;
    });
    orden.forEach(function (g) {
      var L = g.q.length ? g.q : g.ocultos; g.estado = L.length && L.every(function (q) { return q.est === L[0].est; }) ? L[0].est : '';      // si él juntó existentes y nuevos, la fila no es ni una cosa ni la otra
      g.elec = Object.keys(g.capas).some(elec);
    });
    /* dentro: los símbolos eléctricos que lleva dentro uno que cuenta como uno, y que así no se cuentan (un baño de 8 pies con su GFCI y su luz). Solo si él no está en una
       capa eléctrica: si lo está, el aparato es él, y lo de adentro son sus piezas (un GFCI suele ser el receptáculo sencillo con sus letras) */
    P.forEach(function (q) { q.dentro = 0; });
    P.forEach(function (q) {
      var r, t = null; if (q.sue || q.ab || !q.ve || !elec(q.capa)) return;
      for (r = P[q.padre]; r; r = P[r.padre]) if (!r.ab) { if (t && elec(t.capa)) return; t = r; }      // t: el de más afuera de los que no se abren. Si uno de en medio es eléctrico, cuenta él y no sus piezas
      if (t && !t.rep && !elec(t.capa)) t.dentro++;
    });
    // n: los que de verdad se abrieron, de los `de` que hay
    var ab = Object.keys(C).filter(function (k) { return C[k].hijos > 0; }).map(function (k) { k = C[k]; return { k: k.k, nom: k.nom, n: k.abierto ? k.n : k.con, de: k.de, abierto: k.abierto, hijos: k.hijos }; });
    return { filas: orden.sort(function (x, y) { return (y.elec - x.elec) || (y.q.length - x.q.length) || (x.c < y.c ? -1 : 1); }), repetidos: rep, contenedores: ab };
  }
  /* la seña de un puesto, para saber en otra lectura que es el mismo: su número, su bloque y su sitio (en pulgadas del archivo). Y si ya pasó por `filas`, un cuarto
     pedazo con lo que era: su estado, su dibujo y su tipo (`q.d`) */
  function sena(q, u) { return (q.id.length > 40 ? '~' + huellaTxt(q.id) : q.id) + '.' + huellaTxt(q.k).slice(-5) + '.' + huellaTxt(q.k + '|' + Math.round(q.x * u) + '|' + Math.round(q.y * u)).slice(-6) + (q.d === undefined ? '' : '.' + senaDe(q.d)); }
  function senaDe(d) { return huellaTxt(d).slice(-6); }
  // la pieza de una seña: número, bloque y sitio. En un archivo sin números, también lo que era: es lo único que separa un existente del nuevo que va encima
  function pieza(s) { var t = String(s || '').split('.'); return t[0] ? t.slice(0, 3).join('.') : t.join('.'); }
  // ¿sigue siendo lo que era al contarlo? era: su `d` de entonces → '' si es lo mismo, o en qué cambió: «de TYPE A a TYPE B», «a demolición»
  function cambio(era, q) {
    var a = /^([^|]*)\|([^|]*)\|([^]*)$/.exec(String(era || '')), b = /^([^|]*)\|([^|]*)\|/.exec(q.d || ''), o = [], i, t, v, w; if (!a || !b) return '';
    if ((i = a[3].indexOf('=')) > 0) { t = a[3].slice(0, i); v = a[3].slice(i + 1); w = q.at && q.at[t] || ''; if (w.toUpperCase() !== v) o.push('de ' + (v ? t + ' ' + v : 'sin ' + t) + ' a ' + (w ? t + ' ' + w : 'sin ' + t)); }
    if (a[1] !== b[1]) o.push(b[1] ? 'a ' + b[1] : 'de ' + a[1] + ' a nuevo');
    if (a[2].replace('*', '') !== b[2].replace('*', '') && /\*/.test(a[2] + b[2])) o.push('a otro dibujo');      // con un solo dibujo antes y ahora, es el mismo bloque dibujado de otra manera
    return o.join(' y ');
  }

  /* OTRA LECTURA DEL MISMO DIBUJO: cuáles ya están contados. Uno con una: cada marca sirve para un solo bloque, así que nunca cuenta doble ni de menos.
     Q: [{ s: su seña, x, y, r: su medio tamaño, cat: la categoría de su fila, si ya la tiene }] en pulgadas de la hoja · M: las marcas de la hoja { id, x, y, cat, dxf } · puestas: las señas que ya se contaron aquí
     → de: por cada Q, el id de su marca, o '' (nuevo), o '-' (se contó y la quitaste) · sobran: marcas de un DXF que ya no tienen su bloque · corre: cuánto se corrió el dibujo entero
       encima: { j: id } una marca puesta a mano que está encima de ese símbolo pero es de otra categoría: no vale por él */
  function casa(Q, M, puestas) {
    var de = Q.map(function () { return ''; }), libre = M.map(function () { return true; }), P = [{}, {}, {}], E = {}, con = {}, encima = {}, por, dx = [], dy = [], n1 = {}, mismoSitio = 0, mx, my, juntas, corrido;
    /* maneras de ser el mismo: 0, la pieza entera · 1, el mismo bloque en el mismo sitio · 2, el mismo número y el mismo bloque, aunque se haya corrido
       3, como la 1 y además siendo lo mismo que era: con otros números, separa el existente del nuevo que va encima. Y al final, lo que era, solo */
    function claves(s) { var t = String(s || '').split('.'); return t.length < 3 ? ['', '', '', '', ''] : [pieza(s), t[1] + '.' + t[2], t[0] ? t[0] + '.' + t[1] : '', t[3] ? t.slice(1).join('.') : '', t[3] || '']; }
    var KQ = Q.map(function (q) { return claves(q.s); }), KM = M.map(function (m) { return claves(m.dxf); }), bloM = M.map(function (m) { return m.dxf ? String(m.dxf).split('.')[1] : null; });      // (una vez: con 5,000 marcas, partirlo para cada par tardaba segundos)
    function indice(n) { var o = {}; M.forEach(function (m, i) { var k = libre[i] && KM[i][n]; if (k) (o[k] = o[k] || []).push(i); }); return o; }
    function medio(L) { L = L.slice().sort(function (a, b) { return a - b; }); return L[L.length >> 1] || 0; }
    /* antes de casar, ¿se corrió el dibujo entero? Lo dicen los que tienen el mismo número y el mismo bloque: si la mayoría se movió lo mismo, y son más que los que
       siguen en su sitio, el sitio ya no vale. (Corrido justo lo que mide la reja de las luces, cada luz caía en la marca de su vecina) */
    por = indice(2); Q.forEach(function (q, j) { var L = por[KQ[j][2]], i = L && L.shift(); if (i === undefined) return; dx.push(M[i].x - q.x); dy.push(M[i].y - q.y); });
    mx = medio(dx); my = medio(dy); juntas = dx.filter(function (v, i) { return Math.abs(v - mx) < 1 && Math.abs(dy[i] - my) < 1; }).length;
    KM.forEach(function (k) { if (k[1]) n1[k[1]] = (n1[k[1]] || 0) + 1; }); KQ.forEach(function (k) { if (n1[k[1]] > 0) { n1[k[1]]--; mismoSitio++; } });
    corrido = juntas > 4 && juntas > dx.length * 0.6 && juntas > mismoSitio; if (!corrido) mx = my = 0;
    (corrido ? [0, 2] : [0, 3, 1, 2]).forEach(function (n) {
      por = indice(n); Q.forEach(function (q, j) { var L = !de[j] && KQ[j][n] && por[KQ[j][n]], i = L ? L.shift() : undefined; if (i === undefined) return; libre[i] = false; de[j] = M[i].id; });
    });
    Q.forEach(function (q, j) {      // y una marca que ya está encima de él: de otra lectura, si es del mismo bloque; o tuya, si es de la categoría de su fila o la fila todavía no tiene
      if (de[j]) return; var R = Math.max(6, q.r * 0.7), mejor = -1, d = R, d2 = R, bq = q.s.split('.')[1];
      M.forEach(function (m, i) {
        if (!libre[i] || bloM[i] !== null && bloM[i] !== bq) return; var e = Math.hypot(m.x - q.x - mx, m.y - q.y - my) + (KM[i][4] && KQ[j][4] && KM[i][4] !== KQ[j][4] ? 0.5 : 0);
        if (bloM[i] === null && q.cat && m.cat !== q.cat) { if (e <= d2) { d2 = e; encima[j] = m.id; } } else if (e <= d) { d = e; mejor = i; }
      });
      if (mejor >= 0) { libre[mejor] = false; de[j] = M[mejor].id; delete encima[j]; }
    });
    /* «la quitaste»: su pieza entera estaba contada; o su sitio o su número lo estaban, y esa seña no la explica otro símbolo ni otra marca. (Uno nuevo puesto encima de
       un existente no es el existente que él quitó) */
    KQ.forEach(function (k) { E[k[0]] = 1; }); KM.forEach(function (k, i) { if (!libre[i] && k[0]) E[k[0]] = con[k[0]] = 1; });
    (puestas || []).forEach(function (s) { var k = claves(s); P[0][k[0]] = 1; if (E[k[0]]) return; if (!corrido) P[1][k[1]] = 1; if (k[2]) P[2][k[2]] = 1; });
    KQ.forEach(function (k, j) { if (!de[j] && k[0] && (P[0][k[0]] || P[1][k[1]] || P[2][k[2]])) de[j] = '-'; });
    return { de: de, sobran: M.filter(function (m, i) { return libre[i] && KM[i][0] && !con[KM[i][0]]; }).map(function (m) { return m.id; }), corre: corrido && Math.hypot(mx, my) > 1 ? [mx, my] : null, encima: encima };
  }
  /* la unidad de un archivo que no la dice: por el tamaño del bloque de en medio (un aparato dibujado mide de 4" a 4'). Con unidades de arquitecto o de ingeniero, siempre pulgadas */
  function adivina(D, S) {
    if (D.lun === 3 || D.lun === 4) return 1;
    var L = S.puestos.filter(function (q) { return q.ve && !q.hijos && q.w > 0; }).map(function (q) { return Math.max(q.w, q.h); }).sort(function (a, b) { return a - b; }), m = L[L.length >> 1];
    return !m ? 1 : m < 3 ? (D.metrico && m < 0.6 ? 6 : 2) : m < 75 ? 1 : 4;
  }
  /* ---------- 7. el dibujo en un PDF de una página ----------
     hoja: { u: pulgadas por unidad, f: pulgadas de obra por pulgada de papel, W, H: el papel en pulgadas, x0, y0: el punto del archivo que cae en la esquina de arriba a la izquierda } */
  function bytes(s) { var b = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }
  function n2(v) { return String(Math.round(v * 100) / 100); }
  var RAROS = { '½': 189, '¼': 188, '¾': 190, 'Ø': 216, '–': 150, '—': 151, '“': 147, '”': 148, '’': 146, '•': 149 };
  function txtPdf(t) { var o = '', i, c; for (i = 0; i < t.length; i++) { c = RAROS[t[i]] || t.charCodeAt(i); if (c > 255) c = 63; if (c < 32) c = 32; o += c === 40 || c === 41 || c === 92 ? '\\' + String.fromCharCode(c) : String.fromCharCode(c); } return o; }
  var ANCHO = 0.52;      // lo que ocupa una letra de Helvetica, en su tamaño (de media): para centrar
  function pdf(S, H, titulo, comprime) {
    var k = H.u / H.f * 72, X = function (x) { return (x - H.x0) * k; }, Y = function (y) { return H.H * 72 - (H.y0 - y) * k; }, porCapa = {}, orden = [], partes = [], b = [];
    function de(c) { if (!porCapa[c]) { porCapa[c] = { t: [], x: [], r: [] }; orden.push(c); } return porCapa[c]; }
    S.trazos.forEach(function (t) { de(t.capa).t.push(t); }); S.textos.forEach(function (t) { de(t.capa).x.push(t); }); S.rellenos.forEach(function (t) { de(t.capa).r.push(t); });
    orden.sort();
    function echa(s) { b.push(s); if (b.length > 4000) { partes.push(bytes(b.join(''))); b = []; } }
    echa('1 J 1 j 0.35 w\n');
    // los rellenos de todas las capas van primero: el de una pared o un cuarto no tapa lo que otra capa pone encima
    orden.forEach(function (c, i) {
      if (!porCapa[c].r.length) return; echa('/OC /L' + i + ' BDC\n');
      porCapa[c].r.forEach(function (t) { var s = t.c.map(function (v) { return n2(v / 255); }).join(' ') + ' rg\n'; [t.p].concat(t.mas || []).forEach(function (p) { for (var j = 0; j < p.length; j += 2) s += n2(X(p[j])) + ' ' + n2(Y(p[j + 1])) + (j ? ' l ' : ' m '); }); echa(s + 'f*\n'); });
      echa('EMC\n');
    });
    orden.forEach(function (c, i) {
      var P = porCapa[c], col = '', ray = '', n = 0;
      echa('/OC /L' + i + ' BDC\n');
      P.t.sort(function (p, q) { var x = p.c.join() + (p.raya || ''), y = q.c.join() + (q.raya || ''); return x < y ? -1 : x > y ? 1 : 0; });
      P.t.forEach(function (t) {
        var c2 = t.c.map(function (v) { return n2(v / 255); }).join(' '), r2 = t.raya ? '[' + t.raya.map(function (v) { return n2(Math.max(0.3, v * k)); }).join(' ') + '] 0 d\n' : '[] 0 d\n', s = '', j;
        if (c2 !== col || r2 !== ray || n > 400) { if (n) echa('S\n'); n = 0; if (c2 !== col) echa(c2 + ' RG\n'); if (r2 !== ray && (ray || t.raya)) echa(r2); col = c2; ray = r2; }
        for (j = 0; j < t.p.length; j += 2) s += n2(X(t.p[j])) + ' ' + n2(Y(t.p[j + 1])) + (j ? ' l ' : ' m ');
        echa(s + '\n'); n++;
      });
      if (n) echa('S\n'); if (ray && ray !== '[] 0 d\n') echa('[] 0 d\n');
      P.x.forEach(function (t) {
        var sz = t.al * k / 0.72, R = t.txt.split('\n'), a = t.rot * RAD, co = Math.cos(a), si = Math.sin(a), alto = R.length * sz * 1.2; if (!(sz > 0.2) || sz > 5000) return;
        echa(t.c.map(function (v) { return n2(v / 255); }).join(' ') + ' rg\n');
        R.forEach(function (ln, i2) {
          if (!ln.trim()) return;
          var w = ln.length * sz * ANCHO, jh = jOriz(t), dx = -w * jh / 2, dy = t.m ? (t.m < 4 ? -t.al * k : t.m < 7 ? alto / 2 - t.al * k : alto - t.al * k) - i2 * sz * 1.2 : t.jv === 3 ? -t.al * k : t.jv === 2 || t.j === 4 ? -t.al * k / 2 : 0;
          echa('BT /F1 ' + n2(sz) + ' Tf ' + [co, si, -si, co].map(function (v) { return v.toFixed(4); }).join(' ') + ' ' + n2(X(t.x) + dx * co - dy * si) + ' ' + n2(Y(t.y) + dx * si + dy * co) + ' Tm (' + txtPdf(ln) + ') Tj ET\n');
        });
      });
      echa('EMC\n');
    });
    partes.push(bytes(b.join('')));
    var tot = partes.reduce(function (s, p) { return s + p.length; }, 0), cont = new Uint8Array(tot), pos = 0; partes.forEach(function (p) { cont.set(p, pos); pos += p.length; });
    return (comprime ? comprime(cont) : Promise.resolve(null)).then(function (z) {
      var out = [], at = 0, of = [], nO = 6 + orden.length;
      function m(x) { var q = typeof x === 'string' ? bytes(x) : x; out.push(q); at += q.length; }
      function ob(i, d, f) { of[i] = at; m(i + ' 0 obj\n' + d); if (f) { m('\nstream\n'); m(f); m('\nendstream'); } m('\nendobj\n'); }
      var L = orden.map(function (c, i) { return (7 + i) + ' 0 R'; }).join(' ');
      m('%PDF-1.5\n%\xE2\xE3\xCF\xD3\n');
      ob(1, '<< /Type /Catalog /Pages 2 0 R /OCProperties << /OCGs [' + L + '] /D << /Order [' + L + '] /ON [' + L + '] >> >> >>');
      ob(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
      ob(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + n2(H.W * 72) + ' ' + n2(H.H * 72) + '] /Resources << /Font << /F1 5 0 R >> /Properties << ' + orden.map(function (c, i) { return '/L' + i + ' ' + (7 + i) + ' 0 R'; }).join(' ') + ' >> >> /Contents 4 0 R >>');
      ob(4, '<< /Length ' + (z || cont).length + (z ? ' /Filter /FlateDecode' : '') + ' >>', z || cont);
      ob(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      ob(6, '<< /Title (' + txtPdf(titulo || 'DXF') + ') /Producer (MXP Planos) >>');
      orden.forEach(function (c, i) { ob(7 + i, '<< /Type /OCG /Name (' + txtPdf(c) + ') >>'); });
      var x = at, s = 'xref\n0 ' + (nO + 1) + '\n0000000000 65535 f \n', i; for (i = 1; i <= nO; i++) s += ('0000000000' + of[i]).slice(-10) + ' 00000 n \n';
      m(s + 'trailer\n<< /Size ' + (nO + 1) + ' /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + x + '\n%%EOF\n');
      return new Blob(out, { type: 'application/pdf' });
    });
  }
  /* la caja del plano sin lo que quedó tirado lejos (un trazo suelto a dos millas hacía el plano de un puntito). Solo si lo de lejos es menos de 1 de cada 100
     → { caja, lejos: cuántos trazos y textos quedan fuera }. Con lo que pasó del tope de trazos: sus puntos, y el sitio de los símbolos que se ven */
  function cajaBuena(S) {
    var X = [], Y = [], T, c = S.caja, n = 0; if (!c) return { caja: null, lejos: 0 };
    T = S.trazos.map(function (t) { return [t.p[0], t.p[1]]; }).concat(S.textos.map(function (t) { return [t.x, t.y]; }));
    T.forEach(function (p) { X.push(p[0]); Y.push(p[1]); }); S.resto.forEach(function (v, i) { (i % 2 ? Y : X).push(v); });
    if (X.length < 20) return { caja: c, lejos: 0 }; function orden(a, b) { return a - b; } X.sort(orden); Y.sort(orden);
    var q = function (L, k) { return L[Math.min(L.length - 1, Math.max(0, Math.round((L.length - 1) * k)))]; }, w = q(X, 0.99) - q(X, 0.01), h = q(Y, 0.99) - q(Y, 0.01), m = Math.max(w, h), b = [q(X, 0.01) - m, q(Y, 0.01) - m, q(X, 0.99) + m, q(Y, 0.99) + m];
    if (!(m > 0) || c[0] >= b[0] && c[1] >= b[1] && c[2] <= b[2] && c[3] <= b[3]) return { caja: c, lejos: 0 };
    var r = [Infinity, Infinity, -Infinity, -Infinity], mete = function (p, callado) { var i, d = false; for (i = 0; i < p.length; i += 2) if (p[i] < b[0] || p[i] > b[2] || p[i + 1] < b[1] || p[i + 1] > b[3]) d = true; if (d) { if (!callado) n++; return; } for (i = 0; i < p.length; i += 2) { r[0] = Math.min(r[0], p[i]); r[1] = Math.min(r[1], p[i + 1]); r[2] = Math.max(r[2], p[i]); r[3] = Math.max(r[3], p[i + 1]); } };
    S.trazos.forEach(function (t) { mete(t.p); }); S.textos.forEach(function (t) { mete([t.x, t.y]); });
    S.puestos.forEach(function (q) { if (q.ve && (q.w || q.h || q.sinDib || S.cortado)) mete([q.cx - q.w / 2, q.cy - q.h / 2, q.cx + q.w / 2, q.cy + q.h / 2], 1); });
    return { caja: r[2] > r[0] ? r : c, lejos: n };
  }
  /* la hoja donde cabe: 36×24 (o 24×36 si es alto), a la primera escala de la lista en la que el dibujo entra con una pulgada de margen. Centrado */
  function hojaPara(caja, u, escalas) {
    var w = Math.max(1, (caja[2] - caja[0]) * u), h = Math.max(1, (caja[3] - caja[1]) * u), alto = h > w, W = alto ? 24 : 36, H = alto ? 36 : 24, f = 0;
    (escalas || [48, 96, 192, 240, 360, 480, 600]).some(function (e) { if (w <= (W - 2) * e && h <= (H - 2) * e) { f = e; return true; } return false; });
    if (!f) f = Math.ceil(Math.max(w / (W - 2), h / (H - 2)) / 600) * 600;
    return { u: u, f: f, W: W, H: H, x0: caja[0] - (W * f - w) / 2 / u, y0: caja[3] + (H * f - h) / 2 / u };
  }
  var API = { lee: lee, despliega: despliega, mini: mini, filas: filas, sena: sena, senaDe: senaDe, pieza: pieza, cambio: cambio, casa: casa, adivina: adivina, pdf: pdf, hojaPara: hojaPara, cajaBuena: cajaBuena, UDS: UDS, claveNom: claveNom, estadoCapa: estadoCapa, colorCad: colorCad, enPapel: enPapel };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.MXP_DXF = API;
})(typeof window !== 'undefined' ? window : this);

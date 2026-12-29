/* MXP Planos · N40 (27/12/2026) · LOS EQUIPOS DEL RISER, vistos de frente (front elevation), para js/riser.js.
 *
 * Unidad: PULGADA REAL del equipo. Origen arriba a la izquierda, y hacia abajo. Todo lo dibujado cae dentro de 0..w, 0..h (hub, palanca y losa incluidos);
 * `cuerpo` es la caja del gabinete solo.
 *
 *   RISER_EQ.dibuja(clave, o) -> { w, h, svg, nombre, es, medida, cuerpo:{x,y,w,h}, entra:{ arriba:[{x,y,de?}], abajo:[...], izq:[...], der:[...] } }, o null si no existe
 *   RISER_EQ.panel(o) · banco(o) · tablero(o): los que cambian con sus opciones
 *   o = { esc: puntos de papel (1/72") por pulgada real, pl: cuanto se multiplica el grueso (1 = el de abajo), tinta }
 *
 * EL GRUESO DE LINEA SALE EN PUNTOS DE PAPEL, no en pulgadas del equipo. Por eso cada dibujo se hace para una escala, y con menos escala se cae solo el
 * detalle que se empastaria (digitos, tornillos, bisagras).
 *   1:24 (1/2"=1'-0") esc 3 | 1:32 (3/8") esc 2.25 | 1:48 (1/4") esc 1.5 | 1:64 esc 1.125
 * Los paneles, el MDP y los combos van con la PUERTA CERRADA (Edgar, 27/12). El switchboard se ve con sus palancas: ese es su frente cerrado.
 *
 * ES5, sin DOM, sin letras dentro del dibujo. Se dibuja cuando se pide: al cargar no se dibuja nada. Lo que solo tapa lleva data-fondo (el DXF no lo saca) */
(function (raiz) {
  'use strict';

  var ESC = 1.5;                               /* escala de la tabla: 1/4" = 1'-0" */
  var TRAZO = { g: 1.05, m: 0.6, f: 0.34 };    /* tres gruesos, en puntos de papel */

  function n(v) { return String(Math.round(v * 1000) / 1000); }

  /* ------------------------------------------------------------------ pluma */
  function Pluma(esc, tinta, pl) { this.e = esc; this.g = pl || 1; this.k = tinta || '#14161a'; this.s = []; this.q = null; }
  Pluma.prototype = {
    /* cabe(pulgadas, puntos): ese hueco mide en el papel por lo menos esos puntos? */
    cabe: function (pulg, pt) { return pulg * this.e >= pt - 1e-9; },
    u: function (pt) { return pt / this.e; },
    st: function (g, raya) {
      return ' stroke-width="' + n(TRAZO[g] * this.g / this.e) + '"' +
        (raya ? ' stroke-dasharray="' + n(2.2 / this.e) + ' ' + n(1.3 / this.e) + '"' : '');
    },
    fi: function (f) { return f === 'w' ? ' fill="#fff" stroke="none" data-fondo="1"' : f === 'b' ? ' fill="#fff"' : f === 'n' ? ' fill="' + this.k + '" stroke="none"' : ''; },
    suelta: function () {
      if (this.q) { this.s.push('<path d="' + this.q.d + '"' + this.q.a + '/>'); this.q = null; }
    },
    pon: function (t) { this.suelta(); this.s.push(t); },
    /* linea: las seguidas del mismo grueso van en un solo path */
    l: function (x1, y1, x2, y2, g, raya) {
      var a = this.st(g || 'f', raya), d = 'M' + n(x1) + ' ' + n(y1) + 'L' + n(x2) + ' ' + n(y2);
      if (this.q && this.q.a === a) this.q.d += d; else { this.suelta(); this.q = { a: a, d: d }; }
    },
    r: function (x, y, w, h, g, f, rx, raya) {
      this.pon('<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '"' +
        (rx ? ' rx="' + n(rx) + '"' : '') + this.fi(f) + (f === 'n' ? '' : this.st(g || 'f', raya)) + '/>');
    },
    c: function (x, y, r, g, f, raya) {
      this.pon('<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '"' + this.fi(f) +
        (f === 'n' ? '' : this.st(g || 'f', raya)) + '/>');
    },
    o: function (x, y, rx, ry, g, f, raya) {
      this.pon('<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(rx) + '" ry="' + n(ry) + '"' + this.fi(f) +
        (f === 'n' ? '' : this.st(g || 'f', raya)) + '/>');
    },
    /* d: path con numeros en un arreglo mezclado, ['M',x,y,'L',x,y] */
    d: function (p, g, f, raya) {
      var t = '', i;
      for (i = 0; i < p.length; i++) t += typeof p[i] === 'number' ? n(p[i]) + ' ' : p[i];
      this.pon('<path d="' + t.replace(/ $/, '').replace(/ ([A-Za-z])/g, '$1') + '"' + this.fi(f) + (f === 'n' || f === 'w' ? '' : this.st(g || 'f', raya)) + '/>');
    },
    fin: function (dx, dy) {
      this.suelta();
      return '<g fill="none" stroke="' + this.k + '" stroke-linejoin="round"' +
        (dx || dy ? ' transform="translate(' + n(dx || 0) + ' ' + n(dy || 0) + ')"' : '') + '>' + this.s.join('') + '</g>';
    }
  };

  /* ------------------------------------------------------------------ piezas */

  /* tornillo: punto en chico, circulo con su ranura de cerca */
  function tornillo(p, x, y, r) {
    r = r || 0.32;
    if (!p.cabe(r * 2, 1.3)) return;
    if (p.cabe(r * 2, 3.2)) { p.c(x, y, r, 'f', 'b'); p.l(x - r * 0.6, y + r * 0.6, x + r * 0.6, y - r * 0.6, 'f'); }
    else p.c(x, y, Math.min(r, p.u(0.55)), 'f', 'n');
  }
  function esquinas(p, x, y, w, h, m, r) {
    tornillo(p, x + m, y + m, r); tornillo(p, x + w - m, y + m, r);
    tornillo(p, x + m, y + h - m, r); tornillo(p, x + w - m, y + h - m, r);
  }
  function bisagras(p, x, y, h, cuantas) {
    var i, b = Math.min(3, h * 0.09), c = cuantas || 2;
    for (i = 0; i < c; i++) {
      var yb = y + h * (c === 1 ? 0.5 : 0.14 + 0.72 * i / (c - 1));
      p.r(x - 0.45, yb - b / 2, 0.9, b, 'f', 'b');
    }
  }
  /* tarjeta con letras: marco y sus renglones cuando caben */
  function placa(p, x, y, w, h, renglones) {
    var i, r = renglones || 0;
    p.r(x, y, w, h, 'f', 'b');
    if (r && p.cabe(h / (r + 1), 1.35)) for (i = 1; i <= r; i++) p.l(x + w * 0.14, y + h * i / (r + 1), x + w * (i === r && r > 1 ? 0.62 : 0.86), y + h * i / (r + 1), 'f');
  }
  /* aviso de alto voltaje: triangulo con su rayo */
  function aviso(p, cx, cy, t) {
    p.d(['M', cx, cy - t * 0.58, 'L', cx + t * 0.6, cy + t * 0.46, 'L', cx - t * 0.6, cy + t * 0.46, 'Z'], 'f', 'b');
    p.d(['M', cx + t * 0.06, cy - t * 0.3, 'L', cx - t * 0.15, cy + t * 0.12, 'L', cx - t * 0.01, cy + t * 0.1, 'L', cx - t * 0.07, cy + t * 0.38,
      'L', cx + t * 0.16, cy - t * 0.03, 'L', cx + t * 0.02, cy - t * 0.02, 'Z'], 'f', 'n');
  }
  /* rejilla: ranuras horizontales, con un paso que nunca baja de lo que se lee */
  function rejilla(p, x, y, w, h, paso, g) {
    var c = Math.max(1, Math.round(h / Math.max(paso, p.u(2)))), i;
    for (i = 0; i < c; i++) p.l(x, y + h * (i + 0.5) / c, x + w, y + h * (i + 0.5) / c, g || 'f');
  }
  function aletas(p, x, y, w, h, paso, g) {
    var c = Math.max(1, Math.round(w / Math.max(paso, p.u(2)))), i;
    for (i = 1; i < c; i++) p.l(x + w * i / c, y, x + w * i / c, y + h, g || 'f');
  }
  /* hub: por donde entra el tubo arriba */
  function hub(p, cx, y, d, no) {
    if (no) { p.r(cx - d * 0.62, y - 0.55, d * 1.24, 0.6, 'f', 'b'); return; }                /* tapa ciega */
    p.r(cx - d * 0.62, y - 1.5, d * 1.24, 1.0, 'm', 'b');
    p.r(cx - d * 0.85, y - 0.5, d * 1.7, 0.5, 'm', 'b');
  }
  /* cabeza de medidor (caratula de 7-3/4"): aro con su sombra a un lado, ventanilla ancha con sus digitos, placa, reflejo del vidrio y sello */
  function cabeza(p, cx, cy) {
    var i, x;
    p.r(cx - 0.75, cy + 3.3, 1.5, 1.25, 'f', 'b');            /* tornillo del aro, con su sello */
    if (p.cabe(0.36, 1.2)) p.c(cx, cy + 4.12, 0.18, 'f', 'n');
    p.c(cx + 0.3, cy + 0.3, 3.8, 'f', 'n');                   /* la sombra del aro */
    p.c(cx, cy, 3.85, 'm', 'b');
    if (p.cabe(0.7, 0.95)) p.c(cx, cy, 3.15, 'f', 'b');
    if (p.cabe(0.8, 1.9)) {                                   /* cinco digitos de siete segmentos */
      p.r(cx - 2.35, cy - 1.95, 4.7, 1.75, 'f', 'b');
      for (i = 0; i < 5; i++) { x = cx - 1.9 + i * 0.84; p.d(['M', x, cy - 1.6, 'h', 0.44, 'v', 1.05, 'h', -0.44, 'Z', 'M', x, cy - 1.08, 'h', 0.44], 'f'); }
    } else if (p.cabe(0.8, 1.15)) {                           /* mas chico: cinco palitos dentro de su ventanilla */
      p.r(cx - 2.35, cy - 1.95, 4.7, 1.75, 'f', 'b');
      for (i = 0; i < 5; i++) p.l(cx - 1.6 + i * 0.8, cy - 1.55, cx - 1.6 + i * 0.8, cy - 0.6, 'm');
    } else p.r(cx - 2.1, cy - 1.75, 4.2, 1.4, 'f', 'n');      /* y en chico de verdad, la pantalla oscura */
    if (p.cabe(1.2, 1.7)) { p.r(cx - 1.7, cy + 0.45, 2.3, 1.2, 'f', 'b'); p.l(cx - 1.35, cy + 1.05, cx + 0.2, cy + 1.05, 'f'); }
    else p.l(cx - 1.4, cy + 1.1, cx + 0.5, cy + 1.1, 'f');
    if (p.cabe(1, 1.5)) p.l(cx + 0.95, cy + 2.3, cx + 2.3, cy + 0.95, 'f');          /* reflejo del vidrio */
    if (p.cabe(0.55, 1.05)) p.l(cx + 1.65, cy + 2.35, cx + 2.4, cy + 1.6, 'f');
  }
  /* pestillo con su sello de alambre */
  function sello(p, cx, y) {
    p.r(cx - 0.75, y - 0.55, 1.5, 1.1, 'f', 'b');
    p.c(cx, y, Math.max(0.2, p.u(0.38)), 'f', 'n');
    if (p.cabe(1, 5)) p.d(['M', cx - 0.15, y + 0.2, 'c', -0.9, 1.5, 1.2, 1.5, 0.3, 0], 'f');
  }
  /* breaker de caja moldeada: v = palanca de arriba abajo; si no, de lado */
  function breaker(p, x, y, w, h, v, g) {
    var a = v ? w : h, b = v ? h : w, cx = x + w / 2, cy = y + h / 2;
    p.r(x, y, w, h, g || 'm', 'b');
    function caja(da, db, corr, gg, f) { return v ? p.r(cx - da / 2, cy - db / 2 + corr, da, db, gg, f) : p.r(cx - db / 2 + corr, cy - da / 2, db, da, gg, f); }
    if (p.cabe(b * 0.14, 1.6)) {
      if (v) { p.l(x, y + h * 0.14, x + w, y + h * 0.14, 'f'); p.l(x, y + h * 0.86, x + w, y + h * 0.86, 'f'); }
      else { p.l(x + w * 0.14, y, x + w * 0.14, y + h, 'f'); p.l(x + w * 0.86, y, x + w * 0.86, y + h, 'f'); }
    }
    if (p.cabe(a * 0.13, 0.75)) { caja(a * 0.5, b * 0.34, 0, 'f', 'b'); caja(a * 0.3, b * 0.14, -b * 0.07, 'f', 'n'); }
    else caja(Math.max(a * 0.34, p.u(0.9)), b * 0.2, -b * 0.04, 'f', 'n');
  }
  /* manilla de puerta con su candado */
  function manilla(p, x, y, l) {
    p.r(x - 0.7, y - l / 2, 1.4, l, 'f', 'b', 0.5);
    p.r(x - Math.max(0.28, p.u(0.35)), y - l * 0.36, 2 * Math.max(0.28, p.u(0.35)), l * 0.5, 'f', 'n');
  }
  /* suelo: linea y su rayado de tierra */
  function suelo(p, x0, x1, y, paso, salta) {
    if (p.sinSuelo) return;                                              /* retoque B1 */
    var x, i, s = Math.max(paso || 14, p.u(18)), t = Math.min(2.6, p.u(5)), d = Math.max(1.1, p.u(1.9)), an = t + 2 * d;
    function libre(a) { return !(salta || []).some(function (q) { return q > a - 2.2 && q < a + an + 2.2; }); }
    p.l(x0, y, x1, y, 'm');
    for (x = x0 + s * 0.35; x + an < x1; x += s) if (libre(x)) for (i = 0; i < 3; i++) p.l(x + t + i * d, y, x + i * d, y + t, 'f');
  }
  function losa(p, x, y, w, h) { p.r(x, y, w, h, 'm', 'b'); }
  /* corte: el equipo sigue, no se dibuja entero */
  function corte(p, cx, y, w) {
    var a = w / 2 + 1.6, k = 1.5, s = Math.max(1.1, p.u(1.6));
    p.d(['M', cx - a, y - s, 'c', a * 0.7, -k * 2, a * 1.3, k * 2, 2 * a, 0, 'l', 0, 2 * s, 'c', -a * 0.7, k * 2, -a * 1.3, -k * 2, -2 * a, 0, 'Z'], 'f', 'w');
    p.d(['M', cx - a, y - s, 'c', a * 0.7, -k * 2, a * 1.3, k * 2, 2 * a, 0, 'M', cx - a, y + s, 'c', a * 0.7, -k * 2, a * 1.3, k * 2, 2 * a, 0], 'f');
  }

  /* ------------------------------------------------------------------ tubo
   * pts: [[x,y],...] en pulgadas; d diametro de afuera; r radio del codo (al eje).
   * soterrado = las dos orillas a rayas. Si el tubo no da dos lineas legibles, va una. */
  var TUBO_OD = { '1/2': 0.84, '3/4': 1.05, '1': 1.315, '1-1/4': 1.66, '1-1/2': 1.9, '2': 2.375, '2-1/2': 2.875, '3': 3.5, '3-1/2': 4, '4': 4.5 };
  function camino(pts, r) {
    var t = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]), i;
    function hacia(a, b, l) { var dx = b[0] - a[0], dy = b[1] - a[1], q = Math.sqrt(dx * dx + dy * dy) || 1; return [a[0] + dx * l / q, a[1] + dy * l / q, q]; }
    for (i = 1; i < pts.length - 1; i++) {
      var l1 = hacia(pts[i], pts[i - 1], 1)[2], l2 = hacia(pts[i], pts[i + 1], 1)[2], k = Math.min(r, l1 * (i === 1 ? 1 : 0.5), l2 * (i === pts.length - 2 ? 1 : 0.5));
      var a = hacia(pts[i], pts[i - 1], k), b = hacia(pts[i], pts[i + 1], k);
      var cruz = (pts[i][0] - pts[i - 1][0]) * (pts[i + 1][1] - pts[i][1]) - (pts[i][1] - pts[i - 1][1]) * (pts[i + 1][0] - pts[i][0]);
      t += 'L' + n(a[0]) + ' ' + n(a[1]);
      if (Math.abs(cruz) > 1e-6) t += 'A' + n(k) + ' ' + n(k) + ' 0 0 ' + (cruz > 0 ? 1 : 0) + ' ' + n(b[0]) + ' ' + n(b[1]);
    }
    i = pts[pts.length - 1];
    return t + 'L' + n(i[0]) + ' ' + n(i[1]);
  }
  /* el relleno blanco pasa un pelo de las puntas, para que el tubo no salga tapado con una raya */
  function largo(pts, k) {
    var a = pts.slice(), u = a.length - 1;
    function pasa(q, r) { var dx = q[0] - r[0], dy = q[1] - r[1], l = Math.sqrt(dx * dx + dy * dy) || 1; return [q[0] + dx * k / l, q[1] + dy * k / l]; }
    a[0] = pasa(pts[0], pts[1]); a[u] = pasa(pts[u], pts[u - 1]);
    return a;
  }
  function tuboEn(p, pts, o) {
    o = o || {};
    var d = o.d || 2.375, t = camino(pts, o.r || Math.max(4 * d, 5)), f = TRAZO.m * p.g / p.e;
    var raya = o.soterrado ? ' stroke-dasharray="' + n(4.5 / p.e) + ' ' + n(2 / p.e) + '"' : '';
    if (p.cabe(d, 2.2)) {
      p.pon('<path d="' + t + '" stroke-width="' + n(d + f) + '"' + raya + '/><path d="' + camino(largo(pts, p.u(0.25)), o.r || Math.max(4 * d, 5)) + '" stroke="#fff" data-fondo="1" stroke-width="' + n(d - f) + '"/>');
    } else p.pon('<path d="' + t + '" stroke-width="' + n(TRAZO.g * p.g / p.e) + '"' + raya + '/>');
  }
  /* copla y abrazadera, en un tramo derecho; v = tubo vertical */
  function copla(p, x, y, d, v) {
    var a = d * 1.28, l = Math.max(d * 1.1, p.u(2.4));
    if (v) p.r(x - a / 2, y - l / 2, a, l, 'm', 'b'); else p.r(x - l / 2, y - a / 2, l, a, 'm', 'b');
    if (p.cabe(l, 5)) { if (v) p.l(x - a / 2, y, x + a / 2, y, 'f'); else p.l(x, y - a / 2, x, y + a / 2, 'f'); }
  }
  function abrazadera(p, x, y, d, v) {
    var a = d * 1.16, b = Math.max(0.9, p.u(1.3)), o = Math.max(1.3, p.u(1.8));
    if (v) { p.r(x - a / 2 - o, y - b / 2, a + 2 * o, b, 'f', 'b'); p.r(x - a / 2, y - b / 2, a, b, 'm', 'b'); tornillo(p, x - a / 2 - o / 2, y, 0.25); tornillo(p, x + a / 2 + o / 2, y, 0.25); }
    else { p.r(x - b / 2, y - a / 2 - o, b, a + 2 * o, 'f', 'b'); p.r(x - b / 2, y - a / 2, b, a, 'm', 'b'); tornillo(p, x, y - a / 2 - o / 2, 0.25); tornillo(p, x, y + a / 2 + o / 2, 0.25); }
  }

  /* ------------------------------------------------------------------ fabrica
   * F[clave](o) -> { w, h (cuerpo), m:[izq,arr,der,aba] lo que sale del cuerpo,
   *                  d:function(p), e:{ar,ab,iz,de}, nombre, es, medida } */
  var F = {}, ORDEN = [];
  function hay(clave, fn) { F[clave] = fn; ORDEN.push(clave); }
  function pul(v) { var e = Math.floor(v + 1e-9), f = Math.round((v - e) * 4); return e + (f ? '-' + ['', '1/4', '1/2', '3/4'][f] : '') + '"'; }
  function med(w, h) { return pul(w) + ' W x ' + pul(h) + ' H'; }

  /* ---- medidores ---- */
  hay('meter200', function (o) {
    var w = 11, h = 15;
    return { w: w, h: h, m: [0, 1.5, 0, 0], nombre: 'METER CAN 200A', es: 'Medidor 200 A',
      d: function (p) {
        hub(p, w / 2, 0, 2.4, o && o.hub === false);
        p.r(0, 0, w, h, 'g', 'b', 0.4);
        p.l(0, 10.7, w, 10.7, 'f');
        cabeza(p, w / 2, 5.5); sello(p, w / 2, 13.6);
      },
      e: { ar: [[w / 2, -1.5]], ab: [[w / 2, h], [2.8, h], [8.2, h]], iz: [[0, 12.4]], de: [[w, 12.4]] } };
  });
  hay('meter320', function (o) {
    var w = 15, h = 33;
    return { w: w, h: h, m: [0, 1.5, 0, 0], nombre: 'METER CAN 320/400A', es: 'Medidor 320/400 A',
      d: function (p) {
        hub(p, w / 2, 0, 3.5, o && o.hub === false);
        p.r(0, 0, w, h, 'g', 'b', 0.4);
        p.l(0, 14.6, w, 14.6, 'm');
        p.r(1.5, 1.5, w - 3, 11.6, 'f', null, 0.4);
        cabeza(p, w / 2, 7.2);
        p.r(1.5, 16.1, w - 3, 13, 'f', null, 0.4);
        placa(p, w / 2 - 2.6, 18.2, 5.2, 3.2, 2);
        sello(p, w / 2 - 3.6, 31); sello(p, w / 2 + 3.6, 31);
      },
      e: { ar: [[w / 2, -1.5]], ab: [[w / 2, h], [4, h], [11, h]], iz: [[0, 24]], de: [[w, 24]] } };
  });
  hay('metermain200', function (o) {
    var w = 14, h = 28;
    return { w: w, h: h, m: [0, 1.5, 0, 0], nombre: 'METER-MAIN COMBO 200A', es: 'Medidor con main 200 A',
      d: function (p) {
        hub(p, w / 2, 0, 2.4, o && o.hub === false);
        p.r(0, 0, w, h, 'g', 'b', 0.4);
        p.l(0, 12, w, 12, 'm');
        cabeza(p, w / 2, 5.7);
        p.r(1.5, 13.6, w - 3, 12.6, 'm', 'b', 0.3);              /* puerta del main, cerrada */
        placa(p, w / 2 - 3, 16.2, 6, 3, 2);
        p.r(w / 2 - 1, 24.2, 2, 0.8, 'f', 'n');
        bisagras(p, 1.5, 13.6, 12.6, 2);
      },
      e: { ar: [[w / 2, -1.5]], ab: [[w / 2, h], [3.5, h], [10.5, h]], iz: [[0, 22]], de: [[w, 22]] } };
  });
  hay('metermain400', function (o) {
    var w = 20, h = 44;
    return { w: w, h: h, m: [0, 1.5, 0, 0], nombre: 'METER-MAIN COMBO 320/400A', es: 'Medidor con main, 320/400 A',
      d: function (p) {
        hub(p, w / 2, 0, 3.5, o && o.hub === false);
        p.r(0, 0, w, h, 'g', 'b', 0.4);
        p.l(0, 18, w, 18, 'm');
        p.r(1.6, 1.6, w - 3.2, 14.8, 'f', null, 0.4);
        cabeza(p, w / 2, 8.2);
        p.r(1.6, 19.8, w - 3.2, 21.6, 'm', 'b', 0.3);
        placa(p, w / 2 - 4, 23.6, 8, 4.4, 2);
        p.r(w / 2 - 1.1, 39.4, 2.2, 0.8, 'f', 'n');
        bisagras(p, 1.6, 19.8, 21.6, 2);
      },
      e: { ar: [[w / 2, -1.5]], ab: [[w / 2, h], [5, h], [15, h]], iz: [[0, 34]], de: [[w, 34]] } };
  });
  /* banco de medidores: modulos de hasta 4 en columna, cada uno con su breaker al lado, y su main */
  function banco(o) {
    var N = o.n || 4, A = 15.5, P = 14.5, M = o.main === false ? 0 : 24;
    var filas = N <= 4 ? N : (N % 4 && N % 3 === 0 && N <= 9 ? 3 : 4), col = Math.ceil(N / filas);
    var h = Math.max(filas, 2) * P + 5, w = M + col * A, izq = N > 8 && M ? Math.floor(col / 2) : 0;   /* con mas de 8, el main va al medio */
    var e = { ar: [], ab: [], iz: [[0, h / 2]], de: [[w, h / 2]] }, xm = izq * A, i;
    function xc(k) { return k < izq ? k * A : (M + k * A); }
    if (M) { e.ar.push([xm + M / 2, 0, 'main']); e.ab.push([xm + M / 2, h, 'main']); }
    for (i = 0; i < col; i++) { e.ar.push([xc(i) + A / 2, 0, 'modulo ' + (i + 1)]); e.ab.push([xc(i) + A / 2, h, 'modulo ' + (i + 1)]); }
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: '(' + N + ') METER BANK' + (M ? ' WITH MAIN' : ''), es: 'Banco de ' + N + ' medidores' + (M ? ' con su main' : ''),
      d: function (p) {
        var c, f, k = 0, x, y;
        if (M) {
          p.r(xm, 0, M, h, 'g', 'b');
          p.r(xm + 1.8, 2.4, M - 3.6, h - 4.8, 'm', 'b');
          var bh = Math.min(17, h * 0.4), by = Math.max(9, h * 0.24);
          placa(p, xm + M / 2 - 4, Math.min(4.6, by - 4), 8, 2.4, 1);
          breaker(p, xm + M / 2 - 4.6, by, 9.2, bh, true, 'm');
          manilla(p, xm + M - 3.5, h * 0.78, 4.4); bisagras(p, xm + 1.8, 2.4, h - 4.8, 2);
        }
        for (c = 0; c < col; c++) {
          x = xc(c); p.r(x, 0, A, h, 'g', 'b');
          p.l(x, 2.5, x + A, 2.5, 'f'); p.l(x, h - 2.5, x + A, h - 2.5, 'f');
          for (f = 0; f < filas; f++) {
            y = 2.5 + f * P + (Math.max(filas, 2) - filas) * P / 2; k++;
            if (f) p.l(x, y, x + A, y, 'f');
            if (k <= N) {
              cabeza(p, x + 5, y + P / 2 - 0.3);
              if (o.brk === false) placa(p, x + 10.3, y + P / 2 - 1.6, 3.8, 3, 1); else breaker(p, x + 10.1, y + P / 2 - 2.6, 4.2, 5, false, 'm');
            } else p.r(x + 1.6, y + 2, A - 3.2, P - 4, 'f', null, 0.4);      /* posicion libre, tapada */
          }
        }
      }, e: e };
  }
  [2, 4, 6, 8, 12].forEach(function (N) { hay('banco' + N, function (o) { return banco({ n: (o && o.n) || N, main: o && o.main, brk: o && o.brk }); }); });

  /* gabinete de CT (los CT adentro, con linea oculta) y su medidor aparte */
  hay('ct', function (o) {
    var solo = o && o.medidor === false, C = 36, h = 42, w = solo ? C : C + 7 + 11, mx = C + 7, my = 6, mh = 20;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'CT CABINET' + (solo ? '' : ' WITH REMOTE METER'), es: 'Gabinete de CT' + (solo ? '' : ' con su medidor aparte'),
      medida: '36" W x 42" H' + (solo ? '' : ' + METER 11" x 20"'),
      d: function (p) {
        var i, x;
        p.r(0, 0, C, h, 'g', 'b');
        p.r(1.8, 1.8, C - 3.6, h - 3.6, 'm', 'b');
        for (i = 0; i < 3; i++) {                                     /* barras y donas, ocultas tras la puerta */
          x = 9 + i * 8.4;
          if (!p.cabe(1.7, 4.4)) {                                      /* chico: dona y barra en linea llena */
            p.l(x, 8, x, 14.8, 'm'); p.l(x, 21.2, x, 29, 'm'); p.c(x, 18, 3.2, 'm'); p.c(x, 18, Math.max(0.9, p.u(0.7)), 'f', 'n'); continue;
          }
          p.l(x - 0.9, 7, x - 0.9, 14.6, 'f', true); p.l(x + 0.9, 7, x + 0.9, 14.6, 'f', true);
          p.l(x - 0.9, 21.4, x - 0.9, 30, 'f', true); p.l(x + 0.9, 21.4, x + 0.9, 30, 'f', true);
          p.c(x, 18, 3.4, 'f', null, true); p.c(x, 18, 1.7, 'f', null, true);
        }
        bisagras(p, 1.8, 1.8, h - 3.6, 3);
        manilla(p, C - 4.2, h * 0.52, 5.4); sello(p, C - 4.2, h * 0.52 + 5);
        if (!solo) {
          tuboEn(p, [[C, my + 14.5], [mx, my + 14.5]], { d: 1.66 });
          p.r(mx, my, 11, mh, 'g', 'b', 0.4);
          p.l(mx, my + 11, mx + 11, my + 11, 'f');
          cabeza(p, mx + 5.5, my + 5.6); sello(p, mx + 5.5, my + 18.4);
        }
      },
      e: { ar: [[C / 2, 0], [9, 0], [27, 0]], ab: [[C / 2, h], [9, h], [27, h]], iz: [[0, h * 0.7]], de: [[C, h * 0.8]] } };
  });

  /* ---- acometida aerea ---- */
  /* mufa de perfil sobre un tubo en x, con la boca en y. La acometida llega de arriba a la izquierda
   * (de xf,yf) al aislador amarrado al tubo; las tres puntas salen de la mufa, bajan con su vuelta
   * de goteo y empatan en la acometida: la de mas afuera con el mensajero, que es el neutro. */
  function mufa(p, x, y, d, xf, yf) {
    var i, a = d / 2, k = d / 2.375, yi = y + 14.5, xi = x - a - 3.4, m = (yi - yf) / (xi - xf), sp = Math.max(1, p.u(1.8));
    function ly(q, j) { return yi - (xi - q) * m - j * sp; }
    p.r(x - a * 1.45, yi - 0.9, d * 1.45, 1.8, 'm', 'b');
    p.l(x - a * 1.45, yi, xi + 1, yi, 'm'); p.c(xi, yi, 1.15, 'm', 'b');
    p.l(xi - 1, ly(xi - 1, 0), xf, yf, 'm');      /* el fiador, en la misma recta donde empata el cable de abajo */
    for (i = 0; i < 3; i++) {
      var sx = x + (-3.7 + i * 1.15) * k, sy = y + (-1.5 + i * 1.0) * k, ex = x - 11.5 - i * 2.3, ey = ly(ex, 2 - i);
      p.d(['M', sx, sy, 'C', sx - 0.4, sy + 6.6 + i * 1.6, ex + 5 + i * 0.7, ly(ex + 5 + i * 0.7, 2 - i), ex, ey].concat(i < 2 ? ['L', xf, ly(xf, 2 - i)] : []), 'm');
      if (p.cabe(1, 2.6)) p.l(ex + 0.2, ly(ex + 0.2, 2 - i), ex - 1.7, ly(ex - 1.7, 2 - i), 'g');                 /* empate: solo de cerca */
    }
    p.d(['M', x - a * 1.25, y + 1.6 * k, 'L', x - a * 1.25, y + 0.6 * k, 'L', x - 4.9 * k, y - 2.3 * k, 'L', x - 4.3 * k, y - 4 * k,
      'C', x - 2.6 * k, y - 6.6 * k, x + 2.4 * k, y - 6.4 * k, x + a * 1.25, y - 1.8 * k, 'L', x + a * 1.25, y + 1.6 * k, 'Z'], 'g', 'b');
    p.l(x - a * 1.25, y + 0.6 * k, x + a * 1.25, y + 0.6 * k, 'f');
    p.d(['M', x - a * 1.25, y + 0.6 * k, 'L', x - 4.1 * k, y - 3.1 * k], 'f');
  }
  hay('mufa', function (o) {
    var d = (o && o.d) || 2.375, w = 28, h = 30, x = 24;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'WEATHERHEAD AND SERVICE DROP', es: 'Mufa con su acometida aerea', medida: '2" CONDUIT',
      d: function (p) { tuboEn(p, [[x, h], [x, 6]], { d: d }); mufa(p, x, 7, d, 0, 14); },
      e: { ar: [], ab: [[x, h]], iz: [[0, 14]], de: [] } };
  });
  hay('mastil', function () {
    var w = 46, h = 84, x = 32, yt = 48;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'SERVICE MAST THROUGH ROOF', es: 'Mufa y mastil por el techo', medida: '2" RMC, 7\'-0" SHOWN',
      d: function (p) {
        p.d(['M', 0, yt + 13.5, 'L', w, yt - 5], 'g');                    /* techo en corte */
        p.d(['M', 0, yt + 16.4, 'L', w, yt - 2.1], 'f');
        tuboEn(p, [[x, h], [x, 6]], { d: 2.375 });
        mufa(p, x, 7, 2.375, 0, 11);
        p.d(['M', x - 1.7, yt - 6.2, 'L', x + 1.7, yt - 6.2, 'L', x + 4.6, yt - 1.2, 'L', x - 4.6, yt + 2.5, 'Z'], 'm', 'b');   /* bota del techo */
        abrazadera(p, x, 64, 2.375, true); abrazadera(p, x, 78, 2.375, true);
      },
      e: { ar: [], ab: [[x, h]], iz: [[0, 11]], de: [] } };
  });
  hay('poste', function (o) {
    var w = 66, h = Math.max(112, (o && o.alto) || 0), x = 24, ys = h - 4, yc = h > 112 ? (70 + ys) / 2 : 82;                 /* retoque B2 */
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'UTILITY POLE WITH TRANSFORMER', es: 'Poste de la compania con su transformador', medida: '30\'-0" TYP., CUT',
      d: function (p) {
        var i, a = [4.5, 14, 43.5], sp = Math.max(1.3, p.u(2));
        suelo(p, 4, 48, ys, 16, [x]);
        p.d(['M', x + 11.9, 27, 'C', x + 11.9, 20, x + 19.5, 22, x + 19.5, 7], 'f');                   /* puente de la linea a la boquilla */
        p.d(['M', x - 4, 2, 'L', x + 4, 2, 'L', x + 5.2, ys, 'L', x - 5.2, ys, 'Z'], 'g', 'b');
        p.r(0.6, 11, 47, 4.4, 'm', 'b');                                    /* cruceta y sus aisladores */
        p.l(x - 15, 15.4, x - 4.2, 27, 'f'); p.l(x + 15, 15.4, x + 4.2, 27, 'f');
        for (i = 0; i < 3; i++) { p.r(a[i] - 0.5, 7, 1, 4, 'f', 'b'); p.d(['M', a[i] - 2.2, 7.4, 'L', a[i] + 2.2, 7.4, 'L', a[i] + 1.4, 5.2, 'L', a[i] + 1.8, 3.4, 'L', a[i] - 1.8, 3.4, 'L', a[i] - 1.4, 5.2, 'Z'], 'm', 'b'); }
        p.r(x + 4.4, 41, 3.8, 3, 'f', 'b'); p.r(x + 4.6, 57, 3.6, 3, 'f', 'b');       /* transformador colgado */
        p.r(x + 8, 35, 17, 30, 'g', 'b', 1);
        p.r(x + 7.4, 33.4, 18.2, 2.6, 'm', 'b', 0.6);
        p.r(x + 11, 27, 1.8, 6.4, 'f', 'b'); p.r(x + 10.1, 28.2, 3.6, 1, 'f', 'b'); p.r(x + 10.1, 30.6, 3.6, 1, 'f', 'b');
        p.l(x + 8, 60.6, x + 25, 60.6, 'f');
        for (i = 0; i < 3; i++) {                                              /* bajada: la de la izquierda va por debajo */
          p.d(['M', x + 12 + i * 4.5, 45.8, 'C', x + 12 + i * 4.5, 52 + (2 - i) * sp, x + 29, 50 + (2 - i) * sp, w, 63 + (2 - i) * sp], 'm');
          p.c(x + 12 + i * 4.5, 45, 0.8, 'f', 'b');
        }
        corte(p, x, yc, 10);
        p.l(x - 2.6, yc + 4, x - 2.7, ys, 'f');                                   /* bajante de tierra */
      },
      e: { ar: [], ab: [], iz: [], de: [[w, 64.5]] } };
  });
  // o.suelo false: el suelo lo dibuja otro (el riser), y el margen de abajo es solo su losa. Con las 3 pulgadas del rayado, el equipo flotaba (28/12/2026)
  function bajoLosa(o, losa) { return losa + (o && o.suelo === false ? 0 : 3); }
  hay('padmount1', function (o) {
    var w = 34, h = 32;
    return { w: w, h: h, m: [6, 0, 6, bajoLosa(o, 4)], nombre: 'UTILITY PAD-MOUNT XFMR, 1-PHASE', es: 'Transformador pad-mount, monofasico',
      d: function (p) {
        suelo(p, -6, w + 6, h + 4, 14); losa(p, -4, h, w + 8, 4);
        p.d(['M', 0, h, 'L', 0, 8, 'L', 2.2, 1.4, 'Q', 2.6, 0, 4, 0, 'L', w - 4, 0, 'Q', w - 2.6, 0, w - 2.2, 1.4, 'L', w, 8, 'L', w, h, 'Z'], 'g', 'b');
        p.l(0, 8, w, 8, 'm'); p.l(1.6, 10.2, 1.6, h, 'f'); p.l(w - 1.6, 10.2, w - 1.6, h, 'f'); p.l(1.6, 10.2, w - 1.6, 10.2, 'f');
        aviso(p, w * 0.3, 17.6, 6.4); placa(p, w * 0.55, 14.6, 9, 6, 3);
        p.r(w / 2 - 1.8, h - 6, 3.6, 3.6, 'm', 'b'); p.c(w / 2, h - 4.2, 0.7, 'f', 'n');
      },
      e: { ar: [], ab: [[w * 0.7, h + 4], [w * 0.3, h + 4]], iz: [], de: [] } };
  });
  hay('padmount3', function (o) {
    var w = 72, h = 62;
    return { w: w, h: h, m: [9, 0, 9, bajoLosa(o, 6)], nombre: 'UTILITY PAD-MOUNT XFMR, 3-PHASE', es: 'Transformador pad-mount, trifasico',
      d: function (p) {
        suelo(p, -9, w + 9, h + 6, 16); losa(p, -6, h, w + 12, 6);
        p.r(0, 3, w, h - 3, 'g', 'b');
        p.d(['M', -1.2, 5.6, 'L', -1.2, 2.6, 'L', 2.4, 0, 'L', w - 2.4, 0, 'L', w + 1.2, 2.6, 'L', w + 1.2, 5.6, 'Z'], 'g', 'b');
        p.l(-1.2, 2.6, w + 1.2, 2.6, 'f');
        p.r(2.6, 8.4, w / 2 - 2.6, h - 12.4, 'm', 'b'); p.r(w / 2, 8.4, w / 2 - 2.6, h - 12.4, 'm', 'b');
        bisagras(p, 2.6, 8.4, h - 12.4, 3); bisagras(p, w - 2.6, 8.4, h - 12.4, 3);
        aviso(p, w * 0.27, 22, 10); aviso(p, w * 0.73, 22, 10);
        placa(p, w * 0.73 - 6, 32, 12, 6, 3);
        manilla(p, w / 2 + 3.4, 34, 6.4); p.r(w / 2 + 2.3, 39, 2.2, 2.4, 'f', 'n', 0.4);
      },
      e: { ar: [], ab: [[w * 0.73, h + 6], [w * 0.27, h + 6]], iz: [], de: [] } };
  });

  /* ---- desconectivos ---- */
  function desconectivo(A, w, h) {
    return function () {
      var gr = Math.max(1.15, w * 0.066), q = Math.max(5, h * 0.27), yp = h * 0.47, sal = gr * 1.75;
      return { w: w, h: h, m: [0, 0, sal, 0], nombre: 'DISCONNECT SWITCH ' + A + 'A', es: 'Desconectivo ' + A + ' A',
        d: function (p) {
          var i = Math.max(1.1, w * 0.075), pw = w - 2 * i, py = i + 0.7, ph = h - 2 * i - 0.7, br = Math.max(gr * 0.42, p.u(0.75)), xl = w + gr * 0.95;
          /* palanca al lado: caja del eje, brazo y mango, arriba = ON */
          p.r(xl - br / 2, yp - q * 0.5, br, q * 0.5, 'f', 'n');
          p.r(xl - gr * 0.55, yp - q, gr * 1.1, q * 0.62, 'f', 'n', gr * 0.42);
          p.r(w, yp - gr * 0.5, gr * 1.7, gr * 2.4, 'm', 'b', 0.2);
          p.r(0, 0, w, h, 'g', 'b', 0.35);
          p.l(0, py - 0.75, w, py - 0.75, 'f');
          p.r(i, py, pw, ph, 'm', 'b', 0.3);
          if (w > 11) { p.r(w / 2 - w * 0.2, py + ph * 0.09, w * 0.4, ph * 0.15, 'm', 'b', 0.3); p.d(['M', w / 2 - w * 0.12, py + ph * 0.215, 'L', w / 2 - w * 0.02, py + ph * 0.115, 'M', w / 2 - w * 0.05, py + ph * 0.215, 'L', w / 2 + w * 0.05, py + ph * 0.115], 'f'); }
          placa(p, w / 2 - w * 0.24, py + ph * (w > 11 ? 0.36 : 0.16), w * 0.48, ph * (w > 11 ? 0.17 : 0.24), 2);
          p.r(w / 2 - Math.max(0.7, w * 0.05), py + ph - Math.max(1.2, h * 0.045), Math.max(1.4, w * 0.1), Math.max(0.8, h * 0.025), 'f', 'n');
          if (w > 11) bisagras(p, i, py, ph, 2);
        },
        e: { ar: [[w / 2, 0], [w * 0.28, 0], [w * 0.72, 0]], ab: [[w / 2, h], [w * 0.28, h], [w * 0.72, h]], iz: [[0, h * 0.75]], de: [[w, h * 0.8]] } };
    };
  }
  hay('desc60', desconectivo(60, 8, 15));
  hay('desc100', desconectivo(100, 10, 20));
  hay('desc200', desconectivo(200, 16, 28));
  hay('desc400', desconectivo(400, 24, 46));
  hay('desc600', desconectivo(600, 26, 52));

  /* ---- paneles ---- */
  var ALTO = { casa: { 12: 20, 20: 26, 30: 34, 42: 40 }, com: { 12: 38, 20: 44, 30: 50, 42: 56, 84: 78 } };
  /* breakers en dos columnas, 1" por espacio. `ocupa`: [{ e: espacio, p: polos }]; sin eso, todos de 1 polo.
   * Lo que no este ocupado sale como tapa ciega. Impares a la izquierda, pares a la derecha. */
  function espacios(p, cx, y, ancho, N, ocupa, hueco) {
    var filas = Math.ceil(N / 2), g = hueco / 2, i, s, quien = {}, sin = {}, ch = Math.max(0.42, p.u(0.55)), cw = Math.max(0.85, p.u(1.5));
    if (ocupa) ocupa.forEach(function (b) { var j, q = b.p || 1; for (j = 0; j < q; j++) { quien[b.e + 2 * j] = b.e; if (j) sin[b.e + 2 * j] = 1; } });
    if (!p.cabe(1, 1.5)) {                                                   /* muy chico: dos columnas de filas limpias, hasta donde hay breakers */
      var paso = Math.max(2, Math.ceil(2.1 / p.e)), ult = [filas, filas];
      if (ocupa) { ult = [0, 0]; for (s in quien) { i = (+s - 1) % 2; ult[i] = Math.max(ult[i], Math.ceil(+s / 2)); } }
      [0, 1].forEach(function (c) {
        var x = c ? cx + g : cx - g - ancho; p.r(x, y, ancho, filas, 'm', 'b');
        for (i = paso; i < Math.min(filas - paso * 0.4, ult[c] + 0.6); i += paso) p.l(x, y + i, x + ancho, y + i, 'f');
        if (ult[c]) p.l(c ? x + 0.55 + cw / 2 : x + ancho - 0.55 - cw / 2, y + 0.5, c ? x + 0.55 + cw / 2 : x + ancho - 0.55 - cw / 2, y + Math.min(filas, ult[c]) - 0.5, 'm');
      });
      return;
    }
    [-1, 1].forEach(function (lado) {
      var x = lado < 0 ? cx - g - ancho : cx + g, xt = lado < 0 ? cx - g - 0.55 - cw : cx + g + 0.55;
      p.r(x, y, ancho, filas, 'm', 'b');
      /* en chico la raya entre breakers se para antes de las palancas, para que esa franja no se empaste */
      var corta = p.cabe(1, 1.9) ? 0 : cw + 0.55 + p.u(0.55);
      for (i = 1; i < filas; i++) { s = 2 * i + (lado < 0 ? 1 : 2); if (!sin[s]) p.l(x + (lado < 0 ? 0 : corta), y + i, x + ancho - (lado < 0 ? corta : 0), y + i, 'f'); }
      for (i = 0; i < filas; i++) {
        s = 2 * i + (lado < 0 ? 1 : 2);
        if (s > N || (ocupa && !quien[s]) || sin[s]) continue;
        var q = 1; while (ocupa && quien[s + 2 * q] === s) q++;
        p.r(xt, y + i + 0.5 - ch / 2, cw, q - 1 + ch, 'f', 'n');
      }
    });
  }
  function panel(o) {
    var casa = o.tipo !== 'com', N = o.esp || 30, w = casa ? 14.5 : 20, tab = ALTO[casa ? 'casa' : 'com'];
    var h = tab[N] || (Math.ceil(N / 2) + (casa ? 18 : 35)), mlo = o.main === false, tres = o.fases === 3 || (o.fases !== 1 && !casa);
    var nombre = (o.smart ? 'SMART LOAD CENTER, ' : o.interlock ? 'LOAD CENTER WITH GENERATOR INTERLOCK, ' : casa ? 'LOAD CENTER, ' : 'PANELBOARD, ') + N + ' SPACES' + (o.abierto ? ', COVER OFF' : ', DOOR CLOSED');
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: nombre, es: (o.smart ? 'Panel inteligente' : o.interlock ? 'Panel con interlock de generador' : casa ? 'Panel de casa' : 'Panel comercial') + ' de ' + N + ' espacios, ' + (o.abierto ? 'sin tapa' : 'puerta cerrada'),
      d: function (p) {
        p.r(0, 0, w, h, 'g', 'b');
        if (!o.abierto) {
          var ix = casa ? 1.7 : 2.6, iy = casa ? 2.2 : 5, pw = w - 2 * ix, ph = h - iy - (casa ? 2.2 : 3.4);
          p.r(ix, iy, pw, ph, 'm', 'b');
          if (casa) {
            placa(p, w / 2 - 2.9, iy + ph * 0.09, 5.8, Math.max(1.9, ph * 0.09), 1);
            p.r(ix + pw - 1.9, h / 2 - 1.3, 1.1, 2.6, 'f', 'n', 0.3);
          } else {
            placa(p, w / 2 - 4, 1.55, 8, 2, 1);
            p.r(ix + pw - 2.5, h / 2 - 2.4, 1.6, 4.8, 'f', 'b', 0.6); p.c(ix + pw - 1.7, h / 2 - 1.1, Math.max(0.42, p.u(0.6)), 'f', 'n'); p.l(ix + pw - 1.7, h / 2 + 0.2, ix + pw - 1.7, h / 2 + 1.7, 'm');
            placa(p, ix + 2.6, iy + ph * 0.07, 6, 7, 4);
          }
          bisagras(p, ix, iy, ph, h > 45 ? 3 : 2);
          esquinas(p, 0, 0, w, h, casa ? 0.85 : 1.3);
          return;
        }
        /* sin tapa: caja, chasis con su main arriba y los breakers en dos columnas */
        var filas = Math.ceil(N / 2), aw = casa ? 3.5 : 3.9, hu = casa ? 0.5 : 0.7, cx = w / 2, chW = 2 * aw + hu + (casa ? 1.6 : 2.6);
        var mh = casa ? (N < 20 ? 3.6 : 5.2) : 9.5, mw = casa ? 4.4 : 5.4, sep = casa ? 1.4 : 2, alto = mh + sep + filas, y0 = casa ? Math.max(2.4, (h - alto) * 0.36) : (h - alto) * 0.42;
        p.r(cx - chW / 2, y0 - 1, chW, alto + 2, 'f', 'b');
        if (mlo) {                                                       /* solo lugs */
          var k, L = tres ? [-2.4, 0, 2.4] : [-1.7, 1.7];
          for (k = 0; k < L.length; k++) { p.r(cx + L[k] - 0.8, y0 + mh * 0.3, 1.6, mh * 0.4, 'm', 'b'); p.c(cx + L[k], y0 + mh / 2, Math.max(0.35, p.u(0.5)), 'f', 'n'); p.l(cx + L[k], y0 + mh * 0.7, cx + L[k], y0 + mh + sep, 'm'); }
        } else breaker(p, cx - mw / 2, y0, mw, mh, true, 'm');
        espacios(p, cx, y0 + mh + sep, aw, N, o.ocupa, hu);
        if (o.smart) { p.r(cx - 5.6, 0.7, 11.2, y0 - 1.9 > 1.6 ? y0 - 2.4 : 1.6, 'm', 'b', 0.3); p.c(cx - 3.9, y0 / 2 - 0.4, Math.max(0.35, p.u(0.6)), 'f', 'n'); p.l(cx - 2.2, y0 / 2 - 0.4, cx + 4.2, y0 / 2 - 0.4, 'm');
          if (!o.sinAros) { p.d(['M', cx + mw / 2 + 1.1, y0 + mh * 0.62, 'q', 1, -0.9, 2, 0, 'm', -2.7, -0.9, 'q', 1.7, -1.7, 3.4, 0], 'm'); p.c(cx + mw / 2 + 2.1, y0 + mh * 0.78, Math.max(0.3, p.u(0.45)), 'f', 'n'); } }
        if (o.interlock) { p.r(cx - 1.5, y0 + mh - 0.9, 5.4, sep + 1.7, 'm', 'b', 0.3); p.l(cx - 0.4, y0 + mh + sep / 2, cx + 2.8, y0 + mh + sep / 2, 'm'); }
        /* barras de neutro y tierra en los lados */
        var bx = (w / 2 - chW / 2) / 2, by = y0 + mh + sep, bl = Math.min(filas, casa ? 14 : 20), an = Math.max(0.75, p.u(1.4)), t;
        if (!casa || p.cabe(w / 2 - chW / 2, 3.6)) [bx, w - bx].forEach(function (x) {
          p.r(x - an / 2, by + (filas - bl), an, bl, 'f', 'b');
          if (p.cabe(0.5, 2)) for (t = 0.5; t < bl; t += 1) p.c(x, by + filas - bl + t, 0.16, 'f', 'n');
        });
      },
      e: { ar: [[w / 2, 0], [w * 0.28, 0], [w * 0.72, 0]], ab: [[w / 2, h], [w * 0.28, h], [w * 0.72, h]], iz: [[0, h * 0.25], [0, h * 0.75]], de: [[w, h * 0.25], [w, h * 0.75]] } };
  }
  function mez(a, b) { var r = {}, k; for (k in a) r[k] = a[k]; if (b) for (k in b) r[k] = b[k]; return r; }
  [['casa', [12, 20, 30, 42]], ['com', [12, 20, 30, 42, 84]]].forEach(function (t) {
    t[1].forEach(function (N) {
      hay('panel_' + t[0] + N, function (o) { return panel(mez({ tipo: t[0], esp: N }, o)); });
      hay('panel_' + t[0] + N + '_sin', function (o) { return panel(mez({ tipo: t[0], esp: N, abierto: true }, o)); });
    });
  });

  /* ---- MDP y switchboard ---- */
  function alza(A) { return A >= 400 ? 9 : A >= 225 ? 6.5 : 4.6; }           /* alto de cada breaker de feeder, por su marco */
  /* feeders uno encima del otro, en dos columnas a los lados de la barra; lo que sobra, tapa ciega */
  function feeders(p, x, y, w, h, lista) {
    var g = 1.4, cw = (w - g) / 2, lado = [y, y], tope = y + h, i, k, a;
    for (i = 0; i < lista.length; i++) {
      k = lado[0] <= lado[1] ? 0 : 1; a = alza(lista[i]);
      if (lado[k] + a > tope + 0.01) { k = 1 - k; if (lado[k] + a > tope + 0.01) continue; }
      breaker(p, x + k * (cw + g), lado[k] + 0.35, cw, a - 0.7, false, 'm');
      lado[k] += a;
    }
    for (k = 0; k < 2; k++) while (tope - lado[k] > 2.5) {
      a = Math.min(tope - lado[k], tope - lado[k] < 9 ? 99 : 4.6);
      p.r(x + k * (cw + g), lado[k] + 0.35, cw, a - 0.7, 'f', 'b'); lado[k] += a;
    }
  }
  var FEED = [400, 400, 225, 225, 225, 225, 100, 100, 100, 100];
  hay('mdp', function (o) {
    var w = 36, h = 74, L = (o && o.feeders) || [225, 225, 225, 225, 100, 100, 100, 100];
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'MAIN DISTRIBUTION PANEL (MDP)', es: 'MDP, panel principal de distribucion',
      d: function (p) {
        p.r(0, 0, w, h, 'g', 'b');
        p.r(2, 5.2, w - 4, h - 8, 'm', 'b');
        placa(p, w / 2 - 6, 1.5, 12, 2.3, 1);
        breaker(p, w / 2 - 5.2, 8, 10.4, 18, true, 'm');
        p.l(2, 28.5, w - 2, 28.5, 'm');
        feeders(p, 4.6, 30.6, w - 9.2, h - 36, L);
        esquinas(p, 0, 0, w, h, 1.1);
      },
      e: { ar: [[w / 2, 0], [8, 0], [14, 0], [22, 0], [28, 0]], ab: [[w / 2, h], [8, h], [14, h], [22, h], [28, h]], iz: [[0, h * 0.3], [0, h * 0.7]], de: [[w, h * 0.3], [w, h * 0.7]] } };
  });
  hay('mdp_puerta', function () {
    var w = 36, h = 74;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'MAIN DISTRIBUTION PANEL (MDP), DOOR CLOSED', es: 'MDP con la puerta cerrada',
      d: function (p) {
        p.r(0, 0, w, h, 'g', 'b'); p.r(2.6, 5.4, w - 5.2, h - 8.6, 'm', 'b');
        placa(p, w / 2 - 6, 1.6, 12, 2.3, 1); aviso(p, w / 2, 17, 6.4);
        manilla(p, w - 5.6, h * 0.5, 7.4); bisagras(p, 2.6, 5.4, h - 8.6, 3); esquinas(p, 0, 0, w, h, 1.3);
      },
      e: { ar: [[w / 2, 0], [8, 0], [28, 0]], ab: [[w / 2, h], [8, h], [28, h]], iz: [[0, h * 0.5]], de: [[w, h * 0.5]] } };
  });
  function tablero(o) {
    var S = o.sec || 1, W = 36, w = S * W, h = 90, L = o.feeders, i, e = { ar: [], ab: [], iz: [[0, h * 0.2]], de: [[w, h * 0.2]] };
    for (i = 0; i < S; i++) { e.ar.push([i * W + W / 2, 0, i ? 'feeders ' + i : 'main'], [i * W + 9, 0], [i * W + 27, 0]); e.ab.push([i * W + W / 2, h + 4, i ? 'feeders ' + i : 'main'], [i * W + 9, h + 4], [i * W + 27, h + 4]); }
    return { w: w, h: h, m: [4, 0, 4, 4], nombre: 'SWITCHBOARD, (' + S + ') SECTION' + (S > 1 ? 'S' : ''), es: 'Switchboard de ' + S + (S > 1 ? ' secciones' : ' seccion'),
      d: function (p) {
        var s, x, b = h - 4, usados = 0;
        losa(p, -4, h, w + 8, 4);
        for (s = 0; s < S; s++) {
          x = s * W;
          p.r(x, 0, W, h, 'g', 'b');
          p.r(x, b, W, 4, 'm', 'b');                                         /* zocalo */
          if (p.cabe(1, 1.4)) { p.r(x + 5, b + 1.2, 5, 1.6, 'f', 'b'); p.r(x + W - 10, b + 1.2, 5, 1.6, 'f', 'b'); }
          p.l(x, 9, x + W, 9, 'm'); rejilla(p, x + 7, 2, W - 14, 5, 1.6);        /* tapa de arriba con su rejilla */
          if (s === 0) {
            /* medicion digital, y el main grande */
            p.r(x + 4, 11.4, 9, 9, 'm', 'b'); p.r(x + 5.4, 12.8, 6.2, 3.6, 'f', 'b');
            for (var k = 0; k < 3; k++) p.c(x + 6.2 + k * 2.3, 18.4, Math.max(0.5, p.u(0.5)), 'f', 'n');
            placa(p, x + 17, 12.6, 15, 3.4, 1); aviso(p, x + 24.5, 19.2, 3.6);
            p.l(x, 23, x + W, 23, 'm');
            breaker(p, x + W / 2 - (S > 1 ? 8 : 6), S > 1 ? 28 : 25, S > 1 ? 16 : 12, S > 1 ? 27 : 17, true, 'm');
            if (S > 1) { p.l(x, 60, x + W, 60, 'm'); p.r(x + 4, 64, W - 8, 18, 'f', 'b'); rejilla(p, x + 9, 68, W - 18, 10, 1.8); }
            else { p.l(x, 44, x + W, 44, 'm'); feeders(p, x + 4, 46, W - 8, 38, L || FEED.slice(2)); }
          } else {
            var cu = L ? Math.ceil(L.length / (S - 1)) : 0, m = L ? L.slice(usados, usados + cu) : (s % 2 ? FEED.concat([100, 100, 100, 100]) : [225, 225, 225, 225, 225, 225, 225, 225, 100, 100, 100, 100, 100, 100]);
            usados += cu;
            p.r(x + 2.4, 11.4, W - 4.8, b - 14, 'f', 'b');
            feeders(p, x + 4.4, 14, W - 8.8, b - 19, m);
          }
          if (s < S) esquinas(p, x, 9, W, b - 9, 1.3, 0.4);
        }
      }, e: e };
  }
  [1, 2, 3].forEach(function (S) { hay('swbd' + S, function (o) { return tablero(mez({ sec: S }, o)); }); });

  /* ---- transformador seco, ATS, generador ---- */
  function seco(kva, w, h) {
    return function () {
      return { w: w, h: h, m: [0.9, 0, 0.9, 0], nombre: 'DRY-TYPE TRANSFORMER ' + (kva === 112 ? '112.5' : kva) + ' KVA', es: 'Transformador seco ' + (kva === 112 ? '112.5' : kva) + ' kVA',
        d: function (p) {
          var b = h - 2.6, i = w * 0.09, rw = (w - 3 * i) / 2, rh = b * (h < 32 ? 0.2 : 0.24), x;
          p.r(w * 0.08, b, w * 0.16, 2.6, 'm', 'b'); p.r(w * 0.76, b, w * 0.16, 2.6, 'm', 'b');   /* patas */
          p.r(0, 2, w, b - 2, 'g', 'b');
          p.r(-0.9, 0, w + 1.8, 2, 'g', 'b'); p.l(0, 3.1, w, 3.1, 'f');                                    /* tapa plana, de interior */
          for (x = 0; x < 2; x++) { rejilla(p, i + x * (rw + i), 5, rw, rh, 1.7, 'm'); rejilla(p, i + x * (rw + i), b - rh - 2, rw, rh, 1.7, 'm'); }
          p.l(0, 5 + rh + 1.6, w, 5 + rh + 1.6, 'f'); p.l(0, b - rh - 3.6, w, b - rh - 3.6, 'f');
          var ym = (5 + rh + b - rh - 2) / 2, pa = Math.min(5.4, (b - 2 * rh - 10.2) * 0.62);
          if (pa > 3.4) { aviso(p, w * 0.27, ym, pa); placa(p, w * 0.46, ym - pa / 2, w * 0.4, pa, 3); }
          else placa(p, w * 0.3, ym - pa / 2, w * 0.4, pa, 1);
        },
        e: { ar: [], ab: [[w * 0.35, h], [w * 0.65, h]], iz: [[0, h * 0.78]], de: [[w, h * 0.78]] } };
    };
  }
  hay('xfmr15', seco(15, 20, 27)); hay('xfmr30', seco(30, 23, 30)); hay('xfmr45', seco(45, 26, 34));
  hay('xfmr75', seco(75, 30, 39)); hay('xfmr112', seco(112, 34, 45));

  function ats(A, w, h, casa) {
    return function () {
      return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'AUTOMATIC TRANSFER SWITCH ' + A + 'A' + (casa ? ', RESIDENTIAL' : ''), es: 'ATS ' + A + ' A' + (casa ? ' de casa' : ''),
        d: function (p) {
          var i = w * 0.08, k = w / 24, cx = w / 2, y = h * 0.13, j, r = Math.max(0.75 * k, p.u(1.25));
          p.r(0, 0, w, h, 'g', 'b', casa ? 0.5 : 0); p.r(i, i, w - 2 * i, h - 2 * i, 'm', 'b', 0.4);
          p.r(cx - 6.4 * k, y, 12.8 * k, 8 * k, 'm', 'b', 0.4);                  /* control: pantalla y teclas */
          p.r(cx - 5 * k, y + 1.3 * k, 6.4 * k, 5.4 * k, 'f', 'b');
          if (p.cabe(1.3 * k, 1.8)) for (j = 0; j < 3; j++) p.l(cx - 4.2 * k, y + (2.6 + j * 1.35) * k, cx + (j === 1 ? -1 : 0.6) * k, y + (2.6 + j * 1.35) * k, 'f');
          for (j = 0; j < 2; j++) p.r(cx + 2.8 * k, y + (1.5 + j * 2.8) * k, 2.4 * k, 1.9 * k, 'f', 'b');
          y += 12.2 * k;                                                              /* luces: normal, emergencia, disponible */
          var nl = 3.8 * k - 2 * r >= p.u(1.3) ? 4 : 5.6 * k - 2 * r >= p.u(1.3) ? 3 : 2;
          for (j = 0; j < nl; j++) p.c(cx + (j - (nl - 1) / 2) * (nl === 4 ? 3.8 : nl === 3 ? 5.6 : 8) * k, y, r, 'f', j === 0 || j === 2 ? 'n' : 'b');
          y += 6.6 * k;                                                               /* selector con su manecilla */
          p.c(cx, y, 2.5 * k, 'm', 'b');
          p.d(['M', cx - 1.5 * k, y + 1.15 * k, 'L', cx + 1.15 * k, y - 1.5 * k, 'L', cx + 1.7 * k, y - 0.95 * k, 'L', cx - 0.95 * k, y + 1.7 * k, 'Z'], 'f', 'n');
          if (!casa && h - y > 18) aviso(p, cx, y + (h - y) * 0.46, 5 * k);
          manilla(p, w - i - 2 * k, h * 0.56, casa ? 3 : 5.4); bisagras(p, i, i, h - 2 * i, h > 50 ? 3 : 2);
        },
        e: { ar: [[w / 2, 0], [w * 0.25, 0, 'normal'], [w * 0.75, 0, 'emergency']], ab: [[w / 2, h, 'load'], [w * 0.25, h], [w * 0.75, h]], iz: [[0, h * 0.75, 'normal']], de: [[w, h * 0.8, 'emergency']] } };
    };
  }
  hay('ats_casa', ats(200, 16, 30, true)); hay('ats200', ats(200, 24, 46)); hay('ats400', ats(400, 30, 62));

  hay('gen_casa', function (o) {
    var w = 48, h = 28;
    return { w: w, h: h, m: [6, 0, 6, bajoLosa(o, 3)], nombre: 'STANDBY GENERATOR, RESIDENTIAL', es: 'Generador de casa',
      d: function (p) {
        suelo(p, -6, w + 6, h + 3, 14); losa(p, -3, h, w + 6, 3);
        p.d(['M', 0.8, h, 'L', 0.8, 7, 'L', w - 0.8, 7, 'L', w - 0.8, h, 'Z'], 'g', 'b');
        p.d(['M', 0, 7.4, 'L', 0, 5.4, 'Q', 0.4, 2, 5, 1.2, 'Q', w / 2, -1.2, w - 5, 1.2, 'Q', w - 0.4, 2, w, 5.4, 'L', w, 7.4, 'Z'], 'g', 'b');   /* tapa abombada */
        p.l(0, 5.4, w, 5.4, 'f');
        p.l(16, 7.4, 16, h, 'm'); p.l(33, 7.4, 33, h, 'm');
        rejilla(p, 3, 10, 10.6, 13.5, 1.8, 'm');
        p.r(35.4, 10, 10, 8, 'f', 'b'); aletas(p, 35.4, 10, 10, 8, 1.5);                       /* salida de aire y escape */
        p.c(40.4, 22.6, 2, 'm', 'b'); p.c(40.4, 22.6, 1, 'f', 'n');
        placa(p, 20, 11, 9, 4.6, 2); p.r(23.3, 9 - 2.6, 2.4, 1.9, 'f', 'n');
        p.l(0.8, h - 2.2, w - 0.8, h - 2.2, 'f');
      },
      e: { ar: [], ab: [[6, h + 3], [42, h + 3]], iz: [[0.8, h - 4]], de: [[w - 0.8, h - 4]] } };
  });
  hay('gen', function (o) {
    var w = 124, h = 84;                                            /* cabina 62 sobre tanque 22 */
    return { w: w, h: h, m: [8, 16, 8, bajoLosa(o, 6)], nombre: 'STANDBY GENERATOR, COMMERCIAL', es: 'Generador comercial con su cabina', medida: '124" W x 84" H, STACK 16"',
      d: function (p) {
        var i, x, c = 62, y;
        suelo(p, -8, w + 8, h + 6, 18); losa(p, -5, h, w + 10, 6);
        p.d(['M', 90, 0, 'L', 90, -9, 'Q', 90, -13, 94, -13, 'L', 97, -13, 'L', 97, -8.6, 'L', 95.4, -8.6, 'Q', 94.4, -8.6, 94.4, -7.6, 'L', 94.4, 0, 'Z'], 'm', 'b');   /* escape con su codo */
        p.l(97.8, -14.4, 97.8, -7.4, 'g');
        p.r(0, c, w, h - c, 'g', 'b');                                            /* tanque en la base */
        for (i = 0; i < 2; i++) { p.r(12 + i * 88, c + 7, 12, 5, 'f', 'b'); }
        p.r(56, c + 6, 8, 8, 'f', 'b'); p.c(60, c + 10, 2.6, 'f', 'b'); p.l(60, c + 10, 61.6, c + 8.4, 'f');      /* nivel de combustible */
        p.r(0, 3, w, c - 3, 'g', 'b');
        p.r(-1.4, 0, w + 2.8, 4, 'g', 'b');
        p.l(27, 4, 27, c, 'm'); p.l(99, 4, 99, c, 'm');
        p.r(3.6, 9, 19.8, 46, 'm', 'b'); rejilla(p, 5.6, 11, 15.8, 42, 3, 'm');            /* toma de aire */
        p.r(102.6, 9, 17.8, 46, 'm', 'b'); aletas(p, 102.6, 9, 17.8, 46, 2.4); p.l(102.6, 32, 120.4, 32, 'f');       /* radiador */
        for (i = 0; i < 3; i++) {                                                    /* puertas de la cabina */
          x = 28.6 + i * 23.4; p.r(x, 7, 22, 52, 'm', 'b');
          bisagras(p, x, 7, 52, 2); manilla(p, x + 19, 34, 6);
          if (i === 0) {                                                               /* ventana del control y paro de emergencia */
            p.r(x + 4, 13, 13, 11, 'm', 'b', 0.6); p.r(x + 6, 15, 6, 4, 'f', 'b');
            for (y = 0; y < 3; y++) p.c(x + 7 + y * 2.4, 21.4, Math.max(0.5, p.u(0.55)), 'f', 'n');
            p.c(x + 6, 30, 1.7, 'm', 'n');
          } else rejilla(p, x + 4.5, 46, 13, 9, 2.6);
        }
      },
      e: { ar: [], ab: [[40, h + 6], [84, h + 6]], iz: [[0, 74]], de: [[w, 74]] } };
  });

  /* ---- canal, cajas, tierra, tubo ---- */
  function canal(L) {
    return function (o) {
      var w = (o && o.largo) || L, h = 6, t = Math.max(1, Math.round(w / 24)), i, e = { ar: [], ab: [], iz: [[0, h / 2]], de: [[w, h / 2]] };
      for (i = 0; i < t * 2; i++) { e.ar.push([w * (i + 0.5) / (t * 2), 0]); e.ab.push([w * (i + 0.5) / (t * 2), h]); }
      return { w: w, h: h, m: [0.5, 0, 0.5, 0], nombre: 'WIREWAY (GUTTER) 6" x 6" x ' + w + '"', es: 'Gutter 6 x 6 x ' + w, medida: w + '" L x 6" H',
        d: function (p) {
          var j;
          p.r(0, 0, w, h, 'g', 'b'); p.r(-0.5, 0, 1, h, 'm', 'b'); p.r(w - 0.5, 0, 1, h, 'm', 'b');
          p.l(0.5, 1.05, w - 0.5, 1.05, 'f'); p.l(0.5, h - 1.05, w - 0.5, h - 1.05, 'f');
          for (j = 1; j < t; j++) { p.l(w * j / t - Math.max(0.5, p.u(0.8)), 0, w * j / t - Math.max(0.5, p.u(0.8)), h, 'f'); p.l(w * j / t + Math.max(0.5, p.u(0.8)), 0, w * j / t + Math.max(0.5, p.u(0.8)), h, 'f'); }
          for (j = 0; j < t; j++) { p.c(w * (j + 0.16) / t, h / 2, Math.max(0.35, p.u(0.65)), 'f', 'n'); p.c(w * (j + 0.84) / t, h / 2, Math.max(0.35, p.u(0.65)), 'f', 'n'); }
        }, e: e };
    };
  }
  hay('gutter24', canal(24)); hay('gutter48', canal(48)); hay('gutter72', canal(72));

  /* ---- N40-C (28/12/2026): lo que solo dibuja el riser automático. No van a la paleta, no llevan símbolo con precio y no cuentan ---- */
  // el gutter que se hace del largo que pida, con una boca arriba y otra abajo
  hay('gutter_liso', function (o) {
    var w = Math.max(18, Math.min(480, (o && o.w) || 60)), h = 6;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'WIREWAY (GUTTER)', es: 'Gutter, del largo que pida',
      d: function (p) { p.r(0, 0, w, h, 'g', 'b'); p.l(0, 1.1, w, 1.1, 'f'); p.c(3.4, h - 1.3, 0.45, 'f', 'n'); p.c(w - 3.4, h - 1.3, 0.45, 'f', 'n'); },
      e: { ar: [[w / 2, 0]], ab: [[w / 2, h]], iz: [[0, h / 2]], de: [[w, h / 2]] } };
  });
  // la caja de la compañía en la pared, cuando la subterránea sube
  hay('caja_cia', function () {
    var w = 10, h = 24;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'UTILITY PULL BOX', es: 'Caja de la compañía', medida: '10" W x 24" H',
      d: function (p) {
        p.r(0, 0, w, h, 'g', 'b'); p.r(-0.4, 0, w + 0.8, 1, 'm', 'b'); p.l(0.7, 1, 0.7, h, 'f'); p.l(w - 0.7, 1, w - 0.7, h, 'f');
        p.r(2.6, 11, 4.8, 2.6, 'f', 'b'); p.l(3.4, 12, 6.6, 12, 'f'); p.l(3.4, 12.8, 5.8, 12.8, 'f');
      },
      e: { ar: [[w / 2, 0]], ab: [[w / 2, h]], iz: [[0, 4]], de: [[w, 4]] } };
  });
  hay('modulo_cargas', function () {
    var w = 16, h = 8.5;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'LOAD MANAGEMENT MODULE', es: 'Módulo de cargas del generador', medida: '16" W x 8-1/2" H',
      d: function (p) { p.r(0, 0, w, h, 'g', 'b', 0.9); p.r(1, 1, w - 2, h - 2, 'f', 'b', 0.6); p.r(4.6, 4.2, 6.8, 1.5, 'f', 'n'); p.r(11, 1.7, 2.6, 1.1, 'f', 'b'); },
      e: { ar: [[w / 2, 0]], ab: [[w / 2, h]], iz: [[0, h / 2]], de: [[w, h / 2]] } };
  });
  // el poste sin transformador: el cuerpo, su cruceta y, a la derecha, los tres cables de la acometida
  hay('poste_solo', function (o) {
    var w = 48, h = Math.max(112, (o && o.alto) || 0), x = 24, ys = h - 4, yc = (70 + ys) / 2;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'UTILITY POLE', es: 'Poste de la compañía, sin transformador',
      d: function (p) {
        var i, a = [4.5, 14, 43.5];
        p.d(['M', x - 4, 2, 'L', x + 4, 2, 'L', x + 5.2, ys, 'L', x - 5.2, ys, 'Z'], 'g', 'b');
        p.r(0.6, 11, 47, 4.4, 'm', 'b'); p.l(x - 15, 15.4, x - 4.2, 27, 'f'); p.l(x + 15, 15.4, x + 4.2, 27, 'f');      /* la cruceta y sus dos tornapuntas */
        for (i = 0; i < 3; i++) {                                                      /* los aisladores */
          p.r(a[i] - 0.5, 7, 1, 4, 'f', 'b');
          p.d(['M', a[i] - 2.2, 7.4, 'L', a[i] + 2.2, 7.4, 'L', a[i] + 1.4, 5.2, 'L', a[i] + 1.8, 3.4, 'L', a[i] - 1.8, 3.4, 'L', a[i] - 1.4, 5.2, 'Z'], 'm', 'b');
        }
        p.r(x + 4.4, 44, 2.8, 12, 'm', 'b'); for (i = 0; i < 3; i++) p.c(x + 8.4, 46 + i * 4, 1.4, 'f', 'b');      /* de donde salen los cables */
        corte(p, x, yc, 10);
      },
      e: { ar: [], ab: [], iz: [], de: [[x + 9.8, 46]] } };
  });
  // la mufa a la que los cables llegan casi derechos; (0, 25) es el amarre
  hay('mufa_plana', function (o) {
    var d = (o && o.d) || 2.375, w = 28, h = 30, x = 24;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'WEATHERHEAD', es: 'Mufa, con la acometida casi derecha',
      d: function (p) { tuboEn(p, [[x, h], [x, 6]], { d: d }); mufa(p, x, 7, d, 0, 25); },
      e: { ar: [], ab: [[x, h]], iz: [[0, 25]], de: [] } };
  });
  hay('zapata', function () {
    var w = 18, h = 14;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'FOOTING', es: 'Zapata con su varilla de refuerzo', medida: '18" W x 14" H',
      d: function (p) {
        p.r(0, 0, w, h, 'm', 'b'); p.l(1, h, w - 1, 0, 'f'); p.l(0, h * 0.55, w * 0.5, 0, 'f'); p.l(w * 0.5, h, w, h * 0.45, 'f');
        p.r(5, 6, 2, 2, 'm', 'b'); p.r(11, 6, 2, 2, 'm', 'b');
      },
      e: { ar: [[6, 6]], ab: [], iz: [], de: [] } };
  });
  function caja(w, h) {
    return function () {
      return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'PULL BOX ' + w + '" x ' + h + '"', es: 'Caja de paso ' + w + ' x ' + h,
        d: function (p) {
          var i = Math.max(0.8, w * 0.055), r = Math.max(0.3, w * 0.02), s = Math.max(r, p.u(0.65)), m = i + s + Math.max(0.5, p.u(0.9));
          p.r(0, 0, w, h, 'g', 'b'); p.r(i, i, w - 2 * i, h - 2 * i, 'm', 'b');
          [[m, m], [w - m, m], [m, h - m], [w - m, h - m]].forEach(function (q) { p.c(q[0], q[1], s, 'f', 'n'); });
          if (w > 14) [[w / 2, m], [w / 2, h - m], [m, h / 2], [w - m, h / 2]].forEach(function (q) { p.c(q[0], q[1], s, 'f', 'n'); });
        },
        e: { ar: [[w / 2, 0]], ab: [[w / 2, h]], iz: [[0, h / 2]], de: [[w, h / 2]] } };
    };
  }
  hay('caja6', caja(6, 6)); hay('caja12', caja(12, 12)); hay('caja24', caja(24, 24));

  /* varillas: 5/8" x 10'-0", con su cable y su conector; se cortan para no dibujar los 10 pies */
  // sb: a cuántas pulgadas del suelo empieza su cable (8, si no se dice): el de un gabinete parado en el piso, en su borde de abajo
  function varillas(N) {
    return function (o) {
      var P = 72, w = 28 + (N - 1) * P, h = 46, ys = 8, x0 = 14, yb = o && o.sb != null ? Math.max(0, ys - o.sb) : 0;
      return { w: w, h: h, m: [0, 0, 0, 0], nombre: N === 1 ? 'GROUND ROD 5/8" x 10\'-0"' : '(' + N + ') GROUND RODS 5/8" x 10\'-0"', es: N === 1 ? 'Varilla de tierra' : N + ' varillas de tierra', medida: N === 1 ? 'CUT' : '6\'-0" APART MIN., CUT',
        d: function (p) {
          var i, x, a = Math.max(0.62, p.u(1.5)) / 2, yc = ys + 5.4;
          suelo(p, 0, w, ys, 14, [x0 - 7]);
          for (i = 0; i < N; i++) {
            x = x0 + i * P;
            p.d(['M', x - a, ys + 3, 'L', x + a, ys + 3, 'L', x + a, h - 2.6, 'L', x, h - 0.3, 'L', x - a, h - 2.6, 'Z'], 'f', 'n');
            corte(p, x, 30, 2 * a);
            p.r(x - a - 0.9, yc - 1.3, 2 * a + 1.8, 2.6, 'm', 'b');                       /* conector (acorn) */
            p.r(x + a + 0.9, yc - 0.6, Math.max(0.9, p.u(1.2)), 1.2, 'f', 'n');
            if (p.cabe(2 * a + 1.8, 4)) p.r(x - a, yc - 1.3, 2 * a, 2.6, 'f', 'n');
          }
          p.d(['M', x0 - 7, yb, 'L', x0 - 7, yc - 3, 'Q', x0 - 7, yc, x0 - 4, yc, 'L', x0 - a - 0.9, yc], 'm');    /* cable que baja del equipo */
          for (i = 1; i < N; i++) p.d(['M', x0 + (i - 1) * P + a + 1.6, yc, 'C', x0 + (i - 1) * P + 12, yc + 2.4, x0 + i * P - 12, yc + 2.4, x0 + i * P - a - 0.9, yc], 'm');
        },
        e: { ar: [[x0 - 7, 0]], ab: [], iz: [], de: [] } };
    };
  }
  hay('varilla1', varillas(1)); hay('varilla2', varillas(2));
  hay('barra_tierra', function () {
    var w = 20, h = 4;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'GROUND BAR 1/4" x 4" x 20"', es: 'Barra de tierra', medida: '20" L x 4" H',
      d: function (p) {
        var i, r = Math.max(0.28, p.u(0.55)), c = p.cabe(1.6, 3) ? 7 : 5;
        p.r(0, 0, w, h, 'g', 'b');
        p.r(1.2, 0.9, 1.7, 2.2, 'f', 'b'); p.r(w - 2.9, 0.9, 1.7, 2.2, 'f', 'b');            /* soportes con su aislador */
        for (i = 0; i < c; i++) { var x = 4.6 + i * (w - 9.2) / (c - 1); p.c(x, 1.2, r, 'f', 'n'); p.c(x, 2.8, r, 'f', 'n'); }
      },
      e: { ar: [[w / 2, 0], [5, 0], [15, 0]], ab: [[w / 2, h], [5, h], [15, h]], iz: [[0, h / 2]], de: [[w, h / 2]] } };
  });
  hay('tubo_v', function (o) {
    var L = (o && o.largo) || 60, d = (o && o.d) || 2.375, w = 9, x = w / 2;
    return { w: w, h: L, m: [0, 0, 0, 0], nombre: 'CONDUIT, COUPLING AND STRAPS', es: 'Tubo con su copla y sus abrazaderas', medida: '2" SHOWN',
      d: function (p) { tuboEn(p, [[x, 0], [x, L]], { d: d }); copla(p, x, L * 0.5, d, true); abrazadera(p, x, L * 0.2, d, true); abrazadera(p, x, L * 0.8, d, true); },
      e: { ar: [[x, 0]], ab: [[x, L]], iz: [], de: [] } };
  });
  hay('codo', function (o) {
    var d = (o && o.d) || 2.375, r = (o && o.r) || 9.5, w = 26, x = w - 3;
    return { w: w, h: w, m: [0, 0, 0, 0], nombre: '90 DEG. ELBOW', es: 'Codo de 90', medida: '2" SHOWN',
      d: function (p) { tuboEn(p, [[0, 3], [x, 3], [x, w]], { d: d, r: r }); copla(p, x - r - 1.4, 3, d, false); copla(p, x, 3 + r + 1.4, d, true); },
      e: { ar: [], ab: [[x, w]], iz: [[0, 3]], de: [] } };
  });
  hay('tubo_tierra', function (o) {
    var L = (o && o.largo) || 96, d = (o && o.d) || 2.375, h = 40, ys = 10;
    return { w: L, h: h, m: [0, 0, 0, 0], nombre: 'UNDERGROUND CONDUIT', es: 'Tubo bajo tierra', medida: '2" SHOWN, 24" COVER (VERIFY)',
      d: function (p) {
        tuboEn(p, [[6, 0], [6, ys]], { d: d }); tuboEn(p, [[L - 6, ys], [L - 6, 0]], { d: d });
        tuboEn(p, [[6, ys], [6, h - 3], [L / 2, h - 3]], { d: d, r: 9.5, soterrado: true });
        tuboEn(p, [[L - 6, ys], [L - 6, h - 3], [L / 2, h - 3]], { d: d, r: 9.5, soterrado: true });
        suelo(p, 0, L, ys, 14, [6, L - 6]);
        copla(p, 6, 3.5, d, true); copla(p, L - 6, 3.5, d, true);
      },
      e: { ar: [[6, 0], [L - 6, 0]], ab: [], iz: [], de: [] } };
  });

  /* ---- equipos grandes ---- */
  hay('condensador', function () {
    var w = 35, h = 36;
    return { w: w, h: h, m: [3, 0, 3, 3], nombre: 'A/C CONDENSING UNIT', es: 'Condensador de A/C',
      d: function (p) {
        losa(p, -3, h, w + 6, 3);
        p.d(['M', 5, 3, 'Q', w / 2, -2.6, w - 5, 3], 'm', 'b');                      /* guarda del abanico */
        if (p.cabe(1, 1.4)) { p.d(['M', 10.5, 3, 'Q', w / 2, -0.6, w - 10.5, 3], 'f'); p.l(w / 2, 0.2, w / 2, 3, 'f'); }
        p.r(0, 2.6, w, h - 2.6, 'g', 'b', 0.6);
        p.l(0, 6, w, 6, 'm'); p.l(0, h - 3, w, h - 3, 'm');
        rejilla(p, 10.4, 7, 22, h - 11, 2);
        p.l(w - 2.6, 6, w - 2.6, h - 3, 'f'); p.l(10.4, 6, 10.4, h - 3, 'm');                     /* a la izquierda, el compartimiento electrico */
        placa(p, 2.2, 9, 6, 5, 2);
        p.c(7, h - 7.4, Math.max(0.9, p.u(1)), 'm', 'b'); p.c(3.4, h - 7.4, Math.max(0.65, p.u(0.8)), 'm', 'b');   /* valvulas */
        p.r(1.6, 19.2, 4.8, 4.8, 'f', 'b');                                                      /* tapa de conexiones */
      },
      e: { ar: [], ab: [], iz: [[0, h * 0.6]], de: [[w, 21]] } };
  });
  hay('rtu', function () {
    var w = 88, h = 48;
    return { w: w, h: h, m: [6, 6, 14, 14], nombre: 'ROOFTOP UNIT (RTU)', es: 'RTU, unidad de techo', medida: '88" W x 48" H, CURB 14"',
      d: function (p) {
        var i;
        if (!p.sinSuelo) p.l(-6, h + 14, w + 14, h + 14, 'g');                                          /* techo */
        p.d(['M', 4, h + 14, 'L', 4, h + 1, 'L', w - 4, h + 1, 'L', w - 4, h + 14], 'm', 'b'); p.l(4, h + 4, w - 4, h + 4, 'f');
        for (i = 0; i < 2; i++) { p.d(['M', 24 + i * 18, 0, 'Q', 32 + i * 18, -9, 40 + i * 18, 0], 'f', 'b'); p.r(23 + i * 18, -2.4, 18, 2.4, 'm', 'b'); }          /* abanicos, sobre el serpentin */
        p.d(['M', w, 8, 'L', w + 12, 20, 'L', w + 12, 25, 'L', w, 25, 'Z'], 'g', 'b'); p.l(w, 22, w + 12, 22, 'f');            /* toma de aire de afuera */
        p.r(0, 0, w, h, 'g', 'b'); p.r(-0.8, h - 2, w + 1.6, 3, 'm', 'b');
        p.l(22, 0, 22, h - 2, 'm'); p.l(61, 0, 61, h - 2, 'm');
        p.r(3, 4, 16, h - 10, 'm', 'b'); manilla(p, 15.8, h * 0.42, 5); placa(p, 5, 8, 8, 5, 2);        /* compartimiento electrico, por donde entra la fuerza */
        aviso(p, 11, h * 0.62, 6);
        p.r(24.6, 4, 34, h - 10, 'm', 'b'); aletas(p, 24.6, 4, 34, h - 10, 2.1);                          /* serpentin */
        p.r(64, 4, 21, h - 10, 'm', 'b'); manilla(p, 81.6, h * 0.42, 5); rejilla(p, 68, 31, 13, 8, 2);     /* filtros y abanico, junto a la toma de aire */
      },
      e: { ar: [], ab: [[52, h + 14], [72, h + 14]], iz: [[0, h * 0.7]], de: [[w, h * 0.8]] } };
  });
  hay('chiller', function () {
    var w = 144, h = 92;
    return { w: w, h: h, m: [5, 1, 5, 5], nombre: 'AIR-COOLED CHILLER', es: 'Chiller enfriado por aire',
      d: function (p) {
        var i, x, y = 10, m = 58;
        losa(p, -5, h, w + 10, 5);
        for (i = 0; i < 4; i++) { x = 25 + i * 29.6; p.d(['M', x + 3, 4, 'Q', x + 13.5, -5, x + 24, 4], 'f', 'b'); p.r(x, 3, 27, 7, 'm', 'b'); }     /* abanicos */
        p.r(22, y, w - 22, m - y, 'g', 'b');
        for (i = 0; i < 4; i++) {                                                               /* serpentines en V */
          x = 23.6 + i * 30.1; p.r(x, y + 2, 28.5, m - y - 4, 'm', 'b');
          aletas(p, x, y + 2, 28.5, m - y - 4, 3.2);
        }
        p.r(22, m, 4, h - m - 5, 'm', 'b'); p.r(w - 4, m, 4, h - m - 5, 'm', 'b'); p.r(82, m, 3, h - m - 5, 'm', 'b');         /* bastidor */
        p.r(30, 71, 104, 12, 'm', 'b', 3); p.l(37, 71, 37, 83, 'f'); p.l(127, 71, 127, 83, 'f');               /* evaporador */
        p.r(44, 67.4, 5, 3.6, 'f', 'b'); p.r(115, 67.4, 5, 3.6, 'f', 'b');
        for (i = 0; i < 2; i++) { p.r(56 + i * 34, 60.6, 18, 9, 'm', 'b', 4); p.l(61 + i * 34, 60.6, 61 + i * 34, 69.6, 'f'); }           /* compresores */
        p.r(0, y, 22, h - y - 5, 'g', 'b');                                                       /* tablero de fuerza y control */
        p.r(2, 13, 18, 34, 'm', 'b'); p.r(2, 49, 18, 35, 'm', 'b');
        p.r(5.6, 18, 10.8, 7.4, 'm', 'b', 0.4); manilla(p, 16.8, 34, 6); manilla(p, 16.8, 66, 6); aviso(p, 9, 58, 6);
        p.r(-1, h - 5, w + 2, 5, 'g', 'b'); p.r(26, h - 4, 7, 3, 'f', 'b'); p.r(w - 33, h - 4, 7, 3, 'f', 'b');
      },
      e: { ar: [], ab: [[11, h + 5]], iz: [[0, 72]], de: [] } };
  });
  hay('ahu', function () {
    var w = 24, h = 58;
    return { w: w, h: h, m: [0, 7, 7, 6], nombre: 'AIR HANDLER (AHU)', es: 'Manejadora de aire',
      d: function (p) {
        p.d(['M', 3.4, 0, 'L', 3.4, -6, 'M', w - 3.4, 0, 'L', w - 3.4, -6], 'm'); p.r(2.2, -1.6, w - 4.4, 1.6, 'f', 'b');            /* ducto de suministro, cortado */
        p.d(['M', 1.8, -6, 'c', 6, -2.4, 14, 2.4, w - 3.6, 0], 'f');
        p.r(1, h, w - 2, 6, 'm', 'b'); rejilla(p, 3.4, h + 1, w - 6.8, 4, 1.5);                  /* base con su retorno */
        tuboEn(p, [[w, 40], [w + 7, 40]], { d: 1.6 }); p.l(w, 43.6, w + 7, 43.6, 'm');                                   /* lineas de refrigerante */
        p.d(['M', w, 50, 'l', 3, 0, 'l', 0, 4.4, 'l', 3.8, 0], 'm');                                   /* drenaje con su trampa */
        p.r(0, 0, w, h, 'g', 'b');
        p.l(0, 27, w, 27, 'm'); p.l(0, 51, w, 51, 'm');
        p.c(w / 2, 14.6, 7.4, 'f', null, true); p.c(w / 2, 14.6, 2, 'f', null, true);                    /* turbina, oculta */
        p.r(w - 7, 2, 5, 3.4, 'f', 'b'); p.r(w - 5.2, 2.9, 1.6, 1.5, 'f', 'n');
        p.d(['M', 4, 48, 'L', w / 2, 30, 'L', w - 4, 48], 'f', null, true); p.d(['M', 7, 48, 'L', w / 2, 34.6, 'L', w - 7, 48], 'f', null, true); /* serpentin en A, oculto */
        p.r(3, 52.6, w - 6, 3.6, 'f', 'b'); p.r(w / 2 - 1.6, 53.8, 3.2, 1.1, 'f', 'n');              /* filtro */
        esquinas(p, 0, 0, w, 27, 1.2); esquinas(p, 0, 27, w, 24, 1.2);
      },
      e: { ar: [], ab: [], iz: [[0, 6]], de: [[w, 6]] } };
  });
  /* motor de perfil, eje a la izquierda; (x,y) = centro del eje en la cara */
  function motor(p, x, y, L, D) {
    var r = D / 2;
    p.r(x - 4.4, y - 0.9, 5, 1.8, 'm', 'b');
    p.r(x + L * 0.14, y + r * 0.86, L * 0.62, D * 0.2, 'm', 'b');                                        /* patas */
    p.r(x + L * 0.3, y - r - D * 0.2, L * 0.28, D * 0.24, 'm', 'b');                                      /* caja de conexion */
    p.d(['M', x, y - r * 0.8, 'L', x + L * 0.1, y - r, 'L', x + L * 0.1, y + r, 'L', x, y + r * 0.8, 'Z'], 'm', 'b');
    p.r(x + L * 0.1, y - r, L * 0.68, D, 'g', 'b');
    rejilla(p, x + L * 0.1, y - r, L * 0.68, D, 1.7);
    p.d(['M', x + L * 0.78, y - r * 1.04, 'L', x + L * 0.95, y - r * 1.04, 'Q', x + L, y - r * 1.04, x + L, y - r * 0.8, 'L', x + L, y + r * 0.8, 'Q', x + L, y + r * 1.04, x + L * 0.95, y + r * 1.04, 'L', x + L * 0.78, y + r * 1.04, 'Z'], 'm', 'b');
    aletas(p, x + L * 0.88, y - r * 0.7, L * 0.12, r * 1.4, 1.5);
  }
  hay('bomba', function () {
    var w = 54, h = 27, y = 14.6;
    return { w: w, h: h, m: [2, 3, 2, 3], nombre: 'PUMP', es: 'Bomba',
      d: function (p) {
        losa(p, -2, h, w + 4, 3);
        motor(p, 27, y, 25, 14); p.r(29.6, y + 7.4, 17.6, h - 2.6 - y - 7.4, 'm', 'b');
        p.r(17, y - 1.9, 6, 3.8, 'f', 'b'); p.d(['M', 18.6, h - 2.6, 'L', 18.6, y - 3.4, 'Q', 18.6, y - 5, 20.4, y - 5, 'L', 25.4, y - 5, 'Q', 27, y - 5, 27, y - 3.4, 'L', 27, h - 2.6], 'm', 'b');  /* guarda del acople */
        p.d(['M', 6.4, h - 2.6, 'L', 8, y + 5, 'L', 15, y + 5, 'L', 16.6, h - 2.6, 'Z'], 'm', 'b');
        p.r(9.2, 0, 5.4, y - 5, 'm', 'b'); p.r(7, -3, 9.8, 1.7, 'm', 'b'); p.r(7, -1.3, 9.8, 1.7, 'm', 'b');               /* descarga */
        p.r(1.6, y - 2.6, 4, 5.2, 'm', 'b'); p.r(0, y - 4.4, 1.8, 8.8, 'm', 'b');                                         /* succion */
        p.r(1, h - 2.6, w - 2, 2.6, 'g', 'b');
        p.c(11.8, y, 7.2, 'g', 'b'); p.c(11.8, y, 4.6, 'f', 'b'); p.c(11.8, y, 1.3, 'f', 'b');
      },
      e: { ar: [[38, y - 7 - 2.8]], ab: [], iz: [], de: [[52, y]] } };
  });
  hay('calentador', function () {
    var w = 20, h = 58;
    return { w: w, h: h, m: [2, 8, 4, 2.4], nombre: 'ELECTRIC WATER HEATER', es: 'Calentador de agua',
      d: function (p) {
        p.r(5, -8, 1.4, 10, 'm', 'b'); p.r(w - 6.4, -8, 1.4, 10, 'm', 'b');                          /* fria y caliente */
        p.r(4.6, -3.4, 2.2, 1.6, 'f', 'b'); p.r(w - 6.8, -3.4, 2.2, 1.6, 'f', 'b');
        p.d(['M', w, 7.6, 'l', 2.6, 0, 'l', 0, h - 13], 'm'); p.r(w, 6.2, 2, 2.8, 'f', 'b');             /* valvula T&P y su tubo */
        p.d(['M', 0, 3.2, 'Q', 0.6, 0.6, w / 2, 0, 'Q', w - 0.6, 0.6, w, 3.2, 'L', w, h - 1.2, 'Q', w, h, w - 1.2, h, 'L', 1.2, h, 'Q', 0, h, 0, h - 1.2, 'Z'], 'g', 'b');
        p.l(0, 3.2, w, 3.2, 'f'); p.l(0, h - 4, w, h - 4, 'f');
        p.r(w / 2 - 2.4, 11, 4.8, 8, 'm', 'b', 0.5); p.r(w / 2 - 2.4, 36, 4.8, 8, 'm', 'b', 0.5);                /* tapas de las resistencias */
        placa(p, w / 2 - 4.4, 22.6, 8.8, 8.6, 4);
        p.r(w / 2 - 0.9, h - 9, 1.8, 1.8, 'f', 'n'); 
        p.d(['M', -2, h - 1.4, 'L', -1.4, h + 1.4, 'L', w + 1.4, h + 1.4, 'L', w + 2, h - 1.4], 'm');               /* bandeja */
      },
      e: { ar: [[w / 2, 0]], ab: [], iz: [[0, 14]], de: [] } };
  });
  hay('tankless', function () {      /* el de paso: una caja chica colgada en la pared, con el agua por debajo */
    var w = 18, h = 24;
    return { w: w, h: h, m: [0, 0, 0, 9], nombre: 'TANKLESS WATER HEATER', es: 'Calentador de paso, sin tanque',
      d: function (p) {
        p.r(4.3, h - 0.2, 1.4, 8, 'm', 'b'); p.r(w - 5.7, h - 0.2, 1.4, 8, 'm', 'b');                          /* fria y caliente */
        p.r(3.9, h + 2.6, 2.2, 1.6, 'f', 'b'); p.r(w - 6.1, h + 2.6, 2.2, 1.6, 'f', 'b');
        p.r(0, 0, w, h, 'g', 'b', 1.2); p.r(1.6, 1.6, w - 3.2, h - 3.2, 'f', 'b', 0.7);
        p.r(5, 5, 8, 4.2, 'm', 'b', 0.5); placa(p, 5.4, 13.4, 7.2, 4.4, 2); esquinas(p, 1.6, 1.6, w - 3.2, h - 3.2, 1.2);      /* su pantalla, su placa y sus tornillos */
      },
      e: { ar: [[w / 2, 0]], ab: [[w / 2, h]], iz: [[0, 17]], de: [[w, 17]] } };
  });
  hay('ev', function () {
    var w = 10, h = 15;
    return { w: w, h: h, m: [2, 0, 8, 21], nombre: 'EV CHARGER (EVSE)', es: 'Cargador de carro', medida: '10" W x 15" H + CORD',
      d: function (p) {
        var g = Math.max(0.85, p.u(1.5));
        function cable(q) { p.pon('<path d="' + q + '" stroke-width="' + n(g) + '" stroke-linecap="round"/>'); }
        cable('M5 15C5 21 -1 24 -1 28C-1 34 11 34 11 28C11 22 1.6 22 1.6 28C1.6 32 7 33.6 9.6 31.4C13 28 14.4 22 14.4 12.6');
        p.r(0, 0, w, h, 'g', 'b', 1.8);
        p.r(2, 2.2, 6, 4, 'm', 'b', 0.6);
        p.c(5, 10.4, 1.9, 'm', 'b'); p.d(['M', 5.4, 8.9, 'L', 4.1, 10.7, 'L', 5, 10.7, 'L', 4.6, 12, 'L', 5.95, 10.1, 'L', 5.05, 10.1, 'Z'], 'f', 'n');
        p.r(w, 5.6, 2.4, 2.4, 'f', 'b');                                                                 /* gancho y conector */
        p.d(['M', 13.2, 13.4, 'L', 13, 8.6, 'Q', 12.8, 6.6, 11.6, 6, 'L', 11.6, 2.6, 'L', 16.4, 2.6, 'L', 16.4, 6.4, 'Q', 16, 9, 15.6, 13.4, 'Z'], 'm', 'b');
        p.l(11.6, 4.5, 16.4, 4.5, 'f');
      },
      e: { ar: [[w / 2, 0]], ab: [[2, h]], iz: [[0, 11]], de: [] } };
  });
  /* disc: con su desconectivo en la otra puerta (fusibles y palanca), solo si alguien dijo que viene en el equipo. Sin eso, el gabinete de control */
  hay('ascensor', function (o) {
    var con = !!(o && o.disc), w = con ? 48 : 30, h = 88;
    return { w: w, h: h, m: [0, 0, con ? 4.6 : 0, 0], nombre: 'ELEVATOR CONTROLLER' + (con ? ' WITH DISCONNECT' : ''), es: 'Controlador de ascensor' + (con ? ' con su desconectivo' : ''), medida: (con ? '48' : '30') + '" W x 88" H',
      d: function (p) {
        var b = h - 4, x = con ? 29 : w, i;
        p.r(0, 0, w, b, 'g', 'b'); p.r(1, b, w - 2, 4, 'm', 'b');                                          /* gabinete con su zocalo */
        p.r(1.8, 2.4, x - (con ? 2.7 : 3.6), b - 4.8, 'm', 'b', 0.3);                                     /* la puerta de control */
        p.r(6, 9, 17, 12, 'm', 'b', 0.6);                                                                /* piso y flechas */
        p.d(['M', 8, 13.9, 'l', 2.4, -3, 'l', 2.4, 3, 'Z'], 'f', 'n'); p.d(['M', 8, 16.1, 'l', 4.8, 0, 'l', -2.4, 3, 'Z'], 'f', 'n');
        p.r(15.2, 10.8, 5.6, 8.4, 'f', 'b'); p.d(['M', 17, 13.4, 'l', 1.2, -1, 'l', 0, 5.2], 'm');
        for (i = 0; i < 3; i++) p.c(9 + i * 5.4, 27, Math.max(0.9, p.u(0.9)), 'f', i ? 'b' : 'n');
        placa(p, 8, 33, 13, 7, 3); rejilla(p, 7, b - 24, 15, 14, 2.4);
        bisagras(p, 1.8, 2.4, b - 4.8, 3); manilla(p, x - 4.4, b * 0.52, 6);
        if (!con) return;
        p.r(x + 0.9, 2.4, w - x - 2.7, b - 4.8, 'm', 'b', 0.3);                                           /* la del desconectivo */
        placa(p, x + 4.4, 8, w - x - 10, 3.4, 1); aviso(p, (x + w) / 2 - 0.4, 24, 8);
        p.r(x + 4.4, 48, w - x - 10, 20, 'f', 'b'); for (i = 0; i < 3; i++) p.r(x + 5.5 + i * 2.6, 51, 1.6, 14, 'f', 'b');        /* fusibles, por su mirilla */
        bisagras(p, w - 1.8, 2.4, b - 4.8, 3);
        p.r(w, 33, 3.4, 6, 'm', 'b', 0.3); p.r(w + 1.2, 22, 1, 12, 'f', 'n'); p.r(w + 0.7, 18, 2, 8.6, 'f', 'n', 0.8);            /* palanca del desconectivo */
      },
      e: { ar: [[con ? w - 4 : w / 2, 0]], ab: [], iz: [], de: [] } };
  });
  hay('motor', function () {
    var w = 30, h = 20;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'MOTOR', es: 'Motor',
      d: function (p) { motor(p, 4.4, 10.6, 25.4, 14.6); p.r(6.5, h - 2.2, 20, 2.2, 'm', 'b'); },
      e: { ar: [[15.6, 0.4]], ab: [], iz: [], de: [] } };
  });
  hay('equipo', function (o) {
    var w = (o && o.w) || 30, h = (o && o.h) || 42;
    return { w: w, h: h, m: [0, 0, 0, 0], nombre: 'EQUIPMENT (GENERIC)', es: 'Equipo, generico',
      d: function (p) {
        var b = h - 3;
        p.r(w * 0.07, b, w * 0.14, 3, 'm', 'b'); p.r(w * 0.79, b, w * 0.14, 3, 'm', 'b');
        p.r(0, 0, w, b, 'g', 'b'); p.r(2.2, 2.2, w - 4.4, b - 4.4, 'm', 'b');
        placa(p, w * 0.3, b * 0.16, w * 0.4, b * 0.12, 2);
        rejilla(p, w * 0.25, b * 0.7, w * 0.5, b * 0.16, 1.8); manilla(p, w - 5, b * 0.48, 5); bisagras(p, 2.2, 2.2, b - 4.4, 2);
      },
      e: { ar: [[w / 2, 0]], ab: [[w / 2, h - 3]], iz: [[0, h * 0.6]], de: [[w, h * 0.6]] } };
  });

  /* ---- lo que la app ya tenia en el riser ---- */
  hay('spd', function (o) {      /* sb: con el niple al costado y no arriba. 1, el de la izquierda; 2, el de la derecha */
    var w = 6, h = 9, sb = o && o.sb || 0;
    return { w: w, h: h, m: [sb === 1 ? 1.2 : 0, sb ? 0 : 1.2, sb === 2 ? 1.2 : 0, 0], nombre: 'SURGE PROTECTIVE DEVICE (SPD)', es: 'Protector de sobretension',
      d: function (p) {
        var i;
        if (sb) p.r(sb === 1 ? -1.2 : w - 0.2, h / 2 - 0.9, 1.4, 1.8, 'm', 'b'); else p.r(w / 2 - 0.9, -1.2, 1.8, 1.4, 'm', 'b');
        p.r(0, 0, w, h, 'g', 'b', 0.5);
        if (p.cabe(1.7, 2.2)) for (i = 0; i < 3; i++) p.c(1.35 + i * 1.65, 1.9, Math.max(0.42, p.u(0.6)), 'f', i ? 'b' : 'n'); else p.l(1.2, 1.9, w - 1.2, 1.9, 'm');
        p.d(['M', w / 2 + 0.55, 3.4, 'L', w / 2 - 1.05, 5.9, 'L', w / 2 + 0.05, 5.7, 'L', w / 2 - 0.6, 8, 'L', w / 2 + 1.25, 5.2, 'L', w / 2 + 0.1, 5.35, 'Z'], 'f', 'n');
      },
      e: { ar: sb ? [] : [[w / 2, -1.2]], ab: [], iz: sb === 1 ? [[-1.2, h / 2]] : [], de: sb === 2 ? [[w + 1.2, h / 2]] : [] } };
  });
  hay('vfd', function (o) {      /* disc: con su palanca, si dijo que viene en el equipo */
    var w = 18, h = 36, con = !!(o && o.disc);
    return { w: w, h: h, m: [0, 0, con ? 1.8 : 0, 0], nombre: 'VARIABLE FREQUENCY DRIVE (VFD)', es: 'Variador de frecuencia',
      d: function (p) {
        var i;
        if (con) p.r(w, 15.5, 1.8, 2.6, 'm', 'b', 0.2); if (con) p.r(w + 0.5, 10, 0.9, 6, 'f', 'n', 0.3);                       /* su desconectivo */
        p.r(0, 0, w, h, 'g', 'b', 0.4); p.r(1.3, 4.4, w - 2.6, h - 9.6, 'm', 'b', 0.3);
        rejilla(p, 3, 0.8, w - 6, 3, 1.1); rejilla(p, 3, h - 4.4, w - 6, 3.6, 1.1);                              /* entra y sale el aire */
        p.r(4.4, 7.2, 9.2, 11.4, 'm', 'b', 0.5); p.r(5.6, 8.5, 6.8, 3.6, 'f', 'b');                              /* teclado con su pantalla */
        if (p.cabe(1, 1.6)) p.d(['M', 6.4, 10.4, 'q', 0.75, -2.2, 1.5, 0, 'q', 0.75, 2.2, 1.5, 0, 'q', 0.75, -2.2, 1.5, 0], 'f'); 
        for (i = 0; i < 3; i++) p.r(5.6 + i * 2.5, 13.8, 1.8, 1.4, 'f', i === 1 ? 'n' : 'b');
        p.c(9, 17, Math.max(0.6, p.u(0.6)), 'f', 'b');
        placa(p, 5, 22, 8, 4.4, 2); bisagras(p, 1.3, 4.4, h - 9.6, 2);
      },
      e: { ar: [[w / 2, 0], [w * 0.28, 0], [w * 0.72, 0]], ab: [[w / 2, h], [w * 0.28, h], [w * 0.72, h]], iz: [[0, h * 0.75]], de: [[w, h * 0.8]] } };
  });
  hay('inversor', function () {
    var w = 20, h = 28;
    return { w: w, h: h, m: [0, 0, 0, 1.6], nombre: 'SOLAR (PV) INVERTER', es: 'Inversor solar',
      d: function (p) {
        var i;
        for (i = 0; i < 4; i++) p.r(3.2 + i * 4, h - 0.2, 1.7, 1.8, 'f', 'b');                                 /* prensas de abajo */
        p.r(0, 0, w, h, 'g', 'b', 1.4); p.l(0, h - 7, w, h - 7, 'm');
        p.r(4.5, 4.4, 11, 6.4, 'm', 'b', 0.6);
        p.l(5.8, 9.4, 14.2, 9.4, 'f'); p.d(['M', 6, 9.2, 'Q', 10, 2.6, 14, 9.2], 'f');                            /* la curva del dia en la pantalla */
        for (i = 0; i < 3; i++) p.c(7 + i * 3, 13.6, Math.max(0.5, p.u(0.6)), 'f', i ? 'b' : 'n');
        placa(p, 6.4, 16, 7.2, 3, 1);
        p.c(4.6, h - 3.5, 1.9, 'm', 'b'); p.l(4.6, h - 5, 4.6, h - 2, 'm');                                      /* desconectivo de DC */
        p.r(9, h - 5.2, 8, 3.4, 'f', 'b');
      },
      e: { ar: [[w / 2, 0]], ab: [[w * 0.36, h + 1.6], [w * 0.64, h + 1.6]], iz: [[0, h * 0.87]], de: [[w, h * 0.87]] } };
  });
  hay('bateria', function () {
    var w = 30, h = 50;
    return { w: w, h: h, m: [0, 0, 0, 3], nombre: 'ENERGY STORAGE SYSTEM (ESS)', es: 'Bateria',
      d: function (p) {
        var i, y;
        losa(p, 0, h, w, 3);
        for (i = 0; i < 2; i++) { y = 9 + i * 20.5; p.r(0, y, w, 20.5, 'g', 'b', 0.8); p.r(4, y + 5, 15, 9.6, 'm', 'b', 0.4); p.r(19, y + 7.8, 1.2, 4, 'f', 'n'); p.l(8, y + 9.8, 11, 9.8 + y, 'm'); p.l(9.5, y + 8.3, 9.5, y + 11.3, 'm'); p.l(14, y + 9.8, 16.6, y + 9.8, 'm'); p.l(25, y + 4, 25, y + 16.5, 'f'); }        /* dos modulos, con su signo de bateria */
        p.r(0, 0, w, 9.4, 'g', 'b', 0.8); placa(p, 4, 2.8, 10, 3.6, 1); p.c(20.6, 4.7, Math.max(0.6, p.u(0.7)), 'f', 'n'); p.c(24.4, 4.7, Math.max(0.6, p.u(0.7)), 'f', 'b');    /* su control */
      },
      e: { ar: [[w / 2, 0]], ab: [], iz: [[0, 5]], de: [[w, 5]] } };
  });
  hay('panel_piscina', function () {
    var w = 16, h = 30;
    return { w: w, h: h, m: [0.8, 0, 0.8, 0], nombre: 'POOL SUBPANEL WITH CONTROLS, 3R', es: 'Panel de piscina con su control',
      d: function (p) {
        var i;
        p.r(0, 1, w, h - 1, 'g', 'b'); p.d(['M', -0.8, 2.6, 'L', -0.8, 1.2, 'L', 0.8, 0, 'L', w - 0.8, 0, 'L', w + 0.8, 1.2, 'L', w + 0.8, 2.6, 'Z'], 'g', 'b');       /* techito de lluvia */
        p.r(1.5, 4.2, w - 3, 13.6, 'm', 'b', 0.3); 
        p.r(3.2, 6, 5.6, 4.4, 'f', 'b'); p.c(12, 8.2, 1.7, 'm', 'b'); p.l(12, 8.2, 12, 6.9, 'f'); p.l(12, 8.2, 13, 8.8, 'f');                          /* pantalla y reloj */
        p.d(['M', 3.4, 14.4, 'q', 1.15, -1.7, 2.3, 0, 'q', 1.15, 1.7, 2.3, 0, 'q', 1.15, -1.7, 2.3, 0, 'q', 1.15, 1.7, 2.3, 0], 'm');                    /* agua */
        p.r(1.5, 19, w - 3, 8.6, 'm', 'b', 0.3); for (i = 0; i < 4; i++) p.r(3.2 + i * 2.5, 21.2, 1.9, 4.2, 'f', 'b');                                /* sus breakers */
        for (i = 0; i < 4; i++) p.r(3.75 + i * 2.5, 22.4, 0.8, 1.3, 'f', 'n');
        bisagras(p, 1.5, 4.2, 13.6, 2);
      },
      e: { ar: [[w / 2, 0]], ab: [[w / 2, h], [w * 0.28, h], [w * 0.72, h]], iz: [[0, h * 0.8]], de: [[w, h * 0.8]] } };
  });
  hay('panel_smart', function (o) { return panel(mez({ tipo: 'casa', esp: 30, abierto: true, smart: true }, o)); });
  hay('panel_interlock', function (o) { return panel(mez({ tipo: 'casa', esp: 30, abierto: true, interlock: true }, o)); });
  hay('bomba_incendio', function (o) {      /* disc: con su palanca, si dijo que viene en el equipo */
    var w = 32, h = 66, con = !!(o && o.disc);
    return { w: w, h: h, m: [0, 0, con ? 3.6 : 0, 0], nombre: 'FIRE PUMP CONTROLLER', es: 'Controlador de bomba de incendio',
      d: function (p) {
        var b = h - 10, i;
        p.d(['M', 2, b, 'L', 2, h, 'M', 4.6, b, 'L', 4.6, h, 'M', w - 2, b, 'L', w - 2, h, 'M', w - 4.6, b, 'L', w - 4.6, h], 'm'); p.l(0.6, h - 0.3, 6, h - 0.3, 'g'); p.l(w - 6, h - 0.3, w - 0.6, h - 0.3, 'g');       /* patas */
        if (con) { p.r(w, 21, 2.2, 5, 'm', 'b', 0.3); p.r(w + 1, 10, 1.3, 12, 'f', 'n'); p.r(w + 0.6, 7, 2.2, 8, 'f', 'n', 0.8); }                              /* palanca del desconectivo */
        p.r(0, 0, w, b, 'g', 'b', 0.4); p.r(2, 2.4, w - 4, b - 4.8, 'm', 'b', 0.3);
        p.r(5.4, 6.4, 12, 8, 'm', 'b', 0.4); p.l(7, 9, 15.6, 9, 'f'); p.l(7, 11.6, 13, 11.6, 'f');
        p.c(23, 10.4, 3.7, 'm', 'b'); p.l(23, 10.4, 25, 8.2, 'm');                                                                               /* presion */
        for (i = 0; i < 4; i++) p.c(7 + i * 5.6, 19.6, Math.max(0.9, p.u(0.8)), 'f', i ? 'b' : 'n');
        p.c(9, 27.4, 2.1, 'm', 'b'); p.c(16, 27.4, 2.1, 'm', 'n'); placa(p, 20.6, 25, 7, 4.8, 2);                                                     /* arrancar y parar */
        p.r(6, 36, w - 12, 11, 'f', 'b'); p.r(w / 2 - 1.2, 37.4, 2.4, 8, 'f', 'n', 0.8); p.c(w / 2, 41.4, 3, 'm');                                    /* arranque de emergencia a mano */
        bisagras(p, 2, 2.4, b - 4.8, 3); 
      },
      e: { ar: [[w / 2, 0], [w * 0.28, 0], [w * 0.72, 0]], ab: [[w / 2, b0(66)]], iz: [[0, 42]], de: [[w, 42]] } };
  });
  function b0(h) { return h - 10; }

  /* ------------------------------------------------------------------ salida */
  function hecho(q, o) {
    var esc = (o && o.esc) || ESC, p = new Pluma(esc, o && o.tinta, o && o.pl), L = q.m[0], T = q.m[1]; p.sinSuelo = !!(o && o.suelo === false);
    function pts(a) { return (a || []).map(function (z) { var r = { x: +n(z[0] + L), y: +n(z[1] + T) }; if (z[2]) r.de = z[2]; return r; }); }
    q.d(p);
    return { w: +n(q.w + L + q.m[2]), h: +n(q.h + T + q.m[3]), svg: p.fin(L, T), nombre: q.nombre, es: q.es, medida: q.medida || med(q.w, q.h),
      cuerpo: { x: L, y: T, w: q.w, h: q.h }, entra: { arriba: pts(q.e.ar), abajo: pts(q.e.ab), izq: pts(q.e.iz), der: pts(q.e.de) } };
  }
  function dibuja(clave, o) { return Object.prototype.hasOwnProperty.call(F, clave) ? hecho(F[clave](o || {}), o) : null; }

  var RISER_EQ = {
    ESC: ESC, TRAZO: TRAZO, TUBO_OD: TUBO_OD, claves: ORDEN, dibuja: dibuja,
    panel: function (o) { return hecho(panel(o || {}), o); },              /* { tipo:'casa'|'com', esp, abierto, main:false = MLO, fases, ocupa:[{e,p}] } */
    banco: function (o) { return hecho(banco(o || {}), o); },              /* { n, main:false } */
    tablero: function (o) { return hecho(tablero(o || {}), o); }          /* { sec:1..3, feeders:[amperes] } */
  };
  raiz.RISER_EQ = RISER_EQ;
  if (typeof module !== 'undefined' && module.exports) module.exports = RISER_EQ;
})(typeof window !== 'undefined' ? window : globalThis);

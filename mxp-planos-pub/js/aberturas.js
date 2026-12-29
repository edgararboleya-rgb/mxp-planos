/* MXP Planos · D24 (29/12/2026) · PUERTAS, VENTANAS Y HUECOS EN PLANTA, con nivel de plano de arquitecto. Solo el dibujo: js/app.js lo pasa al plano.
 *
 * COORDENADAS DE LA ABERTURA, en pulgadas del plano: x de 0 a w a lo largo de la pared (0 = del lado de la punta 1); y perpendicular, 0 en el eje, ±t/2 en las caras.
 *   swing 1 abre hacia +y, -1 hacia -y. hinge 0 = bisagra en x = 0, 1 = en x = w. No hay otra noción de lado: todo modelo que lo tiene se apoya en esos dos.
 *   En las VENTANAS lo de afuera (hoja, toldo, mirador, antepecho, cortina) va hacia el lado de swing (fuera: 1). En las PUERTAS de exterior la hoja abre hacia
 *   swing y afuera es el otro (fuera: -1), salvo con af: 1 (abre hacia afuera, lo normal en Florida).
 *
 *   ABERTURAS.dibuja({ type, mod, w, t, swing, hinge, ...opciones, fp, fn, izq, der, esc }) -> { piezas: [{ c, d, f, r }], caja: [x0, y0, x1, y1], k }
 *     c = clase (tabla CLASES: ella sola manda grueso, relleno y rayado; f y r van repetidos para el que dibuje sin CSS) · d = path con M L A Z, a 3 decimales
 *     El orden importa: lo primero queda debajo. La caja es la de la geometría, sin el grueso de la línea.
 *     fp, fn = forro (furring) por la cara +y / -y: el marco llega hasta él · izq, der = pared libre antes de 0 y después de w (bolsillo, granero)
 *       Son pared LIMPIA: hasta la cara de la primera pared que cruza o hasta la próxima abertura, lo que venga antes. El fondo del bolsillo tapa lo que tenga debajo
 *     esc = mm de papel por pulgada (0.529 = 1/4", 0.265 = 1/8"); sin él, 1/4"
 *     Trae además falta = las pulgadas de pared que le faltan a la hoja que corre para meterse entera (0 = cabe); una pieza que es un círculo trae cir: [x, y, radio]
 *   ABERTURAS.dibuja(o, matriz) -> lo mismo, ya en el plano (piezas, caja y círculos): se escribe una sola vez
 *   ABERTURAS.matriz(x, y, ux, uy) -> la matriz que lleva la abertura al plano ((x, y) = donde está x = 0 en el eje; (ux, uy) = dirección de la pared)
 *   ABERTURAS.alPlano(d, m) -> el mismo path ya movido; si la matriz es de espejo, los arcos cambian de sentido solos
 *   ABERTURAS.lejos(piezas, x, y) -> a cuánto queda un punto de la hoja, el giro, el vidrio o el marco (para tocarlos)
 *   ABERTURAS.muestra(o, an, al) -> el dibujito en <svg>, de an × al px, para escogerlos (menú, paleta, Propiedades)
 *   ABERTURAS.MODELOS, GRUPOS, OPCIONES, CLASES · de(type) = el de fábrica · modelo(type, mod) · usa(o) -> { lado, bisagra }: qué botones enseñar · hojas(o) = cuántas salen
 *
 * QUÉ SE CAE CUANDO NO CABE (dos rayas a menos de 0.35 mm en el papel se empastan):
 *   por escala, menos de 3/16": el tope de la jamba, el doble vidrio (queda una raya), las rayas y los bastidores de la ventana, el cuadro de adentro del block; las
 *     jambas de 3/4" salen macizas · las hojas que corren se reparten el fondo dejando ese aire (vias): si no cabe, primero se va la raya del marco y luego la hoja
 *     es una barra · por pared: con 7" o más el marco no llena el grueso y se ve el derrame; con menos, lo llena y no lleva rayas de derrame
 *   por ancho: todo lo que tiene medida fija (jamba, tope, montante) baja en proporción cuando el vano es más chico que su puerta normal.
 *
 * LO DE SIEMPRE, SIN `mod`: nadie dijo cuál lado es afuera ni cuántas hojas lleva, así que la ventana va sin antepecho y de un solo paño, y las que hoy no miran swing ni
 *   hinge (corrediza, clóset; la plegable, hinge) siguen sin mirarlos: una obra vieja no se voltea sola. Para voltearlas, la app guarda el `mod` de fábrica ('cor', 'clo'…).
 *
 * ES5, sin DOM, sin ids, sin letras. Un `mod` que no existe, o que es de otro type, sale igual que sin `mod`, y sus opciones no cuentan. */
(function (raiz) {
  'use strict';

  var ESC = 0.5292, RAD = Math.PI / 180;

  /* ------------------------------------------------------------------ clases
     g = grueso en pulgadas del plano, en la misma cuenta que #mxpStyle (la app lo multiplica por el Grosor, 0.5 de fábrica). Todo por debajo del borde de la pared
     (.wall-edge 0.9 en block, 0.6 en drywall): pared cortada > hoja > marco > vidrio > arco > lo de abajo > lo oculto · f = relleno: papel (blanco), tinta (el color de
     la línea), muro (el de esa pared) · r = rayado · hoy = la clase de siempre que más se le parece · pluma y mm = la de ARQ_MM en la hoja de arquitecto (hoja y marco
     son nuevas: la pared de drywall va a 0.2) */
  var CLASES = {
    fondo:  { g: 0,    f: 'papel', r: null,    hoy: '',          pluma: '',       mm: 0,    es: 'tapa el rayado de la pared; sin línea (data-fondo en el DXF)' },
    muro:   { g: 0,    f: 'muro',  r: null,    hoy: '',          pluma: '',       mm: 0,    es: 'la pared que sigue por debajo (ventana alta); sin línea (data-fondo en el DXF)' },
    filo:   { g: 0.9,  f: null,    r: null,    hoy: 'wall-edge', pluma: 'bloque', mm: 0.25, es: 'la cara de esa pared, que sigue: es el .wall-edge de la pared, con su .dry si es de drywall' },
    hoja:   { g: 0.57, f: 'papel', r: null,    hoy: 'door-leaf', pluma: 'hoja',   mm: 0.18, es: 'hoja de puerta con su grueso' },
    marco:  { g: 0.5,  f: 'papel', r: null,    hoy: 'jamb',      pluma: 'marco',  mm: 0.15, es: 'jamba, marco, parteluz' },
    macizo: { g: 0.4,  f: 'tinta', r: null,    hoy: 'jamb',      pluma: 'fina',   mm: 0.13, es: 'perfil de metal cortado: tubo, montante, marco de metal, riel' },
    vidrio: { g: 0.44, f: null,    r: null,    hoy: 'win-line',  pluma: 'fina',   mm: 0.13, es: 'vidrio, tela del acordeón' },
    arco:   { g: 0.42, f: null,    r: null,    hoy: 'door-arc',  pluma: 'fina',   mm: 0.13, es: 'el giro: fino y continuo' },
    bajo:   { g: 0.4,  f: null,    r: null,    hoy: 'win-line',  pluma: 'fina',   mm: 0.13, es: 'lo que se ve debajo del corte: umbral, antepecho, mostrador' },
    oculto: { g: 0.38, f: null,    r: '3 2',   hoy: 'door-arc',  pluma: 'fina',   mm: 0.13, es: 'lo de arriba o dentro de la pared: dintel, riel, bolsillo, cajón' }
  };

  function n(v) { var r = Math.round(v * 1000) / 1000; return String(r === 0 ? 0 : r); }

  /* ------------------------------------------------------------------ path: leer, mover, escribir */
  function lee(d) {
    var s = [], q = /([MLACZ])([^MLACZ]*)/g, m;
    while ((m = q.exec(d))) s.push([m[1]].concat(m[2].replace(/^\s+|\s+$/g, '').split(/[\s,]+/).filter(function (z) { return z !== ''; }).map(Number)));
    return s;
  }
  function escribe(s) {
    return s.map(function (q) {
      if (q[0] === 'A') return 'A' + n(q[1]) + ' ' + n(q[2]) + ' 0 ' + q[4] + ' ' + q[5] + ' ' + n(q[6]) + ' ' + n(q[7]);
      return q[0] + q.slice(1).map(n).join(' ');
    }).join('');
  }
  function mueve(s, m) {
    var det = m[0] * m[3] - m[1] * m[2], k = Math.sqrt(Math.abs(det));
    function pt(x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
    return s.map(function (q) {
      if (q[0] === 'Z') return q;
      if (q[0] === 'A') return ['A', q[1] * k, q[2] * k, 0, q[4], det < 0 ? 1 - q[5] : q[5]].concat(pt(q[6], q[7]));
      var r = [q[0]], i; for (i = 1; i < q.length; i += 2) r = r.concat(pt(q[i], q[i + 1]));
      return r;
    });
  }
  function alPlano(d, m) { return escribe(mueve(lee(d), m)); }
  function matriz(x, y, ux, uy) { return [ux, uy, -uy, ux, x, y]; }

  /* centro de un arco de círculo, por sus dos puntas */
  function centro(x0, y0, R, largo, giro, x1, y1) {
    var dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, c = Math.sqrt(dx * dx + dy * dy), h = Math.sqrt(Math.max(0, R * R - c * c)), s = (largo ? 1 : 0) === (giro ? 1 : 0) ? 1 : -1;
    if (c < 1e-9) return [x0, y0];
    return [(x0 + x1) / 2 + s * h * dy / c, (y0 + y1) / 2 - s * h * dx / c];
  }
  function mete(c, x, y) { if (x < c[0]) c[0] = x; if (y < c[1]) c[1] = y; if (x > c[2]) c[2] = x; if (y > c[3]) c[3] = y; }
  /* la caja exacta de un path, con la panza de los arcos */
  function cajaDe(s, c) {
    var x = 0, y = 0;
    s.forEach(function (q) {
      var i, C, a0, a1, a, k;
      if (q[0] === 'Z') return;
      if (q[0] === 'A') {
        C = centro(x, y, q[1], q[4], q[5], q[6], q[7]); a0 = Math.atan2(y - C[1], x - C[0]); a1 = Math.atan2(q[7] - C[1], q[6] - C[0]);
        if (q[5]) { while (a1 <= a0) a1 += 2 * Math.PI; } else { while (a1 >= a0) a1 -= 2 * Math.PI; }
        for (k = -8; k <= 8; k++) { a = k * Math.PI / 2; if (a > Math.min(a0, a1) && a < Math.max(a0, a1)) mete(c, C[0] + q[1] * Math.cos(a), C[1] + q[1] * Math.sin(a)); }
        x = q[6]; y = q[7]; mete(c, x, y); return;
      }
      for (i = 1; i < q.length; i += 2) { x = q[i]; y = q[i + 1]; mete(c, x, y); }
    });
    return c;
  }

  /* ------------------------------------------------------------------ pluma */
  function Pluma(esc) { this.s = []; this.e = esc; this.fino = esc >= 0.35; this.g = 0.35 / esc; this.falta = 0; }      /* g = el aire que piden dos rayas, en pulgadas */
  Pluma.prototype = {
    cabe: function (pulg) { return pulg * this.e >= 0.35 - 1e-9; },      /* esas dos rayas se ven separadas en el papel? */
    pon: function (c, s) { this.s.push({ c: c, s: s }); },
    pol: function (c, q, abierto) {
      q = q.filter(function (z, i) { return !i || Math.abs(z[0] - q[i - 1][0]) + Math.abs(z[1] - q[i - 1][1]) > 1e-6; });      /* sin puntos repetidos */
      var s = q.map(function (z, i) { return [i ? 'L' : 'M', z[0], z[1]]; });
      if (s.length < 2) return; if (!abierto) s.push(['Z']); this.pon(c, s);
    },
    rec: function (c, x0, y0, x1, y1) { if (Math.abs(x1 - x0) > 1e-4 && Math.abs(y1 - y0) > 1e-4) this.pol(c, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); },
    lin: function (c, x0, y0, x1, y1) { this.pol(c, [[x0, y0], [x1, y1]], true); },
    /* arco de círculo de a0 a a1, en grados y con su signo. Se parte en cuartos: una media vuelta entera, redondeada a 3 decimales, corre su centro hasta 0.2" */
    arc: function (c, x, y, R, a0, a1, cierra) {
      var n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 90 - 1e-9)), s = [['M', x + R * Math.cos(a0 * RAD), y + R * Math.sin(a0 * RAD)]], i, a;
      for (i = 1; i <= n; i++) { a = (a0 + (a1 - a0) * i / n) * RAD; s.push(['A', R, R, 0, 0, a1 > a0 ? 1 : 0, x + R * Math.cos(a), y + R * Math.sin(a)]); }
      if (cierra) s.push(['Z']); this.pon(c, s);
    },
    cir: function (c, x, y, R) { this.arc(c, x, y, R, 0, 360, true); this.s[this.s.length - 1].o = [x, y, R]; },
    /* pedazo de aro (tambor de la giratoria): los arcos en su path y las puntas en el suyo, que el DXF trocea entero todo path con un arco */
    aro: function (c, x, y, R, r, a0, a1) {
      var yo = this; yo.arc(c, x, y, R, a0, a1); yo.arc(c, x, y, r, a0, a1);
      [a0, a1].forEach(function (a) { var u = Math.cos(a * RAD), v = Math.sin(a * RAD); yo.lin(c, x + r * u, y + r * v, x + R * u, y + R * v); });
    }
  };

  /* ------------------------------------------------------------------ piezas comunes (W ancho, t media pared, +y = lado de swing) */

  /* medida fija que baja en vanos muy chicos: nunca pasa de una parte del ancho */
  function chico(v, W, parte) { return Math.min(v, W * parte); }
  /* la misma cuenta para las dos puntas: l = 0 desde x = 0, l = 1 desde x = W */
  function deLado(l, W) { return function (x) { return l ? W - x : x; }; }
  /* las dos jambas, de y0 a y1, con su tope de ya a yb (s = lo que sale) */
  function jambas(p, W, J, y0, y1, s, ya, yb, solo) {
    [0, 1].forEach(function (l) {
      if (solo != null && solo !== l) return;
      var X = deLado(l, W);
      var q = [[X(0), y0], [X(J), y0]];
      if (s && p.fino && yb - ya > 0.2) q.push([X(J), ya], [X(J + s), ya], [X(J + s), yb], [X(J), yb]);
      q.push([X(J), y1], [X(0), y1]);
      p.pol(p.cabe(J) ? 'marco' : 'macizo', q);
    });
  }
  /* donde cae cada punto de una hoja que gira: bisagra (x, y), d = +1 desde la izquierda, a = grados abierta hacia +y; u a lo largo, v en su grueso */
  function enHoja(x, y, d, a) {
    var c = Math.cos(a * RAD), s = Math.sin(a * RAD);
    return function (u, v) { return [x + d * (u * c + v * s), y + u * s - v * c]; };
  }
  function tramo(p, c, f, u0, v0, u1, v1) { p.pol(c, [f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)]); }
  function raya(p, c, f, u0, v0, u1, v1) { p.pol(c, [f(u0, v0), f(u1, v1)], true); }
  /* la hoja misma. como: '' lisa · 'm' con vidrio y montantes de madera (huecos) · 'a' con montantes de aluminio (macizos). st = montante */
  function hoja(p, f, L, E, como, st, medios) {
    var i, u;
    tramo(p, 'hoja', f, 0, 0, L, E);
    if (!como) return;
    st = Math.min(st, L * 0.16);
    if (p.cabe(E * 0.45)) raya(p, 'vidrio', f, st, E / 2, L - st, E / 2);
    for (i = 0; i <= (medios || 1); i++) {
      u = i * (L - st) / (medios || 1);
      if (como === 'a' || !p.cabe(E)) tramo(p, 'macizo', f, u, 0, u + st, E); else tramo(p, 'hoja', f, u, 0, u + st, E);
    }
  }
  /* hoja con bisagra en la cara (x, y): su arco, fino, y encima la hoja */
  function giro(p, x, y, L, E, d, a, como, st) {
    if (a > 0) p.arc('arco', x, y, L, d > 0 ? 0 : 180, d > 0 ? a : 180 - a);
    hoja(p, enHoja(x, y, d, a), L, E, como, st);
  }
  /* k hojas que corren en D de fondo: su grueso (max, el de verdad) y el eje de cada vía, con aire entre raya y raya. raya = caben también las dos del marco (sola: no lleva).
     En orden, lo primero que quepa: hojas y marco · barras y marco · hojas solas · barras solas */
  function vias(p, D, k, max, sola) {
    var g = p.g - 1e-9, b = Math.min(0.16 / p.e, D / k * 0.5, max), con = (D - (k + 1) * p.g) / k, sin = (D - (k - 1) * p.g) / k, ry = !sola, E, a;
    if (ry && con >= g) E = con; else if (ry && (D - k * b) / (k + 1) >= g) E = b; else { ry = false; E = sin >= g ? sin : b; }
    E = Math.min(E, max); a = ry ? (D - k * E) / (k + 1) : k > 1 ? (D - k * E) / (k - 1) : 0;
    return { E: E, raya: ry, y: function (v) { return (v - (k - 1) / 2) * (E + a); } };
  }
  /* hoja que corre: de x a x + L, centrada en y. Lo que queda fuera de corta0..corta1 (dentro de la pared) no se pinta: ya está el bolsillo, rayado */
  function corre(p, x, y, L, E, st, corta0, corta1) {
    var a = Math.max(x, corta0 == null ? -1e9 : corta0), b = Math.min(x + L, corta1 == null ? 1e9 : corta1), e = E / 2, j;
    if (b - a < 0.05) return;
    if (!p.cabe(E)) { e = Math.min(e, 0.08 / p.e); p.rec('macizo', a, y - e, b, y + e); return; }
    p.rec('hoja', a, y - e, b, y + e);
    if (!st) return;
    st = Math.min(st, L * 0.16); if (p.cabe(E * 0.45)) p.lin('vidrio', a, y, b, y);
    for (j = 0; j < 2; j++) { var s0 = Math.max(a, j ? x + L - st : x), s1 = Math.min(b, j ? x + L : x + st); if (s1 - s0 > 0.05) p.rec('macizo', s0, y - e, s1, y + e); }
  }
  /* flecha de por dónde corre, en el cuarto */
  function flecha(p, x, y, L) {
    var s = L < 0 ? -1 : 1, c = Math.min(3, Math.abs(L) * 0.3);
    p.lin('bajo', x, y, x + L - s * c, y); p.pol('macizo', [[x + L, y], [x + L - s * c, y + c * 0.36], [x + L - s * c, y - c * 0.36]]);
  }
  /* fondo del marco: en pared de 7" o más el marco es más chico que la pared */
  function fondoMarco(t, D) { return 2 * t >= 7 ? Math.min(2 * t, D) : 2 * t; }
  var HM = 5.75;
  function pisaMarco(l, o) { return -Math.max(0.4, Math.min(2, l ? o.der : o.izq)); }
  /* marco de metal (hollow metal): perfil macizo que abraza la pared, 2" por fuera del vano, con su tope */
  function marcoMetal(p, W, t, o) {
    var d = t + 0.5, h = Math.min(2 * d, HM), y0 = d - h, m = 2 * t >= 7;
    [0, 1].forEach(function (l) {
      var X = deLado(l, W);
      var c = pisaMarco(l, o), s = p.fino ? 0.625 : 0, k = Math.min(1.94, h * 0.32);
      p.pol('macizo', [[X(c), y0], [X(0), y0], [X(0), y0 + k], [X(s), y0 + k], [X(s), d - k], [X(0), d - k], [X(0), d], [X(c), d]]);
    });
    return { d: d, y0: y0, m: m };
  }
  /* umbral de exterior: solera que sale 1-1/2" afuera y el umbral bajo la hoja. af = afuera es +y */
  function umbral(p, W, t, J, D, af) {
    if (af) { p.rec('bajo', 0, t, W, t + 1.5); p.rec('bajo', J, t - D, W - J, t); return; }
    p.rec('bajo', 0, -t - 1.5, W, Math.max(-t, t - D)); p.rec('bajo', J, Math.max(-t, t - D), W - J, t);
  }
  /* de aquí para abajo, el tope de una hoja de grueso E que cierra en la cara +y */
  function topeDe(t, E, D) { var a = t - E; return [Math.max(t - D + 0.3, a - 1.375), a]; }

  /* ------------------------------------------------------------------ ventanas: +y = afuera */
  function caras(p, W, t, D) { if (2 * t > D + 2) { p.lin('bajo', 0, -t, W, -t); p.lin('bajo', 0, t, W, t); } }
  function antepecho(p, W, t, o) { if (o.ant) p.rec('bajo', -Math.min(1.5, o.izq), t, W + Math.min(1.5, o.der), t + 1.5); }
  /* un vano de ventana ya con su marco: parteluces con cuerpo y, adentro, lo que diga cada módulo. mods = [{ a: ancho en partes, d: función(x0, x1) }] */
  /* aire = lo que queda entre la raya del marco y el vidrio: si no caben las dos, queda el vidrio. Con el marco del grueso de la pared esa raya es la cara y va siempre */
  function ventana(p, W, t, D, mods, aire) {
    var k = mods.length, tot = 0, d = D / 2, i, L, F = chico(FV, W, 0.08), M = chico(2.5, W, 0.06), x = F, m = p.cabe(F) ? 'marco' : 'macizo';
    mods.forEach(function (m) { tot += m.a; });
    L = W - 2 * F - (k - 1) * M;
    if (2 * t <= D + 2 || (p.fino && p.cabe(aire))) { p.lin('bajo', F, -d, W - F, -d); p.lin('bajo', F, d, W - F, d); }
    p.rec(m, 0, -d, F, d); p.rec(m, W - F, -d, W, d);
    for (i = 0; i < k; i++) {
      var a = L * mods[i].a / tot; mods[i].d(x, x + a); x += a;
      if (i < k - 1) { p.rec('marco', x, -d, x + M, d); x += M; }
    }
  }
  /* vidrio fijo: doble si cabe (cámara de 7/8") */
  function vidrios(p, x0, x1, y, D) {
    var g = Math.min(0.45, D * 0.16);
    if (p.cabe(2 * g)) { p.lin('vidrio', x0, y - g, x1, y - g); p.lin('vidrio', x0, y + g, x1, y + g); } else p.lin('vidrio', x0, y, x1, y);
  }
  /* bastidor de ventana en su vía: vidrio y montantes macizos. Chico, solo el vidrio */
  function bastidor(p, x0, x1, y, e) {
    var st = Math.min(1.5, (x1 - x0) * 0.1);
    p.lin('vidrio', x0, y, x1, y); if (p.fino) { p.rec('macizo', x0, y - e, x0 + st, y + e); p.rec('macizo', x1 - st, y - e, x1, y + e); }
  }
  /* las dos vías de la guillotina y de la corrediza: a cuánto van del eje y la media altura de su montante */
  function dosVias(D) { var g = Math.min(0.72, D * 0.24); return { g: g, e: Math.min(0.38, g * 0.52) }; }
  function guillotina(p, D) {
    var g = dosVias(D).g, e = dosVias(D).e;
    return function (x0, x1) { bastidor(p, x0, x1, -g, e); bastidor(p, x0, x1, g, e); };
  }
  function repite(k, f) { var r = [], i; for (i = 0; i < k; i++) r.push({ a: 1, d: f }); return r; }
  var FV = 1.25;
  function fondoVent(t, D) { return 2 * t >= 7 ? D : 2 * t; }

  /* ventana de varias caras: q = su cara de afuera, de punta a punta, naciendo en la cara de la pared (y = t); G = grueso */
  function caraRota(p, q, G, t, st) {
    var k = q.length, a = [], i, PO = Math.min(1.5, G * 0.6);
    function u(A, B) { var x = B[0] - A[0], y = B[1] - A[1], l = Math.sqrt(x * x + y * y) || 1; return [x / l, y / l]; }
    for (i = 0; i < k; i++) {                                       /* la cara de adentro, a inglete */
      var u1 = i ? u(q[i - 1], q[i]) : u(q[0], q[1]), u2 = i < k - 1 ? u(q[i], q[i + 1]) : u1, m = [u1[1] + u2[1], -u1[0] - u2[0]], c = m[0] * u2[1] - m[1] * u2[0];
      a.push([q[i][0] + m[0] * G / c, q[i][1] + m[1] * G / c]);
    }
    [[0, 1], [k - 1, k - 2]].forEach(function (z) {                 /* las puntas mueren en la cara de la pared */
      var A = a[z[0]], B = a[z[1]], r = Math.abs(B[1] - A[1]) > 1e-6 ? (t - A[1]) / (B[1] - A[1]) : 0; a[z[0]] = [A[0] + (B[0] - A[0]) * r, t];
    });
    p.pol('marco', q.concat(a.slice().reverse()));
    var fin = null;                                                 /* donde acaba el vidrio del paño de antes: el poste va de ahí al de después */
    for (i = 0; i < k - 1; i++) (function (A, B, C, D) {            /* cada paño, con su corte a escuadra */
      var v = u(A, B), L = Math.sqrt(Math.pow(B[0] - A[0], 2) + Math.pow(B[1] - A[1], 2));
      function largo(P) { return (P[0] - A[0]) * v[0] + (P[1] - A[1]) * v[1]; }
      function enPano(w, g) { return [A[0] + v[0] * w + v[1] * g, A[1] + v[1] * w - v[0] * g]; }
      var s0 = Math.max(0, largo(C)) + (i ? st : PO), s1 = Math.min(L, largo(D)) - (i < k - 2 ? st : PO); if (s1 < s0) s0 = s1 = (s0 + s1) / 2;
      if (s1 - s0 > 0.05 && p.cabe(G / 2)) p.lin('vidrio', enPano(s0, G / 2)[0], enPano(s0, G / 2)[1], enPano(s1, G / 2)[0], enPano(s1, G / 2)[1]);
      /* el poste de cada quiebre, y uno igual a escuadra donde el paño toca la pared; la cuña que queda detrás es el marco, en blanco */
      if (i) p.pol('macizo', [fin[0], A, enPano(s0, 0), enPano(s0, G), C, fin[1]]); else p.pol('macizo', [enPano(s0 - PO, 0), enPano(s0, 0), enPano(s0, G), enPano(s0 - PO, G)]);
      if (i === k - 2) p.pol('macizo', [enPano(s1, 0), enPano(s1 + PO, 0), enPano(s1 + PO, G), enPano(s1, G)]);
      fin = [enPano(s1, 0), enPano(s1, G)];
    })(q[i], q[i + 1], a[i], a[i + 1]);
  }
  /* módulos a no más de tope" */
  function cada(tope) { return function (W) { return Math.max(1, Math.ceil(W / tope - 0.05)); }; }
  /* una hoja, o dos desde ese ancho */
  function dosDesde(v) { return function (W) { return W >= v ? 2 : 1; }; }

  /* ------------------------------------------------------------------ modelos */
  var MODELOS = [], DIB = {}, GRUPOS = [], G = null;
  function grupo(k, es, en) { G = k; GRUPOS.push({ k: k, es: es, en: en }); }
  /* x: { op: opciones (la primera de cada lista es la de fábrica), lado, bisagra: true | false | función(o), fuera: 1 | -1 | 0, ext: pared de block, t: su pared normal,
     fab: es el de siempre, hoy: lo que manda cuando no trae `mod`, auto: cuántas hojas lleva ese ancho cuando n es 0 } */
  function def(k, type, es, en, uso, w, anchos, x, f) {
    MODELOS.push({ k: k, type: type, grupo: G, es: es, en: en, uso: uso, w: w, anchos: anchos, op: x.op || {}, lado: x.lado || false, bisagra: x.bisagra || false,
      fuera: x.fuera || 0, ext: !!x.ext, t: x.t || (x.ext ? 8 : 4.5), fabrica: !!x.fab, hoy: x.hoy || {}, auto: x.auto || null, var: x.vr || [] });
    DIB[k] = f;
  }
  var ANG = [90, 45, 0];

  grupo('una', 'Puertas de una hoja', 'Single doors');
  def('sen', 'door', 'Puerta interior', 'INTERIOR DOOR', 'cuartos, baños, clóset', 36, [18, 24, 28, 30, 32, 36], { fab: 1, lado: true, bisagra: true, op: { ang: ANG } }, function (p, W, t, o) {
    var J = chico(0.75, W, 0.05), E = chico(1.375, W, 0.08), D = fondoMarco(t, 4.5625), q = topeDe(t, E, D);
    if (2 * t > D + 2) p.lin('bajo', 0, -t, W, -t);                 /* en block: el filo de la losa por el otro lado */
    jambas(p, W, J, t - D, t, chico(0.5, W, 0.03), q[0], q[1]); giro(p, J, t, W - 2 * J, E, 1, o.ang);
  });
  /* entrada de una o dos hojas lisas, con 0, 1 o 2 vidrios fijos: la hoja no pasa de 36" y el vidrio se queda con el resto */
  function entrada(p, W, t, o, hs) {
    var k = o.vf, J = chico(k ? 1.25 : 0.75, W, k ? 0.03 : 0.05), E = chico(1.75, W, hs === 2 ? 0.05 : 0.09), D = fondoMarco(t, 4.5625), li = W - (2 + k) * J, h = k ? Math.min(36 * hs, li - k * Math.min(12, li * 0.19)) : li, s = k ? (li - h) / k : 0, x = k === 2 ? 2 * J + s : J, y = t - E;
    umbral(p, W, t, J, D, o.af);
    function fijo(a) { p.rec('hoja', a, y, a + s, t); var m = Math.min(1.75, s * 0.2); if (p.cabe(E / 2)) p.lin('vidrio', a + m, t - E / 2, a + s - m, t - E / 2); p.rec('hoja', a, y, a + m, t); p.rec('hoja', a + s - m, y, a + s, t); }
    if (k === 2) fijo(J); if (k) fijo(W - J - s);
    if (k) { jambas(p, W, J, t - D, t); if (k === 2) p.rec('marco', J + s, t - D, x, t); p.rec('marco', x + h, t - D, x + h + J, t); } else jambas(p, W, J, t - D, t, chico(0.6, W, 0.03), t - D, t - E);
    giro(p, x, t, h / hs, E, 1, o.ang); if (hs === 2) giro(p, x + h, t, h / hs, E, -1, o.ang);
  }
  def('ent', 'door', 'Entrada exterior', 'EXTERIOR ENTRY DOOR', 'frente, garaje, lavandería', 36, [32, 36, 42], { ext: 1, lado: true, bisagra: true, fuera: -1, op: { ang: ANG, af: [0, 1] } }, function (p, W, t, o) {
    o.vf = 0; entrada(p, W, t, o, 1);
  });
  def('lat', 'door', 'Entrada con vidrios fijos', 'ENTRY W/ SIDELITES', 'puerta principal', 64.5, [52, 64.5, 72], { ext: 1, lado: true, bisagra: true, fuera: -1, op: { vf: [2, 1], ang: ANG, af: [0, 1] } }, function (p, W, t, o) {
    entrada(p, W, t, o, 1);
  });
  def('met', 'door', 'Puerta y marco de metal', 'HOLLOW METAL DOOR & FRAME', 'comercio, cuarto eléctrico', 36, [36, 42, 48], { lado: true, bisagra: true, op: { ang: ANG } }, function (p, W, t, o) {
    var m = marcoMetal(p, W, t, o); if (m.m) p.lin('bajo', 0, -t, W, -t); giro(p, 0, m.d, W, chico(1.75, W, 0.09), 1, o.ang);
  });
  def('vid', 'door', 'Puerta de vidrio y aluminio', 'ALUM. & GLASS STOREFRONT DOOR', 'tienda, oficina, patio', 36, [36, 42], { ext: 1, lado: true, bisagra: true, fuera: -1, op: { ang: ANG } }, function (p, W, t, o) {
    var F = chico(1.75, W, 0.07), D = fondoMarco(t, 4.5);
    p.lin('bajo', F, t - D, W - F, t - D); p.lin('bajo', F, t, W - F, t); if (2 * t > D + 2) p.lin('bajo', 0, -t, W, -t);
    p.rec('macizo', 0, t - D, F, t); p.rec('macizo', W - F, t - D, W, t); giro(p, F, t, W - 2 * F, chico(1.75, W, 0.09), 1, o.ang, 'a', 3.5);
  });
  def('piv', 'door', 'Puerta pivote', 'PIVOT DOOR', 'entrada moderna', 48, [42, 48, 60], { ext: 1, lado: true, bisagra: true, fuera: -1, op: { ang: ANG } }, function (p, W, t, o) {
    var J = chico(1.25, W, 0.05), D = 2 * t > 8.5 ? 6.5 : 2 * t, d = D / 2, L = W - 2 * J, q = Math.max(Math.min(4, L * 0.25), L / 6), x = J + q, E = chico(2.25, W, 0.09), f = enHoja(x, 0, 1, o.ang);
    p.lin('bajo', J, -d, W - J, -d); p.lin('bajo', J, d, W - J, d); if (2 * t > D + 2) { p.lin('bajo', 0, -t, W, -t); p.lin('bajo', 0, t, W, t); }
    jambas(p, W, J, -d, d);
    if (o.ang) { p.arc('arco', x, 0, L - q, 0, o.ang); p.arc('arco', x, 0, q, 180, 180 + o.ang); }
    tramo(p, 'hoja', f, -q, -E / 2, L - q, E / 2); p.cir('macizo', x, 0, Math.min(0.62, E * 0.3));
  });
  def('hol', 'door', 'Puerta holandesa', 'DUTCH DOOR', 'cuarto de niños, recepción', 32, [30, 32, 36], { lado: true, bisagra: true, op: { ang: [90, 45] } }, function (p, W, t, o) {
    var J = chico(0.75, W, 0.05), E = chico(1.375, W, 0.08), D = fondoMarco(t, 4.5625), L = W - 2 * J;
    if (2 * t > D + 2) p.lin('bajo', 0, -t, W, -t);
    jambas(p, W, J, t - D, t); p.rec('bajo', J, t - E, W - J, t); giro(p, J, t, L, E, 1, o.ang);      /* la de abajo, cerrada: queda bajo el corte */
  });

  /* mampara de ducha: vidrio de 1/2" sin marco, con su bisagra de pinza y el murete (curb) de piso */
  def('duc', 'door', 'Puerta de ducha', 'FRAMELESS SHOWER DOOR', 'ducha', 28, [24, 28, 30, 36], { lado: true, bisagra: true, op: { ang: ANG } }, function (p, W, t, o) {
    var E = chico(0.5, W, 0.05), a = chico(0.4, W, 0.02), f = enHoja(a, E / 2, 1, o.ang), L = W - 2 * a;
    p.lin('bajo', 0, -t, W, -t); p.lin('bajo', 0, t, W, t);
    if (o.ang) p.arc('arco', a, E / 2, L, 0, o.ang);
    tramo(p, 'macizo', f, 0, 0, L, E); p.rec('macizo', 0, -Math.min(1.1, t * 0.4), chico(1.1, W, 0.06), Math.min(1.1, t * 0.4));
  });
  /* la del lanai: marco de aluminio de 1x2 y, en la hoja, la malla rayada con su travesaño */
  def('mos', 'door', 'Puerta de malla', 'SCREEN DOOR', 'lanai, terraza', 36, [32, 36], { t: 2, lado: true, bisagra: true, op: { ang: ANG } }, function (p, W, t, o) {
    var F = chico(1, W, 0.05), D = Math.min(2 * t, 2), E = chico(1, W, 0.06), L = W - 2 * F, f = enHoja(F, t, 1, o.ang), st = Math.min(2, L * 0.12);
    if (2 * t > D + 2) p.lin('bajo', 0, -t, W, -t);
    p.rec('macizo', 0, t - D, F, t); p.rec('macizo', W - F, t - D, W, t); p.lin('bajo', F, t - D, W - F, t - D);
    if (o.ang) { p.lin('bajo', F, t, W - F, t); p.arc('arco', F, t, L, 0, o.ang); }
    raya(p, 'oculto', f, st, E / 2, L - st, E / 2);
    [0, (L - st) / 2, L - st].forEach(function (u) { tramo(p, 'macizo', f, u, 0, u + st, E); });
  });

  grupo('dos', 'Dobles, de vaivén y giratoria', 'Pairs, double-acting and revolving');
  def('dob', 'double', 'Puerta doble', 'DOUBLE DOOR', 'sala, cuarto principal, clóset', 60, [48, 60, 64, 72], { fab: 1, lado: true, op: { ang: ANG } }, function (p, W, t, o) {
    var J = chico(0.75, W, 0.05), E = chico(1.375, W, 0.05), D = fondoMarco(t, 4.5625), q = topeDe(t, E, D), L = W / 2 - J;
    if (2 * t > D + 2) p.lin('bajo', 0, -t, W, -t);
    jambas(p, W, J, t - D, t, chico(0.5, W, 0.03), q[0], q[1]); giro(p, J, t, L, E, 1, o.ang); giro(p, W - J, t, L, E, -1, o.ang);
  });
  def('den', 'double', 'Entrada doble', 'DOUBLE ENTRY DOOR', 'frente de la casa', 72, [60, 64, 72, 96], { ext: 1, lado: true, bisagra: function (o) { return o.vf === 1; }, fuera: -1, op: { vf: [0, 2, 1], ang: ANG, af: [0, 1] },
    vr: [{ vf: 2, w: 96, es: 'Entrada doble con vidrios fijos', en: 'DOUBLE ENTRY W/ SIDELITES' }] }, function (p, W, t, o) {
    entrada(p, W, t, o, 2);
  });
  def('fra', 'double', 'Puertas francesas', 'FRENCH DOORS', 'patio, terraza, estudio', 72, [60, 64, 72, 96], { ext: 1, lado: true, fuera: -1, op: { ang: ANG, af: [0, 1] } }, function (p, W, t, o) {
    var J = chico(0.75, W, 0.05), E = chico(1.75, W, 0.05), D = fondoMarco(t, 4.5625), L = W / 2 - J;
    umbral(p, W, t, J, D, o.af); jambas(p, W, J, t - D, t, chico(0.6, W, 0.03), t - D, t - E); giro(p, J, t, L, E, 1, o.ang, 'm', 4.5); giro(p, W - J, t, L, E, -1, o.ang, 'm', 4.5);
  });
  def('des', 'double', 'Puerta y media', 'UNEQUAL PAIR', 'hospital, bodega, mudanza', 48, [48, 54, 60], { lado: true, bisagra: true, op: { ang: ANG } }, function (p, W, t, o) {
    var m = marcoMetal(p, W, t, o), h = Math.max(W * 0.6, Math.min(36, W * 0.7)), E = chico(1.75, W, 0.06);      /* siempre desiguales */
    if (m.m) p.lin('bajo', 0, -t, W, -t);
    giro(p, 0, m.d, h, E, 1, o.ang); giro(p, W, m.d, W - h, E, -1, o.ang);
  });
  /* cada hoja en el eje de la pared y para su lado: cerradas quedan parejas y los dos arcos se encuentran en el centro del vano */
  def('egr', 'double', 'Doble salida', 'DOUBLE EGRESS PAIR', 'pasillo de hospital', 72, [72, 96], { lado: true, op: { ang: ANG } }, function (p, W, t, o) {
    var h = Math.min(2 * t + 1, HM) / 2, E = chico(1.75, W, 0.05), e = E / 2, x = e + 0.1, i, L = W / 2 - 0.1;
    [0, 1].forEach(function (l) { var X = deLado(l, W); p.rec('macizo', X(pisaMarco(l, o)), -h, X(0), h); });
    for (i = 0; i < 2; i++) {                                       /* la otra es la misma, girada media vuelta */
      var q = new Pluma(p.e); if (o.ang) q.arc('arco', x, 0, L - e, 0, o.ang); tramo(q, 'hoja', enHoja(x, 0, 1, o.ang), -e, -e, L - e, e);
      q.s.forEach(function (z) { p.pon(z.c, i ? mueve(z.s, [-1, 0, 0, -1, W, 0]) : z.s); });
    }
  });
  /* hoja de vaivén: pivote en el eje; la hoja a un lado, y al otro, oculta, donde también abre */
  function vaiven(p, x, L, E, d, a) {
    var f = enHoja(x, 0, d, a), g = enHoja(x, 0, d, -a), e = E / 2;
    if (!a) { tramo(p, 'hoja', f, -e, -e, L - e, e); return; }
    p.arc('arco', x, 0, L - e, d > 0 ? -a : 180 + a, d > 0 ? a : 180 - a);
    p.pol('oculto', [g(e, -e), g(L - e, -e), g(L - e, e), g(e, e)], true); tramo(p, 'hoja', f, -e, -e, L - e, e);
  }
  def('vai', 'door', 'Puerta de vaivén', 'DOUBLE-ACTING DOOR', 'cocina de restaurante', 36, [30, 36, 42], { lado: true, bisagra: true, op: { ang: ANG } }, function (p, W, t, o) {
    var J = chico(0.75, W, 0.05), E = chico(1.75, W, 0.09), D = fondoMarco(t, 4.5625); jambas(p, W, J, -D / 2, D / 2); vaiven(p, J + E / 2 + 0.1, W - 2 * J - 0.2, E, 1, o.ang);
  });
  def('vdo', 'double', 'Par de vaivén', 'DOUBLE-ACTING PAIR', 'restaurante, hospital', 72, [60, 64, 72], { lado: true, op: { ang: ANG } }, function (p, W, t, o) {
    var J = chico(0.75, W, 0.05), E = chico(1.75, W, 0.05), D = fondoMarco(t, 4.5625), x = J + E / 2 + 0.1, L = W / 2 - J - 0.25;
    jambas(p, W, J, -D / 2, D / 2); vaiven(p, x, L, E, 1, o.ang); vaiven(p, W - x, L, E, -1, o.ang);
  });
  def('gir', 'double', 'Puerta giratoria', 'REVOLVING DOOR', 'hotel, torre, banco', 84, [78, 84, 96], { ext: 1, op: { n: [4, 3] } }, function (p, W, t, o) {
    var c = W / 2, R = W / 2, g = chico(2, W, 0.03), E = chico(1.75, W, 0.03), L = R - g - 0.4, i, k = o.n;
    p.arc('arco', c, 0, R - g / 2, 45, 135); p.arc('arco', c, 0, R - g / 2, 225, 315);
    p.aro('marco', c, 0, R, R - g, -45, 45); p.aro('marco', c, 0, R, R - g, 135, 225);
    for (i = 0; i < k; i++) tramo(p, 'hoja', enHoja(c, 0, 1, i * 360 / k + (k === 3 ? 90 : 45)), 0, -E / 2, L, E / 2);
    p.cir('marco', c, 0, chico(2.6, W, 0.04)); p.cir('macizo', c, 0, chico(1, W, 0.015));
  });

  grupo('clo', 'Clóset, bolsillo y granero', 'Closet, pocket and barn doors');
  def('ple', 'bifold', 'Plegable de clóset', 'BIFOLD DOORS', 'clóset, despensa, lavandería', 48, [24, 30, 36, 48, 60, 72], { fab: 1, lado: true, bisagra: function (o) { return o.n === 2; }, hoy: { bisagra: false }, auto: function (W) { return W > 40 ? 4 : 2; }, op: { n: [0, 2, 4] } }, function (p, W, t, o) {
    var J = chico(0.75, W, 0.05), E = chico(1.375, W, 0.05), D = fondoMarco(t, 4.5625), k = o.n, L = (W - 2 * J - 0.5) / k, tope = Math.min(9, L * 0.8 + E), a = 60, h, c, i;
    for (i = 0; i < 40; i++) { h = L * Math.sin(a * RAD) + E * Math.cos(a * RAD); if (h > tope) a -= 1.5; }      /* el pico, con su grueso, no pasa de 9" del eje (Edgar, 30/08) */
    c = L * Math.cos(a * RAD); h = L * Math.sin(a * RAD);
    jambas(p, W, J, -D / 2, D / 2); p.lin('oculto', J, 0, W - J, 0);
    function par(x, d) {                                            /* el pivote junto a la jamba, la bisagra en el pico, el guía en el riel */
      var s = Math.sin(a * RAD) * E, g = Math.cos(a * RAD) * E;
      p.pol('hoja', [[x, 0], [x + d * c, h], [x + d * (c - s), h + g], [x - d * s, g]]);
      p.pol('hoja', [[x + d * c, h], [x + d * 2 * c, 0], [x + d * (2 * c + s), g], [x + d * (c + s), h + g]]);
    }
    par(J + 0.1 + Math.sin(a * RAD) * E, 1); if (k === 4) par(W - J - 0.1 - Math.sin(a * RAD) * E, -1);
  });
  def('clo', 'bypass', 'Corrediza de clóset', 'BYPASS CLOSET DOORS', 'clóset, también de espejo', 60, [48, 60, 72, 96], { fab: 1, lado: true, hoy: { lado: false, n: 2 }, auto: function (W) { return W >= 96 ? 3 : 2; }, op: { n: [0, 2, 3], fle: [0, 1] } }, function (p, W, t, o) {
    var J = chico(0.75, W, 0.05), D = fondoMarco(t, 4.5625), k = o.n, z = 1.5, L = (W - 2 * J + (k - 1) * z) / k, E = Math.min(1.375, D * 0.36), y = E / 2 + Math.min(0.2, D * 0.05), i;
    jambas(p, W, J, -D / 2, D / 2);
    for (i = 0; i < k; i++) corre(p, J + i * (L - z), i % 2 ? -y : y, L, E, 0);
    if (o.fle) flecha(p, J + L * 0.3, t + 4, L * 0.4);
  });
  /* de doble cara, como se fabrica: las dos lonas se pliegan al revés una de la otra. En zigzag de una sola raya parecería una resistencia */
  def('aco', 'bifold', 'Puerta de acordeón', 'ACCORDION DOOR', 'división, lavandería', 72, [36, 48, 60, 72, 96], { bisagra: true }, function (p, W, t) {
    var J = chico(0.75, W, 0.05), D = fondoMarco(t, 4.5625), b = Math.min(1.5, D * 0.34), k = Math.max(2, Math.round(W * 0.42 / 5)), u = W * 0.42 / k, m = chico(1.25, W, 0.04), x = J + k * u, i, a = [], z = [];
    jambas(p, W, J, -D / 2, D / 2);
    for (i = 0; i <= 2 * k; i++) { a.push([J + i * u / 2, i % 2 ? b : 0]); z.push([J + i * u / 2, i % 2 ? -b : 0]); }
    p.pol('vidrio', a, true); p.pol('vidrio', z, true); p.rec('macizo', x, -b, x + m, b); p.lin('oculto', x + m, 0, W - J, 0);
  });
  def('bol', 'pocket', 'Puerta de bolsillo', 'POCKET DOOR', 'baño, clóset, despensa', 32, [24, 28, 30, 32, 36, 60], { fab: 1, bisagra: function (o) { return o.n !== 2; }, hoy: { n: 1 }, auto: dosDesde(48), op: { n: [0, 1, 2], ab: [50, 0, 100], fle: [0, 1] }, vr: [{ n: 2, w: 60, es: 'Doble de bolsillo', en: 'DOUBLE POCKET' }] }, function (p, W, t, o) {
    var J = chico(0.75, W, 0.04), E = Math.min(chico(1.375, W, 0.08), t * 0.6), c = Math.min(E / 2 + 0.45, t * 0.62, Math.max(E / 2 + 0.1, t - p.g)), k = o.n, L = k === 2 ? W / 2 : W - J, lib, jm = p.cabe(J) ? 'marco' : 'macizo';
    function lado(l) {
      var X = deLado(l, W), hay = l ? o.der : o.izq;
      lib = -Math.min(L + 0.75, hay); p.falta = Math.max(p.falta, L + 0.75 - hay);
      if (lib < -1) { p.rec('fondo', X(lib), -c, X(J), c); p.pol('oculto', [[X(0), -c], [X(lib), -c], [X(lib), c], [X(0), c]], true); }      /* un solo rayado: el bolsillo entero, donde no va una caja */
      p.rec(jm, X(0), c, X(J), t); p.rec(jm, X(0), -t, X(J), -c);
      var q = new Pluma(p.e); corre(q, Math.max(lib + 0.2, -(L - 1) * o.ab / 100), 0, L, E, 0, 0, k === 2 ? W / 2 : W - J);
      q.s.forEach(function (z) { p.pon(z.c, l ? mueve(z.s, [-1, 0, 0, 1, W, 0]) : z.s); });
      if (o.fle) flecha(p, X(L * 0.75), t + 4, (l ? 1 : -1) * L * 0.5);
    }
    lado(0); if (k === 2) lado(1); else jambas(p, W, J, -t, t, 0, 0, 0, 1);
  });
  /* la hoja cuelga por fuera de la pared; el riel va atornillado arriba, entre la pared y la hoja: fino, rayado y con sus topes. De largo, todo lo que corre */
  def('gra', 'pocket', 'Puerta de granero', 'SLIDING BARN DOOR', 'baño principal, oficina', 36, [32, 36, 42, 72], { lado: true, bisagra: function (o) { return o.n !== 2; }, auto: dosDesde(54), op: { n: [0, 1, 2], ab: [50, 0, 100], fle: [0, 1] }, vr: [{ n: 2, w: 72, es: 'Granero doble', en: 'DOUBLE BARN' }] }, function (p, W, t, o) {
    var J = chico(0.75, W, 0.05), k = o.n, z = W > 54 ? 2 : 1, h = W / k, E = chico(1.75, W, 0.08), y = t + Math.max(1, Math.min(p.g, 1.35)), i;
    jambas(p, W, J, -t, t);
    for (i = 0; i < k; i++) (function (l) {
      var X = deLado(l, W), hay = l ? o.der : o.izq, zl = Math.min(z, hay), zr = k === 2 ? 0 : Math.min(z, l ? o.izq : o.der), L = h + zl + zr, lib = -Math.max(zl, Math.min(L, hay)), x = -zl + (lib + zl) * o.ab / 100, r0 = Math.max(lib - 1, -hay), r1 = k === 2 ? W / 2 : W + zr;
      p.falta = Math.max(p.falta, L - hay);
      p.lin('oculto', X(r0), y + E / 2, X(r1), y + E / 2); p.lin('bajo', X(r0), y + E * 0.1, X(r0), y + E * 0.9); if (k === 1) p.lin('bajo', X(r1), y + E * 0.1, X(r1), y + E * 0.9);
      p.rec('hoja', X(x), y, X(x + L), y + E);
      if (o.fle) flecha(p, X(L * 0.75), y + E + 5, (l ? 1 : -1) * L * 0.5);
    })(i);
  });

  grupo('cor', 'Corrediza y muros de vidrio', 'Sliding and folding glass');
  /* marco de corrediza de k vías. En pared donde no sobra nada el marco es la pared y su raya es la cara */
  function marcoCorre(p, W, t, k, F) {
    var D = Math.min(2 * t, k * 1.75 + (k + 1) * p.g), m; if (2 * t - D < 2 * p.g) D = 2 * t;
    m = vias(p, D, k, 1.75);
    if (m.raya) { p.lin('bajo', F, -D / 2, W - F, -D / 2); p.lin('bajo', F, D / 2, W - F, D / 2); }
    if (2 * t > D) { p.lin('bajo', 0, -t, W, -t); p.lin('bajo', 0, t, W, t); }
    jambas(p, W, F, -D / 2, D / 2);
    return m;
  }
  var SGD = 2.4;
  def('cor', 'slider', 'Corrediza de vidrio', 'SLIDING GLASS DOOR', 'patio, terraza, balcón', 72, [60, 72, 96, 108, 120, 144], { fab: 1, ext: 1, lado: true, bisagra: true, fuera: -1, hoy: { lado: false, bisagra: false }, auto: function (W) { return W >= 108 ? 3 : 2; }, op: { n: [0, 2, 3, 4], ab: [0, 50, 100], fle: [0, 1] },
    vr: [{ n: 3, w: 120, es: 'Corrediza de 3 vías', en: '3-TRACK SLIDER' }] }, function (p, W, t, o) {
    var k = o.n, F = chico(1.5, W, 0.04), m = marcoCorre(p, W, t, k, F), st = chico(SGD, W, 0.04), L = (W - 2 * F + (k - 1) * st) / k, u = L - st, i, x, f = o.ab / 100;
    /* dos hojas: la primera corre por dentro (+y) y tapa la fija. Tres o más: en escalera, y la fija es la de afuera */
    if (k === 2) { corre(p, F + u, m.y(0), L, m.E, st); corre(p, F + u * f, m.y(1), L, m.E, st); }
    else for (i = 0; i < k; i++) { x = i * u * (1 - f); corre(p, F + x, m.y(i), L, m.E, st); }
    if (o.fle) flecha(p, k === 2 ? F + L * 0.3 : W - F - L * 0.3, t + 4, (k === 2 ? 1 : -1) * L * 0.4);
  });
  def('cen', 'slider', 'Corrediza que abre al centro', 'SLIDING GLASS DOOR, OXXO', 'terraza grande', 144, [96, 120, 144, 192], { ext: 1, lado: true, bisagra: function (o) { return o.n === 3; }, fuera: -1, op: { n: [4, 3], ab: [0, 50, 100], fle: [0, 1] },
    vr: [{ n: 3, w: 108, es: 'Corrediza, corre la del medio', en: 'SLIDING GLASS DOOR, OXO' }] }, function (p, W, t, o) {
    var k = o.n, F = chico(1.5, W, 0.04), m = marcoCorre(p, W, t, 2, F), st = chico(SGD, W, 0.03), L = (W - 2 * F + 2 * st) / k, u = (L - st) * o.ab / 100;
    corre(p, F, m.y(0), L, m.E, st); corre(p, W - F - L, m.y(0), L, m.E, st);
    corre(p, F + L - st - u, m.y(1), L, m.E, st); if (k === 4) corre(p, W / 2 + u, m.y(1), L, m.E, st);
    if (o.fle) { flecha(p, W / 2 - (k === 4 ? L * 0.2 : -L * 0.2), t + 4, -L * 0.4); if (k === 4) flecha(p, W / 2 + L * 0.2, t + 4, L * 0.4); }
  });
  def('emb', 'slider', 'Corrediza que se mete en la pared', 'POCKETING MULTI-SLIDE', 'terraza moderna', 108, [108, 144, 192], { ext: 1, lado: true, bisagra: true, fuera: -1, op: { n: [3, 2, 4], ab: [50, 0, 100], fle: [0, 1] } }, function (p, W, t, o) {
    var k = o.n, F = chico(1.5, W, 0.04), D = Math.min(2 * t - 2 * Math.min(t * 0.4, Math.max(1, p.g)), k * 1.75 + (k - 1) * Math.max(p.g, 0.7)), d = D / 2, m = vias(p, D, k, 1.75, true), st = chico(SGD, W, 0.04), L = (W - F + (k - 1) * st) / k, lib = -Math.min(L + 1.5, o.izq), i, x;
    p.falta = Math.max(0, L + 1.5 - o.izq);
    if (lib < -1) { p.rec('fondo', lib, -d, 0.4, d); p.pol('oculto', [[0, -d], [lib, -d], [lib, d], [0, d]], true); }
    p.lin('bajo', 0, -t, W, -t); p.lin('bajo', 0, t, W, t); jambas(p, W, F, -d, d, 0, 0, 0, 1);
    for (i = 0; i < k; i++) { x = i * (L - st); x = Math.max(lib + 0.5, x - (x + L - 1.2) * o.ab / 100); corre(p, x, m.y(i), L, m.E, st, 0); }
    if (o.fle) flecha(p, W * 0.6, t + 4, -L * 0.5);
  });
  def('nan', 'slider', 'Muro plegable de vidrio', 'FOLDING GLASS WALL', 'terraza, restaurante', 144, [96, 144, 192], { ext: 1, lado: true, bisagra: true, fuera: -1, auto: cada(39), op: { n: [0, 3, 4, 5, 6, 8], ab: [100, 0] } }, function (p, W, t, o) {
    var F = chico(2, W, 0.04), D = Math.min(2 * t, 4.8), d = D / 2, k = o.n, L = (W - 2 * F) / k, E = Math.min(2.375, D * 0.5, L * 0.12), st = Math.min(2.2, L * 0.16), i, x = F + 0.6, y = Math.max(-E / 2, p.g - d), m = vias(p, D, 1, E);
    if (m.raya) { p.lin('bajo', F, -d, W - F, -d); p.lin('bajo', F, d, W - F, d); } if (2 * t > D) { p.lin('bajo', 0, -t, W, -t); p.lin('bajo', 0, t, W, t); }
    p.rec('macizo', 0, -d, F, d); p.rec('macizo', W - F, -d, W, d);
    if (!o.ab) { for (i = 0; i < k; i++) corre(p, F + i * L, 0, L, m.E, 2.2); return; }
    p.lin('oculto', F, 0, W - F, 0);
    p.rec('hoja', x, y, x + k * E, y + L - 0.4);                      /* recogidas junto a la bisagra: se ve cuánto estorban. Un paquete, con su raya entre hoja y hoja */
    for (i = 1; i < k; i++) if (p.cabe(E)) p.lin('vidrio', x + i * E, y, x + i * E, y + L - 0.4);
    if (p.cabe(st)) { p.lin('vidrio', x, y + st, x + k * E, y + st); p.lin('vidrio', x, y + L - 0.4 - st, x + k * E, y + L - 0.4 - st); }
  });
  def('aut', 'slider', 'Puerta automática', 'AUTOMATIC SLIDING ENTRANCE', 'tienda, clínica (lleva circuito)', 144, [120, 144, 168, 192], { ext: 1, lado: true, fuera: -1, op: { ab: [50, 0, 100], fle: [0, 1] } }, function (p, W, t, o) {
    var F = chico(1.75, W, 0.03), D = Math.min(2 * t, 4.5), d = D / 2, y0 = 2 * t > D + 1 ? t - D : -d, st = chico(2.1, W, 0.03), L = (W - 2 * F + st) / 4 + st / 4, u = (L - st) * o.ab / 100, m = vias(p, D, 2, 1.75), E = m.E, a = y0 + d + m.y(0), b = y0 + d + m.y(1);
    if (m.raya) { p.lin('bajo', F, y0, W - F, y0); p.lin('bajo', F, y0 + D, W - F, y0 + D); } if (y0 > -t + 1) p.lin('bajo', 0, -t, W, -t);
    p.pol('oculto', [[0, y0 + D], [0, y0 + D + 3.7], [W, y0 + D + 3.7], [W, y0 + D]], true);                       /* el cajón del operador */
    p.rec('macizo', 0, y0, F, y0 + D); p.rec('macizo', W - F, y0, W, y0 + D);
    corre(p, F, a, L, E, st); corre(p, W - F - L, a, L, E, st); corre(p, W / 2 - L - u, b, L, E, st); corre(p, W / 2 + u, b, L, E, st);
    if (o.fle) { flecha(p, W / 2 - L * 0.2, t + 8, -L * 0.5); flecha(p, W / 2 + L * 0.2, t + 8, L * 0.5); }
  });

  grupo('gar', 'Garaje y portones', 'Garage and overhead doors');
  /* seccional: la hoja va EN la pared, a ras de la cara de adentro (Edgar: «el panel de garaje va EN la pared»), con sus rieles y, rayado, el eje de resortes */
  function seccional(p, W, t, o, como) {
    var E = Math.min(2, t * 0.8), k = Math.max(2, Math.round(W / 27)), i, y = t + 7, r = chico(1.7, W, 0.03), z = t + 102, a = -Math.min(r, o.izq) + Math.min(0.2, o.izq), b = W + Math.min(r, o.der) - Math.min(0.2, o.der);
    p.lin('bajo', 0, -t, W, -t);
    if (o.riel) {                                                   /* abierta: donde no va una luz, y el motor con su riel */
      p.pol('oculto', [[a, t + 3], [a, z], [b, z], [b, t + 3]], true); p.lin('oculto', a, y, b, y); p.lin('oculto', W / 2, y, W / 2, t + 112);
      p.rec('oculto', W / 2 - Math.min(5, W * 0.1), t + 112, W / 2 + Math.min(5, W * 0.1), t + 126);
    } else p.pol('oculto', [[a, t + 3], [a, y], [b, y], [b, t + 3]], true);      /* los rieles y el eje, de una sola raya: la esquina cierra */
    p.rec('hoja', 0, t - E, W, t);
    if (como) { if (p.cabe(E / 2)) p.lin('vidrio', 0, t - E / 2, W, t - E / 2); for (i = 0; i <= k; i++) p.rec('macizo', i * (W - r * 1.4) / k, t - E, i * (W - r * 1.4) / k + r * 1.4, t); }
    [0, 1].forEach(function (l) { var X = deLado(l, W), q = Math.min(r, l ? o.der : o.izq); if (q > 0.7) p.pol('macizo', [[X(-q), t], [X(-0.2), t], [X(-0.2), t + 0.45], [X(-q + 0.45), t + 0.45], [X(-q + 0.45), t + 3], [X(-q), t + 3]]); });
  }
  def('sec', 'garage', 'Garaje seccional', 'SECTIONAL OVERHEAD DOOR', 'casa, carrito de golf', 192, [72, 96, 108, 120, 192, 216], { fab: 1, ext: 1, lado: true, fuera: -1, op: { riel: [0, 1] }, vr: [{ riel: 1, w: 108, es: 'Garaje abierto, con motor', en: 'SHOWN OPEN W/ OPENER' }] }, function (p, W, t, o) { seccional(p, W, t, o, 0); });
  def('gvi', 'garage', 'Garaje de aluminio y vidrio', 'FULL-VIEW GLASS GARAGE DOOR', 'casa moderna, restaurante', 192, [96, 108, 120, 192, 216], { ext: 1, lado: true, fuera: -1, op: { riel: [0, 1] } }, function (p, W, t, o) { seccional(p, W, t, o, 1); });
  /* la cortina es una sola lama a la altura del corte: una barra lisa de guía a guía. Arriba, rayado, su rollo */
  def('enr', 'garage', 'Cortina enrollable', 'OVERHEAD COILING DOOR', 'bodega, comercio', 120, [96, 120, 144], { ext: 1, lado: true, fuera: -1 }, function (p, W, t, o) {
    var g = chico(3.5, W, 0.05), y = t + 0.4, a = -Math.min(g, o.izq), b = W + Math.min(g, o.der);
    p.lin('bajo', 0, -t, W, -t); p.lin('bajo', 0, t, W, t);
    p.pol('oculto', [[a, y], [a, t + 14], [b, t + 14], [b, y]], true); corre(p, 0.4, t + 2.05, W - 0.8, 1.1, 0);
    [0, 1].forEach(function (l) { var X = deLado(l, W), c = l ? W - b : a; p.pol('macizo', [[X(c), t], [X(0.5), t], [X(0.5), t + 3.8], [X(0), t + 3.8], [X(0), y], [X(c), y]]); });
  });

  grupo('hue', 'Huecos', 'Openings');
  def('hue', 'opening', 'Hueco sin puerta', 'CASED OPENING', 'paso, arco', 48, [36, 48, 60, 72, 96], { fab: 1 }, function (p, W, t) {
    var J = chico(0.75, W, 0.05); p.lin('oculto', J, -t, W - J, -t); p.lin('oculto', J, t, W - J, t); jambas(p, W, J, -t, t);
  });
  /* el mostrador pisa la media pared, con vuelo por los dos lados; el dintel, como en el hueco */
  def('pas', 'opening', 'Pasaplatos con mostrador', 'PASS-THROUGH COUNTER', 'cocina, recepción', 60, [36, 48, 60, 72], { lado: true }, function (p, W, t, o) {
    var J = chico(0.75, W, 0.05), a = -Math.min(2, o.izq), b = W + Math.min(2, o.der);
    p.pol('bajo', [[0, t], [a, t], [a, t + 12], [b, t + 12], [b, t], [W, t], [W, -t], [b, -t], [b, -t - 1.5], [a, -t - 1.5], [a, -t], [0, -t]]);
    p.lin('oculto', J, -t, W - J, -t); p.lin('oculto', J, t, W - J, t); jambas(p, W, J, -t, t);
  });

  /* ---- ventanas: el lado de swing es AFUERA ---- */
  var ANT = [1, 0];
  function siAnt(o) { return !!o.ant; }
  grupo('gui', 'Guillotinas, corredizas y celosías', 'Hung, sliding and jalousie');
  def('gui', 'window', 'Guillotina', 'SINGLE / DOUBLE HUNG', 'la de siempre en Florida', 36, [24, 30, 36, 48, 60, 72], { fab: 1, ext: 1, lado: siAnt, fuera: 1, hoy: { n: 1, ant: 0 }, auto: function (W) { return W >= 108 ? 3 : W >= 60 ? 2 : 1; }, op: { n: [0, 1, 2, 3], ant: ANT }, vr: [{ n: 2, w: 72, es: 'Guillotinas gemelas', en: 'TWIN HUNG' }] }, function (p, W, t, o) {
    var D = fondoVent(t, 3.25); antepecho(p, W, t, o); caras(p, W, t, D); ventana(p, W, t, D, repite(o.n, guillotina(p, D)), D / 2 - dosVias(D).g);
  });
  /* vías de la ventana corrediza */
  def('rod', 'window', 'Ventana corrediza', 'HORIZONTAL SLIDER, XO', 'cuartos, baño', 60, [36, 48, 60, 72, 96], { ext: 1, lado: true, bisagra: function (o) { return o.n !== 3; }, fuera: 1, op: { n: [2, 3], ant: ANT, fle: [0, 1] }, vr: [{ n: 3, w: 96, es: 'Corrediza de tres', en: 'HORIZONTAL SLIDER, XOX' }] }, function (p, W, t, o) {
    var D = fondoVent(t, 3.25), g = dosVias(D).g, e = dosVias(D).e;
    antepecho(p, W, t, o); caras(p, W, t, D);
    ventana(p, W, t, D, [{ a: 1, d: function (x0, x1) {
      var L = x1 - x0, z = Math.min(1.5, L * 0.04);
      if (!p.fino) (o.n === 3 ? [L / 4, L * 0.75] : [L / 2]).forEach(function (u) { p.rec('macizo', x0 + u - z / 2, -g, x0 + u + z / 2, g); });      /* chica: el encuentro de las dos, y ya */
      if (o.n === 3) { bastidor(p, x0 + L / 4 - z / 2, x1 - L / 4 + z / 2, g, e); bastidor(p, x0, x0 + L / 4 + z / 2, -g, e); bastidor(p, x1 - L / 4 - z / 2, x1, -g, e); }
      else { bastidor(p, x0 + L / 2 - z / 2, x1, g, e); bastidor(p, x0, x0 + L / 2 + z / 2, -g, e); }
    } }], D / 2 - g);
    if (o.fle) flecha(p, W * 0.16, -t - 4, W * 0.2);
  });
  def('tri', 'window', 'Fija con dos que abren', 'PICTURE W/ FLANKERS', 'sala', 96, [72, 96, 108], { ext: 1, lado: siAnt, fuera: 1, op: { ant: ANT } }, function (p, W, t, o) {
    var D = fondoVent(t, 3.25), g = guillotina(p, D); antepecho(p, W, t, o); caras(p, W, t, D);
    ventana(p, W, t, D, [{ a: 1, d: g }, { a: 2, d: function (a, b) { vidrios(p, a, b, 0, D); } }, { a: 1, d: g }], D / 2 - dosVias(D).g);
  });
  /* las paletas abiertas, inclinadas: es lo que la distingue de una fija, también a 1/8" */
  def('cel', 'window', 'Celosía', 'JALOUSIE', 'Florida vieja, porche', 36, [24, 30, 36, 48], { ext: 1, lado: siAnt, fuera: 1, op: { ant: ANT } }, function (p, W, t, o) {
    var F = chico(1.25, W, 0.06), h = Math.min(1.75, t * 0.75), k = Math.max(3, Math.round((W - 2 * F) / 3.6)), u = (W - 2 * F) / k, i;
    antepecho(p, W, t, o); caras(p, W, t, 2 * h); if (2 * t <= 2 * h + 2) { p.lin('bajo', F, -t, W - F, -t); p.lin('bajo', F, t, W - F, t); }
    p.lin('vidrio', F, -h, W - F, -h); p.lin('vidrio', F, h, W - F, h);
    for (i = 0; i < k; i++) p.lin('vidrio', F + (i + 0.2) * u, h, F + (i + 0.8) * u, -h);
    p.rec('macizo', 0, -h - 0.25, F, h + 0.25); p.rec('macizo', W - F, -h - 0.25, W, h + 0.25);
  });

  grupo('aba', 'Abatibles y de toldo', 'Casement and awning');
  def('aba', 'window', 'Ventana abatible', 'CASEMENT', 'cocina, casa de lujo', 30, [24, 28, 30, 36, 60], { ext: 1, lado: true, bisagra: function (o) { return o.n !== 2; }, fuera: 1, auto: dosDesde(48), op: { n: [0, 1, 2], ang: [45, 90, 0], ant: ANT }, vr: [{ n: 2, w: 60, es: 'Ventana abatible de dos hojas', en: 'CASEMENT PAIR' }] }, function (p, W, t, o) {
    var D = fondoVent(t, 2.75), d = D / 2, F = chico(FV, W, 0.06), L = (W - 2 * F) / o.n, E = chico(1.4, W, 0.06);
    antepecho(p, W, t, o); caras(p, W, t, D); p.lin('bajo', F, -d, W - F, -d); p.lin('bajo', F, d, W - F, d); jambas(p, W, F, -d, d);
    giro(p, F, d, L, E, 1, o.ang, 'a', 1.7); if (o.n === 2) giro(p, W - F, d, L, E, -1, o.ang, 'a', 1.7);
  });
  def('tol', 'window', 'Ventana de toldo', 'AWNING', 'baño, sobre la cocina', 36, [24, 30, 36, 48], { ext: 1, lado: true, fuera: 1, op: { ant: ANT } }, function (p, W, t, o) {
    var D = fondoVent(t, 2.75), d = D / 2, F = chico(FV, W, 0.06), y = Math.max(t + 7, d + 11);
    antepecho(p, W, t, o); caras(p, W, t, D); ventana(p, W, t, D, repite(1, function (a, b) { vidrios(p, a, b, 0, D); }), D * 0.34);
    p.pol('oculto', [[F, t], [F, y], [W - F, y], [W - F, t]], true); p.lin('oculto', F, y - 1.4, W - F, y - 1.4);
  });

  grupo('fij', 'Vidrio fijo', 'Fixed glass');
  def('fij', 'window', 'Ventana fija', 'FIXED / PICTURE', 'sala, escalera', 60, [24, 36, 48, 60, 72, 96], { ext: 1, lado: siAnt, fuera: 1, op: { n: [1, 2, 3], ant: ANT } }, function (p, W, t, o) {
    var D = fondoVent(t, 2.75); antepecho(p, W, t, o); caras(p, W, t, D); ventana(p, W, t, D, repite(o.n, function (a, b) { vidrios(p, a, b, 0, D); }), D * 0.34);
  });
  def('blo', 'window', 'Block de vidrio', 'GLASS BLOCK', 'baño, escalera', 48, [24, 32, 48, 64], { ext: 1, lado: siAnt, fuera: 1, op: { ant: ANT } }, function (p, W, t, o) {
    var k = Math.max(1, Math.round(W / 8)), u = W / k, b = Math.min(1.94, t * 0.9), i, j = Math.min(0.15, u * 0.05), m = Math.min(1.1, b * 0.52);
    antepecho(p, W, t, o); caras(p, W, t, 2 * b);
    for (i = 0; i < k; i++) { p.rec('marco', i * u + j, -b, (i + 1) * u - j, b); if (p.cabe(m)) p.rec('vidrio', i * u + m, -b + m, (i + 1) * u - m, b - m); }
  });
  def('alt', 'window', 'Ventana alta', 'CLERESTORY / HIGH WINDOW', 'baño, casa moderna', 60, [36, 48, 60, 72, 96], { ext: 1 }, function (p, W, t, o) {
    var g = Math.min(1.4, t * 0.4), a = -Math.min(0.6, o.izq), b = W + Math.min(0.6, o.der); p.rec('muro', a, -t, b, t); p.lin('filo', a, -t, b, -t); p.lin('filo', a, t, b, t);
    p.lin('oculto', 0, -t, 0, t); p.lin('oculto', W, -t, W, t); p.lin('oculto', 0, -g, W, -g); p.lin('oculto', 0, g, W, g);
  });
  /* dos caras de vidrio con sus juntas y el canal del piso; chico, sin el canal */
  def('cri', 'window', 'Vidrio sin marco', 'FRAMELESS GLASS WALL', 'sala de juntas', 144, [96, 120, 144, 192], { auto: cada(48), op: { n: [0, 2, 3, 4, 5, 6] } }, function (p, W, t, o) {
    var k = o.n, g = Math.min(1.25, t * 0.55), h = Math.min(0.4, g * 0.3), i, u = W / k, canal = p.cabe(g - h) && p.cabe(2 * h);
    if (canal) { p.lin('bajo', 0, -g, W, -g); p.lin('bajo', 0, g, W, g); } else { h = Math.min(p.g / 2, t * 0.6); g = h + 0.6; }
    for (i = 0; i < k; i++) p.rec('vidrio', i * u + (i ? 0.2 : 0), -h, (i + 1) * u - (i < k - 1 ? 0.2 : 0), h);
    for (i = 1; i < k; i++) p.rec('macizo', i * u - 0.25, -g, i * u + 0.25, g);
  });

  grupo('mir', 'Miradores', 'Bay windows');
  def('bay', 'window', 'Mirador', 'BAY WINDOW', 'sala, comedor', 96, [72, 96, 120], { ext: 1, lado: true, fuera: 1, op: { ang: [45, 30] } }, function (p, W, t, o) {
    var h = Math.min(o.ang === 30 ? 14 : 20, W * 0.3 * Math.tan(o.ang * RAD)), x = h / Math.tan(o.ang * RAD), G = chico(3.5, W, 0.05);
    p.lin('bajo', 0, -t, W, -t); p.lin('bajo', 0, t, W, t); caraRota(p, [[0, t], [x, t + h], [W - x, t + h], [W, t]], G, t, 0.5);
  });
  def('caj', 'window', 'Ventana de cajón o jardín', 'BOX / GARDEN WINDOW', 'cocina', 48, [36, 48, 60, 72], { ext: 1, lado: true, fuera: 1 }, function (p, W, t) {
    var h = Math.min(17, W * 0.5), G = chico(2, W, 0.05); p.lin('bajo', 0, -t, W, -t); p.lin('bajo', 0, t, W, t); caraRota(p, [[0, t], [0, t + h], [W, t + h], [W, t]], G, t, 0.5);
  });
  def('bow', 'window', 'Mirador curvo', 'BOW WINDOW', 'sala', 96, [72, 96, 120], { ext: 1, lado: true, fuera: 1, op: { n: [5, 4, 6] } }, function (p, W, t, o) {
    var k = o.n, s = W / 6, R = (W * W / 4 + s * s) / (2 * s), A = Math.asin(W / 2 / R), q = [], i, a;
    for (i = 0; i <= k; i++) { a = -A + 2 * A * i / k; q.push([W / 2 + R * Math.sin(a), t + R * Math.cos(a) - (R - s)]); }
    q[0] = [0, t]; q[k] = [W, t]; p.lin('bajo', 0, -t, W, -t); p.lin('bajo', 0, t, W, t); caraRota(p, q, chico(3.5, W, 0.05), t, 0.8);
  });

  grupo('com', 'Fachada y muro cortina', 'Storefront and curtain wall');
  def('sto', 'window', 'Fachada de aluminio y vidrio', 'ALUMINUM STOREFRONT', 'local, oficina', 144, [72, 96, 120, 144, 192, 240], { ext: 1, auto: cada(60), op: { n: [0, 1, 2, 3, 4, 5, 6] } }, function (p, W, t, o) {
    var F = chico(1.75, W, 0.04), D = Math.min(2 * t, 4.5), d = D / 2, k = o.n, i, x;
    caras(p, W, t, D); p.lin('bajo', F, -d, W - F, -d); p.lin('bajo', F, d, W - F, d); vidrios(p, F, W - F, 0, D);
    for (i = 0; i <= k; i++) { x = i * (W - F) / k; p.rec('macizo', x, -d, x + F, d); }
  });
  def('mur', 'window', 'Muro cortina', 'CURTAIN WALL', 'torre, lobby', 144, [120, 144, 192, 240], { ext: 1, lado: true, fuera: 1, auto: cada(60), op: { n: [0, 2, 3, 4, 5, 6] } }, function (p, W, t, o) {
    var F = chico(2.5, W, 0.04), D = Math.min(2 * t, 7.5), k = o.n, y = t, a = Math.min(0.75, D * 0.13), g = Math.min(1, D * 0.18), i, x;
    if (2 * t > D + 2) p.lin('bajo', 0, -t, W, -t);
    if (p.cabe(g * 0.8)) { p.lin('vidrio', 0, y - a, W, y - a); p.lin('vidrio', 0, y - a - g, W, y - a - g); } else p.lin('vidrio', 0, y - a - g / 2, W, y - a - g / 2);
    for (i = 0; i <= k; i++) { x = i * (W - F) / k; p.rec('marco', x, y - D, x + F, y - a - g); p.rec('macizo', x, y - a - 0.15, x + F, y); p.lin('vidrio', x + F / 2, y - a - g, x + F / 2, y - a); }
  });

  grupo('esp', 'De barra y con shutter', 'Pass-through and shutter');
  def('bar', 'window', 'Ventana de barra', 'PASS-THROUGH WINDOW', 'de la cocina a la terraza', 72, [48, 60, 72, 96], { ext: 1, lado: true, fuera: 1 }, function (p, W, t, o) {
    var D = fondoVent(t, 2.75), d = D / 2, F = chico(FV, W, 0.06), y = t + 20;
    p.rec('bajo', -Math.min(3, o.izq), t, W + Math.min(3, o.der), t + 12); caras(p, W, -t, D); if (2 * t > D + 2) p.lin('bajo', 0, -t, W, -t);
    ventana(p, W, t, D, repite(1, function (a, b) { vidrios(p, a, b, 0, D); }), D * 0.34);
    p.pol('oculto', [[F, t], [F, y], [W - F, y], [W - F, t]], true); p.lin('oculto', F, y - 1.4, W - F, y - 1.4);
  });
  def('tor', 'window', 'Ventana con shutter enrollable', 'W/ ROLL-DOWN SHUTTER', 'huracán (el motor lleva circuito)', 48, [36, 48, 60, 72], { ext: 1, lado: true, fuera: 1 }, function (p, W, t, o) {
    var D = fondoVent(t, 2.75), a = Math.min(2.75, o.izq), b = Math.min(2.75, o.der); caras(p, W, t, D); ventana(p, W, t, D, repite(1, function (x0, x1) { vidrios(p, x0, x1, 0, D); }), D * 0.34);
    p.pol('oculto', [[-a, t + 1.5], [-a, t + 8], [W + b, t + 8], [W + b, t + 1.5]], true); if (p.cabe(0.75)) p.lin('oculto', 0, t + 0.75, W, t + 0.75);
    p.rec('macizo', -a, t, 0, t + 1.5); p.rec('macizo', W, t, W + b, t + 1.5);
  });
  /* las dos pilas recogidas por fuera, a los lados del vano, y el riel */
  def('sha', 'window', 'Ventana con shutter de acordeón', 'W/ ACCORDION SHUTTERS', 'huracán, de mano', 48, [36, 48, 60, 72], { ext: 1, lado: true, fuera: 1 }, function (p, W, t, o) {
    var D = fondoVent(t, 2.75), h = 3; caras(p, W, t, D); ventana(p, W, t, D, repite(1, function (x0, x1) { vidrios(p, x0, x1, 0, D); }), D * 0.34);
    p.lin('oculto', 0, t + h / 2, W, t + h / 2);
    [0, 1].forEach(function (l) {                                   /* cada pila: sus lamas de canto */
      var X = deLado(l, W), a = Math.min(6, l ? o.der : o.izq), k = Math.max(2, Math.floor(a / Math.max(1.5, p.g))), i; if (a < 1.5) return;
      p.rec('marco', X(-a), t, X(0), t + h); for (i = 1; i < k; i++) p.lin('vidrio', X(-a * i / k), t, X(-a * i / k), t + h);
    });
  });

  /* ------------------------------------------------------------------ opciones */
  var OPCIONES = {
    n: { es: 'Hojas', en: 'Panels', v: { 0: 'Según el ancho' } },
    vf: { es: 'Vidrios fijos', en: 'Sidelites', v: { 0: 'Ninguno', 1: 'De un lado', 2: 'De los dos' } },
    ang: { es: 'Hoja abierta', en: 'Swing', v: { 90: '90°', 45: '45°', 30: '30°', 0: 'Cerrada' } },
    ab: { es: 'Corrida', en: 'Open', v: { 0: 'Cerrada', 50: 'A medias', 100: 'Abierta' } },
    fle: { es: 'Flecha', en: 'Arrow', v: { 0: 'No', 1: 'Sí' } },
    af: { es: 'Abre hacia', en: 'Swing direction', v: { 0: 'Adentro', 1: 'Afuera' } },
    ant: { es: 'Antepecho', en: 'Sill', v: { 0: 'No', 1: 'Sí' } },
    riel: { es: 'Abierta en el techo', en: 'Shown open', v: { 0: 'No', 1: 'Sí, con motor' } }
  };
  /* PARA ESCOGERLOS: el nombre corto (las tarjetas y la barra; el largo va en Propiedades) y con qué otras palabras los encuentra el buscador, en español y en inglés.
     Los nombres es y en, y los de sus variantes, ya cuentan. dib: con qué medidas y opciones sale mejor en chico, si las de fábrica no se leen */
  var FICHA = {
    sen: ['Puerta interior', 'puerta sencilla normal cuarto recamara oficina swing single hinged bedroom'],
    ent: ['Entrada exterior', 'puerta de la calle frente impacto huracan block front entry impact outswing'],
    lat: ['Entrada con vidrios', 'puerta principal laterales fijos impacto front sidelight sidelites impact'],
    met: ['Puerta de metal', 'cortafuego electrico comercial marco acero HM steel fire rated commercial'],
    vid: ['Puerta de vidrio', 'local tienda aluminio comercial store glass aluminum'],
    piv: ['Puerta pivote', 'pivotante moderna pivoting'],
    hol: ['Puerta holandesa', 'media puerta partida half door'],
    duc: ['Puerta de ducha', 'bano regadera vidrio shower glass'],
    mos: ['Puerta de malla', 'mosquitero screen lanai porche patio pool piscina'],
    dob: ['Puerta doble', 'dos hojas par pair interior french'],
    den: ['Entrada doble', 'dos hojas frente impacto front impact', { w: 60 }],
    fra: ['Puertas francesas', 'francesa vidrio patio impacto glass french impact'],
    des: ['Puerta y media', 'hoja activa inactiva desigual uneven active inactive leaf and a half'],
    egr: ['Doble salida', 'dos sentidos cruzada pasillo hospital exit'],
    vai: ['Puerta de vaivén', 'ida y vuelta cocina restaurante swinging kitchen double acting traffic'],
    vdo: ['Par de vaivén', 'doble ida y vuelta restaurante hospital swinging kitchen traffic'],
    gir: ['Puerta giratoria', 'hotel lobby torniquete revolving'],
    ple: ['Plegable de clóset', 'puerta bifold closet pantry despensa ropero folding'],
    clo: ['Corrediza de clóset', 'puerta closet espejo ropero sliding bypass mirror'],
    aco: ['Acordeón', 'puerta plegable division lavanderia folding partition'],
    bol: ['Puerta de bolsillo', 'puerta que se mete en la pared empotrada escondida doble pocket hidden'],
    gra: ['Puerta de granero', 'puerta riel por fuera barn door sliding rail doble'],
    cor: ['Corrediza de vidrio', 'puerta patio terraza balcon impacto SGD sliding slider glass impact'],
    cen: ['Corrediza al centro', 'puerta terraza cuatro hojas impacto SGD OXXO sliding glass impact', { w: 120 }],
    emb: ['Corrediza escondida', 'puerta terraza empotrada bolsillo en la pared sliding pocket slider glass pocketing multi slide'],
    nan: ['Muro plegable', 'puerta vidrio terraza acordeon nana wall bifold folding glass', { w: 108 }],
    aut: ['Puerta automática', 'tienda clinica sensor motor corrediza automatic sliding entrance store'],
    sec: ['Garaje', 'puerta porton garage overhead sectional golf cart carrito motor opener', { w: 108 }],
    gvi: ['Garaje de vidrio', 'puerta porton garage aluminio overhead glass full view', { w: 108 }],
    enr: ['Cortina enrollable', 'puerta porton cortina metalica bodega roll up rollup rolling coiling overhead', { w: 96 }],
    hue: ['Hueco sin puerta', 'abertura paso arco vano opening arch cased'],
    pas: ['Pasaplatos', 'mostrador barra cocina ventanilla pass through counter'],
    gui: ['Guillotina', 'ventana normal sube baja impacto single double hung SH DH impact gemelas'],
    rod: ['Ventana corrediza', 'corredera impacto slider sliding horizontal roller HR XO XOX impact', { w: 48 }],
    tri: ['Fija y dos que abren', 'ventana sala tres impacto picture flankers', { w: 72 }],
    cel: ['Celosía', 'ventana persiana paletas jalousie louver'],
    aba: ['Ventana abatible', 'bisagra manivela impacto casement crank impact'],
    tol: ['Ventana de toldo', 'proyectante abre abajo bano awning'],
    fij: ['Ventana fija', 'vidrio paisaje impacto fixed picture glass impact', { w: 48 }],
    blo: ['Block de vidrio', 'ventana bloque ladrillo de vidrio glass block', { w: 40 }],
    alt: ['Ventana alta', 'banderola lucernario clerestory high transom', { w: 48 }],
    cri: ['Vidrio sin marco', 'muro pared de vidrio oficina junta glass wall frameless office', { w: 96, n: 2 }],
    bay: ['Mirador', 'ventana saliente bay window', { w: 72 }],
    caj: ['Ventana de cajón', 'jardin saliente cocina box garden greenhouse'],
    bow: ['Mirador curvo', 'ventana saliente curva redonda bow window', { w: 72 }],
    sto: ['Fachada de aluminio', 'vidrio local tienda vitrina storefront glass store', { w: 96, n: 2 }],
    mur: ['Muro cortina', 'vidrio fachada torre curtain wall glass', { w: 96, n: 2 }],
    bar: ['Ventana de barra', 'pasaplatos terraza cocina levanta pass through bar window servery', { w: 60 }],
    tor: ['Shutter enrollable', 'ventana tormenta huracan proteccion motor roll down shutter storm hurricane rolling'],
    sha: ['Shutter de acordeón', 'ventana tormenta huracan proteccion accordion shutter storm hurricane']
  };
  var POR = {}, FAB = {};
  MODELOS.forEach(function (m) {
    var f = FICHA[m.k] || [m.es, ''];
    POR[m.k] = m; if (m.fabrica) FAB[m.type] = m;
    m.corto = f[0]; m.dib = f[2] || {}; m.busca = [f[0], m.es, f[1], m.en].concat(m.type === 'window' ? 'ventana window' : [], m.var.map(function (v) { return v.es + ' ' + v.en; })).join(' ').replace(/[^\wáéíóúñÁÉÍÓÚÑ]+/g, ' ');
  });
  function propio(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function de(type) { return propio(FAB, type) ? FAB[type] : FAB.door; }
  function modelo(type, mod) { return typeof mod === 'string' && propio(POR, mod) && POR[mod].type === type ? POR[mod] : de(type); }
  function num(v, si) { v = typeof v === 'number' ? v : parseFloat(v); return isFinite(v) ? v : si; }
  /* trae un `mod` que es de su type? 'no' = no trae ninguno · 'malo' = trae uno que no sirve: sus opciones son de otro dibujo y no cuentan */
  function trae(o) { return o.mod == null || o.mod === '' ? 'no' : modelo(o.type, o.mod).k === o.mod ? 'si' : 'malo'; }
  /* las opciones ya limpias: la que falta o no vale sale con la de fábrica, y sin `mod`, con la de siempre (m.hoy). El tope de w y t es para que un archivo dañado no
     reparta un millón de blocks */
  function opciones(o) {
    var m = modelo(o.type, o.mod), hay = trae(o), r = { w: Math.min(2400, Math.max(0.05, num(o.w, m.w))), t: Math.min(60, Math.max(0.5, num(o.t, m.t))), izq: Math.max(0, num(o.izq, 1e6)), der: Math.max(0, num(o.der, 1e6)) }, k, v;
    for (k in m.op) if (propio(m.op, k)) {
      v = hay === 'malo' ? null : num(o[k], null);
      r[k] = m.op[k].indexOf(v) >= 0 ? v : hay !== 'si' && propio(m.hoy, k) ? m.hoy[k] : m.op[k][0];
    }
    return r;
  }
  /* las mismas, con las hojas ya contadas */
  function listas(o) { var m = modelo(o.type, o.mod), q = opciones(o); if (q.n === 0 && m.auto) q.n = m.auto(q.w); return q; }
  function hojas(o) { return listas(o).n || 1; }
  function usa(o) {
    var m = modelo(o.type, o.mod), q = listas(o), viejo = trae(o) !== 'si';
    function dice(k) { return viejo && propio(m.hoy, k) ? m.hoy[k] : typeof m[k] === 'function' ? !!m[k](q) : m[k]; }
    return { lado: dice('lado'), bisagra: dice('bisagra') };
  }

  /* ------------------------------------------------------------------ dibuja */
  function dibuja(o, plano) {
    o = o || {};
    var m = modelo(o.type, o.mod), q = listas(o), W = q.w, sw = num(o.swing, 1) < 0 ? -1 : 1, hi = num(o.hinge, 0) ? 1 : 0, fp = Math.max(0, num(o.fp, 0)), fn = Math.max(0, num(o.fn, 0)), p = new Pluma(Math.max(0.05, num(o.esc, ESC)));
    var u = usa(o), T = q.t + fp + fn, eje = (fp - fn) / 2, caja = [Infinity, Infinity, -Infinity, -Infinity];      /* con forro la pared es más gruesa y su medio se corre */
    if (!u.bisagra) hi = 0; if (!u.lado) sw = 1;
    if (hi) { var z = q.izq; q.izq = q.der; q.der = z; }
    if (fp || fn) [0, W].forEach(function (x) { p.lin('marco', x, -T / 2, x, T / 2); });
    DIB[m.k](p, W, T / 2, q);
    var mat = [hi ? -1 : 1, 0, 0, sw, hi ? W : 0, eje], P = plano;
    if (P) mat = [P[0] * mat[0], P[1] * mat[0], P[2] * sw, P[3] * sw, P[0] * mat[4] + P[2] * eje + P[4], P[1] * mat[4] + P[3] * eje + P[5]];
    var piezas = p.s.map(function (z) {
      var s = mueve(z.s, mat), c = CLASES[z.c], r = { c: z.c, d: escribe(s), f: c.f, r: c.r }, y = z.o; cajaDe(s, caja);
      if (y) r.cir = [mat[0] * y[0] + mat[2] * y[1] + mat[4], mat[1] * y[0] + mat[3] * y[1] + mat[5], y[2] * Math.sqrt(Math.abs(mat[0] * mat[3] - mat[1] * mat[2]))].map(function (v) { return +n(v); });
      return r;
    });
    return { piezas: piezas, caja: caja.map(function (v) { return +n(v); }), k: m.k, falta: +n(Math.max(0, p.falta)) };
  }

  /* EN CHICO, para escogerlos: el mismo dibujo, con un pedazo de pared a cada lado y las rayas al grueso que se lee en la pantalla. an × al = el sitio que tiene, en px.
     o = lo de dibuja; sin w, el de la ficha. Devuelve el <svg> en texto: sin clases, para que se vea igual en el menú, en la paleta y en Propiedades */
  var CHICO = { hoja: 1, marco: 0.85, macizo: 0.8, vidrio: 0.8, arco: 0.65, bajo: 0.55, oculto: 0.75, filo: 0.9 }, TINTA = '#1b2430', MURO = '#c6ccd5';
  function muestra(o, an, al) {
    var m = modelo(o.type, o.mod), q = { t: m.t }, k, r, c, x0, x1, y0, y1, s, t, h, lib;
    if (!(o.w > 0)) for (k in m.dib) q[k] = m.dib[k];
    for (k in o) if (o[k] != null && k !== 'esc') q[k] = o[k];
    if (!(q.w > 0)) q.w = m.w;
    lib = Math.max(9, q.w * 0.13); t = q.t / 2;
    function mide() {
      r = dibuja(q); c = r.caja; x0 = Math.min(-lib, c[0] - 3); x1 = Math.max(q.w + lib, c[2] + 3); y0 = Math.min(-t, c[1]); y1 = Math.max(t, c[3]);
      s = Math.min((an - 3) / (x1 - x0), (al - 3) / (y1 - y0), 2.2);
    }
    mide(); q.esc = Math.max(0.12, s * 0.33); mide();      /* con el detalle que cabe a ese tamaño */
    function px(v) { return n(v / s); }
    h = [[x0, 0, 1], [q.w, x1, 0]].map(function (z) {
      return '<rect x="' + n(z[0]) + '" y="' + n(-t) + '" width="' + n(z[1] - z[0]) + '" height="' + n(2 * t) + '" fill="' + MURO + '"/>' +
        '<path d="' + (z[2] ? 'M' + n(z[0]) + ' ' + n(-t) + 'H0V' + n(t) + 'H' + n(z[0]) : 'M' + n(z[1]) + ' ' + n(-t) + 'H' + n(z[0]) + 'V' + n(t) + 'H' + n(z[1])) + '" fill="none" stroke="' + TINTA + '" stroke-width="' + px(0.9) + '"/>';
    }).join('');
    h += r.piezas.map(function (z) {
      var g = CHICO[z.c];
      return '<path d="' + z.d + '" fill="' + (z.f === 'papel' ? '#fff' : z.f === 'tinta' ? TINTA : z.f === 'muro' ? MURO : 'none') + '" stroke="' + (g ? TINTA + '" stroke-width="' + px(g) : 'none') + '"' + (z.r ? ' stroke-dasharray="' + px(3) + ' ' + px(2) + '"' : '') + '/>';
    }).join('');
    /* centrado en su sitio */
    k = [an / s, al / s];
    return '<svg class="abDib" width="' + an + '" height="' + al + '" viewBox="' + [(x0 + x1 - k[0]) / 2, (y0 + y1 - k[1]) / 2, k[0], k[1]].map(n).join(' ') + '" aria-hidden="true">' + h + '</svg>';
  }

  /* a qué distancia queda un punto de lo que se ve dibujado (para tocar la hoja o el giro). No cuentan el fondo, la pared, su filo ni lo que va rayado */
  var NO_SE_TOCA = { fondo: 1, muro: 1, filo: 1, oculto: 1 };
  function lejos(piezas, x, y) {
    var mejor = Infinity;
    function raya(ax, ay, bx, by) {
      var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, u = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
      mejor = Math.min(mejor, Math.sqrt(Math.pow(x - ax - u * dx, 2) + Math.pow(y - ay - u * dy, 2)));
    }
    piezas.forEach(function (z) {
      var px = 0, py = 0, ix = 0, iy = 0;
      if (!NO_SE_TOCA[z.c]) lee(z.d).forEach(function (q) {
        var C, a0, a1, a, v = 2 * Math.PI;
        if (q[0] === 'Z') { raya(px, py, ix, iy); px = ix; py = iy; return; }
        if (q[0] === 'M') { ix = q[1]; iy = q[2]; }
        else if (q[0] === 'L') raya(px, py, q[1], q[2]);
        else {      /* un arco: por dentro de su abanico, el radio; por fuera, sus puntas */
          C = centro(px, py, q[1], q[4], q[5], q[6], q[7]); a0 = Math.atan2(py - C[1], px - C[0]); a1 = Math.atan2(q[7] - C[1], q[6] - C[0]); a = Math.atan2(y - C[1], x - C[0]);
          if (!q[5]) { a0 = -a0; a1 = -a1; a = -a; }      /* siempre en el sentido en que crece */
          if (((a - a0) % v + v) % v <= ((a1 - a0) % v + v) % v) mejor = Math.min(mejor, Math.abs(Math.sqrt(Math.pow(x - C[0], 2) + Math.pow(y - C[1], 2)) - q[1]));
          raya(px, py, px, py); raya(q[6], q[7], q[6], q[7]);
        }
        px = q[q.length - 2]; py = q[q.length - 1];
      });
    });
    return mejor;
  }

  var ABERTURAS = { MODELOS: MODELOS, GRUPOS: GRUPOS, OPCIONES: OPCIONES, CLASES: CLASES, ESC: ESC, de: de, modelo: modelo, usa: usa, opciones: opciones, hojas: hojas, dibuja: dibuja, muestra: muestra, matriz: matriz, alPlano: alPlano, lejos: lejos };
  raiz.ABERTURAS = ABERTURAS;
  if (typeof module !== 'undefined' && module.exports) module.exports = ABERTURAS;
})(typeof window !== 'undefined' ? window : globalThis);

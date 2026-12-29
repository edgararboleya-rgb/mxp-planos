/* MXP Planos · N40 (27/12/2026) · EL RISER QUE SALE DE LOS PANELES, con los equipos vistos de frente (la versión B). Puro: ni la app ni el DOM. Necesita js/riser-equipos.js.
 *
 * UNA CASA (de 1 a 3 pisos) la dibuja js/riser-casa.js: una sola, de frente. Lo de aquí es el edificio:
 * El servicio entra por la izquierda y se ve en la pared de afuera (un paño de fachada, cortado con su línea de corte); el edificio va en corte, con sus muros y losas
 * rayados, y los equipos en la pared a su altura; los tubos salen por arriba, corren por el techo y bajan con sus codos; lo soterrado va a rayas por debajo del grade.
 *
 *   arbol(M) → T                         del modelo de la app (oneModelo) a los equipos y los tubos
 *   busca(M, op) → B                     dónde va cada cosa, por pedacitos: B.paso(ms) → true si terminó · B.R, B.papel, B.casi: nada cabía limpio · B.gasto, en ms
 *                                        op = { papeles: [{ k, util: [ancho, alto] en puntos }] del que se quiere al más grande, tope: { papel, total } en ms, vueltas: el tope por cuenta (pruebas) }
 *   congela(R) → g · arma(M, g) → R      el mismo acomodo con los datos de hoy; null si ya no cabe
 *   piezas(R) → [{ k, c, key, x, y, pts, rd, le, txt, s, b, al }]     en puntos de papel · pieza(p, b, esc) → { c, e }: la pieza de la app, sin id
 *   letras(M, g) → { clave: { campo: texto } }                        lo que diría hoy cada pieza, sin acomodar nada
 *   sigue(V, T) → cuántas cambió         se movieron las de T: los tubos, los grupos y los números las siguen · tramos · corre: correr un tramo · alTubo: su número va con él
 *   junta(V, R, o)                       ponerlo al día sin quitarle lo suyo · corrido · movida · escritas: qué tocó él · fila · cajaFila: la tabla y las notas numeradas, fila por fila · caja: la de un equipo
 *   svgSym · cajaSym · letrasSym · svgLinea · tocaLinea · cruces      cómo se dibuja y se toca una pieza · sanea: lo que llega de un archivo · CAMPOS: las letras de cada una
 *   V: las piezas de la obra, [{ c: symbols | areas | texts, e }], cada una con su `one` = { k: su clave, g: dónde la puso la app, a: lo que escribió la app }
 *   vistas(V, o)                         volver a escribir los números, las notas numeradas y la tabla (js/riser-notas.js)
 *   choques(R) → [] si nada se pisa · svg(R): el dibujo entero, para las pruebas
 *
 * LAS PIEZAS. Un equipo es un símbolo rd_* con su receta (`rd`, en puntos de papel) y sus letras (`le`); un tubo, un hilo y el edificio, áreas abiertas con `rd.t`; el tubo lleva también sus
 * letras. El dibujo sale de la receta cada vez: nunca se guarda ni se lee un SVG.
 * NÚMEROS Y NOTAS (N40-C, 28/12). En el dibujo, solo el nombre corto de cada equipo y un número; lo demás, en RISER NOTES (js/riser-notas.js). Un edificio de más de 6 feeders lleva además la
 * tabla FEEDER SCHEDULE, y sus tubos van ahí. Los números de los tubos son `b:` y su id; los de los equipos, `n:` y su clave.
 * EL PAPEL NO CAMBIA LA INSTALACIÓN: el orden de los equipos, qué va agrupado y qué sube a cada piso sale del modelo una sola vez. El papel solo cambia el tamaño y, si una pared
 * no cabe a lo ancho, la corta con MATCH LINE y la sigue debajo.
 * LO QUE NADIE DIJO NO SE DIBUJA: ni varilla, ni CT cabinet, ni transformador de la compañía, ni main del banco, ni desconectivo a la vista. Sale (VERIFY). */
(function (raiz) {
  'use strict';
  var EQ = raiz.RISER_EQ;
  if (!EQ && typeof require !== 'undefined') EQ = require('./riser-equipos.js');
  if (!EQ) return;      // (sin los equipos no hay riser: la app lo dice)
  var V = '(VERIFY)', AZOTEA = 99, CUARTO = 18, U = 2 / 3;      // CUARTO = 1/4" de papel · U: de puntos de papel a unidades del dibujo a 1/4" = 1'-0" (48 = 1")
  var TOPE = { papel: 1200, total: 5000 };                        // lo más que se busca, en ms
  var TINTA = '#14161a', GR = { x: 1.6, g: 1.05, m: 0.6, f: 0.34 };

  /* ================================================================== letras */
  var AN = { ' ': 278, '\u00a0': 278, '#': 556, '(': 333, ')': 333, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278, ':': 278, '"': 355, "'": 191, '\u00d8': 778, '\u00b7': 278, '\u2013': 556, '&': 667 };
  var MAY = [667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611];
  function ancho(t, s, b) {
    var w = 0, i, k; t = String(t);
    for (i = 0; i < t.length; i++) { k = t.charCodeAt(i); w += AN[t.charAt(i)] || (k >= 65 && k <= 90 ? MAY[k - 65] : k >= 97 && k <= 122 ? 520 : 556); }
    return w * s / 1000 * (b ? 1.075 : 1);
  }
  // un renglón que no cabe se parte en un espacio, y los pedazos quedan parejos. Una palabra más ancha que el sitio, por donde caiga
  var parteMem = {}, parteN = 0;
  function parte(t, s, max, b) {
    var id = t + '|' + s + '|' + max + (b ? 'b' : ''), r = parteMem[id]; if (r) return r; if (parteN++ > 4000) { parteMem = {}; parteN = 0; }
    return (parteMem[id] = parte0(t, s, max, b));
  }
  function parte0(t, s, max, b) {
    var o = corta(t, s, max, b), k, p;
    if (o.length > 1) for (k = 0.92; k > 0.4; k -= 0.08) { p = corta(t, s, max * k, b); if (p.length > o.length || p.some(function (l) { return ancho(l, s, b) > max * k; })) break; o = p; }
    return o;
  }
  function corta(t, s, max, b) {
    var out = [], w = String(t).split(' '), l = '', i, j;
    for (i = 0; i < w.length; i++) {
      if (l && ancho(l + ' ' + w[i], s, b) > max) { out.push(l); l = w[i]; } else l = l ? l + ' ' + w[i] : w[i];
      while (l.indexOf(' ') < 0 && l.length > 12 && ancho(l, s, b) > max * 1.25) { for (j = l.length - 1; j > 6 && ancho(l.slice(0, j), s, b) > max * 1.2; j--); out.push(l.slice(0, j)); l = l.slice(j); }
    }
    if (l) out.push(l);
    return out;
  }
  // el nombre de un equipo, en negrita y un poco más grande que la letra L
  function bloque(nom, L, max) {
    var R = [], w = 0, h = 0, s = L * 1.28; if (nom) parte(nom, s, Math.max(max, L * 9.4), true).forEach(function (t) { R.push({ t: t, s: s, b: 1, w: ancho(t, s, 1) }); });
    R.forEach(function (r) { w = Math.max(w, r.w); h += r.s * 1.17; }); return { R: R, w: w, h: h };
  }
  // el de un letrero suelto (un texto de la app): todos los renglones de una letra, a 1.25 uno de otro
  function suelto(L, s, b) { var w = 0; L.forEach(function (t) { w = Math.max(w, ancho(t, s, b)); }); return { L: L, s: s, b: b ? 1 : 0, w: w, h: s * 1.17 + (L.length - 1) * s * 1.25 }; }
  function red(v) { return Math.round(v * 100) / 100; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function suma(a, f) { return a.reduce(function (s, x) { return s + f(x); }, 0); }
  function mez(a, b) { var r = {}, k; for (k in a) r[k] = a[k]; for (k in b) r[k] = b[k]; return r; }
  function tiene(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function amps(t) { var m = /(\d{2,5})\s*A\b/.exec(String(t || '').replace(/(\d),(?=\d{3}(?!\d))/g, '$1')); return m ? +m[1] : 0; }

  /* LAS LETRAS DE CADA PIEZA, en el orden de Propiedades: [campo, su nombre en pantalla]. De aquí las toman Propiedades y el saneado. `tubo`: las de una línea */
  var CAMPOS = (function () {
    var N = ['nom', 'Nombre'], rol = ['rol', 'Qu\u00e9 hace'], est = ['est', 'Existente'], fa = ['falla', 'Corriente de falla'], sp = ['spd', 'Protector'], ng = ['ng', 'Neutro y tierra'], nota = ['nota', 'Algo m\u00e1s que decir'], donde = ['donde', 'D\u00f3nde va'], tip = ['tip', 'Cu\u00e1ntos iguales'], tit = ['tit', 'T\u00edtulo'];
    return {
      rd_panel: [N, ['main', 'Main'], ['volts', 'Voltaje'], ['extra', 'Espacios y notas'], ['aic', 'AIC'], rol, est, ['disc', 'Desconectivo'], ['de', 'Viene de'], fa, sp, ['trafo', 'Transformador'], ng, ['lib', 'Breakers sin usar'], nota],
      rd_disc: [N, ['t', 'Amperes'], donde, rol, est, tip, fa, sp, ng, nota],
      rd_med: [N, ['t', 'Qu\u00e9 es'], ['main', 'Main'], ['disc', 'Desconectivo'], ['volts', 'Voltaje'], tip, rol, est, ['ct', 'CT cabinet'], fa, sp, ng, nota],
      rd_ct: [N, ['t', 'Detalle'], nota],
      rd_xf: [N, ['kva', 'KVA'], ['volts', 'Voltaje'], ['tierra', 'Su tierra'], nota],
      rd_ats: [N, ['t', 'Amperes'], donde, rol, fa, sp, ng, nota],
      rd_gen: [N, ['kw', 'KW'], nota],
      rd_eq: [N, ['carga', 'Carga'], ['extra', 'Notas'], ['disc', 'Desconectivo'], est, nota],
      rd_util: [N, ['volts', 'Voltaje'], ['acom', 'C\u00f3mo llega'], nota],
      rd_mufa: [],
      rd_tierra: [['gec', 'Hilo a tierra (GEC)'], ['ele', 'Electrodos'], nota],
      rd_bur: [['n', 'N\u00famero']],
      rd_tabla: [tit],
      rd_rnotas: [tit],
      rd_tit: [['num', 'N\u00famero'], ['nom', 'T\u00edtulo'], ['esc', 'Escala']],
      rd_notas: [['t', 'Notas, una por rengl\u00f3n'], ['mas', 'Notas tuyas, una por rengl\u00f3n']],
      tubo: [['bk', 'Breaker o fusible'], ['ckt', 'Circuito'], ['hilo', 'Conductores'], ['tubo', 'Tubo'], nota, ['que', 'Qu\u00e9 es'], ['de', 'De'], ['a', 'A']]
    };
  })();
  // las casillas de cada fila de la tabla, con su cabecera del papel
  var COLS = [['no', 'NO.'], ['de', 'FROM'], ['a', 'TO'], ['bk', 'BREAKER / FUSE'], ['ckt', 'CIRCUIT'], ['hilo', 'CONDUCTORS'], ['tubo', 'CONDUIT']];
  var RE_CELDA = /^t:[\w:@\/-]{1,120}\.(no|de|a|bk|ckt|hilo|tubo)$/;
  function esEquipo(key) { return tiene(CAMPOS, key) && !/^(tubo|rd_(bur|rnotas|tabla|tit|notas))$/.test(key); }
  /* LO MÁS LARGO que cabe en cada letra. Lo corta una sola función, la misma al dibujar, al comparar y al abrir un archivo: si no, el dibujo recién hecho salía viejo. Los breakers sin usar se
     cortan por renglones enteros, y se dice cuántos faltan */
  var LARGO = { lib: 600, ele: 300, nota: 400 };
  function cuantas(key, q) { return key === 'rd_notas' ? 2000 : key === 'rd_rnotas' && q !== 'tit' ? 2400 : LARGO[q] || 120; }
  function recorta(key, q, t) {
    var n = cuantas(key, q), L, k = 0; t = String(t); if (t.length <= n) return t; if (q !== 'lib') return t.slice(0, n);
    L = t.split(' \u00b7 '); while (L.length > 1 && L.join(' \u00b7 ').length > n - 14) { L.pop(); k++; } return k ? L.join(' \u00b7 ').slice(0, n - 14) + ' \u00b7 +' + k + ' MORE' : t.slice(0, n);
  }
  // al lado de un equipo, solo su nombre: lo demás va en su nota. La tierra no lleva ni eso
  function letrero(key, rd, le) { return bloque(key === 'rd_tierra' ? '' : le.nom, rd.s, rd.m); }

  /* ================================================================== del modelo al árbol de equipos y tubos */
  // montaje: `tope` = pulgadas del piso al tope del gabinete; `b` = del piso a su fondo; `lado` = el tubo entra por el costado, con su codo; `uno` = una sola boca, arriba
  var MONTA = { panel: 78, casa: 72, banco: 78 };
  var ESP = {
    meter200: { b: 56 }, meter320: { b: 39 }, metermain200: { b: 44 }, metermain400: { b: 28 }, ct: { b: 36 },
    desc60: { b: 54, lev: 1 }, desc100: { b: 50, lev: 1 }, desc200: { b: 42, lev: 1 }, desc400: { b: 30, lev: 1 }, desc600: { b: 26, lev: 1 },
    ats_casa: { b: 42 }, ats200: { b: 30 }, ats400: { b: 14 }, mdp_puerta: { b: 4, losa: 1 },
    xfmr15: { b: 4, losa: 1, lado: 1 }, xfmr30: { b: 4, losa: 1, lado: 1 }, xfmr45: { b: 4, losa: 1, lado: 1 }, xfmr75: { b: 4, losa: 1, lado: 1 }, xfmr112: { b: 4, losa: 1, lado: 1 },
    gen: { b: 0, lado: 1 }, gen_casa: { b: 0, lado: 1 }, padmount1: { b: 0 }, padmount3: { b: 0 }, poste: { b: 0 },
    condensador: { b: 0, lado: 1 }, rtu: { b: 0, lado: 1 }, chiller: { b: 0, lado: 1 }, ahu: { b: 0, lado: 1 }, calentador: { b: 0, lado: 1 }, tankless: { b: 48, lado: 1 }, equipo: { b: 0, lado: 1 },
    bomba_incendio: { b: 0, lado: 1 }, bateria: { b: 0, lado: 1 }, vfd: { b: 40, lado: 1 }, inversor: { b: 44, lado: 1 }, bomba: { b: 0, uno: 1 }, motor: { b: 0, uno: 1 }, ascensor: { b: 0, uno: 1 }, ev: { b: 30, uno: 1 }
  };
  function claseEq(t) {
    t = ' ' + String(t || '').toUpperCase() + ' ';
    return /FIRE PUMP/.test(t) ? 'bomba_incendio' : /\bVFD\b|VARIABLE FREQ/.test(t) ? 'vfd' : /INVERTER/.test(t) ? 'inversor' : /BATTERY|\bESS\b/.test(t) ? 'bateria' :
      /CHILLER/.test(t) ? 'chiller' : /\bRTU|ROOFTOP|ROOF TOP/.test(t) ? 'rtu' : /\bAHU|HANDLER|MANEJADOR|FAN COIL|\bFCU|HEAT STRIP/.test(t) ? 'ahu' : /A\/C|\bA\.\s?C\b|[ -]AC[ -]|AIR\s+COND|\bAIRE\b(?!.*COMPRIM)|CONDENS(?!ATE\b)|\bCOND\.?\s+UNIT|\bCU[- ]?\d|\bCU-|HEAT PUMP|BOMBA DE CALOR|DUCTLESS|MINI\s*-?\s*SPLIT/.test(t) ? 'condensador' :
      /PUMP/.test(t) ? 'bomba' : /WATER HEATER|\bWH\b/.test(t) ? 'calentador' : /\bEV\b|EVSE|CHARGER/.test(t) ? 'ev' : /ELEV/.test(t) ? 'ascensor' : /MOTOR|\bFAN\b/.test(t) ? 'motor' : 'equipo';
  }
  function kwDe(t) { var m = /(\d[\d.,]*)\s*KW/i.exec(t = String(t || '')) || /^\s*(\d[\d.,]*)\s*$/.exec(t); return m ? parseFloat(m[1].replace(/,(?=\d{3})/g, '')) || 0 : 0; }      // los KW de un generador (0: no los dijo). Los de casa, monofásicos, llegan a 60
  function kvaClave(t) { var k = parseFloat(String(t || '').replace(/[^\d.]/g, '')) || 45; return k <= 15 ? 'xfmr15' : k <= 30 ? 'xfmr30' : k <= 45 ? 'xfmr45' : k <= 75 ? 'xfmr75' : 'xfmr112'; }
  function descClave(A) { return A <= 60 ? 'desc60' : A <= 100 ? 'desc100' : A <= 200 ? 'desc200' : A <= 400 ? 'desc400' : 'desc600'; }
  function esTres(v) { v = String(v || ''); return /3\s*(\u00d8|PH)/.test(v) || (/Y\//.test(v) && !/1\s*(\u00d8|PH)/.test(v)); }
  /* EL TUBO DENTRO DE LO QUE ÉL ESCRIBIÓ: su medida (2-1/2", 2 1/2", 1.25", 3/4 EMT, 2-3" PVC) y su clase. Se busca en el pedazo entero: cortarlo antes por largo partía «2 1/2"» en dos y
     salía un tubo de 1/2" */
  var TIPO = "(?:EMT|PVC|RMC|IMC|ENT|LFMC|LFNC|FMC|RGS|GRS|GRC|RIGID|HDPE|LIQUID\\s?TIGHT|SEAL\\s?TITE|SCH(?:EDULE|\\.)?\\s*\\d+)\\b", RE_TIPO = new RegExp('\\b(?:' + TIPO + '|CONDUITS?\\b)');
  var MED_T = "((?:\\(\\d+\\)\\s*-?\\s*|\\d+\\s*-\\s*(?=(?:[1-9][- ]\\d\\/\\d|\\d+)\\s*\"))?)([1-9]\\s*[- ]\\s*\\d\\/\\d|\\d+\\/\\d+|\\d*\\.\\d+|\\d+)\\s*(?:\"|''|(?:IN(?:CH(?:ES)?)?\\b\\.?\\s*)?(?=" + TIPO + "))";
  function medida(t, desde) {      // la primera medida de tubo: { i: dónde, m: cuánto dice }. Un «#4/0 EMT», un «THWN-2 EMT» y un «SCH 40» no lo son
    var re = new RegExp(MED_T, 'g'), q, c; re.lastIndex = desde || 0;
    while ((q = re.exec(t))) { c = t.charAt(q.index - 1); if (!/[#\d\/.A-Z]/.test(c) && !(c === '-' && /[A-Z]-$/.test(t.slice(0, q.index)))) return { i: q.index, m: q[2] }; re.lastIndex = q.index + 1; }
    return null;
  }
  function pulgadas(m) { return m.split(/\s*[- ]\s*(?=\d\/)/).reduce(function (s, x) { var q = x.split('/'); return s + (q[1] ? q[0] / q[1] : parseFloat(x)); }, 0) || 0; }
  function grueso(t) { var q = medida(t), v = q ? pulgadas(q.m) : 0, d = 0; Object.keys(EQ.TUBO_OD).forEach(function (k) { if (Math.abs(pulgadas(k) - v) < 0.01) d = EQ.TUBO_OD[k]; }); return d || v * 1.12; }
  // un pedazo → [su hilo, su tubo]
  var ES_HILO = /#|\b(?:KCMIL|MCM|THHN|THWN|XHHW|RHW|RHH|USE|CU|AL|COPPER|ALUM(?:INUM)?|GND|EGC|G)\b/, CALIBRE = /(?:\d+\s*(?:SETS?|RUNS?)\s*(?:OF|:)?\s*)?\(?\d*\)?\s*#\s*\d|\d+\s*(?:KCMIL|MCM)\b/;
  function separa(t) {
    var q = medida(t), k = RE_TIPO.exec(t), i = Math.min(q ? q.i : 1e9, k ? k.index : 1e9), a, b, c, mas = ''; if (i > 1e8) return [t, ''];
    a = t.slice(0, i); b = t.slice(i); c = CALIBRE.exec(b);
    if (c) { mas = b.slice(c.index).trim(); b = b.slice(0, c.index); c = /[+&]\s*$/.test(b); b = b.replace(/(?:[\s,;:+&\-\u2013]|\bW\/|\bWITH|\bAND|\bY|\bCON)+$/, ''); }
    if (/\(\s*$/.test(a) && /\)\s*$/.test(b)) { a = a.replace(/\(\s*$/, ''); b = b.replace(/\)\s*$/, ''); }
    if (!ES_HILO.test(a)) return [mas, a + b];      // «EXISTING 2" EMT», «(SHARED CONDUIT)»: lo de delante es del tubo
    a = a.replace(/(?:[\s,;:\-\u2013]|\bINSIDE|\bIN|\bEN|\bW\/|\bWITH|\bCON)+$/, ''); return [a + (mas ? (c ? ' + ' : ', ') + mas : ''), b];
  }
  /* ['4#4/0 + #4 G', '2-1/2" EMT'] → el hilo, el tubo, su diámetro de afuera y cuántos juegos van en paralelo (los cuenta la app: M.juegos). Lo que falta, (VERIFY) */
  function tubos(R, juegos) {
    var hilo = [], tubo = [], sets = 0, m, d, h;
    (R || []).forEach(function (t) {
      t = String(t).replace(/^(FEEDER|SECONDARY|LOAD SIDE|WIRE|CONDUIT|SERVICE COND\.?|SERVICE DISC\.?)\s*:\s*/, ''); if (t === V) return;
      if ((m = /^\(?(\d+)\)?\s*(SETS|RUNS|PARALLEL)/.exec(t))) sets = +m[1];
      m = separa(t); if (m[0]) hilo.push(m[0]); if (m[1]) tubo.push(m[1]);
    });
    d = grueso(tubo.join(' ')); h = hilo.join(', ') || V; if (juegos) sets = juegos(R || []) || 0;
    var cable = !tubo.length && /\bNM\b|NM-B|\bMC\b|\bSER\b|\bSEU\b|\bUF\b/.test(h);
    return { hilo: h, tubo: tubo.join(', ') || (cable ? '-' : V), d: d, juegos: sets, sets: sets > 1 && sets <= 4 ? sets : 1, cable: cable };
  }
  var arteMem = {};
  function arte(n, e, pl) {
    var o = {}, k, a, id = n.dib.f + JSON.stringify(n.dib.o || {});
    if (!e && arteMem[id]) return arteMem[id];
    if (n.dib.f === 'corte') a = { w: 0, h: 0, svg: '', cuerpo: { x: 0, y: 0, w: 0, h: 0 }, entra: { arriba: [], abajo: [], izq: [], der: [] } };      // no se sabe cómo llega la compañía
    else {
      for (k in n.dib.o) o[k] = n.dib.o[k];
      o.suelo = false; if (e) o.esc = e; if (pl) o.pl = pl;
      a = n.dib.f === 'panel' ? EQ.panel(o) : n.dib.f === 'banco' ? EQ.banco(o) : n.dib.f === 'tablero' ? EQ.tablero(o) : EQ.dibuja(n.dib.f, o);
    }
    if (!e) arteMem[id] = a;
    return a;
  }
  // el mismo dibujo, agrandado (en el papel): para que un medidor se reconozca aunque la hoja sea chica. O en espejo, si su boca le queda al otro lado
  function agranda(a, z) {
    function p(l) { return l.map(function (q) { var r = { x: q.x * z, y: q.y * z }; if (q.de) r.de = q.de; return r; }); }
    return { w: a.w * z, h: a.h * z, cuerpo: { x: a.cuerpo.x * z, y: a.cuerpo.y * z, w: a.cuerpo.w * z, h: a.cuerpo.h * z }, entra: { arriba: p(a.entra.arriba), abajo: p(a.entra.abajo), izq: p(a.entra.izq), der: p(a.entra.der) } };
  }
  function espejo(a) {
    function p(l) { return l.map(function (q) { return { x: a.w - q.x, y: q.y, de: q.de }; }); }
    return { w: a.w, h: a.h, cuerpo: { x: a.w - a.cuerpo.x - a.cuerpo.w, y: a.cuerpo.y, w: a.cuerpo.w, h: a.cuerpo.h }, entra: { arriba: p(a.entra.arriba), abajo: p(a.entra.abajo), izq: p(a.entra.der), der: p(a.entra.izq) } };
  }

  /* T = { N: los equipos, E: los tubos, raices, gens, gec: de dónde baja el hilo a tierra, fach: lo de la pared de afuera, util, casa: cómo se dibuja, notas…}
     Un equipo: { k: su clase, id, clave: su `one.k`, key: su símbolo, le: sus letras, dib: su dibujo, piso, zona: 'izq' | 'fach' | 'int' | 'der', hijos, padre }
     Un tubo: { id, clase, de, a, ocpd, ckt, hilo, tubo, d, sets, juegos, tip } */
  /* nv: con qué versión de la pared del servicio se arma: 0, la de antes (v37.B); 1, la de la hoja aprobada; 2, con la cajita del SPD; 3 (o sin decirla), la de hoy, con lo que halló la revisión del 29/12 (T.v2: una
     anterior): el panel de una casa, el generador por sus KW, el tankless y por dónde van tres tubos. Un riser ya dibujado guarda la suya (g.G.pared), y así no sale viejo ni se le cambia nada */
  var PARED = 3;
  function arbol(M, nv) {
    var T = { M: M, viejo: nv < 1 ? 1 : 0, sinSpd: nv < 2 ? 1 : 0, v2: nv < 3 ? 1 : 0, N: [], E: [], raices: [], gens: [], gec: [], aereo: false, fach: [], raros: [], conPiso: false, faltaPiso: false, util: null }, s = M.serv || {}, juegos = typeof M.juegos === 'function' ? M.juegos : null;
    var KEY = { util: 'rd_util', disc: 'rd_disc', panel: 'rd_panel', xf: 'rd_xf', ats: 'rd_ats', gen: 'rd_gen', local: 'rd_disc', eq: 'rd_eq', lm: 'rd_eq', med: 'rd_med', rem: 'rd_med', banco: 'rd_med', ct: 'rd_ct' };
    function piso(v) { if (v == null || v === '') return null; if (/^R/i.test(v)) return AZOTEA; v = parseInt(v, 10); return isNaN(v) ? null : Math.max(1, v); }
    function item(k, clave, o) {
      var q, le = {}; o.k = k; o.clave = o.id = clave; o.key = KEY[k]; if (k === 'ct') o.k = 'med'; o.hijos = [];
      Object.keys(o.le || {}).forEach(function (c) { if (o.le[c] != null && o.le[c] !== '') le[c] = recorta(KEY[k], c, o.le[c]); }); o.le = le;
      q = ESP[o.dib.f] || (k === 'eq' ? { b: 0, lado: 1 } : {}); o.art0 = arte(o);
      if (o.dib.f !== 'corte') T.N.push(o);
      if (q.lado && !o.art0.entra.izq.length && o.art0.entra.der.length && k !== 'gen') { o.esp1 = 1; o.art0 = espejo(o.art0); }
      if (q.lado && !o.art0.entra.izq.length) q = { b: q.b, uno: 1 };
      if (q.uno && !o.art0.entra.arriba.length) q = o.art0.entra.izq.length ? { b: q.b, lado: 1 } : {};
      o.b0 = q.b != null ? q.b : o.dib.f === 'panel' ? Math.max(4, (o.dib.o.tipo === 'com' ? MONTA.panel : MONTA.casa) - o.art0.h) : o.dib.f === 'banco' ? MONTA.banco - o.art0.h : k === 'eq' && o.art0.h < 44 ? 30 : 0;
      o.lado = !!q.lado; o.uno = !!q.uno; o.losa = !!q.losa; o.esp = q; return o;
    }
    function cada(f) { function va(n, edi) { edi = ediDe(n, edi); f(n, edi); (n.hijos || []).forEach(function (h) { va(h, edi); }); } (M.metros || []).forEach(function (m) { (m.hijos || []).forEach(function (n) { va(n, null); }); }); (M.sueltos || []).forEach(function (n) { va(n, null); }); }
    function ediDe(n, de) { return n.edi || (n.casa ? null : de) || null; }      // el edificio aparte donde va: el suyo o el de quien lo alimenta. `casa`: él dijo que va en la casa
    function pon(n, c, t) { if (t) n.le[c] = recorta(n.key, c, t); }
    function cuelga(p, h) { h.padre = p; p.hijos.push(h); }
    function arista(a, b, id, o) { o.de = a; o.a = b; o.id = id; T.E.push(o); return o; }
    function pega(o, R) { var t = tubos(R, juegos), k; for (k in t) o[k] = t[k]; return o; }
    function tipico(n) { var m = /TYPICAL OF (\d+)/.exec(n.extra || ''); return m ? +m[1] : 0; }
    var ac = String(s.acom || ''), tip = /OVERHEAD|AERIAL/i.test(ac) ? 'poste' : /UNDERGROUND|LATERAL/i.test(ac) ? 'padmount' : '', metros = M.metros || [], u = null, serv = null, vivienda = M.edificio === 'casa';
    // hasta qué piso llega, y si hay algo en la azotea (un RTU sin piso va ahí)
    var alto = 1, arriba = false; cada(function (n, edi) { var p = piso(n.piso); if (edi) return; if (p === AZOTEA || p == null && n.tipo === 'equipo' && claseEq(n.nom) === 'rtu') arriba = true; else if (p != null) alto = Math.max(alto, p); });      // (un edificio aparte es de un solo piso, y su techo no es el de la casa)
    T.aereo = tip === 'poste'; T.casa = (M.edificio ? vivienda : esCasa(M)) && alto <= 3; T.plano = arriba;      // (con más de 3 pisos, el edificio de siempre)
    var tres = esTres(s.volts) || !/\d/.test(s.volts || '') && metros.some(function (m) { return (m.hijos || []).some(function (h) { return esTres(h.volts); }); });
    if (metros.length) {
      u = T.util = item('util', 'util', { piso: 1, zona: 'izq', dib: { f: tip === 'poste' ? (s.ptx ? 'poste' : 'poste_solo') : !tip ? 'corte' : tres ? 'padmount3' : 'padmount1', o: {} }, le: { nom: 'UTILITY', volts: s.volts, acom: s.acom || 'SERVICE TYPE: ' + V } });
      T.raices.push(u); serv = pega({ clase: 'serv', ocpd: '-', ckt: '' }, s.cond); if (s.condEx) serv.ex = 1;
    }
    function copiaServ() { var k, o = {}; for (k in serv) o[k] = serv[k]; if (!o.d) o.d = 2.375; return o; }
    // del medidor para adentro es otro tramo: su hilo y su tubo son los que él dijo, no los de la compañía
    function tramoServ(cond) { var o = pega({ clase: 'serv', ocpd: '-', ckt: '', tramo: 1 }, cond); if (!o.d) o.d = 2.375; return o; }
    // la corriente de falla sale una sola vez, en el equipo del servicio. El protector, donde diga la app; en una vivienda sin contestar, ahí mismo
    function delServicio(n) { if (T.sFalla) return; T.sFalla = 1; pon(n, 'falla', 'AVAILABLE FAULT CURRENT: ' + (s.falla || V)); if (vivienda && !s.spd && !s.spdNo) pon(n, 'spd', 'SPD: ' + V); }

    /* LO QUE HACE el equipo del servicio. En una vivienda, si se sabe que va afuera, es también el desconectivo de emergencia (NEC 230.85) */
    function rolServ(afuera) { return (afuera && (T.casa || vivienda) ? 'EMERGENCY DISCONNECT, ' : '') + 'SERVICE DISCONNECT'; }
    /* NEUTRO Y TIERRA: se unen una sola vez, en el desconectivo del servicio, y de ahí para abajo van separados (NEC 250.24, 408.40). Solo en una casa, y solo si se sabe cuál es ese desconectivo.
       Detrás de un transformador no se dice: ahí la unión es otra (250.30) */
    function unionNG() { return T.casa ? 'N-G BOND HERE ONLY' : ''; }
    function yaServ(z) { for (; z; z = z.padre) if (z.k === 'disc' && z.serv || /SERVICE DISCONNECT/.test(z.le.rol || '')) return true; return false; }      // ¿lo de arriba ya es el desconectivo del servicio? Entonces lo de abajo no es otro
    function ngDe(n, padre) {
      var z; if (!T.casa || n.xf) return ''; if (/SERVICE EQUIPMENT/.test(n.extra || '') && !yaServ(padre)) return unionNG();
      for (z = padre; z; z = z.padre) { if (z.k === 'xf') return ''; if (/^N-G BOND/.test(z.le.ng || '')) return 'SEPARATE N AND G'; } return '';
    }
    function spdT(t) { return t ? 'SPD' + (/^TYPE:/.test(t) ? ', ' : ': ') + t : ''; }      // el protector, en el equipo que diga la app: un panel, el desconectivo del servicio, el meter-main, el ATS o el main del banco
    function partes(t, quita) { return String(t || '').split(/\s*\u00b7\s*/).filter(function (q) { return q && !quita.test(q); }); }
    var EXIST = 'EXISTING, TO REMAIN';

    function panelDib(n) {
      var A = amps(n.main), H = (n.hijos || []).filter(function (h) { return h.tipo !== 'libre'; }), nH = H.length, t3 = esTres(n.volts), casa = !t3, m = /(\d+)\s*SPACES/.exec(n.extra || ''), esp = +n.esp || (m ? +m[1] : casa ? 30 : 42), nom = T.casa && casa && !T.v2 ? '' : String(n.nom || '');      // (en una casa de 120/240 V es el panel de siempre, se llame como se llame: a un MDP le salía un gabinete de piso, con una losa que chocaba con el gutter)
      if (t3 && A >= 1000 || /\bSWBD|\bSWGR|SWITCHBOARD|SWITCHGEAR/.test(nom)) return { f: 'tablero', o: { sec: nH > 24 || A >= 3000 ? 3 : nH > 6 || A >= 1200 ? 2 : 1, feeders: nH ? H.map(function (h) { return amps(h.brk && h.brk.t) || 60; }).sort(function (a, b) { return b - a; }).slice(0, 60) : null } };
      if (t3 && A >= 400 || /\b(MDP|MSB|MDS)\b|MAIN DIST/.test(nom)) return { f: 'mdp_puerta', o: {} };
      return { f: 'panel', o: { tipo: casa ? 'casa' : 'com', esp: Math.max(6, Math.min(casa ? 60 : 84, esp + esp % 2)), fases: t3 ? 3 : 1 } };
    }
    /* un panel o un equipo, con lo que lleva delante (transformador, ATS, desconectivo a la vista). q: el tubo que le llega · afu: sale del servicio y va afuera, en la fachada · idE: el id de ese
       tubo, si no es el de un feeder */
    function nodo(n, padre, pis0, q, afu, idE) {
      var p = piso(n.piso), pd, sitio = [], it, x, g, tp = tipico(n), c, aire, fuera, L = null, i = n.id, idF = idE || 'f:' + i, eq = n.tipo === 'equipo', zona, D, edi = ediDe(n, padre && padre.edi), abre = !!edi && !(padre && padre.edi && padre.edi.b === edi.b), mm = !eq && (n.disc || {}).modo === 'mm', ats = mm ? null : n.ats, se = !!(ats && ats.se), serv = /SERVICE EQUIPMENT/.test(n.extra || '') && !yaServ(padre);
      if (p != null) T.conPiso = true; else { if (!T.casa) T.faltaPiso = true; p = pis0; }
      if (q && tp > 1) q.tip = tp; if (q && n.fdrEx) q.ex = 1;
      if (eq) { c = claseEq(n.nom); if (T.casa && !T.v2 && /TANKLESS/i.test(n.nom || '')) c = 'tankless'; aire = /condensador|chiller|rtu/.test(c) || T.casa && /\bPOOL\s+(PUMP|HEATER|EQUIP)|\bPISCINA\b/i.test(n.nom || ''); fuera = n.ext != null ? !!n.ext : aire; if (c === 'rtu' && piso(n.piso) == null) { if (edi) fuera = true; else p = AZOTEA; } } else fuera = !!n.ext;
      /* DÓNDE SE DIBUJA (pd). En una casa, lo que va afuera sale siempre abajo, en el patio o en la pared: nunca adentro del piso de quien lo alimenta. Y un edificio aparte tiene un solo piso: lo de su
         techo sale en su patio. Si él dijo un piso o el techo y no se puede dibujar ahí, lo dice su nota, y la ventana (T.raros) */
      pd = p; if (T.casa && edi) { if (p === AZOTEA) fuera = true; pd = 1; if (piso(n.piso) === AZOTEA) sitio.push('ON ROOF'); } else if (T.casa && p !== AZOTEA && (fuera || afu)) pd = 1;
      if (T.casa && pd !== p && piso(n.piso) != null) { if (p !== AZOTEA && p > 1) sitio.push('LEVEL ' + p); if (sitio.length) T.raros.push({ id: i, nom: n.nom, q: p === AZOTEA ? 'techo' : edi ? 'piso' : 'afuera', p: p, en: edi ? edi.n : '' }); }
      if (eq && n.ext && (T.casa ? sitio.length && p !== AZOTEA : p > 1 && p !== AZOTEA)) sitio.push('OUTDOORS');
      zona = afu ? 'fach' : fuera && pd === 1 ? 'der' : 'int';
      function mete(o) { cuelga(padre, o); if (o.zona === 'fach') T.fach.push(o); }
      if (n.xf) {
        x = item('xf', 'x:' + i, { piso: pd, zona: afu ? 'fach' : 'int', edi: edi, dib: { f: kvaClave(n.xf.kva), o: {} }, sds: 1, le: { nom: 'XFMR', kva: n.xf.kva, volts: n.xf.volts, tierra: n.xf.gec } });
        mete(x); arista(padre, x, idF, q); padre = x; q = pega({ clase: 'sec', ocpd: '-', ckt: '' }, n.xf.sec); idF = 's:' + i; if (tp > 1) q.tip = tp;
      }
      if (ats) {      // se: es el desconectivo del servicio (SE rated), y entonces la unión y la tierra van en él
        x = item('ats', 'a:' + i, { piso: se || T.casa && (edi || ats.ext === 1) ? 1 : p, zona: ats.ext === 0 ? 'int' : se || afu || ats.ext === 1 && padre && padre.zona === 'fach' ? 'fach' : ats.ext === 1 ? 'der' : 'int', edi: edi, serv: se ? 1 : 0, dib: { f: amps(ats.t) > 200 ? 'ats400' : !esTres(n.volts) ? 'ats_casa' : 'ats200', o: {} },
          le: { nom: 'ATS', t: ats.t, donde: ats.ext === 0 || ats.ext === 1 ? '' : 'LOCATION: ' + V, rol: se ? 'SE RATED: ' + rolServ(ats.ext === 1) : '', spd: spdT(ats.spd), ng: se ? unionNG() : '' } }); x.conSpd = !!ats.spd;
        if (se) { delServicio(x); T.gec.push({ n: x }); } if (padre) { mete(x); arista(padre, x, idF, q); } else T.raices.push(x);
        g = item('gen', 'g:' + i, { piso: 1, zona: 'der', dib: { f: (T.casa && !T.v2 && !esTres(n.volts) ? !(kwDe(ats.gen) > 60) : x.dib.f === 'ats_casa') ? 'gen_casa' : 'gen', o: {} }, le: { nom: 'GENERATOR', kw: ats.gen } });
        T.gens.push(g); g.para = x; g.cara = ats.cara; g.ruta = ats.ruta || ''; arista(g, x, 'g:' + i, mez(pega({ clase: 'gen', ocpd: ats.gbrk || 'GEN. BRKR: ' + V, ckt: '' }, [].concat(ats.gfdr || V)), { nota: 'CONTROL WIRING: ' + (ats.ctl || V) }));
        padre = x; q = pega({ clase: 'sal', ocpd: '-', ckt: '' }, ats.sec); idF = 'as:' + i; if (tp > 1) q.tip = tp;
      }
      if (eq) {
        // (localEx: su desconectivo también es existente. Sin decirlo, el que ya está es el equipo, y él sale nuevo)
        D = n.localInt ? 'INTEGRAL DISC.' : n.local ? 'DISC.: ' + n.local : n.localNo ? '' : 'DISC. IN SIGHT: ' + V;
        if (n.local && !n.localInt) { L = item('local', 'l:' + i, { piso: pd, zona: zona, edi: edi, dib: { f: descClave(amps(n.local)), o: {} }, le: {}, ex: n.ex && n.localEx }); mete(L); arista(padre, L, idF, q); }
        it = item('eq', 'e:' + i, { piso: pd, zona: zona, edi: edi, dib: { f: c, o: n.localInt && /^(ascensor|bomba_incendio|vfd)$/.test(c) ? { disc: true } : {} }, ex: n.ex, le: { nom: n.nom, carga: n.main, disc: D, est: n.ex ? (L && n.localEx ? 'BOTH ' : '') + EXIST : '', extra: partes(n.extra, /^INTEGRAL DISC\.$/).concat(sitio).join(' \u00b7 ') } }); it.cara = n.cara;      // (cara: de qué lado de la casa dijo él que queda. S, el de la compañía; F, el otro)
        if (L) { cuelga(L, it); it.local = L; L.para = it; arista(L, it, 'w:' + i, { clase: 'lat', d: q.d, sets: 1, juegos: 1, cable: q.cable }); } else { mete(it); arista(padre, it, idF, q); }
        return it;
      }
      var tr = (n.fdr || []).filter(function (t) { return /^TRANSFORMER:/.test(t); })[0], lib = (n.hijos || []).filter(function (h) { return h.tipo === 'libre'; }).map(function (h) { return [h.nom + ' ' + ((h.brk || {}).t || ''), (h.brk || {}).ckt].filter(Boolean).join(', '); }), mlo = /MLO/.test(n.main || ''), le;
      le = { nom: n.nom, main: n.main, volts: n.volts, extra: partes(n.extra, /^(SERVICE EQUIPMENT|EXISTING)$/).concat(sitio, n.ext ? 'OUTDOORS' : []).join(' \u00b7 '), aic: n.aic, est: n.ex ? EXIST : '', trafo: tr || '', spd: spdT(n.spd), lib: lib.join(' \u00b7 ') };
      if (mm) { if (mlo) le.disc = 'MAIN: ' + V; else { le.rol = rolServ(true); le.ng = unionNG(); } }      // el meter-main que dice MLO: no se sabe cuál es su main, y no es todavía el desconectivo de nadie
      else { if (serv) le.rol = rolServ(n.ext); le.ng = ngDe(n, padre); if (T.casa && abre && mlo) le.disc = 'BUILDING DISCONNECT: ' + (edi.d || V); }
      it = item('panel', 'p:' + i, { piso: pd, zona: zona, edi: edi, serv: mm || serv ? 1 : 0, dib: mm ? { f: 'metermain' + (amps(n.main) > 200 ? '400' : '200'), o: T.aereo ? {} : { hub: false } } : panelDib(n), ex: n.ex, tip: tp, le: le }); it.conSpd = !!n.spd;
      if (padre) { mete(it); arista(padre, it, idF, q); } else T.raices.push(it);
      if (ats && ats.lm && T.casa) { L = item('lm', 'k:' + i, { piso: pd, zona: zona, edi: edi, dib: { f: 'modulo_cargas', o: {} }, le: { nom: 'LOAD MGMT MODULE', extra: ats.lm, nota: 'CONTROL WIRING: ' + V } }); mete(L); L.pega = it; arista(it, L, 'w:k' + i, { clase: 'lat', d: 1.05, sets: 1, juegos: 1 }); }
      (n.hijos || []).forEach(function (h) { if (h.tipo !== 'libre') nodo(h, it, p, pega({ clase: 'fdr', ocpd: h.brk ? h.brk.t : V, ckt: h.brk && h.brk.ckt || 'CKT: ' + V }, (h.fdr || []).filter(function (t) { return !/^TRANSFORMER:/.test(t); }))); });
      return it;
    }
    // un panel que sale de m (su medidor, o el banco): con su desconectivo aparte, si lo lleva
    function raizDe(n, m) {
      function tramo(k) { if (n.tramoEx) k.ex = 1; return k; }      // (el hilo que le llega del medidor también es existente)
      var d = n.disc || {}, q, it, D, tp = tipico(n), en = m, conMain = m.k === 'banco' && !!ba && !!ba.main;      // conMain: el desconectivo del servicio es el main del banco, y de ahí para abajo son feeders
      if (n.ats && n.ats.se && d.modo !== 'mm') return nodo(n, m, 1, tramo(tramoServ(d.cond)), !!n.ext);      // manda el ATS: es el desconectivo del servicio
      if (d.modo === 'mm') { it = nodo(n, m, 1, copiaServ(), true, 'sv:' + m.mn); delServicio(it); T.gec.push({ n: it }); return it; }      // el panel es el meter-main: el medidor va adentro
      if (d.modo === 'aparte') {
        D = item('disc', 'd:' + n.id, { piso: 1, zona: d.ext === 0 ? 'int' : 'fach', dib: { f: descClave(amps(d.t) || 200), o: {} }, ex: d.ex, serv: conMain ? 0 : 1, tip: tp,
          le: { nom: conMain ? 'DISCONNECT' : 'SERVICE DISCONNECT', t: d.t, donde: d.ext === 0 || d.ext === 1 ? '' : 'LOCATION: ' + V, rol: !conMain && d.ext === 1 && (T.casa || vivienda) ? 'EMERGENCY DISCONNECT' : '', est: d.ex ? EXIST : '', spd: spdT(d.spd), ng: conMain ? '' : unionNG(), tip: tp > 1 ? 'TYPICAL OF ' + tp : '' } });
        cuelga(m, D); if (D.zona === 'fach') T.fach.push(D); q = tramo(tramoServ(d.cond)); if (conMain) { q.clase = 'fdr'; q.ocpd = d.bk || V; delete q.tramo; } q = arista(m, D, 'd:' + n.id, q); if (tp > 1) q.tip = tp;      // (bk: su breaker en el banco)
        delServicio(D); en = D; q = pega({ clase: 'fdr', ocpd: String(d.t || V).replace(/^RATING: /, '').replace(/,\s*(NEMA\s*)?(1|3R|4X?|12)$/, ''), ckt: '' }, n.fdr);
      } else if (m.k === 'banco' && !conMain && d.modo === 'main') q = tramoServ(d.cond);      // sin main en el banco, el hilo que llega a su main es el del servicio: no hay breaker delante
      else if (m.k === 'banco' || d.modo === 'combo') q = pega({ clase: 'fdr', ocpd: String((conMain && d.modo === 'main' ? d.bk : d.t) || V).replace(/^RATING: /, ''), ckt: '' }, d.modo === 'combo' || conMain && !d.modo ? n.fdr : d.cond);
      else q = tramoServ(d.cond);
      if (d.modo === 'main') tramo(q);
      it = nodo(n, en, 1, q, !!n.ext && en.zona === 'fach'); if (conMain) en = m; else if (!d.modo && !yaServ(m)) pon(it, 'disc', 'SERVICE DISC.: ' + V);      // (saliendo de un meter-main, el desconectivo ya se sabe)
      if (d.modo !== 'aparte' && m.k !== 'banco' && !m.serv) { delServicio(it); en = it; }
      if (n.gec && !T.gec.some(function (g) { return g.n === en; })) T.gec.push({ n: en });
      return it;
    }
    var B, nM = M.medidores || suma(metros, function (m) { var x = /TYPICAL OF (\d+)/.exec((m.t2 || '') + ' ' + (m.hijos || []).map(function (h) { return h.extra; }).join(' ')); return x ? +x[1] : 1; }), ba = M.banco;
    if (metros.length && nM > 1) {      // varios medidores: el banco. Su main, y los breakers junto a cada medidor, solo si él los dijo
      B = item('banco', 'm:banco', { piso: 1, zona: 'fach', serv: 1, ex: metros.every(function (m) { return m.ex; }), dib: { f: 'banco', o: { n: Math.min(99, nM), main: !!(ba && ba.main), brk: metros.every(function (m) { return (m.hijos || []).length > 0 && m.hijos.every(function (h) { return (h.disc || {}).modo === 'combo' || ba && ba.main && !!(h.disc || {}).bk; }); }) } },
        le: { nom: 'METER BANK', t: '(' + nM + ') METERS', est: metros.every(function (m) { return m.ex; }) ? EXIST : '', main: !ba ? 'MAIN: ' + V : ba.main ? (ba.datos || [])[0] : '', volts: ba && ba.main ? (ba.datos || [])[1] : '', rol: ba && ba.main ? rolServ(true) : '', spd: spdT(ba && ba.spd), ng: ba && ba.main ? unionNG() : '' } });
      cuelga(u, B); T.fach.push(B); arista(u, B, 'sv:banco', copiaServ()); delServicio(B);
      metros.forEach(function (m) { (m.hijos || []).forEach(function (n) { raizDe(n, B); }); });
    } else metros.forEach(function (m) {
      var mm = (m.hijos || []).filter(function (x) { return (x.disc || {}).modo === 'mm'; })[0], raizM; if (mm) { u.mn = m.n; raizM = raizDe(mm, u); (m.hijos || []).forEach(function (n) { if (n !== mm) raizDe(n, raizM); }); return; }
      var H = m.hijos || [], h = H.filter(function (x) { return (x.disc || {}).modo === 'combo'; })[0] || H[0] || {}, d = h.disc || {}, A = amps(d.t) || amps(h.main) || 200, combo = d.modo === 'combo', ct = !combo && s.ct === 'si', rem = null, q, nD = T.fach.length;
      if (ct) rem = item('rem', 'm:' + m.n, { piso: 1, zona: 'fach', ex: m.ex, dib: { f: 'meter200', o: { hub: false } }, le: { nom: m.t || 'UTILITY METER', tip: m.t2, est: m.ex ? EXIST : '' } });
      q = item(ct ? 'ct' : 'med', (ct ? 'c:' : 'm:') + m.n, { piso: 1, zona: 'fach', serv: combo ? 1 : 0, ex: m.ex && !ct, dib: ct ? { f: 'ct', o: { medidor: false } } : { f: (combo ? 'metermain' : 'meter') + (A > 200 ? (combo ? '400' : '320') : '200'), o: T.aereo ? {} : { hub: false } },
        le: ct ? { nom: 'CT CABINET', nota: 'METER CONDUIT AND WIRING: ' + V } : combo ? { nom: 'METER-MAIN', disc: H.filter(function (x) { return (x.disc || {}).modo === 'combo'; }).length > 1 ? 'MAIN: ' + V : d.t, tip: m.t2, rol: rolServ(true), est: m.ex ? EXIST : '', spd: spdT((H.filter(function (x) { return (x.disc || {}).spd; })[0] || { disc: {} }).disc.spd), ng: unionNG() }
          : { nom: m.t || 'UTILITY METER', tip: m.t2, est: m.ex ? EXIST : '', ct: s.ctPide && !s.ct ? 'CT CABINET: ' + V : '' } });      // (de un combo que alimenta a varios, los amperes del primero no son su main)
      cuelga(u, q); arista(u, q, 'sv:' + m.n, copiaServ()); if (rem) { rem.padre = q; arista(q, rem, 'w:m' + m.n, { clase: 'lat', d: 1.66, sets: 1, juegos: 1 }); }
      if (combo) delServicio(q);
      (m.hijos || []).forEach(function (n) { raizDe(n, q); });
      T.fach.splice.apply(T.fach, [nD, 0].concat(rem ? [rem, q] : [q]));
    });
    (M.sueltos || []).forEach(function (n) { pon(nodo(n, null, 1, null), 'de', 'FED FROM: ' + V); });
    [['ats', 'ATS-'], ['gen', 'GENERATOR G-'], ['xf', 'XFMR T-']].forEach(function (b) { var l = T.N.filter(function (n) { return n.k === b[0]; }); if (l.length > 1) l.forEach(function (n, i) { n.le.nom = b[1] + (i + 1); }); });
    T.varN = s.varN || 0; T.tierra = { gec: s.gec ? 'GEC: ' + s.gec : 'GEC: ' + V, ele: s.varillas || 'ELECTRODES: ' + V };
    B = T.N.filter(function (n) { return n.k === 'disc' && n.hijos.length; }); if (B.length > 1) B.forEach(function (n) { n.varios = T.N.filter(function (z) { return z.clave === 'p:' + n.clave.slice(2); })[0] || n.hijos[0]; });      // con dos desconectivos del servicio se dice de cuál panel es cada uno
    B = T.N.filter(function (n) { return /^N-G BOND/.test(n.le.ng || ''); }); if (B.length > 1 || T.N.some(function (n) { return n.k === 'panel' && /^(SERVICE DISC\.|FED FROM):/.test(n.le.disc || n.le.de || ''); })) B.forEach(function (n) { n.le.ng = 'N-G BOND HERE'; });      // y con dos, la unión va en cada uno. Si de otro panel no se sabe su desconectivo, o de dónde viene, tampoco se dice que esta es la única
    extras(T, s, tip);
    ordena(T); numera(T);
    return T;
  }
  /* LO QUE LLEVA LETRAS Y NO ES UN EQUIPO DEL ÁRBOL: el gutter, la cajita del SPD, la caja de la compañía y la tierra de cada edificio aparte. Solo en una casa, y solo si alguien lo dijo. T.extra: [{ clave, key, le }] */
  function extras(T, s, tip) {
    var ats, ya = {}; T.extra = []; T.eds = []; if (!T.casa) return;
    function pon(clave, key, le) { var r = {}; Object.keys(le).forEach(function (c) { if (le[c]) r[c] = recorta(key, c, le[c]); }); T.extra.push({ clave: clave, key: key, le: r }); }
    ats = T.N.filter(function (n) { return n.k === 'ats' && n.serv && n.zona === 'fach'; })[0];
    if (s.gut && ats && T.fach.some(function (n) { return n.k === 'panel' && n.padre === ats; })) { T.gut = 1; pon('gut', 'rd_eq', T.viejo ? { nom: 'WIREWAY (GUTTER)', carga: s.gutT || 'SIZE: ' + V, nota: 'CARRIES METER TO ATS (LINE) AND ATS TO PANEL (LOAD)' } : { nom: 'GUTTER', carga: s.gutT || 'SIZE: ' + V }); }
    /* sus dos tubos son niples cortos: no llevan número. Lo que dicen va en la nota del gutter, y el dato sigue viviendo en cada uno */
    if (T.gut && !T.viejo) T.E.forEach(function (q) { if (q.a === ats && q.de.zona === 'fach' || q.de === ats && q.a.k === 'panel' && q.a.zona === 'fach') q.gut = 1; });
    /* el protector contra picos (SPD), si él dijo que lo hay: su cajita, pegada al equipo que lo lleva. Sin número: lo que dice va en la nota de ese equipo */
    if (T.gut && !T.sinSpd) T.N.forEach(function (n) { if (n.conSpd && (n === ats || n.k === 'panel' && n.padre === ats && n.zona === 'fach')) pon(n.spdK = 'spd:' + n.clave, 'rd_eq', { nom: 'SPD' }); });
    if (s.sube && tip === 'padmount') { T.sube = 1; pon('caja', 'rd_eq', { nom: 'UTILITY PULL BOX' }); }
    T.N.forEach(function (n) { var b = n.edi; if (!b || ya[b.b]) return; ya[b.b] = 1; T.eds.push(b); pon('tierra:b:' + b.b, 'rd_tierra', { gec: 'GEC: ' + (b.gt || V), ele: b.g === 'zap' ? 'CONCRETE-ENCASED ELECTRODE' : b.g === 'var' ? 'GROUND RODS' : 'ELECTRODES: ' + V }); });
  }
  function esCasa(M) {      // cómo se dibuja si no se sabe qué es: una casa si es un medidor o dos, todo monofásico y sin pisos de arriba
    var P = [], ok = true; function va(n) { P.push(n); (n.hijos || []).forEach(va); } (M.metros || []).forEach(function (m) { (m.hijos || []).forEach(va); }); (M.sueltos || []).forEach(va);
    P.forEach(function (n) { if (n.tipo === 'panel' && (esTres(n.volts) || /TYPICAL/.test(n.extra || ''))) ok = false; if (n.piso != null && n.piso !== '' && +n.piso !== 1) ok = false; if (n.xf) ok = false; });
    return ok && P.length > 0 && P.filter(function (n) { return n.tipo === 'panel'; }).length <= 6 && (M.medidores || (M.metros || []).length) <= 2 && !esTres((M.serv || {}).volts) && P.some(function (n) { return n.tipo === 'panel' && /120\/240|120\/208/.test(n.volts || ''); });
  }

  /* ================================================================== el orden, una sola vez y sin mirar el papel */
  function ordena(T) {
    function mudo(n) { return n.hijos.some(function (h) { return h.piso !== n.piso || mudo(h); }); }
    /* en un mismo piso: primero los hermanos que se quedan, después los que tienen algo en otro piso. Así lo que sube no corta a los tubos de los demás */
    T.N.forEach(function (n) {
      if (n.k === 'util') return; n.hijos = n.hijos.map(function (h, i) { return { h: h, i: i, c: h.piso === n.piso && mudo(h) ? 1 : 0 }; }).sort(function (a, b) { return a.c - b.c || a.i - b.i; }).map(function (z) { return z.h; });
    });
    /* los que salen de la pared de afuera: primero los del equipo que queda más cerca */
    var D = [], raices = []; function va(n) { D.push(n); n.hijos.forEach(va); }
    T.fach.slice().reverse().forEach(function (f) { f.hijos.forEach(function (h) { if (T.fach.indexOf(h) < 0) raices.push(h); }); });
    T.raices.forEach(function (r) { if (r.k !== 'util') raices.push(r); });
    raices.forEach(va); T.DFS = D;
    T.izq = T.N.filter(function (n) { return n.k === 'util'; });
    T.der = D.filter(function (n) { return n.piso === 1 && n.zona === 'der'; });
    T.der = T.der.filter(function (n) { return n.k === 'local' || n.local; }).concat(T.der.filter(function (n) { return n.k !== 'local' && !n.local; }), T.gens);
    T.pisos = [1]; T.N.forEach(function (n) { if (T.pisos.indexOf(n.piso) < 0) T.pisos.push(n.piso); }); T.pisos.sort(function (a, b) { return a - b; });
    T.enPiso = {}; T.pisos.forEach(function (p) { T.enPiso[p] = D.filter(function (n) { return n.piso === p && !(p === 1 && n.zona === 'der'); }); });
    /* muchos feeders de un mismo tablero: se dibujan agrupados */
    T.N.forEach(function (n) { if (n.k === 'util') return; var c = n.hijos.filter(function (h) { return T.fach.indexOf(h) < 0; }).length, lim = n.k === 'banco' ? 8 : T.casa ? 9 : Math.max(5, Math.min(9, Math.floor(n.art0.cuerpo.w / 4))); n.rack = c > lim ? 1 : 0; });
  }
  /* la numeración: el servicio primero y después cada feeder, en el orden en que cuelga. Cada tramo, su número */
  function numera(T) {
    var n = 0, orden = [], v = {}, i0 = {};      // (v: también las raíces; un ATS que no se sabe de dónde viene lo es, y el generador también llega a él)
    function va(it) { if (v[it.id]) return; v[it.id] = 1; T.E.filter(function (q) { return q.de === it; }).sort(function (a, b) { return it.hijos.indexOf(a.a) - it.hijos.indexOf(b.a); }).forEach(function (q) { orden.push(q); va(q.a); }); }
    T.raices.forEach(va); T.gens.forEach(va);
    orden.forEach(function (q, i) { i0[q.id] = i; });
    orden.sort(function (a, b) { return (a.clase === 'serv' ? 0 : 1) - (b.clase === 'serv' ? 0 : 1) || i0[a.id] - i0[b.id]; });
    orden.forEach(function (q) { if (q.clase !== 'lat' && !q.gut) q.n = ++n; });
    T.orden = orden;
  }

  /* ================================================================== lo que dice cada pieza. De aquí salen el dibujo y `letras`: si no fuera la misma cuenta, el dibujo recién hecho saldría viejo */
  function nombreDe(n) { return n.k === 'util' ? 'UTILITY' : n.k === 'disc' ? (n.serv ? 'SERVICE DISC.' : 'DISC.') + (n.varios ? ', ' + nombreDe(n.varios) : '') : n.k === 'local' ? nombreDe(n.hijos[0]) : n.le.nom || ''; }
  function filaDe(T, q) {
    var a = q.a.k === 'local' ? q.a.hijos[0] : q.a, nom = nombreDe(a), otro = T.N.some(function (z) { return z !== a && z.k === a.k && z.k !== 'local' && nombreDe(z) === nom && z.piso !== a.piso; });
    return { no: '', de: nombreDe(q.de), a: nom + (otro ? (a.piso === AZOTEA ? ', ROOF' : ', LVL ' + a.piso) : '') + (q.tip > 1 ? ' (1 PER UNIT, ' + q.tip + ' TOTAL)' : ''), bk: q.ocpd.replace(/^BRKR: /, ''), ckt: (q.ckt || '-').replace(/^CKT:? /, ''), hilo: q.hilo, tubo: q.tubo };
  }
  function dato(q) { return !!(q.n || q.gut); }      // los tubos que dicen algo: los que llevan número, y los dos del gutter, que lo dicen en la nota de él
  function nivelDe(T, p) { return p === AZOTEA ? 'ROOF' : T.conPiso || T.casa ? 'LEVEL ' + p : 'LEVEL ' + V; }
  // los datos que faltan, uno por uno: [{ k: la clave de la pieza ('t:' y su tubo, en un feeder), q: qué letra }]
  function faltanDe(T) {
    var L = []; function va(k, q, t) { if (/\(VERIFY\)/.test(t || '')) L.push({ k: k, q: q, t: t }); }
    function todas(n) { Object.keys(n.le).forEach(function (k) { va(n.clave, k, n.le[k]); }); }
    T.N.concat(T.util && T.N.indexOf(T.util) < 0 ? T.util : [], T.extra).forEach(todas); if (T.gec.length) todas({ clave: 'tierra', le: T.tierra });
    T.orden.forEach(function (q) { if (!dato(q)) return; var k = 't:' + q.id; va(k, 'bk', q.ocpd); va(k, 'ckt', q.ckt); va(k, 'hilo', q.hilo); if (q.hilo !== V || q.tubo !== V) va(k, 'tubo', q.tubo); va(k, 'nota', q.nota); });      // (sin el hilo ni el tubo es un solo dato, y su nota lo dice una vez)
    // y lo que falta en GENERAL NOTES
    if (hayAfuera(T) && !T.M.nema) L.push({ k: 'notas', q: 'nema', t: 'NEMA RATING: ' + V }); if (sinMaterial(T)) L.push({ k: 'notas', q: 'mat', t: 'CONDUCTOR MATERIAL: ' + V }); if (T.gens.some(function (g) { return !g.ruta; })) L.push({ k: 'notas', q: 'ruta', t: 'ROUTING: ' + V }); if (T.faltaPiso) L.push({ k: 'notas', q: 'pisos', t: 'LEVELS: ' + V }); return L;
  }
  var RE_MAT = /\b(AL|CU)\b/;
  function sinMaterial(T) { return !T.M.conductores && T.orden.some(function (q) { return dato(q) && /#/.test(q.hilo) && !RE_MAT.test(q.hilo); }); }      // algún hilo no dice si es de cobre o de aluminio
  function hayAfuera(T) { return T.fach.length > 0 || T.N.some(function (n) { return n.zona === 'der'; }); }
  function huecosDe(T) { return faltanDe(T).length; }
  /* GENERAL NOTES, una por renglón. Las de él (M.suyo.mas) van aparte, después. R: el dibujo ya hecho; sin él, todas las que podrían salir (para guardarles sitio) */
  function notasDe(T, G, R) {
    var M = T.M, A = ['DIAGRAM IS SCHEMATIC, NOT TO SCALE. EQUIPMENT SHOWN AT TYPICAL SIZES' + (T.gut && !T.viejo ? '.' : ', METERS ENLARGED FOR CLARITY.')], B = [], N = M.notas, h = huecosDe(T), O = T.orden.filter(dato), t, L, j;
    // (h: cuántos datos faltan. Con uno, la línea de los (VERIFY) va; `vistas` la quita cuando él los escribe todos)
    (typeof N === 'function' ? N(h) : h ? ['ITEMS MARKED ' + V + ' TO BE CONFIRMED BEFORE INSTALLATION.'] : []).forEach(function (t) { t = t.replace(/^\d+\.\s*/, ''); if (/^ITEMS MARKED/.test(t)) A.push(t); else if (!/^(DIAGRAM IS SCHEMATIC|DASHED OUTLINE)/.test(t)) B.push(t); });
    t = String(M.quita || '').toUpperCase().replace(/^\s*(EXISTING\s+)+/, '').replace(/[\s.]*(TO BE REMOVED[\s.]*)+$/, '').trim(); if (t) A.push('EXISTING ' + t + ' TO BE REMOVED.');
    if (G.modo === 'tabla') { L = RN().lista(T, 'tabla'); A = A.concat(RN().lineasTabla(L.u, L.nT, L.length, L.dicen, L.exs)); }
    if (hayAfuera(T)) A.push(M.nema ? 'OUTDOOR ENCLOSURES: NEMA ' + M.nema + ' U.O.N.' : 'OUTDOOR ENCLOSURES, NEMA RATING: ' + V + '.');
    if (T.util && !T.aereo || T.gens.length || O.some(function (q) { return RN().claseDe(T, q) === 'uf'; })) A.push('DASHED CONDUIT = UNDERGROUND.');
    if (T.casa && T.N.some(function (n) { return n.zona === 'int' && !n.edi && n.piso !== AZOTEA; })) A.push('HOUSE WALL SHOWN CUT AWAY TO SHOW THE EQUIPMENT INSIDE.');
    // (con lo que él puso, o vació, en «Existente»)
    if (T.N.some(function (n) { var q = (M.suyo || {})[n.clave]; return q && q.est != null ? !!q.est : n.ex; })) A.push('DASHED OUTLINE = EXISTING EQUIPMENT TO REMAIN.');
    A = A.concat(B);
    if (M.conductores) A.push('ALL CONDUCTORS ' + String(M.conductores).toUpperCase() + ' U.O.N.');
    else if (sinMaterial(T)) A.push('CONDUCTOR MATERIAL AND INSULATION WHERE NOT SHOWN: ' + V + '.');
    T.gens.forEach(function (g) { t = 'GENERATOR CONDUIT ROUTING: ' + (g.ruta || V).replace(/\.$/, '') + '.'; if (A.indexOf(t) < 0) A.push(t); });
    if (O.some(function (q) { return q.tip > 1; })) A.push('TYPICAL FEEDERS: ONE SET AND ONE CONDUIT PER UNIT.');
    if (!T.casa && T.N.some(function (n) { return n.rack; })) A.push('CONDUITS SHOWN GROUPED FOR CLARITY: ONE CONDUIT PER FEEDER U.O.N.');
    j = []; O.forEach(function (q) { if (q.juegos > 1 && (!R || q.juegos > 4 || q.sv === 1 && !(T.aereo && q.de.k === 'util')) && j.indexOf(q.juegos) < 0) j.push(q.juegos); });
    L = T.aereo && O.filter(function (q) { return q.de.k === 'util' && q.juegos > 1; })[0]; if (L) A.push('SERVICE MAST: ' + L.juegos + ' PARALLEL SETS, ONE SHOWN.');      // (del poste se dibuja una sola bajada, con su mufa)
    if (j.length) A.push((j.length > 1 ? 'PARALLEL SETS' : '(' + j[0] + ') PARALLEL SETS') + ': ONE SET SHOWN.');
    if (R ? O.some(function (q) { return q.m === 'cabo'; }) : !T.casa && T.N.length > 8) A.push('CONDUIT ENDING AT A NUMBER CONTINUES AT THE SAME NUMBER.');
    if (O.some(function (q) { return q.cable; })) A.push('SINGLE HEAVY LINE = CABLE, NO CONDUIT.');
    if (T.faltaPiso) A.push('EQUIPMENT LOCATIONS AND LEVELS: ' + V + '.');
    return A;
  }
  function suyas(T) { return ((T.M.suyo || {}).mas || []).join('\n'); }
  // todo junto: las de la app y, detrás, las de él
  function generales(le) { return [le.t, le.mas].filter(Boolean).join('\n'); }
  // lo que diría hoy cada pieza. Las vistas (los números, las notas numeradas y la tabla) no van: salen de aquí
  function letrasDe(T, G, R) {
    var L = {}; G = G || {};
    T.N.concat(T.util && T.N.indexOf(T.util) < 0 ? T.util : [], T.extra).forEach(function (n) { L[n.clave] = mez(n.le, {}); }); T.orden.forEach(function (q) { if (dato(q)) L['t:' + q.id] = RN().suyasT(RN().leTubo(T, q)); });
    if (T.gec.length) L.tierra = { gec: recorta('rd_tierra', 'gec', T.tierra.gec), ele: recorta('rd_tierra', 'ele', T.tierra.ele) };
    if (!T.casa) T.pisos.forEach(function (p) { L['piso:' + (p === AZOTEA ? 'R' : p)] = { t: nivelDe(T, p) }; });
    L.tit = { num: '1', nom: tituloDe(T), esc: 'NOT TO SCALE (N.T.S.)' };
    L.notas = { t: recorta('rd_notas', 't', notasDe(T, G, R).join('\n')) };
    return L;
  }
  function tituloDe(T) { return recorta('rd_tit', 'nom', T.M.titulo || 'ELECTRICAL RISER DIAGRAM'); }
  // la tabla de feeders: los tubos de la lista L, con su número
  function tablaDe(T, L) {
    var t = { tit: 'FEEDER SCHEDULE' }, Q = {}; T.orden.forEach(function (q) { Q['t:' + q.id] = q; });
    L.slice(0, L.nT).forEach(function (x, i) { var f = filaDe(T, Q[x.k]); f.no = String(i + 1); COLS.forEach(function (c) { t[x.k + '.' + c[0]] = recorta('rd_tabla', c[0], f[c[0]]); }); }); return t;
  }
  // el número de cada cosa, por su clave ('t:' y el tubo, o la del equipo). Los paneles que dicen lo mismo llevan el mismo
  function NUM(T, modo) { var k = 'num_' + modo; if (!T[k]) { T[k] = {}; RN().lista(T, modo).forEach(function (x, i) { [x.k].concat(x.m || []).forEach(function (c) { T[k][c] = i + 1; }); }); } return T[k]; }

  // el ancho que se le guarda al nombre de un equipo, con su holgura: con el acomodo congelado (G.an), un nombre que cambia y cabe en el sitio del de antes no corre a sus vecinos
  function holgado(n, w, G, poco) { var a = (G.an || {})[n.clave]; return (n.anN = a && a >= w ? a : Math.ceil((w + G.L * (poco || G.angosto ? 0.17 : 0.4)) * 10) / 10); }

  /* ================================================================== el trazado, a una escala (e = puntos por pulgada real) y un tamano de letra */
  function traza(T, G) {      // R.mal: por qué no se puede (y R.por); si no, R lleva todos los sitios, con el origen en el grade y el borde izquierdo
    var e = G.e, L = G.L, W = G.W, N = T.N, E = T.E, g = G.angosto ? 9 : 12, rb = Math.max(6, L * 0.86), RK = Math.max(6.6, Math.min(9.6, 11.5 * e)), LOSA = 5, PW = Math.max(4.5, Math.min(9, 6.5 * e)), pap = G.pap || Math.max(0.66, Math.min(1.5, W / 1130)),
      maxL = Math.max(G.angosto ? 46 : 60, L * (G.angosto ? 8 : 11.2)), dmin = G.dmin || 2.4, R = { e: e, L: L, rb: rb, G: G, T: T, mal: 0, por: [], PW: PW, RK: RK, LOSA: LOSA }, NP = T.pisos.length, filas = [], i;
    function mal(k, t) { R.mal += k; R.por.push(t); }
    function dw(q) { return q.cable ? 1.05 : Math.min(q.dv || 1e3, Math.max(dmin, (q.d || 0) * e)); }        // lo que se ve de ancho un tubo: en toda la hoja, tubo de dos lineas
    function sep(q) { return q.ap ? 1.2 : dw(q) * 0.35 + 2.4; }                                    // aire entre dos tubos en paralelo: que no se toquen sus conectores
    function anchoT(q) { if (q.trk) return RK; var s = q.sv || q.sets || 1; return s * dw(q) + (s - 1) * sep(q); }
    function esFach(n) { return n.zona === 'fach' && n.piso === 1; }

    /* --- un minimo de papel para lo que hay que reconocer: el medidor --- */
    N.forEach(function (n) {
      var a = n.art0, c = a.cuerpo, z = 1, f = n.dib.f;
      if (n.k === 'rem') z = Math.min(2.6, 26 * pap / (c.w * e)); else if (n.k === 'banco' && c.w < 20) z = Math.min(2.2, 34 * pap / (c.w * e)); else if (n.k === 'med' && f !== 'ct') z = Math.min(2.6, 31 * pap / (c.w * e));
      n.z = Math.max(1, z); n.art = n.z > 1 ? agranda(a, n.z) : a; n.b = n.z > 1 ? n.k === 'banco' ? Math.max(8, MONTA.banco - a.h * n.z) : Math.max(14, n.b0 + a.h / 2 * (1 - n.z)) : n.b0;
      n.pie = 0; n.enMuro = 0; if (G.bajo && n.k === 'panel' && n.dib.f === 'panel' && n.b > 7) n.b = Math.max(7, n.b - 18);
      if (n.k === 'panel' && n.zona === 'der' && n.b > 8) { if (T.der[0] === n) n.enMuro = 1; else n.pie = 1; }
      if (n.k === 'local' && n.para && (n.piso === AZOTEA || n.zona === 'der')) {      // afuera: en la pared si es el primero; si no, en su soporte de strut
        if (n.piso === 1 && T.der[0] === n) n.enMuro = 1;
        else { var q = n.para.art0, m = q.h - (q.entra.izq[0] || q.entra.arriba[0] || { y: q.h * 0.6 }).y; n.pie = 1; n.b = Math.max(12, Math.min(40, m - n.art.h * 0.2)); if (n.para.uno && (m = n.para.b0 + q.h - q.cuerpo.y - q.cuerpo.h) > 20) n.b = m - 2; }      // (uno de una sola boca que va en alto, como un cargador: a su altura)
      }
    });

    /* --- los pisos, de abajo hacia arriba; y despues los pedazos de pared que siguen debajo --- */
    function lista(p) { return p === 1 ? T.izq.concat(T.fach, T.enPiso[1], T.der) : T.enPiso[p]; }
    function monta(corte) {
      filas = []; T.pisos.forEach(function (p) { filas.push({ piso: p, k: 0, it: corte ? corte[p][0] : lista(p) }); });
      if (corte) T.pisos.forEach(function (p) { corte[p].slice(1).forEach(function (it, k) { filas.push({ piso: p, k: k + 1, it: it }); }); });
      filas.forEach(function (f, i) { f.i = i; f.redes = []; f.sig = f.ant = null; f.it.forEach(function (n, j) { n.t = f; n.j = j; }); });
      filas.forEach(function (f) { filas.forEach(function (h) { if (h.piso === f.piso && h.k === f.k + 1) { f.sig = h; h.ant = f; } }); });
    }
    /* el alto de un tubo recto entre dos vecinos, si se ven de costado; si no, null. `iz` = el gabinete que queda a la izquierda */
    function tramoLat(n, der) { var h = n.art.h; return der && n.esp.lev ? [n.b + h * 0.07, n.b + h * 0.34] : [n.b + Math.min(3, h * 0.12), n.b + n.art.cuerpo.h - 3]; }
    function altoNiple(iz, de, q) { var x = tramoLat(iz, true), y = tramoLat(de, false), m = Math.max(0, anchoT(q) / 2 / e - 2), lo = Math.max(x[0], y[0]) + m, hi = Math.min(x[1], y[1]) - m; return hi < lo + 1 ? null : Math.max(lo, Math.min(hi, (lo + hi) / 2)); }
    function arriba(a, b) { return !a.t.k && !b.t.k && a.t.i < b.t.i; }
    function modos() {
      N.forEach(function (n) { n.tp = []; n.bt = []; n.li = null; n.ld = []; n.cuello = 0; n.nip = null; n.nipR = 0; n.tkA = n.tkB = null; n.apr = 0; });
      E.forEach(function (q) {
        var a = q.de, b = q.a, iz, dr; q.latA = q.latB = ''; q.col = 0; q.xa = q.xb = null; q.trz = null; q.blk = null; q.red = null; q.redes = []; q.dv = 0; q.sv = a.k === 'util' && T.aereo && q.sets > 1 ? 1 : 0; q.ap = 0; q.enRack = 0;      // (la bajada del poste, una sola con su mufa)
       
        iz = a.t === b.t && a.j < b.j ? a : b; dr = iz === a ? b : a;
        if (a.k === 'util') q.m = T.aereo ? 'aereo' : a.dib.f === 'corte' ? 'corte' : 'sot';
        else if (b.k === 'rem') q.m = 'rem';
        else if (b.local === a) q.m = 'lat';
        else if (a.piso === 1 && b.piso === 1 && a.k === 'gen') q.m = 'sot';
        else if (esFach(a) && a.k !== 'banco' && a.t === b.t && Math.abs(a.j - b.j) === 1 && !b.lado && !b.uno && altoNiple(iz, dr, q) != null) { q.m = 'nip'; q.iz = iz; q.dr = dr; a.nip = altoNiple(iz, dr, q); a.nipQ = q; if (iz === b) b.nipR = 1; }
        else if (a.piso !== b.piso && (a.t.k || b.t.k) || a.piso === b.piso && a.t.k > b.t.k) q.m = 'cabo';
        else q.m = a.rack ? 'rack' : 'canal';
        if (q.m === 'canal' && arriba(a, b) && !a.lado && b.k !== 'eq' && b.k !== 'local' && E.filter(function (z) { return z.de === a && z.a.t === b.t && z.a.k !== 'eq' && z.a.k !== 'local'; }).length > 2) q.col = 1;      // tres o mas al mismo piso: suben juntos y se reparten arriba
        if (q.m === 'sot') { a.bt.push(q); b.bt.push(q); }
        else if (q.m === 'corte') b.bt.push(q);
        else if (q.m === 'aereo') b.tp.push(q);
        else if (q.m === 'lat') { a.bt.push(q); if (b.uno) b.cuello = 1; }
        else if (q.m === 'cabo') { q.enRack = a.rack && a.hijos.some(function (h) { return h.piso === a.piso && h.t.k >= a.t.k || !h.t.k && !a.t.k; }) ? 1 : 0; if (!q.enRack) pon(a, q, true, false); pon(b, q, true, true); }      // si el tablero lleva rack, sale por el rack
        else if (q.m === 'rack') { pon(b, q, !(b.piso === AZOTEA && a.piso !== AZOTEA), true); if (a.piso <= b.piso) { if (!a.tkA) a.tp.push(a.tkA = { trk: 1, de: a, a: {} }); } else if (!a.tkB) a.bt.push(a.tkB = { trk: 1, de: a, a: {} }); }
        else if (q.m === 'canal') { pon(a, q, a.piso <= b.piso, false); pon(b, q, q.col ? true : b.piso <= a.piso, true); }
      });
      T.gec.forEach(function (t, i) { t.q = t.q || { gec: 1, d: 0 }; t.m = t.n; while ((t.m.t.i > 0 || !T.fach.length && t.m.lado) && t.m.padre && t.m.padre.k !== 'util') t.m = t.m.padre; if (t.m.t.i > 0 || T.gec.slice(0, i).some(function (z) { return !z.fuera && z.m === t.m; })) { t.fuera = 1; return; } t.fuera = 0; t.m.bt.push(t.q); });
      /* los tubos se dibujan a su medida mientras quepan en el gabinete; si no, mas delgados (la hoja es N.T.S. y el tamano va escrito) */
      N.forEach(function (n) { if (n.uno) return; [n.tp, n.bt].forEach(function (l) {
        var w = n.art.cuerpo.w * e - 2, k = 0, x, t; if (!l.length) return; function tot() { return suma(l, function (q) { return q.gec ? 5 : boca2(q, n); }); }
        while ((t = tot()) > w && k++ < 60) { x = null; l.forEach(function (q) { if (!q.gec && !q.trk && !q.cable && dw(q) > dmin + 0.05 && (!x || dw(q) > dw(x))) x = q; }); if (!x) break; x.dv = Math.max(dmin, Math.min(dw(x) * 0.9, dw(x) - 0.3)); }
        if (tot() > w) l.forEach(function (q) { if ((q.sets || 1) > 1) q.ap = 1; });
        if (tot() > w) l.forEach(function (q) { if ((q.sets || 1) > 1 && suma(l, function (z) { return z.gec ? 3 : anchoT(z) + 0.8; }) > w) q.sv = 1; });
      }); });
      function pon(n, q, arr, ent) {
        if (n.lado) { if (ent || n.k === 'gen') { n.li = q; q[ent ? 'latB' : 'latA'] = 'i'; } else { n.ld.push(q); q.latA = 'd'; } return; }
        if (!arr && n.uno) { n.cuello = 1; n.li = q; q.latB = 'c'; return; }
        (arr ? n.tp : n.bt).push(q);
      }
    }

    /* --- cada equipo con su nombre, y pegado a él su numero (num, a w0 del nombre): cuanto ocupa a cada lado (l, r) y que tan alto llega --- */
    function col(n, abaOk) {
      var a = n.art, w = a.w * e, l = 0, r = w, ancho2 = n.k === 'util' || n.k === 'gen' || /chiller|rtu/.test(n.dib.f), blk, d, off, lx;
      n.max = r1(/chiller|rtu/.test(n.dib.f) ? L * 15.5 : n.serv && n.k !== 'panel' ? maxL * 1.5 : ancho2 ? maxL * 1.35 : n.k === 'eq' ? maxL * 1.1 : maxL); blk = n.blk = letrero(n.key, { s: L, m: n.max }, n.le); n.num = NUM(T, G.modo)[n.clave] || 0;
      if (n.num && blk.R.length) { n.w0 = blk.R[0].w; blk = n.blk = { R: blk.R, h: Math.max(blk.h, 2 * rb - 2), w: holgado(n, Math.max(blk.w, n.w0 + 4 + 2 * rb), G) }; }
      n.w = w; n.h = a.h * e; n.base = n.b * e; n.top = n.base + n.h; n.arr = n.top; n.offI = n.offD = 0; if (n.pie) { l = 8; r = w + 8; }
      if (n.li) { d = anchoT(n.li); n.offI = 6 + d / 2; l = Math.max(l, n.offI + Math.max(d / 2 + 1, rb + 1)); }
      if (n.ld.length) { d = suma(n.ld, anchoT) + 4 * (n.ld.length - 1); n.offD = 6 + anchoT(n.ld[0]) / 2; r = Math.max(r, w + 6 + d + 1); }
      n.pos = '';
      if (blk.R.length) {
        if (n.k === 'util' && T.aereo) { n.pos = 'pie'; n.lx = 34 * e; n.ly = blk.h + 12; r = Math.max(r, n.lx + blk.w); }
        else if (n.k === 'rem' && T.aereo) n.pos = n.base - 9 >= blk.h ? 'aba' : 'izq';      // (el medidor de al lado del CT cabinet: por encima le pasan los cables del poste)
        else if (!n.tp.length && !n.cuello && !(G.alLado && n.t.i > 0 && !n.lado && n.k !== 'eq')) n.pos = 'arr';
        else if (abaOk && !n.bt.length && !n.pie && n.base - 9 >= blk.h) n.pos = 'aba';
        else n.pos = n.nipR ? 'izq' : 'der';
        if (n.pos === 'arr') {
          var lim0 = -1e9, lim1 = 1e9, ai = !!n.li, ad = n.ld.length > 0, cx = (a.cuerpo.x + a.cuerpo.w / 2) * e;
          if (ai && ad && blk.w + 12 > w + n.offI + n.offD - anchoT(n.li)) { off = (blk.w + 12 + anchoT(n.li) - w) / 2; n.offI = Math.max(n.offI, off); n.offD = Math.max(n.offD, off); l = Math.max(l, n.offI + rb + 1); r = Math.max(r, w + n.offD + suma(n.ld, anchoT) + 4 * (n.ld.length - 1)); }
          if (ai) lim0 = -n.offI + Math.max(anchoT(n.li) / 2 + 6, !n.li.n ? 0 : rb + 4); if (ad) lim1 = w + n.offD - anchoT(n.ld[0]) / 2 - 6;
          lx = cx - blk.w / 2; lx = Math.min(Math.max(lx, lim0), Math.max(lim0, lim1 - blk.w));
          n.lx = lx; n.ly = n.top + 6 + blk.h; n.arr = n.ly; l = Math.max(l, -lx); r = Math.max(r, lx + blk.w); n.an = ai && !ad && lx > cx - blk.w / 2 + 1 ? 'i' : 'c';
        } else if (n.pos === 'aba') { n.lx = (a.cuerpo.x + a.cuerpo.w / 2) * e - blk.w / 2; n.ly = n.base - 6; l = Math.max(l, -n.lx); r = Math.max(r, n.lx + blk.w); n.an = 'c'; }
        else if (n.pos === 'izq') { n.lx = -6 - blk.w; n.ly = Math.max(n.top, blk.h + 3); l = Math.max(l, 6 + blk.w); n.an = 'd'; n.arr = Math.max(n.arr, n.ly); }
        else if (n.pos === 'der') { n.lx = w + (n.pie ? 13 : 6); n.ly = Math.max(n.top, blk.h + 3); if (n.nip != null) { d = anchoT(n.nipQ) / 2 + 4.5; n.ly = n.nip * e - d - blk.h > 3 ? n.nip * e - d : n.nip * e + d + blk.h; } r = Math.max(r, n.lx + blk.w); n.an = 'i'; n.arr = Math.max(n.arr, n.ly); }
      }
      if (n.cuello && n.li) n.arr = Math.max(n.arr, n.top + 11 + anchoT(n.li) / 2 + 3);
      n.l = l; n.r = r;
    }
    function columnas() {
      filas.forEach(function (f) {
        f.it.forEach(function (n) { col(n, true); });      // en una fila, todos los paneles con el rotulo del mismo lado
        if (f.it.some(function (n) { return n.k === 'panel' && n.pos === 'der' && !n.bt.length; })) f.it.forEach(function (n) { if ((n.k === 'panel' || n.k === 'ats') && n.zona === 'int') col(n, false); });
      });
    }
    function entre(a, b) { return E.filter(function (z) { return (z.de === a && z.a === b) || (z.de === b && z.a === a); })[0]; }
    function hueco(a, b) {      // aire entre dos vecinos
      var q = entre(a, b); if (!q) return g; if (q.m === 'rem') return 10; if (q.m === 'lat') return 12;
      if (q.m === 'nip') return Math.max(8, 2 * rb + 18 - (a.r - (a.art.cuerpo.x + a.art.cuerpo.w) * e) - (b.l + b.art.cuerpo.x * e));
      return g;
    }
    /* --- los letreros de los niveles: a la izquierda, en su franja --- */
    function nivel(p) {
      var z = L * 1.34; return suelto(parte(nivelDe(T, p), z, Math.max(74, L * 12.5), 1), z, 1);
    }
    // de un solo piso no se dice cuál: su letrero quedaba suelto en el aire, lejos del edificio
    var niv = {}, anchoNiv = 0; R.solo1 = T.pisos.filter(function (p) { return p !== AZOTEA; }).length < 2; T.pisos.forEach(function (p) { niv[p] = nivel(p); if (!R.solo1 || p === AZOTEA) anchoNiv = Math.max(anchoNiv, niv[p].w); }); R.nivel = nivel;
    R.anchoNiv = anchoNiv; var tit = T.izq.length && !T.aereo ? 0 : anchoNiv + 12;
    var nomP = 'EXTERIOR WALL ELEVATION', zP = L * 1.22; R.nomPared = nomP; R.zPared = zP;
    function dosP() { return parte(nomP, zP, Math.max(zP * 7, ancho(nomP, zP, 1) * 0.6), 1); } R.dosP = dosP;
    var anchoPared = Math.max.apply(null, dosP().map(function (t) { return ancho(t, zP, 1); })) + 16;
    var MF = 9, MI = 10, GM = 12;

    /* --- lo que no cabe en una pared se corta con MATCH LINE y sigue debajo --- */
    function anchoDe(l) { var s = 0, i; for (i = 0; i < l.length; i++) s += l[i].l + l[i].r + (i ? hueco(l[i - 1], l[i]) : 0); return s; }
    monta(null); modos(); columnas();
    /* la bajada del poste: de su transformador a la mufa, 24" por lo menos. Con menos, los cables se quiebran */
    function trasPoste(x) { var f = T.fach[0], u = T.izq[0]; return T.aereo && u && f ? Math.max(x, tit + u.l + 114 * e - MF - f.l - (f.art.cuerpo.x + f.art.cuerpo.w / 2) * e) : x; }
    var fach = T.fach, nz = trasPoste(tit + (T.izq.length ? anchoDe(T.izq) + 16 : 0)) + (fach.length ? Math.max(MF * 2 + anchoDe(fach), anchoPared + (T.aereo ? MF + fach[0].l + fach[0].w / 2 : 0)) + GM : 0) + PW, nd = PW + (T.der.length ? (T.der[0].enMuro ? 2 : 14) + anchoDe(T.der) : 0), corte = {}, hay = false;
    T.pisos.forEach(function (p) {
      var int = T.enPiso[p], u = [], c0, tot, lle = (G.lleno && G.lleno[p]) || 1, cu, S, m, ro, prob, ult = p === 1 ? nd : PW, pasan = p === 1 ? 0 : E.filter(function (q) { return q.m === 'canal' && !q.col && Math.max(q.de.piso, q.a.piso) > p && Math.min(q.de.piso, q.a.piso) < p; }).length * 9;
      int.forEach(function (n) { if (u.length && (((n.padre && (n.padre.k === 'xf' || n.padre.k === 'ats')) && u[u.length - 1].indexOf(n.padre) >= 0) || n.local)) u[u.length - 1].push(n); else u.push([n]); });
      c0 = W - nz - 2 * MI - pasan; tot = suma(u, function (b) { return anchoDe(b) + g; }) - g;
      if (tot <= (c0 - (p === 1 || T.der.length === 0 ? ult : PW + 4)) * lle) { corte[p] = [lista(p)]; return; }
      cu = u.map(anchoDe); hay = true;
      prob = function (ro) { var S = [[]], w = 0, cap = (c0 - 4) * ro * lle, i; for (i = 0; i < u.length; i++) { if (w && w + cu[i] + g > cap || !w && S.length === 1 && cu[i] > cap && ro < 1) { S.push([]); w = 0; cap = (W - 34) * ro; } S[S.length - 1] = S[S.length - 1].concat(u[i]); w += cu[i] + g; } if (p === 1 && w + nd + MI > W - 30) { S.push([]); } return S; };
      S = prob(1); m = S.length; for (ro = 0.95; ro > 0.5; ro -= 0.05) { var S2 = prob(ro); if (S2.length > m) break; S = S2; }      // pedazos parejos
      if (p === 1) { S[0] = T.izq.concat(fach, S[0]); S[S.length - 1] = S[S.length - 1].concat(T.der); }
      corte[p] = S;
    });
    if (hay) { if (T.pisos.length * 3 < suma(T.pisos, function (p) { return corte[p].length; })) { mal(100, 'demasiados pedazos'); R.fatal = 1; return R; } monta(corte); modos(); columnas(); }
    R.cortes = filas.length - NP; R.filas = filas; R.NP = NP;

    /* --- la fila de abajo: la compania, la pared de afuera, el edificio y lo que va a la derecha --- */
    var F0 = filas[0], int0 = F0.it.filter(function (n) { return T.izq.indexOf(n) < 0 && fach.indexOf(n) < 0 && T.der.indexOf(n) < 0; }), der0 = F0.it.filter(function (n) { return T.der.indexOf(n) >= 0; }), bx0 = 0, bx1 = 0, px0 = null, px1 = null, hayEd = int0.length > 0 || NP > 1 || filas.length > 1, cruza = null;
    if (fach.length && int0.length) cruza = E.filter(function (q) { return q.m === 'nip' && q.dr === int0[0] && fach.indexOf(q.iz) >= 0; })[0] || null;
    function coloca(ai, af, ax, cola) {
      var x = tit, k, n, y, q;
      T.izq.forEach(function (n) { n.x = x + n.l; x += n.l + n.r + 16 + ax; });
      if (fach.length) {
        px0 = x = trasPoste(x); x += MF;
        for (k = 0; k < fach.length; k++) { n = fach[k]; if (k) { q = entre(fach[k - 1], n); x += hueco(fach[k - 1], n) + (q && q.m === 'rem' ? 0 : q && q.m === 'nip' ? af * 0.45 : af); } n.x = x + n.l; x += n.l + n.r; }
        if (cruza) { n = cruza.iz; y = (n.r - (n.art.cuerpo.x + n.art.cuerpo.w) * e); x += Math.max(0, 2 * rb + 8 - y - MF); }
        px1 = Math.max(x + MF, px0 + anchoPared, T.aereo ? fach[0].x + (fach[0].art.cuerpo.x + fach[0].art.cuerpo.w / 2) * e + anchoPared - 4 : 0); if (T.varN > 1 && T.gec.length && !T.gec[0].n.t.i && fach.indexOf(T.gec[0].n) >= 0) px1 = Math.max(px1, T.gec[0].n.x + (T.gec[0].n.art.cuerpo.x + T.gec[0].n.art.cuerpo.w * (T.gec[0].n.k === 'banco' ? 1 : 0.5)) * e + 88 * e - (T.gec[0].n.k === 'banco' ? 8 : 0)); x = px1 + GM;
      }
      if (!hayEd) { der0.forEach(function (n, k) { if (k) x += hueco(der0[k - 1], n) + ax; n.x = x + n.l; x += n.l + n.r; }); return x; }
      x += PW; bx0 = x; x += MI;
      int0.forEach(function (n, k) { if (k) x += hueco(int0[k - 1], n) + ai; n.x = x + n.l; x += n.l + n.r; });
      x += MI + cola; bx1 = x; if (F0.sig) return x; x += PW;
      der0.forEach(function (n, k) { q = k ? entre(der0[k - 1], n) : 0; x += k ? hueco(der0[k - 1], n) + (q ? 0 : ax) : n.enMuro ? 2 : 14 + ax; n.x = x + n.l; x += n.l + n.r; });
      return x;
    }
    var nat = coloca(0, 0, 0, 0), pide = 0, nI = Math.max(0, int0.length - 1), cola = 0, u1;
    if (nat > W + 0.5) { mal(100 + (nat - W), 'la fila de abajo no cabe'); R.fatal = 1; return R; }
    filas.slice(1, NP).forEach(function (f) {
      var ps = E.filter(function (q) { return q.m === 'canal' && !q.col && !q.de.t.k && !q.a.t.k && Math.max(q.de.t.i, q.a.t.i) > f.i && Math.min(q.de.t.i, q.a.t.i) < f.i; }).length;
      f.g = g + (ps ? 3 : 0); pide = Math.max(pide, suma(f.it, function (n) { return n.l + n.r + f.g; }) + 16 + ps * 12 + (T.N.some(function (n) { return n.rack; }) ? 2 * RK + 12 : 0));
    });
    F0.g = g; pide = Math.max(0, pide - (bx1 - bx0));
    if (pide > W - nat + 0.5) { mal(pide, 'el edificio no da para los pisos'); if (!G.ver) return R; }
    /* primero el sitio que piden los pisos de arriba; lo que sobre, en aire */
    var tope = G.aire || 26, wI = nI, wF = suma(fach.slice(1), function (n, k) { return 0.7; }), wX = T.izq.length * 0.6 + (der0.length ? 0.6 : 0), base = nI ? Math.min(pide / nI, tope * 1.6) : 0; cola = pide - base * nI; if (G.cola) { u1 = Math.min(G.cola, Math.max(0, W - nat - pide)); cola += u1; pide += u1; }
    u1 = Math.min(tope, Math.max(0, W - nat - pide) / Math.max(1, wI + wF + wX));
    R.W = coloca(base + u1, u1 * 0.7 / 0.7 * (fach.length > 1 ? 0.7 : 0), u1 * 0.6, cola); if (R.W > W + 0.6) R.W = coloca(base, 0, 0, cola);
    var nl = px0 != null && px1 - px0 - 15 < ancho(nomP, zP, 1) + (T.aereo ? 22 : 0) ? 2 : 1, bandaP = zP * 1.17 * nl + 8;
    R.bx0 = bx0; R.bx1 = bx1; R.px0 = px0; R.px1 = px1; R.hayEd = hayEd; R.int0 = int0; R.der0 = der0; F0.x0 = bx0; F0.x1 = bx1; filas.slice(1, NP).forEach(function (f) { f.x0 = bx0; f.x1 = bx1; });

    /* --- los pedazos que siguen debajo: de corte a corte --- */
    filas.slice(NP).forEach(function (f) {
      var iz = f.it.filter(function (n) { return T.der.indexOf(n) < 0 || f.piso !== 1; }), dd = f.it.filter(function (n) { return iz.indexOf(n) < 0; }), nx, u2;
      f.g = g; f.x0 = 3; function va(ai, ax) { var x = f.x0 + 14; iz.forEach(function (n, k) { if (k) x += hueco(iz[k - 1], n) + ai; n.x = x + n.l; x += n.l + n.r; }); x += MI; f.x1 = x; if (f.sig) return x; x += PW; dd.forEach(function (n, k) { x += k ? hueco(dd[k - 1], n) + ax : n.enMuro ? 2 : 14; n.x = x + n.l; x += n.l + n.r; }); return x; }
      nx = va(0, 0); if (nx > W + 0.5) { mal(50, 'un pedazo no cabe'); return; } u2 = Math.min(tope, (W - nx) / Math.max(1, iz.length + dd.length - 1)); R.W = Math.max(R.W, va(u2, u2));
    });
    if (R.mal && !G.ver) return R;

    /* --- los pisos de arriba: en su orden, cada uno lo mas derecho posible encima de quien lo alimenta --- */
    var ocup = [], suben = [], nacen = []; for (i = 0; i < NP; i++) { ocup.push([]); suben.push([]); nacen.push([]); }
    F0.it.forEach(function (n) { ocup[0].push({ a: n.x - n.l, b: n.x + n.r, n: n }); });
    function centro(n) { return (n.art.cuerpo.x + n.art.cuerpo.w / 2) * e; }
    function bajadas(n) {      // donde le llega (o le sale) por abajo, desde su x
      if (n.li && n.li.m === 'canal' && !n.li.col && n.li.de !== n && n.li.de.t.i < n.t.i) return [{ q: n.li, o: -n.offI }];
      var l = n.bt.filter(function (q) { return q.m === 'canal' || q.m === 'rack' || q.trk; }), t = n.bt.filter(function (q) { return q.m === 'lat'; }), c = n.art.cuerpo, m = centro(n), s, k0, fz;
      if (t.length) return l.map(function (q) { return { q: q, o: (c.x + c.w * 0.25) * e }; });
      s = suma(l, boca2); fz = Math.min(1, (c.w * e - 3) / s); if (fz < 0.7) mal(30, 'tubos apretados debajo de ' + n.id); if (fz < 1) n.apr = 1; k0 = m - s * fz / 2;
      return l.map(function (q) { var h = boca2(q) * fz / 2, o = k0 + h; k0 += 2 * h; return { q: q, o: o }; });
    }
    function boca2(q, n) {      // lo que pide un tubo con su conector: en los medidores, con 3 puntos de aire. El que baja del poste, lo que mide el hub
      var w = anchoT(q) + (q.trk || q.cable ? 1.4 : Math.max(n && /^(med|banco)$/.test(n.k) ? 3 : 0, dw(q) * 0.35 + 1.6)); return q.m === 'aereo' && n && n.k === 'med' ? Math.max(w, 2 * hubDe(n) + 1.2) : w;
    }
    function hubDe(n) { return (/320|400/.test(n.dib.f) ? 3 : 2.05) * e * (n.z || 1); }      // la mitad de su hub, en el papel
    function otro(q, n) { return q.de === n ? q.a : q.de; }
    function cabe(n, X, flojo, con) {
      var f = n.t, a = X - n.l, b = X + n.r, D = bajadas(n), k, j, o, rx, hw, p, r;
      if (a < bx0 + 4 || b > bx1 - 3) return false;
      for (k = 0; k < ocup[f.i].length; k++) { o = ocup[f.i][k]; if (o.n !== n && o.n !== con && a < o.b + f.g && b > o.a - f.g) return false; }
      for (k = 0; k < suben[f.i].length; k++) { o = suben[f.i][k]; if (o.n !== n && o.x + o.h + 4.5 + (o.rk && !flojo ? 2 * rb + 4 : 0) > a && o.x - o.h - 4.5 < b) return false; }
      for (j = 0; j < D.length; j++) {
        if (D[j].q.trk || D[j].q.m === 'rack') continue; p = otro(D[j].q, n); if (p.x == null) continue; rx = X + D[j].o; hw = anchoT(D[j].q) / 2;
        for (r = p.t.i + 1; r < f.i; r++) {
          for (k = 0; k < ocup[r].length; k++) { o = ocup[r][k]; if (rx + hw + 4.5 > o.a && rx - hw - 4.5 < o.b) return false; }
          for (k = 0; k < suben[r].length; k++) { o = suben[r][k]; if (o.n !== n && Math.abs(o.x - rx) < o.h + hw + 4) return false; }
        }
        if (p.t.i < f.i) for (k = 0; k < nacen[p.t.i].length; k++) { o = nacen[p.t.i][k]; if (o.n !== n && Math.abs(o.x - rx) < o.h + hw + 4) return false; }
        if (!p.t.i && rx < bx0 + 6) return false;
        if (!flojo && !p.lado && p.t.i < f.i) { r = p.x + p.art.cuerpo.x * e; k = r + p.art.cuerpo.w * e; if ((rx > r - 16 && rx < r + 6) || (rx > k - 6 && rx < k + 16)) return false; }      // ni un codito de nada
        if (!flojo && p.t.i < f.i) for (k = 0; k < ocup[p.t.i].length; k++) { o = ocup[p.t.i][k]; if (o.n !== p && (o.n.tp.length || o.n.lado) && rx > o.n.x - (o.n.offI || 0) - 9 && rx < o.n.x + o.n.w + (o.n.offD || 0) + 9) return false; }
      }
      return true;
    }
    function planta(n, X) {
      n.x = X; ocup[n.t.i].push({ a: X - n.l, b: X + n.r, n: n });
      bajadas(n).forEach(function (d) { if (d.q.trk || d.q.m === 'rack') return; var p = otro(d.q, n), r, o = { x: X + d.o, h: anchoT(d.q) / 2, n: n }; if (p.x == null) return; nacen[Math.min(p.t.i, n.t.i)].push(o); for (r = p.t.i + 1; r < n.t.i; r++) suben[r].push(o); });
    }
    filas.slice(1, NP).forEach(function (f) { f.it.forEach(function (n) { n.x = null; }); });
    function desc(p, z) { while (z) { if (z === p) return true; z = z.padre; } return false; }
    function extra(n) { var x = 0; n.hijos.forEach(function (z) { if (z.local === n && z.t === n.t) x = z.l + z.r + 12; }); return x; }      // el desconectivo y su equipo van juntos
    function deseo(n, izq) {      // donde le gustaria estar: derecho encima de quien lo alimenta, y los hermanos en su orden
      var p = n.padre, D, o, her, k, tot, antes, X;
      if (n.local) return n.local.x + n.local.r + 12 + n.l;
      if (!p || p.x == null || p.t.k || p.t === n.t) return izq + n.l;
      D = bajadas(n); o = D.length ? D[0].o : centro(n); her = p.hijos.filter(function (z) { return z.t === n.t; }); k = her.indexOf(n);
      tot = suma(her, function (z) { return z.l + z.r + extra(z) + f0g(n); }) - f0g(n); antes = suma(her.slice(0, k), function (z) { return z.l + z.r + extra(z) + f0g(n); });
      X = Math.max(bx0 + 6, p.x + centro(p)) + (her.length === 1 ? (p.x + centro(p) > bx0 ? -o : (bx1 - bx0) * 0.3 * (0.6 + 0.5 * (T.pisos.length - n.t.i))) : (p.x < bx0 || n.piso === AZOTEA && !p.rack ? -tot / 2 : RK + 10 + 2 * rb) + antes + n.l);
      X = Math.max(bx0 + 6 + antes + n.l, X); if (tot < bx1 - bx0 - 12) X = Math.min(bx1 - 6 - (tot - antes) + n.l, X);
      return X;
    }
    function f0g(n) { return n.t.g; }
    function quita(f) { function no(z) { return z.n.t !== f || z.rk; } ocup[f.i] = []; suben = suben.map(function (l) { return l.filter(no); }); nacen = nacen.map(function (l) { return l.filter(no); }); f.it.forEach(function (n) { n.x = null; }); }
    /* un tronco de rack (o una columna de tubos) que pasa por los pisos es sitio ocupado */
    function troncos(f) {
      N.forEach(function (a) { if (a.x == null || a.t.k) return; var hi = -1, lo = 1e3; E.forEach(function (q) { if (q.de !== a || (q.m !== 'rack' && !q.col)) return; var t = q.a.t.k ? filas.filter(function (z) { return z.piso === q.a.piso && !z.k; })[0].i : q.a.t.i; if (q.a.piso === AZOTEA && a.piso !== AZOTEA) t--; hi = Math.max(hi, t); lo = Math.min(lo, t); });
        if (hi >= f.i && a.t.i < f.i && !suben[f.i].some(function (o) { return o.rk && o.n === a; })) suben[f.i].push({ x: a.x + centro(a), h: a.tkA ? RK / 2 : a.art.cuerpo.w * e / 2, n: a, rk: 1 }); });
    }
    filas.slice(1, NP).forEach(function (f) {
      var falta = null, cur, lim = bx0 + 6; troncos(f);
      f.it.some(function (n) {
        var X, ex, k, t, ok = null, dd; if (n.local) { planta(n, n.local.x + n.local.r + 12 + n.l); lim = n.x + n.r + f.g; return false; }
        ex = extra(n); X = Math.max(deseo(n, lim), lim + n.l); n.r += ex;
        for (k = 0; k < 4 && ok == null; k++) for (t = 0; t < (k < 2 ? 34 : 420) && ok == null; t++) { dd = (t % 2 ? 1 : -1) * Math.ceil(t / 2) * 4; if (X + dd - n.l < lim - 0.01 || X + dd + n.r > bx1) continue; if (cabe(n, X + dd, k % 2)) ok = X + dd; }
        n.r -= ex; if (ok == null) { falta = n; return true; } planta(n, ok); lim = ok + n.r + f.g; return false;
      });
      if (!falta) return;      // no cupo asi: la fila entera de izquierda a derecha, sin perder sitio
      quita(f); cur = bx0 + 4;
      f.it.forEach(function (n) {
        var X, ex, ok = null; if (n.local) { planta(n, n.local.x + n.local.r + 12 + n.l); cur = n.x + n.r + f.g; return; }
        ex = extra(n); n.r += ex; for (X = cur + n.l; X + n.r <= bx1 - 3 && ok == null; X += 3) if (cabe(n, X, true)) ok = X; n.r -= ex;
        if (ok == null) { R.lleno = n.piso; mal(60, 'no hay sitio para ' + n.id + ' en el piso ' + n.piso); ok = Math.max(bx0 + 6 + n.l, bx1 - 6 - n.r); } else cur = ok + n.r + ex + f.g;
        planta(n, ok);
      });
    });
    if (R.mal && !G.ver) return R;

    /* --- por donde sale cada tubo de cada gabinete --- */
    function xOtro(q, n) {
      var o = otro(q, n), D; if (q.m === 'cabo') return q.de === n ? 2e6 : -1e6; if (o.t !== n.t && o.t.piso === n.t.piso) return (o.t.k > n.t.k ? 1e5 * (o.t.k - n.t.k) : -1e5) + o.x;
      if (arriba(n, o)) { D = bajadas(o).filter(function (d) { return d.q === q; })[0]; if (D) return o.x + D.o; }
      if (o.lado) return q.latA === 'd' && q.de === o ? o.x + o.w + o.offD : o.x - o.offI; return o.x + centro(o);
    }
    function pinar(n, l, abajo) {
      if (!l.length) return;
      var c = n.art.cuerpo, w = c.w * e, x0 = n.x + c.x * e, m = x0 + w / 2, P, i;
      P = l.map(function (q) {
        if (q.trk) return { q: q, X: m, up: 1, c: 3, h: boca2(q) / 2, f: 0 }; if (q.gec) return { q: q, X: m, up: 1, c: 9, h: 2.4, f: 0 }; if (q.m === 'corte') return { q: q, X: m, up: 1, c: 1, h: boca2(q) / 2, f: 0 };
        var o = otro(q, n), X = q.m === 'lat' ? 1e6 : q.m === 'aereo' ? (n.k === 'banco' ? n.x + n.art.entra.abajo[0].x * e : m) : xOtro(q, n), up = q.m === 'aereo' || q.m === 'cabo' && q.de === n || (o.t.piso !== n.t.piso && !q.col && q.m !== 'cabo' && !(q.m === 'rack')), izq = q.a === n && q.m === 'rack' ? 0 : X < m;
        return { q: q, X: q.m === 'rack' ? m : X, up: up ? 1 : 0, c: q.m === 'rack' ? 2.5 : up ? (izq ? 1 : 4) : q.col ? (izq ? 2 : 3) : izq ? 0 : 5, h: boca2(q, n) / 2, f: o.t.i || 0 };
      });
      /* de izquierda a derecha: los vecinos de la izquierda, los que suben solos, los que suben en columna, y lo mismo al reves: asi quedan uno dentro del otro y no se cruzan */
      P.sort(function (a, b) { return a.c - b.c || (a.c === 2 ? a.f - b.f : a.c === 3 ? b.f - a.f : 0) || (a.up ? a.X - b.X : b.X - a.X); });
      if (n.uno) { P.forEach(function (p) { p.x = n.x + ((abajo ? n.art.entra.abajo : n.art.entra.arriba)[0] || { x: c.x + c.w / 2 }).x * e; }); }
      else {
        var tot = suma(P, function (p) { return 2 * p.h; }); if (tot > w - 1.5) { n.apr = 1; P.forEach(function (p) { p.h = p.q.gec ? 0.8 : p.q.m === 'aereo' && n.k === 'med' ? hubDe(n) + 0.4 : (anchoT(p.q) + 0.8) / 2; }); tot = suma(P, function (p) { return 2 * p.h; }); if (tot > w) mal(30, 'tubos apretados en ' + n.id); }
        var lo = x0 + Math.min(3, w * 0.12), hi = x0 + w - Math.min(3, w * 0.12), mods = n.k === 'banco' && !abajo && !n.rack ? n.art.entra.arriba.filter(function (z) { return /modulo/.test(z.de || ''); }).map(function (z) { return n.x + z.x * e; }).sort(function (a, b) { return a - b; }) : null, k = P.length, main = n.k === 'banco' ? n.x + n.art.entra.abajo[0].x * e : 0;
        P.forEach(function (p, i) {
          var ent = p.q.a === n;
          if (mods && k <= mods.length) p.d = mods[k === mods.length ? i : Math.round((i + 0.5) * mods.length / k - 0.5)];
          else if (main && abajo && ent) p.d = main;
          else if (main && abajo) p.d = hi - 8;
          else if (p.up && !p.q.gec && p.X > lo && p.X < hi) p.d = p.X;
          else if (k === 1) p.d = n.k === 'util' ? n.x + n.art.entra.abajo[0].x * e : p.q.gec || p.q.m === 'aereo' || p.q.m === 'cabo' || p.q.m === 'rack' || abajo ? m : ent ? (p.X < m ? lo + w * 0.22 : hi - w * 0.22) : p.X < m ? x0 + w * 0.4 : x0 + w * 0.6;
          else p.d = lo + (hi - lo) * (i + 0.5) / k;
          p.x = p.d;
        });
        var fijo = -1; P.forEach(function (p, i) { p.fijo = p.up && !p.q.gec && p.X > lo && p.X < hi; if (p.fijo && fijo < 0) fijo = i; });      // el que sube derecho no se mueve: se corren los de al lado
        if (fijo > 0) { for (i = fijo - 1; i >= 0; i--) P[i].x = Math.min(P[i].x, P[i + 1].x - P[i + 1].h - P[i].h); if (P[0].x < x0 + P[0].h) P[0].x = x0 + P[0].h; }
        for (i = 1; i < k; i++) P[i].x = Math.max(P[i].x, P[i - 1].x + P[i - 1].h + P[i].h);
        if (P[k - 1].x > x0 + w - P[k - 1].h) { P[k - 1].x = x0 + w - P[k - 1].h; for (i = k - 2; i >= 0; i--) P[i].x = Math.min(P[i].x, P[i + 1].x - P[i + 1].h - P[i].h); }
      }
      P.forEach(function (p) { if (p.q.gec || p.q.trk) p.q.x = p.x; else p.q[p.q.a === n ? 'xb' : 'xa'] = p.x; });
    }
    N.forEach(function (n) {
      pinar(n, n.tp, false);
      if (n.t.i === 0 || n.t.k) { pinar(n, n.bt, true); return; }
      bajadas(n).forEach(function (d) { if (d.q.trk) d.q.x = n.x + d.o; else d.q[d.q.a === n ? 'xb' : 'xa'] = n.x + d.o; });
      if (n.k === 'local') n.bt.forEach(function (q) { if (q.m === 'lat') q.xa = n.x + n.art.cuerpo.w * e * 0.78; });
      n.bt.forEach(function (q) { if (q.m === 'sot') q.xa = n.x + centro(n); });
    });
    /* un tubo casi derecho se endereza corriendo un pelo el panel de arriba */
    E.forEach(function (q) {
      if (q.m !== 'canal' || q.col || q.de.t.i === q.a.t.i || q.de.t.k || q.a.t.k) return; var up = q.de.t.i > q.a.t.i ? q.de : q.a, dx = (up === q.a ? q.xa - q.xb : q.xb - q.xa);
      if (!dx || Math.abs(dx) > 46 || up.bt.length > 1 || up.lado && (up.li !== q || Math.abs(dx) > 14) || up.k === 'local' || up.hijos.some(function (h) { return h.x != null && h.t.i > 0; })) return;
      if (cabe(up, up.x + dx, Math.abs(dx) < 14)) { up.x += dx; q[up === q.a ? 'xb' : 'xa'] += dx; up.tp.forEach(function (z) { if (z.trk) z.x += dx; else z[z.a === up ? 'xb' : 'xa'] += dx; }); ocup[up.t.i].forEach(function (z) { if (z.n === up) { z.a += dx; z.b += dx; } }); suben.concat(nacen).forEach(function (l) { l.forEach(function (z) { if (z.n === up) z.x = up === q.a ? q.xb : q.xa; }); }); }
    });
    E.forEach(function (q) {
      if (q.latA === 'd') { var l = q.de.ld, k, s = q.de.x + q.de.w + q.de.offD - anchoT(l[0]) / 2; for (k = 0; k < l.length; k++) { if (l[k] === q) q.xa = s + anchoT(q) / 2; s += anchoT(l[k]) + 4; } }
      if (q.latA === 'i') q.xa = q.de.x - q.de.offI;
      if (q.latB === 'i' || q.latB === 'c') q.xb = q.a.x - q.a.offI;
    });
    /* y si no se puede correr el panel, se corre la boca del tubo en el de abajo, con las vecinas que no suban derechas: si no, sube con un quiebre de nada, que se ve torcido */
    E.forEach(function (q) {
      if (q.m !== 'canal' || q.col || q.de.t.i === q.a.t.i || q.de.t.k || q.a.t.k) return;
      var low = q.de.t.i > q.a.t.i ? q.a : q.de, k = low === q.a ? 'xb' : 'xa', xn = low === q.a ? q.xa : q.xb, L, i, j, x0, w, ok = Math.abs(xn - q[k]) > 0.05 && Math.abs(xn - q[k]) < 14 && !low.uno && low.k !== 'banco' && !(low === q.a ? q.latB : q.latA) && low.tp.indexOf(q) >= 0, medio; if (!ok) return;
      medio = function (z) { return z.gec || z.trk ? 2.4 : anchoT(z) / 2 + 0.4; };
      L = low.tp.map(function (z) { var c = z.gec || z.trk ? 'x' : z.a === low ? 'xb' : 'xa', o = c === 'xb' ? z.xa : z.xb; return { z: z, c: c, x: z === q ? xn : z[c], h: medio(z), fija: z === q || c === 'x' || o != null && Math.abs(o - z[c]) < 14 }; }).sort(function (a, b) { return a.x - b.x; });
      i = L.map(function (l) { return l.z; }).indexOf(q); x0 = low.x + low.art.cuerpo.x * e; w = low.art.cuerpo.w * e;
      for (j = i + 1; j < L.length; j++) if (L[j].x < L[j - 1].x + L[j - 1].h + L[j].h) { if (L[j].fija) ok = false; L[j].x = L[j - 1].x + L[j - 1].h + L[j].h; }
      for (j = i - 1; j >= 0; j--) if (L[j].x > L[j + 1].x - L[j + 1].h - L[j].h) { if (L[j].fija) ok = false; L[j].x = L[j + 1].x - L[j + 1].h - L[j].h; }
      if (ok && L.every(function (l) { return l.x - l.h > x0 - 0.1 && l.x + l.h < x0 + w + 0.1; })) L.forEach(function (l) { l.z[l.c] = l.x; });
    });

    /* --- los carriles del techo de cada fila: cual va encima de cual --- */
    function yPin(n, q, abajo) { var a = n.art, z; if (n.uno && !abajo) { z = a.entra.arriba[0]; return n.base + n.h - z.y * e; } return abajo ? n.base + (n.k === 'eq' || n.k === 'util' || n.k === 'gen' ? 0 : a.h - a.cuerpo.y - a.cuerpo.h > 0.5 && !n.losa ? (a.h - (a.cuerpo.y + a.cuerpo.h)) * e : 0) : n.top - (q && q.m === 'aereo' ? 0 : a.cuerpo.y * e); }
    function yLat(n, dd) { var z = (dd ? n.art.entra.der : n.art.entra.izq)[0]; return n.base + n.h - z.y * e; }
    function yEnt(q, b) { return q.latB === 'i' ? yLat(b) : yPin(b, q); }
    var bajo = CUARTO + 2 * rb + 6, paso = rb + 1.4;      // de un tubo que baja solo del rack al gabinete: 1/4" libre antes del conector y su burbuja
    function red(f, o) { f.redes.push(o); if (o.q) o.q.redes.push({ f: f, n: o }); return o; }
    function cabo(n, q) { var l = E.filter(function (z) { return z.m === 'cabo' && (z.de === n && !z.enRack || z.a === n); }).map(function (z) { return { z: z, x: z.de === n ? z.xa : z.xb }; }).sort(function (a, b) { return b.x - a.x; }).map(function (o) { return o.z; }); return l.indexOf(q); }
    var bandas = [];
    E.forEach(function (q) {
      var a = q.de, b = q.a, r, k, ya, yb, f, d = anchoT(q);
      if (q.m === 'cabo') {      // sigue en otra parte de la hoja: el tubo termina en su numero, y con ese numero vuelve a salir donde llega
        yb = yEnt(q, b); q.cb = yb + CUARTO + rb + (q.latB ? rb : 0) + cabo(b, q) * (2 * rb + 3.5); red(b.t, { q: q, x1: q.xb, x2: q.xb, y1: yb, y2: q.cb + rb, d: d, recto: 1, cabo: 'b' }); if (q.enRack) return;
        ya = q.latA ? yLat(a, q.latA === 'd') : yPin(a, q);
        q.ca = ya + CUARTO + rb + cabo(a, q) * (2 * rb + 3.5);
        red(a.t, { q: q, x1: q.xa, x2: q.xa, y1: ya, y2: q.ca + rb, d: d, recto: 1, cabo: 'a' }); return;
      }
      if (q.m === 'rack') return;
      if (q.m !== 'canal') return;
      if (a.t.piso === b.t.piso) {
        ya = q.latA ? yLat(a, q.latA === 'd') : yPin(a, q); yb = yEnt(q, b);
        if (a.t === b.t) { q.red = red(a.t, { q: q, x1: q.xa, x2: q.xb, y1: ya, y2: yb, d: d }); return; }
        for (f = a.t; f && f.k <= b.t.k; f = f.sig) red(f, { q: q, x1: f === a.t ? q.xa : f.x0, x2: f === b.t ? q.xb : f.x1, y1: f === a.t ? ya : null, y2: f === b.t ? yb : null, d: d, s1: f !== a.t, s2: f !== b.t });
        return;
      }
      r = Math.min(a.t.i, b.t.i);
      if (q.col) {
        red(filas[r], { q: q, x1: q.xa, x2: q.xa, y1: yPin(a, q), y2: null, d: d, recto: 1 });
        for (k = r + 1; k < b.t.i; k++) red(filas[k], { q: q, x1: q.xa, x2: q.xa, y1: 0, y2: null, d: d, recto: 1 });
        q.red = red(filas[b.t.i], { q: q, x1: q.xa, x2: q.xb, y1: 0, y2: yEnt(q, b), d: d }); return;
      }
      for (k = r + 1; k < Math.max(a.t.i, b.t.i); k++) red(filas[k], { q: q, x1: a.t.i === r ? q.xb : q.xa, x2: a.t.i === r ? q.xb : q.xa, y1: 0, y2: null, d: d, recto: 1 });
      ya = a.t.i === r ? (q.latA ? yLat(a, q.latA === 'd') : yPin(a, q)) : null; yb = b.t.i === r ? yEnt(q, b) : null;
      q.red = red(filas[r], { q: q, x1: q.xa, x2: q.xb, y1: ya, y2: yb, d: d, recto: Math.abs(q.xa - q.xb) < 0.7 && (ya == null || yb == null) }); if (q.red.recto) { if (a.t.i === r) q.xa = q.red.x1 = q.xb; else q.xb = q.red.x2 = q.xa; }
    });
    /* los racks: el tronco sube (o baja) del tablero y en cada piso corre por el techo; de el baja un tubo a cada panel */
    N.forEach(function (a) {
      var K = E.filter(function (q) { return q.de === a && q.m === 'rack'; }), por = {}, is, tk, hi, lo, k; if (!K.length) return;
      function bd(f) { return por[f.i] || (por[f.i] = { rk: a, f: f, d: RK, caen: [], y: null, xs: [], s1: 0, s2: 0 }); }
      K.forEach(function (q) {
        var b = q.a, f, ro = b.piso === AZOTEA && a.piso !== AZOTEA;
        if (ro) { f = filas[b.t.i - 1]; bd(f).caen.push({ q: q, x: q.xb, sube: 1 }); return; }
        if (b.t.piso === a.t.piso && b.t !== a.t) { for (f = a.t; f && f.k <= b.t.k; f = f.sig) { var z = bd(f); if (f !== a.t) { z.s1 = 1; z.xs.push(f.x0); } if (f !== b.t) { z.s2 = 1; z.xs.push(f.x1); } } }
        bd(b.t).caen.push({ q: q, x: q.xb, y: yEnt(q, b) });
      });
      is = Object.keys(por).map(Number).sort(function (x, y) { return x - y; });
      a.racks = is.map(function (i) { return por[i]; });
      a.racks.forEach(function (z) {
        tk = z.f.k ? null : z.f.i >= a.t.i ? a.tkA : a.tkB; if (z.f === a.t && a.t.k) tk = a.tkA; if (tk) { z.xt = tk.x; z.xs.push(tk.x); } z.caen.forEach(function (c) { z.xs.push(c.x); });
        z.x1 = Math.min.apply(null, z.xs); z.x2 = Math.max.apply(null, z.xs); z.q = { de: a, a: {}, id: 'rack:' + a.id }; bandas.push(z); z.f.redes.push(z);
      });
      /* el tronco, por los pisos que atraviesa */
      if (!a.t.k) {
        var ms = a.racks.filter(function (z) { return !z.f.k; }).map(function (z) { return z.f.i; }); hi = Math.max.apply(null, ms); lo = Math.min.apply(null, ms);
        if (a.tkA) a.haz = { x: a.tkA.x, de: a.t.i, hasta: hi }; if (a.tkB) a.hazB = { x: a.tkB.x, de: a.t.i, hasta: lo };
        for (k = lo; k <= hi; k++) { (function (k) { var z = por[k], up = k >= a.t.i, x = up ? a.tkA && a.tkA.x : a.tkB && a.tkB.x; if (x == null) return; filas[k].redes.push({ tr: 1, z: z, q: { de: a, a: {}, id: 'rack:' + a.id }, x1: x, x2: x, recto: 1, d: RK, y1: up ? (k === a.t.i ? yPin(a, a.tkA) : 0) : null, y2: up ? (k === hi ? -1 : null) : (k === lo ? -1 : 0), abajo: up ? 0 : 1 }); })(k); }
      }
    });
    function sube(f, O) {      // la altura de cada carril, en el orden O (el primero, el mas bajo)
      var hechos = [];
      O.forEach(function (n) {
        var a = Math.min(n.x1, n.x2), b = Math.max(n.x1, n.x2), y = 0, hijo;
        if (n.recto) { n.y = null; return; }
        if (n.cabo) { n.y = n.y2; return; }
        f.it.forEach(function (z) {
          var l = z.x - z.l, r = z.x + z.r;
          if (z.k === 'util' && T.aereo) return;
          if (n.rk) { hijo = n.caen.some(function (c) { return !c.sube && c.q.a === z; }); if (z === n.rk && b >= l && a <= r) { y = Math.max(y, z.top + bajo * 0.7, z.pos === 'der' && z.ly > z.top ? z.ly + RK : 0); return; } if (hijo) { y = Math.max(y, yEnt(z.padre === n.rk ? n.caen.filter(function (c) { return c.q.a === z; })[0].q : {}, z) + bajo + RK / 2, z.arr + RK / 2 + 6); return; } }
          else if (z === n.q.de || z === n.q.a) { y = Math.max(y, (z.lado ? z.top * 0.6 : z.top - (z.k === 'med' ? 0 : z.art.cuerpo.y * e * 0)) + 15); if (z.lado && z.arr > z.top) y = Math.max(y, z.arr + 6); if (z.pos === 'der' && z.ly > z.top + 1) y = Math.max(y, z.ly + 5); return; }
          if (b > l - 2 && a < r + 2) y = Math.max(y, z.arr + n.d / 2 + (z.tp.length ? 13 : 7));
        });
        hechos.forEach(function (m) { var a2 = Math.min(m.x1, m.x2), b2 = Math.max(m.x1, m.x2); if (a - 6 < b2 && b + 6 > a2) y = Math.max(y, m.y + (m.d + n.d) / 2 + (m.rk ? L * 1.17 + 6 : Math.max(3.4, paso - Math.min(m.d, n.d) / 2))); });
        if (n.rk && n.caen.every(function (c) { return c.sube; })) f.it.forEach(function (z) { if (T.der.indexOf(z) < 0 && T.izq.indexOf(z) < 0) y = Math.max(y, z.arr + RK / 2 + 7, 50 * e); });
        n.y = y; hechos.push(n);
      });
    }
    /* cruces y choques de un orden de carriles: 1 por cada cruce limpio, 30 si cae en un codo, 200 si dos tubos van uno encima del otro. Para en cuanto pasa de `tope` */
    var U = 1e5;
    function vert(n) {
      function v(x, y, z) { return [x, Math.min(y, z), Math.max(y, z)]; }
      if (n.rk) return n.caen.map(function (c) { return c.sube ? [c.x, n.y, U] : v(c.x, n.y, c.y); });
      if (n.tr) return [v(n.x1, n.y1 == null ? U : n.y1, n.y2 === -1 ? n.z.y : n.y2 == null ? U : n.y2)];
      if (n.recto) return [v(n.x1, n.y1 == null ? U : n.y1, n.y2 == null ? U : n.y2)];
      if (n.cabo) return [v(n.x1, n.y1, n.y)];
      var S = []; if (!n.s1) S.push(v(n.x1, n.y, n.y1 == null ? U : n.y1)); if (!n.s2) S.push(v(n.x2, n.y, n.y2 == null ? U : n.y2)); return S;
    }
    function mira(f, tope) {
      var R9 = f.redes, k = R9.length, c = 0, i, j, m, n, vx, a, b, x0, x1, dd, V, W;
      for (i = 0; i < k; i++) R9[i].V = vert(R9[i]);
      for (i = 0; i < k; i++) for (j = 0; j < k; j++) {
        if (i === j) continue; n = R9[i]; m = R9[j]; if ((n.rk || n.tr) && (m.rk || m.tr) && n.q.id === m.q.id) continue; dd = (n.d + m.d) / 2;
        if (j > i) for (a = 0; a < n.V.length; a++) for (b = 0; b < m.V.length; b++) { V = n.V[a]; W = m.V[b]; if (Math.abs(V[0] - W[0]) < dd + 0.5 && Math.min(V[2], W[2]) - Math.max(V[1], W[1]) > -2) c += 200; }
        if (n.recto || n.cabo) continue; x0 = Math.min(n.x1, n.x2); x1 = Math.max(n.x1, n.x2);
        for (b = 0; b < m.V.length; b++) { W = m.V[b]; vx = W[0]; if (vx > x0 - 1 && vx < x1 + 1 && n.y > W[1] - 1 && n.y < W[2] + 1) c += Math.min(vx - x0, x1 - vx, n.y - W[1], W[2] - n.y) < dd + 2 ? 30 : 1; }
        if (tope != null && c >= tope) return c;
      }
      return c;
    }
    var cruces = 0;
    filas.forEach(function (f) {
      var O = f.redes.slice(), c, c2, i, j, t, p, mejora = true;
      function peso(n) { return n.recto ? 4 : n.rk ? 2 : !n.s1 && !n.s2 && (n.y1 == null || n.y2 == null) ? 3 : 1; }
      O.sort(function (a, b) { var ua = peso(a), ub = peso(b), da = Math.abs(a.x1 - a.x2) + (a.s2 ? 1e4 - a.x1 : 0), db = Math.abs(b.x1 - b.x2) + (b.s2 ? 1e4 - b.x1 : 0); return ua - ub || (ua === 3 ? db - da : da - db) || f.redes.indexOf(a) - f.redes.indexOf(b); });
      sube(f, O); c = mira(f);
      for (p = 0; p < (G.fino ? 3 : c >= 200 ? 1 : 0) && mejora && c; p++) { mejora = false; for (i = 0; i < O.length && c; i++) for (j = 0; j < O.length && c; j++) { if (i === j || Math.abs(i - j) > (G.fino ? 6 : 2) || O[i].recto || O[j].recto) continue; t = O.slice(); t.splice(j, 0, t.splice(i, 1)[0]); sube(f, t); c2 = mira(f, c); if (c2 < c) { O = t; c = c2; mejora = true; } } }
      sube(f, O); c = mira(f); f.orden = O; f.cruces = c; cruces += c;
    });
    R.cruces = cruces;

    /* --- alturas: cada piso, lo que lleva dentro --- */
    function altoDe(f) {
      var max = 0, pm = 0, a;
      f.it.forEach(function (n) { if (T.izq.indexOf(n) >= 0) return; if (T.der.indexOf(n) >= 0 && f.piso === 1) return; max = Math.max(max, n.arr + 8); if (fach.indexOf(n) >= 0) pm = Math.max(pm, n.arr + 7); });
      f.redes.forEach(function (n) { a = n.y != null ? n.y + n.d / 2 + (n.rk && n.caen.some(function (c) { return !c.sube; }) ? L * 1.17 + 9 : 7) : n.cabo ? n.y2 + 6 : 0; max = Math.max(max, a); if (!f.i && n.y != null && !n.rk && Math.min(n.x1, n.x2) < px1) pm = Math.max(pm, a - 2); if (!f.i && n.rk && px1 != null && n.x1 < px1) pm = Math.max(pm, a); });
      f.pared = pm; return max;
    }
    var y = 0, aer = E.filter(function (q) { return q.m === 'aereo'; })[0] || {};
    filas.slice(0, NP).forEach(function (f, i) {
      var h = (i ? 0 : 84) * e, max = altoDe(f);
      // (la mufa, con su cabeza de verdad, queda por debajo del letrero de la pared; y los cables, por encima del medidor que va al lado del CT cabinet)
      if (!i && f.pared) { f.pared += bandaP; if (T.aereo) f.pared = Math.max(f.pared, fach[0].top + (62 + cabezaMufa(aer.d || 2.375)) * e, fach[0].k === 'rem' ? fach[0].top + bandaP + (16 + cabezaMufa(aer.d || 2.375)) * e + 9 : 0); max = Math.max(max, f.pared + 9); }
      max = Math.max(max, (niv[f.piso] || { h: 0 }).h + (i ? 12 : 14 + (T.aereo ? 0 : suma(T.izq, function (n) { return n.arr; }))));
      f.y0 = y; f.h = Math.max(h, max); if (f.piso === AZOTEA) f.h = Math.max(max, niv[f.piso].h + 10); y -= f.h + LOSA; f.techo = f.y0 - f.h;
    });
    R.y1 = y; R.banda = bandaP; R.niv = niv;

    /* --- lo que va bajo tierra --- */
    var sots = E.filter(function (q) { return q.m === 'sot'; }), tapa = Math.max(20, Math.min(30, 20 * e)); R.varilla = null; R.tapa = tapa;
    filas.forEach(function (f) { f.suelo = []; f.sots = []; f.hondo = f.k || f.sig ? LOSA + 10 + L * 1.17 + 3 : f.piso === 1 ? 14 : 4; });
    var G0 = T.gec.filter(function (t) { return !t.fuera; });
    if (G0.length) {      // las varillas que él dijo, y ni una más; si no dijo, el hilo termina en el signo de tierra
      var g0 = G0[0], nv = T.varN, v = nv ? EQ.dibuja(nv > 1 ? 'varilla2' : 'varilla1', { esc: e, suelo: false }) : null, gx = g0.q.x, lar = (nv > 1 ? 92 : 22) * e, es, dvx, tb, sa, sb;
      R.maxT = r1(nv > 1 ? Math.max(58 * e, L * 9) : Math.max(maxL * 1.5, L * 14)); tb = letrero('rd_tierra', { s: L, m: R.maxT }, letrasDe(T, G).tierra);
      if (nv) {
        es = px1 != null && gx + lar - 7 * e > px1 + 0.5 && gx - lar + 7 * e > px0 ? -1 : 1;
        // y nunca encima de un tubo enterrado: si de ese lado hay uno, del otro (toca9: a cuántos tocaría)
        var toca9 = function (es) { return E.filter(function (q) { return (q.m === 'sot' || q.m === 'corte') && (nv > 1 ? [7.5, 79.5] : [7.5]).some(function (d) { return [[q.de, q.xa], [q.a, q.xb]].some(function (z) { return z[0].t === F0 && Math.abs(z[1] - gx - es * d * e) < anchoT(q) / 2 + 4 * e; }); }); }).length; };
        if (toca9(es) > toca9(-es)) es = -es; dvx = es > 0 ? gx - 7 * e : gx + 7 * e - v.w * e;
        R.varilla = { s: es, gx: gx, x: dvx, e: v, tb: tb, w: v.w * e, h: (v.h - 8) * e, dos: nv > 1 }; F0.hondo = Math.max(F0.hondo, R.varilla.h + 4 + LOSA);
        sa = gx - 2 * e * es; sb = gx + es * ((nv > 1 ? 83 : 13) * e + (nv > 1 ? 0 : tb.w + 4)); F0.suelo.push({ a: Math.min(sa, sb), b: Math.max(sa, sb), h: LOSA + Math.max(R.varilla.h + 4, (nv > 1 ? 11 * e : 13 + 5.4 * e) + tb.h + 3) });
      } else { R.varilla = { signo: 1, s: 1, gx: gx, tb: tb, w: 11, h: 26 }; F0.suelo.push({ a: gx - 7, b: gx + 10 + tb.w, h: LOSA + Math.max(30, 14 + tb.h) }); }
      F0.hondo = Math.max(F0.hondo, F0.suelo[0].h + 4);      // lo que pase por ahí va por debajo de la varilla y de su letrero
    }
    if (T.util && T.util.dib.f === 'corte') { R.utilB = letrero('rd_util', { s: L, m: r1(maxL * 1.5) }, T.util.le); R.utilB.w0 = R.utilB.w; if (NUM(T, G.modo).util) { R.utilB.w += 4 + 2 * rb; R.utilB.h = Math.max(R.utilB.h, 2 * rb - 2); } R.maxU = r1(maxL * 1.5); F0.hondo = Math.max(F0.hondo, 44, LOSA + 12 + R.utilB.h); }
    T.N.forEach(function (n) { if (n.sds && n.piso === 1) n.t.suelo.push({ a: n.x + centro(n) - 7, b: n.x + centro(n) + 7, h: 15 }); });
    sots.sort(function (a, b) { return Math.abs(a.xa - a.xb) - Math.abs(b.xa - b.xb); });
    sots.forEach(function (q) {
      var a = q.de, b = q.a, A = a.t.k <= b.t.k ? a : b, B = A === a ? b : a, xA = A === a ? q.xa : q.xb, xB = A === a ? q.xb : q.xa, f; q.tr = [];
      for (f = A.t; f && f.k <= B.t.k; f = f.sig) (function (f) {
        var x1 = f === A.t ? xA : f.x0, x2 = f === B.t ? xB : f.x1, l = Math.min(x1, x2), r = Math.max(x1, x2), h = tapa + anchoT(q) / 2;
        f.suelo.forEach(function (o) { if (l - 4 < o.b && r + 4 > o.a) h = Math.max(h, o.h + Math.max(anchoT(q) / 2 + 6, rb + 4)); });
        f.sots.forEach(function (o) { if (l - 4 < o.r && r + 4 > o.l) h = Math.max(h, o.h + (o.d + anchoT(q)) / 2 + Math.max(6, rb + 3)); });
        var s = { q: q, l: l, r: r, h: h, d: anchoT(q), x1: x1, x2: x2, f: f, v1: f === A.t ? A : null, v2: f === B.t ? B : null }; f.sots.push(s); q.tr.push(s); f.hondo = Math.max(f.hondo, h + anchoT(q) / 2 + rb + 2);
      })(f);
    });
    /* los pedazos, uno debajo del otro */
    y = F0.hondo; filas.slice(NP).forEach(function (f) { f.h = Math.max(altoDe(f), 78 * e); f.y0 = y + 20 + niv[f.piso].s * 1.3 + f.h; f.techo = f.y0 - f.h; f.yt = y + 17; y = f.y0 + f.hondo; });
    R.pie = y;

    /* --- el recorrido de cada tubo: q.trz = [{pts, c0, c1, f}]; c = 1 con conector, 0 sale de un rack o de un corte, 2 sigue en otra parte --- */
    function Y(n, a) { return n.t.y0 - a; }
    function limpia(P) { return P.filter(function (p, i) { return !i || Math.abs(p[0] - P[i - 1][0]) > 0.01 || Math.abs(p[1] - P[i - 1][1]) > 0.01; }); }
    function entra(P, q, b) {      // el ultimo pedazo, hasta la boca de b
      var h; if (q.latB === 'i') P.push([q.xb, Y(b, yLat(b))], [b.x + b.art.entra.izq[0].x * e, Y(b, yLat(b))]);
      else if (q.latB === 'c') { h = b.art.entra.arriba[0]; P.push([q.xb, Y(b, b.top + 11)], [b.x + h.x * e, Y(b, b.top + 11)], [b.x + h.x * e, Y(b, b.top - h.y * e)]); }
    }
    E.forEach(function (q) {
      var a = q.de, b = q.a, P, r, yl, h, T9 = [], izA, izB; q.dw9 = anchoT(q);
      function va(P, c0, c1, f) { T9.push({ pts: limpia(P), c0: c0 == null ? 1 : c0, c1: c1 == null ? 1 : c1, f: f || a.t }); }
      if (q.m === 'nip') {
        h = altoNiple(q.iz, q.dr, q) * e; izA = q.iz.x + (q.iz.art.cuerpo.x + q.iz.art.cuerpo.w) * e; izB = q.dr.x + q.dr.art.cuerpo.x * e; P = [[izA, Y(a, h)], [izB, Y(a, h)]]; va(a === q.iz ? P : P.reverse());
      } else if (q.m === 'rem') { h = b.base + b.h * 0.24; h = Math.max(a.base + 4, Math.min(a.top - 4, h)); P = a.x > b.x ? [[a.x + a.art.cuerpo.x * e, Y(a, h)], [b.x + (b.art.cuerpo.x + b.art.cuerpo.w) * e, Y(a, h)]] : [[a.x + (a.art.cuerpo.x + a.art.cuerpo.w) * e, Y(a, h)], [b.x + b.art.cuerpo.x * e, Y(a, h)]]; va(P);
      } else if (q.m === 'lat' && b.uno) {
        h = b.art.entra.arriba[0]; r = b.base + b.h - h.y * e;
        if (r < a.base - 5) va([[q.xa, Y(a, a.base)], [q.xa, Y(a, (r + a.base) / 2)], [b.x + h.x * e, Y(a, (r + a.base) / 2)], [b.x + h.x * e, Y(b, r)]]);
        else {      // a la altura en que se ven los dos; si no se ven, con dos codos
          h = b.top - (b.art.cuerpo.y + b.art.cuerpo.h) * e; izA = Math.max(a.base, h) + 2 + q.dw9 / 2; izB = Math.min(a.base + a.h * 0.38, b.top - b.art.cuerpo.y * e - 2 - q.dw9 / 2); P = h; r = a.x + a.art.cuerpo.w * e; h = b.x + b.art.cuerpo.x * e;
          if (izA <= izB) { izA = Math.max(izA, Math.min(izB, a.base + 3)); va([[r, Y(a, izA)], [h, Y(b, izA)]]); }
          else { izA = a.base + Math.min(4, a.h * 0.2); izB = P + Math.min(b.art.cuerpo.h * e * 0.3, 6); va([[r, Y(a, izA)], [(r + h) / 2, Y(a, izA)], [(r + h) / 2, Y(b, izB)], [h, Y(b, izB)]]); }
        }
      } else if (q.m === 'lat') {
        h = yLat(b); izB = b.x + b.art.entra.izq[0].x * e;
        if (h > a.base + 1.5 && h < a.base + a.h * 0.38) va([[a.x + a.art.cuerpo.w * e, Y(a, h)], [izB, Y(b, h)]]);
        else if (h <= a.base - 5) va([[q.xa, Y(a, a.base)], [q.xa, Y(a, h)], [izB, Y(b, h)]]);
        else if (h > a.top) va([[a.x + a.art.cuerpo.w * e, Y(a, a.base + a.h * 0.2)], [b.x - b.l * 0.5, Y(a, a.base + a.h * 0.2)], [b.x - b.l * 0.5, Y(b, h)], [izB, Y(b, h)]]);
        else va([[a.x + a.art.cuerpo.w * e, Y(a, a.base + a.h * 0.2)], [izB, Y(b, a.base + a.h * 0.2)]]);
      } else if (q.m === 'corte') va([[q.xb, b.t.y0 + 36], [q.xb, Y(b, yPin(b, q, true))]], 3, 1, b.t);
      else if (q.m === 'sot') {
        q.tr.forEach(function (s) { var P = [], f = s.f; if (s.v1) P.push([s.x1, Y(s.v1, yPin(s.v1, q, true))]); P.push([s.x1, f.y0 + s.h], [s.x2, f.y0 + s.h]); if (s.v2) P.push([s.x2, Y(s.v2, yPin(s.v2, q, true))]); if (a.t.k <= b.t.k) va(P, s.v1 ? 1 : 0, s.v2 ? 1 : 0, f); else va(P.reverse(), s.v2 ? 1 : 0, s.v1 ? 1 : 0, f); });
      } else if (q.m === 'cabo') {
        P = q.latA ? [[a.x + (q.latA === 'd' ? a.art.cuerpo.x + a.art.cuerpo.w : a.art.cuerpo.x) * e, Y(a, yLat(a, q.latA === 'd'))], [q.xa, Y(a, yLat(a, q.latA === 'd'))]] : [[q.xa, Y(a, yPin(a, q))]]; P.push([q.xa, Y(a, q.ca)]); if (!q.enRack) va(P, 1, 2, a.t);
        P = [[q.xb, Y(b, q.cb)]]; if (q.latB) entra(P, q, b); else P.push([q.xb, Y(b, yPin(b, q))]); va(P, 2, 1, b.t);
      } else if (q.m === 'rack') {
        a.racks.forEach(function (z) { z.caen.forEach(function (c) { if (c.q !== q) return; var P = [[c.x, z.f.y0 - z.y + (c.sube ? -1 : 1) * RK / 2]]; if (q.latB) entra(P, q, b); else P.push([q.xb, Y(b, yPin(b, q, !!c.sube))]); va(P, 0, 1, z.f); }); });
      } else if (q.m === 'canal' && a.t !== b.t && a.t.piso === b.t.piso) {
        q.redes.forEach(function (o) { var n = o.n, f = o.f, P = [], y = f.y0 - n.y; if (!n.s1) { if (q.latA) P.push([a.x + (q.latA === 'd' ? a.art.cuerpo.x + a.art.cuerpo.w : a.art.cuerpo.x) * e, Y(a, yLat(a, q.latA === 'd'))], [q.xa, Y(a, yLat(a, q.latA === 'd'))]); else P.push([q.xa, Y(a, yPin(a, q))]); } P.push([n.x1, y], [n.x2, y]); if (!n.s2) { if (q.latB) entra(P, q, b); else P.push([q.xb, Y(b, yPin(b, q))]); } va(P, n.s1 ? 0 : 1, n.s2 ? 0 : 1, f); });
      } else if (q.m === 'canal') {
        r = q.col ? b.t.i : Math.min(a.t.i, b.t.i); if (a.t.k) r = a.t.i; yl = q.red.y == null ? null : filas[r].y0 - q.red.y; P = [];
        if (q.latA) P.push([a.x + (q.latA === 'd' ? a.art.cuerpo.x + a.art.cuerpo.w : a.art.cuerpo.x) * e, Y(a, yLat(a, q.latA === 'd'))], [q.xa, Y(a, yLat(a, q.latA === 'd'))]); else P.push([q.xa, Y(a, yPin(a, q, a.piso > b.piso))]);
        if (yl != null) P.push([q.xa, yl], [q.xb, yl]);
        if (q.latB) entra(P, q, b); else P.push([q.xb, Y(b, yPin(b, q, !q.col && b.piso > a.piso))]);
        va(P);
      }
      q.trz = T9.length ? T9 : null; q.dw = dw(q); q.dt = anchoT(q); q.sep = sep(q);
    });
    R.anchoT = anchoT; R.fach = fach; R.bandas = bandas; R.gec = G0; R.centro = centro; R.largo = 0;
    R.alto = -R.y1 + R.pie + 14;
    return R;
  }

  /* ================================================================== las piezas: dónde va cada equipo, tubo, letrero, burbuja y raya */
  function cajas(n, e) {      // lo que tapa un equipo, en el papel: gabinete, palanca (a la izquierda si n.lv es -1: en una casa que después se voltea), losa, abanicos
    var a = n.art, c = a.cuerpo, C = [[c.x, c.y, c.w, c.h]], k;
    if (n.dib.f === 'poste_solo') return [[n.px + 19 * e, n.py, 10 * e, n.palo * e], [n.px, n.py, 48 * e, 15 * e], [n.px + 29 * e, n.py + 40 * e, 6 * e, 14 * e]];
    if (n.dib.f === 'poste') return [[n.px + 19 * e, n.py, 10 * e, n.palo * e], [n.px, n.py, 50 * e, 15 * e], [n.px + 29 * e, n.py + 26 * e, 21 * e, 40 * e]];
    if (c.y > 0.5) C.push([c.x, 0, c.w, c.y]);
    k = a.h - c.y - c.h; if (k > 0.5) C.push([0, c.y + c.h, a.w, k, 'pad']);
    k = a.w - c.x - c.w; if (k > 0.5) C.push(n.esp.lev ? [n.lv < 0 ? c.x - k : c.x + c.w, a.h * 0.18, k, a.h * 0.42] : [c.x + c.w, c.y, k, c.h * (n.k === 'eq' ? 0.92 : 0.6)]);
    if (c.x > 2 && n.k === 'eq') C.push([0, c.y, c.x, c.h * 0.4]);
    if (n.losa) C.push([c.x - 2, a.h, c.w + 4, n.b, 'pad']);
    return C.map(function (q) { return [n.px + q[0] * e, n.py + q[1] * e, q[2] * e, q[3] * e, q[4]]; });
  }
  // cuántas pulgadas sale la cabeza de la mufa por encima de su dibujo (28 x 30): crece con el tubo (js/riser-equipos.js, mufa). d: el diámetro de afuera, en pulgadas
  /* el cable de la varilla sube 8" por encima del suelo. De un gabinete parado en el piso (a menos de eso) empieza en su borde de abajo, por delante de su losa: o, a cuántas pulgadas del suelo del dibujo
     de la varilla; h, hasta dónde baja el hilo que va detrás, en puntos. Null, como siempre. base: lo que hay del suelo al gabinete, en puntos; sub: cuánto va enterrada de más */
  function cableTierra(base, e, sub) { return base >= 7.9 * e - sub ? null : { h: base * 0.4, o: Math.round((base + sub) / e * 1000) / 1000 }; }
  // lo mismo con el signo de tierra, cuando no se sabe si lleva varillas: el hilo que va por delante de la losa sale con el signo (o.hi, en puntos, del gabinete a su raya de arriba). base: del suelo al gabinete; y: a qué hondura va el signo
  function hiloSigno(base, e, y) { return base >= 7.9 * e ? {} : { hi: r1(base + y) }; }
  // de su `base` al borde de abajo de su gabinete: un MAIN SWITCHBOARD lleva la losa en su dibujo
  function pieDeGab(n, e) { return n.base + (n.art.h - n.art.cuerpo.y - n.art.cuerpo.h) * e; }
  function cabezaMufa(d) { return Math.max(0, 6.7 * d / 2.375 - 7); }
  function toca(a, b, m) { m = (m || 0) - 0.01; return a[0] < b[0] + b[2] + m && a[0] + a[2] + m > b[0] && a[1] < b[1] + b[3] + m && a[1] + a[3] + m > b[1]; }
  function esV(a, b) { return Math.abs(a[0] - b[0]) < 0.01; }
  function largoDe(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); }
  function segCajas(p, d) { var S = [], i, a, b, v; for (i = 1; i < p.length; i++) { a = p[i - 1]; b = p[i]; v = esV(a, b); S.push([Math.min(a[0], b[0]) - (v ? d / 2 : 0), Math.min(a[1], b[1]) - (v ? 0 : d / 2), Math.abs(a[0] - b[0]) + (v ? d : 0), Math.abs(a[1] - b[1]) + (v ? 0 : d)]); } return S; }
  function segs2(p) { var S = [], i, a, b; for (i = 1; i < p.length; i++) { a = p[i - 1]; b = p[i]; if (esV(a, b)) S.push({ v: 1, x: a[0], a: Math.min(a[1], b[1]), b: Math.max(a[1], b[1]) }); else S.push({ v: 0, y: a[1], a: Math.min(a[0], b[0]), b: Math.max(a[0], b[0]) }); } return S; }
  function rec(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  function corre(p, o) {      // la misma ruta, corrida a un lado
    var out = [], i, n = p.length; function nor(a, b) { var l = largoDe(a, b) || 1; return [-(b[1] - a[1]) / l * o, (b[0] - a[0]) / l * o]; }
    for (i = 0; i < n; i++) { var a = i ? nor(p[i - 1], p[i]) : [0, 0], b = i < n - 1 ? nor(p[i], p[i + 1]) : [0, 0]; out.push([p[i][0] + a[0] + b[0], p[i][1] + a[1] + b[1]]); }
    return out;
  }
  function renglones(L) { var s = [], i = 0, j; while (i < L.length) { j = i; while (j + 1 < L.length && L[j + 1] === L[j] + 1) j++; s.push(j > i + 1 ? L[i] + '-' + L[j] : j > i ? L[i] + ', ' + L[j] : '' + L[i]); i = j + 1; } return s.join(', '); }

  /* LAS PIEZAS, en puntos y con el origen del trazado: cada una con su clave, su receta y sus letras. O: lo que ocupa sitio (para que nada se pise) */
  function compone(R) {
    var T = R.T, e = R.e, L = R.L, rb = R.rb, Z = { ed: [], hi: [], ra: [], tu: [], eq: [], tx: [], bu: [] }, O = [], F = R.filas, NP = R.NP, F0 = F[0], bx0 = R.bx0, bx1 = R.bx1, PW = R.PW, LO = R.LOSA, top = 0, bot = R.pie, fal = [], i, ult = F[NP - 1], azotea = ult.piso === AZOTEA, LE = letrasDe(T, R.G, R), QE = {}, num = NUM(T, R.G.modo); T.orden.forEach(function (q) { if (q.n) q.n = num['t:' + q.id] || q.n; });      // (GROUPED CONDUITS los lee)
    function obst(b, t, q) { O.push({ b: b, t: t, q: q }); }
    function libre(b, m, sinQ, dt, sinL, sinP) { var i, o; for (i = 0; i < O.length; i++) { o = O[i]; if (sinQ && o.q === sinQ || sinL && o.t === 'losa' || sinP && o.t === 'pad' && sinP.indexOf(o.q) >= 0) continue; if (toca(b, o.b, dt && (o.t === 'tubo' || o.t === 'rack') ? dt : m)) return false; } return true; }
    function sube(y) { if (y < top) top = y; }
    function baja(y) { if (y > bot) bot = y; }
    // un letrero suelto: un texto de la app. (x, y) = la esquina de arriba a la izquierda
    function texto(k, x, y, S, al) { Z.tx.push({ k: k, c: 'texts', x: al === 'center' ? x + S.w / 2 : al === 'right' ? x + S.w : x, y: y + S.s * 0.93, txt: S.L.join('\n'), s: r1(S.s * 10) / 10, b: S.b, al: al || 'left' }); obst([x, y, S.w, S.h], 'txt', k); }
    // el edificio: trazos sueltos que al final se juntan en pocas piezas (`en`: en cuál)
    function trazo(en, g, t, n) { (QE[en] = QE[en] || []).push([g, t].concat(n)); }
    function plano(p) { return [].concat.apply([], p); }
    /* material en corte: rayas a 45 grados */
    function corteV(en, x, y0, y1, w) { trazo(en, 'm', 'c', plano(rec(x, y0, w, y1 - y0))); trazo(en, 'f', 'r', [x, y0, w, y1 - y0, 4.6]); obst([x, y0, w, y1 - y0], 'muro'); }
    function corteH(en, x0, x1, y, h) { trazo(en, 'f', 'r', [x0, y, x1 - x0, h, 9]); trazo(en, 'g', 'l', [x0, y, x1, y]); trazo(en, 'm', 'l', [x0, y + h, x1, y + h]); obst([x0, y - 0.5, x1 - x0, h + 1], 'losa'); }
    /* línea de corte (break line) */
    function quiebreV(en, x, y0, y1) { trazo(en, 'm', 'h', [x, y0, x, y1]); obst([x - 0.6, y0, 1.2, y1 - y0], 'corte'); picos(y1 - y0, 1).forEach(function (k) { obst([x - 5, y0 + (y1 - y0) * k - 8, 10, 16], 'corte'); }); }
    function quiebreH(en, x0, x1, y) { trazo(en, 'm', 'h', [x0, y, x1, y]); obst([x0, y - 0.6, x1 - x0, 1.2], 'corte'); picos(x1 - x0).forEach(function (k) { obst([x0 + (x1 - x0) * k - 8, y - 5, 16, 8], 'corte'); }); }

    /* el edificio, en corte: muros, losas y techo */
    var yTecho = azotea ? ult.y0 : ult.techo;
    if (R.hayEd) {
      var alto = yTecho - LO - 10;
      corteV('ed', bx0 - PW, alto, 0, PW); var pisosA = F.slice(1, NP).filter(function (f) { return f.piso !== AZOTEA; }).length, abierto = F0.sig && !pisosA; if (F0.sig) { if (pisosA) corteV('ed', bx1, alto, F0.techo - LO, PW); } else corteV('ed', bx1, alto, 0, PW);
      corteH('ed', bx0 - PW, F0.sig ? bx1 : bx1 + PW, 0, LO);
      F.slice(1, NP).forEach(function (f) { corteH('ed', bx0 - PW, abierto ? bx1 : bx1 + PW, f.y0, LO); });
      if (!azotea) corteH('ed', bx0 - PW, abierto ? bx1 : bx1 + PW, yTecho - LO, LO);
      sube(yTecho - LO - 11);
      F.slice(1, NP).forEach(function (f) { if (f.sig) quiebreV('ed', bx1, f.techo - LO - 4, f.y0 + LO + 4); }); if (F0.sig) quiebreV('ed', bx1, F0.techo - (abierto ? LO + 9 : 3), LO + 12);
    }

    /* la pared de afuera, de frente: un pano aparte, cortado por sus lineas de corte */
    var px0 = R.px0, px1 = R.px1, pt = -F0.pared, nf = R.nomPared;
    if (px0 != null) {
      quiebreV('fa', px0, pt, 11); quiebreV('fa', px1, pt, 11); quiebreH('fa', px0, px1, pt); sube(pt - 5);
      var bf = { y: pt + 5, S: suelto(parte(nf, R.zPared, px1 - px0 - 14, 1), R.zPared, 1) };
    }

    /* los letreros de los niveles, siempre a la izquierda */
    function clavePiso(p) { return 'piso:' + (p === AZOTEA ? 'R' : p); }
    var solo1 = R.solo1; F.slice(0, NP).forEach(function (f, i) {
      var b = R.niv[f.piso], y = f.techo + 6; if (solo1 && f.piso !== AZOTEA) return; if (f.piso === AZOTEA) y = f.y0 - b.h - 4; if (i) datum(f.y0); texto(clavePiso(f.piso), 0, y, b);
    });
    if (!azotea && NP > 1) datum(yTecho - LO);
    function datum(y) { var a = R.G.cielo ? R.anchoNiv + 8 : 0, b = bx0 - PW; if (!R.hayEd) return; if (a) { trazo('nv', 'f', 'n', [0, y, a, y]); trazo('nv', 'f', 'n', [b - 24, y, b, y]); } else trazo('nv', 'f', 'n', [0, y, b, y]); }
    if (R.G.cielo) R.cielo = { x0: R.anchoNiv + 20, x1: bx0 - PW - 30, y0: yTecho - LO + 2, y1: F0.techo - LO - 8 };

    /* los pedazos de pared que siguen debajo */
    var LET = 'ABCDEFGHJKLMNP', marcas = [];
    F.forEach(function (f) { if (f.sig) marcas.push({ f: f, s: f.sig, l: LET.charAt(marcas.length) }); });
    F.slice(NP).forEach(function (f, j) {
      var de = f.sig ? f.x1 : f.x1 + PW, en = 'ed:s' + (j + 1), S = suelto([nivelDe(T, f.piso) + ' (CONTINUED)'], L * 1.34, 1);
      corteH(en, f.x0, de, f.y0, LO); corteH(en, f.x0, de, f.techo - LO, LO); quiebreV(en, f.x0, f.techo - LO - 5, f.y0 + LO + 7);
      if (f.sig) quiebreV(en, f.x1, f.techo - LO - 5, f.y0 + LO + 7); else corteV(en, f.x1, f.techo, f.y0, PW);
      texto('piso:s' + (j + 1), f.x0, f.yt - S.s * 1.17 + 2, S);
    });

    /* los equipos */
    function burbuja(k, n, c, a) { var rd = { r: r1(rb * 10) / 10 }; if (a) rd.l = [r1(a[0] - c[0]), r1(a[1] - c[1])]; return { k: k, c: 'symbols', key: 'rd_bur', x: c[0], y: c[1], rd: rd, le: { n: String(n) } }; }      // un número; a: hasta dónde llega su raya
    T.N.forEach(function (n) { n.px = n.x; n.py = n.t.y0 - n.top; });
    /* la acometida aerea: poste, cables, mufa y el tubo que baja al medidor */
    var u = T.izq[0];
    if (T.aereo && u) {
      var qa = T.E.filter(function (q) { return q.de === u; })[0], M = qa.a, mx = qa.xb, yMed = -M.top, d = Math.max(3, (qa.d || 2.375) * e), ym;
      var cab = cabezaMufa(d / e) * e; ym = Math.min(yMed - 20 * e, pt + R.banda + 32 * e + cab);
      R.pieMufa = ym + 2; qa.dt = d; qa.dw = d;
      qa.trz = [{ pts: [[mx, ym - 0.5], [mx, yMed]], z: null, c0: 0, c1: 1, f: F0 }];
      var alt = -ym + 16 * e + Math.max(10 * e, 0.6 * (mx - 24 * e - u.px - 66 * e)); u.palo = Math.round(alt / e + 68.5); u.py = -(u.palo - 4) * e; u.dib = { f: u.dib.f, o: { alto: u.palo } }; u.top = -u.py; u.art = arte(u);
      var ax = mx - 24 * e, ay = ym - 16 * e, sp = Math.max(1, 1.8 / e) * e, sq = Math.max(1.3, 2 / e) * e, ptx = u.dib.f === 'poste', px = u.px + (ptx ? 66 : 33.8) * e, py = u.py + (ptx ? 63 : 46) * e, am = arte({ dib: { f: 'mufa', o: { d: red(d / e) } } }).cuerpo;
      Z.eq.push({ k: 'mufa', c: 'symbols', key: 'rd_mufa', x: ax + (am.x + am.w / 2) * e, y: ym - 30 * e + (am.y + am.h / 2) * e, rd: { f: 'mufa', o: { d: red(d / e) }, e: e }, le: {} });
      Z.hi.push({ k: 'h:caida', c: 'areas', pts: [[px, py], [ax, ay]], rd: { t: 'caida', n: 3, a0: r1((ptx ? sq : 4 * e) * 10) / 10, a1: r1(sp * 10) / 10, p1: 0.39, de: 'util', a: 'mufa' } }); if (ptx) Z.hi[Z.hi.length - 1].rd.p0 = 1;
      obst([ax, ym - 30 * e - cab, Math.max(28 * e, 24 * e + 0.73 * d), 30 * e + cab], 'mufa', qa); // (los cables, a pedazos por donde van: con un solo rectángulo del poste a la mufa, el nombre de la pared no hallaba el hueco de debajo)
      var cb9 = Z.hi[Z.hi.length - 1].rd, hz9 = [0, 1, 2].map(function (i) { return cableDe([px, py], [ax, ay], cb9, 1, i); }), t9, en9 = function (m, t, j) { var s = 1 - t; return s * s * s * m[0][j] + 3 * s * s * t * m[1][j] + 3 * s * t * t * m[2][j] + t * t * t * m[3][j]; };
      for (t9 = 0; t9 < 8; t9++) (function (a, b) { var Y = [].concat.apply([], hz9.map(function (m) { return [en9(m, a, 1), en9(m, b, 1)]; })), y0 = Math.min.apply(null, Y) - 4, x0 = en9(hz9[0], a, 0); obst([x0, y0, en9(hz9[0], b, 0) - x0, Math.max.apply(null, Y) + 4 - y0], 'cable', qa); })(t9 / 8, (t9 + 1) / 8);
       sube(u.py - 2); sube(ym - 32 * e - cab);
    }
    T.N.forEach(function (n) {
      var y0 = n.t.y0, c = n.art.cuerpo, z = n.z || 1, x = n.px + (c.x + c.w / 2) * e, y = n.py + (c.y + c.h / 2) * e, rd = { f: n.dib.f, o: recetaDe(n.dib.o), e: Math.round(e * z * 1e4) / 1e4, s: r1(L * 10) / 10, m: n.max };
      // la losa, el soporte de strut (dos patas con su pie), los tacos a la pared y la tierra del transformador van con su equipo
      if (n.enMuro && n.k === 'panel' && n.px + c.x * e - bx1 - PW > 16) { n.enMuro = 0; n.pie = 1; }      // lejos de la pared: en su soporte
      if (n.losa) rd.lo = r1(n.b * e * 10) / 10; if (n.pie) rd.pie = r1(n.base); if (n.enMuro) rd.ta = r1(Math.max(1, n.px + c.x * e - bx1 - PW)); if (n.sds && n.piso === 1) rd.gs = r1(n.base); if (n.ex) rd.ex = 1; if (n.esp1) rd.esp = 1;
      if (n.blk.R.length) {      // el letrero: lx, su ancla (izquierda, centro o derecha); ly, su orilla de arriba o, si va encima del equipo, la de abajo
        var bx = n.px + n.lx, by = y0 - n.ly; rd.an = n.num || n.pos === 'pie' ? 'i' : n.an || 'i'; if (n.pos === 'arr') rd.ab = 1;
        rd.lx = r1((rd.an === 'c' ? bx + n.blk.w / 2 : rd.an === 'd' ? bx + n.blk.w : bx) - x); rd.ly = r1((rd.ab ? by + letrero(n.key, rd, n.le).h : by) - y);
        if (n.num) Z.bu.push(burbuja('n:' + n.clave, n.num, [bx + n.w0 + 4 + rb, by + L * 0.64]));
      }
      Z.eq.push({ k: n.clave, c: 'symbols', key: n.key, x: x, y: y, rd: rd, le: LE[n.clave], n: n });
      n.cj = cajas(n, e); n.cj.forEach(function (c) { obst(c, c[4] || 'eq', n); }); if (n.pie) obst([n.px + c.x * e - 6.6, y0 - n.base, n.w + 13, n.base], 'pad', n);
      sube(n.py - 2); if (n.blk.R.length) { sube(y0 - n.ly - 2); obst([n.px + n.lx, y0 - n.ly, n.blk.w, n.blk.h], 'txt', 'n:' + n.id); }
    });

    /* los tubos, y los que van agrupados */
    var LI = [];
    T.E.forEach(function (q) { (q.trz || []).forEach(function (z, j) { LI.push({ q: q, pts: z.pts, z: z, d: q.dt, id: q.id + (j ? ':' + (j + 1) : ''), j: j, g: q.id, h: q.m === 'sot' ? -1 : q.redes && q.redes.length ? Math.max.apply(null, q.redes.map(function (r) { return r.n.y || 0; })) : 0 }); }); });
    T.N.forEach(function (a) {
      if (!a.racks) return; var id = 'rack:' + a.id, qr = { id: id }, RK = R.RK; LI.nr = 0;
      a.racks.forEach(function (z, j) {
        var y = z.f.y0 - z.y, h = z.xt != null ? (z.f.i >= a.t.i || z.f === a.t ? a.haz : a.hazB) : null, fin = h && z.f.i === h.hasta, X = z.xt, der, izq; if (z.f.k && z.f !== a.t) X = null; if (z.f === a.t && a.t.k) { h = { hasta: z.f.i }; fin = true; }
        var ini = X != null ? [X, h === a.hazB && h ? a.t.y0 - a.base : a.t.y0 - a.top + a.art.cuerpo.y * e] : null; der = X == null ? 1 : z.x2 > X + 2; izq = X != null && z.x1 < X - 2;
        if (X == null) pon([[z.x1, y], [z.x2, y]]); else {
          var recto = fin && z.caen.some(function (c) { return c.sube && Math.abs(c.x - X) < RK; });      // de su punta sigue derecho un tubo hacia arriba: ahí no dobla
          if (recto) pon([ini, [X, y - RK / 2]], 1);
          if (fin && !recto) { if (der) pon([ini, [X, y], [z.x2 + (z.s2 ? 0 : 5), y]]); else if (izq) pon([ini, [X, y], [z.x1 - 5, y]]); else pon([ini, [X, y]]); } else if (der) pon([[X + RK / 2, y], [z.x2 + (z.s2 ? 0 : 5), y]]);
          if (izq && (der || !fin || recto)) pon([[X - RK / 2, y], [z.x1 - 5, y]]);
        }
        function pon(p, tapa) { var u = p[p.length - 1]; LI.push({ haz: 1, l0: p[0] === ini ? 0 : X != null ? 2 : 3, fin: tapa || Math.abs(u[0] - z.x2) > 1 && !(X != null && Math.abs(u[0] - X) < 1) ? 1 : 0, q: qr, pts: p, d: RK, id: a.clave + ':' + (LI.nr = (LI.nr || 0) + 1), a: a, g: id, h: z.y, z: { f: z.f } }); }
        z.ry = y;
      });
    });
    LI.forEach(function (t) { segCajas(t.pts, t.d).forEach(function (s) { obst(s, t.haz ? 'rack' : 'tubo', t.q); sube(s[1] - 2); baja(s[1] + s[3] + 2); }); });
    LI.sort(function (a, b) { return a.h - b.h; });
    R.TU = LI; R.saltos = 0; R.X = [];
    LI.forEach(function (t, k) {
      var q = t.q, S = segs2(t.pts), rd, g0 = t.z.f.y0, pts = t.pts, n = pts.length, v, w9, v9;
      if (q.m !== 'aereo') LI.slice(0, k).forEach(function (p) {      // dónde cruza a otro: ahí no va ninguna burbuja (el hueco lo pone el dibujo: cruces)
        if (p.g === t.g || p.q.m === 'aereo') return; segs2(p.pts).forEach(function (a) { S.forEach(function (b) {
          if (a.v === b.v) return; var h = a.v ? b : a, v = a.v ? a : b, x = v.x, y = h.y; if (!(x > h.a + 0.5 && x < h.b - 0.5 && y > v.a + 0.5 && y < v.b - 0.5)) return; R.saltos++; R.X.push([x, y]);
        }); });
      });
      if (t.haz) { rd = { t: 'rack', d: r1(t.d * 10) / 10, r: 12, de: t.a.clave }; if (t.fin) rd.tapa = 1; if (t.l0) rd.l0 = t.l0; else {      // el tronco: rd.nu, el punto donde empieza el grupo. Uno que sube derecho lleva ese punto en su primera rama
        rd.nu = 1; v = null; LI.forEach(function (o) { if (o.haz && o.g === t.g && o.l0 === 2 && Math.abs(o.pts[0][0] - pts[0][0]) < R.RK && (o.pts[0][1] - pts[0][1]) * (pts[1][1] - pts[0][1]) > 0 && (v == null || Math.abs(o.pts[0][1] - pts[0][1]) < Math.abs(v - pts[0][1]))) v = o.pts[0][1]; }); if (v != null) { v += (pts[0][1] > v ? 1 : -1) * R.RK / 2; if ((v - pts[1][1]) * (pts[0][1] - v) > 1) pts = [pts[0], [pts[0][0], v]].concat(pts.slice(1)); }
      }
      Z.ra.push({ k: 'r:' + t.id, c: 'areas', pts: pts, rd: rd }); return; }
      v9 = q.m === 'cabo' ? 1 : q.m === 'rack' ? 2 : 3; rd = { t: 'tubo', d: r1(q.dw * 100) / 100, r: Math.max(6, Math.min(15, 4 * q.dw)), de: q.m === 'aereo' ? 'mufa' : q.de.clave, a: q.a.clave }; if (q.cable) rd.cab = 1; if (t.z.c0 !== 1 && t.z.c0 !== 3 && q.m !== 'aereo') rd.l0 = v9; if (t.z.c1 !== 1) rd.l1 = v9;
      w9 = q.sv || q.sets || 1; if (w9 > 1) { rd.s = w9; rd.sp = r1(q.sep * 10) / 10; rd.r += (w9 - 1) / 2 * (q.dw + q.sep); } rd.r = r1(rd.r);
      if (q.m === 'sot' || q.m === 'corte') {      // con un vértice justo en el grade: a rayas solo lo que va enterrado
        pts = pts.slice(); v = [];
        if (q.m === 'sot' && t.z.c0) { if (pts[0][1] < g0 - 2) { pts.splice(1, 0, [pts[0][0], g0]); v.push(0); } else { pts[0] = [pts[0][0], g0]; t.z.c0 = 0; } }
        if (t.z.c1) { n = pts.length; if (pts[n - 1][1] < g0 - 2) { pts.splice(n - 1, 0, [pts[n - 1][0], g0]); v.push(n - 1); } else { pts[n - 1] = [pts[n - 1][0], g0]; t.z.c1 = 0; } }
        rd.v = v;
      }
      if (t.z.z) rd.z = t.z.z;
      n = pts.length; [[pts[0], pts[1], t.z.c0, q.de], [pts[n - 1], pts[n - 2], t.z.c1, q.a]].forEach(function (z, i) {      // el conector de cada punta: 1; 2: aprieta, en un gabinete lleno; 3: la marca de corte
        if (z[2] === 3) rd['c' + i] = 3; else if (z[2] === 1 && q.dw >= 2 && largoDe(z[0], z[1]) >= 4) rd['c' + i] = z[3].apr || q.ap ? 2 : 1;
      });
      Z.tu.push({ k: 't:' + t.id, c: 'areas', pts: pts, rd: rd });
    });

    /* la tierra del servicio, por debajo de la losa */
    if (R.varilla) {
      var v = R.varilla, q0 = R.gec[0], gx0 = q0.q.x, yp = -pieDeGab(q0.m, e), prof = v.signo ? LO + 7 : Math.max(LO + 5, 5.4 * e), sub = v.signo ? 0 : prof - 5.4 * e, tw = v.tb.w, th = v.tb.h, C, ok = null, xr, art = v.signo ? null : arte({ dib: { f: v.dos ? 'varilla2' : 'varilla1', o: {} } }), sy = prof + 6;
      function vx(i) { return gx0 + v.s * (i - 7) * e; }      // de pulgadas del dibujo de la varilla al papel: a un lado o al otro
      var sb = v.signo ? null : cableTierra(-yp, e, sub);
      Z.hi.push({ k: 'h:gec', c: 'areas', pts: [[gx0, yp], [gx0, v.signo ? sy : sb ? -sb.h : -7.9 * e + sub]], rd: { t: 'hilo', r: 5, de: q0.m.clave, a: 'tierra' } }); obst([gx0 - 1, yp, 2, -yp + prof], 'gec'); xr = v.signo ? gx0 : vx(14.5);
      if (v.signo) { obst([gx0 - 5.5, sy, 11, 6], 'var'); C = [[gx0 + 9, LO + 6], [gx0 - 9 - tw, LO + 6], [gx0 - tw / 2, sy + 9]]; }
      else {
        obst([vx(14.5) - 3.5 * e, 1, 7 * e, v.h + sub], 'var'); if (v.dos) { obst([vx(86.5) - 3.5 * e, 1, 7 * e, v.h + sub], 'var'); obst([Math.min(vx(14), vx(86)), 3 * e + sub, 72 * e, 6 * e], 'var'); }
        var sv = Math.max(5.5 * e, 3.5 * e + 2.6), de = vx(14.5) + sv, iz = vx(14.5) - sv - tw;      // (al lado de la varilla; con el dibujo chico, sin tocarla)
        C = v.dos ? [[vx(50.5) - tw / 2, 11 * e + sub], [Math.max(vx(14), vx(86)) + 8 * e, 9 + sub], [Math.min(vx(14), vx(86)) - 6 * e - tw, 11 + sub]] : [[v.s > 0 ? de : iz, 9 + prof * 0.6], [v.s > 0 ? iz : de, 9 + prof * 0.6], [v.s > 0 ? de : iz, 9 + prof + 3], [vx(14.5) - tw / 2, v.h + sub + 6]];
      }
      R.gec.slice(1).forEach(function (t) {
        var yq = -pieDeGab(t.m, e), xq = t.q.x, x9 = v.signo ? gx0 : xr + (xq > xr ? 1.5 : -1.5) * e; if (Math.abs(xq - gx0) < 3) return;
        Z.hi.push({ k: 'h:gec:' + t.m.clave, c: 'areas', pts: [[xq, yq], [xq, prof], [x9, prof]], rd: { t: 'hilo', r: 5, de: t.m.clave, a: 'tierra' } }); obst([xq - 1, yq, 2, prof - yq], 'gec'); obst([Math.min(xq, gx0), prof - 1, Math.abs(xq - gx0), 2], 'gec');
        LI.forEach(function (l) { segs2(l.pts).forEach(function (s) { if (s.v && s.x > Math.min(xq, x9) + 1 && s.x < Math.max(xq, x9) - 1 && s.a < prof && s.b > prof) R.X.push([s.x, prof]); }); });
      });
      C.forEach(function (c) { if (!ok && libre([c[0], c[1], tw, th], 2, null, 4)) ok = c; });
      if (!ok) { ok = C[C.length - 1]; for (i = 0; i < 40 && !libre([ok[0], ok[1], tw, th], 2, null, 4); i++) ok = [ok[0], ok[1] + 3]; }
      var ga = v.dos ? 'c' : ok[0] < xr - tw ? 'd' : v.signo && ok === C[2] ? 'c' : 'i', gx = v.signo ? gx0 : v.x + art.w * e / 2, gy = v.signo ? sy + 3 : -8 * e + sub + art.h * e / 2, gr = { f: v.signo ? 'signo' : v.dos ? 'varilla2' : 'varilla1', o: sb ? { sb: sb.o } : v.signo ? hiloSigno(-yp, e, sy) : {}, e: Math.round(e * 1e4) / 1e4, s: r1(L * 10) / 10, m: R.maxT, an: ga, lx: r1((ga === 'c' ? ok[0] + tw / 2 : ga === 'd' ? ok[0] + tw : ok[0]) - gx), ly: r1(ok[1] - gy) };
      if (v.s < 0) gr.esp = 1; Z.eq.push({ k: 'tierra', c: 'symbols', key: 'rd_tierra', x: gx, y: gy, rd: gr, le: LE.tierra }); obst([ok[0], ok[1], tw, th], 'txt', 'gec'); baja(ok[1] + th + 2); baja(v.signo ? sy + 8 : v.h + sub + 3);
    }
    if (R.varilla && num.tierra) (function () {      // su número: en el hilo entre las dos varillas; si no, a un lado, con su raya
      var v = R.varilla, x0 = R.gec[0].q.x, xt = v.signo ? x0 : x0 + v.s * 7.5 * e, C = [], ok = null, m = 2 * rb, k = 'n:tierra';
      if (v.dos) [0.5, 0.35, 0.65].forEach(function (t) { C.push([x0 + v.s * (7.5 + 72 * t) * e, 6.5 * e + LO * 0.3]); });
      [1, -1].forEach(function (s) { [14, 20, 28, 38, 50].forEach(function (d) { (v.signo ? [sy + 3, sy + 15, sy + 29] : [18, 30, 44]).forEach(function (y) { C.push(v.signo ? [xt + s * (d + 2), y, xt + s * 5.5, sy + 3] : [xt + s * d, y, xt, y]); }); }); });      // (la raya llega al signo)
      C.some(function (c) { var b = [c[0] - rb, c[1] - rb, m, m]; if (c.length > 2 ? libre(b, 1.2, null, 0, 1) : !O.some(function (o) { return !/gec|losa|var/.test(o.t) && toca(b, o.b, 1.2); })) ok = c; return !!ok; });
      if (!ok) { fal.push('burbuja ' + num.tierra); ok = C[0]; } Z.bu.push(burbuja(k, num.tierra, ok, ok.length > 2 ? [ok[2], ok[3]] : null)); O.forEach(function (o) { if (o.t === 'gec' || o.t === 'var') o.q = o.q || k; }); obst([ok[0] - rb, ok[1] - rb, m, m], 'bur', k); baja(ok[1] + rb + 1);
    })();
    T.N.forEach(function (n) { if (!n.sds || n.piso !== 1) return; var x = n.px + R.centro(n); obst([x - 5.5, n.t.y0 + 0.5, 11, 14], 'gec'); });
    /* de la compañía no se sabe cómo llega: el tubo se corta bajo tierra, y al lado, su letrero */
    if (R.utilB) {
      var tb9 = R.utilB, q9 = T.E.filter(function (q) { return q.m === 'corte'; })[0], x9 = q9.xb, ok9 = null, C9 = [], dy9;
      obst([x9 - 9, 33, 18, 7], 'var', q9);
      for (dy9 = LO + 6; dy9 < 80; dy9 += 6) C9.push([x9 - 9 - q9.dt / 2 - tb9.w, dy9, 'd'], [x9 + 9 + q9.dt / 2, dy9, 'i']); C9.push([x9 - tb9.w / 2, 44, 'c']);
      C9.forEach(function (c) { if (!ok9 && c[0] >= 0 && c[0] + tb9.w <= R.W && libre([c[0], c[1], tb9.w, tb9.h], 2, null, 4)) ok9 = c; }); if (!ok9) { fal.push('letrero de la compa\u00f1\u00eda'); ok9 = C9[C9.length - 1]; }
      Z.eq.push({ k: 'util', c: 'symbols', key: 'rd_util', x: x9, y: 36, rd: { f: 'corte', o: {}, e: Math.round(e * 1e4) / 1e4, s: r1(L * 10) / 10, m: R.maxU, an: 'i', lx: r1(ok9[0] - x9), ly: r1(ok9[1] - 36) }, le: LE.util }); if (num.util) Z.bu.push(burbuja('n:util', num.util, [ok9[0] + tb9.w0 + 4 + rb, ok9[1] + L * 0.64])); obst([ok9[0], ok9[1], tb9.w, tb9.h], 'txt', 'n:util'); baja(ok9[1] + tb9.h + 2);
    }

    /* el grade, con su rayado de tierra: solo afuera */
    function tierra(x0, x1, y) {
      trazo('gr', 'g', 'l', [x0, y, x1, y]); var sal = O.filter(function (o) { return o.b[1] < y + 12 && o.b[1] + o.b[3] > y + 1 && !/^(muro|losa|eq|pad)$/.test(o.t); }), i, P = [];
      for (i = x0 + 5; i < x1 - 14; i += 26) if (!sal.some(function (o) { return i + 13 > o.b[0] - 1 && i < o.b[0] + o.b[2] + 1; })) P.push(i); if (P.length) trazo('gr', 'f', 't', [y].concat(P));
    }
    var xi = T.aereo || !T.izq.length ? (T.izq.length ? T.izq[0].px - 2 : R.px0 || 0) : 0; tierra(xi, R.hayEd ? bx0 - PW : R.W, 0); if (R.hayEd && !F0.sig && T.der.length) tierra(bx1 + PW, Math.max.apply(null, T.der.map(function (n) { return n.x + n.r; })) + 4, 0);
    F.slice(NP).forEach(function (f) { if (f.piso === 1 && !f.sig && T.der.length) tierra(f.x1 + PW, Math.max.apply(null, T.der.map(function (n) { return n.x + n.r; })) + 4, f.y0); });

    /* el nombre de la pared de afuera, y de donde sigue cada corte */
    if (bf) {
      // arriba, en un renglón o en dos; si ahí no hay hueco, el primero que haya más abajo en la misma pared
      var okf = null, dos9 = suelto(R.dosP(), R.zPared, 1), ahi9 = function (S, y9, m, mt) { if (okf || y9 > -S.h - 8) return; for (var x = px0 + 7; x + S.w < px1 - 4 && !okf; x += 3) if (libre([x, y9, S.w, S.h], m, null, mt)) { okf = [x, y9]; bf.S = S; } }, uno9 = bf.S, y9;
      [uno9, dos9].forEach(function (S) { ahi9(S, bf.y, 2, 5); }); for (y9 = bf.y + 6; y9 < -8 && !okf; y9 += 6) [uno9, dos9].forEach(function (S) { ahi9(S, y9, 5, 8); }); for (y9 = bf.y + 6; y9 < -8 && !okf; y9 += 2) [uno9, dos9].forEach(function (S) { ahi9(S, y9, 2.5, 4); });      // (la última vuelta, con menos aire)
      if (okf) texto('piso:fa', okf[0], okf[1], bf.S); else fal.push('letrero de la pared');
    }
    marcas.forEach(function (m) {
      [[m.f, m.f.x1, 1, 'MATCH LINE ' + m.l + ' - SEE BELOW'], [m.s, m.s.x0, -1, 'MATCH LINE ' + m.l]].forEach(function (z, i) {
        var t = z[3], w = ancho(t, L, 1), y, ok = null, x, f = z[0]; [f.y0 + LO + 8].concat([0, 1, 2, 3, 4, 5].map(function (j) { return f.y0 + LO + 10 + j * 5; }).filter(function (y) { return !f.k || y + L * 1.17 < f.y0 + f.hondo + 2; }), f.k || f.i === 0 ? [] : [f.techo + 5, f.y0 - L * 1.3 - 4]).forEach(function (y) { x = z[2] > 0 ? z[1] - w - 7 : z[1] + 7; if (!ok && libre([x, y, w, L * 1.17], 1.5, null, 3)) ok = [x, y]; });
        for (var dx9 = 0; dx9 < 260 && !ok; dx9 += 14) for (y = f.y0 + LO + 8; y < f.y0 + Math.max(f.hondo, f.k ? 0 : 46) - L * 1.17 - 1 && !ok; y += 6) { x = z[2] > 0 ? z[1] - w - 7 - dx9 : z[1] + 7 + dx9; if (libre([x, y, w, L * 1.17], 1.5, null, 3)) ok = [x, y]; } x = z[2] > 0 ? z[1] - w - 7 : z[1] + 7;
        if ((f.i || f.k) && !ok) for (y = f.techo + 5; y < f.y0 - L * 1.4 && !ok; y += 5) if (libre([x, y, w, L * 1.17], 1.5, null, 3)) ok = [x, y];
        if (ok) { texto('match:' + m.l + (i ? ':2' : ''), ok[0], ok[1], suelto([t], L, 1)); baja(ok[1] + L * 1.17 + 2); } else fal.push('letrero ' + t);
      });
    });
    /* qué feeders van en cada grupo */
    T.N.forEach(function (a) { (a.racks || []).forEach(function (z) {
      if (z.caen.every(function (c) { return c.sube; }) && !z.s2) return; var ns = [], ok = null, x, t, w, f = z.f, y = z.ry - R.RK / 2 - 4 - L * 1.17; z.caen.forEach(function (c) { ns.push(c.q.n); }); if (z.s2) for (var g = f.sig; g; g = g.sig) a.racks.forEach(function (o) { if (o.f === g) o.caen.forEach(function (c) { ns.push(c.q.n); }); });
      if (z === a.racks[0]) T.orden.forEach(function (q) { if (q.de === a && q.m === 'cabo' && q.enRack) ns.push(q.n); });
      ns = ns.filter(function (n, i) { return ns.indexOf(n) === i; }).sort(function (p, q) { return p - q; }); t = 'GROUPED CONDUITS: ' + renglones(ns); w = ancho(t, L, 1);
      for (x = Math.max(z.x1, z.xt != null ? z.xt + 10 : z.x1) + 6; x < z.x2 + 20 && !ok; x += 6) if (x + w < f.x1 + (f === F0 && !f.sig ? 0 : 0) - 3 && libre([x, y, w, L * 1.17], 1.5, null, 2.5)) ok = [x, y];
      for (x = z.x1 + 6; x < z.x2 && !ok; x += 6) if (libre([x, z.ry + R.RK / 2 + 4, w, L * 1.17], 1.5, null, 2.5)) ok = [x, z.ry + R.RK / 2 + 4];
      if (ok) { texto('rk:' + a.clave + (z === a.racks[0] ? '' : ':' + f.i), ok[0], ok[1], suelto([t], L, 1)); Z.tx[Z.tx.length - 1].f = T.orden.filter(function (q) { return q.n && ns.indexOf(q.n) >= 0; }).map(function (q) { return 't:' + q.id; }); }
    }); });

    /* los números de los tubos */
    function lejosX(c) { return !R.X.some(function (x) { return Math.abs(x[0] - c[0]) < CUARTO + 0.5 && Math.abs(x[1] - c[1]) < CUARTO + 0.5; }); }
    function pon(q, c, j, l) { sube(c[1] - rb - 1); baja(c[1] + rb + 1); Z.bu.push(burbuja('b:' + q.id + (j ? ':2' : ''), q.n, c, l && l[0])); obst([c[0] - rb, c[1] - rb, 2 * rb, 2 * rb], 'bur', 'b' + q.n); }
    // la burbuja al lado del tubo, con su linea de llamada. sop: la raya puede cruzar las patas del soporte de sus dos equipos y el techo (en un tubo corto que sube a un desconectivo en la azotea no hay otro sitio)
    function conRaya(q, z, lejos, sop) {
      var S = [], i, p = q.m === 'aereo' ? [[z.pts[0][0], R.pieMufa], z.pts[z.pts.length - 1]] : z.pts, dd, k, w, a, b, l, v, sg, c, ra, best = null; for (i = p.length - 1; i > 0; i--) S.push([p[i], p[i - 1]]); S.sort(function (x, y) { return largoDe(y[0], y[1]) - largoDe(x[0], x[1]); });
      S.some(function (s) {
        a = s[0]; b = s[1]; v = esV(a, b); l = largoDe(a, b); if (l < 9) return false; sg = v ? (b[1] > a[1] ? 1 : -1) : (b[0] > a[0] ? 1 : -1);
        for (dd = rb + 6; dd < rb + (lejos ? 62 : 34); dd += 5) for (k = 0; k < l / 2 - 3; k += 3) for (i = 0; i < 4; i++) {
          w = i % 2 ? 1 : -1; var zz = l / 2 + (i < 2 ? k : -k); c = v ? [a[0] + w * (dd + q.dt / 2), a[1] + sg * zz] : [a[0] + sg * zz, a[1] + w * (dd + q.dt / 2)]; if (!lejosX(c) || !libre([c[0] - rb, c[1] - rb, 2 * rb, 2 * rb], 1.6)) continue;
          ra = v ? [Math.min(a[0], c[0]) + (w > 0 ? q.dt / 2 : rb), c[1] - 0.4, dd - rb, 0.8] : [c[0] - 0.4, Math.min(a[1], c[1]) + (w > 0 ? q.dt / 2 : rb), 0.8, dd - rb]; if (!libre(ra, 0.8, q, 0, sop, sop && [q.de, q.a])) continue;
          best = { c: c, l: v ? [[a[0] + w * q.dt / 2, c[1]], [c[0], c[1]]] : [[c[0], a[1] + w * q.dt / 2], [c[0], c[1]]] }; return true;
        }
        return false;
      });
      return best;
    }
    function sesgada(q, z) {      // y si al lado no hay sitio: la burbuja donde lo haya, con la línea de llamada a sesgo, que no toque a nadie más
      var p = q.m === 'aereo' ? [[z.pts[0][0], R.pieMufa], z.pts[z.pts.length - 1]] : z.pts, i, k, a, b, l, d, g, w, c, t, bien, u, best = null;
      for (i = 1; i < p.length; i++) { a = p[i - 1]; b = p[i]; l = largoDe(a, b); if (l < 6) continue;
        for (k = 4; k <= l - 3; k += 6) { u = [a[0] + (b[0] - a[0]) * k / l, a[1] + (b[1] - a[1]) * k / l];
          for (d = rb + 8; d < rb + 66 && (!best || d < best.d); d += 7) for (g = 0; g < 8; g++) {
            w = Math.PI / 4 * g + Math.PI / 8; c = [u[0] + d * Math.cos(w), u[1] + d * Math.sin(w)]; if (!lejosX(c) || !libre([c[0] - rb, c[1] - rb, 2 * rb, 2 * rb], 1.6)) continue;
            for (bien = true, t = d - rb; t > q.dt / 2 && bien; t -= 2.5) bien = libre([u[0] + t * Math.cos(w) - 0.6, u[1] + t * Math.sin(w) - 0.6, 1.2, 1.2], 0.6, q);
            if (bien) { best = { d: d, c: c, l: [u, c] }; break; }
          } } }
      return best;
    }
    function enTubo(q, z, aire, sobreLosa) {
      var best = null, i, p = z.pts, a, b, l, v, k, lo, hi, c, co, n; if (q.m === 'aereo') p = [[p[0][0], R.pieMufa], p[p.length - 1]]; n = p.length;
      for (i = 1; i < n; i++) {
        a = p[i - 1]; b = p[i]; l = largoDe(a, b); v = esV(a, b); lo = i === 1 ? (z.c0 === 1 ? aire + rb : rb + 3) : rb + 4; hi = i === n - 1 ? (z.c1 === 1 ? aire + rb : rb + 3) : rb + 4;
        for (k = lo; k <= l - hi + 0.01; k += 2.5) {
          c = v ? [a[0], a[1] + (b[1] > a[1] ? k : -k)] : [a[0] + (b[0] > a[0] ? k : -k), a[1]];
          co = Math.abs(k - l / 2) / l * 5 + (v ? 0.6 : 0) - Math.min(l, 160) / 40 + (i < n - 1 && !v ? 0 : 0.3); if (best && co >= best.co) continue;
          if ((q.m === 'sot' || q.m === 'corte') && Math.abs(c[1] - z.f.y0) < rb + 5) continue;
          if (!lejosX(c) || !libre([c[0] - rb, c[1] - rb, 2 * rb, 2 * rb], 1.1, q, 0, sobreLosa)) continue; best = { co: co, c: c };
        }
      }
      return best;
    }
    function medioDe(q, z) { var p = z.pts, i, m = 0, c = p[0], l; for (i = 1; i < p.length; i++) { l = largoDe(p[i - 1], p[i]); if (l > m) { m = l; c = [(p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2]; } } return c; }
    T.orden.forEach(function (q) {
      if (!q.n) return; if (!q.trz) { fal.push('sin tubo ' + q.id); return; }
      q.trz.forEach(function (z, j) {
        if (j && z.c0 !== 1 && z.c1 !== 1 && j < q.trz.length - 1) return; var r = null;
        if (q.m === 'cabo') { r = { c: j || q.enRack ? z.pts[0] : z.pts[z.pts.length - 1] }; if (!libre([r.c[0] - rb, r.c[1] - rb, 2 * rb, 2 * rb], 0.6, q) || !lejosX(r.c)) r = conRaya(q, z, 1); }
        else if (q.m === 'nip' || q.m === 'corte') r = conRaya(q, z) || enTubo(q, z, 6) || conRaya(q, z, 1); else r = enTubo(q, z, CUARTO) || conRaya(q, z) || enTubo(q, z, 8) || enTubo(q, z, 8, 1) || conRaya(q, z, 1);
        r = r || conRaya(q, z, 1, 1) || sesgada(q, z); if (!r) { fal.push('burbuja ' + q.n); r = { c: medioDe(q, z) }; } pon(q, r.c, j, r.l);
      });
    });

    /* el edificio, en pocas piezas: cada una, el rectángulo que la encierra y sus trazos adentro */
    R.Z = ['gr', 'ed'].concat(Object.keys(QE).filter(function (k) { return /^ed:/.test(k); }), 'fa', 'nv').filter(function (k) { return QE[k]; }).map(function (k) { return edificio(k, QE[k]); }).concat(Z.hi, Z.ra, Z.tu, Z.eq, Z.tx, Z.bu);
    R.O = O; R.top = top; R.bot = bot; R.fal = fal; R.altoReal = bot - top; return R;
  }
  function recetaDe(o) { var r = {}, k; for (k in o) if (o[k] != null) r[k] = o[k]; return r; }
  function cruda(n) { return Math.round(n * 10) / 10; }
  // los números de un trazo: 'r' (un rayado) lleva x, y, ancho, alto y paso; 't' (tierra), la altura y dónde va cada grupo de rayitas; los demás, puntos
  function enTrazo(q, fx, fy) { return q.slice(0, 2).concat(q.slice(2).map(function (n, i) { return cruda(q[1] === 't' ? (i ? fx(n) : fy(n)) : q[1] === 'r' ? (i === 0 ? fx(n) : i === 1 ? fy(n) : n) : i % 2 ? fy(n) : fx(n)); })); }
  function edificio(k, Q) {
    var X = [], Y = [], x0, y0, w, h, x = function (n) { X.push(n); return n; }, y = function (n) { Y.push(n); return n; };
    Q.forEach(function (q) { enTrazo(q, x, y); if (q[1] === 'r') { X.push(q[2] + q[4]); Y.push(q[3] + q[5]); } else if (q[1] === 't') Y.push(q[2] + 6); });
    x0 = Math.min.apply(null, X); y0 = Math.min.apply(null, Y); w = Math.max.apply(null, X) - x0; h = Math.max(1, Math.max.apply(null, Y) - y0);
    return { k: k, c: 'areas', pts: [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h], [x0, y0]], rd: { t: 'ed', w: cruda(w), h: cruda(h), q: Q.map(function (q) { return enTrazo(q, function (n) { return n - x0; }, function (n) { return n - y0; }); }) } };
  }

  /* ================================================================== el título, las notas y la tabla de feeders. (Las numeradas se reparten en js/riser-notas.js) */
  // lo que mide la tabla, de lo que diga cada casilla: { w: sus columnas, W: un paño, n: filas por paño, r: el alto de una fila, y0: su título, tw, th: todo }
  function medTabla(rd, le) {
    var s = rd.s, k = rd.k || 1, f = rd.f || [], w = COLS.map(function (c) { return Math.max(ancho(c[1], s, 1), Math.max.apply(null, [0].concat(f.map(function (t) { return ancho(le[t + '.' + c[0]] || '', s); })))) + 9; }), W = suma(w, function (x) { return x; }), n = Math.max(1, Math.ceil(f.length / k)), r = s * 1.5, y0 = s * 1.25 + 5;
    return { w: w, W: W, n: n, k: k, r: r, y0: y0, tw: k * (W + 14) - 14, th: y0 + (n + 1) * r };
  }
  // qué fila cae en (x, y), en puntos desde la esquina de la tabla o de RISER NOTES, y el recuadro de la fila i, en unidades del dibujo
  function filaEn(key, rd, le, x, y) {
    var n = (rd.f || []).length, m, p, i, b = 0, d, best = 1e9; if (key === 'rd_rnotas') { sitiosRN(rd, notasRN(rd, le)).forEach(function (q, k) { d = Math.max(q.x - x, 0, x - q.x - rd.m) * 3 + Math.max(q.y - y, 0, y - q.y - q.h); if (d < best) { best = d; b = k; } }); return b; }
    m = medTabla(rd, le); p = Math.max(0, Math.min(m.k - 1, Math.floor((x + 7) / (m.W + 14)))); i = Math.floor((y - m.y0) / m.r) - 1; return Math.max(0, Math.min(n - 1, p * m.n + Math.max(0, Math.min(m.n - 1, i))));
  }
  function cajaFila(key, rd, le, i) {
    var m, p, q; if (key === 'rd_rnotas') { q = sitiosRN(rd, notasRN(rd, le))[i] || { x: 0, y: 0, h: 0 }; return [q.x - 2, q.y - rd.s * 0.3, rd.m + 4, q.h].map(function (v) { return v * U; }); }
    m = medTabla(rd, le); p = Math.floor(i / m.n); return [p * (m.W + 14), m.y0 + m.r * (i % m.n + 1), m.W, m.r].map(function (v) { return v * U; });
  }
  // GENERAL NOTES, en renglones, con su letra (sin I ni O; después de la Z, AA, AB…)
  function notasEn(t, s, m) { var L = []; String(t || '').split('\n').forEach(function (u, i) { corta(u, s, Math.max(40, m - s * 1.9)).forEach(function (v, j) { L.push({ n: j ? '' : letraN(i) + '.', t: v }); }); }); return L; }
  function letraN(i) { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ', n = A.length; return (i >= n ? A.charAt(Math.floor(i / n - 1) % n) : '') + A.charAt(i % n); }
  function altoTit(L) { return Math.max(12.5, L * 1.75); }
  // en papel grande crecen con la letra el círculo, el suyo y el aire de debajo de la raya: g. Y lo que ocupa todo, hasta donde empieza lo que sigue
  function crece9(s) { return Math.max(1, s / 14.7); }
  function hueco9(L) { return altoTit(L) * 1.2 + 24 * crece9(altoTit(L)); }

  /* LAS MANERAS DE PONER LO DE ABAJO en ese papel. A la izquierda, el título y GENERAL NOTES; a su derecha, RISER NOTES en 1 a 5 columnas; y la tabla, si la lleva, donde diga t: a la derecha de
     las notas ('abajo'), debajo de todo ('debajo'), a lo alto por la derecha ('derecha') o en el cielo libre ('cielo'); sin tabla, 'solo'.
     → [{ t, k: paños de la tabla, s: su letra, W y H: lo que ocupa, wn: el ancho de las generales, nl: cuántos renglones, m y c: el ancho y cuántas columnas, Ln: la letra de las notas }] */
  function pieDe(T, util, L, G) {
    var W = util[0], A = [], X = textosDe(T, W, L, G), F, F1, le, rd, tb, k;
    // el renglón de abajo en `an` puntos: de los cuatro anchos de las generales y las columnas que quepan, lo más bajo
    function fila(an) {
      var mejor = null; [0.24, 0.28, 0.33, 0.4].forEach(function (z) {
        var wn = Math.max(X.wT, Math.min(400, an * z)), c, m, h;
        for (c = 1; c <= 5; c++) { m = red(Math.min(430, (an - wn - 26 * c) / c)); if (m < 200) break; h = altoPie(X, wn, m, c); if (!mejor || h.H < mejor.H - 4) mejor = { H: h.H, wn: wn, nl: h.nl, m: m, c: c }; }
      });
      return mejor;
    }
    function mete(o, f) { var k; if (!f) return; o = mez(mez({ Ln: X.Ln, W: W, H: f.H }, f), o); if (rd) { o.f = rd.f; o.s = rd.s; } for (k in o) if (typeof o[k] === 'number') o[k] = Math.ceil(o[k] * 1000) / 1000; A.push(o); }      // (redondo desde ya, como lo guarda congela)
    F = fila(W); if (G.modo !== 'tabla') { mete({ t: 'solo' }, F); return A; }
    le = tablaDe(T, X.LI); rd = filasDe(X); function mideT(k) { rd.k = k; return medTabla(rd, le); }
    for (k = 1; k <= 3; k++) { tb = mideT(k); F1 = fila(W - tb.tw - 24); if (F1) mete({ t: 'abajo', k: k, H: Math.max(tb.th, F1.H) }, F1); }
    if (!F) return A;
    for (k = 1; k <= 3; k++) { tb = mideT(k); if (tb.tw > W) break; mete({ t: 'debajo', k: k, H: F.H + 12 + tb.th, y: F.H + 12 }, F); if (tb.th < 60) break; }
    tb = mideT(1); if (tb.W < W * 0.42 && (rd.f.length > 11 || T.pisos.length > 2)) mete({ t: 'derecha', k: 1, W: W - tb.W - 22, hT: tb.th }, F);
    if (hayCielo(T) && rd.f.length < 14) mete({ t: 'cielo', k: 1, hT: tb.th, tw: tb.W }, F);
    return A;
  }
  // lo que hay que poner abajo: la lista (LI), las notas numeradas (Q), las generales (gen), y lo que pide el título. Ln: su letra, de 3/32" para arriba; crece con el papel, y en una casa más
  function textosDe(T, W, L, G) {
    var LI = RN().lista(T, G.modo), crece = T.casa ? Math.max(1, Math.min(W > 2000 ? 1.6 : 1.32, W / 1134)) : W > 2000 ? 1.5 : 1;
    return { LI: LI, Q: LI.slice(LI.nT).map(function (x) { return x.t; }), gen: generales({ t: notasDe(T, G).join('\n'), mas: suyas(T) }), wT: Math.max(210, ancho(tituloDe(T), altoTit(L), 1) + 44 * crece9(altoTit(L))), hT: hueco9(L), Ln: red(Math.max(6.76, Math.min(L, 6.76 * 1.12 * crece))) };
  }
  function filasDe(X) { return { s: X.Ln, k: 1, f: X.LI.slice(0, X.LI.nT).map(function (x) { return x.k; }) }; }
  function altoPie(X, wn, m, c) { var nl = notasEn(X.gen, X.Ln, wn).length; return { nl: nl, H: Math.max(X.hT + 14 + X.Ln * 1.6 + nl * X.Ln * 1.25, X.Q.length ? RN().columnas(X.Q, X.Ln, m, c).H + 3 : 0) }; }
  /* el mismo sitio de la vez pasada (a: el A congelado), si lo de hoy cabe en él: así, cambiar un nombre o una nota no mueve el dibujo. Null si ya no cabe, y se busca entre los de pieDe */
  function pieFijo(T, util, L, G, a) {
    var X, h, o, tb; if (!a.m || !a.c) return null; X = textosDe(T, util[0], L, G); h = altoPie(X, a.wn, a.m, a.c); o = mez(a, { nl: h.nl, Ln: X.Ln }); if (Math.abs(X.Ln - a.Ln) > 0.01 || X.wT > a.wn + 0.5) return null;
    if (G.modo !== 'tabla') return h.H <= a.H + 0.5 ? o : null; o = mez(o, filasDe(X)); o.k = a.k || 1; tb = medTabla(o, tablaDe(T, X.LI));
    if (a.t === 'abajo') return h.H <= a.H + 0.5 && tb.th <= a.H + 0.5 && a.wn + 26 * a.c + a.m * a.c + tb.tw + 24 <= util[0] + 0.7 ? o : null;
    if (a.t === 'debajo') return h.H + 12 <= a.y + 0.5 && a.y + tb.th <= a.H + 0.5 && tb.tw <= util[0] ? o : null;
    return h.H <= a.H + 0.5 && tb.W <= (a.t === 'cielo' ? a.tw : util[0] - a.W - 22) + 0.5 ? mez(o, { hT: tb.th }) : null;
  }
  // con pisos arriba y una pared de afuera ancha, a la izquierda queda cielo: ahí cabe la tabla
  function hayCielo(T) { return !T.casa && !T.aereo && T.izq.length > 0 && T.fach.length > 0 && T.pisos.filter(function (p) { return p !== AZOTEA; }).length > 1; }

  /* ================================================================== que quepa: la escala más grande que da el papel */
  function prueba(T, G) {
    if (T.casa) return pruebaCasa(T, G); var R = traza(T, G), i, ll; for (i = 0; i < 4 && R.mal && !R.fatal && R.lleno && !G.ver && R.W < G.W - 30; i++) { G = mez(G, { cola: (G.cola || 0) + Math.max(45, (G.W - R.W) * 0.3) }); R = traza(T, G); }
    for (i = 0; i < 4 && R.mal && !R.fatal && R.lleno && !G.ver; i++) { ll = mez(G.lleno || {}, {}); ll[R.lleno] = (ll[R.lleno] || 1) * 0.84; G = mez(G, { lleno: ll }); R = traza(T, G); }
    if (R.mal) return R;
    if (G.Hm && R.alto - 25 > G.Hm) { R.altoReal = R.alto - 25; R.fal = ['alto']; return R; }      // ya se ve que no cabe: no hace falta acomodar los letreros (esta cuenta sale hasta 25 pt de más)
    return compone(R);
  }
  function pruebaCasa(T, G) {      // una casa: js/riser-casa.js
    var C = raiz.RISER_CASA, R = C.traza(T, G); if (R.mal) return R; if (G.Hm && R.alto - 60 > G.Hm) { R.altoReal = R.alto - 60; R.fal = ['alto']; return R; } return C.compone(R);
  }
  function mide(R, A, util) {      // ¿cabe en el papel, sin mirar si algo se pisa?
    if (R.mal || R.fal[0] === 'alto') return false;
    if (A.t === 'cielo' && (!R.cielo || R.cielo.x1 - R.cielo.x0 < A.tw || R.cielo.y1 - R.cielo.y0 < A.hT)) return false;
    if (!R.nl) R.nl = {}; var id = A.Ln + '|' + A.wn; if (R.nl[id] == null) R.nl[id] = notasEn(generales({ t: notasDe(R.T, R.G, R).join('\n'), mas: suyas(R.T) }), A.Ln, A.wn).length;
    return R.altoReal <= util[1] - A.H - 14 && R.W <= A.W + 0.7 && (A.t !== 'derecha' || A.hT <= util[1] - A.H - 14) && R.nl[id] <= A.nl;
  }
  function pisa(R) { return R.Xc || (R.Xc = choques(R, true)); }
  function cabe(R, A, util) { return !R.mal && !R.fal.length && mide(R, A, util) && !pisa(R).length; }
  function ahora() { return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now(); }

  /* con tabla o solo con notas: en una casa nunca hay tabla; en un edificio, con más de 6 feeders sin contar la acometida */
  function modoDe(T) { return !T.casa && T.orden.filter(function (q) { return q.n && (q.clase !== 'serv' || q.tramo && q.de.k === 'banco'); }).length > 6 ? 'tabla' : 'notas'; }      // (de un banco sin main sale un hilo del servicio por unidad: esos también se cuentan)

  /* LA BÚSQUEDA, como una lista que se puede parar en cualquier punto: papel por papel, primero la letra más chica que se lee (3/32") de la escala grande a la chica, para saber pronto si
     cabe; con el tiempo que le quede a ese papel, letra y escala más grandes. Si en uno no salió, el que sigue. El último gasta todo lo que quede. Si en ninguno cabe limpio, el que menos se pisa (B.casi). Y si ni
     eso, se arma para uno más grande y sale encogido (R.z): nunca se queda sin dibujo */
  function busca(M, op) {
    var T = arbol(M), tope = op.tope || TOPE, P = op.papeles.map(function (p) { return { k: p.k, util: p.util }; }), ult = P[P.length - 1], B = { R: null, papel: null, casi: false, gasto: 0, vistas: 0, primero: null, fin: false }, F = null, ip = -1, casi = null, extra = false;
    function otro() {      // el papel que sigue, o lo que haya
      ip++;
      if (ip >= P.length) {
        if (casi && (casi.n <= 8 || extra)) { remataCasi(); return; }
        if (extra) { ultimo(); return; }
        extra = true; [1.3, 1.7, 2.3, 3.2].forEach(function (z) { P.push({ k: ult.k, util: [ult.util[0] * z, ult.util[1] * z], z: z }); });
      }
      F = fase(P[ip]);
    }
    function termina(R, p) { R.papel = p.k; if (p.z) R.z = p.z; R.letra = Math.min(R.L, R.A.Ln) / (p.z || 1); B.R = R; B.papel = p.k; B.fin = true; }
    function remataCasi() {
      var R = prueba(T, casi.G), X; R = remata(T, R, casi.A, casi.p.util); X = choques(R); B.casi = true; R.aprieta = quienes(R, X); termina(R, casi.p);
    }
    function ultimo() {      // ni en el triple: se dibuja de todos modos, con lo que se pise
      var U9 = [ult.util[0] * 4, ult.util[1] * 4], mo = modoDe(T), A9 = pieDe(T, U9, 6.79, { modo: mo })[0], R9 = null;
      [0.8, 0.5].some(function (e) { try { var G9 = { e: e, L: 6.79, W: A9.W, modo: mo, aire: 26, angosto: 2, bajo: 4, ver: 1, pared: T.casa ? PARED : 0 }; R9 = T.casa ? raiz.RISER_CASA.traza(T, G9) : traza(T, G9); if (R9.fatal) return false; if (T.casa) raiz.RISER_CASA.compone(R9); else compone(R9); return true; } catch (x) { R9 = null; return false; } });
      if (R9 && !R9.fatal) { R9 = remata(T, R9, A9, U9); B.casi = true; R9.aprieta = quienes(R9, choques(R9)); termina(R9, { k: ult.k, z: 4 }); } else B.fin = true;
    }
    function fase(p) {
      // una casa crece con el papel: cz, cuánto más ancho es que 11x17
      var util = p.util, casa = T.casa, cz = casa ? Math.max(1, Math.min(2.1, util[0] / 1134)) : 1, grande = casa ? cz : util[0] > 2000 ? 1.5 : 1, mo = modoDe(T), C = [], ms = 0, vueltas = 0, ic = 0, S = null, mejor = null, pule = null, ult9 = 0, pap = Math.max(0.66, Math.min(casa ? 2.1 : 1.5, util[0] / 1130));
      // vr, las maneras de apretar: 1, los nombres al lado en los pisos de arriba; 2, angosto; 4, los paneles más bajos. En una casa, solo angosto
      [6.79, 7.43, 8.38, 9.6].concat(cz > 1.1 ? [r1(9.6 * Math.sqrt(cz)), r1(9.6 * cz)] : []).forEach(function (L) { (casa ? [0, 2] : [0, 2, 1, 3, 4, 6]).forEach(function (vr) { if (!(vr & 1) || T.pisos.length > 1) C.push({ L: L, vr: vr }); }); });
      function nota(e, L, R, vr, ci) { return Math.min(e, 1.9 * grande) / 1.05 + 0.95 * Math.min(1.3 * grande, L / 6.76) - (vr & 2 ? 0.05 : 0) - (vr & 4 ? 0.08 : 0) + (ci ? 0.12 : 0) + (casa && e >= 1.4 ? L >= 8.38 ? 2 : L >= 7.43 ? 1 : 0 : 0) - (R ? R.cortes * 0.22 + Math.min(0.6, R.cruces * 0.04) + Math.min(0.5, (R.lejos9 || 0) * 0.05) + Math.max(0, (R.zP || 1) - 1.25) * 0.4 : 0); }
      function uno(G) { vueltas++; B.vistas++; return prueba(T, G); }
      function guarda(R, A, e, c) { var n = nota(e, c.L, R, c.vr, A.t === 'cielo') - (A.t === 'derecha' ? 0.45 * Math.max(0, 1 - A.hT / (R.altoReal + 14)) : 0); if (!mejor || n > mejor.nota) { if (!mejor && B.primero == null) B.primero = B.gasto + ms; mejor = { nota: n, A: A, G: R.G }; ult9 = ms; } }
      // el combo que sigue: una letra y una manera de apretar, con cada ancho que deja lo de abajo
      function abre() {      // ('otra': una cuenta de lo de abajo por paso. En un papel chico, todas seguidas trababan la pantalla)
        var ya = false; while (ic < C.length) {
          var c = C[ic]; if (!c.Ws) { if (ya) return 'otra'; c.AA = pieDe(T, util, c.L, { modo: mo }); c.Ws = []; c.AA.forEach(function (A) { A.w9 = A.t === 'cielo' ? 'cielo' : A.W; if (c.Ws.indexOf(A.w9) < 0) c.Ws.push(A.w9); }); ya = true; }
          if (!c.Ws.length) { ic++; continue; }
          var w = c.Ws.shift(), A1 = c.AA.filter(function (A) { return A.w9 === w; }), Hm = util[1] - 14 - Math.min.apply(null, A1.map(function (A) { return A.H; }));
          if (Hm < 60) continue;
          return { c: c, A1: A1, Hm: Hm, e: 2.1 * grande * Math.max(1, c.L / 7.4) };
        }
        return null;
      }
      function un() {      // una sola prueba. true: con este papel se acabó
        if (pule) return pule.paso();
        var tarde = op.vueltas ? vueltas >= op.vueltas : ms > (p === ult && !mejor ? Math.max(tope.papel, tope.total - B.gasto) : tope.papel * (p.z ? 0.5 : 1)) || mejor && ms - ult9 > tope.papel * 0.4 || !p.z && mejor && B.gasto + ms > tope.total;
        if (!S && !tarde) { S = abre(); if (S === 'otra') { S = null; return false; } }
        if (!S || tarde) { if (!mejor) return true; pule = pulidor(); return false; }
        var c = S.c, ci = S.A1[0].t === 'cielo', G0, R, ok, e = S.e;
        if (S.sube) {      // ya cupo: ¿y un pelo más grande?
          e = S.e0 * S.sube.shift(); R = uno(mez(S.G0, { e: e })); ok = S.A1.filter(function (A) { return cabe(R, A, util); });
          if (ok.length) { ok.forEach(function (A) { guarda(R, A, e, c); }); S = null; } else if (!S.sube.length) S = null;
          return false;
        }
        if (e <= 0.44 || mejor && nota(e, c.L, null, c.vr, ci) <= mejor.nota + 0.005) { S = null; return false; }
        G0 = { pap: pap, pared: T.casa ? PARED : 0, cielo: ci ? 1 : 0, e: Math.round(e * 1e4) / 1e4, L: c.L, W: S.A1[0].W, modo: mo, aire: 26, alLado: c.vr & 1, angosto: c.vr & 2, bajo: c.vr & 4, Hm: S.Hm }; R = uno(G0);
        ok = S.A1.filter(function (A) { return cabe(R, A, util); });
        if (ok.length) { ok.forEach(function (A) { guarda(R, A, e, c); }); S.sube = [1.036, 1.018]; S.e0 = e; S.G0 = R.G; return false; }
        if (!R.mal && R.fal[0] !== 'alto') S.A1.forEach(function (A) { if (!mide(R, A, util)) return; var n = R.fal.length * 2 + pisa(R).length; if (!casi || n < casi.n || n === casi.n && e > casi.e) casi = { n: n, e: e, A: A, G: R.G, p: p }; });
        S.e = e * (R.fatal ? 0.95 : !R.mal && R.fal[0] === 'alto' ? Math.max(0.8, Math.min(0.96, Math.pow(S.Hm / R.altoReal, 0.6))) : 0.95);
        return false;
      }
      // con la escala escogida: los carriles que menos se crucen, y lo que sobre a lo ancho, en aire entre equipos
      function pulidor() {
        var G = mejor.G, A = mejor.A, R = uno(G), cola = [{ fino: true }, { aire: 80 }, { aire: 60 }, { aire: 42 }], aire = false, R9 = null;
        return { paso: function () {
          var o = cola.shift(), R2; if (o && o.aire && aire) return false;
          if (o) { R2 = uno(mez(G, o)); if (cabe(R2, A, util) && R2.cruces <= R.cruces) { G = mez(R2.G, {}); R = R2; if (o.aire) aire = true; } return false; }
          if (!R9) { R9 = prueba(T, G); return false; }      // (en dos veces: es lo más largo de todo)
          termina(remata(T, R9, A, util), p); return true;
        } };
      }
      return { un: function () { var t = ahora(), r = un(); ms += ahora() - t; return r; }, ms: function () { return ms; } };
    }
    B.paso = function (dt) {
      var t0 = ahora(), antes = B.gasto, a = t0, b;
      while (!B.fin) { if (!F) otro(); else if (F.un() && !B.fin) { F = null; } b = ahora(); if (dt && b - t0 + (b - a) * 0.8 >= dt) break; a = b; }      // si otra como la última se pasa del rato, para ya: en un iPad lento cada una es larga
      B.gasto = antes + ahora() - t0; return B.fin;
    };
    return B;
  }
  // a quiénes les quedó algo encima, para decírselo: los números de los feeders y los nombres de los equipos
  function quienes(R, X) {
    var L = []; function va(t) { if (t && L.indexOf(t) < 0) L.push(t); }
    R.fal.forEach(function (t) { var m = /burbuja (\d+)/.exec(t); va(m ? m[1] : t); });
    X.forEach(function (x) { x.q.forEach(function (q) { if (!q) return; if (typeof q === 'string') { var m = /^b(\d+)$/.exec(q), n; if (m) va(m[1]); else { n = R.T.N.filter(function (z) { return 'n:' + z.id === q; })[0]; if (n) va(n.le.nom); } } else if (q.n) va(String(q.n)); else if (q.le) va(q.le.nom); }); });
    return L.slice(0, 12);
  }

  /* LO DE ABAJO, CENTRADO, y el dibujo encima de su centro. Con pocas notas el bloque no llega al borde derecho: pegado a la izquierda, el dibujo quedaba corrido hasta 2" (28/12/2026). x: cuánto se corre el
     bloque; cx: su centro, por donde se centra el dibujo; m: las columnas, un poco más angostas, para que lo que él escriba después siga cayendo dentro del papel. Se guarda con el acomodo (congela): así una
     nota que cambia no corre nada. LI: la lista de notas · tw: lo que mide la tabla, si va debajo */
  function centraPie(T, A, util, LI, tw) {
    var W = util[0], N = LI.slice(LI.nT).map(function (x) { return x.t; }), s = A.Ln, mejor = null, i, m, b;
    if (A.cx) return A; if (A.t === 'abajo' || A.t === 'derecha') return mez(A, { x: 0, cx: A.W / 2 });      // (la tabla ya llena el ancho)
    function mira(m) {      // con columnas de ese ancho: dónde queda el bloque, y a cuánto del centro. Null si ya no cabe a lo alto
      var C, cu, u = 0, x0, an = A.wn, nom = A.wn; if (N.length) {
        C = RN().columnas(N, s, m, A.c); if (C.H + 3 > A.H + 0.01) return null; cu = C.col.length; C.R.slice(C.col[cu - 1][0]).forEach(function (r) { r.forEach(function (t) { u = Math.max(u, ancho(t, s)); }); });
        an = A.wn + 26 * cu + (cu - 1) * m + RN().med(s).x0 + u; nom = A.wn + (26 + m) * A.c;
      }
      an = Math.max(an, tw || 0); x0 = Math.max(0, Math.min((W - an) / 2, W - Math.max(nom, tw || 0))); return { x: Math.round(x0 * 10) / 10, cx: Math.round((x0 + an / 2) * 10) / 10, m: m, d: Math.abs(W / 2 - x0 - an / 2) };
    }
    for (i = 0; i < 16 && (!mejor || mejor.d > 3); i++) { m = Math.floor(A.m * (1 - 0.02 * i) * 100) / 100; if (m < 180) break; b = mira(m); if (b && (!mejor || b.d < mejor.d - 0.5)) mejor = b; if (!N.length) break; }
    return mez(A, mejor ? { x: mejor.x, cx: mejor.cx, m: mejor.m } : { x: 0, cx: W / 2 });
  }
  /* todo junto: el dibujo en medio, y debajo el título, las notas y la tabla. R.P: las piezas, ya en el papel · R.f: el orden completo de los números, para `vistas` */
  function remata(T, R, A, util) {
    var L = R.L, modo = R.G.modo, LE = letrasDe(T, R.G, R), LI = RN().lista(T, modo), NO = LI.slice(LI.nT), P = [], dx, dy, yp = util[1] - A.H, H0 = yp - 14, sobra = T.casa ? Math.max(0, H0 - R.altoReal - 43) : 0, q = { tit: 'RISER NOTES' }, le, rd, m, x, y, bx;      // sobra: en una casa, lo de abajo se queda a 43 pt del dibujo, y todo junto se centra
    A = centraPie(T, A, util, LI, A.t === 'debajo' ? medTabla({ s: A.s, k: A.k || 1, f: A.f }, tablaDe(T, LI)).tw : 0); bx = A.x || 0; dx = r1(Math.max(0, Math.min(A.W - R.W, A.cx - R.W / 2))); dy = r1(-R.top + (sobra ? sobra / 2 : Math.max(0, (H0 - R.altoReal) * 0.5))); yp = r1(yp - sobra / 2); R.yp = yp;
    R.Z.forEach(function (p) { var z = mez(p, {}); if (z.pts) z.pts = z.pts.map(function (t) { return [t[0] + dx, t[1] + dy]; }); else { z.x += dx; z.y += dy; } P.push(z); });
    R.O.forEach(function (o) { o.b = [o.b[0] + dx, o.b[1] + dy, o.b[2], o.b[3], o.b[4]]; });
    P.push({ k: 'tit', c: 'symbols', key: 'rd_tit', x: bx, y: yp, rd: { s: red(altoTit(L)), b: red(Math.max(7.5, A.Ln)) }, le: LE.tit });
    P.push({ k: 'notas', c: 'symbols', key: 'rd_notas', x: r1(bx + 1), y: yp + hueco9(L) + 14 + A.Ln * 1.6, rd: { s: A.Ln, m: r1(A.wn) }, le: LE.notas });
    if (NO.length) {
      NO.forEach(function (z) { q[z.k] = z.t; }); rd = { s: A.Ln, m: A.m, c: A.c, g: 26, n: LI.nT + 1, f: NO.map(function (z) { return [z.k].concat(z.m || []).join('|'); }) }; if (modo === 'tabla') rd.u = LI.u;
      P.push({ k: 'rnotas', c: 'symbols', key: 'rd_rnotas', x: r1(bx + A.wn + 26), y: yp + 2, rd: rd, le: q });
    }
    if (modo === 'tabla') {
      rd = { s: A.s, k: A.k || 1, f: A.f }; le = tablaDe(T, LI); m = medTabla(rd, le);
      if (A.t === 'derecha') { x = util[0] - m.tw; y = 0; } else if (A.t === 'cielo') { x = dx + (R.cielo.x0 + R.cielo.x1 - m.tw) / 2; y = dy + (R.cielo.y0 + R.cielo.y1 - m.th) / 2; } else { x = A.t === 'debajo' ? bx : util[0] - m.tw; y = yp + (A.y || 0); }
      P.push({ k: 'tabla', c: 'symbols', key: 'rd_tabla', x: x, y: y, rd: rd, le: le });
    }
    RN().ata(T, P);
    // el orden del dibujo: el edificio, los hilos, los tubos, los equipos, los letreros y, encima de todo, los números
    R.P = P.filter(function (p) { return p.key !== 'rd_bur'; }).concat(P.filter(function (p) { return p.key === 'rd_bur'; }));
    R.f = LI.todo; R.w = util[0]; R.h = util[1]; R.A = A; R.util = util; R.dx = dx; R.dy = dy; R.huecos = huecosDe(T); return R;
  }
  function piezas(R) { return R.P; }

  /* EL ACOMODO, CONGELADO: con qué escala, letra y ancho se hizo. Con él, cambiar un nombre no mueve nada más y uno nuevo solo corre a sus vecinos */
  function congela(R) {
    var G = {}, A = {}; ['e', 'L', 'W', 'modo', 'aire', 'alLado', 'angosto', 'bajo', 'cielo', 'cola', 'lleno', 'fino', 'pap', 'pared', 'Hm'].forEach(function (k) { if (R.G[k]) G[k] = R.G[k] === true ? 1 : R.G[k]; });
    if (R.T.casa) G.casa = 1; ['t', 'k', 'W', 'H', 'wn', 'Ln', 'y', 'hT', 'tw', 'nl', 's', 'm', 'c', 'x', 'cx'].forEach(function (k) { if (R.A[k]) A[k] = typeof R.A[k] === 'number' ? Math.round(R.A[k] * 1000) / 1000 : R.A[k]; });
    G.an = {}; R.T.N.concat(R.T.util || []).forEach(function (n) { if (n.anN) G.an[n.clave] = n.anN; });
    return { u: [Math.round(R.util[0] * 10) / 10, Math.round(R.util[1] * 10) / 10], papel: R.papel, G: G, A: A };
  }
  function nivel(g) { return g && g.G && g.G.pared || 0; }      // con qué versión de la pared del servicio se hizo el dibujo (`arbol`)
  function arma(M, g) {
    var T = arbol(M, nivel(g)), G = g.G, A, R; if (!!G.casa !== !!T.casa || G.modo === 'notas' && modoDe(T) === 'tabla') return null;      // pasó de casa a edificio, o llegó el séptimo feeder y va con su tabla. (Con tabla y ya menos, la conserva)
    R = T.casa ? raiz.RISER_CASA.traza(T, G) : traza(T, G); if (R.mal) return null; if (T.casa) raiz.RISER_CASA.compone(R); else compone(R);
    A = pieFijo(T, g.u, G.L, G, g.A); if (!A || !cabe(R, A, g.u)) A = pieDe(T, g.u, G.L, G).filter(function (q) { return q.t === g.A.t && (q.k || 1) === (g.A.k || 1); })[0]; if (!A || !cabe(R, A, g.u)) return null;
    R = remata(T, R, A, g.u); R.papel = g.papel; R.letra = Math.min(R.L, A.Ln); return R;
  }
  function letras(M, g) { var T = arbol(M, nivel(g)); return letrasDe(T, g && g.G || { modo: modoDe(T) }); }

  /* de un sitio en el papel a la pieza de la app, sin id, ya como la deja sanea: así, abrirla y volver a guardarla no cambia ni una letra del archivo. b: dónde va la esquina; esc: el tamaño (1 = para 1/4" = 1'-0") */
  function pieza(p, b, esc) {
    var f = U * esc, en = function (q) { return [r1(q[0] * f + b[0]), r1(q[1] * f + b[1])]; }, g, e, a;
    if (p.c === 'areas') { g = p.pts.map(en); a = sanea(null, mez(p.rd, { k: esc }), p.le); e = { pts: g, open: true, pattern: 'none', lineStyle: 'solid', rd: a.rd }; if (a.le) e.le = a.le; a = mez(a.le || {}, {}); }      // (el primer pedazo de un tubo, con sus letras)
    else if (p.c === 'symbols') { g = [en([p.x, p.y])]; a = sanea(p.key, p.rd, p.le); e = { key: p.key, x: g[0][0], y: g[0][1], rot: 0, scale: esc, rd: a.rd, le: a.le }; a = mez(a.le, {}); }
    else { g = [en([p.x, p.y])]; a = { t: p.txt, s: Math.round(p.s * f * 100) / 100 }; e = { x: g[0][0], y: g[0][1], text: p.txt, size: a.s, bold: p.b ? 1 : 0, align: p.al }; }
    e.one = { k: p.k, g: g.map(function (q) { return q.slice(); }), a: a }; if (p.f) e.one.f = p.f.slice();      // (f: de qué tubos es un GROUPED CONDUITS)
    return { c: p.c, e: e };
  }

  /* ================================================================== CÓMO SE DIBUJA CADA PIEZA. Los gruesos, en puntos de papel (`pl`: cuánto se multiplican, para que en el papel salgan
     siempre iguales); lo que solo tapa lleva data-fondo y no sale en el DXF. Con memoria: mover una pieza no la vuelve a dibujar */
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function letra(x, y, t, s, b, an) { return '<text x="' + red(x) + '" y="' + red(y) + '" font-size="' + red(s) + '"' + (b ? ' font-weight="700"' : '') + (an === 'c' ? ' text-anchor="middle"' : an === 'd' ? ' text-anchor="end"' : '') + '>' + esc(t) + '</text>'; }
  function gr(g, pl) { return ' stroke-width="' + Math.round(GR[g] * (pl || 1) * 1000) / 1000 + '"'; }
  function cuadro(x, y, w, h, g, pl) { return '<rect x="' + red(x) + '" y="' + red(y) + '" width="' + red(w) + '" height="' + red(h) + '" fill="#fff"' + gr(g, pl) + '/>'; }
  function raya(P, g, pl, mas) { return '<path d="M' + P.map(function (q) { return red(q[0]) + ' ' + red(q[1]); }).join('L') + '" fill="none"' + gr(g, pl) + (mas || '') + '/>'; }
  function hayDibujo(f) { return typeof f === 'string' && (f === 'panel' || f === 'banco' || f === 'tablero' || (EQ.claves || []).indexOf(f) >= 0); }
  // el dibujo de esa receta, o la caja genérica si esta versión no lo conoce: { a: su arte, e, w, h: el gabinete en puntos, cx, cy: su centro dentro del dibujo, W, H: todo el dibujo }
  function cuerpoDe(key, rd, pl) {
    var a = null, e = rd.e || 1, c; if (rd.f === 'corte') return { a: null, e: 1, w: 18, h: 8, cx: 9, cy: 4, W: 18, H: 8 }; if (rd.f === 'signo') return { a: null, e: 1, w: 11, h: 6, cx: 5.5, cy: 3, W: 11, H: 6 };
    if (hayDibujo(rd.f)) { try { a = arte({ dib: { f: rd.f, o: rd.o || {} } }, pl ? e : 0, pl); } catch (x) { a = null; } }
    if (!a || !(a.w > 0) || !(a.w < 5e3)) { c = /^[id]$/.test(rd.an) && Math.abs(rd.lx) > 6 ? Math.min(40, 2 * (Math.abs(rd.lx) - 2.5)) : 40; return { a: null, e: 1, w: c, h: 30, cx: c / 2, cy: 15, W: c, H: 30, generico: 1 }; }      // (sin pisar su letrero, que va al lado)
    c = a.cuerpo; return { a: a, e: e, w: c.w * e, h: c.h * e, cx: (rd.esp ? a.w - c.x - c.w / 2 : c.x + c.w / 2) * e, cy: (c.y + c.h / 2) * e, W: a.w * e, H: a.h * e };
  }
  function signoTierra(y, pl) { return raya([[0, y], [0, y + 9]], 'm', pl) + tresRayas(y + 9, pl); }
  function tresRayas(y, pl) { return raya([[-5.5, y], [5.5, y]], 'm', pl) + raya([[-3.4, y + 2.4], [3.4, y + 2.4]], 'm', pl) + raya([[-1.4, y + 4.8], [1.4, y + 4.8]], 'm', pl); }
  function marcaCorte(x, y, l, v, pl) {      // el tubo sigue y no se sabe a dónde: la raya ondulada de siempre
    var a = l / 2, p = v ? ['M', x - a, y, 'c', a * 0.6, -4, a * 1.4, 4, 2 * a, 0] : ['M', x, y - a, 'c', -4, a * 0.6, 4, a * 1.4, 0, 2 * a];
    return '<path d="' + p.map(function (n) { return typeof n === 'number' ? red(n) + ' ' : n; }).join('') + '" fill="none"' + gr('m', pl) + '/>';
  }
  function dibujaEquipo(key, rd, le, pl) {
    var q = cuerpoDe(key, rd, pl), s = '', ab = q.H - q.cy, iz = -q.w / 2, d9, x, a, y, B, t, g9;
    if (rd.pie) {      // soporte de strut: dos patas con su pie y dos travesaños por detrás
      a = q.W - q.cx + q.w / 2 + 1.5; y = -q.cy + q.H * 0.16; s += cuadro(iz - 4.4, y, a + 6.8, 2.4, 'm', pl) + cuadro(iz - 4.4, -q.cy + q.H * 0.8, a + 6.8, 2.4, 'm', pl);
      [iz - 4.6, iz + a].forEach(function (z) { s += cuadro(z, y - 2, 2.4, ab + rd.pie - y + 2, 'm', pl) + cuadro(z - 2, ab + rd.pie - 1.8, 6.4, 1.8, 'm', pl); });
    }
    if (rd.ta) [0.2, 0.75].forEach(function (f) { s += cuadro(iz - rd.ta, -q.cy + q.H * f, rd.ta, 2.4, 'f', pl); });
    if (rd.lo) s += cuadro(iz - 2 * q.e, ab, q.w + 4 * q.e, rd.lo, 'm', pl);
    if (rd.gs) s += signoTierra(ab + rd.gs, pl);
    if (q.a) {
      d9 = q.a.svg; if (rd.ex) { g9 = 'stroke-width="' + String(Math.round(EQ.TRAZO.g * (pl || 1) / q.e * 1000) / 1000) + '"'; d9 = d9.split(g9 + '/>').join(g9 + ' stroke-dasharray="' + red(3.2 / q.e) + ' ' + red(1.6 / q.e) + '"/>'); }      // existente: el borde a rayas
      s += '<g transform="translate(' + red(rd.esp ? q.cx + 2 * (q.W / 2 - q.cx) : -q.cx) + ' ' + red(-q.cy) + ') scale(' + (rd.esp ? '-' : '') + q.e + (rd.esp ? ' ' + q.e : '') + ')">' + d9 + '</g>';
    } else if (rd.f === 'signo') s += ((rd.o || {}).hi ? raya([[0, -3 - rd.o.hi], [0, -3]], 'm', pl) : '') + tresRayas(-3, pl);
    else if (q.generico) s += cuadro(iz, -15, q.w, 30, 'g', pl) + raya([[iz, -15], [-iz, 15]], 'f', pl) + raya([[-iz, -15], [iz, 15]], 'f', pl);
    if (rd.s) { B = letrero(key, rd, le); y = (rd.ab ? rd.ly - B.h : rd.ly) || 0; x = rd.lx || 0; t = rd.an; s += '<g stroke="none">'; B.R.forEach(function (r) { s += letra(x, y + r.s * 0.93, r.t, r.s, r.b, t); y += r.s * 1.17; }); s += '</g>'; }
    return s;
  }
  function dibujaTabla(rd, le, pl) {
    var m = medTabla(rd, le), s = '', T = '', b9 = m.r * 0.5 + rd.s * 0.36, p, f = rd.f || [];
    for (p = 0; p < m.k; p++) (function (p) {
      var x = p * (m.W + 14), F = f.slice(p * m.n, (p + 1) * m.n), h = (F.length + 1) * m.r, xc = x, i; if (!F.length && p) return;
      T += letra(x, rd.s * 1.17, (le.tit || '') + (p && le.tit ? ' (CONT.)' : ''), rd.s * 1.25, 1);
      s += cuadro(x, m.y0, m.W, h, 'g', pl) + raya([[x, m.y0 + m.r], [x + m.W, m.y0 + m.r]], 'm', pl); for (i = 1; i < F.length; i++) s += raya([[x, m.y0 + m.r * (i + 1)], [x + m.W, m.y0 + m.r * (i + 1)]], 'f', pl);
      COLS.forEach(function (c, j) {
        var tx = xc + (j ? 4.5 : m.w[0] / 2), an = j ? 'i' : 'c'; if (j) s += raya([[xc, m.y0], [xc, m.y0 + h]], 'f', pl);
        T += letra(tx, m.y0 + b9, c[1], rd.s, 1, an); F.forEach(function (k, i) { var t = le[k + '.' + c[0]]; if (t) T += letra(tx, m.y0 + m.r * (i + 1) + b9, t, rd.s, !j, an); }); xc += m.w[j];
      });
    })(p);
    return s + '<g stroke="none">' + T + '</g>';
  }
  function dibujaTitulo(rd, le, pl) {
    var L = rd.s, w = ancho(le.nom || '', L, 1), g = crece9(L), b = rd.b || 7.5, y = L + 5 * g;      // y: la raya
    return '<circle cx="' + red(14 * g) + '" cy="' + red(y) + '" r="' + red(12.5 * g) + '" fill="#fff"' + gr('g', pl) + '/>' + raya([[1.5 * g, y], [26 * g, y]], 'm', pl) + raya([[11 * g, y + 5.5 * g], [17 * g, y + 5.5 * g]], 'm', pl) + raya([[26 * g, y], [40 * g + w, y]], 'x', pl) +
      '<g stroke="none">' + letra(14 * g, y - 2 * g, le.num || '', 9.5 * g, 1, 'c') + letra(34 * g, 1 + L * 0.93, le.nom || '', L, 1) + letra(34 * g, y + 5.6 * g + b * 0.72, le.esc || '', b, 0) + '</g>';
  }
  // GENERAL NOTES: su título queda por encima de su esquina
  function dibujaNotas(rd, le) { var s = rd.s; return '<g stroke="none">' + letra(0, -s * 0.75, 'GENERAL NOTES', s * 1.32, 1) + notasEn(generales(le), s, rd.m || 400).map(function (n, i) { var y = s * (0.85 + i * 1.25); return (n.n ? letra(0, y, n.n, s) : '') + letra(s * 1.9, y, n.t, s); }).join('') + '</g>'; }
  function RN() { return raiz.RISER_N; }
  /* RISER NOTES: rd = { s, m: el ancho de cada columna, c: cuántas, g: el aire entre ellas, n: el número de la primera, f: de quién es cada una ('p:a|p:b|p:c', si comparten número), u: lo común } */
  function notasRN(rd, le) { return RN().columnas((rd.f || []).map(function (k) { return le[k.split('|')[0]] || ''; }), rd.s, rd.m, rd.c || 1); }
  function sitiosRN(rd, C) {      // dónde cae cada una: [{ x, y, h }], en puntos
    var L = [], g = RN().med(rd.s); C.col.forEach(function (q, j) { var y = g.tit * 1.17 + rd.s * 0.9, i; for (i = q[0]; i < q[1]; i++) { L.push({ x: j * (rd.m + (rd.g || 0)), y: y, h: C.h[i] }); y += C.h[i]; } }); return L;
  }
  function dibujaRN(rd, le, pl) {
    var s = rd.s, g = RN().med(s), C = notasRN(rd, le), out = '', T = letra(0, g.tit * 0.93, le.tit || '', g.tit, 1);
    sitiosRN(rd, C).forEach(function (q, i) {
      var n = (rd.n || 1) + i, cy = q.y + g.r - s * 0.24; out += '<circle cx="' + red(q.x + g.r) + '" cy="' + red(cy) + '" r="' + g.r + '" fill="#fff"' + gr('m', pl) + '/>';
      T += letra(q.x + g.r, cy + s * 0.33, String(n), n > 99 ? s * 0.72 : s * 0.94, 1, 'c'); C.R[i].forEach(function (l, k) { T += letra(q.x + g.x0, q.y + s * 0.84 + k * g.ren, l, s); });
    });
    return out + '<g stroke="none">' + T + '</g>';
  }
  function dibujaBurbuja(rd, le, pl) {
    var r = rd.r || 6, n = String(le.n || ''), z = r * 1.12, w = ancho(n, z, 1), l = rd.l && (rd.l[0] || rd.l[1]) ? raya([[0, 0], rd.l], 'm', pl) : ''; if (w > r * 1.6) z *= r * 1.6 / w;
    return l + '<circle cx="0" cy="0" r="' + red(r) + '" fill="#fff" stroke-width="' + Math.round(0.7 * (pl || 1) * 1000) / 1000 + '"/><g stroke="none">' + letra(0, z * 0.36, n, z, 1, 'c') + '</g>';
  }
  var memo = {}, memoN = 0;
  function memoria(id, f) { if (tiene(memo, id)) return memo[id]; if (memoN++ > 600) { memo = {}; memoN = 0; } return (memo[id] = f()); }
  /* el símbolo, en unidades del dibujo y con su centro en (0, 0) */
  function svgSym(key, rd, le, pl) {
    rd = rd || {}; le = le || {}; pl = pl > 0 ? pl : 1;
    return memoria('s' + key + JSON.stringify(rd) + JSON.stringify(le) + '|' + pl, function () {
      var s = key === 'rd_tabla' ? dibujaTabla(rd, le, pl) : key === 'rd_rnotas' ? dibujaRN(rd, le, pl) : key === 'rd_tit' ? dibujaTitulo(rd, le, pl) : key === 'rd_notas' ? dibujaNotas(rd, le) : key === 'rd_bur' ? dibujaBurbuja(rd, le, pl) : dibujaEquipo(key, rd, le, pl);
      return '<g transform="scale(0.66667)" fill="' + TINTA + '" stroke="' + TINTA + '" stroke-linecap="butt" stroke-linejoin="round" font-family="Arial, Helvetica, sans-serif">' + s + '</g>';
    });
  }
  function enU(q) { return { w: q.w * U, h: q.h * U, bx: q.bx * U, by: q.by * U }; }
  // la caja que se toca y se marca: el gabinete, sin su letrero (el letrero, en letrasSym). En unidades del dibujo
  function cajaSym(key, rd, le) {
    rd = rd || {}; le = le || {};
    return memoria('c' + key + JSON.stringify(rd) + (esEquipo(key) || key === 'rd_bur' ? '' : JSON.stringify(le)), function () {
      var m, L, q9; if (key === 'rd_bur') return enU({ w: 2 * (rd.r || 6), h: 2 * (rd.r || 6), bx: 0, by: 0 });
      if (key === 'rd_tabla') { m = medTabla(rd, le); return enU({ w: m.tw, h: m.th, bx: m.tw / 2, by: m.th / 2 }); }
      if (key === 'rd_tit') { q9 = crece9(rd.s); m = 40 * q9 + Math.max(ancho(le.nom || '', rd.s, 1), ancho(le.esc || '', rd.b || 7.5)); L = 19 * q9 + rd.s; return enU({ w: m, h: L, bx: m / 2, by: L / 2 }); }
      if (key === 'rd_rnotas') { m = rd.m * (rd.c || 1) + (rd.g || 0) * ((rd.c || 1) - 1); L = notasRN(rd, le).H; return enU({ w: m, h: L, bx: m / 2, by: L / 2 }); }
      if (key === 'rd_notas') { L = notasEn(generales(le), rd.s, rd.m || 400); m = Math.max.apply(null, [20].concat(L.map(function (n) { return rd.s * 1.9 + ancho(n.t, rd.s); }))); return enU({ w: m, h: L.length * rd.s * 1.25, bx: m / 2, by: L.length * rd.s * 0.625 }); }
      m = cuerpoDe(key, rd); return enU({ w: m.w, h: m.h, bx: 0, by: 0 });
    });
  }
  // lo que ocupa fuera de esa caja: su letrero y, si sobresale, el resto del dibujo (patas, losa, abanicos). [[x0, y0, x1, y1]…]
  function letrasSym(key, rd, le) {
    rd = rd || {}; le = le || {}; if (!esEquipo(key)) return [];
    return memoria('l' + key + JSON.stringify(rd) + JSON.stringify(le), function () {
      var L = [], B, x, y, q = cuerpoDe(key, rd), ab = q.H - q.cy + (rd.lo || 0) + (rd.pie || 0) + (rd.gs ? 14 : 0); if (rd.s && (B = letrero(key, rd, le)).R.length) { x = (rd.lx || 0) - (rd.an === 'c' ? B.w / 2 : rd.an === 'd' ? B.w : 0); y = (rd.ab ? rd.ly - B.h : rd.ly) || 0; L.push([x, y, x + B.w, y + B.h]); }
      if (q.W > q.w + 1 || q.cy > q.h / 2 + 1 || ab > q.h / 2 + 1) L.push([-q.cx - (rd.ta || 0), -q.cy, q.W - q.cx, ab]);
      return L.map(function (r) { return r.map(function (n) { return n * U; }); });
    });
  }

  /* LOS TUBOS. `pts` va por el medio, en unidades del plano. Una ruta con sus codos, corrida `o` a un lado, en los tramos que tocan y sin los huecos H = [[tramo, de, a]…] */
  function ruta(P, r, o, van, H) {
    var n = P.length - 1, u = [], l = [], c = [0], g = [0], s = '', i, abierto = false; if (n < 1) return '';
    for (i = 0; i < n; i++) { var dx = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1]; l[i] = Math.sqrt(dx * dx + dy * dy) || 1e-6; u[i] = [dx / l[i], dy / l[i]]; }
    for (i = 1; i < n; i++) { var z = u[i - 1][0] * u[i][1] - u[i - 1][1] * u[i][0]; g[i] = Math.abs(z) < 1e-3 ? 0 : z > 0 ? 1 : -1; }
    // el codo cabe en lo que le toca de cada tramo: la mitad si en la otra punta hay otro codo, entero si no (un vértice en el grade no es un codo)
    for (i = 1; i < n; i++) c[i] = g[i] ? Math.min(r, l[i - 1] * (g[i - 1] ? 0.5 : 1), l[i] * (g[i + 1] ? 0.5 : 1)) : 0; c[n] = 0;
    // la raya de adentro de un codo más cerrado que el tubo: en esquina, donde se encuentran sus dos rayas. Cruzadas, dejan una colita. Y el codo de al lado empieza donde esa acaba
    if (o) { for (i = 1; i < n; i++) if (g[i] * o > c[i] && Math.abs(u[i - 1][0] * u[i][0] + u[i - 1][1] * u[i][1]) < 0.05) c[i] = g[i] * o; for (i = 1; i < n; i++) if (g[i] * o < 0) c[i] = Math.max(g[i] * o, Math.min(c[i], l[i - 1] - c[i - 1], l[i] - c[i + 1])); }
    function en(i, t) { return red(P[i][0] + u[i][0] * t - u[i][1] * o) + ' ' + red(P[i][1] + u[i][1] * t + u[i][0] * o); }
    for (i = 0; i < n; i++) {
      if (van && !van(i)) { abierto = false; continue; }
      var a = c[i], b = l[i] - c[i + 1], G = (H || []).filter(function (h) { return h[0] === i; }).sort(function (x, y) { return x[1] - y[1]; }), t = a;
      s += (abierto ? 'L' : 'M') + en(i, t); G.forEach(function (h) { var x = Math.max(t, h[1]), y = Math.min(b, h[2]); if (y <= x) return; s += 'L' + en(i, x) + 'M' + en(i, y); t = y; }); if (b > t) s += 'L' + en(i, b); abierto = true;
      if (i < n - 1 && g[i + 1] && (!van || van(i + 1))) { z = u[i][0] * u[i + 1][1] - u[i][1] * u[i + 1][0]; var R = c[i + 1] - (z > 0 ? 1 : -1) * o, k = Math.abs(u[i][0] * u[i + 1][0] + u[i][1] * u[i + 1][1]) < 0.05 && R > 0.05; s += (k ? 'A' + red(R) + ' ' + red(R) + ' 0 0 ' + (z > 0 ? 1 : 0) + ' ' : 'L') + en(i + 1, c[i + 1]); }
    }
    return s;
  }
  function vaca(L, i) { return !!L && L.indexOf(i) >= 0; }
  function camino9(d, tinta, w, mas) { return d ? '<path d="' + d + '" fill="none" stroke="' + tinta + '" stroke-width="' + Math.round(w * 1e4) / 1e4 + '"' + (mas || '') + '/>' : ''; }
  function dibujaTubo(a, f, pl, H, tinta) {
    var rd = a.rd, P = a.pts, n = P.length - 1, d = (rd.d || 3) * f, r = (rd.r || 8) * f, s = Math.max(1, rd.s || 1), sp = (rd.sp || 3) * f, w = GR.m * f * pl, out = '', j, o, k, fino = rd.cab || (rd.d || 3) < 2.2, D = ' stroke-dasharray="' + red(4.5 * f) + ' ' + red(2 * f) + '"';
    function solido(i) { return !vaca(rd.z, i) && (!rd.v || vaca(rd.v, i)); } function enterrado(i) { return !vaca(rd.z, i) && !!rd.v && !vaca(rd.v, i); }
    for (j = 0; j < s; j++) {
      o = (j - (s - 1) / 2) * (d + sp);
      if (fino) { k = GR.g * (rd.cab ? 1.35 : 1) * f * pl; out += camino9(ruta(P, r, o, solido, H), tinta, k) + camino9(ruta(P, r, o, enterrado, H), tinta, k, D); continue; }
      out += camino9(ruta(P, r, o, function (i) { return !vaca(rd.z, i); }, H), '#fff', d, ' data-fondo="1"');
      [-1, 1].forEach(function (z) { out += camino9(ruta(P, r, o + z * d / 2, solido, H), tinta, w) + camino9(ruta(P, r, o + z * d / 2, enterrado, H), tinta, w, D); });
    }
    if (n > 0) [[P[0], P[1], rd.c0], [P[n], P[n - 1], rd.c1]].forEach(function (q) {      // los conectores de las puntas
      var x = q[0][0], y = q[0][1], v = Math.abs(q[1][0] - x) < Math.abs(q[1][1] - y), g = v ? (q[1][1] > y ? 1 : -1) : (q[1][0] > x ? 1 : -1), dd, h = 2.2 * f, j, o; if (!q[2]) return;
      if (q[2] === 3) { out += '<g stroke="' + tinta + '" transform="translate(' + red(x) + ' ' + red(y) + ') scale(' + red(f * 1e3) / 1e3 + ')">' + marcaCorte(0, 0, (rd.d || 3) * s + (s - 1) * (rd.sp || 3) + 9, v, pl) + '</g>'; return; }
      dd = (q[2] === 2 ? rd.d + 0.7 : rd.d * 1.35 + 0.8) * f;
      for (j = 0; j < s; j++) { o = (j - (s - 1) / 2) * (d + sp); out += '<rect x="' + red(v ? x + o - dd / 2 : g > 0 ? x : x - h) + '" y="' + red(v ? (g > 0 ? y : y - h) : y + o - dd / 2) + '" width="' + red(v ? dd : h) + '" height="' + red(v ? h : dd) + '" fill="#fff" stroke="' + tinta + '" stroke-width="' + Math.round(w * 1e4) / 1e4 + '"/>'; }
    });
    if (rd.z) rd.z.forEach(function (i) {      // por donde sale del techo, su bota
      if (!i || i > n) return; var x = P[i][0], y = P[i][1]; if (Math.abs(P[i - 1][0] - x) > 0.6 * f) return;
      out += '<path d="M' + [[-0.8, -3], [0.8, -3], [2, 3], [-2, 3]].map(function (q) { return red(x + q[0] * d) + ' ' + red(y + q[1] * f); }).join('L') + 'Z" fill="#fff" stroke="' + tinta + '" stroke-width="' + Math.round(w * 1e4) / 1e4 + '"/>';
    });
    return out;
  }
  function dibujaGrupo(a, f, pl, H, tinta) {
    var rd = a.rd, P = a.pts, n = P.length - 1, d = (rd.d || 9) * f, r = (rd.r || 12) * f, w = GR.m * f * pl, w3 = GR.f * f * pl, out = camino9(ruta(P, r, 0, null, H), '#fff', d, ' data-fondo="1"'), q = P[n], v;
    [-1 / 2, -1 / 6, 1 / 6, 1 / 2].forEach(function (k) { out += camino9(ruta(P, r, k * d, null, H), tinta, Math.abs(k) > 0.3 ? w : w3); });
    if (rd.tapa && n > 0) { v = Math.abs(P[n - 1][0] - q[0]) < Math.abs(P[n - 1][1] - q[1]); out += camino9('M' + (v ? red(q[0] - d / 2) + ' ' + red(q[1]) + 'h' + red(d) : red(q[0]) + ' ' + red(q[1] - d / 2) + 'v' + red(d)), tinta, w); }
    return out;
  }
  /* el edificio: sus trazos van en puntos dentro de su rectángulo, y se llevan al plano con las tres esquinas (así aguanta mover, girar y voltear) */
  function picos(l, v) { return v ? Math.abs(l) > 260 ? [0.3, 0.7] : [0.5] : [0.72]; }      // a qué altura van sus quiebres
  function dibujaEdificio(a, f, pl, tinta) {
    var rd = a.rd, P = a.pts, O = P[0], X = P[1] || O, Y = P[3] || O, w = rd.w || 1, h = rd.h || 1, out = '';
    function en(x, y) { return red(O[0] + (X[0] - O[0]) * x / w + (Y[0] - O[0]) * y / h) + ' ' + red(O[1] + (X[1] - O[1]) * x / w + (Y[1] - O[1]) * y / h); }
    function linea(L) { var s = '', i; for (i = 0; i + 1 < L.length; i += 2) s += (i ? 'L' : 'M') + en(L[i], L[i + 1]); return s; }
    (rd.q || []).forEach(function (q) {
      var g = GR[q[0]] * f * pl, n = q.slice(2), s = '', i, t, z, m, l, v;
      if (q[1] === 'l') out += camino9(linea(n), tinta, g);
      else if (q[1] === 'c') out += '<path d="' + linea(n) + 'Z" fill="#fff" stroke="' + tinta + '" stroke-width="' + Math.round(g * 1e4) / 1e4 + '"/>';
      else if (q[1] === 'n') out += camino9(linea(n), tinta, g, ' stroke-dasharray="' + [9, 2.5, 1.5, 2.5].map(function (x) { return red(x * f); }).join(' ') + '"');
      else if (q[1] === 'r') {      // a 45°: en lo que está parado, de abajo a la izquierda hacia arriba; lo acostado, igual
        z = Math.max(1, n[4] || 5); if (n[2] <= n[3]) for (i = n[1] + 1; i + n[2] < n[1] + n[3] && s.length < 6e4; i += z) s += 'M' + en(n[0], i + n[2]) + 'L' + en(n[0] + n[2], i); else for (i = n[0] + 2; i + n[3] < n[0] + n[2] && s.length < 6e4; i += z) s += 'M' + en(i, n[1] + n[3]) + 'L' + en(i + n[3], n[1]);
        out += camino9(s, tinta, g);
      } else if (q[1] === 'h') {      // la línea de corte, con su quiebre (dos, si es larga)
        v = Math.abs(n[2] - n[0]) < Math.abs(n[3] - n[1]); l = v ? n[3] - n[1] : n[2] - n[0]; t = [n[0], n[1]];
        picos(l, v).forEach(function (k) { m = (v ? n[1] : n[0]) + l * k; [[-7, 0], [-2.5, -4], [2.5, 4], [7, 0]].forEach(function (o) { t.push(v ? n[0] + o[1] : m + o[0], v ? m + o[0] : n[1] + o[1]); }); });
        out += camino9(linea(t.concat([n[2], n[3]])), tinta, g);
      } else if (q[1] === 's') { for (i = 0; i + 3 < n.length; i += 4) s += 'M' + en(n[i], n[i + 1]) + 'L' + en(n[i + 2], n[i + 3]); out += camino9(s, tinta, g);      // rayitas sueltas, hasta 96: el rayado de un corte, los bloques
      } else if (q[1] === 't') { n.slice(1).forEach(function (x) { [6, 9.5, 13].forEach(function (k) { s += 'M' + en(x + k, n[0]) + 'L' + en(x + k - 6, n[0] + 6); }); }); out += camino9(s, tinta, g); }
    });
    return out;
  }
  function tintaDe(c) { c = String(c == null ? '' : c); return /^(#[0-9a-fA-F]{3,8}|[a-zA-Z]{3,24}|rgba?\([\d\s.,%]+\))$/.test(c) ? c : TINTA; }
  /* un cable de la compañía, el i de arriba abajo: sus cuatro puntos, en una sola curva y sin punta. a0 y a1: lo que hay de uno a otro en cada lado · p0 y p1: con qué caída sale del transformador y con cuál
     llega a la mufa, para que siga derecho la raya de cada uno; sin ellas, 17 puntos de caída como mucho */
  function cableDe(A, B, rd, f, i) {
    var n = Math.min(6, rd.n || 3), w = Math.abs(B[0] - A[0]), g = B[0] < A[0] ? -1 : 1, y0 = A[1] + i * (rd.a0 || 2) * f, y1 = B[1] - (n - 1 - i) * (rd.a1 || 2) * f, dy = y1 - y0, cae = Math.min(17 * f, w * 0.07), h = rd.p0 == null ? w * 0.33 : Math.min(w * 0.2, 14 * f), k = Math.min(w * 0.3, 90 * f);
    return [[A[0], y0], [A[0] + g * h, rd.p0 == null ? y0 + dy * 0.33 + cae : y0 + h * rd.p0], [B[0] - g * k, rd.p1 == null ? y0 + dy * 0.7 + cae : y1 - k * rd.p1], [B[0], y1]];
  }
  function svgLinea(a, pl, X) {
    var rd = a.rd, f = U * (rd.k > 0 ? rd.k : 1), t = tintaDe(a.color), P = a.pts, H = X && X[a.id || (a.one && a.one.k)], s = '', i, n; pl = pl > 0 ? pl : 1; if (!P || P.length < 2) return '';
    if (rd.t === 'tubo') return dibujaTubo(a, f, pl, H, t); if (rd.t === 'rack') return dibujaGrupo(a, f, pl, H, t); if (rd.t === 'ed') return P.length > 3 ? dibujaEdificio(a, f, pl, t) : '';
    if (rd.t === 'caida') {      // los cables de la compañía, con su catenaria
      for (i = 0, n = Math.min(6, rd.n || 3); i < n; i++) s += cableDe(P[0], P[P.length - 1], rd, f, i).map(function (q, j) { return (j ? j === 1 ? 'C' : ' ' : 'M') + red(q[0]) + ' ' + red(q[1]); }).join('');
      return camino9(s, t, GR.m * f * pl);
    }
    return camino9(ruta(P, (rd.r || 5) * f, 0, null, H), t, GR.m * f * pl);
  }
  /* DONDE SE CRUZAN DOS TUBOS, el de encima (el que va después) abre un hueco en el de abajo. No se guarda: se saca de donde están ahora. { id del de abajo: [[tramo, de, a]…] } */
  function cruces(A) {
    var L = [], X = {};
    (A || []).forEach(function (a) {
      if (!a || !a.rd || !/^(tubo|rack|hilo)$/.test(a.rd.t) || !a.pts) return; var S = [], i, p, q, f = U * (a.rd.k > 0 ? a.rd.k : 1), s = a.rd.s || 1;
      for (i = 1; i < a.pts.length; i++) { p = a.pts[i - 1]; q = a.pts[i]; if (vaca(a.rd.z, i - 1)) continue; if (Math.abs(p[0] - q[0]) < 0.05 && Math.abs(p[1] - q[1]) > 0.05) S.push({ v: 1, i: i - 1, x: p[0], a: Math.min(p[1], q[1]), b: Math.max(p[1], q[1]), p: p[1] }); else if (Math.abs(p[1] - q[1]) < 0.05) S.push({ v: 0, i: i - 1, x: p[1], a: Math.min(p[0], q[0]), b: Math.max(p[0], q[0]), p: p[0] }); }
      L.push({ id: a.id || (a.one && a.one.k), S: S, f: f, h: a.rd.t === 'hilo', g: a.rd.t === 'rack' ? 'r' + a.rd.de : '', w: ((a.rd.d || 1) * s + (s - 1) * (a.rd.sp || 3)) / 2 });
    });
    if (L.length > 600 || suma(L, function (a) { return a.S.length; }) > 6000) return X;      // (una obra de cien paneles no llega a la mitad; más es un archivo raro, y se trababa)
    L.forEach(function (b) { b.c = [1e9, 1e9, -1e9, -1e9]; b.S.forEach(function (s) { var q = s.v ? [s.x, s.a, s.x, s.b] : [s.a, s.x, s.b, s.x]; b.c = [Math.min(b.c[0], q[0]), Math.min(b.c[1], q[1]), Math.max(b.c[2], q[2]), Math.max(b.c[3], q[3])]; }); });
    L.forEach(function (b, k) { L.forEach(function (c, j) {      // b, debajo; c, encima. Un hilo a tierra pasa por debajo de los tubos
      if (j === k || b.g && b.g === c.g || (b.h || c.h ? !b.h || c.h : j < k) || b.c[0] > c.c[2] || b.c[2] < c.c[0] || b.c[1] > c.c[3] || b.c[3] < c.c[1]) return;
      b.S.forEach(function (s) { c.S.forEach(function (t) { var o = 0.35 * b.f, g; if (s.v === t.v || !(t.x > s.a + o && t.x < s.b - o && s.x > t.a + o && s.x < t.b - o)) return; g = (c.w + 1.7) * c.f; (X[b.id] = X[b.id] || []).push([s.i, Math.abs(t.x - s.p) - g, Math.abs(t.x - s.p) + g]); }); });
    }); });
    return X;
  }
  // el toque: a qué distancia de sus rayas cae el punto (0, encima), en unidades del plano. El edificio cuenta por sus trazos, nunca por dentro
  function lejosDe(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0, x = a[0] + dx * t - p[0], y = a[1] + dy * t - p[1]; return Math.sqrt(x * x + y * y); }
  function tocaLinea(a, p) {
    var rd = a.rd, P = a.pts, f = U * (rd.k > 0 ? rd.k : 1), d = 1e9, i, s = rd.s || 1, O, X, Y, w, h, en;
    if (rd.t !== 'ed') { for (i = 1; i < P.length; i++) if (!vaca(rd.z, i - 1)) d = Math.min(d, lejosDe(p, P[i - 1], P[i])); return Math.max(0, d - (rd.t === 'tubo' || rd.t === 'rack' ? ((rd.d || 1) * s + (s - 1) * (rd.sp || 3)) / 2 * f : 0.5 * f)); }
    O = P[0]; X = P[1]; Y = P[3]; if (!Y) return 1e9; w = rd.w || 1; h = rd.h || 1; en = function (x, y) { return [O[0] + (X[0] - O[0]) * x / w + (Y[0] - O[0]) * y / h, O[1] + (X[1] - O[1]) * x / w + (Y[1] - O[1]) * y / h]; };
    (rd.q || []).forEach(function (q) {
      var n = q.slice(2), L = q[1] === 'r' ? [n[0], n[1], n[0] + n[2], n[1], n[0] + n[2], n[1] + n[3], n[0], n[1] + n[3]] : q[1] === 't' ? [] : q[1] === 'c' ? n.concat(n[0], n[1]) : n, i;
      for (i = 2; i + 1 < L.length; i += q[1] === 's' ? 4 : 2) d = Math.min(d, lejosDe(p, en(L[i - 2], L[i - 1]), en(L[i], L[i + 1])));      // ('s': de dos en dos puntos)
    });
    return d;
  }

  /* ================================================================== LO QUE LLEGA DE UN ARCHIVO. Números con su tope, letras cortadas y ninguna clave de más: un dibujo escrito en el archivo nunca
     llega a la pantalla. Una receta que esta versión no conoce se conserva (se dibuja la caja genérica). Null: no hay receta que valga */
  function nu(v, a, b) { return typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : null; }
  function objeto(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function numeros(L, tope) { return Array.isArray(L) ? L.slice(0, tope).filter(function (n) { return nu(n, -2e4, 2e4) != null; }) : null; }
  function r4(v) { return Math.round(v * 1e4) / 1e4; }
  function saneaSym(key, rd, le) {
    var R = {}, L = {}, v, o, k, T = { e: [0.02, 12], s: [2, 60], b: [2, 60], m: [20, 4000], r: [1, 200], k: [1, 3], lx: 1, ly: 1, lo: 1, pie: 1, ta: 1, gs: 1 };
    if (!tiene(CAMPOS, key) || key === 'tubo' || !objeto(rd)) return null;
    for (k in T) if (rd[k] !== undefined && (v = T[k] === 1 ? nu(rd[k], -2e4, 2e4) : nu(rd[k], T[k][0], T[k][1])) != null) R[k] = r4(v);
    ['ab', 'ex', 'esp'].forEach(function (k) { if (rd[k]) R[k] = 1; }); if (/^[icd]$/.test(rd.an)) R.an = rd.an; if (typeof rd.f === 'string' && /^[a-z0-9_]{1,24}$/.test(rd.f)) R.f = rd.f;
    if (Array.isArray(rd.l) && rd.l.length === 2 && (v = numeros(rd.l, 2)).length === 2) R.l = v;
    if (key === 'rd_tabla') { R.f = (Array.isArray(rd.f) ? rd.f : []).filter(function (t) { return typeof t === 'string' && /^t:[\w:@\/-]{1,120}$/.test(t); }).slice(0, 200); if (!R.s) return null; }
    if (key === 'rd_rnotas') return saneaRN(R, rd, le);
    if (/^rd_(tit|notas)$/.test(key) && !R.s || key === 'rd_bur' && !R.r) return null;
    if (objeto(rd.o)) {
      o = {}; [['tipo', /^(casa|com)$/]].forEach(function (q) { if (q[1].test(rd.o[q[0]])) o[q[0]] = rd.o[q[0]]; });
      [['esp', 2, 200], ['fases', 1, 3], ['sec', 1, 3], ['n', 1, 99], ['alto', 10, 5000], ['w', 18, 480], ['d', 0.2, 60], ['sb', 0, 8], ['hi', 0, 400]].forEach(function (q) { if ((v = nu(rd.o[q[0]], q[1], q[2])) != null) o[q[0]] = v; });
      ['main', 'brk', 'hub', 'medidor', 'disc'].forEach(function (k) { if (typeof rd.o[k] === 'boolean') o[k] = rd.o[k]; }); if (Array.isArray(rd.o.feeders)) o.feeders = numeros(rd.o.feeders, 60); R.o = o;
    }
    if (objeto(le)) Object.keys(le).slice(0, 1600).forEach(function (k) { var t = le[k]; if (typeof t !== 'string' && typeof t !== 'number') return; if (CAMPOS[key].some(function (c) { return c[0] === k; }) || key === 'rd_tabla' && RE_CELDA.test(k)) L[k] = recorta(key, k, t); });
    return { rd: R, le: L };
  }
  var RE_K = /^[\w:@\/-]{1,120}$/; function esClave(k) { return typeof k === 'string' && RE_K.test(k); }
  // las notas numeradas. Las columnas, un entero de 1 a 5: con 0 la app se quedaba dando vueltas y la obra no abría
  function saneaRN(R, rd, le) {
    var L = {}, ya = {}, n; R.m = nu(rd.m, 100, 600); if (!R.s || !R.m) return null; R.c = Math.round(nu(rd.c, 1, 5) || 1); R.g = nu(rd.g, 0, 60) || 0; R.n = Math.round(nu(rd.n, 1, 999) || 1);
    R.f = (Array.isArray(rd.f) ? rd.f : []).slice(0, 1000).filter(function (t) { var K = typeof t === 'string' ? t.split('|') : []; if (!K.length || K.length > 100 || ya['$' + t] || !K.every(esClave)) return false; return (ya['$' + t] = true); }).slice(0, 300);
    if (objeto(rd.u)) { R.u = {}; ['volts', 'aic', 'extra', 'spd'].forEach(function (c) { if (typeof rd.u[c] === 'string' && rd.u[c]) R.u[c] = rd.u[c].slice(0, 120); }); }
    if (objeto(le)) Object.keys(le).slice(0, 400).forEach(function (k) { n = le[k]; if (typeof n === 'string' && (k === 'tit' || esClave(k))) L[k] = recorta('rd_rnotas', k, n); }); return { rd: R, le: L };
  }
  function saneaLinea(rd) {
    var R, v, k, T = { nu: [1, 200], l0: [1, 3], l1: [1, 3], d: [0, 60], r: [0, 200], s: [1, 4], sp: [0, 60], n: [1, 6], a0: [0, 60], a1: [0, 60], p0: [-2, 2], p1: [-2, 2], w: [0.5, 2e4], h: [0.5, 2e4] }; if (!objeto(rd) || !/^(tubo|rack|hilo|caida|ed)$/.test(rd.t)) return null; R = { t: rd.t, k: nu(rd.k, 0.01, 100) || 1 };
    for (k in T) if (rd[k] !== undefined && (v = nu(rd[k], T[k][0], T[k][1])) != null) R[k] = r4(v);
    ['cab', 'tapa'].forEach(function (k) { if (rd[k]) R[k] = 1; }); ['c0', 'c1'].forEach(function (k) { if (rd[k] === 1 || rd[k] === 2 || rd[k] === 3) R[k] = rd[k]; }); ['v', 'z'].forEach(function (k) { if (Array.isArray(rd[k])) R[k] = numeros(rd[k], 200); });
    ['de', 'a'].forEach(function (k) { if (esClave(rd[k])) R[k] = rd[k]; });
    // de un tubo: a quiénes une (va), su clase (cl), cuántos iguales (tip), si ya existe (xf), el nivel de a quien alimenta (nv) y por detrás de quién pasa (tr)
    if (Array.isArray(rd.va) && rd.va.length === 2 && rd.va.every(esClave)) R.va = rd.va.slice(); if (/^(mast|serv|tramo|sec|sal|gen|uf|cir|fdr)$/.test(rd.cl)) R.cl = rd.cl; if ((v = nu(rd.tip, 2, 999)) != null) R.tip = Math.round(v); if (rd.xf) R.xf = 1; if (rd.gu === 1 || rd.gu === 2) R.gu = rd.gu;      // (gu: uno de los dos niples del gutter, el que entra al ATS o el que sale)
    if (/^(LVL \d{1,2}|ROOF)$/.test(rd.nv)) R.nv = rd.nv; if (Array.isArray(rd.tr) && (v = rd.tr.filter(esClave).slice(0, 20)).length) R.tr = v;
    if (rd.t === 'ed') { if (Array.isArray(rd.d)) R.d = rd.d.filter(esClave).slice(0, 100); if (Array.isArray(rd.cj) && (v = numeros(rd.cj.slice(0, 7), 7)).length === 7) R.cj = v; }      // un corte y un edificio aparte: lo de adentro; y del corte, su caja
    if (rd.t === 'ed') { R.q = (Array.isArray(rd.q) ? rd.q : []).slice(0, 300).filter(function (q) { return Array.isArray(q) && /^[gmfx]$/.test(q[0]) && /^[lcrhnts]$/.test(q[1]); }).map(function (q) { return [q[0], q[1]].concat(numeros(q.slice(2), 400)); }).filter(function (q) { return q.length >= (q[1] === 't' ? 4 : q[1] === 'r' ? 7 : 6); }); if (!R.q.length) return null; }
    return R;
  }
  // un símbolo: sanea('rd_panel', rd, le) → { rd, le } · un área: sanea(null, rd, le) → { rd }, y sus letras si es un tubo que las lleva
  function sanea(key, rd, le) {
    var r, L = {}, hay = false; if (key) return saneaSym(key, rd, le); r = saneaLinea(rd); if (!r || r.t !== 'tubo' || !objeto(le)) return r && { rd: r };
    CAMPOS.tubo.forEach(function (c) { var t = le[c[0]]; if (typeof t !== 'string' && typeof t !== 'number' || t === '') return; L[c[0]] = recorta('tubo', c[0], t); hay = true; }); return hay ? { rd: r, le: L } : { rd: r };
  }

  // el acomodo congelado (congela), del archivo: solo números y las palabras de siempre. Null si no vale
  function saneaG(g) {
    var G = {}, A = {}, v, k; if (!objeto(g) || !objeto(g.G) || !objeto(g.A) || !Array.isArray(g.u) || nu(g.u[0], 1, 1) == null || nu(g.u[1], 1, 1) == null || !/^\w{1,12}$/.test(g.papel) || !/^(notas|tabla)$/.test(g.G.modo) || !/^(solo|abajo|debajo|derecha|cielo)$/.test(g.A.t)) return null;
    ['e', 'L', 'W', 'aire', 'alLado', 'angosto', 'bajo', 'casa', 'cielo', 'cola', 'fino', 'pap', 'pared', 'Hm'].forEach(function (k) { if ((v = nu(g.G[k], 0, 2e4)) != null) G[k] = v; }); if (G.pared != null && G.pared % 1) delete G.pared; G.modo = g.G.modo; if (!(G.e > 0.05) || !(G.L > 2) || !(G.W > 50)) return null;
    if (objeto(g.G.lleno)) { G.lleno = {}; for (k in g.G.lleno) if (tiene(g.G.lleno, k) && /^[\w:.-]{1,40}$/.test(k) && k !== '__proto__' && (v = nu(g.G.lleno[k], 0.05, 1)) != null) G.lleno[k] = v; }
    if (objeto(g.G.an)) { G.an = {}; Object.keys(g.G.an).slice(0, 400).forEach(function (k) { if (esClave(k) && k !== '__proto__' && (v = nu(g.G.an[k], 5, 600)) != null) G.an[k] = v; }); }
    ['k', 'W', 'H', 'wn', 'Ln', 'y', 'hT', 'tw', 'nl', 's', 'm', 'c', 'x', 'cx'].forEach(function (k) { if ((v = nu(g.A[k], 0, 2e4)) != null) A[k] = v; }); A.t = g.A.t; if (A.c) A.c = Math.max(1, Math.min(5, Math.round(A.c)));
    return { u: [nu(g.u[0], 100, 2e4), nu(g.u[1], 100, 2e4)], papel: g.papel, G: G, A: A };
  }

  // de qué tubo es una pieza: 't:f:ab', 't:f:ab:2' (uno que sigue en otro pedazo) y 'b:f:ab' son de 'f:ab'
  function idTubo(k) { var id = k.slice(2); return /^[a-z]+:[^:]+$/.test(id) ? id : id.replace(/:\d+$/, ''); }

  /* LO QUE SE VA CON LO QUE ÉL BORRA. K: las claves borradas. Un equipo se lleva su número y sus tubos; un pedazo de un tubo, todos los suyos y su número; con el equipo, su desconectivo a la vista y su
     módulo, o la cajita de su SPD; con el último hilo, la tierra; con la bajada, la mufa y los cables; con lo último de un corte, el corte; y con lo último de un edificio aparte, el edificio, su nombre y su tierra.
     Lo que quede en las notas lo dice `vistas`. → { k: { clave: 1 } } */
  function seVan(V, K) {
    var Q = {}, X = {}, hay = false, gec = false; function linea(v) { return v.c === 'areas' && v.e.rd && v.e.rd.t !== 'ed'; }
    K.forEach(function (k) { Q[k] = 1; if (/^e:/.test(k)) Q['l:' + k.slice(2)] = 1; if (/^p:/.test(k)) Q['k:' + k.slice(2)] = 1; if (/^[ap]:/.test(k)) Q['spd:' + k] = 1; });
    V.forEach(function (v) { var d = v.e.rd || {}; if (linea(v) && (Q[d.de] && !/^tierra/.test(d.de) || Q[d.a] && !/^tierra/.test(d.a))) Q[v.e.one.k] = 1; });
    V.forEach(function (v) { var k = v.e.one.k; if (linea(v) && /^t:/.test(k) && Q[k]) { X[idTubo(k)] = 1; if (v.e.rd.de === 'mufa') Q.mufa = Q['h:caida'] = 1; } });
    V.forEach(function (v) {
      var e = v.e, k = e.one.k, d = e.rd || {}; if (/^[tb]:/.test(k) && X[idTubo(k)]) Q[k] = 1; if (/^rk:/.test(k) && Array.isArray(e.one.f) && e.one.f.every(function (t) { return X[t.slice(2)]; })) Q[k] = 1;
      if (d.t === 'hilo') { if (/^tierra:b:/.test(d.a)) { if (Q[k]) Q[d.a] = 1; } else if (Q[k]) gec = true; else hay = true; }
    });
    if (gec && !hay) Q.tierra = 1;
    V.forEach(function (v) {
      var k = v.e.one.k, D = (v.e.rd || {}).d; if (!Array.isArray(D) || !D.length || V.some(function (z) { return D.indexOf(z.e.one.k) >= 0 && !Q[z.e.one.k]; })) return;
      Q[k] = 1; if (/^ed:b:/.test(k)) ['piso:b:', 'tierra:b:', 'h:gec:p:'].forEach(function (p) { Q[p + k.slice(5)] = 1; });
    });
    V.forEach(function (v) { var k = v.e.one.k; if (/^n:/.test(k) && Q[k.slice(2)]) Q[k] = 1; }); return { k: Q };
  }
  /* EL SUELO, ENTERO: al irse un edificio aparte del dibujo se le cierra el hueco que tenía en la raya del suelo, con su rayado. E: los puntos de cada edificio que ya no está. Cambia la receta de
     'gr' en V */
  function suelo(V, E) {
    var g = V.filter(function (v) { return v.e.one.k === 'gr' && v.e.rd && Array.isArray(v.e.rd.q); })[0]; if (!g || !E.length) return; var e = g.e, P = e.pts, w = e.rd.w, k = (P[1][0] - P[0][0]) / w, Q = e.rd.q.map(function (q) { return q.slice(); }); if (!(k > 0)) return;
    E.forEach(function (pts) {
      var X = pts.map(function (p) { return (p[0] - P[0][0]) / k; }), a = Math.min.apply(null, X), b = Math.max.apply(null, X), A = null, B = null, y, x, t = Q.filter(function (q) { return q[0] === 'f' && q[1] === 't'; })[0], C;
      Q.forEach(function (q) { var x; if (q[0] !== 'g' || q[1] !== 'l' || q.length !== 6) return; if (q[2] > q[4]) { x = q[2]; q[2] = q[4]; q[4] = x; } if (q[4] <= a + 20 && (!A || q[4] > A[4])) A = q; if (q[2] >= b - 20 && (!B || q[2] < B[2])) B = q; });      // (el alero del techo sobresale de sus paredes)
      if (!A || !B || A === B || A[3] !== B[3] || a - A[4] > 6 || B[2] - b > 6) return; C = [A[4], B[2]]; A[4] = B[4]; Q.splice(Q.indexOf(B), 1); y = A[3]; if (!t) Q.push(t = ['f', 't', y]);
      for (x = C[0] + 6; x < C[1] - 8; x += 26) t.push(r1(x * 10) / 10);
    });
    e.rd = mez(e.rd, { q: Q });
  }
  /* LA OTRA ZAPATA de un edificio aparte va dibujada en él, y la del hilo es una pieza aparte. Si esa se fue, con su panel, se va también la otra: es lo que él tiene por debajo de su piso. Cambia la receta
     del edificio en V */
  function sinZapata(V) {
    V.forEach(function (v) {
      var k = v.e.one.k, rd = v.e.rd, y; if (!/^ed:b:/.test(k) || !rd || !Array.isArray(rd.q) || V.some(function (z) { return z.e.one.k === 'tierra:b:' + k.slice(5); })) return;
      rd.q.forEach(function (q) { if (q[1] === 'l' && q.length === 6 && q[3] === q[5]) y = y == null ? q[3] : Math.max(y, q[3]); }); if (y == null) return;
      v.e.rd = mez(rd, { q: rd.q.filter(function (q) { return !/^[cs]$/.test(q[1]) || q.slice(2).some(function (n, i) { return i % 2 && n < y - 0.15; }); }) });
    });
  }
  /* LAS RAYAS dicen lo mismo que su letra «Existente»: si él la vacía, se van, y si la escribe, salen. Un desconectivo a la vista, según lo que diga su equipo de los dos (BOTH); la cajita del SPD, según su equipo. Cambia la receta en V */
  function rayas(V) {
    V.forEach(function (v) {
      var e = v.e, k = (e.one || {}).k || '', q, si; if (v.c !== 'symbols' || !e.rd || !(CAMPOS[e.key] || []).some(function (c) { return c[0] === 'est'; })) return;
      if (/^l:/.test(k)) { q = V.filter(function (z) { return z.e.one.k === 'e:' + k.slice(2); })[0]; if (!q) return; si = /^BOTH\b/.test((q.e.le || {}).est || ''); } else if (/^spd:/.test(k)) { q = V.filter(function (z) { return z.e.one.k === k.slice(4); })[0]; if (!q) return; si = !!(q.e.le || {}).est; } else si = !!(e.le || {}).est;
      if (si === !!e.rd.ex) return; e.rd = mez(e.rd, {}); if (si) e.rd.ex = 1; else delete e.rd.ex;
    });
  }
  /* EL MISMO EQUIPO EN OTRO CIRCUITO: su clave lleva el circuito, así que se le cambia en su pieza, en sus tubos y en sus filas. M: { id viejo: id nuevo }. → lo que hay que ponerle a la pieza */
  function mudaK(k, M) { for (var a in M) if (tiene(M, a) && (':' + k + ':').replace(/\.\w+:$/, ':').indexOf(':' + a + ':') >= 0) return k.replace(':' + a, ':' + M[a]); return k; }
  function muda(e, M) {
    var ob = function (o) { var q = {}, k; for (k in o) q[mudaK(k, M)] = o[k]; return q; }, L = function (l) { return l.map(function (t) { return t.split('|').map(function (k) { return mudaK(k, M); }).join('|'); }); }, r = { one: mez(e.one, { k: mudaK(e.one.k, M) }) }; if (Array.isArray(e.one.f)) r.one.f = L(e.one.f); if (!e.rd) return r;
    r.rd = mez(e.rd, {}); ['de', 'a'].forEach(function (c) { if (r.rd[c]) r.rd[c] = mudaK(r.rd[c], M); }); ['va', 'd', 'tr'].forEach(function (c) { if (Array.isArray(r.rd[c])) r.rd[c] = L(r.rd[c]); });
    if (/^rd_(tabla|rnotas)$/.test(e.key)) { r.rd.f = L(e.rd.f || []); r.le = ob(e.le || {}); r.one.a = ob(e.one.a); } return r;
  }
  /* QUÉ CAMBIÓ desde que se dibujó. V: las piezas de la obra ([{ c, e }]) · LE: lo que dirían hoy (letras) · kk: las claves de entonces. Se compara lo que la app escribió
     (one.a) con lo que escribiría hoy, sin contar cómo se parten los renglones. No cuentan las vistas (los números, las notas numeradas, la tabla), las generales, el título ni el edificio.
     → [{ k: la clave, q: la letra ('' = la pieza entera, nueva o que ya no va), era, es }]; las de un tubo, con la de su primer pedazo: 't:' y su id (rot: `era` no es el nombre de su equipo) */
  function pelado(t) { return String(t == null ? '' : t).replace(/[\s,]+/g, ''); }
  function cambios(V, LE, kk) {
    var L = [], hay = {}, fuera = /^([bn]:|cor:|piso:|rk:|match:|h:|r:|ed|(notas|rnotas|tabla|tit|gr|fa|nv|mufa)$)/, tubo = /^t:[a-z]+:[^:]+$/;
    function va(k, q, a, b) { if (pelado(a) !== pelado(b)) L.push({ k: k, q: q, era: String(a || ''), es: String(b || '') }); }
    function nombre(l) { return String((l && (l.nom || l.gec || l.t)) || '?'); }
    V.forEach(function (v) {
      var k = v.e.one.k, a = v.e.one.a, b = LE[k], c; hay[k] = 1; if (fuera.test(k) || v.c === 'areas' && (!tubo.test(k) || !b)) return;
      if (!b) { L.push({ k: k, q: '', era: nombre(a), es: '' }); return; }
      for (c in a) va(k, c, a[c], b[c]); for (c in b) if (!tiene(a, c)) va(k, c, '', b[c]);
    });
    Object.keys(LE).forEach(function (k) { if (!hay[k] && kk.indexOf(k) < 0 && !fuera.test(k) && !/^t:/.test(k)) L.push({ k: k, q: '', era: '', es: nombre(LE[k]) }); });
    /* un feeder que sigue en el dibujo (su tubo o su número) y que hoy ya no sale, porque él borró el equipo del dibujo y después lo quitó del panel. Si de ese equipo ya se dijo algo arriba, no
       se repite. Uno sin número (del desconectivo a la vista, del CT cabinet, del módulo) vive si está el suyo */
    var ido = {}, ya = {}, duenno = function (k) { return k.replace(/^t:/, '').replace(/^[^:]*:/, ''); }; L.forEach(function (c) { ya[duenno(c.k)] = 1; });
    function vive(id) { return !!LE['t:' + id] || /^w:/.test(id) && !!LE[/^w:m\d+$/.test(id) ? 'c:' + id.slice(3) : /^w:k/.test(id) && LE['k:' + id.slice(3)] ? 'k:' + id.slice(3) : 'l:' + id.slice(2)]; }
    V.forEach(function (v) { var k = v.e.one.k, id = idTubo(k), a = v.e.one.a || {}; if (/^[tb]:/.test(k) && !vive(id) && (!ido[id] || tubo.test(k))) ido[id] = /^t:/.test(k) ? [a.bk, a.ckt, a.hilo].filter(Boolean).join(', ') : ''; });
    Object.keys(ido).forEach(function (id) { var d = duenno('t:' + id); if (ya[d] || /^w:(k|m\d+$)/.test(id) && ya[d.slice(1)]) return; ya[d] = 1; L.push({ k: 't:' + id, q: '', era: ido[id] || '?', es: '', rot: 1 }); });
    return L;
  }

  /* ================================================================== MOVER. Un tubo va pegado a sus dos equipos: si él corre uno, el tubo lo sigue a 90°, con sus codos y su número.
     Todo en unidades del plano y sobre las piezas de la obra (V = [{ c, e }]), que se cambian aquí mismo. Una pieza sin `one` es suya: ni se mira.
     `rd.l0` y `rd.l1`: esa punta del tubo no llega a un equipo. 1: termina en su número, y va con la otra; 2: sale de un grupo de tubos; 3: sigue en otro pedazo de pared (MATCH LINE) */
  var STUB = 8;      // lo menos que sale un tubo de su gabinete antes de doblar, en puntos
  function rumbo(a, b) { return Math.abs(a[0] - b[0]) < 0.06 ? 1 : Math.abs(a[1] - b[1]) < 0.06 ? 0 : 2; }      // 1: parado; 0: acostado; 2: a sesgo (él lo giró)
  function copia(P) { return P.map(function (q) { return [q[0], q[1]]; }); }
  function iguales(P, Q) { return P.length === Q.length && P.every(function (q, i) { return Math.abs(q[0] - Q[i][0]) < 0.01 && Math.abs(q[1] - Q[i][1]) < 0.01; }); }
  function redondea(P) { return P.map(function (q) { return [r1(q[0] * 10) / 10, r1(q[1] * 10) / 10]; }); }
  // sin puntos repetidos ni a mitad de una recta. Los que dicen algo (el grade, el techo) se quitan antes y se ponen después
  function sinDobles(P) {
    var Q = P.filter(function (q, i) { return !i || Math.abs(q[0] - P[i - 1][0]) > 0.05 || Math.abs(q[1] - P[i - 1][1]) > 0.05; }); if (Q.length < 2) return P.slice(0, 1).concat([P[P.length - 1]]);
    return Q.filter(function (q, i) { return !i || i === Q.length - 1 || rumbo(Q[i - 1], q) !== rumbo(q, Q[i + 1]) || rumbo(q, Q[i + 1]) === 2; });
  }
  function cajaDe(e) {      // el gabinete, en el plano: [x0, y0, x1, y1]
    var c = cajaSym(e.key, e.rd, e.le), k = e.scale || 1, r = ((+e.rot || 0) % 180 + 180) % 180, w = c.w * k / 2, h = c.h * k / 2, t; if (r > 45 && r < 135) { t = w; w = h; h = t; }
    return [e.x + c.bx * k - w, e.y + c.by * k - h, e.x + c.bx * k + w, e.y + c.by * k + h];
  }
  // lo que un equipo tapa de lo que pasa por detrás: [su gabinete, y lo que tiene debajo (la losa, las patas)]
  function tapas(e) {
    var c = cajaDe(e), q = cuerpoDe(e.key, e.rd), f = U * (e.scale || 1); return [c].concat(q.H - q.cy > q.h / 2 + 0.5 && !(+e.rot) ? [[e.x - q.cx * f, c[3] - 0.5, e.x + (q.W - q.cx) * f, e.y + (q.H - q.cy) * f]] : []);
  }
  function cajaTxt(e) { var w = 0, L = String(e.text || '').split('\n'), s = e.size || 9; L.forEach(function (t) { w = Math.max(w, ancho(t, s, e.bold)); }); var x = e.align === 'center' ? e.x - w / 2 : e.align === 'right' ? e.x - w : e.x; return [x, e.y - s * 0.93, x + w, e.y + s * 0.24 + (L.length - 1) * s * 1.25]; }
  function dentro(c, x, y, m) { return x > c[0] - m && x < c[2] + m && y > c[1] - m && y < c[3] + m; }
  function pisaCaja(a, b, c, m) { return Math.min(a[0], b[0]) < c[2] - m && Math.max(a[0], b[0]) > c[0] + m && Math.min(a[1], b[1]) < c[3] - m && Math.max(a[1], b[1]) > c[1] + m; }
  function anchoTubo(rd, f) { var s = rd.s || 1; return rd.t === 'hilo' || rd.cab ? f : ((rd.d || 3) * s + (s - 1) * (rd.sp || 3)) * f; }
  // cuánto corrió él el dibujo entero (con el marco, o al pegarlo en otra hoja): lo que se movió la mitad de las piezas. T: lo que se acaba de mover, sin contarlo
  function corrido(V, M) {
    return [0, 1].map(function (i) { var L = V.map(function (v) { var t = M && M[v.e.one.k]; return (v.c === 'areas' ? v.e.pts[0][i] : i ? v.e.y : v.e.x) - (t ? t.d[i] : 0) - v.e.one.g[0][i]; }).sort(function (a, b) { return a - b; }), d = L[L.length >> 1] || 0; return Math.abs(d) < 0.05 ? 0 : d; });
  }
  function movida(v, P, D) { var g = v.e.one.g; return P.length !== g.length || P.some(function (q, i) { return Math.abs(q[0] - g[i][0] - D[0]) > 0.35 || Math.abs(q[1] - g[i][1] - D[1]) > 0.35; }); }      // ¿la movió él?
  function sitioDe(v) { return v.c === 'areas' ? v.e.pts : [[v.e.x, v.e.y]]; }

  /* la misma forma, con sus puntas en A y en B: cada punta se lleva su tramo recto, y el que sigue se estira. Uno que iba derecho dobla a la mitad (después del techo, si lo atraviesa) */
  function estira(P, A, B) {
    var n = P.length - 1, Q = copia(P), r0 = rumbo(P[0], P[1]), r1_ = rumbo(P[n - 1], P[n]), k0 = r0 ? 0 : 1, k1 = r1_ ? 0 : 1, i = 1, j = n - 1, m;
    while (i < n && rumbo(P[i], P[i + 1]) === r0) i++; while (j > 0 && rumbo(P[j - 1], P[j]) === r1_) j--;
    if (i >= n) {
      for (j = 1; j < n; j++) Q[j][k0] = A[k0]; Q[0] = A.slice(); Q[n] = B.slice(); if (Math.abs(A[k0] - B[k0]) < 0.05) return Q;
      m = ((n > 1 ? P[n - 1][1 - k0] : A[1 - k0]) + B[1 - k0]) / 2; i = [0, 0]; j = [0, 0]; i[k0] = A[k0]; j[k0] = B[k0]; i[1 - k0] = j[1 - k0] = m; Q.splice(n, 0, i, j); return Q;
    }
    for (m = 1; m <= i; m++) Q[m][k0] = A[k0]; for (m = j; m < n; m++) Q[m][k1] = B[k1]; Q[0] = A.slice(); Q[n] = B.slice(); return Q;
  }
  // por dónde más puede salir un tubo de su gabinete: por la cara de enfrente o, si no hay más remedio, por un lado. co: lo que cuesta
  function caras(p, d, c) {
    var L = [{ p: p, d: d, co: 0 }]; if (!c) return L; var x = (c[0] + c[2]) / 2, y = (c[1] + c[3]) / 2;
    if (d[1]) L.push({ p: [p[0], d[1] < 0 ? c[3] : c[1]], d: [0, -d[1]], co: 30 }, { p: [c[0], y], d: [-1, 0], co: 55 }, { p: [c[2], y], d: [1, 0], co: 55 }); else L.push({ p: [d[0] < 0 ? c[2] : c[0], p[1]], d: [-d[0], 0], co: 30 }, { p: [x, c[1]], d: [0, -1], co: 55 }, { p: [x, c[3]], d: [0, 1], co: 55 });
    return L;
  }
  function alReves(P) { return P.map(function (q) { return [q[1], q[0]]; }); }
  // las rutas a 90° de una boca a la otra. Y, X: alturas y columnas que ya usaba; ma, mb: lo que sale antes de doblar; ca, cb: sus gabinetes
  function rutas(a, b, Y, X, ma, mb, ca, cb) {
    var va = !!a.d[1], vb = !!b.d[1], L = [], ax = a.p[0], ay = a.p[1], bx = b.p[0], by = b.p[1], ys, xs, a1 = ay + a.d[1] * ma, b1 = by + b.d[1] * mb, m = Math.max(ma, mb), t = function (q) { return { p: [q.p[1], q.p[0]], d: [q.d[1], q.d[0]] }; }, tc = function (c) { return c && [c[1], c[0], c[3], c[2]]; };
    if (!va && !vb) return rutas(t(a), t(b), X, Y, ma, mb, tc(ca), tc(cb)).map(alReves);
    if (!va) return rutas(b, a, Y, X, mb, ma, cb, ca).map(function (P) { return P.reverse(); });
    if (vb) {
      if (Math.abs(ax - bx) < 0.05 && a.d[1] === -b.d[1] && a.d[1] * (by - ay) > 0) L.push([a.p, b.p]);
      ys = Y.concat(a.d[1] === b.d[1] ? [a.d[1] < 0 ? Math.min(a1, b1) : Math.max(a1, b1)] : [(ay + by) / 2, ay * 0.7 + by * 0.3, ay * 0.3 + by * 0.7]); ys = ys.concat(ys.map(function (y) { return y - m; }), ys.map(function (y) { return y + m; }));
      ys.forEach(function (y) { if (a.d[1] * (y - ay) >= ma - 0.05 && b.d[1] * (y - by) >= mb - 0.05) L.push([a.p, [ax, y], [bx, y], b.p]); });
      xs = ca && cb ? [Math.min(ca[0], cb[0]) - 2 * m, Math.max(ca[2], cb[2]) + 2 * m].concat(ca[2] < cb[0] ? (ca[2] + cb[0]) / 2 : cb[2] < ca[0] ? (cb[2] + ca[0]) / 2 : []) : [(ax + bx) / 2];
      xs.forEach(function (x) { L.push([a.p, [ax, a1], [x, a1], [x, b1], [bx, b1], b.p]); });
    } else {
      if (a.d[1] * (by - ay) >= ma - 0.05 && b.d[0] * (ax - bx) >= mb - 0.05) L.push([a.p, [ax, by], b.p]);
      xs = X.concat(bx + b.d[0] * mb, bx + b.d[0] * mb * 2.2); Y.concat(a1, a1 + a.d[1] * m).forEach(function (y) { if (a.d[1] * (y - ay) < ma - 0.05) return; xs.forEach(function (x) { if (b.d[0] * (x - bx) >= mb - 0.05) L.push([a.p, [ax, y], [x, y], [x, by], b.p]); }); });
    }
    return L;
  }
  /* EL CAMINO de un tubo con sus puntas en A y en B. Primero, la forma que tenía; si con ella atraviesa un gabinete, sale para atrás o se monta en otro tubo, la ruta que menos estorbe.
     o: { f, w: su ancho, ca, cb: los gabinetes, La, Lb: otras bocas, E: { eq, le, lo, tu } lo que hay alrededor, gy: el grade, fija: su forma manda más (la dobló él) } */
  function camino(P, A, B, o) {
    var f = o.f, n = P.length - 1, da = [0, 0], db = [0, 0], C = [], Y = [], X = [], ma, mb, best = null, k, i, W = o.w / 2 + 1.5 * f, E = o.E, La, Lb, x, y;
    k = rumbo(P[0], P[1]) ? 1 : 0; da[k] = P[1][k] > P[0][k] ? 1 : -1; ma = Math.min(STUB * f, Math.abs(P[1][k] - P[0][k])); k = rumbo(P[n - 1], P[n]) ? 1 : 0; db[k] = P[n - 1][k] > P[n][k] ? 1 : -1; mb = Math.min(STUB * f, Math.abs(P[n - 1][k] - P[n][k]));
    if (n === 1) ma = mb = Math.min(STUB * f, ma / 2);
    for (i = 1; i < n - 1; i++) if (rumbo(P[i], P[i + 1])) X.push(P[i][0]); else Y.push(P[i][1]);
    C.push({ P: estira(P, A, B), co: o.fija ? -400 : -45, da: da, db: db }); La = o.La || caras(A, da, o.ca); Lb = o.Lb || caras(B, db, o.cb);
    if (n === 1) [0, 1].forEach(function (v) {      // iba derecho de uno al otro: si las bocas se pueden correr por su cara, sigue derecho
      if (!da[1 - v]) return; var lo = Math.max(o.ca ? o.ca[v] + W : -1e9, o.cb ? o.cb[v] + W : -1e9), hi = Math.min(o.ca ? o.ca[v + 2] - W : 1e9, o.cb ? o.cb[v + 2] - W : 1e9), Q, t; if (!o.ca) lo = hi = A[v]; else if (!o.cb) lo = hi = B[v]; else if (lo > hi) return;
      if (o.ca && (lo < o.ca[v] + W - 0.05 || hi > o.ca[v + 2] - W + 0.05) || o.cb && (lo < o.cb[v] + W - 0.05 || hi > o.cb[v + 2] - W + 0.05)) return;
      [A[v], B[v]].forEach(function (z) { t = Math.max(lo, Math.min(hi, z)); Q = [A.slice(), B.slice()]; Q[0][v] = Q[1][v] = t; C.push({ P: Q, co: -40 + 0.6 * (Math.abs(t - A[v]) + Math.abs(t - B[v])) / f, da: da, db: db, corre: 1 }); });
    });
    La.forEach(function (a) { Lb.forEach(function (b) { rutas(a, b, Y, X, ma, mb, o.ca, o.cb).forEach(function (Q) { C.push({ P: Q, co: a.co + b.co, da: a.d, db: b.d }); }); }); });
    C.forEach(function (c) {
      var Q = sinDobles(c.P), n = Q.length - 1, co = c.co + 12 * (n - 1), i, a, b, v, s; if (n < 1) return; if (best && co - 1 > best.co && c.co > 0) return;
      function sale(p, q, d) { return d[1] ? rumbo(p, q) === 1 && d[1] * (q[1] - p[1]) > 0.5 : rumbo(p, q) === 0 && d[0] * (q[0] - p[0]) > 0.5; }
      if (!sale(Q[0], Q[1], c.da) || !sale(Q[n], Q[n - 1], c.db)) co += 900; else if (n > 1) { if (largoDe(Q[0], Q[1]) < ma - 0.05) co += 60; if (largoDe(Q[n], Q[n - 1]) < mb - 0.05) co += 60; }
      for (i = 1; i <= n; i++) {
        a = Q[i - 1]; b = Q[i]; v = rumbo(a, b); co += 0.06 * largoDe(a, b) / f; if (v === 2) co += 900;
        if (i > 1 && i < n && largoDe(a, b) < 5 * f) co += 8; if (i > 1 && rumbo(Q[i - 2], a) === v) co += 900;
        if (o.ca && pisaCaja(a, b, o.ca, 0.6 * f)) co += 500; if (o.cb && pisaCaja(a, b, o.cb, 0.6 * f)) co += 500;
        E.eq.forEach(function (c) { if (pisaCaja(a, b, c, -o.w / 2)) co += 150; }); E.le.forEach(function (c) { if (pisaCaja(a, b, c, -o.w / 2)) co += 26; }); if (!v) E.lo.forEach(function (c) { if (pisaCaja(a, b, c, -o.w / 2)) co += 60; });
        E.tu.forEach(function (t) { if (t.v !== v) { s = v ? [a[0], a[1], b[1]] : [a[1], a[0], b[0]]; if (v < 2 && s[0] > t.a + f && s[0] < t.b - f && (t.x - s[1]) * (t.x - s[2]) < 0) co += 9; return; } s = v ? [a[0], Math.min(a[1], b[1]), Math.max(a[1], b[1])] : [a[1], Math.min(a[0], b[0]), Math.max(a[0], b[0])]; if (Math.abs(s[0] - t.x) < (o.w + t.w) / 2 + 0.6 * f && Math.min(s[2], t.b) - Math.max(s[1], t.a) > 1.5 * f) co += 95; });
        if (o.gy != null && Math.max(a[1], b[1]) > o.gy + 1) co += 200;
      }
      if (!best || co < best.co - 0.01) best = { co: co, P: Q };
    });
    return best ? best.P : estira(P, A, B);
  }
  // un soterrado: sus puntos sin los del grade, y otra vez con ellos (a rayas solo lo que va enterrado: rd.v)
  function conSuelo(P, gy, f) {
    var Q = copia(P), v = [], n = Q.length - 1; if (rumbo(Q[0], Q[1]) === 1 && Q[0][1] < gy - 1.3 * f && Q[1][1] > gy + 0.5) { Q.splice(1, 0, [Q[0][0], gy]); v.push(0); n++; }
    if (n > 0 && rumbo(Q[n - 1], Q[n]) === 1 && Q[n][1] < gy - 1.3 * f && Q[n - 1][1] > gy + 0.5) { Q.splice(n, 0, [Q[n][0], gy]); v.push(n); } return { P: Q, v: v };
  }
  function enElSuelo(V, y) {      // la altura del grade más cercano a y: la dice la pieza del grade
    var b = null; V.forEach(function (v) { if (v.e.one.k !== 'gr' || !v.e.rd || !v.e.rd.q) return; var P = v.e.pts, h = v.e.rd.h || 1; v.e.rd.q.forEach(function (q) { if (q[0] !== 'g' || q[1] !== 'l') return; var z = P[0][1] + (P[3][1] - P[0][1]) * q[3] / h; if (b == null || Math.abs(z - y) < Math.abs(b - y)) b = z; }); }); return b;
  }
  // lo que hay alrededor: gabinetes, letreros, losas y los demás tubos
  function alrededor(V, sin) {
    var E = { eq: [], le: [], lo: [], tu: [], bu: [] }; V.forEach(function (v) {
      var e = v.e, k = e.scale || 1, i, a, b, f; if (sin && sin[e.one.k]) return;
      if (v.c === 'texts') { a = cajaTxt(e); a.k = e.one.k; E.le.push(a); return; }
      if (v.c === 'symbols') {
        if (e.key === 'rd_bur') { E.bu.push([e.x, e.y, (e.rd.r || 6) * U * k, e.one.k]); return; } a = cajaDe(e); a.k = e.one.k; (/^rd_(tabla|tit|notas|rnotas)$/.test(e.key) ? E.le : e.rd.f === 'corte' ? [] : E.eq).push(a);
        letrasSym(e.key, e.rd, e.le).forEach(function (q, i) { if (!i && e.rd.s) { b = [e.x + q[0] * k, e.y + q[1] * k, e.x + q[2] * k, e.y + q[3] * k]; b.k = e.one.k; E.le.push(b); } }); return;
      }
      f = U * (e.rd.k || 1); if (e.rd.t === 'ed') { if (/^ed/.test(e.one.k)) e.rd.q.forEach(function (q) { if (q[1] === 'r' && q[4] > q[5]) E.lo.push([e.pts[0][0] + q[2] * f, e.pts[0][1] + q[3] * f, e.pts[0][0] + (q[2] + q[4]) * f, e.pts[0][1] + (q[3] + q[5]) * f]); }); return; }
      if (e.rd.t === 'caida') return; for (i = 1; i < e.pts.length; i++) { a = e.pts[i - 1]; b = e.pts[i]; f = rumbo(a, b); if (f < 2 && !vaca(e.rd.z, i - 1)) E.tu.push({ k: e.one.k, v: f, x: a[f ? 0 : 1], a: Math.min(a[f], b[f]), b: Math.max(a[f], b[f]), w: anchoTubo(e.rd, U * (e.rd.k || 1)) }); }
    });
    return E;
  }
  function menos(E, L) { return { eq: E.eq.filter(function (c) { return L.indexOf(c.k) < 0; }), le: E.le, lo: E.lo, tu: E.tu.filter(function (t) { return L.indexOf(t.k) < 0; }), bu: E.bu }; }      // sin las piezas de L (sus claves)

  /* LO QUE VA CON UN TUBO: su número. Se queda en el mismo tramo y a la misma proporción; si ahí ya no cabe, en el sitio libre más cercano */
  function pie(P, x, y) { var b = null; P.forEach(function (q, i) { if (!i) return; var a = P[i - 1], l = largoDe(a, q) || 1, r = rumbo(a, q) ? 1 : 0, t = Math.max(0, Math.min(1, ((r ? y - a[1] : x - a[0]) * (q[r] > a[r] ? 1 : -1)) / l)), p = [a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t], d = Math.abs(p[0] - x) + Math.abs(p[1] - y); if (!b || d < b.d - 0.01) b = { i: i - 1, t: t, d: d, p: p, v: r }; }); return b; }
  function lleva(P, Q, x, y, o) {      // o: { r: su radio, E, k: el tubo, f, yo: su clave, medio: hasta dónde llega su raya }. → { c: [x, y], l: su raya }
    var h = pie(P, x + o.medio[0], y + o.medio[1]), dx = x - h.p[0], dy = y - h.p[1], igual = P.length === Q.length && P.every(function (q, i) { return !i || rumbo(P[i - 1], q) === rumbo(Q[i - 1], Q[i]); }), S = [], best = null, suelto = Math.abs(dx) + Math.abs(dy) > 1.2, g = 1.2 * o.f, mio;
    Q.forEach(function (q, i) { if (i) S.push({ i: i - 1, a: Q[i - 1], b: q, l: largoDe(Q[i - 1], q), v: rumbo(Q[i - 1], q) ? 1 : 0 }); }); function largo(a, b) { return b.l - a.l; }
    mio = igual ? S[h.i] : S.filter(function (s) { return s.v === h.v; }).sort(largo)[0] || S.slice().sort(largo)[0];
    S.forEach(function (s) {
      var m = suelto ? 2 * o.f : o.r + 3 * o.f, i, N = Math.max(1, Math.min(60, Math.floor(s.l / (2 * o.f)))), L = [h.t]; if (s.l < 2 * m) L = [0.5]; else for (i = 0; i <= N; i++) L.push(i / N);
      (!suelto ? [[0, 0]] : s.v === h.v ? s.v ? [[dx, dy], [-dx, dy]] : [[dx, dy], [dx, -dy]] : [[Math.abs(dy) + 2 * o.f, 0], [-Math.abs(dy) - 2 * o.f, 0]]).forEach(function (off, no) {
        L.forEach(function (t) {
          if (s.l >= 2 * m) t = Math.max(m / s.l, Math.min(1 - m / s.l, t)); var c = [s.a[0] + (s.b[0] - s.a[0]) * t + off[0], s.a[1] + (s.b[1] - s.a[1]) * t + off[1]], co = (s === mio ? 0 : 40) + no * 14 + Math.abs(t - h.t) * s.l / o.f * 0.25 + (s.l < 2 * m ? 60 : 0), z = [c[0] - o.r, c[1] - o.r, c[0] + o.r, c[1] + o.r]; if (best && co >= best.co) return;
          function pisa(q) { return z[0] < q[2] + g && z[2] > q[0] - g && z[1] < q[3] + g && z[3] > q[1] - g; }
          o.E.eq.forEach(function (q) { if (pisa(q)) co += 120; }); o.E.le.forEach(function (q) { if (pisa(q)) co += 80; }); o.E.bu.forEach(function (q) { if (q[3] !== o.yo && dentro(z, q[0], q[1], q[2] + g)) co += 90; });
          o.E.tu.forEach(function (u) { if (u.k !== o.k && pisa(u.v ? [u.x - u.w / 2, u.a, u.x + u.w / 2, u.b] : [u.a, u.x - u.w / 2, u.b, u.x + u.w / 2])) co += 70; });
          if (!best || co < best.co) best = { co: co, c: c, l: [-off[0], -off[1]] };
        });
      });
    });
    return best;
  }
  // el número del tubo de clave k, que pasó de P a Q (los dos sin los puntos del grade)
  function lleva2(V, k, P, Q, E, D) {
    var id = k.slice(2), id2 = /^sv:\d+$/.test(id) ? id : id.replace(/:\d+$/, ''), otros = V.filter(function (v) { var q = v.e.one.k; return v.c === 'areas' && q !== k && q.indexOf('t:' + id2) === 0 && /^(:\d+)?$/.test(q.slice(id2.length + 2)); });      // (uno que sigue en otro pedazo de pared va en varios)
    V.forEach(function (v) {
      var e = v.e, q = e.one.k, f, era, b, h, x, y; if (v.c !== 'symbols' || !/^b:/.test(q) || !/^(:2)?$/.test(q.indexOf(id2) === 2 ? q.slice(id2.length + 2) : 'no')) return;
      f = U * (e.scale || 1); h = (e.rd.l || [0, 0]).map(function (n) { return n * f; }); x = e.x + h[0]; y = e.y + h[1]; if (otros.length) { b = pie(P, x, y).d; if (otros.some(function (o) { return pie(o.e.pts, x, y).d < b; })) return; } era = movida(v, [[e.x, e.y]], D);
      b = lleva(P, Q, e.x, e.y, { r: (e.rd.r || 6) * f, E: E, k: k, f: f, yo: q, medio: h }); if (!b) return; e.x = r1(b.c[0]); e.y = r1(b.c[1]); if (Math.abs(b.l[0]) + Math.abs(b.l[1]) > 1.2) e.rd = mez(e.rd, { l: [r1(b.l[0] / f), r1(b.l[1] / f)] }); else if (e.rd.l) { e.rd = mez(e.rd, {}); delete e.rd.l; }
      if (!era) e.one.g = [[e.x - D[0], e.y - D[1]]];
    });
  }

  /* LOS TUBOS AGRUPADOS salen de su tablero por un tronco y corren por el techo; de ahí baja un tubo a cada panel. `rd.nu`: desde qué punto es el grupo; lo de antes es la subida del tablero.
     Al mover el tablero se corre la subida; el grupo se queda, y con él los tubos que bajan. G: los pedazos del grupo · B: los tubos que salen de él */
  function subida(G, B, d, box, f, RK) {
    G.forEach(function (v) {
      var e = v.e, rd = e.rd; if (rd.l0) return; var P = e.pts, nu = rd.nu || 1, core = copia(P.slice(nu)), n = core.length, X = core[0][0], y = core[0][1], A = [P[0][0] + d[0], P[0][1] + d[1]], x = A[0], v0 = n < 2 || rumbo(core[0], core[1]) === 1, m = STUB * f, s = y < cajaMedio(box) - d[1] ? -1 : 1, lo = -1e9, hi = 1e9, Q = null, c;
      var ramas = G.filter(function (z) { return z !== v && z.e.rd.l0 === 2 && Math.abs(z.e.pts[0][0] - X) < RK * 0.8; }), directo = v0 && B.some(function (b) { return Math.abs(b.e.pts[0][0] - X) < RK / 2 + 0.5; });
      // hasta dónde se puede correr el tronco sin saltarse un tubo que baja
      ramas.concat(n > 1 && rumbo(core[n - 2], core[n - 1]) === 0 ? v : []).forEach(function (z) { var q = z.e.pts[z.e.pts.length - 1]; B.forEach(function (b) { var p = b.e.pts[0]; if (Math.abs(p[1] - q[1]) > RK || (p[0] - X) * (q[0] - X) < 0) return; if (q[0] > X) hi = Math.min(hi, p[0]); else lo = Math.max(lo, p[0]); }); });
      if (s < 0 ? y > box[1] - m : y < box[3] + m) {      // el grupo ya no queda del lado por donde salía: por la cara de enfrente o, si le queda al costado, de lado
        if (s < 0 ? y > box[3] + m : y < box[1] - m) A = [x, s < 0 ? box[3] : box[1]]; else { c = v0 ? cajaMedio(box) : y > box[1] + RK / 2 && y < box[3] - RK / 2 ? y : cajaMedio(box); Q = [[X > (box[0] + box[2]) / 2 ? box[2] : box[0], c], [X, c]]; if (!v0 && c === y) Q.pop(); }
      }
      if (Q) nu = Q.length;
      else if (!directo && x > lo + RK / 2 + 3 * f && x < hi - RK / 2 - 3 * f) { ramas.forEach(function (z) { z.e.pts[0][0] += x - X; }); core.forEach(function (q) { if (Math.abs(q[0] - X) < 0.06) q[0] = x; }); Q = [A]; nu = 1; }
      else if (v0) { c = (A[1] + y) / 2; Q = Math.abs(x - X) < 0.05 ? [A] : [A, [x, c], [X, c]]; nu = Q.length; }
      else { if (!ramas.length) core[0][0] = core[1][0] > X ? Math.min(hi - 5 * f, x) : Math.max(lo + 5 * f, x); Q = [A, [x, y]]; nu = 2; }
      e.rd = mez(rd, { nu: nu }); e.pts = Q.concat(core);
    });
  }
  function cajaMedio(c) { return (c[1] + c[3]) / 2; }
  // de qué pedazo del grupo sale el tubo que empieza en p: { v, i, v0: es el tronco, lo, hi: por dónde puede correr, y, cap: la punta que crece }
  function deQue(G, p, RK) { var b = null; G.forEach(function (v) { v.e.pts.forEach(function (q, i) { if (!i) return; var a = v.e.pts[i - 1], d = lejosDe(p, a, q); if (d < RK * 0.75 && (!b || d < b.d - 0.05)) b = { v: v, i: i - 1, d: d, v0: rumbo(a, q) === 1, a: a, b: q, y: a[1], fin: i === v.e.pts.length - 1 && !!v.e.rd.tapa }; }); }); return b; }

  /* T = [{ e: la pieza que se acaba de mover, dx, dy, k: cuánto creció }…]. Los tubos, los hilos, los grupos y los números la siguen. Lo que se mueve solo por seguir no cuenta como
     «lo movió él» (se apunta en one.g). La tierra y la mufa van con su equipo; un corte, con lo de adentro. Devuelve cuántas piezas cambió */
  function sigue(V, T) {
    var I = {}, M = {}, D, n = 0, hecho = {}, E = null, Z, ant = {}; V.forEach(function (v) { I[v.e.one.k] = v; });
    T.forEach(function (t) { var e = t.e; if (e && e.one && I[e.one.k] && I[e.one.k].e === e && (t.dx || t.dy || t.k && t.k !== 1)) M[e.one.k] = { e: e, d: [t.dx || 0, t.dy || 0], k: t.k || 1 }; }); if (!Object.keys(M).length) return 0;
    Z = Object.keys(M); D = corrido(V, M); if (Z.length > 1 && Z.length >= V.length) { if (Z.every(function (k) { return M[k].k === 1 && Math.abs(M[k].d[0] - M[Z[0]].d[0]) < 0.01 && Math.abs(M[k].d[1] - M[Z[0]].d[1]) < 0.01; })) return 0; }      // el dibujo entero
    function deEquipo(k) { return !!k && !!M[k] && I[k] && I[k].c === 'symbols'; }
    function solo(k, d) { var v = I[k], e = v && v.e, era; if (!e || M[k] || !d[0] && !d[1]) return; era = movida(v, [[e.x, e.y]], D); e.x = r1(e.x + d[0]); e.y = r1(e.y + d[1]); if (!era) e.one.g = [[e.x - D[0], e.y - D[1]]]; M[k] = { e: e, d: d, k: 1 }; n++; }
    // la mufa, con su medidor; la tierra, con el equipo de donde baja (el signo, siempre: así no le cae el tubo encima); y el corte de la compañía, con el suyo
    function esSigno(k) { return !!I[k] && (I[k].e.rd || {}).f === 'signo'; }
    V.forEach(function (v) {
      var rd = v.e.rd, a; if (v.c !== 'areas' || !rd) return; if (rd.t === 'hilo' && /^tierra:b:/.test(rd.a) && deEquipo(rd.de) && (v.e.pts.length < 3 || esSigno(rd.a))) solo(rd.a, [M[rd.de].d[0], 0]);
      if (rd.t === 'tubo' && deEquipo(rd.a) && (rd.de === 'mufa' || rd.c0 === 3)) { a = v.e.pts; if (a.every(function (q, i) { return !i || rumbo(a[i - 1], q) === 1; }) || rd.c0 === 3) solo(rd.de, [M[rd.a].d[0], 0]); } if (v.e.one.k === 'h:gec' && deEquipo(rd.de) && (rumbo(v.e.pts[0], v.e.pts[v.e.pts.length - 1]) === 1 || esSigno('tierra'))) solo('tierra', [M[rd.de].d[0], 0]);
    });
    // cada número va con su equipo. Si él corre solo un número, la punta de su raya se queda donde estaba
    if (Z.every(function (k) { return I[k] && I[k].e.key === 'rd_bur'; })) Z.forEach(function (k) { var e = I[k].e, f = U * (e.scale || 1), d = M[k].d; if (e.rd && e.rd.l) { e.rd = mez(e.rd, { l: [r1(e.rd.l[0] - d[0] / f), r1(e.rd.l[1] - d[1] / f)] }); n++; } });
    Object.keys(M).forEach(function (k) { if (deEquipo(k) && !/^n:/.test(k)) { solo('n:' + k, M[k].d); solo('spd:' + k, M[k].d); } });      // (y la cajita del SPD, con quien lo lleva)
    function punta(k, p) { var m = M[k], e = m && m.e; return !m || !deEquipo(k) ? p : [r1(e.x + (p[0] - e.x + m.d[0]) * m.k), r1(e.y + (p[1] - e.y + m.d[1]) * m.k)]; }
    function antes(v) { var m = M[v.e.one.k]; return ant[v.e.one.k] || (ant[v.e.one.k] = m && v.c === 'areas' ? v.e.pts.map(function (q) { return [q[0] - m.d[0], q[1] - m.d[1]]; }) : copia(sitioDe(v))); }
    function pon(v, P, era) { v.e.pts = redondea(P); if (!era) v.e.one.g = v.e.pts.map(function (q) { return [q[0] - D[0], q[1] - D[1]]; }); n++; }
    V.forEach(function (v) { if (v.c === 'areas') { v.era = movida(v, antes(v), D); if (v.e.rd && v.e.rd.t === 'rack' && M[v.e.one.k]) v.e.pts = copia(antes(v)); } });
    /* 1. los grupos */
    var GR = {}; V.forEach(function (v) { if (v.c === 'areas' && v.e.rd.t === 'rack') (GR[v.e.rd.de] = GR[v.e.rd.de] || []).push(v); });
    Object.keys(GR).forEach(function (K) {
      var G = GR[K], f = U * (G[0].e.rd.k || 1), RK = (G[0].e.rd.d || 9) * f, B = V.filter(function (v) { return v.c === 'areas' && v.e.rd.t === 'tubo' && v.e.rd.de === K && v.e.rd.l0 === 2; }), m = M[K];
      if (deEquipo(K) && m.k === 1 && B.length && B.every(function (b) { var t = M[b.e.rd.a]; return t && Math.abs(t.d[0] - m.d[0]) < 0.01 && Math.abs(t.d[1] - m.d[1]) < 0.01; })) { G.forEach(function (v) { pon(v, v.e.pts.map(function (q) { return [q[0] + m.d[0], q[1] + m.d[1]]; }), v.era); }); G.todo = m.d; }
      else if (deEquipo(K)) { G.forEach(function (v) { v.e.pts = copia(v.e.pts); }); var T0 = G.filter(function (v) { return !v.e.rd.l0; })[0], p0 = T0 && T0.e.pts[0], p1 = T0 && punta(K, p0); if (T0) subida(G, B, [p1[0] - p0[0], p1[1] - p0[1]], cajaDe(m.e), f, RK); G.forEach(function (v) { pon(v, v.e.pts, v.era); }); }
      G.f = f; G.RK = RK; G.B = B;
    });
    /* 2. los tubos y los hilos. (Un pedazo que llega al gutter se queda derecho, encima de la boca de su equipo) */
    var CS = raiz.RISER_CASA.antesCasa(I, M, V);
    E = alrededor(V); var TO = [];
    V.forEach(function (v) {
      var e = v.e, rd = e.rd, k = e.one.k, P0, P, A, B, f, Q, n9, gy = null, S, G, o, w, q, La = null, ca, cb, x; if (v.c !== 'areas' || !/^(tubo|hilo|caida)$/.test(rd.t)) return;
      if (rd.de === 'gut' || rd.a === 'gut') { Q = raiz.RISER_CASA.alGutter(I, v, punta, M); if (Q) { pon(v, Q, v.era); TO.push([k, sinDobles(antes(v)), sinDobles(e.pts)]); } return; }
      var ma = !rd.l0 && deEquipo(rd.de), mb = !rd.l1 && deEquipo(rd.a); G = rd.l0 === 2 ? GR[rd.de] : null; if (!ma && !mb && !M[k] && !(G && G.todo)) return;
      P0 = antes(v); n9 = P0.length - 1; f = U * (rd.k || 1); A = ma ? punta(rd.de, P0[0]) : P0[0].slice(); B = mb ? punta(rd.a, P0[n9]) : P0[n9].slice(); if (G && G.todo) A = [A[0] + G.todo[0], A[1] + G.todo[1]];
      if (!ma && !mb && !(G && G.todo)) { q = M[k].d; if (!q[0] && !q[1]) return; P = copia(e.pts); }      // movió el tubo solo: sus puntas se quedan con su equipo y se corre el medio
      else P = P0;
      if (rd.t === 'caida') { pon(v, [A, B], v.era); return; }
      if (P.some(function (q, i) { return i && rumbo(P[i - 1], q) === 2; })) { P = copia(P); P[0] = A; P[n9] = B; pon(v, P, v.era); return; }      // (él lo giró: no va a 90°, y solo se le llevan las puntas)
      if (rd.l0 === 1 || rd.l1 === 1) { q = rd.l0 === 1 ? [B[0] - P0[n9][0], B[1] - P0[n9][1]] : [A[0] - P0[0][0], A[1] - P0[0][1]]; pon(v, P0.map(function (z) { return [z[0] + q[0], z[1] + q[1]]; }), v.era); TO.push([k, P0, e.pts]); return; }
      if (ma && mb && M[rd.de].k === 1 && M[rd.a].k === 1 && iguales([M[rd.de].d], [M[rd.a].d]) && !(M[rd.a].d[1] && (rd.v || rd.z))) { q = M[rd.a].d; pon(v, P.map(function (z) { return [z[0] + q[0], z[1] + q[1]]; }), v.era); TO.push([k, P0, e.pts]); return; }      // sus dos equipos se movieron juntos: va con ellos, tal cual
      w = anchoTubo(rd, f);
      if (rd.v) {      // soterrado: lo de abajo sigue al mismo fondo
        gy = enElSuelo(V, P0[rd.v.length && rd.v[0] ? n9 - 1 : rd.v.length ? 1 : 0][1]); if (gy == null) gy = P0[1][1]; S = sinDobles(P); x = Math.max.apply(null, S.map(function (q) { return q[1]; })); Q = estira(S, A, B); if (Q.length > 3 && !iguales([Q[1]], [Q[0]])) { x = Math.max(x, gy + STUB * f, A[1] + STUB * f, B[1] + STUB * f); Q.forEach(function (q, i) { if (i && i < Q.length - 1 && Math.abs(q[1] - S[Math.min(i, S.length - 1)][1]) < 0.05 && q[1] > gy) q[1] = Math.max(q[1], x); }); }
        q = conSuelo(sinDobles(Q), gy, f); e.rd = mez(rd, { v: q.v }); if (e.rd.c0 && e.rd.c0 !== 3 && q.v.indexOf(0) < 0) delete e.rd.c0; pon(v, q.P, v.era); TO.push([k, sinDobles(P0), sinDobles(q.P)]); return;
      }
      if (rd.z) { Q = estira(P, A, B); pon(v, Q, v.era); q = rd.z[0] + 1; TO.push([k, P0.slice(q), e.pts.slice(q)]); return; }      // la bajada de la mufa: atraviesa el techo, y su número va por debajo de él
      ca = !rd.l0 && I[rd.de] && I[rd.de].c === 'symbols' ? cajaDe(I[rd.de].e) : null; cb = !rd.l1 && I[rd.a] && I[rd.a].c === 'symbols' && rd.a !== 'tierra' ? cajaDe(I[rd.a].e) : null; o = { f: f, w: w, ca: ca, cb: cb, E: menos(E, [k, rd.de, rd.a]), fija: v.era && P0.length > 3, gy: null };
      if (rd.l0 === 3) o.La = [{ p: A, d: dirDe(P), co: 0 }];
      if (rd.l1 === 3 || rd.t === 'hilo') { q = copia(P).reverse(); o.Lb = [{ p: B, d: dirDe(q), co: 0 }]; }
      if (rd.l0 === 2 && !(G && G.todo) && G) {      // sale de un grupo: corre por él hasta quedar encima de su panel, y el grupo crece si hace falta
        q = deQue(G, P[0], G.RK); if (q && !q.v0) {
          x = P0[0][0] + B[0] - P0[n9][0]; var der = q.b[0] > q.a[0], lo = Math.min(q.a[0], q.b[0]) + G.RK / 2 + 2 * f, hi = Math.max(q.a[0], q.b[0]) - 2 * f; if (q.fin) { if (der) hi = 1e9; else lo = -1e9; }
          if (!q.v.e.rd.l0 || q.v.e.rd.l0 === 2) { if (der) lo = Math.min(lo, hi); } A = [r1(Math.max(lo, Math.min(hi, x))), P0[0][1]]; o.La = [{ p: A, d: dirDe(P), co: 0 }, { p: [A[0], r1(2 * q.y - A[1])], d: [0, -dirDe(P)[1]], co: 6 }];
        } else o.La = [{ p: A, d: dirDe(P), co: 0 }];
      }
      if (rd.t === 'hilo' && rumbo(P[0], P[n9]) === 1 && P.length < 4) { Q = Math.abs(A[0] - B[0]) < 0.05 ? [A, B] : [A, [A[0], Math.max(A[1] + 2 * f, B[1] - 4 * f)], [B[0], Math.max(A[1] + 2 * f, B[1] - 4 * f)], B]; } else Q = rd.t === 'hilo' ? sinDobles(estira(P, A, B)) : camino(sinDobles(P), A, B, o);
      pon(v, Q, v.era); if (rd.t === 'tubo') TO.push([k, sinDobles(P0), e.pts]); E.tu = E.tu.filter(function (t) { return t.k !== k; }).concat(alrededor([v]).tu);
    });
    /* 3. la punta de cada grupo, hasta donde baja el último */
    Object.keys(GR).forEach(function (K) {
      var G = GR[K]; if (G.todo) return; G.forEach(function (v) {
        var P = v.e.pts, m = P.length - 1, y, L = [], x; if (!v.e.rd.tapa || rumbo(P[m - 1], P[m]) !== 0) return; y = P[m][1]; G.B.forEach(function (b) { var q = b.e.pts[0]; if (Math.abs(q[1] - y) < G.RK * 0.75) L.push(q[0]); }); x = P[v.e.rd.nu || 0][0];
        L = L.filter(function (q) { return P[m][0] > P[m - 1][0] ? q > x : q < x; }); if (!L.length) return; x = r1(P[m][0] > P[m - 1][0] ? Math.max.apply(null, L) + 5 * G.f : Math.min.apply(null, L) - 5 * G.f); if (Math.abs(x - P[m][0]) > 0.05 && (x - P[m - 1][0]) * (P[m][0] - P[m - 1][0]) > 0) { P = copia(P); P[m][0] = x; pon(v, P, v.era); }
      });
    });
    n += raiz.RISER_CASA.trasCasa(I, V, CS, D);      // el gutter se estira, y el corte sigue a lo de adentro
    /* 4. los números de los tubos */
    E = alrededor(V); TO.forEach(function (t) { lleva2(V, t[0], t[1], sinDobles(t[2]), E, D); }); V.forEach(function (v) { delete v.era; }); return n;
  }
  function dirDe(P) { var k = rumbo(P[0], P[1]) ? 1 : 0, d = [0, 0]; d[k] = P[1][k] > P[0][k] ? 1 : -1; return d; }

  /* CORRER UN TRAMO: el i del tubo, de lado; los vecinos se estiran. Null si ese tramo llega a un equipo (se mueve con él). El que va enterrado no sale del suelo */
  function tramosDe(a) {      // los que se pueden correr: [{ i, v, m: su medio }]
    var P = a.pts, rd = a.rd, n = P.length - 1, L = []; if (rd.t !== 'tubo' || rd.z) return L; P.forEach(function (q, i) { if (i < 1 || i > n - 2) return; var v = rumbo(q, P[i + 1]); if (v < 2 && rumbo(P[i - 1], q) === 1 - v && rumbo(P[i + 1], P[i + 2]) === 1 - v) L.push({ i: i, v: v, m: [(q[0] + P[i + 1][0]) / 2, (q[1] + P[i + 1][1]) / 2] }); }); return L;
  }
  function corre(a, P, i, dx, dy, V) {      // P: los puntos de antes de empezar. → los nuevos
    var rd = a.rd, f = U * (rd.k || 1), n = P.length - 1, v = rumbo(P[i], P[i + 1]), k = v ? 0 : 1, d = v ? dx : dy, Q = copia(P), z = P[i][k] + d, m, gy;
    function tope(j, h) { var q = P[j], w = P[h], s = w[k] > q[k] ? 1 : -1, l = Math.min(STUB * f, Math.abs(w[k] - q[k])); if ((z - q[k]) * s < l) z = q[k] + s * l; }      // sin meterse en su gabinete
    if (rd.v) { gy = enElSuelo(V, P[rd.v.length && rd.v[0] ? n - 1 : 1][1]); if (gy == null) gy = Math.min(P[i - 1][1], P[i + 2][1]); if (!v) { z = Math.max(z, gy + STUB * f); m = z; } } if (m == null) { if (i === 1) tope(0, 1); if (i + 1 === n - 1) tope(n, n - 1); }
    // ni por dentro de los dos que une: se para en el borde
    var C = [rd.l0 ? '' : rd.de, rd.l1 ? '' : rd.a].map(function (w) { var e = w && V.filter(function (q) { return q.c === 'symbols' && q.e.one.k === w; })[0]; return e ? cajaDe(e.e) : null; }).filter(Boolean), z0 = P[i][k], paso = (z0 > z ? 1 : -1) * f, w9 = anchoTubo(rd, f) / 2;
    function pisa(A) { return A.some(function (p, j) { return j && C.some(function (c) { return pisaCaja(A[j - 1], p, c, 0.7); }); }); }
    z = r1(z); Q[i][k] = z; Q[i + 1][k] = z; if (!C.length || !pisa(Q) || pisa(P)) return Q;
    while (Math.abs(z - z0) > f && pisa(Q)) { z = r1(z + paso); Q[i][k] = z; Q[i + 1][k] = z; } z = Math.abs(z - z0) > w9 + 2 * f ? r1(z + paso * (w9 / f + 2)) : z0; Q[i][k] = z; Q[i + 1][k] = z; return Q;
  }
  /* PONERLO AL DÍA SIN QUITARLE LO SUYO. V: las piezas de la obra · R: el dibujo de hoy (arma, o busca) · o: { b, esc, kk: las de entonces, otro: el acomodo es nuevo, todo: cada cosa a su sitio }. El sitio nuevo de cada
     cosa es el que le toca hoy más lo que él la movió; una letra que él cambió se queda, campo por campo, también en un tubo; lo que borró no vuelve, menos RISER NOTES y la tabla: sin ellas los números no dicen nada. Las vistas se escriben al final. Cambia las piezas de V y devuelve
     { b, saca: [las que ya no van], mete: [{ c, e }], kk, f: el orden de los números, movidas, escritas, borradas, vueltos: los tramos que corrió y ya no caben ahí, sueltas: [nombres: ya no están, pero él las tocó], idas: [{ k, t: lo que él les había escrito y
     ya no sale: un tubo que ya no va, o un equipo que se quedó suelto (sue) }], dudas: [{ k, q, suyo, dice }], corridos: cambió algún número, pasa: cuánto se sale lo de abajo } */
  function letrasMias(v) { return v.c === 'texts' ? { t: v.e.text } : v.e.le || {}; }
  function esVista(k) { return /^([bn]:|(rnotas|tabla)$)/.test(k); }
  /* DE QUÉ LADO DE LA CASA ESTÁ una pieza, viéndola de frente: -1 izquierda, 1 derecha, 0 no se sabe (sin casa, o ya no está). va(v): el sitio que se mira, el de hoy en el papel o el que le tocaba */
  function ladoCasa(V, k, va) {
    var p = null, f = null, x; V.forEach(function (v) { if (v.e.one.k === k) p = v; else if (v.e.one.k === 'fa') f = v; }); if (!p || !f) return 0;
    x = va(f).map(function (q) { return q[0]; }); return va(p)[0][0] < (Math.min.apply(null, x) + Math.max.apply(null, x)) / 2 ? -1 : 1;
  }
  function deFabrica(v) { return v.e.one.g; }
  /* LO DE AFUERA QUE HOY VA DEL OTRO LADO, y que él había corrido (D1, 29/12/2026): { clave: 1, ya lo tenía ahí: se queda donde está; 0, no: va a su sitio nuevo }. Sin esto, lo que él la movió se le sumaba al sitio nuevo, y
     un A/C que ya estaba a la izquierda se salía del papel. gira: la luz también cambió de lado, y todo va en espejo. van: { clave: 1 } lo que él contestó que va del otro lado de donde está: a su sitio nuevo, sin sumarle nada. Lo que se quedaría
     encima de otra cosa, o de la casa, también */
  function deLado(V, R, b, z, gira, van) {
    var S = {}, W = null; V.forEach(function (v) {
      var k = v.e.one.k, a, d, en, c, F; if (v.c !== 'symbols' || !/^[elg]:/.test(k)) return; a = ladoCasa(V, k, deFabrica); if (!a) return; if (!W) W = R.P.filter(function (p) { return p.c === 'symbols' || p.k === 'fa'; }).map(function (p) { return pieza(p, b, z); });
      d = ladoCasa(W, k, deFabrica); en = ladoCasa(V, k, sitioDe); if (!d) return; if (van && (van[k] || van['e:' + k.slice(2)])) { S[k] = 0; return; } if ((a !== d) === !!gira && !(gira && en !== a)) return; S[k] = 0; if (en !== d) return;
      c = cajaDe(v.e); F = W.filter(function (w) { return w.e.one.k === 'fa'; })[0].e.pts.map(function (q) { return q[0]; });
      S[k] = /^l:/.test(k) || (d < 0 ? c[2] < Math.min.apply(null, F) : c[0] > Math.max.apply(null, F)) ? 1 : 0;
      if (W.some(function (w) { var q = w.e.one.k, m; if (w.c !== 'symbols' || !/^([elgpamdxk]:|spd:|util$|caja$|gut$)/.test(q) || q === k || q.slice(2) === k.slice(2) && /^[el]/.test(q)) return false; m = cajaDe(w.e); return m[0] < c[2] && m[2] > c[0] && m[1] < c[3] && m[3] > c[1]; })) S[k] = 0;
    }); return S;
  }
  function escritas(v) {      // qué letras cambió él
    var a = v.e.one.a, L = letrasMias(v), S = {}; if (v.c === 'areas' && !v.e.le && !Object.keys(a).length) return []; Object.keys(a).concat(Object.keys(L)).forEach(function (q) { if (q !== 's' && String(a[q] == null ? '' : a[q]) !== String(L[q] == null ? '' : L[q])) S[q] = 1; }); return Object.keys(S);
  }
  function junta(V, R, o) {
    var z = o.esc || 1, D = corrido(V), b = [r1((o.b[0] + D[0]) * 10) / 10, r1((o.b[1] + D[1]) * 10) / 10], N = {}, hay = {}, out = { b: b, saca: [], mete: [], movidas: 0, escritas: 0, borradas: 0, vueltos: 0, sueltas: [], idas: [], dudas: [] }, T = [], suyos = [], letreros = [], W = [];
    R.P.forEach(function (p) { N[p.k] = p; }); out.kk = R.P.map(function (p) { return p.k; }); out.f = R.f;
    /* lo que él borró no vuelve, ni a medias: con un equipo quitado del dibujo, tampoco su número, ni su feeder, ni su desconectivo si lo contesta después. `muerto`: los tubos que no van */
    var ant = {}, tub = {}, era = {}, muerto = {}, revive = {}; (o.kk || []).forEach(function (k) { ant[k] = 1; if (/^t:/.test(k)) era[idTubo(k)] = 1; }); V.forEach(function (v) { hay[v.e.one.k] = 1; if (v.c === 'areas' && /^t:/.test(v.e.one.k)) tub[idTubo(v.e.one.k)] = 1; });
    function quitado(k) { return !!k && !!ant[k] && !hay[k]; }
    if (!o.todo) { Object.keys(era).forEach(function (id) { if (!tub[id]) muerto[id] = 1; }); R.P.forEach(function (p) { if (p.c === 'areas' && /^t:/.test(p.k) && !tub[idTubo(p.k)] && (quitado(p.rd.de) || quitado(p.rd.a))) muerto[idTubo(p.k)] = 1; }); }
    function sobra(k) { return !o.todo && (/^[tb]:/.test(k) ? !!muerto[idTubo(k)] : /^n:/.test(k) ? quitado(k.slice(2)) || sobra(k.slice(2)) : /^spd:/.test(k) ? quitado(k.slice(4)) : /^[lxagdk]:/.test(k) && (quitado('e:' + k.slice(2)) || quitado('p:' + k.slice(2)))); }
    /* un corte, o un edificio aparte, que se fue con lo último que tenía, y que hoy lleva otra cosa: vuelve, con lo suyo */
    R.P.forEach(function (p) {
      var d = p.rd && p.rd.d; if (!Array.isArray(d) || !quitado(p.k) || !d.some(function (k) { return !ant[k]; }) || d.some(function (k) { return hay[k]; })) return;
      revive[p.k] = 1; if (/^ed:b:/.test(p.k)) ['piso:b:', 'tierra:b:', 'n:tierra:b:', 'h:gec:p:'].forEach(function (q) { revive[q + p.k.slice(5)] = 1; });
    });
    var otroL = o.todo ? {} : deLado(V, R, b, z, o.gira, o.van); revive.rnotas = revive.tabla = 1; hay = {}; V.forEach(function (v) { hay[v.e.one.k] = 1; });
    V.forEach(function (v) {
      var e = v.e, k = e.one.k, a0 = e.one.a, P = sitioDe(v), g0 = e.one.g, mv = movida(v, P, D), es = esVista(k) ? [] : escritas(v), n = N[k] && pieza(N[k], b, z).e, d = [P[0][0] - g0[0][0] - D[0], P[0][1] - g0[0][1] - D[1]], ks, fuera;
      if (n && N[k].c === v.c && mv) { if (otroL[k] === 1) d[0] = P[0][0] - n.x; else if (otroL[k] === 0) mv = false; if (v.c === 'areas' && /^t:/.test(k) && !o.todo && [n.rd.de, n.rd.a].some(function (q) { return otroL[q] != null; })) { mv = false; out.vueltos++; } }      // (lo que hoy va del otro lado de la casa)
      if (!n || N[k].c !== v.c) { fuera = es.length && v.c !== 'texts' ? { k: k, t: es.map(function (q) { return letrasMias(v)[q]; }).filter(Boolean) } : null; if (fuera) out.idas.push(fuera); if (es.length && v.c === 'texts' || v.c === 'symbols' && esEquipo(e.key) && (es.length || mv && !/^(mufa$|tierra$|util$|spd:)/.test(k))) { out.sueltas.push(v.c === 'texts' ? '\u00ab' + String(e.text).split('\n')[0] + '\u00bb' : (e.le || {}).nom || a0.nom || SYMNOM[e.key] || k); delete e.one; if (e.rd) { delete e.rd.de; delete e.rd.a; } if (fuera) fuera.sue = 1; } else out.saca.push(e); return; }
      out.escritas += es.length; if (mv && !o.todo) out.movidas++;
      if (v.c === 'symbols') {
        e.key = n.key; e.rd = n.rd; e.x = n.x; e.y = n.y; if (Math.abs((e.scale || 1) - z) > 0.001 || mv && !o.todo) { if (/^rd_(bur|tabla|tit|notas|rnotas)$/.test(e.key)) { if (mv && !o.todo) letreros.push([v, d]); } else { if (mv && !o.todo) { e.x = r1(n.x + d[0]); e.y = r1(n.y + d[1]); } T.push({ e: e, dx: e.x - n.x, dy: e.y - n.y, k: (e.scale || 1) / z }); } }
      } else if (v.c === 'texts') { if (Math.abs((e.size || 9) - (a0.s || 0)) < 0.02) e.size = n.size; e.x = n.x; e.y = n.y; if (mv && !o.todo) letreros.push([v, d]); }
      else {
        fuera = mv && !o.todo; e.rd = n.rd; if (fuera && n.rd.t === 'ed') { e.pts = P.length === g0.length && P.every(function (q, i) { return Math.abs(q[0] - g0[i][0] - D[0] - d[0]) < 0.3 && Math.abs(q[1] - g0[i][1] - D[1] - d[1]) < 0.3; }) ? n.pts.map(function (q) { return [q[0] + d[0], q[1] + d[1]]; }) : P; }
        else { if (fuera && n.rd.t === 'tubo') suyos.push([v, sinDobles(P), P.length === g0.length ? P.map(function (q, i) { return [q[0] - g0[i][0] - D[0], q[1] - g0[i][1] - D[1]]; }) : null, g0]); e.pts = n.pts; }
      }
      // las letras, una por una
      ks = {}; Object.keys(a0).concat(Object.keys(n.one.a), v.c === 'texts' ? [] : Object.keys(e.le || {})).forEach(function (q) { ks[q] = 1; }); delete ks.s; if (v.c !== 'texts') e.le = mez(e.le || {}, {});
      Object.keys(ks).forEach(function (q) {
        var dice = String(n.one.a[q] == null ? '' : n.one.a[q]), era = String(a0[q] == null ? '' : a0[q]), suyo = v.c === 'texts' ? String(e.text) : String(e.le[q] == null ? '' : e.le[q]);
        if (suyo !== era && !(esVista(k) && q !== 'tit')) { if (dice !== era && dice !== suyo) out.dudas.push({ k: k, q: q, suyo: suyo, dice: dice }); return; }
        if (v.c === 'texts') e.text = dice; else if (dice) e.le[q] = dice; else delete e.le[q];
      });
      if (v.c === 'areas' && !Object.keys(e.le).length) delete e.le;
      e.one = n.one; W.push(v);
    });
    R.P.forEach(function (p) {
      if (hay[p.k]) return; if (!o.todo && ant[p.k] && !revive[p.k]) { out.borradas++; return; } if (sobra(p.k)) return; var q = pieza(p, b, z); q.e = JSON.parse(JSON.stringify(q.e)); out.mete.push(q); W.push(q);
    });
    // y ahora lo que él movió: los tubos siguen a sus equipos desde el sitio nuevo, y el que él corrió conserva su tramo
    sigue(W, T); suyos.forEach(function (s) {
      var v = s[0], e = v.e, rd = e.rd, P = e.pts, H = s[1], f = U * (rd.k || 1), S = sinDobles(P), Q, q, gy, I = {};
      if (o.otro) {      // se acomodó de nuevo: su tramo, corrido lo mismo que antes; y si ese tubo ya no va por ahí, se queda como sale hoy
        var T9; if (!s[2] || P.length !== s[3].length || P.some(function (q, i) { return i && rumbo(P[i - 1], q) !== rumbo(s[3][i - 1], s[3][i]); })) { out.vueltos++; return; } H = sinDobles(P.map(function (q, i) { return i && i < P.length - 1 ? [r1(q[0] + s[2][i][0]), r1(q[1] + s[2][i][1])] : q; }));
        T9 = menos(alrededor(W), [e.one.k, rd.de, rd.a]); gy = anchoTubo(rd, f);      // ni si ahora caería encima de otro tubo o de un equipo
        if (H.some(function (q, i) { if (!i) return false; var a = H[i - 1], v = rumbo(a, q), z = v ? a[0] : a[1], lo = Math.min(a[v], q[v]), hi = Math.max(a[v], q[v]); return T9.eq.some(function (c) { return pisaCaja(a, q, c, -gy / 2); }) || T9.tu.some(function (t) { return t.v === v && Math.abs(z - t.x) < (gy + t.w) / 2 + 0.6 * f && Math.min(hi, t.b) - Math.max(lo, t.a) > 3 * f; }); })) { out.vueltos++; return; }
      }
      if (H.length < 3 || H.some(function (q, i) { return i && rumbo(H[i - 1], q) === 2; })) { if (H.length > 2) { H = copia(H); H[0] = S[0]; H[H.length - 1] = S[S.length - 1]; e.pts = redondea(H); if (rd.v) e.rd = mez(rd, { v: [] }); } return; }
      W.forEach(function (w) { I[w.e.one.k] = w; }); if (rd.v || rd.z) { Q = estira(H, S[0], S[S.length - 1]); if (rd.v) { gy = enElSuelo(W, P[rd.v.length && rd.v[0] ? P.length - 2 : 1][1]); if (gy == null) gy = P[1][1]; q = conSuelo(sinDobles(Q), gy, f); e.rd = mez(rd, { v: q.v }); Q = q.P; } else Q = P; }
      else Q = camino(H, S[0], S[S.length - 1], { f: f, w: anchoTubo(rd, f), ca: !rd.l0 && I[rd.de] ? cajaDe(I[rd.de].e) : null, cb: !rd.l1 && I[rd.a] ? cajaDe(I[rd.a].e) : null, E: menos(alrededor(W), [e.one.k, rd.de, rd.a]), fija: 1, gy: null, La: rd.l0 ? [{ p: S[0], d: dirDe(S), co: 0 }] : null });
      e.pts = redondea(Q); lleva2(W, e.one.k, S, sinDobles(e.pts), alrededor(W), [0, 0]);
    });
    letreros.forEach(function (l) { var e = l[0].e; e.x = r1(e.x + l[1][0]); e.y = r1(e.y + l[1][1]); if (e.rd && e.rd.l) e.rd = mez(e.rd, { l: [r1(e.rd.l[0] - l[1][0] / U / z), r1(e.rd.l[1] - l[1][1] / U / z)] }); });
    suelo(W, R.P.filter(function (p) { return /^ed:b:/.test(p.k) && !W.some(function (v) { return v.e.one.k === p.k; }); }).map(function (p) { return pieza(p, b, z).e.pts; }));
    sinZapata(W);
    // y las vistas, de lo que quedó
    var vi = RN().vistas(W, { f: R.f, alto: b[1] + R.util[1] * U * z }); out.corridos = vi.corridos; out.pasa = vi.pasa; out.mete = out.mete.filter(function (q) { return vi.saca.indexOf(q.e) < 0; }); vi.saca.forEach(function (e) { if (W.some(function (v) { return v.e === e && out.mete.indexOf(v) < 0; })) out.saca.push(e); });
    return out;
  }
  var SYMNOM = { rd_mufa: 'la mufa', rd_tierra: 'la tierra', rd_util: 'la compa\u00f1\u00eda' };

  /* ================================================================== que nada se pise: [{ t: qué pisa a qué, q: de quiénes es }]. antes: todavía sin ponerlo en el papel */
  function choques(R, antes) {
    var X = [], O = R.O, i, j, a, b, T = R.T, TU = R.TU, W = R.w, H = antes ? 0 : R.yp != null ? R.yp : R.h - R.A.H, m;
    function no(t, p, q) { X.push({ t: t, q: [p, q] }); }
    function nom(o) { return o.t + ':' + (o.q && (o.q.id || o.q) || ''); }
    for (i = 0; i < O.length; i++) for (j = i + 1; j < O.length; j++) {
      a = O[i]; b = O[j]; if (a.q && a.q === b.q) continue; var par = [a.t === 'pad' ? 'eq' : a.t, b.t === 'pad' ? 'eq' : b.t].sort().join('+'), q, t; m = 0; if (par === 'bur+losa') continue;
      if (!/txt|bur/.test(par) && /losa|muro|corte|gec|var|mufa|cable/.test(par) && par !== 'eq+losa' && par !== 'eq+muro' && par !== 'corte+eq' && !(par === 'tubo+var' && ((a.t === 'var' ? a : b).b[3] > 12 || (a.t === 'var' ? a : b).b[4] === 'sig'))) continue;      // (tubo+var: una varilla o el signo de tierra, no su abrazadera ni la marca de corte)
      if (par === 'eq+losa' || par === 'eq+muro' || par === 'corte+eq') m = -1.2;
      else if (/^(rack|tubo)\+(rack|tubo)$/.test(par)) continue;
      else if (par === 'eq+tubo' || par === 'eq+rack') { t = /tubo|rack/.test(a.t) ? a : b; q = t === a ? b : a; if (t.t === 'rack') { if (t.q.id === 'rack:' + q.q.id) m = -1.6; } else if (t.q.de === q.q || t.q.a === q.q || t.q.tras && (t.q.tras.indexOf(q.q) >= 0 || q.q && t.q.tras.indexOf(q.q.clave) >= 0)) continue; }      // (tras: por detrás de quién pasa, dicho por el dibujo)
      else if (par === 'bur+tubo') { if ((a.t === 'tubo' ? a.q.n : b.q.n) === +(a.t === 'bur' ? a.q : b.q).slice(1)) continue; }
      else if (par === 'tubo+txt' || par === 'rack+txt') m = 1.4;
      if (toca(a.b, b.b, m)) no(nom(a) + ' pisa ' + nom(b), a.q, b.q);
    }
    function S(p) { var s = [], i; for (i = 1; i < p.length; i++) s.push([p[i - 1], p[i]]); return s; }
    for (i = 0; i < TU.length; i++) for (j = i + 1; j < TU.length; j++) if (TU[i].g !== TU[j].g) S(TU[i].pts).forEach(function (s) { S(TU[j].pts).forEach(function (t) {
      var vs = esV(s[0], s[1]), vt = esV(t[0], t[1]), k = vs ? 0 : 1, o = 1 - k; if (vs !== vt) return;
      if (Math.abs(s[0][k] - t[0][k]) < (TU[i].d + TU[j].d) / 2 + 0.4 && Math.min(Math.max(s[0][o], s[1][o]), Math.max(t[0][o], t[1][o])) - Math.max(Math.min(s[0][o], s[1][o]), Math.min(t[0][o], t[1][o])) > 0.5) no('tubo ' + TU[i].id + ' va encima de ' + TU[j].id, TU[i].q, TU[j].q);
    }); });
    TU.forEach(function (q) { S(q.pts).forEach(function (s) { if (Math.abs(s[0][0] - s[1][0]) > 0.02 && Math.abs(s[0][1] - s[1][1]) > 0.02) no('tubo ' + q.id + ' no va a 90', q.q); }); });
    /* ningún número a menos de 1/4" de un cruce */
    O.forEach(function (o) { if (o.t !== 'bur') return; var c = [o.b[0] + o.b[2] / 2, o.b[1] + o.b[3] / 2]; R.X.forEach(function (x) { if (Math.abs(x[0] + (antes ? 0 : R.dx) - c[0]) < CUARTO && Math.abs(x[1] + (antes ? 0 : R.dy) - c[1]) < CUARTO) no('burbuja ' + o.q + ' pegada a un cruce', o.q); }); });
    if (!antes) O.forEach(function (o) { if (/losa|muro|corte/.test(o.t)) return; if (o.b[0] < -0.8 || o.b[1] < -0.8 || o.b[0] + o.b[2] > (R.A.t === 'derecha' ? R.A.W : W) + 0.8 || o.b[1] + o.b[3] > H + 0.8) no(nom(o) + ' se sale del papel', o.q); });
    if (!antes) R.fal.forEach(function (t) { no('sin sitio: ' + t); });
    T.orden.forEach(function (q) { if (!q.trz) no('sin tubo: ' + q.id, q); });
    if (R.casa) O.forEach(function (o) { var y = antes ? 0 : R.dy; if (o.t === 'txt' && o.b[1] < y - 0.5 && o.b[1] + o.b[3] > y + 1) no(nom(o) + ' pisa el suelo', o.q); });
    return X;
  }

  /* el dibujo entero, como lo pinta la app, para las pruebas: con el mismo camino (pieza, svgSym y svgLinea). En unidades del dibujo a 1/4" */
  function svg(R) {
    var A = [], S = '', T = '', X; R.P.forEach(function (p) { var e = pieza(p, [0, 0], 1).e; if (p.c === 'areas') { e.id = p.k; A.push(e); } else if (p.c === 'symbols') S += '<g transform="translate(' + e.x + ' ' + e.y + ')">' + svgSym(e.key, e.rd, e.le) + '</g>'; else T += '<text x="' + e.x + '" y="' + e.y + '" font-size="' + e.size + '"' + (e.bold ? ' font-weight="700"' : '') + (e.align === 'center' ? ' text-anchor="middle"' : e.align === 'right' ? ' text-anchor="end"' : '') + '>' + e.text.split('\n').map(function (t, i) { return '<tspan x="' + e.x + '"' + (i ? ' dy="' + red(e.size * 1.25) + '"' : '') + '>' + esc(t) + '</tspan>'; }).join('') + '</text>'; });
    X = cruces(A); return A.map(function (a) { return svgLinea(a, 1, X); }).join('') + S + '<g font-family="Arial, Helvetica, sans-serif" fill="' + TINTA + '">' + T + '</g>';
  }

  // lo que usan js/riser-notas.js y js/riser-casa.js, que van después
  raiz.RISER_ = { V: V, U: U, RE_MAT: RE_MAT, AZOTEA: AZOTEA, CUARTO: CUARTO, COLS: COLS, ancho: ancho, corta: corta, suelto: suelto, letrero: letrero, arte: arte, agranda: agranda, mez: mez, holgado: holgado, suma: suma, red: red, r1: r1, toca: toca, esV: esV, largoDe: largoDe, segCajas: segCajas, segs2: segs2, rec: rec, cajas: cajas, cabezaMufa: cabezaMufa, cableTierra: cableTierra, hiloSigno: hiloSigno,
    edificio: edificio, cableDe: cableDe, recetaDe: recetaDe, nombreDe: nombreDe, filaDe: filaDe, dato: dato, grupos: renglones, cajaSym: cajaSym, letrasSym: letrasSym, cajaDe: cajaDe, movida: movida, rayas: rayas };
  raiz.RISER = { seVan: seVan, suelo: suelo, sinZapata: sinZapata, rayas: rayas, esCasa: esCasa, vistas: function (V, o) { return RN().vistas(V, o); }, niples: function (V) { RN().niples(V); }, muda: muda, mudaK: mudaK, idTubo: idTubo, largo: cuantas, casa: function (M) { return arbol(M).casa ? 1 : 0; }, ladoCasa: function (V, k, puesto) { return ladoCasa(V, k, puesto ? deFabrica : sitioDe); }, lados: function (M, g) { var T = arbol(M, g ? nivel(g) : PARED); return T.casa ? raiz.RISER_CASA.lados(T, !g || nivel(g) > 0) : {}; }, raros: function (M) { return arbol(M).raros; }, tubosEx: function (M) { var R = {}; arbol(M).E.forEach(function (q) { if (q.ex) R['t:' + q.id] = 1; }); return R; }, afuera: function (M) { return hayAfuera(arbol(M)); }, TOPE: TOPE, CAMPOS: CAMPOS, COLS: COLS, arbol: arbol, busca: busca, congela: congela, arma: arma, piezas: piezas, pieza: pieza, letras: letras, huecos: function (M) { return huecosDe(arbol(M)); }, faltan: function (M) { return faltanDe(arbol(M)); }, cambios: cambios, sigue: sigue, corre: corre, tramos: tramosDe, junta: junta, corrido: corrido, movida: movida, escritas: escritas, alTubo: function (V, k, P, Q) { lleva2(V, k, sinDobles(P), sinDobles(Q), alrededor(V), corrido(V)); }, caja: cajaDe, tapas: tapas, saneaG: saneaG, fila: filaEn, cajaFila: cajaFila, svgSym: svgSym, cajaSym: cajaSym, letrasSym: letrasSym, svgLinea: svgLinea, tocaLinea: tocaLinea, cruces: cruces, sanea: sanea, choques: choques, svg: svg, tubos: tubos };
  if (typeof module !== 'undefined' && module.exports) { module.exports = raiz.RISER; require('./riser-notas.js'); require('./riser-casa.js'); }
})(typeof window !== 'undefined' ? window : globalThis);

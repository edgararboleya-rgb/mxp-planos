/* MXP Planos — NEC para el takeoff: llenado de tubo y ajuste por conductores.

   Lo que Edgar pidió (15/09): «que me permita escoger qué cable y qué tubería
   voy a coger, y que si pongo cable 12 me deje seleccionar 3/4 o media, pero
   siempre por el código de la cantidad de cables y del llenado; y que si
   selecciono cable 6 ya no me deje media porque no cabe. Máximo 6 hot sin
   contar el ground, para cumplir con el 80 %.»

   Dos reglas distintas del NEC, y las dos van aquí:

   1) LLENADO — Capítulo 9, Tabla 1: con 3 o más conductores el tubo se
      llena al 40 % de su área interior; con 2, al 31 %; con 1, al 53 %.
      Las áreas del tubo son la Tabla 4 y las del conductor la Tabla 5
      (THHN/THWN). Nota 7 del capítulo: si al dividir sale decimal ≥ 0,8 se
      redondea hacia arriba (por eso 1" EMT admite 26 #12 y no 25).

   2) AJUSTE POR AGRUPAMIENTO — 310.15(C)(1): con más de 3 conductores que
      llevan corriente en el mismo tubo, la ampacidad se ajusta: 4–6 → 80 %,
      7–9 → 70 %, 10–20 → 50 %. Ese «80 %» es el de Edgar: con hasta 6
      portadores se queda en el primer escalón; el séptimo baja a 70 % y ya
      hay que subir de calibre. La tierra NO cuenta (310.15(E)(3)); el neutro
      compartido de un circuito multihilo 120/240 tampoco (310.15(E)(1)).

   Comprobado contra el Anexo C del NEC en tools/prueba-nec.js: 1/2" EMT
   admite 9 #12 THHN, 3/4" 16, 1" 26. Si alguien cambia una tabla y eso deja
   de dar, la prueba lo dice.

   Esto ayuda a contar; no sustituye al inspector ni al ingeniero. */
(function (raiz) {
  'use strict';

  /* Tabla 5 — área aproximada del conductor con aislamiento, in². COBRE, tal
     como lo compra Edgar. (22/09) TODO ES THHN/THWN-2, también los MCM: lo
     confirmó él con la página de su proveedor, donde del #14 al 1000 MCM todo
     sale como «THHN/THWN-2 Copper Building Wire». Hasta hoy los MCM usaban las
     áreas del THW porque su catálogo los llama así («# 250 MCM THW CU.»), y el
     THW es MÁS GORDO: 250 MCM THW 0,4877 contra THHN 0,3970, un 23 % más. Con
     eso el tubo salía un tamaño de más en la mitad de los feeders —medido:
     250 MCM 3F+G 2-1/2" con THW y 2" con THHN; 500 MCM 3" y 2-1/2"— y eso es
     tubo y fittings comprados de más. El NOMBRE del catálogo sigue diciendo THW
     y no se toca desde aquí: cambiarlo dejaría sin casar los estimados viejos.
     Áreas del THW, por si alguna vez hace falta: 250 0,4877 · 300 0,5581 ·
     350 0,6291 · 400 0,6969 · 500 0,8316 · 600 0,9729. */
  var CONDUCTOR = {
    '#14': 0.0097, '#12': 0.0133, '#10': 0.0211, '#8': 0.0366, '#6': 0.0507,
    '#4': 0.0824, '#3': 0.0973, '#2': 0.1158, '#1': 0.1562,
    '1/0': 0.1855, '2/0': 0.2223, '3/0': 0.2679, '4/0': 0.3237,
    '250': 0.3970, '300': 0.4608, '350': 0.5242, '400': 0.5863, '500': 0.7073, '600': 0.8676
  };
  // en orden de calibre (Object.keys pondría los MCM delante por ser números)
  var CALIBRES = ['#14', '#12', '#10', '#8', '#6', '#4', '#3', '#2', '#1', '1/0', '2/0', '3/0', '4/0', '250', '300', '350', '400', '500', '600'];
  /* Tabla 5A — ALUMINIO COMPACTO XHHW, in² (lo que Edgar compra para feeders
     grandes: «# 1/0 XHHW STRANDED ALUMINUM COMPACT»). Solo del 1/0 al 600. */
  var CONDUCTOR_AL = {
    '1/0': 0.1590, '2/0': 0.1885, '3/0': 0.2290, '4/0': 0.2780,
    '250': 0.3525, '300': 0.4071, '350': 0.4656, '400': 0.5216, '500': 0.6151, '600': 0.7620
  };
  var CALIBRES_AL = ['1/0', '2/0', '3/0', '4/0', '250', '300', '350', '400', '500', '600'];
  function areaConductor(calibre, mat) { return (mat === 'AL' ? CONDUCTOR_AL : CONDUCTOR)[calibre]; }

  /* Tabla 4 — área interior TOTAL del tubo, in². Por tipo y tamaño. */
  /* Los tipos y tamaños son LOS QUE EDGAR COMPRA (su catálogo, 15/09): EMT
     ½–4, PVC Sch 40 ½–6, PVC Sch 80 ½–5, GRS ½–6, ENT ½–1½, flex metálico
     ⅜–3. El IMC lo pidió igual «con las mismas medidas», ½–4. */
  var TUBO = {
    EMT:   { '1/2"': 0.304, '3/4"': 0.533, '1"': 0.864, '1-1/4"': 1.496, '1-1/2"': 2.036, '2"': 3.356, '2-1/2"': 5.858, '3"': 8.846, '3-1/2"': 11.545, '4"': 14.753 },
    PVC40: { '1/2"': 0.285, '3/4"': 0.508, '1"': 0.832, '1-1/4"': 1.453, '1-1/2"': 1.986, '2"': 3.291, '2-1/2"': 4.695, '3"': 7.268, '3-1/2"': 9.737, '4"': 12.554, '5"': 19.761, '6"': 28.567 },
    PVC80: { '1/2"': 0.217, '3/4"': 0.409, '1"': 0.688, '1-1/4"': 1.237, '1-1/2"': 1.711, '2"': 2.874, '2-1/2"': 4.119, '3"': 6.442, '3-1/2"': 8.688, '4"': 11.258, '5"': 17.855 },
    GRS:   { '1/2"': 0.314, '3/4"': 0.549, '1"': 0.887, '1-1/4"': 1.526, '1-1/2"': 2.071, '2"': 3.408, '2-1/2"': 4.866, '3"': 7.499, '3-1/2"': 10.010, '4"': 12.882, '5"': 20.212, '6"': 29.158 },
    IMC:   { '1/2"': 0.342, '3/4"': 0.586, '1"': 0.959, '1-1/4"': 1.647, '1-1/2"': 2.225, '2"': 3.630, '2-1/2"': 5.135, '3"': 7.922, '3-1/2"': 10.584, '4"': 13.631 },
    ENT:   { '1/2"': 0.285, '3/4"': 0.508, '1"': 0.832, '1-1/4"': 1.453, '1-1/2"': 1.986 },
    FMC:   { '3/8"': 0.116, '1/2"': 0.317, '3/4"': 0.533, '1"': 0.817, '1-1/4"': 1.277, '1-1/2"': 1.858, '2"': 3.269, '2-1/2"': 4.909, '3"': 7.069 },
    /* (23/09) Liquidtight metálico, Artículo 350 de la Tabla 4. Edgar lo compra
       de ⅜ a 3½; el 4" está en la tabla por si una corrida grande lo pide (no
       está en su catálogo: sale avisado). Verificado: 16,1 mm de diámetro
       interior → 0,314 in² en ½". */
    LFMC:  { '3/8"': 0.192, '1/2"': 0.314, '3/4"': 0.541, '1"': 0.873, '1-1/4"': 1.528, '1-1/2"': 1.981, '2"': 3.246, '2-1/2"': 4.881, '3"': 7.475, '3-1/2"': 9.731, '4"': 12.692 }
  };
  var TUBO_NOM = { EMT: 'EMT', PVC40: 'PVC Sch 40', PVC80: 'PVC Sch 80', GRS: 'GRS (rígido)', IMC: 'IMC', ENT: 'ENT (Smurf tube)', FMC: 'Flex metal conduit', LFMC: 'Liquidtight (LFMC)' };
  var TAMANOS = ['3/8"', '1/2"', '3/4"', '1"', '1-1/4"', '1-1/2"', '2"', '2-1/2"', '3"', '3-1/2"', '4"', '5"', '6"'];

  /* Tabla 1: qué parte del tubo se puede llenar según cuántos conductores. */
  function pctPermitido(n) { return n <= 0 ? 0 : n === 1 ? 0.53 : n === 2 ? 0.31 : 0.40; }

  function areaDe(calibre, n, mat) { var a = areaConductor(calibre, mat); return a ? a * n : NaN; }

  /* 250.122 — la tierra (EGC) según el breaker que protege el circuito, en
     COBRE. Edgar (15/09): «el ground va seleccionado aparte, con la medida
     que queramos: con cable 6 quizás necesitamos ground 8, no 6». Esto da la
     del código como punto de partida; él la cambia si quiere. */
  var TIERRA_250_122 = [[15, '#14'], [20, '#12'], [60, '#10'], [100, '#8'], [200, '#6'], [300, '#4'], [400, '#3'], [500, '#2'], [600, '#1'], [800, '1/0'], [1000, '2/0'], [1200, '3/0'], [1600, '4/0'], [2000, '250']];
  function tierraPorAmps(amps) {
    var a = Number(amps) || 0;
    for (var i = 0; i < TIERRA_250_122.length; i++) if (a <= TIERRA_250_122[i][0]) return TIERRA_250_122[i][1];
    return TIERRA_250_122[TIERRA_250_122.length - 1][1];
  }
  /* Para un feeder no se sabe el breaker desde el plano: se toma la ampacidad
     a 75 °C del conductor de fase (Tabla 310.16) como si el breaker fuera ese,
     y de ahí 250.122. Cobre THHN/THW y aluminio XHHW compacto. */
  var AMP_75_CU = { '#14': 20, '#12': 25, '#10': 35, '#8': 50, '#6': 65, '#4': 85, '#3': 100, '#2': 115, '#1': 130, '1/0': 150, '2/0': 175, '3/0': 200, '4/0': 230, '250': 255, '300': 285, '350': 310, '400': 335, '500': 380, '600': 420 };
  var AMP_75_AL = { '1/0': 120, '2/0': 135, '3/0': 155, '4/0': 180, '250': 205, '300': 230, '350': 250, '400': 270, '500': 310, '600': 340 };
  function ampacidad(calibre, mat) { return (mat === 'AL' ? AMP_75_AL : AMP_75_CU)[calibre] || 0; }
  function tierraPorFase(calibre, mat) { return tierraPorAmps(ampacidad(calibre, mat)); }
  /* (N40, 27/12/2026) ¿QUÉ BREAKER AGUANTA UN HILO? Solo para avisar en la ventana del one-line: no dimensiona nada ni entra en el conteo.
     Tabla 310.16 a 75 °C (la de arriba, y los calibres que allí no están) · 240.4(B): vale el tamaño normal que sigue, si no pasa
     de 800 A · 240.4(D): el 14, el 12 y el 10 de cobre llevan su tope. Sin ajuste por agrupamiento, ni por temperatura, ni lo que deja la 310.12 en una casa.
     → { amp: lo que lleva el hilo con sus juegos, tope: el breaker más grande que le vale }, o null si el calibre no está */
  var AMP_75_MAS = { CU: { '700': 460, '750': 475 }, AL: { '#8': 40, '#6': 50, '#4': 65, '#3': 75, '#2': 90, '#1': 100, '700': 375, '750': 385 } };
  var TOPE_CHICO = { '#14': 15, '#12': 20, '#10': 30 };
  var BREAKERS = [15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200, 225, 250, 300, 350, 400, 450, 500, 600, 700, 800];      // 240.6(A), hasta donde hace falta
  function aguanta(calibre, mat, juegos) {
    var al = mat === 'AL', a = (ampacidad(calibre, mat) || AMP_75_MAS[al ? 'AL' : 'CU'][calibre] || 0) * Math.max(1, Math.round(Number(juegos)) || 1), i;
    if (!a) return null;
    if (!al && TOPE_CHICO[calibre]) return { amp: a, tope: Math.min(a, TOPE_CHICO[calibre]) };
    for (i = 0; i < BREAKERS.length; i++) if (BREAKERS[i] >= a) return { amp: a, tope: BREAKERS[i] };
    return { amp: a, tope: a };
  }

  /* Llenado con hilos de DISTINTO calibre (fases de un calibre, tierra de
     otro): la suma de áreas contra el % de la Tabla 1 según el total de
     hilos. `grupos` = [{calibre, n, mat}]. */
  function llenadoMixto(tipo, tam, grupos) {
    var t = TUBO[tipo], area = t && t[tam];
    if (!area) return null;
    var usado = 0, n = 0;
    for (var i = 0; i < grupos.length; i++) {
      var g = grupos[i]; if (!(g.n > 0)) continue;
      var a = areaConductor(g.calibre, g.mat); if (!a) return null;
      usado += a * g.n; n += g.n;
    }
    if (!(n > 0)) return null;
    var pct = pctPermitido(n), maxArea = area * pct;
    return { tipo: tipo, tam: tam, n: n, area: area, usado: usado, pctPermitido: pct, pct: usado / area, cabe: usado <= maxArea + 1e-9 };
  }
  function tamanoMinimoMixto(tipo, grupos) {
    var t = TUBO[tipo]; if (!t) return null;
    for (var i = 0; i < TAMANOS.length; i++) {
      var tam = TAMANOS[i], ll = t[tam] && llenadoMixto(tipo, tam, grupos);
      if (ll && ll.cabe) return tam;
    }
    return null;
  }
  function tamanosQueCabenMixto(tipo, grupos) {
    var t = TUBO[tipo]; if (!t) return [];
    return TAMANOS.filter(function (tam) { var ll = t[tam] && llenadoMixto(tipo, tam, grupos); return !!(ll && ll.cabe); });
  }

  /* ¿Cabe? Devuelve el detalle, no solo sí/no: Edgar quiere ver el %.
     `mat`: 'CU' (por defecto) o 'AL' (aluminio compacto XHHW). */
  function llenado(tipo, tam, calibre, n, mat) {
    var t = TUBO[tipo], area = t && t[tam];
    if (!area || !areaConductor(calibre, mat) || !(n > 0)) return null;
    var usado = areaDe(calibre, n, mat), pct = pctPermitido(n), maxArea = area * pct;
    return { tipo: tipo, tam: tam, calibre: calibre, mat: mat || 'CU', n: n, area: area, usado: usado,
             pctPermitido: pct, pct: usado / area, cabe: usado <= maxArea + 1e-9 };
  }
  /* Cuántos conductores de un calibre caben (todos iguales), con la Nota 7. */
  function maxConductores(tipo, tam, calibre, mat) {
    var t = TUBO[tipo], area = t && t[tam], c = areaConductor(calibre, mat);
    if (!area || !c) return 0;
    // la Nota 7 (decimal ≥ 0,8 redondea arriba) vale en las TRES filas de la
    // Tabla 1: 1/2" EMT con #6 da 1,86 al 31 % y el Anexo C dice 2
    function n7(q) { var n = Math.floor(q); return (q - n >= 0.8) ? n + 1 : n; }
    var n3 = n7((area * 0.40) / c);
    if (n3 >= 3) return n3;
    if (n7((area * 0.31) / c) >= 2) return 2;
    if (n7((area * 0.53) / c) >= 1) return 1;
    return 0;
  }
  /* El tamaño MÁS CHICO de ese tipo de tubo en que caben n conductores. */
  function tamanoMinimo(tipo, calibre, n, mat) {
    var t = TUBO[tipo]; if (!t) return null;
    for (var i = 0; i < TAMANOS.length; i++) {
      var tam = TAMANOS[i], ll = t[tam] && llenado(tipo, tam, calibre, n, mat);
      if (ll && ll.cabe) return tam;
    }
    return null;
  }
  /* Los tamaños que valen para ese calibre y esa cantidad (del mínimo para arriba). */
  function tamanosQueCaben(tipo, calibre, n, mat) {
    var t = TUBO[tipo]; if (!t) return [];
    return TAMANOS.filter(function (tam) { var ll = t[tam] && llenado(tipo, tam, calibre, n, mat); return !!(ll && ll.cabe); });
  }

  /* 310.15(C)(1): el ajuste por más de 3 portadores. Devuelve el factor. */
  function ajuste(portadores) {
    if (portadores <= 3) return 1;
    if (portadores <= 6) return 0.8;
    if (portadores <= 9) return 0.7;
    if (portadores <= 20) return 0.5;
    if (portadores <= 30) return 0.45;
    if (portadores <= 40) return 0.40;
    return 0.35;
  }
  var MAX_PORTADORES = 6;   // el tope de Edgar: no bajar del 80 %

  /* Cuántos hilos van en el tubo según cómo se arme el homerun.
       ckts  → cuántos circuitos comparten el tubo
       polos → 1 (120 V), 2 (240 V), 3 (3Ø)
       neutro→ 'propio' (uno por circuito), 'compartido' (multihilo: uno cada
               dos fases opuestas), 'ninguno' (240 V puro)
       tierra→ true/false: UNA por tubo, como manda 250.122 (una tierra sirve
               a todos los circuitos del mismo tubo)
     Devuelve hots, neutros, tierras, el total y los que LLEVAN corriente
     (para el ajuste): la tierra nunca; el neutro compartido de un multihilo
     120/240 tampoco (310.15(E)(1)); los demás neutros sí. */
  function hilos(ckts, polos, neutro, tierra) {
    var c = Math.max(1, Math.round(Number(ckts) || 1)), p = Math.max(1, Math.min(3, Math.round(Number(polos) || 1)));
    var hot = c * p, neu = 0, neuPortador = 0;
    if (neutro === 'ninguno') neu = 0;
    else if (neutro === 'compartido' && p === 1) { neu = Math.ceil(c / 2); neuPortador = c % 2; }   // el impar se queda con neutro propio
    else if (neutro === 'compartido' && p === 3) { neu = c; neuPortador = c; }   // 3Ø 4 hilos con cargas no lineales: cuenta (310.15(E)(3))
    else { neu = c; neuPortador = c; }
    var gnd = tierra === false ? 0 : 1;
    var portadores = hot + neuPortador;
    return { hot: hot, neu: neu, gnd: gnd, total: hot + neu + gnd, portadores: portadores,
             ajuste: ajuste(portadores), pasa: portadores <= MAX_PORTADORES };
  }
  /* Cuántos circuitos caben en un tubo sin pasar de 6 portadores. */
  function maxCkts(polos, neutro) {
    for (var c = 12; c >= 1; c--) if (hilos(c, polos, neutro, true).portadores <= MAX_PORTADORES) return c;
    return 1;
  }

  /* Los nombres con que esto llega al estimador. El tubo por su item del
     catálogo (con el nombre que Supabase tiene); el hilo por el alias
     '#12 THHN CU', que el estimador convierte de FT a MLF. */
  /* El PVC Sch 40 de Edgar tiene un nombre distinto casi por tamaño («CONDUIT
     SCH», «CONDUIT. SCH», «CONDUIT.SCH», «CONDUIT .SCH», y el 2-1/2 con
     espacio). No se le corrige el catálogo desde aquí: se le habla con el
     nombre exacto que tiene cada uno. La prueba comprueba los doce. */
  var PVC40_NOM = {
    '1/2"': '1/2" PVC CONDUIT SCH 40', '3/4"': '3/4" PVC CONDUIT. SCH 40', '1"': '1" PVC CONDUIT. SCH 40',
    '1-1/4"': '1-1/4" PVC CONDUIT. SCH 40', '1-1/2"': '1-1/2" PVC CONDUIT. SCH 40', '2"': '2" PVC CONDUIT.SCH 40',
    '2-1/2"': '2 1/2" PVC CONDUIT. SCH 40', '3"': '3" PVC CONDUIT. SCH 40', '3-1/2"': '3-1/2" PVC CONDUIT. SCH 40',
    '4"': '4" PVC CONDUIT. SCH 40', '5"': '5" PVC CONDUIT .SCH 40', '6"': '6" PVC CONDUIT .SCH 40'
  };
  var ITEM_TUBO = {
    EMT:   function (tam) { return tam + ' EMT CONDUIT'; },
    PVC40: function (tam) { return PVC40_NOM[tam] || (tam + ' PVC CONDUIT. SCH 40'); },
    PVC80: function (tam) { return tam + ' PVC CONDUIT.SCH 80'; },
    GRS:   function (tam) { return tam.replace('-', ' ') + ' GRS CONDUIT'; },
    IMC:   function (tam) { return tam + ' IMC CONDUIT'; },                       // Edgar no lo tiene en el catálogo: llega por nombre
    ENT:   function (tam) { return tam.replace('-', ' ') + ' ENT CONDUIT'; },     // '1 1/4" ENT CONDUIT', con espacio
    FMC:   function (tam) { return tam.replace('-', ' ') + ' FLEX. METAL CONDUIT'; },
    LFMC:  function (tam) { return tam.replace('-', ' ') + ' LIQUIDTIGHT CONDUIT'; }   // '1 1/4" LIQUIDTIGHT CONDUIT'
  };
  /* Los conectores de liquidtight con el nombre de su catálogo: recto y de 90°. */
  function itemConectorLT(tam, angulo) { return tam.replace('-', ' ') + (angulo ? ' LT. ANGLE CONNECTOR' : ' LT. STRAIGHT CONNECT.'); }
  function itemTubo(tipo, tam) { var f = ITEM_TUBO[tipo]; return f ? f(tam) : (tam + ' ' + tipo + ' CONDUIT'); }
  /* El hilo con el NOMBRE EXACTO de su catálogo (15/09), para que case por
     nombre sin depender de un alias:
       '#14'        → '# 14 THHN SOLID CU.'        (el 14 lo compra sólido)
       '#12'…'#1'   → '# 12 THHN STRANDED CU.'
       '1/0'…'4/0'  → '# 1/0 THHN STRANDED CU.'
       '250'…'600'  → '# 250 MCM THW CU.'
       aluminio     → '# 1/0 XHHW STRANDED ALUMINUM COMPACT' / '# 250 MCM XHHW STRANDED ALUMINUM COMPACT'
     El catálogo los tiene en MLF (miles de pies): el que reciba pies tiene
     que dividir por 1000 — ver factorUnidad. */
  function itemHilo(calibre, mat) {
    var num = String(calibre).replace(/^#\s*/, '');
    var mcm = !/^\d{1,2}$/.test(num) && !/\/0$/.test(num);
    if (mat === 'AL') return '# ' + num + (mcm ? ' MCM' : '') + ' XHHW STRANDED ALUMINUM COMPACT';
    if (mcm) return '# ' + num + ' MCM THW CU.';
    return '# ' + num + (num === '14' ? ' THHN SOLID CU.' : ' THHN STRANDED CU.');
  }
  /* Cuando lo medido viene en pies y el catálogo vende por mil pies (MLF),
     la cantidad se divide por 1000. Al revés, por mil. Si no, tal cual. */
  function factorUnidad(unidadMedida, unidadCatalogo) {
    var u = String(unidadMedida || '').trim().toUpperCase(), c = String(unidadCatalogo || '').trim().toUpperCase();
    if (c === 'MLF' && (u === 'FT' || u === 'LF' || u === 'PIES')) return 0.001;
    if ((c === 'FT' || c === 'LF') && u === 'MLF') return 1000;
    return 1;
  }
  /* El factor de una fila que entra por ALIAS (auditoría 16/09): si el alias
     trae el suyo (0,001, 2…) ese manda tal cual; si trae 1 —«no dice nada»,
     como los 311 de hoy— se aplica la conversión de unidad. Así 500 ft de
     14/4 FPL contra su fila MLF se dividen, y un alias que ya dividía no
     divide dos veces. */
  function factorAlias(factorAl, unidadMedida, unidadCatalogo) {
    var f = Number(factorAl);
    if (isFinite(f) && f > 0 && f !== 1) return f;
    return factorUnidad(unidadMedida, unidadCatalogo);
  }

  /* ===== N30 · PANEL SCHEDULE: sistema, fases, amperes por línea, demanda y subpaneles. Puro: no mira la app. =====
     Voltajes nominales de 220.5(A). Un breaker de 1 polo es carga de línea a neutro; de 2 polos, de línea a línea;
     de 3 polos, trifásica pareja. Los amperes de cada línea se suman como fasores (todas las cargas con el mismo factor de potencia). */
  var PANEL_SIS = {
    '240-1': { vln: 120, vll: 240, ang: [0, 180], txt: '120/240V, 1\u00D8, 3W', corto: '120/240V 1\u00D8' },
    '208-1': { vln: 120, vll: 208, ang: [0, -120], txt: '120/208V, 1\u00D8, 3W', corto: '120/208V 1\u00D8' },
    '208-3': { vln: 120, vll: 208, ang: [0, -120, 120], txt: '208Y/120V, 3\u00D8, 4W', corto: '208Y/120V 3\u00D8' },
    '480-3': { vln: 277, vll: 480, ang: [0, -120, 120], txt: '480Y/277V, 3\u00D8, 4W', corto: '480Y/277V 3\u00D8' }
  };
  var PANEL_COCINA = [1, 1, 1, 0.9, 0.8, 0.7, 0.65];      // Tabla 220.56: 1, 2, 3, 4, 5 y 6 o más equipos
  function panelLegs(sis, num, polos) {
    var L = PANEL_SIS[sis].ang.length, r = Math.floor((num - 1) / 2), o = [];
    for (var i = 0; i < polos; i++) o.push((r + i) % L);
    return o;
  }
  function panelPolos(c, L) { return Math.max(1, Math.min(L, parseInt(c && c.poles, 10) || 1)); }
  /* El main se escribe de muchas maneras: «200A MCB», «200 MCB», «MCB 200», «1,200A», «100/2P», «200». Manda el número con su A; si no hay, el que va
     junto a MCB, MLO, MAIN o MB; y si no, el que está solo. `raro`: hay algo escrito y no se entendió (no se compara, y se dice) */
  function panelMain(txt) {
    var t = String(txt == null ? '' : txt).toUpperCase().replace(/(\d),(?=\d{3}(?!\d))/g, '$1'), mlo = /MLO/.test(t), q;
    var m = /(?:^|[^\d.])(\d{2,4})\s*A(?:MP(?:S|ERES?|ERIOS?)?|T)?(?![A-Z])/.exec(t);
    if (!m) {
      q = t.replace(/(^|\D)[1-4]\s*-?\s*P(?:OLES?|OLOS?|H)?(?![A-Z])/g, '$1 ');      // los polos no son amperes
      m = /(?:^|[^\d.\/-])(\d{2,4})\s*-?\s*(?:MCB|MLO|MAIN|MB)(?![A-Z])/.exec(q) ||
        /(?:^|[^A-Z])(?:MCB|MLO|MAIN|MB)\s*(?:BREAKER|BKR|CB|LUGS?)?[\s:=(-]*(\d{2,4})(?![\d.]|\s*V|\s*\/\s*\d)/.exec(q) || /^[^\dA-Z]*(\d{2,4})[^\dA-Z]*$/.exec(q);
      if (m && (+m[1] < 15 || +m[1] > 6000)) m = null;
    }
    return { amps: m ? +m[1] : 0, mlo: mlo, raro: !m && /[A-Z\d]/.test(t) && (!mlo || /\d/.test(t)) };
  }
  function panelHijos(p, todos) {
    return (todos || []).filter(function (q) { return q && q !== p && q.cuenta === 2 && q.viene && q.viene.de === p.id; });
  }
  // la lista de cargas de una vivienda: 220.82 (casa nueva o apartamento) y 220.83 (casa existente)
  function panelLista(p) {
    var gen = 0, frio = 0, bomba = 0, calor = 0;
    (p.loads || []).forEach(function (l) {
      var v = parseFloat(l && l.va) || 0; if (v <= 0) return;
      if (!l.hvac) gen += v; else if (l.clase === 'calor') calor += v; else if (l.clase === 'bomba') bomba += v; else frio += v;
    });
    var nueva = p.metodo === '220.82', base = nueva ? 10000 : 8000;
    var first = Math.min(base, gen), rem = Math.max(0, gen - base);
    var enfria = frio + bomba, calienta = bomba + (nueva ? 0.65 : 1) * calor, hv = Math.max(enfria, calienta);
    return { gen: gen, frio: frio, bomba: bomba, calor: calor, base: base, first: first, rem: rem, hv: hv,
      gana: calienta > enfria ? 'calor' : 'frio', inciso: nueva ? '' : (frio + bomba + calor > 0 ? 'B' : 'A'), demanda: first + rem * 0.4 + hv };
  }
  /* Todas las cargas que cuelgan de p, en las fases de p: sus circuitos y, por «viene», los de sus subpaneles.
     Devuelve { cargas:[{va, legs, clase, de, n, bulto}], hijos:[{id, name, num, va, modo}], avisos:[{t, …}] } */
  function panelCargas(p, todos, vistos) {
    var S = PANEL_SIS[p.sis], L = S.ang.length, out = { cargas: [], hijos: [], avisos: [] }, todas = [], i;
    for (i = 0; i < L; i++) todas.push(i);
    vistos = (vistos || []).concat([p.id]);
    var hijos = panelHijos(p, todos), porNum = {};
    hijos.forEach(function (h) { var n = parseInt(h.viene.num, 10); if (n > 0 && !porNum[n]) porNum[n] = h; });
    Object.keys(p.circuits || {}).forEach(function (k) {
      var c = p.circuits[k], n = parseInt(k, 10); if (!c || !(n > 0) || porNum[n] && PANEL_SIS[porNum[n].sis]) return;      // (el que alimenta a uno de sistema «Otro» lleva el VA que él le escriba)
      var va = parseFloat(c.va) || 0;
      if (c.ocupadoPor) { if (va > 0) out.avisos.push({ t: 'vaOcupado', panel: p.name, n: n, de: c.ocupadoPor, va: va }); return; }
      if (va <= 0) return;
      var polos = Math.max(1, Math.min(3, parseInt(c.poles, 10) || 1));
      if (polos > L) { out.avisos.push({ t: 'polos', panel: p.name, n: n, polos: polos }); polos = L; }
      out.cargas.push({ va: va, legs: panelLegs(p.sis, n, polos), clase: c.clase || 'otro', de: p.id, n: n });
    });
    hijos.forEach(function (h) {
      var n = parseInt(h.viene.num, 10) || 0, mio = n > 0 && porNum[n] === h, cb = mio ? (p.circuits || {})[n] : null;
      var hi = { id: h.id, name: h.name, num: mio ? n : 0, va: 0, modo: '' };
      out.hijos.push(hi);
      if (vistos.indexOf(h.id) >= 0) { hi.modo = 'circulo'; out.avisos.push({ t: 'circulo', panel: p.name, hijo: h.name }); return; }
      var HS = PANEL_SIS[h.sis]; if (!HS) { hi.modo = 'sinSis'; if (cb && !cb.ocupadoPor) hi.va = Math.max(0, parseFloat(cb.va) || 0); out.avisos.push({ t: 'hijoSinSis', panel: p.name, hijo: h.name }); return; }
      var HL = HS.ang.length, hay = !!cb && !cb.ocupadoPor, polos = hay ? panelPolos(cb, L) : 0;
      var legsP = polos ? panelLegs(p.sis, n, polos) : todas;
      if (!hay) out.avisos.push({ t: 'hijoSinCkt', panel: p.name, hijo: h.name });
      else if ((parseInt(cb.poles, 10) || 1) !== HL) out.avisos.push({ t: 'hijoPolos', panel: p.name, hijo: h.name, n: n, polos: parseInt(cb.poles, 10) || 1, pide: HL });
      var sub;
      if (h.metodo === '220.82' || h.metodo === '220.83') { sub = { cargas: [{ va: panelLista(h).demanda, legs: [], clase: 'otro', de: h.id, bulto: true }], avisos: [] }; hi.modo = 'lista'; }
      else { sub = panelCargas(h, todos, vistos); hi.modo = 'fases'; }
      var directo = hi.modo === 'fases' && HS.vln === S.vln && HS.vll === S.vll && polos === HL && (parseInt(cb.poles, 10) || 1) === HL;
      if (hi.modo === 'fases' && !directo) hi.modo = HS.vll !== S.vll ? 'trafo' : 'parejo';
      sub.cargas.forEach(function (x) {
        if (!(x.va > 0)) return;
        hi.va += x.va;
        out.cargas.push({ va: x.va, legs: directo ? x.legs.map(function (j) { return legsP[j]; }) : legsP, clase: x.clase, de: x.de, n: x.n, bulto: x.bulto });
      });
      out.avisos = out.avisos.concat(sub.avisos);
    });
    return out;
  }
  // VA por fase (1 polo: todo en su fase; 2 polos: la mitad en cada una; 3: un tercio) y amperes de cada línea, con el peso `campo` ('w' o 'ws'; sin campo, 1)
  function panelLineas(sis, cargas, campo) {
    var S = PANEL_SIS[sis], L = S.ang.length, va = [], re = [], im = [], amps = [], i, RAD = Math.PI / 180;
    for (i = 0; i < L; i++) { va.push(0); re.push(0); im.push(0); }
    function pon(leg, mag, ux, uy) { re[leg] += mag * ux; im[leg] += mag * uy; }
    cargas.forEach(function (c) {
      var v = c.va * (campo ? c[campo] : 1), k = c.legs.length, a, b, dx, dy, d;
      if (!(v > 0) || !k) return;
      c.legs.forEach(function (x) { va[x] += v / k; });
      if (k === 1) { a = S.ang[c.legs[0]] * RAD; pon(c.legs[0], v / S.vln, Math.cos(a), Math.sin(a)); }
      else if (k === 2) {
        a = S.ang[c.legs[0]] * RAD; b = S.ang[c.legs[1]] * RAD;
        dx = Math.cos(a) - Math.cos(b); dy = Math.sin(a) - Math.sin(b); d = Math.sqrt(dx * dx + dy * dy);
        pon(c.legs[0], v / S.vll, dx / d, dy / d); pon(c.legs[1], v / S.vll, -dx / d, -dy / d);
      } else c.legs.forEach(function (x) { a = S.ang[x] * RAD; pon(x, v / (Math.sqrt(3) * S.vll), Math.cos(a), Math.sin(a)); });
    });
    for (i = 0; i < L; i++) amps.push(Math.sqrt(re[i] * re[i] + im[i] * im[i]));
    return panelLaMayor(va, amps);
  }
  function panelLaMayor(va, amps) {
    var mx = 0; for (var i = 1; i < amps.length; i++) if (amps[i] > amps[mx] + 1e-9) mx = i;
    return { va: va, amps: amps, max: amps[mx], linea: 'ABC'.charAt(mx) };
  }
  // los amperes de un motor en el panel: con ellos se escoge el mayor (430.17)
  function panelAmpsMotor(S, c) { var k = c.legs.length; return c.va / (k === 1 ? S.vln : k === 2 ? S.vll : Math.sqrt(3) * S.vll); }
  /* EL 25 % DEL MOTOR MAYOR (430.24), LÍNEA POR LÍNEA: el de más amperes de los que tocan esa línea. Con uno solo para todo el panel, la línea más cargada
     podía llevar otro motor y quedarse sin el suyo; y con dos iguales, el resultado dependía de cuál iba primero en la tabla. Con dos iguales en la misma
     línea, el que la deje más alta. `cargas`: todavía sin ese 25 %. Solo amperes: los VA, con el mayor de todo el panel */
  function panelAmpsConMotor(sis, cargas, campo) {
    var S = PANEL_SIS[sis];
    return panelLineas(sis, cargas, campo).amps.map(function (a, x) {
      var M = cargas.filter(function (c) { return c.clase === 'motor' && !c.bulto && c.legs.indexOf(x) >= 0; }), tope = Math.max.apply(null, [0].concat(M.map(function (c) { return panelAmpsMotor(S, c); })));
      return M.reduce(function (s, c) {
        if (panelAmpsMotor(S, c) < tope - 1e-9) return s;
        var w = c[campo], v; c[campo] = w * 1.25; v = panelLineas(sis, cargas, campo).amps[x]; c[campo] = w;
        return Math.max(s, v);
      }, a);
    });
  }
  /* LA CUENTA DE UN PANEL. `todos`: la lista de paneles de la obra (para los subpaneles). Devuelve
     { ok, sis, S, metodo, fuente:'circuitos'|'lista', conectado, con:{va[],amps[],max,linea}, demanda, dem:{…}|null, ampsDemanda, lineaDemanda,
       minimo, min:{…}|null, ampsMinimo, partes:{…}, lista:{…}|null, hijos:[…], avisos:[…] } */
  function panelCalc(p, todos) {
    var S = PANEL_SIS[p && p.sis]; if (!S) return { ok: false };
    var pc = panelCargas(p, todos || [p]), C = pc.cargas, L = S.ang.length;
    C.forEach(function (c) { if (!c.legs.length) { c.legs = []; for (var i = 0; i < L; i++) c.legs.push(i); } c.w = 1; c.ws = 1; });
    var r = { ok: true, sis: p.sis, S: S, metodo: p.metodo || 'conectado', hijos: pc.hijos, avisos: pc.avisos, lista: null, partes: null, dem: null, min: null, minimo: 0, ampsMinimo: 0 };
    r.con = panelLineas(p.sis, C); r.conectado = C.reduce(function (s, c) { return s + c.va; }, 0);
    if (r.metodo === '220.82' || r.metodo === '220.83') {
      r.fuente = 'lista'; r.lista = panelLista(p); r.demanda = r.lista.demanda;
      if (L === 2) { r.ampsDemanda = r.demanda / S.vll; r.lineaDemanda = ''; }
      else { r.ampsDemanda = 0; r.avisos.push({ t: 'casaTresFases', panel: p.name }); }
      if (r.metodo === '220.82' && panelMain(p.main).amps && panelMain(p.main).amps < 100) r.avisos.push({ t: 'menos100', panel: p.name });
    } else {
      r.fuente = 'circuitos';
      if (r.metodo === 'comercial') {
        var P = { luz: 0, toma: 0, motor: 0, cocina: 0, cont: 0, otro: 0, bulto: 0, nCocina: 0, mayor: 0, tomaDem: 0, cocinaDem: 0, cocinaF: 1 }, K = [], gordo = null, gordoI = 0;
        C.forEach(function (c) {
          if (c.bulto) { P.bulto += c.va; return; }
          var k = P.hasOwnProperty(c.clase) && c.clase !== 'bulto' ? c.clase : 'otro'; c.clase = k; P[k] += c.va;
          if (k === 'cocina') K.push(c.va);
          if (k === 'motor') { var cI = panelAmpsMotor(S, c); if (cI > gordoI + 1e-9) { gordo = c; gordoI = cI; } }
        });
        P.tomaDem = Math.min(P.toma, 10000) + 0.5 * Math.max(0, P.toma - 10000);
        K.sort(function (a, b) { return b - a; }); P.nCocina = K.length; P.cocinaF = PANEL_COCINA[Math.min(K.length, 6)];
        P.cocinaDem = Math.max(P.cocinaF * P.cocina, (K[0] || 0) + (K[1] || 0));
        P.mayor = gordo ? gordo.va : 0;
        C.forEach(function (c) {
          if (c.bulto) return;
          if (c.clase === 'toma' && P.toma > 0) c.w = P.tomaDem / P.toma;
          if (c.clase === 'cocina' && P.cocina > 0) c.w = P.cocinaDem / P.cocina;
          c.ws = c.w * (c.clase === 'luz' || c.clase === 'cont' ? 1.25 : 1);
        });
        r.partes = P;
        var aD = panelAmpsConMotor(p.sis, C, 'w'), aM = panelAmpsConMotor(p.sis, C, 'ws');
        if (gordo) gordo.w = gordo.ws = 1.25;
      }
      r.dem = panelLineas(p.sis, C, 'w'); if (aD) r.dem = panelLaMayor(r.dem.va, aD); r.demanda = C.reduce(function (s, c) { return s + c.va * c.w; }, 0);
      r.ampsDemanda = r.dem.max; r.lineaDemanda = r.dem.linea;
      if (r.metodo === 'comercial') { r.min = panelLaMayor(panelLineas(p.sis, C, 'ws').va, aM); r.minimo = C.reduce(function (s, c) { return s + c.va * c.ws; }, 0); r.ampsMinimo = r.min.max; }
    }
    var ma = panelMain(p.main), tope = ma.amps, pide = r.ampsMinimo || r.ampsDemanda;
    if (tope && pide > tope + 0.05) r.avisos.push({ t: 'pasaMain', panel: p.name, amps: pide, linea: r.min ? r.min.linea : r.lineaDemanda, main: tope });
    if (ma.raro) r.avisos.push({ t: 'mainRaro', panel: p.name, txt: String(p.main).trim() });
    return r;
  }

  var NEC = {
    CONDUCTOR: CONDUCTOR, CALIBRES: CALIBRES, CONDUCTOR_AL: CONDUCTOR_AL, CALIBRES_AL: CALIBRES_AL,
    TUBO: TUBO, TUBO_NOM: TUBO_NOM, TAMANOS: TAMANOS,
    MAX_PORTADORES: MAX_PORTADORES,
    pctPermitido: pctPermitido, llenado: llenado, maxConductores: maxConductores,
    tamanoMinimo: tamanoMinimo, tamanosQueCaben: tamanosQueCaben,
    ajuste: ajuste, hilos: hilos, maxCkts: maxCkts,
    tierraPorAmps: tierraPorAmps, tierraPorFase: tierraPorFase, ampacidad: ampacidad, aguanta: aguanta, TIERRA_250_122: TIERRA_250_122,
    llenadoMixto: llenadoMixto, tamanoMinimoMixto: tamanoMinimoMixto, tamanosQueCabenMixto: tamanosQueCabenMixto,
    itemConectorLT: itemConectorLT, TAMANOS: TAMANOS,
    itemTubo: itemTubo, itemHilo: itemHilo, factorUnidad: factorUnidad, factorAlias: factorAlias,
    PANEL_SIS: PANEL_SIS, panelCalc: panelCalc, panelLineas: panelLineas, panelLista: panelLista, panelLegs: panelLegs, panelMain: panelMain, panelHijos: panelHijos      // (N30) el Panel Schedule
  };
  raiz.NEC = NEC;
  if (typeof module !== 'undefined' && module.exports) module.exports = NEC;
})(typeof window !== 'undefined' ? window : globalThis);

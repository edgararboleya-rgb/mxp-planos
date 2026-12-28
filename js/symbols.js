/* =========================================================================
 * MXP Planos — Biblioteca de símbolos
 * Unidades: pulgadas reales. Origen: centro del símbolo.
 * Símbolos eléctricos según convención IEEE 315 / ANSI Y32.9 / láminas NECA.
 * Cada símbolo es un fragmento SVG dibujado con trazos vectoriales.
 * ========================================================================= */
(function () {
  'use strict';

  // texto auxiliar
  function T(x, y, size, txt, opts) {
    opts = opts || {};
    return '<text x="' + x + '" y="' + y + '" font-size="' + size +
      '" text-anchor="' + (opts.anchor || 'middle') + '"' +
      (opts.italic ? ' font-style="italic"' : '') +
      (opts.bold ? ' font-weight="bold"' : '') + '>' + txt + '</text>';
  }
  function L(x1, y1, x2, y2, w) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"' +
      (w ? ' stroke-width="' + w + '"' : '') + '/>';
  }
  function C(cx, cy, r, extra) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"' + (extra || '') + '/>';
  }
  function R(x, y, w, h, rx, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' +
      (rx ? ' rx="' + rx + '"' : '') + (extra || '') + '/>';
  }

  // contorno festoneado (copa de árbol / arbusto)
  function scallop(r, n) {
    var pts = [], i, a;
    for (i = 0; i < n; i++) { a = (i / n) * Math.PI * 2; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
    var d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
    var bulge = r * 0.22;
    for (i = 0; i < n; i++) {
      var p2 = pts[(i + 1) % n];
      d += ' A' + bulge.toFixed(1) + ',' + bulge.toFixed(1) + ' 0 0 0 ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return '<path d="' + d + ' Z"/>';
  }

  // tomacorriente dúplex base: círculo con dos líneas paralelas que lo cruzan
  function duplexBase() {
    return C(0, 0, 5.5) + L(-2.4, -9, -2.4, 9) + L(2.4, -9, 2.4, 9);
  }

  // (D24) tira de LED: la barra y un tope en cada punta. Antes era casi el mismo dibujo que el troffer 1×4, y son dos luces con otro precio
  function tiraLed(m) { return R(-m, -2.1, 2 * m, 4.2) + L(-m, -4.5, -m, 4.5, 1.2) + L(m, -4.5, m, 4.5, 1.2); }
  // (D24) el rayo de los cargadores: el mismo, lleno, en todos los EV. `k` = 1 mide 10 de alto
  function rayoEV(x, y, k) {
    return '<polygon points="' + [[1.2, -5], [-3, 0.8], [-0.3, 0.8], [-1.2, 5], [3, -0.8], [0.3, -0.8]].map(function (p) {
      return +(x + p[0] * k).toFixed(2) + ',' + +(y + p[1] * k).toFixed(2);
    }).join(' ') + '" fill="#14161a" stroke="none"/>';
  }

  var S = {};

  /* ============================= ELÉCTRICO ============================= */

  S.recep_duplex = { name: 'Duplex Receptacle', short: 'Duplex 120V', cat: 'electrical', layer: 'electrical', w: 16, h: 20,
    svg: duplexBase() };

  S.recep_quad = { name: 'Quad Receptacle', short: 'Quad Recept.', cat: 'electrical', layer: 'electrical', w: 20, h: 20,
    svg: duplexBase() + L(-9, -2.4, 9, -2.4) + L(-9, 2.4, 9, 2.4) };      // (D24) los dos pares de rayas cruzados: el «4» de al lado se leía como un circuito

  S.recep_gfci = { name: 'GFCI Receptacle', short: 'GFCI', cat: 'electrical', layer: 'electrical', w: 17, h: 29, by: 4,
    svg: duplexBase() + T(0, 17, 6.5, 'GFCI', { bold: true }) };

  S.recep_wp = { name: 'Weatherproof Receptacle', short: 'WP Recept.', cat: 'electrical', layer: 'electrical', w: 13, h: 29, by: 4,
    svg: duplexBase() + T(0, 17, 6.5, 'WP', { bold: true }) };

  S.recep_220 = { name: '240V Receptacle', short: '240V Recept.', cat: 'electrical', layer: 'electrical', w: 17, h: 29, by: 4,
    svg: C(0, 0, 5.5) + L(-3.2, -9, -3.2, 9) + L(0, -9.5, 0, 9.5) + L(3.2, -9, 3.2, 9) + T(0, 17, 6.5, '240V', { bold: true }) };

  S.recep_floor = { name: 'Floor Receptacle', short: 'Floor Recept.', cat: 'electrical', layer: 'electrical', w: 18, h: 18,
    svg: R(-8, -8, 16, 16) + C(0, 0, 5) + L(-2.2, -7.5, -2.2, 7.5) + L(2.2, -7.5, 2.2, 7.5) };

  S.recep_usb = { name: 'USB Receptacle', short: 'USB Recept.', cat: 'electrical', layer: 'electrical', w: 15.5, h: 29, by: 4,
    svg: duplexBase() + T(0, 17, 6.5, 'USB', { bold: true }) };

  /* Receptáculos CONTROLADOS POR SWITCH (Edgar, 03/09). Convención del oficio:
     el medio conmutado (half-hot: una salida siempre viva, la otra por el
     switch de la lámpara de mesa) se dibuja con la MITAD SUPERIOR del círculo
     rellena; el conmutado completo lleva la S encima, como los switches. Al
     estimador van como duplex normal: el material es el mismo receptáculo. */
  S.recep_half_sw = { name: 'Half-Switched Receptacle', short: 'Half-Sw Recept.', cat: 'electrical', layer: 'electrical', w: 16, h: 20,
    svg: duplexBase() + '<path d="M-5.5,0 A5.5,5.5 0 0 1 5.5,0 Z" fill="#14161a" stroke="none"/>' };
  S.recep_sw = { name: 'Switched Receptacle', short: 'Sw Recept.', cat: 'electrical', layer: 'electrical', w: 16, h: 26, by: -3,
    svg: duplexBase() + T(0.6, -11, 5.5, 'S', { italic: true, bold: true }) };

  S.sw_single = { name: 'Single-Pole Switch', short: 'Switch S', cat: 'electrical', layer: 'electrical', w: 12, h: 16,
    svg: T(0, 5, 14, 'S', { italic: true, bold: true }) };

  S.sw_3way = { name: '3-Way Switch', short: 'Switch S3', cat: 'electrical', layer: 'electrical', w: anchoSub('3'), h: 17, by: -3,
    svg: swSub('3') };

  S.sw_4way = { name: '4-Way Switch', short: 'Switch S4', cat: 'electrical', layer: 'electrical', w: anchoSub('4'), h: 17, by: -3,
    svg: swSub('4') };

  S.sw_dimmer = { name: 'Dimmer Switch', short: 'Dimmer', cat: 'electrical', layer: 'electrical', w: anchoSub('DM'), h: 17, by: -3,
    svg: swSub('DM') };

  S.sw_double = { name: 'Double-Pole Switch S2', short: 'Switch S2', cat: 'electrical', layer: 'electrical', w: anchoSub('2'), h: 17, by: -3,
    svg: swSub('2') };

  S.sw_pilot = { name: 'Switch w/ Pilot Light SP', short: 'Switch SP', cat: 'electrical', layer: 'electrical', w: anchoSub('P'), h: 17, by: -3,
    svg: swSub('P') };

  S.sw_keyed = { name: 'Keyed Switch SK', short: 'Switch SK', cat: 'electrical', layer: 'electrical', w: anchoSub('K'), h: 17, by: -3,
    svg: swSub('K') };

  S.sw_wp2 = { name: 'Weatherproof Switch SWP', short: 'Switch SWP', cat: 'electrical', layer: 'electrical', w: anchoSub('WP'), h: 17, by: -3,
    svg: swSub('WP') };

  S.sw_motion = { name: 'Motion Sensor Switch SM', short: 'Switch SM', cat: 'electrical', layer: 'electrical', w: anchoSub('M'), h: 17, by: -3,
    svg: swSub('M') };

  S.chime = { name: 'Chime', short: 'Chime CH', cat: 'electrical', layer: 'electrical', w: 14, h: 14,
    svg: R(-6.5, -6.5, 13, 13) + T(0, 2.4, 6.5, 'CH', { bold: true }) };

  S.motor = { name: 'Motor', short: 'Motor', cat: 'electrical', layer: 'electrical', w: 16, h: 16,
    svg: C(0, 0, 7) + T(0, 2.8, 7, 'M', { bold: true }) };

  S.subpanel = { name: 'Subpanel (hatched)', short: 'Subpanel', cat: 'electrical', layer: 'electrical', w: 29, h: 20, bx: 0, by: 5.5,
    svg: R(-10, -3.5, 20, 7) + L(-7, 3.5, -3, -3.5, 0.8) + L(-2, 3.5, 2, -3.5, 0.8) + L(3, 3.5, 7, -3.5, 0.8) + T(0, 13.5, 5, 'SUBPANEL', { bold: true }) };

  S.homerun = { name: 'Homerun to Panel', short: 'Homerun', cat: 'electrical', layer: 'electrical', w: 34, h: 24,
    svg: '<path d="M-16,10 Q0,2 14,-8" fill="none"/>' +
      '<polygon points="14,-8 11,-3.6 8.9,-6.6" fill="#14161a" stroke="none"/>' +
      L(-4, 1, -2, 4.5, 0.9) + L(0, -1, 2, 2.5, 0.9) };

  S.light_ceiling = { name: 'Ceiling Light (surface)', short: 'Ceiling Light', cat: 'lighting', layer: 'electrical', w: 24, h: 24,
    svg: C(0, 0, 7.5) + L(7.5, 0, 12, 0) + L(-7.5, 0, -12, 0) + L(0, 7.5, 0, 12) + L(0, -7.5, 0, -12) };

  S.light_recessed = { name: 'Recessed Light', short: 'Recessed', cat: 'lighting', layer: 'electrical', w: 18, h: 18,
    svg: C(0, 0, 7.5) + C(0, 0, 3.8) };

  S.light_pendant = { name: 'Pendant Light', short: 'Pendant', cat: 'lighting', layer: 'electrical', w: 18, h: 18,
    svg: C(0, 0, 7.5) + C(0, 0, 2.2, ' fill="#14161a"') };

  S.light_sconce = { name: 'Wall Sconce', short: 'Sconce', cat: 'lighting', layer: 'electrical', w: 14, h: 20,
    svg: C(0, 2, 5.5) + L(0, -3.5, 0, -10) };

  S.light_strip = { name: '4 ft LED Strip Light', short: 'LED 4 ft', cat: 'lighting', layer: 'electrical', w: 52, h: 14,
    svg: tiraLed(24) };

  S.fan_ceiling = { name: 'Ceiling Fan', short: 'Fan', cat: 'lighting', layer: 'electrical', w: 42, h: 42,
    svg: C(0, 0, 4.5) +
      '<ellipse cx="12.5" cy="0" rx="8.5" ry="3.4"/>' +
      '<ellipse cx="-12.5" cy="0" rx="8.5" ry="3.4"/>' +
      '<ellipse cx="0" cy="12.5" rx="3.4" ry="8.5"/>' +
      '<ellipse cx="0" cy="-12.5" rx="3.4" ry="8.5"/>' };

  S.fan_exhaust = { name: 'Exhaust Fan', short: 'Exhaust', cat: 'electrical', layer: 'electrical', w: 20, h: 20,
    svg: R(-9, -9, 18, 18) + C(0, 0, 6.5) + T(0, 2.4, 6.5, 'EF', { bold: true }) };

  /* ============================ ILUMINACIÓN ============================
   * (Edgar, 02/09: "aliméntame más los símbolos con luminarias tipo recessed
   * lights, wall sconces, pendants, chandeliers entre otros"). Convención del
   * plano eléctrico de EE. UU.: círculo = luminaria de techo; círculo con
   * punto = pendiente; con rayos = chandelier; con palito hacia la pared =
   * aplique; rectángulo = troffer/fluorescente (línea central = empotrado,
   * doble borde = de superficie). Los NOMBRES son los del Excel del estimado
   * y de las herramientas de Bluebeam de Edgar (Lights_v2.btx), así el
   * takeoff cruza solo con alias_takeoff (v3). */
  var DOT = ' fill="#14161a"';
  function luz(clave, nombre, corto, w, h, svg, extra) {
    S[clave] = Object.assign({ name: nombre, short: corto, cat: 'lighting', layer: 'electrical', w: w, h: h, svg: svg }, extra || {});
  }
  function rayos(r0, r1, n, w, giro) {
    var out = '';
    for (var i = 0; i < n; i++) {
      var a = (giro || 0) + i * 2 * Math.PI / n;
      out += L(+(Math.cos(a) * r0).toFixed(2), +(Math.sin(a) * r0).toFixed(2), +(Math.cos(a) * r1).toFixed(2), +(Math.sin(a) * r1).toFixed(2), w);
    }
    return out;
  }
  function pendiente(x, y, r) { return C(x, y, r) + C(x, y, r * 0.3, DOT); }
  function cabezaTrack(x) { return C(x, 0, 2.6) + L(x + 1.8, 1.8, x + 4, 4.5, 0.7); }

  // --- empotradas (recessed) ---
  luz('light_recessed4', 'Recessed Light 4"', 'Rec 4"', 14, 14, C(0, 0, 5.5) + C(0, 0, 2.6));
  luz('light_downlight', 'Down Light', 'Down Light', 18, 18, C(0, 0, 7.5) + L(-4, 0, 4, 0, 0.7) + L(0, -4, 0, 4, 0.7));
  luz('light_recessed_adj', 'Recessed Adjustable (eyeball)', 'Eyeball', 18, 18,
    C(0, 0, 7.5) + C(1.8, -1.8, 3.2) + L(-5.2, 5.2, -1.6, 1.6, 0.9) + L(-5.2, 5.2, -5.2, 2.4, 0.9) + L(-5.2, 5.2, -2.4, 5.2, 0.9));
  luz('light_recessed_wp', 'Recessed Shower Light (WP)', 'Rec WP', 18, 26, C(0, 0, 7.5) + C(0, 0, 3.8) + T(0, 15.4, 6.5, 'WP', { bold: true }), { bx: 0, by: 4 });
  luz('light_wallwash', 'Recessed Wall Washer', 'Wall Wash', 18, 18, C(0, 0, 7.5) + '<path d="M-7.5,0 A7.5,7.5 0 0,1 7.5,0 Z"' + DOT + '/>');
  luz('light_soffit', 'Soffit / Eave Recessed Light', 'Soffit', 19, 26, C(0, 0, 7.5) + C(0, 0, 3.8) + T(0, 15.4, 6.5, 'EAVE', { bold: true }), { bx: 0, by: 4 });
  // --- de superficie ---
  luz('light_flush', 'Flush Mount Ceiling Light', 'Flush Mount', 20, 20, C(0, 0, 8) + L(-8, 0, 8, 0, 0.7) + L(0, -8, 0, 8, 0.7));
  luz('light_closet', 'Closet Light (surface LED)', 'Closet Lt', 16, 16, C(0, 0, 6.5) + T(0, 2.4, 6.5, 'C', { bold: true }));
  luz('light_keyless', 'Keyless / Pull-Chain Light', 'Pull Chain', 16, 16, C(0, 0, 6.5) + T(0, 2.4, 6.5, 'PC', { bold: true }));
  luz('light_puck', 'Puck Light', 'Puck', 10, 10, C(0, 0, 3.5) + C(0, 0, 1.4, DOT));
  // --- pendientes y chandeliers ---
  luz('light_pendant_mini', 'Mini Pendant', 'Mini Pend.', 14, 14, pendiente(0, 0, 5.5));
  luz('light_island', 'Island Pendants (3)', 'Island x3', 84, 18, L(-30, 0, 30, 0, 0.5) + pendiente(-30, 0, 6) + pendiente(0, 0, 6) + pendiente(30, 0, 6));
  luz('light_linear', 'Linear Pendant 48"', 'Linear 48"', 52, 10, R(-24, -3, 48, 6) + C(-12, 0, 1.6, DOT) + C(12, 0, 1.6, DOT));
  luz('light_chandelier', 'Chandelier', 'Chandelier', 30, 30, C(0, 0, 8) + rayos(8, 13, 8, 0.8) + C(0, 0, 2.2, DOT));
  luz('light_chandelier_lg', 'Chandelier Large (foyer)', 'Chand. Lg', 44, 44, C(0, 0, 12) + rayos(12, 20, 12, 0.8) + C(0, 0, 3, DOT));
  // --- de pared (el palito apunta a la pared) ---
  luz('light_sconce_updown', 'Wall Sconce Up/Down', 'Sconce U/D', 14, 22, C(0, 3, 5.5) + L(0, -2.5, 0, -10) + L(0, -1, 0, 7, 0.9), { bx: 0, by: -1 });
  luz('light_vanity', 'Vanity Bar Light (3-light)', 'Vanity x3', 28, 14, R(-12, 0, 24, 5) + C(-8, 2.5, 1.5, DOT) + C(0, 2.5, 1.5, DOT) + C(8, 2.5, 1.5, DOT) + L(0, 0, 0, -7), { bx: 0, by: -1 });
  luz('light_vanity4', 'Vanity Bar Light (4-light)', 'Vanity x4', 34, 14, R(-15, 0, 30, 5) + C(-11, 2.5, 1.5, DOT) + C(-3.7, 2.5, 1.5, DOT) + C(3.7, 2.5, 1.5, DOT) + C(11, 2.5, 1.5, DOT) + L(0, 0, 0, -7), { bx: 0, by: -1 });
  luz('light_picture', 'Picture Light', 'Picture Lt', 24, 12, R(-10, 0, 20, 3) + L(0, 0, 0, -7), { bx: 0, by: -2 });
  luz('light_coach', 'Exterior Wall Lantern (coach light)', 'Coach Lt', 14, 22, '<path d="M-5,-1 L0,-4 L5,-1 L5,7 L0,10 L-5,7 Z"/>' + L(0, -4, 0, -10), { bx: 0, by: 0 });
  // --- track ---
  luz('light_track1', "Track Light 1'", "Track 1'", 16, 12, L(-6, 0, 6, 0, 1.2) + cabezaTrack(0));
  luz('light_track4', "Track Light 4'", "Track 4'", 52, 12, L(-24, 0, 24, 0, 1.2) + cabezaTrack(-16) + cabezaTrack(0) + cabezaTrack(16));
  luz('light_track8', "Track Light 8'", "Track 8'", 100, 12, L(-48, 0, 48, 0, 1.2) + cabezaTrack(-36) + cabezaTrack(-18) + cabezaTrack(0) + cabezaTrack(18) + cabezaTrack(36));
  // --- troffers / fluorescentes (medidas reales) ---
  function troffer(w, h, superficie) {
    return R(-w / 2, -h / 2, w, h) +
      (superficie ? R(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, 0, ' stroke-width="0.5"') : '') +
      L(-w / 2 + (superficie ? 2 : 0), 0, w / 2 - (superficie ? 2 : 0), 0, 0.6);
  }
  luz('light_troffer22', '24"x24" LED Troffer (recessed)', '2x2 Rec', 26, 26, troffer(24, 24, false));
  luz('light_troffer22s', '24"x24" LED Troffer (surface)', '2x2 Surf', 26, 26, troffer(24, 24, true));
  luz('light_troffer24', '24"x48" LED Troffer (recessed)', '2x4 Rec', 52, 28, troffer(48, 24, false));
  luz('light_troffer24s', '24"x48" LED Troffer (surface)', '2x4 Surf', 52, 28, troffer(48, 24, true));
  luz('light_troffer14', '12"x48" LED Troffer (recessed)', '1x4 Rec', 52, 16, troffer(48, 12, false));
  luz('light_troffer14s', '12"x48" LED Troffer (surface)', '1x4 Surf', 52, 16, troffer(48, 12, true));
  luz('light_vapor', '12"x48" LED Vapor-Tight (WP)', 'Vapor WP', 52, 24, R(-24, -6, 48, 12, 3) + L(-24, 0, 24, 0, 0.6) + T(0, 14.5, 4.5, 'WP', { bold: true }), { bx: 0, by: 3 });
  luz('light_strip8', '8 ft LED Strip Light', 'LED 8 ft', 100, 14, tiraLed(48));
  luz('light_highbay', 'LED High-Bay', 'High-Bay', 22, 22, C(0, 0, 9) + L(-6.4, -6.4, 6.4, 6.4, 0.7) + L(-6.4, 6.4, 6.4, -6.4, 0.7));
  // --- emergencia ---
  luz('light_exit', 'Exit Sign', 'EXIT', 18, 10, R(-8, -4, 16, 8) + T(0, 2.2, 6, 'EXIT', { bold: true }));
  luz('light_emerg', 'Emergency Light (battery, 2 heads)', 'EM Light', 18, 14, R(-6, -1, 12, 6) + C(-4, -3.5, 2.4) + C(4, -3.5, 2.4) + T(0, 3.65, 4.6, 'EM', { bold: true }), { bx: 0, by: -1 });      // (D24, 26/12/2026) 4.6 y no 6: en 6" de alto, a 1/8" las letras se fundían con el marco
  luz('light_exit_combo', 'Exit / Emergency Combo', 'EXIT/EM', 18, 16, R(-8, -1, 16, 8) + T(0, 5.15, 6, 'EXIT', { bold: true }) + C(-5, -3.5, 2.4) + C(5, -3.5, 2.4), { bx: 0, by: -1 });
  // --- exterior y jardín ---
  luz('light_flood', 'LED Flood Light (2 heads)', 'Flood x2', 16, 18, L(0, -4, 0, -9) + R(-7, -4, 6, 5) + R(1, -4, 6, 5) + L(-4, 1, -6, 6, 0.7) + L(4, 1, 6, 6, 0.7), { bx: 0, by: -1.5 });
  luz('light_path', 'LED Landscape Path Light', 'Path Lt', 12, 16, C(0, -3, 4) + L(0, 1, 0, 8, 1));
  luz('light_step', 'LED Step Light', 'Step Lt', 14, 10, R(-5, -2.5, 10, 5) + L(-5, 0, 5, 0, 0.5));
  luz('light_uplight', 'Landscape Uplight / Spot', 'Uplight', 12, 14, '<path d="M-4.5,6 L0,-6 L4.5,6 Z"/>' + C(0, 2.2, 1.6, DOT));
  luz('light_post', 'Post Lamp / Lamp Post', 'Post Lamp', 20, 20, C(0, 0, 6.5) + C(0, 0, 2, DOT) + rayos(6.5, 9, 4, 0.6, Math.PI / 4));
  // --- ventiladores con luz ---
  luz('fan_light', 'Ceiling Fan w/ Light Kit', 'Fan+Light', 42, 42, S.fan_ceiling.svg + C(0, 0, 2, DOT));
  luz('bath_fan_light', 'Bath Fan / Light Combo', 'Fan/Light', 20, 20, R(-9, -9, 18, 18) + C(0, 0, 6.5) + C(0, 0, 2.2, DOT));
  luz('bath_fan_light_heat', 'Bath Fan / Light / Heater', 'Fan/Lt/Ht', 20, 20, R(-9, -9, 18, 18) + C(0, 0, 6.5) + T(0, 2.4, 6.5, 'H', { bold: true }));
  // --- controles de iluminación ---
  luz('ctl_occ', 'Occupancy Sensor (ceiling)', 'Occ Sensor', 16, 16, C(0, 0, 6.5) + T(0, 2.4, 6.5, 'OS', { bold: true }));
  luz('ctl_daylight', 'Daylight Sensor', 'Daylight', 16, 16, C(0, 0, 6.5) + T(0, 2.4, 6.5, 'DL', { bold: true }));
  luz('ctl_photocell', 'Photocell', 'Photocell', 16, 16, C(0, 0, 6.5) + T(0, 2.4, 6.5, 'PE', { bold: true }));

  S.smoke = { name: 'Smoke Detector', short: 'Smoke Det.', cat: 'electrical', layer: 'electrical', w: 18, h: 18,
    svg: C(0, 0, 7.5) + T(0, 2.4, 6.5, 'SD', { bold: true }) };

  S.co_det = { name: 'CO Detector', short: 'CO Det.', cat: 'electrical', layer: 'electrical', w: 18, h: 18,
    svg: C(0, 0, 7.5) + T(0, 2.4, 6.5, 'CO', { bold: true }) };

  S.panel = { name: 'Electrical Panel', short: 'Panel', cat: 'electrical', layer: 'electrical', w: 24, h: 20, bx: 0, by: 5.5,
    svg: R(-11, -3.5, 22, 7, 0, ' fill="#14161a"') + T(0, 13.5, 5, 'PANEL', { bold: true }) };

  S.jbox = { name: 'Junction Box (J-Box)', short: 'J-Box', cat: 'electrical', layer: 'electrical', w: 16, h: 16,
    svg: C(0, 0, 6.5) + T(0, 2.6, 6.5, 'J', { bold: true }) };

  S.thermostat = { name: 'Thermostat', short: 'Thermostat', cat: 'electrical', layer: 'electrical', w: 16, h: 16,
    svg: C(0, 0, 6.5) + T(0, 2.6, 6.5, 'T', { bold: true }) };

  S.tv_outlet = { name: 'TV / Coax Outlet', short: 'TV', cat: 'electrical', layer: 'electrical', w: 16, h: 25, by: 4.2,
    svg: '<path d="M0,-7 L7,5 L-7,5 Z"/>' + T(0, 14.8, 6.5, 'TV', { bold: true }) };

  S.data_outlet = { name: 'Data Outlet', short: 'Data', cat: 'electrical', layer: 'electrical', w: 19, h: 25, by: 4.2,
    svg: '<path d="M0,-7 L7,5 L-7,5 Z"/>' + T(0, 14.8, 6.5, 'DATA', { bold: true }) };

  S.doorbell = { name: 'Doorbell Button', short: 'Doorbell', cat: 'electrical', layer: 'electrical', w: 12, h: 12,
    svg: C(0, 0, 4.5) + T(0, 1.5, 4.2, 'DB', { bold: true }) };      // (D24) con 5 las letras tocaban el aro a 1/8"

  S.disconnect = { name: 'Disconnect', short: 'Disconnect', cat: 'electrical', layer: 'electrical', w: 16, h: 22,
    svg: R(-7, -7, 14, 14) + T(0, 2.4, 6.5, 'DS', { bold: true }) };

  S.ac_unit = { name: 'A/C Condenser', short: 'A/C', cat: 'electrical', layer: 'electrical', w: 28, h: 36.5, bx: 0, by: 4,
    svg: R(-13, -13, 26, 26) + C(0, 0, 9.5) + L(-6.7, -6.7, 6.7, 6.7, 0.7) + L(-6.7, 6.7, 6.7, -6.7, 0.7) + T(0, 20.6, 6, 'A/C', { bold: true }) };

  /* ============================ RISER / ONE-LINE ============================ */
  // Equipos para diagramas unifilares E-1 (estilo cajas de permiso, NTS)

  /* ======================= EQUIPO DEL RISER =======================
   * A ESCALA DE VERDAD (Edgar, 30/08: "busca una mejor referencia de medidas
   * a escala porque las veo disparejas… los desconectivos a veces son más
   * rectangulares; busca referencia en Siemens y escálame todos los equipos").
   *
   * Tenía razón: las cajas estaban dibujadas "a ojo", todas con proporción
   * parecida, y en la vida real no es así — un safety switch de 200A es ALTO
   * Y ESTRECHO (25" x 11½"), no casi cuadrado. Aquí las medidas son PULGADAS
   * REALES del cajón, así que las proporciones y los tamaños relativos salen
   * solos y no hay que adivinarlos.
   *
   * Verificado en catálogo Siemens (agosto 2026):
   *   60A GD 3R (GNF322RA) ....... 8.6" x 5.4"
   *   100A GD .................... 17" de alto
   *   200A GD .................... 25" de alto
   *   200A HD 3R (HF364NR) ....... 29.9" x 15.9"
   *   400A HD 3R (HF365R) ........ 45.3" x 22.4"
   *   Load center PL 200A 20/40 .. 28.6" x 14.4"
   * El resto (600A, meter socket, CT, ATS, gutter, J-box…) son medidas de
   * oficio de los cajones que se usan en Florida; van marcadas abajo con
   * "(oficio)" para que se sepa cuál es cuál y se pueda afinar el día que
   * haga falta.
   *
   * OJO: estos símbolos se dibujan a TAMAÑO REAL (ver symK), no al 0.7 de los
   * devices. Un panel puesto sobre el plano de la casa tiene que ocupar los
   * 14½" que ocupa en la pared.
   * =============================================================== */
  /* ================= LA MANO DEL RISER (27/12/2026) =================
     Edgar: «me gusta más cuando se parecen a los equipos realmente, que se asemeje más algo arquitectónico y no tan eléctrico… que parezca un meter
     de verdad, no que sea un círculo, igual que los paneles, los main distribution panel y en general». Cada equipo se dibuja VISTO DE FRENTE, dentro
     de la misma caja de siempre: la clave, el nombre, el corto, w, h, bx y by no cambian (de ahí salen el tamaño, los imanes, el takeoff y los alias).
     · Todo va por ancho y alto: el dibujo se ajusta a la medida del modelo que él compra, no a una típica.
     · El PRIMER <rect> es el cajón, a su medida: con él se pinta el fondo (cuerpoSym, en app.js).
     · Nada se rellena de blanco: los eléctricos siguen calados, como siempre, así que una pieza no se dibuja encima de otra.
     · Tres gruesos: el contorno (el del símbolo, `lw`), el detalle y el detalle fino. Cada grueso es UN solo trazo, y lo lleno otro: un panel de 42 pesa
       en la pantalla lo mismo que uno de 8.
     · Los letreros que ya se leían siguen todos, con su misma letra. Donde él los quitó (weatherhead, mástil, gutters) no hay.
     · El weatherhead, el mástil y el signo de tierra se quedan TAL CUAL. docs/RISER-PALETA.md · tools/prueba-riser-equipos.js */
  var PANEL_ABIERTO = false;      // false: los paneles con su puerta cerrada, como los pidió el dueño (27/12) · true: sin tapa, con los breakers a la vista. Cambia todos de una vez
  var PLUMA_M = 0.24, PLUMA_F = 0.14;      // el contorno es 0.4 (lw del riser)
  function nR(v) { return String(+v.toFixed(2)); }
  function Mano(ox, oy) { this.ox = ox || 0; this.oy = oy || 0; this.q = { g: '', m: '', f: '', n: '' }; }      // ox, oy: dónde cae su 0,0
  Mano.prototype = {
    l: function (x1, y1, x2, y2, g) { x1 += this.ox; x2 += this.ox; y1 += this.oy; y2 += this.oy; this.q[g || 'f'] += 'M' + nR(x1) + ' ' + nR(y1) + (y1 === y2 ? 'H' + nR(x2) : x1 === x2 ? 'V' + nR(y2) : 'L' + nR(x2) + ' ' + nR(y2)); },
    r: function (x, y, w, h, g, rx) {
      var k = rx ? Math.min(rx, w / 2, h / 2) : 0, a = k ? 'a' + nR(k) + ' ' + nR(k) + ' 0 0 1 ' : ''; x += this.ox; y += this.oy;
      this.q[g || 'f'] += !k ? 'M' + nR(x) + ' ' + nR(y) + 'h' + nR(w) + 'v' + nR(h) + 'h' + nR(-w) + 'z' : 'M' + nR(x + k) + ' ' + nR(y) + 'h' + nR(w - 2 * k) + a + nR(k) + ' ' + nR(k) + 'v' + nR(h - 2 * k) + a + nR(-k) + ' ' + nR(k) + 'h' + nR(2 * k - w) + a + nR(-k) + ' ' + nR(-k) + 'v' + nR(2 * k - h) + a + nR(k) + ' ' + nR(-k) + 'z';
    },
    c: function (x, y, r, g) { var a = 'a' + nR(r) + ' ' + nR(r) + ' 0 1 1 '; this.q[g || 'f'] += 'M' + nR(x + this.ox - r) + ' ' + nR(y + this.oy) + a + nR(2 * r) + ' 0' + a + nR(-2 * r) + ' 0z'; },
    // un trazo suelto: ['M', x, y, 'L', x, y, 'q', …]. Las mayúsculas van desde el 0,0 de la mano (M, L, C, Q); las minúsculas, desde donde está
    d: function (p, g) {
      var t = '', c = '', k = 0, i, v;
      for (i = 0; i < p.length; i++) {
        v = p[i]; if (typeof v !== 'number') { t += v; c = v; k = 0; continue; }
        if (/[MLCQ]/.test(c)) v += k % 2 ? this.oy : this.ox;
        t += (k ? ' ' : '') + nR(v); k++;
      }
      this.q[g || 'f'] += t;
    },
    s: function () {
      // (el discontinuo de «existente» y «futuro» es del borde, como él lo pidió: con el detalle también a rayas no se entendía lo que era)
      var q = this.q, D = ' stroke-dasharray="none"/>';
      return (q.g ? '<path d="' + q.g + '"/>' : '') + (q.m ? '<path d="' + q.m + '" stroke-width="' + PLUMA_M + '"' + D : '') + (q.f ? '<path d="' + q.f + '" stroke-width="' + PLUMA_F + '"' + D : '') + (q.n ? '<path d="' + q.n + '" fill="#14161a" stroke="none"/>' : '');
    }
  };
  /* ---- piezas, que se repiten de un equipo a otro ---- */
  function tornillos(p, x, y, w, h, m, r) { [[m, m], [w - m, m], [m, h - m], [w - m, h - m]].forEach(function (q) { p.c(x + q[0], y + q[1], r || 0.28, 'n'); }); }
  function bisagras(p, x, y, h, n) { for (var i = 0; i < n; i++) p.r(x - 0.45, y + h * (n === 1 ? 0.5 : 0.13 + 0.74 * i / (n - 1)) - 1.1, 0.9, 2.2, 'f'); }
  function manilla(p, x, y, l) { p.r(x - 0.6, y - l / 2, 1.2, l, 'f', 0.5); p.r(x - 0.28, y - l * 0.32, 0.56, l * 0.4, 'n'); }
  function placa(p, x, y, w, h, n) { p.r(x, y, w, h, 'f'); for (var i = 1; i <= (n || 0); i++) p.l(x + w * 0.14, y + h * i / (n + 1), x + w * (i === n && n > 1 ? 0.62 : 0.86), y + h * i / (n + 1), 'f'); }
  function rejilla(p, x, y, w, h, paso, g) { for (var c = Math.max(1, Math.round(h / paso)), i = 0; i < c; i++) p.l(x, y + h * (i + 0.5) / c, x + w, y + h * (i + 0.5) / c, g || 'f'); }
  function aletas(p, x, y, w, h, paso, g) { for (var c = Math.max(1, Math.round(w / paso)), i = 1; i < c; i++) p.l(x + w * i / c, y, x + w * i / c, y + h, g || 'f'); }
  // el triángulo de alto voltaje, con su rayo
  function peligro(p, cx, cy, t) {
    p.d(['M', cx, cy - t * 0.58, 'L', cx + t * 0.6, cy + t * 0.46, 'L', cx - t * 0.6, cy + t * 0.46, 'z'], 'm');
    p.d(['M', cx + t * 0.06, cy - t * 0.3, 'L', cx - t * 0.16, cy + t * 0.12, 'L', cx - t * 0.01, cy + t * 0.1, 'L', cx - t * 0.07, cy + t * 0.38, 'L', cx + t * 0.17, cy - t * 0.03, 'L', cx + t * 0.02, cy - t * 0.02, 'z'], 'n');
  }
  // por donde entra el tubo, encima del cajón: `y` es el tope del cajón
  function hub(p, cx, y, d) { p.r(cx - d * 0.62, y - 1.5, d * 1.24, 1, 'm'); p.r(cx - d * 0.85, y - 0.5, d * 1.7, 0.5, 'm'); }
  /* EL MEDIDOR, con su aro, su vidrio, su pantalla y su sello. `r` es el aro. De lejos se lee por el aro grueso y la pantalla llena; el kWh va en su
     carátula, como estaba. Devuelve sus letras */
  function caratula(p, cx, cy, r) {
    p.c(cx, cy, r, 'g'); p.c(cx, cy, r * 0.8, 'f');
    p.r(cx - r * 0.54, cy - r * 0.46, r * 1.08, r * 0.44, 'm');
    for (var i = 0; i < 5; i++) p.r(cx - r * 0.41 + i * r * 0.18, cy - r * 0.36, r * 0.1, r * 0.24, 'n');
    p.r(cx - r * 0.13, cy + r + 0.1, r * 0.26, r * 0.18, 'n');
    return T(nR(cx), nR(cy + r * 0.45), nR(r * 0.46), 'kWh');
  }
  // un breaker suelto, con su palanca. v: la palanca de arriba abajo; si no, de lado
  function breaker(p, x, y, w, h, v) {
    var a = v ? w : h, b = v ? h : w, cx = x + w / 2, cy = y + h / 2, caja = function (A, B, dx, g) { p.r(cx - (v ? A : B) / 2 + (v ? 0 : dx), cy - (v ? B : A) / 2 + (v ? dx : 0), v ? A : B, v ? B : A, g); };
    p.r(x, y, w, h, 'm'); caja(a * 0.46, b * 0.5, 0, 'f'); caja(a * 0.3, b * 0.2, -b * 0.13, 'n');
  }
  /* los breakers de un panel, en dos columnas: `N` espacios, de `paso` cada uno. tri: de tres polos (los de 480 V). Un trazo por raya y uno por palanca */
  function filasBrk(p, cx, y, an, hueco, N, paso, tri) {
    var F = Math.ceil(N / 2), j = tri ? 3 : 1, pw = Math.min(1.1, an * 0.24), ph = tri ? paso * 1.3 : paso * 0.44;
    [-1, 1].forEach(function (l) {
      var x = l < 0 ? cx - hueco / 2 - an : cx + hueco / 2, xp = l < 0 ? cx - hueco / 2 - 0.5 - pw : cx + hueco / 2 + 0.5, i;
      p.r(x, y, an, F * paso, 'm');
      for (i = j; i < F; i += j) p.l(x, y + i * paso, x + an, y + i * paso, tri ? 'm' : 'f');
      for (i = 0; i < F; i += j) p.r(xp, y + (i + j / 2) * paso - ph / 2, pw, ph, 'n');
    });
  }

  /* ---- medición y acometida ---- */
  /* MEDICIÓN — Siemens verificado (agosto 2026)
       Socket 200A ringless UAT417-XGF ....... 15" x 12"
       Meter combo MC0816 (8/16) ............. 24½" x 16½"
       Meter combo MC4040 SECW (40/40) ....... 32¼" x 21" */
  // (D24) `sub`: segundo renglón, más chico. «METER 320A» en uno solo cruzaba la caja
  function meterCan(alto, ancho, rotulo, sub) {
    var p = new Mano(), t = -alto / 2, r = sub ? 5.3 : 4.4, cy = t + r + (sub ? 1.1 : 0.7), kwh;
    hub(p, 0, t, ancho * 0.2); kwh = caratula(p, 0, cy, r);
    p.l(-ancho / 2, cy + r + 1.3, ancho / 2, cy + r + 1.3, 'f');                                  // la tapa, que se quita por abajo
    if (!sub) p.r(-1, alto / 2 - 0.9, 2, 0.5, 'n');
    return R(-ancho / 2, t, ancho, alto, 0.5) + p.s() + kwh +
      (sub ? T(0, 6, 3.2, rotulo, { bold: true }) + T(0, 9.2, 2.6, sub) : T(0, alto / 2 - alto * 0.10, Math.min(ancho * 0.235, 5), rotulo, { bold: true }));
  }
  S.riser_meter = { name: 'Meter Can 200A — Siemens UAT417 (15"×12")', short: 'Meter Can',
    cat: 'riser', layer: 'electrical', w: 18, h: 24, svg: meterCan(15, 12, 'METER') };

  S.riser_meter_320 = { name: 'Meter Can 320A/400A (21"×15", oficio)', short: 'Meter 320A',
    cat: 'riser', layer: 'electrical', w: 21, h: 27, svg: meterCan(21, 15, 'METER', '320A') };

  // combo = socket arriba + load center abajo, con su main y sus breakers. El de 40/40 es más ancho: el medidor a la izquierda y los breakers a la derecha
  function meterCombo(alto, ancho, rotulo, sub) {
    var p = new Mano(), hx = ancho / 2, hy = alto / 2, kwh;
    if (sub) {
      var xd = -0.3, xm = (xd - hx) / 2, xb = (xd + hx) / 2;
      hub(p, xm, -hy, 2.9); kwh = caratula(p, xm, -hy + 5.6, 4.5);
      p.l(xd, -hy, xd, hy, 'm'); p.l(-hx, -hy + 11.8, xd, -hy + 11.8, 'm');
      p.r(-hx + 0.9, -hy + 12.8, xd + hx - 1.8, alto - 13.8, 'f'); p.r(xm - 1, hy - 2.6, 2, 0.6, 'n');
      p.r(xd + 0.9, -hy + 1, hx - xd - 1.8, alto - 2, 'f');
      if (PANEL_ABIERTO) { breaker(p, xb - 2.4, -hy + 2, 4.8, 3.6, true); filasBrk(p, xb, -hy + 6.6, 3.5, 0.9, 40, 1.17); }
      else { bisagras(p, hx - 0.9, -hy + 1, alto - 2, 3); manilla(p, xd + 2, 1, 3.4); placa(p, xb - 2.6, -hy + 3.4, 5.6, 4.4, 2); }      // su puerta, cerrada
      return R(-hx, -hy, ancho, alto, 0.5) + p.s() + kwh + T(nR(xm), 4.6, 3, rotulo, { bold: true }) + T(nR(xm), 8.2, 2.6, sub);
    }
    var yd = -hy + 10.2;
    hub(p, 0, -hy, 2.6); kwh = caratula(p, 0, -hy + 4.8, 4.1);
    p.l(-hx, yd, hx, yd, 'm'); p.r(-hx + 1.2, yd + 0.9, ancho - 2.4, hy - yd - 1.8, 'f');
    if (PANEL_ABIERTO) { breaker(p, -2.4, yd + 1.5, 4.8, 2.7, true); filasBrk(p, 0, yd + 4.7, 3.6, 0.9, 8, 1.25); }
    else { bisagras(p, -hx + 1.2, yd + 0.9, hy - yd - 1.8, 2); manilla(p, hx - 2.8, yd + 5, 3); placa(p, -4.4, yd + 2.4, 6.4, 3.6, 2); }      // su puerta, cerrada
    return R(-hx, -hy, ancho, alto, 0.5) + p.s() + kwh + T(0, hy - 1.8, Math.min(ancho * 0.175, 4.6), rotulo, { bold: true });
  }
  S.riser_meter_main = { name: 'Meter Combo 200A 8/16 — Siemens MC0816 (24½"×16½")', short: 'Meter Combo',
    cat: 'riser', layer: 'electrical', w: 22, h: 34, svg: meterCombo(24.5, 16.5, 'MAIN') };

  S.riser_meter_main40 = { name: 'Meter Combo 200A 40/40 — Siemens MC4040 SECW (32¼"×21")', short: 'Meter Combo 40',
    cat: 'riser', layer: 'electrical', w: 27, h: 42, svg: meterCombo(32.25, 21, 'MAIN', '40/40') };

  S.riser_ct = { name: 'CT Cabinet 36"×36" (oficio)', short: 'CT Cabinet',
    cat: 'riser', layer: 'electrical', w: 42, h: 48,
    svg: (function () {
      var p = new Mano();
      p.r(-16.3, -16.3, 32.6, 32.6, 'm'); bisagras(p, -16.3, -16.3, 32.6, 3); manilla(p, 14, 2, 5);
      [-8.4, 0, 8.4].forEach(function (x) { p.c(x, -4, 3.3, 'm'); p.c(x, -4, 1, 'n'); p.l(x, -12.4, x, -7.3, 'm'); p.l(x, -0.7, x, 4.4, 'm'); });      // los tres CT, cada uno en su barra
      return R(-18, -18, 36, 36) + p.s() + T(0, 11.6, 5.4, 'CT', { bold: true });
    })() };

  /* WEATHERHEAD (Edgar, 31/08). Se probo redibujarlo como tuberia rigida a
     doble linea, con campana y service drop, y NO le gusto: "me gusta mas
     como se veia antes". Vuelve el original tal cual. Y sin rotulo: el
     nombre debajo estorbaba al armar el riser. */
  S.riser_wh = { name: 'Weatherhead / Service Drop', short: 'Weatherhead',
    cat: 'riser', layer: 'electrical', w: 22, h: 60,
    svg: '<path d="M0,28 L0,-16" stroke-width="0.8"/>' +
      '<path d="M0,-16 Q0,-28 10,-26" stroke-width="0.75"/>' + L(-6, -20, 6, -25, 0.5) };

  /* MASTIL SOLO: el tramo de tuberia rigida vertical, para entre el meter y
     el gutter o subiendo por la pared. Sin rotulo. */
  S.riser_mast = { name: 'Rigid Conduit / Mast 2" RMC (tramo 36")', short: 'Mast RMC',
    cat: 'riser', layer: 'electrical', w: 4.5, h: 38,
    svg: (function () {
      var r = 2.375 / 2;
      return L(-r, -18, -r, 18, 0.55) + L(r, -18, r, 18, 0.55);
    })() };

  /* ---- distribución ---- */
  /* PANELES — Siemens PL/ES verificado (agosto 2026)
       125A 8/16 3R ....... 14¾" x 12⅛"
       100A 12/24 T1 ...... 18"   x 14⅜"
       100A 12/24 3R ...... 23"   x 14¼"
       200A 20/40 3R ...... 28.6" x 14.4"
       200A 30/40 3R ...... 36.6" x 14.4"
       400A 42/20 3R ...... 47"   x 20"     */
  /* o.esp: sus espacios · o.v480: panelboard de 480 V, con su marco, breakers de tres polos y el triángulo de alto voltaje · o.intlk, o.smart: el que trae
     el interlock del generador y el inteligente. Los dos renglones van abajo, y los breakers llegan hasta ellos */
  function loadCenter(alto, ancho, rotulo, sub, o) {
    var p = new Mano(), hx = ancho / 2, hy = alto / 2, tam = Math.min(ancho * 0.19, 3.4), t2 = Math.min(ancho * 0.185, o.v480 ? 2.9 : 3.4), m = o.v480 ? 1.6 : 0.9;
    var y2 = hy - (o.v480 ? 2.9 : 1.9), y1 = sub ? y2 - t2 * 0.72 - 1.2 : hy - 2, y0 = -hy + m + 1, yf = y1 - tam * 0.72 - 1.4 - (o.intlk ? 3.4 : 0), F = Math.ceil(o.esp / 2), an = ancho * 0.25, mh, mw = ancho * (o.v480 ? 0.32 : 0.34), sep, paso, h, x, y;
    var letras = (o.intlk ? T(0, nR(y1 - tam * 0.72 - 1.2), nR(tam), 'INTLK', { bold: true }) : '') + T(0, nR(y1), nR(tam), rotulo, { bold: true }) + (sub ? T(0, nR(y2), nR(t2), sub) : '');
    if (o.v480) { p.r(-hx + m, -hy + m, ancho - 2 * m, alto - 2 * m, 'm'); tornillos(p, -hx, -hy, ancho, alto, 0.8); }      // el marco, atornillado
    else tornillos(p, -hx, -hy, ancho, alto, 0.8);
    if (!PANEL_ABIERTO) {
      h = yf + 0.4 - y0;      // la puerta termina encima de los letreros
      p.r(-hx + m + 0.9, y0, ancho - 2 * m - 1.8, h, 'm'); bisagras(p, -hx + m + 0.9, y0, h, alto > 40 ? 3 : 2); manilla(p, hx - m - 2.4, y0 + h * 0.6, Math.min(3.4, h * 0.34));
      placa(p, -ancho * 0.2, y0 + h * 0.1, ancho * 0.36, Math.min(5, h * 0.18), 2); if (o.v480) peligro(p, 0, y0 + h * 0.42, 5);
      if (o.smart) { y = y0 + h * 0.5; p.c(0, y, 0.45, 'n'); [1.2, 2.2, 3.2].forEach(function (a) { p.d(['M', -a, y - a * 0.75, 'q', a, -a * 0.7, 2 * a, 0], 'm'); }); }      // el inteligente, con su wifi en la puerta
      return R(-hx, -hy, ancho, alto) + p.s() + letras;
    }
    if (o.smart) {      // arriba, su pantallita con el wifi
      p.r(-ancho * 0.3, y0, ancho * 0.6, 3.6, 'm', 0.4); p.c(ancho * 0.15, y0 + 2.75, 0.4, 'n'); p.l(-ancho * 0.24, y0 + 1.8, -ancho * 0.05, y0 + 1.8, 'm');
      [1, 1.9].forEach(function (a) { p.d(['M', ancho * 0.15 - a, y0 + 2.75 - a * 0.75, 'q', a, -a * 0.7, 2 * a, 0], 'm'); }); y0 += 4.6;
    }
    mh = Math.min(alto * 0.13, o.v480 ? 7 : 5.4); sep = o.intlk ? 3 : Math.min(1.2, alto * 0.03); paso = Math.min(o.v480 ? 2 : 1.5, (yf - y0 - mh - sep) / F); h = mh + sep + F * paso; y = y0 + (yf - y0 - h) * 0.4;
    x = an + 0.45 + (o.v480 ? 1.2 : 0.7);
    p.r(-x, y - 0.7, 2 * x, h + 1.4, 'f'); breaker(p, -mw / 2, y, mw, mh, true);                         // el chasis y el main
    if (o.intlk) { p.r(-an * 0.95, y + mh + 0.6, an * 1.9, sep - 1.2, 'm', 0.3); p.r(-an * 0.6, y + mh + 1.2, an * 0.5, sep - 2.4, 'n'); p.r(an * 0.1, y + mh + 1.2, an * 0.5, sep - 2.4, 'n'); }      // la chapa que corre: o el main, o el generador
    filasBrk(p, 0, y + mh + sep, an, 0.9, o.esp, paso, o.v480);
    if (hx - x > 2.4) [-1, 1].forEach(function (l) { p.r(l * (hx - m + x) / 2 - 0.4, y + mh + sep, 0.8, Math.min(F * paso, 20), 'f'); });      // neutro y tierra
    if (o.v480 && yf - y - h > 5) peligro(p, 0, (yf + y + h + 0.7) / 2, 3.6);
    return R(-hx, -hy, ancho, alto) + p.s() + letras;
  }
  S.riser_panel_125 = { name: 'Panel 125A 8/16 — Siemens PL 3R (14¾"×12⅛")', short: 'Panel 125A',
    cat: 'riser', layer: 'electrical', w: 14, h: 17, svg: loadCenter(14.75, 12.125, 'PANEL', '', { esp: 8 }) };

  S.riser_subpanel = { name: 'Subpanel 100A 12/24 — Siemens PL Tipo 1 (18"×14⅜")', short: 'Sub (riser)',
    cat: 'riser', layer: 'electrical', w: 20, h: 28, svg: loadCenter(18, 14.375, 'SUB', '', { esp: 12 }) };

  S.riser_panel_100 = { name: 'Panel 100A 12/24 — Siemens PL 3R (23"×14¼")', short: 'Panel 100A',
    cat: 'riser', layer: 'electrical', w: 20, h: 33, svg: loadCenter(23, 14.25, 'PANEL', '100A', { esp: 12 }) };

  S.riser_panel = { name: 'Panel 200A 20/40 — Siemens PL 3R (28.6"×14.4")', short: 'Panel 200A',
    cat: 'riser', layer: 'electrical', w: 20, h: 39, svg: loadCenter(28.6, 14.4, 'PANEL', '120/240V', { esp: 20 }) };

  S.riser_panel_200_30 = { name: 'Panel 200A 30/40 — Siemens PL 3R (36.6"×14.4")', short: 'Panel 200A 30sp',
    cat: 'riser', layer: 'electrical', w: 20, h: 47, svg: loadCenter(36.6, 14.4, 'PANEL', '200A 30sp', { esp: 30 }) };

  S.riser_panel_400 = { name: 'Panel 400A 42/20 — Siemens PL 3R (47"×20")', short: 'Panel 400A',
    cat: 'riser', layer: 'electrical', w: 26, h: 58, svg: loadCenter(47, 20, 'PANEL', '400A', { esp: 42 }) };

  /* GUTTER / WIREWAY en las dos posiciones (Edgar, 30/08: "gutter hazme uno
     vertical y uno horizontal"). En obra va de las dos maneras: vertical
     bajando del meter a los paneles, y horizontal corriendo por encima de una
     fila de disconnects. Girar el símbolo también valdría, pero teniéndolos
     los dos no hay que acordarse. Las rayas son las juntas de los tramos. */
  function wireway(largo, lado, vertical) {
    var an = vertical ? lado : largo, al = vertical ? largo : lado, p = new Mano(), l = largo / 2, a = lado / 2, i, t;
    var raya = function (u1, v1, u2, v2, g) { if (vertical) p.l(v1, u1, v2, u2, g); else p.l(u1, v1, u2, v2, g); }, punto = function (u) { p.c(vertical ? 0 : u, vertical ? u : 0, 0.4, 'n'); };
    raya(-l, -a + 0.9, l, -a + 0.9); raya(-l, a - 0.9, l, a - 0.9);      // la pestaña de la tapa
    for (i = 1; i <= 2; i++) { t = -l + largo * (i / 3); raya(t, -a, t, a, 'm'); }      // juntas cada tercio
    for (i = 0; i < 3; i++) { punto(-l + largo * (i + 0.16) / 3); punto(-l + largo * (i + 0.84) / 3); }
    return R(-an / 2, -al / 2, an, al) + p.s();   // sin rotulo: el nombre estorbaba al armar el riser
  }
  S.riser_gutter = { name: 'Gutter / Wireway 6×6×36 — VERTICAL (oficio)', short: 'Gutter vert.',
    cat: 'riser', layer: 'electrical', w: 10, h: 40, svg: wireway(36, 6, true) };

  S.riser_gutter_h = { name: 'Gutter / Wireway 6×6×36 — HORIZONTAL (oficio)', short: 'Gutter horiz.',
    cat: 'riser', layer: 'electrical', w: 40, h: 10, svg: wireway(36, 6, false) };

  S.riser_jbox = { name: 'Junction Box 12×12 (oficio)', short: 'J-Box (riser)',
    cat: 'riser', layer: 'electrical', w: 14.5, h: 20, bx: 0, by: 3,
    svg: (function () { var p = new Mano(); p.r(-5.1, -5.1, 10.2, 10.2, 'm', 0.3); tornillos(p, -5.1, -5.1, 10.2, 10.2, 1.3, 0.42); p.c(0, 0, 1.9, 'f'); return R(-6, -6, 12, 12) + p.s(); })() +
      T(0, 10.2, 3.4, 'J-BOX', { bold: true }) };

  /* ---- desconectivos: el tamaño ES el amperaje ---- */
  // la puerta con su mirilla (se ven las tres cuchillas), su etiqueta y, al lado, la palanca arriba: ON
  function safetySwitch(alto, ancho, pv) {
    var p = new Mano(), hx = ancho / 2, hy = alto / 2, i = Math.max(0.65, ancho * 0.06), g = Math.max(0.75, Math.min(1.45, ancho * 0.066)), q = Math.max(3, alto * 0.24), yp = -alto * 0.02, dw = ancho - 2 * i, k;
    // el rótulo, adentro; en el chico no cabe y se pone debajo
    var tam = Math.max(3.2, Math.min(ancho * 0.26, 4.6)), dentro = ancho > 8, yl = hy - i - Math.max(2, alto * 0.055);
    if (dentro) tam = Math.min(tam, (dw - 0.9) / 2.39);
    p.r(-hx + i, -hy + i, dw, alto - 2 * i, 'm', 0.3);
    p.r(hx, yp - g * 0.4, g * 1.5, g * 2.6, 'm'); p.r(hx + g * 0.5, yp - q * 0.55, g * 0.55, q * 0.55 - g * 0.4, 'n'); p.r(hx + g * 0.2, yp - q, g * 1.15, q * 0.5, 'n', g * 0.4);
    if (ancho > 8) {
      p.r(-ancho * 0.25, -hy + alto * 0.12, ancho * 0.5, alto * 0.2, 'm', 0.3);
      for (k = -1; k <= 1; k++) p.l(k * ancho * 0.13, -hy + alto * 0.15, k * ancho * 0.13, -hy + alto * 0.29, 'm');
      if (!pv) placa(p, -ancho * 0.25, -hy + alto * 0.4, ancho * 0.5, alto * 0.13, 2); if (ancho > 10) bisagras(p, -hx + i, -hy + i, (alto - 2 * i) * 0.8, alto > 40 ? 3 : 2);
      p.r(-ancho * 0.06, hy - i - Math.max(1.1, alto * 0.026), ancho * 0.12, Math.max(0.5, alto * 0.012), 'n');      // el pestillo del candado
    } else { placa(p, -ancho * 0.24, -hy + alto * 0.2, ancho * 0.48, alto * 0.22, 1); p.r(-0.5, hy - i - 1.1, 1, 0.5, 'n'); }
    return R(-hx, -hy, ancho, alto) + p.s() + (pv ? T(0, nR(yl - tam - 0.6), nR(tam), 'PV', { bold: true }) : '') + T(0, nR(dentro ? yl : hy + tam * 1.35), nR(tam), 'DISC', { bold: true });
  }
  function disc(clave, nombre, corto, alto, ancho) {
    S[clave] = { name: nombre, short: corto, cat: 'riser', layer: 'electrical',
      w: ancho + 6, h: alto + 12, svg: safetySwitch(alto, ancho) };
  }
  disc('riser_disc60',  'Disconnect ≤100A — 60A GD 3R Siemens (8.6"×5.4")', 'Disc ≤100A', 8.6, 5.4);
  disc('riser_disc100', 'Disconnect 100–150A — 100A GD Siemens (17"×9")',   'Disc 100–150A', 17, 9);
  // el de siempre conserva su clave: 200A es el que más se usa en casa
  S.riser_disc = { name: 'Disconnect 200–250A — 200A GD Siemens (25"×11½")', short: 'Disc 200–250A',
    cat: 'riser', layer: 'electrical', w: 17.5, h: 37, svg: safetySwitch(25, 11.5) };
  disc('riser_disc400', 'Disconnect 400A — HF365R HD 3R Siemens (45.3"×22.4")', 'Disc 400A', 45.3, 22.4);
  disc('riser_disc600', 'Disconnect >400A — 600A HD 3R (57"×26", estimado)',    'Disc >400A', 57, 26);

  /* ---- respaldo y generación ---- */
  /* ATS — Generac verificado (agosto 2026)
       RXSW100A3 / 150A3 / 200A3 ..... 30" x 13½"  (mismo cajón los tres)
       RTSW400A3 ..................... 48" x 21.8"  */
  function atsCaja(alto, ancho, rotulo) {
    var p = new Mano(), hx = ancho / 2, hy = alto / 2, k = ancho / 13.5, i = 0.9 * k, y = -hy + 2.6 * k, tam = Math.min(ancho * 0.27, 4.8), t2 = Math.min(ancho * 0.20, 4.2), j;
    p.r(-hx + i, -hy + i, ancho - 2 * i, alto - 2 * i, 'm', 0.4); bisagras(p, -hx + i, -hy + i, alto - 2 * i, 2);
    p.r(-3.9 * k, y, 7.8 * k, 4.6 * k, 'm', 0.4); p.r(-3.1 * k, y + 0.8 * k, 3.9 * k, 3 * k, 'f'); p.l(-2.5 * k, y + 1.8 * k, 0.2 * k, y + 1.8 * k); p.l(-2.5 * k, y + 2.8 * k, -0.6 * k, y + 2.8 * k);      // el control, con su pantalla
    for (j = 0; j < 2; j++) p.r(1.6 * k, y + (0.9 + j * 1.6) * k, 1.6 * k, 1.1 * k, 'f');
    for (j = -1; j <= 1; j++) p.c(j * 2.5 * k, y + 6.4 * k, 0.55 * k, j < 0 ? 'n' : 'f');      // las luces: normal, emergencia
    y = -alto * 0.14 + 2.2 * k + tam * 0.72;
    p.c(0, y + 3.3 * k, 2.3 * k, 'm'); p.d(['M', -1.4 * k, y + 4.4 * k, 'L', 1.1 * k, y + 1.9 * k, 'L', 1.6 * k, y + 2.4 * k, 'L', -0.9 * k, y + 4.9 * k, 'z'], 'n');      // el selector
    manilla(p, hx - i - 1.5 * k, alto * 0.06, 3.4 * k);
    return R(-hx, -hy, ancho, alto) + p.s() + T(0, nR(-alto * 0.14 + tam * 0.72 + 0.6 * k), nR(tam), 'ATS', { bold: true }) + T(0, nR(hy - i - 1.1 * k), nR(t2), rotulo, { bold: true });
  }
  S.riser_ats = { name: 'ATS 100–200A — Generac RXSW (30"×13½")', short: 'ATS 200A',
    cat: 'riser', layer: 'electrical', w: 19, h: 40, svg: atsCaja(30, 13.5, '200A') };

  S.riser_ats400 = { name: 'ATS 400A — Generac RTSW400A3 (48"×21.8")', short: 'ATS 400A',
    cat: 'riser', layer: 'electrical', w: 28, h: 60, svg: atsCaja(48, 21.8, '400A') };

  S.riser_gen = { name: 'Standby Generator 22kW (planta 48"×25", oficio)', short: 'Generator',
    cat: 'riser', layer: 'electrical', w: 54, h: 40,
    svg: (function () {      // la cabina, de frente: la tapa, la toma de aire, la puerta y la salida con su escape
      var p = new Mano();
      p.l(-24, -8.4, 24, -8.4, 'm'); p.r(-1.6, -9, 3.2, 1.2, 'n'); p.l(-24, 10.3, 24, 10.3, 'm');
      p.l(-8.6, -8.4, -8.6, 10.3, 'm'); p.l(8.6, -8.4, 8.6, 10.3, 'm');
      rejilla(p, -21.6, -6.4, 10.6, 14.6, 2.1, 'm'); p.r(11.2, -6.2, 10.4, 7.4, 'm'); aletas(p, 11.2, -6.2, 10.4, 7.4, 1.75); p.c(16.4, 5.4, 2, 'm'); p.c(16.4, 5.4, 0.9, 'n');
      p.c(0, -0.6, 4.4, 'm'); placa(p, -4.6, 5.4, 9.2, 2.8, 1);
      return R(-24, -12.5, 48, 25, 2) + p.s() + T(0, 1.5, 5.8, 'G', { bold: true });
    })() + T(0, 17.2, 4.2, 'GENERATOR', { bold: true }) };

  S.riser_bat = { name: 'Battery / ESS (45"×29", oficio)', short: 'Battery ESS',
    cat: 'riser', layer: 'electrical', w: 35, h: 58,
    svg: (function () {      // el control arriba y dos módulos, cada uno con su batería
      var p = new Mano();
      p.l(-14.5, -15.4, 14.5, -15.4, 'm'); p.r(-11.6, -20.4, 9, 3, 'f'); p.c(7.4, -18.9, 0.7, 'n'); p.c(10.6, -18.9, 0.7, 'f');
      [-15.4, -0.9].forEach(function (y) { p.l(-14.5, y + 14.5, 14.5, y + 14.5, 'm'); p.r(-8.4, y + 3.4, 15, 7.6, 'm', 0.5); p.r(6.8, y + 5.4, 1.4, 3.6, 'n'); p.l(-5.4, y + 7.2, -2, y + 7.2, 'm'); p.l(-3.7, y + 5.5, -3.7, y + 8.9, 'm'); p.l(0.6, y + 7.2, 4, y + 7.2, 'm'); });
      return R(-14.5, -22.5, 29, 45, 1.5) + p.s() + T(0, 19.9, 4.6, 'ESS', { bold: true });
    })() };

  S.riser_pv = { name: 'Solar Inverter PV (26"×17", oficio)', short: 'PV Inverter',
    cat: 'riser', layer: 'electrical', w: 23, h: 38,
    svg: (function () {      // la pantalla con la curva del día, sus luces y, abajo, el desconectivo de DC y las prensas
      var p = new Mano(), i;
      p.r(-5.6, -10.8, 11.2, 7, 'm', 0.5); p.l(-4.4, -5.2, 4.4, -5.2); p.d(['M', -4.2, -5.3, 'Q', 0, -14, 4.2, -5.3], 'm');
      for (i = -1; i <= 1; i++) { p.c(i * 2.6, -1.8, 0.5, i ? 'f' : 'n'); }
      p.l(-8.5, 6.4, 8.5, 6.4, 'm'); p.c(-4.6, 9.7, 1.8, 'm'); p.l(-4.6, 8.4, -4.6, 11, 'm'); p.r(0, 8.2, 5.8, 3, 'f');
      for (i = 0; i < 4; i++) p.r(-5.7 + i * 3.2, 13, 1.7, 1.5, 'f');
      return R(-8.5, -13, 17, 26, 1) + p.s() + T(0, 4.2, 4, 'PV INV', { bold: true });
    })() };

  /* ---- otros ---- */
  S.riser_xfmr = { name: 'Transformer 75kVA (30"×24", oficio)', short: 'Transformer',
    cat: 'riser', layer: 'electrical', w: 18, h: 38, bx: 0, by: 4,
    svg: C(0, -6, 8) + C(0, 6, 8) + T(0, 21, 5, 'XFMR', { bold: true }) };

  /* ===================== 480 V (Edgar, 04/09) =====================
     "Crea un transformador y panelboards de 480, pero créalos en la parte de
      riser, porque lo que quería es que todo fuera como riser… y también el
      VFD, manteniendo ese estilo."
     O sea: CAJONES A MEDIDA REAL como el resto de la pestaña 🔌 Riser, no la
     simbología de wiring diagram. Las medidas son las típicas del oficio
     (marcadas 'oficio'): confírmalas contra la hoja del fabricante antes de
     dimensionar un cuarto eléctrico. */
  // seco, de piso: la tapa, las rejillas de arriba, el aviso con su placa y, abajo, lo suyo
  function xfmrBox(alto, ancho, kva) {
    var p = new Mano(), hx = ancho / 2, hy = alto / 2, tam = Math.min(ancho * 0.17, 4), t2 = Math.min(ancho * 0.165, 3.43), y1 = hy - 2.2 - t2 * 0.72 - 1.2, ya = y1 - tam * 0.72 - 1.3, yr = -hy + 3.2, m = ancho * 0.09, rw = (ancho - 3 * m) / 2, t = Math.min(5.4, alto * 0.14), rh = ya - t - 1.8 - yr, x;
    p.l(-hx, -hy + 1.6, hx, -hy + 1.6, 'm'); p.l(-hx, hy - 1.1, hx, hy - 1.1, 'f');
    for (x = 0; x < 2; x++) rejilla(p, -hx + m + x * (rw + m), yr, rw, rh, 1.9, 'm');
    p.l(-hx, yr + rh + 0.9, hx, yr + rh + 0.9, 'f'); p.l(-hx, ya + 0.3, hx, ya + 0.3, 'f');
    peligro(p, -ancho * 0.25, ya - t / 2 - 0.2, t * 0.86); placa(p, -ancho * 0.08, ya - t * 0.9, ancho * 0.42, t * 0.72, 2);
    return R(-hx, -hy, ancho, alto) + p.s() + T(0, nR(y1), nR(tam), 'XFMR', { bold: true }) + T(0, nR(hy - 2.2), nR(t2), kva);
  }
  // el variador: por donde respira, el teclado con su pantalla y su placa
  function vfdBox(alto, ancho, hp) {
    var p = new Mano(), hx = ancho / 2, hy = alto / 2, tam = Math.min(ancho * 0.24, 4.2), y2 = hy - 1.3 - ancho * 0.03, y1 = y2 - tam * 0.78 * 0.72 - 0.9, ya = y1 - tam * 0.72 - 0.9, k = ancho / 10, yk = -hy + 2.6 * k, kh = Math.min(6 * k, ya - yk), j;
    rejilla(p, -hx + 1.3 * k, -hy + 0.3, ancho - 2.6 * k, 2 * k, 1.05 * k, 'f'); p.l(-hx, ya + 0.1, hx, ya + 0.1, 'f');
    p.r(-3 * k, yk, 6 * k, kh - 0.8, 'm', 0.4); p.r(-2.3 * k, yk + 0.6 * k, 4.6 * k, kh * 0.4, 'f');
    p.d(['M', -1.7 * k, yk + 0.6 * k + kh * 0.2, 'q', 0.85 * k, -kh * 0.3, 1.7 * k, 0, 'q', 0.85 * k, kh * 0.3, 1.7 * k, 0], 'm');
    for (j = -1; j <= 1; j++) p.c(j * 1.7 * k, yk + kh * 0.72, 0.42 * k, j ? 'f' : 'n');
    return R(-hx, -hy, ancho, alto, 0.4) + p.s() + T(0, nR(y1), nR(tam), 'VFD', { bold: true }) + T(0, nR(y2), nR(tam * 0.78), hp);
  }
  // transformadores secos 480 → 208Y/120 (medidas típicas de uso general)
  S.riser_xfmr_30_480 = { name: 'Transformer 30kVA 480→208Y/120 (30"×22", oficio)', short: 'XFMR 30kVA',
    cat: 'riser', layer: 'electrical', w: 28, h: 41, svg: xfmrBox(30, 22, '30kVA 480V') };
  S.riser_xfmr_45_480 = { name: 'Transformer 45kVA 480→208Y/120 (34"×24", oficio)', short: 'XFMR 45kVA',
    cat: 'riser', layer: 'electrical', w: 30, h: 45, svg: xfmrBox(34, 24, '45kVA 480V') };
  S.riser_xfmr_75_480 = { name: 'Transformer 75kVA 480→208Y/120 (40"×28", oficio)', short: 'XFMR 75kVA',
    cat: 'riser', layer: 'electrical', w: 34, h: 51, svg: xfmrBox(40, 28, '75kVA 480V') };
  S.riser_xfmr_112_480 = { name: 'Transformer 112.5kVA 480→208Y/120 (46"×32", oficio)', short: 'XFMR 112kVA',
    cat: 'riser', layer: 'electrical', w: 38, h: 57, svg: xfmrBox(46, 32, '112kVA 480V') };
  // panelboards de 277/480 V, 3 fases 4 hilos (cajón de 20" salvo el de 600A)
  S.riser_panel_480_100 = { name: 'Panelboard 100A 277/480V 18ckt (50"×20", oficio)', short: 'Panel 100A 480V',
    cat: 'riser', layer: 'electrical', w: 26, h: 61, svg: loadCenter(50, 20, 'PANEL', '100A 480V', { esp: 18, v480: 1 }) };
  S.riser_panel_480_225 = { name: 'Panelboard 225A 277/480V 30ckt (62"×20", oficio)', short: 'Panel 225A 480V',
    cat: 'riser', layer: 'electrical', w: 26, h: 73, svg: loadCenter(62, 20, 'PANEL', '225A 480V', { esp: 30, v480: 1 }) };
  S.riser_panel_480_400 = { name: 'Panelboard 400A 277/480V 42ckt (74"×20", oficio)', short: 'Panel 400A 480V',
    cat: 'riser', layer: 'electrical', w: 26, h: 85, svg: loadCenter(74, 20, 'PANEL', '400A 480V', { esp: 42, v480: 1 }) };
  S.riser_panel_480_600 = { name: 'Panelboard 600A 277/480V 42ckt MCB (86"×24", oficio)', short: 'Panel 600A 480V',
    cat: 'riser', layer: 'electrical', w: 30, h: 97, svg: loadCenter(86, 24, 'PANEL', '600A 480V', { esp: 42, v480: 1 }) };
  // variadores de frecuencia, NEMA 1 de pared (por caballaje a 480 V)
  S.riser_vfd_10 = { name: 'VFD hasta 10HP 480V (18"×10", oficio)', short: 'VFD 10HP',
    cat: 'riser', layer: 'electrical', w: 16, h: 29, svg: vfdBox(18, 10, '≤10 HP') };
  S.riser_vfd_25 = { name: 'VFD hasta 25HP 480V (24"×12", oficio)', short: 'VFD 25HP',
    cat: 'riser', layer: 'electrical', w: 18, h: 35, svg: vfdBox(24, 12, '≤25 HP') };
  S.riser_vfd_50 = { name: 'VFD hasta 50HP 480V (34"×16", oficio)', short: 'VFD 50HP',
    cat: 'riser', layer: 'electrical', w: 22, h: 45, svg: vfdBox(34, 16, '≤50 HP') };

  S.riser_padmount = { name: 'Pad-mount Transformer (planta 60"×48", utility)', short: 'Pad-mount',
    cat: 'riser', layer: 'electrical', w: 62, h: 59, bx: 0, by: 4.5, ajeno: 1,      // lo pone la compañía (27/12): no se cobra
    svg: (function () {      // el cajón verde de la compañía, de frente: la tapa, las dos puertas con su aviso y el candado
      var p = new Mano();
      p.l(-30, -19.4, 30, -19.4, 'm'); p.l(-30, 21, 30, 21, 'm');
      p.r(-27.8, -16.8, 27.3, 35.4, 'm'); p.r(0.5, -16.8, 27.3, 35.4, 'm'); bisagras(p, -27.8, -16.8, 35.4, 3); bisagras(p, 27.8, -16.8, 35.4, 3);
      peligro(p, -14, -4.6, 9); peligro(p, 14, -4.6, 9); placa(p, 8.4, 4.6, 11.2, 5.6, 2); manilla(p, 3.4, 1, 6); p.r(2.2, 5.6, 2.4, 2.6, 'n', 0.4);
      return R(-30, -24, 60, 48, 2) + p.s();
    })() + T(0, 30.2, 5, 'PAD-MOUNT XFMR', { bold: true }) };

  S.riser_ev = { name: 'EV Charger (14"×8", oficio)', short: 'EV',
    cat: 'riser', layer: 'electrical', w: 14, h: 24,
    svg: (function () {      // el cargador con su cable y su pistola colgada
      var p = new Mano();
      p.r(-2.6, -5.6, 5.2, 2.6, 'm', 0.5); p.c(0, 1.9, 2.9, 'm');
      p.d(['M', 2.9, 7, 'C', 2.9, 9, 5.9, 9, 5.9, 6.4, 'L', 5.9, 2.1], 'g'); p.d(['M', 5.1, 2.1, 'L', 4.9, -0.8, 'L', 4.6, -2.6, 'L', 6.8, -2.6, 'L', 6.8, -0.6, 'L', 6.6, 2.1, 'z'], 'm');
      return R(-4, -7, 8, 14, 1.4) + p.s();
    })() + rayoEV(0, 1.9, 0.46) + T(0, 11, 3.6, 'EV', { bold: true }) };

  S.riser_pool = { name: 'Pool Panel / Time Clock (20"×12", oficio)', short: 'Pool Panel',
    cat: 'riser', layer: 'electrical', w: 18, h: 32,
    svg: (function () {      // el reloj arriba y sus breakers abajo
      var p = new Mano(), i;
      p.r(-5.1, -9.1, 10.2, 8.8, 'm', 0.3); p.c(0, -4.7, 3.5, 'm'); p.l(0, -4.7, 0, -7.2, 'm'); p.l(0, -4.7, 1.8, -4.7, 'm'); p.c(0, -4.7, 0.4, 'n');
      p.r(-5.1, 4, 10.2, 5.1, 'f'); for (i = 0; i < 4; i++) { p.r(-4.4 + i * 2.25, 4.8, 2, 3.5, 'm'); p.r(-3.8 + i * 2.25, 5.6, 0.8, 1.3, 'n'); }
      return R(-6, -10, 12, 20) + p.s();
    })() + T(0, 2.9, 3.4, 'POOL', { bold: true }) };

  S.riser_spd = { name: 'Surge Protector SPD (7"×4½", oficio)', short: 'SPD',
    cat: 'riser', layer: 'electrical', w: 12, h: 18,
    svg: (function () { var p = new Mano(), i; p.r(-0.7, -4.6, 1.4, 1.1, 'm'); for (i = -1; i <= 1; i++) p.c(i * 1.2, -2.2, 0.42, i ? 'f' : 'n'); return R(-2.25, -3.5, 4.5, 7, 0.4) + p.s(); })() +
      rayoEV(0, 0.9, 0.42) + T(0, 8, 3.6, 'SPD', { bold: true }) };

  /* una varilla, cortada (son de 10 pies): de `y0` a `yb`, con el corte en `ym`. Va con el contorno y no llena: lo lleno no tiene línea, y en una «existente» salía
     entera con su cable a rayas. Cada lado es su raya, desde arriba, para que las dos caigan parejas */
  function varilla(p, c, a, y0, ym, corte, yb, punta) {
    [[y0, ym - corte], [ym + corte, yb - punta]].forEach(function (t) { p.l(c - a, t[0], c + a, t[0], 'g'); p.l(c - a, t[0], c - a, t[1], 'g'); p.l(c + a, t[0], c + a, t[1], 'g'); });
    p.l(c - a, ym - corte, c + a, ym - corte, 'g'); p.d(['M', c - a, yb - punta, 'L', c, yb, 'L', c + a, yb - punta], 'g');
  }
  /* dos varillas clavadas, a `x` del centro: el suelo en `ys` con su rayado, hasta `yb`; cada una con su conector, y el cable de una a la otra. `k`: su
     tamaño */
  function varillas(p, x, ys, yb, k, orilla) {
    var yc = ys + 3.2 * k, a = 0.5 * k, ym = yc + (yb - yc) * 0.52, i;
    p.l(-orilla, ys, orilla, ys, 'm');
    for (i = -1; i <= 1; i++) [0, 1.1, 2.2].forEach(function (d) { p.l(i * x * 0.55 + (d + 0.6) * k, ys, i * x * 0.55 + (d - 0.7) * k, ys + 1.5 * k, 'f'); });
    [-x, x].forEach(function (c) {
      varilla(p, c, a, ys + 1.2 * k, ym, 0.5 * k, yb, 1.4 * k);
      p.r(c - 1.4 * k, yc - 1 * k, 2.8 * k, 2 * k, 'm');
    });
    p.d(['M', -x + 1.4 * k, yc, 'Q', 0, yc + 1.8 * k, x - 1.4 * k, yc], 'g');
  }
  /* GROUND RODS (Edgar, 31/08: "revisa lo del ground que esta exageradamente
     grande"). Tenia razon: estaba dibujado a ESCALA — 6'-0" de separacion son
     72" reales, casi tres veces el ancho de un panel de 200A, y en la hoja se
     comia el riser entero. En un riser diagram los electrodos van
     ESQUEMATICOS y la separacion se ANOTA, no se mide; el unico dibujo donde
     esos 6 pies van a escala es la planta del site. Ahora mide 30" de ancho —
     lo mismo que un panel — con la cota puesta como nota. */
  S.riser_ground = { name: 'Ground Rods (2) — esquemático, 6\'-0" anotado', short: 'Ground Rods',
    cat: 'riser', layer: 'electrical', w: 31, h: 27, bx: 0, by: -6.5,
    svg: (function () {
      // la cota de los 6'-0" con sus dos ticks, igual que en una cota de plano.
      // El rotulo va ENCIMA de la linea: en el hueco no cabia y se montaba.
      var y = -12, p = new Mano();
      varillas(p, 11, -8, 6.4, 1, 15);
      return p.s() + L(-11, y - 2, -11, y + 2, 0.4) + L(11, y - 2, 11, y + 2, 0.4) +
        L(-11, y, 11, y, 0.4) +
        T(0, y - 3, 4, "6'-0\" MIN.", { bold: true });
    })() };

  /* Los mismos electrodos A ESCALA, para cuando se dibujan en la PLANTA del
     site y los 6'-0" tienen que medir 6'-0" de verdad. */
  S.riser_ground_esc = { name: 'Ground Rods (2) — A ESCALA 6\'-0" real (site plan)', short: 'Ground Rods esc.',
    cat: 'riser', layer: 'electrical', w: 84, h: 35.5, bx: 0, by: -6,
    svg: (function () { var p = new Mano(); varillas(p, 36, -13, 11, 1.5, 41); return p.s() + T(0, -17.5, 5, "6'-0\" MIN.", { bold: true }); })() };

  S.riser_gnd_sym = { name: 'Ground Symbol', short: 'Ground',
    cat: 'riser', layer: 'electrical', w: 18, h: 22,
    svg: L(0, -10, 0, 0, 1.2) + L(-8, 0, 8, 0, 1.4) + L(-5, 4, 5, 4, 1.2) + L(-2, 8, 2, 8, 1) };

  /* ======================= SITE PLAN — UTILIDADES Y SERVICIO =======================
     (Edgar, 31/08: "debemos mejorar la app para la creacion de planos,
     especificamente site plans — crear simbologia y lineas que se usan solo
     en esos planos".)

     Hasta hoy la pestana Site tenia arboles, piscina y spa: eso es
     PAISAJISMO, no un site plan. Un site plan de electricista lleva otra
     cosa — el poste de la FPL, la acometida, el pad del transformador, el
     handhole, los postes de luz, el A/C, el tanque de LP, el pozo, el
     septico, el medidor de agua, el backflow, el hidrante — y las dos
     anotaciones que NINGUN site plan puede entregarse sin ellas: la ROSA
     DE LOS VIENTOS y la ESCALA GRAFICA.

     Todo va en pulgadas reales, como el resto de la app. Los de anotacion
     (norte, escala, bench mark) van grandes a proposito: en un site plan a
     1"=20' un simbolo de 12" no se ve. Todos se estiran por las esquinas. */

  // (D24) OJO: el dibujo, la caja y las palabras de muchos de estos se ponen más abajo, en el bloque «D24 · LA CASA…»: se cambian allí

  // ---- ANOTACION OBLIGATORIA ----

  S.site_north = { name: 'North Arrow — rosa de los vientos', short: 'Norte',
    cat: 'siteplan', layer: 'furniture', bg: 'none', w: 62, h: 100,
    svg: (function () {
      var cy = 8, R0 = 24, tip = -30, tail = 24, an = 11, hom = 8;
      // aguja de dos tonos: mitad llena, mitad hueca — la de todo surveyor
      var llena = '<polygon points="0,' + tip + ' ' + an + ',' + tail + ' 0,' + hom + ' ' +
        (-an) + ',' + tail + '" fill="#14161a" stroke="#14161a" stroke-width="0.6"/>';
      var hueca = '<polygon points="0,' + tip + ' ' + (-an) + ',' + tail + ' 0,' + hom +
        '" fill="#ffffff" stroke="#14161a" stroke-width="0.6"/>';
      var out = C(0, cy, R0, ' fill="none" stroke-width="1"') + llena + hueca;
      // las marcas de E, O y S en el aro
      out += L(-R0, cy, -R0 + 6, cy, 1) + L(R0 - 6, cy, R0, cy, 1) +
        L(0, cy + R0 - 6, 0, cy + R0, 1);
      return out + T(0, tip - 6, 14, 'N', { bold: true });
    })() };

  S.site_north_simple = { name: 'North Arrow — flecha simple', short: 'Norte simple',
    cat: 'siteplan', layer: 'furniture', bg: 'none', w: 16, h: 89, bx: 0, by: -7.5,
    svg: '<polygon points="0,-36 7,36 0,26 -7,36" fill="#14161a" stroke="none"/>' +
      T(0, -40, 12, 'N', { bold: true }) };

  /* ESCALA GRAFICA: es la unica escala que sobrevive a una fotocopia o a un
     PDF reescalado, y por eso el reviewer la exige. Cuatro tramos de 10 ft
     alternando lleno y vacio. */
  S.site_scalebar = { name: 'Graphic Scale — 0 a 40 ft (tramos de 10\')', short: 'Escala gráfica',
    cat: 'siteplan', layer: 'furniture', bg: 'none', w: 500, h: 90,
    svg: (function () {
      var u = 120, n = 4, x0 = -(u * n) / 2, h = 13, out = '';
      for (var i = 0; i < n; i++) {
        out += R(x0 + i * u, -h / 2, u, h, 0, i % 2 ? ' fill="#14161a"' : ' fill="#ffffff"');
      }
      for (var k = 0; k <= n; k++) {
        out += L(x0 + k * u, h / 2, x0 + k * u, h / 2 + 7, 0.7) +
          T(x0 + k * u, h / 2 + 24, 15, String(k * 10));
      }
      return out + T(0, -h / 2 - 10, 14, 'SCALE IN FEET', { bold: true });
    })() };

  S.site_bench = { name: 'Bench Mark / Spot Elevation', short: 'Bench Mark',
    cat: 'siteplan', layer: 'furniture', bg: 'none', w: 20, h: 20,
    svg: '<polygon points="0,-9 9,0 0,9 -9,0" fill="none" stroke-width="0.9"/>' +
      '<polygon points="0,-9 9,0 0,0" fill="#14161a" stroke="none"/>' +
      '<polygon points="0,0 -9,0 0,9" fill="#14161a" stroke="none"/>' };

  // ---- SERVICIO ELECTRICO DEL POSTE ----

  /* POSTE DE UTILIDAD: circulo con la cruz dentro, que es como lo pone la
     FPL en sus planos. El de madera es de 12" de diametro en la base. */
  function posteBase(r) {
    return C(0, 0, r, ' fill="#ffffff" stroke-width="0.9"') +
      L(-r * 0.72, -r * 0.72, r * 0.72, r * 0.72, 0.8) +
      L(-r * 0.72, r * 0.72, r * 0.72, -r * 0.72, 0.8);
  }
  S.site_pole = { name: 'Utility Pole (existente)', short: 'Poste',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 26, h: 26, svg: posteBase(9) };

  S.site_pole_new = { name: 'Utility Pole NUEVO (relleno)', short: 'Poste nuevo',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 26, h: 26,
    svg: C(0, 0, 9, ' fill="#14161a"') };

  S.site_pole_xfmr = { name: 'Pole-mounted Transformer', short: 'Xfmr en poste',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 35.5, h: 20, bx: 8, by: 0,
    svg: posteBase(9) + C(17, 0, 7.5, ' fill="#ffffff" stroke-width="0.9"') +
      C(17, 0, 4, ' fill="none" stroke-width="0.6"') + L(9, 0, 9.5, 0, 0.7) };

  S.site_pole_luz = { name: 'Pole with Street Light', short: 'Poste con luz',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 47.5, h: 20, bx: 14, by: 0,
    svg: posteBase(9) + L(9, 0, 24, 0, 0.7) +
      '<ellipse cx="30" cy="0" rx="6.5" ry="4" fill="#ffffff" stroke="#14161a" stroke-width="0.8"/>' };

  /* RETENIDA (guy wire + anchor): en el site plan se dibuja la linea del
     tirante y el ancla como una raya en cruz. */
  S.site_guy = { name: 'Guy Wire / Anchor', short: 'Retenida',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 32, h: 14,
    svg: L(-15, 0, 12, 0, 0.5) + L(12, -6, 12, 6, 1.1) + L(15, -3.5, 15, 3.5, 0.8) };

  /* PUNTO DE SERVICIO: donde la acometida aerea aterriza en la casa. */
  S.site_service_pt = { name: 'Service Point / Point of Attachment', short: 'Punto servicio',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 20, h: 20, bx: -2, by: -2,
    svg: C(0, 0, 7, ' fill="#ffffff" stroke-width="0.9"') + C(0, 0, 2.6, ' fill="#14161a"') +
      L(-11, -11, -5, -5, 0.7) };

  // ---- SUBTERRANEO ----

  S.site_handhole = { name: 'Handhole / Pull Box 17×30', short: 'Handhole',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 36, h: 24,
    svg: R(-15, -8.5, 30, 17, 1.5) + R(-12.5, -6, 25, 12, 1) +
      T(0, 2.6, 6, 'HH', { bold: true }) };

  S.site_pullbox = { name: 'Junction / Pull Box redondo 24"', short: 'Pull box',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 30, h: 30,
    svg: C(0, 0, 12, ' fill="#ffffff" stroke-width="0.9"') + C(0, 0, 9, ' fill="none" stroke-width="0.6"') +
      T(0, 3, 7, 'PB', { bold: true }) };

  S.site_trench = { name: 'Trench Marker / cruce de zanja', short: 'Zanja',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 34, h: 22,
    svg: L(-14, -7, 14, -7, 0.6) + L(-14, 7, 14, 7, 0.6) +
      L(-8, -7, -14, 7, 0.5) + L(0, -7, -6, 7, 0.5) + L(8, -7, 2, 7, 0.5) + L(14, -7, 10, 7, 0.5) };

  // ---- ILUMINACION EXTERIOR ----

  S.site_lightpole = { name: 'Light Pole / Area Light', short: 'Poste de luz',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 26.5, h: 13, bx: 7, by: 0,
    svg: C(0, 0, 5.5, ' fill="#ffffff" stroke-width="0.9"') +
      L(-5.5, -5.5, 5.5, 5.5, 0.7) + L(-5.5, 5.5, 5.5, -5.5, 0.7) +
      R(6, -5, 13, 10, 1.5) };

  S.site_lightpole2 = { name: 'Light Pole — dos cabezas', short: 'Poste 2 cabezas',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 40, h: 13,
    svg: C(0, 0, 5.5, ' fill="#ffffff" stroke-width="0.9"') +
      L(-5.5, -5.5, 5.5, 5.5, 0.7) + L(-5.5, 5.5, 5.5, -5.5, 0.7) +
      R(6, -5, 13, 10, 1.5) + R(-19, -5, 13, 10, 1.5) };

  S.site_bollard = { name: 'Bollard Light', short: 'Bollard',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 22, h: 22,
    svg: C(0, 0, 5, ' fill="#ffffff" stroke-width="0.9"') + C(0, 0, 2, ' fill="#14161a"') +
      L(-8, 0, -5.5, 0, 0.5) + L(5.5, 0, 8, 0, 0.5) + L(0, -8, 0, -5.5, 0.5) + L(0, 5.5, 0, 8, 0.5) };

  S.site_wallpack = { name: 'Wall Pack / Flood Light', short: 'Wall pack',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 26, h: 18, bx: 4, by: 0,
    svg: R(-8, -4, 16, 8, 1) + '<path d="M8,-4 L15,-8 M8,0 L16,0 M8,4 L15,8" stroke-width="0.5" fill="none"/>' };

  S.site_evped = { name: 'EV Charger Pedestal', short: 'EV pedestal',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 14, h: 20,
    svg: R(-6, -9, 12, 18, 1.5) + T(0, 3.5, 8, 'EV', { bold: true }) };

  // ---- EQUIPO MECANICO Y TANQUES ----

  S.site_ac = { name: 'A/C Condenser Pad 36×36', short: 'A/C pad',
    cat: 'siteplan', layer: 'furniture', w: 40, h: 40,
    svg: R(-18, -18, 36, 36) + C(0, 0, 13, ' fill="none" stroke-width="0.7"') +
      (function () {
        var o = '';
        for (var i = 0; i < 4; i++) {
          var a = i * Math.PI / 2 + 0.4;
          o += '<path d="M0,0 Q' + (9 * Math.cos(a)).toFixed(1) + ',' + (9 * Math.sin(a)).toFixed(1) +
            ' ' + (12.5 * Math.cos(a + 0.9)).toFixed(1) + ',' + (12.5 * Math.sin(a + 0.9)).toFixed(1) +
            '" fill="none" stroke-width="0.6"/>';
        }
        return o;
      })() };

  S.site_lp = { name: 'LP / Propane Tank 250 gal (30"×92")', short: 'Tanque LP',
    cat: 'siteplan', layer: 'furniture', w: 100, h: 40,
    svg: R(-46, -15, 92, 30, 15) + L(-46, 0, 46, 0, 0.4) +
      T(0, 3.6, 9, 'LP', { bold: true }) };

  S.site_lp_bur = { name: 'LP Tank ENTERRADO (discontinuo)', short: 'LP enterrado',
    cat: 'siteplan', layer: 'furniture', w: 100, h: 40, raya: 'ex',
    svg: R(-46, -15, 92, 30, 15) + T(0, 3.6, 9, 'LP', { bold: true }) };

  S.site_well = { name: 'Well / Pozo', short: 'Pozo',
    cat: 'siteplan', layer: 'furniture', w: 30, h: 30,
    svg: C(0, 0, 11, ' fill="#ffffff" stroke-width="0.9"') + C(0, 0, 4.5, ' fill="none" stroke-width="0.6"') +
      T(0, 3, 6.5, 'W', { bold: true }) };

  S.site_septic = { name: 'Septic Tank 1050 gal (5\'×9\')', short: 'Séptico',
    cat: 'siteplan', layer: 'furniture', w: 120, h: 72,
    svg: R(-54, -30, 108, 60) + L(18, -30, 18, 30, 0.5) +
      C(-30, -30, 6, ' fill="none" stroke-width="0.5"') + C(36, -30, 6, ' fill="none" stroke-width="0.5"') +
      T(-16, 4, 11, 'SEPTIC', { bold: true }) };

  S.site_drainfield = { name: 'Drain Field 20\'×30\'', short: 'Drain field',
    cat: 'siteplan', layer: 'furniture', w: 380, h: 260,
    svg: (function () {
      var an = 360, al = 240, o = R(-an / 2, -al / 2, an, al);
      for (var i = 1; i < 6; i++) {
        var y = -al / 2 + al * (i / 6);
        o += '<line x1="' + (-an / 2 + 12) + '" y1="' + y + '" x2="' + (an / 2 - 12) + '" y2="' + y +
          '" stroke-width="0.7" stroke-dasharray="14 8"/>';
      }
      return o;
    })() };

  // ---- AGUA Y DRENAJE ----

  S.site_wmeter = { name: 'Water Meter', short: 'Water meter',
    cat: 'siteplan', layer: 'furniture', w: 20, h: 21.5, bx: 0, by: -4,
    svg: R(-9, -6, 18, 12, 1) + C(0, 0, 3.6, ' fill="none" stroke-width="0.6"') +
      T(0, -8.5, 6, 'WM', { bold: true }) };

  S.site_backflow = { name: 'Backflow Preventer (RPZ)', short: 'Backflow',
    cat: 'siteplan', layer: 'furniture', w: 28, h: 20, bx: 0, by: -4,
    svg: L(-13, 0, 13, 0, 0.9) + R(-6, -5, 12, 10, 1) +
      '<polygon points="-6,-5 0,0 -6,5" fill="#14161a" stroke="none"/>' +
      T(0, -8, 6, 'BFP', { bold: true }) };

  S.site_hydrant = { name: 'Fire Hydrant', short: 'Hidrante',
    cat: 'siteplan', layer: 'furniture', w: 26, h: 26,
    svg: C(0, 0, 6, ' fill="#ffffff" stroke-width="1"') +
      L(-11, 0, -6, 0, 1) + L(6, 0, 11, 0, 1) + L(0, -11, 0, -6, 1) + L(0, 6, 0, 11, 1) };

  S.site_catchbasin = { name: 'Catch Basin / Storm Inlet 24×24', short: 'Catch basin',
    cat: 'siteplan', layer: 'furniture', w: 32, h: 32,
    svg: R(-12, -12, 24, 24) + L(-12, -12, 12, 12, 0.5) + L(-12, 12, 12, -12, 0.5) };

  S.site_cleanout = { name: 'Sewer Clean-out', short: 'Clean-out',
    cat: 'siteplan', layer: 'furniture', w: 12, h: 12,
    svg: C(0, 0, 5, ' fill="#ffffff" stroke-width="0.8"') + T(0, 2.4, 5.5, 'CO', { bold: true }) };

  // ---- VARIOS DEL LOTE ----

  S.site_mailbox = { name: 'Mailbox', short: 'Mailbox',
    cat: 'siteplan', layer: 'furniture', w: 22, h: 18,
    svg: '<path d="M-8,4 L-8,-2 A8,6 0 0 1 8,-2 L8,4 Z" fill="none" stroke-width="0.8"/>' +
      L(0, 4, 0, 9, 0.9) };

  S.site_gate = { name: 'Gate Operator / portón', short: 'Gate operator',
    cat: 'siteplan', layer: 'electrical', bg: 'none', w: 26, h: 24,
    svg: R(-7, -8, 14, 16, 1.5) + T(0, 3, 8, 'G', { bold: true }) +
      '<path d="M7,-4 Q14,0 7,4" fill="none" stroke-width="0.5"/>' };

  S.site_sign = { name: 'Site Sign / rótulo', short: 'Rótulo',
    cat: 'siteplan', layer: 'furniture', w: 34, h: 26,
    svg: R(-14, -9, 28, 14, 1) + L(-6, 5, -6, 11, 0.8) + L(6, 5, 6, 11, 0.8) };

  /* ============================ PLOMERÍA / EQUIPOS ============================ */
  // (D24) OJO: el dibujo, la caja y las palabras de muchos de estos se ponen más abajo, en el bloque «D24 · LA CASA…»: se cambian allí

  S.toilet = { name: 'Toilet', cat: 'plumbing', layer: 'furniture', w: 22, h: 30,
    svg: R(-10, -14.5, 20, 7.5, 1.5) + '<ellipse cx="0" cy="2.5" rx="8" ry="9.5"/>' };

  // VANITIES POR MEDIDA (Edgar, 08/30: "hazme mas vanity de 60, 36, 30 y 24;
  // tenemos solo uno y no se de que medida es"). Todos con 21" de fondo, que
  // es el estandar; el ancho es el que da nombre al mueble en la tienda.
  // Se dibujan iguales entre si para que la familia se lea de un vistazo.
  function vanity(an, dobleP) {
    var f = 21, hf = f / 2, ha = an / 2;
    var s2 = R(-ha, -hf, an, f);
    if (dobleP) {
      var q4 = an / 4;
      s2 += '<ellipse cx="' + (-q4) + '" cy="0.5" rx="7.5" ry="5.5"/>' + C(-q4, -7, 1);
      s2 += '<ellipse cx="' + q4 + '" cy="0.5" rx="7.5" ry="5.5"/>' + C(q4, -7, 1);
    } else {
      var rx = Math.min(7.5, ha - 3);
      s2 += '<ellipse cx="0" cy="0.5" rx="' + rx + '" ry="5.5"/>' + C(0, -7, 1);
    }
    return s2;
  }
  S.vanity24 = { name: 'Vanity 24" (1 lavamanos)', short: 'Vanity 24"',
    cat: 'plumbing', layer: 'furniture', w: 24, h: 21, svg: vanity(24) };
  S.vanity30 = { name: 'Vanity 30" (1 lavamanos)', short: 'Vanity 30"',
    cat: 'plumbing', layer: 'furniture', w: 30, h: 21, svg: vanity(30) };
  S.vanity36 = { name: 'Vanity 36" (1 lavamanos)', short: 'Vanity 36"',
    cat: 'plumbing', layer: 'furniture', w: 36, h: 21, svg: vanity(36) };
  S.vanity48 = { name: 'Vanity 48" (1 lavamanos)', short: 'Vanity 48"',
    cat: 'plumbing', layer: 'furniture', w: 48, h: 21, svg: vanity(48) };
  S.vanity60 = { name: 'Vanity 60" doble (2 lavamanos)', short: 'Vanity 60" doble',
    cat: 'plumbing', layer: 'furniture', w: 60, h: 21, svg: vanity(60, true) };
  S.vanity72 = { name: 'Vanity 72" doble (2 lavamanos)', short: 'Vanity 72" doble',
    cat: 'plumbing', layer: 'furniture', w: 72, h: 21, svg: vanity(72, true) };

  // el de siempre, ahora con su medida en el nombre para no adivinar
  S.lavatory = { name: 'Vanity 26" (el de siempre)', cat: 'plumbing', layer: 'furniture', w: 26, h: 22,
    svg: R(-13, -10.5, 26, 21) + '<ellipse cx="0" cy="0.5" rx="7.5" ry="5.5"/>' + C(0, -7, 1) };

  // vanity DOBLE (dos lavamanos, 60x22 tipico) — estirable a la medida
  // real con Ancho/Fondo, como todos los de tamano real
  S.lavatory2 = { name: 'Vanity 60" doble (el de siempre)', short: 'Vanity 60 viejo', cat: 'plumbing', layer: 'furniture', w: 60, h: 22,
    svg: R(-30, -10.5, 60, 21) +
      '<ellipse cx="-15" cy="0.5" rx="7.5" ry="5.5"/>' + C(-15, -7, 1) +
      '<ellipse cx="15" cy="0.5" rx="7.5" ry="5.5"/>' + C(15, -7, 1) };

  S.sink_pedestal = { name: 'Pedestal Sink', cat: 'plumbing', layer: 'furniture', w: 22, h: 20,
    svg: '<ellipse cx="0" cy="0" rx="10" ry="8.5"/>' + '<ellipse cx="0" cy="0.5" rx="6.5" ry="5"/>' + C(0, -5.5, 1) };

  // fregadero de UNA cubeta (Edgar, 08/30): el de cocina chica, bar o laundry
  S.kitchen_sink1 = { name: 'Single Kitchen Sink', short: 'Sink sencillo',
    cat: 'plumbing', layer: 'furniture', w: 25, h: 22,
    svg: R(-12, -10.5, 24, 21, 1.5) + R(-9.5, -7.5, 19, 15, 1.5) +
      C(0, 0.5, 1.4) + C(0, -9, 1.6) };

  S.kitchen_sink = { name: 'Double Kitchen Sink', cat: 'plumbing', layer: 'furniture', w: 34, h: 23,
    svg: R(-16.5, -11, 33, 22) + R(-14, -8, 12.5, 16, 1.5) + R(1.5, -8, 12.5, 16, 1.5) + C(0, -9.2, 1) };

  S.tub = { name: 'Bathtub 60" (encajonada)', cat: 'plumbing', layer: 'furniture', w: 62, h: 32,
    svg: R(-30, -15, 60, 30, 3) + R(-26.5, -11.5, 53, 23, 9) + C(-21, 0, 1.6) };

  // TINA EXENTA OVALADA (Edgar, 08/30: "la de esos banos master que tiene una
  // sola en forma ovalada"). Va suelta, no encajonada: por eso se dibuja el
  // ovalo entero con su faldon, sin el rectangulo de la pared. Medidas de
  // catalogo: 66x36 la grande y 60x32 la mediana.
  S.tub_oval = { name: 'Tina exenta ovalada 66"', short: 'Tina ovalada 66"',
    cat: 'plumbing', layer: 'furniture', bg: 'ellipse', w: 68, h: 38,
    svg: '<ellipse cx="0" cy="0" rx="33" ry="18"/>' +
         '<ellipse cx="0" cy="0" rx="29" ry="14.5"/>' +
         C(-24.5, 0, 1.6) + C(24, 0, 1.2) };

  S.tub_oval60 = { name: 'Tina exenta ovalada 60"', short: 'Tina ovalada 60"',
    cat: 'plumbing', layer: 'furniture', bg: 'ellipse', w: 62, h: 34,
    svg: '<ellipse cx="0" cy="0" rx="30" ry="16"/>' +
         '<ellipse cx="0" cy="0" rx="26" ry="12.5"/>' +
         C(-22, 0, 1.6) + C(21.5, 0, 1.2) };

  S.shower = { name: 'Shower 36×36', cat: 'plumbing', layer: 'furniture', w: 38, h: 38,
    svg: R(-18, -18, 36, 36) + L(-18, -18, -4, -4, 0.6) + L(18, -18, 4, -4, 0.6) + L(-18, 18, -4, 4, 0.6) + L(18, 18, 4, 4, 0.6) + C(0, 0, 2) };

  S.range = { name: 'Range 30"', cat: 'plumbing', layer: 'furniture', w: 32, h: 28,
    svg: R(-15, -13, 30, 26) + C(-7.5, -6, 4.4) + C(7.5, -6, 4.4) + C(-7.5, 6.5, 3.6) + C(7.5, 6.5, 3.6) };

  S.fridge = { name: 'Refrigerator', cat: 'plumbing', layer: 'furniture', w: 38, h: 35,
    svg: R(-18, -16.5, 36, 33) + L(-18, 12.5, 18, 12.5, 0.6) + T(0, 2, 7, 'REF') };

  S.dishwasher = { name: 'Dishwasher (DW)', cat: 'plumbing', layer: 'furniture', w: 26, h: 26,
    svg: R(-12, -12, 24, 24) + T(0, 2.5, 7, 'DW') };

  S.washer = { name: 'Washer', cat: 'plumbing', layer: 'furniture', w: 29, h: 29,
    svg: R(-13.5, -13.5, 27, 27) + C(0, 0, 8.5) + T(0, 3, 8, 'W') };

  S.dryer = { name: 'Dryer', cat: 'plumbing', layer: 'furniture', w: 29, h: 29,
    svg: R(-13.5, -13.5, 27, 27) + C(0, 0, 8.5) + T(0, 3, 8, 'D') };

  // TORRE lavadora/secadora apilada (Edgar, 08/30): en planta ocupa lo mismo
  // que una sola (27" de ancho), pero son DOS aparatos — en el plano se marca
  // con las esquinas dobladas y el rótulo W/D para que el inspector sepa que
  // ahí van las dos cargas. Es lo que va en los laundry chicos
  // (7'5" x 14'3").
  S.washer_dryer_torre = { name: 'Washer/Dryer Torre (apilada)', short: 'W/D Torre',
    cat: 'plumbing', layer: 'furniture', w: 29, h: 31,
    svg: R(-13.5, -15, 27, 30) +
      L(-13.5, -7, 13.5, -7) +          // la franja de arriba = el aparato apilado
      T(0, -9.5, 6.5, 'W/D') +
      C(0, 4, 8.5) };

  S.water_heater = { name: 'Water Heater', cat: 'plumbing', layer: 'furniture', w: 25, h: 25,
    svg: C(0, 0, 11) + T(0, 2.8, 7, 'WH') };

  S.cabinet_base = { name: 'Base Cabinet 24"', cat: 'plumbing', layer: 'furniture', w: 26, h: 26,
    svg: R(-12, -12, 24, 24) + L(-12, -12, 12, 12, 0.5) };

  S.cabinet_wall = { name: 'Wall Cabinet 12" (hidden line)', cat: 'plumbing', layer: 'furniture', w: 26, h: 14,
    svg: '<rect x="-12" y="-6" width="24" height="12" stroke-dasharray="3 2.2"/>' };

  /* ============================ ALZADO / GABINETES ============================ */
  // Vista frontal (elevación) para paredes de cocina, según estilo de shop drawings
  // (D24) OJO: el dibujo, la caja y las palabras de muchos de estos se ponen más abajo, en el bloque «D24 · LA CASA…»: se cambian allí

  S.elev_base_door = { name: 'Base Cabinet 24" (door)', short: 'Base Door', cat: 'elev', layer: 'furniture', w: 24, h: 35,
    svg: R(-12, -17.25, 24, 34.5) + L(-12, 13.25, 12, 13.25) + R(-10.5, -15.75, 21, 27.5) + C(8.5, 0, 0.7, ' fill="#14161a"') };

  S.elev_base_drawers = { name: 'Base Cabinet 24" (drawers)', short: 'Drawer Base', cat: 'elev', layer: 'furniture', w: 24, h: 35,
    svg: (function () {
      var s = R(-12, -17.25, 24, 34.5) + L(-12, 13.25, 12, 13.25);
      var top = -15.75, botm = 11.75, hgt = (botm - top) / 3;
      for (var i = 0; i < 3; i++) {
        var y = top + i * hgt;
        s += R(-10.5, y, 21, hgt - 1);
        s += L(-4, y + hgt / 2 - 0.5, 4, y + hgt / 2 - 0.5, 1.2);
      }
      return s;
    })() };

  S.elev_sink_base = { name: 'Sink Base 36"', short: 'Sink Base', cat: 'elev', layer: 'furniture', w: 38, h: 43.5, bx: 0, by: -3.5,
    svg: R(-18, -17.25, 36, 34.5) + L(-18, 13.25, 18, 13.25) + L(0, -15.75, 0, 11.75) +
      R(-16.5, -15.75, 15, 27.5) + R(1.5, -15.75, 15, 27.5) + C(-3, 0, 0.7, ' fill="#14161a"') + C(3, 0, 0.7, ' fill="#14161a"') +
      '<path d="M-3,-17.25 L-3,-21 Q-3,-24 0,-24 Q3,-24 3,-21" fill="none"/>' };

  S.elev_wall_cab = { name: 'Wall Cabinet 24×30', short: 'Wall Cab 24', cat: 'elev', layer: 'furniture', w: 24, h: 30,
    svg: R(-12, -15, 24, 30) + L(0, -15, 0, 15) + R(-10.5, -13.5, 9, 27) + R(1.5, -13.5, 9, 27) +
      C(-2.5, 11, 0.7, ' fill="#14161a"') + C(2.5, 11, 0.7, ' fill="#14161a"') };

  S.elev_wall_cab36 = { name: 'Wall Cabinet 36×30', short: 'Wall Cab 36', cat: 'elev', layer: 'furniture', w: 36, h: 30,
    svg: R(-18, -15, 36, 30) + L(0, -15, 0, 15) + R(-16.5, -13.5, 15, 27) + R(1.5, -13.5, 15, 27) +
      C(-2.5, 11, 0.7, ' fill="#14161a"') + C(2.5, 11, 0.7, ' fill="#14161a"') };

  S.elev_tall_pantry = { name: 'Tall Pantry 24×84 (single door)', short: 'Pantry 24', cat: 'elev', layer: 'furniture', w: 24, h: 84,
    svg: R(-12, -42, 24, 84) + L(-12, 12, 12, 12) + R(-10.5, -40.5, 21, 51) + R(-10.5, 13.5, 21, 27) +
      C(8.5, -12, 0.7, ' fill="#14161a"') + C(8.5, 18, 0.7, ' fill="#14161a"') };

  S.elev_tall_pantry36 = { name: 'Tall Pantry 36×84 (double door)', short: 'Pantry 36', cat: 'elev', layer: 'furniture', w: 36, h: 84,
    svg: R(-18, -42, 36, 84) + L(0, -42, 0, 42) + L(-18, 12, 18, 12) +
      R(-16.5, -40.5, 15, 51) + R(1.5, -40.5, 15, 51) + R(-16.5, 13.5, 15, 27) + R(1.5, 13.5, 15, 27) +
      C(-3, -12, 0.7, ' fill="#14161a"') + C(3, -12, 0.7, ' fill="#14161a"') +
      C(-3, 18, 0.7, ' fill="#14161a"') + C(3, 18, 0.7, ' fill="#14161a"') };

  S.elev_oven_tower = { name: 'Oven Tower 30×84 (tall + wall oven)', short: 'Oven Tower', cat: 'elev', layer: 'furniture', w: 30, h: 84,
    svg: R(-15, -42, 30, 84) +
      R(-13.5, -40.5, 27, 24) + C(10.5, -30, 0.7, ' fill="#14161a"') +
      R(-13.5, -14, 27, 26, 1) + R(-10.5, -10, 21, 15, 1) + L(-9, -12, 9, -12, 1.2) +
      R(-13.5, 14.5, 27, 12) + L(-4, 20.5, 4, 20.5, 1.2) +
      R(-13.5, 28.5, 27, 12) + L(-4, 34.5, 4, 34.5, 1.2) };

  S.elev_tall_utility = { name: 'Tall Utility / Broom 18×84', short: 'Utility 18', cat: 'elev', layer: 'furniture', w: 18, h: 84,
    svg: R(-9, -42, 18, 84) + R(-7.5, -40.5, 15, 81) + C(5.5, 0, 0.7, ' fill="#14161a"') };

  S.elev_counter = { name: 'Countertop 36"', short: 'Countertop', cat: 'elev', layer: 'furniture', w: 36, h: 3,
    svg: R(-18, -1.5, 36, 3, 0, ' fill="#d9d7cf"') };

  S.elev_fridge = { name: 'Refrigerator 36×70 (front)', short: 'Fridge', cat: 'elev', layer: 'furniture', w: 36, h: 70,
    svg: R(-18, -35, 36, 70, 1.5) + L(-18, 8, 18, 8) + L(0, -35, 0, 8) +
      L(-2.5, -28, -2.5, 2, 1.4) + L(2.5, -28, 2.5, 2, 1.4) + L(-8, 12, -8, 30, 1.4) };

  S.elev_range = { name: 'Range 30\u2033 (front)', short: 'Range', cat: 'elev', layer: 'furniture', w: 30, h: 36,
    svg: R(-15, -18, 30, 36) + L(-15, -12, 15, -12) + C(-10, -15, 1.2) + C(-3.5, -15, 1.2) + C(3.5, -15, 1.2) + C(10, -15, 1.2) +
      R(-12, -8, 24, 20, 1) + L(-9, -5, 9, -5, 1.6) };

  S.elev_dishwasher = { name: 'Dishwasher 24 (front)', short: 'DW', cat: 'elev', layer: 'furniture', w: 24, h: 35,
    svg: R(-12, -17.25, 24, 34.5) + L(-12, -11, 12, -11) + L(-8, -14, 8, -14, 1.6) + T(0, 4, 6, 'DW') };

  S.elev_wall_oven = { name: 'Wall Oven / Microwave 30×18', short: 'Wall Oven', cat: 'elev', layer: 'furniture', w: 30, h: 18,
    svg: R(-15, -9, 30, 18) + R(-12, -6, 20, 12, 1) + C(11, -3, 0.8) + C(11, 0, 0.8) + C(11, 3, 0.8) + L(-11, -4, 7, -4, 1.2) };

  S.elev_hood = { name: 'Range Hood 30', short: 'Hood', cat: 'elev', layer: 'furniture', w: 30, h: 24,
    svg: R(-5, -12, 10, 12) + '<path d="M-15,12 L15,12 L15,7 L-15,7 Z"/>' + '<path d="M-15,7 L-5,0 L5,0 L15,7" fill="none"/>' };

  S.elev_recep = { name: 'Receptacle (elevation)', short: 'Recept.', cat: 'elev', layer: 'electrical', w: 5, h: 7,
    svg: R(-2.25, -3.5, 4.5, 7, 0.8) + L(-0.8, -1.8, -0.8, -0.4, 1) + L(0.8, -1.8, 0.8, -0.4, 1) + C(0, 1.6, 0.5) };

  S.elev_switch = { name: 'Switch (elevation)', short: 'Switch', cat: 'elev', layer: 'electrical', w: 5, h: 7,
    svg: R(-2.25, -3.5, 4.5, 7, 0.8) + R(-0.7, -1.6, 1.4, 3.2, 0.4) };

  S.elev_undercab = { name: 'Under-Cabinet LED Strip', short: 'UC LED', cat: 'elev', layer: 'electrical', w: 26, h: 4,
    svg: '<line x1="-12" y1="0" x2="12" y2="0" stroke-dasharray="2.5 1.8" stroke-width="1.2"/>' + C(-12, 0, 0.8) + C(12, 0, 0.8) };

  /* ============================ MOBILIARIO ============================ */
  // (D24) OJO: el dibujo, la caja y las palabras de muchos de estos se ponen más abajo, en el bloque «D24 · LA CASA…»: se cambian allí

  function bed(w, h, pillows) {
    var s = R(-w / 2, -h / 2, w, h, 1.5);
    var pw = (w - 12) / pillows - 4;
    for (var i = 0; i < pillows; i++) {
      var x = -w / 2 + 6 + i * (pw + 4) + (pillows === 1 ? 3 : 0);
      s += R(x, -h / 2 + 3.5, pw, 11, 4);
    }
    s += L(-w / 2, -h / 2 + 22, w / 2, -h / 2 + 22, 0.6);
    s += L(-w / 2, h / 2, -w / 2 + 12, h / 2 - 12, 0.6);
    return s;
  }

  S.bed_king = { name: 'King Bed 76×80', cat: 'furniture', layer: 'furniture', w: 78, h: 82, svg: bed(76, 80, 2) };
  S.bed_queen = { name: 'Queen Bed 60×80', cat: 'furniture', layer: 'furniture', w: 62, h: 82, svg: bed(60, 80, 2) };
  S.bed_twin = { name: 'Twin Bed 38×75', cat: 'furniture', layer: 'furniture', w: 40, h: 77, svg: bed(38, 75, 1) };

  S.sofa = { name: 'Sofa 84"', cat: 'furniture', layer: 'furniture', w: 86, h: 38,
    svg: R(-42, -18, 84, 36, 4) + L(-36, -11, 36, -11, 0.6) + L(-36, -11, -36, 18, 0.6) + L(36, -11, 36, 18, 0.6) + L(-12, -11, -12, 18, 0.6) + L(12, -11, 12, 18, 0.6) };

  S.loveseat = { name: 'Loveseat 60"', cat: 'furniture', layer: 'furniture', w: 62, h: 38,
    svg: R(-30, -18, 60, 36, 4) + L(-24, -11, 24, -11, 0.6) + L(-24, -11, -24, 18, 0.6) + L(24, -11, 24, 18, 0.6) + L(0, -11, 0, 18, 0.6) };

  S.armchair = { name: 'Armchair', cat: 'furniture', layer: 'furniture', w: 36, h: 36,
    svg: R(-17, -17, 34, 34, 4) + L(-11, -10, 11, -10, 0.6) + L(-11, -10, -11, 17, 0.6) + L(11, -10, 11, 17, 0.6) };

  function chair(x, y, rot) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')">' + R(-8, -8, 16, 16, 3) + L(-8, -5, 8, -5, 0.5) + '</g>';
  }

  S.dining6 = { name: 'Dining Table (6)', cat: 'furniture', layer: 'furniture', w: 76, h: 76,
    svg: R(-36, -18, 72, 36) +
      chair(-22, -30, 0) + chair(0, -30, 0) + chair(22, -30, 0) +
      chair(-22, 30, 180) + chair(0, 30, 180) + chair(22, 30, 180) };

  S.table_round = { name: 'Round Table 48"', cat: 'furniture', layer: 'furniture', bg: 'ellipse', w: 86, h: 86,
    svg: C(0, 0, 24) + chair(0, -34, 0) + chair(0, 34, 180) + chair(-34, 0, -90) + chair(34, 0, 90) };

  S.desk = { name: 'Desk 60×30', cat: 'furniture', layer: 'furniture', w: 62, h: 51, bx: 0, by: 9.5,
    svg: R(-30, -15, 60, 30) + chair(0, 26, 180) };

  S.dresser = { name: 'Dresser 60×18', cat: 'furniture', layer: 'furniture', w: 62, h: 20,
    svg: R(-30, -9, 60, 18) + L(-10, -9, -10, 9, 0.5) + L(10, -9, 10, 9, 0.5) };

  S.nightstand = { name: 'Nightstand', cat: 'furniture', layer: 'furniture', w: 26, h: 20,
    svg: R(-12, -9, 24, 18) + L(-12, -9, 12, 9, 0.5) };

  S.tv_console = { name: 'TV Console 60"', cat: 'furniture', layer: 'furniture', w: 62, h: 20,
    svg: R(-30, -9, 60, 18) + R(-24, -6.5, 48, 4, 0) };

  /* ============================ EXTERIOR / SITIO ============================ */
  // (D24) OJO: el dibujo, la caja y las palabras de muchos de estos se ponen más abajo, en el bloque «D24 · LA CASA…»: se cambian allí

  S.tree_lg = { name: 'Tree (10 ft canopy)', short: 'Tree 10 ft', cat: 'site', layer: 'furniture', bg: 'ellipse', w: 124, h: 124,
    svg: scallop(60, 14) + C(0, 0, 2, ' fill="#14161a"') };

  S.tree_md = { name: 'Tree (6 ft canopy)', short: 'Tree 6 ft', cat: 'site', layer: 'furniture', bg: 'ellipse', w: 76, h: 76,
    svg: scallop(36, 11) + C(0, 0, 1.8, ' fill="#14161a"') };

  S.shrub = { name: 'Shrub', cat: 'site', layer: 'furniture', bg: 'ellipse', w: 40, h: 40,
    svg: scallop(18, 8) };

  S.tree_evergreen = { name: 'Evergreen (spiky)', cat: 'site', layer: 'furniture', w: 76, h: 76,
    svg: (function () {
      var n = 12, pts = [];
      for (var i = 0; i < n * 2; i++) {
        var r = i % 2 === 0 ? 36 : 15;
        var a = (i / (n * 2)) * Math.PI * 2;
        pts.push((r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1));
      }
      return '<polygon points="' + pts.join(' ') + '" fill="none"/>' + C(0, 0, 1.8, ' fill="#14161a"');
    })() };

  S.tree_deciduous = { name: 'Deciduous (radial)', cat: 'site', layer: 'furniture', w: 76, h: 76,
    svg: (function () {
      var s = C(0, 0, 36) + C(0, 0, 1.8, ' fill="#14161a"');
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2 + 0.3;
        s += L((6 * Math.cos(a)).toFixed(1), (6 * Math.sin(a)).toFixed(1), (33 * Math.cos(a)).toFixed(1), (33 * Math.sin(a)).toFixed(1), 0.6);
      }
      return s;
    })() };

  S.palm = { name: 'Palm', cat: 'site', layer: 'furniture', w: 96, h: 96,
    svg: (function () {
      var s = C(0, 0, 3, ' fill="#14161a"'), n = 9;
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2;
        var mx = 24 * Math.cos(a + 0.35), my = 24 * Math.sin(a + 0.35);
        var ex = 45 * Math.cos(a), ey = 45 * Math.sin(a);
        s += '<path d="M0,0 Q' + mx.toFixed(1) + ',' + my.toFixed(1) + ' ' + ex.toFixed(1) + ',' + ey.toFixed(1) + '"/>';
      }
      return s;
    })() };

  S.pool = { name: 'Pool 12×24', cat: 'site', layer: 'furniture', w: 290, h: 148,
    svg: R(-144, -72, 288, 144, 10) + R(-136, -64, 272, 128, 8) };


  /* —— del plano profesional de la cliente (08/29) —— */

  // chimenea: cajón con jambas rayadas + hogar al frente (family room)
  S.fireplace = { name: 'Fireplace 48"', cat: 'furniture', layer: 'furniture', w: 48, h: 28,
    svg: R(-24, -14, 48, 20) + R(-14, -12, 28, 16) +
      '<path d="M-24,-14 L-14,-4 M-20,-14 L-14,-8 M14,-4 L24,-14 M14,-8 L20,-14"/>' +
      '<path d="M-18,6 H18 M-18,10 H18 M-18,6 V10 M18,6 V10"/>' };

  // poste de aluminio/madera del porch o lanai
  S.post8 = { name: 'Column / Post 8×8', cat: 'site', layer: 'furniture', w: 8, h: 8,
    svg: R(-4, -4, 8, 8) + L(-4, -4, 4, 4) + L(-4, 4, 4, -4) };

  // spa octogonal pegado a la piscina (como el del plano)
  S.spa = { name: 'Spa / Hot Tub 7 ft', cat: 'site', layer: 'furniture', bg: 'ellipse', w: 84, h: 84,
    svg: (function () {
      function oct(r) {
        var d = '', i, a;
        for (i = 0; i < 8; i++) { a = (i / 8) * Math.PI * 2 + Math.PI / 8;
          d += (i ? ' L' : 'M') + (r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1); }
        return '<path d="' + d + ' Z"/>';
      }
      return oct(42) + oct(34) + C(0, 0, 3);
    })() };

  // estante con barra de closet (línea del estante + barra discontinua)
  S.shelfrod = { name: 'Closet Shelf & Rod 48"', cat: 'furniture', layer: 'furniture', w: 48, h: 12,
    svg: R(-24, -6, 48, 12) +
      '<line x1="-24" y1="2" x2="24" y2="2" stroke-dasharray="4 3"/>' };

  /* ============ D13 · MUEBLES DE OFICINA, MÉDICOS, DE ESCUELA, ESTANTES Y GABINETES (26/12/2026) ============
     Edgar: «me gustaria que me agregaras muebles como escritorios o mesas con sillas de distintas medidas mesa de recepcion tambien
     simbolos medicos de muebles medicos y de cosas escolares tambien tambien shelves».
     Las reglas (docs/D13-D15-MUEBLES-GABINETES-TECHOS.md):
       · pulgadas de verdad; la espalda, la que va contra la pared, arriba (−y); el que se sienta, abajo;
       · la caja (w, h) NO se escribe a mano: sale de lo que se dibuja, y el dibujo queda centrado en ella (bx y by en 0), así el marco
         de selección, las guías y las asas caen donde está el mueble;
       · una silla metida bajo la mesa se dibuja solo hasta el borde de la mesa, porque aquí nada lleva relleno;
       · `fondo` es la forma del cuerpo: tapa el piso donde está el mueble y no en el hueco de una L ni entre silla y silla. Lo que va en
         alto (repisas, gabinetes de pared, el riel de la cortina) y los espacios de ADA no tapan nada: bg 'none';
       · lo escondido o en alto, discontinuo. Letras, solo donde el dibujo no se entiende sin ellas.
     Las medidas salen de números: para otra mesa se cambia el número, no el trazo. Todo vive en esta función para no chocar con lo demás. */
  (function () {
    var CU = { f: 1 }, FI = { g: 0.5 }, HI = { g: 0.4 }, OF = { g: 0.5, d: '3 2.2' }, PU = { g: 0.5, n: 1 };
    // el contorno de lo que va en alto: la raya, más larga cuanto más grande la pieza, o de lejos se ve como una línea entera
    function raya(w) { return { d: w > 80 ? '7 5' : w > 50 ? '5 3.5' : '3 2.2' }; }
    function dos(v) { return String(Math.round(v * 100) / 100); }

    /* LA PLUMA: dibuja en sus propias coordenadas y va llevando la cuenta de la caja y del fondo. Las opciones: f = es cuerpo (tapa el
       piso), g = grueso del detalle, d = rayas, n = relleno negro (un punto). Los giros se resuelven aquí, no con transform: la caja
       sale exacta y en el DXF cada trazo es el suyo. */
    function Pluma(ox, oy) { this.m = [1, 0, 0, 1, ox || 0, oy || 0]; this.s = ''; this.f = ''; this.b = [1e9, 1e9, -1e9, -1e9]; this.mb = this.b.slice(); this.si = 0; this.n = 0; }
    Pluma.prototype = {
      a: function (x, y) { var m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; },
      // (D13-V6) `mb` es la caja sin las sillas arrimadas (`si`): lo que mide la mesa
      caja: function (q) { [this.b].concat(this.si ? [] : [this.mb]).forEach(function (b) { if (q[0] < b[0]) b[0] = q[0]; if (q[1] < b[1]) b[1] = q[1]; if (q[0] > b[2]) b[2] = q[0]; if (q[1] > b[3]) b[3] = q[1]; }); },
      pon: function (t, o) {
        this.s += '<' + t + (o && o.g ? ' stroke-width="' + o.g + '"' : '') + (o && o.d ? ' stroke-dasharray="' + o.d + '"' : '') + (o && o.n ? ' fill="#14161a"' : '') + '/>'; this.n++;
      },
      // dibuja `fn` corrido a (x, y) y girado `r` grados; con `esp`, además en espejo
      en: function (x, y, r, fn, esp) {
        var v = this.m, q = this.a(x, y), t = (r || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), k = esp ? -1 : 1;
        this.m = [(v[0] * c + v[2] * s) * k, (v[1] * c + v[3] * s) * k, -v[0] * s + v[2] * c, -v[1] * s + v[3] * c, q[0], q[1]]; fn(this); this.m = v;
      },
      // un trazo: ['M',x,y, 'L',x,y, 'A',radio,grande,sentido,x,y, 'C',…, 'Z']
      d: function (L) {
        var i = 0, out = '', x = 0, y = 0, q, esp = this.m[0] * this.m[3] - this.m[1] * this.m[2] < 0, P = this;
        while (i < L.length) {
          var c = L[i++];
          if (c === 'Z') { out += 'Z'; continue; }
          if (c === 'A') {
            var r = L[i], gr = L[i + 1], se = L[i + 2], X = L[i + 3], Y = L[i + 4]; i += 5;
            arco(x, y, r, gr, se, X, Y).forEach(function (p) { P.caja(P.a(p[0], p[1])); });
            q = P.a(X, Y); out += 'A' + dos(r) + ' ' + dos(r) + ' 0 ' + gr + ' ' + (esp ? 1 - se : se) + ' ' + dos(q[0]) + ' ' + dos(q[1]); x = X; y = Y;
          } else if (c === 'C') {
            var z = L.slice(i, i + 6); i += 6; out += 'C';
            for (var t = 1; t <= 12; t++) { var u = t / 12, w = 1 - u; P.caja(P.a(w * w * w * x + 3 * w * w * u * z[0] + 3 * w * u * u * z[2] + u * u * u * z[4], w * w * w * y + 3 * w * w * u * z[1] + 3 * w * u * u * z[3] + u * u * u * z[5])); }
            for (var j = 0; j < 6; j += 2) { q = P.a(z[j], z[j + 1]); out += (j ? ' ' : '') + dos(q[0]) + ' ' + dos(q[1]); }
            x = z[4]; y = z[5];
          } else { x = L[i]; y = L[i + 1]; i += 2; q = P.a(x, y); P.caja(q); out += c + dos(q[0]) + ' ' + dos(q[1]); }
        }
        return out;
      },
      p: function (L, o) { var d = this.d(L); this.pon('path d="' + d + '"', o); if (o && o.f) this.f += d; return this; },
      // el fondo solo, sin raya (la parte de una silla que se ve)
      tapa: function (L) { var b = this.b.slice(), mb = this.mb.slice(); this.f += this.d(L); this.b = b; this.mb = mb; return this; },
      l: function (x1, y1, x2, y2, o) { var a = this.a(x1, y1), b = this.a(x2, y2); this.caja(a); this.caja(b); this.pon('line x1="' + dos(a[0]) + '" y1="' + dos(a[1]) + '" x2="' + dos(b[0]) + '" y2="' + dos(b[1]) + '"', o); return this; },
      g: function (Q, o) {
        var P = this, z = Q.map(function (q) { var a = P.a(q[0], q[1]); P.caja(a); return dos(a[0]) + ',' + dos(a[1]); });
        this.pon('polygon points="' + z.join(' ') + '"', o); if (o && o.f) this.f += 'M' + z.join('L') + 'Z'; return this;
      },
      r: function (x, y, w, h, rx, o) {
        var m = this.m, a = this.a(x, y), b = this.a(x + w, y + h), rr = Math.min(rx || 0, w / 2, h / 2);
        if (Math.abs(m[0] * m[1]) > 1e-6) { return rr ? this.p(['M', x + rr, y, 'L', x + w - rr, y, 'A', rr, 0, 1, x + w, y + rr, 'L', x + w, y + h - rr, 'A', rr, 0, 1, x + w - rr, y + h, 'L', x + rr, y + h, 'A', rr, 0, 1, x, y + h - rr, 'L', x, y + rr, 'A', rr, 0, 1, x + rr, y, 'Z'], o) : this.g([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], o); }
        this.caja(a); this.caja(b);
        var X = Math.min(a[0], b[0]), Y = Math.min(a[1], b[1]), W = Math.abs(a[0] - b[0]), H = Math.abs(a[1] - b[1]);
        this.pon('rect x="' + dos(X) + '" y="' + dos(Y) + '" width="' + dos(W) + '" height="' + dos(H) + '"' + (rr ? ' rx="' + dos(rr) + '"' : ''), o);
        if (o && o.f) {      // siempre en el mismo sentido que lo demás: donde dos cuerpos se pisan, el fondo no se cancela
          var esp = m[0] * m[3] - m[1] * m[2] < 0, X2 = X + W, Y2 = Y + H, k = rr < 2 ? 0 : rr, Q = [[X + k, Y], [X2 - k, Y], [X2, Y + k], [X2, Y2 - k], [X2 - k, Y2], [X + k, Y2], [X, Y2 - k], [X, Y + k]];
          if (esp) Q.reverse();
          this.f += Q.map(function (q, i) { return (!i ? 'M' : k && i % 2 === 0 ? 'A' + dos(k) + ' ' + dos(k) + ' 0 0 ' + (esp ? 0 : 1) + ' ' : 'L') + dos(q[0]) + ' ' + dos(q[1]); }).filter(function (t, i) { return k || !i || i % 2; }).join('') + (k ? 'A' + dos(k) + ' ' + dos(k) + ' 0 0 ' + (esp ? 0 : 1) + ' ' + dos(Q[0][0]) + ' ' + dos(Q[0][1]) : '') + 'Z';
        }
        return this;
      },
      rc: function (cx, cy, w, h, rx, o) { return this.r(cx - w / 2, cy - h / 2, w, h, rx, o); },
      c: function (cx, cy, r, o) {
        var q = this.a(cx, cy); this.caja([q[0] - r, q[1] - r]); this.caja([q[0] + r, q[1] + r]); this.pon('circle cx="' + dos(q[0]) + '" cy="' + dos(q[1]) + '" r="' + dos(r) + '"', o);
        if (o && o.f) { var se = this.m[0] * this.m[3] - this.m[1] * this.m[2] < 0 ? 0 : 1, h = dos(r) + ' ' + dos(r) + ' 0 1 ' + se + ' '; this.f += 'M' + dos(q[0] - r) + ' ' + dos(q[1]) + 'A' + h + dos(q[0] + r) + ' ' + dos(q[1]) + 'A' + h + dos(q[0] - r) + ' ' + dos(q[1]) + 'Z'; }
        return this;
      },
      // óvalo (solo sin girar o a 90°)
      e: function (cx, cy, rx, ry, o) {
        var q = this.a(cx, cy), g = Math.abs(this.m[0]) < 0.5, X = g ? ry : rx, Y = g ? rx : ry; this.caja([q[0] - X, q[1] - Y]); this.caja([q[0] + X, q[1] + Y]);
        this.pon('ellipse cx="' + dos(q[0]) + '" cy="' + dos(q[1]) + '" rx="' + dos(X) + '" ry="' + dos(Y) + '"', o); return this;
      },
      // letras: siempre derechas, con su centro en (x, y)
      t: function (x, y, alto, txt) { var q = this.a(x, y); this.s += T(dos(q[0]), dos(q[1] + alto * 0.36), alto, txt); return this; }
    };
    // puntos de un arco de círculo (el de SVG), para saber cuánto ocupa
    function arco(x0, y0, r, gr, se, x1, y1) {
      var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1e-9, h = Math.sqrt(Math.max(0, r * r - L * L / 4)) * (gr === se ? -1 : 1);
      var cx = (x0 + x1) / 2 - dy / L * h, cy = (y0 + y1) / 2 + dx / L * h, a0 = Math.atan2(y0 - cy, x0 - cx), a1 = Math.atan2(y1 - cy, x1 - cx), d = a1 - a0, out = [];
      if (se && d < 0) d += 2 * Math.PI; if (!se && d > 0) d -= 2 * Math.PI;
      for (var i = 0; i <= 48; i++) out.push([cx + r * Math.cos(a0 + d * i / 48), cy + r * Math.sin(a0 + d * i / 48)]);
      return out;
    }

    /* EL MUEBLE: se dibuja dos veces, la primera para saber cuánto ocupa y la segunda ya centrado. `m(clave, nombre, corto, clase, busca, dibujo)` */
    function m(k, nombre, corto, sub, busca, fn, bg) {
      var a = new Pluma(0, 0); fn(a);
      var P = new Pluma(-(a.b[0] + a.b[2]) / 2, -(a.b[1] + a.b[3]) / 2); fn(P);
      var d = S[k] = { name: nombre, short: corto, cat: 'furniture', layer: 'furniture', sub: sub, busca: busca, w: +dos(a.b[2] - a.b[0]), h: +dos(a.b[3] - a.b[1]), svg: P.s };
      if (bg) d.bg = bg; else if (P.f) d.fondo = P.f;
      // (D13-V6) lo que mide la mesa sola, si las sillas sobresalen: Propiedades lo dice (Ancho y Fondo son de todo el dibujo)
      var mw = P.mb[2] - P.mb[0], mh = P.mb[3] - P.mb[1]; if (d.w - mw > 3 || d.h - mh > 3) d.mesa = [+dos(mw), +dos(mh)];
    }

    /* ---- las sillas. Miran hacia arriba (−y) y el respaldo queda abajo; el borde de la mesa pasa por y = 0. `b(x)` dice a qué altura
       está ese borde en cada x (en una mesa redonda baja a los lados); sin `b`, la silla va suelta y se dibuja entera. ---- */
    function recto() { return 0; }
    function respaldo(P, hw, y, sag, g) {      // la banda curva: su lado de adentro pasa por (0, y)
      var R0 = (hw * hw + sag * sag) / (2 * sag), R1 = R0 + g, cy = y - R0, s = hw / R0, c = Math.sqrt(1 - s * s), xe = R1 * s, ye = cy + R1 * c;
      P.p(['M', -hw, y - sag, 'A', g / 2, 0, 0, -xe, ye, 'A', R1, 0, 0, xe, ye, 'A', g / 2, 0, 0, hw, y - sag, 'A', R0, 0, 1, -hw, y - sag, 'Z']); return [xe, ye, R1];
    }
    function sillaDe(P, b, hw, fon, rr, sag, g, bz) {
      var y0 = b ? -5 : 0, ys = y0 + fon, e; P.si = b ? 1 : 0;
      if (b) P.p(['M', -hw, b(-hw), 'L', -hw, ys - rr, 'A', rr, 0, 0, -hw + rr, ys, 'L', hw - rr, ys, 'A', rr, 0, 0, hw, ys - rr, 'L', hw, b(hw)]);
      else P.r(-hw, y0, hw * 2, fon, rr);
      e = respaldo(P, hw + 0.4, ys + 0.7, sag, g);
      if (bz) { P.r(-hw - 3, y0 + 6, 2.2, 10, 1.1); P.r(hw + 0.8, y0 + 6, 2.2, 10, 1.1); }
      var x = hw + (bz ? 3 : 0), yb = y0 + 6; P.tapa(['M', -hw, y0, 'L', hw, y0, 'L', hw, yb, 'L', x, yb, 'L', x, ys - sag, 'L', e[0], e[1], 'A', e[2], 0, 1, -e[0], e[1], 'L', -x, ys - sag, 'L', -x, yb, 'L', -hw, yb, 'Z']); P.si = 0;
    }
    function sOf(P, b) { sillaDe(P, b, 10, 18.5, 4.5, 2.6, 2.8, 1); }        // de oficina, con brazos: 26 × 22
    function sVi(P, b) { sillaDe(P, b, 8.2, 16.5, 2, 1.2, 1.8, 0); }          // sencilla: 17.5 × 19
    function sNi(P, b) { sillaDe(P, b, 7.2, 14.5, 2, 1, 1.6, 0); }            // de alumno: 15 × 17
    function banqueta(P, b) {      // redonda, metida 4" bajo la mesa (la mesa, siempre recta)
      if (!b) { P.c(0, 7, 7, CU); return; }
      var h = Math.sqrt(49 - 9); P.si = 1; P.p(['M', -h, 0, 'A', 7, 1, 0, h, 0]); P.tapa(['M', -h, 0, 'L', h, 0, 'A', 7, 1, 1, -h, 0, 'Z']); P.p(['M', -3.5, 0, 'A', 4.6, 1, 0, 3.5, 0], HI); P.si = 0;
    }
    // sillas en fila: `xs` a lo largo del lado que cae en y; `r` = hacia dónde mira ese lado (0 abajo, 180 arriba, 90 izquierda, −90 derecha)
    function fila(P, silla, xs, y, r) { xs.forEach(function (x) { P.en(x, y, r, function (Q) { silla(Q, recto); }); }); }
    function reparte(n, paso) { var o = []; for (var i = 0; i < n; i++) o.push((i - (n - 1) / 2) * paso); return o; }
    // n sillas alrededor de una mesa redonda de radio R, la primera a `a0` grados
    function ronda(P, silla, n, R, a0) { for (var i = 0; i < n; i++) (function (g) { P.en(-R * Math.sin(g * Math.PI / 180), R * Math.cos(g * Math.PI / 180), g, function (Q) { silla(Q, function (x) { return Math.sqrt(R * R - x * x) - R; }); }); })(a0 + i * 360 / n); }
    // la mesa rectangular con sillas: `l` en cada lado largo, y con `c` una en cada cabecera
    function mesaCon(P, w, h, rr, silla, l, paso, c) {
      P.rc(0, 0, w, h, rr, CU); fila(P, silla, reparte(l, paso), h / 2, 0); fila(P, silla, reparte(l, paso), -h / 2, 180);
      if (c) { P.en(-w / 2, 0, 90, function (Q) { silla(Q, recto); }); P.en(w / 2, 0, -90, function (Q) { silla(Q, recto); }); }
    }

    // la computadora, vista por el que se sienta: el borde del escritorio pasa por y = 0 y `f` es el fondo que tiene delante
    function compu(P, f, w) { w = w || 21; var y = -Math.min(f - 3.5, 20); P.rc(0, y, w, 1.6, 0.5, FI); P.r(-4, y - 2.4, 8, 1.6, 0.4, HI); P.r(-8.5, -9.5, 17, 5.5, 0.8, FI); P.e(12, -6.4, 1.3, 2, HI); }
    // el frente de unas puertas o gavetas, a 1" del borde: `n` partes con su tirador
    function frente(P, x, y, w, n, tir) {
      P.l(x, y, x + w, y, FI); for (var i = 0; i < n; i++) { var a = x + w / n * i, c = a + w / n / 2, t = tir || Math.min(3, w / n / 5); if (i) P.l(a, y, a, y + 1, FI); P.l(c - t, y - 0.9, c + t, y - 0.9, FI); }
    }
    function escritorio(P, w, h) { P.rc(0, 0, w, h, 0.6, CU); P.en(0, h / 2, 0, function (Q) { compu(Q, h); sOf(Q, recto); }); }

    /* ============================ OFICINA ============================ */
    var OFI = 'oficina', E = 'escritorio con silla mesa de trabajo computadora desk chair buro ';
    m('of_desk48', 'Desk 48×24 (with chair)', 'Desk 48×24', OFI, E, function (P) { escritorio(P, 48, 24); });
    m('of_desk60', 'Desk 60×24 (with chair)', 'Desk 60×24', OFI, E, function (P) { escritorio(P, 60, 24); });
    m('of_desk66', 'Desk 66×30 (with chair)', 'Desk 66×30', OFI, E, function (P) { escritorio(P, 66, 30); });
    m('of_desk72', 'Desk 72×30 (with chair)', 'Desk 72×30', OFI, E, function (P) { escritorio(P, 72, 30); });
    // el ejecutivo: el borde de la madera y sus dos juegos de gavetas (abajo, escondidas)
    m('of_desk_exec', 'Executive Desk 72×36 (with chair)', 'Exec Desk 72×36', OFI, E + 'ejecutivo jefe gerente', function (P) {
      P.rc(0, 0, 72, 36, 1.5, CU); P.rc(0, 0, 68, 32, 0.8, HI);
      P.r(-33, -10, 16, 25, 0, OF); P.r(17, -10, 16, 25, 0, OF); P.en(0, 18, 0, function (Q) { compu(Q, 32); sOf(Q, recto); });
    });
    // en L: el escritorio contra la pared y el retorno a un lado de la silla
    function enL(P, w, esp) {
      var h = w / 2; P.en(0, 0, 0, function (Q) {
        Q.g([[-h, -h], [h, -h], [h, 24 - h], [24 - h, 24 - h], [24 - h, h], [-h, h]], CU); Q.l(24 - h, 24 - h, 24 - h, -h, FI);
        var cx = 24 - h + (w - 24) / 2; Q.en(cx, 24 - h, 0, function (Z) { compu(Z, 24); sOf(Z, recto); });
        Q.r(1 - h, h - 21, 22, 20, 0, OF);
      }, esp);
    }
    var EL = 'escritorio en L esquinero esquina con silla retorno buro ';
    m('of_L60_izq', 'L-Desk 60×60 (return at left, with chair)', 'L-Desk 60×60 left', OFI, EL + 'izquierda', function (P) { enL(P, 60); });
    m('of_L60_der', 'L-Desk 60×60 (return at right, with chair)', 'L-Desk 60×60 right', OFI, EL + 'derecha', function (P) { enL(P, 60, 1); });
    m('of_L72_izq', 'L-Desk 72×72 (return at left, with chair)', 'L-Desk 72×72 left', OFI, EL + 'izquierda', function (P) { enL(P, 72); });
    m('of_L72_der', 'L-Desk 72×72 (return at right, with chair)', 'L-Desk 72×72 right', OFI, EL + 'derecha', function (P) { enL(P, 72, 1); });
    // en U: la credenza contra la pared, el puente a la izquierda y el escritorio al frente, mirando a quien entra
    m('of_U72', 'U-Desk 72×108 (with chair)', 'U-Desk 72×108', OFI, 'escritorio en U con silla ejecutivo credenza puente buro', function (P) {
      P.g([[-36, -54], [36, -54], [36, -30], [-12, -30], [-12, 24], [36, 24], [36, 54], [-36, 54]], CU);
      P.l(-36, -30, -12, -30, FI); P.l(-36, 24, -12, 24, FI); frente(P, -36, -31, 72, 4);
      P.en(12, 24, 180, function (Q) { compu(Q, 30); sOf(Q, recto); });
    });
    // los puestos (cubículos): la mampara de 2 1/2" con la entrada abajo a la derecha, la superficie en L y su silla
    function puesto(P, W, D, u) {
      var w = W / 2, d = D / 2, t = 2.5, ala = W - 2 * t - 36;
      P.g([[-w, -d], [w, -d], [w, d], [w - t, d], [w - t, t - d], [t - w, t - d], [t - w, d - t], [t - w + ala, d - t], [t - w + ala, d], [-w, d]], CU);
      var a = t - w, b = t - d, c = w - t, e = d - t;      // el piso de adentro no se tapa: solo la mampara y la superficie
      P.tapa(['M', a, b, 'L', c, b].concat(u ? ['L', c, e - 20, 'L', c - 20, e - 20, 'L', c - 20, b + 24] : ['L', c, b + 24], ['L', a + 24, b + 24, 'L', a + 24, e, 'L', a, e, 'Z']));
      P.p((u ? ['M', c, e - 20, 'L', c - 20, e - 20, 'L', c - 20, b + 24] : ['M', c, b + 24]).concat(['L', a + 24, b + 24, 'L', a + 24, e]));
      P.r(a + 1, e - 21, 22, 20, 0, OF); P.en(u ? (a + 24 + c - 20) / 2 : (a + 24 + c) / 2, b + 24, 0, function (Q) { compu(Q, 24); sOf(Q, recto); });
    }
    // el puesto de un solo escritorio (Edgar, 26/12/2026: «una que sea de un solo buró con su silla»): mampara atrás y a los lados, abierto por donde se entra
    function puestoRecto(P, W, D, f) {
      var w = W / 2, d = D / 2, t = 2.5, y = t - d + f;
      P.g([[-w, -d], [w, -d], [w, d], [w - t, d], [w - t, t - d], [t - w, t - d], [t - w, d], [-w, d]], CU);
      P.tapa(['M', t - w, t - d, 'L', w - t, t - d, 'L', w - t, y, 'L', t - w, y, 'Z']); P.l(t - w, y, w - t, y);
      P.en(0, y, 0, function (Q) { compu(Q, f); sOf(Q, recto); });
    }
    var CUB = 'puesto de trabajo cubiculo mampara estacion workstation cubicle ', CUB1 = CUB + 'un solo escritorio buro recto sencillo call center ';
    m('of_cub1_44', 'Workstation 48×48 (4×4 ft, single desk)', '1 Desk 4×4 ft', OFI, CUB1, function (P) { puestoRecto(P, 48, 48, 24); });
    m('of_cub1_55', 'Workstation 60×60 (5×5 ft, single desk)', '1 Desk 5×5 ft', OFI, CUB1, function (P) { puestoRecto(P, 60, 60, 24); });
    m('of_cub1_66', 'Workstation 72×72 (6×6 ft, single desk)', '1 Desk 6×6 ft', OFI, CUB1, function (P) { puestoRecto(P, 72, 72, 30); });
    m('of_cub66', 'Workstation 72×72 (cubicle 6×6 ft)', 'Cubicle 6×6 ft', OFI, CUB, function (P) { puesto(P, 72, 72); });
    m('of_cub68', 'Workstation 72×96 (cubicle 6×8 ft)', 'Cubicle 6×8 ft', OFI, CUB, function (P) { puesto(P, 72, 96); });
    m('of_cub88', 'Workstation 96×96 (cubicle 8×8 ft)', 'Cubicle 8×8 ft', OFI, CUB, function (P) { puesto(P, 96, 96, 1); });
    // la mesa corrida: enfrentados, con la mampara baja al centro
    function corrida(P, w, n) {
      P.rc(0, 0, w, 60, 0.6, CU); P.rc(0, 0, w - 2, 1.6, 0, FI); for (var i = 1; i < n; i++) { P.l(-w / 2 + w / n * i, -30, -w / 2 + w / n * i, -0.8, FI); P.l(-w / 2 + w / n * i, 0.8, -w / 2 + w / n * i, 30, FI); }
      reparte(n, w / n).forEach(function (x) { [0, 180].forEach(function (g) { P.en(g ? -x : x, g ? -30 : 30, g, function (Q) { compu(Q, 26); sOf(Q, recto); }); }); });
    }
    var BEN = 'mesa corrida compartida bench escritorios enfrentados con sillas puestos ';
    m('of_bench2', 'Bench Desk 60×60 (2 people)', 'Bench 60×60 (2)', OFI, BEN + 'dos', function (P) { corrida(P, 60, 1); });
    m('of_bench4', 'Bench Desk 120×60 (4 people)', 'Bench 120×60 (4)', OFI, BEN + 'cuatro', function (P) { corrida(P, 120, 2); });

    // sillas sueltas: el respaldo arriba, contra la pared
    function suelta(silla) { return function (P) { P.en(0, 0, 180, function (Q) { silla(Q); }); }; }
    m('of_silla', 'Office Chair 26×22', 'Office Chair', OFI, 'silla de oficina ejecutiva giratoria con ruedas butaca', suelta(sOf));
    m('of_silla_visita', 'Guest Chair 23×24', 'Guest Chair', OFI, 'silla de visita con brazos sala de espera butaca', function (P) {
      P.r(-8.5, -8, 17, 18.5, 2.5, CU); P.r(-11.5, -11, 3, 21, 1.4, CU); P.r(8.5, -11, 3, 21, 1.4, CU); P.r(-11.5, -13.5, 23, 4, 1.8, CU); P.l(-7, -7.2, 7, -7.2, HI);
    });
    m('of_silla_apilable', 'Stacking Chair 19×19', 'Stacking Chair', OFI, 'silla apilable plegable sencilla banquete', suelta(sVi));
    // la fila de espera: asientos en una viga, con brazos entre uno y otro
    function espera(P, n) {
      var w = n * 23 + 2, x0 = -w / 2; P.tapa(['M', x0, -11, 'L', -x0, -11, 'L', -x0, 9, 'L', x0, 9, 'Z']);
      for (var i = 0; i < n; i++) { P.r(x0 + 2 + i * 23, -9, 21, 21.5, 2.5, CU); P.r(x0 + 2 + i * 23, -12.5, 21, 3.5, 1.5, CU); }
      for (i = 0; i <= n; i++) P.r(x0 + i * 23, -8, 2, 17, 0.9);
    }
    [2, 3, 4].forEach(function (n) {
      m('of_espera' + n, 'Waiting Room Chairs ' + (n * 23 + 2) + '×25 (' + n + ' seats)', 'Waiting Chairs ×' + n, OFI, 'fila de espera sillas sala de espera asientos ' + { 2: 'dos', 3: 'tres', 4: 'cuatro' }[n] + ' puestos', function (P) { espera(P, n); });
    });
    m('of_mesa_centro', 'Coffee Table 48×24', 'Coffee Table 48×24', OFI + ' casa', 'mesa de centro sala mesita', function (P) { P.rc(0, 0, 48, 24, 2, CU); P.rc(0, 0, 44, 20, 1.2, FI); });
    m('of_mesa_esquina', 'End Table 24×24', 'End Table 24×24', OFI + ' casa', 'mesa esquinera auxiliar mesita con lampara', function (P) { P.rc(0, 0, 24, 24, 1.5, CU); P.c(0, 0, 7, FI); P.c(0, 0, 2.6, FI); P.l(-4.5, 0, 4.5, 0, HI); P.l(0, -4.5, 0, 4.5, HI); });

    // mesas con sus sillas
    var MS = 'mesa con sillas comedor reunion cafeteria table chairs ';
    m('of_mesa36_4', 'Table 36×36 with 4 Chairs', 'Table 36×36 (4)', OFI, MS + 'cuadrada cuatro', function (P) { mesaCon(P, 36, 36, 1, sVi, 1, 0, 1); });
    m('of_mesa48_4', 'Table 48×30 with 4 Chairs', 'Table 48×30 (4)', OFI, MS + 'rectangular cuatro', function (P) { mesaCon(P, 48, 30, 1, sVi, 2, 23); });
    m('of_mesa60_6', 'Table 60×30 with 6 Chairs', 'Table 60×30 (6)', OFI, MS + 'rectangular seis', function (P) { mesaCon(P, 60, 30, 1, sVi, 2, 26, 1); });
    m('of_mesa72_6', 'Table 72×30 with 6 Chairs', 'Table 72×30 (6)', OFI, MS + 'rectangular seis', function (P) { mesaCon(P, 72, 30, 1, sVi, 3, 23.5); });
    m('of_mesa96_8', 'Table 96×30 with 8 Chairs', 'Table 96×30 (8)', OFI, MS + 'rectangular ocho', function (P) { mesaCon(P, 96, 30, 1, sVi, 4, 23.5); });
    function redonda(P, d, n, silla, a0) { P.c(0, 0, d / 2, CU); ronda(P, silla, n, d / 2, a0 || 0); }
    m('of_red36_2', 'Round Table 36" with 2 Chairs', 'Round 36" (2)', OFI, MS + 'redonda dos', function (P) { redonda(P, 36, 2, sVi, 90); });
    m('of_red42_4', 'Round Table 42" with 4 Chairs', 'Round 42" (4)', OFI, MS + 'redonda cuatro', function (P) { redonda(P, 42, 4, sVi, 0); });
    m('of_red60_8', 'Round Table 60" with 8 Chairs', 'Round 60" (8)', OFI, MS + 'redonda ocho', function (P) { redonda(P, 60, 8, sVi, 0); });
    function plegable(P, w) { P.rc(0, 0, w, 30, 1.5, CU); [-1, 1].forEach(function (s) { P.r(s * (w / 2 - 8) - 0.7, -12, 1.4, 24, 0, OF); P.l(s * (w / 2 - 8.7), 0, s * 4, 0, OF); }); P.l(0, -15, 0, 15, FI); }
    m('of_pleg72', 'Folding Table 72×30', 'Fold Table 72×30', OFI, 'mesa plegable portatil sin sillas', function (P) { plegable(P, 72); });
    m('of_pleg96', 'Folding Table 96×30', 'Fold Table 96×30', OFI, 'mesa plegable portatil sin sillas', function (P) { plegable(P, 96); });

    // conferencia: la mesa, sus tomas al centro y sillas de oficina
    function tomas(P, xs) { xs.forEach(function (x) { P.rc(x, 0, 10, 4, 0.8, FI); P.c(x - 2.5, 0, 0.9, HI); P.c(x + 2.5, 0, 0.9, HI); }); }
    var CO = 'mesa de conferencia reuniones junta sala de juntas con sillas conference ';
    m('of_conf72', 'Conference Table 72×36 with 6 Chairs', 'Conf 72×36 (6)', OFI, CO + 'seis', function (P) { mesaCon(P, 72, 36, 3, sOf, 2, 31, 1); tomas(P, [0]); });
    m('of_conf96', 'Conference Table 96×48 with 8 Chairs', 'Conf 96×48 (8)', OFI, CO + 'ocho', function (P) { mesaCon(P, 96, 48, 3, sOf, 3, 30, 1); tomas(P, [0]); });
    // la de bote: los lados largos hacen barriga y las cabeceras son más angostas
    function bote(P, L, W, l, paso, cajas) {
      var s = 5, R = (L * L / 4 + s * s) / (2 * s), y = W / 2 - s, bo = function (x) { return W / 2 - R + Math.sqrt(R * R - x * x); };
      P.p(['M', -L / 2, -y, 'A', R, 0, 1, L / 2, -y, 'L', L / 2, y, 'A', R, 0, 1, -L / 2, y, 'Z'], CU);
      reparte(l, paso).forEach(function (x) { P.en(x, bo(x), 0, function (Q) { sOf(Q, function (z) { return bo(x + z) - bo(x); }); }); P.en(x, -bo(x), 180, function (Q) { sOf(Q, function (z) { return bo(x - z) - bo(x); }); }); });
      P.en(-L / 2, 0, 90, function (Q) { sOf(Q, recto); }); P.en(L / 2, 0, -90, function (Q) { sOf(Q, recto); }); tomas(P, cajas);
    }
    m('of_conf120', 'Boat Conference Table 120×48 with 10 Chairs', 'Conf 120×48 (10)', OFI, CO + 'bote ovalada diez', function (P) { bote(P, 120, 48, 4, 28, [-24, 24]); });
    m('of_conf144', 'Boat Conference Table 144×48 with 12 Chairs', 'Conf 144×48 (12)', OFI, CO + 'bote ovalada doce', function (P) { bote(P, 144, 48, 5, 28, [-36, 0, 36]); });
    m('of_conf192', 'Boat Conference Table 192×54 with 16 Chairs', 'Conf 192×54 (16)', OFI, CO + 'bote ovalada dieciseis', function (P) { bote(P, 192, 54, 7, 27, [-54, 0, 54]); });

    // recepción: la repisa alta (12") del lado del público, arriba; la superficie de trabajo y la silla, abajo
    var RE = 'recepcion mostrador de recepcion mesa counter front desk con silla repisa ';
    function recep(P, w, h, n) { P.rc(0, 0, w, h, 0.6, CU); P.l(-w / 2, 12 - h / 2, w / 2, 12 - h / 2); P.l(-w / 2, 10.5 - h / 2, w / 2, 10.5 - h / 2, FI); reparte(n, w / n).forEach(function (x) { P.en(x, h / 2, 0, function (Q) { compu(Q, 18.5); sOf(Q, recto); }); }); }
    m('of_recep72', 'Reception Desk 72×30', 'Reception 72×30', OFI, RE + 'recta', function (P) { recep(P, 72, 30, 1); });
    m('of_recep96', 'Reception Desk 96×30', 'Reception 96×30', OFI, RE + 'recta', function (P) { recep(P, 96, 30, 1); });
    function recepL(P, W) {
      var w = W / 2; P.g([[-w, -36], [w, -36], [w, 36], [w - 24, 36], [w - 24, -6], [-w, -6]], CU);
      P.p(['M', -w, -24, 'L', w - 12, -24, 'L', w - 12, 36]); P.p(['M', -w, -25.5, 'L', w - 10.5, -25.5, 'L', w - 10.5, 36], FI);
      P.en((-w + w - 24) / 2, -6, 0, function (Q) { compu(Q, 18.5); sOf(Q, recto); });
    }
    m('of_recepL72', 'L-Reception Desk 72×72', 'Recep. L 72×72', OFI, RE + 'en L esquina', function (P) { recepL(P, 72); });
    m('of_recepL96', 'L-Reception Desk 96×72', 'Recep. L 96×72', OFI, RE + 'en L esquina', function (P) { recepL(P, 96); });
    // la curva: un arco de 96" de punta a punta y 30" de fondo
    m('of_recep_curva', 'Curved Reception Desk 96×42', 'Curved Recep. 96"', OFI, RE + 'curva redonda circular', function (P) {
      var s = 0.8, c = 0.6, q = function (r, z) { return [z * r * s, -r * c]; }, a = q(60, -1), b = q(60, 1), e = q(30, 1), f = q(30, -1), g = q(48, -1), h = q(48, 1), i = q(49.5, -1), j = q(49.5, 1);
      P.p(['M', a[0], a[1], 'A', 60, 0, 1, b[0], b[1], 'L', e[0], e[1], 'A', 30, 0, 0, f[0], f[1], 'Z'], CU);
      P.p(['M', g[0], g[1], 'A', 48, 0, 1, h[0], h[1]]); P.p(['M', i[0], i[1], 'A', 49.5, 0, 1, j[0], j[1]], FI);
      // la silla, 3" más afuera: el borde baja a los lados y se comía los brazos (D13-V7)
      P.en(0, -30, 0, function (Q) { compu(Q, 18.5, 18); }); P.en(0, -27, 0, function (Q) { sOf(Q, function (x) { return 27 - Math.sqrt(900 - x * x); }); });
    });

    /* ---- aparatos ---- */
    m('of_copiadora', 'Floor Copier 46×28', 'Copier 46×28', OFI, 'copiadora fotocopiadora impresora grande multifuncional printer copy machine', function (P) {
      P.r(-13, -14, 26, 28, 1, CU); P.r(-11, -12, 22, 17.5, 0.8, FI); P.r(-11, -12, 22, 4, 0.8, FI); P.r(-3, 7.5, 13, 4.5, 0.6, FI); P.r(-10.5, 8, 5, 3.5, 0.4, HI);
      P.r(-22, -8, 9, 14, 0.8, CU); P.l(-20, -5.5, -13, -5.5, HI); P.l(-20, 3.5, -13, 3.5, HI); P.r(13, -10, 11, 17, 0.8, CU); P.l(15.5, -7, 15.5, 4, HI); P.l(18, -7, 18, 4, HI); P.t(0, -1.2, 5, 'COPIER');
    });
    m('of_impresora', 'Desktop Printer 18×16', 'Printer 18×16', OFI, 'impresora de mesa', function (P) { P.rc(0, 0, 18, 16, 1.2, CU); P.r(-5.5, -6.5, 11, 3.4, 0, FI); P.l(-7, -1.2, 7, -1.2, FI); P.r(-5.5, 1, 11, 7, 0, FI); P.l(-3.5, 3, 3.5, 3, HI); P.l(-3.5, 4.6, 3.5, 4.6, HI); P.c(7.2, 5.6, 0.7, HI); });
    m('of_plotter', 'Plotter 64×28', 'Plotter 64×28', OFI, 'plotter impresora de planos de rollo gran formato', function (P) {
      P.r(-32, -14, 64, 15, 1.5, CU); P.r(-32, -12, 7, 11, 0.8, FI); P.r(25, -12, 7, 11, 0.8, FI); P.r(-23, -11.5, 46, 4, 1.5, FI); P.l(-23, -4.5, 23, -4.5, FI);
      P.g([[-19, 1], [19, 1], [19, 14], [-19, 14]], CU); [4, 7, 10].forEach(function (y) { P.l(-15, y, y > 8 ? 4 : 13, y, HI); }); P.p(['M', -23, 1, 'L', -23, 8, 'L', -19, 11], FI); P.p(['M', 23, 1, 'L', 23, 8, 'L', 19, 11], FI);
    });
    m('of_trituradora', 'Paper Shredder 16×12', 'Shredder', OFI, 'trituradora de papel destructora', function (P) { P.rc(0, 0, 16, 12, 1.2, CU); P.r(-5.5, -4, 11, 1.4, 0.4, FI); reparte(8, 1.3).forEach(function (x) { P.l(x, -1.4, x, 3.6, HI); }); });
    m('of_cafetera', 'Coffee Maker 12×16', 'Coffee Maker', OFI, 'cafetera cafe', function (P) { P.rc(0, 0, 12, 16, 1, CU); P.r(-5, -7, 10, 5, 0.6, FI); P.c(0, 2.4, 4, FI); P.c(0, 2.4, 2.8, HI); P.p(['M', 3.6, 4.1, 'C', 6.2, 5, 5, 8, 2.2, 6], FI); });
    m('of_rack', 'Server Rack 24×42', 'Server Rack 24×42', OFI, 'rack de servidores gabinete de datos red telecomunicaciones cuarto de datos IDF MDF', function (P) { P.rc(0, 0, 24, 42, 0, CU); P.l(-12, -19, 12, -19, FI); P.l(-12, 19, 12, 19, FI); P.rc(0, 0, 19, 30, 0, OF); P.l(4, 20, 8, 20, FI); P.t(0, 0, 5.5, 'RACK'); });
    m('of_rack_pared', 'Wall Rack 24×18', 'Wall Rack 24×18', OFI, 'rack de pared gabinete de datos red telecomunicaciones IDF', function (P) { P.rc(0, 0, 24, 18, 0, CU); P.l(-12, -6.5, 12, -6.5, FI); P.l(-12, 7, 12, 7, FI); P.l(4, 8, 8, 8, FI); P.t(0, 0.3, 5.5, 'RACK'); });
    m('of_caja_fuerte', 'Safe 24×24', 'Safe 24×24', OFI, 'caja fuerte seguridad bobeda', function (P) { P.rc(0, 0, 24, 24, 1, CU); P.r(-9.5, -9.5, 19, 17, 0.5, FI); P.l(-12, 9.5, 12, 9.5, FI); P.c(4.5, 10.8, 0.9, FI); P.l(-7, 10.8, 0, 10.8, FI); P.t(0, -1, 5, 'SAFE'); });
    m('of_pantalla', 'Wall Display 48×4 (55" TV)', 'Wall Display 48"', OFI, 'pantalla de pared television televisor tv monitor display', function (P) { P.r(-6, -2, 12, 1.8, 0, FI); P.r(-24, -0.2, 48, 2.2, 0.6, CU); P.l(-22, 1.2, 22, 1.2, HI); });

    /* ---- guardar ---- */
    var AR = 'archivo archivador archivero file filing cabinet gavetas ';
    m('of_arch36', 'Lateral File 36×18', 'Lateral File 36×18', OFI, AR + 'lateral', function (P) { P.rc(0, 0, 36, 18, 0, CU); frente(P, -18, 7.6, 36, 1, 5); P.t(0, -1, 5.5, 'FILE'); });
    m('of_arch42', 'Lateral File 42×18', 'Lateral File 42×18', OFI, AR + 'lateral', function (P) { P.rc(0, 0, 42, 18, 0, CU); frente(P, -21, 7.6, 42, 1, 6); P.t(0, -1, 5.5, 'FILE'); });
    m('of_arch_v', 'Vertical File 15×28', 'File Cab. 15×28', OFI, AR + 'vertical', function (P) { P.rc(0, 0, 15, 28, 0, CU); frente(P, -7.5, 12.6, 15, 1, 2.2); P.t(0, -1, 5, 'FILE'); });
    m('of_credenza', 'Credenza 72×20', 'Credenza 72×20', OFI, 'credenza aparador mueble bajo buffet', function (P) { P.rc(0, 0, 72, 20, 0.6, CU); frente(P, -36, 8.6, 72, 4); P.l(-36, -8.4, 36, -8.4, HI); });
    m('of_gabinete', 'Storage Cabinet 36×18', 'Storage Cab. 36×18', OFI, 'gabinete de guardar armario metalico papeleria suministros', function (P) { P.rc(0, 0, 36, 18, 0, CU); P.l(-18, 7.6, 18, 7.6, FI); P.l(0, 7.6, 0, 9, FI); P.l(-4, 8.3, -1.6, 8.3, FI); P.l(1.6, 8.3, 4, 8.3, FI); P.l(-18, -9, 18, 7.6, HI); P.l(18, -9, -18, 7.6, HI); });
    m('of_pedestal', 'Mobile Pedestal 15×22', 'Pedestal 15×22', OFI, 'pedestal cajonera gavetas con ruedas bajo escritorio', function (P) { P.rc(0, 0, 15, 22, 0.6, CU); P.rc(0, -1, 12, 17, 0.4, FI); frente(P, -7.5, 9.6, 15, 1, 2.5); });

    /* ============================ MÉDICO ============================ */
    var MED = 'medico', CA = 'camilla ';
    // el fregadero con su llave: la cubeta, el desagüe y el caño que cae adentro
    function pila(P, cx, cy, w, h, doble) {
      var n = doble ? 2 : 1, a = (w - (n - 1) * 1.6) / n; for (var i = 0; i < n; i++) { var x = cx - w / 2 + i * (a + 1.6); P.r(x, cy - h / 2, a, h, 2.2, FI); P.c(x + a / 2, cy + (doble ? 0 : 1), 0.9, HI); }
      P.c(cx, cy - h / 2 - 1.5, 0.9, FI); P.l(cx, cy - h / 2 - 0.6, cx, cy - h / 2 + 4, FI);
    }
    m('med_camilla', 'Exam Table 27×72', 'Exam Table 27×72', MED, CA + 'de examen consultorio examinacion mesa sala de examen', function (P) {
      P.rc(0, 0, 27, 72, 3, CU); P.r(-10.5, -35, 21, 3, 1.4, FI); P.l(-10.5, -32, -10.5, 25, FI); P.l(10.5, -32, 10.5, 25, FI); P.r(-8.5, -30, 17, 10.5, 4, FI); P.l(-10.5, 25, 10.5, 25, FI);
      P.l(-13.5, -14, -10.5, -14, FI); P.l(10.5, -14, 13.5, -14, FI); P.r(-9.5, 27, 19, 7, 1, FI); P.l(-9.5, 30.5, 9.5, 30.5, HI);
    });
    m('med_camilla_elec', 'Power Exam Table 28×74', 'Power Exam 28×74', MED, CA + 'de examen electrica sillon mesa sala de examen consultorio', function (P) {
      P.rc(0, 0, 28, 74, 5, CU); P.r(-8, -35, 16, 9, 3.5, FI); P.p(['M', -14, -23, 'C', -7, -20, 7, -20, 14, -23], FI); P.p(['M', -14, 5, 'C', -7, 8, 7, 8, 14, 5], FI); P.l(-14, 25, 14, 25, FI);
      P.r(-13.2, -8, 2.2, 18, 1.1, FI); P.r(11, -8, 2.2, 18, 1.1, FI); P.r(-7, -14, 14, 32, 1, OF); P.r(-8, 28, 16, 6, 1.5, FI);
    });
    m('med_procedimientos', 'Procedure Table 30×76', 'Procedure 30×76', MED, 'mesa de procedimientos cirugia quirofano operaciones con lampara', function (P) {
      P.r(-9, -38, 18, 12, 3.5, CU); P.r(-15, -25.4, 30, 31, 2, CU); P.r(-15, 6.2, 30, 14, 1.5, CU); P.r(-15, 20.8, 30, 17.2, 3, CU); P.r(-6, -35.5, 12, 7, 2.5, FI);
      P.c(0, -4, 12.5, OF); [0, 120, 240].forEach(function (g) { var a = g * Math.PI / 180; P.c(5.6 * Math.sin(a), -4 - 5.6 * Math.cos(a), 3.6, HI); }); P.l(-15, 13, 15, 13, HI);
    });
    m('med_cama', 'Hospital Bed 36×88', 'Hospital Bed 36×88', MED, 'cama de hospital con barandas paciente habitacion', function (P) {
      P.r(-18, -44, 36, 3, 1.2, CU); P.r(-18, 41, 36, 3, 1.2, CU); P.r(-16, -40.4, 32, 80.8, 3, CU); P.r(-11.5, -37.5, 23, 13, 4.5, FI);
      P.l(-16, -16, 16, -16, FI); P.l(-16, -11, 16, -11, FI); P.l(16, 28, 4, 40.4, FI);
      [-1, 1].forEach(function (s) { var x = s < 0 ? -18 : 16.4; P.r(x, -29, 1.6, 22, 0.8, CU); P.r(x, -3, 1.6, 26, 0.8, CU); });
    });
    m('med_ruedas', 'Stretcher 32×83', 'Stretcher 32×83', MED, CA + 'de ruedas de transporte emergencia con barandas gurney', function (P) {
      P.rc(0, 0, 26, 75, 4, CU); P.r(-8.5, -34.5, 17, 11, 4, FI); P.l(-13, -14, 13, -14, FI); P.l(-13, 8, 13, 8, FI);
      [-1, 1].forEach(function (s) {
        P.r(s < 0 ? -16 : 14.4, -20, 1.6, 44, 0.8, CU); [-16, 2, 20].forEach(function (y) { P.l(s * 13, y, s * 14.4, y, FI); }); [-19, 29].forEach(function (y) { P.c(s * 8.5, y, 3, OF); });
        P.p(['M', -8.5, s * 37.5, 'L', -8.5, s * 40, 'A', 1.5, 0, s < 0 ? 1 : 0, -7, s * 41.5, 'L', 7, s * 41.5, 'A', 1.5, 0, s < 0 ? 1 : 0, 8.5, s * 40, 'L', 8.5, s * 37.5], { g: 0.6 });
      });
    });
    m('med_fisio', 'Treatment Table 30×73', 'Treatment 30×73', MED, CA + 'mesa de fisioterapia masaje terapia quiropractico massage', function (P) {
      P.rc(0, 0, 30, 73, 3, CU); P.rc(0, 0, 27, 70, 2, HI); P.e(0, -29, 5.6, 6, FI); P.p(['M', -2.4, -32.5, 'C', -3.6, -28, -2.6, -26, -1.5, -24.6, 'L', 1.5, -24.6, 'C', 2.6, -26, 3.6, -28, 2.4, -32.5, 'C', 1.4, -33.6, -1.4, -33.6, -2.4, -32.5, 'Z'], FI); P.l(-15, -20, 15, -20, FI); P.l(-15, 14, 15, 14, FI);
    });
    m('med_cuna', 'Pediatric Crib 30×54', 'Crib 30×54', MED + ' casa', 'cuna de bebe nino pediatria con barandas', function (P) {
      P.rc(0, 0, 30, 54, 1, CU); P.rc(0, 0, 26, 50, 2, FI); reparte(12, 4).forEach(function (y) { P.l(-15, y, -13, y, FI); P.l(13, y, 15, y, FI); }); P.l(-13, -4, 13, -4, FI); P.l(-13, 0, 13, 0, HI); P.l(13, 13, 1, 25, HI);
    });
    m('med_bacinete', 'Bassinet 18×32', 'Bassinet 18×32', MED, 'cuna de recien nacido bebe maternidad bacinete', function (P) {
      P.rc(0, 0, 18, 32, 2, CU); P.r(-7.5, -14, 15, 25, 3.5, FI); P.c(0, -7, 2.7, FI); P.p(['M', -2.2, -5.4, 'C', -5.5, -2, -4.6, 5, 0, 8, 'C', 4.6, 5, 5.5, -2, 2.2, -5.4], FI); P.p(['M', -4, -2, 'L', 3.6, 3.4], HI); P.l(-6, 13.6, 6, 13.6, FI);
    });

    // el sillón dental con lo suyo: la escupidera a un lado, la bandeja del doctor al otro y la lámpara encima
    m('med_dental', 'Dental Chair with Unit 66×76', 'Dental Chair + Unit', MED, 'sillon dental silla de dentista con unidad lampara odontologia', function (P) {
      P.r(-5.5, -38, 11, 9, 3.5, CU); P.p(['M', -7, -28.5, 'C', -13.8, -28.5, -11.6, -12, -10.5, -1.5, 'L', 10.5, -1.5, 'C', 11.6, -12, 13.8, -28.5, 7, -28.5, 'Z'], CU);
      P.p(['M', -10.5, -1, 'L', -11, 13, 'C', -10.5, 22, -8, 26, -7.6, 34, 'A', 4, 0, 0, -3.6, 38, 'L', 3.6, 38, 'A', 4, 0, 0, 7.6, 34, 'C', 8, 26, 10.5, 22, 11, 13, 'L', 10.5, -1, 'Z'], CU); P.p(['M', -10.7, 13, 'C', -4, 16, 4, 16, 10.7, 13], FI);
      P.r(-14.2, -10, 2.6, 17, 1.3, CU); P.r(11.6, -10, 2.6, 17, 1.3, CU);
      P.r(-33, -14, 12, 21, 3, CU); P.c(-27, -7, 4.4, FI); P.c(-27, -7, 0.8, FI); P.c(-27, 2, 1.7, FI); P.l(-21, 0, -14.2, 0, FI);
      P.r(17, -15, 16, 11, 1.5, CU); [20, 23, 26, 29.5].forEach(function (x) { P.l(x, -12.5, x, -6.5, FI); }); P.p(['M', 25, -4, 'L', 25, 3, 'L', 14.2, 3], FI);
      P.p(['M', -27, -14, 'L', -21, -25, 'L', -6, -20], FI); P.r(-6, -23, 12, 5, 2.4, FI);
    });
    m('med_infusion', 'Infusion Recliner 33×62', 'Infusion Chair 33×62', MED, 'sillon de infusion quimioterapia dialisis reclinable tratamiento', function (P) {
      P.r(-11, -31, 22, 22, 4, CU); P.r(-8, -29, 16, 7.5, 3, FI); P.r(-11, -8.6, 22, 18.6, 2, CU); P.r(-10.5, 10.4, 21, 20.6, 3.5, CU); P.r(-16.5, -17, 5, 26, 2.2, CU); P.r(11.5, -17, 5, 26, 2.2, CU); P.l(-10.5, 20, 10.5, 20, HI);
    });
    m('med_sangre', 'Blood Draw Chair 30×30', 'Blood Draw Chair', MED, 'silla para sacar sangre flebotomia laboratorio phlebotomy', function (P) {
      P.r(-9.5, -15, 19, 3.6, 1.6, CU); P.r(-9.5, -11, 19, 18.5, 2.5, CU); P.r(-15, -9, 5, 20, 2.2, CU); P.r(10, -9, 5, 20, 2.2, CU); P.r(-13, 11.2, 26, 3.8, 1.8, CU); P.c(12.5, 9.2, 0.9, FI);
    });
    m('med_silla_ruedas', 'Wheelchair 26×42', 'Wheelchair 26×42', MED, 'silla de ruedas discapacitado ada accesible', function (P) {
      P.r(-8.6, -9, 17.2, 17, 1.5, CU); P.r(-9.4, -12, 18.8, 2.6, 1.2, CU);
      [-1, 1].forEach(function (s) {
        P.r(s < 0 ? -13 : 11.2, -15, 1.8, 24, 0.9, CU); P.r(s < 0 ? -10.8 : 9, -8.6, 1.8, 13, 0.8, CU); P.r(s < 0 ? -11.4 : 10, 11.5, 1.4, 6, 0.7, CU); P.l(s * 8.2, -12, s * 8.2, -17, { g: 0.9 }); P.l(s * 6, 8, s * 6, 18.5, FI); P.r(s < 0 ? -8.4 : 1.4, 18.5, 7, 6.5, 1, CU);
      });
    });
    m('med_banqueta', 'Rolling Stool 16"', 'Rolling Stool', MED, 'banqueta con ruedas taburete doctor giratorio', function (P) { P.c(0, 0, 8, CU); P.c(0, 0, 6.2, HI); for (var i = 0; i < 5; i++) { var a = i * 72 * Math.PI / 180, s = Math.sin(a), c = -Math.cos(a); P.l(8 * s, 8 * c, 9.6 * s, 9.6 * c); P.c(11 * s, 11 * c, 1.4); } });

    /* ---- carros, mesas y divisiones ---- */
    m('med_mayo', 'Mayo Stand 21×16', 'Mayo Stand', MED, 'mesa de mayo instrumentos bandeja cirugia', function (P) {
      P.rc(0, 0, 21, 16, 2, CU); P.rc(0, 0, 18.4, 13.4, 1.4, FI); P.l(-6, -4, -6, 4, FI); P.l(-3.4, -4, -3.4, 3, FI); P.l(-0.8, -4, -0.8, 4.4, FI);
      P.l(3, -4.4, 5.8, 2, FI); P.l(6.4, -4.4, 3.6, 2, FI); P.c(3.2, 3.2, 1.2, FI); P.c(6.2, 3.2, 1.2, FI);
    });
    m('med_carro', 'Instrument Cart 36×20', 'Instrum. Cart 36×20', MED, 'carro de instrumentos con ruedas carrito curaciones', function (P) {
      P.rc(0, 0, 36, 20, 1.2, CU); P.rc(0, 0, 33, 17, 0.8, FI); P.r(-14, -6, 13, 9, 1, FI); [-11.5, -9, -6.5, -4].forEach(function (x) { P.l(x, -4, x, 1.4, HI); }); P.c(6, -1, 4, FI); P.c(6, -1, 3, HI); P.c(12.5, -4.5, 1.7, FI); P.c(12.5, 0, 1.7, FI); P.c(12.5, 4.5, 1.7, FI);
    });
    m('med_paro', 'Crash Cart 32×25', 'Crash Cart 32×25', MED, 'carro de paro codigo azul emergencia desfibrilador', function (P) {
      P.rc(0, 0, 32, 25, 1.2, CU); P.l(-16, -10.6, 16, -10.6, FI); P.r(-13.5, -9, 14, 9.5, 1, FI); P.p(['M', -5.6, -7.6, 'L', -8.4, -3.8, 'L', -5.4, -4.8, 'L', -8, -1], FI); P.r(4, -9, 5, 9.5, 2.4, FI); P.r(10.4, -9, 3.4, 9.5, 0.6, FI); P.t(0, 5, 5, 'CRASH'); frente(P, -16, 11, 32, 1, 5);
    });
    m('med_suero', 'IV Pole 22"', 'IV Pole', MED, 'soporte de suero porta sueros pedestal intravenoso', function (P) {
      P.c(0, 0, 11, OF); P.c(0, 0, 1.3); for (var i = 0; i < 5; i++) { var a = i * 72 * Math.PI / 180, s = Math.sin(a), c = -Math.cos(a); P.l(1.3 * s, 1.3 * c, 7.6 * s, 7.6 * c); P.c(9 * s, 9 * c, 1.4); }
      P.r(-2, 2.8, 4, 6, 1.2, FI); P.l(0, 1.3, 0, 2.8, FI);
    }, 'none');
    m('med_puente', 'Overbed Table 30×15', 'Overbed Table', MED, 'mesa puente para cama hospital comida', function (P) { P.rc(0, 0, 30, 15, 2, CU); P.rc(0, 0, 27.4, 12.4, 1.2, HI); P.l(-12, -4, 10, -4, OF); P.l(-12, 4, 10, 4, OF); P.l(-12, -4, -12, 4, OF); });
    m('med_velador', 'Bedside Cabinet 20×18', 'Bedside Cab. 20×18', MED, 'velador mesa mesita de noche hospital buro', function (P) { P.rc(0, 0, 20, 18, 1, CU); P.r(-8, -7, 16, 11, 1, HI); P.c(-3.5, -2, 3, FI); P.c(-3.5, -2, 1, FI); frente(P, -10, 7.6, 20, 1, 3); });
    m('med_biombo', 'Folding Screen 72×12 (3 panels)', 'Folding Screen 72"', MED, 'biombo mampara privacidad division', function (P) {
      var Q = [[-36, 4.6], [-12, -6], [12, 4.6], [36, -6]]; for (var i = 0; i < 3; i++) P.g([Q[i], Q[i + 1], [Q[i + 1][0], Q[i + 1][1] + 1.4], [Q[i][0], Q[i][1] + 1.4]], CU);
      [1, 2].forEach(function (j) { P.c(Q[j][0], Q[j][1] + 0.7, 0.7, FI); });
    });
    m('med_cortina', 'Cubicle Curtain Track 96×84', 'Curtain Track 96×84', MED, 'cortina de cubiculo riel hospital division privacidad', function (P) {
      P.p(['M', -48, -42, 'L', -48, 30, 'A', 12, 0, 0, -36, 42, 'L', 36, 42, 'A', 12, 0, 0, 48, 30, 'L', 48, -42], raya(96));
      [-1, 1].forEach(function (s) { var L = ['M', s * 46.4, -42]; for (var i = 0; i < 9; i++) { L.push('A', 1.6, 0, (i % 2 ? 1 : 0) ^ (s > 0 ? 1 : 0), s * 46.4, -42 + (i + 1) * 2.6); } P.p(L, FI); });
    }, 'none');

    /* ---- mostradores, laboratorio y equipos ---- */
    m('med_mostrador', 'Counter with Sink 60×24', 'Counter+Sink 60×24', MED, 'mostrador con lavamanos consultorio mueble fregadero gabinete', function (P) { P.rc(0, 0, 60, 24, 0, CU); P.l(-30, -11, 30, -11, HI); pila(P, 13, 0.5, 18, 14); frente(P, -30, 11, 60, 4); });
    function microscopio(P, x, y) { P.en(x, y, 0, function (Q) { Q.r(-3, -4.5, 6, 9, 1.4, FI); Q.c(0, -0.6, 1.8, FI); Q.l(0, 1.2, 0, 3.4, FI); }); }
    function labo(P, w, n) { P.rc(0, 0, w, 30, 0.6, CU); P.r(-w / 2, -15, w, 7, 0, FI); reparte(Math.round(w / 6) - 1, 6).forEach(function (x, i) { P.c(x, -11.5, i % 3 === 1 ? 2 : 1.4, HI); }); reparte(n, w / n).forEach(function (x) { microscopio(P, x - 11, 2); P.en(x + 3, 15, 0, function (Q) { banqueta(Q, recto); }); }); }
    m('med_autoclave', 'Autoclave 20×22', 'Autoclave 20×22', MED, 'autoclave esterilizador esterilizacion sterilizer', function (P) { P.rc(0, 0, 20, 22, 1.4, CU); P.r(-7.5, -9, 15, 15, 5, OF); P.l(-10, 8, 10, 8, FI); P.r(-7, 8, 9, 3, 0.8, FI); P.c(6, 9.5, 0.9, FI); P.t(0, -1.5, 4.5, 'STER'); });
    m('med_refri', 'Medical Refrigerator 28×32', 'Med Fridge 28×32', MED, 'refrigerador medico nevera de laboratorio muestras freezer congelador', function (P) { P.rc(0, 0, 28, 32, 0.8, CU); P.l(-14, 13, 14, 13, FI); P.l(7, 14.5, 11, 14.5, FI); P.t(0, -4, 5.5, 'MED'); P.t(0, 3, 5.5, 'REF'); });
    m('med_balanza', 'Physician Scale 15×21', 'Scale 15×21', MED, 'balanza pesa bascula peso', function (P) { P.r(-7.5, -4.5, 15, 15, 1.6, CU); [-1.5, 1.5, 4.5, 7.5].forEach(function (y) { P.l(-5.4, y, 5.4, y, HI); }); P.r(-2.4, -8.4, 4.8, 3.9, 0.6, CU); P.r(-7.5, -10.5, 15, 2.1, 0.6, CU); P.r(1.6, -10.5, 2, 2.1, 0, HI); });
    m('med_ultrasonido', 'Ultrasound Machine 22×36', 'Ultrasound 22×36', MED, 'ultrasonido sonograma ecografia maquina equipo', function (P) {
      P.r(-9, -18, 18, 22, 2, CU); P.r(-10, -5, 20, 2.2, 1, CU); P.r(-11, 4, 22, 12, 4, CU); P.r(-7, 16, 14, 2, 1, CU); P.c(0, 12.4, 1.9, FI); P.r(-7, 6, 14, 3.6, 0.6, FI); P.c(-6, 12.4, 1, FI); P.c(6, 12.4, 1, FI); P.t(0, -11.5, 5.5, 'US');
    });
    m('med_rayosx', 'X-Ray Table 32×84 (with tube column)', 'X-Ray Table 32×84', MED, 'rayos x radiografia mesa y columna radiologia placa', function (P) {
      P.r(-16, -42, 32, 84, 2, CU); P.r(-12, -39, 24, 78, 1, HI); P.l(0, 13, 0, 39, OF); P.r(-30, -42, 3, 84, 0, FI); P.r(-34, -14, 11, 15, 1.2, CU); P.l(-23, -8.4, -8, -8.4); P.l(-23, -4.6, -8, -4.6); P.r(-8, -13, 16, 13, 2.5, CU); P.rc(0, -6.5, 8, 8, 0, FI); P.l(0, -10.5, 0, -2.5, FI); P.l(-4, -6.5, 4, -6.5, FI); P.t(0, -26, 6, 'X-RAY');
    });
    m('med_tomografo', 'CT Scanner 84×142', 'CT Scanner 84×142', MED, 'tomografo tomografia escaner ct cat scan resonancia', function (P) {
      P.r(-42, -71, 84, 40, 9, CU); P.r(-13, -31, 26, 102, 3, CU); P.r(-9, -28, 18, 96, 2.5, FI); P.r(-5.5, -25, 11, 9, 3, FI); P.l(-14, -71, -14, -31, OF); P.l(14, -71, 14, -31, OF); P.l(-42, -53, -14, -53, HI); P.l(14, -53, 42, -53, HI); P.p(['M', -26, -31, 'C', -22, -39, -14, -42, -14, -42], FI); P.p(['M', 26, -31, 'C', 22, -39, 14, -42, 14, -42], FI); P.l(-9, 40, 9, 40, HI); P.t(0, -52, 9, 'CT');
    });
    var EN = 'estacion de enfermeria enfermeras mostrador nurse station counter con sillas ';
    m('med_estacion', 'Nurses Station 96×30 (2 seats)', 'Nurse Sta. 96×30', MED, EN + 'recta', function (P) { recep(P, 96, 30, 2); });
    m('med_estacion_L', 'L-Nurses Station 120×96 (3 seats)', 'Nurse Sta. L 120×96', MED, EN + 'en L', function (P) {
      P.g([[-60, -48], [60, -48], [60, 48], [30, 48], [30, -18], [-60, -18]], CU); P.p(['M', -60, -36, 'L', 48, -36, 'L', 48, 48]); P.p(['M', -60, -37.5, 'L', 49.5, -37.5, 'L', 49.5, 48], FI);
      [-39, -2].forEach(function (x) { P.en(x, -18, 0, function (Q) { compu(Q, 18.5); sOf(Q, recto); }); }); P.en(30, 24, 90, function (Q) { compu(Q, 18.5); sOf(Q, recto); });
    });

    /* ---- farmacia (Edgar, 25/12: «medico que tenga cosas de farmacia») ---- */
    var FA = 'farmacia pharmacy ';
    // la caja registradora, vista por quien cobra (abajo): la pantallita del cliente, la pantalla y las teclas
    function cobro(P, x, y) { P.en(x, y, 0, function (Q) { Q.r(-7.5, -7, 15, 14, 1, FI); Q.r(-5.5, -5, 11, 3, 0.4, FI); [-3.5, 0, 3.5].forEach(function (a) { [0.8, 4].forEach(function (b) { Q.rc(a, b, 2.2, 1.9, 0.3, HI); }); }); }); }
    function entrega(P, w, n) { P.rc(0, 0, w, 30, 0.6, CU); P.l(-w / 2, -3, w / 2, -3); P.l(-w / 2, -4.5, w / 2, -4.5, FI); P.t(0, -9.6, 5.5, 'PICKUP'); reparte(n, w / n).forEach(function (x) { cobro(P, x - 8, 6); P.r(x + 7, 0.5, 8, 11, 0.4, FI); P.l(x + 7, 3, x + 15, 3, HI); P.r(n > 1 ? (x < 0 ? -30 : 26.4) : -26, -11.5, 3.6, 5.4, 0.6, FI); }); }
    m('far_entrega72', 'Pharmacy Pickup Counter 72×30', 'Pickup 72×30', MED, FA + 'mostrador de entrega recetas caja registradora', function (P) { entrega(P, 72, 1); });
    m('far_entrega96', 'Pharmacy Pickup Counter 96×30', 'Pickup 96×30', MED, FA + 'mostrador de entrega recetas caja registradora dos', function (P) { entrega(P, 96, 2); });
    m('far_recibo', 'Pharmacy Drop-Off Counter 48×30', 'Drop-Off 48×30', MED, FA + 'mostrador de recibir recetas dejar receta', function (P) { P.rc(0, 0, 48, 30, 0.6, CU); P.l(-24, -3, 24, -3); P.l(-24, -4.5, 24, -4.5, FI); P.t(0, -9.6, 5.5, 'DROP-OFF'); P.en(-6, 15, 0, function (Q) { compu(Q, 18.5); }); P.r(12, 1, 8.5, 11, 0.6, FI); P.r(13, 2.4, 6.5, 8, 0, HI); });
    m('far_consulta', 'Consultation Window 42×36 (2 partitions)', 'Consult Window', MED, FA + 'ventanilla de consulta privada consejeria mamparas', function (P) { P.r(-19.5, -6, 39, 24, 0, CU); P.r(-21, -18, 1.5, 36, 0, CU); P.r(19.5, -18, 1.5, 36, 0, CU); P.l(-19.5, 5, 19.5, 5, FI); P.l(-19.5, 6.4, 19.5, 6.4, FI); P.r(-6, 3.4, 12, 4.6, 0.6, FI); P.t(0, -0.8, 5, 'CONSULT'); });
    m('far_drive', 'Drive-Thru Window 48×24', 'Drive-Thru 48×24', MED, FA + 'ventanilla de drive thru carro auto servicio', function (P) { P.r(-24, -12, 48, 5, 0, CU); P.l(-21, -10.2, 3, -10.2, FI); P.l(-3, -8.8, 21, -8.8, FI); P.l(-21, -12, -21, -7, FI); P.l(21, -12, 21, -7, FI); P.r(-24, -7, 48, 19, 0.6, CU); P.r(-9, -7, 18, 9, 0, OF); P.t(0, 6.4, 4.5, 'DRIVE-THRU'); });
    // los frascos: unos redondos y otros en caja, para que el estante se lea lleno; la fila, centrada
    function frascos(P, w, y, alto) {
      var x = 0, A = [3, 3, 3.8, 3, 0, 3, 3.8, 0, 3], F = [], i = 0, g; for (;;) { g = A[i % 9] || 3.2; if (x + g > w - 3.4) break; F.push([x, g, A[i++ % 9]]); x += g + 0.5; }
      var x0 = -(x - 0.5) / 2; F.forEach(function (q) { if (q[2]) P.c(x0 + q[0] + q[1] / 2, y + alto - q[1] / 2, q[1] / 2, HI); else P.r(x0 + q[0], y + alto - 3, q[1], 3, 0, HI); });
    }
    function estMed(P, w) { P.rc(0, 0, w, 12, 0, CU); P.l(-w / 2, -4.8, w / 2, -4.8, FI); P.r(-w / 2, -6, 1.2, 12, 0, FI); P.r(w / 2 - 1.2, -6, 1.2, 12, 0, FI); frascos(P, w, -3.4, 3.8); frascos(P, w, 1.2, 3.8); }
    m('far_gavetero', 'Medicine Drawers 36×24', 'Rx Drawers 36×24', MED, FA + 'gavetero de medicinas gavetas medicamentos cajonera', function (P) { P.rc(0, 0, 36, 24, 0, CU); P.l(-18, 11, 18, 11, FI); reparte(3, 12).forEach(function (x) { P.r(x - 5.2, -10.6, 10.4, 20.4, 0, FI); P.l(x, -10.6, x, 9.8, HI); [-5.5, -0.4, 4.7].forEach(function (y) { P.l(x - 5.2, y, x + 5.2, y, HI); }); P.l(x - 1.8, 11.6, x + 1.8, 11.6, FI); }); });
    m('far_bolsas', 'Will-Call Bag Rack 36×12', 'Will-Call 36×12', MED, FA + 'bolsas por recoger recetas listas ganchos colgadas', function (P) { P.rc(0, 0, 36, 12, 0, CU); P.l(-18, 0, 18, 0); reparte(12, 2.8).forEach(function (x) { P.r(x - 0.7, -4.4, 1.4, 8.8, 0.3, HI); }); });
    // la bandeja de contar: la canal a un lado, las pastillas y la espátula
    function conteoRx(P, x, y) { P.en(x, y, 0, function (Q) { Q.g([[-6, -4], [6, -4], [6, 2.6], [4, 5], [-6, 5]], FI); Q.l(-3.4, -4, -3.4, 5, FI); [[-1, -1.6], [0.8, 0.2], [2.6, -1.4], [-0.6, 2], [2.4, 2.4], [4.2, 0.6]].forEach(function (q) { Q.c(q[0], q[1], 0.55, HI); }); Q.l(8, -4, 8, 4, FI); Q.r(7.1, 2, 1.8, 3, 0.4, FI); }); }
    function surtido(P, w, n) { P.rc(0, 0, w, 30, 0.6, CU); P.l(-w / 2, -14, w / 2, -14, HI); reparte(n, w / n).forEach(function (x) { P.en(x - w / n / 4, 15, 0, function (Q) { compu(Q, 26, 18); }); conteoRx(P, x + w / n / 4 - 3, 8.4); P.rc(x + w / n / 4, -7.4, 9, 9, 0.8, FI); P.l(x + w / n / 4 - 3, -4.6, x + w / n / 4 + 3, -4.6, FI); }); }
    m('far_surtido72', 'Rx Filling Table 72×30', 'Filling Table 72×30', MED, FA + 'mesa de preparacion surtir recetas computadora', function (P) { surtido(P, 72, 1); });
    m('far_surtido96', 'Rx Filling Table 96×30', 'Filling Table 96×30', MED, FA + 'mesa de preparacion surtir recetas computadora dos', function (P) { surtido(P, 96, 2); });
    m('far_conteo', 'Pill Counting Table 36×24', 'Pill Count 36×24', MED, FA + 'mesa bandeja de contar pastillas', function (P) { P.rc(0, 0, 36, 24, 0.6, CU); conteoRx(P, -3, 4.6); P.c(-12.5, -7.4, 1.8, FI); P.c(-8, -7.4, 1.8, FI); P.c(-3.5, -7.4, 1.8, FI); P.r(3, -10, 9, 6, 0.6, FI); P.l(4.6, -7, 10.4, -7, HI); });
    m('far_robot', 'Automatic Dispenser 60×30', 'Auto Dispenser 60×30', MED, FA + 'dispensador automatico robot de pastillas', function (P) { P.rc(0, 0, 60, 30, 0.8, CU); P.l(-30, 12, 30, 12, FI); reparte(9, 6).forEach(function (x) { P.r(x - 2.5, -13, 5, 5, 0.6, FI); P.r(x - 2.5, 5, 5, 5, 0.6, FI); }); P.r(17, 12, 10, 1.8, 0, FI); P.l(-24, 13.4, 6, 13.4, FI); P.t(0, -1.4, 5.5, 'DISPENSER'); });
    m('far_campana', 'Compounding Hood 48×32', 'Comp. Hood 48×32', MED, FA + 'campana de preparados flujo laminar esteril compounding', function (P) { P.rc(0, 0, 48, 32, 0.8, CU); P.l(-24, -9, 24, -9, FI); reparte(11, 4).forEach(function (x) { P.l(x, -14.6, x, -10.4, HI); }); P.r(-21.5, -9, 43, 21, 0, FI); P.l(-21.5, 8, 21.5, 8, OF); P.l(-24, 12, 24, 12, FI); P.t(0, 0, 6, 'HOOD'); });
    function refriVac(P, w, n) { P.rc(0, 0, w, 30, 0.8, CU); P.l(-w / 2, 12, w / 2, 12, FI); for (var i = 0; i < n; i++) { var a = -w / 2 + w / n * i, L = w / n; if (i) P.l(a, 12, a, 15, FI); P.r(a + 2, 12.8, L - 4, 1.2, 0, HI); } P.l(-w / 2 + 2, -13, w / 2 - 2, -13, HI); P.t(0, -4.4, 5, 'VACCINE'); P.t(0, 2.4, 5, 'REF'); }
    m('far_vacunas1', 'Vaccine Refrigerator 28×30 (1 door)', 'Vaccine Ref 28×30', MED, FA + 'refrigerador de vacunas nevera una puerta', function (P) { refriVac(P, 28, 1); });
    m('far_vacunas2', 'Vaccine Refrigerator 54×30 (2 doors)', 'Vaccine Ref 54×30', MED, FA + 'refrigerador de vacunas nevera dos puertas', function (P) { refriVac(P, 54, 2); });
    m('far_control', 'Controlled Drug Cabinet 24×20', 'C-II Cabinet 24×20', MED, FA + 'gabinete de controlados con llave narcoticos seguro', function (P) { P.rc(0, 0, 24, 20, 0, CU); P.r(-10.4, -8.4, 20.8, 14.6, 0, FI); P.l(-12, 7.8, 12, 7.8, FI); P.c(0, 8.9, 0.8, FI); P.l(5, 8.9, 8, 8.9, FI); P.t(0, -1, 5.5, 'C-II'); });
    m('far_presion', 'Blood Pressure Kiosk 32×50', 'BP Kiosk 32×50', MED, FA + 'quiosco de presion arterial tomar la presion maquina', function (P) { P.r(-16, -25, 32, 17, 2.5, CU); P.r(-9, -11.4, 18, 2, 0.8, FI); P.r(-15, -8, 8, 15, 2.5, CU); P.r(-14, -4, 6, 8, 2.4, FI); P.r(-6, -8, 12, 11, 0, { g: 0.5, f: 1 }); P.tapa(['M', -4, 3, 'L', 4, 3, 'L', 4, 7, 'L', -4, 7, 'Z']); P.r(-10, 7, 20, 18, 3, CU); P.l(-4, 3, -4, 7, FI); P.l(4, 3, 4, 7, FI); P.t(0, -17.6, 6, 'BP'); });
    m('far_silla_vacuna', 'Vaccination Chair with Side Table 42×24', 'Vaccine Chair+Table', MED, FA + 'silla de vacunas con mesita inyeccion inmunizacion', function (P) {
      P.r(-18, -6.5, 17, 18.5, 2.5, CU); P.r(-21, -9.5, 3, 21, 1.4, CU); P.r(-1, -9.5, 3, 21, 1.4, CU); P.r(-21, -12, 23, 4, 1.8, CU);
      P.r(5, -8, 16, 16, 1, CU); P.r(6.6, -6.4, 6, 5, 0.6, FI); P.c(17, -3.6, 1.6, FI); P.l(7.6, 3.4, 15.4, 3.4, FI); P.r(9.4, 2.4, 4, 2, 0.4, FI); P.l(7.6, 2.4, 7.6, 4.4, FI);
    });

    /* ============================ ESCUELA ============================ */
    var ESC = 'escuela', PU2 = 'pupitre escolar school ';
    m('esc_pupitre', 'Student Desk 24×18 (with chair)', 'Student Desk 24×18', ESC, PU2 + 'mesa de alumno con silla estudiante salon de clases', function (P) { P.rc(0, 0, 24, 18, 1.2, CU); P.l(-9, -6.6, 9, -6.6, FI); P.l(-9, -5.4, 9, -5.4, FI); P.en(0, 9, 0, function (Q) { sNi(Q, recto); }); });
    // el de paleta: la silla con su tabla al frente, sujeta por el brazo derecho
    m('esc_paleta', 'Tablet Arm Desk 24×30', 'Tablet Desk 24×30', ESC, PU2 + 'de paleta silla con paleta brazo estudiante', function (P) {
      P.p(['M', -12, -10, 'A', 5, 0, 1, -7, -15, 'L', 7, -15, 'A', 5, 0, 1, 12, -10, 'L', 12, 4, 'A', 2, 0, 1, 8, 4, 'L', 8, -1.5, 'A', 3, 0, 0, 5, -4.5, 'L', -9, -4.5, 'A', 3, 0, 1, -12, -7.5, 'Z'], CU); P.l(-7, -13, 6, -13, HI);
      P.en(-1.4, -2.4, 0, function (Q) { Q.r(-7.2, 0, 14.4, 14.5, 2.4, CU); respaldo(Q, 7.6, 15.6, 1, 1.8); Q.tapa(['M', -7.2, 0, 'L', 7.2, 0, 'L', 8.2, 14.4, 'L', 7.6, 16.8, 'L', -7.6, 16.8, 'L', -8.2, 14.4, 'Z']); });
    });
    m('esc_mesa2', 'Student Table 60×24 with 2 Chairs', 'Student Tbl 60×24', ESC, 'mesa de dos alumnos con sillas estudiantes salon de clases escolar school desk', function (P) { P.rc(0, 0, 60, 24, 1, CU); P.l(0, -12, 0, 12, HI); fila(P, sNi, [-15, 15], 12, 0); });
    // un solo juego de gavetas, a la derecha: a la izquierda cruzaba la computadora y la silla (D13-V7)
    m('esc_maestro', 'Teacher Desk 60×30 (with chair)', 'Teacher Desk 60×30', ESC, 'escritorio del maestro profesor con silla salon de clases escolar school', function (P) {
      P.rc(0, 0, 60, 30, 0.8, CU); P.r(14, -9, 15, 23, 0, OF); P.en(-8, 15, 0, function (Q) { compu(Q, 28, 18); }); P.r(5, -12, 7.5, 10, 0.3, FI); [-9.6, -7.6, -5.6].forEach(function (y) { P.l(6.4, y, 11, y, HI); }); P.en(-8, 15, 0, function (Q) { sOf(Q, recto); });
    });
    m('esc_silla', 'Student Chair 17×17', 'Student Chair', ESC, 'silla de alumno estudiante nino escolar school', suelta(sNi));
    var AC = 'mesa de actividad con sillas ninos salon de clases activity table ';
    m('esc_act_redonda', 'Round Activity Table 48" with 6 Chairs', 'Activity Round 48"', ESC, AC + 'redonda seis', function (P) { redonda(P, 48, 6, sNi, 0); });
    m('esc_act_rect', 'Activity Table 72×30 with 6 Chairs', 'Activity 72×30 (6)', ESC, AC + 'rectangular seis', function (P) { mesaCon(P, 72, 30, 2, sNi, 3, 23.5); });
    m('esc_trapecio', 'Trapezoid Table 60×30 with 5 Chairs', 'Trapezoid 60×30', ESC, AC + 'trapecio trapezoidal cinco', function (P) {
      P.g([[-15, -15], [15, -15], [30, 15], [-30, 15]], CU); fila(P, sNi, [-14, 14], 15, 0); fila(P, sNi, [0], -15, 180); var g = Math.atan2(30, 15) * 180 / Math.PI; P.en(-22.5, 0, 90 + (90 - g), function (Q) { sNi(Q, recto); }); P.en(22.5, 0, -90 - (90 - g), function (Q) { sNi(Q, recto); });
    });
    // riñón: dos lóbulos, el lomo por fuera y la escotadura donde se sienta la maestra
    m('esc_rinon', 'Kidney Table 72×48 with 5 Chairs', 'Kidney 72×48 (5)', ESC, AC + 'rinon media luna cinco maestra', function (P) {
      var R = 36.1, cy = 12.1, ux = 22 / 22.1, uy = -2.1 / 22.1, tx = R * ux, ty = cy + R * uy, d = 23.86, nx = 12 * 22 / 26, ny = d - 12 * 13.86 / 26;
      P.p(['M', -tx, ty, 'A', R, 0, 1, tx, ty, 'A', 14, 0, 1, nx, ny, 'A', 12, 0, 0, -nx, ny, 'A', 14, 0, 1, -tx, ty, 'Z'], CU);
      [-68, -23, 23, 68].forEach(function (a) { var s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180); P.en(R * s, cy - R * c, 180 + a, function (Q) { sNi(Q, function (x) { return Math.sqrt(R * R - x * x) - R; }); }); });
      P.en(0, d - 12, 0, function (Q) { sNi(Q, function (x) { return 12 - Math.sqrt(144 - x * x); }); });
    });
    m('esc_herradura', 'Horseshoe Table 66×60 with 6 Chairs', 'Horseshoe 66×60 (6)', ESC, AC + 'herradura en U seis maestra', function (P) {
      P.p(['M', -33, 3, 'A', 33, 0, 1, 33, 3, 'L', 33, 26, 'A', 4, 0, 1, 29, 30, 'L', 18, 30, 'A', 4, 0, 1, 14, 26, 'L', 14, 3, 'A', 14, 0, 0, -14, 3, 'L', -14, 26, 'A', 4, 0, 1, -18, 30, 'L', -29, 30, 'A', 4, 0, 1, -33, 26, 'Z'], CU);
      [-52, 0, 52].forEach(function (a) { var s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180); P.en(33 * s, 3 - 33 * c, 180 + a, function (Q) { sNi(Q, function (x) { return Math.sqrt(1089 - x * x) - 33; }); }); });
      P.en(-33, 15, 90, function (Q) { sNi(Q, recto); }); P.en(33, 15, -90, function (Q) { sNi(Q, recto); }); P.en(0, -11, 0, function (Q) { sNi(Q, function (x) { return 14 - Math.sqrt(196 - x * x); }); });
    });
    m('esc_ciencias', 'Science Table 72×30 with Sink and 2 Stools', 'Science Tbl 72×30', ESC, 'mesa de ciencias laboratorio con fregadero y banquetas', function (P) {
      P.rc(0, 0, 72, 30, 0.8, CU); P.rc(0, 0, 69, 27, 0, HI); pila(P, 0, -2.5, 14, 12); [-24, 24].forEach(function (x) { P.c(x, -8.4, 1.6, FI); P.l(x - 3.4, -8.4, x - 1.6, -8.4, FI); P.l(x + 1.6, -8.4, x + 3.4, -8.4, FI); }); [-20, 20].forEach(function (x) { P.en(x, 15, 0, function (Q) { banqueta(Q, recto); }); });
    });

    /* ---- comedor, auditorio y gimnasio ---- */
    m('esc_cafeteria', 'Cafeteria Table 144×56 (12 ft, with benches)', 'Cafeteria Tbl 12 ft', ESC, 'mesa de cafeteria comedor escolar con bancos doce pies', function (P) {
      P.rc(0, 0, 144, 30, 1.5, CU); P.l(0, -15, 0, 15, FI); [-1, 1].forEach(function (s) { P.rc(0, s * 23, 144, 10, 1.5, CU); P.l(0, s * 18, 0, s * 28, FI); [-48, -20, 20, 48].forEach(function (x) { P.l(x - 1, s * 15, x - 1, s * 18, FI); P.l(x + 1, s * 15, x + 1, s * 18, FI); }); });
    });
    m('esc_cafe_redonda', 'Round Cafeteria Table 60" with 8 Stools', 'Cafeteria Rnd 60"', ESC, 'mesa redonda de cafeteria con banquetas comedor escolar ocho', function (P) {
      P.c(0, 0, 30, CU); for (var i = 0; i < 8; i++) P.en(0, 0, i * 45, function (Q) { Q.si = 1; Q.l(-0.9, 30, -0.9, 30.6, FI); Q.l(0.9, 30, 0.9, 30.6, FI); Q.c(0, 36.6, 6, CU); Q.c(0, 36.6, 4.4, HI); Q.si = 0; }); P.l(-30, 0, 30, 0, HI);
    });
    // la butaca del auditorio: 22" de centro a centro, brazos compartidos
    function butacas(P, n) {
      var w = n * 22 + 2, x0 = -w / 2; P.tapa(['M', x0, -11, 'L', -x0, -11, 'L', -x0, 6, 'L', x0, 6, 'Z']);
      for (var i = 0; i < n; i++) { var c = x0 + 12 + i * 22; P.r(c - 9.4, -8.6, 18.8, 22.6, 4, CU); P.p(['M', c - 9.4, -10, 'A', 40, 0, 1, c + 9.4, -10, 'L', c + 9, -13, 'A', 60, 0, 0, c - 9, -13, 'Z'], CU); }
      for (i = 0; i <= n; i++) P.r(x0 + i * 22, -11, 2, 17, 0.9);
    }
    m('esc_butacas5', 'Auditorium Seats 112×28 (row of 5)', 'Auditorium Row ×5', ESC, 'butacas de auditorio teatro fila de cinco asientos', function (P) { butacas(P, 5); });
    m('esc_butacas10', 'Auditorium Seats 222×28 (row of 10)', 'Auditorium Row ×10', ESC, 'butacas de auditorio teatro fila de diez asientos', function (P) { butacas(P, 10); });
    m('esc_grada', 'Bleachers 180×81 (15 ft, 4 rows)', 'Bleachers 15 ft', ESC, 'grada gradas tribuna gimnasio cancha bleacher', function (P) {
      P.tapa(['M', -90, -40.5, 'L', 90, -40.5, 'L', 90, 40.5, 'L', -90, 40.5, 'Z']);
      for (var i = 0; i < 4; i++) { var y = -40.5 + i * 23; P.r(-90, y, 180, 12, 0.6); P.l(-90, y + 6, 90, y + 6, HI); if (i < 3) P.r(-90, y + 13.5, 180, 8, 0.4, FI); } [-84, -28, 28, 84].forEach(function (x) { for (i = 0; i < 3; i++) P.l(x, -28.5 + i * 23, x, -27 + i * 23, FI); });
    });

    /* ---- guardar y lo demás ---- */
    function lockers(P, n) { var w = n * 12; P.rc(0, 0, w, 12, 0, CU); P.l(-w / 2, 5, w / 2, 5, FI); for (var i = 0; i < n; i++) { var x = -w / 2 + i * 12; if (i) P.l(x, -6, x, 6); P.r(x + 8.4, 3.6, 1.4, 1.4, 0, FI); P.l(x + 3, -3.6, x + 9, -3.6, HI); P.l(x + 3, -2.2, x + 9, -2.2, HI); } }
    m('esc_lockers3', 'Lockers 36×12 (3 of 12×12)', 'Lockers ×3', ESC, 'lockers casilleros taquillas tres', function (P) { lockers(P, 3); });
    m('esc_lockers6', 'Lockers 72×12 (6 of 12×12)', 'Lockers ×6', ESC, 'lockers casilleros taquillas seis', function (P) { lockers(P, 6); });
    m('esc_casilleros', 'Cubbies 48×15', 'Cubbies 48×15', ESC, 'casilleros abiertos cubiculos mochilas ninos', function (P) { P.tapa(['M', -24, -7.5, 'L', 24, -7.5, 'L', 24, 7.5, 'L', -24, 7.5, 'Z']); P.p(['M', -24, 7.5, 'L', -24, -7.5, 'L', 24, -7.5, 'L', 24, 7.5]); [-12, 0, 12].forEach(function (x) { P.l(x, -7.5, x, 7.5); }); P.l(-24, 7.5, 24, 7.5, OF); [-18, -6, 6, 18].forEach(function (x) { P.r(x - 3.6, -5, 7.2, 8, 2, HI); P.l(x - 2, -1, x + 2, -1, HI); }); });
    m('esc_perchero', 'Coat Hooks 48×5', 'Coat Hooks 48"', ESC, 'percheros ganchos abrigos mochilas', function (P) { P.r(-24, -2.5, 48, 1.4, 0, CU); reparte(6, 8).forEach(function (x) { P.p(['M', x, -1.1, 'L', x, 1, 'A', 1.5, 0, 0, x + 3, 1, 'L', x + 3, 0.4]); }); });
    function fuente(P, x, y, w, h) { P.en(x, y, 0, function (Q) { Q.p(['M', -w / 2, 0, 'L', w / 2, 0, 'L', w / 2, h - 6, 'A', 6, 0, 1, w / 2 - 6, h, 'L', 6 - w / 2, h, 'A', 6, 0, 1, -w / 2, h - 6, 'Z'], CU); Q.e(0, h * 0.56, w * 0.36, h * 0.27, FI); Q.c(0, h * 0.6, 0.9, FI); Q.c(w * 0.24, h * 0.22, 1.1, FI); Q.p(['M', w * 0.24 - 1, h * 0.25, 'L', 1, h * 0.46], FI); }); }
    m('esc_colchoneta', 'Nap Mat 24×48', 'Nap Mat 24×48', ESC, 'colchoneta de siesta ninos guarderia', function (P) { P.rc(0, 0, 24, 48, 1.6, CU); [-12, 0, 12].forEach(function (y) { P.l(-12, y, 12, y, FI); }); P.r(-8, -21.6, 16, 7, 2.6, FI); });
    m('esc_carro_laptops', 'Laptop Cart 42×25', 'Laptop Cart 42×25', ESC, 'carro de laptops computadoras chromebook cargador tabletas', function (P) { P.rc(0, 0, 38, 25, 1, CU); P.r(-21, -9, 2, 18, 0.9, CU); P.r(19, -9, 2, 18, 0.9, CU); P.l(-19, 11, 19, 11, FI); P.l(0, 11, 0, 12.5, FI); reparte(12, 2.8).forEach(function (x) { P.r(x - 0.6, -9.5, 1.2, 9, 0.2, HI); }); P.t(0, 5, 5, 'LAPTOPS'); });

    /* ============================ ESTANTES ============================ */
    var EST = 'estantes', EP = 'estante repisa de pared shelf en alto estanteria anaquel shelves ';
    // el de pared va en alto: discontinuo, con sus soportes, y no tapa lo que hay debajo
    [24, 36, 48, 72, 96].forEach(function (w) {
      m('est_pared' + w, 'Wall Shelf ' + w + '×12', 'Wall Shelf ' + w + '×12', EST, EP, function (P) { P.rc(0, 0, w, 12, 0, raya(w)); var n = Math.max(2, Math.round(w / 24)); reparte(n, w / n).forEach(function (x) { P.l(x, -6, x, 3, OF); }); P.l(-w / 2, -6, w / 2, -6, FI); }, 'none');
    });
    // el metálico: los cuatro postes y la cruz de atrás
    function metal(P, w, h) { var a = w / 2, b = h / 2; P.rc(0, 0, w, h, 0, CU); [[-a, -b], [a - 1.8, -b], [-a, b - 1.8], [a - 1.8, b - 1.8]].forEach(function (q) { P.r(q[0], q[1], 1.8, 1.8, 0, FI); }); P.l(1.8 - a, 1.8 - b, a - 1.8, b - 1.8, HI); P.l(1.8 - a, b - 1.8, a - 1.8, 1.8 - b, HI); }
    [[36, 18], [48, 18], [48, 24], [72, 24]].forEach(function (q) { m('est_metal' + q[0] + '_' + q[1], 'Metal Shelving ' + q[0] + '×' + q[1], 'Metal Shelf ' + q[0] + '×' + q[1], EST, 'estante metalico anaquel estanteria repisa almacen deposito rack shelves', function (P) { metal(P, q[0], q[1]); }); });
    m('est_alambre', 'Wire Shelving 48×18', 'Wire Shelf 48×18', EST, 'estante de alambre anaquel estanteria repisa cromado cocina shelves', function (P) { P.rc(0, 0, 48, 18, 2, CU); [[-22, -7], [22, -7], [-22, 7], [22, 7]].forEach(function (q) { P.c(q[0], q[1], 1.2, FI); }); reparte(15, 2.8).forEach(function (x) { P.l(x, -7.6, x, 7.6, HI); }); P.l(-20, 0, 20, 0, FI); });
    // los libros: lomos de distinto grueso, y uno que otro recostado
    function libros(P, w, y0, y1, s) { var x = -w / 2 + 1.6, i = s || 0, G = [1.4, 2, 1.1, 1.7, 2.4, 1.2, 1.5, 1.9, 1.1], F = w / 2 - 1.6; while (x < F - 1) { var g = G[i++ % 9], a = Math.min(F, x + g), h = i % 4 === 2 ? 1.4 : i % 3 === 0 ? 0.7 : 0; P.l(a, y0 + h, a, y1, HI); P.l(x, y0 + h, a, y0 + h, HI); x = a; if (i % 9 === 5 && x < F - 5) { P.l(x + 0.4, y1, x + 2.6, y0 + 0.4, HI); x += 3.2; P.l(x, y0, x, y1, HI); } } }
    function librero(P, w) { P.rc(0, 0, w, 12, 0, CU); P.r(-w / 2, -6, 1, 12, 0, FI); P.r(w / 2 - 1, -6, 1, 12, 0, FI); P.l(1 - w / 2, -5, w / 2 - 1, -5, FI); if (w > 40) P.l(0, -5, 0, 6, FI); if (w > 40) { P.en(-w / 4, 0, 0, function (Q) { libros(Q, w / 2 + 0.6, -3.4, 4.6); }); P.en(w / 4, 0, 0, function (Q) { libros(Q, w / 2 + 0.6, -3.4, 4.6, 4); }); } else libros(P, w, -3.4, 4.6); }
    m('est_librero36', 'Bookcase 36×12', 'Bookcase 36×12', EST + ' casa oficina escuela', 'librero estante de libros biblioteca librera estanteria anaquel repisa bookshelf shelves', function (P) { librero(P, 36); });
    m('est_librero48', 'Bookcase 48×12', 'Bookcase 48×12', EST + ' casa oficina escuela', 'librero estante de libros biblioteca librera estanteria anaquel repisa bookshelf shelves', function (P) { librero(P, 48); });
    m('est_librero_doble', 'Double Bookcase 36×24', 'Bookcase 36×24 dbl', EST + ' escuela', 'librero doble estante de libros biblioteca dos lados estanteria anaquel repisa bookshelf shelves', function (P) { P.en(0, 6, 0, function (Q) { librero(Q, 36); }); P.en(0, -6, 180, function (Q) { librero(Q, 36); }); });
    // la góndola: el panel del centro y las repisas a cada lado (la base sale más que las de arriba)
    function gondola(P, w) { P.rc(0, 0, w, 36, 0, CU); P.r(-w / 2, -1, w, 2, 0, FI); var n = w / 48; for (var i = 0; i <= n; i++) { var x = -w / 2 + i * 48; P.r(Math.min(Math.max(x - 0.8, -w / 2), w / 2 - 1.6), -1.8, 1.6, 3.6, 0, FI); if (i && i < n) { P.l(x, -18, x, -1, FI); P.l(x, 1, x, 18, FI); } } [-1, 1].forEach(function (s) { P.l(-w / 2, s * 14, w / 2, s * 14, FI); P.l(-w / 2, s * 16.8, w / 2, s * 16.8, HI); }); }
    m('est_gondola48', 'Gondola Shelving 48×36', 'Gondola 48×36', EST, 'gondola de tienda estante doble supermercado estanteria anaquel repisa shelf shelves', function (P) { gondola(P, 48); });
    m('est_gondola96', 'Gondola Shelving 96×36', 'Gondola 96×36', EST, 'gondola de tienda estante doble supermercado estanteria anaquel repisa shelf shelves', function (P) { gondola(P, 96); });
    m('est_cabecera', 'Gondola End Cap 36×16', 'End Cap 36×16', EST, 'cabecera de gondola punta de tienda estante anaquel repisa shelf shelves', function (P) { P.rc(0, 0, 36, 16, 0, CU); P.r(-18, -8, 36, 2, 0, FI); P.l(-18, 4, 18, 4, FI); P.l(-18, 6.8, 18, 6.8, HI); P.r(-18, -8, 1.6, 3.6, 0, FI); P.r(16.4, -8, 1.6, 3.6, 0, FI); });
    // el rack de tarimas: los marcos, las vigas y dos tarimas de 40"
    function tarimas(P, w) {
      var a = w / 2; P.rc(0, 0, w, 42, 0, CU); [-1, 1].forEach(function (s) { P.r(s < 0 ? -a : a - 3, -21, 3, 42, 0, FI); P.r(s < 0 ? -a : a - 3, -21, 3, 3, 0, FI); P.r(s < 0 ? -a : a - 3, 18, 3, 3, 0, FI); P.l(s * (a - 3), -18, s * a, 18, HI); P.l(3 - a, s * 18.4, a - 3, s * 18.4, FI); });
      var c = (w - 6) / 4; [-1, 1].forEach(function (s) { P.r(s * c - 20, -16, 40, 32, 0, FI); P.l(s * c - 20, -16, s * c + 20, 16, HI); P.l(s * c - 20, 16, s * c + 20, -16, HI); });
    }
    m('est_tarimas96', 'Pallet Rack 96×42', 'Pallet Rack 96×42', EST, 'rack de tarimas paletas almacen bodega warehouse', function (P) { tarimas(P, 96); });
    m('est_tarimas108', 'Pallet Rack 108×42', 'Pallet Rack 108×42', EST, 'rack de tarimas paletas almacen bodega warehouse', function (P) { tarimas(P, 108); });
    // la vitrina: el vidrio del lado del público (arriba) y las puertas corredizas del que atiende (abajo)
    function vitrina(P, w) { var a = w / 2; P.rc(0, 0, w, 20, 0, CU); P.p(['M', 1.4 - a, 7.4, 'L', 1.4 - a, -8.6, 'L', a - 1.4, -8.6, 'L', a - 1.4, 7.4], FI); P.l(1.4 - a, 7.4, 1.5, 7.4, FI); P.l(-1.5, 8.7, a - 1.4, 8.7, FI); P.l(1.4 - a, 0, a - 1.4, 0, HI); [-a + 6, a - 14].forEach(function (x) { P.l(x, -2, x + 4.6, -6.6, HI); P.l(x + 2.6, -2, x + 7.2, -6.6, HI); }); }
    m('est_vitrina48', 'Glass Display Case 48×20', 'Showcase 48×20', EST, 'vitrina mostrador de vidrio exhibidor joyeria tienda', function (P) { vitrina(P, 48); });
    m('est_vitrina72', 'Glass Display Case 72×20', 'Showcase 72×20', EST, 'vitrina mostrador de vidrio exhibidor joyeria tienda', function (P) { vitrina(P, 72); });
    function cooler(P, n) { var w = n * 26 + (n > 2 ? 0 : 2), a = w / 2; P.rc(0, 0, w, 30, 0.8, CU); P.l(-a, 11.6, a, 11.6, FI); for (var i = 0; i < n; i++) { var x = -a + w / n * i, L = w / n; if (i) P.l(x, 11.6, x, 15, FI); P.r(x + 2, 12.4, L - 4, 1.2, 0, HI); P.l(x + (i < n / 2 ? L - 1.2 : 1.2), 12.2, x + (i < n / 2 ? L - 1.2 : 1.2), 14.4, FI); } P.l(2 - a, -12.6, a - 2, -12.6, HI); P.t(0, -1.4, 6, 'COOLER'); }
    m('est_cooler2', 'Glass Door Cooler 54×30 (2 doors)', 'Cooler 2-Door 54×30', EST, 'cooler nevera refrigerador puertas de vidrio bebidas tienda dos freezer congelador', function (P) { cooler(P, 2); });
    m('est_cooler3', 'Glass Door Cooler 78×30 (3 doors)', 'Cooler 3-Door 78×30', EST, 'cooler nevera refrigerador puertas de vidrio bebidas tienda tres freezer congelador', function (P) { cooler(P, 3); });
    m('est_caja', 'Cash Register 15×14', 'Cash Register', EST, 'caja registradora punto de venta pos', function (P) { P.rc(0, 0, 15, 14, 1, CU); P.r(-5.5, -5, 11, 3, 0.4, FI); [-3.5, 0, 3.5].forEach(function (a) { [0.8, 4].forEach(function (b) { P.rc(a, b, 2.2, 1.9, 0.3, FI); }); }); });
    m('est_cobro', 'Checkout Counter 60×24', 'Checkout 60×24', EST, 'mostrador de cobro caja registradora tienda', function (P) { P.rc(0, 0, 60, 24, 0.8, CU); P.l(-30, -8.6, 30, -8.6, FI); cobro(P, 14, 2.6); P.r(2, 0, 3.6, 5.4, 0.6, FI); P.r(-26, -5, 13, 13, 0.8, FI); P.l(-23.5, -1, -15.5, -1, HI); P.l(-23.5, 3, -15.5, 3, HI); });
    m('est_cobro_banda', 'Checkout Lane 120×36 (with belt)', 'Checkout Lane 120"', EST, 'mostrador de cobro con banda caja registradora supermercado carril', function (P) {
      P.g([[-60, -18], [60, -18], [60, 6], [24, 6], [24, 18], [-6, 18], [-6, 6], [-60, 6]], CU); P.r(-57, -15, 48, 18, 1, FI); reparte(7, 6).forEach(function (x) { P.l(-33 + x, -15, -33 + x, 3, HI); }); P.r(-6, -12.5, 10, 12, 0.6, FI); P.l(-3.5, -9, 1.5, -4, HI); P.l(1.5, -9, -3.5, -4, HI); cobro(P, 9, 10); P.r(27, -15, 30, 18, 1, FI); P.l(27, -6, 57, -6, HI); P.r(8, -14, 3.6, 5.4, 0.6, FI);
    });

    /* ============================ GABINETES, PIEZAS SUELTAS ============================
       El corrido, el que hace la L solo, se dibuja (D14). Estos son de uno en uno: la espalda arriba, y abajo la raya de las puertas a 1"
       del borde del mostrador, con su junta y sus tiradores. */
    var GAB = 'gabinetes', GB = 'gabinete base de cocina bajo mueble cabinet kitchen ';
    [9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 42, 48].forEach(function (w) { m('gab_base' + w, 'Base Cabinet ' + w + '×24', 'Base ' + w + '×24', GAB, GB + 'b' + w, function (P) { P.rc(0, 0, w, 24, 0, CU); frente(P, -w / 2, 11, w, w >= 27 ? 2 : 1, w < 27 ? Math.min(3, w / 6) : 2.4); }); });
    [18, 24].forEach(function (w) { m('gab_gavetas' + w, 'Drawer Base Cabinet ' + w + '×24', 'Drawers ' + w + '×24', GAB, GB + 'de gavetas cajones gavetero db' + w, function (P) { P.rc(0, 0, w, 24, 0, CU); frente(P, -w / 2, 11, w, 1, w / 5); P.r(1.8 - w / 2, -9.4, w - 3.6, 17.6, 0, OF); }); });
    [30, 33, 36].forEach(function (w) { m('gab_fregadero' + w, 'Sink Base Cabinet ' + w + '×24', 'Sink Base ' + w + '×24', GAB, GB + 'de fregadero lavaplatos sink sb' + w, function (P) { P.rc(0, 0, w, 24, 0, CU); frente(P, -w / 2, 11, w, 2, 2.4); pila(P, 0, 0.6, w - 6, 16, w > 30); }); });
    // las dos esquinas: la de plato giratorio, con el frente en L, y la ciega, que se mete detrás del gabinete de al lado
    m('gab_esquina36', 'Corner Base Cabinet 36×36 (lazy susan)', 'Corner Base 36×36', GAB, GB + 'esquinero esquina giratorio lazy susan en L', function (P) { P.g([[-18, -18], [18, -18], [18, 6], [6, 6], [6, 18], [-18, 18]], CU); P.p(['M', 18, 5, 'L', 5, 5, 'L', 5, 18], FI); P.c(-4.6, -4.6, 11.4, OF); P.c(-4.6, -4.6, 1, FI); P.l(7, 4.1, 10, 4.1, FI); });
    m('gab_esquina_ciega', 'Blind Corner Base Cabinet 42×24', 'Blind Corner 42×24', GAB, GB + 'esquinero esquina ciega', function (P) { P.rc(0, 0, 42, 24, 0, CU); P.l(3, -12, 3, 12, OF); P.l(-21, -12, 3, 12, OF); P.l(3, 11, 21, 11, FI); P.l(5, 10.1, 9, 10.1, FI); });
    [[18, 24], [24, 24], [36, 24]].forEach(function (q) { var w = q[0]; m('gab_alto' + w, 'Tall Cabinet ' + w + '×24 (pantry)', 'Tall Pantry ' + w + '×24', GAB, 'gabinete alto despensa alacena pantry cocina kitchen', function (P) { P.rc(0, 0, w, 24, 0, CU); P.l(-w / 2, -12, w / 2, 11, FI); P.l(w / 2, -12, -w / 2, 11, FI); frente(P, -w / 2, 11, w, w > 24 ? 2 : 1, 2.4); }); });
    [24, 30, 36].forEach(function (w) { m('gab_pared' + w, 'Wall Cabinet ' + w + '×12', 'Wall Cab ' + w + '×12', GAB, 'gabinete de pared elevado alto cocina alacena kitchen w' + w, function (P) { P.rc(0, 0, w, 12, 0, raya(w)); P.l(w > 24 ? 0 : w / 2 - 3, 3.4, w > 24 ? 0 : w / 2 - 3, 6, FI); }, 'none'); });
    m('gab_pared_esq', 'Corner Wall Cabinet 24×24', 'Wall Corner 24×24', GAB, 'gabinete de pared esquinero esquina elevado cocina diagonal kitchen', function (P) { P.g([[-12, -12], [12, -12], [12, 0], [0, 12], [-12, 12]], raya(24)); P.l(8, 1, 9.4, 2.4, FI); }, 'none');
    // la isla: el mostrador entero, y debajo, discontinuo, hasta dónde llega el gabinete: lo que falta es el vuelo donde se sientan
    function isla(P, w, h, v) { P.rc(0, 0, w, h, 1, CU); P.r(1 - w / 2, 1 - h / 2, w - 2, h - 1 - v, 0, OF); var n = Math.round(w / 24); for (var i = 1; i < n; i++) P.l(1 - w / 2 + (w - 2) / n * i, 1 - h / 2, 1 - w / 2 + (w - 2) / n * i, 3 - h / 2, FI); reparte(n, (w - 2) / n).forEach(function (x) { P.l(x - 2.4, 2.2 - h / 2, x + 2.4, 2.2 - h / 2, FI); }); }
    var IS = 'isla de cocina mostrador desayunador vuelo ';
    m('gab_isla60', 'Kitchen Island 60×36', 'Island 60×36', GAB, IS, function (P) { isla(P, 60, 36, 11); });
    m('gab_isla72', 'Kitchen Island 72×36', 'Island 72×36', GAB, IS, function (P) { isla(P, 72, 36, 11); });
    m('gab_isla96', 'Kitchen Island 96×42', 'Island 96×42', GAB, IS, function (P) { isla(P, 96, 42, 15); });

    /* ---- lo que sale en más de una sección va al final, para que cada una empiece por lo suyo ---- */
    m('of_agua', 'Water Cooler 12×13', 'Water Cooler', OFI + ' escuela', 'dispensador de agua fria enfriador botellon bebedero', function (P) { P.rc(0, 0, 12, 13, 1, CU); P.c(0, -1, 5, FI); P.c(0, -1, 2, FI); P.rc(-2.2, 5.3, 1.6, 1.2, 0.2, HI); P.rc(2.2, 5.3, 1.6, 1.2, 0.2, HI); });
    m('esc_bebedero', 'Drinking Fountain 18×19', 'Drinking Fountain', ESC + ' oficina medico', 'bebedero sencillo fuente de agua water', function (P) { fuente(P, 0, 0, 18, 19); });
    m('esc_bebedero2', 'Dual Drinking Fountain 37×19', 'Dual Fountain 37"', ESC + ' oficina medico', 'bebedero doble fuente de agua water ada accesible', function (P) { fuente(P, -9.5, 0, 18, 19); fuente(P, 9.5, 0, 18, 19); });
    m('of_maquina', 'Vending Machine 39×35', 'Vending 39×35', OFI + ' escuela', 'maquina de vender expendedora refrescos sodas snacks', function (P) { P.rc(0, 0, 39, 35, 0.8, CU); P.l(-19.5, 14.5, 19.5, 14.5, FI); P.r(-17.5, 14.5, 25, 1.6, 0, FI); P.r(10.5, 14.5, 6, 1.6, 0, FI); P.l(9, 14.5, 9, 17.5, FI); P.t(0, 0, 6, 'VENDING'); });
    m('of_pizarra', 'Whiteboard 72×3', 'Whiteboard 72"', OFI + ' escuela', 'pizarra blanca pizarron tablero de pared', function (P) { P.r(-36, -1.5, 72, 1.2, 0, CU); P.r(-34, -0.3, 68, 1.8, 0, FI); [-20, -14, 16].forEach(function (x) { P.l(x, 0.7, x + 4, 0.7, FI); }); });
    m('esc_pizarra_int', 'Interactive Whiteboard 78×6', 'Interactive Board', ESC + ' oficina', 'pizarra interactiva pantalla tactil digital smart', function (P) { P.r(-39, -3, 78, 2.6, 0.4, CU); P.r(-37, -0.4, 74, 0.9, 0, FI); P.r(-12, 0.5, 24, 2.5, 0.6, FI); [-8, -2, 4].forEach(function (x) { P.l(x, 1.8, x + 4, 1.8, FI); }); P.r(-36, -0.4, 5, 2.4, 0.4, FI); P.r(31, -0.4, 5, 2.4, 0.4, FI); });
    m('of_proyector', 'Projector with Screen 96×132', 'Projector + Screen', OFI + ' escuela', 'proyector con pantalla de techo cine sala de juntas', function (P) {
      P.r(-48, -66, 96, 3, 0); P.l(-46, -62, 46, -62, FI); P.rc(0, 60.5, 14, 11, 1.2); P.c(0, 55.6, 2.2, FI); P.c(0, 60.5, 1, FI); P.l(-1.5, 54, -46, -62, OF); P.l(1.5, 54, 46, -62, OF);
    }, 'none');
    m('of_podio', 'Podium 24×20', 'Podium 24×20', OFI + ' escuela', 'podio atril orador lectern', function (P) { P.g([[-12, -10], [12, -10], [10, 10], [-10, 10]], CU); P.g([[-9.5, -5], [9.5, -5], [8.4, 7], [-8.4, 7]], FI); P.l(-8.4, 5.4, 8.4, 5.4, HI); P.p(['M', 5, -8, 'C', 5, -5, 1, -6, 1, -2.5], FI); P.c(1, -1.8, 0.8, PU); });
    m('esc_compu', 'Computer Table 72×30 with 2 Chairs', 'Computer Tbl 72×30', ESC + ' oficina', 'mesa de computadoras con sillas laboratorio dos', function (P) { P.rc(0, 0, 72, 30, 0.8, CU); P.l(0, -15, 0, 15, FI); [-18, 18].forEach(function (x) { P.en(x, 15, 0, function (Q) { compu(Q, 26, 20); sVi(Q, recto); }); }); });
    m('med_lab60', 'Lab Table 60×30 with Stool', 'Lab Table 60×30', MED + ' escuela', 'mesa de laboratorio con banqueta microscopio', function (P) { labo(P, 60, 1); });
    m('med_lab72', 'Lab Table 72×30 with 2 Stools', 'Lab Table 72×30', MED + ' escuela', 'mesa de laboratorio con banquetas microscopio dos', function (P) { labo(P, 72, 2); });
    m('med_lavamanos', 'Hand Sink 20×18', 'Hand Sink 20×18', MED + ' escuela', 'lavamanos de pared lavabo lavar manos', function (P) {
      P.p(['M', -10, -9, 'L', 10, -9, 'L', 10, 1, 'A', 8, 0, 1, 2, 9, 'L', -2, 9, 'A', 8, 0, 1, -10, 1, 'Z'], CU); P.e(0, 1.2, 7.4, 5.6, FI); P.c(0, 2.4, 0.9, FI); P.c(0, -6.7, 1, FI); P.l(0, -5.7, 0, -1.2, FI); P.l(-5.4, -7.4, -2, -6.7, FI); P.l(5.4, -7.4, 2, -6.7, FI);
    });
    m('far_est36', 'Medicine Shelf 36×12', 'Rx Shelf 36×12', MED + ' estantes', FA + 'estante de medicinas medicamentos anaquel repisa estanteria shelves', function (P) { estMed(P, 36); });
    m('far_est48', 'Medicine Shelf 48×12', 'Rx Shelf 48×12', MED + ' estantes', FA + 'estante de medicinas medicamentos anaquel repisa estanteria shelves', function (P) { estMed(P, 48); });
    m('far_est_doble', 'Double Medicine Shelf 48×24', 'Rx Shelf 48×24 dbl', MED + ' estantes', FA + 'estante doble de medicinas medicamentos anaquel dos lados repisa estanteria shelves', function (P) { P.en(0, 6, 0, function (Q) { estMed(Q, 48); }); P.en(0, -6, 180, function (Q) { estMed(Q, 48); }); });
    // los espacios de ADA: dicen lo que hay que dejar libre, y no tapan nada
    m('med_ada_giro', 'Wheelchair Turning Circle 60" (ADA)', 'ADA Turning 60"', MED + ' oficina escuela', 'circulo de giro silla de ruedas ada accesible discapacitado', function (P) { P.c(0, 0, 30, raya(60)); P.l(-30, 0, -25, 0, FI); P.l(25, 0, 30, 0, FI); P.l(0, -30, 0, -25, FI); P.l(0, 25, 0, 30, FI); P.t(0, -4, 6, 'ADA'); P.t(0, 4, 6, '60" DIA'); }, 'none');
    m('med_ada_libre', 'Clear Floor Space 30×48 (ADA)', 'ADA Clear 30×48', MED + ' oficina escuela', 'espacio libre de piso silla de ruedas ada accesible', function (P) { P.rc(0, 0, 30, 48, 0, raya(60)); P.t(0, -4, 6, 'ADA'); P.t(0, 4, 6, '30x48'); }, 'none');

    /* ---- los de siempre: no cambia su dibujo ni su medida. Se buscan en español, y el escritorio de 60×30 sale también en Oficina ---- */
    S.desk.sub = 'casa oficina'; S.desk.mesa = [60, 30]; S.dining6.mesa = [72, 36]; S.table_round.mesa = [48, 48];      // (D13-V6) los de siempre que traen sillas
    var YA = {
      bed_king: 'cama king matrimonial dormitorio cuarto', bed_queen: 'cama queen matrimonial dormitorio cuarto', bed_twin: 'cama individual sencilla twin nino dormitorio cuarto', sofa: 'sofa mueble sala tres puestos', loveseat: 'sofa de dos puestos loveseat sala',
      armchair: 'butaca sillon sala', dining6: 'comedor mesa de comedor con sillas seis', table_round: 'mesa redonda comedor con sillas cuatro', desk: 'escritorio con silla oficina estudio buro', dresser: 'comoda gavetero dormitorio', nightstand: 'mesa de noche mesita velador buro dormitorio',
      tv_console: 'mueble de television televisor consola tv sala', fireplace: 'chimenea sala', shelfrod: 'repisa de closet barra tubo de ropa armario estante',
      toilet: 'inodoro sanitario poceta taza bano', vanity24: 'mueble de bano gabinete lavamanos lavabo', vanity30: 'mueble de bano gabinete lavamanos lavabo', vanity36: 'mueble de bano gabinete lavamanos lavabo', vanity48: 'mueble de bano gabinete lavamanos lavabo', vanity60: 'mueble de bano gabinete lavamanos lavabo doble dos',
      vanity72: 'mueble de bano gabinete lavamanos lavabo doble dos', lavatory: 'mueble de bano gabinete lavamanos lavabo', lavatory2: 'mueble de bano gabinete lavamanos lavabo doble dos', sink_pedestal: 'lavamanos de pedestal lavabo bano', kitchen_sink1: 'fregadero lavaplatos de cocina una cubeta', kitchen_sink: 'fregadero lavaplatos de cocina doble dos cubetas',
      tub: 'tina banera bano', tub_oval: 'tina banera exenta bano', tub_oval60: 'tina banera exenta bano', shower: 'ducha regadera bano', range: 'estufa cocina electrica hornillas horno', fridge: 'nevera refrigerador cocina freezer congelador', dishwasher: 'lavaplatos lavavajillas cocina', washer: 'lavadora de ropa lavanderia', dryer: 'secadora de ropa lavanderia',
      washer_dryer_torre: 'lavadora secadora apilada lavanderia', water_heater: 'calentador de agua boiler', cabinet_base: 'gabinete base bajo cocina mueble kitchen', cabinet_wall: 'gabinete de pared elevado alacena cocina kitchen'
    };
    Object.keys(YA).forEach(function (k) { if (S[k]) S[k].busca = YA[k]; });
  })();

  // grosores de línea afinados por categoría (los alzados van más finos y refinados)
  Object.keys(S).forEach(function (k) {
    var c = S[k].cat;
    if (c === 'elev') S[k].lw = 0.55;
    else if (c === 'furniture' || c === 'plumbing') S[k].lw = 0.75;
    else if (c === 'site') S[k].lw = 0.7;
  });

  /* ============ ONE-LINE / RISER ESQUEMÁTICO + ETIQUETAS (03/09) ============
     Edgar trajo la lista de lo que tiene que entregar en un riser de verdad.
     Lo que ya había en la pestaña 'riser' son los CAJONES A MEDIDA REAL (un
     meter can de 15"×12", un disconnect de 25"×11½"): eso sirve para dibujar
     el equipo sobre la pared. Esto otro es la SIMBOLOGÍA del one-line — el
     círculo con M del meter, el breaker de 1/2/3 polos, el contactor, el
     motor — que es lo que se dibuja en el diagrama unifilar.
     Reglas que pidió, y que se cumplen aquí:
       · línea negra uniforme, sin relleno ni sombra (se imprime en B/N);
       · puntos de enganche arriba, abajo y a los lados (los da el osnap por
         ser categoría 'oneline', igual que el equipo del riser);
       · campos de texto editables tag / rating / descripción, en Propiedades.
     Medidas en pulgadas de hoja, para que peguen con los cajones reales. */
  function ol(clave, nombre, corto, w, h, svg, extra) {
    S[clave] = Object.assign({ name: nombre, short: corto, cat: 'oneline', layer: 'electrical', w: w, h: h, svg: svg }, extra || {});
  }
  function PA(d) { return '<path d="' + d + '"/>'; }
  function Gt(dx, dy, inner) { return '<g transform="translate(' + dx + ' ' + dy + ')">' + inner + '</g>'; }
  function LD(x1, y1, x2, y2) {   // línea de enlace entre polos (punteada)
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke-dasharray="2 2"/>';
  }
  // símbolo de tierra: tres barras que van achicando
  function gnd(x, y, s) {
    s = s || 1;
    return L(x, y, x, y + 3 * s) + L(x - 7 * s, y + 3 * s, x + 7 * s, y + 3 * s) +
      L(x - 4.5 * s, y + 6 * s, x + 4.5 * s, y + 6 * s) + L(x - 2 * s, y + 9 * s, x + 2 * s, y + 9 * s);
  }
  // bobina de transformador: n semicírculos en vertical
  function bobina(x, y, n, r, izq) {
    var d = 'M' + x + ',' + (y - n * r);
    for (var i = 0; i < n; i++) d += ' A' + r + ',' + r + ' 0 0 ' + (izq ? 0 : 1) + ' ' + x + ',' + (y - n * r + (i + 1) * 2 * r);
    return PA(d);
  }
  function delta(cx, cy, r) {
    return PA('M' + cx + ',' + (cy - r) + ' L' + (cx + r * 0.87).toFixed(1) + ',' + (cy + r * 0.5) +
      ' L' + (cx - r * 0.87).toFixed(1) + ',' + (cy + r * 0.5) + ' Z');
  }
  function wye(cx, cy, r) {
    return L(cx, cy, cx, cy - r) + L(cx, cy, +(cx - r * 0.87).toFixed(1), cy + r * 0.5) + L(cx, cy, +(cx + r * 0.87).toFixed(1), cy + r * 0.5);
  }
  // UN POLO de breaker termomagnético: terminales, cuchilla y el gancho
  function poloBrk(x) {
    return L(x, -18, x, -7) + L(x, 18, x, 7) + L(x, 7, x + 7, -5) +
      PA('M' + (x + 7) + ',-5 A5,5 0 0 0 ' + (x + 1.5) + ',-8.5');
  }
  function poloSw(x) { return L(x, -16, x, -6) + L(x, 16, x, 6) + L(x, 6, x + 7, -5); }
  function poloFus(x) { return L(x, -16, x, -5) + R(x - 3, -5, 6, 10) + L(x, 16, x, 5); }
  // UN POLO de relé de sobrecarga. (D24) El calentador va en escalón, de 3.4 de ancho: con la curva, cada polo se montaba en el de al lado
  function poloOl(x) {
    return L(x, -16, x, -6) + L(x, 16, x, 6) + PA('M' + x + ',-6 h3.4 v4 h-3.4 v4 h3.4 v4 h-3.4');
  }
  /* (D24) UN POLO de contactor: las dos barritas –||–. Llevaba la cuchilla del disconnect y se leían igual. Las puntas siguen en y = ±16 y los
     polos a 9: los cables de las obras guardadas pegan donde pegaban */
  function poloCt(x) { return L(x, -16, x, -3) + L(x, 16, x, 3) + L(x - 3, -3, x + 3, -3) + L(x - 3, 3, x + 3, 3); }
  function nPolos(n, fn, paso) {
    paso = paso || 9;
    var out = '', x0 = -(n - 1) * paso / 2, i;
    for (i = 0; i < n; i++) out += fn(x0 + i * paso);
    if (n > 1) out += LD(x0, 0, x0 + (n - 1) * paso, 0);
    return out;
  }
  function brkN(n) { return nPolos(n, poloBrk); }
  function swN(n) { return nPolos(n, poloSw); }
  function fusN(n) { return nPolos(n, poloFus); }
  function olN(n) { var o = ''; for (var i = 0; i < n; i++) o += poloOl((i - (n - 1) / 2) * 9); return o; }
  function ctN(n) { var o = ''; for (var i = 0; i < n; i++) o += poloCt((i - (n - 1) / 2) * 9); return o; }
  // la bobina, unida a los contactos por el lado con línea discontinua: antes colgaba del polo del medio, como si fuera en serie
  function contactor(letra, alto) {
    return Gt(0, -13, ctN(3)) + '<path d="M-9,-13 H16 V21 H8" stroke-dasharray="2 2"/>' + C(0, 21, 8) + T(0, 21 + alto * 0.36, alto, letra, { bold: true });
  }
  // barra de bus con sus derivaciones
  function bus(y, ancho, n, alto) {
    var out = L(-ancho / 2, y, ancho / 2, y, 1.8), i, x, paso = ancho / (n + 1);
    for (i = 1; i <= n; i++) { x = +(-ancho / 2 + i * paso).toFixed(1); out += L(x, y, x, y + alto); }
    return out;
  }

  /* --- lado de servicio (el poste, el service drop, el meter y el LB viven en
     la pestaña 🔌 Riser, a medida real: aquí solo lo que NO está allá) --- */
  ol('ol_xfmr_dy', 'Utility Transformer Δ–Y (delta / wye)', 'XFMR Δ-Y', 46, 32,
    C(-8, 0, 12) + C(8, 0, 12) + delta(-8, 1, 6) + wye(8, 0, 6));

  /* --- protección y desconexión --- */
  ol('ol_brk_1p', 'Breaker termomagnético 1P', 'Breaker 1P', 22, 42, brkN(1));
  ol('ol_brk_2p', 'Breaker termomagnético 2P', 'Breaker 2P', 30, 42, brkN(2));
  ol('ol_brk_3p', 'Breaker termomagnético 3P', 'Breaker 3P', 40, 42, brkN(3));
  ol('ol_brk_main', 'Main Breaker 2P', 'Main 2P', 40, 54, brkN(2) + T(0, 27, 8, 'MAIN', { bold: true }));
  ol('ol_brk_main3', 'Main Breaker 3P', 'Main 3P', 44, 54, brkN(3) + T(0, 27, 8, 'MAIN', { bold: true }));
  ol('ol_disc_nf', 'Disconnect NO fusible 3P (one-line)', 'Disc. NF 3P', 44, 52,
    R(-17, -23, 34, 46, 2, ' stroke-dasharray="4 3"') + swN(3));
  ol('ol_disc_f', 'Disconnect FUSIBLE 3P (one-line)', 'Disc. fusible 3P', 44, 76,
    R(-17, -35, 34, 70, 2, ' stroke-dasharray="4 3"') + Gt(0, -16, swN(3)) + Gt(0, 16, fusN(3)));
  ol('ol_fuse', 'Fusible', 'Fusible', 22, 40, poloFus(0));
  ol('ol_spd_ol', 'SPD / supresor de sobretensión (one-line)', 'SPD', 32, 52,
    L(0, -22, 0, -12) + R(-10, -12, 20, 20, 2) + T(0, 2.5, 8, 'SPD', { bold: true }) + L(0, 8, 0, 14) + gnd(0, 14));

  /* --- distribución --- */
  ol('ol_panelboard', 'Panelboard (one-line)', 'Panelboard', 64, 40,
    R(-28, -16, 56, 32, 1) + bus(-2, 44, 5, 10) + L(0, -16, 0, -8));
  ol('ol_loadcenter', 'Load Center (one-line)', 'Load center', 50, 34,
    R(-21, -13, 42, 26, 1) + bus(-1, 32, 4, 8) + L(0, -13, 0, -7));
  ol('ol_neutral_bar', 'Barra de neutro', 'Barra N', 62, 26,      // (D24) la caja llega hasta la letra; `nodos`, donde se pega el cable, siguen donde estaban
    R(-20, -4, 40, 8, 1) + bus(4, 36, 5, 6) + T(-24, 3, 9, 'N', { bold: true, anchor: 'end' }), { bx: -5, nodos: [[0, -13], [26, 0], [0, 13], [-26, 0]] });
  ol('ol_ground_bar', 'Barra de tierra de equipos', 'Barra G (EGC)', 62, 34,
    R(-20, -8, 40, 8, 1) + bus(0, 36, 5, 6) + gnd(0, 8, 0.9) + T(-24, -1, 9, 'G', { bold: true, anchor: 'end' }), { bx: -5, nodos: [[0, -17], [26, 0], [0, 17], [-26, 0]] });

  /* --- control de motor --- */
  ol('ol_contactor', 'Contactor magnético 3P', 'Contactor 3P', 44, 64,
    contactor('M', 9));
  ol('ol_light_contactor', 'Contactor de alumbrado', 'Contactor LC', 44, 64,
    contactor('LC', 7));
  ol('ol_overload', 'Relé de sobrecarga (OL) 3P', 'Overload OL', 44, 54,
    olN(3) + T(0, 25, 8, 'OL', { bold: true }));
  ol('ol_starter', 'Arrancador combinado (disc + contactor + OL)', 'Comb. starter', 72, 132,
    R(-32, -62, 64, 124, 2, ' stroke-dasharray="5 4"') +
    Gt(0, -42, swN(3)) + Gt(0, -6, ctN(3)) + '<path d="M-9,-6 H15" stroke-dasharray="2 2"/>' + C(22, -6, 7) + T(22, -3.1, 8, 'M', { bold: true }) +
    Gt(0, 28, olN(3)) + T(22, 30.5, 7, 'OL', { bold: true }) + T(0, 57, 7, 'COMB. STARTER', { bold: true }));
  ol('ol_motor', 'Motor (one-line) — HP y voltaje en Propiedades', 'Motor M', 34, 34,
    C(0, 0, 15) + T(0, 5.5, 15, 'M', { bold: true }));
  ol('ol_motor_sub', 'Motor sumergible de pozo', 'Motor SUB', 36, 56,
    C(0, -6, 14) + T(0, -1, 13, 'M', { bold: true }) +
    PA('M-14,13 q3.5,-4 7,0 t7,0 t7,0') + PA('M-14,19 q3.5,-4 7,0 t7,0 t7,0') + T(0, 29, 6.5, 'SUB', { bold: true }), { by: 3, nodos: [[0, -25], [18, 0], [0, 25], [-18, 0]] });
  ol('ol_vmonitor', 'Monitor de voltaje trifásico', 'Volt. monitor', 42, 42,
    R(-16, -12, 32, 24, 2) + T(0, 3.5, 10, 'VM', { bold: true }) +
    L(-8, -20, -8, -12) + L(0, -20, 0, -12) + L(8, -20, 8, -12));
  ol('ol_cpt', 'Transformador de control (CPT)', 'CPT', 48, 51,
    bobina(-5, 0, 3, 5, 1) + bobina(5, 0, 3, 5, 0) + L(-1.5, -16, -1.5, 16, 0.6) + L(1.5, -16, 1.5, 16, 0.6) +
    T(0, 27, 8, 'CPT', { bold: true }), { by: 3.5, nodos: [[0, -22], [24, 0], [0, 22], [-24, 0]] });

  /* --- transformador y sistema derivado --- */
  ol('ol_xfmr_1p', 'Transformador seco 1φ — kVA y voltajes en Propiedades', 'XFMR 1φ', 48, 51,
    bobina(-5, 0, 3, 5, 1) + bobina(5, 0, 3, 5, 0) + L(-1.5, -16, -1.5, 16, 0.6) + L(1.5, -16, 1.5, 16, 0.6) +
    T(0, 27, 8, 'XFMR', { bold: true }), { by: 3.5, nodos: [[0, -22], [24, 0], [0, 22], [-24, 0]] });
  ol('ol_mbj', 'Main Bonding Jumper (MBJ)', 'MBJ', 46, 26,
    L(-16, 3, 16, 3) + C(-16, 3, 2.4, DOT) + C(16, 3, 2.4, DOT) + T(0, -4, 8, 'MBJ', { bold: true }));
  ol('ol_sbj', 'System Bonding Jumper (SBJ)', 'SBJ', 46, 26,
    L(-16, 3, 16, 3) + C(-16, 3, 2.4, DOT) + C(16, 3, 2.4, DOT) + T(0, -4, 8, 'SBJ', { bold: true }));
  ol('ol_gec', 'Grounding Electrode Conductor (GEC)', 'GEC', 46, 46,
    L(0, -20, 0, 8) + C(0, -20, 2.4, DOT) + gnd(0, 8) + T(6, -8, 8, 'GEC', { bold: true, anchor: 'start' }));

  /* --- canalización --- */

  /* --- control y arranque --- */
  ol('ol_hoa', 'Selector Hand-Off-Auto', 'HOA', 46, 44,
    C(0, 0, 12) + L(0, 0, -8.5, -8.5) + C(0, 0, 1.8, DOT) +
    T(-15, -8, 6, 'H', { bold: true, anchor: 'end' }) + T(0, -15, 6, 'O', { bold: true }) +
    T(15, -8, 6, 'A', { bold: true, anchor: 'start' }) + T(0, 20, 6, 'HOA', { bold: true }));
  // (D24) START y STOP estaban al revés: el N.O. se veía cerrado y el N.C., abierto. Los dos contactos y sus cables, donde estaban (x = ±16, y = 4)
  function contactoPB() { return L(-16, 4, -7, 4) + L(7, 4, 16, 4) + C(-5, 4, 2) + C(5, 4, 2); }
  ol('ol_pb_start', 'Botón de arranque START (N.O.)', 'PB START', 40, 36,
    contactoPB() + L(-7, -2, 7, -2) + L(0, -2, 0, -9) + L(-4, -9, 4, -9) + T(0, 16.4, 6.5, 'START', { bold: true }));      // abierto: la barra, arriba y sin tocar
  ol('ol_pb_stop', 'Botón de paro STOP (N.C.)', 'PB STOP', 40, 36,
    contactoPB() + L(-7, 6.7, 7, 6.7) + L(0, 6.7, 0, -7) + L(-4, -7, 4, -7) + T(0, 16.4, 6.5, 'STOP', { bold: true }));      // cerrado: la barra pegada por debajo
  ol('ol_pilot', 'Luz piloto', 'Luz piloto', 28, 28,
    C(0, 0, 11) + L(-7.8, -7.8, 7.8, 7.8) + L(-7.8, 7.8, 7.8, -7.8));
  ol('ol_press_sw', 'Switch de presión', 'Press. switch', 40, 40,
    L(-16, 6, -5, 6) + L(5, 6, 16, 6) + L(-5, 6, 6, -1) + PA('M0,-2 q-9,-6 0,-12 q9,6 0,12') +
    T(0, 19, 6, 'PS', { bold: true }));
  ol('ol_float_sw', 'Switch de flotador', 'Float switch', 42, 44,
    L(-16, -6, -5, -6) + L(5, -6, 16, -6) + L(-5, -6, 6, -13) + L(0, -6, 0, 8) +
    PA('M-9,8 q9,-9 18,0 q-9,9 -18,0') + T(0, 22, 6, 'FS', { bold: true }));
  ol('ol_vfd', 'Variable Frequency Drive (VFD)', 'VFD', 48, 42,
    R(-18, -14, 36, 28, 1) + T(0, 3.6, 10, 'VFD', { bold: true }) +      // (D24) sin la diagonal, que tachaba las letras: = arriba (lo que entra) y ~ abajo (lo que sale)
    '<path d="M-15,-10.8 H-8 M-15,-8.2 H-8" stroke-width="0.7"/><path d="M8,10 q1.8,-3.6 3.6,0 t3.6,0" stroke-width="0.7"/>');

  /* ================== ETIQUETAS Y BLOQUES DE ANOTACIÓN ==================
     Sin estos el plano no pasa revisión. El texto que cambia por obra (el
     número de tag, los amperios de falla, la fecha) NO va dibujado: se
     escribe en Propiedades → Tag / Rating / Descripción, y sale al lado. */
  /* (D24) `dentro`: lo que se escribe en Propiedades y se dibuja ADENTRO de la burbuja, y ya no se repite al lado. `campo`: tag o rating · x, y, alto
     de la letra · `cabe`: el ancho que hay (si no cabe, la letra baja) · `ej`: lo que enseñan la paleta y la leyenda · `pre`: lo que va delante. */
  function nota(clave, nombre, corto, w, h, svg, dentro) {
    S[clave] = { name: nombre, short: corto, cat: 'notas', layer: 'electrical', w: w, h: h, svg: svg };
    if (dentro) { S[clave].dentro = dentro; S[clave].derecha = 1; }
  }
  nota('lbl_tag', 'Burbuja de tag de equipo', 'Tag equipo', 32, 32, C(0, 0, 14) + L(-14, 0, 14, 0),
    [{ campo: 'tag', x: 0, y: -3.2, alto: 7.5, cabe: 21, bold: 1, ej: 'P-1' }, { campo: 'rating', x: 0, y: 8.6, alto: 6.5, cabe: 21, ej: '200A' }]);
  nota('lbl_feeder', 'Tag de alimentador (F-__)', 'Tag feeder', 44, 24,
    R(-19, -10, 38, 20, 10), [{ campo: 'tag', x: 0, y: 3.6, alto: 10, cabe: 30, bold: 1, pre: 'F-', ej: '' }]);
  nota('lbl_keynote', 'Burbuja de keynote', 'Keynote', 38, 28,
    PA('M-17,0 L-9,-11 L9,-11 L17,0 L9,11 L-9,11 Z'), [{ campo: 'tag', x: 0, y: 3.8, alto: 10.5, cabe: 25, bold: 1, ej: '1' }]);
  nota('lbl_delta', 'Delta de revisión', 'Delta rev.', 28, 26,
    PA('M0,-12 L12,10 L-12,10 Z'), [{ campo: 'tag', x: 0, y: 6.6, alto: 9, cabe: 12, bold: 1, ej: '1' }]);
  nota('lbl_arcflash', 'Etiqueta ARC FLASH (NFPA 70E / 110.16)', 'Arc flash', 170, 54,      // (D24) el recuadro al ancho del texto: se salía 26" por cada lado
    R(-83, -25, 166, 50, 2) + L(-83, -12, 83, -12) +
    T(0, -15.6, 8, 'WARNING — ARC FLASH HAZARD', { bold: true }) +
    T(0, -3, 6.5, 'APPROPRIATE PPE REQUIRED') +
    T(0, 6, 6.5, 'DO NOT OPERATE CONTROLS OR OPEN COVERS') +
    T(0, 15, 6.5, 'WITHOUT PROPER PROTECTIVE EQUIPMENT'));
  nota('lbl_fault', 'Etiqueta AVAILABLE FAULT CURRENT (NEC 110.24)', 'Fault current', 146, 41,
    R(-71, -18.5, 142, 37, 2) + L(-71, -5.5, 71, -5.5) +
    T(0, -9.1, 8, 'AVAILABLE FAULT CURRENT', { bold: true }) +
    T(-65, 4.4, 6.5, 'SHORT-CIRCUIT CURRENT: ______ A', { anchor: 'start' }) +
    T(-65, 13.6, 6.5, 'DATE OF CALCULATION: __________', { anchor: 'start' }));
  nota('lbl_two_volt', 'Etiqueta CAUTION — TWO VOLTAGES', 'Dos voltajes', 176, 32,
    R(-86, -14, 172, 28, 2) + L(-86, -1, 86, -1) +
    T(0, -4.6, 8, 'CAUTION — TWO VOLTAGES', { bold: true }) +
    T(0, 9.2, 6.5, 'DISCONNECT BOTH SOURCES BEFORE SERVICING'));

  window.SYMBOLS = S;


  /* ===================================================================
   * COCINA EXTERIOR / SUMMER KITCHEN (Edgar, 08/30). En Florida casi todo
   * lanai lleva una: grill de gas empotrado, wine cooler, ice maker y su
   * nevera bajo mostrador. Todo esto son CARGAS del plano eléctrico —
   * receptáculos GFCI/WR y circuitos dedicados — así que van dibujados a
   * medida real, con la medida en el nombre para el takeoff.
   * El quemador de GAS se dibuja distinto al eléctrico a propósito: la
   * hornilla eléctrica es un círculo liso (la resistencia); la de gas lleva
   * su parrilla en cruz, que es como se marca en el plano de mecánica.
   * =================================================================== */
  // (D24) OJO: el dibujo, la caja y las palabras de muchos de estos se ponen más abajo, en el bloque «D24 · LA CASA…»: se cambian allí
  function gasBurner(cx, cy, r) {
    var out = C(cx, cy, r) + C(cx, cy, r * 0.40);
    for (var i = 0; i < 4; i++) {
      var a = Math.PI / 4 + i * Math.PI / 2;
      out += L(+(cx + Math.cos(a) * r * 0.40).toFixed(2), +(cy + Math.sin(a) * r * 0.40).toFixed(2),
               +(cx + Math.cos(a) * r).toFixed(2), +(cy + Math.sin(a) * r).toFixed(2), 0.5);
    }
    return out;
  }
  // parrilla: barras paralelas dentro de la caja de coccion
  function parrilla(x, y, w, h, n) {
    var out = '', paso = h / (n + 1);
    for (var i = 1; i <= n; i++) out += L(x, +(y + paso * i).toFixed(2), x + w, +(y + paso * i).toFixed(2), 0.5);
    return out;
  }

  S.range_gas = { name: 'Gas Range 30" (cocina de gas)', short: 'Gas Range',
    cat: 'outdoor', layer: 'furniture', w: 32, h: 30,
    svg: R(-15, -14, 30, 28) +
      gasBurner(-7.5, -7, 4.4) + gasBurner(7.5, -7, 4.4) +
      gasBurner(-7.5, 4, 3.6) + gasBurner(7.5, 4, 3.6) +
      L(-15, 9, 15, 9, 0.6) + T(0, 12.6, 4.2, 'GAS') };

  S.cooktop_gas36 = { name: 'Gas Cooktop 36" (5 quemadores)', short: 'Gas Cooktop',
    cat: 'outdoor', layer: 'furniture', w: 38, h: 26,
    svg: R(-18, -12, 36, 24) +
      gasBurner(-11, -5.5, 4) + gasBurner(11, -5.5, 4) +
      gasBurner(-11, 3.5, 3.4) + gasBurner(11, 3.5, 3.4) + gasBurner(0, -1, 4.6) +
      L(-18, 7.5, 18, 7.5, 0.6) + T(0, 10.9, 4.2, 'GAS') };

  S.grill_bbq32 = { name: 'BBQ Grill 32" (gas, empotrado)', short: 'Grill 32',
    cat: 'outdoor', layer: 'furniture', w: 34, h: 26,
    svg: R(-17, -13, 34, 26, 1.5) +
      R(-14.5, -10.5, 29, 16) + parrilla(-14.5, -10.5, 29, 16, 6) +
      L(-17, 7, 17, 7, 0.6) +                       // banda de mandos
      C(-14, 10, 1.4) + C(14, 10, 1.4) +
      T(0, 11.4, 4, 'BBQ GAS') };

  S.grill_bbq42 = { name: 'BBQ Grill 42" (gas, empotrado)', short: 'Grill 42',
    cat: 'outdoor', layer: 'furniture', w: 44, h: 28,
    svg: R(-22, -14, 44, 28, 1.5) +
      R(-19, -11.5, 38, 17.5) + parrilla(-19, -11.5, 38, 17.5, 7) +
      L(-22, 7.5, 22, 7.5, 0.6) +
      C(-18.5, 10.8, 1.4) + C(-13, 10.8, 1.4) + C(13, 10.8, 1.4) + C(18.5, 10.8, 1.4) +
      T(0, 12.2, 4.2, 'BBQ GAS') };

  S.side_burner = { name: 'Side Burner 12" (gas)', short: 'Side Burner',
    cat: 'outdoor', layer: 'furniture', w: 14, h: 22,
    svg: R(-7, -11, 14, 22, 1) + gasBurner(0, -3, 4.6) + L(-7, 5, 7, 5, 0.6) + T(0, 9, 4.2, 'GAS') };

  S.kamado = { name: 'Kamado / Egg Grill 22" (carbón)', short: 'Kamado',
    cat: 'outdoor', layer: 'furniture', bg: 'ellipse', w: 26, h: 26,
    svg: C(0, 0, 12) + C(0, 0, 9.5) + C(0, 0, 2.2) +
      L(-9.5, 0, -12, 0, 0.6) + L(9.5, 0, 12, 0, 0.6) };

  S.pizza_oven = { name: 'Pizza Oven 30" (exterior)', short: 'Pizza Oven',
    cat: 'outdoor', layer: 'furniture', w: 32, h: 30,
    svg: R(-15, -14, 30, 28, 2) +
      '<path d="M-10,14 L-10,3 A10,10 0 0 1 10,3 L10,14" fill="none"/>' +
      T(0, -8.5, 5, 'PIZZA') };

  S.wine_cooler = { name: 'Wine Cooler 24" (bajo mostrador)', short: 'Wine',
    cat: 'outdoor', layer: 'furniture', w: 25, h: 25,
    svg: R(-12, -12, 24, 24) +
      L(-12, -5, 12, -5, 0.5) + L(-12, 1, 12, 1, 0.5) + L(-12, 7, 12, 7, 0.5) +
      T(0, -7.2, 5, 'WINE') };

  S.ice_maker = { name: 'Ice Maker 15" (bajo mostrador)', short: 'Ice',
    cat: 'outdoor', layer: 'furniture', w: 16, h: 25,
    svg: R(-7.5, -12, 15, 24) +
      R(-4.5, -8, 4, 4) + R(0.5, -3.5, 4, 4) + R(-4.5, 1, 4, 4) +
      L(-7.5, 6.5, 7.5, 6.5, 0.6) + T(0, 10.6, 4.6, 'ICE') };

  S.fridge_under = { name: 'Outdoor Fridge 24" (bajo mostrador)', short: 'Fridge U/C',
    cat: 'outdoor', layer: 'furniture', w: 25, h: 25,
    svg: R(-12, -12, 24, 24) + L(-12, 6, 12, 6, 0.6) + T(0, -2, 5.5, 'REF') };

  S.kegerator = { name: 'Kegerator 24" (barril)', short: 'Keg',
    cat: 'outdoor', layer: 'furniture', w: 25, h: 25,
    svg: R(-12, -12, 24, 24) + C(0, -1, 7) + C(0, -1, 5) +
      L(0, -8, 0, -12, 0.8) + L(-12, 6, 12, 6, 0.6) + T(0, 10.2, 4.6, 'KEG') };

  S.bar_sink = { name: 'Bar Sink 15" (cocina exterior)', short: 'Bar Sink',
    cat: 'outdoor', layer: 'furniture', w: 17, h: 19,
    svg: R(-8, -9, 16, 18, 1) + R(-5.5, -4, 11, 11, 1) + C(0, -6.5, 1.1) };

  S.hood_outdoor = { name: 'Vent Hood 36" (sobre el grill)', short: 'Hood exterior',
    cat: 'outdoor', layer: 'furniture', bg: 'none', w: 38, h: 26,
    svg: '<rect x="-18" y="-12" width="36" height="24" stroke-dasharray="4 3" fill="none"/>' +
      '<line x1="-18" y1="-12" x2="18" y2="12" stroke-width="0.5" stroke-dasharray="4 3"/>' +
      '<line x1="18" y1="-12" x2="-18" y2="12" stroke-width="0.5" stroke-dasharray="4 3"/>' +
      '<rect x="-11" y="-4.5" width="22" height="9" fill="#fbfaf7" stroke="none"/>' +
      T(0, 2, 5.5, 'HOOD') };

  S.outdoor_tv = { name: 'Outdoor TV 55" (lanai)', short: 'TV exterior',
    cat: 'outdoor', layer: 'furniture', bg: 'none', w: 50, h: 15, bx: 0, by: -3.5,
    svg: R(-24, -3, 48, 6) + T(0, -5, 5, 'TV') };

  /* ============ D24 · LA CASA, LOS ALZADOS, EL PATIO Y EL SITE PLAN (26/12/2026) ============
     Lo aprobado de la propuesta del 26/12 (docs/propuesta-2026-12-26/simbolos.json): los que faltaban en Plumbing, Furniture (Casa), Elevation,
     Landscape y Site Plan, y los que se veían mal, vueltos a dibujar. Las reglas, las mismas de los muebles (D13):
       · pulgadas de verdad, la espalda (lo que va a la pared) hacia −y, y la caja (w, h, bx, by) al ras de lo que se dibuja;
       · el que se vuelve a dibujar y MIDE IGUAL se queda con su clave, y en las obras guardadas no se mueve; si mide distinto es otra clave, y la vieja
         lleva `viejo: 1` (sale de la paleta y del buscador; se sigue dibujando y contando). Ninguna clave se borra;
       · el nombre de uno que va al estimador no se toca: es su llave. De los de aquí, solo van los dos postes de luz, con el nombre de siempre;
       · lo que tiene mano (sofá con chaise, escalera en U, parqueo accesible) son dos claves: el espejo de la app no voltea el dibujo;
       · lo que va en alto (campana, pérgola, TV de pared) y las matas no tapan nada: bg 'none';
       · las matas salen de números fijos (una semilla): siempre iguales, y en cinco trazos o menos cada una, para que un lote con 60 se mueva suave.
     `tambien`: otra pestaña donde también sale. `equipo`: a donde llega una corrida (como la nevera o la estufa de siempre). Las dos las lee la app. */
  (function () {
    var CAPA = { elev: 0.55, furniture: 0.75, plumbing: 0.75, site: 0.7, siteplan: 0.6, outdoor: 0.7 };
    var RAYA = ' stroke-dasharray="4 3"', RAYITA = ' stroke-dasharray="2.5 2"', LLENO = ' fill="#14161a"', PUNTO = ' fill="#14161a" stroke="none"';
    function nu(v) { return String(Math.round(v * 100) / 100); }
    function gg(g) { return g ? ' stroke-width="' + g + '"' : ''; }
    function li(x1, y1, x2, y2, g, e) { return '<line x1="' + nu(x1) + '" y1="' + nu(y1) + '" x2="' + nu(x2) + '" y2="' + nu(y2) + '"' + gg(g) + (e || '') + '/>'; }
    function ci(x, y, r, g, e) { return '<circle cx="' + nu(x) + '" cy="' + nu(y) + '" r="' + nu(r) + '"' + gg(g) + (e || '') + '/>'; }
    function el(x, y, a, b, g) { return '<ellipse cx="' + nu(x) + '" cy="' + nu(y) + '" rx="' + nu(a) + '" ry="' + nu(b) + '"' + gg(g) + '/>'; }
    function re(x, y, w, h, r, g, e) { return '<rect x="' + nu(x) + '" y="' + nu(y) + '" width="' + nu(w) + '" height="' + nu(h) + '"' + (r ? ' rx="' + nu(r) + '"' : '') + gg(g) + (e || '') + '/>'; }
    function tr(d, g, e) { return '<path d="' + (typeof d === 'string' ? d : une(d)) + '"' + gg(g) + (e || '') + '/>'; }
    function le(x, y, alto, txt, negra) { return T(nu(x), nu(y), alto, txt, { bold: negra }); }
    function gi(x, y, r, dentro) { return '<g transform="translate(' + nu(x) + ' ' + nu(y) + ')' + (r ? ' rotate(' + r + ')' : '') + '">' + dentro + '</g>'; }
    // un trazo por piezas: ['M', x, y, 'Q', …] → «Mx yQ…»
    function une(L) { return L.map(function (v, i) { return typeof v === 'string' ? v : (i && typeof L[i - 1] !== 'string' ? ' ' : '') + nu(v); }).join(''); }
    function veces(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i); return s; }
    function junta(L, f) { return L.map(f).join(''); }

    /* `nuevo(clave, nombre, corto, pestaña, w, h, busca, dibujo, lo demás)` pone uno nuevo. `otra(clave, { … })` cambia lo que se diga de uno de siempre, en su
       sitio y con su nombre (null lo quita). `mide(clave, w, h, bx, by)`: su caja, al ras; `era` guarda la de antes, que es de donde sale lo que lleva escrito
       al lado (Tag, circuito, nota): así no se corre en las obras guardadas. */
    function nuevo(k, nombre, corto, cat, w, h, busca, svg, mas) {
      S[k] = Object.assign({ name: nombre, short: corto, cat: cat, layer: 'furniture', w: w, h: h, busca: busca, svg: svg, lw: CAPA[cat] }, mas || {});
      if (cat === 'furniture') S[k].sub = 'casa';
    }
    function otra(k, d) { Object.keys(d).forEach(function (c) { if (d[c] === null) delete S[k][c]; else S[k][c] = d[c]; }); }
    function mide(k, w, h, bx, by) { otra(k, { cajaAntes: S[k].cajaAntes || [S[k].w, S[k].h], w: w, h: h, bx: bx || null, by: by || null }); }
    // el fondo de un rectángulo, para los que son varias piezas
    function hueco(x, y, w, h) { return une(['M', x, y, 'L', x + w, y, 'L', x + w, y + h, 'L', x, y + h, 'Z']); }

    /* ============================ BAÑO ============================ */
    // la taza vista de arriba: un huevo de fondo p y medio ancho a, que empieza en y
    function huevo(y, p, a) { return une(['M', -a * 0.74, y, 'C', -a * 1.05, y + p * 0.28, -a * 1.05, y + p * 0.62, -a * 0.8, y + p * 0.81, 'C', -a * 0.58, y + p * 0.96, -a * 0.26, y + p, 0, y + p, 'C', a * 0.26, y + p, a * 0.58, y + p * 0.96, a * 0.8, y + p * 0.81, 'C', a * 1.05, y + p * 0.62, a * 1.05, y + p * 0.28, a * 0.74, y, 'Z']); }
    // el grifo de dos llaves, contra la espalda: el caño cae adentro de la cubeta
    function llaves(x, y) { return li(x - 3, y, x + 3, y, 0.5) + ci(x - 3, y, 0.8, 0.5) + ci(x + 3, y, 0.8, 0.5) + li(x, y, x, y + 4, 1.1); }
    function cubeta(x, y0, f) { return re(x - 8.5, y0 + 5.6 - f, 17, 11.6 - f, 2.2, 0.5) + llaves(x, y0 + 3 - f / 2) + ci(x, y0 + 11.6 - f, 0.8, 0.5); }
    // el mueble de baño: una cubeta o dos, y la raya del frente. `flota`: colgado, con el gabinete discontinuo más adentro
    function mueble(w, n, h, flota) {
      var y = -h / 2, f = flota ? 0.8 : 0; return re(-w / 2, y, w, h) + (n > 1 ? cubeta(-w / 4, y, f) + cubeta(w / 4, y, f) : cubeta(0, y, f)) + li(-w / 2, h / 2 - 1, w / 2, h / 2 - 1, 0.5) +
        (flota ? li(1.5 - w / 2, h / 2 - 2.8, w / 2 - 1.5, h / 2 - 2.8, 0.5, RAYITA) : '');
    }
    var FT = 'M-9.5 -14.5H9.5V-6.5H-9.5Z';
    nuevo('toilet_2p', 'Toilet 19×29 (two-piece)', 'Toilet 19×29', 'plumbing', 19, 29, 'inodoro sanitario poceta taza excusado bano toilet water closet wc',
      re(-9.5, -14.5, 19, 8, 1.2) + li(-9.5, -8.2, 9.5, -8.2, 0.5) + li(-7.6, -10, -4.8, -10, 0.9) + tr(huevo(-6.5, 21, 7.25)) + tr(huevo(-2.6, 14.6, 4.8), 0.5), { fondo: FT + huevo(-6.5, 21, 7.25) });
    var FS = 'M-8 -13.5H8V0C8 8 6 13.5 0 13.5C-6 13.5 -8 8 -8 0Z';
    nuevo('toilet_smart', 'Smart Toilet 16×27 (bidet seat, 120V)', 'Smart Toilet', 'plumbing', 16, 27, 'inodoro inteligente electrico bidet asiento sanitario bano smart toilet bidet seat washlet',
      tr(FS) + li(-8, -6.5, 8, -6.5, 0.5) + tr(huevo(-3.4, 14.8, 5), 0.5) + re(5.3, -11.6, 1.3, 3.4, 0.5, 0.5) + li(-3, -4.8, 3, -4.8, 1), { fondo: FS });
    ['vanity24', 'vanity30', 'vanity36', 'vanity48'].forEach(function (k) { otra(k, { svg: mueble(S[k].w, 1, 21) }); });
    ['vanity60', 'vanity72'].forEach(function (k) { otra(k, { svg: mueble(S[k].w, 2, 21) }); });
    otra('lavatory', { svg: mueble(26, 1, 21) }); mide('lavatory', 26, 21); otra('lavatory2', { svg: mueble(60, 2, 21) }); mide('lavatory2', 60, 21);
    var FLO = 'mueble de bano vanity flotante gabinete colgado lavamanos lavabo floating wall hung vanity ';
    nuevo('vanity_flot36', 'Floating Vanity 36×20', 'Float Vanity 36"', 'plumbing', 36, 20, FLO, mueble(36, 1, 20, 1));
    nuevo('vanity_flot48', 'Floating Vanity 48×20', 'Float Vanity 48"', 'plumbing', 48, 20, FLO, mueble(48, 1, 20, 1));
    nuevo('vanity_flot60', 'Floating Double Vanity 60×20', 'Float Vanity 60"', 'plumbing', 60, 20, FLO + 'doble double', mueble(60, 2, 20, 1));
    nuevo('vanity_flot72', 'Floating Double Vanity 72×20', 'Float Vanity 72"', 'plumbing', 72, 20, FLO + 'doble double', mueble(72, 2, 20, 1));
    var FP = 'M-10 -8.5H10V-0.5C10 5.4 5.4 8.5 0 8.5C-5.4 8.5 -10 5.4 -10 -0.5Z';
    otra('sink_pedestal', { svg: tr(FP) + el(0, 1.3, 7.2, 5, 0.5) + llaves(0, -6.2) + ci(0, 1.6, 0.8, 0.5), fondo: FP }); mide('sink_pedestal', 20, 17);

    // las tinas: un solo desagüe
    otra('tub', { svg: re(-30, -15, 60, 30, 2) + tr('M-26.5 -8.5Q-26.5 -11.5 -23.5 -11.5H14C22 -11.5 26.5 -7 26.5 0C26.5 7 22 11.5 14 11.5H-23.5Q-26.5 11.5 -26.5 8.5Z', 0.5) + ci(-21.5, 0, 1.4, 0.5) + li(-30, 0, -24.6, 0, 1.1) + li(-28.2, -2.6, -28.2, 2.6, 0.5) }); mide('tub', 60, 30);
    function ovalada(a, b) { return el(0, 0, a, b) + el(0, 0, a - 2.4, b - 2.4, 0.5) + el(0, 0, a - 8, b - 5.6, 0.4) + ci(0, 0, 1.4, 0.5); }
    otra('tub_oval', { svg: ovalada(33, 18) }); mide('tub_oval', 66, 36); otra('tub_oval60', { svg: ovalada(30, 16) }); mide('tub_oval60', 60, 32);

    // las duchas: la charola con sus cuatro caídas al desagüe, la regadera en la pared de la izquierda
    function caidas(x0, y0, x1, y1, cx, cy) { var q = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]; return junta(q, function (p) { var d = Math.hypot(p[0] - cx, p[1] - cy), k = 3.2 / d; return li(p[0], p[1], cx + (p[0] - cx) * k, cy + (p[1] - cy) * k, 0.4); }) + ci(cx, cy, 2, 0.5) + ci(cx, cy, 0.6, 0.5); }
    function regadera(x, y) { return li(x, y, x + 5, y, 0.5) + ci(x + 8, y, 3, 0.5) + ci(x + 8, y, 0.6, 0.5); }
    otra('shower', { svg: re(-18, -18, 36, 36) + caidas(-18, -18, 18, 15, 0, -1.5) + li(-18, 15, 18, 15, 0.5) + li(-16.6, 16.5, 16.6, 16.5, 1.1) + regadera(-18, -1.5) }); mide('shower', 36, 36);
    var DU = 'ducha regadera de vidrio abierta bano shower glass panel walk in ';
    [[48, 36, 26], [60, 32, 34], [60, 36, 34], [72, 36, 42]].forEach(function (q) {      // el muro bajo de 3 1/2" al frente, con el vidrio fijo sobre él y la entrada libre a la derecha
      var w = q[0], h = q[1], a = w / 2, b = h / 2; nuevo('shower_' + w + h, 'Shower ' + w + '×' + h + ' (glass panel, open entry)', 'Shower ' + w + '×' + h, 'plumbing', w, h, DU + w + 'x' + h,
        re(-a, -b, w, h) + li(-a, b - 3.5, a, b - 3.5, 0.5) + caidas(-a, -b, a, b - 3.5, 0, -1.75) + regadera(-a, -1.75) + re(-a, b - 2.25, q[2], 1, 0, 0.5) + li(q[2] - a, b - 3, q[2] - a, b - 0.5, 1.1));
    });
    nuevo('shower_curbless', 'Curbless Shower 60×36 (linear drain)', 'Curbless Shower', 'plumbing', 60, 36, 'ducha sin borde a ras de piso desague drenaje lineal bano accesible curbless linear drain wet room shower',
      li(-30, -18, 30, -18) + li(-30, -18, -30, 18) + li(-30, 18, 29, 18, 0.5, RAYA) + re(29, -18, 1, 36, 0, 0.5) + re(-27, -16.4, 54, 2.6, 0, 0.5) + veces(17, function (i) { return li(3 * i - 24, -16.4, 3 * i - 24, -13.8, 0.35); }) + regadera(-30, 2) + li(8, 13, 8, -9, 0.5) + tr('M6 -5.5L8 -9L10 -5.5', 0.5) + le(17.5, 3.6, 4, 'SLOPE'), { bg: 'none' });

    /* ============================ COCINA Y LAVANDERÍA ============================ */
    function cano(x, y, l) { return ci(x, y, 1, 0.5) + li(x, y, x, y + l, 1.1); }
    otra('kitchen_sink1', { svg: re(-12, -10.5, 24, 21, 1.5) + re(-10, -6.2, 20, 14.8, 2, 0.5) + ci(0, 0.4, 1.7, 0.5) + ci(0, 0.4, 0.6, 0.5) + cano(0, -8.4, 5) + ci(4.6, -8.4, 0.7, 0.5) }); mide('kitchen_sink1', 24, 21);
    otra('kitchen_sink', { svg: re(-16.5, -11, 33, 22, 1.5) + junta([-7.25, 7.25], function (x) { return re(x - 6.75, -6.6, 13.5, 15.4, 2, 0.5) + ci(x, 0.4, 1.7, 0.5) + ci(x, 0.4, 0.6, 0.5); }) + cano(0, -8.8, 5) + ci(4.6, -8.8, 0.7, 0.5) }); mide('kitchen_sink', 33, 22);
    // el frente de un aparato: la agarradera, separada de la puerta por sus dos patas
    function agarra(x, y, l, p) { return li(x - l / 2, y, x + l / 2, y, 1) + li(x - l / 2 + 1, y - (p || 1), x - l / 2 + 1, y, 0.5) + li(x + l / 2 - 1, y - (p || 1), x + l / 2 - 1, y, 0.5); }
    function perillas(L, y) { return junta(L, function (x) { return ci(x, y, 0.9, 0.5); }); }
    function hornilla(x, y, r) { return ci(x, y, r, 0.5) + ci(x, y, r * 0.62, 0.4) + ci(x, y, r * 0.24, 0.4); }
    otra('range', { svg: re(-15, -13, 30, 24) + li(-15, -11, 15, -11, 0.5) + hornilla(-7.4, -6, 3.6) + hornilla(7.4, -6, 4.2) + hornilla(-7.4, 2.9, 4.2) + hornilla(7.4, 2.9, 3.6) + li(-15, 7.9, 15, 7.9, 0.5) + perillas([-11, -6.5, 6.5, 11], 9.5) + agarra(0, 13, 24, 2) }); mide('range', 30, 26);
    // la zona de inducción es un círculo con su cruz: no hay resistencia ni llama
    function zona(x, y, r) { return ci(x, y, r, 0.5) + li(x - 1.2, y, x + 1.2, y, 0.4) + li(x, y - 1.2, x, y + 1.2, 0.4); }
    var IND = 'cocina de induccion estufa tope electrica vidrio induction cooktop electric ';
    nuevo('cooktop_ind30', 'Induction Cooktop 30×21', 'Induction 30"', 'plumbing', 30, 21, IND + '30', re(-15, -10.5, 30, 21, 1.2) + zona(-7.4, -5.6, 3.2) + zona(7.4, -5, 4) + zona(-7.4, 2.8, 4.2) + zona(7.4, 3.6, 3.2) + re(-4.5, 8.2, 9, 1.2, 0.6, 0.4), { equipo: 1 });
    nuevo('cooktop_ind36', 'Induction Cooktop 36×21', 'Induction 36"', 'plumbing', 36, 21, IND + '36', re(-18, -10.5, 36, 21, 1.2) + zona(-11.6, -4.8, 3.6) + zona(11.6, -4.8, 3.6) + zona(-11.6, 3.8, 3.6) + zona(11.6, 3.8, 3.6) + zona(0, -0.8, 5.4) + re(-5, 8.2, 10, 1.2, 0.6, 0.4), { equipo: 1 });
    var NEV = 'nevera refrigerador cocina refrigerator fridge ', FN = hueco(-18, -18, 36, 31) + hueco(-18, 13.6, 36, 3);
    nuevo('fridge_fd', 'French Door Refrigerator 36×36', 'Fridge French Dr', 'plumbing', 36, 36, NEV + 'puertas francesas french door',
      re(-18, -18, 36, 31) + re(-18, 13.6, 17.7, 3, 0.6) + re(0.3, 13.6, 17.7, 3, 0.6) + li(-2.4, 16.6, -2.4, 18, 0.5) + li(2.4, 16.6, 2.4, 18, 0.5) + li(-6, 18, -1.4, 18, 1) + li(1.4, 18, 6, 18, 1) + le(0, 0.1, 7, 'REF'), { fondo: FN, equipo: 1 });
    nuevo('fridge_panel', 'Panel-Ready Refrigerator 36×25', 'Fridge Panel 36×25', 'plumbing', 36, 25, NEV + 'panelada empotrada integrada panel ready built in',
      re(-18, -12.5, 36, 24) + re(-18, 11.7, 17.8, 0.8, 0, 0.5) + re(0.2, 11.7, 17.8, 0.8, 0, 0.5) + le(0, 1.9, 7, 'REF'), { equipo: 1 });
    mide('fridge', 36, 33); mide('toilet', 20, 26.5, 0, -1.25);
    otra('dishwasher', { svg: re(-12, -12, 24, 22) + re(-12, 10, 24, 1, 0, 0.5) + agarra(0, 12, 16) + le(0, 1.5, 7, 'DW') }); mide('dishwasher', 24, 24);
    function deParedDe(k, nombre, corto, busca, txt) { nuevo(k, nombre, corto, 'plumbing', 33, 25, 'horno de pared empotrado gabinete cocina wall oven cabinet ' + busca, re(-16.5, -12.5, 33, 24) + re(-15, -11, 30, 21, 0, 0.5) + re(-15, 11.5, 30, 0.6, 0, 0.4) + li(-11, 12.5, 11, 12.5, 1) + txt, { equipo: 1 }); }
    deParedDe('oven_dbl', 'Double Wall Oven 33×25', 'Wall Oven Double', 'doble double', le(0, -1.4, 5, 'DBL') + le(0, 4.6, 5, 'OVEN')); deParedDe('oven_sgl', 'Wall Oven 33×25', 'Wall Oven', 'sencillo single', le(0, 1.6, 5, 'OVEN'));
    // la banqueta: suelta, con el respaldo a la espalda (−y), como toda silla. De las de la isla, que la miran, solo lo que sale del mostrador (11 de 14)
    function banca(x, y) { return tr(une(['M', x - 8, y, 'V', y + 7, 'Q', x - 8, y + 11, x - 4, y + 11, 'H', x + 4, 'Q', x + 8, y + 11, x + 8, y + 7, 'V', y])) + tr(une(['M', x - 7.4, y + 7.6, 'Q', x, y + 10.2, x + 7.4, y + 7.6]), 0.5); }
    nuevo('island_seat', 'Kitchen Island 96×42 with 4 Stools', 'Island + 4 Stools', 'plumbing', 96, 53, 'isla de cocina con asientos banquetas taburetes bancos kitchen island seating stools',
      re(-48, -26.5, 96, 42) + re(-46.5, -25, 93, 25, 0, 0.5, RAYITA) + junta([-36, -12, 12, 36], function (x) { return banca(x, 15.5); }), { fondo: hueco(-48, -26.5, 96, 42) + junta([-36, -12, 12, 36], function (x) { return hueco(x - 7.4, 15.5, 14.8, 10.6); }) });
    nuevo('stool', 'Counter Stool 16×14', 'Stool 16×14', 'plumbing', 16, 14, 'banqueta taburete banco de barra cocina isla counter bar stool', re(-8, -7, 16, 14, 4) + tr('M-7.4 -3.4Q0 -6 7.4 -3.4', 0.5));
    nuevo('wh_hp', 'Heat Pump Water Heater Ø24', 'HP Water Heater', 'plumbing', 24, 24, 'calentador de agua bomba de calor hibrido heat pump water heater hpwh hybrid 240v',
      ci(0, 0, 12) + ci(0, -3.8, 5.6, 0.5) + junta([0, 60, 120], function (a) { var c = 4.2 * Math.cos(a * Math.PI / 180), s = 4.2 * Math.sin(a * Math.PI / 180); return li(-c, -3.8 - s, c, -3.8 + s, 0.4); }) + le(0, 7.9, 5, 'HPWH'), { bg: 'ellipse', equipo: 1 });
    mide('washer', 27, 27); mide('dryer', 27, 27); mide('washer_dryer_torre', 27, 30); mide('water_heater', 22, 22); mide('cabinet_base', 24, 24);
    mide('cabinet_wall', 24, 12); otra('cabinet_wall', { bg: 'none' });      // va en alto: tapaba los quemadores de atrás de la estufa


    /* ============================ LA CASA: CAMAS, SALA Y ESCALERAS ============================ */
    // las almohadas centradas, y el doblez de la sábana a 19 y 27 de la cabecera
    function camaDe(w, h, n) {
      var y = -h / 2, a = n > 1 ? (w - 10) / 2 - 1 : Math.min(28, w - 12); return re(-w / 2, y, w, h, 1.5) + (n > 1 ? re(-1.5 - a, y + 3, a, 13, 3.5, 0.5) + re(1.5, y + 3, a, 13, 3.5, 0.5) : re(-a / 2, y + 3, a, 13, 3.5, 0.5)) +
        li(-w / 2, y + 19, w / 2, y + 19, 0.5) + li(-w / 2, y + 27, w / 2, y + 27, 0.5);
    }
    [['bed_king', 76, 80, 2], ['bed_queen', 60, 80, 2], ['bed_twin', 38, 75, 1]].forEach(function (q) { otra(q[0], { svg: camaDe(q[1], q[2], q[3]) }); mide(q[0], q[1], q[2]); });
    nuevo('bed_full', 'Full Bed 54×75', 'Full Bed 54×75', 'furniture', 54, 75, 'cama full matrimonial doble dormitorio cuarto double bed', camaDe(54, 75, 2));
    nuevo('bed_calking', 'Cal King Bed 72×84', 'Cal King 72×84', 'furniture', 72, 84, 'cama california king dormitorio cuarto principal bed', camaDe(72, 84, 2));
    nuevo('bed_twinxl', 'Twin XL Bed 38×80', 'Twin XL 38×80', 'furniture', 38, 80, 'cama individual larga twin xl dormitorio cuarto bed', camaDe(38, 80, 1));
    // los de siempre: la caja al ras, y el piso se ve entre silla y silla
    mide('sofa', 84, 36); mide('loveseat', 60, 36); mide('armchair', 34, 34); mide('dresser', 60, 18); mide('tv_console', 60, 18); mide('fireplace', 48, 24, 0, -2);
    otra('nightstand', { svg: re(-12, -9, 24, 18) + ci(0, -1.4, 5, 0.5) + ci(0, -1.4, 1, 0.5) + li(-12, 7, 12, 7, 0.4) }); mide('nightstand', 24, 18);
    function puesto(x, y) { return une(['M', x - 5, y - 8, 'H', x + 5, 'A', 3, 3, 0, 0, 1, x + 8, y - 5, 'V', y + 5, 'A', 3, 3, 0, 0, 1, x + 5, y + 8, 'H', x - 5, 'A', 3, 3, 0, 0, 1, x - 8, y + 5, 'V', y - 5, 'A', 3, 3, 0, 0, 1, x - 5, y - 8, 'Z']); }
    otra('dining6', { fondo: hueco(-36, -18, 72, 36) + junta([-22, 0, 22], function (x) { return puesto(x, -30) + puesto(x, 30); }), pieza: [72, 36] }); mide('dining6', 72, 76);      // `pieza`: la mesa sin sus sillas, que es lo que mide el escaneo
    otra('table_round', { bg: null, fondo: 'M-24 0A24 24 0 1 1 24 0A24 24 0 1 1 -24 0Z' + puesto(0, -34) + puesto(0, 34) + puesto(-34, 0) + puesto(34, 0) }); mide('table_round', 84, 84);
    otra('desk', { fondo: hueco(-30, -15, 60, 30) + puesto(0, 26) }); mide('desk', 60, 49, 0, 9.5);

    // el sofá con chaise: visto de frente, la chaise a la izquierda (s = 1) o a la derecha (−1)
    function chaise(s) {
      var F = une(['M', -52 * s, -42, 'H', 52 * s, 'Q', 56 * s, -42, 56 * s, -38, 'V', -8, 'Q', 56 * s, -4, 52 * s, -4, 'H', -24 * s, 'V', 38, 'Q', -24 * s, 42, -28 * s, 42, 'H', -52 * s, 'Q', -56 * s, 42, -56 * s, 38, 'V', -38, 'Q', -56 * s, -42, -52 * s, -42, 'Z']);
      return { fondo: F, svg: tr(F) + li(-48 * s, -33.5, 48.5 * s, -33.5, 0.5) + li(-48 * s, -33.5, -48 * s, 42, 0.5) + li(48.5 * s, -33.5, 48.5 * s, -4, 0.5) + li(-24 * s, -33.5, -24 * s, -4, 0.5) + li(12.25 * s, -33.5, 12.25 * s, -4, 0.5) + tr(une(['M', -46 * s, -22, 'Q', -36 * s, -18.6, -26 * s, -22]), 0.4) };
    }
    var SEC = 'sofa seccional en l esquinero con chaise sala mueble sectional ', c1 = chaise(1), c2 = chaise(-1);
    nuevo('sectional_izq', 'Sectional with Chaise 112×84 (left)', 'Sectional Left', 'furniture', 112, 84, SEC + 'izquierda left', c1.svg, { fondo: c1.fondo });
    nuevo('sectional_der', 'Sectional with Chaise 112×84 (right)', 'Sectional Right', 'furniture', 112, 84, SEC + 'derecha right', c2.svg, { fondo: c2.fondo });
    var FC = 'M-52 -56H52Q56 -56 56 -52V-22Q56 -18 52 -18H-18V52Q-18 56 -22 56H-52Q-56 56 -56 52V-52Q-56 -56 -52 -56Z';      // la esquina con sus dos lados iguales: girada 90 grados es la otra mano
    nuevo('sectional_c', 'Sectional L 112×112 (5 seats)', 'Sectional 112×112', 'furniture', 112, 112, SEC + 'cinco puestos',
      tr(FC) + tr('M-47.5 56V-47.5H56M48.5 -47.5V-18M-47.5 48.5H-18', 0.5) + li(-18, -47.5, -18, -18, 0.5) + li(-47.5, -18, -18, -18, 0.5) + li(15.25, -47.5, 15.25, -18, 0.5) + li(-47.5, 15.25, -18, 15.25, 0.5), { fondo: FC });
    [[65, 57], [75, 66], [85, 75]].forEach(function (q) { var a = q[1] / 2; nuevo('tv_wall' + q[0], 'Wall TV ' + q[0] + '" (' + q[1] + '×3)', 'Wall TV ' + q[0] + '"', 'furniture', q[1], 3, 'television televisor pantalla tv de pared sala wall mounted ' + q[0], re(-a, -0.2, q[1], 1.7, 0.4) + re(-7, -1.5, 14, 1.3, 0, 0.5), { bg: 'none' }); });
    if (S.of_pantalla) { S.of_pantalla.sub += ' casa'; S.of_pantalla.tambien = 'casa'; }      // la de 55 ya estaba, en Oficina: que salga también en Casa, al final (`tambien`): los que ya estaban no se corren
    // la chimenea eléctrica: el vidrio al frente y la llama, una onda fina
    [50, 60, 72].forEach(function (w) { var a = w / 2, n = Math.round((w - 8) / 4), p = (w - 8) / n; nuevo('fp_linear' + (w === 60 ? '' : w), 'Linear Electric Fireplace ' + w + '×7', 'Elec Fireplace ' + w + '"', 'furniture', w, 7, 'chimenea electrica lineal empotrada sala electric fireplace linear ' + w, re(-a, -3.5, w, 7) + li(2 - a, 2, a - 2, 2, 0.5) + tr(une(['M', 4 - a, -0.2]) + veces(n, function (i) { var x = 4 - a + i * p; return une(['Q', x + p / 4, -2.6, x + p / 2, -0.2, 'Q', x + p * 0.75, 1.2, x + p, -0.2]); }), 0.4), { equipo: 1 }); });

    /* las escaleras: se sube desde abajo. Hasta el corte se ve el peldaño; de ahí en adelante la escalera va en alto, y es discontinua. La flecha sale del
       primer escalón. La que baja se ve entera, y su flecha va al revés. `fondo`: tapan el piso (las losas se confundían con los peldaños) solo hasta el
       corte; lo que va en alto queda libre, que debajo suele haber un clóset */
    function quiebre(x0, x1, y) { var m = (x0 + x1) / 2, a = x1 > x0 ? 1 : -1; return [x0, y + 4.6, 'L', m - 3 * a, y + 1, 'L', m - 1.5 * a, y + 5, 'L', m + 1.5 * a, y - 5, 'L', m + 3 * a, y - 1, 'L', x1, y - 4.6]; }
    function corte(x0, x1, y) { return tr(une(['M'].concat(quiebre(x0, x1, y)))); }
    function flecha(x, y, s) { return tr(une(['M', x - 2.4, y + 5 * s, 'L', x, y, 'L', x + 2.4, y + 5 * s, 'Z']), 0.5, LLENO); }
    function recta(n, baja) {
      var h = n * 10, y0 = h / 2, k = baja ? n + 1 : Math.round(n * 0.55), yc = y0 - (k + 0.5) * 10, s = li(-18, y0, -18, -y0) + li(18, y0, 18, -y0);
      s += veces(n + 1, function (i) { return li(-18, y0 - i * 10, 18, y0 - i * 10, 0.5, i > k ? RAYITA : ''); });
      s += li(-15.5, y0, -15.5, baja ? -y0 : yc + 5.4, 0.4) + li(15.5, y0, 15.5, baja ? -y0 : yc - 2.6, 0.4);
      return { fondo: baja ? hueco(-18, -y0, 36, h) : une(['M'].concat(quiebre(-18, 18, yc), 'L', 18, y0, 'L', -18, y0, 'Z')), svg: s + (baja ? ci(0, 5 - y0, 1.1, 0.5, LLENO) + li(0, 5 - y0, 0, y0 - 9, 0.5) + flecha(0, y0 - 4, -1) + le(7.5, 7.2 - y0, 6, 'DN') : corte(-18, 18, yc) + ci(0, y0 - 5, 1.1, 0.5, LLENO) + li(0, y0 - 5, 0, yc + 14, 0.5) + flecha(0, yc + 9, 1) + le(7.5, y0 - 2.8, 6, 'UP')) };
    }
    var ESC = 'escalera recta peldanos escalones stair stairs straight '; function escalera(k, nombre, corto, w, h, busca, E) { nuevo(k, nombre, corto, 'furniture', w, h, busca, E.svg, { fondo: E.fondo }); }
    escalera('stair_str', 'Stair 36" straight, 15 treads', 'Stair 36" Up', 36, 150, ESC + 'sube up', recta(15));
    escalera('stair_str_dn', 'Stair 36" straight, 15 treads (down)', 'Stair 36" Down', 36, 150, ESC + 'baja down dn', recta(15, 1));
    escalera('stair_str13', 'Stair 36" straight, 13 treads', 'Stair 36" Up (13)', 36, 130, ESC + 'sube up techo de 8 pies trece', recta(13));
    // en U: sube por la izquierda (s = 1) o por la derecha (−1), cruza el descanso y vuelve
    function enU(s) {
      return { fondo: une(['M'].concat(quiebre(3 * s, 39 * s, 14), 'L', 39 * s, -53, 'L', -39 * s, -53, 'L', -39 * s, 53, 'L', 3 * s, 53, 'Z')), svg: re(-39, -53, 78, 106) + li(-39, -17, 39, -17, 0.5) + re(-3, -17, 6, 70, 0, 0.5) + veces(6, function (i) { var y = 43 - i * 10; return li(-39 * s, y, -3 * s, y, 0.5) + li(39 * s, y, 3 * s, y, 0.5, y > 15 ? RAYITA : ''); }) +
        corte(3 * s, 39 * s, 14) + ci(-21 * s, 48, 1.1, 0.5, LLENO) + tr(une(['M', -21 * s, 48, 'V', -35, 'H', 21 * s, 'V', 1]), 0.5) + flecha(21 * s, 6, -1) + le(-29.5 * s, 50.2, 6, 'UP') };
    }
    escalera('stair_u', 'Stair U with landing 78×106 (up left)', 'Stair U Left', 78, 106, 'escalera en u con descanso sube por la izquierda stair switchback landing left', enU(1));
    escalera('stair_u_der', 'Stair U with landing 78×106 (up right)', 'Stair U Right', 78, 106, 'escalera en u con descanso sube por la derecha stair switchback landing right', enU(-1));

    /* ============================ ALZADOS ============================
       De frente, con el pie en el piso. Las agarraderas son una barra, y las rayas finas dicen para dónde abre: la punta, en la bisagra. */
    function barra(x, y, l, v) { return v ? li(x, y - l / 2, x, y + l / 2, 1) : li(x - l / 2, y, x + l / 2, y, 1); }
    function cara(x, y, w, h) { return re(x, y, w, h, 0, 0.4); }
    function abre(x, y, w, h) { return tr(une(['M', x, y, 'L', x + w, y + h / 2, 'L', x, y + h]), 0.3, RAYITA); }      // la bisagra, en x + w
    function cajon(w, h) { return re(-w / 2, -h / 2, w, h) + li(-w / 2, h / 2 - 4, w / 2, h / 2 - 4, 0.4); }      // el gabinete base, con su zócalo de 4
    var ALZ = ' alzado elevacion de frente elevation front view', GBA = 'gabinete base bajo de cocina';
    nuevo('elev_base_dd', 'Base Cabinet 24×34½ (drawer + door)', 'Base Drawer+Door', 'elev', 24, 34.5, GBA + ' gaveta y puerta drawer door base cabinet' + ALZ, cajon(24, 34.5) + cara(-11.8, -17, 23.6, 6.4) + cara(-11.8, -10.3, 23.6, 23.3) + barra(0, -13.8, 6) + barra(9.6, -6.2, 5, 1) + abre(11.8, -10.3, -23.6, 23.3));
    nuevo('elev_drawer36', 'Drawer Base 36×34½ (3 drawers)', 'Drawer Base 36', 'elev', 36, 34.5, GBA + ' gavetas gavetero ollas drawer base cabinet' + ALZ, cajon(36, 34.5) + cara(-17.8, -17, 35.6, 6.4) + cara(-17.8, -10.3, 35.6, 11.5) + cara(-17.8, 1.5, 35.6, 11.5) + barra(0, -13.8, 10) + barra(0, -7.6, 10) + barra(0, 4.2, 10));
    // de pared: los cuatro, de dos puertas
    [[24, 42], [30, 42], [36, 42], [36, 18]].forEach(function (q) {
      var w = q[0], h = q[1], a = w / 2, b = h / 2, j = h > 20 ? 5 : 4; nuevo('elev_wall' + w + h, 'Wall Cabinet ' + w + '×' + h + ' (elevation)', 'Wall Cab ' + w + '×' + h, 'elev', w, h, 'gabinete de pared aereo alacena wall cabinet' + (h > 20 ? '' : ' encima de la nevera over fridge') + ALZ,
        re(-a, -b, w, h) + cara(0.2 - a, 0.2 - b, a - 0.4, h - 0.4) + cara(0.2, 0.2 - b, a - 0.4, h - 0.4) + barra(-1.8, b - j / 2 - 2, j, 1) + barra(1.8, b - j / 2 - 2, j, 1) + abre(-0.2, 0.2 - b, 0.4 - a, h - 0.4) + abre(0.2, 0.2 - b, a - 0.4, h - 0.4));
    });
    // el mueble flotante: el grifo, el tope a 33" del piso (de oficio va de 32 a 36), dos gavetas por lado, y el piso, discontinuo, 13 1/2" por debajo del cuerpo.
    // Con esa raya puesta en el piso, las alturas de la hoja (el receptáculo, el espejo) salen de verdad
    [[36, 1], [48, 1], [60, 2], [72, 2]].forEach(function (q) {
      var w = q[0], a = w / 2, F = hueco(-a, -14.5, w, 19.5), x = q[1] > 1 ? [-w / 4, w / 4] : [0], m = q[1] > 1 ? [[0.2 - a, a - 0.4], [0.2, a - 0.4]] : [[0.2 - a, w - 0.4]];
      nuevo('elev_vanity' + w, 'Floating Vanity ' + w + '×37 (elevation)', 'Float Vanity ' + w, 'elev', w, 37, 'mueble de bano vanity flotante lavamanos floating wall hung' + ALZ,
        re(-a, -13, w, 18) + re(-a, -14.5, w, 1.5) + junta(m, function (r) { return cara(r[0], -12.8, r[1], 8.6) + cara(r[0], -3.9, r[1], 8.7) + barra(r[0] + r[1] / 2, -11, 10) + barra(r[0] + r[1] / 2, -2, 10); }) + junta(x, function (c) { return tr(une(['M', c, -14.5, 'V', -17.1, 'Q', c, -18.5, c + 1.4, -18.5, 'H', c + 4, 'V', -17.6]), 0.8); }) + li(-a, 18.5, a, 18.5, 0.4, RAYITA), { fondo: F });
    });
    var VID = 'M-8.4 5L-1.4 -6.4M-4.6 7.4L4.6 -7.4', ESP = 'espejo de bano mirror' + ALZ;
    nuevo('elev_mirror', 'Mirror 30×36 (elevation)', 'Mirror 30×36', 'elev', 30, 36, ESP, re(-15, -18, 30, 36, 0.6) + tr(VID, 0.35));
    nuevo('elev_mirror_led', 'LED Mirror 30×36 (elevation)', 'LED Mirror 30×36', 'elev', 30, 36, 'con luz led iluminado lighted ' + ESP, re(-15, -18, 30, 36, 0.6) + re(-13.6, -16.6, 27.2, 33.2, 0.4, 0.4) + tr(VID, 0.35));
    // el mostrador de 1 1/2" (el de siempre mide 3 y es gris), la placa y el switch a su tamaño, y la tira de luz
    nuevo('elev_counter15', 'Countertop 36×1½', 'Countertop 1½"', 'elev', 36, 1.5, 'mostrador tope meson encimera granito cuarzo countertop' + ALZ, re(-18, -0.75, 36, 1.5));
    var PLA = re(-1.375, -2.25, 2.75, 4.5, 0.25);
    nuevo('elev_placa', 'Receptacle 2¾×4½ (elevation)', 'Recept. 2¾×4½', 'elev', 2.75, 4.5, 'receptaculo tomacorriente enchufe placa toma outlet receptacle' + ALZ, PLA + re(-0.66, -1.32, 1.32, 2.64, 0.1, 0.15) + junta([-0.72, 0.6], function (y) { return li(-0.24, y - 0.24, -0.24, y + 0.08, 0.13) + li(0.24, y - 0.24, 0.24, y + 0.08, 0.13) + ci(0, y + 0.32, 0.08, 0.1); }), { lw: 0.22 });
    nuevo('elev_placa_sw', 'Switch 2¾×4½ (elevation)', 'Switch 2¾×4½', 'elev', 2.75, 4.5, 'switch interruptor apagador de paleta placa decora paddle' + ALZ, PLA + re(-0.66, -1.32, 1.32, 2.64, 0.1, 0.15) + li(-0.66, -0.12, 0.66, -0.12, 0.13), { lw: 0.22 });
    nuevo('elev_led24', 'Under-Cabinet LED Strip 24"', 'UC LED 24"', 'elev', 24, 1, 'tira de luz led bajo gabinete under cabinet' + ALZ, re(-12, -0.5, 24, 1, 0.2, 0.35) + junta([-10, -6, -2, 2, 6, 10], function (x) { return ci(x, 0.05, 0.2, 0.15, LLENO); }), { lw: 0.35 });
    // los hornos de pared: doble y sencillo, y el microondas que va encima de la estufa
    function puertaHorno(y) { return re(-14.4, y, 28.8, 21.6, 0, 0.4) + li(-11.5, y + 2.8, 11.5, y + 2.8, 1.2) + re(-10, y + 6.2, 20, 11.4, 0.6, 0.4); }
    function mandos(y) { return li(-15, y + 5, 15, y + 5, 0.4) + re(-4, y + 1.4, 8, 2.2, 0, 0.35) + ci(-9, y + 2.5, 0.9, 0.35) + ci(9, y + 2.5, 0.9, 0.35); }
    var HOR = 'horno de pared empotrado wall oven';
    nuevo('elev_oven2', 'Double Wall Oven 30×51 (elevation)', 'Double Oven 30×51', 'elev', 30, 51, HOR + ' doble double' + ALZ, re(-15, -25.5, 30, 51, 0.4) + mandos(-25.5) + puertaHorno(-19.9) + puertaHorno(2.6));
    nuevo('elev_oven1', 'Wall Oven 30×29 (elevation)', 'Wall Oven 30×29', 'elev', 30, 29, HOR + ' sencillo single' + ALZ, re(-15, -14.5, 30, 29, 0.4) + mandos(-14.5) + puertaHorno(-8.3));
    nuevo('elev_micro', 'Over-the-Range Microwave 30×17', 'OTR Microwave 30"', 'elev', 30, 17, 'microondas sobre la estufa con campana over the range microwave otr' + ALZ, re(-15, -8.5, 30, 17, 0.6) + re(-14, -7.4, 20.6, 13.4, 0.5, 0.4) + re(-12, -5.4, 16.4, 9.4, 0.5, 0.35) + li(8.4, -6.4, 8.4, 5, 1.1) + re(10, -7.4, 4, 13.4, 0.4, 0.4) + re(10.7, -6.6, 2.6, 2, 0, 0.35) + veces(3, function (i) { return li(10.8, -2.4 + i * 2.4, 13.2, -2.4 + i * 2.4, 0.35); }) + li(-14, 7.3, 14, 7.3, 0.35));
    // los de siempre que tenían algo mal: el zócalo del lavaplatos, la agarradera de la gaveta del freezer y las cajas con aire
    otra('elev_dishwasher', { svg: re(-12, -17.25, 24, 34.5) + li(-12, -12.6, 12, -12.6, 0.4) + li(-12, 13.25, 12, 13.25, 0.4) + li(-9, -10.4, 9, -10.4, 1.1) + ci(-9.6, -15, 0.5, 0.35) + ci(-7.6, -15, 0.5, 0.35) + le(0, 4, 6, 'DW') }); mide('elev_dishwasher', 24, 34.5);
    otra('elev_fridge', { svg: re(-18, -35, 36, 70, 1) + li(-18, 8, 18, 8, 0.4) + li(0, -35, 0, 8, 0.4) + li(-18, 32.6, 18, 32.6, 0.4) + barra(-2.2, -10, 24, 1) + barra(2.2, -10, 24, 1) + barra(0, 11.6, 26) });
    mide('elev_base_door', 24, 34.5); mide('elev_base_drawers', 24, 34.5); mide('elev_sink_base', 36, 41.25, 0, -3.375);
    otra('elev_hood', { fondo: 'M-5 -12H5V0L15 7V12H-15V7L-5 0Z' }); otra('fireplace', { fondo: hueco(-24, -14, 48, 20) + hueco(-18, 6, 36, 4) });

    /* ============================ COCINA EXTERIOR ============================
       El quemador de gas: el aro, la tapa y la parrilla en cruz, que se sale del aro. Las perillas, al frente. */
    function llama(x, y, r) { var o = r + 1; return ci(x, y, r, 0.5) + ci(x, y, r * 0.42, 0.5) + li(x - o, y, x - r * 0.42, y, 0.5) + li(x + r * 0.42, y, x + o, y, 0.5) + li(x, y - o, x, y - r * 0.42, 0.5) + li(x, y + r * 0.42, x, y + o, 0.5); }
    otra('range_gas', { svg: re(-15, -14, 30, 25.4) + re(-14, -12.4, 13.7, 20, 0.8, 0.4) + re(0.3, -12.4, 13.7, 20, 0.8, 0.4) + llama(-7.15, -7, 3.2) + llama(7.15, -7, 3.6) + llama(-7.15, 2.4, 3.6) + llama(7.15, 2.4, 3.2) + li(-15, 8.2, 15, 8.2, 0.5) + perillas([-12, -8.4, 8.4, 12], 9.8) + le(0, 11, 3.4, 'GAS') + agarra(0, 14, 24, 2.6) }); mide('range_gas', 30, 28);
    otra('cooktop_gas36', { svg: re(-18, -12, 36, 24, 1.2) + re(-16.8, -10.8, 11, 18, 0.8, 0.4) + re(-5.5, -10.8, 11, 18, 0.8, 0.4) + re(5.8, -10.8, 11, 18, 0.8, 0.4) + llama(-11.3, -6.2, 2.9) + llama(11.3, -6.2, 2.9) + llama(-11.3, 2.6, 2.9) + llama(11.3, 2.6, 2.9) + llama(0, -1.8, 4.2) + perillas([-12.6, -9, 9, 12.6], 9.6) + le(0, 10.9, 3.6, 'GAS') }); mide('cooktop_gas36', 36, 24);
    // el grill visto de arriba: la tapa atrás, las barras de atrás hacia adelante, dos divisiones que la parten en tres iguales y los mandos al frente
    function grillDe(w, h, L) {
      var a = w / 2, b = h / 2, x = 2.5 - a, n = 3 * Math.round((w - 5) / 6.6), p = (w - 5) / n, y1 = b - 7;
      return re(-a, -b, w, h, 1.5) + li(-a, 4 - b, a, 4 - b, 0.5) + li(-a * 0.6, 2 - b, a * 0.6, 2 - b, 1) + re(x, 5.4 - b, w - 5, y1 - 5.4 + b, 0.4, 0.5) + veces(n - 1, function (i) { var g = (i + 1) % (n / 3) === 0; return li(x + (i + 1) * p, 5.4 - b, x + (i + 1) * p, y1, g ? 0.8 : 0.35); }) + li(-a, b - 5.4, a, b - 5.4, 0.5) + perillas(L, b - 2.7);
    }
    otra('grill_bbq32', { svg: grillDe(34, 26, [-11.4, -3.8, 3.8, 11.4]) }); otra('grill_bbq42', { svg: grillDe(44, 28, [-16, -8, 0, 8, 16]) });
    otra('kamado', { svg: ci(0, 0, 12) + ci(0, 0, 9.6, 0.5) + ci(0, 0, 2.6, 0.5) + ci(0, 0, 1, 0.5) + li(-4, 10.7, 4, 10.7, 1) + tr('M-3 -9.2V-11.6M3 -9.2V-11.6', 0.6) }); mide('kamado', 24, 24);
    otra('pizza_oven', { svg: re(-15, -14, 30, 28, 2) + ci(0, -1.4, 11.6) + ci(0, -1.4, 9, 0.5) + ci(0, -9.6, 1.8, 0.5) + tr('M-6 14V8.6M6 14V8.6M-6 11.4H6', 0.6) }); mide('pizza_oven', 30, 28);
    // la campana va en alto: solo su orilla, discontinua, y el ducto contra la pared; así se ve el grill
    function campana(w, h) { return re(-w / 2, -h / 2, w, h, 0, 0, RAYA) + re(-8, -h / 2, 16, 12, 0, 0.5, RAYITA); }
    otra('hood_outdoor', { svg: campana(36, 24) }); mide('hood_outdoor', 36, 24);
    nuevo('hood48', 'Vent Hood 48" (over the grill)', 'Hood 48"', 'outdoor', 48, 30, 'campana extractora de grill parrilla en alto vent hood 48x30', campana(48, 30), { bg: 'none' });
    mide('wine_cooler', 24, 24); mide('ice_maker', 15, 24); mide('fridge_under', 24, 24); mide('kegerator', 24, 24); mide('bar_sink', 16, 18); mide('outdoor_tv', 48, 11.6, 0, -2.8);

    /* ============================ SITE PLAN ============================ */
    // las cajas al ras
    mide('site_north', 48, 78, 0, -7); mide('site_north_simple', 14, 84.6, 0, -6.3); mide('site_scalebar', 492.6, 57, 2.1, 2); mide('site_bench', 18, 18); mide('site_ac', 36, 36); mide('site_well', 22, 22); mide('site_drainfield', 360, 240);
    mide('site_wmeter', 18, 18.8, 0, -3.4); mide('site_backflow', 26, 17.3, 0, -3.65); mide('site_hydrant', 22, 22); mide('site_catchbasin', 24, 24); mide('site_cleanout', 10, 10); mide('site_lp_bur', 92, 30);
    otra('site_scalebar', { short: "Escala 0–40'" }); otra('site_hydrant', { bg: 'none' }); otra('site_backflow', { bg: 'none' });
    // la raya del tanque no tacha las letras; las tapas del séptico son de 24" y van sobre la línea del centro
    otra('site_lp', { svg: re(-46, -15, 92, 30, 15) + li(-46, 0, -12, 0, 0.4) + li(12, 0, 46, 0, 0.4) + le(0, 3.2, 9, 'LP', true) }); mide('site_lp', 92, 30);
    function tapa(x) { return ci(x, 0, 12, 0.6) + ci(x, 0, 9.6, 0.4) + li(x - 2.4, 0, x + 2.4, 0, 0.8); }
    otra('site_septic', { svg: re(-54, -30, 108, 60, 2) + li(18, -30, 18, 30, 0.5) + tapa(-34) + tapa(36) + le(-3, -17, 9, 'SEPTIC', true) + le(-3, 23.4, 7, '1050 GAL') }); mide('site_septic', 108, 60);
    // el rayo de los cargadores: lleno y cerrado
    otra('site_evped', { svg: re(-6, -9, 12, 18, 1.5) + tr('M1.6 -6.2L-3.7 1.2H0.2L-1.6 6.2L3.7 -1.2H-0.2Z', 0, PUNTO) }); mide('site_evped', 12, 18);
    otra('site_gate', { svg: re(-7, -8, 14, 16, 1.5) + le(0, 2.9, 8, 'M', true) + li(8.5, 0, 13.6, 0, 0.6) + tr('M12 -2.4L15 0L12 2.4Z', 0.5, LLENO) }); mide('site_gate', 22, 16, 4);
    // vistos de arriba: el buzón en su columna, con la puertita al frente, la bandera y sus letras (sin ellas parecía una puerta con su manija); el rótulo, con su base
    otra('site_mailbox', { bg: null, fondo: hueco(-8, -8, 16, 17), svg: re(-8, -8, 16, 17, 1) + re(-4.5, -6.4, 9, 15.4, 0, 0.5) + li(-4.5, 6.4, 4.5, 6.4, 0.5) + li(4.5, 1.6, 6.8, 1.6, 0.9) + li(6.8, 1.6, 6.8, -2.6, 0.9) + le(0, -10.5, 6, 'MB', true) }); mide('site_mailbox', 16, 23.8, 0, -2.9);
    otra('site_sign', { svg: re(-14, -9, 28, 20, 1.5, 0.5, RAYITA) + re(-14, -1, 28, 4) + re(-9, -0.2, 2.4, 2.4, 0, 0.4) + re(6.6, -0.2, 2.4, 2.4, 0, 0.4) }); mide('site_sign', 28, 20, 0, 1);

    /* los postes de luz, con su base de concreto de 24". Son los únicos de aquí que van al estimador: mismo nombre que los de siempre, así que caen en el
       mismo renglón y en la misma partida */
    function poste(dos) { return ci(0, 0, 12) + ci(0, 0, 4, 0.6) + li(-2.83, -2.83, 2.83, 2.83, 0.5) + li(-2.83, 2.83, 2.83, -2.83, 0.5) + junta(dos ? [1, -1] : [1], function (s) { return li(4 * s, 0, 17 * s, 0, 1) + re(s > 0 ? 17 : -31, -5.5, 14, 11, 1.2); }); }
    var LUZP = 'poste de luz lampara estacionamiento parqueo parking area light pole ', PL = { layer: 'electrical', bg: 'none' };
    nuevo('site_lightpole24', S.site_lightpole.name, 'Light Pole', 'siteplan', 43, 24, LUZP + 'una cabeza base 24', poste(0), Object.assign({ bx: 9.5 }, PL));
    nuevo('site_lightpole2_24', S.site_lightpole2.name, 'Light Pole (2)', 'siteplan', 62, 24, LUZP + 'dos cabezas base 24', poste(1), PL);

    /* los carros, con el frente arriba: el cuerpo, el capó, los vidrios y los espejos. `a` = medio ancho del cuerpo, `b` = medio largo */
    function carro(w, l, tipo) {
      var a = w / 2, b = l / 2, pick = tipo === 'pickup', suv = tipo === 'suv', pb = -b + l * (pick ? 0.25 : suv ? 0.27 : 0.3), e = a - 5.5;      // pb: donde empieza el parabrisas
      var F = une(['M', -a * 0.5, -b + 1.2, 'Q', 0, -b - 1.2, a * 0.5, -b + 1.2, 'C', a * 0.84, -b + 2.2, a * 0.95, -b + 9, a * 0.97, -b + 24, 'L', a, -b * 0.42, 'V', b * 0.45, 'L', a * 0.98, b - 22, 'C', a * 0.97, b - 6, a * 0.88, b, a * 0.62, b, 'H', -a * 0.62, 'C', -a * 0.88, b, -a * 0.97, b - 6, -a * 0.98, b - 22, 'L', -a, b * 0.45, 'V', -b * 0.42, 'L', -a * 0.97, -b + 24, 'C', -a * 0.95, -b + 9, -a * 0.84, -b + 2.2, -a * 0.5, -b + 1.2, 'Z']);
      var par = une(['M', -e, pb + 4, 'Q', 0, pb - 9, e, pb + 4, 'L', e - 5, pb + 22, 'Q', 0, pb + 14, 5 - e, pb + 22, 'Z']);
      var s = tr(F) + tr(par) + tr(une(['M', -e + 1.5, -b + 12, 'Q', -e + 3, pb - 14, -e + 5, pb - 4, 'M', e - 1.5, -b + 12, 'Q', e - 3, pb - 14, e - 5, pb - 4]), 0.4);
      s += tr(une(['M', -a * 0.93, -b + 14, 'Q', -a * 0.8, -b + 8, -a * 0.56, -b + 5.5, 'M', a * 0.93, -b + 14, 'Q', a * 0.8, -b + 8, a * 0.56, -b + 5.5]), 0.5);      // los faros
      s += junta([-1, 1], function (q) { return tr(une(['M', a * q, pb + 9, 'L', (a + 4.5) * q, pb + 7.6, 'L', (a + 4.5) * q, pb + 13.4, 'L', a * q, pb + 15]), 0.6); });      // los espejos
      if (pick) {
        var cab = pb + l * 0.3, y0 = cab + 6;
        s += tr(une(['M', 5 - e, pb + 22, 'L', 3 - e, cab - 11, 'Q', 0, cab - 14, e - 3, cab - 11, 'L', e - 5, pb + 22]), 0.5) + tr(une(['M', -e, cab - 3, 'Q', 0, cab - 7, e, cab - 3]), 0.5) + li(-a, cab + 1, a, cab + 1, 0.6) + re(5 - a, y0, w - 10, b - 7 - y0, 1.5) + veces(5, function (i) { var x = -a + 13 + i * (w - 26) / 4; return li(x, y0 + 3, x, b - 10, 0.35); }) + li(-a * 0.8, b - 3.6, a * 0.8, b - 3.6, 0.4);
      } else {
        var lu = suv ? b - 13 : b - l * 0.17, k = suv ? 12 : 20;
        s += tr(une(['M', -e + 1, lu - 3, 'Q', 0, lu + 5, e - 1, lu - 3, 'L', e - 6, lu - k, 'Q', 0, lu - k + 5, 6 - e, lu - k, 'Z'])) + tr(une(['M', 5 - e, pb + 22, 'L', 6 - e, lu - k, 'M', e - 5, pb + 22, 'L', e - 6, lu - k]), 0.5);
        s += tr(une(['M', -e, pb + 9, 'Q', -a + 2.5, (pb + lu) / 2, -e + 1, lu - 7, 'M', e, pb + 9, 'Q', a - 2.5, (pb + lu) / 2, e - 1, lu - 7]), 0.4) + li(-e, (pb + lu) / 2 + 2, 6.4 - e, (pb + lu) / 2 + 2, 0.4) + li(e, (pb + lu) / 2 + 2, e - 6.4, (pb + lu) / 2 + 2, 0.4);
        if (suv) s += li(9 - e, pb + 30, 9 - e, lu - k - 6, 0.4) + li(e - 9, pb + 30, e - 9, lu - k - 6, 0.4); else s += tr(une(['M', -a * 0.86, b - 6, 'Q', 0, b - 2.5, a * 0.86, b - 6]), 0.4);
      }
      return { svg: s, fondo: F };
    }
    [['car_pickup', 'Pickup Truck 19 ft', 'Pickup Truck', 80, 232, 'pickup', 'camioneta troca trocka pickup truck'], ['car_suv', 'SUV 16 ft', 'SUV', 78, 190, 'suv', 'camioneta suv'], ['car_sedan', 'Sedan 16 ft', 'Sedan', 72, 190, 'sedan', 'sedan carro']].forEach(function (q) {
      var c = carro(q[3], q[4], q[5]); nuevo(q[0], q[1], q[2], 'siteplan', q[3] + 9, q[4], 'carro auto vehiculo garaje parqueo car ' + q[6], c.svg, { fondo: c.fondo, lw: 0.7 });
    });

    /* el parqueo accesible de la Florida: 12 ft de puesto y 5 de pasillo rayado, a la derecha (s = 1) o a la izquierda (−1). La silla no se voltea, y es una
       figura LLENA (la cabeza; la espalda, el brazo, la pierna y el pie; la rueda): con «Estilo de arquitecto» toda línea sale igual de fina, y de trazos gruesos se
       quedaba en rayitas */
    function accesible(s) {
      var x = function (v) { return v * s; }, silla = ci(-1.6, -30, 5, 0, PUNTO) + tr('M-3.7 -21.9L0.5 -22.1L0.9 -15.5H11.6V-11.3H1.15L1.6 -4.1H16L22.7 12.6L27.6 10.5L29.3 14.3L20.5 18.2L13.2 0.1H-2.4Z', 0, PUNTO) + tr('M-7.95 -13.1A19.2 19.2 0 1 0 16.1 11.4L12.7 10.2A15.6 15.6 0 1 1 -6.85 -9.7Z', 0, PUNTO);
      return tr(une(['M', x(-102), -120, 'V', 120, 'M', x(42), -120, 'V', 120, 'M', x(102), -120, 'V', 120])) + veces(9, function (i) { var y = -90 + i * 30, a = Math.min(120, y), b = Math.max(-120, y - 60); return li(x(42 + (y - a)), a, x(102 - (b - (y - 60))), b, 1); }) + re(x(-30) - 36, -116, 72, 6, 2, 0.8) + gi(x(-30) - 9, 42, 0, silla);
    }
    var ADA = 'parqueo estacionamiento discapacitado accesible silla de ruedas ada handicap accessible parking ', SUE = { bg: 'none', lw: 2 };
    nuevo('ada_der', "Accessible Parking 12×20 ft + 5 ft aisle (right)", 'ADA Parking Right', 'siteplan', 204, 240, ADA + 'pasillo a la derecha right', accesible(1), SUE);
    nuevo('ada_izq', "Accessible Parking 12×20 ft + 5 ft aisle (left)", 'ADA Parking Left', 'siteplan', 204, 240, ADA + 'pasillo a la izquierda left', accesible(-1), SUE);
    nuevo('park_stall', 'Parking Stall 108×216', 'Parking Stall', 'siteplan', 108, 216, 'puesto de parqueo estacionamiento 9x18 parking stall space', tr('M-54 -108V108M54 -108V108') + re(-36, -104, 72, 6, 2, 0.8), SUE);

    // la escala que cabe en una planta: tramos de 2, 2, 4 y 8 pies en dos bandas alternadas. La de 80 es la misma por cinco
    function escalaDe(k, N) {
      var P = [0, 24, 48, 96, 192], ne = [0, 1, 0, 1]; return veces(4, function (i) { var x = (P[i] - 96) * k, w = (P[i + 1] - P[i]) * k; return re(x, -10 * k, w, 3 * k, 0, 0, ne[i] ? LLENO : '') + re(x, -7 * k, w, 3 * k, 0, 0, ne[i] ? '' : LLENO); }) + junta([0, 1, 2, 3, 4], function (i) { return le((P[i] - 96) * k, 5.5 * k, 7 * k, String(N[i])); }) + le(0, 14.2 * k, 6 * k, 'SCALE IN FEET');
    }
    var ESG = 'escala grafica regla barra pies graphic scale bar feet ';
    nuevo('site_scale16', 'Graphic Scale 0–16 ft', "Escala 0–16'", 'siteplan', 197.8, 24.2, ESG + '16 planta', escalaDe(1, [0, 2, 4, 8, 16]), { bg: 'none', bx: 1, by: 2.1 });
    nuevo('site_scale80', 'Graphic Scale 0–80 ft', "Escala 0–80'", 'siteplan', 989.2, 121, ESG + '80 lote', escalaDe(5, [0, 10, 20, 40, 80]), { bg: 'none', bx: 4.9, by: 10.5, lw: 1.4 });


    /* ============================ LANDSCAPE ============================
       LAS MATAS. Cada una sale de su semilla (`azar` da siempre los mismos números), y su orilla se ajusta para que mida justo lo que dice. Todo lo que es
       de una clase va en UN trazo: la orilla, las ramas, las hojas. */
    function azar(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
    // puntos de un arco de círculo, para saber cuánto ocupa (el que cae hacia afuera, con el sentido en 1)
    function lobulo(a, b, r) { var dx = b[0] - a[0], dy = b[1] - a[1], c = Math.hypot(dx, dy) || 1e-9, h = Math.sqrt(Math.max(0, r * r - c * c / 4)), x = (a[0] + b[0]) / 2 - dy / c * h, y = (a[1] + b[1]) / 2 + dx / c * h, t = Math.atan2(a[1] - y, a[0] - x), d = Math.atan2(b[1] - y, b[0] - x) - t, o = []; if (d < 0) d += 2 * Math.PI; for (var i = 0; i <= 12; i++) o.push([x + r * Math.cos(t + d * i / 12), y + r * Math.sin(t + d * i / 12)]); return o; }
    /* la orilla de una copa: lóbulos hacia afuera entre los puntos P, llevada a w × h justos. Va en tandas de ocho lóbulos, para que en el DXF salgan
       redondos. `sombra`: los del lado de abajo a la derecha llevan otra raya por dentro, y la copa se ve redonda sin rellenarla */
    function orilla(P, w, h, sombra) {
      var b = [1e9, 1e9, -1e9, -1e9], n = P.length, R = P.map(function (p, i) { var q = P[(i + 1) % n], r = Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.56; lobulo(p, q, r).forEach(function (z) { b[0] = Math.min(b[0], z[0]); b[1] = Math.min(b[1], z[1]); b[2] = Math.max(b[2], z[0]); b[3] = Math.max(b[3], z[1]); }); return r; });
      var kx = w / (b[2] - b[0]), ky = h / (b[3] - b[1]), Q = P.map(function (p) { return [(p[0] - (b[0] + b[2]) / 2) * kx, (p[1] - (b[1] + b[3]) / 2) * ky]; }), s = '', z = '', junto = false;
      Q.forEach(function (p, i) {
        var q = Q[(i + 1) % n], a = Math.atan2(p[1] + q[1], p[0] + q[0]); s += (i % 8 ? '' : une(['M', p[0], p[1]])) + une(['A', R[i] * kx, R[i] * ky, 0, 0, 1, q[0], q[1]]);
        if (!sombra || a < -0.55 || a > 2.1) { junto = false; return; }
        var k = 1 - sombra; z += (junto ? '' : une(['M', p[0] * k, p[1] * k])) + une(['A', R[i] * kx * k, R[i] * ky * k, 0, 0, 1, q[0] * k, q[1] * k]); junto = true;
      });
      return [s, z];
    }
    function ruedo(r, n, q, hondo) { var P = []; for (var i = 0; i < n; i++) { var a = (i + (q() - 0.5) * 0.5) / n * 2 * Math.PI, d = r * (1 - hondo * q()); P.push([d * Math.cos(a), d * Math.sin(a)]); } return P; }
    // las ramas: del tronco salen n, un poco torcidas, y cada una se abre dos veces
    function ramas(r, n, q) {
      var s = '', X = function (d, a) { return [d * Math.cos(a), d * Math.sin(a)]; }; for (var i = 0; i < n; i++) { var a = (i + 0.25 + q() * 0.35) / n * 2 * Math.PI, m = r * (0.44 + q() * 0.1), g = 1.75 / n + 0.03, t = 0.07 + q() * 0.06;
        s += une(['M'].concat(X(r * 0.05, a + t * 1.4), 'L', X(m * 0.55, a + t), 'L', X(m, a), 'L', X(r * 0.68, a - g * 0.32), 'L', X(r * (0.84 + q() * 0.08), a - g * 0.42), 'M', X(m, a), 'L', X(r * 0.66, a + g * 0.4), 'L', X(r * (0.78 + q() * 0.08), a + g * 0.62), 'M', X(m * 0.55, a + t), 'L', X(r * 0.42, a + g * 0.95), 'L', X(r * (0.56 + q() * 0.06), a + g * 1.12))); } return s;
    }
    // las hojas sueltas: matitas de tres arquitos
    function follaje(r0, r1, n, q, t) {
      var s = ''; for (var i = 0; i < n; i++) { var a = (i + 0.2 + q() * 0.6) / n * 2 * Math.PI, d = r0 + (r1 - r0) * q(), x = d * Math.cos(a), y = d * Math.sin(a), b = a + Math.PI / 2, c = Math.cos(b) * t, e = Math.sin(b) * t;
        s += une(['M', x - 1.5 * c, y - 1.5 * e]) + veces(3, function (j) { return une(['A', t * 0.58, t * 0.58, 0, 0, 1, x + (j - 0.5) * c, y + (j - 0.5) * e]); }); } return s;
    }
    function tronco(r) { return ci(0, 0, r, 0, PUNTO); }
    function arbol(d, n, s, o) { var q = azar(s), r = d / 2, O = orilla(ruedo(r, n, q, 0.07), d, d, 0.05); return tr(O[0]) + tr(O[1], 0.45) + tr(ramas(r * 0.88, o.r, q), 0.45) + (o.h ? tr(follaje(r * 0.72, r * 0.8, o.h, q, o.t), 0.4) : '') + tronco(o.k); }
    otra('tree_lg', { bg: 'none', lw: 0.9, svg: arbol(120, 15, 5, { r: 6, k: 2.6 }) }); mide('tree_lg', 120, 120);
    otra('tree_md', { bg: 'none', lw: 0.8, svg: arbol(72, 11, 9, { r: 5, k: 1.8 }) }); mide('tree_md', 72, 72);
    var ARB = 'arbol mata arboleda sombra jardin tree canopy ';
    nuevo('tree_oak', 'Live Oak 30 ft canopy', 'Live Oak 30 ft', 'site', 360, 360, ARB + 'roble encino grande live oak', arbol(360, 27, 7, { r: 9, h: 11, t: 10, k: 8 }), { bg: 'none', lw: 1.1 });
    nuevo('tree_shade20', 'Shade Tree 20 ft canopy', 'Shade Tree 20 ft', 'site', 240, 240, ARB + 'de sombra mediano shade', arbol(240, 20, 13, { r: 7, h: 8, t: 8, k: 5 }), { bg: 'none', lw: 1 });
    otra('shrub', { bg: 'none', lw: 0.8, svg: (function () { var q = azar(3); return tr(orilla(ruedo(18, 9, q, 0.08), 36, 36)[0]) + tr('M-8 -3A4 4 0 0 1 -1 -6A4 4 0 0 1 5 -5M-3 5A4 4 0 0 1 4 3A3.5 3.5 0 0 1 9 4M-10 5A3 3 0 0 1 -6 3', 0.45); })() }); mide('shrub', 36, 36);
    // el de ramas a la vista: trece lóbulos suaves
    otra('tree_deciduous', { bg: 'none', lw: 0.8, svg: (function () { var q = azar(21), P = []; for (var i = 0; i < 13; i++) { var a = i / 13 * 2 * Math.PI; P.push([36 * Math.cos(a), 36 * Math.sin(a)]); } return tr(orilla(P, 72, 72)[0]) + tr(ramas(34, 8, q), 0.45) + tronco(1.8); })() }); mide('tree_deciduous', 72, 72);
    // el pino: 36 puntas cortas y sus agujas
    otra('tree_evergreen', { bg: 'none', lw: 0.8, svg: (function () { var s = '', z = ''; for (var i = 0; i < 72; i++) { var a = i * Math.PI / 36, r = i % 2 ? 32.4 : 38; s += une([i ? 'L' : 'M', r * Math.cos(a), r * Math.sin(a)]); } for (i = 0; i < 36; i++) { a = i * Math.PI / 18; r = [9, 24, 17][i % 3]; z += une(['M', r * Math.cos(a), r * Math.sin(a), 'L', 34.5 * Math.cos(a), 34.5 * Math.sin(a)]); } return tr(s + 'Z') + tr(z, 0.4) + tronco(2.2); })() }); mide('tree_evergreen', 76, 76);
    /* la palma de pluma: n hojas en forma de lanza, curvadas al mismo lado, cada una con su nervio y sus foliolos. Las de los cuatro lados llegan justo a la orilla */
    function palmera(d, n, s, ancho, pares, k) {
      var q = azar(s), R = d / 2, H = '', N = '', F = '', G = [], l0 = [], i; for (i = 0; i < n; i++) { G.push((i / n + (q() - 0.5) * 0.02) * 2 * Math.PI); l0.push(R * (0.92 + q() * 0.06)); }
      [0, 1, 2, 3].forEach(function (z) { var m = 0; G.forEach(function (g, j) { if (Math.cos(g - z * Math.PI / 2) > Math.cos(G[m] - z * Math.PI / 2)) m = j; }); l0[m] = R / Math.cos(G[m] - z * Math.PI / 2); });
      G.forEach(function (t, i) {
        var l = l0[i], c = R * 0.06, w = R * ancho, co = Math.cos(t), se = Math.sin(t), X = function (x, y) { return [x * co - y * se, x * se + y * co]; };
        var eje = function (u) { return [l * u, c * 4 * u * (1 - u)]; };      // el nervio: un arco que sale y vuelve a su línea
        var gordo = function (u) { return w * 4 * Math.max(0, (u - 0.08) / 0.92) * Math.max(0, 1 - u); };      // angosta en el tronco, para que no se monten
        var A = [], B = []; [0.08, 0.26, 0.42, 0.58, 0.74, 0.88, 1].forEach(function (u) { var p = eje(u), g = gordo(u); A.push(X(p[0], p[1] - g)); B.unshift(X(p[0], p[1] + g)); });
        H += suave(A) + suave(B, 1) + 'Z'; N += junta([0.03, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.86, 1], function (u, i) { var p = eje(u); return une([i ? 'L' : 'M'].concat(X(p[0], p[1]))); });
        for (var j = 1; j <= pares; j++) { var u = 0.14 + j / (pares + 1) * 0.8, p = eje(u), g = gordo(Math.min(1, u + 0.05)) * 0.86, v = g * 0.75; F += une(['M'].concat(X(p[0] + v, p[1] - g), 'L', X(p[0], p[1]), 'L', X(p[0] + v, p[1] + g))); }
      }); return tr(H) + tr(N, 0.5) + (pares ? tr(F, 0.35) : '') + tronco(k);
    }
    // una curva que pasa por los puntos
    function suave(P, sigue) { var s = une([sigue ? 'L' : 'M'].concat(P[0])); for (var i = 0; i + 1 < P.length; i++) { var a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c; s += une(['C'].concat([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]])); } return s; }
    nuevo('palm_royal', 'Royal / Queen Palm 20 ft', 'Royal Palm 20 ft', 'site', 240, 240, 'palma real reina coco palmera jardin royal queen palm', palmera(240, 12, 5, 0.112, 14, 4.4), { bg: 'none' });
    otra('palm', { bg: 'none', svg: palmera(96, 10, 8, 0.135, 0, 2.4) }); mide('palm', 96, 96);

    // el seto: una tira de lóbulos de 9" con sus hojitas; se pone uno tras otro
    nuevo('hedge8', 'Hedge 96×36 (8 ft)', 'Hedge 8 ft', 'site', 96, 36, 'seto cerca viva arbusto mata lindero hedge clusia podocarpus ligustrum', (function () {
      var q = azar(5), P = [], i, h = ''; for (i = 0; i < 10; i++) P.push([-42 + i * 9.33, -16 + q() * 1.8]); for (i = 0; i < 3; i++) P.push([46 - q() * 1.6, -9 + i * 9]); for (i = 0; i < 10; i++) P.push([42 - i * 9.33, 16 - q() * 1.8]); for (i = 0; i < 3; i++) P.push([-46 + q() * 1.6, 9 - i * 9]);
      for (i = 0; i < 14; i++) h += une(['M', -39.5 + i * 5.85, (i % 3 - 1) * 8.4 + 2.5 * q(), 'a', 2.9, 2.9, 0, 0, 1, 5, 0]); return tr(orilla(P, 96, 36)[0]) + tr(h, 0.45);
    })(), { bg: 'none', lw: 0.8 });

    // ---- la piscina, el spa y su equipo ----
    // las rayitas del agua: cuatro ondas cortas
    function agua(L, l) { return tr(junta(L, function (p) { return une(['M', p[0] - l / 2, p[1]]) + veces(4, function (i) { var x = p[0] - l / 2 + i * l / 4; return une(['Q', x + l / 8, p[1] + (i % 2 ? 2.4 : -2.4), x + l / 4, p[1]]); }); }), 0.4); }
    function fondoPis(x, y) { return re(x - 6, y - 6, 12, 12, 0, 0.5) + ci(x, y, 4, 0.4); }      // el main drain, con su tapa
    otra('pool', { svg: re(-144, -72, 288, 144, 10) + re(-132, -60, 264, 120, 4) + tr('M-132 -36H-120V36H-132M-132 -48H-108V48H-132', 0.5) + re(-10, -72, 20, 12, 0, 0.5) + ci(0, -66, 3.6, 0.4) + fondoPis(84, 0) + agua([[-40, -28], [28, 14], [-52, 30], [66, -36]], 40) }); mide('pool', 288, 144);
    nuevo('pool_shelf', 'Pool 14×28 ft with Sun Shelf', 'Pool + Sun Shelf', 'site', 336, 168, 'piscina alberca con repisa sun shelf tanning ledge baja escalon bubbler swimming pool',
      re(-168, -84, 336, 168, 10) + re(-156, -72, 312, 144, 4) + li(-84, -72, -84, 72, 0.6) + tr('M-84 -36H-72V36H-84M-84 -48H-60V48H-84', 0.5) + ci(-120, 14, 3, 0.5) + ci(-120, 14, 7, 0.4) + ci(-120, 14, 11, 0.4) + le(-120, -28, 9, 'SUN') + le(-120, -17, 9, 'SHELF') + re(44, -84, 20, 12, 0, 0.5) + ci(54, -78, 3.6, 0.4) + fondoPis(104, 0) + agua([[-6, -34], [56, 24], [-14, 40], [104, -42]], 42));
    function octavo(m) { var r = m / Math.cos(Math.PI / 8), s = ''; for (var i = 0; i < 8; i++) { var a = (i + 0.5) * Math.PI / 4; s += une([i ? 'L' : 'M', r * Math.cos(a), r * Math.sin(a)]); } return s + 'Z'; }
    function chorros(n, r, g) { return veces(n, function (i) { var a = (i + 0.5) * 2 * Math.PI / n; return ci(r * Math.cos(a), r * Math.sin(a), g, 0.5); }); }
    otra('spa', { bg: null, fondo: octavo(42), svg: tr(octavo(42)) + tr(octavo(35), 0.6) + tr(octavo(21), 0.5) + chorros(6, 28, 1.7) + ci(0, 0, 4, 0.5) + tr('M-10 -9Q-7.5 -11.4 -5 -9T0 -9T5 -9T10 -9M-10 10Q-7.5 7.6 -5 10T0 10T5 10T10 10', 0.4) }); mide('spa', 84, 84);
    nuevo('hot_tub', 'Hot Tub 84×84 (portable)', 'Hot Tub 84×84', 'site', 84, 84, 'jacuzzi spa portatil tina caliente hot tub jacuzzi', re(-42, -42, 84, 84, 8) + re(-36, -38, 72, 70, 7, 0.6) + re(-24, -27, 48, 48, 6, 0.6) + tr('M-36 -15H-24M-36 9H-24M36 -15H24M36 9H24M-12 -38V-27M12 -38V-27M-12 32V21M12 32V21', 0.4) + ci(-30, -3, 1.7, 0.5) + ci(30, -3, 1.7, 0.5) + ci(0, -32.5, 1.7, 0.5) + ci(0, 26.5, 1.7, 0.5) + ci(0, -3, 4, 0.5) + re(-16, 34.8, 32, 4.4, 1, 0.5) + junta([-9, -3, 3, 9], function (x) { return ci(x, 37, 0.8, 0.4); }), { equipo: 1 });
    // la losa del equipo: la bomba con su canasta, el filtro y la bomba de calor, con su tubo
    nuevo('pool_equipo', 'Pool Equipment Pad 96×40', 'Pool Equipment', 'site', 96, 40, 'equipo de piscina bomba filtro calentador losa pool equipment pump filter heater pad',
      re(-48, -20, 96, 40) + re(-45, -5, 11, 10, 2, 0.6) + ci(-39.5, 0, 3, 0.5) + re(-34, -4, 14, 8, 1.5, 0.6) + li(-30, -4, -30, 4, 0.5) + li(-26, -4, -26, 4, 0.5) + ci(-4, 0, 12, 0.7) + ci(-4, 0, 9, 0.5) + ci(-4, 0, 1.4, 0.5) + re(13, -17, 30, 34, 3, 0.7) + ci(28, 0, 12, 0.5) + ci(28, 0, 2, 0, PUNTO) + tr('M28 0V-12M28 0L38.4 6M28 0L17.6 6', 0.5) + li(-20, 0, -16, 0, 1.2) + li(8, 0, 13, 0, 1.2), { equipo: 1 });
    // la pérgola va en alto: discontinua, menos los postes. Con la letra en la viga de arriba, sin tapar nada
    nuevo('pergola_lamas', 'Louvered Pergola 156×120 (10×13 ft)', 'Louvered Pergola', 'site', 156, 120, 'pergola de lamas bioclimatica techo de patio motorizada louvered pergola louver roof',
      re(-78, -60, 156, 120, 0, 0, ' stroke-dasharray="7 5"') + re(-72, -54, 144, 108, 0, 0.5, RAYA) + veces(17, function (i) { return li(-64 + i * 8, -54, -64 + i * 8, 54, 0.35, RAYA); }) + junta([[-78, -60], [72, -60], [-78, 54], [72, 54]], function (q) { return re(q[0], q[1], 6, 6, 0, 0.5, LLENO); }) + le(0, -55.3, 4.8, 'LOUVER'), { bg: 'none' });

    /* ============================ LO QUE NO SE DIBUJA ============================ */
    // los que salen de la paleta: su dibujo nuevo mide otra cosa y está en otra clave, la que dice `ahora` (a esa pasa su estrella de Favoritos)
    var SITIO = { toilet: 'toilet_2p', fridge: 'fridge_fd', elev_counter: 'elev_counter15', elev_recep: 'elev_placa', elev_switch: 'elev_placa_sw', elev_undercab: 'elev_led24', elev_wall_oven: 'elev_oven2', site_lightpole: 'site_lightpole24', site_lightpole2: 'site_lightpole2_24' };
    Object.keys(SITIO).forEach(function (k) { S[k].viejo = 1; S[k].ahora = SITIO[k]; });
    // los que también se buscan en otra pestaña: el mismo símbolo y la misma clave, así que no se dibuja ni se cuenta otro
    [['plumbing', 'range_gas cooktop_gas36 wine_cooler ice_maker fridge_under bar_sink'], ['lighting', 'site_wallpack site_bollard'], ['siteplan', 'riser_gen riser_padmount riser_ev']].forEach(function (q) { q[1].split(' ').forEach(function (k) { if (S[k]) S[k].tambien = q[0]; }); });
    // las palabras en español (y las que faltaban en inglés) de los de siempre
    var AL = 'alzado elevacion de frente elevation ', NEV2 = 'bajo mostrador cocina exterior ', PST = 'poste electrico utility pole ';
    var DICE = {
      elev_base_door: AL + 'gabinete base bajo una puerta cocina', elev_base_drawers: AL + 'gabinete base gavetas gavetero cajones cocina', elev_sink_base: AL + 'gabinete de fregadero lavaplatos sink base cocina', elev_wall_cab: AL + 'gabinete de pared aereo alacena cocina', elev_wall_cab36: AL + 'gabinete de pared aereo alacena cocina',
      elev_tall_pantry: AL + 'despensa alacena gabinete alto pantry una puerta', elev_tall_pantry36: AL + 'despensa alacena gabinete alto pantry dos puertas', elev_oven_tower: AL + 'torre de horno gabinete alto microondas', elev_tall_utility: AL + 'gabinete alto de escobas limpieza lavanderia closet', elev_counter: AL + 'mostrador tope meson encimera',
      elev_fridge: AL + 'nevera refrigerador puertas francesas', elev_range: AL + 'estufa cocina horno hornillas', elev_dishwasher: AL + 'lavaplatos lavavajillas dishwasher', elev_wall_oven: AL + 'horno de pared microondas', elev_hood: AL + 'campana extractora de estufa cocina', elev_recep: AL + 'receptaculo tomacorriente enchufe placa', elev_switch: AL + 'switch interruptor apagador placa', elev_undercab: AL + 'tira luz led bajo gabinete',
      range_gas: 'estufa cocina de gas hornillas quemadores horno', cooktop_gas36: 'tope de gas estufa hornillas quemadores cocina', grill_bbq32: 'parrilla asador barbacoa bbq grill de gas empotrado cocina exterior', grill_bbq42: 'parrilla asador barbacoa bbq grill de gas empotrado cocina exterior', side_burner: 'hornilla quemador lateral de gas cocina exterior', kamado: 'parrilla kamado ahumador huevo carbon asador egg', pizza_oven: 'horno de pizza lena cocina exterior',
      wine_cooler: 'vinera nevera cava de vinos ' + NEV2, ice_maker: 'maquina de hielo hielera ' + NEV2, fridge_under: 'nevera refrigerador ' + NEV2, kegerator: 'dispensador de cerveza barril ' + NEV2, bar_sink: 'fregadero de barra bar cocina exterior', hood_outdoor: 'campana extractora de grill parrilla en alto', outdoor_tv: 'television televisor pantalla exterior patio terraza lanai',
      tree_lg: 'arbol mata sombra jardin', tree_md: 'arbol mata pequeno jardin small tree', shrub: 'arbusto mata planta jardin bush', palm: 'palma palmera areca jardin palm tree', tree_evergreen: 'pino cipres arbol pine tree evergreen', tree_deciduous: 'arbol ramas sin hojas deciduous tree', pool: 'piscina alberca swimming pool', spa: 'jacuzzi spa tina caliente octagonal', post8: 'columna poste porche terraza lanai post column',
      site_north: 'norte flecha rosa de los vientos north arrow compass', site_north_simple: 'norte flecha sencilla north arrow', site_scalebar: 'escala grafica regla barra pies graphic scale bar feet 40', site_bench: 'nivel de referencia elevacion banco de nivel bench mark spot elevation',
      site_pole: PST + 'existente fpl teco existing', site_pole_new: PST + 'nuevo new', site_pole_xfmr: PST + 'con transformador transformer', site_pole_luz: PST + 'con luz lampara de la calle alumbrado street light', site_guy: 'retenida tirante ancla cable tensor guy wire anchor', site_service_pt: 'punto de servicio acometida point of attachment service',
      site_handhole: 'registro caja de piso subterranea handhole pull box', site_pullbox: 'registro caja redonda subterranea pull box junction', site_trench: 'zanja excavacion subterraneo trench', site_lightpole: 'poste de luz lampara estacionamiento area light', site_lightpole2: 'poste de luz dos cabezas estacionamiento area light', site_bollard: 'bolardo bollard luz de jardin camino path', site_wallpack: 'luz de pared exterior reflector foco wall pack flood light',
      site_evped: 'cargador de carro electrico pedestal ev charger', site_ac: 'aire acondicionado condensador unidad de afuera losa ac condenser pad', site_lp: 'tanque de gas propano lp propane tank', site_lp_bur: 'tanque de gas propano enterrado subterraneo lp propane buried underground', site_well: 'pozo de agua bomba water well', site_septic: 'tanque septico fosa septica septic tank', site_drainfield: 'campo de drenaje infiltracion septico drain field leach',
      site_wmeter: 'medidor contador de agua water meter', site_backflow: 'valvula antirretorno contraflujo agua backflow preventer rpz', site_hydrant: 'hidrante boca de incendio bomberos fire hydrant', site_catchbasin: 'desague pluvial alcantarilla rejilla sumidero catch basin storm inlet', site_cleanout: 'registro de limpieza cloaca drenaje cleanout sewer',
      site_mailbox: 'buzon de correo mailbox', site_gate: 'motor operador de porton electrico gate operator opener', site_sign: 'rotulo letrero aviso anuncio sign monument'
    };
    Object.keys(DICE).forEach(function (k) { S[k].busca = DICE[k]; });
    // y otras palabras corrientes, que no estaban en ninguno
    [['banadera', 'tub tub_oval tub_oval60'], ['meseta', 'elev_counter15'], ['mesita', 'nightstand'], ['cajonera', 'dresser elev_drawer36 elev_base_drawers'], ['coche', 'car_pickup car_suv car_sedan'], ['farola', 'site_lightpole24 site_lightpole2_24 site_pole_luz'], ['boiler', 'wh_hp'],
      ['heladera', 'fridge_fd fridge_panel fridge_under elev_fridge'], ['freezer congelador', 'fridge_fd'], ['litera', 'bed_twin bed_twinxl'], ['cocotero', 'palm_royal palm'], ['silla alta', 'stool'], ['placa', 'cooktop_ind30 cooktop_ind36'], ['discapacitados minusvalido', 'ada_der ada_izq'],
      ['servicio', 'toilet_2p toilet_smart'], ['tocador', 'vanity24 vanity30 vanity36 vanity48 vanity60 vanity72 vanity_flot36 vanity_flot48 vanity_flot60 vanity_flot72'], ['plato', 'shower shower_4836 shower_6032 shower_6036 shower_7236'], ['dos puertas', 'fridge_fd'], ['termo', 'water_heater wh_hp'], ['gradas', 'stair_str stair_str_dn stair_str13 stair_u stair_u_der']].forEach(function (q) { q[1].split(' ').forEach(function (k) { S[k].busca += ' ' + q[0]; }); });
    // el nuevo, en el mismo sitio de la paleta donde estaba el viejo
    var TODO = Object.assign({}, S);
    Object.keys(TODO).forEach(function (k) { delete S[k]; }); Object.keys(TODO).forEach(function (k) { if (S[k]) return; S[k] = TODO[k]; if (SITIO[k]) S[SITIO[k]] = TODO[SITIO[k]]; });
  })();


  /* ===================================================================
   * LUTRON (Edgar, 08/30). En las casas de Florida que llevan control de
   * iluminación esto es lo que se especifica, y en el plano tiene que
   * distinguirse del switch normal: un KEYPAD manda escenas por radio, un
   * PICO no lleva cable ninguno —va pegado a la pared o en su pedestal— y
   * el REPETIDOR es el que necesita su tomacorriente. Si el inspector ve
   * una "S" donde va un Pico, cuenta un circuito que no existe.
   * =================================================================== */
  /* EN PLANTA SE DIBUJA COMO SWITCH, NO COMO EL APARATO (Edgar, 30/08:
     "créamelos no para planos verticales o 3D o frontales; créamelos como el
     símbolo de S, quizás con KP que signifique keypad, o con PICO"). Tenía
     razón: lo que yo había dibujado era el FRENTE del aparato —la carátula
     con sus botoncitos— y eso es una vista de elevación. En planta se ve el
     techo cortado a 4 pies: de un keypad no se ve la carátula, se ve dónde
     está. Por eso todo el oficio usa la "S" con su subíndice, y ahí es donde
     tienen que estar éstos para que se lean con los demás.
     El subíndice va en INGLÉS del oficio: KP4, PICO, LUT, FS. */
  // geometría de la "S" con subíndice: la misma separación de siempre
  // (S3, SDM, SWP), pero el conjunto CENTRADO en el punto que se marca. Sin
  // centrarlo, un subíndice largo como PICO-T se salía de la caja del
  // símbolo y en la paleta salía cortado.
  /* 03/09, Edgar: "las letras o números de los switches ponlos ARRIBA de la S,
     no abajo, y más pequeños… la idea es que no interfiera cuando quiera poner
     varios uno al lado del otro". El sufijo pasa de subíndice (y=8, tamaño
     7/6.5/6) a superíndice pegado a la esquina superior derecha de la S
     (y=-2.5, tamaño 5.5/5/4.5), y la caja del símbolo se ajusta al conjunto:
     un S3 mide ~13" de ancho en vez de 18. Lo usan los sw_* de arriba y los
     Lutron: función declarada, así que vale aunque se llame antes. */
  /* Segunda vuelta (Edgar): "arriba, no al lado; arriba es arriba". El sufijo
     va CENTRADO ENCIMA de la S, así el símbolo no es más ancho que la S sola
     y una fila de switches pegados ocupa lo mismo que una fila de S. */
  function geoSub(sub) {
    var n = String(sub).length;
    var tam = n <= 1 ? 5.5 : (n <= 2 ? 5 : 4.5);
    var wsub = n * tam * 0.62;
    return { xS: 0, xSub: 0.6, tam: tam, w: Math.max(11, Math.ceil(wsub) + 2) };   // 0.6: la S itálica carga a la derecha
  }
  function swSub(sub) {
    var g = geoSub(sub);
    return T(g.xS, 5, 14, 'S', { italic: true, bold: true }) +
      T(g.xSub, -6, g.tam, sub, { anchor: 'middle' });
  }
  function anchoSub(sub) { return geoSub(sub).w; }
  function swLutron(clave, nombre, corto, sub) {
    S[clave] = { name: nombre, short: corto, cat: 'lutron', layer: 'electrical',
      w: anchoSub(sub), h: 17, by: -3, svg: swSub(sub) };
  }

  swLutron('lut_kp2', 'Lutron Keypad 2 botones', 'Lutron KP2', 'KP2');
  swLutron('lut_kp4', 'Lutron Keypad 4 botones', 'Lutron KP4', 'KP4');
  swLutron('lut_kp5', 'Lutron Keypad 5 botones', 'Lutron KP5', 'KP5');
  swLutron('lut_kp6', 'Lutron Keypad 6 botones', 'Lutron KP6', 'KP6');
  // PICO: no lleva caja ni cable. Va con su propio subíndice para que nadie
  // le cuente un circuito — no es un switch, es un mando por radio.
  swLutron('lut_pico', 'Lutron Pico Remote (pared, inalámbrico)', 'Pico', 'PICO');
  swLutron('lut_pico_ped', 'Lutron Pico + pedestal (mesa)', 'Pico ped.', 'PICO-T');
  swLutron('lut_dim', 'Lutron Dimmer (Sunnata / Maestro)', 'Lutron Dim', 'LUT');
  swLutron('lut_fan', 'Lutron Fan Speed Control', 'Lutron Fan', 'FS');
  // (D24) este va en el TECHO, con pilas: sin caja y sin cable. Con la S se contaba una caja que no existe
  S.lut_occ = { name: 'Lutron Radio Powr Savr (ocupación, inalámbrico)', short: 'Lutron OCC', cat: 'lutron', layer: 'electrical', w: 15, h: 23, by: 2,
    svg: C(0, -2, 7) + T(0, 0.4, 6.5, 'OS', { bold: true }) + T(0, 11.6, 6, 'RF', { bold: true }) };

  /* Estos tres NO son switches: son EQUIPO. En planta el equipo se dibuja
     como una caja con su rótulo, igual que el panel o el subpanel. */
  S.lut_rep = { name: 'Lutron Main Repeater / Hub (necesita receptáculo)', short: 'Lutron RPT',
    cat: 'lutron', layer: 'electrical', w: 22, h: 16,
    svg: R(-10, -6, 20, 12) + T(0, 2.6, 6.5, 'RPT', { bold: true }) };

  S.lut_panel = { name: 'Lutron Power Panel / QS (casa grande)', short: 'Lutron Panel',
    cat: 'lutron', layer: 'electrical', w: 26, h: 20,
    svg: R(-12, -8, 24, 16) + L(-12, -2, 12, -2) +
      T(0, -3.6, 4.6, 'LUTRON', { bold: true }) + T(0, 5, 6, 'QS', { bold: true }) };

  // la shade SÍ se ve en planta: es el rodillo sobre la ventana
  S.lut_shade = { name: 'Lutron Shade (motorizada)', short: 'Lutron Shade',
    cat: 'lutron', layer: 'electrical', w: 38, h: 18, bx: 0, by: 3,
    svg: R(-18, -5, 36, 4, 0.8) +
      '<path d="M-18,-1 L-18,3 M18,-1 L18,3" fill="none" stroke-width="0.7"/>' +
      T(0, 10, 5.5, 'SHADE', { bold: true }) };

  /* ============ D24 · LO ELÉCTRICO QUE FALTABA (26/12/2026) ============
     Alarma, voz y datos, cámaras, cargador de carro, mini-split, manejadora, generador portátil, piscina, luces a su tamaño y los tres del one-line.
     Edgar pidió dibujo de plano de arquitecto. Las reglas (docs/propuesta-2026-12-26/simbolos.json):
       · los aparatos de medida convencional, con las figuras de siempre (círculo de 5.5, cuadro de 14) y la letra de 6 a 6.5;
       · los que tienen medida de verdad llevan `real: 1`: salen a su tamaño, y no al 50 % de «Símbolos»;
       · la espalda, la que va a la pared, arriba (−y);
       · el que cuenta lleva el nombre EXACTO del renglón del catálogo cuando lo hay: ese nombre no se cambia. A dónde van los demás: EST_NOMBRE y
         CODIGO_SYM_RE, en app.js.
     Lo que se retira de la paleta no se borra: `viejo: 1` lo esconde (y `ahora` dice cuál lo reemplaza), y las obras guardadas lo siguen dibujando y
     contando igual. */
  (function () {
    var B = { bold: true }, NEG = ' fill="#14161a"', PUN = ' fill="#14161a" stroke="none"', FIN = ' stroke-width="0.5"', RAY = ' stroke-dasharray="4 3"';
    function P(d, e) { return '<path d="' + d + '"' + (e || '') + '/>'; }
    function n2(v) { return +v.toFixed(2); }
    function rep(L0, fn) { return L0.map(fn).join(''); }
    // la letra debajo del receptáculo, y la de adentro de un cuadro de 14 o de un círculo de 7
    function deb(t, y) { return T(0, y || 17, 6.5, t, B); }
    function cuadro(t) { return R(-7, -7, 14, 14) + T(0, 2.4, 6.5, t, B); }
    function redondo(t, y, a) { return C(0, y, 7) + T(0, n2(y + a * 0.36), a, t, B); }
    function de240() { return C(0, 0, 5.5) + L(-3.2, -9, -3.2, 9) + L(0, -9.5, 0, 9.5) + L(3.2, -9, 3.2, 9); }
    // un dúplex chico, adentro de otra figura
    function dupChico(x, r, k, l) { return C(x, 0, r) + L(x - k, -l, x - k, l) + L(x + k, -l, x + k, l); }
    function flecha(x, y, s) { return '<polygon points="' + n2(x) + ',' + y + ' ' + n2(x - s * 3.4) + ',' + (y - 2.2) + ' ' + n2(x - s * 3.4) + ',' + (y + 2.2) + '"' + PUN + '/>'; }
    // e(clave, nombre, corto, pestaña, ancho, alto, dibujo, palabras para buscar, lo demás)
    function e(k, nombre, corto, cat, w, h, svg, busca, mas) {
      S[k] = Object.assign({ name: nombre, short: corto, cat: cat, layer: 'electrical', w: w, h: h, svg: svg, busca: busca }, mas || {});
    }
    var EL = 'electrical', LU = 'lighting';

    /* ---- tomas ---- */
    e('recep_range', '240V RANGE OUTLET (NEMA 14-50)', 'Range R-50', EL, 16, 29, de240() + deb('R-50'), 'estufa cocina electrica horno 14-50 50a 240v 220 toma receptaculo tomacorriente enchufe', { by: 4 });
    e('recep_dryer', '120/240V DRYER OUTLET (NEMA 14-30)', 'Dryer D-30', EL, 16, 29, de240() + deb('D-30'), 'secadora lavanderia 14-30 30a 240v 220 toma receptaculo tomacorriente enchufe', { by: 4 });
    e('recep_ev', 'EV CHARGER OUTLET (NEMA 14-50)', 'EV Outlet 50A', EL, 20, 29, de240() + deb('EV-50'), 'cargador carro electrico 14-50 50a garaje tesla 220 toma receptaculo tomacorriente enchufe', { by: 4 });
    e('ev_wall', 'EV Charger (hardwired)', 'EV Charger', EL, 16, 27, R(-7, -7, 14, 14, 2) + rayoEV(0, 0, 1.05) + L(0, -10, 0, -7) + deb('EV', 14.4), 'cargador carro electrico pared garaje 48a 60a fijo cableado tesla', { by: 3 });
    e('recep_gdo', 'Garage Door Opener Receptacle (ceiling)', 'Garage Opener', EL, 17, 29, duplexBase() + deb('GDO'), 'garaje puerta motor abridor techo receptaculo toma tomacorriente enchufe opener', { by: 4 });
    e('recep_popup', 'Pop-Up Countertop GFCI Receptacle', 'Pop-Up GFCI', EL, 19, 31, C(0, 0, 9) + dupChico(0, 5, 2.2, 7.6) + deb('POP', 19), 'isla mostrador cocina toma emergente escondida receptaculo tomacorriente enchufe', { by: 5.3 });
    e('recep_usbc', '20A USB-C PD DUPLEX (60W)', 'USB-C 60W', EL, 21, 29, duplexBase() + deb('USB-C'), 'usbc carga rapida pd toma telefono laptop receptaculo tomacorriente enchufe', { by: 4 });
    e('recep_hg', '20A HOSPITAL GRADE TR RECEPTACLE', 'Hospital Gr.', EL, 13, 29, duplexBase() + C(0, 0, 1.5, PUN) + deb('HG'), 'grado hospital medico consultorio clinica dentista receptaculo toma enchufe hg', { by: 4 });
    e('recep_hg_red', '20A HOSPITAL GRADE TR RECEPTACLE RED', 'Hosp. Gr. EM', EL, 23, 29, C(0, 0, 5.5, NEG) + L(-2.4, -9, -2.4, -5) + L(2.4, -9, 2.4, -5) + L(-2.4, 9, -2.4, 5) + L(2.4, 9, 2.4, 5) + deb('HG-EM'),
      'grado hospital rojo emergencia rama critica medico clinica receptaculo toma enchufe hg', { by: 4 });
    e('floor_multi', 'MULTI-SERVICE FLOOR BOX (Power+Data)', 'Floor Pwr+Data', EL, 19, 19, R(-9, -9, 18, 18) + L(0, -9, 0, 9, 0.6) + dupChico(-4.5, 3, 1.3, 6) + P('M4.5,-4 L8,3.5 L1,3.5 Z', NEG),
      'caja de piso corriente datos oficina conferencia losa enchufe');
    e('floor_poke', '1 GANG POKE-THRU FLOOR BOX', 'Poke-Thru', EL, 19, 31, C(0, 0, 9) + dupChico(0, 5, 2.2, 7.6) + L(-9, 0, -5, 0) + L(5, 0, 9, 0) + deb('PT', 19), 'caja de piso losa pasante oficina conferencia enchufe poke thru', { by: 5.3 });
    e('tv_box', 'Recessed TV Box (Power + Data)', 'TV Box', EL, 21, 22, R(-10, -6, 20, 12) + L(0, -6, 0, 6, 0.6) + dupChico(-5, 3, 1.3, 5) + P('M5,-3.8 L8.6,3.4 L1.4,3.4 Z', NEG) + deb('TV', 13.4), 'television televisor caja empotrada pared corriente data enchufe hdmi', { by: 4.2 });
    e('sign_jbox', 'Sign Outlet (20A, exterior sign)', 'Sign Outlet', EL, 17, 26, redondo('J', 0, 7) + deb('SIGN', 16), 'letrero rotulo anuncio tienda local exterior 600.5 caja', { by: 5 });

    /* ---- switches: la S de siempre con lo suyo encima ---- */
    function sw(k, nombre, corto, sub, busca) { e(k, nombre, corto, EL, anchoSub(sub), 17, swSub(sub), busca + ' suiche', { by: -3 }); }
    sw('sw_occ', 'PIR OCCUPANCY SENSOR', 'Switch OS', 'OS', 'sensor ocupacion pared interruptor apagador movimiento motion bano oficina sm');
    e('sw_010', '0-10V DIMMER / OCCUPANCY SENSOR WALL SWITCH', 'Dimmer 0-10V', EL, 21, 17, T(0, 5, 14, 'S', { italic: true, bold: true }) + T(0.6, -6, 5.5, 'OS-010'), 'atenuador regulador dimer sensor ocupacion oficina comercial interruptor suiche 010', { by: -3 });
    sw('sw_vac', 'VACANCY SENSOR (WALL SWITCH)', 'Switch VS', 'VS', 'sensor vacante ausencia pared interruptor apagador bano');
    sw('sw_timer', '20A TIMER SWITCH (10 MIN)', 'Switch Timer', 'T', 'temporizador tiempo bano extractor interruptor apagador');
    sw('sw_wifi', 'SMART WI-FI SWITCH (Single-Pole)', 'Switch Wi-Fi', 'WF', 'inteligente wifi interruptor apagador casa');

    /* ---- equipo en planta, a su tamaño ---- */
    e('ahu', 'Air Handler 21×22 (AHU)', 'Air Handler', EL, 21, 22, R(-10.5, -11, 21, 22) + R(-8.5, -9, 17, 10, 0, FIN) + L(-8.5, -9, 8.5, 1, 0.4) + L(8.5, -9, -8.5, 1, 0.4) + T(0, 8.2, 6, 'AHU', B),
      'manejadora aire acondicionado evaporadora closet heat strip fan coil', { real: 1 });
    e('ms_cond', 'Mini-Split Condenser 36×14', 'Mini-Split Cond.', EL, 36, 14, R(-18, -7, 36, 14, 1.5) + L(-18, 4, 18, 4, 0.5) + rep([-15, -12, -9, -6, -3, 0, 3, 6, 9, 12, 15], function (x) { return L(x, 4, x, 7, 0.4); }) + L(10, -7, 10, 4, 0.5) + T(-4, 0.6, 6, 'MS', B),
      'minisplit condensador aire acondicionado inverter afuera ductless', { real: 1 });
    // el cabezal va en alto y no tapa lo de abajo; no cuenta: lo pone el del aire
    e('ms_head', 'Mini-Split Wall Unit 32×9', 'Mini-Split Wall', EL, 32, 9, P('M-16,-4.5 H16 V1.5 Q16,4.5 13,4.5 H-13 Q-16,4.5 -16,1.5 Z') + L(-14, 2.4, 14, 2.4, 0.5) + T(0, 0.6, 4.6, 'MS', B),
      'minisplit cabezal evaporador pared aire acondicionado ductless', { layer: 'furniture', bg: 'none' });
    function rtu(k, w, h, r, nombre, corto, busca) {
      var a = w / 2, b = h / 2, x0 = n2(a - r - 2), bw = n2(w * 0.2), bh = n2(h * 0.28), bx = n2(5 - a), as = [0.4, 1.97, 3.54, 5.11];
      e(k, nombre, corto, EL, w, h, R(-a, -b, w, h) + L(n2(a - 2 * r - 4), -b, n2(a - 2 * r - 4), b, 0.5) + C(x0, 0, r, FIN) + C(x0, 0, 1.8, PUN) +
        rep(as, function (t) { return L(n2(x0 + 1.8 * Math.cos(t)), n2(1.8 * Math.sin(t)), n2(x0 + r * Math.cos(t)), n2(r * Math.sin(t)), 0.5); }) +
        R(bx, n2(-bh - b * 0.17), bw, bh, 0, FIN) + L(bx, n2(-bh - b * 0.17), n2(bx + bw), n2(-b * 0.17), 0.4) + L(n2(bx + bw), n2(-bh - b * 0.17), bx, n2(-b * 0.17), 0.4) +
        R(bx, n2(b * 0.17), bw, bh, 0, FIN) + L(bx, n2(b * 0.17), n2(bx + bw), n2(b * 0.17 + bh), 0.4) +
        T(n2((bx + bw + a - 2 * r - 4) / 2), 3.2, 9, 'RTU', B), busca, { real: 1 });
    }
    rtu('rtu', 74, 47, 10.5, 'Rooftop Unit 74×47 (RTU, 3–5 ton)', 'RTU 3-5 ton', 'unidad de techo aire acondicionado comercial paquete azotea');
    rtu('rtu88', 88, 60, 13, 'Rooftop Unit 88×60 (RTU, 7.5–10 ton)', 'RTU 7.5-10 ton', 'unidad de techo aire acondicionado comercial paquete azotea grande');
    e('twh', 'Tankless Water Heater (electric) 18×5', 'Tankless WH', EL, 18, 5, R(-9, -2.5, 18, 5, 0.6) + T(0, 1.5, 4.2, 'TWH', B), 'calentador de agua sin tanque instantaneo de paso electrico', { real: 1 });
    e('ir_heater', 'Electric Infrared Heater 39" 240V', 'Infrared Heater', EL, 39, 8, R(-19.5, -4, 39, 8) + rep([-1.6, 1.6], function (y) { return L(-16.5, y, -8, y, 0.6) + L(8, y, 16.5, y, 0.6); }) + T(0, 1.7, 4.6, 'HTR', B),
      'calentador patio infrarrojo 240 lanai terraza calefaccion', { real: 1 });
    e('gen_inlet', 'Generator Inlet Box 50A', 'Gen. Inlet 50A', EL, 15, 24, R(-7, -7, 14, 14) + C(0, 0, 5) + rep([[1.8, 1.8], [-1.8, 1.8], [-1.8, -1.8], [1.8, -1.8]], function (q) { return C(q[0], q[1], 0.8, PUN); }) + deb('GI', 14.4),
      'generador portatil entrada toma interlock huracan 50a', { by: 4.4 });
    /* ---- piscina ---- */
    e('pool_pump', 'Pool Pump Connection 240V GFCI', 'Pool Pump', EL, 21, 24, redondo('M', -2, 7) + deb('PUMP', 12.6), 'bomba piscina alberca motor circuito', { by: 2.3 });
    e('pool_hp', 'Pool Heat Pump Connection 240V', 'Pool Heat Pump', EL, 15, 24, redondo('M', -2, 7) + deb('HP', 12.6), 'bomba de calor piscina alberca calentador motor circuito', { by: 2.3 });
    e('pool_bond', 'Pool Equipotential Bonding Point (#8 CU)', 'Pool Bond', EL, 14, 22, C(0, -3, 6.5) + L(0, -7, 0, -3) + L(-3.8, -3, 3.8, -3) + L(-2.4, -1, 2.4, -1) + L(-1, 1, 1, 1) + deb('EB', 11), 'piscina alberca tierra equipotencial union 8 cobre spa', { by: 1.4 });
    e('spa_disc', 'Hot Tub / Spa Disconnect 50A GFCI', 'Spa Disc. 50A', EL, 15, 24, R(-7, -9, 14, 14) + T(0, 0.4, 6.5, 'DS', B) + deb('SPA', 12.8), 'jacuzzi desconectivo desconector desconectador 50a banera caliente', { by: 2.5 });

    /* ---- voz, datos, cámaras, acceso ---- */
    e('data2', 'DATA OUTLET (2 PORTS)', 'Data 2 ports', EL, 18, 16, P('M0,-8 L8,6.5 L-8,6.5 Z') + T(0, 4.6, 7, '2', B), 'red cat6 datos dos puertos rj45 internet cable', { by: -0.75 });
    e('data4', 'DATA OUTLET (4 PORTS)', 'Data 4 ports', EL, 18, 16, P('M0,-8 L8,6.5 L-8,6.5 Z') + T(0, 4.6, 7, '4', B), 'red cat6 datos cuatro puertos rj45 internet cable', { by: -0.75 });
    e('wap', 'WIRELESS ACCESS POINT (WAP)', 'WAP Wi-Fi', EL, 17, 17, C(0, 0, 8) + C(0, 4, 1.2, PUN) + P('M-2.6,1.37 A3.7,3.7 0 0 1 2.6,1.37 M-4.6,-0.59 A6.5,6.5 0 0 1 4.6,-0.59'), 'wifi red internet techo antena router punto de acceso inalambrico');
    e('video_bell', 'IP DOORBELL/INTERCOM', 'Video Doorbell', EL, 10, 17, R(-4.5, -8, 9, 16, 2) + C(0, -3.6, 2.2) + C(0, -3.6, 0.8, PUN) + C(0, 3.4, 2.4), 'timbre video camara puerta portero intercomunicador');
    e('cam_dome', 'DOME CAMERA', 'Dome Camera', EL, 17, 17, C(0, 0, 8) + P('M0,0 L-5.66,5.66 M0,0 L5.66,5.66', ' stroke-width="0.6"') + C(0, 0, 3.4, NEG), 'camara domo seguridad cctv ip vigilancia');
    e('cam_bullet', 'BULLET CAMERA', 'Bullet Camera', EL, 14, 20, L(0, -10, 0, -6) + R(-3.5, -6, 7, 9, 1) + P('M-3.5,3 L-6.5,9 L6.5,9 L3.5,3') + C(0, -1.5, 1.4, PUN), 'camara bala exterior seguridad cctv ip vigilancia', { by: -0.5 });
    e('acc_card', 'CARD READER', 'Card Reader', EL, 15, 15, cuadro('CR'), 'lector de tarjeta acceso control puerta');
    e('acc_strike', 'SINGLE ELECTRIC DOOR STRIKE', 'Door Strike', EL, 15, 15, cuadro('ES'), 'cerradura electrica acceso control puerta pestillo');
    e('spk', 'CEILING SPEAKER', 'Ceiling Speaker', EL, 17, 17, C(0, 0, 8) + P('M-4.6,-1.8 H-2 L2,-5 V5 L-2,1.8 H-4.6 Z') + P('M3.8,-2.4 A3.4,3.4 0 0 1 3.8,2.4', ' stroke-width="0.6"'), 'bocina altavoz techo musica sonido parlante corneta');
    e('lv_panel', 'Structured Media Enclosure (low voltage panel)', 'LV Panel', EL, 23, 19, R(-11, -3.5, 22, 7) + L(-11, 3.5, 11, -3.5, 0.6) + deb('LV', 13.4), 'gabinete de red bajo voltaje router internet', { by: 5.6 });
    e('time_clock', 'ASTRONOMICAL TIME CLOCK', 'Time Clock', EL, 15, 15, cuadro('TC'), 'reloj astronomico exterior letrero temporizador horario');

    /* ---- alarma de incendio. El cuadro separa los detectores del sistema (24 V) de los redondos de la casa (120 V) ---- */
    e('smoke_co', 'CO/SMOKE COMBO DETECTOR', 'Smoke/CO Combo', EL, 17, 17, C(0, 0, 8) + L(-7, 0.2, 7, 0.2, 0.5) + T(0, -1.2, 6, 'SD', B) + T(0, 5.7, 6, 'CO', B), 'humo monoxido detector alarma incendio casa 120v');
    e('fa_pull', 'MANUAL PULL STATION', 'Pull Station', EL, 15, 15, R(-7, -7, 14, 14) + L(-7, -3.6, 7, -3.6, 0.6) + T(0, 4.7, 7.5, 'F', B), 'estacion manual alarma incendio fire alarm fa');
    e('fa_hs', 'HORN/STROBE LIGHT W/BACKBOX', 'Horn/Strobe', EL, 18, 16, R(-8.5, -7.5, 17, 9.5) + T(0, -0.4, 6.5, 'F', B) + P('M-8.5,2 L-4,7.5 H4 L8.5,2') + L(-3.4, 3.4, 3.4, 6.2, 0.6) + L(-3.4, 6.2, 3.4, 3.4, 0.6), 'corneta bocina sirena luz alarma incendio fire alarm candela fa');
    e('fa_s', 'STROBE LIGHT W/BACKBOX', 'Strobe', EL, 16, 16, C(0, 0, 7.5) + P('M-5.3,-5.3 L-2.26,-2.26 M2.26,2.26 L5.3,5.3 M-5.3,5.3 L-2.26,2.26 M2.26,-2.26 L5.3,-5.3', ' stroke-width="0.6"') + C(0, 0, 3.2) + T(0, 1.8, 5, 'F', B), 'luz estroboscopica alarma incendio visual bano fire alarm fa');
    e('fa_smoke', 'SMOKE DETECTOR W/BASE', 'FA Smoke', EL, 17, 17, R(-8, -8, 16, 16) + C(0, 0, 6.4) + T(0, 2.6, 7.2, 'S', B), 'detector de humo sistema alarma incendio fire alarm comercial 24v fa');
    e('fa_heat', 'HEAT DETECTOR W/BASE', 'FA Heat', EL, 17, 17, R(-8, -8, 16, 16) + C(0, 0, 6.4) + T(0, 2.6, 7.2, 'H', B), 'detector de calor sistema alarma incendio fire alarm comercial 24v fa');
    e('fa_duct', 'DUCT SMOKE DETECTOR', 'Duct Detector', EL, 25, 17, R(-8, -8, 16, 16) + C(0, 0, 6.4) + T(0, 2.2, 6, 'SD', B) + P('M-12,-8 V8 M12,-8 V8 M-12,0 H-8 M8,0 H12', ' stroke-width="0.6"'), 'detector de humo ducto aire alarma incendio rtu ahu fa');
    e('fa_facp', 'FIRE ALARM CONTROL PANEL', 'FA Panel', EL, 27, 15, R(-13, -7, 26, 14) + T(0, 2.4, 6.8, 'FACP', B), 'facp alarma incendio central control tablero fa');

    /* ---- luces ---- */
    // la banda llena es la cara que se ve: va del lado del cuarto (+y), porque la espalda es la que se pega a la pared. El EXIT, en el centro de lo que ella deja
    function salida(k, nombre, corto, w, bx, y, bandas, lados, busca) {
      e(k, nombre, corto, LU, w, 12, R(-9, -5.5, 18, 11) + T(0, y, 6.4, 'EXIT', B) + bandas + rep(lados, function (s) { return L(s * 9, 0, s * 10.5, 0) + flecha(s * 13.6, 0, s); }), busca, { bx: bx });
    }
    var BA = R(-9, -5.5, 18, 1.9, 0, PUN), BB = R(-9, 3.6, 18, 1.9, 0, PUN);
    salida('exit_arrow', 'EXIT SIGN w/ ARROW (single face)', 'EXIT arrow R', 24, 2.2, 1.2, BB, [1], 'salida flecha derecha una cara letrero emergencia right');
    salida('exit_arrow_izq', 'EXIT SIGN w/ LEFT ARROW (single face)', 'EXIT arrow L', 24, -2.2, 1.2, BB, [-1], 'salida flecha izquierda una cara letrero emergencia left');
    salida('exit_2f', 'EXIT SIGN DOUBLE FACE (ceiling)', 'EXIT 2 faces', 28, 0, 2.3, BA + BB, [-1, 1], 'salida flecha dos caras techo letrero emergencia');
    // los de batería, con la mitad llena; la letra, en la parte blanca
    e('troffer24em', '24"X48" LED TROFFER w/ EM BATTERY', '2x4 EM', LU, 48, 24, R(-24, -12, 48, 24) + R(-24, -12, 24, 24, 0, PUN) + L(0, 0, 24, 0, 0.6) + T(12, -3.7, 6.5, 'EM', B), 'emergencia bateria em 2x4 oficina techo panel plafon', { real: 1 });
    e('troffer22em', '24"X24" LED TROFFER w/ EM BATTERY', '2x2 EM', LU, 24, 24, R(-12, -12, 24, 24) + P('M-12,-12 H12 L-12,12 Z', PUN) + T(5.2, 8.6, 6.5, 'EM', B), 'emergencia bateria em 2x2 oficina techo panel plafon', { real: 1 });
    e('em_remote', 'Emergency Light Remote Head WP (exterior)', 'EM Remote WP', LU, 17, 23, L(0, -10, 0, -5) + L(-4, -5, 4, -5) + C(-4, -1, 4) + C(4, -1, 4) + P('M-4,-5 A4,4 0 0 0 -4,3 Z M4,-5 A4,4 0 0 1 4,3 Z', PUN) + deb('EM', 11), 'cabeza remota emergencia exterior salida luz lampara wp em', { by: 1.2 });
    e('light_rec_sq', 'Square Recessed Light 4"', 'Rec Square', LU, 12, 12, R(-5.5, -5.5, 11, 11) + R(-2.8, -2.8, 5.6, 5.6), 'empotrada cuadrada downlight luz foco ojo de buey');
    e('led_slot48', 'LED LINEAR RECESSED (mud-in) 48"', 'Linear Slot 48"', LU, 48, 6, R(-24, -1.25, 48, 2.5) + L(-24, -2.6, 24, -2.6, 0.4) + L(-24, 2.6, 24, 2.6, 0.4), 'lineal empotrada drywall trimless linea de luz perfil', { real: 1 });
    e('magtrack48', 'Magnetic Track Light 48V (recessed) 48"', 'Mag Track 48"', LU, 48, 6, P('M-18,-1 H-24 V1 H-18 M-7,-1 H-0.6 M-7,1 H-0.6 M4.6,-1 H6.4 M4.6,1 H6.4 M11.6,-1 H13.4 M11.6,1 H13.4 M18.6,-1 H24 V1 H18.6') + R(-18, -2.6, 11, 5.2, 0, NEG) + C(2, 0, 2.6) + C(9, 0, 2.6) + C(16, 0, 2.6),
      'riel magnetico 48v bajo voltaje modulos', { real: 1 });
    // (el nombre no puede decir «hardwired»: por WIRE la app no la tomaba por una luz, y en «solo labor» cobraba su material)
    e('led_mirror', 'LED Mirror Light 30"', 'LED Mirror 30"', LU, 30, 15, R(-15, -6, 30, 2.2) + L(-15, -6, 15, -6, 1.6) + rep([-11, -5.5, 0, 5.5, 11], function (x) { return L(x, -2, x, 1, 0.6); }) + T(0, 7, 5.5, 'MIR', B), 'espejo luz bano tocador vanity', { by: 0.6, real: 1 });
    // el abanico, a su tamaño: tres aspas (desde `c` del medio); el de luz, con el centro más grande y su X. Los giros se resuelven aquí, no con transform:
    // con las aspas y el centro (de radio r) se hace su `fondo`, y en el plano se toca por su forma y no por su caja de 52×52. [el dibujo, el fondo]
    function abanico(c, r) {
      var A = [90, 210, 330].map(function (a) {
        var s = Math.sin(a * Math.PI / 180), k = Math.cos(a * Math.PI / 180), q = function (x, y) { return n2(x * k - y * s) + ',' + n2(x * s + y * k); };
        return 'M' + q(c, -1.8) + ' L' + q(20, -3.6) + ' C' + q(24, -4) + ' ' + q(26, -2.2) + ' ' + q(26, 0) + ' C' + q(26, 2.2) + ' ' + q(24, 4) + ' ' + q(20, 3.6) + ' L' + q(c, 1.8);
      });
      return [A.map(function (d) { return P(d); }).join('') + C(0, 0, r), A.join(' Z ') + ' Z M' + -r + ',0 A' + r + ',' + r + ' 0 0 1 ' + r + ',0 A' + r + ',' + r + ' 0 0 1 ' + -r + ',0 Z'];
    }
    var ab1 = abanico(4.7, 5), ab2 = abanico(6.8, 7);
    e('fan52', 'Ceiling Fan 52"', 'Fan 52"', LU, 52, 52, ab1[0], 'abanico ventilador de techo aspas cuarto', { real: 1, fondo: ab1[1] });
    e('fan52_luz', 'Ceiling Fan 52" w/ Light Kit', 'Fan 52"+Light', LU, 52, 52, ab2[0] + L(-4.95, -4.95, 4.95, 4.95) + L(-4.95, 4.95, 4.95, -4.95), 'abanico ventilador de techo con luz aspas cuarto', { real: 1, fondo: ab2[1] });
    e('pool_light', 'Underwater Pool Light (LV LED)', 'Pool Light', LU, 21, 15, P('M-8,-6 A8,8 0 0 0 8,-6') + L(-10, -6, 10, -6, 1.4) + C(0, -3, 1.6, PUN) + P('M-6,6 q2,-2.6 4,0 t4,0 t4,0', ' stroke-width="0.6"'), 'luz piscina alberca nicho sumergible spa agua', { by: 0.4 });
    e('lv_xfmr', 'Landscape Lighting Transformer 300W', '12V Transformer', LU, 19, 15, R(-9, -7, 18, 14) + T(0, 2.4, 6.5, '12V', B), 'transformador 12v bajo voltaje luces jardin');
    e('led_driver', 'LED TRANSFORMER (60W 24V driver)', 'LED Driver 24V', LU, 19, 15, R(-9, -7, 18, 14) + T(0, 2.4, 6.5, '24V', B), 'transformador fuente led 24v tira strip');
    e('ctl_pp', 'REMOTE POWER PACK', 'Power Pack', LU, 15, 15, cuadro('PP'), 'fuente rele sensor ocupacion control de luces');
    e('ctl_vac', 'CEILING VACANCY SENSOR', 'Vac. Sensor', LU, 16, 16, C(0, 0, 6.5) + T(0, 2.4, 6.5, 'VS', B), 'sensor vacante ausencia techo control de luces');

    /* ---- riser: cajones a su medida, como sus vecinos ---- */
    e('riser_interlock', 'Panel 200A w/ Generator Interlock (28.6"×14.4")', 'Panel Interlock', 'riser', 20, 39, loadCenter(28.6, 14.4, 'PANEL', '200A', { esp: 16, intlk: 1 }), 'interlock kit tablero breakers generador portatil enclavamiento manual huracan');
    e('riser_smart', 'Smart Panel 200A (40"×14½", oficio)', 'Smart Panel', 'riser', 20, 50, loadCenter(40, 14.5, 'SMART', '200A', { esp: 24, smart: 1 }), 'tablero breakers inteligente cargas wifi panel');
    // el transformador, con su cajón, como los de 480: el de antes eran las dos bobinas sueltas
    e('riser_xfmr75', 'Transformer 75kVA (30"×24" cabinet, oficio)', 'Transformer', 'riser', 30, 41, xfmrBox(30, 24, '75kVA'), 'transformador seco 75 kva');

    /* ---- one-line. `nodos`: los bornes, que es donde se pega el cable (sin él, el medio de cada lado de la caja) ---- */
    e('ol_meter', 'Utility Meter (one-line)', 'Meter M', 'oneline', 34, 42, C(0, 0, 13) + T(0, 4.7, 13, 'M', B) + L(0, -20, 0, -13) + L(0, 13, 0, 20), 'medidor contador unifilar', { nodos: [[0, -20], [0, 20]] });
    e('ol_ats', 'Automatic Transfer Switch (one-line)', 'ATS', 'oneline', 38, 46, R(-18, -16, 36, 32, 2, RAY) + L(-10, -22, -10, -7.6) + L(10, -22, 10, -7.6) + C(-10, -6, 1.6) + C(10, -6, 1.6) + C(0, 7, 1.8, PUN) + L(0, 7, -8.9, -4.7) + L(0, 7, 0, 22) +
      T(-14, -17.8, 5.5, 'N', B) + T(14, -17.8, 5.5, 'E', B) + T(10, 11.8, 6, 'ATS', B), 'transferencia automatica generador unifilar', { nodos: [[-10, -22], [10, -22], [0, 22]] });
    e('ol_gen', 'Generator (one-line)', 'Generator G', 'oneline', 30, 32, C(0, -3, 14) + T(0, 2.1, 14, 'G', B) + L(0, -20, 0, -17), 'generador respaldo unifilar planta', { by: -4.5, nodos: [[0, -20]] });

    /* ---- etiquetas ---- */
    nota('lbl_lum', 'Luminaire Type Tag', 'Light Type Tag', 27, 15, R(-13, -7, 26, 14, 7), [{ campo: 'tag', x: 0, y: 3.4, alto: 9.5, cabe: 20, bold: 1, ej: 'A' }]);
    S.lbl_lum.busca = 'tipo luminaria letra luz etiqueta fixture type schedule tabla de luces';
    e('ws_110', 'Working Space 30×36 (NEC 110.26)', 'Working Space', 'notas', 30, 36, R(-15, -18, 30, 36, 0, RAY) + rep([[-1, -1], [1, -1], [-1, 1], [1, 1]], function (q) { return L(15 * q[0], 18 * q[1], 7.5 * q[0], 9 * q[1], 0.35); }) +
      T(0, -3.6, 3.6, 'WORKING', B) + T(0, 1.2, 3.6, 'SPACE', B) + T(0, 6, 3.6, '30" × 36"'), 'espacio de trabajo libre frente panel tablero 110.26 clearance', { layer: 'furniture', bg: 'none', lw: 0.6, derecha: 1 });
    nota('lbl_emd', 'Label: EMERGENCY DISCONNECT, SERVICE DISCONNECT', 'Emerg. Disc. Label', 152, 36, R(-74, -16, 148, 32, 2) + T(0, -2, 9, 'EMERGENCY DISCONNECT,', B) + T(0, 10, 9, 'SERVICE DISCONNECT', B));
    S.lbl_emd.busca = 'desconectivo desconexion de emergencia letrero etiqueta servicio 230.85 rotulo';

    /* ---- site plan ---- */
    e('site_temp', 'Temporary Power Pole 200A', 'Temp Power Pole', 'siteplan', 28, 22, R(-3, -3, 6, 6) + L(-3, -3, 3, 3, 0.6) + L(3, -3, -3, 3, 0.6) + R(3, -6, 10, 12) + C(8, 0, 3.4, FIN) + '<line x1="-3" y1="3" x2="-13" y2="13" stroke-width="0.6" stroke-dasharray="3 2"/>' + T(4, 14.5, 6.5, 'TEMP', B),
      'poste temporal servicio de obra provisional t-pole construccion', { bg: 'none', by: 4.3, derecha: 1 });

    /* ---- lo que se retira de la paleta. No se borra: las obras guardadas lo siguen usando ---- */
    var VIEJO = { sw_motion: 'sw_occ', fan_ceiling: 'fan52', fan_light: 'fan52_luz', riser_xfmr: 'riser_xfmr75' };
    Object.keys(VIEJO).forEach(function (k) { S[k].viejo = 1; S[k].ahora = VIEJO[k]; });

    /* ---- los que tienen medida y salían al 50 %: al ponerlos de ahora en adelante van a su tamaño (la pieza guarda real: 1). [ancho, fondo, centro x,
       centro y] de lo que dibujan, sin aire. Los que ya están puestos no llevan la marca y siguen como estaban. ---- */
    var RAS = { light_troffer22: [24, 24], light_troffer22s: [24, 24], light_troffer24: [48, 24], light_troffer24s: [48, 24], light_troffer14: [48, 12], light_troffer14s: [48, 12], light_vapor: [48, 12], light_strip: [48, 9], light_strip8: [96, 9],
      light_linear: [48, 6], light_track1: [12, 7.1, 0, 0.95], light_track4: [48, 7.1, 0, 0.95], light_track8: [96, 7.1, 0, 0.95], light_island: [72, 12], light_vanity: [24, 12, 0, -1], light_vanity4: [30, 12, 0, -1], light_picture: [20, 10, 0, -2],
      ac_unit: [26, 26], lut_shade: [36, 8, 0, -1] };
    Object.keys(RAS).forEach(function (k) { S[k].ras = RAS[k]; });

    /* ---- los que se dibujaron otra vez y les creció la caja: [ancho, alto] de antes, para que lo escrito en Propiedades salga en el mismo sitio en las
       obras guardadas. Con la caja nueva se iba lejos: 34" en Arc flash y 37" en Dos voltajes ---- */
    var ANTES = { recep_quad: [21, 20], recep_gfci: [14.5, 28.5], recep_wp: [13, 28.5], recep_usb: [13, 28.5], tv_outlet: [16, 24.5], data_outlet: [16, 24.5], riser_meter_320: [26, 23], ol_neutral_bar: [52, 26], ol_ground_bar: [52, 34],
      ol_motor_sub: [36, 50], ol_cpt: [48, 44], ol_xfmr_1p: [48, 44], lbl_arcflash: [104, 52], lbl_fault: [104, 42], lbl_two_volt: [104, 36], lut_occ: [11, 17] };
    Object.keys(ANTES).forEach(function (k) { S[k].cajaAntes = ANTES[k]; });

    /* ---- el mismo símbolo, también en otra pestaña: no se dibuja ni se cuenta otro ---- */
    var TAMBIEN = { range_gas: 'plumbing', cooktop_gas36: 'plumbing', wine_cooler: 'plumbing', ice_maker: 'plumbing', fridge_under: 'plumbing', bar_sink: 'plumbing', riser_gen: 'siteplan', riser_padmount: 'siteplan', riser_ev: 'siteplan', site_wallpack: LU, site_bollard: LU };
    Object.keys(TAMBIEN).forEach(function (k) { if (S[k]) S[k].tambien = TAMBIEN[k]; });

    /* ---- los de siempre, en español ---- */
    var TO = 'toma receptaculo tomacorriente enchufe ', IN = 'interruptor apagador suiche ', RE = 'luz empotrada techo foco ojo de buey ', CO = 'colgante luz techo ', PA = 'luz de pared aplique ', TR = 'plafon panel oficina luz techo ', RI = 'riel luz focos ', PN = 'tablero caja de breakers brekera ', DE = 'desconectivo desconector desconectador ',
      XF = 'transformador seco 480 ', TI = 'tierra varilla electrodo ', LUT = 'control de luces lutron botonera ', BR = 'disyuntor cortacircuito unifilar ', ET = 'etiqueta letrero rotulo aviso ';
    var DICE = {
      recep_duplex: TO + 'doble 120v', recep_quad: TO + 'cuadruple doble cuatro 4', recep_gfci: TO + 'bano cocina humedad proteccion', recep_wp: TO + 'intemperie exterior afuera lluvia', recep_220: TO + '220 240', recep_floor: TO + 'piso', recep_usb: TO + 'cargador telefono', recep_half_sw: TO + 'conmutado medio lampara',
      recep_sw: TO + 'conmutado lampara', sw_single: IN + 'sencillo', sw_3way: IN + 'tres vias escalera s3', sw_4way: IN + 'cuatro vias s4', sw_dimmer: IN + 'atenuador regulador dimer', sw_double: IN + 'doble polo dos polos s2', sw_pilot: IN + 'luz piloto', sw_keyed: IN + 'llave', sw_wp2: IN + 'intemperie exterior', sw_motion: IN + 'sensor movimiento',
      chime: 'campana timbre', motor: 'motor bomba', subpanel: PN + 'subtablero', homerun: 'flecha circuito al panel regreso', fan_exhaust: 'extractor de bano ventilador', smoke: 'detector de humo alarma incendio', co_det: 'monoxido detector de gas alarma', panel: PN + 'electrico', jbox: 'caja de paso empalme registro', thermostat: 'termostato temperatura aire',
      tv_outlet: 'television televisor cable antena salida', data_outlet: 'red internet datos cat6 cable salida', doorbell: 'timbre boton puerta', disconnect: DE + 'seguridad cuchilla', ac_unit: 'condensador aire acondicionado afuera compresor',
      light_ceiling: 'luz de techo superficie lampara foco', light_recessed: RE, light_pendant: CO + 'lampara', light_sconce: PA, light_strip: 'tira led fluorescente regleta garaje', light_strip8: 'tira led fluorescente regleta garaje', fan_ceiling: 'abanico ventilador de techo', fan_light: 'abanico ventilador de techo con luz',
      light_recessed4: RE, light_downlight: RE, light_recessed_adj: RE + 'orientable ajustable', light_recessed_wp: RE + 'ducha mojado intemperie', light_wallwash: RE + 'bana pared', light_soffit: RE + 'alero soffit exterior', light_flush: 'luz de techo pegada plafon foco', light_closet: 'luz de closet armario bombillo foco', light_keyless: 'portalampara cadenita bombillo foco atico', light_puck: 'luz redonda chica bajo gabinete foco',
      light_pendant_mini: CO + 'mini', light_island: CO + 'isla cocina tres', light_linear: CO + 'lineal', light_chandelier: 'candelabro arana lampara comedor', light_chandelier_lg: 'candelabro arana lampara grande entrada', light_sconce_updown: PA + 'arriba abajo', light_vanity: PA + 'bano espejo tres', light_vanity4: PA + 'bano espejo cuatro',
      light_picture: PA + 'cuadro', light_coach: PA + 'farol exterior linterna', light_track1: RI + '1 pie', light_track4: RI + '4 pies', light_track8: RI + '8 pies', light_troffer22: TR, light_troffer22s: TR + 'superficie', light_troffer24: TR, light_troffer24s: TR + 'superficie', light_troffer14: TR, light_troffer14s: TR + 'superficie',
      light_vapor: 'luz sellada humedad intemperie garaje', light_highbay: 'luz campana industrial almacen nave', light_exit: 'salida letrero emergencia', light_emerg: 'luz lampara de emergencia bateria', light_exit_combo: 'salida letrero emergencia bateria', light_flood: 'reflector foco exterior dos cabezas', light_path: 'luz de jardin camino sendero', light_step: 'luz de escalon grada',
      light_uplight: 'luz de jardin arbol palma reflector', light_post: 'poste farol jardin', bath_fan_light: 'extractor de bano con luz ventilador', bath_fan_light_heat: 'extractor de bano con luz calentador ventilador', ctl_occ: 'sensor de ocupacion movimiento techo', ctl_daylight: 'sensor de luz natural dia', ctl_photocell: 'fotocelda exterior sensor de luz',
      riser_meter: 'medidor contador base metro', riser_meter_320: 'medidor contador base metro', riser_meter_main: 'medidor contador con breakers combinado', riser_meter_main40: 'medidor contador con breakers combinado', riser_ct: 'gabinete transformadores de corriente medicion', riser_wh: 'mufa acometida aerea bajante', riser_mast: 'mastil tubo rigido acometida',
      riser_panel_125: PN, riser_subpanel: PN + 'subtablero subpanel', riser_panel_100: PN, riser_panel: PN, riser_panel_200_30: PN, riser_panel_400: PN, riser_gutter: 'canaleta ducto cajon', riser_gutter_h: 'canaleta ducto cajon', riser_jbox: 'caja de paso empalme registro', riser_disc60: DE, riser_disc100: DE, riser_disc: DE, riser_disc400: DE, riser_disc600: DE,
      riser_ats: 'transferencia automatica generador', riser_ats400: 'transferencia automatica generador', riser_gen: 'generador planta electrica respaldo', riser_bat: 'bateria respaldo solar', riser_pv: 'inversor paneles solares', riser_xfmr: XF, riser_xfmr_30_480: XF, riser_xfmr_45_480: XF, riser_xfmr_75_480: XF, riser_xfmr_112_480: XF,
      riser_panel_480_100: PN, riser_panel_480_225: PN, riser_panel_480_400: PN, riser_panel_480_600: PN, riser_vfd_10: 'variador de frecuencia motor', riser_vfd_25: 'variador de frecuencia motor', riser_vfd_50: 'variador de frecuencia motor', riser_padmount: 'transformador de piso compania electrica', riser_ev: 'cargador carro electrico tesla', riser_pool: PN + 'piscina reloj',
      riser_spd: 'supresor de picos sobretension', riser_ground: TI, riser_ground_esc: TI, riser_gnd_sym: 'tierra signo',
      ol_xfmr_dy: 'transformador delta estrella compania unifilar', ol_brk_1p: BR + 'un polo', ol_brk_2p: BR + 'dos polos', ol_brk_3p: BR + 'tres polos', ol_brk_main: BR + 'principal', ol_brk_main3: BR + 'principal', ol_disc_nf: DE + 'sin fusible unifilar', ol_disc_f: DE + 'con fusible unifilar', ol_fuse: 'fusible fuse unifilar', ol_spd_ol: 'supresor de picos sobretension unifilar surge',
      ol_panelboard: PN + 'unifilar', ol_loadcenter: PN + 'unifilar', ol_neutral_bar: 'barra de neutro neutral bar', ol_ground_bar: 'barra de tierra ground bar', ol_contactor: 'contactor motor magnetico', ol_light_contactor: 'contactor alumbrado luces lighting', ol_overload: 'sobrecarga rele termico overload relay', ol_starter: 'arrancador de motor combinado', ol_motor: 'motor bomba unifilar',
      ol_motor_sub: 'motor bomba sumergible pozo well pump', ol_vmonitor: 'monitor de voltaje fases three phase monitor', ol_cpt: 'transformador de control', ol_xfmr_1p: 'transformador seco monofasico dry type transformer', ol_mbj: 'puente de union principal tierra neutro', ol_sbj: 'puente de union sistema tierra', ol_gec: 'conductor electrodo de tierra', ol_hoa: 'selector manual apagado automatico',
      ol_pb_start: 'boton de arranque pushbutton', ol_pb_stop: 'boton de paro parada pushbutton', ol_pilot: 'luz piloto pilot light indicadora', ol_press_sw: 'interruptor de presion pressure switch', ol_float_sw: 'interruptor de flotador boya float', ol_vfd: 'variador de frecuencia motor',
      lbl_tag: ET + 'equipo numero equipment tag', lbl_feeder: ET + 'alimentador', lbl_keynote: ET + 'nota numerada llamada', lbl_delta: ET + 'revision triangulo cambio', lbl_arcflash: ET + 'arco electrico peligro', lbl_fault: ET + 'corriente de falla cortocircuito', lbl_two_volt: ET + 'dos voltajes precaucion',
      lut_kp2: LUT + 'teclado dos botones', lut_kp4: LUT + 'teclado cuatro botones', lut_kp5: LUT + 'teclado cinco botones', lut_kp6: LUT + 'teclado seis botones', lut_pico: LUT + 'remoto inalambrico', lut_pico_ped: LUT + 'remoto mesa pedestal inalambrico', lut_dim: LUT + 'atenuador regulador dimer', lut_fan: LUT + 'abanico ventilador velocidad',
      lut_occ: LUT + 'sensor de ocupacion techo inalambrico', lut_rep: LUT + 'repetidor central', lut_panel: LUT + 'tablero', lut_shade: LUT + 'cortina persiana motorizada ventana'
    };
    Object.keys(DICE).forEach(function (k) { if (S[k] && !S[k].busca) S[k].busca = DICE[k].trim(); });
  })();

  /* ============ LOS QUE FALTABAN EN EL RISER, Y SUS GRUPOS (27/12/2026) ============
     Edgar: «no sé si te hacen falta más logos o mejorar los que tienes, modernizarlos». Las dos cosas: aquí van los que faltaban, con la misma mano, en
     pulgadas reales (medidas típicas, «typ.»: confírmalas con la hoja del fabricante) y sin precio.
     · El que él compra cuenta como los demás del riser: su renglón propio, SIN MAPEAR hasta que él le ponga precio.
     · `ajeno: 1`: lo pone otro (la compañía o el mecánico). Es dibujo: no entra en el takeoff ni en lo que cuenta Materiales; sale al final, en «No se
       cobra» (noSeCobra, en app.js). Los de PLANTA que ya había (A/C, RTU, AHU, motor…) siguen contando como siempre.
     · `nodos`: de dónde sale el tubo, en el borde del cajón. · `equipo`: ahí llega una corrida. · `tubo`: es parte del tubo, no una caja
     docs/RISER-PALETA.md · tools/prueba-riser-equipos.js */
  (function () {
    var B = { bold: true };
    // el fondo de uno que no es un cajón: sus pedazos, [x, y, ancho, alto] o [x, y, radio]. Todos giran para el mismo lado, y donde se pisan no queda hueco
    function tapa(L) { return L.map(function (q) { var a = 'a' + nR(q[2]) + ' ' + nR(q[2]) + ' 0 0 1 '; return q.length > 3 ? 'M' + nR(q[0]) + ' ' + nR(q[1]) + 'h' + nR(q[2]) + 'v' + nR(q[3]) + 'h' + nR(-q[2]) + 'z' : 'M' + nR(q[0] - q[2]) + ' ' + nR(q[1]) + a + nR(2 * q[2]) + ' 0' + a + nR(-2 * q[2]) + ' 0z'; }).join(''); }
    // los puntos del imán en el borde de un cajón de w × h, con su esquina en x, y: uno a cada lado, n arriba y n abajo
    function bordes(x, y, w, h, n) { var L = [[x, y + h / 2], [x + w, y + h / 2]], i, u; for (i = 0; i < n; i++) { u = +(x + w * (i + 0.5) / n).toFixed(2); L.push([u, y], [u, y + h]); } return L; }
    // q(clave, nombre, corto, grupos, [x0, y0, x1, y1] de lo que dibuja, dibujo, palabras para buscar, lo demás)
    function q(k, nombre, corto, sub, c, svg, busca, mas) {
      S[k] = Object.assign({ name: nombre, short: corto, cat: 'riser', layer: 'electrical', sub: 'todos ' + sub, w: +(c[2] - c[0] + 1).toFixed(2), h: +(c[3] - c[1] + 1).toFixed(2), bx: +((c[0] + c[2]) / 2).toFixed(2), by: +((c[1] + c[3]) / 2).toFixed(2), svg: svg, busca: busca }, mas || {});
    }
    // el cajón de w × h centrado, y una mano con el 0,0 en su esquina de arriba a la izquierda
    function caja(w, h, rx) { return R(-w / 2, -h / 2, w, h, rx); }
    function de(w, h) { return new Mano(-w / 2, -h / 2); }
    // el suelo: su raya y su rayado, salvo donde sale un tubo (`salta`)
    function suelo(p, x0, x1, y, paso) { p.l(x0, y, x1, y, 'm'); for (var x = x0 + paso * 0.4; x + 5 < x1; x += paso) [0, 1.6, 3.2].forEach(function (d) { p.l(x + d + 2, y, x + d, y + 2.2, 'f'); }); }
    var ME = 'medidores', PA = 'paneles', DS = 'desconectivos', GE = 'solar', TX = 'trafos', TU = 'tubo', EQ = 'equipos';

    /* ---- bancos de medidores: el main a la izquierda y los medidores en columnas, cada uno con su breaker ---- */
    function banco(n, w, h) {
      var fil = n > 4 ? 3 : n, col = Math.ceil(n / fil), M = 24, A = 15.5, P = 14.5, p = de(w, h), c, f, x, y;
      p.l(M, 0, M, h, 'g'); p.r(1.6, 1.6, M - 3.2, h - 3.2, 'm'); breaker(p, M / 2 - 4.4, Math.max(6, h * 0.2), 8.8, Math.min(16, h * 0.36), true); manilla(p, M - 3.4, h * 0.7, 4.4); bisagras(p, 1.6, 1.6, h - 3.2, 2);
      for (c = 0; c < col; c++) {
        x = M + c * A; if (c) p.l(x, 0, x, h, 'm');
        p.l(x, 2.5, x + A, 2.5, 'f'); p.l(x, h - 2.5, x + A, h - 2.5, 'f');
        for (f = 0; f < fil; f++) { y = 2.5 + f * P; if (f) p.l(x, y, x + A, y, 'f'); caratula(p, x + 5.4, y + P / 2 - 0.6, 4.4); breaker(p, x + 10.8, y + P / 2 - 2.8, 3.4, 4.6, true); }
      }
      return caja(w, h) + p.s() + T(nR(M / 2 - w / 2), nR(h / 2 - 4.4), 3.4, 'MAIN', B);
    }
    [[2, 39.5, 34, '39½"×34"', 'dos'], [3, 39.5, 48.5, '39½"×48½"', 'tres'], [4, 39.5, 63, '39½"×63"', 'cuatro'], [6, 55, 48.5, '55"×48½"', 'seis']].forEach(function (b) {
      q('riser_meter_bank' + b[0], 'Meter Bank, ' + b[0] + ' Meters w/ Main (' + b[3] + ', typ.)', 'Meter Bank ' + b[0], ME, [-b[1] / 2, -b[2] / 2, b[1] / 2, b[2] / 2], banco(b[0], b[1], b[2]),
        'banco de medidores contadores apartamentos ' + b[4] + ' modular duplex townhouse', { nodos: bordes(-b[1] / 2, -b[2] / 2, b[1], b[2], b[0] > 4 ? 3 : 2) });
    });

    /* ---- tableros: los breakers de lado, en dos columnas; lo que sobra, con su tapa ciega ---- */
    function feeders(p, x, y, w, h, L) {
      var g = 1.4, cw = (w - g) / 2, lado = [y, y], k, a;
      L.forEach(function (A) { k = lado[0] <= lado[1] ? 0 : 1; a = A >= 400 ? 9 : A >= 225 ? 6.6 : 4.8; if (lado[k] + a > y + h) return; breaker(p, x + k * (cw + g), lado[k] + 0.4, cw, a - 0.8, false); lado[k] += a; });
      for (k = 0; k < 2; k++) while (y + h - lado[k] > 3) { a = Math.min(y + h - lado[k], 6.6); p.r(x + k * (cw + g), lado[k] + 0.4, cw, a - 0.8, 'f'); lado[k] += a; }
    }
    q('riser_mdp', 'Main Distribution Panel, MDP (36"×74", typ.)', 'MDP', PA, [-18, -37, 18, 37], (function () {
      var p = de(36, 74); p.r(1.6, 7, 32.8, 65.4, 'm'); tornillos(p, 0, 0, 36, 74, 1, 0.4); breaker(p, 12.4, 9.6, 11.2, 17, true); p.l(1.6, 29.4, 34.4, 29.4, 'm'); feeders(p, 4.4, 31, 27.2, 39.6, [225, 225, 225, 225, 100, 100, 100, 100]);
      return caja(36, 74) + p.s() + T(0, -31.8, 4, 'MDP', B);
    })(), 'tablero principal de distribucion main distribution panelboard caja de breakers', { nodos: bordes(-18, -37, 36, 74, 3) });
    // la primera sección lleva la medición y el main; las demás, los alimentadores
    [1, 2, 3].forEach(function (n) {
      var W = 36, w = n * W, h = 90, p = de(w, h), s, x;
      for (s = 0; s < n; s++) {
        x = s * W; if (s) p.l(x, 0, x, h, 'g');
        p.l(x, 8.4, x + W, 8.4, 'm'); p.l(x, h - 4, x + W, h - 4, 'm'); tornillos(p, x, 8.4, W, h - 12.4, 1.2, 0.4);
        if (s) { rejilla(p, x + 7, 2, W - 14, 5, 1.7); p.r(x + 2.6, 10.8, W - 5.2, h - 17.2, 'f'); feeders(p, x + 4.6, 12.4, W - 9.2, h - 20.4, s === 1 ? [400, 400, 225, 225, 225, 225, 225, 225, 100, 100, 100, 100] : [225, 225, 225, 225, 225, 225, 100, 100, 100, 100, 100, 100, 100, 100]); continue; }
        p.r(4, 11, 9, 9, 'm'); p.r(5.4, 12.4, 6.2, 3.6, 'f'); [0, 1, 2].forEach(function (i) { p.c(6.3 + i * 2.2, 18, 0.55, i ? 'f' : 'n'); }); placa(p, 17, 12, 14, 3.4, 1); peligro(p, 24, 18.8, 3.8); p.l(0, 23, W, 23, 'm');
        if (n > 1) { breaker(p, 10, 28, 16, 26, true); p.l(0, 59, W, 59, 'm'); rejilla(p, 8, 65, W - 16, 14, 2.4); }
        else { breaker(p, 12, 25.2, 12, 16.6, true); p.l(0, 44, W, 44, 'm'); feeders(p, 4, 45.6, W - 8, 39, [225, 225, 225, 225, 100, 100, 100, 100]); }
      }
      p.r(-4, h, w + 8, 4, 'm');      // la losa
      q('riser_swbd' + n, 'Switchboard, ' + n + ' Section' + (n > 1 ? 's' : '') + ' (' + w + '"×90", typ.)', 'Switchboard ' + n + ' sec', PA, [-w / 2 - 4, -h / 2, w / 2 + 4, h / 2 + 4], caja(w, h) + p.s() + T(nR(18 - w / 2), -39.4, 3.6, 'SWITCHBOARD', B),
        'tablero de distribucion grande gabinete de piso secciones msb main switchboard breakers', { nodos: bordes(-w / 2, -h / 2, w, h, n * 2) });
    });
    q('riser_mcb', 'Main Breaker, Enclosed (10"×20", typ.)', 'Main CB (box)', PA + ' ' + DS, [-5, -10, 5, 10], (function () {
      var p = de(10, 20); hub(p, 5, 0, 2); p.r(0.8, 0.8, 8.4, 18.4, 'm', 0.3); breaker(p, 2.5, 3, 5, 9.4, true); placa(p, 2.4, 13.2, 5.2, 1.6, 0);
      return caja(10, 20) + p.s() + T(0, 8.1, 2.6, 'MAIN', B);
    })(), 'breaker principal en su caja enclosed circuit breaker disyuntor desconexion de servicio', { equipo: 1, by: -0.75, h: 22.5, nodos: bordes(-5, -10, 10, 20, 1) });
    q('riser_fpc', 'Fire Pump Controller (32"×66", typ.)', 'Fire Pump Control', PA, [-16, -33, 18.6, 33], (function () {
      var p = de(32, 66), i;
      [[2, 4.8], [27.2, 30]].forEach(function (a) { p.l(a[0], 56, a[0], 66, 'm'); p.l(a[1], 56, a[1], 66, 'm'); p.l(a[0] - 1.2, 66, a[1] + 1.2, 66, 'g'); });      // las patas
      p.r(32, 21, 1.6, 4.4, 'm'); p.r(32.7, 14.4, 0.8, 6.6, 'n'); p.r(32.3, 7.4, 1.8, 7.6, 'n', 0.6);                      // la palanca
      p.r(1.8, 1.8, 28.4, 52.4, 'm', 0.3); bisagras(p, 1.8, 1.8, 52.4, 3);
      p.r(5, 6, 12.4, 8, 'm', 0.4); p.l(6.8, 8.7, 15.4, 8.7); p.l(6.8, 11.3, 12.6, 11.3); p.c(23.4, 10, 3.8, 'm'); p.l(23.4, 10, 25.4, 7.8, 'm');      // la pantalla y la presión
      for (i = 0; i < 4; i++) p.c(7 + i * 5.6, 18.8, 0.9, i ? 'f' : 'n');
      p.c(9, 25.6, 2.1, 'm'); p.c(16, 25.6, 2.1, 'n'); placa(p, 20.8, 23.2, 7, 4.8, 2);                                        // arrancar y parar
      p.r(7.4, 32, 17.2, 9.6, 'f'); p.c(16, 36.8, 3.1, 'm'); p.r(15, 33.2, 2, 7.2, 'n', 0.6);                                   // el arranque de emergencia, a mano
      return caja(32, 56).replace('y="-28"', 'y="-33"') + p.s() + T(0, 16.6, 4, 'FIRE PUMP', B);
    })(), 'controlador bomba de incendio fuego contra incendios', { ajeno: 1, equipo: 1, nodos: bordes(-16, -33, 32, 56, 2) });      // lo pone el de los sprinklers (27/12): no se cobra

    /* ---- desconectivos y transferencia, solar y batería ---- */
    q('riser_bat_gw', 'Battery / Generator Transfer Equipment (20"×28", typ.)', 'Backup Gateway', DS + ' ' + GE, [-10, -14, 10, 14], (function () {
      var p = de(20, 28);
      p.r(1.2, 1.2, 17.6, 25.6, 'm', 1); p.r(6, 3.4, 8, 1.2, 'n', 0.6); p.c(10, 10.6, 3.4, 'm');                       // su luz, y la red
      p.l(10, 14, 10, 16.4, 'm'); p.l(5.4, 16.4, 14.6, 16.4, 'm'); p.l(5.4, 16.4, 5.4, 18, 'm'); p.l(14.6, 16.4, 14.6, 18, 'm');
      p.r(3, 18, 4.8, 3.2, 'm', 0.3); p.r(7.9, 18.9, 0.6, 1.4, 'n'); p.d(['M', 12, 21.4, 'L', 12, 19, 'L', 14.6, 17.1, 'L', 17.2, 19, 'L', 17.2, 21.4, 'z'], 'm');      // la batería y la casa
      return caja(20, 28, 1.6) + p.s() + rayoEV(0, -3.4, 0.5) + T(0, 11.4, 2.8, 'GATEWAY', B);
    })(), 'transferencia bateria generador respaldo gateway controlador de sistema casa solar isla', { equipo: 1, nodos: bordes(-10, -14, 20, 28, 1) });
    q('riser_pv_disc', 'Solar (PV) AC Disconnect (10"×20", typ.)', 'PV Disconnect', DS + ' ' + GE, [-5, -10, 6.2, 10], safetySwitch(20, 10, true), 'desconectivo solar desconector paneles solares pv inversor desconectador', { equipo: 1, nodos: bordes(-5, -10, 10, 20, 1) });
    q('riser_evems', 'EV Load Management Controller, EVEMS (10"×12", typ.)', 'EV Load Control', DS + ' ' + EQ, [-5, -6, 5, 6], (function () {
      var p = de(10, 12); p.r(1.3, 1.3, 7.4, 3.8, 'm', 0.4); p.l(2.2, 3.9, 4, 3.9, 'm'); p.l(4.4, 3.2, 6.2, 3.2, 'm'); p.l(6.6, 2.5, 7.8, 2.5, 'm'); p.c(2, 7, 0.45, 'n'); p.c(3.6, 7, 0.45, 'f');
      return caja(10, 12, 0.8) + p.s() + rayoEV(2.6, 1.2, 0.34) + T(0, 4.8, 2.3, 'EVEMS', B);
    })(), 'control de carga cargador de carro electrico manejo energia ev tesla balance', { equipo: 1, nodos: bordes(-5, -6, 10, 12, 1) });
    q('riser_gen_com', 'Standby Generator, Commercial w/ Enclosure (124"×84", typ.)', 'Generator (comm.)', GE, [-67, -56.4, 67, 48], (function () {
      var p = de(124, 84), i, x;
      p.r(-5, 84, 134, 6, 'm');
      p.d(['M', 90, 0, 'l', 0, -9, 'q', 0, -4, 4, -4, 'l', 3, 0, 'l', 0, 4.4, 'l', -1.6, 0, 'q', -1, 0, -1, 1, 'l', 0, 7.6], 'm'); p.l(98, -14.2, 98, -7.4, 'g');      // el escape
      p.l(0, 4.4, 124, 4.4, 'm'); p.l(0, 62, 124, 62, 'g'); p.l(27, 4.4, 27, 62, 'm'); p.l(99, 4.4, 99, 62, 'm');
      p.r(3.6, 9, 19.8, 47, 'm'); rejilla(p, 5.6, 10, 15.8, 45, 4, 'm'); p.r(102.6, 9, 17.8, 47, 'm'); aletas(p, 102.6, 9, 17.8, 47, 3);
      for (i = 0; i < 3; i++) {
        x = 28.6 + i * 23.4; p.r(x, 7.4, 22, 51.6, 'm'); bisagras(p, x, 7.4, 51.6, 2); manilla(p, x + 19, 34, 6);
        if (i) { rejilla(p, x + 4.5, 45, 13, 10, 3); continue; }
        p.r(x + 4, 13, 13, 11, 'm', 0.6); p.r(x + 6, 15, 6, 4, 'f'); [0, 1, 2].forEach(function (j) { p.c(x + 7 + j * 2.4, 21.6, 0.6, j ? 'f' : 'n'); }); p.c(x + 6, 30, 1.7, 'n');
      }
      p.r(12, 69, 12, 5, 'f'); p.c(112, 72, 3, 'f'); p.l(112, 72, 113.8, 70.2, 'f');
      return caja(124, 84) + p.s() + T(0, 34, 6.4, 'GENERATOR', B);
    })(), 'generador comercial planta electrica diesel emergencia cabina grande respaldo', { equipo: 1, nodos: [[-62, 32], [62, 32], [-22, 48], [22, 48]] });

    /* ---- la compañía ---- */
    q('riser_pad_1ph', 'Utility Pad-Mount Transformer, 1-Phase (34"×32", typ.)', 'Utility XFMR 1PH', TX, [-21, -16, 21, 22.4], (function () {
      var p = de(34, 32);
      p.r(-3, 32, 40, 4, 'm'); suelo(p, -4, 38, 36, 14);
      p.l(0, 7, 34, 7, 'm'); p.r(1.8, 9.2, 30.4, 21, 'f'); peligro(p, 9, 15.4, 6.6); placa(p, 16.4, 12.2, 13, 6, 3); p.r(15.2, 24.8, 3.6, 3.4, 'm'); p.c(17, 26.5, 0.75, 'n');
      return caja(34, 32, 1.6) + p.s() + T(-8.8, 12.3, 2.7, 'UTILITY', B);
    })(), 'transformador de piso de la compania electrica fpl casa monofasico pad mount', { ajeno: 1, equipo: 1, nodos: [[-9, 20], [9, 20]] });
    q('riser_pole_xfmr', 'Utility Pole w/ Transformer (30 ft pole, cut)', 'Utility Pole', ME + ' ' + TX, [-24, -56, 42, 56.4], (function () {
      var p = new Mano(0, -56), i;
      // el palo, cortado donde lo cruza la cruceta y donde se salta un pedazo
      p.d(['M', -4.2, 11, 'L', -4, 2, 'L', 4, 2, 'L', 4.2, 11], 'g'); p.d(['M', -4.3, 15.4, 'L', -4.8, 78, 'M', 4.3, 15.4, 'L', 4.8, 78, 'M', -4.8, 83.4, 'L', -5.2, 108, 'M', 4.8, 83.4, 'L', 5.2, 108], 'g');
      [78, 83.4].forEach(function (y) { p.d(['M', -7, y, 'c', 5, -3, 9, 3, 14, 0], 'f'); });
      suelo(p, -22, 24, 108, 16); p.r(-23.4, 11, 47, 4.4, 'm'); p.l(-15, 15.4, -4.4, 27, 'f'); p.l(15, 15.4, 4.4, 27, 'f');
      [-19.5, -10, 19.5].forEach(function (x) { p.l(x, 7.4, x, 11, 'm'); p.d(['M', x - 2.2, 7.4, 'L', x + 2.2, 7.4, 'L', x + 1.4, 5.2, 'L', x + 1.8, 3.4, 'L', x - 1.8, 3.4, 'L', x - 1.4, 5.2, 'z'], 'm'); });
      // el transformador colgado, su boquilla y la bajada
      p.r(4.5, 41, 3.5, 3, 'f'); p.r(4.6, 57, 3.4, 3, 'f'); p.r(8, 36, 17, 29, 'g', 1); p.r(7.4, 33.4, 18.2, 2.6, 'm', 0.6); p.r(11, 27, 1.8, 6.4, 'f'); p.r(10, 28.6, 3.8, 1, 'f'); p.r(10, 31, 3.8, 1, 'f'); p.d(['M', 11.9, 27, 'C', 11.9, 20, 19.5, 22, 19.5, 11], 'f');
      p.l(8, 60.6, 25, 60.6, 'f');
      for (i = 0; i < 3; i++) { p.c(12 + i * 4.5, 45, 0.8, 'f'); p.d(['M', 12 + i * 4.5, 45.8, 'C', 12 + i * 4.5, 54 - i * 2, 29, 54 - i * 2, 41.4, 67 - i * 2], 'm'); }
      p.d(['M', -2.6, 86, 'L', -2.7, 108], 'f');
      return p.s();
    })(), 'poste de la compania electrica fpl transformador colgado palo de luz acometida aerea', { ajeno: 1, equipo: 1, bg: 'none', nodos: [[41.4, 9], [0, 52]] });

    /* ---- tubo, cajas y tierra ---- */
    // la mufa, de perfil: la boca mira a la izquierda. Por el techo, con su bota, sus abrazaderas y la acometida amarrada a su aislador
    q('riser_wh_det', 'Weatherhead and Mast Through Roof, Detail (2" RMC)', 'Weatherhead det.', ME + ' ' + TU, [-31.4, -42, 13.4, 42], (function () {
      var p = new Mano(0, -42), a = 1.19, i, yr = 48, tr = function (y0, y1) { p.l(-a, y0, -a, y1, 'g'); p.l(a, y0, a, y1, 'g'); };
      tr(8.8, 20.4); tr(22.6, yr - 6.2); tr(yr + 3, 63.4); tr(65, 77.4); tr(79, 84);
      p.d(['M', -1.5, 8.8, 'L', -1.5, 7.4, 'L', -5, 4.6, 'L', -4.4, 2.9, 'C', -2.6, 0.2, 2.4, 0.3, 1.5, 5.2, 'L', 1.5, 8.8, 'z'], 'g'); p.l(-1.5, 7.4, 1.5, 7.4, 'f');
      p.r(-2, 20.4, 4, 2.2, 'm'); p.l(-2, 21.5, -3.4, 21.5, 'm'); p.c(-4.6, 21.5, 1.2, 'm'); p.l(-5.8, 21.1, -31, 13, 'm');      // el aislador y el mensajero
      for (i = 0; i < 2; i++) p.d(['M', -3.6 + i * 1.3, 5.9 + i * 1, 'C', -4.4, 13 + i * 2.4, -9 - i * 0.6, 19 + i * 1.6, -13 - i * 3, 17 - i * 1.4, 'L', -31, 11.2 - i * 1.7], 'm');
      p.d(['M', -31, yr + 12, 'L', -4.6, yr + 1.9, 'M', 4.6, yr - 1.6, 'L', 13, yr - 4.8], 'g'); p.d(['M', -31, yr + 15, 'L', -a, yr + 3.6, 'M', a, yr + 2.7, 'L', 13, yr - 1.8], 'f');      // el techo, en corte
      p.d(['M', -1.7, yr - 6.2, 'L', 1.7, yr - 6.2, 'L', 4.6, yr - 1.6, 'L', -4.6, yr + 1.9, 'z'], 'm');
      [64.2, 78.2].forEach(function (y) { p.r(-3.2, y - 0.8, 6.4, 1.6, 'm'); p.c(-2.3, y, 0.35, 'n'); p.c(2.3, y, 0.35, 'n'); });
      return p.s();
    })(), 'mufa mastil techo detalle acometida aerea bajante tubo rigido weather head', { tubo: 1, bg: 'none', nodos: [[0, 42], [-31, -29]] });
    // 2" RMC, como el mástil: el tubo mide 2.375 por fuera
    q('riser_codo90', '90° Elbow 2" RMC (9½" radius)', 'Elbow 90° RMC', TU, [-7.3, -7.3, 7.3, 7.3], (function () {
      var p = new Mano(-5.6, -5.6), a = 1.19, r = 9.5;      // el centro de la curva, abajo a la derecha del codo
      p.d(['M', -a, 12.4, 'L', -a, r, 'C', -a, 3.6, 3.6, -a, r, -a, 'L', 12.4, -a, 'M', a, 12.4, 'L', a, r, 'C', a, 4.9, 4.9, a, r, a, 'L', 12.4, a], 'g');
      p.r(-1.7, 10, 3.4, 1.7, 'm'); p.r(10, -1.7, 1.7, 3.4, 'm');
      return p.s().replace('<path d', '<path stroke-width="0.55" d');
    })(), 'codo noventa grados tubo rigido curva sweep conduit elbow', { tubo: 1, bg: 'none', nodos: [[-5.6, 6.8], [6.8, -5.6]] });
    q('riser_lb', 'LB Conduit Body 2"', 'LB', TU, [-5, -8.4, 2.6, 6.4], (function () {
      var p = new Mano(), a = 1.19;
      p.l(-a, -8.4, -a, -6.6, 'g'); p.l(a, -8.4, a, -6.6, 'g'); p.r(-1.8, -6.6, 3.6, 1.9, 'm');                               // el tubo de arriba y su boca
      p.d(['M', -1.9, -4.7, 'L', 2, -4.7, 'L', 2, 4.4, 'Q', 2, 6, 0.4, 6, 'L', -1.9, 6, 'z'], 'g'); p.r(2, -3.8, 0.6, 8, 'm');      // el cuerpo y su tapa, a un lado
      p.r(-3.4, 1.4, 1.5, 3.6, 'm'); p.l(-5, 3.2 - a, -3.4, 3.2 - a, 'g'); p.l(-5, 3.2 + a, -3.4, 3.2 + a, 'g');                 // la salida de atrás, a la pared
      return p.s() + T(0.05, 0.6, 2.4, 'LB', B);
    })(), 'ele be conduleta caja registro tubo rigido condulet conduit body', { fondo: tapa([[-1.19, -8.4, 2.38, 1.8], [-1.8, -6.6, 3.6, 1.9], [-1.9, -4.7, 3.9, 10.7], [2, -3.8, 0.6, 8], [-3.4, 1.4, 1.5, 3.6], [-5, 2.01, 1.6, 2.38]]), nodos: [[0, -8.4], [-5, 3.2]] });
    q('riser_strap', 'Conduit Strap 2", Two-Hole', 'Conduit Strap', TU, [-3.6, -1, 3.6, 1], (function () {
      var p = new Mano(); p.l(-1.45, -0.95, -1.45, 0.95, 'm'); p.l(1.45, -0.95, 1.45, 0.95, 'm'); p.c(-2.5, 0, 0.42, 'n'); p.c(2.5, 0, 0.42, 'n'); return R(-3.5, -0.95, 7, 1.9, 0.4) + p.s();
    })(), 'abrazadera grapa de tubo strap soporte pata', { tubo: 1, nodos: [[0, 0]] });
    q('riser_gnd_bar', 'Ground Bar 1/4"×4"×20"', 'Ground Bar', TU, [-10, -2, 10, 2], (function () {
      var p = de(20, 4), i, x; p.r(1, 0.9, 1.5, 2.2, 'm'); p.r(17.5, 0.9, 1.5, 2.2, 'm'); for (i = 0; i < 7; i++) { x = 4.3 + i * 1.9; p.c(x, 1.15, 0.42, 'n'); p.c(x, 2.85, 0.42, 'n'); } return caja(20, 4) + p.s();
    })(), 'barra de tierra cobre aterrizaje grounding busbar', { equipo: 1, nodos: bordes(-10, -2, 20, 4, 5) });
    q('riser_gnd_rod', 'Ground Rod 5/8"×10\'-0" (1), cut', 'Ground Rod (1)', TU, [-9, -15, 9, 15], (function () {
      var p = new Mano(0, -15); suelo(p, -9, 9, 6, 7); varilla(p, 0, 0.62, 8, 18, 0.6, 29.6, 1.6);
      p.r(-1.7, 10, 3.4, 2.6, 'm'); p.d(['M', -5, 0, 'L', -5, 8.4, 'Q', -5, 11.3, -2.4, 11.3, 'L', -1.7, 11.3], 'g');
      return p.s();
    })(), 'varilla de tierra electrodo una sola jabalina copperweld', { bg: 'none', nodos: [[-5, -15]] });

    /* ---- equipos que alimenta y no pone: el mecánico, el plomero ---- */
    var AJ = function (nodos, mas) { return Object.assign({ ajeno: 1, equipo: 1, nodos: nodos }, mas || {}); };
    q('riser_eq_cond', 'A/C Condensing Unit, front view (35"×36", by others)', 'Condenser (front)', EQ, [-20, -20.4, 20, 21], (function () {
      var p = de(35, 36);
      p.d(['M', 4, 0, 'Q', 17.5, -4.4, 31, 0], 'm'); p.d(['M', 10, 0, 'Q', 17.5, -2.4, 25, 0], 'f'); p.r(-2, 36, 39, 3, 'm');
      p.l(0, 3.4, 35, 3.4, 'm'); p.l(0, 33, 35, 33, 'm'); p.l(10.6, 3.4, 10.6, 33, 'm'); rejilla(p, 12, 4.4, 21.4, 27.6, 2.2); p.r(2, 16, 6.6, 5.6, 'f'); p.c(3.4, 27, 0.8, 'm'); p.c(7, 27, 1.1, 'm');
      return caja(35, 36, 0.6) + p.s() + T(-12.2, -5.6, 3.6, 'A/C', B);
    })(), 'condensador aire acondicionado compresor afuera de frente mecanico', AJ([[-17.5, 1], [17.5, 1], [0, -18]]));
    q('riser_eq_rtu', 'Rooftop Unit (RTU), front view (88"×48", by others)', 'RTU (front)', EQ, [-50, -29, 58, 38], (function () {
      var p = de(88, 48), i;
      p.l(-6, 62, 102, 62, 'g'); p.l(4, 48, 4, 62, 'm'); p.l(84, 48, 84, 62, 'm'); p.l(4, 51, 84, 51, 'f');                          // el techo y su base
      for (i = 0; i < 2; i++) { p.r(23 + i * 18, -2.4, 18, 2.4, 'm'); p.d(['M', 24.6 + i * 18, -2.4, 'Q', 32 + i * 18, -6.6, 39.4 + i * 18, -2.4], 'f'); }
      p.d(['M', 88, 8, 'L', 101, 20, 'L', 101, 25, 'L', 88, 25], 'g'); p.l(88, 22, 101, 22, 'f');                                   // la toma de aire
      p.l(0, 45.6, 88, 45.6, 'm'); p.l(22, 0, 22, 45.6, 'm'); p.l(61, 0, 61, 45.6, 'm');
      p.r(3, 4, 16, 38, 'm'); manilla(p, 15.8, 20, 5); placa(p, 5, 7.6, 8, 5, 2); peligro(p, 10.6, 31, 6); p.r(24.6, 4, 34, 38, 'm'); aletas(p, 24.6, 4, 34, 38, 2.8); p.r(64, 4, 21, 38, 'm'); manilla(p, 81.6, 20, 5); rejilla(p, 68, 30, 13, 9, 2.4);
      return caja(88, 48) + p.s() + T(29, -8.6, 6, 'RTU', B);
    })(), 'unidad de techo aire acondicionado paquete rooftop de frente mecanico', AJ([[-44, 12], [-32, -24], [-20, 38], [20, 38]]));
    q('riser_eq_chiller', 'Air-Cooled Chiller, front view (144"×92", by others)', 'Chiller', EQ, [-77, -48.4, 77, 51], (function () {
      var p = de(144, 92), i, x;
      p.r(-4, 92, 152, 5, 'm');
      for (i = 0; i < 4; i++) { x = 25 + i * 29.8; p.r(x, 3, 27, 7, 'm'); p.d(['M', x + 3, 3, 'Q', x + 13.5, -5, x + 24, 3], 'f'); }
      p.d(['M', 22, 10, 'L', 144, 10, 'L', 144, 56, 'L', 22, 56, 'M', 0, 87, 'L', 0, 10, 'L', 22, 10, 'L', 22, 87], 'g');
      for (i = 0; i < 4; i++) { x = 23.8 + i * 30.1; p.r(x, 12, 28.3, 42, 'm'); aletas(p, x, 12, 28.3, 42, 3.6); }
      p.l(26, 56, 26, 87, 'm'); p.l(140, 56, 140, 87, 'm'); p.l(144, 56, 144, 87, 'm');
      for (i = 0; i < 2; i++) p.r(48 + i * 46, 59, 22, 9, 'm', 4); p.r(32, 71, 102, 12.4, 'm', 3); p.l(39, 71, 39, 83.4, 'f'); p.l(127, 71, 127, 83.4, 'f');      // compresores y evaporador
      p.r(2, 13, 18, 34, 'm'); p.r(2, 49, 18, 35, 'm'); p.r(5.6, 18, 10.8, 7.4, 'm', 0.4); manilla(p, 16.6, 34, 6); manilla(p, 16.6, 66, 6); peligro(p, 9, 58, 6.4);
      p.r(-1, 87, 146, 5, 'g');
      return p.s() + T(11, 33.6, 7, 'CHILLER', B);
    })(), 'enfriador de agua aire acondicionado grande chiller mecanico', AJ([[-72, 20], [-61, 51]], { fondo: tapa([[-72, -36, 144, 77], [-73, 41, 146, 5], [-76, 46, 152, 5]].concat([0, 1, 2, 3].map(function (i) { return [-47 + i * 29.8, -43, 27, 7]; }))) }));
    q('riser_eq_ahu', 'Air Handler (AHU), front view (24"×58", by others)', 'AHU (front)', EQ, [-12, -36, 19, 35], (function () {
      var p = de(24, 58);
      p.l(3.4, 0, 3.4, -6, 'm'); p.l(20.6, 0, 20.6, -6, 'm'); p.d(['M', 1.8, -6, 'c', 6, -2.4, 14.4, 2.4, 20.4, 0], 'f'); p.r(1, 58, 22, 6, 'm'); rejilla(p, 3.4, 58.8, 17.2, 4.4, 1.5);      // el ducto y la base
      p.l(24, 39.2, 31, 39.2, 'm'); p.l(24, 40.8, 31, 40.8, 'm'); p.l(24, 44, 31, 44, 'm'); p.d(['M', 24, 50, 'l', 3, 0, 'l', 0, 4.4, 'l', 3.8, 0], 'm');      // el refrigerante y el drenaje
      p.l(0, 27, 24, 27, 'm'); p.l(0, 51, 24, 51, 'm'); p.c(12, 16, 7.4, 'f'); p.c(12, 16, 2, 'f'); p.r(17, 2, 5, 3.4, 'f'); p.r(18.8, 2.9, 1.6, 1.5, 'n'); p.r(3, 52.8, 18, 3.4, 'f');
      p.d(['M', 4, 48.6, 'L', 12, 38.6, 'L', 20, 48.6], 'f'); tornillos(p, 0, 0, 24, 27, 1.1); tornillos(p, 0, 27, 24, 24, 1.1);
      return caja(24, 58) + p.s() + T(0, 6, 4.4, 'AHU', B);
    })(), 'manejadora de aire air handler evaporador de frente mecanico', AJ([[-12, -23], [12, -23]]));
    q('riser_eq_heater', 'Electric Water Heater, front view (20"×58", by others)', 'Water Heater (fr.)', EQ, [-12, -37, 14, 30.4], (function () {
      var p = de(20, 58);
      [5, 13.6].forEach(function (x) { p.r(x, -8, 1.4, 8, 'm'); p.r(x - 0.4, -4, 2.2, 1.6, 'f'); });      // la fría y la caliente
      p.r(20, 6.2, 2, 2.8, 'f'); p.d(['M', 22, 7.6, 'l', 1.4, 0, 'l', 0, 46], 'm'); p.d(['M', -2, 56.6, 'L', -1.4, 59.2, 'L', 21.4, 59.2, 'L', 22, 56.6], 'm');      // la válvula con su tubo, y la bandeja
      p.l(0, 3.4, 20, 3.4, 'f'); p.l(0, 54, 20, 54, 'f'); p.r(7.4, 9, 5.2, 8, 'm', 0.5); p.r(7.4, 36, 5.2, 8, 'm', 0.5); placa(p, 5.4, 46.4, 9.2, 5, 2); p.r(9.1, 19.4, 1.8, 1.8, 'n');
      return caja(20, 58, 2.6) + p.s() + T(0, 1.6, 5, 'W/H', B);
    })(), 'calentador de agua boiler tanque electrico de frente plomero', AJ([[0, -29], [-10, -14]]));
    // el motor de perfil, con el eje a la izquierda: (x, y) es el centro del eje en su cara
    function motor(p, x, y, L, D) {
      var r = D / 2, a = x + L * 0.1, w = L * 0.68, z = a + w;
      p.r(x - 4.4, y - 0.9, 4.4, 1.8, 'm'); p.d(['M', a, y - r, 'L', x, y - r * 0.8, 'L', x, y + r * 0.8, 'L', a, y + r], 'm'); p.r(a, y - r, w, D, 'g'); rejilla(p, a, y - r, w, D, 2);
      p.d(['M', z, y - r, 'L', x + L * 0.95, y - r, 'Q', x + L, y - r, x + L, y - r * 0.8, 'L', x + L, y + r * 0.8, 'Q', x + L, y + r, x + L * 0.95, y + r, 'L', z, y + r], 'm'); p.r(a + w * 0.3, y - r - D * 0.2, w * 0.4, D * 0.2, 'm');
    }
    q('riser_eq_pump', 'Pump w/ Motor, side view (54"×27", by others)', 'Pump', EQ, [-28.5, -16.8, 28.5, 16.5], (function () {
      var p = de(54, 27), y = 14.6;
      p.r(-1.5, 27, 57, 3, 'm'); p.r(1, 24.4, 52, 2.6, 'g'); motor(p, 27, y, 25, 14); p.l(30.6, 21.6, 30.6, 24.4, 'm'); p.l(46, 21.6, 46, 24.4, 'm');
      p.c(11.8, y, 7.2, 'g'); p.c(11.8, y, 4.4, 'f'); p.c(11.8, y, 1.3, 'n'); p.l(7.2, 20.2, 6.4, 24.4, 'm'); p.l(16.4, 20.2, 17.2, 24.4, 'm');
      p.d(['M', 9.2, 7.9, 'L', 9.2, 0, 'M', 14.6, 7.9, 'L', 14.6, 0], 'm'); p.r(7, -1.7, 9.8, 1.7, 'm'); p.r(7, -3.3, 9.8, 1.6, 'm'); p.r(1.8, y - 2.6, 2.8, 5.2, 'm'); p.r(0, y - 4.4, 1.8, 8.8, 'm'); p.l(19, y - 1, 22.6, y - 1, 'm'); p.l(19, y + 1, 22.6, y + 1, 'm');
      return p.s();
    })(), 'bomba de agua motor booster de frente mecanico', AJ([[10.9, -8.7], [25, 1.1]], { fondo: tapa([[-15.2, 1.1, 7.2], [-17.8, -13.5, 5.4, 9], [-20, -16.8, 9.8, 3.3], [-27, -3.3, 1.8, 8.8], [-25.2, -1.5, 3, 5.2], [-8, 0.1, 8, 2], [0, -4.5, 2.5, 11.2], [2.5, -5.9, 22.5, 14], [7.6, -8.7, 6.8, 2.8], [-19.9, 6.7, 9.4, 4.2], [3.6, 8.1, 15.4, 2.8], [-26, 10.9, 52, 2.6], [-28.5, 13.5, 57, 3]]) }));
    q('riser_eq_motor', 'Motor, side view (30"×20", by others)', 'Motor (side)', EQ, [-15, -10, 15, 10], (function () {
      var p = de(30, 20); motor(p, 4.4, 10, 25.4, 13.6); p.r(7.6, 18, 16, 2, 'm'); p.l(9.4, 16.8, 9.4, 18, 'm'); p.l(21.6, 16.8, 21.6, 18, 'm'); return p.s();
    })(), 'motor electrico hp trifasico de lado mecanico', AJ([[1.1, -9.5]], { fondo: tapa([[-15, -0.9, 4.4, 1.8], [-10.6, -5.44, 2.54, 10.88], [-8.06, -6.8, 22.86, 13.6], [-2.88, -9.52, 6.91, 2.72], [-7.4, 6.8, 16, 3.2]]) }));

    /* ---- los grupos de la pestaña (SUBS, en app.js), para los que ya estaban. Uno puede salir en dos. «Todos» es el de siempre: los de siempre, en su
       puesto, y los nuevos detrás ---- */
    var GR = {
      medidores: 'riser_meter riser_meter_320 riser_meter_main riser_meter_main40 riser_ct riser_wh riser_mast',
      paneles: 'riser_panel_125 riser_subpanel riser_panel_100 riser_panel riser_panel_200_30 riser_panel_400 riser_panel_480_100 riser_panel_480_225 riser_panel_480_400 riser_panel_480_600 riser_interlock riser_smart riser_pool',
      desconectivos: 'riser_disc60 riser_disc100 riser_disc riser_disc400 riser_disc600 riser_ats riser_ats400 riser_spd riser_interlock',
      solar: 'riser_gen riser_bat riser_pv riser_ats riser_ats400',
      trafos: 'riser_xfmr riser_xfmr75 riser_xfmr_30_480 riser_xfmr_45_480 riser_xfmr_75_480 riser_xfmr_112_480 riser_vfd_10 riser_vfd_25 riser_vfd_50 riser_padmount',
      tubo: 'riser_wh riser_mast riser_gutter riser_gutter_h riser_jbox riser_ground riser_ground_esc riser_gnd_sym',
      equipos: 'riser_ev'
    };
    Object.keys(GR).forEach(function (g) { GR[g].split(' ').forEach(function (k) { S[k].sub = (S[k].sub || 'todos') + ' ' + g; }); });
  })();

  /* GROSOR DE LÍNEA POR FAMILIA (Edgar, 30/08, con foto del meter: "¿puede
     ser que las líneas del meter y de todos en general sean más finitas?").
     Tenía razón y era consecuencia directa de haberlos puesto a medida real:
     el trazo es de 1 pulgada de MUNDO y no cambia con el tamaño del símbolo.
     En una caja de 28" eso era el 3½% del ancho; en el meter de 12" pasó a
     ser el 8%, y el símbolo salió engordado —el disco parecía un anillo
     macizo y el "kWh" no se leía—. Ahora cada familia lleva su grosor de
     dibujante, proporcional a lo que mide de verdad. */
  /* ROTULOS DEL EQUIPO APAGABLES (Edgar, 31/08: "no me gusta que las piezas
     como weatherhead y los gutters tengan nombres porque eso me molesta a la
     hora de hacer el riser"). El weatherhead y los gutters se quedaron SIN
     rotulo de raiz; para el resto —PANEL, DISC, ATS, METER— el nombre lleva
     class="eqName" y una casilla en CAPAS los esconde todos de un golpe. Asi
     el que decide es el, no yo: senala, no obliga.
     Lo que NO es un nombre sino parte del DIBUJO se queda siempre: el kWh del
     disco del meter, la G del generador y la cota de los 6'-0" del ground. */
  var ES_DIBUJO = { 'kWh': 1, 'G': 1 };
  Object.keys(S).forEach(function (k) {
    var d = S[k];
    if (d.cat !== 'riser' || !d.svg) return;
    d.svg = d.svg.replace(/<text([^>]*)>([^<]*)<\/text>/g, function (m, at, tx) {
      if (ES_DIBUJO[tx] || tx.indexOf("'-0\"") >= 0) return m;
      return '<text class="eqName"' + at + '>' + tx + '</text>';
    });
  });

  // (auditoria 31/08) 37 simbolos sin `short`: la paleta y la leyenda impresa
  // usaban el name completo, con sus notas entre parentesis. Se genera del
  // nombre, sin parentesis, y se recorta.
  Object.keys(S).forEach(function (k) {
    var d = S[k];
    if (d.short) return;
    var t = String(d.name || k).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    d.short = t.length > 18 ? t.slice(0, 17).trim() + '…' : t;
  });
  Object.keys(S).forEach(function (k) {
    var d = S[k];
    if (d.lw != null) return;                      // el que ya trae el suyo, se respeta
    if (d.cat === 'riser') { d.lw = 0.4; if (d.svg.indexOf('stroke-width="' + PLUMA_M + '"') > 0) d.fino = 1; }      // cajas chicas a medida real. fino: lleva detalle fino, y en la miniatura sube con el contorno
    else if (d.cat === 'siteplan') d.lw = 0.6;     // site plan: tamano real, trazo fino
    else if (d.layer === 'furniture') d.lw = 0.7;  // muebles y equipo grande
  });

  /* ===== N40 (27/12/2026) · LAS PIEZAS DEL RISER QUE SALE SOLO DE LOS PANELES (js/riser.js) =====
     Son de la clase 'notas': no van al takeoff ni al estimador, ni aquí ni en la v36.R2, que ni las conoce. Las pone la app, no él.
       rd        el dibujo no está aquí: sale de la receta de cada pieza (`rd`) y de sus letras (`le`), con RISER.svgSym
       oculto    no sale en la paleta, ni en Materiales, ni en el CSV
       sinLey    no va en la leyenda de la hoja: se explica solo
     Las medidas de aquí son de relleno, para quien las mire sin la pieza. */
  [['panel', 'Panel'], ['disc', 'Desconectivo'], ['med', 'Medidor'], ['ct', 'CT cabinet'], ['xf', 'Transformador'], ['ats', 'ATS'], ['gen', 'Generador'], ['eq', 'Equipo'], ['util', 'La compañía de luz'], ['mufa', 'Mufa'], ['tierra', 'Tierra'],
    ['bur', 'Número de feeder'], ['tabla', 'Tabla de feeders'], ['tit', 'Título del riser'], ['notas', 'Notas del riser'], ['rnotas', 'Notas numeradas del riser']].forEach(function (q) {
    S['rd_' + q[0]] = { name: q[1], short: q[1], cat: 'notas', layer: 'electrical', w: 40, h: 40, svg: '', bg: 'none', oculto: 1, sinLey: 1, rd: 1 };
  });

  window.SYMBOL_CATS = {
    electrical: '⚡ Electrical',
    lighting: '💡 Lighting',
    riser: '🔌 Riser / One-line',
    oneline: '⚡ One-line esquemático',
    notas: '🏷 Etiquetas / Notas',
    elev: '🗄 Elevation / Cabinets',
    plumbing: '🚿 Plumbing / Appliances',
    furniture: '🛋 Furniture',
    lutron: '🎛 Lutron / Control',
    outdoor: '🔥 Outdoor Kitchen',
    site: '🌴 Landscape',
    siteplan: '🗺 Site Plan'
  };
})();

/* MXP Planos — service worker
   Estrategia: RED PRIMERO (siempre busca la versión nueva); la copia en
   caché se usa solo sin internet. Así cada actualización llega sola. */
var CACHE = 'mxp-v125';
var CORE = [
  './', 'index.html', 'css/app.css', 'js/config.js', 'js/logo.js',
  'js/symbols.js', 'js/icons.js', 'js/takeoff-lib.js', 'js/nec.js', 'js/dxf.js', 'js/riser-equipos.js', 'js/riser.js', 'js/riser-notas.js', 'js/riser-casa.js', 'js/aberturas.js', 'js/app.js',
  'js/vendor/pdf.min.js', 'js/vendor/pdf.worker.min.js',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png'
];
/* (F44, 22/12/2026) dos cosas que fallaban recién actualizada la app:
   - faltaba js/nec.js en la lista: sin internet, el takeoff salía con otros pies de cable y sin avisar;
   - la lista se bajaba del caché HTTP del navegador (GitHub Pages dice «vale 10 minutos») y podía quedar
     guardada la versión VIEJA dentro del caché nuevo. Ahora se pide siempre al servidor. */
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(CORE.map(function (u) { return new Request(u, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    // (F92) solo los de Planos: el panel vive en el mismo sitio y guarda lo suyo con otro nombre; borrárselo lo dejaba sin abrir cuando no hay señal
    return Promise.all(ks.filter(function (k) { return /^mxp-v\d/.test(k) && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.url.indexOf(self.location.origin) !== 0) return;
  if (/\/version\.json(\?|$)/.test(e.request.url)) return;   // el aviso de versión nueva: siempre de la red, nunca de aquí
  // publica.sh le pone ?v=versión a los archivos del index: aquí se guardan y se buscan sin esa cola (una sola copia)
  var clave = e.request.url.split(/[?#]/)[0];
  // no-cache: cada carga REVALIDA contra el servidor (ETag → 304 baratito).
  // Sin esto, GitHub Pages deja el js viejo 10 minutos en el caché HTTP y
  // la versión nueva "no llega" aunque ya esté publicada.
  var req;
  try {
    req = e.request.mode === 'navigate'
      ? new Request(e.request.url, { cache: 'no-cache' })
      : new Request(e.request, { cache: 'no-cache' });
  } catch (err) { req = e.request; }
  e.respondWith(
    fetch(req).then(function (res) {
      try {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { return c.put(clave, copy); }).catch(function () {});
        }
      } catch (err) {}
      return res;
    }).catch(function () {
      return caches.match(clave).then(function (r) {
        if (r) return r;
        // solo la navegación (abrir la app) puede caer al index;
        // un .js/.css jamás — servir HTML como JS rompe la app a medias
        if (e.request.mode === 'navigate') return caches.match('index.html');
        return new Response('', { status: 504, statusText: 'offline' });
      });
    })
  );
});

/* Rush Hour Loop - service worker. Scoped to /rush-hour/. Offline after the first load.
 * Cache-first for the game shell. A new build bumps CACHE and removes old caches.
 */
var CACHE = 'rhl-v1.0.0-20261224a';
var ASSETS = [
  './', 'index.html', 'css/game.css', 'js/rules.js', 'js/levels.js', 'js/daily.js', 'js/art.js',
  'js/audio.js', 'js/hint.js', 'js/app.js', 'manifest.webmanifest', 'favicon.svg',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/icon-180.png'
];
self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }));
});
self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { if (k.indexOf('rhl-') === 0 && k !== CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (ev) {
  if (ev.data && ev.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  ev.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && url.pathname.indexOf('/rush-hour/') !== -1) cache.put(req, res.clone());
        return res;
      }).catch(function () {
        if (req.mode === 'navigate') return cache.match('index.html');
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      });
    });
  }));
});

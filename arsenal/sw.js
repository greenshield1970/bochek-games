/* Arsenal: WW2 Tank Factory — offline service worker.
   Cache name carries the build number. Bump it for every release. */
var VERSION = '1.1.0';
var CACHE = 'arsenal-v' + VERSION;
var SHELL = [
  './',
  './index.html',
  './styles.css?v=1.1.0',
  './manifest.webmanifest',
  './favicon.svg',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './js/data-core.js',
  './js/data-tanks-axis.js',
  './js/data-tanks-allies1.js',
  './js/data-tanks-allies2.js',
  './js/data-air.js',
  './js/data-sea.js',
  './js/data.js',
  './js/art.js',
  './js/engine.js',
  './js/factory-view.js',
  './js/ui.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k.indexOf('arsenal-') === 0 && k !== CACHE) return caches.delete(k);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'GET_VERSION' && event.source) {
    event.source.postMessage({ type: 'VERSION', version: VERSION });
  }
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(new URL(self.registration.scope).pathname) !== 0) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE).then(function (cache) {
        return cache.match('./index.html').then(function (cached) {
          if (cached) return cached;
          return fetch(req).then(function (res) {
            if (res && res.ok) cache.put('./index.html', res.clone());
            return res;
          });
        });
      }).catch(function () { return fetch(req); })
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(req, { ignoreSearch: false }).then(function (cached) {
        if (cached) return cached;
        return cache.match(req, { ignoreSearch: true }).then(function (loose) {
          if (loose) return loose;
          return fetch(req).then(function (res) {
            if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
            return res;
          });
        });
      });
    }).catch(function () { return fetch(req); })
  );
});

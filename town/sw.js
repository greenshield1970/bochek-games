/* Lake Country service worker. Scope: /town/.
   It caches only the Lake Country files in this folder so the game opens and plays offline.
   It does not control anything outside /town/. */
const CACHE_NAME = "lake-country-v6";
const GAME_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./preview.css",
  "./opening.css",
  "./scene-a.js",
  "./scene-b.js",
  "./core.js",
  "./opening.js",
  "./opening-markup.js",
  "./opening-ui.js",
  "./game.js",
  "./feedback.js",
  "./favicon.svg",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(GAME_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.indexOf("lake-country-") === 0 && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;
  const rest = url.pathname.slice(scopePath.length);
  // Leave any deeper folder alone.
  if (rest.indexOf("/") !== -1) return;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok && response.type === "basic") {
            cache.put(request, response.clone());
          }
          return response;
        }).catch(() => cache.match(scopePath + "index.html"));
      })
    )
  );
});

/* Bochek Games menu service worker.
   It caches only the menu files at the site root so the menu opens offline.
   It never handles pages in game folders such as /town/. Those folders use their own workers. */
const CACHE_NAME = "bochek-games-menu-v22";
const MENU_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./menu-art.js",
  "./menu-art-2.js",
  "./menu-art-wordle.js",
  "./menu-art-connections.js",
  "./menu-art-strands.js",
  "./menu-art-mini.js",
  "./menu-art-tiny-tower.js",
  "./menu-art-lake-fishing.js",
  "./menu-art-2048.js",
  "./menu-art-mahjong.js",
  "./menu-art-match-three.js",
  "./menu-art-klondike.js",
  "./menu-art-sudoku.js",
  "./menu-art-minesweeper.js",
  "./menu-art-nonogram.js",
  "./menu-art-spelling-bee.js",
  "./menu-art-bus-station-jam.js",
  "./menu-art-laundry-rush.js",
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
      .then((cache) => cache.addAll(MENU_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.indexOf("bochek-games-menu-") === 0 && key !== CACHE_NAME)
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
  // A slash in the rest of the path means a subfolder (a game). Leave it alone.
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

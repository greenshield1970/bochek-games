/* Bochek Games release worker, version 20261224b.
   Network-only: it clears old caches and never stores or serves stale files. */
async function purge() {
  try {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  } catch (e) {}
}

self.addEventListener("install", (event) => {
  event.waitUntil(purge().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    await purge();
    await self.clients.claim();
    // The plain /sw.js copy is the worker old cached pages update to.
    // Reload root pages once so they leave the old cached menu behind.
    if (self.location.pathname.endsWith("/sw.js")) {
      const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of list) {
        try {
          const url = new URL(client.url);
          if (url.origin === self.location.origin && (url.pathname === "/" || url.pathname === "/index.html")) {
            client.navigate(url.href).catch(() => {});
          }
        } catch (e) {}
      }
    }
  })());
});

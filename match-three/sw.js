/* Retired Match Three worker, version 20261224b. New pages use a versioned stylesheet and bundle.
   Published from main on 2026-12-24. This clears old caches, removes itself, and reloads open game tabs once. */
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
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    try { await self.registration.unregister(); } catch (e) {}
    for (const client of list) {
      try {
        const url = new URL(client.url);
        if (url.origin === self.location.origin && url.pathname.indexOf("/match-three/") === 0) {
          client.navigate(url.href).catch(() => {});
        }
      } catch (e) {}
    }
  })());
});

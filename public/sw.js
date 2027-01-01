const CACHE = "maysa-public-v1";
const OFFLINE = "/offline.html";
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(OFFLINE))),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("maysa-public-") && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  const r = event.request,
    u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin) return;
  // Never intercept sensitive endpoints, checkout, private media or authentication.
  if (
    /^\/(api|auth|portal|checkout|admin|ADMINMC|media)(\/|$)/i.test(u.pathname)
  )
    return;
  if (r.mode === "navigate") {
    event.respondWith(fetch(r).catch(() => caches.match(OFFLINE)));
    return;
  }
  if (/\.(?:png|jpe?g|webp|svg|ico|mp4)$/i.test(u.pathname)) return;
  if (u.pathname.startsWith("/assets/") || u.pathname.startsWith("/icons/"))
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(r);
        const update = fetch(r).then((response) => {
          if (
            response.ok &&
            response.type === "basic" &&
            !response.headers.get("Cache-Control")?.includes("no-store")
          )
            cache.put(r, response.clone());
          return response;
        });
        if (hit) {
          event.waitUntil(update.catch(() => {}));
          return hit;
        }
        return update;
      }),
    );
});

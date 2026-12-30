// sw v12 - full offline precache (local vendor/tailwind.css, no external CDN)
const CACHE_NAME = "comhwal-cbt-v12";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./planner.js",
  "./vendor/tailwind.css",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const req = event.request.mode === "navigate"
    ? new Request(event.request, { cache: "no-cache" })
    : event.request;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          event.waitUntil(caches.open(CACHE_NAME).then(async cache => {
            if (event.request.mode === "navigate") {
              await cache.put("./", copy.clone()); await cache.put("./index.html", copy.clone());
            }
            await cache.put(event.request, copy);
          }).catch(() => {}));
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === "navigate") return caches.match("./index.html");
          return Response.error();
        })
      )
  );
});

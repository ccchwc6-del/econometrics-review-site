/* Econ Folio Service Worker — offline cache for the econometrics study site */
// econfolio-v5 · 2026-12-25 单题模式 / 备份提醒 / 在线更新提示
const CACHE_NAME = "econfolio-v5";
const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./mistakes.html",
  "./exam.html",
  "./chapters/ch01.html",
  "./chapters/ch02.html",
  "./chapters/ch03.html",
  "./chapters/ch04.html",
  "./chapters/ch05.html",
  "./chapters/ch06.html",
  "./chapters/ch07.html",
  "./chapters/ch08.html",
  "./assets/claude-note-theme.css",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon-180.png"
];

self.addEventListener("install", (event) => {
  // 不自动 skipWaiting：新版本先进入 waiting，由页面提示「有新版本，点此刷新」后再切换。
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // HTML pages: network-first so updated chapters/index are never stuck on a stale cache.
  if (req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html")) {
    event.respondWith(
      fetch(req).then((resp) => {
        if (resp && resp.status === 200 && resp.type === "basic") {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return resp;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // Static assets: cache-first, exact URL match (no ignoreSearch, avoids cross-file collisions).
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        if (resp && resp.status === 200 && resp.type === "basic") {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return resp;
      });
    })
  );
});

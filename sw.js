/* Econ Folio Service Worker — offline cache for the econometrics study site */
// econfolio-v21 · 2026-12-26 财管子站灌入 680 题，预缓存换成本地真实资产
const CACHE_NAME = "econfolio-v24";
const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./mistakes.html",
  "./exam.html",
  "./stats.html",
  "./review.html",
  "./assets/review-bank.js",
  "./heatmap.html",
  "./assets/kp-index.js",
  "./assets/kp-card.js?v=1.18",
  "./assets/kp-notes.js?v=1.18",
  "./assets/theme.css?v=1.18",
  "./chapters/ch01.html",
  "./chapters/ch02.html",
  "./chapters/ch03.html",
  "./chapters/ch04.html",
  "./chapters/ch05.html",
  "./chapters/ch06.html",
  "./chapters/ch07.html",
  "./chapters/ch08.html",
  "./subjects/fm/index.html",
  "./subjects/fm/assets/review-bank.js",
  "./subjects/fm/assets/kp-index.js",
  "./subjects/fm/assets/kp-card.js?v=1.18",
  "./subjects/fm/assets/kp-notes.js?v=1.18",
  "./subjects/fm/assets/search-index.js",
  "./subjects/fm/assets/site-search.js",
  "./subjects/fm/assets/favicon.svg",
  "./subjects/fm/assets/theme.css?v=1.18",
  "./subjects/fm/review.html",
  "./subjects/fm/exam.html",
  "./subjects/fm/mistakes.html",
  "./subjects/fm/stats.html",
  "./subjects/fm/heatmap.html",
  "./subjects/fm/chapters/ch01.html",
  "./subjects/fm/chapters/ch02.html",
  "./subjects/fm/chapters/ch03.html",
  "./subjects/fm/chapters/ch04.html",
  "./subjects/fm/chapters/ch05.html",
  "./subjects/fm/chapters/ch06.html",
  "./subjects/fm/chapters/ch07.html",
  "./assets/claude-note-theme.css",
  "./assets/site-search.js",
  "./assets/search-index.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon-180.png"
];

self.addEventListener("install", (event) => {
  // 新版本直接接管（等待中的 worker 不会长期滞留），页面通过 controllerchange 提示「已更新，点此刷新」
  // 预缓存强制回源（cache:"reload"），避免拿到浏览器 HTTP 缓存里的旧 HTML
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(PRECACHE_ASSETS.map((u) =>
        fetch(new Request(u, { cache: "reload" }))
          .then((r) => (r && r.ok ? cache.put(u, r) : null))
          .catch(() => null)
      ))
    )
  );
  self.skipWaiting();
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

  // 版本号文件必须每次走网络（不缓存、不拦截），否则「有新版本」判断会失真
  if (url.pathname.endsWith("/version.json")) return;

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

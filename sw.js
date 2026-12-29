/* Econ Folio Service Worker — offline cache for the econometrics study site */
// econfolio-v1.34 · 2026-12-26 财管子站灌入 680 题，预缓存换成本地真实资产
const CACHE_NAME = "econfolio-v1.34";
const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./review.html",
  "./sprint.html",
  "./assets/v133.js?v=1.34",
  "./assets/review-bank.js",
  "./assets/kp-card.js?v=1.34",
  "./assets/theme.css?v=1.34","./assets/ultimate.js?v=1.34",
  "./assets/site-search.js?v=1.34",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon-180.png"
];
// 章节页、财管子站、exam/mistakes 大页不预缓存：fetch 处理器已做运行时缓存，
// 在线打开过一次即离线可用，避免首次打开全量下载约 8.75MB。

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

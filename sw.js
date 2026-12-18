/* Taqwim : service worker (hors-ligne léger). Ne met jamais en cache /api, /admin ni les publicités. */
const V = "taqwim-v2";
const PRE = ["/", "/offline.html", "/histoires/", "/guides/", "/outils/", "/assets/stories.css", "/assets/stories.js", "/assets/hub.js", "/assets/ads.js", "/assets/content.js", "/assets/recitation.js", "/logo.svg", "/favicon.svg", "/icon-192.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => Promise.allSettled(PRE.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.startsWith("/api/") || u.pathname.startsWith("/admin") || u.pathname === "/ads.txt" || u.pathname.startsWith("/.netlify/")) return;
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); } return res; })
      .catch(() => caches.match(r).then((m) => m || caches.match("/offline.html"))));
    return;
  }
  e.respondWith(caches.match(r).then((m) => {
    const net = fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); } return res; }).catch(() => m);
    return m || net;
  }));
});

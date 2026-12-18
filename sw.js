// Qfrench offline support. The version changes with every build so phones pick up updates.
const CACHE = "qfrench-20261218165059";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(["./", "index.html"].map(f => fetch(f, { cache: "reload" }).then(r => { if (!r.ok) throw new Error(f); return c.put(f, r); })))
      .then(() => Promise.all(FILES.slice(2).map(f => fetch(f, { cache: "reload" }).then(r => r.ok ? c.put(f, r) : null).catch(() => null)))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const fresh = fetch(req.url, { cache: "no-cache" }).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { try { e.waitUntil(fresh); } catch (err) {} return hit; }
    const res = await fresh;
    if (res) return res;
    if (req.mode === "navigate") { const page = await cache.match("index.html"); if (page) return page; }
    return new Response("Offline", { status: 503, statusText: "Offline" });
  }));
});

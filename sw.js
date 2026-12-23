// Caché: la app funciona sin conexión; las ilustraciones se guardan al verlas.
const V = "pa-v62";
const SHELL = ["./", "index.html", "style.css?v=61", "app.js?v=61", "i18n.js?v=61", "config.js", "manifest.webmanifest", "sets/index.json", "sets/links.json", "icons/icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); self.skipWaiting() });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))); self.clients.claim() });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.includes("/cards/")) {           // imágenes: primero caché
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(e.request, c)); return res })));
  } else {                                        // resto: primero red, si no hay, caché
    e.respondWith(fetch(e.request, { cache: "no-cache" }).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(e.request, c)); return res }).catch(() => caches.match(e.request)));
  }
});

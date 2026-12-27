// Caché: la app funciona sin conexión; las ilustraciones se guardan al verlas.
// Las miniaturas de otras webs van en IMG, que no se borra al cambiar de versión: si una web falla o no hay conexión, se siguen viendo.
// Solo webs que permiten leerlas (CORS): así ocupan lo que pesan. Las coreanas no lo permiten y se quedan fuera.
const IMG = "pa-img-1", IMG_MAX = 1500, IMG_HOSTS = ["assets.tcgdex.net", "images.pokemontcg.io", "images.scrydex.com"];
const smallOf = u => u.replace(/_hires\.png$/, ".png").replace(/\/high\.webp$/, "/low.webp").replace(/\/large$/, "/small");
let puts = 0;
async function saveImg(url, res) {
  try {
    const c = await caches.open(IMG); await c.put(url, res);
    if (puts++ % 50 === 0) { const ks = await c.keys(); await Promise.all(ks.slice(0, Math.max(0, ks.length - IMG_MAX)).map(k => c.delete(k))) } // fuera las más antiguas
  } catch { } // sin sitio: se sigue sin guardar
}
async function image(e) {
  const url = e.request.url, small = smallOf(url), hit = await caches.match(small, { cacheName: IMG });
  if (hit && small === url) return hit;
  try {
    const res = await fetch(url, { mode: "cors", credentials: "omit" });
    if (res.ok && small === url) e.waitUntil(saveImg(url, res.clone()));
    if (res.ok || !hit) return res;
  } catch (err) { if (!hit) return fetch(e.request) }
  return hit; // la grande no llega: al menos, la pequeña que ya viste
}
// Las huellas del escáner pesan 13 MB: van aparte para no bajarlas en cada versión. Solo se queda la última de cada archivo.
const SCAN = "pa-scan";
async function scanData(e) {
  const c = await caches.open(SCAN), hit = await c.match(e.request); if (hit) return hit;
  const res = await fetch(e.request);
  if (res.ok) { const p = new URL(e.request.url).pathname, copy = res.clone(); e.waitUntil((async () => { for (const k of await c.keys()) if (new URL(k.url).pathname === p) await c.delete(k); await c.put(e.request, copy) })().catch(() => { })) }
  return res;
}
const V = "pa-v122";
const SHELL = ["./", "index.html", "style.css?v=122", "app.js?v=122", "i18n.js?v=122", "buscador.js?v=1", "escaner/fotos.js?v=1", "escaner/precio.js?v=20", "config.js", "manifest.webmanifest", "sets/index.json?v=122", "sets/links.json?v=122", "icons/icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "no-cache" }))))); self.skipWaiting() });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== IMG && k !== SCAN).map(k => caches.delete(k))))); self.clients.claim() });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method === "GET" && e.request.destination === "image" && IMG_HOSTS.includes(u.hostname)) return e.respondWith(image(e));
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (/\/escaner\/(huellas\.bin|pie\.bin|nombre\.bin|cartas\.json)$/.test(u.pathname) && u.searchParams.has("v")) e.respondWith(scanData(e));
  else if (u.pathname.includes("/cards/")) {           // imágenes: primero caché
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(e.request, c)); return res })));
  } else if (u.searchParams.has("v")) {           // con versión en la dirección (código y datos): no cambian, primero caché
    e.respondWith(caches.match(e.request, { cacheName: V }).then(r => r || fetch(e.request, { cache: "no-cache" }).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(e.request, c)) } return res })));
  } else {                                        // resto: primero red, si no hay, caché
    e.respondWith(fetch(e.request, { cache: "no-cache" }).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(e.request, c)); return res }).catch(() => caches.match(e.request)));
  }
});

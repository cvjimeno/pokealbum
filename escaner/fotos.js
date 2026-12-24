// Fotos del escáner: la imagen con la que se decidió cada carta, para compararla con la oficial.
// Solo viven en este dispositivo (IndexedDB) y se borran cuando su carta sale de la lista pa-escaner.
let dbp; const urls = new Map();
const db = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open("pa-fotos", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) });
const run = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction("f", mode), q = f(t.objectStore("f")); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error) }) };
export const putPhoto = (id, blob) => { urls.set(id, URL.createObjectURL(blob)); return run("readwrite", s => s.put(blob, id)).catch(() => { }) }; // sin sitio o en modo privado: se queda solo en memoria
const urlOf = async id => { if (!urls.has(id)) { const b = await run("readonly", s => s.get(id)).catch(() => null); if (b && !urls.has(id)) urls.set(id, URL.createObjectURL(b)) } return urls.get(id) };
// Borra las que ya no están en la lista
export async function tidyPhotos() {
  let keep; try { keep = new Set(JSON.parse(localStorage.getItem("pa-escaner") || "[]").map(x => x.p)) } catch { return }
  for (const [id, u] of urls) if (!keep.has(id)) { URL.revokeObjectURL(u); urls.delete(id) }
  const ids = await run("readonly", s => s.getAllKeys()).catch(() => []), old = ids.filter(id => !keep.has(id));
  if (old.length) await run("readwrite", s => { old.forEach(id => s.delete(id)) }).catch(() => { });
}
export const photoBtn = x => x.p ? `<button type="button" class="foto" data-foto="${x.p}" aria-label="Ver la foto del escáner" hidden><img alt=""></button>` : "";
export const fillPhotos = root => root.querySelectorAll("[data-foto]").forEach(async b => { const u = await urlOf(b.dataset.foto); if (u) { b.firstChild.src = u; b.hidden = false } });
export async function sharePhoto(blob) {
  const f = new File([blob], "carta-escaner.jpg", { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => { });
  const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
const big = u => u.replace(/\/low\.webp$/, "/high.webp").replace(/\/small$/, "/large").replace(/(images\.pokemontcg\.io\/.+?)(?<!_hires)\.png$/, "$1_hires.png");
const CSS = `.fcmp{width:min(100vw - 20px,860px);max-width:none;max-height:calc(100dvh - 20px);margin:auto;padding:14px;border:0;border-radius:16px;background:#171214;color:#fff;overflow:auto}.fcmp::backdrop{background:#000c}
.fcmp h2{margin:0 0 10px;font-size:17px}.fcmp div{display:flex;gap:10px;align-items:center}.fcmp button{font:inherit;color:inherit;cursor:pointer}.fcmp div button{flex:1;min-width:0;min-height:0;padding:0;border:0;background:none;font-size:14px;display:block}
.fcmp img{display:block;width:100%;max-height:72dvh;object-fit:contain;border-radius:8px;margin-bottom:4px}.fcmp .one button:not(.on){display:none}
.fcmp footer{display:flex;gap:10px;justify-content:flex-end;margin-top:12px}.fcmp footer button{min-height:44px;padding:8px 16px;border:1px solid #fff5;border-radius:12px;background:none;font-weight:600}`;
// La foto y la carta oficial, una al lado de la otra; al tocar una se ve a todo el ancho
export async function comparePhoto(id, official, title) {
  const u = await urlOf(id); if (!u) return; if (!document.getElementById("fcmpCss")) { const s = document.createElement("style"); s.id = "fcmpCss"; s.textContent = CSS; document.head.append(s) }
  const d = document.createElement("dialog"); d.className = "fcmp"; d.innerHTML = `<h2></h2><div><button type="button"><img alt=""><span>Tu foto</span></button><button type="button"><img alt=""><span>Carta oficial</span></button></div><footer><button type="button" data-f="share">Guardar foto</button><button type="button" data-f="close" autofocus>Cerrar</button></footer>`;
  d.querySelector("h2").textContent = title; d.setAttribute("aria-label", title); const [a, b] = d.querySelectorAll("img"); a.src = u; b.onerror = () => { b.onerror = null; b.src = official }; b.src = big(official);
  d.onclick = async e => {
    const t = e.target.closest("button"); if (e.target === d || t?.dataset.f === "close") return d.close();
    if (t?.dataset.f === "share") return sharePhoto(await (await fetch(u)).blob());
    if (t) { const on = t.classList.toggle("on"); t.parentNode.classList.toggle("one", on) }
  };
  d.onclose = () => d.remove(); document.body.append(d); d.showModal();
}

// Escáner: apunta las cartas en pa-escaner. No toca la colección: se revisan y guardan en la app (#/escaneadas).
import { CW, CH, GW, guide } from "./core.js?v=6";
import { comparePhoto, fillPhotos, photoBtn, putPhoto, sharePhoto, tidyPhotos } from "./fotos.js?v=1";
import { fillPrices, price, priceNow, priceTag } from "./precio.js?v=65";
import { area, cells, fits, parseGrid, predict, sheet, shift, toCell, toPage } from "./rejilla.js?v=2";
import { startI18n } from "../i18n.js?v=191";
startI18n();
const $ = s => document.querySelector(s), LS = "pa-escaner", FLAG = { ES: "🇪🇸 ES", EN: "🇬🇧 EN", JP: "🇯🇵 JP", KR: "🇰🇷 KR", CN: "🇨🇳 CN" };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
document.querySelector("meta[name=theme-color]").content = getComputedStyle(document.documentElement).getPropertyValue("--dark").trim();
const DB = await fetch("cartas.json?v=9").then(r => r.json());
const card = i => { const [s, id, nm, no, rar, img] = DB.cards[i]; return { i, s, id, nm, no, rar, img, set: DB.sets[s][0], lang: DB.sets[s][1], code: DB.sets[s][2] || s } };
const keyOf = i => DB.cards[i][0] + ":" + DB.cards[i][1], byKey = new Map(DB.cards.map((_, i) => [keyOf(i), i]));
$("#sets").innerHTML = Object.keys(FLAG).map(l => [l, Object.values(DB.sets).filter(s => s[1] === l)]).filter(x => x[1].length).map(([l, x]) => `<b>${FLAG[l]}</b> ${x.map(s => esc(s[0] + (s[2] ? ` (${s[2]})` : ""))).join(" · ")}`).join("<br>");
const groups = new Map(); DB.cards.forEach((c, i) => groups.set(c[6], [...(groups.get(c[6]) || []), i]));

/* ---------- lista ---------- */
let list = [], open = -1; // [{k, n, alts:[claves], doubt, p: foto}]
try { list = JSON.parse(localStorage.getItem(LS) || "[]").filter(x => byKey.has(x.k)).map(x => ({ k: x.k, n: x.n, alts: (x.alts || x.opts || []).filter(k => byKey.has(k)), doubt: x.doubt, on: x.on, p: x.p })) } catch { }
const save = () => { try { localStorage.setItem(LS, JSON.stringify(list.map(x => ({ ...x, opts: [...new Set([...same(x.k).map(c => keyOf(c.i)), ...x.alts])] })))) } catch { } };
const name = c => `${c.nm} · ${c.no}`;
function paint(fresh = 0) {
  $("#total").textContent = list.reduce((n, x) => n + x.n, 0); $("#unit").textContent = list.length === 1 && list[0].n === 1 ? "carta" : "cartas"; $("#empty").hidden = !!list.length; $("#some").hidden = !list.length;
  $("#list").innerHTML = list.map((x, j) => {
    const c = card(byKey.get(x.k)), tw = same(x.k);
    return `<li data-j="${j}" class="scanrow${j < fresh ? " new" : ""}"><img src="${esc(c.img)}" alt="" loading="lazy">${photoBtn(x)}<div class="scantxt"><b>${esc(name(c))} ${priceTag(x.k)}</b><small>${FLAG[c.lang]} · ${esc(c.set)}${c.rar ? " · " + esc(c.rar) : ""}</small>${x.doubt ? `<small class="scandoubt">${x.doubt === "lang" ? "No lo veo claro: comprueba el idioma" : "Hay otra casi igual: comprueba el set"}</small>` : ""}<span class="scanact"><button type="button" data-a="fix" aria-expanded="${open === j}">Corregir</button></span></div>
      <div class="scanqty"><button data-a="less" aria-label="Quitar una">−</button><b>${x.n}</b><button data-a="more" aria-label="Añadir una">+</button></div>
      ${open === j ? `<div class="fix">${tw.length > 1 ? tw.map(t => `<button data-k="${esc(keyOf(t.i))}" aria-pressed="${t.i === c.i}">${FLAG[t.lang]}${tw.filter(o => o.lang === t.lang).length > 1 ? ` · ${esc(t.code)} ${esc(t.no)}` : ""}</button>`).join("") : ""}${x.alts.map(k => card(byKey.get(k))).filter(a => DB.cards[a.i][6] !== DB.cards[c.i][6]).map(a => `<button class="alti" data-k="${esc(keyOf(a.i))}" data-alt="1"><img src="${esc(a.img)}" alt="">${esc(name(a))}</button>`).join("")}</div>` : ""}</li>`;
  }).join(""); fillPhotos($("#list")); fillPrices($("#list"));
}
const LO = Object.keys(FLAG), same = k => groups.get(DB.cards[byKey.get(k)][6]).map(card).sort((a, b) => LO.indexOf(a.lang) - LO.indexOf(b.lang));
let lastP = "", lastShot = null, lastAt = 0; // la foto con la que se apuntó la última carta
function add(...a) { note(...a); open = -1; save(); paint(1) }
function note(i, alts, doubt, snap) {
  const k = keyOf(i), at = list.findIndex(x => x.k === k); let x;
  if (at >= 0) { x = list.splice(at, 1)[0]; x.n++ } else x = { k, n: 1, alts: alts.map(keyOf), doubt };
  if (snap) { // la foto nueva sustituye a la anterior de esa carta
    const p = x.p = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); lastP = p; lastShot = null; lastAt = performance.now();
    snap.then(async b => { if (!b) return; if (lastP === p) lastShot = b; await putPhoto(p, b); fillPhotos($("#list")); tidyPhotos() });
  }
  list.unshift(x); return x;
}
$("#list").addEventListener("click", e => {
  const b = e.target.closest("button"), j = +e.target.closest("li")?.dataset.j, x = list[j]; if (!b || !x) return;
  if (b.dataset.foto) { const c = card(byKey.get(x.k)); return comparePhoto(x.p, c.img, name(c)) }
  if (b.dataset.a === "fix") open = open === j ? -1 : j;
  else if (b.dataset.a === "more") x.n++;
  else if (b.dataset.a === "less") { if (!--x.n) { list.splice(j, 1); open = -1 } }
  else if (b.dataset.k) { const o = list.find(y => y !== x && y.k === b.dataset.k); if (o) { o.n += x.n; o.p ||= x.p; list.splice(j, 1) } else { if (b.dataset.alt) x.alts.push(x.k); x.k = b.dataset.k } x.doubt = ""; open = -1 }
  save(); paint(); tidyPhotos();
});
$("#clear").onclick = () => { const old = list; list = []; open = -1; save(); paint(); lastShot = null; page?.forget(); setTimeout(tidyPhotos, 4500); say("Lista vaciada", 4000, () => { list = old; save(); paint() }) };
$("#copy").onclick = async () => {
  const t = list.map(x => { const c = card(byKey.get(x.k)); return `${x.n} × ${c.nm} ${c.no} · ${c.set} (${c.lang})` }).join("\n");
  try { await navigator.clipboard.writeText(t); $("#copy").textContent = "Copiada"; setTimeout(() => $("#copy").textContent = "Copiar lista", 1500) } catch { if (navigator.share) navigator.share({ text: t }).catch(() => { }) }
};

/* ---------- avisos ---------- */
// Dos pantallas: «home» (presentación) y «cam» (cámara, o la foto elegida). Los avisos salen en la que se ve
const view = v => { for (const m of [$("#msg"), $("#note")]) m.hidden = true; if (document.body.dataset.s !== v) { document.body.dataset.s = v; scrollTo(0, 0) } };
let msgT; function say(t, ms, undo) {
  const m = $(document.body.dataset.s === "cam" ? "#msg" : "#note"); clearTimeout(msgT); m.textContent = t; m.hidden = !t;
  if (undo) { const b = document.createElement("button"); b.type = "button"; b.className = "undo"; b.textContent = "Deshacer"; b.onclick = () => { undo(); say("") }; m.append(b) }
  if (ms) { held = performance.now() + ms; msgT = setTimeout(() => m.hidden = true, ms) }
}
let held = 0; const hint = t => { if (performance.now() > held) say(t) };
let ac; const beep = () => { try { ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.12, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .16); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .17) } catch { } navigator.vibrate?.(40) };

/* ---------- reconocimiento ---------- */
const W = new Worker("worker.js?v=13", { type: "module" }); let ready = false, seq = 0; const wait = new Map();
W.onmessage = ({ data }) => { if (data.ready) { ready = true; helper(); return } if (data.error) return say("No se han podido cargar las huellas: " + data.error); wait.get(data.id)?.(data); wait.delete(data.id) };
W.onerror = () => say("Este navegador no puede ejecutar el escáner. Prueba con Safari o Chrome actualizado.");
const ask = (crops, track) => new Promise(r => { wait.set(++seq, r); W.postMessage({ id: seq, track, crops: crops.map(d => ({ data: d.data, width: CW * 2, height: CH * 2 })), lang: $("#lang").value }, crops.map(d => d.data.buffer)) });
// Binder: un hueco cada vez, repartidos entre dos procesos si el dispositivo da para ello. El segundo se abre cuando el primero ya ha bajado los datos
const team = [W]; let W2 = null;
function helper() {
  if (W2 || !grid || !ready || !((navigator.hardwareConcurrency || 2) >= 4)) return;
  W2 = new Worker("worker.js?v=13", { type: "module" }); W2.onmessage = ({ data }) => { if (data.ready) return team.push(W2); if (!data.error) { wait.get(data.id)?.(data); wait.delete(data.id) } }; W2.onerror = () => { };
}
const askCell = (w, d, prev) => new Promise(r => { wait.set(++seq, r); w.postMessage({ id: seq, prev, quick: base.length > 4, crops: [{ data: d.data, width: CW * 2, height: CH * 2 }], lang: $("#lang").value }, [d.data.buffer]) });
const cv = document.createElement("canvas"); cv.width = CW * 2; cv.height = CH * 2; const cx2 = cv.getContext("2d", { willReadFrequently: true });
function crop(src, x, y, w, h) { cx2.fillStyle = "#777"; cx2.fillRect(0, 0, cv.width, cv.height); cx2.imageSmoothingQuality = "high"; cx2.drawImage(src, x, y, w, h, 0, 0, cv.width, cv.height); return cx2.getImageData(0, 0, cv.width, cv.height) }
const sure = r => r && (r.score >= .62 || r.score >= .48 && r.margin >= .15);
// Recuadro: se mueve suave hacia la posición nueva; si salta mucho (otra carta), va directo
let shown = null, jumps = 0; const showQuad = (q, hit) => {
  if (q && shown) { const d = Math.max(...q.map((p, k) => Math.hypot(p[0] - shown[k][0], p[1] - shown[k][1]))); // un salto suelto es un borde mal cogido: se espera a que se repita
    if (d > 22 && ++jumps < 3) q = shown; else { if (d <= 22) jumps = 0; const f = d > 22 ? 1 : .4; if (f === 1) jumps = 0; q = q.map((p, k) => p.map((v, j) => { const e = v - shown[k][j]; return shown[k][j] + (Math.abs(e) < 1.2 ? 0 : e * f) })) } } else jumps = 0;
  shown = q || null; $("#quad").setAttribute("points", q ? q.map(p => p.map(v => v.toFixed(1)).join()).join(" ") : ""); $("#stage").classList.toggle("hit", !!hit);
};
const altsOf = r => r.top.slice(1).map(t => t.i);
// Junta los fotogramas: media del parecido del texto con cada candidata; pesan más los que se leen mejor
const WON = Symbol("carta que gana en cada fotograma");
const sum = (acc, r) => { if (r.text[0]) { const L = card(r.text[0][0]).lang; (acc[WON] ||= []).push(r.text.filter(x => card(x[0]).lang === L).reduce((a, b) => b[1] + 2 * b[2] > a[1] + 2 * a[2] ? b : a)[0]) } const w = Math.max(.05, r.text[0]?.[1] || 0) ** 2; for (const [i, s, f] of r.text) { const a = acc[i] ||= { s: 0, f: 0, w: 0 }; a.s += s * w; a.f += (s + 2 * f) * w; a.w += w } };
// Primero el idioma, por el texto; después el set, por el número y el código del pie
function verdict(acc) {
  const l = Object.entries(acc).map(([i, a]) => ({ i: +i, s: a.s / a.w, f: a.f / a.w, L: card(+i).lang })).sort((a, b) => b.s - a.s), top = l[0], o = l.find(x => x.L !== top.L), m = l.filter(x => x.L === top.L).sort((a, b) => b.f - a.f);
  // seguro con ventaja clara; o con ventaja pequeña si cinco fotogramas o más han dicho todos lo mismo
  const won = acc[WON] || [], gap = o ? top.s - o.s : 1, many = won.length >= 5, same = many && won.every(i => card(i).lang === top.L), lead = m[1] ? m[0].f - m[1].f : 1;
  return { i: m[0].i, lang: !o || top.s > .3 && (gap >= .05 || same && gap >= .02), set: lead >= .07 || many && lead >= .03 && won.every(i => i === m[0].i) };
}
const jpg = c => new Promise(r => c.toBlob(r, "image/jpeg", .82));
const put = (r, v, c) => { add(v.i, altsOf(r), !v.lang ? "lang" : !v.set ? "art" : "", jpg(c)); return card(v.i) };

// Avisa de la carta apuntada, con su precio en cuanto llegue (si llega)
let eurKey = "", eurNow = "";
function tell(c, ms) {
  const k = keyOf(c.i), t = `${c.nm} · ${c.no} · ${FLAG[c.lang]}`, w = e => e ? `${t} · ${e}` : t, first = w(eurNow = priceNow(eurKey = k)); say(first, ms);
  price(k, true).then(e => { if (!e || eurKey !== k || e === eurNow) return; eurNow = e; for (const m of [$("#msg"), $("#note")]) if (!m.hidden && m.textContent === first) return say(w(e), 2500) });
}

/* ---------- 1 carta o una hoja de binder ---------- */
let grid = null, base = [], page = null; // rejilla elegida, sus huecos de guía y lo visto en cada uno
const MASK = $("#mask").getAttribute("d"), GD = $("#gd").getAttribute("d");
const settled = c => { const v = verdict(c.acc); return c.hits >= 2 && v.lang && v.set || c.hits >= 4 };
const size = () => grid ? { width: { ideal: 1920 }, height: { ideal: 1080 } } : { width: { ideal: 1280 }, height: { ideal: 720 } }; // con 16 cartas en la imagen hacen falta más píxeles
function setGrid(g) {
  grid = parseGrid(g); base = grid ? cells(grid) : []; page = grid && sheet(base.length, settled, sum); found = {}; at = base; helper();
  try { sessionStorage.setItem(LS + "-grid", grid ? g : "") } catch { }
  if (grid) try { localStorage.setItem(LS + "-size", g) } catch { }
  for (const b of $("#mode").querySelectorAll("[data-g]")) b.setAttribute("aria-pressed", (b.dataset.g === "binder") === !!grid);
  const { cols: c, rows: r } = grid || parseGrid(lastSize()); $("#size b").textContent = grid ? `${c}×${r}` : "M×N"; $("#size").setAttribute("aria-label", grid ? `Binder: ${c} columnas por ${r} filas` : "Binder: elegir columnas y filas");
  $("#size path").setAttribute("d", cells({ cols: c, rows: r }).map(h => `M${12.5 - c * 2.5 + h.c * 5} ${14.5 - r * 3.5 + h.r * 7}h4v6h-4z`).join(""));
  const f = n => n.toFixed(1), box = ({ x, y, w }) => { const h = w * 335 / GW, r = w * .055, X = x - w / 2, Y = y - h / 2; return `M${f(X + r)} ${f(Y)}h${f(w - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(r)}v${f(h - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(r)}h${f(2 * r - w)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(-r)}v${f(2 * r - h)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r)}Z` };
  $("#gd").setAttribute("d", grid ? base.map(box).join("") : GD); $("#mask").setAttribute("d", grid ? `M0 0H${CW}V${CH}H0Z` + base.map(box).join("") : MASK);
  $("#cells").innerHTML = base.map(() => "<polygon/>").join(""); $("#stage").classList.toggle("grid", !!grid); $("#stage").classList.remove("hit"); showQuad();
}
async function useGrid(g) {
  loopId++; setGrid(g); held = 0; say(""); const t = stream?.getVideoTracks()[0]; if (!run || !t) return;
  await t.applyConstraints({ ...size(), frameRate: { ideal: 24, max: 30 } }).catch(() => { }); if (stream?.getVideoTracks()[0] !== t || !run || picking) return; setZoom(zoom); loop(++loopId);
}
function lastSize() { let g; try { g = localStorage.getItem(LS + "-size") } catch { } return parseGrid(g) ? g : "3x3" } // la hoja usada la última vez; si no, la más común
$("#mode").onclick = e => { // «Binder» abre siempre el tamaño, con el último ya marcado
  const b = e.target.closest("button"); if (!b) return; if (picking) { closePick(!!b.dataset.g); if (b.dataset.g) return }
  if (!b.dataset.g) { if (grid) useGrid(""); return }
  if (!grid) useGrid(lastSize()); openPick();
};
// Tamaño de la hoja: se arrastra el dedo (o se toca) sobre una plantilla de 4 × 4, como al insertar una tabla. Mientras se elige no se escanea
let picking = null; const P = $("#pick"), PG = $("#pickG"); // picking: {cols, rows, id: puntero que arrastra}
PG.innerHTML = Array.from({ length: 16 }, (_, i) => { const c = i % 4 + 1, r = (i >> 2) + 1, no = c < 2 || r < 2; return `<button type="button" data-g="${c}x${r}" ${no ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${c} columnas por ${r} filas"`}><i></i></button>` }).join("");
function paintPick() { const { cols, rows } = picking; $("#pickN").textContent = `${cols}×${rows}`; [...PG.children].forEach((b, i) => b.classList.toggle("on", i % 4 < cols && (i >> 2) < rows)) }
function openPick() { loopId++; picking = { ...grid }; P.hidden = false; $("#size").setAttribute("aria-expanded", true); paintPick(); PG.querySelector(`[data-g="${grid.cols}x${grid.rows}"]`).focus({ preventScroll: true }) }
function closePick(go = true) { if (!picking) return; picking = null; P.hidden = true; $("#size").setAttribute("aria-expanded", false); if (go && run) loop(++loopId) } // sin elegir: sigue como estaba
function choose() {
  const { cols, rows } = picking, a = PG.getBoundingClientRect(), s = $("#stage").getBoundingClientRect(), k = CW / s.width, same = cols === grid.cols && rows === grid.rows; closePick(same); if (same) return; useGrid(`${cols}x${rows}`);
  // la parte elegida de la plantilla crece hasta llenar el recuadro
  const f = base[0], l = base.at(-1), x = f.x - f.w / 2, y = f.y - f.w * .7, W = l.x + l.w / 2 - x, H = l.y + l.w * .7 - y;
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches) $("#gd").animate?.([{ transformOrigin: "0 0", transform: `translate(${(a.left - s.left) * k}px,${(a.top - s.top) * k}px) scale(${a.width * k * cols / 4 / W},${a.height * k * rows / 4 / H}) translate(${-x}px,${-y}px)` }, { transformOrigin: "0 0", transform: "none" }], { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" });
}
const pickAt = e => { const b = PG.getBoundingClientRect(), n = (v, size) => Math.max(2, Math.min(4, Math.ceil(v / size * 4))), cols = n(e.clientX - b.left, b.width), rows = n(e.clientY - b.top, b.height); if (cols !== picking.cols || rows !== picking.rows) { Object.assign(picking, { cols, rows }); paintPick(); navigator.vibrate?.(8) } };
P.addEventListener("pointerdown", e => { if (!picking || picking.id !== undefined || e.button) return; if (!PG.contains(e.target)) return void (picking.out = true); e.preventDefault(); picking.id = e.pointerId; P.setPointerCapture(e.pointerId); pickAt(e) });
P.addEventListener("pointermove", e => { if (picking?.id === e.pointerId) pickAt(e) });
P.addEventListener("pointerup", e => { if (picking?.id === e.pointerId) { pickAt(e); choose() } });
P.addEventListener("pointercancel", e => { if (picking?.id === e.pointerId) { picking = { ...grid }; paintPick() } });
P.addEventListener("click", e => { if (picking?.out) return closePick(); const g = !e.detail && picking && parseGrid(e.target.closest("[data-g]")?.dataset.g); if (g) { Object.assign(picking, g); choose() } }); // sin puntero: teclado o lector de pantalla
P.addEventListener("keydown", e => { if (e.key === "Escape") { closePick(); $("#size").focus() } });
PG.addEventListener("focusin", e => { const g = parseGrid(e.target.dataset.g); if (g && picking && picking.id === undefined) { Object.assign(picking, g); paintPick() } });
// Dónde está ahora cada hueco: la guía corregida con las cartas encontradas hace poco y con lo que se ha movido la mano desde entonces
let found = {}, at = [], mot = { x: 0, y: 0 }, key = null; // found[i]: {q: recuadro en la imagen, m: movimiento acumulado al verlo, t}
const TW = CW >> 2, TH = CH >> 2, mini = document.createElement("canvas"); mini.width = TW; mini.height = TH; const mx = mini.getContext("2d", { willReadFrequently: true });
const now4 = f => f.q.map(([x, y]) => [x + mot.x - f.m.x, y + mot.y - f.m.y]);
function place() {
  const all = Object.entries(found), t = performance.now(), late = all.filter(([, f]) => t - f.t < 4000), use = late.length >= 3 ? late : all, k = base[0].w * .5;
  at = predict(base, Object.fromEntries(use.map(([i, f]) => [i, now4(f)]))).map((c, i) => ({ ...c, x: Math.max(base[i].x - k, Math.min(base[i].x + k, c.x)), y: Math.max(base[i].y - k, Math.min(base[i].y + k, c.y)) }));
}
function follow() { // en cada imagen de la cámara
  mx.drawImage(live, 0, 0, TW, TH); const d = mx.getImageData(0, 0, TW, TH).data, g = new Uint8Array(TW * TH); for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] + 2 * d[i * 4 + 1] + d[i * 4 + 2]) >> 2;
  if (key) { const s = shift(key.g, g, TW, TH); mot = { x: key.x + s.x * 4, y: key.y + s.y * 4 }; if (Math.hypot(s.x, s.y) > 2.5 || s.d > 12) key = { g, ...mot } } else key = { g, ...mot };
  place(); drawCells();
}
function drawCells() {
  [...$("#cells").children].forEach((p, i) => {
    const f = found[i], c = page.cells[i], wait = !c.lock && !f && page.cells.some(x => x.noted); // tras apuntar la hoja, los huecos que no se han reconocido
    const q = f ? toPage(f.c, at[i]) : wait || c.lock ? toPage(guide(), at[i]) : null;
    p.setAttribute("points", q ? q.map(v => v.map(n => n.toFixed(1)).join()).join(" ") : ""); p.setAttribute("class", c.lock ? "ok" : wait ? "lost" : "");
  });
}
// Recorte de un hueco, de la cámara o de una foto. view: qué trozo de la imagen se ve (x, y, escala)
const cellCrop = (src, view, cell) => { const [x, y, w, h] = area(cell); return crop(src, view.x + x * view.k, view.y + y * view.k, w * view.k, h * view.k) };
const camView = () => { const vw = V.videoWidth, vh = V.videoHeight, k = Math.min(vw / CW, vh / CH) / cut; return { x: (vw - CW * k) / 2, y: (vh - CH * k) / 2, k } };
// Apunta varias cartas de una vez, con un solo «Deshacer»
function addPage(cs) {
  const old = list.map(x => ({ ...x })); [...cs].reverse().forEach(c => { const v = verdict(c.acc); note(v.i, altsOf(c.r), !v.lang ? "lang" : !v.set ? "art" : "", c.snap) });
  lastShot = null; lastP = ""; open = -1; save(); paint(new Set(cs.map(c => verdict(c.acc).i)).size); beep(); return () => { list = old; open = -1; save(); paint() };
}
const added = (n, left) => `${n} ${n === 1 ? "carta apuntada" : "cartas apuntadas"}.${left ? ` ${left} ${left === 1 ? "hueco" : "huecos"} sin reconocer.` : ""}`;
async function gridLoop(me) {
  if (page.photo) page = sheet(base.length, settled, sum); // venía de una foto suelta
  const S = page, N = base.length, busy = new Set(); let fresh = performance.now(), good = fresh, turned = S.turned, idle = false, calm = null; found = {}; at = base; key = null;
  const lane = async k => {
    while (me === loopId) {
      const t = performance.now(), w = team[k]; if (!w || !V.videoWidth || !ready) { if (!k) { hint(ready ? "Esperando a la cámara…" : "Cargando las cartas (8 MB la primera vez)…"); fresh = good = t } await tick(200); continue }
      if (t - fresh > IDLE) return me === loopId && pause("Cámara apagada para no gastar batería. Pulsa «Seguir» para continuar.");
      const i = S.pick(busy); if (i < 0 || idle && k && !moved(look(), calm)) { await tick(200); continue } busy.add(i);
      const cell = at[i], m = mot, f = found[i], { r } = await askCell(w, cellCrop(V, camView(), cell), f ? toCell(now4(f), cell) : null); busy.delete(i); if (me !== loopId) return;
      const now = performance.now(), q = r.q && toPage(r.q, cell), ok = sure(r) && fits(q, cell), c = S.cells[i], was = c.lock;
      if (ok) { found[i] = { q, c: r.q, m, t: now }; good = now } else if (f && now - f.t > 2500) delete found[i];
      S.see(i, ok ? r.top[0].g + 1 : 0, r, now); place();
      if (c.lock && !c.noted && (!was || !c.snap)) { fresh = now; cellCrop(V, camView(), at[i]); c.snap = jpg(cv) }
      if (now - good > 2500) { found = {}; at = base; key = null; good = now } // se ha perdido la hoja: se vuelve a la guía
      if (S.turned !== turned) { turned = S.turned; fresh = now }
      const { add, again } = S.due(now), n = S.cells.filter(x => x.lock).length, done = S.cells.some(x => x.noted) && !S.cells.some(x => x.lock && !x.noted);
      if (add.length) { fresh = now; const undo = addPage(add); say(added(add.length, N - n), 6000, () => { undo(); S.last = [] }) }
      else if (again) say("Esta hoja ya está apuntada. Pasa a la siguiente.", 2500);
      else hint(done ? "Hoja apuntada. Pasa a la siguiente." : n ? `${n} de ${N}. Mantén el móvil quieto…` : Object.keys(found).length ? "Leyendo las cartas. Mantén el móvil quieto…" : now - fresh < 5000 ? "Encaja la hoja en la cuadrícula…" : "No reconozco las cartas. Encaja cada una en su hueco, con luz y sin reflejos.");
      if (done !== idle) calm = done ? look() : null; idle = done; $("#stage").classList.toggle("hit", done); await tick(done && !moved(look(), calm) ? 250 : 20);
    }
  };
  await Promise.all([lane(0), lane(1)]);
}
async function gridPhoto(b) {
  const me = ++loopId, w = b.width, h = b.height, N = base.length, S = page = Object.assign(sheet(N, () => true, sum), { photo: true }), c = $("#still"), cx = c.getContext("2d"); let best = null; found = {}; at = base; mot = { x: 0, y: 0 };
  c.hidden = false; view("cam"); held = 0; $("#stage").classList.remove("hit");
  const show = v => { cx.fillStyle = "#171214"; cx.fillRect(0, 0, CW * 2, CH * 2); cx.drawImage(b, v.x, v.y, CW * v.k, CH * v.k, 0, 0, CW * 2, CH * 2) };
  for (const z of [1, .86, .74]) { // la hoja llena la foto, o hay algo de mesa alrededor
    const k = Math.max(w / CW, h / CH) * z, v = { x: (w - CW * k) / 2, y: (h - CH * k) / 2, k }, got = {}; let cs = base; show(v); found = {}; at = base; drawCells();
    for (let pass = 0, had = -1; pass < 5 && Object.keys(got).length < N && Object.keys(got).length > had; pass++) { // cada carta encontrada ayuda a colocar las que faltan
      had = Object.keys(got).length; const todo = base.map((_, i) => i).filter(i => !got[i]);
      await Promise.all(team.map(async wk => { while (todo.length) { const i = todo.shift(), cell = cs[i], { r } = await askCell(wk, cellCrop(b, v, cell), null); if (me !== loopId) return; const q = r.q && toPage(r.q, cell); if (sure(r) && fits(q, cell)) got[i] = { r, q }; say(`Mirando la hoja… ${Object.keys(got).length} de ${N}`) } })); if (me !== loopId) return;
      cs = predict(base, Object.fromEntries(Object.entries(got).map(([i, g]) => [i, g.q])));
    }
    if (!best || Object.keys(got).length > Object.keys(best.got).length) best = { got, v, cs }; if (Object.keys(got).length * 2 >= N) break;
  }
  const { got, v, cs } = best, n = Object.keys(got).length; show(v); at = cs; found = {};
  for (const [i, { r, q }] of Object.entries(got)) { S.see(+i, r.top[0].g + 1, r, 0); found[i] = { q, c: toCell(q, cs[i]), m: mot, t: 0 }; cellCrop(b, v, cs[i]); S.cells[i].snap = jpg(cv) }
  if (!n) { drawCells(); return say("No reconozco las cartas. Haz la foto de frente, con la hoja llenando la imagen y sin reflejos.", 8000) }
  const undo = addPage(S.cells.filter(c => c.lock)); S.cells.forEach(c => c.noted = c.lock); drawCells(); say(added(n, N - n), 8000, undo);
}

/* ---------- cámara ---------- */
const V = $("#video"); let stream, run = false, loopId = 0;
// Ayuda con el permiso: los pasos dependen del móvil y del navegador. Se abre sola, y no se va, cuando la cámara está denegada
const UA = navigator.userAgent, iOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), chromeApp = /CriOS/.test(UA) || (/Chrome\//.test(UA) && !/SamsungBrowser|EdgA|OPR\/|; wv\)/.test(UA));
const AGAIN = "Vuelve aquí y toca «Abrir la cámara». Si sigue igual, cierra HoloAlbum del todo y ábrela otra vez.";
const STEPS = iOS ? chromeApp ? ["Abre los Ajustes del iPhone → Apps → Chrome y activa «Cámara».", AGAIN]
    : ["Abre los Ajustes del iPhone → Apps → Safari → Cámara y elige «Preguntar» o «Permitir».", "Si usas Safari, toca también el botón que hay junto a la dirección, busca «Cámara» y elige «Permitir». Puede estar dentro de «···».", AGAIN]
  : /Android/.test(UA) ? chromeApp ? ["Abre Chrome y toca ⋮ → Configuración → Configuración de sitios → Cámara.", "Si holoalbum.carlosvj.com sale en «Bloqueado», tócalo y elige «Permitir».", "Si no sale, abre los Ajustes del móvil → Aplicaciones → Chrome → Permisos → Cámara y permítela.", AGAIN]
    : ["Abre los ajustes de tu navegador, busca los permisos de los sitios web y permite la cámara a holoalbum.carlosvj.com.", "Abre los Ajustes del móvil → Aplicaciones → tu navegador → Permisos → Cámara y permítela.", AGAIN]
  : ["Toca el icono que hay junto a la dirección de la web y permite la cámara.", "Si no sale, mira en los ajustes de privacidad del ordenador que tu navegador pueda usar la cámara.", "Recarga la página y pulsa «Abrir la cámara»."];
$("#camhelp ol").replaceChildren(...STEPS.map(t => Object.assign(document.createElement("li"), { textContent: t })));
async function noCam() {
  try { localStorage.removeItem(LS + "-cam") } catch { }
  const st = await navigator.permissions?.query({ name: "camera" }).then(p => p.state).catch(() => "");
  view("home"); $("#camhelp").open = true; // «prompt»: se cerró la pregunta sin contestar, y el navegador puede volver a hacerla
  say(st === "prompt" ? "Falta tu permiso. Toca otra vez «Abrir la cámara» y elige «Permitir». Si no te pregunta, sigue estos pasos." : "La cámara está bloqueada. Sigue estos pasos para activarla, o usa una foto.");
  $("#camhelp").scrollIntoView({ block: "nearest" });
}
let opening = false; // un segundo toque mientras el navegador pide permiso no abre otra cámara
async function start() { if (opening) return; opening = true; try { await open1() } finally { opening = false } }
async function open1() {
  beepUnlock(); held = 0; say("Abriendo la cámara…");
  if (!navigator.mediaDevices?.getUserMedia) return say("Este navegador no deja usar la cámara. Abre HoloAlbum en Chrome o Safari, o usa una foto.");
  let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, ...size(), frameRate: { ideal: 24, max: 30 } } }) }
  catch (e) { return e.name === "NotAllowedError" ? noCam() : say("No se ha podido abrir la cámara. Puedes usar una foto.", 7000) }
  $("#camhelp").open = false; view("cam"); try { localStorage.setItem(LS + "-cam", 1) } catch { } live.hidden = false; stream?.getTracks().forEach(t => t.stop()); stream = st;
  if (document.hidden) return pause(OFF); // se ha salido mientras se abría
  st.getVideoTracks()[0].addEventListener("ended", () => { if (stream === st) pause(OFF) });
  V.srcObject = st; await V.play().catch(() => { }); if (stream !== st) return; setupZoom(); held = 0; resume();
}
/* ---------- zoom: con la cámara si el navegador deja; si no, recortando la imagen ---------- */
let zoom = 1, cut = 1, cap = null, zBusy = false;
const ZMAX = 4;
function setupZoom() { const t = stream.getVideoTracks()[0], c = t.getCapabilities?.().zoom; cap = c?.max > 1 ? { t, max: c.max, min: Math.max(1, c.min || 1) } : null; cut = 1; setZoom(zoom) }
function setZoom(v) { zoom = Math.max(1, Math.min(ZMAX, v)); $("#zoom").textContent = (Math.round(zoom * 10) / 10).toLocaleString("es") + "×"; applyZoom() }
async function applyZoom() { // de una en una: al pellizcar llegan muchas seguidas. Lo que la cámara no alcance, se recorta
  if (!cap) { cut = zoom; return } if (zBusy) return; zBusy = true;
  for (let v = 0; v !== zoom && cap;) { v = zoom; const h = Math.max(cap.min, Math.min(cap.max, v)); try { await cap.t.applyConstraints({ ...(grid ? size() : {}), advanced: [{ zoom: h }] }); cut = Math.max(1, v / h) } catch { cap = null; cut = zoom } }
  zBusy = false;
}
$("#zoom").onclick = () => setZoom(zoom < 1.45 ? 1.5 : zoom < 1.95 ? 2 : zoom < 2.95 ? 3 : 1);
{ const st = $("#stage"), gap = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); let from = 0, at = 1;
  const on = () => stream && run && !picking;
  st.addEventListener("touchstart", e => { if (e.touches.length === 2 && on()) { from = gap(e); at = zoom; e.preventDefault() } }, { passive: false });
  st.addEventListener("touchmove", e => { if (e.touches.length === 2 && on()) { e.preventDefault(); if (from) setZoom(at * gap(e) / from) } }, { passive: false });
  st.addEventListener("touchend", e => { if (e.touches.length < 2) from = 0 });
  for (const g of ["gesturestart", "gesturechange"]) st.addEventListener(g, e => { if (on()) e.preventDefault() }); // Safari: que no amplíe la página
  st.addEventListener("wheel", e => { if (e.ctrlKey && on()) { e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY / 200)) } }, { passive: false }); }
const beepUnlock = () => { try { ac ||= new AudioContext(); ac.resume() } catch { } };
function resume() { closePick(false); run = true; $("#stage").classList.add("live"); $("#pause").textContent = "Pausar"; $("#zoom").hidden = false; paintLive(); loop(++loopId) }
// Pausar apaga la cámara de verdad (el punto verde del móvil desaparece); se queda la última imagen
const OFF = "Cámara apagada. Pulsa «Seguir» para continuar.";
function pause(why = "En pausa, con la cámara apagada") {
  run = false; loopId++; $("#stage").classList.remove("live"); $("#pause").textContent = "Seguir"; $("#zoom").hidden = true; showQuad(); if (grid) { found = {}; drawCells() }
  stream?.getTracks().forEach(t => t.stop()); stream = null; cap = null; V.srcObject = null; ac?.suspend?.().catch(() => { }); held = 0; say(why);
}
const frame = z => { const vw = V.videoWidth, vh = V.videoHeight, k = Math.min(vw / CW, vh / CH) * z / cut; return crop(V, (vw - CW * k) / 2, (vh - CH * k) / 2, CW * k, CH * k) };
// Lo que se ve es el mismo recorte que se analiza, pintado aquí a mano: así el recuadro cae siempre sobre la carta.
// (En iPhone, el propio <video> en vertical se pintaba más pequeño que su hueco y el recuadro salía descolocado.)
const live = $("#still"), lx = live.getContext("2d"); live.width = CW * 2; live.height = CH * 2;
const nextFrame = f => V.requestVideoFrameCallback ? V.requestVideoFrameCallback(f) : setTimeout(f, 42); // solo cuando hay imagen nueva
let painting = 0; function paintLive(me = ++painting) {
  if (!run || me !== painting) return; nextFrame(() => paintLive(me)); if (!V.videoWidth) return;
  const vw = V.videoWidth, vh = V.videoHeight, k = Math.min(vw / CW, vh / CH) / cut; lx.drawImage(V, (vw - CW * k) / 2, (vh - CH * k) / 2, CW * k, CH * k, 0, 0, live.width, live.height);
  if (grid) follow();
}
// ¿Ha cambiado la imagen? Se mira en miniatura, que no cuesta nada, para no analizar dos veces lo mismo
const tiny = document.createElement("canvas"); tiny.width = 24; tiny.height = 31; const tx = tiny.getContext("2d", { willReadFrequently: true });
const look = () => { tx.drawImage(live, 0, 0, 24, 31); const d = tx.getImageData(0, 0, 24, 31).data, o = new Uint8Array(24 * 31); for (let i = 0; i < o.length; i++) o[i] = (d[i * 4] + 2 * d[i * 4 + 1] + d[i * 4 + 2]) >> 2; return o };
const moved = (a, b) => { if (!a || !b) return true; let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length > 5 };
const best = document.createElement("canvas"); best.width = CW * 2; best.height = CH * 2; const bx = best.getContext("2d"); // el fotograma más nítido de la carta que se está mirando
const IDLE = 60e3; // sin cartas nuevas durante un minuto, se apaga
let kept = 0; // al seguir tras una pausa, la carta que ya se apuntó no se repite
async function loop(me) {
  if (grid) return gridLoop(me);
  let z = 1, last = 0, hits = 0, blur = 0, top = 0, acc = {}, told = 0, since = performance.now(), fresh = since, seen = null, tries = 0, at = 0;
  let done = kept, away = 0, other = 0, r = null; // done: último dibujo añadido · away: desde cuándo no hay carta delante · other: fotogramas seguidos con otra
  const say4 = now => { if (r && (now - since < 4500 || now - told > 3000)) { told = now; hint(why(r, now - since)) } };
  while (me === loopId) {
    if (!V.videoWidth || !ready) { hint(ready ? "Esperando a la cámara…" : "Cargando las cartas (8 MB la primera vez)…"); since = fresh = performance.now(); await tick(200); continue }
    const t0 = performance.now(); if (t0 - fresh > IDLE) return pause("Cámara apagada para no gastar batería. Pulsa «Seguir» para continuar.");
    // Imagen quieta y ya mirada (con los dos tamaños): se espera a que cambie, con un repaso cada pocos segundos
    const pic = look(); if (!hits && !blur) { if (moved(pic, seen)) { seen = pic; tries = 0 } else if (tries >= 2 && t0 - at < 3000) { if (!done || away) say4(t0); await tick(150); continue } }
    tries++; at = t0;
    ({ r } = await ask([frame(z)], z)); if (me !== loopId) return;
    const q = r.q?.map(([x, y]) => [CW / 2 + (x - CW / 2) * z, CH / 2 + (y - CH / 2) * z]), ok = sure(r), art = ok ? r.top[0].g + 1 : 0, now = performance.now();
    // la misma carta solo vuelve a contar si se ha retirado de verdad (casi un segundo sin verla): un movimiento o un reflejo no la duplican
    if (done && r.top[0]?.g + 1 === done) { if (away && now - away > 900) done = 0; away = 0 } else away ||= now; // aunque se vea mal, si se parece a la misma no se ha retirado
    if (done && art === done) { other = 0; since = now; last = 0; showQuad(q, true); hint(eurNow ? `Añadida · ${eurNow}. Pasa a la siguiente.` : "Añadida. Pasa a la siguiente."); await tick(300); continue }
    if (!ok || done && ++other < 2) {
      z = ok ? z : z === 1 ? .77 : 1; if (!ok) other = 0; last = 0; hits = blur = 0; acc = {}; showQuad(); // alterna: carta al tamaño del marco o más lejos
      say4(now); await tick(ok || r.score > .4 ? 60 : now - since < 4500 ? 180 : 400); continue;
    }
    if (art !== last) { last = art; hits = blur = top = 0; acc = {} } showQuad(q, false);
    if (r.sharp > top) { top = r.sharp; bx.drawImage(cv, 0, 0) } // cv: el recorte que se acaba de analizar
    // Imagen movida: se espera a una nítida; si tras unas cuantas no llega (poca luz, cámara que no enfoca), se usa lo que haya
    if ((r.sharp < .12 || r.sharp < top * .6) && ++blur <= 8) { hint("Imagen movida: sujeta el móvil un momento…"); await tick(40); continue }
    hits++; sum(acc, r);
    const v = verdict(acc), n = card(r.top[0].i).nm; hint(hits < 3 ? "Reconociendo…" : `${n}: ${v.lang ? "mirando el número" : "mirando el idioma"}, no la muevas…`);
    if (hits >= 3 && v.lang && (v.set || hits >= 7) || hits >= 9) { const c = put(r, v, best); done = kept = art; other = away = hits = blur = 0; since = fresh = now; showQuad(q, true); beep(); tell(c, 1500) }
    await tick(30);
  }
}
// Qué está pasando mientras no la reconoce; pasados unos segundos, la causa más probable
function why(r, ms) {
  if (ms < 4500) return r.score > .4 ? "Casi… no la muevas" : "Buscando una carta…";
  if (r.seen < 22) return "No veo los bordes de la carta. Ponla entera dentro del marco, sobre un fondo de otro color.";
  if (r.score > .4) return "Veo una carta, pero no estoy seguro. Evita el reflejo o acércala un poco.";
  return $("#lang").value ? `No la reconozco. ¿Seguro que está en ${$("#lang").selectedOptions[0].text.toLowerCase()}? Si lo está, puede que su set no esté en la app.` : "No la reconozco. Prueba con más luz y sin reflejos; si sigue igual, puede que su set no esté en la app.";
}
const tick = ms => new Promise(r => setTimeout(r, ms));
$("#start").onclick = start;
$("#pause").onclick = () => { closePick(false); run ? pause() : start() };
$("#close").onclick = () => { closePick(false); pause(); view("home") };
addEventListener("pointerdown", () => beepUnlock(), { once: true }); // si la cámara se abrió sola, el pitido necesita un primer toque
// Al salir (otra app, otra pestaña, bloquear el móvil, volver a HoloAlbum) la cámara se apaga y no se vuelve a encender sola
document.addEventListener("visibilitychange", () => { if (document.hidden && stream) pause(OFF) });
addEventListener("pagehide", () => { if (stream) pause(OFF) });

/* ---------- foto suelta: prueba varios tamaños de carta ---------- */
async function photo(e) {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  closePick(false); if (run) pause(); let b; try { b = await createImageBitmap(f, { imageOrientation: "from-image" }) } catch { return say("No se ha podido leer la foto.", 5000) }
  if (grid) return gridPhoto(b);
  const w = b.width, h = b.height, fit = Math.min(w / GW, h / 335), crops = [], geo = [];
  for (const z of [1, .84, .7, .58, .48, .4, .33]) { const k = fit * z, x = (w - CW * k) / 2, y = (h - CH * k) / 2; geo.push([x, y, CW * k, CH * k]); crops.push(crop(b, x, y, CW * k, CH * k)) }
  const c = $("#still"); c.hidden = false; view("cam"); held = 0; say("Buscando la carta…");
  const cx = c.getContext("2d"), show = n => { cx.fillStyle = "#171214"; cx.fillRect(0, 0, CW * 2, CH * 2); cx.drawImage(b, ...geo[n], 0, 0, CW * 2, CH * 2) }; show(0); showQuad();
  const { r } = await ask(crops); show(r.n);
  if (!sure(r)) return say("No la reconozco. Prueba con la carta más centrada y sin reflejos, o puede que su set no esté en la app.", 8000);
  const acc = {}; sum(acc, r); const c1 = put(r, verdict(acc), c); showQuad(r.q, true); beep(); tell(c1, 3000);
}
$("#file").onchange = $("#file2").onchange = photo;

/* ---------- guardar la foto con la que se decidió la última carta; si hace rato de eso, lo que se ve ahora ---------- */
// En binder, la hoja entera con todos sus píxeles
const whole = () => { const v = camView(), c = document.createElement("canvas"); c.width = CW * v.k; c.height = CH * v.k; c.getContext("2d").drawImage(V, v.x, v.y, c.width, c.height, 0, 0, c.width, c.height); return jpg(c) };
$("#shot").onclick = async () => sharePhoto(grid ? await (run && V.videoWidth ? whole() : jpg(live)) : lastShot && (!run || performance.now() - lastAt < 15e3) ? lastShot : await jpg(live));

$("#lang").value = (() => { try { return localStorage.getItem(LS + "-lang") || "" } catch { return "" } })();
$("#lang").onchange = e => { try { localStorage.setItem(LS + "-lang", e.target.value) } catch { } };
$("#menu").onclick = () => { try { sessionStorage.setItem("pa-menu", 1) } catch { } }; // la app lo abre al cargar
setGrid((() => { try { return sessionStorage.getItem(LS + "-grid") } catch { } })()); paint(); if (list.length) save(); tidyPhotos();
// Si la cámara ya se ha usado aquí, se abre directamente al entrar en «Escanear»; no al volver atrás ni al recargar
if (performance.getEntriesByType("navigation")[0]?.type === "navigate") {
  const st = await navigator.permissions?.query({ name: "camera" }).then(p => p.state).catch(() => ""); let used; try { used = localStorage.getItem(LS + "-cam") } catch { }
  if (st !== "denied" && (st === "granted" || used) && !document.hidden) start();
}
// «‹» vuelve a la página de la app desde la que se entró; si se abrió directamente, va a Inicio
document.querySelector("#mback").addEventListener("click", e => {
  if (history.length > 1 && document.referrer.startsWith(new URL("..", location.href).href) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); history.back() }
});

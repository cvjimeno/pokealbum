// Prueba del escáner: página suelta, no está enlazada desde la app ni toca la colección.
import { CW, CH, GW } from "./core.js";
const $ = s => document.querySelector(s), LS = "pa-escaner", FLAG = { ES: "🇪🇸 ES", EN: "🇬🇧 EN", JP: "🇯🇵 JP", KR: "🇰🇷 KR" };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const DB = await fetch("cartas.json?v=1").then(r => r.json());
const card = i => { const [s, id, nm, no, rar, img] = DB.cards[i]; return { i, s, id, nm, no, rar, img, set: DB.sets[s][0], lang: DB.sets[s][1] } };
const keyOf = i => DB.cards[i][0] + ":" + DB.cards[i][1], byKey = new Map(DB.cards.map((_, i) => [keyOf(i), i]));
$("#sets").textContent = Object.values(DB.sets).map(([n, l]) => `${n} (${l})`).join(" · ");

/* ---------- lista ---------- */
let list = [], open = -1; // [{k, n, alts:[claves], doubt}]
try { list = JSON.parse(localStorage.getItem(LS) || "[]").filter(x => byKey.has(x.k)) } catch { }
const save = () => { try { localStorage.setItem(LS, JSON.stringify(list)) } catch { } };
const name = c => `${c.nm} · ${c.no}`;
function paint(fresh = -1) {
  $("#total").textContent = list.reduce((n, x) => n + x.n, 0); $("#unit").textContent = list.length === 1 && list[0].n === 1 ? "carta" : "cartas"; $("#empty").hidden = !!list.length; $("#copy").disabled = $("#clear").disabled = !list.length;
  $("#list").innerHTML = list.map((x, j) => {
    const c = card(byKey.get(x.k)), tw = x.tw.map(k => card(byKey.get(k)));
    return `<li data-j="${j}" class="${j === fresh ? "new" : ""}"><img src="${esc(c.img)}" alt="" loading="lazy"><div><b>${esc(name(c))}</b><small>${FLAG[c.lang]} · ${esc(c.set)}${c.rar ? " · " + esc(c.rar) : ""}</small>${x.doubt ? `<small class="warn">${x.doubt === "lang" ? "Comprueba el idioma" : "Compruébala: hay otra muy parecida"}</small>` : ""}<button class="lnk" data-a="fix" aria-expanded="${open === j}">Corregir</button></div>
      <div class="qty"><button data-a="less" aria-label="Quitar una">−</button><span>${x.n}</span><button data-a="more" aria-label="Añadir una">+</button></div>
      ${open === j ? `<div class="fix">${tw.length > 1 ? tw.map(t => `<button data-k="${esc(keyOf(t.i))}" aria-pressed="${t.i === c.i}">${FLAG[t.lang]}</button>`).join("") : ""}${x.alts.map(k => card(byKey.get(k))).filter(a => !x.tw.includes(keyOf(a.i))).map(a => `<button class="alti" data-k="${esc(keyOf(a.i))}" data-alt="1"><img src="${esc(a.img)}" alt="">${esc(name(a))}</button>`).join("")}</div>` : ""}</li>`;
  }).join("");
}
const twinsOf = k => { const c = card(byKey.get(k)), b = c.s.replace(/(es|kr)$/, ""); return [b, b + "es", b + "kr"].map(s => s + ":" + c.id).filter(t => byKey.has(t)) };
function add(i, alts, doubt) {
  const k = keyOf(i), at = list.findIndex(x => x.k === k); let x;
  if (at >= 0) { x = list.splice(at, 1)[0]; x.n++ } else x = { k, n: 1, tw: twinsOf(k), alts: alts.map(keyOf), doubt };
  list.unshift(x); open = -1; save(); paint(0);
}
$("#list").addEventListener("click", e => {
  const b = e.target.closest("button"), j = +e.target.closest("li")?.dataset.j, x = list[j]; if (!b || !x) return;
  if (b.dataset.a === "fix") open = open === j ? -1 : j;
  else if (b.dataset.a === "more") x.n++;
  else if (b.dataset.a === "less") { if (!--x.n) { list.splice(j, 1); open = -1 } }
  else if (b.dataset.k) { const o = list.find(y => y !== x && y.k === b.dataset.k); if (o) { o.n += x.n; list.splice(j, 1) } else { if (b.dataset.alt) { x.alts.push(x.k); x.tw = twinsOf(b.dataset.k) } x.k = b.dataset.k } x.doubt = ""; open = -1 }
  save(); paint();
});
$("#clear").onclick = () => { const old = list; list = []; open = -1; save(); paint(); say("Lista vaciada", 4000, () => { list = old; save(); paint() }) };
$("#copy").onclick = async () => {
  const t = list.map(x => { const c = card(byKey.get(x.k)); return `${x.n} × ${c.nm} ${c.no} · ${c.set} (${c.lang})` }).join("\n");
  try { await navigator.clipboard.writeText(t); $("#copy").textContent = "Copiada"; setTimeout(() => $("#copy").textContent = "Copiar lista", 1500) } catch { if (navigator.share) navigator.share({ text: t }).catch(() => { }) }
};

/* ---------- avisos ---------- */
let msgT; function say(t, ms, undo) { const m = $("#msg"); clearTimeout(msgT); m.textContent = t; m.hidden = !t; if (undo) { const b = document.createElement("button"); b.textContent = "Deshacer"; b.style.cssText = "margin-left:10px;color:#fff;background:none"; b.onclick = () => { undo(); say("") }; m.append(b) } if (ms) { held = performance.now() + ms; msgT = setTimeout(() => m.hidden = true, ms) } }
let held = 0; const hint = t => { if (performance.now() > held) say(t) };
let ac; const beep = () => { try { ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.12, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .16); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .17) } catch { } navigator.vibrate?.(40) };

/* ---------- reconocimiento ---------- */
const W = new Worker("worker.js?v=1", { type: "module" }); let ready = false, seq = 0; const wait = new Map();
W.onmessage = ({ data }) => { if (data.ready) { ready = true; return } if (data.error) return say("No se han podido cargar las huellas: " + data.error); wait.get(data.id)?.(data); wait.delete(data.id) };
W.onerror = () => say("Este navegador no puede ejecutar el escáner. Prueba con Safari o Chrome actualizado.");
const ask = crops => new Promise(r => { wait.set(++seq, r); W.postMessage({ id: seq, crops: crops.map(d => ({ data: d.data, width: CW, height: CH })), lang: $("#lang").value }, crops.map(d => d.data.buffer)) });
const big = new OffscreenCanvas(CW * 2, CH * 2), small = new OffscreenCanvas(CW, CH), bx = big.getContext("2d"), sx = small.getContext("2d", { willReadFrequently: true });
function crop(src, x, y, w, h) { // en dos pasos, para no perder detalle al reducir
  bx.fillStyle = "#777"; bx.fillRect(0, 0, CW * 2, CH * 2); bx.imageSmoothingQuality = sx.imageSmoothingQuality = "high"; bx.drawImage(src, x, y, w, h, 0, 0, CW * 2, CH * 2); sx.drawImage(big, 0, 0, CW, CH); return sx.getImageData(0, 0, CW, CH);
}
const sure = r => r && (r.score >= .62 || r.score >= .48 && r.margin >= .15);
const near = r => r.margin < .1 && r.top[1]?.s > .6;
const showQuad = (r, hit) => { $("#quad").setAttribute("points", r ? r.q.map(p => p.map(v => v.toFixed(1)).join()).join(" ") : ""); $("#stage").classList.toggle("hit", !!hit) };
const altsOf = r => r.top.slice(1).map(t => t.i[0]);
const pick = (r, acc) => { const l = Object.entries(acc).sort((a, b) => b[1].s / b[1].n - a[1].s / a[1].n), d = l[1] ? l[0][1].s / l[0][1].n - l[1][1].s / l[1][1].n : 1; add(+l[0][0], altsOf(r), near(r) ? "art" : d < .02 ? "lang" : ""); return card(+l[0][0]) };

/* ---------- cámara ---------- */
const V = $("#video"); let stream, run = false, loopId = 0;
async function start() {
  beepUnlock(); say("Abriendo la cámara…");
  if (!navigator.mediaDevices?.getUserMedia) return say("Este navegador no deja usar la cámara. Usa «Usar una foto».", 6000);
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } }) }
  catch (e) { return say(e.name === "NotAllowedError" ? "Sin permiso para la cámara. Actívalo en los ajustes del navegador o usa una foto." : "No se ha podido abrir la cámara. Puedes usar una foto.", 7000) }
  V.srcObject = stream; await V.play().catch(() => { }); $("#intro").hidden = true; $("#bar").hidden = false; $("#still").hidden = true; held = 0; resume();
}
const beepUnlock = () => { try { ac ||= new AudioContext(); ac.resume() } catch { } };
function resume() { run = true; $("#pause").textContent = "Pausar"; loop(++loopId) }
function pause() { run = false; loopId++; $("#pause").textContent = "Seguir"; showQuad(); hint("En pausa") }
function stop() { pause(); stream?.getTracks().forEach(t => t.stop()); stream = null }
const frame = z => { const vw = V.videoWidth, vh = V.videoHeight, k = Math.min(vw / CW, vh / CH) * z; return crop(V, (vw - CW * k) / 2, (vh - CH * k) / 2, CW * k, CH * k) };
async function loop(me) {
  let z = 1, last = "", hits = 0, acc = {}, done = "", gone = 0; // done: la carta ya añadida que sigue delante
  while (me === loopId) {
    if (!V.videoWidth || document.hidden || !ready) { hint(ready ? "Esperando a la cámara…" : "Cargando las huellas de las cartas…"); await new Promise(r => setTimeout(r, 200)); continue }
    const { r } = await ask([frame(z)]); if (me !== loopId) return;
    if (r) r.q = r.q.map(([x, y]) => [CW / 2 + (x - CW / 2) * z, CH / 2 + (y - CH / 2) * z]);
    const ok = sure(r), art = ok ? r.top[0].art : "";
    if (done) { if (art === done) { gone = 0; showQuad(r, true); hint("Añadida. Pasa a la siguiente."); await tick(); continue } if (!ok && ++gone < 4) { showQuad(); z = z === 1 ? .77 : 1; await tick(); continue } done = ""; gone = 0 }
    if (!ok) { z = z === 1 ? .77 : 1; last = ""; // alterna: carta al tamaño del marco o más lejos
      hits = 0; acc = {}; showQuad(); hint(r?.score > .4 ? "Casi: acércala o evita el reflejo" : "Pon la carta dentro del marco"); await tick(); continue }
    if (art !== last) { last = art; hits = 0; acc = {} } hits++;
    for (const [i, s] of r.lang) { const a = acc[i] ||= { s: 0, n: 0 }; a.s += s; a.n++ }
    showQuad(r, false); hint("Reconociendo…");
    if (hits >= (near(r) ? 5 : 3)) { const c = pick(r, acc); done = art; showQuad(r, true); beep(); say(`${c.nm} · ${c.no}`, 1500) }
    await tick();
  }
}
const tick = () => new Promise(r => setTimeout(r, 30));
$("#start").onclick = start;
$("#pause").onclick = () => { if (run) return pause(); if (!stream) return start(); $("#still").hidden = true; held = 0; resume() };
document.addEventListener("visibilitychange", () => { if (!document.hidden && stream && run) V.play().catch(() => { }) });

/* ---------- foto suelta: prueba varios tamaños de carta ---------- */
async function photo(e) {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  if (run) pause(); let b; try { b = await createImageBitmap(f, { imageOrientation: "from-image" }) } catch { return say("No se ha podido leer la foto.", 5000) }
  const w = b.width, h = b.height, fit = Math.min(w / GW, h / 335), crops = [], geo = [];
  for (const z of [1, .84, .7, .58, .48, .4, .33]) { const k = fit * z, x = (w - CW * k) / 2, y = (h - CH * k) / 2; geo.push([x, y, CW * k, CH * k]); crops.push(crop(b, x, y, CW * k, CH * k)) }
  const c = $("#still"); c.width = CW * 2; c.height = CH * 2; c.hidden = false; $("#intro").hidden = true; $("#bar").hidden = false; held = 0; say("Buscando la carta…");
  const cx = c.getContext("2d"), show = n => { cx.fillStyle = "#171214"; cx.fillRect(0, 0, CW * 2, CH * 2); cx.drawImage(b, ...geo[n], 0, 0, CW * 2, CH * 2) }; show(0); showQuad();
  const { r } = await ask(crops); if (r) show(r.n);
  if (!sure(r)) return say("No la reconozco. Prueba con la carta más centrada y sin reflejos, o puede que su set no esté en la prueba.", 8000);
  const acc = Object.fromEntries(r.lang.map(([i, s]) => [i, { s, n: 1 }])), k = pick(r, acc); showQuad(r, true); beep(); say(`${k.nm} · ${k.no}`, 3000);
}
$("#file").onchange = $("#file2").onchange = photo;

/* ---------- captura de lo que ve el escáner, para mejorar los fallos ---------- */
$("#shot").onclick = async () => {
  const c = document.createElement("canvas"); c.width = CW * 2; c.height = CH * 2; const x = c.getContext("2d");
  if (!$("#still").hidden) x.drawImage($("#still"), 0, 0); else { if (!V.videoWidth) return; const vw = V.videoWidth, vh = V.videoHeight, k = Math.min(vw / CW, vh / CH); x.drawImage(V, (vw - CW * k) / 2, (vh - CH * k) / 2, CW * k, CH * k, 0, 0, CW * 2, CH * 2) }
  const b = await new Promise(r => c.toBlob(r, "image/jpeg", .92)), f = new File([b], "carta-escaner.jpg", { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => { });
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$("#lang").value = (() => { try { return localStorage.getItem(LS + "-lang") || "" } catch { return "" } })();
$("#lang").onchange = e => { try { localStorage.setItem(LS + "-lang", e.target.value) } catch { } };
paint();

// Escáner: apunta las cartas en pa-escaner. No toca la colección: se revisan y guardan en la app (#/escaneadas).
import { CW, CH, GW } from "./core.js?v=2";
import { startI18n } from "../i18n.js";
startI18n();
const $ = s => document.querySelector(s), LS = "pa-escaner", FLAG = { ES: "🇪🇸 ES", EN: "🇬🇧 EN", JP: "🇯🇵 JP", KR: "🇰🇷 KR", CN: "🇨🇳 CN" };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const DB = await fetch("cartas.json?v=2").then(r => r.json());
const card = i => { const [s, id, nm, no, rar, img] = DB.cards[i]; return { i, s, id, nm, no, rar, img, set: DB.sets[s][0], lang: DB.sets[s][1], code: DB.sets[s][2] || s } };
const keyOf = i => DB.cards[i][0] + ":" + DB.cards[i][1], byKey = new Map(DB.cards.map((_, i) => [keyOf(i), i]));
$("#sets").innerHTML = Object.keys(FLAG).map(l => [l, Object.values(DB.sets).filter(s => s[1] === l)]).filter(x => x[1].length).map(([l, x]) => `<b>${FLAG[l]}</b> ${x.map(s => esc(s[0] + (s[2] ? ` (${s[2]})` : ""))).join(" · ")}`).join("<br>");
const groups = new Map(); DB.cards.forEach((c, i) => groups.set(c[6], [...(groups.get(c[6]) || []), i]));

/* ---------- lista ---------- */
let list = [], open = -1; // [{k, n, alts:[claves], doubt}]
try { list = JSON.parse(localStorage.getItem(LS) || "[]").filter(x => byKey.has(x.k)).map(x => ({ k: x.k, n: x.n, alts: (x.alts || x.opts || []).filter(k => byKey.has(k)), doubt: x.doubt, on: x.on })) } catch { }
const save = () => { try { localStorage.setItem(LS, JSON.stringify(list.map(x => ({ ...x, opts: [...new Set([...same(x.k).map(c => keyOf(c.i)), ...x.alts])] })))) } catch { } };
const name = c => `${c.nm} · ${c.no}`;
function paint(fresh = -1) {
  $("#total").textContent = list.reduce((n, x) => n + x.n, 0); $("#unit").textContent = list.length === 1 && list[0].n === 1 ? "carta" : "cartas"; $("#empty").hidden = !!list.length; $("#review").hidden = !list.length; $("#copy").disabled = $("#clear").disabled = !list.length;
  $("#list").innerHTML = list.map((x, j) => {
    const c = card(byKey.get(x.k)), tw = same(x.k);
    return `<li data-j="${j}" class="${j === fresh ? "new" : ""}"><img src="${esc(c.img)}" alt="" loading="lazy"><div><b>${esc(name(c))}</b><small>${FLAG[c.lang]} · ${esc(c.set)}${c.rar ? " · " + esc(c.rar) : ""}</small>${x.doubt ? `<small class="warn">${x.doubt === "lang" ? "No lo veo claro: comprueba el idioma" : "Hay otra casi igual: comprueba el set"}</small>` : ""}<button class="lnk" data-a="fix" aria-expanded="${open === j}">Corregir</button></div>
      <div class="qty"><button data-a="less" aria-label="Quitar una">−</button><span>${x.n}</span><button data-a="more" aria-label="Añadir una">+</button></div>
      ${open === j ? `<div class="fix">${tw.length > 1 ? tw.map(t => `<button data-k="${esc(keyOf(t.i))}" aria-pressed="${t.i === c.i}">${FLAG[t.lang]}${tw.filter(o => o.lang === t.lang).length > 1 ? ` · ${esc(t.code)} ${esc(t.no)}` : ""}</button>`).join("") : ""}${x.alts.map(k => card(byKey.get(k))).filter(a => DB.cards[a.i][6] !== DB.cards[c.i][6]).map(a => `<button class="alti" data-k="${esc(keyOf(a.i))}" data-alt="1"><img src="${esc(a.img)}" alt="">${esc(name(a))}</button>`).join("")}</div>` : ""}</li>`;
  }).join("");
}
const LO = Object.keys(FLAG), same = k => groups.get(DB.cards[byKey.get(k)][6]).map(card).sort((a, b) => LO.indexOf(a.lang) - LO.indexOf(b.lang));
function add(i, alts, doubt) {
  const k = keyOf(i), at = list.findIndex(x => x.k === k); let x;
  if (at >= 0) { x = list.splice(at, 1)[0]; x.n++ } else x = { k, n: 1, alts: alts.map(keyOf), doubt };
  list.unshift(x); open = -1; save(); paint(0);
}
$("#list").addEventListener("click", e => {
  const b = e.target.closest("button"), j = +e.target.closest("li")?.dataset.j, x = list[j]; if (!b || !x) return;
  if (b.dataset.a === "fix") open = open === j ? -1 : j;
  else if (b.dataset.a === "more") x.n++;
  else if (b.dataset.a === "less") { if (!--x.n) { list.splice(j, 1); open = -1 } }
  else if (b.dataset.k) { const o = list.find(y => y !== x && y.k === b.dataset.k); if (o) { o.n += x.n; list.splice(j, 1) } else { if (b.dataset.alt) x.alts.push(x.k); x.k = b.dataset.k } x.doubt = ""; open = -1 }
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
const W = new Worker("worker.js?v=3", { type: "module" }); let ready = false, seq = 0; const wait = new Map();
W.onmessage = ({ data }) => { if (data.ready) { ready = true; return } if (data.error) return say("No se han podido cargar las huellas: " + data.error); wait.get(data.id)?.(data); wait.delete(data.id) };
W.onerror = () => say("Este navegador no puede ejecutar el escáner. Prueba con Safari o Chrome actualizado.");
const ask = (crops, track) => new Promise(r => { wait.set(++seq, r); W.postMessage({ id: seq, track, crops: crops.map(d => ({ data: d.data, width: CW * 2, height: CH * 2 })), lang: $("#lang").value }, crops.map(d => d.data.buffer)) });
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
const sum = (acc, r) => { const w = Math.max(.05, r.text[0]?.[1] || 0) ** 2; for (const [i, s] of r.text) { const a = acc[i] ||= { s: 0, w: 0 }; a.s += s * w; a.w += w } };
function verdict(acc) {
  const l = Object.entries(acc).map(([i, a]) => [+i, a.s / a.w]).sort((a, b) => b[1] - a[1]), L = card(l[0][0]).lang, o = l.find(x => card(x[0]).lang !== L), t = l.slice(1).find(x => card(x[0]).lang === L);
  return { i: l[0][0], lang: !o || l[0][1] > .3 && l[0][1] - o[1] >= .05, set: !t || l[0][1] - t[1] >= .03 };
}
const put = (r, v) => { add(v.i, altsOf(r), !v.lang ? "lang" : !v.set ? "art" : ""); return card(v.i) };

/* ---------- cámara ---------- */
const V = $("#video"); let stream, run = false, loopId = 0;
async function start() {
  beepUnlock(); held = 0; say("Abriendo la cámara…");
  if (!navigator.mediaDevices?.getUserMedia) return say("Este navegador no deja usar la cámara. Usa «Usar una foto».", 6000);
  let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 } } }) }
  catch (e) { return say(e.name === "NotAllowedError" ? "Sin permiso para la cámara. Actívalo en los ajustes del navegador o usa una foto." : "No se ha podido abrir la cámara. Puedes usar una foto.", 7000) }
  $("#intro").hidden = true; $("#bar").hidden = false; live.hidden = false; stream?.getTracks().forEach(t => t.stop()); stream = st;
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
  for (let v = 0; v !== zoom && cap;) { v = zoom; const h = Math.max(cap.min, Math.min(cap.max, v)); try { await cap.t.applyConstraints({ advanced: [{ zoom: h }] }); cut = Math.max(1, v / h) } catch { cap = null; cut = zoom } }
  zBusy = false;
}
$("#zoom").onclick = () => setZoom(zoom < 1.45 ? 1.5 : zoom < 1.95 ? 2 : zoom < 2.95 ? 3 : 1);
{ const st = $("#stage"), gap = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); let from = 0, at = 1;
  const on = () => stream && run;
  st.addEventListener("touchstart", e => { if (e.touches.length === 2 && on()) { from = gap(e); at = zoom; e.preventDefault() } }, { passive: false });
  st.addEventListener("touchmove", e => { if (e.touches.length === 2 && on()) { e.preventDefault(); if (from) setZoom(at * gap(e) / from) } }, { passive: false });
  st.addEventListener("touchend", e => { if (e.touches.length < 2) from = 0 });
  for (const g of ["gesturestart", "gesturechange"]) st.addEventListener(g, e => { if (on()) e.preventDefault() }); // Safari: que no amplíe la página
  st.addEventListener("wheel", e => { if (e.ctrlKey && on()) { e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY / 200)) } }, { passive: false }); }
const beepUnlock = () => { try { ac ||= new AudioContext(); ac.resume() } catch { } };
function resume() { run = true; $("#stage").classList.add("live"); $("#pause").textContent = "Pausar"; $("#zoom").hidden = false; paintLive(); loop(++loopId) }
// Pausar apaga la cámara de verdad (el punto verde del móvil desaparece); se queda la última imagen
const OFF = "Cámara apagada. Pulsa «Seguir» para continuar.";
function pause(why = "En pausa, con la cámara apagada") {
  run = false; loopId++; $("#stage").classList.remove("live"); $("#pause").textContent = "Seguir"; $("#zoom").hidden = true; showQuad();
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
}
// ¿Ha cambiado la imagen? Se mira en miniatura, que no cuesta nada, para no analizar dos veces lo mismo
const tiny = document.createElement("canvas"); tiny.width = 24; tiny.height = 31; const tx = tiny.getContext("2d", { willReadFrequently: true });
const look = () => { tx.drawImage(live, 0, 0, 24, 31); const d = tx.getImageData(0, 0, 24, 31).data, o = new Uint8Array(24 * 31); for (let i = 0; i < o.length; i++) o[i] = (d[i * 4] + 2 * d[i * 4 + 1] + d[i * 4 + 2]) >> 2; return o };
const moved = (a, b) => { if (!a || !b) return true; let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length > 5 };
const IDLE = 60e3; // sin cartas nuevas durante un minuto, se apaga
let kept = 0; // al seguir tras una pausa, la carta que ya se apuntó no se repite
async function loop(me) {
  let z = 1, last = 0, hits = 0, acc = {}, told = 0, since = performance.now(), fresh = since, seen = null, tries = 0, at = 0;
  let done = kept, away = 0, other = 0, r = null; // done: último dibujo añadido · away: desde cuándo no hay carta delante · other: fotogramas seguidos con otra
  const say4 = now => { if (r && (now - since < 4500 || now - told > 3000)) { told = now; hint(why(r, now - since)) } };
  while (me === loopId) {
    if (!V.videoWidth || !ready) { hint(ready ? "Esperando a la cámara…" : "Cargando las cartas (8 MB la primera vez)…"); since = fresh = performance.now(); await tick(200); continue }
    const t0 = performance.now(); if (t0 - fresh > IDLE) return pause("Cámara apagada para no gastar batería. Pulsa «Seguir» para continuar.");
    // Imagen quieta y ya mirada (con los dos tamaños): se espera a que cambie, con un repaso cada pocos segundos
    const pic = look(); if (!hits) { if (moved(pic, seen)) { seen = pic; tries = 0 } else if (tries >= 2 && t0 - at < 3000) { if (!done || away) say4(t0); await tick(150); continue } }
    tries++; at = t0;
    ({ r } = await ask([frame(z)], z)); if (me !== loopId) return;
    const q = r.q?.map(([x, y]) => [CW / 2 + (x - CW / 2) * z, CH / 2 + (y - CH / 2) * z]), ok = sure(r), art = ok ? r.top[0].g + 1 : 0, now = performance.now();
    // la misma carta solo vuelve a contar si se ha retirado de verdad (casi un segundo sin verla): un movimiento o un reflejo no la duplican
    if (done && r.top[0]?.g + 1 === done) { if (away && now - away > 900) done = 0; away = 0 } else away ||= now; // aunque se vea mal, si se parece a la misma no se ha retirado
    if (done && art === done) { other = 0; since = now; last = 0; showQuad(q, true); hint("Añadida. Pasa a la siguiente."); await tick(300); continue }
    if (!ok || done && ++other < 2) {
      z = ok ? z : z === 1 ? .77 : 1; if (!ok) other = 0; last = 0; hits = 0; acc = {}; showQuad(); // alterna: carta al tamaño del marco o más lejos
      say4(now); await tick(ok || r.score > .4 ? 60 : now - since < 4500 ? 180 : 400); continue;
    }
    if (art !== last) { last = art; hits = 0; acc = {} } hits++; sum(acc, r); showQuad(q, false);
    const v = verdict(acc), n = card(r.top[0].i).nm; hint(hits < 3 ? "Reconociendo…" : `${n}: mirando el idioma, no la muevas…`);
    if (hits >= 3 && v.lang && (v.set || hits >= 5) || hits >= 9) { const c = put(r, v); done = kept = art; other = away = hits = 0; since = fresh = now; showQuad(q, true); beep(); say(`${c.nm} · ${c.no} · ${FLAG[c.lang]}`, 1500) }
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
$("#pause").onclick = () => run ? pause() : start();
// Al salir (otra app, otra pestaña, bloquear el móvil, volver a PokéAlbum) la cámara se apaga y no se vuelve a encender sola
document.addEventListener("visibilitychange", () => { if (document.hidden && stream) pause(OFF) });
addEventListener("pagehide", () => { if (stream) pause(OFF) });

/* ---------- foto suelta: prueba varios tamaños de carta ---------- */
async function photo(e) {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  if (run) pause(); let b; try { b = await createImageBitmap(f, { imageOrientation: "from-image" }) } catch { return say("No se ha podido leer la foto.", 5000) }
  const w = b.width, h = b.height, fit = Math.min(w / GW, h / 335), crops = [], geo = [];
  for (const z of [1, .84, .7, .58, .48, .4, .33]) { const k = fit * z, x = (w - CW * k) / 2, y = (h - CH * k) / 2; geo.push([x, y, CW * k, CH * k]); crops.push(crop(b, x, y, CW * k, CH * k)) }
  const c = $("#still"); c.hidden = false; $("#intro").hidden = true; $("#bar").hidden = false; held = 0; say("Buscando la carta…");
  const cx = c.getContext("2d"), show = n => { cx.fillStyle = "#171214"; cx.fillRect(0, 0, CW * 2, CH * 2); cx.drawImage(b, ...geo[n], 0, 0, CW * 2, CH * 2) }; show(0); showQuad();
  const { r } = await ask(crops); show(r.n);
  if (!sure(r)) return say("No la reconozco. Prueba con la carta más centrada y sin reflejos, o puede que su set no esté en la app.", 8000);
  const acc = {}; sum(acc, r); const c1 = put(r, verdict(acc)); showQuad(r.q, true); beep(); say(`${c1.nm} · ${c1.no} · ${FLAG[c1.lang]}`, 3000);
}
$("#file").onchange = $("#file2").onchange = photo;

/* ---------- captura de lo que ve el escáner, para mejorar los fallos ---------- */
$("#shot").onclick = async () => {
  const c = document.createElement("canvas"); c.width = CW * 2; c.height = CH * 2; const x = c.getContext("2d");
  x.drawImage(live, 0, 0);
  const b = await new Promise(r => c.toBlob(r, "image/jpeg", .92)), f = new File([b], "carta-escaner.jpg", { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => { });
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$("#lang").value = (() => { try { return localStorage.getItem(LS + "-lang") || "" } catch { return "" } })();
$("#lang").onchange = e => { try { localStorage.setItem(LS + "-lang", e.target.value) } catch { } };
paint(); if (list.length) save();

import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const COL = { G: ["#7cc35b", "#3d8a3a", "#fff"], R: ["#f38a4a", "#c9302c", "#fff"], W: ["#6bb6f0", "#2a68c2", "#fff"], L: ["#ffe066", "#f2b705", "#2a2205"], P: ["#c58ce0", "#7d3ea8", "#fff"], F: ["#d49565", "#8a4a25", "#fff"], D: ["#5c6a76", "#1f272e", "#fff"], M: ["#c7d0d8", "#77858f", "#1d2328"], N: ["#dcc06a", "#8f6f1a", "#1f1a08"], C: ["#f2ece0", "#c9bfae", "#2b2620"], T: ["#a9d3de", "#4f8a9b", "#10262c"] };
const RK = { AR: "AR", SAR: "SAR", FUR: "FUR", Classic: "CL", Secreta: "RGB" };
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } } };

/* ---------- estado ---------- */
let sb = null, user = null, sets = [], set = null, byId = {}, cells = {};
let owner = "local", ownerName = "", canEdit = true;   // de quién es el álbum abierto
let counts = {};               // counts[owner][set_code][card_id] = n
let view = LS.get("pc-view", { sec: "all", f: "all", q: "", rep: false });
const busy = {}, pend = {};
let last = null, tt, lbId = null;

const setCounts = code => ((counts[owner] ??= {})[code] ??= {});
const saveCounts = () => LS.set("pa-counts", counts);
const setSync = t => $("#sync").textContent = t;
function toast(msg, undo = true) { $("#tmsg").textContent = msg; $("#undo").hidden = !undo; $("#toast").classList.add("on"); clearTimeout(tt); tt = setTimeout(() => $("#toast").classList.remove("on"), 3500) }

/* ---------- arranque ---------- */
async function boot() {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { });
  sets = await (await fetch("sets/index.json")).json();
  counts = LS.get("pa-counts", {});
  if (SUPABASE_URL && SUPABASE_KEY) {
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
    sb = createClient(SUPABASE_URL, SUPABASE_KEY);
    const { data } = await sb.auth.getSession();
    user = data.session?.user ?? null;
    sb.auth.onAuthStateChange((_e, s) => { const was = user?.id; user = s?.user ?? null; if (was !== user?.id) route() });
  }
  window.addEventListener("hashchange", route);
  route();
}

async function route() {
  if (sb && !user) return showLogin();
  const [code, who] = location.hash.replace(/^#/, "").split("@");
  if (code && sets.some(s => s.code === code)) return openSet(code, who);
  showSets();
}

/* ---------- login ---------- */
function showLogin() {
  for (const id of ["sets", "album", "ring", "home"]) $("#" + id).hidden = true;
  $("#login").hidden = false; $("#title").textContent = "PokeAlbum"; $("#subtitle").textContent = "Tu colección Pokémon, carta a carta."; setSync("Sin sesión");
}
$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const email = $("#email").value.trim();
  $("#loginMsg").textContent = "Enviando…";
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
  $("#loginMsg").textContent = error ? "No se pudo enviar: " + error.message : "¡Listo! Abre el enlace del email desde este mismo móvil.";
});
$("#logout").addEventListener("click", async e => { e.preventDefault(); if (sb) await sb.auth.signOut(); location.hash = ""; });

/* ---------- datos remotos ---------- */
let channel = null, channelOwner = null;
async function pull() {
  if (!sb || !user) { setSync("Guardado solo en este móvil"); return }
  setSync("Sincronizando…");
  const { data, error } = await sb.from("collection").select("set_code,card_id,count").eq("user_id", owner);
  if (error) { setSync("Sin conexión: guardado en este móvil"); return }
  const remote = {};
  for (const r of data) (remote[r.set_code] ??= {})[r.card_id] = r.count;
  const local = counts.local || {};
  if (owner === user.id && !data.length && Object.values(local).some(m => Object.keys(m).length)) {
    counts[owner] = local; delete counts.local;               // primera vez: subir lo marcado sin cuenta
    for (const [code, m] of Object.entries(local)) for (const id of Object.keys(m)) push(code, id);
  } else counts[owner] = remote;
  saveCounts();
  setSync(canEdit ? "Sincronizado ✓" : "Solo lectura · sincronizado ✓");
  if (channelOwner !== owner) {
    if (channel) sb.removeChannel(channel);
    channelOwner = owner;
    channel = sb.channel("col-" + owner).on("postgres_changes", { event: "*", schema: "public", table: "collection", filter: "user_id=eq." + owner }, p => {
      const r = p.new && p.new.card_id ? p.new : p.old; if (!r?.card_id || (r.user_id && r.user_id !== owner)) return;
      const k = owner + ":" + r.set_code + ":" + r.card_id; if (busy[k] || pend[k]) return;
      const n = p.eventType === "DELETE" ? 0 : (p.new.count | 0);
      const m = setCounts(r.set_code); if ((m[r.card_id] || 0) === n) return;
      if (n) m[r.card_id] = n; else delete m[r.card_id];
      saveCounts();
      if (set?.code === r.set_code && cells[r.card_id]) { paint(r.card_id, n > 0); stats(); if (view.f !== "all") filter() }
    }).subscribe();
  }
}
async function push(code, id) {
  if (!sb || !user || !canEdit) return;
  const own = owner, k = own + ":" + code + ":" + id; if (busy[k]) { pend[k] = true; return }
  busy[k] = true;
  try {
    const n = ((counts[own] || {})[code] || {})[id] || 0;
    const q = n > 0 ? sb.from("collection").upsert({ user_id: own, set_code: code, card_id: id, count: n })
                    : sb.from("collection").delete().match({ user_id: own, set_code: code, card_id: id });
    const { error } = await q; setSync(error ? "No se pudo guardar (" + error.message + ")" : "Sincronizado ✓");
  } catch { setSync("Sin conexión: guardado en este móvil") }
  busy[k] = false; if (pend[k]) { pend[k] = false; push(code, id) }
}
window.addEventListener("online", () => { if (set) for (const id of Object.keys(setCounts(set.code))) push(set.code, id) });

/* ---------- inicio ---------- */
const setCard = (s, m, href, label) => { const h = Object.keys(m || {}).length; return `<a class="setcard" href="${href}"><img src="${esc(s.cover)}" alt="" loading="lazy"><span><b>${esc(label || s.name)}</b><small>${esc(s.lang)} · ${label ? esc(s.name) + " · " : ""}${h}/${s.count} cartas</small><div class="meter"><i style="width:${h / s.count * 100}%"></i></div></span></a>` };
async function showSets() {
  for (const id of ["login", "album", "ring", "home"]) $("#" + id).hidden = true;
  $("#sets").hidden = false; set = null;
  owner = user ? user.id : "local"; canEdit = true;
  $("#title").textContent = "PokeAlbum"; $("#subtitle").textContent = "Elige una colección.";
  const renderMine = () => $("#setList").innerHTML = sets.map(s => setCard(s, (counts[owner] || {})[s.code], "#" + s.code)).join("");
  renderMine();
  $("#who").textContent = user ? user.email : "Modo local (sin cuenta)";
  $("#logout").hidden = !user; $("#shareBox").hidden = !user;
  if (!user) return;
  await pull(); renderMine();
  // compartidas conmigo
  const { data: inc } = await sb.from("shares").select("owner_id,can_edit").eq("viewer_email", user.email.toLowerCase());
  const others = (inc || []).filter(r => r.owner_id !== user.id);
  if (others.length) {
    const ids = others.map(r => r.owner_id);
    const [{ data: profs }, { data: cols }] = await Promise.all([
      sb.from("profiles").select("id,name,email").in("id", ids),
      sb.from("collection").select("user_id,set_code,card_id").in("user_id", ids)]);
    const name = id => { const p = (profs || []).find(x => x.id === id); return p?.name || p?.email || "Alguien" };
    const per = {}; for (const r of cols || []) ((per[r.user_id] ??= {})[r.set_code] ??= {})[r.card_id] = 1;
    $("#sharedList").innerHTML = others.flatMap(r => sets.map(s => setCard(s, (per[r.owner_id] || {})[s.code], `#${s.code}@${r.owner_id}`, `Álbum de ${name(r.owner_id)}${r.can_edit ? "" : " (ver)"}`))).join("");
  }
  $("#sharedBox").hidden = !others.length;
  // mis comparticiones y mi nombre
  renderShares();
  const { data: me } = await sb.from("profiles").select("name").eq("id", user.id).maybeSingle();
  $("#myName").value = me?.name || "";
}
async function renderShares() {
  const { data } = await sb.from("shares").select("viewer_email,can_edit").eq("owner_id", user.id).order("created_at");
  $("#myShares").innerHTML = (data || []).map(r => `<li><span>${esc(r.viewer_email)} · ${r.can_edit ? "puede marcar" : "solo ver"}</span><button class="btn" data-unshare="${esc(r.viewer_email)}">Quitar</button></li>`).join("");
}
$("#shareForm").addEventListener("submit", async e => {
  e.preventDefault();
  const email = $("#shareEmail").value.trim().toLowerCase(); if (!email) return;
  const { error } = await sb.from("shares").upsert({ owner_id: user.id, viewer_email: email, can_edit: $("#shareEdit").checked });
  toast(error ? "No se pudo compartir: " + error.message : `Compartido con ${email}`, false);
  if (!error) { $("#shareEmail").value = ""; renderShares() }
});
$("#myShares").addEventListener("click", async e => {
  const b = e.target.closest("[data-unshare]"); if (!b) return;
  await sb.from("shares").delete().match({ owner_id: user.id, viewer_email: b.dataset.unshare }); renderShares();
});
$("#nameForm").addEventListener("submit", async e => {
  e.preventDefault();
  const { error } = await sb.from("profiles").update({ name: $("#myName").value.trim() || null }).eq("id", user.id);
  toast(error ? "No se pudo guardar" : "Nombre guardado", false);
});

/* ---------- álbum ---------- */
async function openSet(code, who) {
  set = await (await fetch(`sets/${code}.json`)).json();
  owner = user ? (who || user.id) : "local"; canEdit = true; ownerName = "";
  if (user && owner !== user.id) {
    const [{ data: sh }, { data: pr }] = await Promise.all([
      sb.from("shares").select("can_edit").eq("owner_id", owner).eq("viewer_email", user.email.toLowerCase()).maybeSingle(),
      sb.from("profiles").select("name,email").eq("id", owner).maybeSingle()]);
    canEdit = !!sh?.can_edit; ownerName = pr?.name || pr?.email || "otra persona";
  }
  byId = Object.fromEntries(set.cards.map(c => [c.id, c]));
  for (const id of ["login", "sets"]) $("#" + id).hidden = true;
  for (const id of ["album", "ring", "home"]) $("#" + id).hidden = false;
  $("#title").textContent = ownerName ? `${set.name} · ${ownerName}` : set.name; $("#subtitle").textContent = set.note || ""; $("#album").classList.toggle("ro", !canEdit); $("#rep").hidden = !canEdit;
  const base = `cards/${code}`;
  $("#pages").innerHTML = set.sections.map(s => `<section class="sec" data-s="${s.k}"><h2>${esc(s.n)}<span data-c="${s.k}"></span></h2><p class="note">${esc(s.note || "")}</p><div class="meter"><i data-m="${s.k}"></i></div><div class="grid">${set.cards.filter(c => c.sec === s.k).map(c => {
    const k = COL[c.t] || COL.C;
    return `<div class="pocket ${RK[c.rar] || ""}${c.img ? " pic" : ""}" data-id="${esc(c.id)}" style="--c1:${k[0]};--c2:${k[1]};--tx:${k[2]}"><button class="pk" aria-label="${esc(c.nm + " " + c.no + (c.sub ? " " + c.sub : ""))}">${c.img ? `<img class="art" src="${base}/thumb/${esc(c.img)}.webp" alt="" loading="lazy" decoding="async">` : ""}<span class="no">${esc(c.no)}</span><span><span class="nm">${esc(c.nm)}</span>${c.sub ? `<br><span class="sub">${esc(c.sub)}</span>` : ""}</span><span class="rar">${esc(c.rar)}</span></button><span class="ct hide"></span><button class="minus" aria-label="Quitar una">−</button><button class="zoom" aria-label="Ver ${esc(c.nm)} en grande"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg></button></div>`
  }).join("")}</div></section>`).join("");
  $("#secs").innerHTML = `<button class="chip" data-sec="all">Todo</button>` + set.sections.map(s => `<button class="chip" data-sec="${s.k}">${esc(s.n)}</button>`).join("");
  $("#src").innerHTML = "Ilustraciones de la base de datos oficial japonesa (pokemon-card.com) y de la web oficial del 30 aniversario. Lo que falte se ve con el color de su tipo.";
  cells = Object.fromEntries([...document.querySelectorAll(".pocket")].map(el => [el.dataset.id, el]));
  if (!set.sections.some(s => s.k === view.sec)) view.sec = "all";
  $("#q").value = view.q;
  set.cards.forEach(c => paint(c.id)); stats(); filter(); scrollTo(0, 0);
  await pull(); set.cards.forEach(c => paint(c.id)); stats(); filter();
}
function paint(id, fresh) {
  const el = cells[id]; if (!el) return; const n = setCounts(set.code)[id] || 0;
  el.classList.toggle("own", n > 0);
  const ct = el.querySelector(".ct"); ct.textContent = "×" + n; ct.classList.toggle("hide", n < 2);
  el.querySelector(".pk").setAttribute("aria-pressed", n > 0);
  if (fresh && n > 0) { el.classList.remove("fresh"); void el.offsetWidth; el.classList.add("fresh") }
  if (lbId === id) lbRender();
}
function stats() {
  const m = setCounts(set.code), tot = set.cards.length, own = set.cards.filter(c => m[c.id] > 0).length;
  $("#pct").textContent = Math.round(own / tot * 100) + "%"; $("#frac").textContent = own + "/" + tot;
  $("#arc").style.strokeDashoffset = 326.7 * (1 - own / tot);
  for (const s of set.sections) {
    const cs = set.cards.filter(c => c.sec === s.k), h = cs.filter(c => m[c.id] > 0).length, reps = cs.reduce((a, c) => a + Math.max(0, (m[c.id] || 0) - 1), 0);
    document.querySelector(`[data-c="${s.k}"]`).textContent = h + "/" + cs.length + (reps ? ` · ${reps} repes` : "");
    document.querySelector(`[data-m="${s.k}"]`).style.width = (h / cs.length * 100) + "%";
  }
}
function filter() {
  const q = view.q.trim().toLowerCase(), m = setCounts(set.code); let any = false;
  document.querySelectorAll(".sec").forEach(sec => {
    let vis = 0; const okS = view.sec === "all" || view.sec === sec.dataset.s;
    sec.querySelectorAll(".pocket").forEach(el => {
      const c = byId[el.dataset.id], n = m[c.id] || 0;
      const ok = okS && (view.f === "all" || (view.f === "have" ? n > 0 : n === 0)) && (!q || (c.nm + " " + c.no + " " + (c.sub || "") + " " + c.rar).toLowerCase().includes(q));
      el.classList.toggle("hide", !ok); if (ok) vis++;
    });
    sec.classList.toggle("hide", !vis); if (vis) any = true;
  });
  $("#none").hidden = any;
  document.querySelectorAll("[data-sec]").forEach(b => b.setAttribute("aria-pressed", b.dataset.sec === view.sec));
  document.querySelectorAll("[data-f]").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === view.f));
  $("#rep").setAttribute("aria-pressed", view.rep); $("#wrap").classList.toggle("repmode", view.rep);
}
function change(id, n, label) {
  if (!canEdit) return toast(`Solo puedes ver el álbum de ${ownerName}`, false);
  const m = setCounts(set.code), prev = m[id] || 0; n = Math.max(0, Math.min(99, n)); if (n === prev) return;
  if (n) m[id] = n; else delete m[id];
  last = { code: set.code, owner, id, prev }; paint(id, n > prev); stats(); saveCounts(); push(set.code, id);
  if (view.f !== "all") filter();
  toast(label);
}
$("#undo").onclick = () => { if (!last || last.code !== set?.code || last.owner !== owner) return; const { id, prev } = last; last = null; const m = setCounts(set.code); if (prev) m[id] = prev; else delete m[id]; paint(id); stats(); saveCounts(); push(set.code, id); filter(); $("#toast").classList.remove("on") };

$("#pages").addEventListener("click", e => {
  const el = e.target.closest(".pocket"); if (!el) return;
  const id = el.dataset.id, c = byId[id], n = setCounts(set.code)[id] || 0;
  if (e.target.closest(".zoom")) return lbOpen(id);
  if (e.target.closest(".minus")) return change(id, n - 1, `${c.nm}: quedan ${n - 1}`);
  if (view.rep) change(id, n + 1, n ? `${c.nm} repetida (×${n + 1})` : `¡${c.nm} ${c.no} al álbum!`);
  else change(id, n ? 0 : 1, n ? `${c.nm} quitada del álbum` : `¡${c.nm} ${c.no} al álbum!`);
});
const saveView = () => LS.set("pc-view", view);
$("#secs").addEventListener("click", e => { const b = e.target.closest("[data-sec]"); if (!b) return; view.sec = b.dataset.sec; saveView(); filter(); $("#pages").scrollIntoView({ block: "start" }) });
document.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { view.f = b.dataset.f; saveView(); filter() });
$("#rep").onclick = () => { view.rep = !view.rep; saveView(); filter() };
$("#q").oninput = e => { view.q = e.target.value; saveView(); filter() };
$("#copy").onclick = async () => {
  const m = setCounts(set.code), miss = set.cards.filter(c => !m[c.id]);
  const txt = `Me faltan (${miss.length}) – ${set.name}:\n` + miss.map(c => c.no + " " + c.nm + (c.sub ? " " + c.sub : "")).join("\n");
  try { await navigator.clipboard.writeText(txt); toast("Lista de faltas copiada", false) } catch { const o = $("#out"); o.value = txt; o.style.display = "block"; o.select() }
};

/* ---------- vista en grande ---------- */
function lbRender() {
  const c = byId[lbId], n = setCounts(set.code)[lbId] || 0, k = COL[c.t] || COL.C, box = $("#lbimg");
  box.style.cssText = `--c1:${k[0]};--c2:${k[1]};--tx:${k[2]}`; box.classList.toggle("miss", !n);
  const src = c.img ? `cards/${set.code}/big/${c.img}.webp` : "";
  if (src) { if (box.dataset.src !== src) { box.innerHTML = `<img src="${esc(src)}" alt="">`; box.dataset.src = src } }
  else { box.dataset.src = ""; box.innerHTML = `<div class="txt">${esc(c.nm)}<small>${esc(c.no + (c.sub ? " · " + c.sub : "") + " · " + c.rar)}</small><small>Sin ilustración todavía</small></div>` }
  $("#lbcap").innerHTML = `${esc(c.nm)}<span>${esc(c.no + (c.sub ? " · Pikachu " + c.sub : "") + " · " + c.rar)}${n > 1 ? " · ×" + n : ""}</span>`;
  const t = $("#lbtog"); t.textContent = n ? "✓ La tenemos" : "¡La tengo!"; t.classList.toggle("on", n > 0);
  $("#lbminus").disabled = !n;
  const a = $("#lblink"); if (c.jp) { a.href = "https://www.pokemon-card.com/card-search/details.php/card/" + c.jp; a.hidden = false } else a.hidden = true;
}
function lbOpen(id) { lbId = id; lbRender(); $("#lb").hidden = false; document.body.style.overflow = "hidden"; $("#lbtog").focus() }
function lbClose() { $("#lb").hidden = true; document.body.style.overflow = ""; cells[lbId]?.querySelector(".zoom").focus(); lbId = null }
function lbStep(d) { const vis = [...document.querySelectorAll(".pocket:not(.hide)")].filter(el => !el.closest(".sec.hide")).map(el => el.dataset.id); let i = vis.indexOf(lbId); if (i < 0) i = 0; lbId = vis[(i + d + vis.length) % vis.length]; lbRender() }
$("#lbx").onclick = lbClose;
$("#lb").addEventListener("click", e => { if (e.target.id === "lb") lbClose() });
$("#lbprev").onclick = () => lbStep(-1); $("#lbnext").onclick = () => lbStep(1);
$("#lbtog").onclick = () => { const c = byId[lbId], n = setCounts(set.code)[lbId] || 0; change(lbId, n ? 0 : 1, n ? `${c.nm} quitada del álbum` : `¡${c.nm} ${c.no} al álbum!`) };
$("#lbplus").onclick = () => { const c = byId[lbId], n = setCounts(set.code)[lbId] || 0; change(lbId, n + 1, n ? `${c.nm} repetida (×${n + 1})` : `¡${c.nm} ${c.no} al álbum!`) };
$("#lbminus").onclick = () => { const c = byId[lbId], n = setCounts(set.code)[lbId] || 0; if (n) change(lbId, n - 1, `${c.nm}: quedan ${n - 1}`) };
document.addEventListener("keydown", e => { if ($("#lb").hidden) return; if (e.key === "Escape") lbClose(); else if (e.key === "ArrowLeft") lbStep(-1); else if (e.key === "ArrowRight") lbStep(1) });
{ let x0 = null; const b = $("#lbimg"); b.addEventListener("touchstart", e => { x0 = e.touches[0].clientX }, { passive: true }); b.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 45) lbStep(dx < 0 ? 1 : -1) }) }

boot();

import * as CFG from "./config.js";
import { UI, setUI, tr, startI18n } from "./i18n.js?v=191";
import { shine } from "./holo.js?v=191";
import { buildIndex, nameRank, parse, queryOf, search } from "./buscador.js?v=2";
import { cash, drift, fillPrices, hasPrice, price, priceKR, priceLoose, priceMark, priceNow, priceTag, priceUS, priceVal, rank, retry, worth } from "./escaner/precio.js?v=65";
import { comparePhoto, fillPhotos, photoBtn, tidyPhotos } from "./escaner/fotos.js?v=1";
const { SUPABASE_URL, SUPABASE_KEY } = CFG, UMAMI = CFG.UMAMI || "", CLOUD_URL = CFG.CLOUD_URL || "", CLOUD_KEY = CFG.CLOUD_KEY || "", GOOGLE_CLIENT_ID = CFG.GOOGLE_CLIENT_ID || "";

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const COL = { G: ["#7cc35b", "#3d8a3a", "#fff"], R: ["#f38a4a", "#c9302c", "#fff"], W: ["#6bb6f0", "#2a68c2", "#fff"], L: ["#ffe066", "#f2b705", "#2a2205"], P: ["#c58ce0", "#7d3ea8", "#fff"], F: ["#d49565", "#8a4a25", "#fff"], D: ["#5c6a76", "#1f272e", "#fff"], M: ["#c7d0d8", "#77858f", "#1d2328"], N: ["#dcc06a", "#8f6f1a", "#1f1a08"], C: ["#f2ece0", "#c9bfae", "#2b2620"], T: ["#a9d3de", "#4f8a9b", "#10262c"] };
// rarezas: cada idioma las llama a su manera; se agrupan con la nomenclatura japonesa (AR, SR, SAR, UR…) y se enseñan las dos
const RGRP = [["C", "C", "Común"], ["U", "U", "Infrecuente"], ["R", "R", "Rara"], ["Holo", "Holo", "Rara holo"], ["RR", "RR", "Doble rara"], ["ACE", "ACE", "ACE SPEC"],
  ["AR", "AR / IR", "Ilustración rara"], ["SR", "SR / UR", "Ultra rara"], ["SAR", "SAR / SIR", "Ilustración especial rara"], ["UR", "UR / HR", "Hiper rara (dorada)"], ["HR", "HR / Rainbow", "Arcoíris"],
  ["S", "S / Shiny", "Shiny rara"], ["SSR", "SSR / Shiny Ultra", "Shiny ultra rara"], ["MA", "MA / MAR", "Mega ataque rara"], ["MUR", "MUR / MHR", "Mega hiper rara"], ["BWR", "BWR", "Black White Rare"], ["FUR", "FUR", "FUR"],
  ["PIKA", "Pikachu 30.º aniversario", "Pikachu 30.º aniversario"], ["Classic", "Classic", "Classic Collection"],
  ...["V", "VMAX", "VSTAR", "Radiant", "Amazing", "GX", "Prism Star", "ex / EX", "BREAK", "Prime", "LEGEND", "LV.X", "Star ★", "Shining"].map(n => [{ "Prism Star": "Prism", "ex / EX": "ex", "Star ★": "Star" }[n] || n, n, n]), ["Secret", "Secreta (antiguas)", "Secreta (antiguas)"], // clases de Rubí y Zafiro a Espada y Escudo
  ["Secreta", "Secreta", "Secreta"], ...["●", "◆", "★", "★★", "★★★"].map(n => [n, n, "Gem Pack"]), ["Promo", "Promo", "Promo"], ["Energía", "Energía", "Energía"], ["—", "—", "Sin rareza"]];
const RINFO = Object.fromEntries(RGRP.map(([k, s, n], i) => [k, { s, n, i }]));
const R_EN = { IR: "AR", UR: "SR", SIR: "SAR", HR: "UR", MAR: "MA", MHR: "MUR", Pika: "PIKA", "Shiny Rare": "S", "Shiny Ultra Rare": "SSR",
  // nombres largos de pokemontcg.io (colecciones especiales)
  Common: "C", Uncommon: "U", Rare: "R", "Rare Holo": "Holo", "Double Rare": "RR", "Ultra Rare": "SR", "Illustration Rare": "AR", "Special Illustration Rare": "SAR", "Hyper Rare": "UR", "Black White Rare": "BWR", "ACE SPEC Rare": "ACE", MEGA_ATTACK_RARE: "MA", "Mega Hyper Rare": "MUR",
  Rainbow: "HR", "Rare Holo V": "V", "Holo Rare V": "V", "Rare Holo VMAX": "VMAX", "Holo Rare VMAX": "VMAX", "Rare Holo VSTAR": "VSTAR", "Holo Rare VSTAR": "VSTAR", "Rare Holo LV.X": "LV.X", "Rare BREAK": "BREAK", "Rare Prism Star": "Prism",
  "Radiant Rare": "Radiant", "Rare Shiny GX": "SSR", "Classic Collection": "Classic" }, R_JP = { "Pikachu 30": "PIKA", K: "Radiant" };
const rgKey = (rar, lang) => { const r = rar || "—"; return (lang === "JP" || lang === "KR" || lang === "CN" ? R_JP : R_EN)[r] || r };
const rgShort = k => RINFO[k]?.s || k, rgName = k => RINFO[k] ? (RINFO[k].s === RINFO[k].n ? RINFO[k].n : `${RINFO[k].s} · ${RINFO[k].n}`) : k;
const RGB30 = /^(me55|me55es|m6a|m6akr)$/;
/* papel holo de cada carta: qué patrón y qué parte de la carta lo lleva. No hay un dato completo por carta (TCGdex solo lo trae en unas pocas), así que la regla es fija:
   - holo normales: el patrón de su época en inglés, según Bulbapedia, y solo en la ventana de la ilustración (en japonés, desde Negro y Blanco, también en el borde; en inglés, desde Escarlata y Púrpura)
   - ex, V, GX…: el de su época, en toda la carta. Full art, arcoíris y doradas: relieve fino; las SAR, además, purpurina. McDonald's y Classic, confeti; promos, cosmos
   - en el resto (AR, shiny, ACE, mega ataque…) no hay un patrón documentado: el reparto es nuestro */
const FOIL_ERA = { "Negro y Blanco": "tinsel", XY: "diagonal", "Sol y Luna": "agua", "Espada y Escudo": "lineas", "Escarlata y Púrpura": "horizontal", "Megaevolución": "horizontal" };
const FOIL_R = { AR: "diagonal", SR: "relieve", SAR: "purpurina", MA: "agua", PIKA: "estrellas", S: "hielo", SSR: "hielo", ACE: "confeti", "★★★": "diagonal", UR: "oro", MUR: "oro", HR: "arco", FUR: "arco", Secreta: "arco" };
const FOIL_WIN = { "Base y Gym": [.11, .118, .89, .516], Neo: [.11, .118, .89, .516], "e-Card, VS y web": [.1, .125, .93, .485], EX: [.075, .104, .925, .47], "Negro y Blanco": [.085, .105, .925, .495], XY: [.08, .105, .92, .495], "Sol y Luna": [.075, .095, .925, .475], "Espada y Escudo": [.075, .1, .925, .48], "Escarlata y Púrpura": [.075, .1, .925, .48], "Megaevolución": [.075, .1, .925, .48] }; // izquierda, arriba, derecha y abajo, de 0 a 1
const isHolo = (c, s) => !!c?.img && !["C", "U", "BWR", "—", "Energía"].includes(c.rg) && (c.rg !== "R" || ["EN", "ES"].includes(s?.lang) && ["Escarlata y Púrpura", "Megaevolución"].includes(s.series)); // la R normal solo es holo en inglés y español desde Escarlata y Púrpura; Black White Rare no lo es
function foilOf(ref) { // { k: patrón, win: ventana (sin ella, toda la carta), border, text }
  const c = cardOf(ref); if (!c || c.art) return null;
  const [code, id] = canon(ref).split(":"), i = id.indexOf("-"), from = i > 0 ? id.slice(0, i) : code; // en las especiales, el set del que viene la carta
  const s = setBy(from) || setBy(code), era = s?.series, old = from === "xy12"; // Evolutions copia las cartas y las estrellas de 1999
  if (!isHolo(c, s)) return null;
  const k = /^mcd/.test(code) || c.rg === "Classic" ? "confeti" : FOIL_R[c.rg] || (c.rg === "Promo" ? "cosmos" : old || /^base[123]$/.test(from) ? "estrellas" : FOIL_ERA[era] || "cosmos");
  if (!["R", "Holo", "Amazing", "Shining", "Star", "Prism", "ACE", "Secret"].includes(c.rg) && !(c.rg === "ex" && era === "EX")) return { k, text: true };
  const jp = s?.lang === "JP" && !!FOIL_ERA[era];
  return { k, win: old ? [.11, .142, .89, .53] : FOIL_WIN[era] || [.075, .122, .935, .505], border: jp || k === "horizontal" || c.rg === "ex" };
}
const foilIn = f => f?.win ? `--in:${[f.win[1], 1 - f.win[2], 1 - f.win[3], f.win[0]].map(n => (n * 100).toFixed(1) + "%").join(" ")}` : ""; // la misma ventana, para el CSS
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } } };
const SIZES = ["2x2", "3x3", "4x3", "4x4"];
const parseSize = s => { const [c, r] = String(s).split("x").map(Number); return c && r ? { cols: c, rows: r } : null };

/* ---------- estado ---------- */
let sb = null, user = null, sets = [];
const setData = {};                                  // code → set json (+ byId)
let counts = LS.get("pa-counts", {});                // counts[owner][code][id] = n
let owner = "local", ownerName = "", canEdit = true; // de quién es lo que se ve
let myAlbums = [], albumsLocal = false;              // álbumes propios; local = sin tabla en Supabase
let sharedOwners = [];                               // [{id, name, canEdit}]
let cur = null;                                      // { kind: "set", code } | { kind: "album", album }
let editing = false, selSlot = null, pickTarget = null;
let peek = LS.get("pa-peek", false); // «Ver en color»: todas las cartas a color, las que tienes con borde fino e insignia, y tocar no marca
let view = LS.get("pa-view", { sec: "all", f: "all", q: "", rep: false });
let binders = LS.get("pa-binder", {});
let cv = LS.get("pa-cardview", { v: "binder", sz: "m" }); // vista de las cartas en un set: carpeta (hojas con bolsillos) o cuadrícula (cartas grandes con nombre)
let cf = { rar: "", t: "", il: "", o: LS.get("pa-cardord", "no") }; // filtros dentro de un set: rareza, tipo y orden
const TYPES = { G: "Planta", R: "Fuego", W: "Agua", L: "Rayo", P: "Psíquico", F: "Lucha", D: "Oscuro", M: "Metálico", N: "Dragón", C: "Incoloro", T: "Entrenador / Energía" };
const cfOk = c => (!cf.rar || c.rg === cf.rar) && (!cf.t || c.t === cf.t) && (!cf.il || ilsOf(c).some(a => ilKey(a) === cf.il));
// clave de un ilustrador: sin mayúsculas, acentos, espacios ni puntuación («aky CG Works» = «akyCG Works»)
const ilKey = a => (a || "").toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "");
// una carta puede ser de varios: «Shinji Higuchi + Noriko Takaya» cuenta para los dos
const ilsOf = c => c.il ? c.il.split(/\s*(?:\+|&|、|\/)\s*/).map(x => x.trim()).filter(Boolean) : [];
const IL_LANGS = ["EN", "ES", "JP", "KR"]; // en Ilustradores, las versiones JP y KR cuelgan de la misma ilustración que la EN
const busy = {}, pend = {};
let last = null, tt, lbRef = null, lbList = [];

const myId = () => user ? user.id : "local";
const defOwner = () => { const v = LS.get("pa-viewing", ""); /* «me» = la mía, elegida a mano */ return v && sharedOwners.some(o => o.id === v) ? v : myId() };
// candado único: bloquea todos los sets y álbumes en este navegador hasta que se quite.
// Hasta la 1.27 había uno por set o álbum (pa-lock): quien tuviera alguno puesto empieza con todo bloqueado
let locked = LS.get("pa-lockall", LS.get("pa-lock", []).length > 0);
const ownCounts = (o = owner) => (counts[o] ??= {});
const setCounts = (code, o = owner) => (ownCounts(o)[code] ??= {});
// una carta de una colección especial que también está en un set de la app («megacards:me2pt5-272» = «me2pt5:272»)
// se guarda una sola vez, en su set: marcarla en cualquiera de los dos sitios es lo mismo
// código → set. canon() y langOf() se llaman miles de veces por página: recorrer los 140 sets en cada una se notaba en el móvil
let byCode = new Map(), byCodeOf = null;
const setBy = code => { if (byCodeOf !== sets) { byCode = new Map(sets.map(s => [s.code, s])); byCodeOf = sets } return byCode.get(code) };
// sets antiguos («old»: ingleses anteriores a 2023): están para consultarlos. Van aparte en Sets y no cuentan en los porcentajes, salvo que los fijes con ★.
// No vale mirar si tienes cartas suyas: las V, GX o EX marcadas en una colección especial se guardan en su set antiguo
const inPlay = s => !s.old || favSets().includes(s.code);
const isSpecial = code => setBy(code)?.kind === "special";
const isMarks = code => setBy(code)?.kind === "dex"; // Álbum Pokédex: marcas de «tengo este Pokémon», no son cartas y no suman en los totales
const isRegular = code => { const s = setBy(code); return !!s && !s.kind };
const canon = ref => { const [code, id] = ref.split(":"), i = id ? id.indexOf("-") : -1; return i > 0 && isSpecial(code) && isRegular(id.slice(0, i)) ? id.slice(0, i) + ":" + id.slice(i + 1) : ref };
const countOf = (ref, o = owner) => { const [code, id] = canon(ref).split(":"); return ((counts[o] || {})[code] || {})[id] || (byCards(ref, o) ? 1 : 0) };
// Álbum Pokédex: un Pokémon (o una forma) cuenta si hay alguna carta suya, además de los marcados a mano. Se calcula al enseñarlo y nunca se guarda:
// en `counts` y en el servidor solo están las marcas a mano. Hacen falta los datos de tus sets y de la Pokédex (dexReady)
const monIds = new Map(); // dueño → Set, solo mientras dura el pintado en curso
const monsOf = o => { if (!monIds.has(o)) { monIds.set(o, ownedDex(o)); queueMicrotask(() => monIds.clear()) } return monIds.get(o) };
const byCards = (ref, o = owner) => { const [code, id] = ref.split(":"); return isMarks(code) && !!id && monsOf(o).has(+id.replace("f", "")) };
const dexReady = (o = owner) => Promise.all([loadOwned(o), loadDex().catch(() => { })]);
// la misma carta en otro idioma (sets/links.json, lo genera mklinks.py): si no tienes la inglesa, ocupa su hueco en la colección especial.
// Solo cambia lo que se enseña; cada marca sigue guardada en su set.
const fills = {}, loose = {}; // id del hueco → cartas de otros idiomas · colección → cartas de ese tipo sin versión inglesa
async function loadLinks() {
  try {
    const d = await getData("links");
    for (const [code, m] of Object.entries(d)) for (const [id, to] of Object.entries(m)) {
      const r = code + ":" + id;
      if (to[0] === "+") for (const s of to.slice(1).split(",")) (loose[s] ??= []).push(r); else (fills[to] ??= []).push(r);
    }
  } catch { } // sin este archivo, las especiales cuentan solo las inglesas
}
const rawCount = (ref, o = owner) => { const [code, id] = ref.split(":"); return counts[o]?.[code]?.[id] || 0 };
const twinOf = (ref, o = owner) => { const [code, id] = ref.split(":"); return fills[id] && isSpecial(code) ? fills[id].find(r => rawCount(r, o) > 0) : undefined };
const slotRef = ref => countOf(ref) > 0 ? ref : twinOf(ref) || ref; // carta que se enseña en ese hueco: la inglesa o la que tienes en otro idioma
const looseOf = code => isSpecial(code) ? (loose[code] || []).filter(r => rawCount(r) > 0) : [];
// cartas distintas que tienes de un set; en las especiales cuenta también las guardadas en su set (si sus datos están cargados)
const haveIn = (code, o = owner) => { const d = setData[code]; return d && isSpecial(code) ? d.cards.reduce((n, c) => n + (countOf(code + ":" + c.id, o) > 0 || !!twinOf(code + ":" + c.id, o)), 0) : d && isMarks(code) ? d.cards.filter(c => countOf(code + ":" + c.id, o) > 0).length : Object.keys(setCounts(code, o)).length };
// pasa a su set lo que se marcó en una colección especial (versiones anteriores a la 1.16.0)
function foldAliases(o, sync = true) {
  const all = counts[o]; if (!all) return false; let moved = false;
  for (const code of Object.keys(all)) {
    if (!isSpecial(code)) continue;
    for (const [id, n] of Object.entries(all[code])) {
      const to = canon(code + ":" + id); if (to === code + ":" + id) continue;
      const [rc, rid] = to.split(":"), m = setCounts(rc, o);
      m[rid] = Math.max(m[rid] || 0, n); delete all[code][id]; moved = true;
      if (sync) { push(rc, rid, o); push(code, id, o) }
    }
  }
  if (moved) saveCounts();
  return moved;
}
const saveCounts = () => { try { localStorage.setItem("pa-counts", JSON.stringify(counts, (k, v) => k.startsWith("v:") ? undefined : v)); return true } catch { return false } }; // false: sin sitio, o el navegador no deja guardar
const saveView = () => LS.set("pa-view", view);
// estado del guardado: si todo va bien no se ve nada. En el menú sale un aviso con un fallo, sin conexión o si algo lleva 4 s pendiente. El texto entero, en Ajustes
let waitT;
const setSync = t => {
  if (t === "Todo guardado" && dirty.size) t = "Quedan cartas por subir";
  const bad = /^(No se pudo|Sin conexión)/.test(t), st = bad ? "bad" : /…$|^Quedan/.test(t) ? "wait" : /^(Todo guardado|Solo lectura)/.test(t) ? "ok" : "off";
  $("#sync").textContent = t; $$(".syncdot").forEach(d => d.dataset.st = st);
  const warn = $("#syncBad"), say = () => { warn.lastElementChild.textContent = bad ? (t.startsWith("Sin") ? "Sin conexión" : "No se pudo guardar") : t; warn.hidden = false };
  clearTimeout(waitT); if (bad) say(); else if (st !== "wait") warn.hidden = true; else waitT = setTimeout(say, 4000);
};
// con una carta en grande, el aviso se apoya dentro del borde de abajo de la carta: así no tapa los botones
function toastSpot() { const b = $("#lbimg"); if (!$("#lb").hidden) document.body.style.setProperty("--lbtoast", Math.max(b.offsetTop + b.offsetHeight - 10, 60) + "px") }
addEventListener("resize", toastSpot);
function toast(msg, undo = true) { toastSpot(); $("#tmsg").textContent = msg; $("#undo").hidden = !undo; $("#toast").classList.add("on"); clearTimeout(tt); tt = setTimeout(() => $("#toast").classList.remove("on"), 3500) }

// los datos llevan la versión en la dirección: dentro de una versión no cambian, y sw.js los da de su caché sin esperar a la red
const getData = async name => { const r = await fetch(`sets/${name}.json?v=${APP_BUILD}`, { cache: "no-cache" }); if (!r.ok) throw new Error(name + ": " + r.status); return r.json() };
async function loadSet(code) {
  if (setData[code]) return setData[code];
  return setData[code] ??= prepSet(await getData(code));
}
function prepSet(s) {
  s.byId = Object.fromEntries(s.cards.map(c => [c.id, c]));
  for (const c of s.cards) c.rg = RGB30.test(s.code) && /^(RGB-)?[RGB]$/.test(c.id) ? "Secreta" : rgKey(c.rar, s.lang); // los Mew RGB del 30th: cada idioma les pone una rareza distinta (C, —, Secreta); van juntos
  return s;
}
// cartas que se cambiaron de colección especial (1.19.0: las Mega Attack salieron de «Mega»): los álbumes las encuentran en la nueva
const MOVED = { megacards: ["megaattack"] };
async function fixSlots(a) {
  const old = a.slots.filter(r => r && MOVED[r.split(":")[0]] && !cardOf(r)); if (!old.length) return;
  const to = [...new Set(old.flatMap(r => MOVED[r.split(":")[0]]))]; await Promise.all(to.filter(c => sets.some(s => s.code === c)).map(loadSet));
  a.slots = a.slots.map(r => { if (!r || !old.includes(r)) return r; const id = r.split(":")[1], n = MOVED[r.split(":")[0]].map(c => c + ":" + id).find(cardOf); return n || r });
}
const cardOf = ref => { const [code, id] = ref.split(":"); return setData[code]?.byId[id] };
const imgUrl = (code, c, big) => { if (!c?.img) return ""; const v = big ? (c.big || c.img) : c.img; return /^https?:/.test(v) ? v : `cards/${code}/${big ? "big" : "thumb"}/${v}.webp` };
// imagen intermedia, para cuando la carta se pinta grande en la cuadrícula: 600 px en TCGdex, 367 en Scrydex. Vacía si no hay.
// Las de pokemontcg.io se piden a Scrydex, que usa los mismos números y pesa menos que su propia miniatura.
// Menos los sets de 2003 a 2010 (ex, dp, pl y dc1), que en Scrydex son escaneos más apagados, y cel25c 15_A-D, que allí no están.
const midUrl = u => {
  if (/^https:\/\/assets\.tcgdex\.net\/.+\/low\.webp$/.test(u)) return u.replace(/low\.webp$/, "high.webp");
  if (/^https:\/\/images\.scrydex\.com\/.+\/small$/.test(u)) return u.replace(/small$/, "medium");
  const m = /^https:\/\/images\.pokemontcg\.io\/([^/]+)\/([^/]+)\.png$/.exec(u);
  return m && !m[2].endsWith("_hires") && !/^(ex|dp|pl)\d|^dc1$/.test(m[1]) && !/^15_/.test(m[2]) ? `https://images.scrydex.com/pokemon/${m[1]}-${m[2]}/medium` : "";
};
const midSeen = new Set(), midBad = new Set(); // las que ya han cargado y las que han fallado en esta visita
// la que ya se ha visto de esta carta, para ponerla de fondo mientras llega la grande
const seenUrl = (code, c) => { const u = imgUrl(code, c), m = u && midUrl(u); return m && midSeen.has(m) ? m : u };

/* ---------- servidor ----------
   Sin servidor la app funciona en modo local (todo se guarda en este navegador).
   El servidor sale de config.js (si alguien publica su propia copia con él) o del que se conecte en Ajustes,
   que se guarda solo en este navegador. La web pública se publica sin servidor. */
const validServer = (u, k) => /^https:\/\/[^\s/]+\/?$/.test(u || "") && /^(sb_publishable_|eyJ)[\w.-]+$/.test(k || "");
function takeConnectLink() {   // enlace #/conectar?u=…&k=… para conectar otro dispositivo de un toque
  const m = location.hash.match(/^#\/?conectar\?(.*)$/); if (!m) return;
  const p = new URLSearchParams(m[1]), url = p.get("u"), key = p.get("k");
  if (validServer(url, key)) LS.set("pa-server", { url: url.replace(/\/$/, ""), key });
  history.replaceState(null, "", location.pathname + location.search + "#/");
}
takeConnectLink();
const SERVER = SUPABASE_URL && SUPABASE_KEY ? { url: SUPABASE_URL, key: SUPABASE_KEY, fixed: true } : LS.get("pa-server", null);
// el enlace del correo se abre en el navegador, no en la app instalada. Si aquí no hay servidor, no sirve de nada: se ofrece copiarlo para pegarlo en la app
const mailIn = /[#&]access_token=.+&refresh_token=|[#&]refresh_token=.+&access_token=/.test(location.hash) ? location.href : "";
if (mailIn && !SERVER) {
  history.replaceState(null, "", location.pathname + "#/");
  const d = document.createElement("div"); d.className = "mailin"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Un paso más");
  d.innerHTML = `<div class="logincard"><h2>Un paso más</h2><p class="muted">Copia el enlace, vuelve a la app HoloAlbum y pégalo en «Entrar con el enlace». No se lo pases a nadie: sirve para entrar en tu cuenta.</p><input type="text" readonly aria-label="Enlace del correo"><div class="formrow"><button class="btn main" type="button">Copiar</button><button class="btn" type="button">Usar HoloAlbum aquí</button></div><p class="muted" role="status"></p></div>`;
  const i = d.querySelector("input"), [copy, stay] = d.querySelectorAll("button"); i.value = mailIn;
  copy.onclick = async () => { i.select(); i.setSelectionRange(0, 9999); try { await navigator.clipboard.writeText(mailIn) } catch { document.execCommand("copy") } d.querySelector("[role=status]").textContent = "¡Copiado! Vuelve a la app y pégalo." };
  stay.onclick = () => d.remove(); document.body.append(d);
}
if (mailIn && SERVER) setTimeout(() => toast("Ya estás dentro en este navegador. Para entrar también en la app instalada, pon una contraseña en «Ajustes».", false), 2500);
// cuentas opcionales de la web pública. Un servidor propio (el de config.js o el conectado en Ajustes) manda siempre: quien lo tiene no ve nada de esto
// Mientras la web no las trae, un enlace #/probar?u=…&k=…&g=… las enciende solo en ese navegador para poder probarlas (pa-cloud); al publicarlas deja de contar
function takeTryLink(t) {
  const m = !CLOUD_URL && t.match(/#\/?probar\?(.*)$/); if (!m) return false;
  const p = new URLSearchParams(m[1]), c = { u: p.get("u"), k: p.get("k"), g: p.get("g") };
  return validServer(c.u, c.k) && /^[\w.-]+\.apps\.googleusercontent\.com$/.test(c.g || "") && confirm(tr("¿Activar aquí las cuentas en pruebas?")) && !LS.set("pa-cloud", c);
}
if (takeTryLink(location.hash)) history.replaceState(null, "", location.pathname + "#/");
const TRY = !CLOUD_URL && LS.get("pa-cloud", null), CL = TRY ? { url: TRY.u, key: TRY.k, gid: TRY.g } : { url: CLOUD_URL, key: CLOUD_KEY, gid: GOOGLE_CLIENT_ID };
const CLOUD = !SERVER && validServer(CL.url, CL.key) && CL.gid ? { ...CL, url: CL.url.replace(/\/$/, "") } : null;
const connectLink = () => `${location.origin}${location.pathname}#/conectar?u=${encodeURIComponent(SERVER.url)}&k=${encodeURIComponent(SERVER.key)}`;
async function disconnect() { try { await sb?.auth.signOut({ scope: "local" }) } catch { } localStorage.removeItem("pa-server"); location.hash = "#/"; location.reload() }

/* ---------- estadísticas anónimas (Umami, sin cookies ni datos personales; no cuenta en localhost ni en la dirección técnica de Cloudflare) ---------- */
// «pa-nocount»: este navegador no cuenta. Se pone solo al conectar un servidor propio (los de casa) y sigue puesto
// aunque se desconecte; se cambia a mano en Ajustes → «No contar mis visitas». Los navegadores automáticos tampoco cuentan.
if (SERVER && !SERVER.fixed && LS.get("pa-nocount", null) === null) LS.set("pa-nocount", true);
const noCount = () => LS.get("pa-nocount", false) === true || navigator.webdriver === true;
const STATS = /^[0-9a-f-]{36}$/.test(UMAMI) && !/^(localhost|127\.|\[)|\.pages\.dev$/.test(location.hostname);
let statQ = []; // lo que pasa antes de que cargue el script
if (STATS && !noCount()) {
  const s = document.createElement("script");
  s.async = true; s.src = "https://cloud.umami.is/script.js";
  s.dataset.websiteId = UMAMI; s.dataset.autoTrack = "false"; // sin esto mandaría la dirección entera, con lo que lleve detrás de la #
  s.onload = () => { const q = statQ; statQ = null; q.forEach(statSend) }; s.onerror = () => { statQ = null }; document.head.appendChild(s);
}
// Solo salen secciones de esta lista (#/s/151, #/dex…); cualquier otra dirección cuenta como «otra». Así no se escapa un enlace de acceso, un id ni un nombre
function statPath() {
  if (onPub()) return "/coleccion";
  const h = location.hash.replace(/^#\/?/, "").split(/[?@]/)[0];
  if (/^(|sets|dex|buscar|cartas|repetidas|nuevas|escaneadas|ilustradores|novedades|logros|valor|rarezas|compartir|historico|pedir)$/.test(h) || /^compartir\/(cuenta|nombre|clave|personas|visible|sigues|copia|servidor|instalar|aviso|valor|fuentes)$/.test(h)) return "/" + h;
  const [k, a] = h.split("/"); if (k === "s") return sets.some(s => s.code === a) ? "/s/" + a : "/otra";
  return /^(a|u|w|dex|il|rarezas|logros)$/.test(k) ? `/${k}/:n` : "/otra";
}
let statFrom = (() => { try { const u = new URL(document.referrer); return u.origin === location.origin ? "" : u.origin } catch { return "" } })(); // de qué web llega: solo el dominio, y una vez
// cada dato se elige aquí a mano: no se reenvía nada de lo que Umami recoge por su cuenta
const statSend = x => { try { umami.track(p => ({ website: UMAMI, hostname: location.hostname, screen: p.screen, language: p.language, title: "HoloAlbum", ...x })) } catch { } };
const statPush = x => { if (!STATS || noCount() || !statQ && !window.umami) return; statQ ? statQ.push(x) : statSend(x) };
function trackView() { statPush({ url: statPath(), referrer: statFrom }); statFrom = "" }
// acciones: nombres fijos, sin datos. Con «luego», se cuenta al volver a cargar (entrar con Google recarga la página)
function act(name, later) { if (!STATS || noCount()) return; if (later) return LS.set("pa-act", name); statPush({ url: statPath(), name }) }
const actLate = () => { const n = LS.get("pa-act", ""); if (n) { localStorage.removeItem("pa-act"); act(n) } };
setTimeout(actLate);
// la primera carta de la colección propia, una vez por navegador. Se llama antes de guardarla
const actFirst = () => { if (!STATS || LS.get("pa-act1", false) || owner !== (user ? user.id : "local")) return; if (!nMarks(counts[owner])) act("primera-carta"); LS.set("pa-act1", true) };

/* ---------- arranque ---------- */
/* ---------- versión: avisa si hay una nueva publicada ---------- */
const APP_VERSION = "1.111.0", APP_BUILD = 191;
const semver = v => String(v).split(".").map(Number);
const newer = (a, b) => { const x = semver(a), y = semver(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) } return false };
let newVer = 0;
async function checkVersion() {
  try {
    const { version: v } = await (await fetch("version.json", { cache: "no-store" })).json();
    if (v && newer(v, APP_VERSION)) { newVer = v; $("#ver").hidden = false; $("#ver").innerHTML = `<b>!</b> Actualizar a la versión ${v}`; document.body.classList.add("hasupd") }
    return !!v;
  } catch { }
}
$("#verCheck").onclick = async () => {
  if (newVer) return $("#ver").click();
  $("#verCheck").textContent = "Buscando…"; const ok = await checkVersion();
  $("#verCheck").textContent = newVer ? `Actualizar a la versión ${newVer}` : "Buscar actualización"; if (!newVer) toast(ok ? "Ya tienes la última versión" : "No se pudo comprobar. Inténtalo con conexión", false);
};
$("#ver").onclick = async () => {
  $("#ver").textContent = "Actualizando…";
  try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update() } catch { }
  location.reload();
};
const SBLIB = "./vendor/supabase.js?v=2.121.0";
async function boot() {
  startI18n(); if (CLOUD) accPaint();
  const THEMES = { arco: "Arcoíris", esmeralda: "Verde y dorado", plata: "Plateado", ambar: "Ámbar", violeta: "Violeta", clasico: "Clásico" };
  const themeBox = $("#themes"), paintTheme = () => {
    const t = THEMES[LS.get("pa-theme", "")] ? LS.get("pa-theme", "") : "arco", h = document.documentElement; h.dataset.theme = t;
    $("meta[name=theme-color]").content = getComputedStyle(h).getPropertyValue("--dark").trim();
    themeBox.querySelectorAll("button").forEach(b => { const on = b.dataset.t === t; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1 });
  };
  themeBox.innerHTML = Object.entries(THEMES).map(([k, n]) => `<button type="button" role="radio" data-t="${k}"><i data-theme="${k}" aria-hidden="true"></i>${n}</button>`).join(""); paintTheme();
  const pickTheme = b => { if (!b) return; LS.set("pa-theme", b.dataset.t); paintTheme(); b.focus() };
  themeBox.onclick = e => pickTheme(e.target.closest("button"));
  themeBox.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], l = [...themeBox.children]; if (d) { e.preventDefault(); pickTheme(l.at((l.indexOf(document.activeElement) + d) % l.length)) } };
  $("#uiLang").value = UI; $("#uiLang").onchange = e => setUI(e.target.value);
  $("#uiQuick").textContent = UI === "en" ? "🇪🇸 Español" : "🇬🇧 English"; $("#uiQuick").onclick = () => setUI(UI === "en" ? "es" : "en");
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { });
  $("#verNow").textContent = "Versión " + APP_VERSION; paintNews(); checkVersion(); setInterval(checkVersion, 5 * 60e3);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkVersion() });
  [sets] = await Promise.all([getData("index"), loadLinks()]);
  if (SERVER) {
    const { createClient } = await import(SBLIB);
    sb = createClient(SERVER.url, SERVER.key, { global: { headers: { "X-Client-Info": "pokealbum/" + APP_VERSION } } }); // el servidor no deja guardar cartas a versiones viejas (supabase/07_version_minima.sql)
    const { data } = await sb.auth.getSession();
    user = data.session?.user ?? null;
    sb.auth.onAuthStateChange((_e, s) => { const was = user?.id; user = s?.user ?? null; if (was !== user?.id) start() });
  }
  for (const l of Object.values(wlStore).flat()) l.items = nowRefs(l.items);
  await accBoot();
  window.addEventListener("hashchange", route);
  await start(); takeMove();
}
async function start() {
  $("#who").textContent = user?.email || "";
  if (sb && !user) return onShared() || onPub() || visitIn() ? route() : showLogin();
  owner = myId();
  // si ya has entrado antes en este dispositivo, se pinta con lo guardado y se pone al día por detrás
  const c = user && LS.get("pa-cache", null), warm = !!(c?.uid === user?.id && c?.albums && counts[myId()]);
  const load = () => Promise.all([pull(myId()), loadMyAlbums(), loadShared()]);
  if (warm) {
    myAlbums = c.albums; albumsLocal = false; sharedOwners = c.shared || []; albSeen = c.alb || {};
    const was = JSON.stringify([myAlbums, sharedOwners]), uid = user.id;
    load().then(([changed]) => {
      if (user?.id !== uid) return; saveCache(); renderNav();
      if (JSON.stringify([myAlbums, sharedOwners]) !== was && !editing && $("#lb").hidden && !typing()) route(); else if (changed && owner === myId()) repaint();
    }).catch(() => { });
  } else { await load(); saveCache() }
  // si nunca has elegido de quién ver la colección, casi no tienes cartas y te comparten una sola, se abre esa
  if (!LS.get("pa-viewing", "") && sharedOwners.length === 1 && !sharedOwners[0].follow && Object.values(counts[myId()] || {}).reduce((n, m) => n + Object.keys(m).length, 0) < 10) LS.set("pa-viewing", sharedOwners[0].id);
  renderNav(); route().then(() => { if (menuAsked() && matchMedia("(max-width:899px)").matches) openMenu() });
  // el resto de sets, por detrás y cuando el móvil está libre: Sets, Buscar, Rarezas e Ilustradores abren al momento. No con «ahorro de datos»
  if (!navigator.connection?.saveData) setTimeout(() => (window.requestIdleCallback || setTimeout)(() => loadAllSets().then(loadDex).catch(() => { })), 1500);
  // las colecciones especiales que comparten cartas con sets de la app necesitan sus datos para contar bien su progreso
  Promise.all(sets.filter(s => s.links).map(s => loadSet(s.code))).then(renderNav).catch(() => { });
}

// menú lateral en móvil. Abierto, lo de detrás queda inerte (ni toques ni foco) y sin desplazamiento. Al cerrarse, el velo sigue
// parando toques un momento, para que el mismo toque (o uno doble) no llegue a lo que aparece debajo
let menuOpen = false, menuAt = 0, veilT;
const behind = () => [$(".main"), $("#tabbar")];
function openMenu() {
  menuOpen = true; menuAt = performance.now(); clearTimeout(veilT); document.body.classList.remove("closing"); document.body.classList.add("open"); document.documentElement.classList.add("noscroll");
  behind().forEach(e => { e.inert = true }); $("#menu").setAttribute("aria-expanded", "true"); $("#toast").classList.remove("on");
  watchBack(closeMenu);
}
function closeMenu() {
  if (!menuOpen) return; menuOpen = false; unwatch();
  document.body.classList.remove("open"); document.body.classList.add("closing"); document.documentElement.classList.remove("noscroll");
  behind().forEach(e => { e.inert = false }); $("#menu").setAttribute("aria-expanded", "false");
  clearTimeout(veilT); veilT = setTimeout(() => document.body.classList.remove("closing"), 350);
}
// móvil, dentro de un set: idiomas y vista en desplegables, y el buscador tras la lupa (en ordenador todo sigue a la vista)
const slim = matchMedia("(max-width:599px)");
function popClose() { $$(".langwrap.open,.viewwrap.open").forEach(w => { w.classList.remove("open"); w.querySelector("button").setAttribute("aria-expanded", "false") }) }
function setFind(on) { $("#bar").classList.toggle("finding", on); $("#qBtn").setAttribute("aria-expanded", on) }
function show(id) {
  for (const s of ["login", "home", "pub", "sets", "artists", "artist", "rarities", "rarity", "share", "album", "dex", "mon", "search", "scan", "wlist", "vlist", "mine", "awards", "award", "value", "news"]) $("#" + s).hidden = s !== id;
  $("#head").hidden = id === "pub"; if (headPub !== (id === "pub")) { headPub = !headPub; watchTitle() }
  $("#about").hidden = true; document.documentElement.classList.remove("boot"); // «Qué es» solo sale en la primera visita (showHome)
  $("#ring").hidden = id !== "album"; $("#headact").innerHTML = ""; $("#langWrap").hidden = true; $("#head").classList.remove("slim"); popClose();
  closeMenu(); kebClose();
  renderNav();
}
// barra de arriba (móvil): marca al principio de la página y, cuando el título ya no se ve, el nombre de la página
const HOME_TITLE = document.title; // el de index.html: es el que sale en Google
// tip: el subtítulo solo explica la página; en el móvil no sale, para que el contenido empiece antes
function setHead(kicker, title, sub, short = title, tip = false) {
  $("#subtitle").classList.toggle("tip", tip); $("#head").classList.toggle("athome", !$("#home").hidden);
  $("#kicker").textContent = kicker || ""; $("#title").textContent = title; $("#subtitle").textContent = sub || "";
  $("#mtitle").textContent = short; document.title = $("#home").hidden ? `${title} · HoloAlbum` : tr(HOME_TITLE);
}

let headIO = null, headPub = false; // headPub: la colección visible lleva su propio título
function watchTitle() {
  const bar = $(".mbar").offsetHeight; document.documentElement.style.setProperty("--mbar", bar + "px"); headIO?.disconnect(); headIO = null; if (!bar) return;
  headIO = new IntersectionObserver(es => { const e = es[es.length - 1]; document.body.classList.toggle("scrolled", !e.isIntersecting && e.boundingClientRect.top < bar) }, { rootMargin: `-${bar}px 0px 0px 0px` });
  headIO.observe(headPub && $("#pubT") || $("#title"));
}
watchTitle(); addEventListener("resize", watchTitle);
// al tirar de la página más allá del borde, iOS enseña el fondo de <html>: arriba, oscuro como la cabecera (style.css); más abajo, el de la página
const paintEdge = () => document.documentElement.classList.toggle("low", scrollY > innerHeight / 2);
addEventListener("scroll", paintEdge, { passive: true }); paintEdge();
// barra inferior (móvil): tocar la pestaña en la que ya estás sube arriba; Buscar abre el teclado si no hay nada escrito.
// El foco va dentro del propio toque: iOS no enseña el teclado si se pide después
$("#tabbar").addEventListener("click", e => {
  const a = e.target.closest("a"); if (!a) return;
  closeMenu();
  const here = a.getAttribute("href") === (location.hash || "#/"), find = a.dataset.tab === "search";
  if (here) { e.preventDefault(); window.scrollTo(0, 0); if (find) { $("#sQ").focus({ preventScroll: true }); $("#sQ").select() } }
  else if (find) focusFind();
});
function focusFind() { if (touch.matches && !FIND.q && (!sb || user)) { show("search"); $("#sQ").focus({ preventScroll: true }) } }
$("#mback").onclick = () => $("#back").click();
$(".mbrand").onclick = e => { if (/^#?\/?$/.test(location.hash)) { e.preventDefault(); window.scrollTo(0, 0) } }; // Inicio en el móvil: la bola de arriba, siempre visible
/* ---------- teclado del móvil ---------- */
// se esconde solo: con «Buscar» en el teclado, al empezar a desplazarse y al tocar una carta o cualquier otra cosa.
// Mientras está abierto, la barra inferior se aparta (en Android quedaría pegada encima del teclado)
const touch = matchMedia("(pointer:coarse)"), typing = () => { const a = document.activeElement; return a?.matches("input:not([type=checkbox],[type=radio],[type=range],[type=file]),textarea") ? a : null };
document.addEventListener("focusin", () => document.body.classList.toggle("kb", touch.matches && !!typing()));
document.addEventListener("focusout", () => setTimeout(() => { if (!typing()) document.body.classList.remove("kb") }, 50));
document.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing && touch.matches && e.target.matches?.("input[type=search]")) e.target.blur() });
document.addEventListener("touchmove", e => { const a = touch.matches && typing(); if (a?.type === "search" && !a.contains(e.target)) a.blur() }, { passive: true });
document.addEventListener("click", e => { const a = touch.matches && typing(); if (a?.type === "search" && !e.target.closest("input,label,textarea,.sx,#tabbar")) a.blur() }, true);
// «/» abre el buscador en el ordenador
document.addEventListener("keydown", e => {
  if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || typing() || document.activeElement?.matches("select") || !$("#lb").hidden || !$("#cv").hidden || document.querySelector("dialog[open]") || (sb && !user)) return;
  e.preventDefault(); if (location.hash === "#/buscar") { window.scrollTo(0, 0); $("#sQ").focus({ preventScroll: true }); $("#sQ").select() } else { linkNav = true; location.hash = "#/buscar" }
});
/* ---------- páginas de cartas (un ilustrador, una rareza, Mis cartas, una wishlist, un Pokémon) y sus listas: los mismos controles en todas ---------- */
const LUPA = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';
const CARDS = { art: ["#artist", "ilSets"], rar: ["#rarity", "rarBody"], mine: ["#mine", "mineGrid"], wl: ["#wlCards", "wlGrid"], vl: ["#vlCards", "vlGrid"], mon: ["#monCards", "dexCards"] }; // página: [caja, dónde van las cartas]
// «Añadir cartas» a un álbum: el mismo buscador que #/buscar, copiado de ahí (ids con p en vez de s), y además un filtro por set
{
  const t = document.createElement("template"); t.innerHTML = $("#search").innerHTML.replace(/\bid="s(?=[A-Z])/g, 'id="p').replace(/"find"/g, '"pick"');
  t.content.querySelector(".scanbtn").remove(); t.content.querySelector(".minesel").insertAdjacentHTML("beforeend", '<label>Set <select id="pSet"></select></label>');
  const body = $("#pickBody"); body.before(t.content.querySelector(".bar"), t.content.querySelector(".morepanel")); body.append(t.content);
}
for (const [k, [root, body]] of Object.entries(CARDS)) $(root).innerHTML = `
  <div class="bar cbar"><div class="tools ctl" data-ctl="${k}">
    <input type="search" class="cq" enterkeyhint="search" autocomplete="off" placeholder="Buscar carta o número…" aria-label="Buscar carta">
    ${k === "mine" ? '<nav class="seg cseg" id="mineTabs" aria-label="Qué cartas"></nav>' : k === "vl" ? "" : '<div class="seg cseg" data-cshow role="group" aria-label="Filtro"><button type="button" data-v="all">Todas</button><button type="button" data-v="have">Tengo</button><button type="button" data-v="miss">Me faltan</button></div>'}
    <button class="icobtn cfind" type="button" aria-expanded="false" aria-label="Buscar" title="Buscar">${LUPA}</button>
    <div class="viewpop"><div class="seg" data-cgroup role="group" aria-label="Vista"><button type="button" data-v="flat">Todo seguido</button><button type="button" data-v="set">Por set</button></div><div class="seg rowseg" data-size="flow" role="group" aria-label="Por fila"></div></div>
  </div></div>
  <div class="morepanel" data-panel="${k}" hidden>
    <div class="ctypes"><p class="mtlab" aria-hidden="true"><span>Tipo</span><b></b></p><div class="mtypes" role="group" aria-label="Tipo"></div></div>
    <div class="minesel">
      <label>Orden <select data-cord></select></label>
      <label>Era <select data-cf="era"></select></label>
      <label>Set <select data-cf="set"></select></label>
      <label>Rareza <select ${k === "rar" ? 'id="rSel"' : 'data-cf="rar"'}></select></label>
      ${k === "art" ? "" : '<label>Ilustrador <select data-cf="il"></select></label>'}
    </div>
  </div>
  <div class="mflags" role="group" aria-label="Idioma de las cartas"></div>
  <div class="empty cnone" hidden></div>
  <p class="muted small ceur" hidden></p>
  <div id="${body}"></div>
  <button class="btn more" type="button" hidden></button>`;
const LISTS = { il: ["#artists", "Buscar ilustrador…", "Buscar ilustrador", [["n", "Más ilustraciones"], ["az", "Nombre (A-Z)"], ["have", "Las que más tengo"], ["prog", "% que tengo"]]],
  rars: ["#rarities", "Buscar rareza…", "Buscar rareza", [["az", "De común a rara"], ["n", "Más cartas"], ["have", "Las que más tengo"], ["prog", "% que tengo"]]] };
for (const [k, [root, ph, lab, ord]] of Object.entries(LISTS)) $(root).innerHTML = `
  <div class="bar"><div class="tools ctl" data-ctl="${k}">
    <input type="search" class="cq" enterkeyhint="search" autocomplete="off" placeholder="${ph}" aria-label="${lab}">
    <div class="viewpop"><div class="seg" data-lview role="group" aria-label="Vista"><button type="button" data-v="grid">Cuadrícula</button><button type="button" data-v="table">Tabla</button></div></div>
  </div></div>
  <div class="morepanel" data-panel="${k}" hidden><div class="minesel">
    <label>Orden <select data-lord>${ord.map(([v, n]) => `<option value="${v}">${n}</option>`).join("")}</select></label>
    <label>Era <select data-lera></select></label>
  </div></div>
  <div class="mflags" role="group" aria-label="Idioma de las cartas"></div>
  <p class="muted linfo"></p>
  <div class="ilgrid"></div>
  <div class="settable idx" hidden></div>`;
// una × para borrar lo escrito en cualquier buscador: avisa como si se hubiera borrado a mano y deja el cursor puesto
$$("input[type=search]").forEach(i => {
  const w = document.createElement("span"), b = document.createElement("button"); w.className = "sfield"; i.before(w); w.append(i, b);
  b.type = "button"; b.className = "sx"; b.title = "Borrar"; b.setAttribute("aria-label", "Borrar"); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>';
  b.onpointerdown = e => e.preventDefault(); // que el teclado del móvil no se cierre y se vuelva a abrir
  b.onclick = () => { i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); i.focus({ preventScroll: true }) };
});
/* ---------- barra de controles: una sola pieza para todas las páginas ---------- */
// Cada página pone en [data-ctl] lo suyo (buscador, pestañas…) y, en .viewpop, sus vistas. De aquí salen los mismos botones de vista y de filtros;
// los filtros van en el [data-panel] del mismo nombre. En el móvil la vista es un desplegable y «Filtros», un icono; en el ordenador, todo a la vista
const ICO = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const sq4 = [[4, 4], [13.5, 4], [4, 13.5], [13.5, 13.5]].map(([x, y]) => `<rect x="${x}" y="${y}" width="6.5" height="6.5" rx="1.5"/>`).join("");
$$("[data-ctl]").forEach(row => {
  const k = row.dataset.ctl, pop = row.querySelector(".viewpop"), w = document.createElement("div");
  w.className = "viewwrap"; w.dataset.view = k; pop.before(w);
  w.innerHTML = `<button class="icobtn" type="button" data-v="grid" aria-expanded="false" aria-label="Vista" title="Vista">${ICO(`<g class="vgrid">${sq4}</g><g class="vtable"><path d="M4 6h16M4 12h16M4 18h16"/></g><g class="vbinder"><rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8.5 3.5v17M12.5 9h4M12.5 15h4"/></g>`)}</button>`; w.append(pop);
  row.insertAdjacentHTML("beforeend", `<span class="filwrap"><button class="chip fbtn" type="button" data-fil="${k}" aria-expanded="false" title="Filtros">${ICO('<path d="M4 7h16M7 12h10M10 17h4"/>')}<span>Filtros</span><b hidden></b></button><button class="filx" type="button" data-filx="${k}" title="Quitar filtros" aria-label="Quitar filtros" hidden><i></i></button></span>`);
});
// con solo dos vistas y nada más que elegir (clase two), en el móvil no hay desplegable: el botón enseña la otra vista y un toque cambia a ella
const VNAME = { grid: "Ver en cuadrícula", table: "Ver en tabla" };
$$(".viewwrap").forEach(w => { const g = w.querySelectorAll(".viewpop>*"); w.classList.toggle("two", g.length === 1 && !g[0].dataset.size && g[0].children.length === 2) });
const viewBtn = (k, v) => { const b = $(`[data-view="${k}"]>button`); b.dataset.v = v; if (b.parentElement.classList.contains("two")) { b.removeAttribute("aria-expanded"); b.title = VNAME[v === "table" ? "grid" : "table"]; b.setAttribute("aria-label", b.title) } };
function filCount(k, vals) { const n = vals.filter(Boolean).length, b = $(`[data-fil="${k}"] b`); b.hidden = !n; b.textContent = n; $(`[data-filx="${k}"]`).hidden = !n }
// en el ordenador se recuerda qué paneles estaban abiertos; en el móvil empiezan siempre cerrados: el número del botón avisa
const filOpen = slim.matches ? {} : { set: LS.get("pa-more", false), mine: LS.get("pa-minefil", false), ...LS.get("pa-fil", {}) };
function paintFil(k) { const b = $(`[data-fil="${k}"]`); $(`[data-panel="${k}"]`).hidden = !filOpen[k] || b.parentElement.hidden; b.setAttribute("aria-expanded", !!filOpen[k]) }
// el panel va debajo de la barra y se queda arriba al bajar, para no tapar las cartas; si se abre a media página, se asoma bajo la barra (clase peek) hasta que se sigue bajando
let peekY = null;
function setPeek(p, bar) {
  $$(".morepanel.peek").forEach(x => x.classList.remove("peek")); peekY = null; if (!p) return;
  p.classList.add("peek"); p.style.setProperty("--peek", (parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight + "px");
  setTimeout(() => { if (p.classList.contains("peek")) peekY = scrollY }, 150); // al abrirse, el navegador puede recolocar la página
}
$$("[data-fil]").forEach(b => { const k = b.dataset.fil; paintFil(k); b.onclick = () => {
  const p = $(`[data-panel="${k}"]`), bar = b.closest(".bar"), away = () => p.getBoundingClientRect().top < bar.getBoundingClientRect().bottom - 8;
  const close = !p.hidden && (p.classList.contains("peek") || !away());
  filOpen[k] = !close; if (!slim.matches) LS.set("pa-fil", filOpen); paintFil(k); setPeek(!close && away() ? p : null, bar);
} });
addEventListener("scroll", () => { if (peekY !== null && Math.abs(scrollY - peekY) > 120) setPeek() }, { passive: true });
// pestañas que mueven un <select> oculto
const paintSel = id => $$(`[data-sel="${id}"] [data-v]`).forEach(b => b.setAttribute("aria-pressed", b.dataset.v === $("#" + id).value));
$$("[data-sel]").forEach(g => g.addEventListener("click", e => { const b = e.target.closest("[data-v]"), s = $("#" + g.dataset.sel); if (b && s.value !== b.dataset.v) { s.value = b.dataset.v; s.dispatchEvent(new Event("change", { bubbles: true })) } }));
// tamaño: en el móvil, cuántas por fila; en el ordenador, S, M o L. Se recuerda aparte para los sets, las demás cartas y la Pokédex
const FILA = { set: { s: 3, m: 2, l: 1 }[cv.sz] || 3, flow: 3, dex: [3, 4].includes(+LS.get("pa-dexcols", 0)) ? +LS.get("pa-dexcols", 0) : 3, ...LS.get("pa-fila", {}) };
for (const k in FILA) FILA[k] = Math.min(FILA[k], 4); // hasta la 1.97 se podían poner 5
const TAM = { set: cv.sz || "m", flow: "s", dex: "m", ...LS.get("pa-tam", {}) };
function paintSizes() {
  const mob = slim.matches, now = mob ? FILA : TAM, name = { s: "Pequeñas", m: "Medianas", l: "Grandes" };
  $$("[data-size]").forEach(g => { const k = g.dataset.size;
    g.innerHTML = (mob ? k === "dex" ? [2, 3, 4] : [1, 2, 3, 4] : ["s", "m", "l"]).map(v => `<button type="button" data-v="${v}" aria-pressed="${now[k] === v}"${mob ? "" : ` title="${name[v]}"`}>${mob ? v : v.toUpperCase()}</button>`).join("") });
  for (const k in FILA) { document.body.style.setProperty("--n" + k, FILA[k]); document.body.dataset["n" + k] = mob ? FILA[k] : TAM[k] }
}
paintSizes(); slim.addEventListener("change", paintSizes);
document.addEventListener("click", e => {
  const b = e.target.closest("[data-size] [data-v]"); if (!b) return; const g = b.parentElement, k = g.dataset.size, v = b.dataset.v;
  if (slim.matches) { FILA[k] = +v; LS.set("pa-fila", FILA) } else { TAM[k] = v; LS.set("pa-tam", TAM) }
  paintSizes(); g.querySelector("[aria-pressed=true]").focus({ preventScroll: true }); if (k === "set") fitNames(); growArt();
});
// el globito con la X de «Filtros» deja a cero todo lo que cuenta su número
const FILX = {
  sets: () => { $("#fSerie").value = ""; $("#fSort").value = "date:desc"; $("#fHidden").checked = histWant = false; renderSets() },
  dex: () => { $("#dexCatSel").value = dexCat = "all"; $("#dexThemeSel").value = dexType = dexTheme = ""; $("#dexMine").checked = false; dexShown = 200; renderDex() },
  il: () => listReset("il"), rars: () => listReset("rars"), art: () => cardsReset("art"), rar: () => cardsReset("rar"), mine: () => cardsReset("mine"), wl: () => cardsReset("wl"), vl: () => cardsReset("vl"), mon: () => cardsReset("mon"),
  find: () => findReset(FIND), pick: () => findReset(PICK),
  set: () => { Object.assign(cf, { rar: "", t: "", il: "" }); if (cur.kind === "set") { cf.o = "no"; LS.set("pa-cardord", "no"); view.sec = "all"; view.th = "" } saveView(); renderAlbum() },
};
$$("[data-filx]").forEach(b => b.onclick = () => { FILX[b.dataset.filx](); b.previousElementSibling.focus({ preventScroll: true }) });

let navDepth = -1;
function backTarget() { const h = location.hash; return h.startsWith("#/compartir/") ? "#/compartir" : h.startsWith("#/dex/") ? "#/dex" : h.startsWith("#/il/") ? "#/ilustradores" : h.startsWith("#/rarezas/") ? "#/rarezas" : h.startsWith("#/logros/") ? "#/logros" : "#/" }
$("#back").onclick = () => { if (navDepth > 0) history.back(); else location.hash = backTarget() };
let linkNav = false, mineKeep = false;
document.addEventListener("click", e => { const a = e.target.closest('a[href^="#/"]'); if (a && !e.defaultPrevented) linkNav = true });
async function route() {
  if (/^#\/?probar\?/.test(location.hash)) { takeTryLink(location.hash); location.replace("#/"); return location.reload() }
  if (/^#\/?conectar\?/.test(location.hash)) { takeConnectLink(); return location.reload() }
  navDepth++; closeModals(); trackView(); tipSet = "";
  mineKeep = !linkNav; // al volver o cambiar de pestaña, «Mis cartas» conserva sus filtros; al entrar por un enlace, empieza sin ellos
  if (linkNav) { linkNav = false; requestAnimationFrame(() => window.scrollTo(0, 0)) }
  $("#back").hidden = $("#mback").hidden = !/^#\/(dex\/|s\/|a\/|u\/|w\/|il\/|rarezas\/.|escaneadas|cartas|repetidas|nuevas|novedades|valor|logros\/)/.test(location.hash);
  if (onShared()) return showShared();
  if (onPub()) return showPub();
  const vis = visitIn(), at = location.hash; if (vis) { const v = await loadVisit(vis); if (location.hash !== at) return; if (!v) return location.replace("#/@" + vis) }
  if (sb && !user && !vis) return showLogin();
  let h = location.hash.replace(/^#\/?/, "");
  if (h && !/^(s|a|u|w|sets|historico|compartir|pedir|dex|ilustradores|il|rarezas|buscar|escaneadas|novedades|logros|(cartas|repetidas|nuevas|valor)(@.*)?)(\/|$)/.test(h)) { const [code, who] = h.split("@"); if (sets.some(s => s.code === code)) { location.replace(`#/s/${code}${who ? "@" + who : ""}`); return } h = "" }
  const [kind, arg = ""] = h.split("/");
  editing = false; selSlot = null;
  if (missFor && location.hash !== missFor.h) { view.f = missFor.f; missFor = null }
  if (kind === "s") { const [code, who] = arg.split("@"); if (sets.some(s => s.code === code)) return openSet(code, who) }
  if (kind === "a" && arg) return openAlbum(arg);
  if (kind === "u" && arg) return showHome(arg);
  if (kind === "w" && arg) return showWl(arg);
  { const [k, who] = kind.split("@"); if (MINE[k]) return showMine(k, who); if (k === "valor") return showValue(who) }
  if (kind === "sets") return showSets();
  if (kind === "buscar") return showSearch();
  if (kind === "escaneadas") return showScan();
  if (kind === "ilustradores") return showArtists();
  if (kind === "il" && arg) return showArtist(decodeURIComponent(arg));
  if (kind === "rarezas") return showRarity(decodeURIComponent(arg));
  if (kind === "compartir") return showShare();
  if (kind === "novedades") return showNews();
  if (kind === "logros") return showAwards(arg);
  if (kind === "historico" || kind === "pedir") { navDepth--; return location.replace("#/sets") } // desde la 1.62 todo está en Sets
  if (kind === "dex") return arg ? showMon(+arg) : showDex();
  showHome(defOwner());
}

/* ---------- login ---------- */
function showLogin() {
  show("login"); if (!$("#email").value) $("#email").value = LS.get("pa-email", ""); if (!$("#email").value) $("#email").value = LS.get("pa-email", ""); setHead("", "HoloAlbum", "Tus colecciones Pokémon, carta a carta."); setSync("Sin sesión");
  $("#navAlbums").innerHTML = $("#navWl").innerHTML = $("#navSpecial").innerHTML = "";
}
$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const email = $("#email").value.trim(), pass = $("#pass").value;
  if (!email) return;
  LS.set("pa-email", email);
  if (e.submitter?.value === "link" || !pass) {
    $("#loginMsg").textContent = "Enviando…";
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
    $("#loginMsg").textContent = error ? (/new user|sign ?ups? not allowed|not invited/i.test(error.message) ? "Este email no está invitado en este servidor." : "No se pudo enviar: " + error.message) : "¡Enviado! Abre el enlace en este mismo navegador o cópialo y pégalo abajo. Después pon una contraseña en «Ajustes».";
    return;
  }
  $("#loginMsg").textContent = "Entrando…";
  const { error } = await sb.auth.signInWithPassword({ email, password: pass });
  $("#loginMsg").textContent = error ? (/invalid/i.test(error.message) ? "Email o contraseña incorrectos. Si aún no tienes contraseña, pide un enlace." : "No se pudo entrar: " + error.message) : "";
});
// una app instalada no comparte sesión con Safari, y el enlace del correo se abre siempre allí: pegándolo se entra aquí
// Vale el enlace del correo (…/verify?token=…), también envuelto por el programa de correo, o la dirección a la que lleva (…#access_token=…)
function emailLink(t) {
  try { for (let i = 0; i < 3 && !/[?&#](token|access_token)=/.test(t); i++) t = decodeURIComponent(t) } catch { }
  const g = k => decodeURIComponent(t.match(new RegExp("[?&#]" + k + "=([^&#\\s]+)"))?.[1] || "");
  if (g("access_token") && g("refresh_token")) return { access_token: g("access_token"), refresh_token: g("refresh_token") };
  return g("token") ? { token_hash: g("token"), type: g("type") || "email" } : null;
}
$("#linkForm").addEventListener("submit", async e => {
  e.preventDefault(); const l = emailLink($("#linkIn").value.trim());
  if (!l) return $("#loginMsg").textContent = "Ese no parece el enlace del correo.";
  $("#loginMsg").textContent = "Entrando…";
  const { error } = l.token_hash ? await sb.auth.verifyOtp(l) : await sb.auth.setSession(l);
  $("#loginMsg").textContent = error ? (/expired|invalid/i.test(error.message) ? "Ese enlace ya se ha usado o ha caducado. Pide otro." : "No se pudo entrar: " + error.message) : "";
  if (!error) { $("#linkIn").value = ""; toast("Ya estás dentro. Pon una contraseña en «Ajustes» para la próxima vez.", false) }
});
$("#logout").addEventListener("click", async () => { if (CLOUD) return accOut(); if (sb) await sb.auth.signOut(); localStorage.removeItem("pa-cache"); location.hash = "" });
$("#goLocal").addEventListener("click", e => { e.preventDefault(); disconnect() });

/* ---------- menú lateral ---------- */
{ const g = LS.get("pa-navg", {}); $$(".navg").forEach(d => { if (g[d.dataset.g] === false) d.open = false; if (g[d.dataset.g] === true) d.open = true; /* «Colecciones especiales» empieza plegado */ d.addEventListener("toggle", () => { const x = LS.get("pa-navg", {}); x[d.dataset.g] = d.open; LS.set("pa-navg", x) }) }) }
for (const b of ["#newAlbumSide", "#newWlSide"]) $(b).addEventListener("click", e => e.preventDefault(), true);
// data-ptr: lo último que se ha usado es el ratón o el dedo, no el teclado
addEventListener("pointerdown", () => document.documentElement.toggleAttribute("data-ptr", true), true);
addEventListener("keydown", e => { if (!e.metaKey && !e.ctrlKey && !e.altKey) document.documentElement.removeAttribute("data-ptr") }, true);
$("#viewing").onchange = e => { LS.set("pa-viewing", e.target.value === myId() ? "me" : e.target.value);
  // si la dirección fija de quién es (…@id o #/u/id), se quita para que mande lo elegido
  const h = location.hash, h2 = h.startsWith("#/u/") ? "#/" : h.split("@")[0]; if (h2 !== h) location.hash = h2; else route() };
$("#menu").onclick = () => menuOpen ? closeMenu() : openMenu();
const menuAsked = () => { try { const x = sessionStorage.getItem("pa-menu"); sessionStorage.removeItem("pa-menu"); return x } catch { } }; // «Menú» pulsado desde el escáner
$("#scrim").onclick = () => { if (menuOpen && performance.now() - menuAt > 350) closeMenu() };
document.addEventListener("keydown", e => { if (e.key === "Escape" && menuOpen) closeMenu() });
matchMedia("(min-width:900px)").addEventListener("change", closeMenu);
// «Ajustes» aparece justo donde estaba el botón Menú: un toque doble no debe abrirlo
$("#side").addEventListener("click", e => { if (menuOpen && performance.now() - menuAt < 350) { e.preventDefault(); e.stopPropagation() } }, true);
$("#side").addEventListener("click", e => { const a = e.target.closest("a"); if (!a) return; if (menuOpen && a.getAttribute("href") === (location.hash || "#/")) closeMenu(); else if (menuOpen && a.dataset.nav === "search") { closeMenu(); focusFind() } });
/* el dedo sobre el menú solo mueve la lista del menú. iOS pasa el gesto a la página de detrás si la zona tocada no se desplaza
   (el logo, el pie, una lista que cabe entera) o si la lista está en un extremo: en esos casos se anula. Deslizar a la izquierda lo cierra */
{ const side = $("#side"); let x = 0, y = 0, top = 0, box = null, dir = "", manual = false;
  $("#scrim").addEventListener("touchmove", e => { if (e.cancelable) e.preventDefault() }, { passive: false });
  side.addEventListener("touchstart", e => { box = [$("#side .nav"), side].find(n => n.scrollHeight > n.clientHeight + 1 && getComputedStyle(n).overflowY === "auto" && n.contains(e.target)) || null; x = e.touches[0].clientX; y = e.touches[0].clientY; top = box?.scrollTop ?? 0; dir = ""; manual = false }, { passive: true });
  side.addEventListener("touchmove", e => {
    if (!menuOpen || e.touches.length > 1) return;
    const dx = e.touches[0].clientX - x, d = y - e.touches[0].clientY;
    dir ||= Math.hypot(dx, d) < 6 ? "" : Math.abs(dx) > Math.abs(d) * 1.3 ? "x" : "y";
    const room = box && (d > 0 ? top + box.clientHeight < box.scrollHeight - 1 : top > 0);
    if (e.cancelable && (dir === "x" || !room)) e.preventDefault();
    if (dir !== "y" || !room) return;
    if (!manual && Math.abs(d) > 40 && box.scrollTop === top) manual = true; // red de seguridad para iPhone: si no se desplaza sola, se desplaza a mano
    if (manual) box.scrollTop = top + d }, { passive: false });
  side.addEventListener("touchend", e => { if (menuOpen && dir === "x" && e.changedTouches[0].clientX - x < -60) closeMenu() }) }
// mismo trazo y mismo color que los demás iconos del menú, para que valgan con cualquier tema
const NAV_ALB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M6.5 2H17.5A2.5 2.5 0 0 1 20 4.5v15a2.5 2.5 0 0 1-2.5 2.5H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2zM7 4v16h1.6V4zM11.4 6.5v5h5.4v-5z"/></svg>', NAV_WL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.8 4.3 13.1a5.1 5.1 0 0 1 0-7.2 5.1 5.1 0 0 1 7.2 0l.5.5.5-.5a5.1 5.1 0 0 1 7.2 0 5.1 5.1 0 0 1 0 7.2z"/></svg>';
const navAsked = new Set(); // álbumes ajenos ya pedidos para el menú
function renderNav() {
  const h = location.hash || "#/", me = defOwner();
  const link = (href, label, extra = "", icon = "") => `<a href="${href}"${h === href || h.startsWith(href + "@") ? ' aria-current="page"' : ""}>${icon}<span class="lbl">${esc(label)}</span>${extra}</a>`;
  // los álbumes, como todo lo demás del menú, son de la colección que estás viendo
  const own = me === myId(), albs = own ? myAlbums : albSeen[me] || [];
  if (!own && !albSeen[me] && !navAsked.has(me)) { navAsked.add(me); albumsOf(me).then(renderNav).catch(() => navAsked.delete(me)) }
  $("#navAlbH").textContent = own ? "Mis álbumes" : "Álbumes"; $("#newAlbumSide").hidden = !own;
  $("#navAlbums").innerHTML = albs.map(a => link(`#/a/${a.id}`, a.name, `<small>${a.slots.filter(Boolean).length}</small>`, NAV_ALB)).join("") ;
  const wlEd = wlCan(me);
  $("#navWl").innerHTML = wlOf(me).map(l => link(`#/w/${l.id}`, l.name, `<small>${l.items.length}</small>`, NAV_WL)).join("") || `<p class="navempty">Aún no hay wishlists</p>`;
  $("#newWlSide").hidden = !wlEd;
  const navSet = eds => { const s = mainEd(eds, me), h2 = haveIn(s.code, me); return link(`#/s/${s.code}`, eds[0].name, `<small>${Math.round(h2 / s.count * 100)}%</small>`, `<img src="${esc(s.cover)}" alt="" loading="lazy">`) };
  $("#navSpecial").innerHTML = editions(s => s.kind === "special").map(navSet).join("");
  $("#viewingBox").hidden = !sharedOwners.length;
  const v = defOwner(); $("#viewing").innerHTML = `<option value="${esc(myId())}">Mía</option>` + sharedOwners.map(o => `<option value="${esc(o.id)}">${esc(o.name)}</option>`).join(""); $("#viewing").value = v;
  $("#viewingAva").textContent = (sharedOwners.find(o => o.id === v)?.name || user?.email || "?")[0].toUpperCase();
  $$("[data-nav]").forEach(a => a.toggleAttribute("aria-current", (a.dataset.nav === "home" && (h === "#/" || h === "#" || h === "")) || (a.dataset.nav === "sets" && h === "#/sets") || (a.dataset.nav === "search" && h === "#/buscar") || (a.dataset.nav === "scan" && h === "#/escaneadas") || (a.dataset.nav === "artists" && /^#\/il/.test(h)) || (a.dataset.nav === "rarity" && h.startsWith("#/rarezas")) || (a.dataset.nav === "value" && h.startsWith("#/valor")) || (a.dataset.nav === "awards" && h.startsWith("#/logros")) || (a.dataset.nav === "share" && h.startsWith("#/compartir")) || (a.dataset.nav === "dex" && h.startsWith("#/dex")) || (a.dataset.nav === "dexalbum" && h.startsWith("#/s/dexalbum"))));
  $$(".navg").forEach(d => d.classList.toggle("here", !!d.querySelector("[aria-current]"))); // plegado, el título marca que estás dentro
  const code = h.startsWith("#/s/") ? h.slice(4).split("@")[0] : "";
  const tab = h.startsWith("#/@") || h.includes("@v:") ? "" : /^#?\/?$/.test(h) || h.startsWith("#/u/") ? "home" : h === "#/escaneadas" ? "scan" : h === "#/sets" || (code && isRegular(code)) ? "sets" : h === "#/buscar" ? "search" : "menu";
  $$("#tabbar [data-tab]").forEach(a => a.dataset.tab === tab ? a.setAttribute("aria-current", a.tagName === "A" ? "page" : "true") : a.removeAttribute("aria-current"));
}

/* ---------- datos remotos: colección ---------- */
// REGLA: Supabase devuelve como mucho 1000 filas por consulta. Toda lectura de listas pasa por
// selectAll (páginas de 1000 con orden estable) y toda escritura masiva por upsertAll (lotes de 500).
const PAGE = 1000;
async function selectAll(build) {
  const out = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().range(from, from + PAGE - 1);
    if (error) return { data: null, error };
    out.push(...data); if (data.length < PAGE) return { data: out, error: null };
  }
}
// lo que se ha cambiado aquí y el servidor aún no tiene. Se guarda para que sobreviva a cerrar la app, y al volver la conexión
// se sube solo esto: subir la colección entera devolvía lo que se había borrado desde otro sitio
const dirty = new Set(LS.get("pa-dirty", []));
const setDirty = (ks, on) => { for (const k of ks) on ? dirty.add(k) : dirty.delete(k); LS.set("pa-dirty", [...dirty]) };
const flush = o => { if (sb && user && (o === user.id || (o === owner && canEdit))) for (const k of [...dirty]) { const [w, code, id] = k.split(":"); if (w === o && !busy[k]) push(code, id, o) } };
// el servidor pide una versión más nueva (07_version_minima.sql): no se da por perdido, sigue pendiente hasta que se actualice
let oldAsked = false;
const tooOld = error => { if (error?.code !== "PT426") return false; checkVersion(); if (!oldAsked) { oldAsked = true; toast("Actualiza HoloAlbum para guardar los cambios: recarga la página", false) } return true };
async function upsertAll(o, m) { // m = { set_code: { card_id: n } }, solo n > 0
  const rows = []; for (const [code, ids] of Object.entries(m)) for (const [id, n] of Object.entries(ids)) if (n > 0) rows.push({ user_id: o, set_code: code, card_id: id, count: n });
  const key = r => o + ":" + r.set_code + ":" + r.card_id; setDirty(rows.map(key), true);
  for (let i = 0; i < rows.length; i += 500) {
    const part = rows.slice(i, i + 500), { error } = await sb.from("collection").upsert(part);
    if (error) { tooOld(error); setSync("No se pudo guardar (" + error.message + ")"); return }
    setDirty(part.filter(r => (counts[o]?.[r.set_code]?.[r.card_id] || 0) === r.count).map(key), false); // si ha cambiado mientras tanto, sigue pendiente
  }
  setSync("Todo guardado");
}
let channel = null, channelOwner = null;
// Cambiar de página no espera a la red: fresh() deja pintar ya con lo guardado y, si hace más de un minuto de la última descarga, la repite por detrás
const pulled = {}, pulling = {}, touched = {}; // por dueño: última descarga y la que está en marcha · por carta: última vez que cambió aquí
const syncMsg = o => setSync(o === user.id || canEdit ? "Todo guardado" : "Solo lectura");
async function fresh(o = owner) {
  if (isVisit(o)) return;
  if (!sb || !user || !counts[o]) return pull(o);
  listen(o);
  if (Date.now() - (pulled[o] || 0) < 60e3) { syncMsg(o); return }
  pull(o).then(changed => { if (changed && owner === o) repaint() }).catch(() => { });
}
const sameCounts = (a, b) => { const ks = m => Object.keys(m).filter(k => Object.keys(m[k]).length), x = ks(a), y = ks(b); return x.length === y.length && x.every(k => { const p = a[k], q = b[k]; if (!q) return false; const i = Object.keys(p); return i.length === Object.keys(q).length && i.every(c => p[c] === q[c]) }) };
function repaint() { // la colección que se ve ha cambiado fuera: se repinta la página sin moverla
  const on = id => !$("#" + id).hidden;
  if (on("home")) showHome(owner); else if (on("sets")) renderSets(); else if (on("artists") && artists) renderList("il"); else if (on("rarities") && rarBy) renderList("rars");
  else if (on("album") && cur?.set?.kind === "special" && !editing) renderAlbum();
  else { $$("main [data-ref]").forEach(el => paintEl(el)); if (cur) { stats(); filter(); paintMons() } if (on("search")) searchCount(FIND) }
  if (on("scan")) renderScan(); if (on("mine")) { const o = owner; loadOwned(o).then(() => { if (owner === o && on("mine")) renderMine() }) } // los datos de las cartas recién bajadas pueden no estar aún
  for (const id of ["awards", "award"]) if (on(id)) { const o = owner; loadOwned(o).then(() => awReady(id === "award")).catch(() => { }).then(() => { if (owner === o && on(id)) id === "award" ? renderAward() : renderAwards() }) }
  if (on("value")) valueNow();
  if (lbRef) lbRender(); renderNav();
}
const pull = (o = owner) => pulling[o] ??= pullNow(o).finally(() => { delete pulling[o] });
async function pullNow(o) { // → true si ha cambiado algo
  if (isVisit(o)) return false;
  if (!sb || !user) { foldAliases(o, false); setSync("Guardado en este dispositivo"); return false }
  setSync("Sincronizando…"); const t0 = Date.now(), before = counts[o] && structuredClone(counts[o]);
  const { data, error } = await selectAll(() => sb.from("collection").select("set_code,card_id,count").eq("user_id", o).order("set_code").order("card_id"));
  if (error) { setSync("Sin conexión: guardado aquí"); return false }
  const remote = {};
  for (const r of data) (remote[r.set_code] ??= {})[r.card_id] = r.count;
  // lo que se ha marcado o ha llegado mientras se descargaba es más nuevo que la descarga
  for (const k of new Set([...Object.keys(touched), ...dirty])) {
    const [w, code, id] = k.split(":"); if (w !== o || (!(touched[k] >= t0) && !busy[k] && !pend[k] && !dirty.has(k))) continue;
    const n = counts[o]?.[code]?.[id] || 0; if (n) (remote[code] ??= {})[id] = n; else if (remote[code]) delete remote[code][id];
  }
  const local = counts.local || {};
  if (!CLOUD && o === user.id && !data.length && Object.values(local).some(m => Object.keys(m).length)) {
    counts[o] = local; delete counts.local;               // primera vez: subir lo marcado sin cuenta
    upsertAll(o, local);
  } else counts[o] = remote;
  foldAliases(o);
  saveCounts(); flush(o);
  pulled[o] = Date.now(); syncMsg(o); if (o === owner || !channelOwner) listen(o);
  return !before || !sameCounts(before, counts[o]);
}
function listen(o) {
  if (!sb || CLOUD || channelOwner === o) return; // en las cuentas públicas no hay cambios en directo: se traen al abrir la app o al volver a ella
  if (channel) sb.removeChannel(channel);
  channelOwner = o;
  channel = sb.channel("col-" + o).on("postgres_changes", { event: "*", schema: "public", table: "collection", filter: "user_id=eq." + o }, p => {
    const r = p.new && p.new.card_id ? p.new : p.old; if (!r?.card_id || (r.user_id && r.user_id !== o)) return;
    const k = o + ":" + r.set_code + ":" + r.card_id; if (busy[k] || pend[k]) return;
    const n = p.eventType === "DELETE" ? 0 : (p.new.count | 0);
    const m = setCounts(r.set_code, o); if ((m[r.card_id] || 0) === n) return;
    if (n) m[r.card_id] = n; else delete m[r.card_id]; touched[k] = Date.now();
    foldAliases(o); saveCounts();
    if (o === owner) { paintRef(r.set_code + ":" + r.card_id, n > 0); if (cur) stats(); if (view.f !== "all") filter(); if (!$("#home").hidden) { clearTimeout(homeT); homeT = setTimeout(() => { if (!$("#home").hidden && owner === o) showHome(o) }, 1500) } }
  }).subscribe();
}
async function push(code, id, o = owner) {
  if (!sb || !user || (o !== user.id && !canEdit)) return;
  const k = o + ":" + code + ":" + id; touched[k] = Date.now(); setDirty([k], true); if (busy[k]) { pend[k] = true; return }
  busy[k] = true; setSync("Guardando…");
  try {
    const n = ((counts[o] || {})[code] || {})[id] || 0;
    const q = n > 0 ? sb.from("collection").upsert({ user_id: o, set_code: code, card_id: id, count: n })
                    : sb.from("collection").delete().match({ user_id: o, set_code: code, card_id: id });
    const { error } = await q; if (!tooOld(error) && !pend[k] && (!error || error.code)) setDirty([k], false); // con código, lo ha rechazado el servidor: repetirlo no sirve
    setSync(!error ? "Todo guardado" : error.code ? "No se pudo guardar (" + error.message + ")" : "Sin conexión: guardado aquí");
  } catch { setSync("Sin conexión: guardado aquí") }
  busy[k] = false; touched[k] = Date.now(); if (pend[k]) { pend[k] = false; push(code, id, o) }
}
// al volver a la app (el móvil corta la conexión en segundo plano) se traen los cambios de la colección que estás viendo
let homeT = null, hidAt = 0;
document.addEventListener("visibilitychange", async () => {
  if (document.hidden) { hidAt = Date.now(); return }
  if (!sb || !user || !hidAt || Date.now() - hidAt < 15e3 || Object.values(busy).some(Boolean)) return;
  const o = owner; pulled[o] = 0; delete sharedAlb[o]; wlPulled[o] = 0; wlFresh(o); if (await pull(o) && owner === o) repaint();
});
window.addEventListener("offline", () => { if (sb && user) setSync("Sin conexión: guardado aquí") });
window.addEventListener("online", async () => { if (!sb || !user) return; const o = owner; pulled[o] = 0; wlPulled[o] = 0; wlFresh(o); if (await pull(o) && owner === o) repaint() });

/* ---------- datos remotos: álbumes ---------- */
const localAlbums = () => LS.get("pa-albums", []);
async function fetchAlbums(o) {
  if (sb && user) {
    const { data, error } = await selectAll(() => sb.from("albums").select("*").eq("user_id", o).order("created_at").order("id"));
    if (!error) return { list: data, local: false };
    if (o !== user.id) return { list: [], local: false };
  }
  return { list: localAlbums(), local: true };
}
async function loadMyAlbums() { const r = await fetchAlbums(myId()); if (r.local && sb && user && myAlbums.length && !albumsLocal) return; /* sin conexión: se quedan los guardados */ myAlbums = r.list; albumsLocal = r.local }
// álbumes de otra persona: los de la última vez al momento, y al día por detrás
const sharedAlb = {}; let albSeen = {};
async function albumsOf(o) {
  const get = async () => { const l = (await fetchAlbums(o)).list; sharedAlb[o] = Date.now(); const ch = JSON.stringify(l) !== JSON.stringify(albSeen[o]); albSeen[o] = l; if (ch) saveCache(); return ch };
  if (!albSeen[o]) await get(); else if (Date.now() - (sharedAlb[o] || 0) > 60e3) { sharedAlb[o] = Date.now(); get().then(ch => { if (ch) renderNav(); if (ch && owner === o && !$("#home").hidden) showHome(o) }).catch(() => { }) }
  return albSeen[o];
}
// con cuenta, lo necesario para pintar al abrir sin esperar al servidor
const saveCache = () => { if (user) LS.set("pa-cache", { uid: user.id, albums: albumsLocal ? null : myAlbums, shared: sharedOwners, alb: albSeen }) };
async function saveAlbum(a, isNew) {
  const clean = { name: a.name, cols: a.cols, rows: a.rows, slots: trimSlots(a.slots) };
  if (albumsLocal || a.local || !sb || !user) {
    const all = localAlbums(); const i = all.findIndex(x => x.id === a.id);
    if (i >= 0) all[i] = { ...all[i], ...clean }; else all.push({ ...a, ...clean, local: true });
    LS.set("pa-albums", all); if (a.user_id === myId() || !a.user_id) myAlbums = all; return a;
  }
  if (isNew) {
    const { data, error } = await sb.from("albums").insert(clean).select().single();
    if (error) throw error; myAlbums.push(data); return data;
  }
  const { error } = await sb.from("albums").update(clean).eq("id", a.id);
  setSync(error ? "No se pudo guardar el álbum" : "Todo guardado");
  if (error) throw error; return a;
}
async function deleteAlbum(a) {
  if (a.local || albumsLocal || !sb || !user) { LS.set("pa-albums", localAlbums().filter(x => x.id !== a.id)); myAlbums = localAlbums(); return }
  const { error } = await sb.from("albums").delete().eq("id", a.id); if (error) throw error;
  myAlbums = myAlbums.filter(x => x.id !== a.id);
}
const trimSlots = s => { const a = [...s]; while (a.length && !a[a.length - 1]) a.pop(); return a };
let saveT = null;
function saveSoon() { const a = cur?.album; if (!a) return; clearTimeout(saveT); setSync("Guardando…"); saveT = setTimeout(() => saveAlbum(a).then(() => { if (!a.local && !albumsLocal) setSync("Todo guardado"); else setSync("Guardado en este dispositivo"); renderNav() }).catch(e => toast("No se pudo guardar: " + e.message, false)), 600) }

/* ---------- wishlists: cartas que se quieren ---------- */
// Van aparte de la colección (`collection`) y de los álbumes: marcar una carta aquí no la marca como tenida, ni al revés.
// wlStore = copia de este navegador; con servidor, lo que falta por subir espera en wlOps y se aplica sobre lo que haya allí, para que dos
// personas puedan editar la misma lista. Si el servidor aún no tiene la tabla (supabase/06_wishlists.sql), todo se queda aquí y sube cuando exista.
const wlStore = LS.get("pa-wl", {}), wlOps = LS.get("pa-wlops", {}); // dueño → [{ id, o, name, items: ["set:id"] }] · id → { o, isNew, del, name, cards: { ref: sí/no } }
let wlMode = null, wlPage = null, wlOff = false; // lista a la que se añaden cartas al tocarlas · lista abierta · el servidor no tiene la tabla
const wlPulled = {};
const wlOf = o => wlStore[o] || [];
const wlFind = id => Object.values(wlStore).flat().find(l => l.id === id);
const wlCan = o => o === myId() || !!sharedOwners.find(x => x.id === o)?.canEdit; // quien puede marcar tus cartas puede tocar tus wishlists
const wlNow = () => wlFind(wlMode) || (!$("#wlist").hidden && wlFind(wlPage)) || null; // la lista de la que habla lo que se ve
const nCartas = n => `${n} carta${n === 1 ? "" : "s"}`;
let wlHas = null; // refs con corazón: las de la lista elegida o, si no hay ninguna, las de todas las listas de quien se está viendo
const wlWants = ref => { const k = wlMode || "@" + owner; if (wlHas?.k !== k) wlHas = { k, s: new Set((wlMode ? [wlFind(wlMode)].filter(Boolean) : wlOf(owner)).flatMap(l => l.items)) }; return wlHas.s.has(canon(ref)) };
const wlSave = () => { wlHas = null; LS.set("pa-wl", wlStore); LS.set("pa-wlops", wlOps) };
let wlT = null;
function wlQueue(l, op) { // apunta lo que hay que subir y lo sube cuando dejas de tocar
  if (sb && user) {
    const p = wlOps[l.id] ??= { o: l.o };
    if (op.cards) Object.assign(p.cards ??= {}, op.cards); else Object.assign(p, op);
    if (p.del && p.isNew) delete wlOps[l.id]; // nunca llegó al servidor
    setSync("Guardando…"); clearTimeout(wlT); wlT = setTimeout(() => wlSync(l.o), 700);
  } else setSync("Guardado en este dispositivo");
  wlSave();
}
let wlRun = Promise.resolve();
const wlSync = o => wlRun = wlRun.then(() => wlSyncNow(o)).catch(() => { });
function wlFresh(o) { if (sb && user && !isVisit(o) && Date.now() - (wlPulled[o] || 0) > 60e3) { wlPulled[o] = Date.now(); return wlSync(o) } }
const noTable = e => e?.code === "PGRST205" || e?.code === "42P01";
const cleanRefs = a => [...new Set((Array.isArray(a) ? a : []).filter(r => typeof r === "string" && /^[\w-]+:[\w-]+$/.test(r)))];
// una carta guardada desde una colección especial cambia de id cuando su set entra en la app («v:swsh7-215» → «swsh7:215»): se lee siempre con el de ahora
const nowOps = (cards = {}) => Object.fromEntries(Object.entries(cards).map(([r, on]) => [canon(r), on]));
const nowRefs = a => [...new Set(cleanRefs(a).map(canon))];
const withOps = (items, cards = {}) => [...items.filter(r => cards[r] !== false), ...Object.keys(cards).filter(r => cards[r] && !items.includes(r))];
async function wlPush(id) { // → error, o nada si ha ido bien
  const p = wlOps[id], sent = JSON.stringify(p), T = () => sb.from("wishlists"); let error;
  if (p.del) ({ error } = await T().delete().eq("id", id));
  else if (p.isNew) {
    const l = wlFind(id); if (!l) { delete wlOps[id]; return }
    ({ error } = await T().insert({ id, user_id: p.o, name: l.name, items: l.items }));
    if (error?.code === "23505") ({ error } = await T().update({ name: l.name, items: l.items }).eq("id", id)); // ya había llegado, pero no la respuesta
  } else {
    const { data, error: e } = await T().select("name,items").eq("id", id).maybeSingle(); error = e;
    if (!e && data) ({ error } = await T().update({ name: p.name ?? data.name, items: withOps(nowRefs(data.items), nowOps(p.cards)) }).eq("id", id));
  }
  if (error && error.code !== "42501") return error; // sin permiso: repetirlo no sirve
  if (JSON.stringify(wlOps[id]) === sent) delete wlOps[id]; else if (wlOps[id]) delete wlOps[id].isNew; // si ha cambiado mientras tanto, sigue pendiente
  if (error) toast("No se pudo guardar la wishlist: no tienes permiso", false);
}
async function wlSyncNow(o) {
  if (!sb || !user) return; const uid = user.id;
  let err = null;
  for (const id of Object.keys(wlOps)) if (wlCan(wlOps[id].o)) { err = await wlPush(id) || null; if (err || user?.id !== uid) break }
  const { data, error } = err ? { error: err } : await selectAll(() => sb.from("wishlists").select("id,name,items").eq("user_id", o).order("created_at").order("id"));
  if (user?.id !== uid) return;
  wlOff = noTable(error);
  if (error) { wlSave(); if (Object.keys(wlOps).length) setSync(wlOff ? "Guardado en este dispositivo" : "Sin conexión: guardado aquí"); if (!$("#wlist").hidden) wlNote(); return }
  // lo que se ha tocado mientras se descargaba es más nuevo que la descarga
  const got = data.filter(r => !wlOps[r.id]?.del).map(r => ({ id: r.id, o, name: wlOps[r.id]?.name ?? r.name, items: withOps(nowRefs(r.items), nowOps(wlOps[r.id]?.cards)) }));
  got.push(...wlOf(o).filter(l => wlOps[l.id]?.isNew && !got.some(x => x.id === l.id)));
  const changed = JSON.stringify(got) !== JSON.stringify(wlOf(o)); wlStore[o] = got; wlPulled[o] = Date.now(); wlSave();
  if (!Object.keys(wlOps).length) syncMsg(o);
  if (wlMode && !wlFind(wlMode)) wlStop();
  if (changed) wlPaint(); else if (!$("#wlist").hidden) wlNote();
}
function wlPaint() { // algo ha cambiado: menú, Inicio, la lista abierta y los corazones
  renderNav(); wlBar();
  if (!$("#home").hidden) wlTiles();
  if (!$("#wlist").hidden && $("#lb").hidden) renderWl();
  $$("main [data-ref]").forEach(el => paintEl(el));
  if (lbRef) lbRender(); if ($("#wlPick").open) wlPickList();
}
function wlSet(id, ref, on) { // pone o quita una carta de una lista
  const l = wlFind(id), r = canon(ref); if (!l || l.items.includes(r) === on) return;
  l.items = on ? [...l.items, r] : l.items.filter(x => x !== r);
  wlQueue(l, { cards: { [r]: on } }); renderNav(); wlBar();
  $$("main [data-ref]").forEach(el => { if (canon(el.dataset.ref) === r) paintEl(el) });
  if (!$("#wlist").hidden && $("#lb").hidden) renderWl(); // con la carta en grande, la lista se repinta al cerrarla
  if (lbRef) lbRender();
}
function wlToggle(id, ref) {
  const l = wlFind(id); if (!l) return;
  if (!wlCan(l.o)) return toast("Solo puedes ver esta wishlist", false);
  if (locked) return toast(LOCKMSG, false);
  const on = !l.items.includes(canon(ref)); wlSet(id, ref, on);
  last = { owner, wl: id, ref, on: !on }; toast(on ? `♥ ${cardOf(ref).nm} en «${l.name}»` : `${cardOf(ref).nm} fuera de «${l.name}»`);
}
function wlNew(o, name, items = []) {
  const id = crypto.randomUUID?.() || "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)); // sin https no hay randomUUID
  const l = { id, o, name, items: items.map(canon) }; wlStore[o] = [...wlOf(o), l]; wlQueue(l, { isNew: true }); return l;
}
// modo elegir: se sale con «Hecho». Mientras, tocar una carta en cualquier página la pone o la quita de la lista
function wlStart(id) {
  if (locked) return toast(LOCKMSG, false);
  wlMode = id; wlHas = null; paintToggles(); wlBar(); $("#toast").classList.remove("on");
}
function wlStop() { wlMode = null; wlHas = null; paintToggles(); wlBar(); $$("main [data-ref]").forEach(el => paintEl(el)) }
function wlBar() {
  const l = wlFind(wlMode); document.body.classList.toggle("wanting", !!l); $("#wlbar").hidden = !l; if (!l) return;
  $("#wlbarN").textContent = l.name; $("#wlbarC").textContent = nCartas(l.items.length);
}
$("#wlDone").onclick = () => { const id = wlMode; wlStop(); if (location.hash === `#/w/${id}`) renderWl(); else { linkNav = true; location.hash = `#/w/${id}` } };
// Inicio
function wlTiles() {
  const ed = wlCan(owner);
  $("#wlTiles").innerHTML = wlOf(owner).map(l => `<a class="tile album" href="#/w/${l.id}"><div class="minisheet" data-wl="${l.id}" style="--c:3"></div><div class="tinfo"><b>${esc(l.name)}</b><small>${nCartas(l.items.length)}</small></div></a>`).join("")
    || `<p class="muted">${owner === myId() ? "Todavía no tienes wishlists." : "Todavía no tiene wishlists."}</p>`;
  $("#newWl").hidden = !ed;
  for (const l of wlOf(owner)) { const refs = l.items.slice(-9).reverse(); loadRefs(refs).then(() => { const b = $(`[data-wl="${l.id}"]`); if (b) b.innerHTML = Array.from({ length: 9 }, (_, i) => { const c = refs[i] && cardOf(refs[i]), u = c ? imgUrl(refs[i].split(":")[0], c) : ""; return `<i class="on">${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : ""}</i>` }).join("") }).catch(() => { }) }
}
const loadRefs = refs => Promise.all([...new Set(refs.map(r => r.split(":")[0]))].filter(setBy).map(loadSet));
// página de una lista
async function showWl(id) {
  const keep = mineKeep;
  let l = wlFind(id);
  if (!l && sb && user) { for (const o of [myId(), ...sharedOwners.map(x => x.id)]) await wlSync(o); l = wlFind(id) }
  if (!l) { toast("Esa wishlist no existe o no tienes acceso", false); return showHome(defOwner()) }
  await useOwner(l.o); await fresh(owner); await loadRefs(l.items).catch(() => { });
  if (location.hash !== `#/w/${id}`) return;
  cur = null; wlPage = id; show("wlist"); cardsWait("wl", id, keep); renderWl();
  loadDex().then(() => cst.wl.f.q && !$("#wlist").hidden && renderWl()).catch(() => { }); // para encontrar por nombre también las japonesas y coreanas
}
function wlNote() { $("#wlNote").textContent = wlOff ? "Esta wishlist se guarda solo en este dispositivo hasta que se active la tabla de wishlists en Supabase." : "" }
async function renderWl() {
  const l = wlFind(wlPage); if (!l) { location.hash = "#/"; return }
  const ed = wlCan(l.o) && !locked, miss = l.items.some(r => setBy(r.split(":")[0]) && !setData[r.split(":")[0]]);
  if (miss) { await loadRefs(l.items).catch(() => { }); if (wlPage !== l.id || $("#wlist").hidden) return }
  setHead(l.o === myId() ? "Mi wishlist" : `Wishlist de ${ownerName}`, l.name, nCartas(l.items.length));
  $("#headact").innerHTML = (ed && l.items.length ? `<button class="btn main" id="wlAdd">+ Añadir cartas</button>` : "") + (l.items.length ? `<button class="btn" id="wlShare">Compartir</button><button class="btn" id="wlCopy">Copiar lista</button>` : "") + (ed ? `<button class="btn" id="wlSettings">Ajustes</button>` : "")
    + (ed && l.items.length ? `<button type="button" class="kbtn" data-menu="wl" aria-haspopup="menu" aria-label="Opciones" title="Opciones">${DOTS}</button>` : ""); // en el móvil, copiar y ajustes van en ⋮
  const add = to => { wlStart(l.id); linkNav = true; location.hash = to };
  $("#wlAdd")?.addEventListener("click", () => add("#/buscar"));
  $("#wlShare")?.addEventListener("click", () => wlShare(l));
  $("#wlCopy")?.addEventListener("click", () => wlCopy({ name: l.name, items: cst.wl.list })); // lo que se ve, con sus filtros
  $("#wlSettings")?.addEventListener("click", () => openWlDlg(l));
  $("#wlEmpty").hidden = !!l.items.length;
  $("#wlEmpty").innerHTML = `<p>Esta wishlist está vacía.</p>` + (ed ? `<p class="muted">Busca o abre un set y toca las cartas que quieres. No se marcan como que las tienes.</p><div class="formrow"><button class="btn main" data-to="#/buscar">Buscar cartas</button><button class="btn" data-to="#/sets">Ver todos los sets</button><button class="btn" data-to="#/dex">Explorar la Pokédex</button></div>` : "");
  $$("#wlEmpty [data-to]").forEach(b => b.onclick = () => add(b.dataset.to));
  $("#wlCards").hidden = !l.items.length; if (l.items.length) renderCards("wl"); wlNote();
}
const withFrom = ref => { const s = setOf(ref); return pocketHTML(ref, -1).replace('<span class="ct', `<span class="from">${!s || s.kind ? "" : flag(s.lang) + " "}${esc(s?.name || "")}</span><span class="ct`) };
async function wlCopy(l) {
  const txt = `${l.name} (${l.items.length}):\n` + l.items.map(r => [r, cardOf(r)]).filter(x => x[1]).map(([r, c]) => `${c.nm} ${c.no} · ${setOf(r).name}${setOf(r).kind ? "" : ` (${setOf(r).lang})`}`).join("\n");
  try { await navigator.clipboard.writeText(txt); toast("Lista copiada", false) } catch { prompt(tr("Copia la lista:"), txt) }
}
// compartir: el enlace lleva dentro el nombre y las cartas (#/lista/<nombre>/<set>.<id>.<id>~<set>.<id>). No pasa por el servidor, así que se abre
// sin cuenta y no da acceso a nada más. A cambio es una foto del momento: si la lista cambia, hay que volver a compartirla
const onShared = () => /^#\/lista\/./.test(location.hash);
function shareLink(l) {
  const by = {}; for (const r of l.items) { const [code, id] = r.split(":"); (by[code] ??= []).push(id) }
  const nm = encodeURIComponent(l.name.toWellFormed?.() ?? l.name).replace(/[!'()*~.]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase()); // que ninguna app de mensajes corte el enlace
  return `${location.origin}${location.pathname}#/lista/${nm}/${Object.entries(by).map(([c, ids]) => [c, ...ids].join(".")).join("~")}`;
}
function readShared() { // el enlace lo puede haber escrito cualquiera: solo entran cartas con la forma esperada y de sets de la app
  const [, , n = "", c = ""] = location.hash.split("/"); let name = ""; try { name = decodeURIComponent(n).trim().slice(0, 60) } catch { }
  return { name: name || "Wishlist", items: nowRefs(c.split("~").flatMap(g => { const [code, ...ids] = g.split("."); return ids.map(id => code + ":" + id) })).filter(r => typeof r === "string" && setBy(r.split(":")[0])).slice(0, 3000) };
}
async function wlShare(l) {
  const url = shareLink(l), title = `Wishlist «${l.name}»`;
  if (touch.matches && navigator.share) try { return await navigator.share({ title, text: title, url }) } catch (e) { if (e.name === "AbortError") return } // cerrar el menú de compartir no es un error
  try { await navigator.clipboard.writeText(url); toast("Enlace copiado: quien lo abra verá las cartas, sin cuenta", false) } catch { prompt(tr("Copia el enlace:"), url) }
}
let vlItems = []; // cartas del enlace abierto
async function showShared() {
  const at = location.hash, l = readShared(); cur = null; show("vlist");
  setHead("Wishlist compartida", l.name, "Cargando cartas…"); cardsWait("vl", at, mineKeep);
  let ok = true; await loadRefs(l.items).catch(() => { ok = false });
  if (location.hash !== at || $("#vlist").hidden) return;
  const items = l.items.filter(cardOf);
  $("#subtitle").textContent = items.length ? nCartas(items.length) : ok ? "Este enlace no tiene cartas. Pide que te lo manden otra vez." : "No se pudieron cargar las cartas. Comprueba la conexión y recarga.";
  $("#headact").innerHTML = items.length ? `<button class="btn" id="vlCopy">Copiar lista</button>` : "";
  $("#vlCopy")?.addEventListener("click", () => wlCopy({ name: l.name, items: cst.vl.list }));
  vlItems = items; $("#vlCards").hidden = !items.length; if (!items.length) return;
  renderCards("vl"); loadDex().then(() => cst.vl.f.q && location.hash === at && renderCards("vl")).catch(() => { });
}
// crear, cambiar el nombre o borrar
let wlDlgOf = null, wlDlgOwner = "";
function openWlDlg(l, o = l.o) {
  if (locked) return toast(LOCKMSG, false);
  wlDlgOf = l; wlDlgOwner = o; const who = sharedOwners.find(x => x.id === o)?.name;
  $("#wlDlgTitle").textContent = l ? "Ajustes de la wishlist" : "Nueva wishlist"; $("#wlOk").textContent = l ? "Guardar" : "Crear"; $("#wlDel").hidden = !l;
  $("#wlWho").hidden = !!l || !who; $("#wlWho").textContent = who ? `Se creará en la colección de ${who}` : "";
  $("#wlName").value = l?.name || ""; $("#wlDlg").showModal(); $("#wlName").focus();
}
$("#wlForm").addEventListener("submit", e => {
  if (e.submitter?.value === "cancel") return; e.preventDefault();
  const name = $("#wlName").value.trim(); if (!name) return; $("#wlDlg").close();
  if (wlDlgOf) { const l = wlFind(wlDlgOf.id); if (l) { l.name = name; wlQueue(l, { name }); wlPaint() } return }
  const l = wlNew(wlDlgOwner, name); renderNav(); linkNav = true; location.hash = `#/w/${l.id}`;
});
$("#wlDel").onclick = () => {
  const l = wlDlgOf && wlFind(wlDlgOf.id); if (!l || !confirm(tr(`¿Borrar la wishlist «${l.name}»? Tus cartas y álbumes no cambian.`))) return;
  $("#wlDlg").close(); if (wlMode === l.id) wlStop();
  wlStore[l.o] = wlOf(l.o).filter(x => x.id !== l.id); wlQueue(l, { del: true }); renderNav(); location.hash = "#/";
};
$("#newWl").onclick = () => openWlDlg(null, owner);
$("#newWlSide").onclick = () => { closeMenu(); openWlDlg(null, defOwner()) };
// carta en grande: el botón «Wishlist» elige en qué listas está. Dentro de una lista, el botón central es «La quiero» en vez de «La tengo»
function lbWl() {
  const l = wlNow(), b = $("#lbwish"), mon = isMarks(lbRef.split(":")[0]), on = wlOf(owner).some(x => x.items.includes(canon(lbRef)));
  const only = !$("#vlist").hidden && !wlMode; $("#lb").classList.toggle("lbview", only); // lista compartida: solo se mira
  b.hidden = mon || only || !wlCan(owner); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.title = tr(on ? "En tus wishlists" : "Añadir a wishlist"); b.setAttribute("aria-label", b.title);
  $("#lb").classList.toggle("lbwant", !!l && !mon); if (!l || mon) return;
  const t = $("#lbtog"), has = l.items.includes(canon(lbRef)), lk = locked && wlCan(l.o);
  t.innerHTML = `${lk ? '<i aria-hidden="true">🔒</i> ' : ""}<span>${has ? "♥ En la wishlist" : "♡ La quiero"}</span>`; t.classList.toggle("on", has); t.classList.toggle("lk", lk); t.disabled = locked || !wlCan(l.o);
}
$("#lbwish").onclick = () => { if (locked) return toast(LOCKMSG, false); $("#wlPickName").value = ""; wlPickList(); $("#wlPick").showModal() };
function wlPickList() {
  const c = cardOf(lbRef), ls = wlOf(owner); if (!c) return;
  $("#wlPickCard").textContent = `${c.nm} ${c.no}`;
  $("#wlPickList").innerHTML = ls.map(l => `<label class="check"><input type="checkbox" value="${l.id}"${l.items.includes(canon(lbRef)) ? " checked" : ""}><span>${esc(l.name)}</span><small class="muted">${l.items.length}</small></label>`).join("");
}
$("#wlPickList").addEventListener("change", e => { wlSet(e.target.value, lbRef, e.target.checked); const l = wlFind(e.target.value); e.target.parentElement.querySelector("small").textContent = l?.items.length ?? "" });
$("#wlPickForm").addEventListener("submit", e => {
  if (e.submitter?.value === "close") return; e.preventDefault();
  const name = $("#wlPickName").value.trim(); if (!name) return;
  wlNew(owner, name, [lbRef]); $("#wlPickName").value = ""; wlPickList(); wlPaint();
});

/* ---------- compartidos ---------- */
async function loadShared() {
  if (!user) { sharedOwners = []; return } if (!sb) return; // en las cuentas públicas también: el servidor solo enseña lo compartido entre miembros
  const { data: inc, error } = await selectAll(() => sb.from("shares").select("owner_id,can_edit").eq("viewer_email", user.email.toLowerCase()).order("owner_id"));
  if (error) return; // sin conexión: se quedan los que había
  const others = (inc || []).filter(r => r.owner_id !== user.id), fol = await sb.rpc("following"); // a quién sigues, de los que siguen siendo visibles
  if (fol.error && !fol.error.code) return; // sin conexión a medias
  const { data: profs } = !others.length ? {} : await selectAll(() => sb.from("profiles").select("id,name,email").in("id", others.map(r => r.owner_id)).order("id"));
  sharedOwners = others.map(r => { const p = (profs || []).find(x => x.id === r.owner_id); return { id: r.owner_id, name: p?.name || p?.email?.split("@")[0] || "Alguien", canEdit: r.can_edit } });
  for (const f of fol.data || []) if (!sharedOwners.some(x => x.id === f.id)) sharedOwners.push({ id: f.id, name: f.name, canEdit: false, follow: f.slug });
  // lo que ya no se puede ver no se queda guardado aquí
  const gone = Object.keys(counts).filter(k => k !== "local" && k !== user.id && !isVisit(k) && !sharedOwners.some(x => x.id === k) && ![...dirty].some(d => d.startsWith(k + ":")));
  if (gone.length) { const aw = LS.get("pa-logros", {}); const vd = LS.get("pa-valordia", {}); for (const k of gone) { delete vd[k]; delete counts[k]; delete albSeen[k]; delete wlStore[k]; delete aw[k]; if (LS.get("pa-viewing", "") === k) localStorage.removeItem("pa-viewing") } LS.set("pa-logros", aw); LS.set("pa-valordia", vd); saveCounts(); wlSave() }
}
async function useOwner(o) {
  owner = o || myId(); ownerName = ""; canEdit = true;
  if (isVisit(owner)) { const v = await loadVisit(owner.slice(2)); canEdit = false; ownerName = v?.name || "otra persona"; return paintToggles() }
  if (user && owner !== user.id) {
    let so = sharedOwners.find(x => x.id === owner);
    if (!so) { await loadShared(); so = sharedOwners.find(x => x.id === owner) }
    canEdit = !!so?.canEdit; ownerName = so?.name || "otra persona";
  }
  paintToggles(); wlFresh(owner);
}

/* ---------- página de sets: todos los publicados, por eras, estén o no en la app ---------- */
async function showSets() {
  await useOwner(defOwner()); await fresh(owner); cur = null; show("sets");
  setHead(ownerName ? `Colección de ${ownerName}` : "", "Sets", "Si falta alguno, toca «Pedir».", "Sets", true);
  histWant = false; paintSets();
  const had = !!history_; await loadHist();
  if ($("#sets").hidden) return;
  if (!had) paintSets();
  if (await loadWishes() && !$("#sets").hidden) renderSets();
}
// filtros según lo guardado y lo que haya cargado; luego la lista
function paintSets() {
  const all = setItems(), v = LS.get("pa-setsview", {});
  const opts = (id, first, vals) => { const el = $(id); el.innerHTML = `<option value="">${first}</option>` + vals.map(x => `<option>${esc(x)}</option>`).join("") };
  opts("#fSerie", "Todas", eraNames(all));
  $("#fHidden").checked = !!v.hid; $("#fLang").value = v.lang || ""; $("#fSerie").value = v.serie || ""; $("#fSort").innerHTML = SORTS.map(([k, n, a, d]) => `<option value="${k}:${a ? "asc" : "desc"}">${n} ${a ? "↑ " + a : "↓ " + d}</option><option value="${k}:${a ? "desc" : "asc"}">${n} ${a ? "↓ " + d : "↑ " + a}</option>`).join(""); $("#fSort").value = normSort(v.sort); $("#fView").value = v.view || "grid";
  renderSets();
}
// Lista única: los sets de la app y, con `out`, los de sets/history.json que aún no están (solo se pueden pedir).
// Un código de `out` puede coincidir con el de un set inglés de la app (sm7 japonés e inglés): no se usa para mirar cartas ni abrir nada
function setItems() {
  const l = sets.filter(s => !s.kind); if (!history_) return l;
  for (const e of history_) for (const h of e.sets) {
    const app = inApp(h);
    if (!app) l.push({ out: h, code: h.id, lang: h.lang, name: h.name, year: +h.date.slice(0, 4), released: h.date, series: e.name, count: h.n, abbr: h.code || "", logo: h.logo });
    else if (app.kind) for (const s of sets.filter(x => x.kind && langFam(x) === langFam(app))) l.push({ ...s, name: s.name.replace(/ \(.+\)$/, ""), series: e.name, released: s.released || h.date, year: +h.date.slice(0, 4), abbr: h.code, logo: s.logo || h.logo }); // McDonald's: en la app es una colección especial, con sus idiomas
  }
  return l;
}
// eras de más nueva a más antigua, en el orden de history.json (sin él, por el set más reciente de cada una)
function eraNames(list) {
  const last = {}; for (const s of list) if (s.series && (s.released || "") > (last[s.series] || "")) last[s.series] = s.released;
  const names = Object.keys(last).sort((a, b) => last[b].localeCompare(last[a])); if (!history_) return names;
  const o = history_.map(e => e.name); return names.sort((a, b) => o.indexOf(a) - o.indexOf(b));
}
const setHave = s => s.out ? 0 : haveIn(s.code);
let eraBody = {}, eraForced = false; // cuerpo de cada era: se pinta al abrirla
function renderSets() {
  const v = { lang: $("#fLang").value, serie: $("#fSerie").value, sort: $("#fSort").value, view: $("#fView").value, hid: $("#fHidden").checked };
  LS.set("pa-setsview", v); v.flat = !normSort(v.sort).startsWith("date"); // por fecha, los sets van por eras; con otro orden, en una sola lista
  filCount("sets", [v.serie, v.hid, histWant, normSort(v.sort) !== "date:desc"]);
  $$("#fLangTabs [data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === v.lang)); $$("#fViewSeg [data-v]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v.view)); viewBtn("sets", v.view);
  const q = norm($("#fQ").value.trim()), en = history_ ? enNames() : {}, hist = {}, tb = v.view === "table";
  if (history_) { for (const h of histAll()) { const app = inApp(h); if (app) hist[app.code] = h } paintWant() }
  const histOf = s => s.out || hist[s.code];
  const [sk, sd] = normSort(v.sort).split(":"), dir = sd === "desc" ? -1 : 1, cmp = (a, b) => dir * SORTKEY[sk](a, b) || SORTKEY.date(b, a);
  const fav = favSets(), hid = hiddenSets(), isHid = s => !s.out && hid.includes(s.code);
  const text = s => { const h = histOf(s); return norm([s.name, s.code, abbr(s), s.series, s.series && tr(s.series), s.year, h?.ja, h?.eq && en[h.eq]].filter(Boolean).join(" ")) };
  const pass = setItems().filter(s => (!v.lang || s.lang === v.lang) && (!v.serie || s.series === v.serie) && (!histWant || (histOf(s) && wantsOf(histOf(s)).length)) && (!q || text(s).includes(q)));
  const list = pass.filter(s => v.hid || !isHid(s)).sort(cmp), nh = pass.length - list.length, mine = list.filter(s => !s.out), out = list.filter(s => s.out).sort((a, b) => !!a.out.minor - !!b.out.minor);
  $("#setsInfo").innerHTML = [`${mine.length} ${mine.length === 1 ? "set" : "sets"} en la app`, out.length ? `${out.length} sin añadir` : "", nh ? `${nh} ${nh === 1 ? "oculto" : "ocultos"}` : "", histFail ? "No se pudo cargar la lista de los que faltan" : ""].filter(Boolean).map(t => `<span>${t}</span>`).join(" · ");

  const count = s => s.count ? `${s.count} cartas` : "";
  const who = s => { // lo pedido de este set, tuyo o de otra persona
    const h = histOf(s), w = h ? wantsOf(h) : [], me_ = w.find(x => x.who === myId());
    const others = w.filter(x => x !== me_).map(x => `<small class="hwho">Lo pide ${esc(sharedOwners.find(o => o.id === x.who)?.name || "otra persona")} ${x.langs.map(flag).join(" ")}</small>`).join("");
    const ask = s.out || me_ ? `<button type="button" class="hask${me_ ? " on" : ""}" data-ask="${esc(h.id)}" data-al="${h.lang}" aria-label="${esc(`${me_ ? tr("★ Pedido") : tr("☆ Pedir")}: ${s.name}`)}">${me_ ? `<span>★ Pedido</span> ${me_.langs.map(flag).join(" ")}` : "☆ Pedir"}</button>` : "";
    return { others, ask };
  };
  const pins = s => s.out || s.kind ? "" : `<button type="button" class="kbtn" data-menu="${s.code}" aria-haspopup="menu" aria-label="${esc(`${tr("Opciones")}: ${s.name}`)}">${DOTS}</button>`, star = s => fav.includes(s.code) ? `<span class="favm" title="Fijado">★</span>` : "";
  const tile = s => {
    const h = setHave(s), w = who(s), eq = s.out?.eq && en[s.out.eq], head = `<span class="shead"><span class="sdate">${esc(fmtDay(s.released) || s.year)}</span>${abbr(s) ? `<span class="scode">${esc(abbr(s))}</span>` : ""}${star(s)}</span>${coverImg(s)}`;
    const lang = `<small>${flag(s.lang)} ${esc(LANGS[s.lang]?.[1] || s.lang)}${v.flat && s.series ? " · " + esc(s.series) : ""}</small>`;
    if (s.out) return `<div class="tile set haslogo out">${head}<div class="tinfo"><b>${esc(s.name)}</b>${s.out.ja ? `<small lang="ja">${esc(s.out.ja)}</small>` : ""}${lang}${eq ? `<small>En inglés: ${esc(eq)}</small>` : ""}${s.count ? `<small>${count(s)}</small>` : ""}${w.others}</div>${w.ask}</div>`;
    const a = `<a class="tile set${s.logo ? " haslogo" : ""}${isHid(s) ? " hidd" : ""}" href="#/s/${s.code}" title="${esc(abbr(s))}">${head}<div class="tinfo"><b>${esc(s.name)}</b>${lang}<small>${h}/${s.count}</small>${meter(h, s.count)}${w.others}</div>${pins(s)}</a>`;
    return w.ask ? `<div class="tilew">${a}${w.ask}</div>` : a;
  };
  const row = s => {
    const h = setHave(s), w = who(s), code = abbr(s), name = `${flag(s.lang)} ${esc(s.name)}`;
    return `<tr class="${isHid(s) ? "hidd" : ""}${s.out ? "out" : ""}"${s.out ? "" : ` data-go="${s.code}"`}><td class="im">${coverImg(s)}</td><td class="sn">${s.out ? `<b>${name}</b>` : `<a href="#/s/${s.code}"><b>${name}</b></a>`}${code ? `<span class="scode">${esc(code)}</span>` : ""}${star(s)}${w.others}</td><td class="cd">${esc(code)}</td>${v.flat ? `<td class="se">${esc(s.series || "")}</td>` : ""}<td class="dt">${esc(fmtDay(s.released) || s.year)}</td><td class="n">${s.count || ""}</td><td class="pg">${s.out ? `<span class="sum">${count(s)}</span>` : `<span>${h}/${s.count} · ${Math.round(h / s.count * 100)}%</span>${meter(h, s.count)}`}</td><td class="ac">${w.ask}${pins(s)}</td></tr>`;
  };
  const cols = [["name", "Set"], ["code", "Código", "cd"], ...(v.flat ? [["serie", "Era", "se"]] : []), ["date", "Fecha"], ["count", "Cartas", "n"], ["prog", "Progreso"]];
  const body = (l, miss) => tb
    ? `<div class="settable setrows"><table><thead><tr><th></th>${cols.map(([k, n, c]) => `<th${c ? ` class="${c}"` : ""} aria-sort="${sk === k ? (sd === "asc" ? "ascending" : "descending") : "none"}"><button type="button" class="thsort${sk === k ? " on" : ""}" data-sort="${k}">${n}<i aria-hidden="true">${sk === k ? (sd === "asc" ? "▲" : "▼") : "↕"}</i></button></th>`).join("")}<th></th></tr></thead><tbody>${l.map(row).join("")}${miss.length ? `<tr class="sub"><td colspan="${cols.length + 2}"><b>Sin añadir todavía</b> <small>${miss.length}</small></td></tr>${miss.map(row).join("")}` : ""}</tbody></table></div>`
    : (l.length ? `<div class="tiles sets setgrid">${l.map(tile).join("")}</div>` : "") + (miss.length ? `<h3 class="outh">Sin añadir todavía <small>${miss.length}</small></h3><div class="tiles sets setgrid">${miss.map(tile).join("")}</div>` : "");
  const favs = l => [...l].sort((a, b) => fav.includes(b.code) - fav.includes(a.code)), box = $("#setsList"); eraBody = {};
  eraForced = !!(q || v.serie || histWant);
  if (v.flat) box.innerHTML = list.length ? body(favs(mine), out) : "";
  else {
    const eras = eraNames(list), open = LS.get("pa-eras", null) || eraNames(setItems()).slice(0, 1), top = eraForced ? [] : mine.filter(s => fav.includes(s.code));
    if (sk === "date" && sd === "asc") eras.reverse();
    box.innerHTML = (top.length ? `<section class="favs"><h2>★ Fijados</h2>${body(top, [])}</section>` : "") + `<div class="erabox">` + eras.map(e => {
      const l = mine.filter(s => s.series === e), miss = out.filter(s => s.series === e), all = [...l, ...miss], y = all.map(s => +s.year), y0 = Math.min(...y), y1 = Math.max(...y), n = l.filter(s => setHave(s)).length, on = eraForced || open.includes(e);
      eraBody[e] = () => (l.some(s => !inPlay(s)) ? `<p class="muted small">Los sets antiguos en inglés no cuentan en tus porcentajes. Si coleccionas alguno, fíjalo desde ⋮.</p>` : "") + body(l, miss);
      return `<details class="hera" data-era="${esc(e)}"${on ? " open" : ""}><summary><span class="hnm"><b>${esc(e)}</b><small>${y0 === y1 ? y0 : y0 + "–" + y1}</small></span><span class="hct"><span>${all.length} ${all.length === 1 ? "set" : "sets"}</span>${n ? `<span class="hin">${n} ${n === 1 ? "empezado" : "empezados"}</span>` : ""}</span></summary><div class="erab">${on ? eraBody[e]() : ""}</div></details>`;
    }).join("") + "</div>";
  }
  if (!list.length) box.innerHTML = `<p class="muted">Ningún set con esos filtros.</p>`;
  $("#setsH").textContent = q || histWant ? "Resultados" : v.flat ? "Todos los sets" : "Sets por eras";
  $("#hAll").hidden = v.flat || eraForced || !list.length; paintEraAll();
}
const paintEraAll = () => { $("#hAll").textContent = $("#setsList .hera:not([open])") ? "Abrir todo" : "Cerrar todo" };
$("#setsList").addEventListener("toggle", e => {
  const d = e.target, n = d.dataset?.era; if (!n || !d.isConnected) return;
  const b = d.querySelector(".erab"); if (d.open && !b.firstChild) b.innerHTML = eraBody[n]();
  // el título se queda pegado arriba: al cerrar una era larga, la página vuelve a él
  if (!d.open && d.getBoundingClientRect().top < 0) d.scrollIntoView({ block: "start" });
  if (eraForced) return;
  LS.set("pa-eras", $$("#setsList .hera[open]").map(x => x.dataset.era)); paintEraAll();
}, true);
$("#hAll").onclick = () => { const o = !!$("#setsList .hera:not([open])"); $$("#setsList .hera").forEach(d => { d.open = o }) };
$("#sets").addEventListener("change", e => { if (e.target.id !== "fQ") renderSets() }); // al salir del buscador también llega «change»: repintar entonces se comía el toque en un set
$("#fQ").addEventListener("input", renderSets);
$("#fLangTabs").addEventListener("click", e => { const b = e.target.closest("[data-lang]"); if (b) { $("#fLang").value = b.dataset.lang; renderSets() } });
$("#fViewSeg").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) { $("#fView").value = b.dataset.v; renderSets() } });
$("#hWant").onclick = () => { histWant = !histWant; renderSets() };
$("#setsList").addEventListener("click", e => {
  const b = e.target.closest("[data-ask]"); if (b) return askOpen(b.dataset.ask, b.dataset.al);
  const r = e.target.closest("[data-go]"); if (r && !e.target.closest("a,button")) { linkNav = true; location.hash = "#/s/" + r.dataset.go }
});
// código impreso en las cartas (mkabbr.py): PAL, TWM, M2, SV2a…
const abbr = s => s.abbr ?? s.code.toUpperCase();
// fecha corta para las tarjetas de set: «16 sep 2026»
const fmtDay = d => /^\d{4}-\d\d-\d\d/.test(d || "") ? new Date(d.slice(0, 10) + "T12:00").toLocaleDateString(UI === "en" ? "en-GB" : "es-ES", { day: "numeric", month: "short", year: "numeric" }).replace(".", "").replace("sept ", "sep ") : "";
// orden: clave + sentido; cada columna de la tabla ordena al tocar su encabezado (otra vez = al revés)
const SORTS = [["date", "Fecha", "antiguos primero", "nuevos primero"], ["name", "Nombre", "A-Z", "Z-A"], ["code", "Código", "A-Z", "Z-A"], ["serie", "Era", "A-Z", "Z-A"], ["count", "Nº de cartas", "menos primero", "más primero"], ["prog", "% completado", "menos primero", "más primero"]];
const FIRST = { date: "desc", name: "asc", code: "asc", serie: "asc", count: "desc", prog: "desc" };
const normSort = v => /^\w+:(asc|desc)$/.test(v || "") && FIRST[v.split(":")[0]] ? v : ({ dateasc: "date:asc", name: "name:asc", code: "code:asc", prog: "prog:desc", count: "count:desc" })[v] || "date:desc";
const setProg = s => s.out ? -1 : setHave(s) / s.count;
const SORTKEY = { date: (a, b) => (a.released || "").localeCompare(b.released || ""), name: (a, b) => a.name.localeCompare(b.name, "es"), code: (a, b) => abbr(a).localeCompare(abbr(b), "es", { numeric: true }), serie: (a, b) => (a.series || "").localeCompare(b.series || "", "es"), count: (a, b) => a.count - b.count, prog: (a, b) => setProg(a) - setProg(b) };
$("#sets").addEventListener("click", e => {
  const b = e.target.closest("[data-sort]"); if (!b) return;
  const [k, d] = normSort($("#fSort").value).split(":"), n = b.dataset.sort;
  $("#fSort").value = n + ":" + (k === n ? (d === "asc" ? "desc" : "asc") : FIRST[n]); renderSets();
});
const favSets = () => LS.get("pa-setfav", []), hiddenSets = () => LS.get("pa-sethide", []);
/* ---------- menú ⋮: lo que se hace con un set o un álbum, igual en la lista de sets y dentro ---------- */
const DOTS = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`;
const KICO = {
  get wlCopy() { return this.copy }, get wlSettings() { return this.cfg },
  miss: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 5.5v0a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',
  share: '<path d="M12 15V3.5M7.8 7.5 12 3.3l4.2 4.2M7 11H5.5v9.5h13V11H17"/>',
  csv: '<path d="M12 3.5V15M7.8 11l4.2 4.2 4.2-4.2M4.5 20.5h15"/>',
  rep: '<rect x="3.5" y="6.5" width="11" height="14" rx="2"/><path d="M8 3.5h10.5a2 2 0 0 1 2 2V17M9 10.8v5.4M6.3 13.5h5.4"/>',
  fav: '<path d="M8.5 3.5h7l-1 6 3.5 4H6l3.5-4zM12 13.5v7"/>',
  hide: '<path d="M4 4l16 16M9.6 5.8A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.9 3.6M6 7.6A16 16 0 0 0 2.5 12s3.5 6.5 9.5 6.5a9 9 0 0 0 4-.9M10 10.1a2.8 2.8 0 0 0 3.9 3.9"/>',
  cfg: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
};
let kebBtn = null, kebY = 0;
function kebClose(back) { const b = kebBtn; if (!b) return; kebBtn = null; $("#kebab").hidden = true; b.setAttribute("aria-expanded", false); if (back && b.isConnected) b.focus({ preventScroll: true }) }
function kebOpen(b) {
  const code = b.dataset.menu, inside = !!b.closest("#headact"), st = sets.find(s => s.code === code), pin = st && !st.kind, fav = favSets().includes(code), hid = hiddenSets().includes(code), it = [];
  const add = (k, t, sub = "") => it.push(`<button type="button" role="menuitem" data-k="${k}">${ICO(KICO[k])}<span>${t}${sub ? `<small>${sub}</small>` : ""}</span></button>`);
  if (code === "wl") { add("wlCopy", "Copiar la lista"); add("wlSettings", "Ajustes de la wishlist") }
  const left = code === "wl" ? 0 : inside ? missing().length : st.count - haveIn(code);
  if (st && !inside) loadSet(code).catch(() => { }); // se pide ya: al copiar o compartir, el iPhone exige que sea en el mismo toque
  if (left > 0) {
    it.push(`<p>${left === 1 ? "Falta 1 carta" : `Faltan ${left} cartas`}</p>`);
    if (!inside) add("miss", "Ver cuáles son");
    add("copy", "Copiar la lista"); if (navigator.share) add("share", "Compartir la lista"); add("csv", "Descargar .csv", "Para abrirla en Excel");
  }
  if (it.length) it.push("<hr>");
  if (code !== "wl") {
  if (inside && canEdit && !locked && !editing) add("rep", view.rep ? "Dejar de apuntar repetidas" : "Apuntar repetidas", view.rep ? "" : "Cada toque suma una copia");
  if (pin) { add("fav", fav ? "Quitar de arriba" : "Fijar arriba", fav ? "" : "Sale el primero en Sets"); add("hide", hid ? "Volver a mostrar" : "Ocultar", hid ? "" : "Deja de salir en Sets") }
  if (inside && !st && owner === myId() && !locked) add("cfg", "Ajustes del álbum");
  }
  if (it.at(-1) === "<hr>") it.pop(); if (!it.length) it.push("<p>Completo: no falta ninguna carta</p>");
  const m = $("#kebab"); m.innerHTML = it.join(""); m.hidden = false; kebBtn = b; kebY = scrollY; b.setAttribute("aria-expanded", true);
  const r = b.getBoundingClientRect(), bot = innerHeight - ($("#tabbar")?.offsetHeight || 0) - 8, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(r.right - m.offsetWidth, innerWidth - m.offsetWidth - 8)) + "px"; m.style.top = Math.max(8, r.bottom + 4 + h > bot ? r.top - h - 4 : r.bottom + 4) + "px";
  m.querySelector("button")?.focus({ preventScroll: true });
}
$("#kebab").addEventListener("click", async e => {
  const k = e.target.closest("[data-k]")?.dataset.k, b = kebBtn; if (!k || !b) return; const code = b.dataset.menu, inside = !!b.closest("#headact"); kebClose(true);
  if (code === "wl") return $("#" + k)?.click(); // los mismos botones que se ven en ordenador
  if (k === "rep") return setRep(!view.rep);
  if (k === "cfg") return openAlbumDlg(cur.album);
  if (k === "fav" || k === "hide") return pinSet(code, k, b);
  if (k === "miss") { view.f = "miss"; view.q = ""; saveView(); linkNav = true; location.hash = "#/s/" + code; return }
  // dentro se copia lo que se ve con los filtros puestos; desde la lista, todo lo que falta del set
  let name, code_ = code, miss;
  if (inside) { name = cur.kind === "set" ? cur.set.name : cur.album.name; miss = missing(); if (cur.kind !== "set") code_ = "" }
  else { if (!setData[code]) try { await loadSet(code) } catch { return toast("No se pudo cargar el set. Comprueba la conexión", false) } const s = sets.find(x => x.code === code); name = s.name; miss = missingOf(s).map(cardOf) }
  ({ csv: missCsv, share: missShare, copy: missCopy })[k](name, miss, code_);
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-menu]"), was = kebBtn;
  if (was && !e.target.closest("#kebab")) { kebClose(); e.preventDefault(); e.stopPropagation(); return } // el toque que cierra el menú no marca cartas ni abre sets
  if (b) { e.preventDefault(); e.stopPropagation(); popClose(); kebOpen(b) }
}, true);
document.addEventListener("keydown", e => {
  if (!kebBtn) return; const l = $$("#kebab button"), i = l.indexOf(document.activeElement);
  if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); e.stopPropagation(); kebClose(true) }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); l[(i + (e.key === "ArrowDown" ? 1 : l.length - 1)) % l.length].focus() }
}, true);
addEventListener("scroll", () => { if (kebBtn && Math.abs(scrollY - kebY) > 24) kebClose() }, { passive: true }); addEventListener("resize", () => kebClose());
function pinSet(code, what, b) {
  const k = what === "fav" ? "pa-setfav" : "pa-sethide", l = LS.get(k, []), on = !l.includes(code);
  LS.set(k, on ? [...l, code] : l.filter(x => x !== code));
  if (!$("#sets").hidden) {
    const era = b.closest(".hera")?.dataset.era, y = b.getBoundingClientRect().top; renderSets();
    const t = era && $(`#setsList [data-era="${CSS.escape(era)}"] [data-menu="${CSS.escape(code)}"]`); // «Fijados» crece o mengua por encima: lo que tocas no se mueve
    if (t) { window.scrollBy({ top: t.getBoundingClientRect().top - y, behavior: "instant" }); t.focus({ preventScroll: true }) }
  }
  const nm = sets.find(x => x.code === code)?.name || code;
  toast(what === "fav" ? (on ? `${nm} fijado arriba` : `${nm} ya no está fijado`) : (on ? `${nm} oculto. Márcalo en «Ver ocultos» para recuperarlo` : `${nm} vuelve a verse`), false);
}

/* ---------- histórico: todos los sets publicados en inglés y japonés, estén o no en la app ---------- */
// sets/history.json lo genera mkhist.py; si un set ya está en la app se sabe por su código, sin tocar ese archivo
let history_ = null, histFail = false;
const inApp = (s, l = s.lang) => sets.find(x => x.lang === l && (l === "ES" ? x.code === s.id + "es" : l === "KR" ? x.code === s.id + "kr" : x.code === s.id || (l === "JP" && x.code === s.id + "jp")));
async function loadHist() { if (!history_) try { history_ = await getData("history"); histFail = false } catch { histFail = true } }
/* pedir sets: `wishes.set_id` es el id del histórico (en su idioma) o «id:ES» / «id:KR», las ediciones que no tienen entrada propia */
const ASK_LANGS = { EN: ["EN", "ES"], JP: ["JP", "KR"] }, askKey = (s, l) => l === s.lang ? s.id : s.id + ":" + l;
let wishAll = [], histWant = false, askSet = null;
const wishOnline = () => !!(sb && user);
async function loadWishes() { // → true si ha cambiado algo
  const was = JSON.stringify(wishAll);
  if (wishOnline()) {
    const { data, error } = await selectAll(() => sb.from("wishes").select("set_id,user_id").order("set_id").order("user_id"));
    if (error) return false; // sin conexión: se queda lo último que se vio
    wishAll = data;
  } else wishAll = LS.get("pa-wishes", []).map(id => ({ set_id: id, user_id: myId() }));
  return JSON.stringify(wishAll) !== was;
}
const asked = (s, l) => wishAll.some(w => w.set_id === askKey(s, l) && w.user_id === myId());
// lo pedido de un set que aún no está en la app: [{ who, langs }], yo primero
function wantsOf(s) {
  const by = {};
  for (const l of ASK_LANGS[s.lang]) if (!inApp(s, l)) for (const w of wishAll) if (w.set_id === askKey(s, l)) (by[w.user_id] ??= []).push(l);
  return Object.entries(by).map(([who, langs]) => ({ who, langs })).sort((a, b) => (b.who === myId()) - (a.who === myId()));
}
async function askToggle(s, l) {
  const id = askKey(s, l), me_ = myId(), on = asked(s, l), drop = () => { wishAll = wishAll.filter(w => !(w.set_id === id && w.user_id === me_)) }, add = () => wishAll.push({ set_id: id, user_id: me_ });
  on ? drop() : add();
  if (!wishOnline()) return void LS.set("pa-wishes", wishAll.map(w => w.set_id));
  const { error } = on ? await sb.from("wishes").delete().match({ user_id: me_, set_id: id }) : await sb.from("wishes").insert({ set_id: id });
  if (!error || error.code === "23505") return; // 23505: ya estaba pedido desde otro dispositivo
  drop(); if (on) add();
  return error;
}
const histAll = () => history_.flatMap(e => e.sets);
function askPaint() {
  const s = askSet, all = histAll(), fam = [s, ...all.filter(x => x !== s && ((x.lang === "EN" && x.id === s.eq) || (s.lang === "EN" && x.eq === s.id)))];
  $("#askList").innerHTML = fam.map(x => `<div class="askrow"><b>${esc(x.name)}</b>${x.code ? ` <span class="hcode">${esc(x.code)}</span>` : ""}<div>${ASK_LANGS[x.lang].map(l => {
    const app = inApp(x, l), t = `${LANGS[l][0]} ${LANGS[l][1]}`;
    return app ? `<a class="btn" href="#/s/${app.code}">${t} · Ya está</a>` : `<button type="button" class="chip" data-id="${esc(x.id)}" data-sl="${x.lang}" data-l="${l}" aria-pressed="${asked(x, l)}">${t}</button>`;
  }).join("")}</div></div>`).join("");
}
function askOpen(id, lang) { // el mismo id puede ser un set inglés y otro japonés (sm7)
  askSet = histAll().find(s => s.id === id && s.lang === lang); if (!askSet) return;
  $("#askName").textContent = askSet.name; $("#askErr").textContent = ""; $("#askLocal").hidden = wishOnline();
  askPaint(); $("#ask").showModal();
}
$("#askList").addEventListener("click", async e => {
  if (e.target.closest("a")) return $("#ask").close();
  const b = e.target.closest("[data-l]"); if (!b || b.disabled) return;
  const s = histAll().find(x => x.id === b.dataset.id && x.lang === b.dataset.sl), l = b.dataset.l; $("#askErr").textContent = "";
  b.disabled = true; const p = askToggle(s, l); b.setAttribute("aria-pressed", asked(s, l));
  const error = await p; b.disabled = false; b.setAttribute("aria-pressed", asked(s, l));
  if (error) $("#askErr").textContent = "No se pudo guardar. Comprueba la conexión y vuelve a tocarlo.";
  paintWant();
});
$("#ask").addEventListener("close", () => {
  if (cur?.kind === "set") return paintSetLangs(); if ($("#sets").hidden) return;
  renderSets(); $(`#setsList [data-ask="${CSS.escape(askSet?.id || "")}"][data-al="${askSet?.lang}"]`)?.focus({ preventScroll: true });
});
window.addEventListener("hashchange", () => { if ($("#ask").open) $("#ask").close() });
function paintWant() {
  const n = histAll().reduce((t, s) => t + new Set(wantsOf(s).flatMap(w => w.langs)).size, 0);
  $("#hWant").textContent = n ? `★ Pedidos (${n})` : "★ Pedidos"; $("#hWant").setAttribute("aria-pressed", histWant); $("#hWant").hidden = !n && !histWant;
}
const enNames = () => { const en = {}; for (const s of histAll()) if (s.lang === "EN") en[s.id] = s.name; return en };

/* ---------- ilustradores ---------- */
let artists = null; // clave → { n: nombre más usado, refs: ["set:id", …], groups: [[EN, JP, KR], …] }
async function loadArtists() {
  if (artists) return artists;
  await loadAllSets();
  // las colecciones especiales repiten cartas de sets que ya están en la app: no se cuentan dos veces
  const regular = new Set(sets.filter(s => !s.kind).map(s => s.code)), A = {}, spell = {};
  for (const st of sets) {
    if (st.kind === "dex" || !IL_LANGS.includes(st.lang || "EN")) continue;
    for (const c of setData[st.code].cards) {
      if (!c.il || (st.kind === "special" && regular.has(c.id.split("-")[0]))) continue;
      for (const a of ilsOf(c)) {
        const k = ilKey(a); if (!k) continue; (A[k] ??= { n: a, refs: [] }).refs.push(st.code + ":" + c.id);
        const sp = (spell[k] ??= {}); sp[a] = (sp[a] || 0) + 1;
      }
    }
  }
  for (const k in A) { A[k].n = Object.entries(spell[k]).sort((a, b) => b[1] - a[1])[0][0]; A[k].groups = artGroups(A[k].refs) }
  return artists = A;
}
const setOf = r => setBy(r.split(":")[0]);
const langOf = r => setOf(r)?.lang || "EN";
const LORDER = { EN: 0, ES: 1, JP: 2, KR: 3, CN: 4 };
const RARE = ["SAR", "MUR", "UR", "HR", "AR", "MA", "SR"];
const rareRank = r => { const x = RARE.indexOf(cardOf(r)?.rg); return x < 0 ? 99 : x };
const pick = (g, lang) => g.find(r => langOf(r) === lang) || g[0]; // la versión que se enseña (inglés por defecto)
const gHave = g => g.some(r => countOf(r) > 0);
async function showArtists() {
  await useOwner(defOwner()); await fresh(owner); cur = null; show("artists"); renderNav();
  setHead("", "Ilustradores", "", "Ilustradores", true); listWait("il");
  await loadArtists(); if (!$("#artists").hidden) renderList("il");
}
async function showArtist(k) {
  const keep = mineKeep, at = location.hash;
  await useOwner(defOwner()); await fresh(owner); cur = null; show("artist"); renderNav(); k = ilKey(k);
  setHead("Ilustrador", artists?.[k]?.n || "…", ""); cardsWait("art", k, keep);
  await Promise.all([loadArtists(), loadDex().catch(() => { })]); if (location.hash !== at || $("#artist").hidden) return;
  if (!artists[k]) { setHead("Ilustrador", k, ""); $("#ilSets").innerHTML = `<p class="muted">No hay cartas de este ilustrador en la app.</p>`; return }
  setHead("Ilustrador", artists[k].n, ""); renderCards("art");
}
// la misma ilustración sale en el set japonés, en su versión inglesa (con otro número) y en la coreana (mismo número que la japonesa)
const FAMILY = { sv8a: "sv8pt5", sv9jp: "sv9", sv10jp: "sv10", sv11b: "zsv10pt5", sv11w: "rsv10pt5", m1l: "me1", m1s: "me1", m2: "me2", m2a: "me2pt5", m3: "me3", m4: "me4", m5: "me5", m6: "me6", m6a: "me55", m30p: "me30p", sv1s: "sv1", sv1v: "sv1", sv2p: "sv2", sv2d: "sv2", sv2a: "sv3pt5", sv3jp: "sv3", sv3a: "sv4", sv4m: "sv4", sv5m: "sv5", sv5a: "sv6", sv6jp: "sv6", sv7jp: "sv7", sv7a: "sv8", sv8jp: "sv8", s12a: "swsh12pt5", sv1a: "sv2", sv4k: "sv4", sv4a: "sv4pt5", sv5k: "sv5", sv6a: "sv6pt5", s5a: "swsh6", s6a: "swsh7", s7r: "swsh7", s9: "swsh9", s10p: "swsh10" };
const jpOfKr = code => { const b = code.replace(/kr$/, ""); return sets.some(s => s.code === b && s.lang === "JP") ? b : b + "jp" };
// números que el set coreano escribe distinto que el japonés (30th Celebration: Mew RGB y energías; Aura Seeker: entrenadores)
const KR_ID = { m6akr: { R: "RGB-R", G: "RGB-G", B: "RGB-B", GRA: "E1", FIR: "E2", WAT: "E3", LIG: "E4", PSY: "E5", FIG: "E6", DAR: "E7", MET: "E8" },
  m7kr: { "075": "077", "077": "075", "101": "103", "103": "101", "112": "113", "113": "112" }, // Aura Seeker: los entrenadores van en otro orden
  m30pkr: Object.fromEntries(Array.from({ length: 27 }, (_, i) => [String(58 + i).padStart(3, "0"), String(101 + i)])) }; // iniciales del 30 aniversario: 058–084 en coreano, 101–127 en japonés
// los entrenadores coreanos van en otro orden que los japoneses: la carta trae su gemela en "twin" (mkkrnum.py compara las ilustraciones)
const jpIdOfKr = (code, id) => cardOf(code + ":" + id)?.twin || KR_ID[code]?.[id] || id;
// rarezas que en todos los idiomas son otra ilustración: la dorada no es la misma carta que la normal aunque sean del mismo autor
const ART_RAR = new Set(["AR", "SR", "SAR", "UR", "HR", "S", "SSR", "MA", "MUR", "BWR", "FUR", "PIKA"]);
const artRar = c => c.solo ? "solo" : ART_RAR.has(c.rg) ? c.rg : ""; // "solo": la japonesa tiene una ilustración que no salió en el set inglés
const RGBN = { R: -3, G: -2, B: -1 }; // Mew RGB: rojo, verde, azul, en ese orden en todos los idiomas
const cardNo = r => { const t = String(r.split(":")[1]).replace(/^.*-/, ""); return RGBN[t] ?? (parseInt(t.replace(/\D/g, "")) || 0) };
let enLinks = null; // cartas inglesas a las que apunta alguna japonesa con "en"
function artGroups(refs) { // [[EN, JP, KR], …]: mismo autor, mismo Pokémon, misma clase de rareza y sets equivalentes; si aún hay varias, por orden de número
  const buckets = {}, out = [], byArt = {}; enLinks ??= new Set(sets.filter(s => s.lang === "JP" && !s.kind).flatMap(s => setData[s.code].cards.map(c => c.en).filter(Boolean)));
  for (const r of refs) {
    const [code, rid] = r.split(":"), lang = langOf(r), jp = lang === "KR" ? jpOfKr(code) : lang === "ES" ? code.replace(/es$/, "") : code, id = lang === "KR" ? jpIdOfKr(code, rid) : rid;
    const c = lang === "KR" ? cardOf(jp + ":" + id) || cardOf(r) : cardOf(r); // las coreanas no traen Pokédex: se toma de su gemela japonesa
    const en = c?.en || (lang === "EN" ? r : lang === "ES" ? jp + ":" + id : ""); // pareja sacada comparando ilustraciones (mkenjp.py)
    if (en && enLinks.has(en)) (byArt[en] ??= []).push(r);
    else if (c?.dex?.length) (buckets[`${FAMILY[jp] || jp}|${c.dex.join(",")}|${artRar(c)}`] ??= []).push(r);
    else (buckets[`t|${jp}|${id}`] ??= []).push(r); // entrenadores y energías sin pareja: EN y ES, o JP y KR, con el mismo número
  }
  for (const g of Object.values(byArt)) out.push(g.sort((a, b) => LORDER[langOf(a)] - LORDER[langOf(b)]));
  for (const rs of Object.values(buckets)) {
    const byLang = {}; for (const r of rs) (byLang[langOf(r)] ??= []).push(r);
    const ls = Object.values(byLang).map(l => l.sort((a, b) => cardNo(a) - cardNo(b))), n = Math.max(...ls.map(l => l.length));
    for (let i = 0; i < n; i++) out.push(ls.map(l => l[i]).filter(Boolean).sort((a, b) => LORDER[langOf(a)] - LORDER[langOf(b)]));
  }
  return out;
}
/* ---------- rarezas ---------- */
// todas las cartas de los sets normales (las colecciones especiales repiten cartas) agrupadas por rareza
// la misma carta en varios idiomas: se juntan como en Ilustradores (ES↔EN por número; KR↔JP con jpIdOfKr; JP↔EN por set gemelo, ilustrador, Pokémon y rareza, o por "en" si la carta lo trae)
let twins = null;
async function loadTwins() {
  if (twins) return twins;
  await loadArtists();
  const up = {}, find = r => { up[r] ??= r; while (up[r] !== r) { up[r] = up[up[r]]; r = up[r] } return r }, join = (a, b) => { a = find(a); b = find(b); if (a !== b) up[b] = a };
  for (const a of Object.values(artists)) for (const g of a.groups) for (const r of g.slice(1)) join(g[0], r);
  const has = r => !!cardOf(r);
  for (const st of sets) if (st.lang === "JP" && !st.kind) for (const c of setData[st.code].cards) if (c.en && has(c.en)) join(c.en, st.code + ":" + c.id);
  for (const st of sets) if (!st.kind && (st.lang === "ES" || st.lang === "KR")) {
    const tw = st.lang === "ES" ? st.code.slice(0, -2) : (sets.some(s => s.code === st.code.slice(0, -2) + "jp") ? st.code.slice(0, -2) + "jp" : st.code.slice(0, -2));
    if (!setData[tw]) continue;
    for (const c of setData[st.code].cards) { const r = tw + ":" + (st.lang === "KR" ? jpIdOfKr(st.code, c.id) : c.id); if (has(r)) join(r, st.code + ":" + c.id) }
  }
  for (const [cn, jp] of Object.entries(CN_JP)) for (const c of setData[cn]?.cards || []) if (has(jp + ":" + c.id)) join(jp + ":" + c.id, cn + ":" + c.id);
  for (const c of setData["151c"]?.cards || []) if (+c.id <= 151 && has("sv2a:" + c.id)) join("sv2a:" + c.id, "151c:" + c.id); // de 152 en adelante, el 151 chino lleva otras cartas
  return twins = find;
}
let rarBy = null; // rareza → [[la misma carta en cada idioma], …], de la más nueva a la más antigua
async function loadRarities() {
  if (rarBy) return rarBy; const find = await loadTwins(), by = {};
  for (const st of sets) if (!st.kind) for (const c of setData[st.code].cards) { const r = st.code + ":" + c.id, g = by[c.rg] ??= new Map(), t = find(r); g.has(t) ? g.get(t).push(r) : g.set(t, [r]) }
  const out = {}; for (const k of Object.keys(by).sort((a, b) => (RINFO[a]?.i ?? 99) - (RINFO[b]?.i ?? 99))) out[k] = [...by[k].values()].map(g => g.sort((a, b) => LORDER[langOf(a)] - LORDER[langOf(b)])).sort((a, b) => relOf(b[0]).localeCompare(relOf(a[0])));
  return rarBy = out;
}
async function showRarity(k) {
  const keep = mineKeep, at = location.hash, id = k ? "rarity" : "rarities";
  await useOwner(defOwner()); await fresh(owner); cur = null; show(id); renderNav();
  setHead("", k ? rgShort(k) : "Rarezas", "", k ? rgShort(k) : "Rarezas", !k); k ? cardsWait("rar", k, keep) : listWait("rars");
  await Promise.all([loadRarities(), loadDex().catch(() => { })]); if (location.hash !== at || $("#" + id).hidden) return;
  k ? renderCards("rar") : renderList("rars");
}
// set «familia» de una carta: el inglés equivalente (ES por código, JP por FAMILY, KR por su gemelo JP)
const famOf = r => { const c = r.split(":")[0], s = setOf(r), l = s?.lang; if (l === "ES") return c.slice(0, -2); if (l === "KR") { const j = sets.some(x => x.code === c.slice(0, -2) + "jp") ? c.slice(0, -2) + "jp" : c.slice(0, -2); return FAMILY[j] || j } return l === "JP" ? FAMILY[c] || c : FAM_CN[c] || c };
/* ---------- listas: todos los ilustradores y todas las rarezas ---------- */
const relOf = r => setOf(r)?.released || "", eraOf = r => setOf(r)?.series || "", col = new Intl.Collator("es", { numeric: true });
const isOwn = r => countOf(r) > 0;
const langChips = (n, now, attr) => { const ls = Object.keys(LANGS).filter(l => l in n); return ls.length < 2 && !now ? "" : ls.map(l => `<button type="button" ${attr}="${l}" aria-pressed="${now === l}" title="${esc(LANGS[l][1])}" aria-label="${esc(LANGS[l][1])}: ${n[l]}"${n[l] ? "" : ' class="zero"'}><i>${flag(l)}</i><span>${n[l] > 9999 ? Math.floor(n[l] / 1000) + "k" : n[l]}</span></button>`).join("") };
const LV0 = { lang: "", era: "", sort: "", rev: false, view: "grid", q: "" }, lv = {};
for (const k in LISTS) { const { lang = "", era = "", sort = "", rev = false, view = "grid", q = "" } = LS.get(k === "il" ? "pa-ilview" : "pa-rarsview", {}); lv[k] = { ...LV0, lang, era, sort: LISTS[k][3].some(o => o[0] === sort) ? sort : "", rev, view, q } }
const listRoot = k => $(LISTS[k][0]);
function listWait(k) { const el = listRoot(k); el.querySelector(".linfo").textContent = "Cargando cartas…"; for (const x of [".ilgrid", ".idx", ".mflags"]) el.querySelector(x).innerHTML = "" }
function listReset(k) { Object.assign(lv[k], { lang: "", era: "", sort: "", rev: false }); renderList(k) }
function renderList(k) {
  const el = listRoot(k), $q = x => el.querySelector(x), v = lv[k], il = k === "il", def = LISTS[k][3][0][0], sort = v.sort || def, q = norm(v.q.trim());
  LS.set(il ? "pa-ilview" : "pa-rarsview", v);
  const src = il ? Object.entries(artists).map(([id, a]) => ({ k: id, n: a.n, sub: "", g: a.groups, href: "#/il/" + encodeURIComponent(id) }))
    : Object.entries(rarBy).map(([id, g], i) => ({ k: id, i, n: rgShort(id), sub: RINFO[id] && RINFO[id].n !== RINFO[id].s ? RINFO[id].n : "", g, href: "#/rarezas/" + encodeURIComponent(id) }));
  const named = src.filter(a => !q || norm(a.n + " " + a.sub + " " + tr(a.sub)).includes(q)), inEra = r => !v.era || eraOf(r) === v.era;
  // con un idioma o una era, solo cuentan esas versiones; sin nada, cada carta cuenta una vez aunque esté en varios idiomas
  const nl = {}, list = named.map(a => {
    const vs = [], here = new Set(); for (const g of a.g) { const e = v.era ? g.filter(inEra) : g; for (const r of e) { const l = langOf(r); if (il) here.add(l); else nl[l] = (nl[l] || 0) + 1 } if (v.lang) { for (const r of e) if (langOf(r) === v.lang) vs.push([r]) } else if (e.length) vs.push(e) }
    for (const l of here) nl[l] = (nl[l] || 0) + 1;
    const have = vs.reduce((n, g) => n + g.some(isOwn), 0); return { ...a, vs, t: vs.length, have, pc: vs.length ? have / vs.length : 0 };
  }).filter(a => a.t);
  if (v.lang) nl[v.lang] ??= 0;
  const cmp = { n: (a, b) => b.t - a.t, az: il ? (a, b) => col.compare(a.n, b.n) : (a, b) => a.i - b.i, have: (a, b) => b.have - a.have || b.t - a.t, prog: (a, b) => b.pc - a.pc || b.t - a.t }[sort];
  list.sort((a, b) => (v.rev ? -1 : 1) * cmp(a, b));
  const tb = v.view === "table"; $q(".ilgrid").hidden = tb; $q(".idx").hidden = !tb; viewBtn(k, tb ? "table" : "grid");
  if ($q(".cq").value !== v.q) $q(".cq").value = v.q; $q("[data-lord]").value = sort;
  $q("[data-lera]").innerHTML = `<option value="">Todas</option>` + eraNames(sets).map(e => `<option value="${esc(e)}">${esc(e)}</option>`).join(""); $q("[data-lera]").value = v.era;
  $$(`${LISTS[k][0]} [data-lview] button`).forEach(b => b.setAttribute("aria-pressed", b.dataset.v === (tb ? "table" : "grid")));
  $q(".mflags").innerHTML = langChips(nl, v.lang, "data-ll"); filCount(k, [v.lang, v.era, sort !== def]);
  const nSets = sets.filter(s => !s.kind && (!v.lang || s.lang === v.lang) && (!v.era || s.series === v.era)).length;
  $q(".linfo").textContent = il ? `${list.length} ${list.length === 1 ? "ilustrador" : "ilustradores"}` : `${list.reduce((n, a) => n + a.t, 0)} cartas de ${nSets} ${nSets === 1 ? "set" : "sets"}`;
  const best = g => g.find(isOwn) || g[0], thumbs = (a, n) => (il ? a.vs.map(best).sort((x, y) => rareRank(x) - rareRank(y)) : a.vs.slice(0, 40).map(best)).filter(r => imgUrl(r.split(":")[0], cardOf(r))).slice(0, n).map(r => `<img data-src="${esc(imgUrl(r.split(":")[0], cardOf(r)))}" alt="" class="art">`).join("");
  const none = `<p class="muted">${il ? "Ningún ilustrador con ese nombre." : "Ninguna rareza con ese nombre."}</p>`;
  if (tb) {
    const th = (s, n, c) => `<th${c ? ` class="${c}"` : ""} aria-sort="${sort === s ? (v.rev ? "ascending" : "descending") : "none"}"><button type="button" class="thsort${sort === s ? " on" : ""}" data-lsort="${s}">${n}<i aria-hidden="true">${sort === s ? (v.rev ? "▲" : "▼") : "↕"}</i></button></th>`;
    $q(".idx").innerHTML = list.length ? `<table><thead><tr><th></th>${th("az", il ? "Ilustrador" : "Rareza")}${th("n", "Cartas", "n")}${th("have", "Tengo", "n")}${th("prog", "%", "n")}</tr></thead><tbody>` + list.map(a => `<tr data-href="${esc(a.href)}"><td class="ilmini">${thumbs(a, 1)}</td><td><a href="${esc(a.href)}"><b>${esc(a.n)}</b></a>${a.sub ? ` <small class="muted">${esc(a.sub)}</small>` : ""}</td><td class="n">${a.t}</td><td class="n">${a.have}</td><td class="n pg"><span>${Math.round(a.pc * 100)}%</span>${meter(a.have, a.t)}</td></tr>`).join("") + `</tbody></table>` : none;
    lazyImgs($q(".idx")); return;
  }
  $q(".ilgrid").innerHTML = list.map(a => `<a class="tile iltile" href="${esc(a.href)}"><div class="ilthumbs">${thumbs(a, 3)}</div><div class="tinfo"><b>${esc(a.n)}</b>${a.sub ? `<small>${esc(a.sub)}</small>` : ""}<small>${a.have}/${a.t}</small>${meter(a.have, a.t)}</div></a>`).join("") || none;
  lazyImgs($q(".ilgrid"));
}
for (const k in LISTS) {
  const el = listRoot(k), v = lv[k];
  el.addEventListener("input", e => { if (e.target.matches(".cq")) { v.q = e.target.value; renderList(k) } });
  el.addEventListener("change", e => { const t = e.target; if (t.matches("[data-lord]")) { v.sort = t.value; v.rev = false } else if (t.matches("[data-lera]")) v.era = t.value; else return; renderList(k) });
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-ll],[data-lsort],[data-lview] [data-v]"), row = e.target.closest("[data-href]");
    if (!b) { if (row && !e.target.closest("a")) { linkNav = true; location.hash = row.dataset.href } return }
    if (b.dataset.ll) { v.lang = v.lang === b.dataset.ll ? "" : b.dataset.ll; renderList(k); return el.querySelector(`[data-ll="${b.dataset.ll}"]`)?.focus({ preventScroll: true }) }
    if (b.dataset.lsort) { const now = v.sort || LISTS[k][3][0][0]; v.rev = now === b.dataset.lsort && !v.rev; v.sort = b.dataset.lsort } else v.view = b.dataset.v;
    renderList(k);
  });
  // en el móvil, el botón de vista cambia solo entre cuadrícula y tabla: pulsa la otra de .viewpop, así que no necesita nada más
}

/* ---------- páginas de cartas: un ilustrador, una rareza y Mis cartas ---------- */
// Una ficha (x) es { g: la misma carta en cada idioma, vs: las versiones que cuentan, r: la que se enseña }. Con un idioma elegido, cada versión en ese idioma es una ficha;
// sin él, una por carta, y se enseña la que tienes o, si no, la del primer idioma. En Mis cartas no se juntan idiomas: cada una es la que tienes
const SOLO = ["mine", "wl", "vl"], KEPT = ["art", "rar"]; // SOLO: cada carta va por su cuenta, sin juntar idiomas; KEPT: recuerdan entre visitas «Tengo / Me faltan» y el orden
const ORDS = [["set", "Más nuevas primero"], ["old", "Más antiguas primero"], ["rar", "Más raras primero"], ["eur", "Más caras primero"], ["dex", "Número de Pokédex"], ["nm", "Nombre"]];
const recent = k => k === "wl" || k === "vl" || k === "mine" && mineK === "nuevas"; // listas con orden propio: la última añadida, primero
const POCAS = 6; // con pocas cartas en una wishlist o en un Pokémon, los controles sobran
const CF0 = { l: "", t: "", era: "", set: "", rar: "", il: "", q: "" }, CPAGE = 240;
const cst = Object.fromEntries(Object.keys(CARDS).map(k => [k, { f: { ...CF0 }, shown: CPAGE, key: "", pick: {}, items: [], list: [], show: "all", ord: "set" }]));
const cpref = { group: "flat", show: "all", ord: "set", ...LS.get("pa-cards", {}) }; // lo mismo en todas las páginas de cartas; el orden de Mis cartas va aparte
const cordOf = k => k === "mine" ? LS.get("pa-mineord", "set") : KEPT.includes(k) ? cpref.ord : cst[k].ord;
const setCord = (k, v) => { if (k === "mine") LS.set("pa-mineord", v); else if (KEPT.includes(k)) { cpref.ord = v; LS.set("pa-cards", cpref) } else cst[k].ord = v };
const cEl = (k, q) => $(`${CARDS[k][0]} ${q}`);
function cardsWait(k, key, keep) { // entrar en otra página, o por un enlace, empieza sin filtros; al volver se conservan
  const s = cst[k]; if (!keep || (s.key !== key && k !== "rar")) { s.f = { ...CF0 }; s.pick = {}; s.show = "all"; s.ord = "set" } s.key = key; s.shown = CPAGE; s.items = [];
  cEl(k, ".cq").value = s.f.q; cFind(k, !!s.f.q); $("#" + CARDS[k][1]).innerHTML = `<p class="muted">Cargando cartas…</p>`; cEl(k, ".more").hidden = cEl(k, ".cnone").hidden = cEl(k, ".ceur").hidden = true; cEl(k, ".mflags").innerHTML = "";
}
function cardsReset(k) { const s = cst[k]; s.f = { ...CF0 }; s.shown = CPAGE; cEl(k, ".cq").value = ""; cFind(k, false); setCord(k, "set"); renderCards(k) }
function cFind(k, on) { cEl(k, ".cbar").classList.toggle("finding", on); cEl(k, ".cfind").setAttribute("aria-expanded", on) }
const cTxt = new Map(), cText = r => { let t = cTxt.get(r); if (t === undefined) { const c = cardOf(r); t = norm(`${c.nm} ${c.no} ${c.sub || ""} ${setOf(r)?.name || ""} ${(c.dex || []).map(n => dex?.byN?.[n]).map(s => s ? `${s.es} ${s.en}` : "").join(" ")}`); if (dex) cTxt.set(r, t) } return t };
const cSet = (k, x) => SOLO.includes(k) ? x.vs[0].split(":")[0] : famOf(x.vs[0]);
const CFOK = {
  t: (x, v) => cardOf(x.vs[0]).t === v, era: (x, v) => eraOf(x.vs[0]) === v, set: (x, v, k) => cSet(k, x) === v, rar: (x, v) => cardOf(x.vs[0]).rg === v,
  il: (x, v) => x.vs.some(r => ilsOf(cardOf(r)).some(a => ilKey(a) === v)), q: (x, v) => x.vs.some(r => cText(r).includes(v)),
};
function renderCards(k) {
  const s = cst[k], f = s.f, mine = k === "mine", solo = SOLO.includes(k), body = $("#" + CARDS[k][1]), rep = mine && mineK === "repetidas";
  const groups = k === "art" ? artists[s.key].groups : k === "rar" ? rarBy[s.key] || [] : k === "mon" ? monGroups : (mine ? mineRefs() : k === "wl" ? [...(wlFind(s.key)?.items || [])].reverse().filter(cardOf) : vlItems).map(r => [r]);
  const itemsIn = l => l ? groups.flatMap(g => g.filter(r => langOf(r) === l).map(r => ({ g, vs: [r] }))) : groups.map(g => ({ g, vs: g }));
  const val = { ...f, q: norm(f.q.trim()) }, ks = Object.keys(CFOK).filter(x => val[x]), pass = (l, but) => { const on = ks.filter(x => x !== but); return on.length ? l.filter(x => on.every(y => CFOK[y](x, val[y], k))) : l };
  const own = x => x.vs.some(isOwn), sh = mine || k === "vl" ? "all" : KEPT.includes(k) ? cpref.show : s.show, shOk = x => sh === "all" || own(x) === (sh === "have");
  const all = itemsIn(f.l), base = pass(all), list = base.filter(shOk);
  for (const x of list) x.r = x.vs.find(r => r === s.pick[x.g[0]]) || x.vs.find(isOwn) || x.vs[0];

  /* orden */
  let ord = cordOf(k); const eurMax = mine || groups.length <= 800; if (ord === "eur" && !eurMax || ord === "new" && !recent(k)) ord = "set"; // pedir el precio de miles de cartas sería abusar de TCGdex
  const at = new Map(); if (!recent(k) || ord !== "set") {
    const pos = x => at.get(x) ?? (at.set(x, setData[x.vs[0].split(":")[0]].cards.indexOf(cardOf(x.vs[0]))), at.get(x)), rel = x => relOf(x.vs[0]);
    const bySet = (a, b) => !rel(a) - !rel(b) || (ord === "old" ? rel(a).localeCompare(rel(b)) : rel(b).localeCompare(rel(a))) || cSet(k, a).localeCompare(cSet(k, b)) || a.vs[0].split(":")[0].localeCompare(b.vs[0].split(":")[0]) || pos(a) - pos(b);
    const dx = x => x.g.map(r => cardOf(r).dex?.[0]).find(Boolean) || 1e5, by = { nm: (a, b) => col.compare(cardOf(a.vs[0]).nm, cardOf(b.vs[0]).nm), rar: (a, b) => rarVal(b.vs[0]) - rarVal(a.vs[0]), dex: (a, b) => dx(a) - dx(b) }[ord];
    list.sort(by ? (a, b) => by(a, b) || bySet(a, b) : bySet);
    if (ord === "eur") { const p = new Map(list.map(x => [x, priceVal(priceKey(x.r))])); list.sort((a, b) => p.get(b) - p.get(a)) }
  }

  /* cartas */
  const bySets = cpref.group === "set"; let show = list, secs = null;
  if (bySets) { // los sets gemelos de varios idiomas van juntos; al filtrar se siguen contando todas las del set
    const m = new Map(); for (const x of list) { const c = cSet(k, x); m.has(c) ? m.get(c).push(x) : m.set(c, [x]) }
    secs = [...m]; if (!(recent(k) && ord === "set")) { const rel = ([c, l]) => setBy(c)?.released || relOf(l[0].vs[0]); secs.sort((a, b) => !rel(a) - !rel(b) || (ord === "old" ? 1 : -1) * rel(a).localeCompare(rel(b))) }
    show = secs.flatMap(x => x[1]);
  }
  s.list = show.map(x => x.r); s.items = show = show.slice(0, s.shown); const idx = new Map(show.map((x, i) => [x, i])), sfx = owner === defOwner() ? "" : "@" + owner;
  if (!secs) body.innerHTML = show.length ? `<div class="grid flow ilflat">${show.map((x, i) => cardTile(k, x, i)).join("")}</div>` : "";
  else {
    const tot = {}; for (const x of base) { const t = tot[cSet(k, x)] ??= [0, 0]; t[0] += own(x); t[1]++ }
    body.innerHTML = secs.map(([c, l]) => {
      const here = l.filter(x => idx.has(x)); if (!here.length) return "";
      const codes = new Set(l.map(x => x.r.split(":")[0])), st = codes.size === 1 ? setOf(l[0].r) : setBy(c) || setOf(l[0].r), one = new Set(l.flatMap(x => x.vs.map(langOf))).size === 1;
      return `<section class="sec"><h2><a href="#/s/${st.code}${sfx}">${one && !st.kind ? flag(st.lang) + " " : ""}${esc(st.name)}</a><span>${solo ? tot[c][1] : tot[c].join("/")}</span></h2><p class="note">${esc(st.kind === "special" ? "Colección especial" : [st.series, fmtDay(st.released) || st.released].filter(Boolean).join(" · "))}</p><div class="grid flow">${here.map(x => cardTile(k, x, idx.get(x), st.name)).join("")}</div></section>`;
    }).join("");
  }
  $$(`#${body.id} [data-ref]`).forEach(el => paintEl(el)); lazyImgs(body);
  const more = cEl(k, ".more"), none = cEl(k, ".cnone"); more.hidden = list.length <= s.shown; more.textContent = `Ver más (${list.length - s.shown})`;
  none.hidden = !!list.length; none.textContent = "Ninguna carta con ese filtro.";
  if (mine) mineHead(list.map(x => x.r), all); else if (solo) $("#subtitle").textContent = nCartas(list.length); else $(k === "mon" ? "#monCardsH" : "#subtitle").textContent = k === "mon" ? `Cartas · ${base.filter(own).length}/${base.length}` : base.length ? `${base.filter(own).length}/${base.length}` : "";

  /* controles: cada opción dice cuántas saldrían al elegirla; en Repetidas se cuentan las copias de sobra */
  const units = x => rep ? rawCount(x.r ?? x.vs[0]) - 1 : 1, tally = (l, of) => { const n = {}; for (const x of l) if (shOk(x)) for (const y of new Set(of(x))) n[y] = (n[y] || 0) + units(x); return n };
  const nl = {}; for (const l of new Set(groups.flatMap(g => g.map(langOf)))) nl[l] = pass(itemsIn(l)).reduce((n, x) => n + (shOk(x) ? units(x) : 0), 0);
  cEl(k, ".mflags").innerHTML = langChips(nl, f.l, "data-cl");
  // las opciones que se quedan a cero no desaparecen, solo se atenúan: así los botones no bailan al filtrar
  const nt = tally(pass(all, "t"), x => [cardOf(x.vs[0]).t]), has = new Set(groups.map(g => cardOf(g[0]).t)), ts = Object.keys(TYPES).filter(t => has.has(t) || f.t === t);
  cEl(k, ".mtypes").innerHTML = ts.map(t => `<button type="button" data-ct="${t}" aria-pressed="${f.t === t}" title="${esc(TYPES[t])}" aria-label="${esc(TYPES[t])}: ${nt[t] || 0}"${nt[t] ? "" : ' class="zero"'}><i class="tc-${t}"></i></button>`).join("");
  cEl(k, ".ctypes").hidden = ts.length < 2; cEl(k, ".mtlab b").innerHTML = f.t ? `<span>${TYPES[f.t]}</span> · ${nt[f.t] || 0}` : "";
  const sel = (key, of, any, label, sort) => { const el = cEl(k, `[data-cf="${key}"]`); if (!el) return; const n = tally(pass(all, key), of); if (f[key]) n[f[key]] ??= 0; const os = Object.keys(n).filter(x => x && x !== "—").sort(sort(n)); el.innerHTML = `<option value="">${any}</option>` + os.map(x => `<option value="${esc(x)}">${esc(label(x))} (${n[x]})</option>`).join(""); el.value = f[key]; el.disabled = !os.length };
  const eras = eraNames(sets), names = {};
  sel("era", x => [eraOf(x.vs[0])], "Todas", x => x, () => (a, b) => eras.indexOf(a) - eras.indexOf(b));
  sel("set", x => [cSet(k, x)], "Todos", c => { const t = setBy(c); return `${solo && t && !t.kind ? flag(t.lang) + " " : ""}${t?.name || c}` }, () => (a, b) => (setBy(b)?.released || "").localeCompare(setBy(a)?.released || "") || a.localeCompare(b));
  sel("rar", x => [cardOf(x.vs[0]).rg], "Todas", rgName, () => (a, b) => (RINFO[a]?.i ?? 99) - (RINFO[b]?.i ?? 99));
  if (cEl(k, '[data-cf="il"]')) for (const x of all) for (const a of ilsOf(cardOf(x.vs[0]))) names[ilKey(a)] ??= a;
  sel("il", x => ilsOf(cardOf(x.vs[0])).map(ilKey), "Todos", a => names[a] || a, n => (a, b) => n[b] - n[a] || a.localeCompare(b));
  if (k === "rar") { $("#rSel").innerHTML = Object.keys(rarBy).map(x => `<option value="${esc(x)}">${esc(rgName(x))}</option>`).join(""); $("#rSel").value = s.key }
  const os = cEl(k, "[data-cord]"); os.innerHTML = (recent(k) ? [["set", k === "vl" ? "Orden de la lista" : "Últimas primero"], ["new", "Más nuevas primero"], ...ORDS.slice(1)] : ORDS).map(([v, n]) => `<option value="${v}">${n}</option>`).join(""); os.querySelector("[value=eur]").disabled = !eurMax; os.value = ord;
  $$(`${CARDS[k][0]} [data-cshow] button`).forEach(b => b.setAttribute("aria-pressed", b.dataset.v === sh)); $$(`${CARDS[k][0]} [data-cgroup] button`).forEach(b => b.setAttribute("aria-pressed", b.dataset.v === cpref.group));
  const act = Object.keys(CF0).filter(x => f[x].trim()).length; $(`[data-fil="${k}"]`).parentElement.hidden = !groups.length;
  const few = (k === "wl" || k === "vl" || k === "mon") && groups.length <= POCAS; $(CARDS[k][0]).classList.toggle("few", few); if (few && (act || s.show !== "all" || s.ord !== "set")) { s.f = { ...CF0 }; s.show = "all"; s.ord = "set"; return renderCards(k) }
  paintFil(k); filCount(k, [...Array(act).fill(1), ord !== "set"]);

  const eurOn = ord === "eur"; eurNote(cEl(k, ".ceur"), eurOn && !!list.length);
  if (eurOn) { const key = s.key, o = owner, m = mineK; eurTags(body); eurAsk([k, key, o, m, sh, cpref.group, JSON.stringify(f)].join("|"), list.map(x => x.r), () => !$(CARDS[k][0]).closest("section").hidden && s.key === key && owner === o && mineK === m && cordOf(k) === "eur", () => renderCards(k)) }
}
function cardTile(k, x, i, sec) { // la carta, su set y, si está en varios idiomas, una bandera por cada uno
  const { g, r } = x, st = setOf(r), many = g.length > 1, from = sec === st.name ? "" : `${many || st.kind || !SOLO.includes(k) && sec ? "" : flag(st.lang) + " "}${esc(st.name)}`;
  const btns = many ? `<div class="ilvers" role="group" aria-label="Idioma de la carta">${g.map(v => `<button type="button" data-pick="${i}" data-alt="${esc(v)}" aria-pressed="${v === r}" class="${isOwn(v) ? "own" : ""}" title="${esc(setOf(v).name)}">${flag(langOf(v))}</button>`).join("")}</div>` : "";
  return `<div class="ilart${from ? "" : " nofrom"}" data-sec="${esc(sec || "")}">${from ? pocketHTML(r, -1).replace('<span class="ct', `<span class="from">${from}</span><span class="ct`) : pocketHTML(r, -1)}${btns}</div>`;
}
for (const k in CARDS) {
  const root = $(CARDS[k][0]), s = cst[k], set = (key, v) => { s.f[key] = v; s.shown = CPAGE; renderCards(k) };
  root.addEventListener("click", e => {
    const b = e.target.closest("[data-pick],[data-cl],[data-ct],[data-cshow] [data-v],[data-cgroup] [data-v],.cfind,.more"); if (!b) return; const d = b.dataset;
    if (d.pick) { // cambiar de idioma una sola carta, sin mover las demás
      e.preventDefault(); e.stopPropagation(); const x = s.items[+d.pick], box = b.closest(".ilart"), t = document.createElement("template"); s.pick[x.g[0]] = x.r = d.alt;
      t.innerHTML = cardTile(k, x, +d.pick, box.dataset.sec); const el = t.content.firstElementChild; box.replaceWith(el); el.querySelectorAll("[data-ref]").forEach(p => paintEl(p)); lazyImgs(el); if (cordOf(k) === "eur") eurTags(el);
      return el.querySelector("[data-pick][aria-pressed=true]")?.focus({ preventScroll: true });
    }
    if (d.cl || d.ct) { const key = d.cl ? "l" : "t", v = d.cl || d.ct; set(key, s.f[key] === v ? "" : v); return cEl(k, `[data-c${key}="${v}"]`)?.focus({ preventScroll: true }) } // se ha vuelto a pintar: el teclado sigue donde estaba
    if (b.matches(".cfind")) { const on = !cEl(k, ".cbar").classList.contains("finding"); cFind(k, on); if (on) cEl(k, ".cq").focus({ preventScroll: true }); else if (s.f.q) { cEl(k, ".cq").value = ""; set("q", "") } return }
    if (b.matches(".more")) { s.shown += 480; return renderCards(k) }
    if (b.closest("[data-cshow]") && !KEPT.includes(k)) s.show = d.v; else { cpref[b.closest("[data-cshow]") ? "show" : "group"] = d.v; LS.set("pa-cards", cpref) } s.shown = CPAGE; renderCards(k);
  }, true);
  root.addEventListener("input", e => { if (e.target.matches(".cq")) { clearTimeout(s.t); s.t = setTimeout(() => set("q", e.target.value), 120) } });
  root.addEventListener("change", e => {
    const t = e.target; if (t.dataset.cf) return set(t.dataset.cf, t.value);
    if (t.id === "rSel") { navDepth--; return location.replace("#/rarezas/" + encodeURIComponent(t.value)) } // «Volver» lleva siempre a la lista
    if (t.matches("[data-cord]")) { setCord(k, t.value); s.shown = CPAGE; renderCards(k) }
  });
}

/* ---------- inicio ---------- */
const meter = (h, t) => `<div class="meter"><i style="width:${t ? h / t * 100 : 0}%"></i></div>`;
function albumTile(a, href) {
  const refs = a.slots.filter(Boolean), have = refs.filter(r => countOf(r) > 0).length, per = a.cols * a.rows;
  const prev = Array.from({ length: per }, (_, i) => { const r = a.slots[i], c = r && cardOf(r), u = c ? imgUrl(r.split(":")[0], c) : ""; return `<i${r && countOf(r) ? ' class="on"' : ""}>${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : ""}</i>` }).join("");
  return `<a class="tile album" href="${href}"><div class="minisheet" style="--c:${a.cols}">${prev}</div><div class="tinfo"><b>${esc(a.name)}</b><small>${a.cols}×${a.rows} · ${have}/${refs.length}</small>${meter(have, refs.length)}</div></a>`;
}
const LANGS = { EN: ["🇬🇧", "Inglés"], ES: ["🇪🇸", "Español"], JP: ["🇯🇵", "Japonés"], KR: ["🇰🇷", "Coreano"], CN: ["🇨🇳", "Chino"] };
const flag = l => LANGS[l]?.[0] || "";
// portada de un set: su logo oficial si lo hay (se prueban en orden) y, si ninguno carga, una carta del set
// cada logo es "url" (en el idioma del set) o ["url", "EN"] (de otro idioma: se marca con su bandera)
const logoOf = e => Array.isArray(e) ? e : [e, ""];
const LOGO_TIP = "Set en este idioma; el logo es de otro idioma porque no hay uno publicado en el suyo";
const coverImg = s => {
  if (!s.logo?.length) return `<img class="cover" src="${esc(s.cover)}" alt="" loading="lazy">`;
  const [u, l] = logoOf(s.logo[0]), fb = [...s.logo.slice(1).map(e => logoOf(e).join("|")), ...(s.cover ? [s.cover + "|*"] : [])].join(" ");
  return `<span class="logobox"><img class="cover logo" src="${esc(u)}" data-fb="${esc(fb)}" alt="" loading="lazy"><i class="lflag" data-lang="${s.lang}" title="${LOGO_TIP}"${l ? "" : " hidden"}>${flag(s.lang)}</i></span>`;
};
// si un logo no carga, prueba el siguiente y al final la carta de portada (antes de que otro listener oculte la imagen)
document.addEventListener("error", e => {
  const t = e.target; if (t.tagName !== "IMG" || !t.dataset.fb) return;
  const [n, ...r] = t.dataset.fb.split(" "), [u, l] = n.split("|"), f = t.parentElement.querySelector(".lflag");
  t.dataset.fb = r.join(" ");
  if (l === "*") { t.classList.remove("logo"); t.closest(".logobox")?.classList.add("card") }
  if (f) f.hidden = !l || l === "*";
  t.src = u; e.stopImmediatePropagation();
}, true);
// una colección especial que está en varios idiomas (McDonald's 30.º) sale una sola vez en las listas; dentro se cambia con las banderas.
// Devuelve grupos de ediciones, con la inglesa delante
const editions = f => { const g = new Map(); for (const s of sets.filter(f)) { const k = langFam(s); g.has(k) ? g.get(k).push(s) : g.set(k, [s]) } return [...g.values()].map(l => l.sort(byLang)) };
// la edición que se abre: la que estás viendo o, si no, la que tiene más cartas (a igualdad, la inglesa)
const mainEd = (eds, o = owner) => eds.find(s => location.hash.split("@")[0] === `#/s/${s.code}`) || eds.reduce((a, b) => haveIn(b.code, o) > haveIn(a.code, o) ? b : a);
function setTile(s, href, eds = [s]) {
  const h = haveIn(s.code), multi = eds.length > 1;
  return `<a class="tile set${s.logo ? " haslogo" : ""}" href="${href}">${coverImg(s)}<div class="tinfo"><span class="tag">${s.kind === "dex" ? "Pokédex" : s.kind === "special" ? "Especial" : flag(s.lang) + " " + esc(s.lang) + " · " + esc(s.year || "")}</span>${s.kind ? "" : `<span class="scode">${esc(abbr(s))}</span>`}<b>${esc(eds[0].name)}</b><small>${multi ? eds.map(x => `<span class="ted">${flag(x.lang)} ${haveIn(x.code)}/${x.count}</span>`).join(" ") : `${h}/${s.count}`}</small>${meter(h, s.count)}</div></a>`;
}
async function showHome(o) {
  await useOwner(o); cur = null; show("home");
  const mine = owner === myId();
  await fresh(owner);
  const albums = mine ? myAlbums : await albumsOf(owner); if (owner !== (o || myId()) || $("#home").hidden) return;
  await Promise.all([...new Set(albums.flatMap(a => a.slots.filter(Boolean).map(r => r.split(":")[0])))].filter(c => sets.some(s => s.code === c)).map(loadSet));
  await Promise.all(albums.map(fixSlots));
  const name = user?.email ? (mine ? "" : ownerName) : "";
  const marks = nMarks(ownCounts());
  const first = mine && (!user || !!CLOUD) && !marks && !albums.length && !wlOf(owner).length; // primera visita (y buscadores): bienvenida en vez de contadores a cero
  $("#home").classList.toggle("fresh", first); $("#about").hidden = !first || !!user;
  const ask = first && !!CLOUD && !user && !LS.get("pa-guest", false) && (!INAPP || installed()); // en el navegador de otra app Google no deja entrar
  $("#home").classList.toggle("ask", ask); $("#askAcc").hidden = !ask; if (ask) { accGoogle($("#askAcc .gbtn")); demoCards() }
  if (first && CLOUD && !ask) setHead("", "Elige tu primer set", "", "Inicio");
  else if (first) setHead(CLOUD ? "Gratis" : "Gratis y sin cuenta", "Tu álbum de cartas Pokémon", "Marca las que tienes y mira cuáles te faltan.", "Inicio");
  else setHead("", mine ? "Tu colección" : `La colección de ${name}`, mine || canEdit ? "" : "Solo puedes verla.", mine ? "Inicio" : undefined);
  if (mine && sb && user && marks) { $("#headact").innerHTML = `<button class="kbtn" type="button" id="homePub" aria-label="Enseñar mi colección" title="Enseñar mi colección"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M7.5 7.5 12 3l4.5 4.5M7 11H5.5A1.5 1.5 0 0 0 4 12.5v7A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`; $("#homePub").onclick = goPub }
  const sfx = mine ? "" : "@" + owner;
  storeNote(mine && !user && !sb, marks, first);
  renderDash(sfx);
  $("#albumTiles").innerHTML = albums.map(a => albumTile(a, `#/a/${a.id}`)).join("") || `<p class="muted">${mine ? "Todavía no tienes álbumes." : "Todavía no tiene álbumes."}</p>`;
  $("#newAlbum").hidden = !mine; $("#hAlb").parentElement.hidden = $("#albumTiles").hidden = !mine && !albums.length; $("#hAlb").textContent = mine ? "Mis álbumes" : "Álbumes";
  wlTiles();
  $("#homeNew").hidden = !first; if (first) newTiles();
  $("#homeTip").hidden = !first || ask || LS.get("pa-tour", 0) > 0; if (!$("#homeTip").hidden) { handFont(); ringIt($("#setTiles > a")) } $("#keepNote").hidden = !!CLOUD;
  { const q = scanRead().reduce((t, x) => t + x.n, 0), l = $("#scanLeft"); l.hidden = !q; l.textContent = `Tienes ${q} carta${q === 1 ? "" : "s"} escaneada${q === 1 ? "" : "s"} sin revisar ›` }
}
/* Primeros pasos: indicaciones escritas a mano, una por pantalla y dentro de la página, sin tapar nada ni pedir que se cierren.
   pa-tour = 0: ninguna · 1: ya abrió un set · 9: ya marcó una carta o las saltó. Con cartas en la colección no salen nunca */
function handFont() { if ($("#handFont")) return; const l = document.createElement("link"); l.id = "handFont"; l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Caveat+Brush&display=swap"; document.head.append(l) }
function demoCards() { // tres cartas del 151 en tu idioma: dos que tienes y una que te falta
  handFont(); const u = n => `https://assets.tcgdex.net/${UI === "es" ? "es" : "en"}/sv/sv03.5/${n}/low.webp`;
  if (!$("#demo img")) $$("#demo i").forEach((e, i) => { const m = new Image(); m.alt = ""; m.src = u(["001", "004", "007"][i]); m.onerror = () => m.remove(); e.append(m) });
}
// un óvalo a mano alrededor de lo que hay que tocar; en un set, solo alrededor del logo
function ringIt(el) {
  $$(".hring").forEach(e => e.remove()); if (!el) return;
  if (el.matches(".tile")) el.style.setProperty("--rh", el.firstElementChild.offsetHeight + "px");
  el.insertAdjacentHTML("beforeend", '<svg class="hand hring" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M62 3C34-3 3 10 2 48c-1 40 25 51 52 50 30-1 46-18 45-51C98 14 72 0 40 5"/></svg>');
}
let tipSet = ""; // el set donde se está enseñando: ahí se queda hasta salir, para que las cartas no se muevan bajo el dedo
function paintTip() {
  const el = $("#firstTip"), t = LS.get("pa-tour", 0), n = nMarks(counts[owner]);
  el.hidden = !(cur?.kind === "set" && !cur.set?.kind && owner === myId() && canEdit && !locked && !peek && !wlMode && !view.rep && (tipSet === cur.code || t < 9 && !n && (!user || pulled[owner])));
  if (el.hidden) return ringIt();
  handFont(); tipSet = cur.code; LS.set("pa-tour", n ? 9 : Math.max(t, 1));
  $("#firstTxt").textContent = !n ? "2. Toca las que tienes" : touch.matches ? "3. Mantén pulsada para ampliar" : "3. Con la lupa las ves en grande";
  ringIt(n > 1 ? null : n ? $$("#pages .pocket[data-ref]").find(e => e.dataset.ref === last?.ref) : $$("#pages .pocket[data-ref]")[1]); // la segunda: encima de la primera está el título
  el.classList.toggle("done", !!n); el.querySelector(".tourx").textContent = n ? "Vale" : "Saltar"; if (n) LS.set("pa-hint-lp", true);
}
$$(".tourx").forEach(b => b.onclick = () => { LS.set("pa-tour", 9); tipSet = ""; b.parentElement.hidden = true; ringIt() });

// primera visita: los sets más nuevos en el idioma de tus cartas. Al elegirlo, Sets sale ya con ese filtro
const homeLang = () => LS.get("pa-setsview", {}).lang || (UI === "es" ? "ES" : "EN");
function newTiles() {
  const l = homeLang(); $$("#homeLangs [data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === l));
  $("#setTiles").innerHTML = sets.filter(s => !s.kind && s.lang === l).sort((a, b) => (b.released || "").localeCompare(a.released || "")).slice(0, 6).map(s => setTile(s, `#/s/${s.code}`)).join("");
}
const keepLang = l => LS.set("pa-setsview", { ...LS.get("pa-setsview", {}), lang: l });
$("#homeLangs").onclick = e => { const b = e.target.closest("[data-lang]"); if (b) { keepLang(b.dataset.lang); newTiles(); if (!$("#homeTip").hidden) ringIt($("#setTiles > a")) } };
$("#homeAll").onclick = () => keepLang(homeLang());

/* Dónde viven las cartas sin servidor. Safari y todos los navegadores del iPhone borran lo que guarda una web tras 7 días de uso sin entrar en ella;
   la app instalada en la pantalla de inicio no, pero tiene su propio almacén: no ve lo marcado en el navegador. Los navegadores de dentro de otras apps también van aparte */
const UA = navigator.userAgent, IOS = /iP(hone|ad|od)/.test(UA) || /Macintosh/.test(UA) && navigator.maxTouchPoints > 1;
const WIPES = IOS || /^((?!Chrom|Android|Firefox|Edg).)*Safari/.test(UA);
const INAPP = /Instagram|\bFB[\w_]+\/|Twitter|\bReddit\/|musical_ly|Bytedance|Barcelona|Snapchat|LinkedInApp|\bLine\/|Android.*; wv\)/i.test(UA);
const installed = () => navigator.standalone === true || matchMedia("(display-mode:standalone)").matches;
function storeNote(local, marks, first) {
  const el = $("#bkNote"), bk = LS.get("pa-backup", null), saved = bk && marks - bk.n < 30, put = (txt, a, href) => { el.innerHTML = `<span>${txt}</span> <a href="${href}">${a}</a>`; el.hidden = false };
  el.hidden = true; if (!local) return;
  if (INAPP && !installed()) { put("Para no perder tus cartas, ábrela en Safari o Chrome.", "Copiar enlace", "#"); el.querySelector("a").onclick = async e => { e.preventDefault(); const u = location.origin + location.pathname; try { await navigator.clipboard.writeText(u); toast("Enlace copiado. Pégalo en Safari o Chrome.", false) } catch { prompt(tr("Copia el enlace:"), u) } }; return }
  if (first) { if (IOS && !CLOUD) installed() ? put("¿Ya marcaste cartas en el navegador? Guarda allí una copia, en Ajustes, y ábrela aquí.", "Recuperar una copia", "#/compartir/copia") : put("En iPhone, mejor instálala antes de empezar: lo que marques aquí no pasa solo a la app instalada.", "Cómo instalarla", "#/compartir/instalar"); return }
  if (saved) return;
  if (CLOUD) { // al invitado se le recuerda una vez; si dice que no, solo se repite con 100 cartas donde el navegador puede borrarlas
    const no = LS.get("pa-noacc", 0); if (marks < 10 || no && !(WIPES && !installed() && no < 100 && marks >= 100)) return;
    put(no ? "Si pasas unos días sin entrar, este navegador puede borrar tus cartas." : "Tus cartas se guardan solo en este navegador.", "Guardar en mi cuenta", "#/compartir/cuenta");
    const b = document.createElement("button"); b.type = "button"; b.className = "linkbtn"; b.textContent = "Ahora no"; b.onclick = () => { LS.set("pa-noacc", marks); el.hidden = true }; el.append(" ", b); return;
  }
  if (WIPES && !installed()) { if (marks >= 5) put("Si pasas unos días sin entrar, este navegador puede borrar tus cartas.", "Cómo evitarlo", "#/compartir/instalar"); return }
  if (marks >= 20) put("Tu colección vive solo en este navegador: si borras sus datos, se pierde.", "Guarda una copia de seguridad", "#/compartir/copia");
}
let insAsk = null; // Chrome, Edge y Samsung Internet dejan instalar con un botón
addEventListener("beforeinstallprompt", e => { insAsk = e; renderInstall() });
addEventListener("appinstalled", () => { insAsk = null; $("#insCard").hidden = true; act("instala") });
function renderInstall() {
  $("#insCard").hidden = installed(); $("#insBtn").hidden = !insAsk; $("#insMove").hidden = !!sb || !WIPES;
  $("#insTxt").textContent = insAsk ? "Se abre como una app más, a pantalla completa y sin barra de direcciones."
    : IOS ? "Toca Compartir, el cuadrado con una flecha hacia arriba, y elige «Añadir a pantalla de inicio». Si no lo ves, abre la web en Safari."
    : WIPES ? "En Safari, abre el menú Archivo y elige «Añadir al Dock»."
    : /Android/.test(UA) ? "Abre el menú del navegador y elige «Instalar app» o «Añadir a pantalla de inicio»."
    : "En Chrome o Edge, pulsa el icono de instalar que sale en la barra de direcciones.";
}
$("#insBtn").onclick = async () => { const p = insAsk; if (!p) return; insAsk = null; await p.prompt(); renderInstall() };

/* Novedades: salen de CHANGELOG.md, el mismo archivo que se rellena en cada publicación.
   pa-ver = última versión cuyas novedades se han visto en este navegador. Sin ella (o en la primera visita) no se sabe desde cuál venías. */
let newsList = null, newsSeen = null;
const mdText = t => t.replace(/\*\*|`/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
const mdHtml = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
async function loadNews() {
  if (newsList) return newsList;
  const r = await fetch(`CHANGELOG.md?v=${APP_BUILD}`, { cache: "no-cache" }); if (!r.ok) throw new Error("CHANGELOG: " + r.status);
  return newsList = (await r.text()).split(/^## /m).slice(1).map(b => {
    const [head, ...ls] = b.split("\n"), [v, date = ""] = head.split(" · "), items = ls.filter(l => l.startsWith("- ")).map(l => l.slice(2));
    const t0 = mdText(items[0] || ""), bold = items[0]?.match(/^\*\*(.+?)\*\*/)?.[1];
    const lead = bold && /\s\S+\s/.test(bold) ? bold : t0.split(/[.;(]/)[0]; // si la negrita es una sola palabra («Rarezas»), la frase entera
    return { v: v.trim(), date: date.trim(), items, lead: mdText(lead).replace(/[.:]$/, "") };
  }).filter(x => /^\d+\.\d+\.\d+$/.test(x.v) && x.items.length);
}
const newsSince = (list, v) => list.filter(x => newer(x.v, v) && !newer(x.v, APP_VERSION));
// «Nuevo» en la fila de Ajustes (sin punto en el menú: Carlos no los quiere) mientras haya una versión nueva sin leer; los arreglos sueltos (x.y.1) no avisan
function paintNews() {
  let seen = LS.get("pa-ver", null);
  if (!seen && !Object.values(counts).some(c => Object.keys(c).length)) LS.set("pa-ver", seen = APP_VERSION); // navegador sin cartas: no hay nada que contar
  const minor = v => semver(v).slice(0, 2).join(".") + ".0", on = !seen || newer(minor(APP_VERSION), seen);
  $("#newsNew").hidden = !on;
}
async function showNews() {
  const seen = LS.get("pa-ver", null); if (seen && newer(APP_VERSION, seen)) newsSeen = seen; // se mantiene marcado hasta recargar
  show("news"); setHead("", "Qué hay de nuevo", `Tienes la versión ${APP_VERSION}`);
  const box = $("#newsBody"), list = await loadNews().catch(() => null);
  if (!list) { box.innerHTML = `<p class="empty">No se pudieron cargar las novedades. Comprueba la conexión y vuelve a entrar.</p>`; return }
  LS.set("pa-ver", APP_VERSION); paintNews();
  const fresh = new Set(newsSeen ? newsSince(list, newsSeen).map(x => x.v) : []);
  const row = (x, i) => `<details class="hera nv"${fresh.has(x.v) || (!fresh.size && !i) ? " open" : ""}><summary><b data-notr lang="es">${esc(x.lead)}</b><span class="nvm">${fresh.has(x.v) ? `<i>Nuevo</i>` : ""}<span data-notr>${esc(x.v)} · ${esc(x.date)}</span></span></summary><ul data-notr lang="es">${x.items.map(t => `<li>${mdHtml(t)}</li>`).join("")}</ul></details>`;
  const n = Math.max(12, fresh.size), rest = list.slice(n);
  box.innerHTML = list.slice(0, n).map(row).join("") + (rest.length ? `<button class="btn more" type="button">Ver versiones anteriores</button>` : "");
  box.querySelector(".more")?.addEventListener("click", e => { e.target.insertAdjacentHTML("beforebegin", rest.map(x => row(x, 1)).join("")); e.target.remove() });
}

/* Inicio: «Sigue por aquí», cuadros, sets en marcha, carta del día y últimas añadidas */
const LAST = 100; // cuántas cartas salen en «Últimas»
let homeOld = false, missFor = null, dashRun = 0, goSet = "", dayRef = "", dayKey = "", flipping = false;
const dashRows = {}; // dueño → [{ ref, at }], lo último marcado, por si no hay conexión
const haveOf = (s, o = owner) => Object.keys(counts[o]?.[s.code] || {}).length;
const underWay = s => !s.kind && inPlay(s) && (haveOf(s) >= 10 || haveOf(s) / s.count >= .1); // con una o dos cartas sueltas no estás haciendo ese set
const ownedRefs = (o = owner) => Object.entries(counts[o] || {}).filter(([c]) => setBy(c) && !isMarks(c)).flatMap(([c, m]) => Object.keys(m).map(id => c + ":" + id));
const loadOwned = (o = owner) => { const need = [...new Set(ownedRefs(o).map(r => r.split(":")[0]))].filter(c => !setData[c]); return (need.length > 8 ? loadAllSets() : Promise.all(need.map(loadSet))).catch(() => { }) };
const RVAL = { "—": 0, C: 0, U: 0, "●": 1, "◆": 2, "★": 3, "★★": 4, "★★★": 6, Promo: 0, Energía: 0, R: 1, Holo: 2, PIKA: 4, Classic: 4, S: 5, SR: 5, LEGEND: 5, AR: 6, MA: 7, SSR: 8, BWR: 8, Secret: 8, Star: 8, Shining: 8, SAR: 9, HR: 9, Secreta: 9, UR: 10, FUR: 11, MUR: 12 };
const rarVal = r => RVAL[cardOf(r)?.rg] ?? 3;
const cardTitle = r => { const c = cardOf(r); return `${c.nm} · ${c.no} · ${setOf(r)?.name || ""}` };
// sin servidor, cuándo se marcó cada carta se apunta en este navegador
function logMarks(refs) { if (sb && user) return; const t = Date.now(), old = LS.get("pa-log", null) || LS.get("pa-recent", []).map(r => [r, 0]); LS.set("pa-log", [...refs.map(r => [r, t]), ...old.filter(([r]) => !refs.includes(r))].slice(0, 1500)) }
// las últimas cartas marcadas, de más nueva a más antigua, sea cuando sea
async function recentMarks(o) {
  if (isVisit(o)) return dashRows[o] || [];
  let rows;
  if (sb && user) {
    const q = () => sb.from("collection").select("set_code,card_id,updated_at").eq("user_id", o).neq("set_code", "dexalbum").order("updated_at", { ascending: false }).order("set_code").order("card_id");
    const { data, error } = await q().limit(LAST);
    rows = error || !data ? dashRows[o] || [] : data.map(r => ({ ref: r.set_code + ":" + r.card_id, at: Date.parse(r.updated_at) }));
    // lo que se acaba de marcar aquí puede no estar aún en el servidor
    const seen = new Set(rows.map(x => x.ref)); for (const k in touched) if (k.startsWith(o + ":")) { const ref = k.slice(o.length + 1); if (!seen.has(ref)) rows.push({ ref, at: touched[k] }) }
  } else rows = (LS.get("pa-log", null) || LS.get("pa-recent", []).map(r => [r, 0])).map(([ref, at]) => ({ ref, at }));
  return dashRows[o] = rows.filter(x => { const c = x.ref.split(":")[0]; return setBy(c) && !isMarks(c) && rawCount(x.ref, o) > 0 }).sort((a, b) => b.at - a.at).slice(0, LAST);
}
// sets para «Sigue por aquí»: los últimos en los que se han metido cartas, luego los más avanzados y, si no hay ninguno, los más nuevos
function goSets(rows) {
  const base = sets.filter(s => !s.kind && !hiddenSets().includes(s.code)), open = base.filter(s => underWay(s) && haveOf(s) < s.count), by = [...new Set(rows.map(x => x.ref.split(":")[0]))].map(setBy);
  const some = base.filter(s => inPlay(s) && haveOf(s) && haveOf(s) < s.count), lg = LS.get("pa-lang", ""), now = new Date().toISOString().slice(0, 10), prog = (a, b) => haveOf(b) / b.count - haveOf(a) / a.count;
  const l = [...new Set([...by.filter(s => open.includes(s)), ...open.sort(prog), ...(open.length ? [] : some.sort(prog))])];
  return (l.length ? l : base.filter(s => (!lg || s.lang === lg) && (s.released || "") <= now).sort(SORTKEY.date).reverse()).slice(0, 3);
}
const thumbBtn = (r, k) => { const c = cardOf(r), u = imgUrl(r.split(":")[0], c), t = esc(cardTitle(r)); return `<button type="button" data-${k}="${esc(r)}" title="${t}" aria-label="${t}">${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : `<span>${esc(c.nm)}</span>`}<small>${esc(c.no)}</small></button>` };
const missingOf = s => (setData[s.code]?.cards || []).filter(c => !countOf(s.code + ":" + c.id)).map(c => s.code + ":" + c.id);
function goHTML(list, sfx) {
  const s = list.find(x => x.code === goSet) || list[0]; if (!s) return "";
  const h = haveOf(s), miss = missingOf(s), href = `#/s/${s.code}${sfx}`;
  return `<section class="dsec dgo"><div class="dhead"><h2>${h ? "Sigue por aquí" : "Empieza por aquí"}</h2>${list.length > 1 ? `<div class="dpick" role="group" aria-label="Elegir set">${list.map(x => `<button type="button" data-go="${x.code}" aria-pressed="${x === s}" title="${esc(x.name)}">${flag(x.lang)} ${esc(abbr(x))}</button>`).join("")}</div>` : ""}</div>
    <div class="dcard"><a class="dgoset" href="${href}"${h ? ` data-missall="${href}"` : ""}>${coverImg(s)}<span><b>${esc(s.name)}</b><small>${h}/${s.count}</small>${meter(h, s.count)}</span><strong>${Math.floor(h / s.count * 100)}%</strong></a>
    ${miss.length ? `<div class="dmiss">${miss.slice(0, 8).map(r => thumbBtn(r, "miss")).join("")}</div>` : ""}</div></section>`;
}
function tilesHTML(sfx) {
  const m = ownCounts(), n = nCards(m), rep = ownedRefs().reduce((t, r) => t + rawCount(r) - 1, 0), wl = wlOf(owner), want = new Set(wl.flatMap(l => l.items)).size;
  const t = (n, l, a) => `<a class="stat" ${a}><b>${miles(n)}</b><span>${l}</span></a>`, fol = sharedOwners.find(x => x.id === owner)?.follow; // de quien sigues no se ven las wishlists
  return `<div class="stats">${t(n, n === 1 ? "carta" : "cartas", `href="#/cartas${sfx}"`)}${t(rep, rep === 1 ? "repetida" : "repetidas", `href="#/repetidas${sfx}"`)}${fol ? t(sets.filter(s => !s.kind && haveOf(s)).length, "sets", `href="#/@${fol}"`) : t(want, "en wishlist", wl.length === 1 ? `href="#/w/${wl[0].id}"` : `href="#/" data-towl`)}${t([...ownedDex()].filter(n => n < 1e4).length, "Pokémon", `href="#/dex" data-dexgo="all"`)}</div>`;
}
function setsHTML(sfx) {
  const base = sets.filter(s => !s.kind), on = base.filter(underWay), full = base.filter(s => haveOf(s) >= s.count), open = on.filter(s => !full.includes(s)).sort((a, b) => haveOf(b) / b.count - haveOf(a) / a.count), few = base.filter(s => haveOf(s) && !on.includes(s) && !full.includes(s)).length;
  if (!on.length && !full.length) return `<section class="dsec"><div class="dhead"><h2>Sets en marcha</h2></div><p class="dcard muted small">Un set entra aquí cuando tienes 10 de sus cartas.</p></section>`;
  return `<section class="dsec"><div class="dhead"><h2>Sets en marcha</h2><p class="dsum"><b>${open.length}</b>${full.length ? ` · <b>${full.length}</b> <span>${full.length === 1 ? "completo" : "completos"}</span>` : ""}</p><button class="dmore" type="button" data-byprog aria-label="Ver todos por progreso">Ver todos ›</button></div>
    <div class="dcard">    ${open.slice(0, 5).map(s => { const h = haveOf(s); return `<a class="drow" href="#/s/${s.code}${sfx}"><span>${flag(s.lang)} ${esc(s.name)}</span><b>${Math.floor(h / s.count * 100)}%</b>${meter(h, s.count)}<small>${h}/${s.count}</small></a>` }).join("")}
    ${few ? `<p class="muted small dfew">${few === 1 ? "Tienes cartas sueltas de otro set." : `Tienes cartas sueltas de otros ${few} sets.`}</p>` : ""}</div></section>`;
}
// logros: cada uno es un Pokémon, en silueta hasta el primer nivel. Cada nivel suma una estrella y cambia el metal del borde
const EEVEES = [133, 134, 135, 136, 196, 197, 470, 471, 700], STARTERS = [1, 4, 7, 152, 155, 158, 252, 255, 258, 387, 390, 393, 495, 498, 501, 650, 653, 656, 722, 725, 728, 810, 813, 816, 906, 909, 912];
const TIERS = ["", "Bronce", "Plata", "Oro", "Platino", "Diamante"], EACH = [.5, 1, 2, 3, 5], span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// EACH: cartas distintas de cada Pokémon en cada nivel; .5 es una carta de la mitad de ellos
const FEW = {433:4,438:2,440:3,458:3,651:3,696:4,697:3,698:3,699:4,729:3,732:4,771:4,803:4,867:3,881:2,882:3,883:4,891:2,896:2,897:2,902:3,904:2,947:4,986:4,987:4,988:4,993:4,994:4,997:4,998:4}; // Pokémon con menos de cinco cartas en la app, sin contar idiomas: para ellos basta con tenerlas todas (recontar al añadir sets)
const REGIONS = [["kanto", 151, "Kanto", 1, 151], ["johto", 251, "Johto", 152, 251], ["hoenn", 384, "Hoenn", 252, 386], ["sinnoh", 483, "Sinnoh", 387, 493], ["teselia", 643, "Teselia", 494, 649], ["kalos", 716, "Kalos", 650, 721], ["alola", 791, "Alola", 722, 809], ["galar", 888, "Galar", 810, 905], ["paldea", 1007, "Paldea", 906, 1025]];
const AWG = [["col", "Colección", "Colección"], ["reg", "Regiones", "Regiones"], ["mon", "Pokémon", "Pokémon"], ["esp", "Cartas especiales", "Especiales"]];
const isRg = ks => c => ks.includes(c?.rg);
// qué cartas son de cada tipo especial, por el nombre, que en todos los idiomas lleva la misma marca. 메가자리 y メガヤンマ son Yanmega; 메가니움 y メガニウム, Meganium
const KIND = {
  mega: c => /^(M |Mega[ -]|메가(?!자리|니움)|メガ(?!ヤンマ|ニウム)|超级).*ex( |$)/i.test(c?.nm),
  ex: c => /(^|[^A-Za-z])ex( |$)/.test(c?.nm),
  v: c => /(V|VMAX|VSTAR|V-UNI[OÓ]N)( \[|$)/.test(c?.nm),
  tag: c => /[&＆].*GX$/.test(c?.nm),
  antes: c => /(EX|GX|BREAK|LV\.X)$/.test(c?.nm),
  forma: c => !!c?.dex?.length && ["alola", "galar", "hisui", "paldea"].some(k => FORM_RE[k].test(c.nm)),
};
const miles = n => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
// la misma carta en varios idiomas cuenta una vez, como en las fichas. Con un solo idioma no hay nada que juntar y no hace falta bajar todos los sets
const awReady = all => all || new Set(ownedRefs().map(langOf)).size > 1 ? loadAllSets().then(loadTwins) : Promise.resolve();
const awKey = r => twins ? twins(canon(r)) : r;
const awUniq = (l, skip) => { const seen = new Set(skip?.map(awKey)); return l.filter(r => { const k = awKey(r); return !seen.has(k) && seen.add(k) }) };
function awards() {
  const n = nCards(ownCounts()), refs = ownedRefs(), one = f => awUniq(refs.filter(r => f(cardOf(r)))), per = {}, seen = new Set(); // per: cartas distintas de cada Pokémon, sin repetidas ni idiomas
  for (const r of refs) for (const x of cardOf(r)?.dex || []) { const k = x + "/" + awKey(r); if (!seen.has(k)) { seen.add(k); per[x] = (per[x] || 0) + 1 } }
  const rg = ks => one(isRg(ks)).length, base = sets.filter(s => !s.kind), full = base.filter(s => haveOf(s) >= s.count).length, best = full ? null : base.filter(s => haveOf(s)).sort((a, b) => haveOf(b) / b.count - haveOf(a) / a.count)[0];
  const num = h => (i, l) => [h, l[i]], each = a => (i, l) => { const n = l[i] < 1 ? Math.ceil(a.length / 2) : a.length; return [Math.min(n, a.filter(x => (per[x] || 0) >= goal(x, Math.max(1, l[i]))).length), n] }, goal = (x, t) => Math.min(t, FEW[x] || t); // [llevas, hacen falta] para el nivel i + 1
  // qué enseña la página de cada logro: lo que falta para el siguiente nivel (o lo que valdría, si vale cualquiera) y lo que ya cuenta
  const dist = "Cuentan cartas distintas: no suman las repetidas ni la misma carta en otro idioma.", tap = "Toca un Pokémon para ver sus cartas.";
  const mons = (a, l) => lv => { const s = l ? l[Math.min(lv, l.length - 1)] : 1, t = Math.max(1, s), ok = x => (per[x] || 0) >= goal(x, t); return { kind: { t, per, goal }, any: !l || s < 1, need: a.filter(x => !ok(x)), got: a.filter(ok), note: l ? `${dist} ${tap}` : tap } };
  const cards = (f, all, old) => () => { // las que valdrían, de los sets en los que ya tienes cartas; primero, los más avanzados
    const from = base.filter(s => setData[s.code] && (old || inPlay(s)) && (all || haveOf(s))).sort((a, b) => haveOf(b) / b.count - haveOf(a) / a.count);
    const got = one(f); return { kind: "cards", any: true, need: awUniq(from.flatMap(s => missingOf(s)).filter(r => f(cardOf(r))), got), got, note: all ? dist : `${dist} Las que te sirven son de sets en los que ya tienes cartas.` } };
  const href = s => `#/s/${s.code}`, setRow = s => { const h = haveOf(s); return { href: href(s), name: `${flag(s.lang)} ${esc(s.name)}`, b: `${Math.floor(h / s.count * 100)}%`, m: [h, s.count], small: `${h}/${s.count}` } };
  const setsSee = () => ({ kind: "rows", any: "Más cerca de completar", need: base.filter(s => haveOf(s) && haveOf(s) < s.count).sort((a, b) => haveOf(b) / b.count - haveOf(a) / a.count).map(setRow), got: base.filter(s => haveOf(s) >= s.count).map(setRow), note: "Vale cualquier set, con todas sus cartas." });
  const byLang = {}; for (const r of refs) { const s = setOf(r); if (!s.kind) byLang[s.lang] = (byLang[s.lang] || 0) + 1 }
  const langs = Object.keys(LANGS), LANGL = [1, 10, 25, 50, 100];
  const langsSee = lv => { const t = LANGL[Math.min(lv, LANGL.length - 1)], has = x => byLang[x] || 0, row = x => ({ name: `${flag(x)} <span>${LANGS[x][1]}</span>`, b: miles(has(x)), m: [Math.min(has(x), t), t], small: has(x) >= t ? "" : `${miles(has(x))}/${miles(t)}` });
    return { kind: "rows", need: langs.filter(x => has(x) < t).map(row), got: langs.filter(x => has(x) >= t).map(row), note: "Cada idioma suma hasta el número del nivel." } };
  // «t» cartas de un tipo especial; con todo = true, su página enseña las de todos los sets, también los antiguos
  const kind = (id, art, nm, l, first, many, todo) => [id, [art], nm, l, num(one(KIND[id]).length), t => t < 2 ? first : many.replace("#", t), cards(KIND[id], todo, todo), "esp"];
  const EEVL = [.5, 1, 3, 6, 12];
  return [
    ["cartas", [10, 11, 12], "Cartas", [250, 1000, 2500, 5000, 10000], num(n), t => `Reúne ${miles(t)} cartas distintas.`, () => ({ kind: "cards", got: refs, note: "Cuentan como en Inicio: no suman las repetidas, pero sí la misma carta en otro idioma.", link: ["#/cartas", "Ver mis cartas"] })],
    ["sets", [493], "Sets", [1, 3, 10, 20, 35], (i, l) => !i && best ? [haveOf(best), best.count] : [full, l[i]], t => t < 2 ? "Completa un set entero." : `Completa ${t} sets.`, setsSee],
    ...REGIONS.map(([id, art, nm, a, b]) => [id, [art], nm, EACH, each(span(a, b)), t => t < 1 ? `Ten una carta de la mitad de los Pokémon de ${nm}.` : t < 2 ? `Ten una carta de cada Pokémon de ${nm}.` : `Ten ${t} cartas distintas de cada Pokémon de ${nm}.`, mons(span(a, b), EACH), "reg"]),
    ["dex", [479], "Pokédex", [150, 400, 700, 900, 1025], num(Object.keys(per).length), t => `Ten cartas de ${miles(t)} Pokémon distintos.`, mons(span(1, 1025)), "mon"],
    ["eevee", [133], "Familia Eevee", EEVL, each(EEVEES), t => t < 1 ? "Ten una carta de la mitad de la familia Eevee." : t < 2 ? "Ten una carta de Eevee y de sus ocho evoluciones." : `Ten ${t} cartas distintas de Eevee y de cada una de sus ocho evoluciones.`, mons(EEVEES, EEVL), "mon"],
    ["inicial", [4], "Los iniciales", EACH, each(STARTERS), t => t < 1 ? "Ten una carta de la mitad de los 27 Pokémon iniciales." : t < 2 ? "Ten una carta de los 27 Pokémon iniciales." : `Ten ${t} cartas distintas de cada uno de los 27 Pokémon iniciales.`, mons(STARTERS, EACH), "mon"],
    ["zard", [6], "Charizard", [1, 5, 15, 30, 60], num(per[6] || 0), t => t < 2 ? "Consigue tu primera carta de Charizard." : `Reúne ${t} cartas distintas de Charizard.`, cards(c => c?.dex?.includes(6), true), "mon"],
    ["arte", [235], "Galería de arte", [25, 100, 250, 500, 800], num(rg(["AR", "SAR"])), t => `Reúne ${t} ilustraciones raras (AR y SAR).`, cards(isRg(["AR", "SAR"])), "esp"],
    ["sar", [282], "Especiales SAR", [1, 10, 30, 75, 150], num(rg(["SAR"])), t => t < 2 ? "Consigue tu primera ilustración especial (SAR)." : `Reúne ${t} ilustraciones especiales (SAR).`, cards(isRg(["SAR"])), "esp"],
    ["oro", [1000], "Doradas", [1, 5, 15, 40, 100], num(rg(["UR", "MUR", "FUR"])), t => t < 2 ? "Consigue tu primera carta dorada." : `Reúne ${t} cartas doradas.`, cards(isRg(["UR", "MUR", "FUR"])), "esp"],
    ["shiny", [130], "Variocolor", [1, 10, 30, 75, 150], num(rg(["S", "SSR"])), t => t < 2 ? "Consigue tu primera carta variocolor." : `Reúne ${t} cartas variocolor.`, cards(isRg(["S", "SSR"]), true, true), "esp"],
    kind("ex", 1008, "Cartas ex", [10, 75, 200, 400, 750], "", "Reúne # cartas ex."),
    kind("mega", 10034, "Megas", [1, 15, 40, 80, 120], "Consigue tu primera carta de una Megaevolución.", "Reúne # cartas de Megaevoluciones."),
    kind("forma", 10114, "Formas regionales", [1, 15, 50, 120, 250], "Consigue tu primera carta de una forma regional.", "Reúne # cartas de formas de Alola, Galar, Hisui o Paldea."),
    kind("v", 892, "Familia V", [1, 25, 75, 200, 400], "Consigue tu primera carta V, VMAX o VSTAR.", "Reúne # cartas V, VMAX o VSTAR.", true),
    kind("tag", 25, "TAG TEAM", [1, 5, 15, 40, 80], "Consigue tu primera carta TAG TEAM.", "Reúne # cartas TAG TEAM.", true),
    kind("antes", 250, "De otra época", [1, 20, 75, 200, 400], "Consigue tu primera carta EX, GX, BREAK o LV.X.", "Reúne # cartas EX, GX, BREAK o LV.X.", true),
    ["idioma", [441], "Políglota", LANGL, (i, l) => [langs.reduce((s, x) => s + Math.min(byLang[x] || 0, l[i]), 0), l[i] * langs.length], t => t < 2 ? "Ten una carta en cada uno de los cinco idiomas." : `Ten ${t} cartas en cada uno de los cinco idiomas.`, langsSee],
    ["repe", [132], "Para cambiar", [25, 100, 300, 750, 1500], num(refs.reduce((t, r) => t + rawCount(r) - 1, 0)), t => `Junta ${miles(t)} repetidas.`, () => ({ kind: "cards", got: refs.filter(r => rawCount(r) > 1), note: "Cuentan todas las copias de más de cada carta.", link: ["#/repetidas", "Ver mis repetidas"] })],
  ].map(([id, art, nm, l, at, txt, see, g = "col"]) => {
    let lv = 0; while (lv < l.length) { const [h, t] = at(lv, l); if (h < t) break; lv++ }
    const max = lv === l.length, [h, t] = at(max ? lv - 1 : lv, l);
    return { id, g, mon: art[Math.min(Math.max(lv, 1), art.length) - 1], n: nm, l, lv, max, h: Math.min(h, t), t, d: txt(l[max ? lv - 1 : lv]), see: () => see(lv) };
  });
}
const stars = a => `<span class="lgst" role="img" aria-label="${esc(tr(`Nivel ${a.lv} de ${a.l.length}`))}">${"★".repeat(a.lv)}<u>${"★".repeat(a.l.length - a.lv)}</u></span>`;
const medal = a => `<i class="medal t${a.max ? a.lv : a.lv + 1}" style="--p:${a.h / a.t * 100}%"><img src="${THUMB(a.mon)}" alt="" loading="lazy"></i>`;
const AWV = 2; // sumar 1 al cambiar los objetivos: los niveles ya enseñados dejan de valer
// los que han subido de nivel desde la última vez. La primera vez, viniendo de los logros sin niveles o al estrenar un logro nuevo se apunta el nivel sin celebrarlo
function awardsUp(l) {
  if (!ownedRefs().length) return []; // aún sin cartas (o sin sincronizar): apuntar ceros haría celebrarlo todo después
  let all = LS.get("pa-logros", {}); if (all.v !== AWV) all = { v: AWV }; // otros objetivos: se vuelve a apuntar todo en silencio
  const was = all[owner], up = was && !Array.isArray(was) ? l.filter(a => a.id in was && a.lv > was[a.id]) : [];
  if (!was || Array.isArray(was) || up.length || l.some(a => !(a.id in was))) LS.set("pa-logros", { ...all, [owner]: Object.fromEntries(l.map(a => [a.id, Math.max(a.lv, was?.[a.id] || 0)])) });
  if (up.length) toast(up.length > 1 ? `🏆 ${tr(`${up.length} logros suben de nivel`)}` : `🏆 ${tr(up[0].n)}: ${tr(`Nivel ${up[0].lv} · ${TIERS[up[0].lv]}`)}`, false);
  return up;
}

/* ---------- logros: la lista (#/logros) y qué cuenta y qué falta en cada uno (#/logros/<id>) ---------- */
let awFor = "", awShown = {}, awT, awTab = "";
const awF = { s: "", g: "" }; // filtros de la lista: "" todos, "no" sin ninguna estrella, "ok" con alguna; y grupo
// en el orden de la página: las regiones, en el suyo; el resto, lo más avanzado primero
const awSorted = l => AWG.flatMap(([g]) => { const p = l.filter(a => a.g === g); return g === "reg" ? p : p.sort((a, b) => b.lv - a.lv || b.h / b.t - a.h / a.t) });
const awLeft = a => `${a.t - a.h === 1 ? "Falta 1" : `Faltan ${miles(a.t - a.h)}`} para ${TIERS[a.lv + 1]}`;
async function showAwards(id) {
  await useOwner(defOwner()); await fresh(owner); cur = null;
  const o = owner, at = location.hash, box = id ? "award" : "awards", key = o + ":" + id; show(box);
  setHead(id ? "Logros" : ownerName ? `Colección de ${ownerName}` : "", id ? "Logro" : "Logros", "Cargando cartas…");
  if (awFor !== key) { if (id || !awFor.startsWith(o)) $("#" + box).innerHTML = ""; awFor = key; awTab = ""; awShown = { need: 60, got: 60 } }
  await Promise.all([loadOwned(o), id && loadDex().catch(() => { }), awReady(!!id).catch(() => { })]);
  if (owner === o && location.hash === at && !$("#" + box).hidden) id ? renderAward(id) : renderAwards();
}
function renderAwards() {
  const l = awards(), up = awardsUp(l), total = l => `★ ${l.reduce((t, a) => t + a.lv, 0)}/${l.reduce((t, a) => t + a.l.length, 0)}`;
  $("#subtitle").textContent = total(l);
  const tile = a => `<a class="lg${a.lv ? " ok" : ""} t${a.lv}${up.includes(a) ? " new" : ""}" href="#/logros/${a.id}">${medal(a)}<b>${esc(a.n)}</b>${stars(a)}<small>${a.max ? "Máximo" : `${miles(a.h)}/${miles(a.t)}`}</small></a>`;
  const is = { "": () => true, no: a => !a.lv, ok: a => a.lv > 0 }, inG = a => !awF.g || a.g === awF.g, show = awSorted(l).filter(a => inG(a) && is[awF.s](a));
  const btn = (k, v, nm, n) => `<button type="button" data-aw${k}="${v}" aria-pressed="${awF[k] === v}"><span>${nm}</span>${n === undefined ? "" : ` <small>${n}</small>`}</button>`;
  $("#awards").innerHTML = `<div class="lgbar"><div class="seg" role="group" aria-label="Qué logros">${[["", "Todos"], ["no", "Me faltan"], ["ok", "Conseguidos"]].map(([v, nm]) => btn("s", v, nm, l.filter(a => inG(a) && is[v](a)).length)).join("")}</div>
    <div class="seg" role="group" aria-label="Grupo">${AWG.map(([g, , nm]) => btn("g", g, nm)).join("")}</div></div>
    ${AWG.map(([g, nm]) => { const p = show.filter(a => a.g === g); return p.length ? `<section class="dsec"><div class="dhead"><h2>${nm}</h2><span class="muted small">${total(l.filter(a => a.g === g))}</span></div><div class="dcard lgs">${p.map(tile).join("")}</div></section>` : "" }).join("") || `<p class="muted">${awF.s === "no" ? "Aquí ya tienes al menos una estrella en todos." : "Todavía no hay ninguno conseguido."}</p>`}`;
}
$("#awards").addEventListener("click", e => {
  const b = e.target.closest("[data-aws],[data-awg]"); if (!b) return; const k = "aws" in b.dataset ? "s" : "g", v = b.dataset["aw" + k];
  awF[k] = k === "g" && awF.g === v ? "" : v; renderAwards(); $(`#awards [data-aw${k}="${v}"]`)?.focus({ preventScroll: true });
});
function renderAward(id = location.hash.split("/")[2]) {
  const all = awSorted(awards()), at = all.findIndex(x => x.id === id), a = all[at]; if (!a) return location.replace("#/logros");
  const prev = all.at(at - 1), next = all[(at + 1) % all.length];
  const { need = [], got = [], kind, any, note, link } = a.see();
  setHead("Logros", a.n, a.max ? "¡Todas las estrellas!" : a.d);
  const mon = n => { const s = dex?.byN?.[n]; return s ? `<a class="mon-tile" href="#/dex/${n}" style="--tc:var(--type-${s.t[0]})"><span class="num">${pad(n)}</span><img src="${THUMB(n)}" alt="" loading="lazy" decoding="async"><b>${esc(s.es)}</b><small>${kind.t > 1 && (kind.per[n] || 0) < kind.goal(n, kind.t) ? `${kind.per[n] || 0}/${kind.goal(n, kind.t)}` : nCartas(kind.per[n] || 0)}</small></a>` : "" };
  const row = x => `<${x.href ? `a href="${x.href}"` : "div"} class="drow"><span>${x.name}</span><b>${x.b}</b>${x.m ? meter(...x.m) : ""}<small>${x.small || ""}</small></${x.href ? "a" : "div"}>`;
  // lo que falta y lo que ya cuenta, en dos pestañas: así no hay que recorrer una lista para llegar a la otra
  const tabs = [["need", any === true ? "Te sirven" : any || "Te faltan", a.max ? [] : need], ["got", "Ya cuentan", got]].filter(x => x[2].length), [k, title, l] = tabs.find(x => x[0] === awTab) || tabs[0] || ["", "", []], n = awShown[k], part = l.slice(0, n);
  const list = !k ? "" : `${tabs.length > 1 ? `<div class="seg awtabs" role="group" aria-label="Qué se ve">${tabs.map(x => `<button type="button" data-awtab="${x[0]}" aria-pressed="${x[0] === k}"><span>${x[1]}</span> <small>${miles(x[2].length)}</small></button>`).join("")}</div>` : `<div class="blockh"><h2>${title} (${miles(l.length)})</h2></div>`}
    ${kind === "rows" ? `<div class="dcard">${part.map(row).join("")}</div>` : kind === "cards" ? `<div class="grid flow">${part.map(withFrom).join("")}</div>` : `<div class="dexgrid">${part.map(mon).join("")}</div>`}${l.length > n ? `<button class="btn more" type="button" data-awmore="${k}">Ver más (${l.length - n})</button>` : ""}`;
  $("#award").innerHTML = `<nav class="awnav" aria-label="Otros logros"><a class="btn" href="#/logros/${prev.id}" data-awgo>‹ <span>${esc(prev.n)}</span></a><a class="btn" href="#/logros/${next.id}" data-awgo><span>${esc(next.n)}</span> ›</a></nav><div class="dcard lghead t${a.lv}"><div class="lg${a.lv ? " ok" : ""} t${a.lv}">${medal(a)}</div><div class="lginfo"><b>${a.lv ? `Nivel ${a.lv} · ${TIERS[a.lv]}` : "Aún sin estrellas"}</b>${stars(a)}
    ${a.max ? "" : `${meter(a.h, a.t)}<small><span>${miles(a.h)}/${miles(a.t)}</span> · <span>${awLeft(a)}</span></small>`}
    <span class="lgsteps">${a.l.map((t, i) => `<i class="t${i + 1}${i < a.lv ? " on" : ""}">${t < 1 ? "½" : (a.l[0] < 1 ? "×" : "") + miles(t)}</i>`).join("")}</span></div>
    <p class="muted small">${note}</p>${link ? `<a class="btn" href="${link[0]}">${link[1]}</a>` : ""}</div>${list}`;
  $$("#award [data-ref]").forEach(el => paintEl(el)); lazyImgs($("#award"));
}
$("#award").addEventListener("click", e => {
  const b = e.target.closest("[data-awmore],[data-awtab],[data-awgo]"); if (!b) return; const d = b.dataset;
  if (d.awmore) { awShown[d.awmore] += 240; return renderAward() }
  if (d.awtab) { awTab = d.awtab; renderAward(); return $(`#award [data-awtab="${awTab}"]`)?.focus({ preventScroll: true }) }
  if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); navDepth--; location.replace(b.getAttribute("href")); // «Volver» lleva a la lista, no logro a logro
});

// carta del día: la misma todo el día para cada colección; las especiales salen antes. Sin cartas, una del set más nuevo
function dayList(go) {
  const d = new Date().toDateString(), h = r => { let x = 2166136261; for (const c of d + r) x = Math.imul(x ^ c.charCodeAt(0), 16777619); x = Math.imul(x ^ x >>> 15, 2246822507); return (x ^ x >>> 13) >>> 0 };
  let l = ownedRefs().filter(r => cardOf(r)?.img); if (!l.length && go) l = (setData[go.code]?.cards || []).filter(c => c.img).map(c => go.code + ":" + c.id);
  return l.map(r => [r, h(r), rarVal(r) >= 3]).sort((a, b) => b[2] - a[2] || a[1] - b[1]).map(x => x[0]);
}
const dayFace = r => { const c = cardOf(r), code = r.split(":")[0], th = imgUrl(code, c), k = RVAL[c.rg] ?? 3; return `<span class="lbimg${k >= 2 ? " holo" : ""}${k >= 9 ? " rainbow" : ""}" data-shine="${esc(r)}"><img src="${esc(midUrl(th) || imgUrl(code, c, true))}" data-big="${esc(imgUrl(code, c, true))}" onerror="this.onerror=null;this.src=this.dataset.big" alt="" style="background-image:url('${esc(th)}')"><i class="glare"></i></span>` };
// el dorso de verdad: el japonés en las japonesas y el internacional en el resto (también coreanas y chinas). Scrydex lo sirve para las cartas que no tiene
const dayBack = r => `https://images.scrydex.com/pokemon/${langOf(r) === "JP" ? "m5_ja-9999" : "card-back"}/medium`;
const decoded = i => i?.decode ? i.decode().catch(() => { }) : Promise.resolve();
const dayCap = r => `<button type="button" class="daycap" data-day="${esc(r)}"><b>${esc(cardOf(r).nm)}</b><small>${flag(setOf(r)?.kind ? "" : langOf(r))} ${esc(setOf(r)?.name || "")} · ${esc(cardOf(r).no)}</small></button>`;
function dayHTML(go) {
  const key = owner + new Date().toDateString(), l = dayList(go); if (!l.length) return "";
  if (dayKey !== key || !l.includes(dayRef)) { dayKey = key; dayRef = l[0] }
  return `<section class="dsec dday"><div class="dhead"><h2>Carta del día</h2></div><div class="dcard"><button type="button" class="dayc" id="dayFlip" aria-label="Dar la vuelta y sacar otra carta"><span class="dayin"><span class="dfront">${dayFace(dayRef)}</span><span class="dback"><img src="${dayBack(dayRef)}" alt="" onerror="this.remove()"></span></span></button><div class="dayt"><div id="dayCap">${dayCap(dayRef)}</div><p class="muted small">${ownedRefs().length ? "Toca la carta para sacar otra." : "Aún no la tienes. Toca la carta para sacar otra."}</p></div></div></section>`;
}
// la siguiente se prepara antes de tocar: su miniatura, la imagen y el dorso, y las miniaturas de las que vienen detrás
let dayNext = null;
const loaded = u => { const i = new Image(); i.src = u; return decoded(i) };
function prepDay(go) {
  const l = dayList(go), at = l.indexOf(dayRef), nth = k => l[(at + k) % l.length], ref = nth(1); if (!ref || ref === dayRef) return dayNext = null; if (dayNext?.ref === ref && !dayNext.used) return;
  const t = document.createElement("div"), small = r => loaded(imgUrl(r.split(":")[0], cardOf(r))); t.innerHTML = dayFace(ref); /* en un <template> las imágenes no se cargan */
  const el = t.firstElementChild; dayNext = { ref, el, ready: Promise.all([Promise.race([small(ref), decoded(el.querySelector("img"))]), loaded(dayBack(dayRef))]) }; loaded(dayBack(ref));
  for (let k = 2; k < Math.min(5, l.length); k++) small(nth(k));
}
async function flipDay(go) {
  const inn = $("#dayFlip .dayin"); if (flipping || !inn) return; prepDay(go); const n = dayNext; if (!n) return;
  flipping = true; n.used = true; const wait = ms => new Promise(r => setTimeout(r, ms)), back = inn.querySelector(".dback img"), HALF = 350;
  const swap = () => { dayRef = n.ref; inn.querySelector(".dfront").replaceChildren(n.el); $("#dayCap").innerHTML = dayCap(n.ref); dayGlow() };
  try {
    // si hay que esperar a la red, se espera de cara. Una vez que gira no se para nunca: si falta la imagen buena, se ve la miniatura mientras llega
    await Promise.race([n.ready, wait(1500)]);
    if (matchMedia("(prefers-reduced-motion:reduce)").matches || !inn.animate) swap();
    else {
      inn.classList.add("turn");
      const an = inn.animate([{ transform: "rotateY(0deg)", easing: "cubic-bezier(.45,.05,.8,.7)" }, { transform: "rotateY(180deg)", easing: "cubic-bezier(.2,.3,.45,1)" }, { transform: "rotateY(360deg)" }], { duration: HALF * 2 });
      await wait(HALF); swap(); await Promise.race([an.finished.catch(() => { }), wait(HALF * 2)]); an.cancel();
    }
  } finally { inn.classList.remove("turn"); flipping = false } // parada, el dorso está oculto: no puede quedarse a la vista
  if (back && back.src !== dayBack(dayRef)) back.src = dayBack(dayRef);
  if (dashP) dashP.html.day = dayHTML(go); prepDay(go);
}
function lastHTML(rows, sfx) {
  const refs = rows.map(x => x.ref).filter(cardOf);
  return `<section class="dsec dlast"><div class="dhead"><h2>Últimas añadidas</h2>${refs.length ? `<a class="dmore" href="#/nuevas${sfx}">Ver más ›</a>` : ""}</div>
    ${refs.length ? `<div class="dcard dthumbs">${refs.slice(0, 12).map(r => thumbBtn(r, "recent")).join("")}</div>` : `<p class="dcard muted small">Todavía no has marcado ninguna carta.</p>`}</section>`;
}
const dayGlow = () => { const f = $("#dayFlip .dfront .lbimg"); if (f) shine(f, foilOf(f.dataset.shine)) };
let dashGo = [], dashP = null; // dashP: lo pintado en Inicio, pieza a pieza
// solo se cambia la pieza que es distinta, y aprovechando sus imágenes ya cargadas: repintarlo todo se veía como un parpadeo
function paintDash(sfx) {
  const rows = dashRows[owner] || [], go = dashGo.find(s => s.code === goSet) || dashGo[0], b = $("#dash");
  const html = { stats: tilesHTML(sfx), go: goHTML(dashGo, sfx), sets: setsHTML(sfx), day: dayHTML(go), last: lastHTML(rows, sfx) }, ks = Object.keys(html);
  if (!dashP || dashP.root !== b.firstElementChild || ks.some(k => !html[k] !== !dashP.html[k])) {
    b.innerHTML = `<div class="dcol">${html.stats}${html.go}${html.sets}</div><div class="dcol dside">${html.day}${html.last}</div>`;
    const kids = $$("#dash>.dcol>*"), el = {}; ks.filter(k => html[k]).forEach((k, i) => el[k] = kids[i]); dashP = { root: b.firstElementChild, html, el };
  } else for (const k of ks) {
    if (html[k] === dashP.html[k] || (k === "day" && flipping)) continue;
    const old = dashP.el[k], t = document.createElement("template"); t.innerHTML = html[k]; const el = t.content.firstElementChild, had = old.contains(document.activeElement) && document.activeElement.dataset.go;
    const imgs = new Map([...old.querySelectorAll("img")].map(i => [i.getAttribute("src"), i])); el.querySelectorAll("img").forEach(i => { const u = i.getAttribute("src"), was = imgs.get(u); if (was && was.className === i.className) { i.replaceWith(was); imgs.delete(u) } });
    old.replaceWith(el); dashP.el[k] = el; dashP.html[k] = html[k]; if (had) el.querySelector(`[data-go="${had}"]`)?.focus({ preventScroll: true });
  }
  if (!flipping) prepDay(go);
  clearTimeout(goT); goT = setTimeout(() => dashGo.forEach(s => missingOf(s).slice(0, 8).forEach(r => { const u = imgUrl(s.code, cardOf(r)); if (u) new Image().src = u })), 900); // las de los otros sets, para que cambiar sea inmediato
  // los logros viven en su página: aquí solo se avisa al subir de nivel, con la página ya pintada
  const o = owner; clearTimeout(awT); awT = setTimeout(() => awReady().then(() => { if (owner === o && !$("#home").hidden) awardsUp(awards()) }).catch(() => { }), 600);
  dayGlow();
}
let goT;
async function renderDash(sfx) {
  const o = owner, run = ++dashRun, b = $("#dash"); homeOld = false;
  if (b.dataset.o !== o) { b.dataset.o = o; goSet = ""; b.innerHTML = `<div class="dcol"><div class="stats dwait" style="height:58px"></div><div class="dsec dcard dwait dgo" style="height:110px"></div><div class="dsec dcard dwait" style="height:240px"></div></div><div class="dcol"><div class="dsec dcard dwait dlast" style="height:120px"></div></div>` }
  const [rows] = await Promise.all([recentMarks(o).catch(() => dashRows[o] || []), loadOwned(o), loadDex().catch(() => { })]);
  if (run !== dashRun || owner !== o) return;
  dashGo = goSets(rows); await Promise.all(dashGo.map(s => loadSet(s.code))).catch(() => { });
  while (flipping) await new Promise(r => setTimeout(r, 200)); // no se repinta a media vuelta
  if (run === dashRun && owner === o && !$("#home").hidden) paintDash(sfx);
}
$("#dash").addEventListener("click", e => {
  const b = e.target.closest("button,a"); if (!b) return; const d = b.dataset, list = k => $$(`#dash [data-${k}]`).map(x => x.dataset[k]), sfx = owner === myId() ? "" : "@" + owner;
  if (d.recent) return lbOpen(d.recent, list("recent"));
  if (d.miss) return lbOpen(d.miss, missingOf(setOf(d.miss)));
  if (d.day) return lbOpen(d.day, [d.day]);
  if (d.go) { goSet = d.go; return paintDash(sfx) }
  if (b.id === "dayFlip") return flipDay(dashGo.find(s => s.code === goSet) || dashGo[0]);
  if (d.missall) { missFor = { h: d.missall, f: view.f }; view.f = "miss" } // solo para esta visita: al salir vuelve el filtro que tenías
  if (d.dexgo) { dexCat = d.dexgo; dexTheme = ""; $("#dexQ").value = dexType = ""; $("#dexMine").checked = d.dexgo === "all" && b.classList.contains("stat") }
  if ("towl" in d) { e.preventDefault(); $("#hWl").scrollIntoView({ behavior: "smooth", block: "start" }); return }
  if ("byprog" in d) { LS.set("pa-setsview", { ...LS.get("pa-setsview", {}), lang: "", serie: "", sort: "prog:desc" }); $("#fQ").value = ""; linkNav = true; location.hash = "#/sets"; return }
});
{ // el brillo de la carta del día sigue al dedo o al ratón, como en la vista grande
  const on = (e, live) => { const f = $("#dayFlip .lbimg"); if (!f || flipping) return; const r = $("#dayFlip").getBoundingClientRect(), x = live ? (e.clientX - r.left) / r.width : .5, y = live ? (e.clientY - r.top) / r.height : .5; f.classList.toggle("live", live); f.style.cssText = `--mx:${x * 100}%;--my:${y * 100}%;--rx:${(.5 - y) * 14}deg;--ry:${(x - .5) * 18}deg` };
  $("#dash").addEventListener("pointermove", e => on(e, !!e.target.closest("#dayFlip")));
  $("#dash").addEventListener("pointerleave", e => on(e, false));
}

/* ---------- mis cartas: todas, repetidas y las últimas ---------- */
const MINE = { cartas: ["Mis cartas", "Todas"], repetidas: ["Repetidas", "Repetidas"], nuevas: ["Últimas añadidas", "Últimas"] };
let mineK = "cartas";
async function showMine(k, who) {
  const keep = mineKeep;
  await useOwner(who || defOwner()); await fresh(owner); cur = null; mineK = k; show("mine"); cardsWait("mine", owner, keep);
  setHead(ownerName ? `Colección de ${ownerName}` : "Tu colección", k === "cartas" && ownerName ? "Sus cartas" : MINE[k][0], "Cargando cartas…");
  const o = owner, at = location.hash; await Promise.all([loadOwned(o), loadDex().catch(() => { }) /* «pikachu» encuentra también las coreanas y japonesas */, k === "nuevas" ? recentMarks(o).catch(() => { }) : 0]);
  if (owner === o && location.hash === at && !$("#mine").hidden) renderMine();
}
const mineRefs = () => (mineK === "nuevas" ? (dashRows[owner] || []).filter(x => rawCount(x.ref)).map(x => x.ref) : ownedRefs().filter(r => mineK === "cartas" || rawCount(r) > 1)).filter(cardOf);
const renderMine = () => renderCards("mine");
function mineHead(l, all) { // título, pestañas y «Copiar lista»; l: las que pasan los filtros
  const who = location.hash.split("@")[1], extra = l.reduce((t, r) => t + rawCount(r) - 1, 0);
  $("#mineTabs").innerHTML = Object.entries(MINE).map(([k, v]) => `<button type="button" data-mine="#/${k}${who ? "@" + who : ""}" aria-pressed="${k === mineK}">${v[1]}</button>`).join("");
  $("#subtitle").textContent = mineK === "repetidas" ? (extra === l.length ? "" : `${extra} ${extra === 1 ? "copia" : "copias"} de `) + nCartas(l.length) : nCartas(l.length);
  $("#headact").innerHTML = mineK === "repetidas" && l.length ? `<button class="btn" id="mineCopy">Copiar lista</button>` : "";
  $("#mineCopy")?.addEventListener("click", async () => {
    const txt = `${tr("Repetidas")} (${extra}):\n` + l.map(r => { const c = cardOf(r), s = setOf(r), n = rawCount(r) - 1; return `${c.nm} ${c.no} · ${s.name}${s.kind ? "" : ` (${s.lang})`}${n > 1 ? " ×" + n : ""}` }).join("\n");
    try { await navigator.clipboard.writeText(txt); toast("Lista copiada", false) } catch { prompt(tr("Copia la lista:"), txt) }
  });
  if (all.length) return; const none = $("#mine .cnone"); none.textContent = mineK === "repetidas" ? "No hay repetidas." : "Todavía no hay cartas.";
  if (canEdit) none.insertAdjacentHTML("beforeend", mineK === "repetidas" ? `<p class="small">Para apuntarlas, abre un set y elige «Apuntar repetidas» en el menú ⋮.</p><p><a class="btn" href="#/sets">Ver los sets</a></p>` : `<p class="small">Abre un set y toca las que tienes, o escanéalas.</p><p><a class="btn main" href="#/sets">Ver los sets</a> <a class="btn" href="escaner/">Escanear cartas</a></p>`);
}
$("#mineTabs").addEventListener("click", e => { const b = e.target.closest("[data-mine]"); if (b) { navDepth--; location.replace(b.dataset.mine) } });
$("#newAlbum").onclick = () => openAlbumDlg();
$("#newAlbumSide").onclick = () => openAlbumDlg();

/* ---------- ajustes ---------- */
// una fila por cosa, con lo que hay puesto a la derecha. Lo que se cambia con un toque va en la fila; lo demás abre su apartado: #/compartir/copia, /cuenta…
// En pantallas anchas la lista y el apartado se ven a la vez; en las demás, el apartado es otra pantalla, con «Volver»
const setWide = matchMedia("(min-width:1100px)"), setWait = new Set(); // setWait: filas que aún se están preguntando al servidor
let setY = 0, setKey = "";
function setPane() {
  if ($("#share").hidden) return;
  const want = location.hash.split("/")[2] || "", wide = setWide.matches, key = a => a.hash.split("/")[2], y = scrollY;
  const rows = $$('#setnav a[href^="#/compartir/"]').filter(a => !a.hidden && !a.closest(".setgrp").hidden), row = rows.find(a => key(a) === want), wait = !row && setWait.has(want);
  const on = row ? want : wide && !wait ? key(rows[0]) : "", sub = !!row || wait, was = $("#share").classList.contains("sub"), alone = sub && !wide;
  $("#share").classList.toggle("sub", sub);
  $$("#setpanes>.setpane").forEach(p => { p.hidden = p.id !== "p-" + on });
  rows.forEach(a => wide && key(a) === on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  $("#back").hidden = $("#mback").hidden = !alone;
  setHead("", alone ? $(`#p-${want} h2`).textContent : "Ajustes", sb || CLOUD || alone ? "" : "Modo local: tus cartas se guardan solo en este navegador.");
  if (alone && !was) setY = y;
  if (!wide && was && !sub) { const a = rows.find(a => key(a) === setKey); requestAnimationFrame(() => { scrollTo(0, setY); a?.focus({ preventScroll: true }) }) } // al volver, la lista sigue donde estaba
  if (on !== setKey) { $("#bkMsg").textContent = $("#fbSay").textContent = ""; setKey = on }
  if (on === "cuenta") accGoogle($("#gBtn")); // el botón de Google mide su hueco: tiene que estar a la vista
}
setWide.addEventListener("change", setPane);
// con la lista al lado, pasar de un apartado a otro no llena el historial ni sube la página
$("#share").addEventListener("click", e => {
  const a = e.target.closest('a[href^="#/compartir/"]'); if (!a || !setWide.matches || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); if (a.hash !== location.hash) { navDepth--; location.replace(a.hash) }
});
async function showShare() {
  if (!$("#share").hidden) return setPane();
  await useOwner(myId()); cur = null; show("share");
  const on = !!(sb && user), own = on && !CLOUD; accPaint();
  $("#accCard").hidden = !CLOUD && !on; $("#who").hidden = !!CLOUD; $$("#setnav .own").forEach(a => { a.hidden = !own });
  renderServer(); renderBackup(); renderInstall();
  if (newVer) $("#verCheck").textContent = `Actualizar a la versión ${newVer}`;
  $("#bkImport").hidden = !!sb && !CLOUD;
  $("#statCard").hidden = !STATS; $("#noCount").checked = LS.get("pa-nocount", false) === true;
  $("#outCard").hidden = !on; if (on) $("#passUser").value = user.email;
  setY = 0; setKey = ""; $("#share").classList.remove("sub"); if (on) setWait.add("visible").add("sigues"); if (API) setWait.add("aviso");
  setPane();
  paintPubCard().catch(() => { }).then(() => { setWait.delete("visible"); setWait.delete("sigues"); setPane() });
  fbReady().then(() => { setWait.delete("aviso"); setPane() });
  if (!own) return;
  renderShares();
  const { data: me } = await sb.from("profiles").select("name").eq("id", user.id).maybeSingle();
  $("#myName").value = $("#nameVal").textContent = me?.name || "";
}
/* avisar de un fallo (supabase/10_avisos.sql): solo se envía, no se puede leer desde la app. La fila sale si el servidor lo tiene */
const fbSend = body => fetch(`${API.url}/rest/v1/rpc/send_feedback`, { method: "POST", headers: { apikey: API.key, "Content-Type": "application/json" }, body: JSON.stringify(body) });
let fbOn = false;
async function fbReady() {
  if (!fbOn && API) fbOn = await fbSend({ msg: "" }).then(r => r.ok, () => false);
  $("#fbCard").hidden = !fbOn; return fbOn;
}
$("#fbForm").onsubmit = async e => {
  e.preventDefault(); const b = $("#fbForm button"), say = t => { $("#fbSay").textContent = t }; if (b.disabled) return;
  if ($("#fbMsg").value.trim().length < 3) return say("Escribe algo más, por favor.");
  b.disabled = true; say("Enviando…");
  const r = await fbSend({ msg: $("#fbMsg").value, contact: $("#fbWho").value, version: APP_VERSION, browser: navigator.userAgent }).catch(() => null);
  b.disabled = false;
  if (r?.ok) { $("#fbForm").reset(); say("Enviado. ¡Gracias!") }
  else say(r?.status === 429 ? "Hoy ya han llegado muchos avisos. Prueba mañana." : "No se pudo enviar. Comprueba la conexión y prueba otra vez.");
};
function renderServer() {
  const on = !!(sb && SERVER), host = on ? new URL(SERVER.url).host : ""; $("#srvCard").hidden = !!(CLOUD && user);
  $("#srvLocal").hidden = on; $("#srvOn").hidden = !on; $("#srvVal").textContent = on ? "Conectado" : "Sin conectar";
  if (on) $("#srvHost").textContent = host;
  $("#srvOff").hidden = !on || !!SERVER.fixed;
}
// también vale pegar el enlace de «Copiar enlace para otro dispositivo»: una app recién instalada no tiene barra de direcciones donde abrirlo
$("#srvUrl").addEventListener("input", e => { if (takeTryLink(e.target.value.trim())) { e.target.value = ""; location.hash = "#/compartir/cuenta"; return location.reload() } const m = e.target.value.trim().match(/#\/?conectar\?(.*)$/), p = m && new URLSearchParams(m[1]); if (p && validServer(p.get("u"), p.get("k"))) { e.target.value = p.get("u"); $("#srvKey").value = p.get("k") } });
$("#srvUrl").addEventListener("change", () => { if ($("#srvUrl").value && !$("#srvKey").value) $("#srvKey").hidden = false }); // la clave solo se pide si no venía en un enlace
$("#srvForm").addEventListener("submit", e => {
  e.preventDefault();
  const url = $("#srvUrl").value.trim().replace(/\/$/, ""), key = $("#srvKey").value.trim();
  if (/^sb_secret_|service_role/.test(key)) return toast("Esa es la clave secreta: no la pongas nunca en la app. Usa la publicable (sb_publishable_…).", false);
  if (!validServer(url, key)) return $("#srvKey").hidden = false, toast("Revisa la URL (https://…supabase.co) y la clave publicable (sb_publishable_…)", false);
  LS.set("pa-server", { url, key }); location.hash = "#/"; location.reload();
});
$("#srvCopy").onclick = async () => { try { await navigator.clipboard.writeText(connectLink()); toast("Enlace copiado. Ábrelo en el otro móvil o navegador y entra con tu cuenta.", false) } catch { prompt(tr("Copia este enlace:"), connectLink()) } };
$("#srvOff").onclick = () => disconnect();
$("#noCount").onchange = e => { LS.set("pa-nocount", e.target.checked); toast(e.target.checked ? "Este navegador ya no cuenta en las estadísticas" : "Este navegador vuelve a contar desde la próxima vez que abras la app", false) };
async function renderShares() {
  const { data } = await selectAll(() => sb.from("shares").select("viewer_email,can_edit").eq("owner_id", user.id).order("created_at").order("viewer_email"));
  $("#shareVal").textContent = data?.length ? data.length + (data.length === 1 ? " persona" : " personas") : "";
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
$("#passForm").addEventListener("submit", async e => {
  e.preventDefault();
  const { error } = await sb.auth.updateUser({ password: $("#newPass").value });
  toast(error ? "No se pudo guardar: " + error.message : "Contraseña guardada. Ya puedes entrar con ella en cualquier sitio.", false);
  if (!error) $("#newPass").value = "";
});
$("#nameForm").addEventListener("submit", async e => {
  e.preventDefault();
  const { error } = await sb.from("profiles").update({ name: $("#myName").value.trim() || null }).eq("id", user.id);
  toast(error ? "No se pudo guardar" : "Nombre guardado", false); if (!error) $("#nameVal").textContent = $("#myName").value.trim();
});

/* ---------- colección visible con un enlace, y seguir la de otros ----------
   #/@nombre es la página que ve cualquiera, con o sin cuenta (supabase/09_visible.sql). Las cartas llegan de una vez y solo están en memoria:
   el dueño es «v:nombre», así que las páginas que admiten @dueño (sets, «Mis cartas») sirven tal cual, sin poder tocar nada.
   Quien se sigue entra en sharedOwners con su id de verdad y sale en el selector del menú, como lo compartido por correo */
const isVisit = o => typeof o === "string" && o.startsWith("v:");
const visits = {}; // nombre → { name, slug, mine, following, at }
const onPub = () => /^#\/@./.test(location.hash), visitIn = () => /@v:([a-z0-9-]+)$/.exec(location.hash)?.[1];
const API = CLOUD || SERVER;
// en la web publicada, el enlace corto: _redirects (y, si fallara, 404.html) lleva /@nombre a #/@nombre
const SHORT = /(^|\.)holoalbum\.(carlosvj\.com|pages\.dev)$/.test(location.hostname);
const pubLink = slug => SHORT ? `${location.origin}/@${slug}` : `${location.origin}${location.pathname}#/@${slug}`, pubShow = slug => pubLink(slug).replace(/^https?:\/\//, "");
const slugOf = n => n.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24).replace(/-+$/, "");
async function loadVisit(slug, force) { // → la visita; null si no existe o ya no se enseña; undefined si no se ha podido preguntar
  const o = "v:" + slug, was = visits[slug]; if (was && !force && Date.now() - was.at < 60e3) return was;
  let d;
  try {
    if (!API) return undefined;
    if (sb) { const { data, error } = await sb.rpc("showcase", { who: slug }); if (error) throw error; d = data }
    else { const r = await fetch(`${API.url}/rest/v1/rpc/showcase`, { method: "POST", headers: { apikey: API.key, "Content-Type": "application/json" }, body: JSON.stringify({ who: slug }) }); if (!r.ok) throw new Error(r.status); d = JSON.parse(await r.text() || "null") }
  } catch { return was }
  if (!d) { delete visits[slug]; delete counts[o]; delete dashRows[o]; return null }
  counts[o] = d.cards || {}; foldAliases(o, false);
  dashRows[o] = (d.last || []).map(r => ({ ref: canon(r), at: 0 })).filter(x => { const c = x.ref.split(":")[0]; return setBy(c) && !isMarks(c) && rawCount(x.ref, o) > 0 });
  return visits[slug] = { name: d.name, slug: d.slug, mine: d.mine, following: d.following, at: Date.now() };
}
// cinco de sus cartas más raras, sin repetir Pokémon, para el abanico de arriba
function pubBest(refs) {
  const seen = new Set(), pos = new Map((dashRows[owner] || []).map((x, i) => [x.ref, i])), out = [];
  for (const r of refs.filter(r => imgUrl(r.split(":")[0], cardOf(r))).sort((a, b) => !!cardOf(b).dex?.length - !!cardOf(a).dex?.length || rarVal(b) - rarVal(a) || (pos.get(a) ?? 1e3) - (pos.get(b) ?? 1e3))) {
    const c = cardOf(r), k = c.dex?.[0] || c.nm; if (seen.has(k)) continue; seen.add(k); out.push(r); if (out.length === 5) break;
  }
  return out;
}
async function showPub() {
  let slug = ""; try { slug = decodeURIComponent(location.hash.slice(3)).toLowerCase() } catch { }
  const at = location.hash, b = $("#pub"), here = () => location.hash === at && !b.hidden, o = "v:" + slug;
  cur = null; show("pub"); setHead("", "Colección", "");
  if (b.dataset.o !== o || !visits[slug]) b.innerHTML = `<div class="pubhero"><div class="pubfan" aria-hidden="true">${`<i class="pubph"></i>`.repeat(5)}</div><div class="pubwho"><h1 id="pubT">Cargando…</h1></div></div>`; watchTitle();
  b.dataset.o = o;
  const v = /^[a-z0-9-]{2,24}$/.test(slug) ? await loadVisit(slug) : null; if (!here()) return;
  if (!v) {
    b.innerHTML = `<div class="pubhero none"><div class="pubfan" aria-hidden="true">${`<i class="pubph"></i>`.repeat(5)}</div><div class="pubwho"><h1 id="pubT">${v === null ? "Esta colección no está visible" : "No se pudo cargar"}</h1><p>${v === null ? "Puede que su dueño la haya ocultado o que el enlace esté mal escrito." : "Comprueba la conexión y recarga la página."}</p><div class="pubact"><a class="btn main" href="#/">Ir al inicio</a></div></div></div>`;
    return watchTitle();
  }
  await useOwner(o); await Promise.all([loadOwned(o), loadDex().catch(() => { })]); if (!here()) return;
  renderPub(v);
}
function renderPub(v) {
  const sfx = "@" + owner, refs = ownedRefs().filter(cardOf), best = pubBest(refs), fan = [3, 1, 0, 2, 4].map(i => best[i]).filter(Boolean), rows = (dashRows[owner] || []).map(x => x.ref).filter(cardOf);
  const rep = refs.reduce((t, r) => t + rawCount(r) - 1, 0), inSets = sets.filter(s => !s.kind && haveOf(s)), list = inSets.sort((a, b) => haveOf(b) / b.count - haveOf(a) / a.count || haveOf(b) - haveOf(a)), mons = [...ownedDex()].filter(n => n < 1e4).length;
  const stat = (n, l, k) => `<${k && n ? `a href="#/${k}${sfx}"` : "div"} class="stat"><b>${miles(n)}</b><span>${l}</span></${k && n ? "a" : "div"}>`, nC = nCards(ownCounts());
  const thumb = r => { const u = imgUrl(r.split(":")[0], cardOf(r)), t = esc(cardTitle(r)); return `<button type="button" data-pub="${esc(r)}" title="${t}" aria-label="${t}"><img src="${esc(midUrl(u) || u)}" alt="" data-low="${esc(u)}"></button>` };
  const isMine = v.mine, canFollow = !isMine && (CLOUD || user), fresh = !isMine && !nMarks(counts[myId()]);
  document.title = `${tr(`La colección de ${v.name}`)} · HoloAlbum`; $("#mtitle").textContent = v.name;
  $("#pub").innerHTML = `<div class="pubhero${refs.length ? "" : " none"}">${!refs.length ? `<div class="pubfan" aria-hidden="true">${`<i class="pubph"></i>`.repeat(5)}</div>` : fan.length ? `<div class="pubfan" style="--n:${fan.length}">${fan.map((r, i) => thumb(r).replace("<button", `<button style="--i:${i - (fan.length - 1) / 2}"`)).join("")}</div>` : ""}
    <div class="pubwho"><h1 id="pubT">La colección de ${esc(v.name)}</h1>${isMine ? `<p>Así la ve quien abre tu enlace.</p>` : ""}${refs.length ? "" : `<p>${isMine ? "Las cartas que marques saldrán aquí." : "Todavía no ha marcado ninguna carta."}</p>`}
    <div class="pubact">${isMine ? `<a class="btn" href="#/compartir/visible">Ajustes</a>` : canFollow ? `<button class="btn${v.following ? "" : " main"}" type="button" id="pubFollow" aria-pressed="${!!v.following}" data-notr>${UI === "en" ? (v.following ? "✓ Following" : "Follow") : v.following ? "✓ Siguiendo" : "Seguir"}</button>` : ""}<button class="btn${isMine ? " main" : ""}" type="button" id="pubShare">Compartir</button></div></div></div>
    ${refs.length ? `<div class="stats">${stat(nC, nC === 1 ? "carta" : "cartas", "cartas")}${stat(rep, rep === 1 ? "repetida" : "repetidas", "repetidas")}${stat(inSets.length, inSets.length === 1 ? "set" : "sets")}${stat(mons, "Pokémon")}</div>
    <div class="pubcols">${refs.length <= fan.length ? "" /* pocas cartas: ya salen todas en el abanico */ : `<section class="dsec dlast"><div class="dhead"><h2>Últimas añadidas</h2><a class="dmore" href="#/nuevas${sfx}">Ver más ›</a></div><div class="dcard dthumbs">${rows.slice(0, 12).map(r => thumbBtn(r, "recent")).join("")}</div></section>`}
    ${list.length ? `<section class="dsec"><div class="dhead"><h2>Sus sets</h2>${list.length > 6 ? `<button class="dmore" type="button" id="pubAll">Ver todos ›</button>` : ""}</div><div class="dcard" id="pubSets">${pubRows(list.slice(0, 6), sfx)}</div></section>` : ""}</div>` : ""}
    ${fresh ? `<div class="pubcta"><div><h2>¿Y la tuya?</h2><p>Marca las cartas que tienes y mira cuáles te faltan. Es gratis y no hace falta instalar nada.</p></div><a class="btn main" href="#/">Empezar mi colección</a></div>` : ""}`;
  $$("#pub .pubfan img").forEach(i => { i.onerror = () => { i.onerror = null; i.src = i.dataset.low } });
  $("#pubAll")?.addEventListener("click", e => { $("#pubSets").innerHTML = pubRows(list, sfx); e.target.remove() });
  watchTitle();
}
const pubRows = (l, sfx) => l.map(s => { const h = haveOf(s); return `<a class="drow" href="#/s/${s.code}${sfx}"><span>${flag(s.lang)} ${esc(s.name)}</span><b>${h * 100 < s.count ? "&lt;1" : Math.floor(h / s.count * 100)}%</b>${meter(h, s.count)}<small>${h}/${s.count}</small></a>` }).join("");
$("#pub").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; const v = visits[owner.slice(2)], d = b.dataset;
  if (d.pub) return lbOpen(d.pub, $$("#pub [data-pub]").map(x => x.dataset.pub));
  if (d.recent) return lbOpen(d.recent, $$("#pub [data-recent]").map(x => x.dataset.recent));
  if (b.id === "pubShare") return sharePub(v);
  if (b.id === "pubFollow") return v.following ? unfollow(v, b) : follow(v, b);
});
async function sharePub({ name, slug }) {
  const url = pubLink(slug), title = `La colección de ${name}`;
  if (touch.matches && navigator.share) try { return await navigator.share({ title: tr(title), url }) } catch (e) { if (e.name === "AbortError") return }
  try { await navigator.clipboard.writeText(url); toast("Enlace copiado", false) } catch { prompt(tr("Copia el enlace:"), url) }
}
async function follow(v, b) {
  if (!user) { // sin cuenta: se entra con Google y, al volver, se sigue solo (accBoot)
    $("#folName").textContent = v.name; sessionStorage.setItem("pa-follow", v.slug); accMsg(""); $("#folDlg").showModal(); return accGoogle($("#folDlg .gbtn"));
  }
  b.disabled = true; const { data, error } = await sb.rpc("follow", { who: v.slug }); b.disabled = false;
  if (error || !data) return toast(error?.code === "PT413" ? "Has llegado al máximo de personas que puedes seguir" : "No se pudo seguir. Prueba otra vez.", false);
  v.following = true; await loadShared(); saveCache(); if (owner === "v:" + v.slug) renderPub(v); renderNav(); toast(`Sigues a ${v.name}. Elige su colección en el menú.`, false);
}
async function unfollow(v, b) {
  const f = sharedOwners.find(x => x.follow === v.slug), id = v.id || f?.id; b.disabled = true;
  const { error } = id ? await sb.from("follows").delete().match({ follower: user.id, owner: id }) : { error: true }; b.disabled = false;
  if (error) return toast("No se pudo dejar de seguir. Prueba otra vez.", false);
  if (visits[v.slug]) visits[v.slug].following = false;
  await loadShared(); saveCache(); if (visits[v.slug] && owner === "v:" + v.slug && !$("#pub").hidden) renderPub(visits[v.slug]); renderNav(); toast(`Ya no sigues a ${v.name}`, false); return true;
}
$("#folDlg").addEventListener("close", () => { if (!accBusy) sessionStorage.removeItem("pa-follow") });

/* en Ajustes: hacer visible la mía, y a quién sigo. Si el servidor no tiene 09_visible.sql, no sale nada */
let pubMine = null;
async function paintPubCard() {
  const on = !!(sb && user); if (!on) { $("#pubCard").hidden = $("#folCard").hidden = true; return }
  const [{ data, error }, { data: n }] = await Promise.all([sb.from("showcases").select("name,slug,visible,blocked").eq("user_id", user.id).maybeSingle(), sb.rpc("followers")]);
  if (error || !user) return; pubMine = data; const vis = !!data?.visible && !data.blocked;
  $("#pubCard").hidden = false; $("#pubVal").textContent = vis ? "Visible" : ""; $("#pubOff").hidden = vis; $("#pubOn").hidden = !vis; $("#pubBlocked").hidden = !data?.blocked;
  $("#pubName").value = $("#pubName2").value = data?.name || ""; pubHint();
  if (vis) {
    $("#pubAv").textContent = data.name[0].toUpperCase(); $("#pubWho").textContent = data.name; $("#pubSee").href = "#/@" + data.slug; $("#pubLink").textContent = pubShow(data.slug); $("#pubCopy").textContent = touch.matches && navigator.share ? "Compartir" : "Copiar";
    $("#pubFols").textContent = n ? (n === 1 ? "Visible · te sigue 1 persona" : `Visible · te siguen ${n} personas`) : "Visible para quien tenga el enlace";
  }
  paintFollows();
}
function paintFollows() {
  const l = sharedOwners.filter(x => x.follow); $("#folCard").hidden = !l.length; $("#folVal").textContent = l.length || "";
  $("#folList").innerHTML = l.map(x => `<div class="setrow folrow"><i class="accav" aria-hidden="true" data-notr>${esc(x.name[0].toUpperCase())}</i><a href="#/@${esc(x.follow)}" data-notr>${esc(x.name)}</a><button class="linkbtn" type="button" data-unfollow="${esc(x.id)}">Dejar de seguir</button></div>`).join("");
}
$("#folList").addEventListener("click", async e => { const b = e.target.closest("[data-unfollow]"), x = b && sharedOwners.find(y => y.id === b.dataset.unfollow); if (x && await unfollow({ id: x.id, name: x.name, slug: x.follow }, b)) { paintFollows(); setPane() } });
const pubHint = () => { $$("#p-visible .askerr").forEach(e => { e.textContent = "" }); for (const [i, h] of [["#pubName", "#pubUrl"], ["#pubName2", "#pubUrl2"]]) { const s = slugOf($(i).value); $(h).hidden = s.length < 2; $(h).textContent = pubShow(s) } };
$("#pubName").oninput = $("#pubName2").oninput = pubHint;
async function savePub(input, btn) {
  const name = input.value.trim().replace(/\s+/g, " "), slug = slugOf(name), say = t => { $$("#p-visible .askerr").forEach(e => { e.textContent = t }) }; say("");
  if (slug.length < 2 || name.length < 2) return say("Pon al menos dos letras o números.");
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._'-]*$/u.test(name)) return say("Usa solo letras, números, espacios, puntos y guiones.");
  btn.disabled = true; const was = pubMine?.slug, { error } = await sb.from("showcases").upsert({ slug, name, visible: true }, { onConflict: "user_id" }); btn.disabled = false;
  if (error) return say(error.code === "23505" ? "Ese nombre ya está cogido. Prueba con otro." : error.code === "23514" ? "Ese nombre no se puede usar. Prueba con otro." : "No se pudo guardar. Comprueba la conexión.");
  delete visits[was]; delete visits[slug]; $$("#p-visible details").forEach(d => { d.open = false }); await paintPubCard(); toast(was && was !== slug && pubMine?.visible ? "Nombre cambiado. El enlace de antes ya no funciona." : "Tu colección ya se puede ver con el enlace", false);
}
$("#pubForm").onsubmit = e => { e.preventDefault(); savePub($("#pubName"), e.submitter || $("#pubForm button")) };
$("#pubForm2").onsubmit = e => { e.preventDefault(); savePub($("#pubName2"), e.submitter || $("#pubForm2 button")) };
$("#pubCopy").onclick = () => sharePub(pubMine);
// desde Inicio: a tu página si ya se ve, o a elegir nombre
async function goPub() {
  const { data, error } = await sb.from("showcases").select("slug,visible,blocked").eq("user_id", user.id).maybeSingle();
  if (error) return toast("No se pudo cargar. Comprueba la conexión.", false);
  location.hash = data?.visible && !data.blocked ? "#/@" + data.slug : "#/compartir/visible";
}
$("#pubHide").onclick = async () => {
  const { error } = await sb.from("showcases").update({ visible: false }).eq("user_id", user.id); if (error) return toast("No se pudo ocultar. Comprueba la conexión.", false);
  delete visits[pubMine.slug]; await paintPubCard(); toast("Tu colección ya no se ve. Si la vuelves a enseñar, el enlace será el mismo.", false);
};

/* ---------- cuentas opcionales de la web pública (CLOUD) ----------
   Solo existen si config.js las trae y este navegador no usa otro servidor. Sin sesión, `sb` y `user` siguen vacíos y la app va en
   modo local, igual que siempre: así ninguna página tiene que saber si hay cuentas. La librería de Supabase y la de Google solo se
   descargan al usarlas. pa-acc = { id, email } de quien ha entrado aquí · pa-merge = id de la cuenta a la que falta por subir lo de
   este navegador (si se corta a medias, se repite al volver a abrir; repetir no duplica) */
const accSay = m => sessionStorage.setItem("pa-say", m); // aviso para después de recargar
let accBusy = false, accGis = null, accDown = false;
async function accConnect() {
  if (sb) return;
  const { createClient } = await import(SBLIB);
  sb = createClient(CLOUD.url, CLOUD.key, { auth: { flowType: "pkce", storageKey: "pa-sb" }, global: { headers: { "X-Client-Info": "pokealbum/" + APP_VERSION } } });
  sb.auth.onAuthStateChange((e, s) => setTimeout(() => {
    if (accBusy) return;
    if (s?.user && s.user.id === user?.id) user = s.user;
    else if (e === "SIGNED_OUT" && user) { localStorage.removeItem("pa-acc"); accSay("Tu sesión ha caducado. Vuelve a entrar en «Ajustes»."); location.reload() }
  }));
}
// si en otra pestaña se entra o se sale, esta se recarga: con dos pestañas en cuentas distintas se pisarían lo guardado
if (CLOUD) addEventListener("storage", e => { if (e.key === "pa-acc" && !accBusy && (JSON.parse(e.newValue || "null")?.id || "") !== (user?.id || "")) location.reload() });
async function accBoot() {
  const say = sessionStorage.getItem("pa-say"); if (say) { sessionStorage.removeItem("pa-say"); setTimeout(() => toast(say, false), 600) }
  if (!CLOUD) return;
  let back = /[?&](code|error)=/.test(location.search), known = LS.get("pa-acc", null); if (!known && !back) return;
  accBusy = true;
  try {
    await accConnect();
    const { data, error } = await sb.auth.getSession(), u = data.session?.user;
    if (u) { const f = await accEnter(u); actLate(); if (f) { history.replaceState(null, "", location.pathname + "#/@" + f); back = false; const t = sessionStorage.getItem("pa-say"); sessionStorage.removeItem("pa-say"); setTimeout(() => toast(t, false), 600) } }
    else if (known && (error?.name === "AuthRetryableFetchError" || !navigator.onLine)) user = known; // sin conexión: se sigue con lo guardado aquí y se sube al volver
    else { sb = null; localStorage.removeItem("pa-acc"); setTimeout(() => toast(back ? "No se pudo entrar con Google. Prueba otra vez." : "Tu sesión ha caducado. Vuelve a entrar en «Ajustes».", false), 600) }
  } catch { sb = null; if (known) { user = known; accDown = locked = true; setTimeout(() => toast("No se pudo abrir tu cuenta: solo puedes mirar. Recarga la página con conexión.", false), 600) } }
  if (back) history.replaceState(null, "", location.pathname + "#/");
  accBusy = false;
}
async function accEnter(u) {
  const now = LS.get("pa-acc", null)?.id !== u.id; user = u;
  if (now || LS.get("pa-merge", "") === u.id) try { await accMerge() } catch { setTimeout(() => toast("Falta por subir algo de este navegador. Se reintentará al volver a abrir la app.", false), 900) }
  if (now) act("entra-google", true);
  LS.set("pa-acc", { id: u.id, email: u.email });
  const f = sessionStorage.getItem("pa-follow"); sessionStorage.removeItem("pa-follow"); // venía de pulsar «Seguir»
  if (f) { const { data } = await sb.rpc("follow", { who: f }); accSay(data ? "Ya estás dentro y le sigues. Elige su colección en el menú." : "Ya estás dentro. Tus cartas se guardan en tu cuenta."); return f }
}
const accHere = () => ({ counts: counts.local || {}, albums: localAlbums(), wls: wlOf("local"), asks: LS.get("pa-wishes", []) });
async function accPull() { const o = user.id; pulled[o] = 0; await pull(o); if (!pulled[o]) throw new Error("sin conexión") }
// lo de este navegador pasa a la cuenta. Si en los dos sitios hay cosas distintas, se pregunta
async function accMerge() {
  const d = accHere(), n = nCards(d.counts); if (!nMarks(d.counts) && !d.albums.length && !d.wls.length && !d.asks.length) { localStorage.removeItem("pa-merge"); return }
  await accPull();
  const mine = counts[user.id] || {}, news = Object.entries(d.counts).some(([c, m]) => Object.entries(m).some(([id, k]) => k > (mine[c]?.[id] || 0))) || d.albums.length || d.wls.length;
  if (LS.get("pa-merge", "") !== user.id && news && nMarks(mine) && !await accAsk(n, nCards(mine))) return; // lo de aquí se queda guardado y vuelve al cerrar sesión
  LS.set("pa-merge", user.id);
  const left = await accAdd(d);
  delete counts.local; saveCounts(); LS.set("pa-albums", left.albums); wlStore.local = left.wls; wlSave();
  localStorage.removeItem("pa-wishes"); localStorage.removeItem("pa-merge");
  if (left.albums.length || left.wls.length) setTimeout(() => toast("Algún álbum o wishlist no cabe en la cuenta y sigue solo en este navegador.", false), 900);
}
const accAsk = (here, there) => new Promise(ok => {
  $("#accHere").textContent = nCartas(here); $("#accThere").textContent = nCartas(there); const d = $("#accDlg");
  d.returnValue = ""; d.oncancel = e => e.preventDefault(); d.onclose = () => ok(d.returnValue !== "keep"); d.showModal();
});
// los ids de antes («l-…») no valen en el servidor, y uno repetido puede ser de otra cuenta: el nuevo sale siempre igual para que repetir no duplique
const accId = async id => { const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(user.id + ":" + id)))].slice(0, 16); h[6] = h[6] & 15 | 64; h[8] = h[8] & 63 | 128; return h.map(b => b.toString(16).padStart(2, "0")).join("").replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-") };
const isUuid = id => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
// suma cartas, álbumes, wishlists y sets pedidos a la cuenta: no borra nada y se queda la cantidad mayor. → lo que el servidor no admite
async function accAdd({ counts: c, albums = [], wls = [], asks = [] }) {
  const o = user.id, left = { albums: [], wls: [] }; await accPull();
  const up = {}; counts[o] ??= {};
  for (const [code, m] of Object.entries(c)) for (const [id, n] of Object.entries(m)) if (n > (counts[o][code]?.[id] || 0)) (up[code] ??= {})[id] = (counts[o][code] ??= {})[id] = Math.min(999, n);
  saveCounts(); await upsertAll(o, up); foldAliases(o);
  const send = async (table, list, row, keep) => {
    const { data, error } = await selectAll(() => sb.from(table).select("id").eq("user_id", o).order("id")); if (error) throw error;
    const have = new Set(data.map(r => r.id));
    for (const a of list) {
      const alt = await accId(a.id); if (have.has(a.id) || have.has(alt)) continue;
      let { error } = isUuid(a.id) ? await sb.from(table).insert({ id: a.id, ...row(a) }) : { error: { code: "23505" } };
      if (error?.code === "23505") ({ error } = await sb.from(table).insert({ id: alt, ...row(a) }));
      if (error && !error.code) throw error; // sin conexión: se repetirá entero
      if (error) keep.push(a);
    }
  };
  await send("albums", albums, a => ({ name: a.name, cols: a.cols, rows: a.rows, slots: trimSlots(a.slots) }), left.albums);
  await send("wishlists", wls, l => ({ name: l.name, items: l.items }), left.wls);
  if (asks.length) { const { error } = await sb.from("wishes").upsert(asks.map(id => ({ user_id: o, set_id: id })), { ignoreDuplicates: true }); if (error && !error.code) throw error }
  if (albums.length) await loadMyAlbums();
  await wlSync(o); return left;
}
// quita de este navegador lo de la cuenta. La librería no borra la sesión si no hay conexión, así que se quita a mano
async function accWipe() {
  const own = k => k !== "local"; accBusy = true; // también lo que se ha visto de otros
  try { await sb?.auth.signOut({ scope: "local" }) } catch { }
  for (const k of Object.keys(counts).filter(own)) delete counts[k]; for (const k of Object.keys(wlStore).filter(own)) delete wlStore[k]; for (const [id, p] of Object.entries(wlOps)) if (own(p.o)) delete wlOps[id];
  setDirty([...dirty].filter(k => !k.startsWith("local:")), false); saveCounts(); wlSave();
  const aw = LS.get("pa-logros", {}); for (const k of Object.keys(aw).filter(k => own(k) && k !== "v")) delete aw[k]; LS.set("pa-logros", aw); const vd = LS.get("pa-valordia", {}); for (const k of Object.keys(vd).filter(own)) delete vd[k]; LS.set("pa-valordia", vd);
  for (const k of ["pa-cache", "pa-viewing", "pa-acc", "pa-merge", "pa-sb", "pa-sb-code-verifier", "pa-sb-user", "pa-email"]) localStorage.removeItem(k);
}
async function accOut() {
  if (([...dirty].some(k => !k.startsWith("local:")) || Object.values(wlOps).length) && !confirm(tr("Hay cambios que aún no se han subido a tu cuenta. Si cierras sesión ahora, se pierden. ¿Cerrar igualmente?"))) return;
  await accWipe(); accSay("Sesión cerrada. Tus cartas siguen en tu cuenta."); location.hash = "#/"; location.reload();
}

/* entrar con Google. Lo normal es su botón, que da un comprobante (id_token) sin salir de la página; si no carga o no se abre, por redirección */
const accMsg = (t, bad) => { $$(".gmsg").forEach(e => { e.textContent = t; e.classList.toggle("bad", !!bad) }); if (bad) $$(".galt").forEach(e => { e.hidden = false }) };
async function accGoogle(box) { // el mismo botón sale en la bienvenida y en Ajustes
  if (!CLOUD || user || box.firstChild) return;
  if (INAPP && !installed()) { $("#accTry").hidden = true; return accMsg("Google no deja entrar desde el navegador de otra app. Abre HoloAlbum en Safari o Chrome.") }
  try {
    await (accGis ||= accLoad());
    if (!box.firstChild) google.accounts.id.renderButton(box, { theme: "outline", size: "large", text: "continue_with", shape: "pill", locale: UI, width: Math.min(400, box.clientWidth || 280) });
  } catch { accGis = null; accMsg("No se pudo cargar el botón de Google. Prueba el enlace de abajo.", true) }
}
async function accLoad() {
  await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.onload = ok; s.onerror = no; document.head.append(s) });
  const raw = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, "0")).join("");
  const nonce = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)))].map(b => b.toString(16).padStart(2, "0")).join("");
  google.accounts.id.initialize({ client_id: CLOUD.gid, nonce, callback: r => accToken(r.credential, raw) });
}
async function accToken(token, nonce) {
  accMsg("Entrando…"); accBusy = locked = true; const was = LS.get("pa-lockall", false); // mientras se suben las cartas no se marca nada: se perdería
  try {
    await accConnect(); const { data, error } = await sb.auth.signInWithIdToken({ provider: "google", token, nonce }); if (error) throw error;
    const f = await accEnter(data.user); if (!f) accSay("Ya estás dentro. Tus cartas se guardan en tu cuenta."); history.replaceState(null, "", "#/" + (f ? "@" + f : "")); location.reload();
  } catch (e) { accBusy = false; locked = was; user = sb = null; accMsg(e?.code === "signup_disabled" ? "Ahora mismo no se pueden crear cuentas nuevas. Tus cartas siguen guardadas aquí." : "No se pudo entrar con Google. Prueba otra vez.", true) }
}
$("#asGuest").onclick = () => { LS.set("pa-guest", true); act("invitado"); route(); scrollTo(0, 0) };
for (const b of $$(".galt")) b.onclick = async () => {
  accMsg("Abriendo Google…"); accBusy = true;
  try { await accConnect(); const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } }); if (error) throw error }
  catch { accBusy = false; sb = null; accMsg("No se pudo abrir Google. Comprueba la conexión.", true) }
};
// en pruebas la política aún no está publicada: se dice, en vez de llevar a una página que no existe
if (TRY) document.addEventListener("click", e => { if (e.target.closest?.('a[href="privacidad.html"]')) { e.preventDefault(); toast("La política de privacidad se publicará al abrir las cuentas.", false) } });
function accPaint() {
  if (CLOUD) $$("[data-cloud]").forEach(e => { e.hidden = false });
  $("#cloudCard").hidden = !CLOUD; if (!CLOUD) return;
  $("#accIn").hidden = !!user; $("#accOn").hidden = !user; $("#accWho").textContent = user?.email || ""; $("#accAv").textContent = $("#accAv2").textContent = (user?.email || "")[0] || "";
  $("#accAv2").hidden = !user; $("#accRow").textContent = user?.email || "Entrar con Google"; $("#accRowS").textContent = user ? "Tus cartas se guardan en tu cuenta" : "No pierdas tus cartas";
}
// el botón de Google va en un marco suyo: que la ventana pierda el foco hacia él es la única señal de que lo han pulsado
addEventListener("blur", () => setTimeout(() => { if (document.activeElement?.closest(".gbtn")) $$(".galt").forEach(e => { e.hidden = false }) }));
$("#accSave").onclick = () => $("#bkSave").click();
$("#accDel").onclick = () => { $("#delMsg").textContent = ""; $("#delKeep").checked = true; $("#delDlg").showModal() };
$("#delSave").onclick = () => $("#bkSave").click();
$("#delForm").addEventListener("submit", async e => {
  if (e.submitter?.value !== "del") return; e.preventDefault(); const b = e.submitter; b.disabled = true; $("#delMsg").textContent = "Borrando…";
  const { error } = sb ? await sb.rpc("delete_my_account") : { error: true };
  b.disabled = false; if (error) return $("#delMsg").textContent = error.code === "P0001" ? "Esta cuenta no se puede borrar desde la app." : "No se pudo borrar. Comprueba la conexión y vuelve a intentarlo.";
  if ($("#delKeep").checked) { // las cartas se quedan en este navegador, sin cuenta
    for (const [code, m] of Object.entries(counts[user.id] || {})) { const t = setCounts(code, "local"); for (const [id, n] of Object.entries(m)) t[id] = Math.max(t[id] || 0, n) }
    const l = localAlbums(); LS.set("pa-albums", [...l, ...myAlbums.filter(a => !l.some(x => x.id === a.id)).map(a => ({ id: a.id, user_id: "local", local: true, name: a.name, cols: a.cols, rows: a.rows, slots: a.slots }))]);
    wlStore.local = [...wlOf("local"), ...wlOf(user.id).filter(x => !wlOf("local").some(y => y.id === x.id)).map(x => ({ ...x, o: "local" }))];
  }
  await accWipe(); accSay("Cuenta borrada."); location.hash = "#/"; location.reload();
});

/* ---------- copia de seguridad ---------- */
const nMarks = m => Object.values(m || {}).reduce((n, x) => n + Object.keys(x).length, 0); // todo lo marcado, para saber si hay algo que guardar
const nCards = m => nMarks(Object.fromEntries(Object.entries(m || {}).filter(([k]) => !isMarks(k)))); // solo cartas
const renderBackup = () => { const d = LS.get("pa-backup", null)?.d; $("#bkVal").textContent = d ? new Date(d + "T12:00").toLocaleDateString(UI, { day: "numeric", month: "short", year: "numeric" }) : sb ? "" : "Sin guardar" };
$("#bkSave").onclick = async () => {
  const c = counts[myId()] || {}, d = new Date().toISOString().slice(0, 10);
  let acc = {};
  if (CLOUD && user && sb) { // con cuenta, el archivo lleva todo lo que se guarda de ti
    if (!Object.values(wlOps).length) await wlSync(user.id);
    const { data } = await selectAll(() => sb.from("wishes").select("set_id,created_at").eq("user_id", user.id).order("set_id")), m = user.user_metadata || {};
    acc = { account: { email: user.email, name: m.full_name || m.name, picture: m.avatar_url || m.picture, created: user.created_at, lastSignIn: user.last_sign_in_at }, requested: data || [] };
    const { data: sc } = await sb.from("showcases").select("name,slug,visible,created_at").eq("user_id", user.id).maybeSingle(); if (sc) acc.visibleCollection = sc;
    acc.following = sharedOwners.filter(x => x.follow).map(x => x.name);
  }
  const body = JSON.stringify({ app: "pokealbum", v: 1, date: d, ...acc, counts: c, albums: myAlbums.map(({ id, name, cols, rows, slots }) => ({ id, name, cols, rows, slots })), wishlists: wlOf(myId()).map(({ id, name, items }) => ({ id, name, items })) });
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "application/json" })); a.download = `holoalbum-copia-${d}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  LS.set("pa-backup", { d, n: nMarks(c) }); renderBackup(); toast(`Copia guardada: ${nCards(c)} cartas`, false);
};
// recuperar: suma lo del archivo a lo que ya hay (se queda la cantidad mayor) y no borra nada. El archivo puede venir de cualquiera: solo entra lo que tiene la forma esperada
function readBackup(txt) {
  const d = JSON.parse(txt); if (d?.app !== "pokealbum" || typeof d.counts !== "object" || !d.counts) throw new Error("formato");
  const okId = x => typeof x === "string" && /^[A-Za-z0-9_-]{1,60}$/.test(x) && x !== "__proto__", c = {};
  for (const s of sets) { const m = Object.hasOwn(d.counts, s.code) && d.counts[s.code]; if (m && typeof m === "object") for (const [id, n] of Object.entries(m)) if (okId(id) && Number.isInteger(n) && n > 0) (c[s.code] ??= {})[id] = Math.min(99, n) }
  const dim = n => Number.isInteger(n) && n >= 2 && n <= 5, ref = r => typeof r === "string" && r.length < 90 && r.split(":").length === 2 && r.split(":").every(okId) ? r : null;
  const albums = (Array.isArray(d.albums) ? d.albums : []).filter(a => a && okId(a.id) && typeof a.name === "string" && a.name.trim() && dim(a.cols) && dim(a.rows) && Array.isArray(a.slots))
    .map(a => ({ id: a.id, user_id: "local", local: true, name: a.name.trim().slice(0, 60), cols: a.cols, rows: a.rows, slots: a.slots.slice(0, 20000).map(ref) }));
  const wls = (Array.isArray(d.wishlists) ? d.wishlists : []).filter(l => l && okId(l.id) && typeof l.name === "string" && l.name.trim() && Array.isArray(l.items))
    .map(l => ({ id: l.id, o: "local", name: l.name.trim().slice(0, 60), items: nowRefs(l.items.slice(0, 20000).map(ref)) }));
  return { c, albums, wls };
}
function addBackup({ c, albums, wls }) {
  const before = nCards(counts.local);
  for (const [code, m] of Object.entries(c)) { const t = setCounts(code, "local"); for (const [id, n] of Object.entries(m)) t[id] = Math.max(t[id] || 0, n) }
  foldAliases("local", false); const ok = saveCounts();
  const have = localAlbums(), add = albums.filter(a => !have.some(x => x.id === a.id)); LS.set("pa-albums", [...have, ...add]); myAlbums = localAlbums();
  const newWl = wls.filter(l => !wlFind(l.id)); if (newWl.length) { wlStore.local = [...wlOf("local"), ...newWl]; wlSave() }
  renderNav(); if (!ok) return "No hay sitio en este navegador para guardar las cartas.";
  return `Recuperado: ${nCards(counts.local) - before} cartas nuevas, ${add.length} álbumes y ${newWl.length} wishlists.`;
}
/* mudanza desde la dirección antigua (mudanza/index.html): #/mudanza?d=<copia comprimida>. El enlace puede venir de cualquiera: pasa por readBackup y siempre se pregunta */
const moveIn = location.hash.match(/^#\/mudanza\?d=([\w-]+)$/)?.[1]; if (moveIn) history.replaceState(null, "", location.pathname + "#/");
async function takeMove() {
  if (!moveIn || sb && !CLOUD) return;
  let d; try {
    const a = Uint8Array.from(atob(moveIn.replace(/-/g, "+").replace(/_/g, "/")), x => x.charCodeAt(0)), r = new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip")).getReader(), parts = [];
    for (let n = 0, x; !(x = await r.read()).done; parts.push(x.value)) if ((n += x.value.length) > 5e6) throw new Error("tamaño");
    d = readBackup(await new Blob(parts).text());
  } catch { return toast("No se han podido traer tus cartas. Vuelve a la dirección antigua y guarda una copia.", false) }
  if (!confirm(tr(`¿Añadir aquí las ${nCards(d.c)} cartas que tenías en la dirección antigua?`))) return;
  if (user) { try { await accAdd({ counts: d.c, albums: d.albums, wls: d.wls }); toast("Cartas añadidas a tu cuenta", false) } catch { toast("No se pudo recuperar del todo. Comprueba la conexión y vuelve a intentarlo: no se duplica nada.", false) } }
  else toast(addBackup(d), false);
  route();
}
$("#bkFile").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f || (sb && !CLOUD)) return;
  if (user) { // con cuenta, lo del archivo se suma a la cuenta
    let d; try { d = readBackup(await f.text()) } catch { $("#bkMsg").textContent = "Ese archivo no es una copia de HoloAlbum."; return }
    const before = nCards(counts[user.id]);
    try { await accAdd({ counts: d.c, albums: d.albums, wls: d.wls }); $("#bkMsg").textContent = `Recuperado en tu cuenta: ${nCards(counts[user.id]) - before} cartas nuevas.` } catch { $("#bkMsg").textContent = "No se pudo recuperar del todo. Comprueba la conexión y vuelve a intentarlo: no se duplica nada." }
    renderNav(); return;
  }
  try { $("#bkMsg").textContent = addBackup(readBackup(await f.text())) } catch { $("#bkMsg").textContent = "Ese archivo no es una copia de HoloAlbum." }
};

/* ---------- buscador general ---------- */
// Dos sitios con el mismo buscador: la página Buscar (ids con s) y «Añadir cartas» de un álbum (ids con p). tile: cómo se pinta cada ficha
const finder = (p, k, tile) => ({ p, k, tile, q: "", shown: 60, t: null, hits: [], tiles: [], status: false, wordSort: "" }); // hits: ilustraciones encontradas, [[la misma en cada idioma], …] · tiles: las que se ven, { k: grupo, refs, html } · status: la búsqueda lleva «me faltan», «repetidas»… · wordSort: orden pedido con palabras
const FIND = finder("s", "find", t => sTile(t.k, t.refs)), PICK = finder("p", "pick", t => pTile(t));
const fEl = (F, id) => $("#" + F.p + id);
let sIdx = null;
async function searchIndex() {
  if (sIdx) return sIdx;
  await Promise.all([loadAllSets(), loadDex()]);
  return sIdx = buildIndex(sets, setData, dex, { canon, abbr, rgShort, rgName, themeOf, themeName });
}
async function showSearch() {
  await useOwner(defOwner()); await fresh(owner); cur = null; show("search");
  setHead(ownerName ? `Colección de ${ownerName}` : "", "Buscar cartas", "En todos los sets e idiomas.", "Buscar cartas", true);
  if (document.activeElement !== $("#sQ")) { $("#sQ").value = FIND.q; if (!touch.matches || !FIND.q) $("#sQ").focus({ preventScroll: true }) } $("#sInfo").textContent = "Cargando cartas…"; $("#sGrid").innerHTML = "";
  await Promise.all([searchIndex(), loadKin()]); if (!$("#search").hidden) renderSearch(FIND);
}
// una ilustración sale una vez, con su set y las banderas de los idiomas en los que existe; el idioma se elige al abrirla.
// Se enseña la que tienes o, si no, la del primer idioma de las que coinciden con la búsqueda
const sBest = refs => [...refs].sort((a, b) => (countOf(b) > 0) - (countOf(a) > 0) || LORDER[langOf(a)] - LORDER[langOf(b)])[0];
function sTile(k, refs) {
  const all = (kin.by[k] || refs).filter(r => !setOf(r).kind), ls = Object.keys(LANGS).filter(l => all.some(r => langOf(r) === l)), has = ls.filter(l => all.some(r => langOf(r) === l && countOf(r) > 0));
  const ref = sBest(refs), fl = ls.map(l => `<i${has.length && !has.includes(l) ? ' class="off"' : ""} title="${esc(LANGS[l][1])}">${flag(l)}</i>`).join("");
  return pocketHTML(ref, -1).replace('<span class="ct', `<span class="from two"><span>${esc(setOf(ref).name)}</span><span class="fl">${fl}</span></span><span class="ct`);
}
// al cerrar una carta: si has marcado otro idioma, la ficha pasa a ese sin mover las demás
function searchSync() {
  $$("#sGrid > .pocket").forEach((el, i) => {
    const t = FIND.tiles[i], html = t && sTile(t.k, t.refs); if (!t || html === t.html) return;
    t.html = html; el.outerHTML = html; const now = $("#sGrid").children[i]; paintEl(now); lazyImgs(now);
  });
}

/* ---------- cartas escaneadas: se revisan aquí antes de guardar ---------- */
// escaner/ solo apunta lo que ve en pa-escaner: [{k: "set:id", n, opts: [otras posibles], doubt, on, p: foto}]. Nada entra en la colección hasta «Añadir».
let scan = [], scanFix = "";
const scanRead = () => LS.get("pa-escaner", []).filter(x => x?.k && setBy(x.k.split(":")[0]) && x.n > 0);
const scanPut = () => LS.set("pa-escaner", scan);
const scanOn = x => x.on ?? !countOf(x.k); // las que ya tienes salen sin marcar: suelen ser la misma, no otra copia
async function showScan() {
  await useOwner(defOwner()); await fresh(owner); cur = null; show("scan"); setHead(ownerName ? `Colección de ${ownerName}` : "Tu colección", "Revisar cartas escaneadas", "Nada se guarda hasta que pulses el botón de abajo.");
  scan = scanRead(); scanFix = ""; tidyPhotos();
  await Promise.all([...new Set(scan.flatMap(x => [x.k, ...(x.opts || [])]).map(r => r.split(":")[0]))].filter(setBy).map(c => loadSet(c).catch(() => { })));
  scan = scan.filter(x => cardOf(x.k)); if (!$("#scan").hidden) renderScan();
}
function renderScan() {
  const whose = ownerName ? `a la colección de ${ownerName}` : "a tu colección", n = scan.filter(scanOn).reduce((t, x) => t + x.n, 0), b = $("#scanSave");
  $("#scanWho").hidden = !scan.length || !ownerName && !locked; $("#scanWho").innerHTML = (ownerName ? `<p>${esc(`Se guardarán en la colección de ${ownerName}`)}</p>` : "") + (canEdit && locked ? `<p>Las cartas están bloqueadas con el candado.</p><button class="btn" type="button" id="scanUnlock">Quitar el candado</button>` : "");
  $("#scanList").innerHTML = scan.map(x => {
    const c = cardOf(x.k), [code] = x.k.split(":"), s = setOf(x.k), have = countOf(x.k), on = scanOn(x), opts = scanFix === x.k ? (x.opts || []).filter(r => r !== x.k && cardOf(r)) : [];
    return `<article class="scanrow${on ? " on" : ""}" data-k="${esc(x.k)}"><label><input type="checkbox"${on ? " checked" : ""} aria-label="${esc(c.nm + " · " + c.no)}"><img src="${esc(imgUrl(code, c))}" alt="" loading="lazy"></label>${photoBtn(x)}
      <div class="scantxt"><b>${esc(c.nm)} ${priceTag(x.k)}</b><small>${flag(s.lang)} ${esc(s.name)} · ${esc(c.no)}</small>${have ? `<small class="muted">${esc(`Ya la tienes ×${have}: márcala si es otra copia`)}</small>` : `<small class="scannew">Nueva</small>`}${x.doubt ? `<small class="scandoubt">${x.doubt === "lang" ? "No lo veo claro: comprueba el idioma" : "Hay otra casi igual: comprueba el set"}</small>` : ""}
      <span class="scanact"><button type="button" data-s="fix" aria-expanded="${scanFix === x.k}">Corregir</button><button type="button" data-s="del">Descartar</button></span></div>
      <div class="scanqty"><button type="button" data-s="less" aria-label="Quitar una"${x.n < 2 ? " disabled" : ""}>−</button><b>${x.n}</b><button type="button" data-s="more" aria-label="Añadir una">+</button></div>
      ${opts.length ? `<div class="scanopts" role="group" aria-label="¿Cuál es?">${opts.map(r => { const o = cardOf(r), so = setOf(r); return `<button type="button" data-to="${esc(r)}"><img src="${esc(imgUrl(r.split(":")[0], o))}" alt="" loading="lazy"><span>${flag(so.lang)} ${esc(o.nm)}<br>${esc(so.abbr || so.name)} ${esc(o.no)}</span></button>` }).join("")}</div>` : ""}</article>`;
  }).join("") || `<p class="empty">No hay cartas escaneadas. Pulsa «Escanear más» y ponlas delante de la cámara.</p>`; fillPhotos($("#scanList")); fillPrices($("#scanList"));
  b.hidden = !scan.length; b.disabled = !n || !canEdit || locked;
  b.textContent = !canEdit ? "Solo puedes ver esta colección" : locked ? "Quitar el candado para guardar" : n ? `Añadir ${n} carta${n === 1 ? "" : "s"} ${whose}` : "Elige las cartas que quieres guardar";
}
$("#scan").addEventListener("change", e => { const x = scan.find(y => y.k === e.target.closest("[data-k]")?.dataset.k); if (x) { x.on = e.target.checked; scanPut(); renderScan() } });
$("#scan").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; if (b.id === "scanUnlock") return $(".lockbtn").click(); if (b.id === "scanSave") return saveScan();
  const k = b.closest("[data-k]")?.dataset.k, x = scan.find(y => y.k === k); if (!x) return;
  if (b.dataset.foto) { const c = cardOf(k); return comparePhoto(x.p, imgUrl(k.split(":")[0], c), `${c.nm} · ${c.no}`) }
  if (b.dataset.s === "fix") scanFix = scanFix === k ? "" : k;
  else if (b.dataset.s === "del") scan = scan.filter(y => y !== x);
  else if (b.dataset.s) x.n = Math.max(1, Math.min(99, x.n + (b.dataset.s === "more" ? 1 : -1)));
  else if (b.dataset.to) { // corregida: pasa a ser la otra; si esa ya estaba en la lista, se juntan
    const to = b.dataset.to, same = scan.find(y => y.k === to); x.opts = [...new Set([x.k, ...(x.opts || [])])]; if (same) { same.n += x.n; same.p ||= x.p; scan = scan.filter(y => y !== x) } else { x.k = to; x.doubt = ""; delete x.on } scanFix = "";
  }
  scanPut(); renderScan(); tidyPhotos();
});
function saveScan() {
  if (!canEdit || locked) return; const add = scan.filter(scanOn), n = add.reduce((t, x) => t + x.n, 0); if (!n) return;
  if (ownerName && !confirm(tr(`¿Añadir ${n} carta${n === 1 ? "" : "s"} a la colección de ${ownerName}? No es la tuya.`))) return;
  actFirst(); const before = scan.map(x => ({ ...x })), prev = {}, up = {};
  for (const x of add) { const r = canon(x.k), [code, id] = r.split(":"), m = setCounts(code); prev[r] ??= m[id] || 0; m[id] = Math.min(99, (m[id] || 0) + x.n); (up[code] ??= {})[id] = m[id]; touched[owner + ":" + r] = Date.now() }
  logMarks(add.map(x => canon(x.k)));
  if (!sb && !persisted) { persisted = true; navigator.storage?.persist?.().catch(() => { }) }
  scan = scan.filter(x => !add.includes(x)); scanPut(); saveCounts(); if (sb && user) upsertAll(owner, up).catch(() => setSync("Sin conexión: guardado aquí"));
  last = { owner, scan: before, prev }; renderScan(); renderNav(); setTimeout(tidyPhotos, 4500); /* cuando ya no se puede deshacer */ toast(`${n} carta${n === 1 ? "" : "s"} guardada${n === 1 ? "" : "s"}`);
}
function undoScan() {
  const { scan: before, prev } = last; last = null;
  for (const [r, n] of Object.entries(prev)) { const [code, id] = r.split(":"), m = setCounts(code); if (n) m[id] = n; else delete m[id]; paintRef(r); push(code, id) }
  scan = before; scanPut(); saveCounts(); stats(); if (!$("#scan").hidden) renderScan(); renderNav(); $("#toast").classList.remove("on");
}
const searchCount = F => { fEl(F, "Info").textContent = F.status ? nCartas(F.hits.length) : `${F.hits.filter(gHave).length}/${F.hits.length}` };
// ejemplos de lo que entiende el buscador (buscador.js): salen con la caja vacía y se pueden tocar
const S_TIPS = UI === "en" ? ["pikachu 2000", "charizard sir", "pikachu zekrom", "eevee family", "legendary gold", "hoenn fire ex", "gengar -vmax", "pikachu, raichu ar", "missing charizard", "arita oldest"]
  : ["pikachu 2000", "charizard sar", "pikachu zekrom", "eevee evoluciones", "legendarios dorada", "hoenn fuego ex", "gengar -vmax", "pikachu, raichu ar", "me faltan charizard", "arita antiguas"];
const S_WHY = ["Por año. También vale «1999-2003» o «desde 2020».", "Por rareza, con el código inglés o el japonés.", "Pokémon que salen juntos en la misma carta.", "Toda su línea evolutiva.", "Por grupo: iniciales, legendarios, fósiles…",
  "Por región o generación, tipo y mecánica.", "Con un menos delante, lo que no quieres.", "Con una coma, uno u otro.", "Las que te faltan, tienes, repetidas o en wishlist.", "Por ilustrador. «Antiguas», «nuevas» o «raras» las ordena."];
const setQuery = (F, q) => { F.q = q; fEl(F, "Q").value = q; F.shown = 60; renderSearch(F) };
const findReset = F => { for (const id of ["Lang", "Have", "Ord", "Set"]) { const e = fEl(F, id); if (e) e.value = "" } fEl(F, "Ord").onchange() };
// un set concreto («Añadir cartas»): el mismo índice, solo con sus cartas. Las de una colección especial cuentan como las del set del que salen
const setIdx = code => { const on = new Set(setData[code].cards.map(c => canon(code + ":" + c.id))); return { ...sIdx, rows: sIdx.rows.filter(x => on.has(x.ref)), vocab: null } };
function renderSearch(F) {
  if (!sIdx || !kin) return; const $f = id => fEl(F, id);
  $f("Ord").value = F.wordSort || LS.get("pa-searchord", ""); const inSet = $f("Set")?.value || ""; filCount(F.k, [$f("Lang").value, $f("Have").value, $f("Ord").value, inSet]);
  const q = F.q.trim(), lang = $f("Lang").value, have = $f("Have").value, idx = inSet ? setIdx(inSet) : sIdx;
  const empty = F === PICK && (inSet || lang || have) ? false : q.length < 2 && !/[^\x00-\x7f]/.test(q) || !parse(q, sIdx).terms.length; // al añadir a un álbum también se puede hojear un set, o lo que tienes, sin escribir nada
  $f("Tips").hidden = !empty; $f("Terms").hidden = $f("Note").hidden = true; $f("Info").hidden = empty;
  if (empty) {
    $f("Tips").innerHTML = `<p class="muted small">Escribe un Pokémon, un entrenador, un ilustrador, un set o un número, y combínalos como quieras. Por ejemplo:</p><ul>${S_TIPS.map((t, i) => `<li><button class="chip" type="button" data-q="${esc(t)}" data-notr>${esc(t)}</button><span class="small">${esc(S_WHY[i])}</span></li>`).join("")}</ul>`;
    F.hits = []; $f("Grid").hidden = true; $f("Grid").innerHTML = ""; $f("More").hidden = true; return;
  }
  const r = search(q, idx, { count: countOf, wish: ref => wlOf(owner).some(l => l.items.includes(ref)), key: kin.find }, lang); let list = r.list;
  F.status = r.status; F.wordSort = r.sort;
  // se cuenta por ilustración: tenerla en cualquiera de los idiomas buscados es tenerla
  const group = l => { const m = new Map(); for (const { ref } of l) { const k = kin.find(ref); m.has(k) ? m.get(k).push(ref) : m.set(k, [ref]) } return m }, hitG = group(r.hits), owned = x => gHave(hitG.get(kin.find(x.ref)));
  if (r.terms.some(t => t.kind === "status" && !t.or && t.label === (t.neg ? "Tengo" : "Me faltan"))) list = list.filter(x => !owned(x));
  F.hits = [...(r.status ? group(list) : hitG).values()];
  if (have) list = list.filter(x => owned(x) === (have === "have"));
  // qué ha entendido: solo si hay algo más que nombres y números; tocar una etiqueta la quita
  if (r.terms.some(t => !["species", "text", "num"].includes(t.kind) || t.neg || t.or)) {
    $f("Terms").hidden = false;
    $f("Terms").innerHTML = r.terms.map((t, i) => `${t.or && i ? "<span>o</span>" : ""}<button class="chip" type="button" data-q="${esc(queryOf(r.terms.filter(x => x !== t)))}" aria-label="${esc(`Quitar «${t.raw}» de la búsqueda`)}">${t.neg ? "<i>sin</i> " : ""}<b>${esc(t.label)}</b><span aria-hidden="true">×</span></button>`).join("");
  }
  const say = [];
  for (const [a, b] of r.note?.fix || []) say.push(`<p>${esc(`No encuentro «${a}». Te enseño «${b}».`)}</p>`);
  if (r.note?.apart) say.push(`<p>${esc(`No hay cartas con ${r.note.apart.join(" y ")} a la vez. Estas son las de cada uno.`)}</p>`);
  if (!r.list.length) say.push(`<p>Ninguna carta coincide con esa búsqueda.</p>` + (r.without.length ? `<p class="muted small">Quitando una palabra sí hay:</p><div class="terms">${r.without.map(w => `<button class="chip" type="button" data-q="${esc(w.q)}"><b>${esc(`Sin «${w.raw}»`)}</b> <span>${nCartas(w.n)}</span></button>`).join("")}</div>` : ""));
  if (r.list.length && !list.length) say.push(`<p>${have === "have" ? "No tienes ninguna de estas cartas." : "Las tienes todas."}</p>`);
  $f("Note").hidden = !say.length; $f("Note").innerHTML = say.join(""); $f("Info").hidden = !r.list.length;
  // por defecto: el Pokémon escrito antes que quien solo lo menciona, luego las que tienes y las más nuevas. Las que no tienen fecha, siempre al final
  const ord = $f("Ord").value = F.wordSort || LS.get("pa-searchord", ""), k = new Map(list.map(x => [x, ord === "rar" ? rarVal(x.ref) : ord || inSet && !r.terms.length ? 0 : nameRank(r.terms, x) * 2 + (countOf(x.ref) > 0 ? 1 : 0)]));
  list = [...list].sort((a, b) => k.get(b) - k.get(a) || (!a.rel - !b.rel) || (ord === "old" ? a.rel.localeCompare(b.rel) : b.rel.localeCompare(a.rel)));
  searchCount(F);
  $f("Grid").hidden = !list.length; $f("Grid").innerHTML = (F.tiles = [...group(list)].slice(0, F.shown).map(([k, refs]) => { const t = { k, refs }; t.html = F.tile(t); return t })).map(t => t.html).join("");
  const nG = group(list).size; $f("More").hidden = nG <= F.shown; $f("More").textContent = `Ver más (${nG - F.shown})`;
  $f("Grid").querySelectorAll("[data-ref]").forEach(el => paintEl(el)); lazyImgs($f("Grid"));
}
for (const F of [FIND, PICK]) {
  const again = () => { F.shown = 60; renderSearch(F) };
  (F === FIND ? $("#search") : $("#pickBody")).addEventListener("click", e => { const b = e.target.closest("[data-q]"); if (b) setQuery(F, b.dataset.q) });
  fEl(F, "Ord").onchange = () => { // elegir un orden manda sobre el que se escribió con palabras
    LS.set("pa-searchord", fEl(F, "Ord").value);
    if (F.wordSort) setQuery(F, queryOf(parse(F.q, sIdx).terms.filter(t => t.kind !== "sort"))); else again();
  };
  fEl(F, "Q").oninput = e => { F.q = e.target.value; clearTimeout(F.t); F.t = setTimeout(again, 180) };
  for (const id of ["Lang", "Have", "Set"]) if (fEl(F, id)) fEl(F, id).onchange = again;
  fEl(F, "More").onclick = () => { F.shown += 120; renderSearch(F) };
}

/* ---------- vista de álbum (set o personalizado) ---------- */
function pocketHTML(ref, slot) {
  if (!ref) return `<div class="pocket empty" data-slot="${slot}"><button class="pk add" aria-label="Añadir carta en este hueco"><span>+</span></button></div>`;
  const [code] = ref.split(":"), c = cardOf(ref);
  if (!c) return `<div class="pocket gone" data-slot="${slot}" data-ref="${esc(ref)}"><button class="pk"><span class="nm">Carta no encontrada</span><span class="sub">${esc(ref)}</span></button><button class="rm" aria-label="Quitar del álbum">×</button></div>`;
  const k = COL[c.t] || COL.C, u = imgUrl(code, c), foil = foilOf(ref);
  return `<div class="pocket${u ? " pic" : ""}${c.art ? " mon" : ""}${FOIL_R[c.rg] ? " top" : ""}"${foil ? ` data-foil="${foil.k}"` : ""} data-ref="${esc(ref)}" data-slot="${slot}" style="--c1:${k[0]};--c2:${k[1]};--tx:${k[2]};--len:${Math.max(11, [...c.nm].length)}${foil?.win ? ";" + foilIn(foil) : ""}"><button class="pk" aria-label="${esc(c.nm + " " + c.no + (c.sub ? " " + c.sub : ""))}">${u ? `<img class="art" data-src="${esc(u)}" alt="" decoding="async">` : ""}<span class="no">${esc(c.no)}</span><span><span class="nm">${esc(c.nm)}</span>${c.sub ? `<br><span class="sub">${esc(c.sub)}</span>` : ""}</span><span class="rar">${esc(c.rar)}</span></button><span class="ct hide"></span><button class="minus" aria-label="Quitar una">−</button><button class="zoom" aria-label="Ver ${esc(c.nm)} en grande"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg></button><button class="rm" aria-label="Quitar del álbum">×</button><span class="cap"><b>${esc(c.nm)}</b><small>${esc([rgShort(c.rg) !== "—" && c.rg ? rgShort(c.rg) : "", c.no].filter(Boolean).join(" · "))}</small></span></div>`;
}
function sheetsHTML(slots, cols, rows, startSlot = 0, extraPage = false, pageNo = 1) {
  const per = cols * rows, n = Math.max(1, Math.ceil(slots.length / per) + (extraPage ? 1 : 0));
  let h = "";
  for (let p = 0; p < n; p++) {
    let cells = "";
    for (let i = 0; i < per; i++) { const j = p * per + i; cells += j < slots.length || extraPage || cur.kind === "album" ? pocketHTML(slots[j] || null, startSlot + j) : `<div class="pocket blank"></div>` }
    h += `<div class="sheet"><div class="grid" style="--cols:${cols}">${cells}</div><span class="pgno">Hoja ${pageNo + p}</span></div>`;
  }
  return { html: `<div class="sheets">${h}</div>`, pages: n };
}
function binderOf() {
  if (cur.kind === "album") return { cols: cur.album.cols, rows: cur.album.rows };
  return parseSize(binders[cur.code] ?? "3x3");
}

async function openSet(code, who) {
  await useOwner(who || defOwner());
  const s = await loadSet(code);
  if (cur?.code !== code) { cf.rar = ""; cf.t = ""; cf.il = "" }
  cur = { kind: "set", code, set: s }; show("album");
  await fresh(owner);
  if (s.kind === "special") await Promise.all([...new Set([...s.cards.map(c => slotRef(code + ":" + c.id)), ...looseOf(code)].map(r => r.split(":")[0]))].map(loadSet)); // datos de tus cartas en otros idiomas
  const plain = s.note && s.kind !== "dex"; // lo que explica el set va al pie: arriba ya están el nombre, el idioma y el total
  setHead(ownerName ? (s.kind ? `Colección de ${ownerName}` : `Set · de ${ownerName}`) : s.kind === "dex" ? "Tu lista de Pokémon" : s.kind === "special" ? "Colección especial" : `Set · ${flag(s.lang)} ${s.lang} · ${abbr(sets.find(x => x.code === s.code) || s)}${s.released ? " · " + s.released.slice(0, 4) : ""}`, s.name, plain ? "" : s.note || "");
  if (!s.kind) { $("#head").classList.add("slim"); { const w = isVisit(owner) ? owner.slice(2) : sharedOwners.find(x => x.id === owner)?.follow; w ? $("#ofWho").href = "#/@" + w : $("#ofWho").removeAttribute("href") } $("#ofWho").textContent = !ownerName ? "" : UI === "es" ? `de ${ownerName}` : `${ownerName}'s` }
  if (!view.q) setFind(false);
  $("#src").textContent = plain ? s.note : ""; // de dónde salen los datos está en Ajustes
  if (!activeSecs(s).some(x => x.k === view.sec)) view.sec = "all";
  if (s.kind === "dex") { // con mala conexión no se espera: salen las marcas a mano y, al llegar los datos, las de tus cartas
    let late = false; const o = owner, here = () => cur?.set === s && owner === o && !$("#album").hidden;
    const ready = dexReady(o).then(() => { if (late && here()) renderAlbum() });
    await Promise.race([ready, new Promise(ok => setTimeout(ok, 1500))]); late = true;
    if (view.th) await loadDex(); if (!here()) return;
  }
  renderAlbum();
}
// el mismo set en otros idiomas: ES y EN comparten código, KR cuelga del japonés y el japonés del inglés (FAMILY).
// Un set inglés puede salir de dos japoneses (Escarlata ex y Púrpura ex): entonces salen los dos. Todos enseñan lo mismo: bandera, código y progreso
const FAM_CN = { "151c": "sv3pt5", "30thc": "me55" };
const CN_JP = { "30thc": "m6a" }; // sets chinos con los mismos números que el japonés: carta a carta son la misma
const langFam = s => { const jp = s.lang === "KR" ? jpOfKr(s.code) : s.lang === "ES" ? s.code.replace(/es$/, "") : s.code; return FAMILY[jp] || FAM_CN[jp] || jp };
const LANG_ORD = ["EN", "ES", "JP", "KR", "CN"], byLang = (a, b) => LANG_ORD.indexOf(a.lang) - LANG_ORD.indexOf(b.lang) || a.code.localeCompare(b.code);
function paintSetLangs() {
  const s = cur?.kind === "set" && sets.find(x => x.code === cur.code), box = $("#setLangs"), btn = $("#langBtn"); if (!s) { $("#langWrap").hidden = true; return }
  const fam = sets.filter(x => !x.kind === !s.kind && langFam(x) === langFam(s)).sort(byLang);
  // «Otro idioma»: si este set se publicó y falta en alguno de los que se pueden pedir. La lista de sets llega después de pintar
  const h = history_ && histAll().find(x => inApp(x) === s), ask = !!h && ASK_LANGS[h.lang].some(l => !inApp(h, l)), mine = ask && wantsOf(h).find(w => w.who === myId());
  if (!history_ && !histFail) Promise.all([loadHist(), loadWishes()]).then(() => { if (cur?.code === s.code) paintSetLangs() });
  const more = fam.length > 1 || ask;
  $("#langWrap").hidden = !more && !!s.kind; btn.disabled = !more; box.hidden = !more;
  // en el móvil, un botón con la edición abierta; al lado, las otras en las que hay cartas, para que no queden escondidas
  const also = fam.filter(x => x !== s).map(x => [x, haveIn(x.code)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  btn.innerHTML = `<i>${flag(s.lang)}</i><b>${esc(abbr(s))}</b>` + also.slice(0, 2).map(([x, n]) => `<span><i>${flag(x.lang)}</i>${n}</span>`).join("") + (also.length > 2 ? `<span>+${also.length - 2}</span>` : "");
  btn.setAttribute("aria-label", [LANGS[s.lang]?.[1] || s.lang, abbr(s), ...also.map(([x, n]) => `${LANGS[x.lang]?.[1] || x.lang} ${abbr(x)}: ${n}`)].join(" · "));
  if (!more) { box.innerHTML = ""; return }
  const who = location.hash.split("@")[1];
  box.innerHTML = (fam.length < 2 ? [] : fam).map(x => { const h = haveIn(x.code), n = LANGS[x.lang]?.[1] || x.lang;
    return `<a href="#/s/${x.code}${who ? "@" + who : ""}"${x === s ? ' aria-current="page"' : ""} title="${esc(x.name)}" aria-label="${esc(`${n} · ${x.name} · ${abbr(x)} · ${h} / ${x.count}`)}"><i>${flag(x.lang)}</i><b>${esc(abbr(x))}</b><em>${esc(n)}</em><span>${h}<small>/${x.count}</small></span></a>` }).join("") + (ask ? `<button type="button" class="hask${mine ? " on" : ""}" data-ask="${esc(h.id)}" data-al="${h.lang}">${mine ? `<span>★ Pedido</span> ${mine.langs.map(flag).join(" ")}` : "☆ Otro idioma"}</button>` : "");
}
// cambia de idioma sin sumar un paso atrás: «Volver» sigue llevando a donde estabas antes de abrir el set
$("#setLangs").addEventListener("click", e => { if (e.target.closest("a,button")) popClose(); const k = e.target.closest("[data-ask]"); if (k) return askOpen(k.dataset.ask, k.dataset.al); const a = e.target.closest("a"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (a.hasAttribute("aria-current")) return; navDepth--; location.replace(a.getAttribute("href")) });
async function openAlbum(id) {
  let a = myAlbums.find(x => x.id === id) || Object.values(albSeen).flat().find(x => x?.id === id);
  if (!a && sb && user) { const { data } = await sb.from("albums").select("*").eq("id", id).maybeSingle(); a = data }
  if (!a) { toast("Ese álbum no existe o no tienes acceso", false); return showHome(defOwner()) }
  await useOwner(a.user_id || myId());
  await Promise.all([...new Set(a.slots.filter(Boolean).map(r => r.split(":")[0]))].filter(c => sets.some(s => s.code === c)).map(loadSet));
  await fixSlots(a);
  cur = { kind: "album", album: a }; show("album");
  await fresh(owner);
  setHead(ownerName ? `Álbum de ${ownerName}` : "Mi álbum", a.name, `Carpeta ${a.cols}×${a.rows}`);
  $("#src").textContent = albumsLocal && owner === myId() ? "Este álbum se guarda solo en este dispositivo hasta que se active la tabla de álbumes en Supabase." : "";
  view.sec = "all";
  renderAlbum();
  if (!a.slots.length && canEdit && !locked) setEditing(true);
}

function renderAlbum() {
  const isSet = cur.kind === "set", bs = binderOf(), lock = locked;
  $("#album").classList.toggle("ro", !canEdit || lock);
  $("#secs").hidden = !isSet; $("#cardf").hidden = !isSet;
  if (!isSet) $("#extras").hidden = true;
  $("#binder").value = bs ? `${bs.cols}x${bs.rows}` : "0";
  $("#binder").querySelector('[value="0"]').hidden = !isSet;
  $("#binder").disabled = !isSet && (!canEdit || lock);
  const grid = isSet && cv.v === "grid"; // la cuadrícula solo en sets; los álbumes propios siempre son carpeta
  $("#wrap").classList.toggle("paged", !!bs && !grid); $("#wrap").classList.toggle("editing", editing);
  $("#wrap").classList.toggle("gridv", grid);
  $("#cvSeg").hidden = !isSet; viewBtn("set", isSet ? cv.v : "binder"); $('[data-size="set"]').hidden = !grid; $("#binderLbl").hidden = grid || !isSet && (!canEdit || lock); $('[data-view="set"]').hidden = !isSet && $("#binderLbl").hidden; $('[data-fil="set"]').parentElement.hidden = !isSet; paintFil("set");
  $$("#cvSeg [data-cv]").forEach(b => b.setAttribute("aria-pressed", b.dataset.cv === cv.v));
  $("#editbar").hidden = !editing;
  // acciones de cabecera
  const act = [];
  if (!isSet && canEdit && !lock) act.push(`<button class="btn" id="toggleEdit">${editing ? "Terminar" : "✎ Organizar"}</button>`);
  act.push(`<button type="button" class="kbtn" data-menu="${isSet ? cur.code : ""}" aria-haspopup="menu" aria-label="Opciones" title="Opciones">${DOTS}</button>`);
  $("#headact").innerHTML = act.join("");
  $("#toggleEdit")?.addEventListener("click", () => setEditing(!editing));

  if (!isSet) $("#subtitle").textContent = albumSub(cur.album);
  let html = "";
  if (isSet) {
    const s = cur.set; let page = 1;
    const opt = s.extras || [], onX = extras[s.code] || [];
    const isDex = s.kind === "dex";
    if (view.sec.startsWith("x:") && !opt.some(x => "x:" + x.k === view.sec)) view.sec = "all";
    const secOpts = `<option value="all">${isDex ? "Todos los Pokémon" : "Todo el set"}</option>` + activeSecs(s).map(x => `<option value="${x.k}">${esc(x.n)}</option>`).join("")
      + (opt.length ? `<optgroup label="Formas">` + opt.map(x => `<option value="x:${x.k}">${esc(x.k === "mega" || x.k === "gmax" ? x.n : "Formas de " + x.n)}</option>`).join("") + `</optgroup>` : "");
    $("#secs").innerHTML = (activeSecs(s).length > 1 || opt.length ? `<label class="binder">Ver <select id="secSel" aria-label="Qué ver">${secOpts}</select></label>` : "")
      + (isDex ? `<label class="binder">Tema <select id="thSel" aria-label="Tema">${themeOpts("Todos")}</select></label>` : "");
    $("#secs").hidden = !$("#secs").innerHTML;
    if ($("#secSel")) $("#secSel").value = view.sec;
    if ($("#thSel")) $("#thSel").value = view.th || "";
    $("#extras").hidden = true; $("#extras").innerHTML = "";
    const freq = {}; for (const c of s.cards) freq[c.rg] = (freq[c.rg] || 0) + 1;
    const rars = Object.keys(freq).filter(r => r && r !== "—").sort((a, b) => (RINFO[a]?.i ?? 99) - (RINFO[b]?.i ?? 99)), ts = Object.keys(TYPES).filter(t => s.cards.some(c => c.t === t));
    if (!rars.includes(cf.rar)) cf.rar = ""; if (!ts.includes(cf.t)) cf.t = "";
    $("#fRar").innerHTML = `<option value="">Todas</option>` + rars.map(r => `<option value="${esc(r)}">${esc(rgName(r))} (${freq[r]})</option>`).join(""); $("#fRar").value = cf.rar; $("#fRar").parentElement.hidden = rars.length < 2;
    $("#fTBox").hidden = ts.length < 2; paintSetTypes(ts);
    const eur = cf.o === "eur" && eurOk(s), eurOpt = $('#fOrd [value="eur"]'); eurOpt.hidden = eurOpt.disabled = !eurOk(s); $("#fOrd").value = cf.o === "eur" && !eur ? "no" : cf.o;
    const ils = {}; for (const c of s.cards) for (const a of ilsOf(c)) { const k = ilKey(a); (ils[k] ??= { n: a, c: 0 }).c++ }
    const ilk = Object.keys(ils).sort((a, b) => ils[b].c - ils[a].c || a.localeCompare(b)); if (!ils[cf.il]) cf.il = "";
    $("#fIl").innerHTML = `<option value="">Todos</option>` + ilk.map(k => `<option value="${esc(k)}">${esc(ils[k].n)} (${ils[k].c})</option>`).join(""); $("#fIl").value = cf.il; $("#fIl").parentElement.hidden = ilk.length < 2;
    const rv = c => (RVAL[c.rg] ?? 3) * 100 + (RINFO[c.rg]?.i ?? 0); // el mismo orden de rareza que en las demás páginas; a igualdad (común y poco común), el de la lista
    const ordFn = { nm: (a, b) => a.nm.localeCompare(b.nm, "es"), rar: (a, b) => rv(a) - rv(b), rard: (a, b) => rv(b) - rv(a) }[cf.o];
    const run = isDex || eur && view.sec === "all" ? [{ k: "all", n: "", note: "", all: true }] : activeSecs(s);
    for (const x of run) {
      const on = new Set(activeSecs(s).map(y => y.k)), xk = view.sec.startsWith("x:") ? view.sec.slice(2) : null;
      const xo = Object.fromEntries(opt.map((y, i) => [y.k, i + 1]));
      let cs = s.cards.filter(c => isDex ? (xk ? c.x === xk : view.sec === "all" ? cardOn(s, c) : c.sec === view.sec && !c.x) : (x.all ? on.has(c.sec) : c.sec === x.k) && cardOn(s, c));
      const th = isDex ? themeOf(view.th) : null; if (th) cs = cs.filter(c => th.has(c.dex?.[0]));
      if (isDex && view.sec === "all") cs = cs.map((c, i) => [c, i]).sort((a, b) => (xo[a[0].x] || 0) - (xo[b[0].x] || 0) || a[1] - b[1]).map(([c]) => c);
      if (ordFn) cs = cs.map((c, i) => [c, i]).sort((a, b) => ordFn(a[0], b[0]) || a[1] - b[1]).map(([c]) => c);
      let refs = cs.map(c => slotRef(s.code + ":" + c.id)); if (eur) refs = byEur(refs);
      let body;
      if (bs) { const r = sheetsHTML(refs, bs.cols, bs.rows, 0, false, page); body = r.html; page += r.pages }
      else body = `<div class="grid flow">${refs.map(r => pocketHTML(r, -1)).join("")}</div>`;
      html += x.all ? `<section class="sec" data-s="all">${body}</section>` : `<section class="sec" data-s="${x.k}"><h2>${esc(x.n)}<span data-c="${x.k}"></span></h2>${x.note ? `<p class="note">${esc(x.note)}</p>` : ""}<div class="meter"><i data-m="${x.k}"></i></div>${body}</section>`;
    }
    // tus cartas de este tipo que no salieron en inglés: se ven aparte y no cuentan en el total
    const own = looseOf(s.code).filter(cardOf);
    if (own.length) html += `<section class="sec" data-s="loose"><h2>En otros idiomas<span>${own.length}</span></h2><p class="note">Cartas tuyas de este tipo que no tienen hueco en la edición inglesa. No cuentan en el total.</p>${bs ? sheetsHTML(own, bs.cols, bs.rows, 0, false, page).html : `<div class="grid flow">${own.map(r => pocketHTML(r, -1)).join("")}</div>`}</section>`;
  } else {
    const a = cur.album;
    html = `<section class="sec" data-s="all">${sheetsHTML(a.slots, a.cols, a.rows, 0, editing).html}</section>`;
    if (!a.slots.some(Boolean) && !editing) html += `<p class="empty">Este álbum está vacío.${canEdit ? " Pulsa «Organizar» para añadir cartas." : ""}</p>`;
  }
  $("#pages").innerHTML = html;
  $("#pages").style.setProperty("--ncols", bs ? bs.cols : "");
  if (isSet && cur.set.kind === "special") markLangs();
  const eurOn = isSet && $("#fOrd").value === "eur"; eurNote($("#eurNote"), eurOn);
  if (eurOn) { const c = cur; eurTags($("#pages")); eurAsk(c.code, [...new Set($$("#pages [data-ref]").map(el => el.dataset.ref))], () => cur === c && !$("#album").hidden && cf.o === "eur" && !editing, renderAlbum) }
  $$("#pages [data-ref]").forEach(el => paintEl(el));
  lazyImgs($("#pages"));
  stats(); filter();
  fitNames();
}
// en una colección especial, las cartas de otro idioma llevan su bandera y recuerdan de qué hueco inglés son (para buscar y filtrar)
function markLangs() {
  const en = {}; for (const c of cur.set.cards) { const r = cur.code + ":" + c.id, x = slotRef(r); if (x !== r) en[x] = r }
  $$("#pages .pocket[data-ref]").forEach(el => {
    const r = el.dataset.ref; if (r.startsWith(cur.code + ":")) return;
    if (en[r]) el.dataset.en = en[r];
    el.insertAdjacentHTML("beforeend", `<span class="pflag" title="${esc(setOf(r)?.name || "")}">${flag(langOf(r))}</span>`);
  });
}
// solo se cargan (y decodifican) las imágenes cerca de la pantalla; las lejanas se sueltan para no agotar la memoria en iPhone
// w: ancho en pantalla. A partir de 2 puntos por píxel la diferencia no se aprecia y solo gastaría datos.
// Las de pokemontcg.io, siempre: su miniatura pesa el triple que la intermedia de Scrydex
const artSrc = (i, w) => {
  const u = i.dataset.src, m = midUrl(u); if (!m || midBad.has(m)) return u;
  return midSeen.has(m) || u.includes("pokemontcg.io") || !navigator.connection?.saveData && w * Math.min(2, devicePixelRatio || 1) > 270 ? m : u;
};
const imgIO = "IntersectionObserver" in window ? new IntersectionObserver(es => {
  for (const e of es) {
    const i = e.target; if (!e.isIntersecting) { if (i.hasAttribute("src")) i.removeAttribute("src"); continue }
    const u = artSrc(i, e.boundingClientRect.width); if (i.getAttribute("src") !== u || i.dataset.bad) { imgTry.delete(i); delete i.dataset.bad; i.src = u }
  }
}, { rootMargin: "1200px 0px" }) : null;
// al agrandar las cartas (menos por fila, girar el móvil), las que ya están a la vista pasan a la imagen intermedia
const growArt = () => requestAnimationFrame(() => $$("img.art[data-src][src]").forEach(i => { if (i.getAttribute("src") !== i.dataset.src || i.dataset.bad) return; const u = artSrc(i, i.offsetWidth); if (u !== i.dataset.src) i.src = u }));
let growT; addEventListener("resize", () => { clearTimeout(growT); growT = setTimeout(growArt, 200) });
function lazyImgs(root) { root.querySelectorAll("img.art[data-src]").forEach(i => imgIO ? imgIO.observe(i) : (i.src = artSrc(i, i.offsetWidth))) }
// ancho real de un bolsillo → tamaño de letra para que el nombre quepa en una línea
function fitNames() { requestAnimationFrame(() => { const el = [...document.querySelectorAll("#pages .pocket.mon")].find(e => e.offsetWidth); if (el) $("#pages").style.setProperty("--pw", el.offsetWidth - 8) }) }
addEventListener("resize", () => { if (cur?.kind === "set") fitNames() });
function setEditing(on) { editing = on; selSlot = null; renderAlbum() }
const albumSub = a => `Carpeta ${a.cols}×${a.rows}`;

function paintEl(el, fresh) {
  const n = countOf(el.dataset.ref);
  const w = wlWants(el.dataset.ref), show = mineK === "repetidas" && el.closest("#mineGrid") ? n - 1 : n; // en Repetidas, solo las de sobra
  el.classList.toggle("own", n > 0); el.classList.toggle("want", w);
  const ct = el.querySelector(".ct"); if (ct) { ct.textContent = show < 2 ? "" : "×" + show; ct.classList.toggle("one", show < 2); ct.classList.toggle("hide", !n) }
  el.querySelector(".pk")?.setAttribute("aria-pressed", wlMode ? w : n > 0);
  if (fresh && n > 0) { el.classList.remove("fresh"); void el.offsetWidth; el.classList.add("fresh") }
}
// al cambiar una carta con el Álbum Pokédex abierto (desde la vista grande o en otro móvil), sus Pokémon pueden cambiar
function paintMons() {
  const o = owner, here = () => cur?.set?.kind === "dex" && owner === o && !$("#album").hidden; if (!here()) return;
  dexReady(o).then(() => { if (!here()) return; $$("#pages [data-ref]").forEach(el => paintEl(el)); stats(); filter(); if (lbRef) lbRender() });
}
function paintRef(ref, fresh) { if (FIND.hits.length && !$("#search").hidden) searchCount(FIND); const k = canon(ref); $$("main [data-ref]").forEach(el => { const r = el.dataset.ref; if (r === ref || canon(r) === k) paintEl(el, fresh) }); if (!isMarks(k.split(":")[0])) paintMons(); if (lbRef && canon(lbRef) === k) lbRender() }

let extras = LS.get("pa-extras", {});
const secOn = (s, x) => !x.opt || (extras[s.code] || []).includes(x.k);
const activeSecs = s => s.sections.filter(x => secOn(s, x));
const cardOn = (s, c) => !c.x || s.kind === "dex" || (extras[s.code] || []).includes(c.x);
function curRefs() { return cur.kind === "set" ? (() => { const on = new Set(activeSecs(cur.set).map(x => x.k)), th = cur.set.kind === "dex" ? themeOf(view.th) : null; return cur.set.cards.filter(c => on.has(c.sec) && cardOn(cur.set, c) && (!th || th.has(c.dex?.[0]))) })().map(c => slotRef(cur.code + ":" + c.id)) : [...new Set(cur.album.slots.filter(Boolean))] }
function stats() {
  if (cur?.kind === "set") paintSetLangs();
  if (!cur) return;
  const all = curRefs(), isDex = cur.kind === "set" && cur.set.kind === "dex";
  const refs = isDex ? all.filter(r => !cardOf(r)?.x) : all, tot = refs.length, own = refs.filter(r => countOf(r) > 0).length;
  if (isDex) { const fx = all.filter(r => cardOf(r)?.x), fo = fx.filter(r => countOf(r) > 0).length; $("#subtitle").textContent = (themeOf(view.th) ? themeName(view.th) + " · " : "") + `Pokédex ${own}/${tot}` + (fx.length ? ` · Formas ${fo}/${fx.length}` : "") }
  $("#pct").textContent = tot ? Math.round(own / tot * 100) + "%" : "–"; $("#frac").textContent = own + "/" + tot; $("#frac").classList.toggle("long", tot > 999);
  $("#arc").style.strokeDashoffset = 314.2 * (1 - (tot ? own / tot : 0)); $("#ring").classList.toggle("c", $("#pct").textContent === "100%"); $("#ring").style.setProperty("--p", (tot ? own / tot * 100 : 0) + "%");
  if (cur.kind === "set") for (const s of activeSecs(cur.set)) {
    const cs = cur.set.cards.filter(c => c.sec === s.k && cardOn(cur.set, c)), cn = c => countOf(slotRef(cur.code + ":" + c.id)), h = cs.filter(c => cn(c) > 0).length, reps = cs.reduce((a, c) => a + Math.max(0, cn(c) - 1), 0);
    const c = document.querySelector(`[data-c="${s.k}"]`); if (c) c.textContent = h + "/" + cs.length + (reps ? ` · ${reps} repes` : "");
    const mm = document.querySelector(`[data-m="${s.k}"]`); if (mm) mm.style.width = (h / cs.length * 100) + "%";
  }
}
const norm = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/#0*/g, "#");
function filter() {
  if (!cur) return; if (view.q) setFind(true);
  const q = view.q.trim().toLowerCase(), narrowing = cur.kind === "set" && !editing && (!!q || view.f !== "all" || !!cf.rar || !!cf.t || !!cf.il);
  $("#wrap").classList.toggle("narrow", narrowing && !$("#wrap").classList.contains("gridv"));
  const paged = $("#wrap").classList.contains("paged") && !narrowing; let any = false;
  $$("#pages .sec").forEach(sec => {
    let vis = 0; const okS = cur.kind !== "set" || view.sec === "all" || view.sec === sec.dataset.s || sec.dataset.s === "all";
    sec.querySelectorAll(".pocket[data-ref]").forEach(el => {
      const own = cardOf(el.dataset.ref), en = el.dataset.en && cardOf(el.dataset.en), c = en || own, n = countOf(el.dataset.ref);
      const ok = !c || ((cur.kind !== "set" || cfOk(c)) && (view.f === "all" || (view.f === "have" ? n > 0 : n === 0)) && (!q || norm((en ? own.nm + " " + own.no + " " : "") + c.nm + " " + c.no + " " + (c.sub || "") + " " + c.rar + " " + rgShort(c.rg) + " " + (c.il || "")).includes(norm(q))));
      el.classList.toggle(paged || editing ? "dim" : "hide", !ok); el.classList.remove(paged || editing ? "hide" : "dim");
      if (ok) vis++;
    });
    const show = okS && (vis || paged || cur.kind === "album");
    sec.classList.toggle("hide", !show); if (show && vis) any = true;
  });
  $("#none").hidden = any || cur.kind === "album";
  fitNames();
  $$("[data-sec]").forEach(b => b.setAttribute("aria-pressed", b.dataset.sec === view.sec));
  $$("[data-f]").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === view.f));
  paintTip();
  $("#repTip").hidden = !view.rep || !canEdit || locked || editing; $("#wrap").classList.toggle("repmode", view.rep && !editing);
  // número de filtros activos en el botón «Filtros»
  const nf = cur.kind === "set" ? [cf.rar, cf.t, cf.il, view.sec !== "all", $("#fOrd").value !== "no", cur.set?.kind === "dex" && view.th].filter(Boolean).length : 0;
  filCount("set", Array(nf).fill(1));
}
let persisted = false;
const LOCKMSG = "🔒 Está bloqueado: quita el candado, arriba, para hacer cambios";
function change(ref, n, label) {
  if (!canEdit) return toast(`Solo puedes ver la colección de ${ownerName}`, false);
  if (locked) return toast(LOCKMSG, false);
  const [code, id] = canon(ref).split(":"), m = setCounts(code), prev = m[id] || 0; n = Math.max(0, Math.min(99, n)); if (n === prev) return;
  if (n > prev) actFirst(); if (n) m[id] = n; else delete m[id];
  if (!sb && n > prev && !persisted) { persisted = true; navigator.storage?.persist?.().catch(() => { }) } // que el navegador no borre la colección por falta de espacio
  if (n > prev) logMarks([canon(ref)]); homeOld = true;
  last = { ref, owner, prev }; paintRef(ref, n > prev); stats(); const kept = saveCounts() || sb; push(code, id); paintTip();
  if (view.f !== "all") filter();
  kept ? toast(label) : toast("Este navegador no deja guardar tus cartas. Prueba fuera del modo privado o en otro navegador.", false);
}
$("#undo").onclick = () => { if (!last || last.owner !== owner) return; if (last.scan) return undoScan(); if (last.wl) { const { wl, ref, on } = last; last = null; wlSet(wl, ref, on); $("#toast").classList.remove("on"); return } const { ref, prev } = last; last = null; const [code, id] = canon(ref).split(":"), m = setCounts(code); if (prev) m[id] = prev; else delete m[id]; paintRef(ref); stats(); saveCounts(); push(code, id); filter(); $("#toast").classList.remove("on"); if (!$("#home").hidden && $("#lb").hidden) showHome(owner) };

let lastScroll = 0; addEventListener("scroll", () => { lastScroll = performance.now() }, { passive: true, capture: true });
function onPocketClick(e) {
  if (lpFired) { lpFired = false; e.preventDefault(); e.stopPropagation(); return }
  const el = e.target.closest(".pocket"); if (!el || el.classList.contains("blank")) return;
  if (!LS.get("pa-hint-lp", false) && $("#firstTip").hidden && $("#search").hidden && el.dataset.ref && !e.target.closest(".zoom")) { LS.set("pa-hint-lp", true); setTimeout(() => toast("Consejo: mantén pulsada una carta para verla en grande", false), 3600) }
  const ref = el.dataset.ref, slot = +el.dataset.slot;
  if (e.target.closest(".zoom")) return lbOpen(ref);
  if (editing && cur.kind === "album") {
    const a = cur.album;
    if (e.target.closest(".rm")) { a.slots[slot] = null; selSlot = null; saveSoon(); return renderAlbum() }
    if (selSlot === null) { if (!ref) return openPicker(slot); selSlot = slot; el.classList.add("sel"); return }
    if (selSlot === slot) { selSlot = null; el.classList.remove("sel"); return }
    const t = a.slots[selSlot] ?? null; a.slots[selSlot] = a.slots[slot] ?? null; a.slots[slot] = t; selSlot = null; saveSoon(); return renderAlbum();
  }
  if (!ref) { if (canEdit && cur.kind === "album") locked ? toast(LOCKMSG, false) : openPicker(slot); return }
  const c = cardOf(ref); if (!c) return;
  if (wlMode) { // eligiendo cartas para una wishlist: el toque dice «la quiero» y nunca «la tengo»
    if (performance.now() - lastScroll < 300) return;
    if (isMarks(ref.split(":")[0])) { linkNav = true; location.hash = "#/dex/" + (c.x ? c.id.slice(1) : c.dex?.[0]); return } // un Pokémon no es una carta: se eligen en su ficha
    return wlToggle(wlMode, ref);
  }
  if (!$("#wlist").hidden || !$("#vlist").hidden || !$("#mine").hidden || !$("#award").hidden || !$("#search").hidden) return lbOpen(ref); // en Buscar, el idioma se elige dentro
  if (peek) return lbOpen(ref); // mirando en color no se marca nada
  const n = countOf(ref);
  if (performance.now() - lastScroll < 300) return; // un toque para frenar el scroll no marca ni desmarca
  if (!canEdit || locked) return lbOpen(ref);
  if (byCards(ref)) return lbOpen(ref); // lo marcan tus cartas: no hay nada que poner ni quitar a mano
  if (e.target.closest(".minus")) return change(ref, n - 1, `${c.nm}: quedan ${n - 1}`);
  if (n && !view.rep && isMarks(ref.split(":")[0])) return lbOpen(ref); // Pokémon ya marcado: enseña sus cartas; se desmarca desde ahí
  if (view.rep) change(ref, n + 1, n ? `${c.nm} repetida (×${n + 1})` : `¡${c.nm} ${c.no} al álbum!`);
  else change(ref, n ? 0 : 1, n ? `${c.nm} quitada` : `¡${c.nm} ${c.no} al álbum!`);
}
$("#pages").addEventListener("click", onPocketClick, true);
$("#dexCards").addEventListener("click", onPocketClick, true);
$("#ilSets").addEventListener("click", onPocketClick, true);
$("#rarBody").addEventListener("click", onPocketClick, true);
$("#sGrid").addEventListener("click", onPocketClick, true);
$("#wlGrid").addEventListener("click", onPocketClick, true);
$("#vlGrid").addEventListener("click", onPocketClick, true);
$("#mineGrid").addEventListener("click", onPocketClick, true);
$("#award").addEventListener("click", onPocketClick, true);
// Mantener pulsado (o clic derecho) = ver en grande. Un toque = marcar/desmarcar.
let lpT = null, lpFired = false, lpX = 0, lpY = 0;
for (const root of [$("#pages"), $("#dexCards"), $("#ilSets"), $("#rarBody"), $("#sGrid"), $("#wlGrid"), $("#vlGrid"), $("#mineGrid"), $("#award")]) {
  root.addEventListener("pointerdown", e => {
    const el = e.target.closest(".pocket[data-ref]"); lpFired = false; if (!el || e.button > 0 || editing) return;
    lpX = e.clientX; lpY = e.clientY; clearTimeout(lpT);
    lpT = setTimeout(() => { lpFired = true; el.classList.add("lp"); setTimeout(() => el.classList.remove("lp"), 250); navigator.vibrate?.(15); lbOpen(el.dataset.ref) }, 450);
  });
  root.addEventListener("pointermove", e => { if (lpT && Math.hypot(e.clientX - lpX, e.clientY - lpY) > 10) { clearTimeout(lpT); lpT = null } });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) root.addEventListener(ev, () => { clearTimeout(lpT); lpT = null });
  root.addEventListener("contextmenu", e => { const el = e.target.closest(".pocket[data-ref]"); if (!el || editing) return; e.preventDefault(); if (!lpFired) { lpFired = true; lbOpen(el.dataset.ref) } });
}
$("#secs").addEventListener("change", async e => { if (e.target.id === "thSel") { view.th = e.target.value; saveView(); if (view.th) await loadDex(); renderAlbum(); return } if (e.target.id !== "secSel") return; view.sec = e.target.value; saveView(); cur?.set?.kind === "dex" || $("#fOrd").value === "eur" ? renderAlbum() : filter(); $("#pages").scrollIntoView({ block: "start" }) });
$$("[data-f]").forEach(b => b.onclick = () => { missFor = null; view.f = b.dataset.f; saveView(); filter() });
// ojo y candado: valen para toda la app. Están dos veces, en la barra de arriba (móvil) y en el menú lateral (ordenador)
function paintToggles() {
  document.body.classList.toggle("peek", peek && !wlMode);
  $$(".peekbtn").forEach(b => b.setAttribute("aria-pressed", peek));
  $$(".lockbtn").forEach(b => {
    b.hidden = !canEdit; b.setAttribute("aria-pressed", locked);
    b.title = tr(locked ? "Desbloquear para poder marcar cartas" : "Bloquear para no marcar cartas sin querer");
    const t = b.querySelector("span"); if (t) t.textContent = tr(locked ? "Bloqueado" : "Bloquear");
  });
}
paintToggles();
$$(".peekbtn").forEach(b => b.onclick = () => { peek = !peek; LS.set("pa-peek", peek); paintToggles(); if (peek) toast("Modo ver: tocar una carta la abre en grande, sin marcarla", false) });
$$(".lockbtn").forEach(b => b.onclick = () => {
  if (accDown) return toast("Recarga la página con conexión para poder marcar.", false);
  locked = !locked; LS.set("pa-lockall", locked); if (locked) { editing = false; selSlot = null }
  paintToggles(); if (cur && !$("#album").hidden) renderAlbum(); if (!$("#scan").hidden) renderScan(); if (locked && wlMode) wlStop(); if (!$("#wlist").hidden) renderWl();
  toast(locked ? "Todo bloqueado en este dispositivo: tocar una carta la abre en grande, sin marcarla" : "Desbloqueado: ya puedes marcar cartas", false);
});
const setRep = on => { view.rep = on; saveView(); filter() };
$("#repOff").onclick = () => setRep(false);
$("#cvSeg").addEventListener("click", e => { const b = e.target.closest("[data-cv]"); if (!b || cv.v === b.dataset.cv) return; cv.v = b.dataset.cv; LS.set("pa-cardview", cv); renderAlbum() });
$("#qBtn").onclick = () => {
  const on = !$("#bar").classList.contains("finding"); setFind(on);
  if (on) $("#q").focus({ preventScroll: true }); else if (view.q) { $("#q").value = view.q = ""; saveView(); filter() } // nunca queda una búsqueda puesta sin verse
};
for (const b of $$("#langBtn,.viewwrap>button")) b.onclick = () => { const w = b.parentElement, on = !w.classList.contains("open"); if (w.classList.contains("two")) { popClose(); return w.querySelector(".viewpop [aria-pressed=false]")?.click() } popClose(); w.classList.toggle("open", on); b.setAttribute("aria-expanded", on) };
// tocar fuera cierra el desplegable; si se toca una carta, ese toque no la marca
document.addEventListener("click", e => {
  const w = $(".langwrap.open,.viewwrap.open"); if (!w || w.contains(e.target)) return;
  popClose(); if (e.target.closest(":is(main,#pickDlg) :is(.pocket,.tile,.mon-tile,.ilc)")) { e.preventDefault(); e.stopPropagation() }
}, true);
document.addEventListener("keydown", e => { const w = e.key === "Escape" && $(".langwrap.open,.viewwrap.open"); if (w) { popClose(); w.querySelector("button").focus({ preventScroll: true }) } });
$("#q").oninput = e => { view.q = e.target.value; saveView(); filter() };
$("#q").value = view.q;
$("#binder").onchange = e => {
  const v = e.target.value;
  if (cur.kind === "set") { binders[cur.code] = v; LS.set("pa-binder", binders) }
  else { const s = parseSize(v); if (!s || !canEdit) return; Object.assign(cur.album, s); saveSoon(); setHead($("#kicker").textContent, cur.album.name, `Carpeta ${s.cols}×${s.rows}`) }
  renderAlbum();
};
const missing = () => curRefs().filter(r => !countOf(r)).map(cardOf).filter(c => c && (cur.kind !== "set" || cfOk(c)));
// tipos de un set: los mismos puntos de color que en «Mis cartas»; el número es cuántas cartas de ese tipo tiene el set
function paintSetTypes(ts) {
  const n = t => cur.set.cards.filter(c => c.t === t).length;
  $("#fT").innerHTML = ts.map(t => `<button type="button" data-ct="${t}" aria-pressed="${cf.t === t}" title="${TYPES[t]}" aria-label="${TYPES[t]}: ${n(t)}"><i class="tc-${t}"></i></button>`).join("");
  $("#fTNow").innerHTML = cf.t ? `<span>${TYPES[cf.t]}</span> · ${n(cf.t)}` : "";
}
$("#fT").addEventListener("click", e => {
  const b = e.target.closest("[data-ct]"); if (!b) return; const t = b.dataset.ct; cf.t = cf.t === t ? "" : t;
  paintSetTypes([...$("#fT").children].map(x => x.dataset.ct)); filter(); $(`#fT [data-ct="${t}"]`).focus({ preventScroll: true });
});
$("#cardf").addEventListener("change", e => { cf.rar = $("#fRar").value; cf.il = $("#fIl").value; if (e.target.id === "fOrd") { cf.o = $("#fOrd").value; LS.set("pa-cardord", cf.o); renderAlbum() } else filter() });
function missCsv(name, miss, code) {
  const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["Número", "Nombre", "Detalle", "Rareza", "Tipo", "Ilustrador"], ...miss.map(c => [c.no, c.nm, c.sub || "", c.rar, TYPES[c.t] || "", c.il || ""])];
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map(r => r.map(q).join(";")).join("\r\n")], { type: "text/csv" }));
  a.download = `faltan-${(code || name).replace(/[^\w-]+/g, "-")}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const missTxt = (name, miss) => `${tr(`Me faltan (${miss.length})`)} – ${name}:\n` + miss.map(c => c.no + " " + c.nm + (c.sub ? " " + c.sub : "")).join("\n");
async function missShare(name, miss) {
  try { await navigator.share({ title: name, text: missTxt(name, miss) }) } catch (e) { if (e.name !== "AbortError") missCopy(name, miss) } // cerrar el menú de compartir no es un error
}
async function missCopy(name, miss) {
  const txt = missTxt(name, miss);
  try { await navigator.clipboard.writeText(txt); toast(miss.length === 1 ? "Lista copiada: 1 carta" : `Lista copiada: ${miss.length} cartas`, false) } catch { const o = $("#out"); if ($("#album").hidden) return toast("No se pudo copiar. Abre el set y prueba desde ahí", false); o.value = txt; o.style.display = "block"; o.select() }
}
$("#addCards").onclick = () => openPicker(null);
$("#editDone").onclick = () => setEditing(false);

/* ---------- crear / editar álbum ---------- */
let dlgAlbum = null;
function openAlbumDlg(a = null) {
  dlgAlbum = a;
  $("#albumDlgTitle").textContent = a ? "Ajustes del álbum" : "Nuevo álbum";
  $("#albumOk").textContent = a ? "Guardar" : "Crear";
  $("#albumName").value = a?.name || "";
  const size = a ? `${a.cols}x${a.rows}` : "3x3";
  $$("#sizes input").forEach(i => i.checked = i.value === size);
  $("#seedWrap").hidden = !!a; $("#albumDel").hidden = !a; $("#albumErr").textContent = "";
  $("#albumSeed").innerHTML = `<option value="">Un álbum vacío</option><option value="*own">Todas las cartas que tengo</option>` + setOpts(s => `<option value="${s.code}">Todas las de ${esc(s.name)}</option>`);
  $("#albumDlg").showModal(); $("#albumName").focus();
}
$("#albumForm").addEventListener("submit", async e => {
  if (e.submitter?.value !== "ok") return;
  e.preventDefault();
  const name = $("#albumName").value.trim(); if (!name) return;
  const s = parseSize($$("#sizes input").find(i => i.checked)?.value || "3x3");
  try {
    if (dlgAlbum) {
      Object.assign(dlgAlbum, { name, ...s }); await saveAlbum(dlgAlbum);
      $("#albumDlg").close(); if (cur?.album === dlgAlbum) { setHead($("#kicker").textContent, name, `Carpeta ${s.cols}×${s.rows}`); renderAlbum() } renderNav();
      return;
    }
    const seed = $("#albumSeed").value; let slots = [];
    if (seed === "*own") { for (const st of sets) { const m = setCounts(st.code, myId()); if (!Object.keys(m).length) continue; const d = await loadSet(st.code); slots.push(...d.cards.filter(c => m[c.id]).map(c => st.code + ":" + c.id)) } }
    else if (seed) { const d = await loadSet(seed); slots = d.cards.map(c => seed + ":" + c.id) }
    const a = await saveAlbum({ id: "l-" + Date.now().toString(36), user_id: myId(), name, ...s, slots }, true);
    $("#albumDlg").close(); renderNav(); location.hash = `#/a/${a.id}`;
  } catch (err) { $("#albumErr").textContent = "No se pudo guardar: " + err.message }
});
$("#albumDel").onclick = async () => {
  if (!dlgAlbum || !confirm(tr(`¿Borrar el álbum «${dlgAlbum.name}»? Las cartas marcadas siguen en tu colección.`))) return;
  try { await deleteAlbum(dlgAlbum); $("#albumDlg").close(); renderNav(); location.hash = "#/" } catch (err) { $("#albumErr").textContent = "No se pudo borrar: " + err.message }
};

/* ---------- elegir cartas ---------- */
function setOpts(f) { const o = sets.filter(s => !inPlay(s)); return sets.filter(inPlay).map(f).join("") + (o.length ? `<optgroup label="Antiguos en inglés">${o.map(f).join("")}</optgroup>` : "") }
let pickIn = new Set(), pickUndo = null; // cartas que ya están en el álbum · la última añadida, para deshacerla
const pickSay = t => { $("#pickInfo").textContent = t; $("#pickUndo").hidden = !pickUndo };
async function openPicker(slot) {
  pickTarget = slot; pickUndo = null; const a = cur.album, per = a.cols * a.rows, body = $("#pickBody");
  if (!$("#pSet").options.length) $("#pSet").innerHTML = `<option value="">Todos</option>` + setOpts(s => s.kind === "dex" ? "" : `<option value="${s.code}">${esc(s.name)} · ${flag(s.lang)} ${esc(s.lang)}</option>`);
  pickSay(slot !== null ? `Se pondrá en el hueco ${slot % per + 1} de la hoja ${Math.floor(slot / per) + 1}.` : "Toca las cartas para añadirlas al final del álbum.");
  PICK.q = $("#pQ").value = ""; PICK.shown = 60; body.scrollTop = 0; $("#pickDlg").showModal(); $("#pQ").focus({ preventScroll: true }); // dentro del toque: si no, iOS no abre el teclado
  if (!sIdx || !kin) { $("#pInfo").hidden = false; $("#pInfo").textContent = "Cargando cartas…" }
  try { await Promise.all([searchIndex(), loadKin()]) } catch { $("#pInfo").textContent = "No se pudieron cargar las cartas. Comprueba la conexión y vuelve a abrirlo."; return }
  if ($("#pickDlg").open) { pickMarks(); renderSearch(PICK) }
}
const pickMarks = () => { pickIn = new Set(cur.album.slots.filter(Boolean).map(canon)) };
// como en Buscar, una ficha por ilustración; debajo, una bandera por versión para elegir cuál se pone en el álbum
function pTile(t) {
  const all = (kin.by[t.k] || t.refs).filter(r => !setOf(r).kind || t.refs.includes(r)).sort((a, b) => LORDER[langOf(a)] - LORDER[langOf(b)]), ref = t.ref ??= sBest(t.refs);
  const btns = all.length > 1 ? `<div class="ilvers" role="group" aria-label="Idioma de la carta">${all.map(v => `<button type="button" data-alt="${esc(v)}" aria-pressed="${v === ref}" class="${countOf(v) > 0 ? "own" : ""}" title="${esc(setOf(v).name)}" aria-label="${esc(`${LANGS[langOf(v)][1]} · ${setOf(v).name}`)}">${flag(langOf(v))}</button>`).join("")}</div>` : "";
  return `<div class="ilart">${pocketHTML(ref, -1).replace('<span class="ct', `<span class="from">${all.length > 1 ? "" : flag(langOf(ref)) + " "}${esc(setOf(ref).name)}</span>${pickIn.has(ref) ? '<span class="inalb">✓ En el álbum</span>' : ""}<span class="ct`)}${btns}</div>`;
}
function pickPaint(i) { const t = PICK.tiles[i], el = $("#pGrid").children[i], html = pTile(t); if (html === t.html) return; t.html = html; el.outerHTML = html; const now = $("#pGrid").children[i]; paintEl(now.querySelector("[data-ref]")); lazyImgs(now) }
$("#pickX").onclick = () => $("#pickDlg").close();
$("#pickDlg").addEventListener("close", () => { if (cur?.kind === "album") renderAlbum() });
$("#pickBody").addEventListener("touchmove", () => { if (document.activeElement === $("#pQ")) $("#pQ").blur() }, { passive: true }); // al bajar por las cartas, fuera el teclado
$("#pGrid").addEventListener("click", e => {
  const el = e.target.closest(".ilart"), i = [...$("#pGrid").children].indexOf(el), t = PICK.tiles[i]; if (!t) return;
  const v = e.target.closest("[data-alt]"); if (v) { t.ref = v.dataset.alt; pickPaint(i); return [...$("#pGrid").children[i].querySelectorAll("[data-alt]")].find(b => b.dataset.alt === t.ref).focus({ preventScroll: true }) }
  if (!e.target.closest(".pocket")) return;
  const a = cur.album, per = a.cols * a.rows, at = pickTarget ?? trimSlots(a.slots).length;
  pickUndo = { at, was: pickTarget, old: a.slots[at] ?? null, i }; a.slots[at] = t.ref; for (let j = 0; j < a.slots.length; j++) a.slots[j] ??= null;
  pickTarget = null; saveSoon(); pickMarks(); pickPaint(i); pickSay(`✓ ${cardOf(t.ref)?.nm || "Carta"} → hoja ${Math.floor(at / per) + 1}`);
});
$("#pickUndo").onclick = () => {
  const u = pickUndo; if (!u) return; const a = cur.album; a.slots[u.at] = u.old; a.slots = trimSlots(a.slots); pickTarget = u.was; pickUndo = null; saveSoon(); pickMarks();
  PICK.tiles.forEach((t, i) => pickPaint(i)); pickSay("Carta quitada del álbum."); $("#pQ").focus({ preventScroll: true });
};

/* ---------- carta en grande: en qué álbumes está ---------- */
let albGone = {}, albQ = Promise.resolve(), albTouched = false; // huecos de los que se ha quitado, para devolverla a su sitio si se vuelve a marcar
const albHer = () => owner !== myId() && canEdit && !isVisit(owner) ? albSeen[owner] || [] : []; // los de la otra persona, si puedes cambiar su colección
const albFind = id => cur?.album?.id === id ? cur.album : [...myAlbums, ...albHer()].find(a => a.id === id);
const albIn = ref => [...myAlbums, ...albHer()].some(a => a.slots.some(r => r && canon(r) === canon(ref)));
function lbAlb() {
  const b = $("#lbalb"), on = albIn(lbRef); b.hidden = isMarks(lbRef.split(":")[0]) || $("#lb").classList.contains("lbview") || !!sb && !user;
  b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.title = tr(on ? "En tus álbumes" : "Añadir a álbum"); b.setAttribute("aria-label", b.title);
}
$("#lbalb").onclick = async () => {
  if (locked) return toast(LOCKMSG, false);
  albGone = {}; albTouched = false; $("#albPickName").value = $("#albPickErr").textContent = ""; albPickList(); $("#albPick").showModal();
  // con cuenta, se traen los álbumes por si se han cambiado en otro dispositivo, para no pisarlos
  if (!sb || !user || cur?.kind === "album") return;
  const hers = owner !== myId() && canEdit && !isVisit(owner) ? owner : "", [m, h] = await Promise.all([fetchAlbums(myId()), hers && fetchAlbums(hers)]).catch(() => []);
  if (albTouched || !$("#albPick").open) return;
  if (m && !m.local) { myAlbums = m.list; albumsLocal = false } if (h && hers === owner) albSeen[hers] = h.list; albPickList();
};
function albPickList() {
  const c = cardOf(lbRef), her = albHer(); if (!c) return; $("#albPickCard").textContent = `${c.nm} ${c.no}`;
  const row = a => { const n = a.slots.filter(Boolean).length; return `<label class="check"><input type="checkbox" value="${esc(a.id)}"${a.slots.some(r => r && canon(r) === canon(lbRef)) ? " checked" : ""}><span data-notr>${esc(a.name)}</span><small class="muted">${n}</small></label>` };
  $("#albPickList").innerHTML = her.length ? `<h3>${esc(`Álbumes de ${ownerName}`)}</h3>${her.map(row).join("")}${myAlbums.length ? `<h3>Mis álbumes</h3>` : ""}${myAlbums.map(row).join("")}` : myAlbums.map(row).join("") || `<p class="muted">Todavía no tienes álbumes.</p>`;
}
function albSaved(a) {
  albTouched = homeOld = true; $("#albPickErr").textContent = "";
  albQ = albQ.then(() => saveAlbum(a)).then(() => renderNav()).catch(e => { $("#albPickErr").textContent = "No se pudo guardar: " + e.message; toast("No se pudo guardar: " + e.message, false) });
  lbAlb(); if (cur?.album === a && !$("#album").hidden) renderAlbum();
}
$("#albPickList").addEventListener("change", e => {
  const a = albFind(e.target.value), ref = canon(lbRef); if (!a) return;
  if (e.target.checked) { const back = (albGone[a.id] || []).filter(i => !a.slots[i]); a.slots = trimSlots(a.slots); for (const i of back.length ? back : [a.slots.length]) a.slots[i] = ref; for (let i = 0; i < a.slots.length; i++) a.slots[i] ??= null }
  else { albGone[a.id] = []; a.slots = trimSlots(a.slots.map((r, i) => r && canon(r) === ref ? (albGone[a.id].push(i), null) : r)) }
  e.target.parentElement.querySelector("small").textContent = a.slots.filter(Boolean).length; albSaved(a);
});
$("#albPickForm").addEventListener("submit", async e => {
  if (e.submitter?.value === "close") return; e.preventDefault();
  const i = $("#albPickName"), name = i.value.trim(); if (!name) return; i.value = ""; albTouched = true;
  try { await albQ; await saveAlbum({ id: "l-" + Date.now().toString(36), user_id: myId(), name, cols: 3, rows: 3, slots: [canon(lbRef)] }, true); homeOld = true; renderNav(); albPickList(); lbAlb() }
  catch (err) { i.value = name; $("#albPickErr").textContent = "No se pudo guardar: " + err.message }
});

/* ---------- Pokédex ---------- */
let dex = null, dexType = "", dexCat = "all", dexShown = 200, dexTheme = "";
/* temas: grupos de Pokémon que se pueden combinar con la generación (las líneas evolutivas enteras en iniciales y pseudolegendarios) */
const RG = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const THEMES = [
  ["ini", "Iniciales", () => [1, 4, 7, 152, 155, 158, 252, 255, 258, 387, 390, 393, 495, 498, 501, 650, 653, 656, 722, 725, 728, 810, 813, 816, 906, 909, 912].flatMap(n => RG(n, n + 2))],
  ["leg", "Legendarios", () => dex.species.filter(s => s.leg).map(s => s.n)],
  ["myth", "Singulares (míticos)", () => dex.species.filter(s => s.myth).map(s => s.n)],
  ["pseudo", "Pseudolegendarios", () => [147, 246, 371, 374, 443, 633, 704, 782, 885, 996].flatMap(n => RG(n, n + 2))],
  ["ub", "Ultraentes", () => [...RG(793, 799), ...RG(803, 806)]],
  ["para", "Pokémon paradoja", () => [...RG(984, 995), 1005, 1006, 1009, 1010, ...RG(1020, 1023)]],
  ["fossil", "Fósiles", () => [...RG(138, 142), ...RG(345, 348), ...RG(408, 411), ...RG(564, 567), ...RG(696, 699), ...RG(880, 883)]],
  ["baby", "Bebés", () => [172, 173, 174, 175, 236, 238, 239, 240, 298, 360, 406, 433, 438, 439, 440, 446, 447, 458, 848]],
  ["eevee", "Eevee y sus evoluciones", () => [133, 134, 135, 136, 196, 197, 470, 471, 700]],
];
const themeSets = {};
const themeOf = k => k && dex ? (themeSets[k] ??= new Set(THEMES.find(t => t[0] === k)?.[2]() || [])) : null;
const themeName = k => THEMES.find(t => t[0] === k)?.[1] || "";
const themeOpts = (all) => `<option value="">${all}</option>` + THEMES.map(([k, n]) => `<option value="${k}">${n}</option>`).join("");
const ART = id => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const THUMB = id => `cards/dexalbum/thumb/${id > 10000 ? "f" + id : id}.webp`; // miniatura ligera (200px)
document.addEventListener("error", e => { const i = e.target; if (i.tagName === "IMG" && i.dataset.full && !i.dataset.fell) { i.dataset.fell = 1; i.src = i.dataset.full; e.stopImmediatePropagation() } }, true);
const pad = n => "#" + String(n).padStart(4, "0");
const typePills = ts => ts.map(t => `<span class="type t-${t}">${esc(dex.types[t] || t)}</span>`).join("");
async function loadDex() { dex ??= await getData("pokedex"); dex.byN ??= Object.fromEntries(dex.species.map(s => [s.n, s])); return dex }
// todos los sets de una vez: sets/all.json los trae juntos (lo crea pages.yml al publicar); si no está o le falta alguno, van uno a uno
let allSets = null;
const loadAllSets = () => allSets ??= (async () => {
  if (sets.filter(s => !setData[s.code]).length > 8) try {
    for (const [code, s] of Object.entries(await getData("all"))) setData[code] ??= prepSet(s);
  } catch { }
  await Promise.all(sets.map(s => loadSet(s.code)));
})().catch(e => { allSets = null; throw e });
// formas (regionales, mega y Gigamax): su ficha es #/dex/<id de la forma>, siempre mayor que 10000. Las cartas solo llevan la especie en `dex`, así que la forma sale del nombre
const FORM_RE = { alola: /alola|アローラ|알로라|阿罗拉/i, galar: /galar|ガラル|가라르|伽勒尔/i, hisui: /hisui|ヒスイ|히스이|洗翠/i, paldea: /paldea|パルデア|팔데아|帕底亚/i,
  mega: /^(M |Mega[ -]|メガ(?!ニウム)|메가(?!니움)|超级|Primal |ゲンシ|원시)/, gmax: /VMAX/ };
const FORM_JA = { alola: "アローラ ", galar: "ガラル ", hisui: "ヒスイ ", paldea: "パルデア ", mega: "メガ" }, FORM_EN = { alola: "Alolan ", galar: "Galarian ", hisui: "Hisuian ", paldea: "Paldean ", mega: "Mega ", gmax: "Gigantamax " };
const FORM_KIND = { mega: "Megaevolución", gmax: "Gigamax", alola: "Forma de Alola", galar: "Forma de Galar", hisui: "Forma de Hisui", paldea: "Forma de Paldea" };
const FORM_EVO = { galar: [862, 863, 864, 865, 866, 867], hisui: [902, 903, 904], paldea: [980] }; // solo evolucionan de la forma regional
const formById = id => dex.forms.find(f => f.id === id);
function isForm(c, f) { // ¿esta carta es de esa forma?
  if (!(c.dex || []).includes(f.n)) return false;
  const sp = dex.byN[f.n], parts = c.nm.split(" & "), re = FORM_RE[f.k];
  if (!parts.some(p => re.test(p) && (parts.length < 2 || [sp.en, sp.es, sp.ja].some(x => p.includes(x))))) return false;
  if (f.k === "mega") { const has = /([XYZ]) ?ex$/.exec(c.nm)?.[1], want = / ([XYZ])$/.exec(f.es)?.[1]; return has ? has === want : want !== "Z" } // las M-EX antiguas no dicen si son X o Y: salen en las dos
  if (f.k === "paldea" && f.n === 128) return c.t === ({ fire: "R", water: "W" }[f.t[1]] || "F");
  if (f.k === "gmax" && f.n === 892) return /Rapid|れんげき|연격|Fluido/.test(c.nm) === (f.id === 10227);
  return true;
}
const formOf = c => dex.forms.find(f => isForm(c, f));
function ownedDex(o = owner) { // especies y formas de las que hay alguna carta
  const own = new Set();
  for (const st of sets) { if (isMarks(st.code)) continue; const d = setData[st.code], m = (counts[o] || {})[st.code]; if (!d || !m) continue; for (const id of Object.keys(m)) { const c = d.byId[id]; for (const n of c?.dex || []) { own.add(n); for (const f of dex?.forms || []) if (f.n === n && isForm(c, f)) own.add(f.id) } } }
  return own;
}
async function showDex() {
  await useOwner(defOwner()); await fresh(owner); cur = null; show("dex");
  setHead("", "Pokédex", "Los 1025 Pokémon y sus formas regionales, megaevoluciones y Gigamax. Toca uno para ver sus evoluciones y tus cartas.", "Pokédex", true);
  await loadDex();
  const gens = [...new Set(dex.species.map(s => s.g))];
  const o = ([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`;
  $("#dexCatSel").innerHTML = [["all", "Todas las generaciones"], ...gens.map(g => ["g" + g, "Gen " + g + " · " + (REGION[g] || "")])].map(o).join("") + `<optgroup label="Formas">${dex.cats.map(c => [c.k, c.n]).map(o).join("")}</optgroup>`; $("#dexThemeSel").innerHTML = themeOpts("Todos los temas");
  $("#dexCatSel").value = dexCat; $("#dexThemeSel").value = dexTheme;
  if (dexCat.startsWith("m:")) dexCat = "all";
  dexShown = 200; renderDex();
  if ($("#dexMine").checked) { await loadAllSets(); renderDex() }
}
function dexList() {
  const q = $("#dexQ").value.trim().toLowerCase().replace(/^#0*/, ""), ty = dexType, mine = $("#dexMine").checked ? ownedDex() : null;
  const inForms = dex.cats.some(c => c.k === dexCat);
  const mech = dexCat.startsWith("m:") ? dex.mech[dexCat.slice(2)] : null;
  let list = mech ? Object.entries(mech).map(([n, e]) => ({ ...dex.byN[n], img: dex.byN[n]?.n, sp: dex.byN[n], card: e })).filter(x => x.sp)
           : inForms ? dex.forms.filter(f => f.k === dexCat).map(f => ({ ...f, img: f.id, sp: dex.byN[f.n] }))
                    : dex.species.filter(s => dexCat === "all" || "g" + s.g === dexCat).map(s => ({ ...s, img: s.n, sp: s }));
  if (q && !mech && !inForms) list = list.concat(dex.forms.filter(f => dexCat === "all" || "g" + dex.byN[f.n]?.g === dexCat).map(f => ({ ...f, img: f.id, sp: dex.byN[f.n] }))).sort((a, b) => a.n - b.n);
  const nq = norm(q);
  if (q) list = list.filter(x => String(x.n) === q || norm(x.es).includes(nq) || norm(x.sp.en || "").includes(nq) || (x.sp.ja || "").includes(q));
  if (ty) list = list.filter(x => x.t.includes(ty));
  if (mine) list = list.filter(x => mine.has(x.id || x.n));
  const th = themeOf(dexTheme); if (th) list = list.filter(x => th.has(+x.n));
  return list;
}
function renderDex() {
  $$("[data-dc]").forEach(b => b.setAttribute("aria-pressed", b.dataset.dc === dexCat));
  const list = dexList(); paintDexTypes(); filCount("dex", [dexType, dexCat !== "all", dexTheme, $("#dexMine").checked]);
  $("#dexInfo").textContent = list.length === 1 ? "1 Pokémon" : `${list.length} Pokémon`;
  $("#dexGrid").classList.toggle("cards", dexCat.startsWith("m:"));
  $("#dexGrid").innerHTML = list.slice(0, dexShown).map(x => x.card
      ? `<a class="mon-tile cardt" href="#/dex/${x.n}" data-cv="${x.n}" style="--tc:var(--type-${x.t[0]})"><span class="num">${pad(x.n)}</span><img src="${esc(x.card[1])}" alt="${esc(x.card[3])}" loading="lazy" decoding="async"><b>${esc(x.es)}</b><small>${x.card[0]} ${x.card[0] === 1 ? "carta" : "cartas"}</small></a>`
      : `<a class="mon-tile" href="#/dex/${x.id || x.n}" style="--tc:var(--type-${x.t[0]})"><span class="num">${pad(x.n)}</span><img src="${THUMB(x.img)}" data-full="${ART(x.img)}" alt="" loading="lazy" decoding="async"><b>${esc(x.es)}</b><span class="types">${typePills(x.t)}</span></a>`).join("")
    + (list.length > dexShown ? `<button class="btn more" id="dexMore">Ver más (${list.length - dexShown})</button>` : "")
    || `<p class="muted">Ningún Pokémon coincide.</p>`;
  $("#dexMore")?.addEventListener("click", () => { dexShown += 300; renderDex() });
}
$("#dexGrid").addEventListener("click", e => {
  const a = e.target.closest("[data-cv]"); if (!a) return; e.preventDefault();
  const n = a.dataset.cv, m = dexCat.slice(2), c = dex.mech[m][n], sp = dex.byN[n];
  cvOpen(c[1], c[2], `${esc(c[3])}<span>${esc(c[4])} · ${c[0]} ${c[0] === 1 ? "carta" : "cartas"} ${esc(dex.mechs.find(x => x.k === m)?.n || m)} de ${esc(sp.es)}</span>`, `#/dex/${n}`, `Ver ficha de ${sp.es} ›`);
});
const REGION = { 1: "Kanto", 2: "Johto", 3: "Hoenn", 4: "Sinnoh", 5: "Teselia", 6: "Kalos", 7: "Alola", 8: "Galar", 9: "Paldea" };
$("#dex .minesel").addEventListener("change", e => {
  if (e.target.id === "dexThemeSel") dexTheme = e.target.value; else if (e.target.id === "dexCatSel") dexCat = e.target.value; else return;
  dexShown = 200; renderDex();
});
let dexT; $("#dexQ").oninput = () => { clearTimeout(dexT); dexT = setTimeout(() => { dexShown = 200; renderDex() }, 120) };
// los 18 tipos, con los mismos puntos de color que en las cartas
function paintDexTypes() {
  $("#dexTypes").innerHTML = Object.entries(dex.types).filter(([k]) => k !== "stellar").map(([k, v]) => `<button type="button" data-dt="${k}" aria-pressed="${dexType === k}" title="${esc(v)}" aria-label="${esc(v)}"><i style="background:var(--type-${k})"></i></button>`).join("");
  $("#dexTypeNow").textContent = dexType ? dex.types[dexType] : "";
}
$("#dexTypes").addEventListener("click", e => { const b = e.target.closest("[data-dt]"); if (!b) return; const t = b.dataset.dt; dexType = dexType === t ? "" : t; dexShown = 200; renderDex(); $(`[data-dt="${t}"]`).focus({ preventScroll: true }) });
$("#dexMine").onchange = async () => { if ($("#dexMine").checked) await loadAllSets(); dexShown = 200; renderDex() };

// «Evoluciones» de una forma: la regional sigue su propia rama (Meowth de Galar › Perrserker); la mega y la Gigamax van detrás de su Pokémon
function formStages(f, s) {
  const reg = !["mega", "gmax"].includes(f.k), as = x => reg && dex.forms.find(y => y.n === x.n && y.k === f.k) || x, st = [[f]];
  if (!reg) st.unshift([s]);
  for (let p = dex.byN[s.from]; p; p = dex.byN[p.from]) st.unshift([as(p)]);
  if (reg) for (let l = [s]; l.length;) { l = dex.species.filter(x => l.some(y => y.n === x.from) && (as(x) !== x || FORM_EVO[f.k]?.includes(x.n))); if (l.length) st.push(l.map(as)) }
  return st;
}
let monGroups = []; // cartas de la ficha abierta: [[la misma en cada idioma], …]
async function showMon(id) {
  const keep = mineKeep;
  const at = location.hash;
  await useOwner(defOwner()); await fresh(owner); cur = null; await loadDex();
  const f = id > 10000 ? formById(id) : null, n = f ? f.n : id, s = dex.byN[n]; if (!s || id > 10000 && !f) return showDex();
  const me = f || s, key = x => x.id || x.n;
  const primal = f && /Primigenio/.test(f.es);
  show("mon"); renderNav();
  setHead(f ? `${pad(n)} · ${primal ? "Regresión Primigenia" : FORM_KIND[f.k]}` : `${pad(n)} · Generación ${s.g}${s.leg ? " · Legendario" : s.myth ? " · Singular" : ""}`, me.es, UI === "en" ? "" : s.gen || "");
  $("#monArt").innerHTML = `<img src="${ART(id)}" alt="${esc(me.es)}">`;
  $("#monArt").style.setProperty("--tc", `var(--type-${me.t[0]})`);
  // en una forma, ‹ y › recorren las de su grupo (todas las de Alola, todas las mega…)
  const row = f ? dex.forms.filter(x => x.k === f.k) : null, prev = row ? row[row.indexOf(f) - 1] : dex.byN[n - 1], next = row ? row[row.indexOf(f) + 1] : dex.byN[n + 1];
  const xyz = f && / [XYZ]$/.exec(f.es)?.[0] || "";
  const en = f ? (primal ? "Primal " : FORM_EN[f.k]) + s.en + xyz : s.en, ja = !f ? s.ja : f.k === "gmax" ? `${s.ja}（キョダイマックス）` : (primal ? "ゲンシ" : FORM_JA[f.k]) + s.ja + xyz.trim();
  $("#monInfo").innerHTML = `<div class="types big">${typePills(me.t)}</div>
    <dl><dt>Inglés</dt><dd>${esc(en)}</dd><dt>Japonés</dt><dd>${esc(ja)}</dd></dl>
    <div class="monnav">${prev ? `<a class="btn" href="#/dex/${key(prev)}">‹ ${pad(prev.n)} ${esc(prev.es)}</a>` : ""}${next ? `<a class="btn" href="#/dex/${key(next)}">${pad(next.n)} ${esc(next.es)} ›</a>` : ""}</div>`;
  const tile = (x, sub) => `<a class="evomon${x === me ? " cur" : ""}" href="#/dex/${key(x)}"><img src="${THUMB(key(x))}" data-full="${ART(key(x))}" alt="" loading="lazy"><b>${esc(x.es)}</b>${sub}</a>`;
  // evoluciones: toda la cadena, por etapas
  const chain = dex.species.filter(x => x.c === s.c), stage = x => x.from ? 1 + stage(dex.byN[x.from]) : 0;
  let stages = []; if (f) stages = formStages(f, s); else for (const x of chain) (stages[stage(x)] ??= []).push(x);
  $("#monEvo").innerHTML = stages.flat().length > 1 ? `<div class="blockh"><h2>Evoluciones</h2></div><div class="evo">${stages.map(st => `<div class="evostage">${st.map(x => tile(x, `<small>${pad(x.n)}</small>`)).join("")}</div>`).join('<span class="arrow" aria-hidden="true">›</span>')}</div>` : "";
  const forms = [...(f ? [s] : []), ...dex.forms.filter(x => x.n === n && x !== f)];
  $("#monForms").innerHTML = forms.length ? `<div class="blockh"><h2>${f ? "Otras formas" : "Formas"}</h2></div><div class="evo forms">${forms.map(x => tile(x, `<span class="types">${typePills(x.t)}</span>`)).join("")}</div>` : "";
  const ms = f ? [] : dex.mechs.filter(m => dex.mech[m.k][n]);
  $("#monMech").innerHTML = ms.length ? `<div class="blockh"><h2>En cartas especiales</h2></div><div class="mechs">${ms.map(m => { const e = dex.mech[m.k][n]; return `<a class="mechcard" href="${esc(e[2])}" data-col="${MECHCOL[m.k] || ""}" data-colname="${esc(m.n)}" data-big="${esc(e[2])}" data-img="${esc(e[1])}" data-cap="${esc(e[3] + " · " + e[4])}"><img src="${esc(e[1])}" alt="${esc(e[3])}" loading="lazy"><b>${esc(m.n)}</b><small>${e[0]} ${e[0] === 1 ? "carta" : "cartas"} · ${esc(e[4])}</small></a>` }).join("")}</div>` : "";
  // cartas de este Pokémon en todos los sets
  monGroups = []; cardsWait("mon", String(id), keep); $("#monCards").hidden = false; $("#monCardsH").textContent = "Cartas"; $("#monNoCards").hidden = true;
  await loadAllSets(); await loadTwins(); if (location.hash !== at) return; // ya estás en otra ficha
  const refs = [];
  for (const st of sets) if (!isMarks(st.code)) for (const c of setData[st.code].cards) if (f ? isForm(c, f) : (c.dex || []).includes(n)) { const r = st.code + ":" + c.id; if (canon(r) === r) refs.push(r) }
  // la misma carta en varios idiomas cuenta y sale una vez, con sus banderas; se enseña la que tienes o, si no, la inglesa
  const by = new Map(); for (const r of refs) { const k = twins(r); by.has(k) ? by.get(k).push(r) : by.set(k, [r]) }
  monGroups = [...by.values()].map(g => g.sort((a, b) => LORDER[langOf(a)] - LORDER[langOf(b)]));
  $("#monNoCards").hidden = !!refs.length; $("#monCards").hidden = !refs.length; if (refs.length) renderCards("mon");
}

$("#monMech").addEventListener("click", e => { const a = e.target.closest(".mechcard"); if (!a) return; e.preventDefault(); const col = a.dataset.col; cvOpen(a.dataset.img, a.dataset.big, esc(a.dataset.cap), col ? `#/s/${col}` : location.hash, col ? `Ver colección ${a.dataset.colname} ›` : "Cerrar") });
const MECHCOL = { BREAK: "break", Radiant: "radiant", "Prism Star": "prism", "Level-Up": "lvx", MEGA: "megacards", "V-UNION": "vunion", VSTAR: "vstar", VMAX: "vmax", V: "v", GX: "gx", EX: "exold", ex: "exnew", "TAG TEAM": "tagteam" };
/* ---------- vista en grande ---------- */
// número de producto de Cardmarket (sets/cm.json, lo genera mkcm.py): abre la ficha ya filtrada por idioma. Sin número, se busca por nombre: los enlaces de pokemontcg.io no siempre existen
const CM_LANGS = "1,4,7", CM_KR = "10"; // inglés, español y japonés; coreano
let cmIds = null, cmLoad = null;
const cmProduct = ref => {
  let [code, id] = canon(ref).split(":"); if (setData[code]?.lang === "KR") [code, id] = [jpOfKr(code), jpIdOfKr(code, id)]; // Cardmarket no tiene fichas coreanas: van en la de su gemela japonesa
  const en = setData[code]?.lang === "ES" ? code.replace(/es$/, "") : code, c = cardOf(en + ":" + id) || cardOf(ref);
  const m = /images\.pokemontcg\.io\/([^/]+)\/([^/.]+?)(?:_hires)?\./.exec(c?.big || c?.img || "") || /^(.+)-([^-]+)$/.exec(id); // en cel25c el número lleva letra: 97_A
  return cmIds?.[m ? m[1] : en]?.[(m ? m[2] : id).replace(/^([A-Za-z]*)0+(?=\d)/, "$1")];
};
const cmName = nm => nm.replace(/-(EX|GX)\b/, " $1").replace(/^M (?=.+ EX$)/, "M").replace(/ ?[★δ◇♀♂]/g, "").replace(/ \[.*\]$/, ""); // como los escribe Cardmarket: «MGyarados EX»
function lbMarket() {
  const ref = lbRef, [code, id] = ref.split(":"), lang = setData[code]?.lang, a = $("#lbcm");
  a.hidden = !["EN", "ES", "JP", "KR"].includes(lang); if (a.hidden) return;
  if (!cmIds) cmLoad ??= getData("cm").then(d => { cmIds = d; if (lbRef) lbMarket() }).catch(() => { cmLoad = null });
  if (lang === "KR") { // con el precio de la ficha, que es el de la japonesa
    const p = cmProduct(ref); if (!p) return void (a.hidden = true);
    a.href = `https://www.cardmarket.com/es/Pokemon/Products?idProduct=${p}&language=${CM_KR}`; a.textContent = tr("Ver en Cardmarket"); a.title = tr("Ofertas en coreano, en la ficha de la japonesa"); return lbPrice(ref, p, a);
  }
  const prod = cmProduct(ref); if (lang === "JP" && !prod) return void (a.hidden = true); // con el nombre en japonés no se encuentra nada
  const nm = (lang === "ES" && cardOf(code.replace(/es$/, "") + ":" + id) || cardOf(ref)).nm;
  a.href = prod ? `https://www.cardmarket.com/es/Pokemon/Products?idProduct=${prod}&language=${CM_LANGS}` : "https://www.cardmarket.com/es/Pokemon/Products/Search?searchString=" + encodeURIComponent(cmName(nm));
  a.textContent = tr(prod ? "Ver en Cardmarket" : "Buscar en Cardmarket"); a.title = "";
  lbPrice(ref, prod || -1, a); // sin número, solo puede salir el de EE. UU.
}
// Precio orientativo dentro del propio enlace. Solo se pide el de la carta abierta, cuando se deja de pasar; sin precio, el enlace se queda como estaba
const priceKey = ref => { const r = canon(ref), [code, id] = r.split(":"), i = id.indexOf("-"); return isSpecial(code) && i > 0 ? id.slice(0, i) + ":" + id.slice(i + 1) : r };
// Ordenar por precio: se pide solo al elegirlo, por tramos (rank, en precio.js). Mientras llega, o si no llega, se queda el orden normal; las que no tienen precio van al final
const eurOk = s => s.kind === "special" || !s.kind && ["EN", "ES", "JP", "KR"].includes(s.lang);
const byEur = refs => refs.map((r, i) => [r, i, priceVal(priceKey(r))]).sort((a, b) => b[2] - a[2] || a[1] - b[1]).map(([r]) => r);
const eurTags = root => root.querySelectorAll("[data-ref]").forEach(el => { const t = priceMark(priceKey(el.dataset.ref)); if (t) el.querySelector(".pk")?.insertAdjacentHTML("beforeend", `<b class="peur">${esc(t)}</b>`) });
let eurJob = null; // { job, alive } mientras se piden
const eurNote = (el, on) => { el.hidden = !on; el.textContent = tr(eurJob ? "Buscando precios…" : "Precios orientativos en Cardmarket. ↕ es muy variable; en $, precio de EE. UU. En las coreanas, el de la japonesa.") };
async function eurAsk(job, refs, alive, draw) {
  if (eurJob?.job === job && eurJob.alive()) return; const me = eurJob = { job, alive }, mine = () => eurJob === me && alive();
  const note = () => { for (const [el, root] of [[$("#eurNote"), $("#pages")], ...Object.values(CARDS).map(([root, body]) => [$(root + " .ceur"), $("#" + body)])]) if (!el.hidden) eurNote(el, !!eurJob || !!root.querySelector(".peur")) }; note();
  const show = async () => { while (!$("#lb").hidden && mine()) await new Promise(ok => setTimeout(ok, 400)); if (mine()) draw() }; // no se recoloca nada con una carta abierta
  if (!cmIds) cmIds = await getData("cm").catch(() => null);
  await rank(refs.map(r => ({ k: priceKey(r), prod: cmProduct(r) })), mine, show);
  if (eurJob === me) { eurJob = null; note() }
}
/* ---------- valor de la colección (#/valor) ---------- */
// Suma aproximada con los mismos precios de TCGdex: por tramos (rank) y exactos los de las más caras. Lo ya preguntado vale tres días.
// Los dólares (cartas que solo tienen precio de EE. UU.) se convierten con el cambio del BCE, que se enseña con su fecha; sin cambio van aparte.
const VAL_AGE = 3 * 864e5, VAL_TOP = 120;
let valRun = 0, valBusy = "", valFor = ""; // valBusy: lo que se está buscando, para decirlo
async function showValue(who) {
  await useOwner(who || defOwner()); await fresh(owner); cur = null; show("value");
  if (valFor !== owner) { valFor = owner; vs.only = ""; vs.n = 50; $("#value").innerHTML = "" }
  setHead(ownerName ? `Colección de ${ownerName}` : "Tu colección", "Valor", $("#value").innerHTML ? "" : "Cargando cartas…"); await valueNow();
}
async function valueNow() {
  const o = owner, run = ++valRun, on = () => run === valRun && owner === o && !$("#value").hidden;
  const [albums] = await Promise.all([o === myId() ? myAlbums : isVisit(o) ? [] : albumsOf(o).catch(() => []), loadOwned(o), cmIds || getData("cm").then(d => { cmIds = d }).catch(() => { }), loadFx(), loadDex().catch(() => { })]); if (!on()) return;
  await Promise.all([...new Set(albums.flatMap(a => a.slots.filter(r => r && MOVED[r.split(":")[0]]).map(r => r.split(":")[0])))].filter(setBy).map(loadSet)); await Promise.all(albums.map(fixSlots));
  const refs = ownedRefs(o).filter(cardOf), can = new Set(); for (const r of refs) if (await hasPrice(priceKey(r))) can.add(r); if (!on()) return;
  const draw = async () => { while (!$("#lb").hidden && on()) await new Promise(ok => setTimeout(ok, 400)); if (on()) renderValue(refs, can, albums) }; // no se mueve nada con una carta abierta
  valBusy = refs.length ? "Buscando precios…" : ""; await draw();
  await rank([...can].map(r => ({ k: priceKey(r), prod: cmProduct(r) })), on, () => { valBusy = "Afinando los de las más caras…"; return draw() }, { age: VAL_AGE, top: VAL_TOP, usd: VAL_TOP, prog: x => { const m = $("#value .vbar i"); if (m && on()) m.style.width = x * 100 + "%" } });
  if (on()) { valBusy = ""; logValue(o, refs, can); await draw() }
}
// El total de cada día, para poder enseñar más adelante cómo cambia. Solo en este dispositivo: pa-valordia = { dueño: [[día, euros, dólares, cartas, copias, sin precio]] }.
// Euros y dólares van sin convertir. Solo se apunta si se ha podido mirar todo; en el mismo día vale lo último
const dayKeyOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function logValue(o, refs, can) {
  if (isVisit(o) || !refs.length) return;
  let eur = 0, usd = 0, copies = 0, none = 0; const cent = n => Math.round(n * 100) / 100;
  for (const r of refs) { const n = rawCount(r, o), w = can.has(r) ? worth(priceKey(r)) : 0; if (w === null) return; copies += n; if (!w) none++; else { eur += (w.eur || 0) * n; usd += (w.usd || 0) * n } }
  if (none === refs.length) return;
  const all = LS.get("pa-valordia", {}), d = dayKeyOf(); all[o] = [...(all[o] || []).filter(x => x[0] !== d), [d, cent(eur), cent(usd), refs.length, copies, none]].slice(-1500); LS.set("pa-valordia", all);
}
// Quien ya ha entrado alguna vez en Valor tiene el total de cada día que abra la app, aunque no vuelva a entrar. Una vez al día, por detrás
async function valueDaily() {
  const o = owner, log = LS.get("pa-valordia", {})[o]; if (!log || log.at(-1)?.[0] === dayKeyOf() || navigator.connection?.saveData) return;
  const on = () => owner === o && $("#value").hidden && !document.hidden; await loadOwned(o); cmIds ||= await getData("cm").catch(() => null);
  const refs = ownedRefs(o).filter(cardOf), can = new Set(); for (const r of refs) if (await hasPrice(priceKey(r))) can.add(r);
  await rank([...can].map(r => ({ k: priceKey(r), prod: cmProduct(r) })), on, () => { }, { age: VAL_AGE, top: VAL_TOP, usd: VAL_TOP }); if (on()) logValue(o, refs, can);
}
setTimeout(() => valueDaily().catch(() => { }), 20e3);
// Cambio del BCE, por frankfurter.dev. Se pide una vez al día; sin él, euros y dólares se quedan cada uno en su moneda
let fx = LS.get("pa-cambio", null); // { r: dólares por euro, d: fecha del cambio, at: cuándo se pidió }
async function loadFx() {
  if (fx && Date.now() - fx.at < 864e5) return;
  try { const r = await fetch("https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD", { signal: AbortSignal.timeout(5000), referrerPolicy: "no-referrer" }), x = await r.json(); if (x.rates.USD > 0) LS.set("pa-cambio", fx = { r: x.rates.USD, d: x.date, at: Date.now() }) } catch { }
  if (fx && Date.now() - fx.at > 30 * 864e5) fx = null;
}
const vs = { tab: "cards", k: "v", up: false, only: "", n: 50 }; // lo que se ve en la tabla: pestaña, orden, filtro (idioma o «none») y cuántas filas
let valData = null;
// en coreano, japonés o chino, el nombre del Pokémon que se entiende va delante y el de la carta, detrás
const latinName = c => /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(c.nm) && (c.dex || []).map(n => dex?.byN?.[n]?.[UI === "en" ? "en" : "es"]).filter(Boolean).join(" + ") || "";
function renderValue(refs, can, albums) { valData = { refs, can, albums }; paintValue() }
function paintValue() {
  $("#subtitle").textContent = "";
  const { refs, can, albums } = valData, box = $("#value"), sfx = owner === defOwner() ? "" : "@" + owner, W = new Map(refs.map(r => [r, can.has(r) ? worth(priceKey(r)) : 0]));
  const none = refs.filter(r => W.get(r) === 0), left = refs.filter(r => W.get(r) === null), cur = fx && LS.get("pa-moneda", "EUR") === "USD" ? "USD" : "EUR";
  if (!refs.length) return void (box.innerHTML = `<div class="empty">Todavía no hay cartas.</div>`);
  if (refs.length === none.length) return void (box.innerHTML = `<div class="empty">Ninguna de estas cartas tiene precio.</div>`);
  if (refs.length === none.length + left.length || valBusy && left.length > refs.length / 10) return void (/* con media colección sin mirar, el total engañaría */ box.innerHTML = valBusy ? `<p class="muted small" role="status">Buscando precios…</p><div class="meter vbar"><i style="width:0"></i></div>` : `<div class="empty">No se han podido mirar los precios. Comprueba la conexión.<p><button class="btn" type="button" data-valagain>Reintentar</button></p></div>`);
  // cada precio, en la moneda elegida. Sin cambio, lo que no está en ella va en «x», aparte
  const val = w => !w ? { v: 0, x: 0 } : w.usd ? cur === "USD" ? { v: w.usd, x: 0 } : fx ? { v: w.usd / fx.r, x: 0 } : { v: 0, x: w.usd } : { v: cur === "USD" ? w.eur * fx.r : w.eur, x: 0 };
  const V = new Map(refs.map(r => [r, val(W.get(r))])), sum = (l, n = rawCount) => l.reduce((t, r) => { const p = V.get(r); t.v += p.v * n(r); t.x += p.x * n(r); return t }, { v: 0, x: 0 });
  const rank = p => p.v + p.x / 1.6, txt = p => p.v || p.x ? [p.v ? cash(p.v, cur) : "", p.x ? cash(p.x, "USD") : ""].filter(Boolean).join(" + ") : "—", all = sum(refs), extra = sum(refs, r => rawCount(r) - 1);
  const pct = p => { const x = rank(p) / rank(all), f = n => n.toLocaleString(UI, { style: "percent", maximumFractionDigits: n < .1 ? 1 : 0 }); return !x ? "—" : x < .001 ? "<" + f(.001) : f(x) };
  const langs = Object.keys(LANGS).map(k => ({ k, v: sum(refs.filter(r => langOf(r) === k)) })).filter(x => rank(x.v)).sort((a, b) => rank(b.v) - rank(a.v));
  if (vs.only && vs.only !== "none" && !langs.some(x => x.k === vs.only) || vs.only === "none" && !none.length) vs.only = "";
  const pass = r => !vs.only || (vs.only === "none" ? W.get(r) === 0 : langOf(r) === vs.only), l = refs.filter(pass);
  const by = new Map(); for (const r of l) { const c = r.split(":")[0]; by.has(c) ? by.get(c).push(r) : by.set(c, [r]) }
  // filas: nombre, debajo, unidades, precio (o media) y valor
  const line = (o, l, v, one) => ({ ...o, n: l.length && one, p: v.v || v.x ? { v: v.v / one, x: v.x / one } : v, v });
  const rows = vs.tab === "cards" ? l.map(r => { const c = cardOf(r), s = setOf(r), n = rawCount(r); const ln = latinName(c), ch = can.has(r) ? drift(priceKey(r)) : null; return { ref: r, nm: ln || c.nm, own: ln && c.nm, ch: ch !== null && Math.abs(ch) >= .005 ? ch : ch && 0, sub: `${flag(langOf(r))} ${esc(s.name)} · ${esc(c.no)}`, n, p: V.get(r), v: sum([r]), est: W.get(r)?.est } })
    : vs.tab === "sets" ? [...by].map(([k, l]) => { const s = setBy(k), v = sum(l); return line({ href: `#/s/${k}${sfx}`, nm: s.name, sub: `${flag(s.lang)} ${l.length}/${s.count}` }, l, v, l.reduce((t, r) => t + rawCount(r), 0)) })
      : albums.filter(a => a.slots.some(Boolean)).map(a => { const all = [...new Set(a.slots.filter(Boolean).map(canon))], l = all.filter(r => V.has(r) && pass(r)); return line({ href: `#/a/${a.id}`, nm: a.name, sub: `${l.length}/${all.length}` }, l, sum(l, () => 1), l.length || 1) });
  const key = { nm: x => x.nm, n: x => x.n, p: x => rank(x.p), v: x => rank(x.v), c: x => x.ch }[vs.tab !== "cards" && vs.k === "c" ? "v" : vs.k]; rows.sort((a, b) => vs.k === "c" && vs.tab === "cards" && (a.ch === null || b.ch === null) ? (a.ch === null) - (b.ch === null) || rank(b.v) - rank(a.v) : (vs.k === "nm" ? key(a).localeCompare(key(b), "es") : key(b) - key(a)) * (vs.up ? -1 : 1));
  const th = (k, t, c = "") => `<th class="${c}" aria-sort="${vs.k !== k ? "none" : (k === "nm") !== vs.up ? "ascending" : "descending"}"><button type="button" data-vk="${k}">${t}</button></th>`;
  const thumb = r => { const u = imgUrl(r.split(":")[0], cardOf(r)); return u ? `<img src="${esc(u)}" alt="" loading="lazy">` : `<i></i>` }, two = p => p.v ? cash(p.v, cur, p.v < 1e3 ? 2 : 0) : p.x ? cash(p.x, "USD", 2) : "—";
  const chg = x => x.ch === null || x.ch === undefined ? "" : x.ch ? `<span class="${x.ch > 0 ? "vup" : "vdown"}">${x.ch > 0 ? "▲" : "▼"} ${Math.abs(x.ch).toLocaleString(UI, { style: "percent" })}</span>` : `<span>=</span>`, moved = vs.tab === "cards" && rows.some(x => x.ch);
  const row = x => `<tr${x.ref ? ` data-val="${esc(x.ref)}"` : ` data-vgo="${x.href}"`}><td class="vn">${x.ref ? `<button type="button">${thumb(x.ref)}<span><b>${esc(x.nm)}${x.own ? ` <em>${esc(x.own)}</em>` : ""}</b><small>${x.sub}</small></span></button>` : `<a href="${x.href}"><span><b>${esc(x.nm)}</b><small>${x.sub}</small></span></a>`}</td><td class="vu">${x.n}</td><td class="vp">${x.est && x.p.v ? "≈ " : ""}${two(x.p)}</td><td class="vv"><b>${vs.tab === "cards" ? two(x.v) : txt(x.v)}</b><small>${vs.tab === "cards" ? [x.n > 1 ? `${x.n} × ${two(x.p)}` : "", chg(x)].filter(Boolean).join(" · ") : pct(x.v)}</small></td>${moved ? `<td class="vd">${chg(x) || "—"}</td>` : ""}<td class="vw">${pct(x.v)}</td></tr>`;
  const fact = (t, b, more = "") => `<div><dt>${t}</dt><dd>${b}</dd>${more}</div>`, usd = refs.some(r => W.get(r)?.usd), tabs = [["cards", "Cartas"], ["sets", "Sets"], ...(albums.some(a => a.slots.some(Boolean)) ? [["albums", "Álbumes"]] : [])];
  box.innerHTML = `<div class="vhead"><dl class="vfacts">${fact("Total aprox.", txt(all))}${extra.v || extra.x ? fact("En repetidas", txt(extra)) : ""}${fact("Cartas", refs.length.toLocaleString(UI, { useGrouping: "always" }))}${none.length ? `<div><dt>Sin precio</dt><dd><button type="button" data-vonly="none" aria-pressed="${vs.only === "none"}">${none.length}</button></dd></div>` : ""}</dl>
      ${fx ? `<div class="seg vcur" role="group" aria-label="Moneda">${[["EUR", "€"], ["USD", "$"]].map(([k, t]) => `<button type="button" data-vcur="${k}" aria-pressed="${cur === k}">${t}</button>`).join("")}</div>` : ""}</div>
    ${langs.length > 1 ? `<div class="valloc" aria-hidden="true">${langs.map((x, i) => `<i class="vc${i}${vs.only && vs.only !== x.k ? " off" : ""}" style="flex:${rank(x.v)}"></i>`).join("")}</div><div class="vkeys" role="group" aria-label="Idioma">${langs.map((x, i) => `<button type="button" data-vonly="${x.k}" aria-pressed="${vs.only === x.k}" title="${LANGS[x.k][1]}"><i class="vc${i}"></i><em aria-hidden="true">${flag(x.k)}</em><span>${LANGS[x.k][1]}</span> <b>${pct(x.v)}</b></button>`).join("")}</div>` : ""}
    <div class="vtabs"><div class="seg" role="group" aria-label="Qué se ve">${tabs.map(([k, t]) => `<button type="button" data-vtab="${k}" aria-pressed="${vs.tab === k}">${t}</button>`).join("")}</div>${valBusy ? `<span class="muted small" role="status">${valBusy}</span>` : left.length ? `<span class="muted small">${nCartas(left.length)} por mirar</span> <button class="linkbtn" type="button" data-valagain>Reintentar</button>` : ""}</div>
    <table class="valtab v-${vs.tab}"><thead><tr>${th("nm", { cards: "Carta", sets: "Set", albums: "Álbum" }[vs.tab])}${th("n", "Copias", "vu")}${th("p", vs.tab === "cards" ? "Precio" : "Media", "vp")}${moved ? th("v", "Valor", "vv").replace("<button", `<button type="button" class="vm${vs.k === "c" ? vs.up ? " asc" : " desc" : ""}" data-vk="c">Semana</button><button`) + th("c", "Semana", "vd") : th("v", "Valor", "vv")}<th class="vw">Peso</th></tr></thead><tbody>${rows.slice(0, vs.n).map(row).join("")}</tbody></table>
    ${rows.length > vs.n ? `<button class="btn more" type="button" data-vmore>Ver más (${rows.length - vs.n})</button>` : ""}
    <p class="vfoot muted small">${fx && (usd || cur === "USD") ? `<span>${`1 € = ${fx.r.toLocaleString(UI, { minimumFractionDigits: 4 })} $ · BCE, ${fmtDay(fx.d)}`}</span> · ` : ""}${moved ? `<span>Semana: media de 7 días frente a la de 30</span> · ` : ""}<a href="#/compartir/valor">Cómo se calcula</a></p>`;
}
$("#value").addEventListener("click", e => {
  const b = e.target.closest("[data-vonly],[data-vcur],[data-vtab],[data-vk],[data-vmore],[data-valagain],[data-val],[data-vgo]"); if (!b) return; const d = b.dataset, redo = q => { paintValue(); $(`#value ${q}`)?.focus({ preventScroll: true }) };
  if (d.val) return lbOpen(d.val, $$("#value [data-val]").map(x => x.dataset.val));
  if (d.vgo) { if (!e.target.closest("a")) { linkNav = true; location.hash = d.vgo } return }
  if ("valagain" in d) { retry(); return void valueNow() }
  if (d.vonly) { vs.only = vs.only === d.vonly ? "" : d.vonly; vs.n = 50; if (vs.only === "none") vs.tab = "cards"; return redo(`[data-vonly="${d.vonly}"]`) }
  if (d.vcur) { LS.set("pa-moneda", d.vcur); return redo(`[data-vcur="${d.vcur}"]`) }
  if (d.vtab) { vs.tab = d.vtab; vs.n = 50; if (vs.only === "none") vs.only = ""; return redo(`[data-vtab="${d.vtab}"]`) }
  if (d.vk) { vs.up = vs.k === d.vk && !vs.up; vs.k = d.vk; return redo(`[data-vk="${d.vk}"]`) }
  if ("vmore" in d) { vs.n += 200; paintValue() }
});
let lbEurT; function lbPrice(ref, prod, a) {
  const k = priceKey(ref), put = () => {
    const t = priceNow(k, true), loose = priceLoose(k); if (!t) return;
    if (priceKR(k)) { a.innerHTML = `<b>${esc(t)}</b> <span>la japonesa${loose ? ", muy variable" : ""}</span> · Cardmarket`; a.title = tr("Precio orientativo de la japonesa: Cardmarket no lo da aparte para la coreana. El enlace abre las ofertas en coreano"); return }
    if (priceUS(k)) { a.innerHTML = `<b>${esc(t)}</b> <span>en EE. UU.</span> · Cardmarket`; a.title = tr("Precio en TCGplayer, de Estados Unidos: suele ser más alto que en Cardmarket"); return }
    a.innerHTML = `<b>${esc(t)}</b>${loose ? " <span>muy variable</span> · Cardmarket" : " <span>en Cardmarket</span>"}`; a.title = loose ? "Precio muy variable: pocas ventas o muy distintas entre sí" : "Precio orientativo: media de 30 días en Cardmarket";
  };
  put(); clearTimeout(lbEurT); lbEurT = setTimeout(() => { if (lbRef === ref && !$("#lb").hidden) price(k, true, prod).then(() => { if (lbRef === ref) put() }) }, 300);
}
function lbRender(fast) {
  const ref = lbRef, [code] = ref.split(":"), c = cardOf(ref), n = countOf(ref), k = COL[c.t] || COL.C, box = $("#lbimg");
  box.style.cssText = `--c1:${k[0]};--c2:${k[1]};--tx:${k[2]}`; box.classList.toggle("miss", !n && !peek && !wlNow() && $("#vlist").hidden); box.classList.toggle("art", !!c.art);
  const foil = foilOf(ref); box.classList.toggle("holo", !!foil);
  box.classList.toggle("rainbow", ["SAR", "FUR", "UR", "HR", "Secreta"].includes(c.rg));
  const full = imgUrl(code, c, true), src = full && fast && seenUrl(code, c) || full; // pasando rápido, solo la miniatura
  if (src) { if (box.dataset.src !== src) { const th = seenUrl(code, c); box.innerHTML = `<img src="${esc(src)}" alt=""${th && th !== src ? ` style="background-image:url('${esc(th)}')"` : ""}><i class="glare"></i>`; box.dataset.src = src } }
  else { box.dataset.src = ""; box.innerHTML = `<div class="txt">${esc(c.nm)}<small>${esc(c.no + (c.sub ? " · " + c.sub : "") + " · " + c.rar)}</small><small>Sin ilustración todavía</small></div>` }
  shine(box, src ? foil : null);
  // arriba, nombre, número y rareza; debajo, set e ilustrador. El set solo enlaza si la carta es de otro (desde Buscar, la Pokédex, un álbum, los lados…)
  const here = cur?.kind === "set" && cur.code === code && !$("#album").hidden, sn = esc(setData[code]?.name || "");
  $("#lbcap").innerHTML = `<span class="lbname"><b>${esc(c.nm)}</b><small>${esc(c.no + (c.art || !c.rar || c.rar === "—" ? "" : " · " + c.rar))}</small></span><span class="lbinfo">${here ? `<span class="lbset" title="${sn}">${sn}</span>` : `<a class="lbset" title="${sn}" href="#/s/${code}${owner !== defOwner() ? "@" + owner : ""}">${sn}</a>`}${c.sub ? `<span>· ${esc(c.sub)}</span>` : ""}${c.il ? `<span class="lbil"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2.2C6.3 2.2 1.8 6.6 1.8 12s4.5 9.8 10.2 9.8c1.4 0 2.4-1 2.4-2.3 0-.6-.2-1.1-.6-1.6-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3c2.6 0 4.6-2 4.6-4.6C22.2 5.6 17.6 2.2 12 2.2zM4.9 12.2a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0zM6.9 7.6a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0zM11.7 6.2a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0zM15.9 9a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z"/></svg>${ilsOf(c).map(a => `<a href="#/il/${encodeURIComponent(ilKey(a))}">${esc(a)}</a>`).join(" + ")}</span>` : ""}</span>`;
  const auto = byCards(ref), ro = !canEdit || locked || auto, lk = canEdit && locked && !auto, t = $("#lbtog"); // con el candado puesto, su icono va en el propio botón, que está apagado
  t.innerHTML = `${lk ? '<i aria-hidden="true">🔒</i> ' : ""}<span>${auto ? "✓ Por tus cartas" : n ? "✓ La tengo" : "¡La tengo!"}</span>${n > 1 && !auto ? ` <span>×${n}</span>` : ""}`; t.title = lk ? tr("Bloqueado") : auto ? tr("Se marca solo porque hay cartas suyas") : ""; t.classList.toggle("on", n > 0); t.classList.toggle("lk", lk); t.classList.toggle("auto", auto);
  $("#lbminus").disabled = !n || ro; $("#lbplus").disabled = $("#lbtog").disabled = ro;
  lbWl(); lbAlb(); lbMarket();
  const a = $("#lblink"); if (c.jp) { a.href = "https://www.pokemon-card.com/card-search/details.php/card/" + c.jp; a.hidden = false } else a.hidden = true;
  lbSync(); lbFlags(); requestAnimationFrame(toastSpot);
}
function closeModals() { if (!$("#lb").hidden) lbClose(true); if (!$("#cv").hidden) cvClose(true) }
function modalPush() { if (!history.state?.modal) history.pushState({ modal: 1 }, "") }
// «Atrás» de Android cierra lo que esté abierto. El paso del historial de arriba suele bastar, pero Chrome se lo salta si se abrió con una pulsación larga
// sin haber tocado antes la página, y saldría de la app: CloseWatcher recibe ese «atrás» directamente donde existe
let watcher = null;
function watchBack(close) { unwatch(); if (window.CloseWatcher) try { watcher = new CloseWatcher(); watcher.onclose = () => { watcher = null; close() } } catch { } }
function unwatch() { const w = watcher; watcher = null; w?.destroy() }
function modalBack() { if (history.state?.modal) history.back() }
window.addEventListener("popstate", () => { if (!$("#lb").hidden) lbClose(true); if (!$("#cv").hidden) cvClose(true) });
let lbAt = 0;
function lbOpen(ref, list) {
  modalPush(); lbAt = Date.now();
  lbList = list || [...new Set($$("main > section:not([hidden]) .pocket[data-ref]:not(.hide)").filter(el => !el.closest(".sec.hide") && cardOf(el.dataset.ref)).map(el => el.dataset.ref))];
  lbRef = ref; lbRender(); $("#lb").hidden = false; document.body.style.overflow = "hidden"; $("#lbtog").focus(); lbSides(); lbAhead(); watchBack(() => lbClose());
}
function lbClose(fromPop) { if (fromPop !== true) return modalBack(), lbClose(true); unwatch(); $("#lb").hidden = true; document.body.style.overflow = ""; document.querySelector(`main > section:not([hidden]) [data-ref="${CSS.escape(lbRef)}"] .zoom`)?.focus({ preventScroll: true }); clearTimeout(lbT); lbRef = null; if (!$("#wlist").hidden) renderWl(); if (homeOld && !$("#home").hidden) showHome(owner); if (!$("#mine").hidden) renderMine(); if (!$("#search").hidden) searchSync(); if (!$("#award").hidden) renderAward() }
let lbT;
/* ---------- la misma carta en otros idiomas (debajo) y, en el ordenador, más cartas de ese Pokémon a los lados ---------- */
const wideLb = matchMedia("(min-width:1180px) and (min-height:560px)");
let kin = null; // { find, by: raíz → refs, dex: nº → raíces }
async function loadKin() {
  if (kin) return kin;
  const find = await loadTwins(), by = {}, dx = {}; await loadDex();
  for (const st of sets) {
    if (st.kind === "dex") continue;
    for (const c of setData[st.code].cards) {
      const r = st.code + ":" + c.id; if (canon(r) !== r) continue;
      const k = find(r); (by[k] ??= []).push(r); for (const n of c.dex || []) (dx[n] ??= new Set()).add(k);
    }
  }
  return kin = { find, by, dx };
}
const sideTile = r => { const [code] = r.split(":"), c = cardOf(r), s = setOf(r), u = imgUrl(code, c); return `<button type="button" data-side="${esc(r)}" class="${countOf(r) > 0 ? "own" : ""}" title="${esc(c.nm + " · " + s.name + " · " + c.no)}"${r === canon(lbRef) ? ' aria-current="true"' : ""}>${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : `<em>${esc(c.nm)}</em>`}<small>${s.kind ? "" : flag(s.lang) + " "}${esc(s.name)}</small></button>` };
const sameArt = ref => (kin.by[kin.find(canon(ref))] || []).slice().sort((a, b) => LANG_ORD.indexOf(langOf(a)) - LANG_ORD.indexOf(langOf(b)));
// debajo de la carta, también en el móvil: en qué idiomas existe esta ilustración, en cuáles la tienes, y un toque para saltar a esa
function lbFlags() {
  const box = $("#lbLangs"), all = kin && lbRef ? sameArt(lbRef) : [], me = lbRef && canon(lbRef);
  $$("#lb .lbside [data-side]").forEach(b => b.classList.toggle("own", countOf(b.dataset.side) > 0));
  const mon = lbRef && isMarks(me.split(":")[0]); box.classList.toggle("mine", !!mon); $("#lb").classList.toggle("lbmon", !!mon);
  if (mon) { // un Pokémon del Álbum Pokédex: debajo, las cartas suyas que tienes en los sets
    if (!kin) { box.innerHTML = ""; return }
    const m = cardOf(lbRef), n = m.dex?.[0], f = m.x && formById(+m.id.slice(1)), own = [...(kin.dx[n] || [])].flatMap(k => kin.by[k]).filter(r => countOf(r) > 0 && (!f || isForm(cardOf(r), f)));
    box.innerHTML = `<h3>${own.length ? `Cartas que tienes: ${own.length}` : "Todavía no tienes cartas de este Pokémon"}</h3>${own.length ? `<div>${own.map(sideTile).join("")}</div>` : ""}`; return;
  }
  box.innerHTML = all.length < 2 ? "" : all.map(r => { const s = setOf(r), c = cardOf(r), own = countOf(r) > 0, l = langOf(r), many = all.some(x => x !== r && langOf(x) === l);
    return `<button type="button" data-side="${esc(r)}" class="${own ? "own" : ""}"${r === me ? ' aria-current="true"' : ""} title="${esc(`${s.name} · ${c.no}`)}" aria-label="${esc(`${LANGS[l]?.[1] || l} · ${s.name} · ${c.no}`)}"><i>${flag(l)}</i>${many ? `<b>${esc(abbr(s))}</b>` : ""}${own ? "<em>✓</em>" : ""}</button>` }).join("");
}
// a los lados: a la izquierda las ilustraciones especiales de ese Pokémon, de más a menos rara; a la derecha las demás, primero las que tienes
async function lbSides() {
  const L = $("#lbL"), R = $("#lbR"), ref = lbRef; L.hidden = R.hidden = !wideLb.matches || (L.hidden && R.hidden);
  const { find, by, dx } = await loadKin(); if (lbRef !== ref || $("#lb").hidden) return;
  lbFlags(); if (!wideLb.matches) return;
  const c = cardOf(ref), key = find(canon(ref)), n = c.dex?.[0], rel = r => setOf(r).released || String(setOf(r).year || "");
  const more = [...(n && dx[n] || [])].filter(k => k !== key).map(k => by[k].find(r => countOf(r) > 0) || pick(by[k], langOf(ref))), own = (a, b) => (countOf(b) > 0) - (countOf(a) > 0);
  const top = more.filter(r => rareRank(r) < 99).sort((a, b) => rareRank(a) - rareRank(b) || own(a, b) || rel(b).localeCompare(rel(a)));
  const rest = more.filter(r => rareRank(r) === 99).sort((a, b) => own(a, b) || rel(b).localeCompare(rel(a)));
  L.hidden = !top.length; R.hidden = !more.length; if (R.hidden) { L.innerHTML = R.innerHTML = ""; return }
  await loadDex(); if (lbRef !== ref) return;
  const nm = dex.byN[n]?.es || c.nm, f = formOf(c), grid = l => `<div>${l.slice(0, 12).map(sideTile).join("")}</div>`;
  L.innerHTML = top.length ? `<h3>Ilustraciones especiales</h3>${grid(top)}` : "";
  R.innerHTML = `<h3>${esc(`Más de ${nm}`)}</h3>${grid(rest)}<a href="#/dex/${f ? f.id : n}">${esc(`Ver ficha de ${f ? f.es : nm} ›`)}</a>`;
}
// una carta del lateral ocupa el sitio de la que miras: las flechas y el slider siguen por donde ibas
$("#lb").addEventListener("click", e => {
  const b = e.target.closest("[data-side]"); if (!b) return; const r = b.dataset.side; if (r === canon(lbRef)) return;
  if (!lbList.includes(r)) { const i = lbList.indexOf(lbRef); if (i < 0) lbList = [r]; else lbList[i] = r; lbRef = r; clearTimeout(lbT); lbRender(); lbSides() } else lbGo(lbList.indexOf(r));
});
wideLb.addEventListener("change", () => { if (lbRef) lbSides() });
// Ir a la carta i de la lista. La imagen grande se pide al parar, para no descargar todas las que se pasan de largo
function lbGo(i) {
  if (!lbList[i] || lbList[i] === lbRef) return;
  lbRef = lbList[i]; lbRender(true); clearTimeout(lbT); lbT = setTimeout(() => { if (lbRef) { lbRender(); lbSides(); lbAhead() } }, 160);
}
let aheadT, ahead = []; // se guardan para que el navegador no cancele la descarga
function lbAhead() { // con la carta quieta, se piden en grande la siguiente y la anterior
  clearTimeout(aheadT); if (navigator.connection?.saveData) return;
  aheadT = setTimeout(() => { const n = lbList.length, i = lbList.indexOf(lbRef); if (i < 0 || n < 2) return; ahead = [i + 1, i - 1].map(x => { const r = lbList[(x + n) % n], c = cardOf(r), u = imgUrl(r.split(":")[0], c, true); if (!u) return null; const im = new Image(); im.src = u; return im }) }, 350);
}
function lbStep(d, wrap = true) { const n = lbList.length, i = Math.max(0, lbList.indexOf(lbRef)) + d; lbGo(wrap ? (i + n) % n : Math.min(n - 1, Math.max(0, i))) }
function lbSync() {
  const n = lbList.length, i = lbList.indexOf(lbRef), on = n > 1 && i >= 0, c = cardOf(lbRef);
  $("#lb").classList.toggle("sl", on); $("#lbsl").hidden = !on; if (!on) return;
  const r = $("#lbrange"); r.max = n; r.value = i + 1; r.setAttribute("aria-valuetext", `${c.nm} ${c.no}`);
  $("#lbtrack").style.setProperty("--p", i / (n - 1)); $("#lbpos").style.width = String(n).length * 2 + 3 + "ch"; $("#lbpos").textContent = `${i + 1} / ${n}`;
}
$("#lbx").onclick = () => lbClose();
$("#lbcopy").onclick = async () => { const c = cardOf(lbRef), t = `${c.nm} ${c.no}${setData[lbRef.split(":")[0]]?.name ? " " + setData[lbRef.split(":")[0]].name : ""}`; try { await navigator.clipboard.writeText(t); toast("Nombre copiado: " + t, false) } catch { prompt(tr("Copia el nombre:"), t) } };
/* carta suelta (Pokédex → En cartas) */
function cvOpen(img, big, cap, href, label) {
  modalPush(); $("#cvimg").innerHTML = `<img src="${esc(big || img)}" alt=""><i class="glare"></i>`; $("#cvcap").innerHTML = cap;
  $("#cvgo").href = href; $("#cvgo").textContent = label; $("#cv").hidden = false; document.body.style.overflow = "hidden"; $("#cvx").focus(); watchBack(() => cvClose());
}
function cvClose(fromPop) { if (fromPop !== true) return modalBack(), cvClose(true); unwatch(); $("#cv").hidden = true; document.body.style.overflow = "" }
$("#cvx").onclick = () => cvClose();
$("#cv").addEventListener("click", e => { if (e.target.id === "cv") cvClose() });
$("#cvgo").addEventListener("click", () => { unwatch(); $("#cv").hidden = true; document.body.style.overflow = "" });
// al soltar el dedo tras la pulsación larga, el «click» cae sobre el visor recién abierto: no debe cerrarlo
$("#lb").addEventListener("click", e => { if (lpFired && Date.now() - lbAt < 900) { lpFired = false; e.preventDefault(); e.stopPropagation() } }, true);
$("#lb").addEventListener("click", e => { if (e.target.id === "lb") lbClose() });
$("#lbprev").onclick = () => lbStep(-1); $("#lbnext").onclick = () => lbStep(1);
$("#lbtog").onclick = () => { const l = wlNow(); if (l) return wlToggle(l.id, lbRef); const c = cardOf(lbRef), n = countOf(lbRef); change(lbRef, n ? 0 : 1, n ? `${c.nm} quitada` : `¡${c.nm} ${c.no} al álbum!`) };
$("#lbplus").onclick = () => { const c = cardOf(lbRef), n = countOf(lbRef); change(lbRef, n + 1, n ? `${c.nm} repetida (×${n + 1})` : `¡${c.nm} ${c.no} al álbum!`) };
$("#lbminus").onclick = () => { const c = cardOf(lbRef), n = countOf(lbRef); if (n) change(lbRef, n - 1, `${c.nm}: quedan ${n - 1}`) };
document.addEventListener("keydown", e => { if (document.querySelector("dialog[open]")) return; if (!$("#cv").hidden && e.key === "Escape") return cvClose(); if ($("#lb").hidden) return; if (e.key === "Escape") lbClose(); else if (e.key === "ArrowLeft") { e.preventDefault(); lbStep(-1) } else if (e.key === "ArrowRight") { e.preventDefault(); lbStep(1) } });
{ // brillo holo: sigue al dedo o al ratón
  const b = $("#lbimg"), set = (x, y) => { b.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); b.style.setProperty("--my", (y * 100).toFixed(1) + "%"); b.style.setProperty("--rx", ((0.5 - y) * 14).toFixed(2) + "deg"); b.style.setProperty("--ry", ((x - 0.5) * 18).toFixed(2) + "deg") };
  b.addEventListener("pointermove", e => { const r = b.getBoundingClientRect(); b.classList.add("live"); set((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height) });
  b.addEventListener("pointerleave", () => { b.classList.remove("live"); set(.5, .5) });
}
const zoomed = () => (window.visualViewport?.scale || 1) > 1.05;
window.visualViewport?.addEventListener("resize", () => $("#lb").classList.toggle("zoomed", zoomed()));
/* gestos con un dedo: a los lados se pasa de carta (desde la carta); hacia abajo se cierra, desde cualquier sitio salvo el slider y los paneles.
   La dirección se decide al empezar y ya no cambia. Con dos dedos o con la pantalla ampliada no hay gesto: se hace zoom o se mueve */
for (const [box, close] of [[$("#lb"), () => lbClose()], [$("#cv"), () => cvClose()]]) {
  let g = null, tm;
  const pull = d => { box.classList.add("pull"); box.style.setProperty("--dy", d + "px"); box.style.setProperty("--q", Math.min(1, d / 420)) };
  const reset = () => { clearTimeout(tm); box.classList.remove("pull", "drop"); box.style.removeProperty("--dy"); box.style.removeProperty("--q") };
  const settle = () => { if (!box.classList.contains("pull")) return; box.classList.add("drop"); pull(0); tm = setTimeout(reset, 200) }; // vuelve a su sitio
  box.addEventListener("touchstart", e => {
    if (box.classList.contains("drop") && e.touches.length === 1) { g = null; return }
    if (e.touches.length > 1 || zoomed()) { if (g) settle(); g = null; return }
    if (e.target.closest(".lbtrack,.lbside")) { g = null; return }
    const t = e.touches[0]; g = { x: t.clientX, y: t.clientY, dir: "", img: !!e.target.closest("#lbimg"), flags: !!e.target.closest(".lblangs"), last: [[e.timeStamp, t.clientY]] };
  }, { passive: true });
  box.addEventListener("touchmove", e => {
    if (!g || e.touches.length > 1) return;
    const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.dir) { if (Math.hypot(dx, dy) < 10) return; g.dir = Math.abs(dy) > Math.abs(dx) * 1.2 ? "y" : "x"; g.y0 = t.clientY }
    if (e.cancelable && !(g.flags && g.dir === "x")) e.preventDefault(); // ni se mueve la página de detrás ni se recarga al tirar hacia abajo
    if (g.dir !== "y") return;
    g.last.push([e.timeStamp, t.clientY]); while (g.last.length > 2 && e.timeStamp - g.last[0][0] > 100) g.last.shift();
    pull(Math.max(0, t.clientY - g.y0));
  }, { passive: false });
  box.addEventListener("touchend", e => {
    if (!g || e.touches.length) return; const { x, y, dir, img, last } = g, t = e.changedTouches[0]; g = null;
    if (dir === "x") { const dx = t.clientX - x; if (img && Math.abs(dx) > 45) lbStep(dx < 0 ? 1 : -1); return }
    if (dir !== "y") return;
    const d = t.clientY - y, [t0, p0] = last[0], v = (t.clientY - p0) / Math.max(1, e.timeStamp - t0); // px/ms al soltar: si vuelves hacia arriba, no se cierra
    if (!(d > 90 && v > -.1) && !(d > 35 && v > .3)) return settle();
    box.classList.add("drop"); box.style.setProperty("--dy", innerHeight + "px"); box.style.setProperty("--q", 1);
    tm = setTimeout(() => { if (!box.hidden) close(); reset() }, matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 170);
  });
  box.addEventListener("touchcancel", () => { if (g) settle(); g = null });
}
{ // dos toques seguidos no amplían la pantalla. touch-action ya lo pide en el CSS; esto lo asegura en iOS
  let t0 = 0, x = 0, y = 0, multi = false; const lb = $("#lb");
  lb.addEventListener("touchstart", e => { multi = e.touches.length > 1; x = e.touches[0].clientX; y = e.touches[0].clientY }, { passive: true });
  lb.addEventListener("touchend", e => {
    if (multi || e.touches.length || e.target.closest("#lbtrack")) return;
    const t = e.changedTouches[0], quick = e.timeStamp - t0 < 400; t0 = e.timeStamp;
    if (!quick || !e.cancelable) return;
    e.preventDefault(); // también anula el «click», así que se lanza a mano
    if (Math.hypot(t.clientX - x, t.clientY - y) < 10) e.target.closest("button,a")?.click();
  }, { passive: false });
}
{ // slider: tocar la barra salta a ese punto; agarrar el botón lo arrastra desde donde está
  const tk = $("#lbtrack"), W = 28; let off = null;
  const at = e => { const r = tk.getBoundingClientRect(); return (e.clientX - r.left - W / 2) / (r.width - W) };
  const go = e => lbGo(Math.round(Math.min(1, Math.max(0, at(e) - off)) * (lbList.length - 1)));
  tk.addEventListener("pointerdown", e => {
    if (e.button || !e.isPrimary) return;
    const d = at(e) - lbList.indexOf(lbRef) / (lbList.length - 1);
    off = Math.abs(d) * (tk.clientWidth - W) < 24 ? d : 0; tk.setPointerCapture(e.pointerId); tk.classList.add("drag"); go(e);
  });
  tk.addEventListener("pointermove", e => { if (off != null && e.isPrimary) go(e) });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) tk.addEventListener(ev, () => { off = null; tk.classList.remove("drag") });
  $("#lbrange").addEventListener("input", e => lbGo(e.target.value - 1)); // teclado y lectores de pantalla
}
{ // rueda del ratón o trackpad: una carta por muesca, sin dar la vuelta al llegar al final
  let acc = 0, t0 = 0, first = true;
  $("#lb").addEventListener("wheel", e => {
    if (e.target.closest(".lbside") || e.ctrlKey) return; // los paneles se desplazan solos; pellizco del trackpad: zoom del navegador
    e.preventDefault();
    const d = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 34 : 1);
    if (e.timeStamp - t0 > 200 || d * acc < 0) { acc = 0; first = true } t0 = e.timeStamp; acc += d;
    if (Math.abs(acc) < (first ? 4 : 100)) return; // el primer gesto responde al momento; luego, una cada 100 px
    first = false; acc = 0; lbStep(Math.sign(d), false);
  }, { passive: false });
}

/* imágenes que fallan: casi siempre es un corte de un momento. Se esconde el hueco, se repite la petición, se prueba con la grande de esa carta y se
   repite una última vez. En cuanto una carga, se enseña. Si al final no hay manera, vuelve a intentarse al recuperar la conexión o al volver a pasar por ella */
const imgTry = new WeakMap(); // img → { n: intentos, url: la que se pidió primero, last: la última }
const bigFor = i => { const r = i.closest("[data-ref],[data-side]"), ref = r && (r.dataset.ref || r.dataset.side), c = ref && cardOf(ref); return c ? imgUrl(ref.split(":")[0], c, true) : "" };
document.addEventListener("error", e => {
  const i = e.target; if (i.tagName !== "IMG" || !i.getAttribute("src")) return;
  const m = i.getAttribute("src"); // la intermedia no llega: la miniatura de siempre
  if (i.dataset.src && m !== i.dataset.src && m === midUrl(i.dataset.src)) { midBad.add(m); midSeen.delete(m); i.src = i.dataset.src; return }
  i.style.visibility = "hidden";
  let t = imgTry.get(i); if (!t || i.src !== t.last) imgTry.set(i, t = { n: 0, url: i.src });
  t.last = i.src; const n = t.n++;
  if (n > 2) {
    const c = i.closest("#lbimg") && lbRef && cardOf(lbRef), th = c && imgUrl(lbRef.split(":")[0], c); // la grande no llega: al menos, la pequeña
    if (th && new URL(th, location.href).href !== t.url) i.src = th; else i.dataset.bad = t.url;
    return;
  }
  const next = n === 1 && bigFor(i) || t.url;
  setTimeout(() => { if (!i.isConnected || !i.hasAttribute("src") || i.src !== t.last) return; i.src = next; t.last = i.src }, [1200, 300, 8000][n]);
}, true);
document.addEventListener("load", e => { const i = e.target; if (i.tagName !== "IMG") return; const m = i.dataset.src && i.getAttribute("src"); if (m && m !== i.dataset.src && m === midUrl(i.dataset.src)) midSeen.add(m); i.style.visibility = ""; delete i.dataset.bad; imgTry.delete(i) }, true);
window.addEventListener("online", () => { midBad.clear(); $$("img[data-bad]").forEach(i => { const u = i.dataset.bad; delete i.dataset.bad; imgTry.delete(i); i.src = u }) });
boot();

// Precio orientativo de una carta (escáner y carta en grande): media de 30 días en Cardmarket, pedida a TCGdex en el momento.
// Es un extra: si no hay conexión, TCGdex falla o la carta no tiene precio, no se enseña nada ni se avisa.
// Lo último que se supo se guarda en este dispositivo (pa-precios): vale un día y, si luego no se puede preguntar, hasta 30.
import { UI } from "../i18n.js?v=181";
const LS = "pa-precios", DAY = 864e5, OLD = 30 * DAY, MAX = 1500, WAIT = 5000, REST = 30e3;
let got = {}; try { got = JSON.parse(localStorage.getItem(LS)) || {} } catch { } // {"set:id": [cuándo, euros o 0 si no tiene, hasta, 1 si son dólares, media de 7 días]}; con «hasta», las medias no se ponen de acuerdo y se enseña el tramo
const save = () => { try { localStorage.setItem(LS, JSON.stringify(Object.fromEntries(Object.entries(got).sort((a, b) => b[1][0] - a[1][0]).slice(0, MAX)))) } catch { } };
const known = (k, age) => { const g = got[k]; return Array.isArray(g) && Date.now() - g[0] < age ? g : null };
const money = (n, d, cur = "EUR") => n.toLocaleString(UI, { style: "currency", currency: cur, currencyDisplay: "narrowSymbol", minimumFractionDigits: d, maximumFractionDigits: d });
const text = g => { if (!(g?.[1] > 0)) return ""; if (g[3]) return "≈ " + money(g[1], g[1] < 100 ? 2 : 0, "USD"); if (!(g[2] > 0)) return "≈ " + money(g[1], g[1] < 100 ? 2 : 0); const d = g[1] < 10 ? 2 : 0, a = money(g[1], d); return (UI === "es" ? a.replace(/\s*€/, "") : a) + "–" + money(g[2], d) };
export const priceLoose = k => known(k, OLD)?.[2] > 0; // precio muy variable: pocas ventas o muy distintas
export const priceUS = k => !!known(k, OLD)?.[3]; // en dólares, de TCGplayer: TCGdex no tiene bien el de Cardmarket
export const priceKR = k => /^\w+kr:/.test(k); // coreana: Cardmarket la tiene en la ficha de su gemela japonesa, y el precio es el de esa ficha
export const priceNow = (k, bare) => { const t = text(known(k, OLD)); return t && !bare && priceKR(k) ? t + " (JP)" : t }; // lo que ya se sabe, sin esperar

let map; // sets/tcg.json (mktcg.py): dónde está cada set en TCGdex. Las coreanas apuntan a su gemela japonesa (mktcgkr.mjs); las chinas no están: no tienen precio
const ids = () => map ||= fetch(new URL("../sets/tcg.json?v=181", import.meta.url)).then(r => r.ok ? r.json() : Promise.reject()).catch(() => { map = null; return {} });
const LOOSE = 1.5; // de 30 días, de 7 y tendencia: si la mayor pasa de la menor por esto, no se da una cifra sola
const API = "https://api.tcgdex.net/v2/";
async function where(k) { // [idioma, carta, ¿dólares?] en TCGdex. En tcg.json, «$»: solo vale su precio de TCGplayer (el de Cardmarket falta o es el de otra versión)
  const [code, id] = k.split(":"), s = (await ids())[code]; if (!s) return;
  const [lang, set, pad, other = {}] = s, v = other[id] ?? (/^\d+$/.test(id) ? id.padStart(pad, "0") : id), us = v && v[0] === "$", n = us ? v.slice(1) : v;
  return n ? [lang, n[0] === "=" ? n.slice(1) : set + "-" + n, us] : undefined;
}
async function ask(k, prod) {
  const w = await where(k); if (!w) return;
  const r = await fetch(`${API}${w[0]}/cards/${encodeURIComponent(w[1])}`, { signal: AbortSignal.timeout(WAIT), referrerPolicy: "no-referrer" });
  if (!r.ok && r.status !== 404) throw 0;
  const c = r.ok ? await r.json() : {};
  if (w[2]) { const t = c.pricing?.tcgplayer || {}, usd = ["normal", "holofoil", "unlimited", "unlimited-holofoil"].map(x => t[x]?.marketPrice).find(x => x > 0) || 0; got[k] = [Date.now(), usd, 0, 1]; return save() }
  const all = [c.pricing, ...(c.variants_detailed || []).map(v => v.pricing)].map(x => x?.cardmarket).filter(x => x?.unit === "EUR");
  const p = prod ? all.find(x => x.idProduct === prod) : all[0], eur = +(p?.avg30 || p?.trend) || 0, v = [p?.avg30, p?.avg7, p?.trend].filter(x => x > 0), lo = Math.min(...v), hi = Math.max(...v);
  got[k] = eur > 0 ? hi >= 1 && hi > lo * LOOSE ? [Date.now(), lo, hi] : [Date.now(), eur, 0, 0, +p.avg7 || 0] : [Date.now(), 0]; save();
}
// De una en una y sin prisa (la recién escaneada, antes que las demás); tras un fallo se descansa un rato en vez de insistir con cada carta
const line = [], busy = new Map(); let on = false, rest = 0;
async function work() {
  if (on) return; on = true;
  for (let x; x = line.shift();) { if (Date.now() > rest && navigator.onLine !== false) try { await ask(x.k, x.prod) } catch { rest = Date.now() + REST } busy.delete(x.k); x.ok(priceNow(x.k)) }
  on = false;
}
export function price(k, first, prod) { // prod: número de producto de Cardmarket, si se sabe; si TCGdex no trae ese, no hay precio
  if (known(k, DAY)) return Promise.resolve(priceNow(k));
  if (!busy.has(k)) busy.set(k, new Promise(ok => { line.push({ k, ok, prod }) })); // la que ya se está pidiendo no está en line
  if (first) { const i = line.findIndex(x => x.k === k); if (i > 0) line.unshift(...line.splice(i, 1)) }
  work(); return busy.get(k);
}
export const priceTag = k => `<span class="eur" data-eur="${k.replace(/[&<>"]/g, "")}" title="${priceKR(k) ? "Precio orientativo de la japonesa" : "Precio orientativo"}">${priceNow(k)}</span>`;
export const fillPrices = root => root.querySelectorAll("[data-eur]").forEach(async el => { const t = await price(el.dataset.eur); if (t && el.isConnected && el.textContent !== t) el.textContent = t });

/* ---------- ordenar por precio ---------- */
// Pedir cientos de cartas de una en una sería lento y abusar de TCGdex. Su lista no da precios, pero sí deja filtrar por ellos («de estas cartas, ¿cuáles pasan
// de 3 €?»): partiendo por la mitad, con pocas peticiones se sabe el tramo de cada una. Luego solo se pide el precio exacto de las más caras.
const STEP = [.01, .1, .2, .5, 1, 2, 3, 5, 10, 20, 50, 100, 200], LB = "pa-tramos", EACH = 100, TOP = 40, FROM = 7; // FROM: desde 5 €
let band = {}; try { band = JSON.parse(localStorage.getItem(LB)) || {} } catch { } // {"set:id": [cuándo, tramo o -1 si no tiene precio]}
const bandOf = (k, age) => { const b = band[k]; return Array.isArray(b) && Date.now() - b[0] < age ? b[1] : null };
const best = k => { const g = known(k, DAY); if (g) return { g }; const b = bandOf(k, DAY); if (b !== null) return { b }; const o = known(k, OLD); return o ? { g: o } : { b: bandOf(k, OLD) } };
const USA = 1.6; // dólares en TCGplayer por cada euro en Cardmarket (mediana de 466 cartas, dic 2026): solo para ordenar
export const priceVal = k => { const { g, b } = best(k); return g ? g[3] ? g[1] / USA : g[2] > 0 ? Math.sqrt(g[1] * g[2]) : g[1] : b !== null && b >= 0 ? Math.sqrt(STEP[b] * (STEP[b + 1] || STEP[b] * 2)) : 0 }; // para ordenar; 0: sin precio
export function priceMark(k) { // para la etiqueta de la carta: precio exacto, tramo muy variable (↕) o tramo aproximado
  const { g, b } = best(k); if (g) return g[2] > 0 ? "↕ " + text(g) : text(g).replace("≈ ", "");
  if (b === null || b < 0) return "";
  const lo = STEP[b], hi = STEP[b + 1]; if (!hi) return "> " + money(lo, 0); if (!b) return "< " + money(hi, 2);
  const d = hi > 1 ? 0 : 2, a = money(lo, d); return (UI === "es" ? a.replace(/\s*€/, "") : a) + "–" + money(hi, d);
}
// Valor de la colección: { eur } o { usd }; est: estimado (solo se sabe el tramo o es muy variable). 0 si se sabe que no tiene precio y null si aún no se ha mirado
export const worth = k => { const { g, b } = best(k); if (g?.[3]) return g[1] > 0 ? { usd: g[1] } : 0; return g || b !== null ? (g ? g[1] > 0 : b >= 0) ? { eur: priceVal(k), est: !g || g[2] > 0 } : 0 : null };
// Cuánto cambia la media de esta semana frente a la del mes (0,04 = +4 %). null si no se sabe; tampoco en las de menos de 1 €, donde un céntimo ya parece mucho
export const drift = k => { const g = known(k, OLD); return g && !g[3] && !g[2] && g[1] >= 1 && g[4] > 0 ? g[4] / g[1] - 1 : null };
export const retry = () => { rest = 0 }; // lo pide una persona: no se espera al descanso tras un fallo
export const hasPrice = async k => !!await where(k); // si TCGdex puede tener su precio
export const cash = (n, cur, d = n < 10 ? 2 : 0) => money(n, d, cur); // sumas: sin céntimos, que son aproximadas
// Las que tienen precio y pasan de min, de una lista de cartas. notnull va primero: sin él, una carta sin precio de Cardmarket deja colgada la petición
async function over(lang, list, min) {
  const r = await fetch(`${API}${lang}/cards?id=eq:${encodeURIComponent(list.join("|"))}&pricing.cardmarket=notnull:&pricing.cardmarket.avg30=gte:${min}`, { signal: AbortSignal.timeout(WAIT * 2), referrerPolicy: "no-referrer" });
  if (!r.ok) throw 0; return new Set((await r.json()).map(c => c.id));
}
// items: [{ k, prod }]. alive(): si se sigue mirando. step(): hay algo nuevo que enseñar. Nunca falla: lo que no se sepa se queda sin precio
// age: hasta cuándo vale lo guardado. top y usd: cuántas exactas se piden, en euros y en dólares. prog(0-1): cuánto va de los tramos
export async function rank(items, alive, step, { age = DAY, top: TOPN = TOP, usd: USDN = 60, prog = () => { } } = {}) {
  const all = [...new Map(items.map(x => [x.k, x])).values()], keys = new Map(), jobs = new Map(); let fails = 0, news = false, seen = 0; const usa = [];
  const put = (lang, lo, hi, id) => { const j = lang + " " + lo + " " + hi; if (!jobs.has(j)) jobs.set(j, []); jobs.get(j).push(id) };
  const ok = () => alive() && fails < 2 && Date.now() > rest && navigator.onLine !== false;
  if (!ok()) return;
  for (const { k } of all) {
    if (known(k, age) || bandOf(k, age) !== null) continue;
    const w = await where(k); if (!w) continue; if (w[2]) { usa.push({ k }); continue }
    const j = w[0] + " " + w[1]; if (keys.has(j)) keys.get(j).push(k); else { keys.set(j, [k]); put(w[0], -1, STEP.length, w[1]) }
  }
  const steps = keys.size * Math.log2(STEP.length + 1);
  while (jobs.size && ok()) { // por niveles, con tres peticiones a la vez
    const todo = [];
    for (const [j, list] of jobs) {
      const [lang, a, b] = j.split(" "), lo = +a, hi = +b;
      if (hi - lo < 2) { for (const id of list) for (const k of keys.get(lang + " " + id)) band[k] = [Date.now(), lo]; news = true; continue }
      for (let i = 0; i < list.length; i += EACH) todo.push({ lang, lo, hi, mid: (lo + hi) >> 1, part: list.slice(i, i + EACH) });
    }
    jobs.clear();
    await Promise.all([1, 2, 3].map(async () => {
      for (let x; ok() && (x = todo.shift());) {
        const { lang, lo, hi, mid, part } = x;
        try { const yes = await over(lang, part, STEP[mid]); fails = 0; prog(Math.min(1, (seen += part.length) / steps)); for (const id of part) yes.has(id) ? put(lang, mid, hi, id) : put(lang, lo, mid, id) } catch { fails++ }
      }
    }));
  }
  if (fails > 1) rest = Date.now() + REST;
  if (news) { try { localStorage.setItem(LB, JSON.stringify(Object.fromEntries(Object.entries(band).sort((a, b) => b[1][0] - a[1][0]).slice(0, 8000)))) } catch { } await step(); news = false }
  // exactas: las más caras y unas pocas que la lista da sin precio, por si lo tiene otra versión de la carta
  const top = all.filter(x => priceVal(x.k) >= STEP[FROM]).sort((a, b) => priceVal(b.k) - priceVal(a.k)).slice(0, TOPN), none = all.filter(x => x.prod && bandOf(x.k, age) === -1 && !known(x.k, age)).slice(0, 10);
  for (const x of [...usa.slice(0, USDN), ...top, ...none]) { if (!ok()) break; if (!known(x.k, age)) { await price(x.k, false, x.prod); news ||= !!known(x.k, DAY) } }
  if (news) await step();
}

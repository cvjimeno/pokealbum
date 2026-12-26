// Precio orientativo de una carta (escáner y carta en grande): media de 30 días en Cardmarket, pedida a TCGdex en el momento.
// Es un extra: si no hay conexión, TCGdex falla o la carta no tiene precio, no se enseña nada ni se avisa.
// Lo último que se supo se guarda en este dispositivo (pa-precios): vale un día y, si luego no se puede preguntar, hasta 30.
import { UI } from "../i18n.js?v=103";
const LS = "pa-precios", DAY = 864e5, OLD = 30 * DAY, MAX = 400, WAIT = 5000, REST = 30e3;
let got = {}; try { got = JSON.parse(localStorage.getItem(LS)) || {} } catch { } // {"set:id": [cuándo, euros o 0 si no tiene, hasta]}; con «hasta», las medias no se ponen de acuerdo y se enseña el tramo
const save = () => { try { localStorage.setItem(LS, JSON.stringify(Object.fromEntries(Object.entries(got).sort((a, b) => b[1][0] - a[1][0]).slice(0, MAX)))) } catch { } };
const known = (k, age) => { const g = got[k]; return Array.isArray(g) && Date.now() - g[0] < age ? g : null };
const money = (n, d) => n.toLocaleString(UI, { style: "currency", currency: "EUR", minimumFractionDigits: d, maximumFractionDigits: d });
const text = g => { if (!(g?.[1] > 0)) return ""; if (!(g[2] > 0)) return "≈ " + money(g[1], g[1] < 100 ? 2 : 0); const d = g[1] < 10 ? 2 : 0, a = money(g[1], d); return (UI === "es" ? a.replace(/\s*€/, "") : a) + "–" + money(g[2], d) };
export const priceLoose = k => known(k, OLD)?.[2] > 0; // precio muy variable: pocas ventas o muy distintas
export const priceNow = k => text(known(k, OLD)); // lo que ya se sabe, sin esperar

let map; // sets/tcg.json (mktcg.py): dónde está cada set en TCGdex. Las coreanas y las chinas no están: no tienen precio
const ids = () => map ||= fetch(new URL("../sets/tcg.json?v=103", import.meta.url)).then(r => r.ok ? r.json() : Promise.reject()).catch(() => { map = null; return {} });
const LOOSE = 1.5; // de 30 días, de 7 y tendencia: si la mayor pasa de la menor por esto, no se da una cifra sola
async function ask(k, prod) {
  const [code, id] = k.split(":"), s = (await ids())[code]; if (!s) return;
  const [lang, set, pad, other = {}] = s, n = other[id] ?? (/^\d+$/.test(id) ? id.padStart(pad, "0") : id); if (!n) return;
  const r = await fetch(`https://api.tcgdex.net/v2/${lang}/cards/${encodeURIComponent(n[0] === "=" ? n.slice(1) : set + "-" + n)}`, { signal: AbortSignal.timeout(WAIT), referrerPolicy: "no-referrer" });
  if (!r.ok && r.status !== 404) throw 0;
  const c = r.ok ? await r.json() : {}, all = [c.pricing, ...(c.variants_detailed || []).map(v => v.pricing)].map(x => x?.cardmarket).filter(x => x?.unit === "EUR");
  const p = prod ? all.find(x => x.idProduct === prod) : all[0], eur = +(p?.avg30 || p?.trend) || 0, v = [p?.avg30, p?.avg7, p?.trend].filter(x => x > 0), lo = Math.min(...v), hi = Math.max(...v);
  got[k] = eur > 0 ? hi >= 1 && hi > lo * LOOSE ? [Date.now(), lo, hi] : [Date.now(), eur] : [Date.now(), 0]; save();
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
export const priceTag = k => `<span class="eur" data-eur="${k.replace(/[&<>"]/g, "")}" title="Precio orientativo: media de 30 días en Cardmarket">${priceNow(k)}</span>`;
export const fillPrices = root => root.querySelectorAll("[data-eur]").forEach(async el => { const t = await price(el.dataset.eur); if (t && el.isConnected && el.textContent !== t) el.textContent = t });

// Precio orientativo de una carta escaneada: media de 30 días en Cardmarket, pedida a TCGdex en el momento.
// Es un extra: si no hay conexión, TCGdex falla o la carta no tiene precio, no se enseña nada ni se avisa.
// Lo último que se supo se guarda en este dispositivo (pa-precios): vale un día y, si luego no se puede preguntar, hasta 30.
import { UI } from "../i18n.js?v=95";
const LS = "pa-precios", DAY = 864e5, OLD = 30 * DAY, MAX = 400, WAIT = 5000, REST = 30e3;
let got = {}; try { got = JSON.parse(localStorage.getItem(LS)) || {} } catch { } // {"set:id": [cuándo, euros o 0 si no tiene]}
const save = () => { try { localStorage.setItem(LS, JSON.stringify(Object.fromEntries(Object.entries(got).sort((a, b) => b[1][0] - a[1][0]).slice(0, MAX)))) } catch { } };
const known = (k, age) => { const g = got[k]; return Array.isArray(g) && Date.now() - g[0] < age ? g : null };
const text = g => g?.[1] > 0 ? "≈ " + g[1].toLocaleString(UI, { style: "currency", currency: "EUR" }) : "";
export const priceNow = k => text(known(k, OLD)); // lo que ya se sabe, sin esperar

let map; // sets/tcg.json (mktcg.py): dónde está cada set en TCGdex. Las coreanas y las chinas no están: no tienen precio
const ids = () => map ||= fetch(new URL("../sets/tcg.json?v=95", import.meta.url)).then(r => r.ok ? r.json() : Promise.reject()).catch(() => { map = null; return {} });
async function ask(k) {
  const [code, id] = k.split(":"), s = (await ids())[code]; if (!s) return;
  const [lang, set, pad, other = {}] = s, n = other[id] ?? (/^\d+$/.test(id) ? id.padStart(pad, "0") : id); if (!n) return;
  const r = await fetch(`https://api.tcgdex.net/v2/${lang}/cards/${encodeURIComponent(set + "-" + n)}`, { signal: AbortSignal.timeout(WAIT), referrerPolicy: "no-referrer" });
  if (!r.ok && r.status !== 404) throw 0;
  const c = r.ok ? await r.json() : {}, p = c.pricing?.cardmarket || c.variants_detailed?.find(v => v.pricing?.cardmarket)?.pricing.cardmarket, eur = p?.unit === "EUR" ? +(p.avg30 || p.trend) : 0;
  got[k] = [Date.now(), eur > 0 ? eur : 0]; save();
}
// De una en una y sin prisa (la recién escaneada, antes que las demás); tras un fallo se descansa un rato en vez de insistir con cada carta
const line = [], busy = new Map(); let on = false, rest = 0;
async function work() {
  if (on) return; on = true;
  for (let x; x = line.shift();) { if (Date.now() > rest && navigator.onLine !== false) try { await ask(x.k) } catch { rest = Date.now() + REST } busy.delete(x.k); x.ok(priceNow(x.k)) }
  on = false;
}
export function price(k, first) {
  if (known(k, DAY)) return Promise.resolve(priceNow(k));
  if (!busy.has(k)) busy.set(k, new Promise(ok => { line.push({ k, ok }) })); // la que ya se está pidiendo no está en line
  if (first) { const i = line.findIndex(x => x.k === k); if (i > 0) line.unshift(...line.splice(i, 1)) }
  work(); return busy.get(k);
}
export const priceTag = k => `<span class="eur" data-eur="${k.replace(/[&<>"]/g, "")}" title="Precio orientativo: media de 30 días en Cardmarket">${priceNow(k)}</span>`;
export const fillPrices = root => root.querySelectorAll("[data-eur]").forEach(async el => { const t = await price(el.dataset.eur); if (t && el.isConnected && el.textContent !== t) el.textContent = t });

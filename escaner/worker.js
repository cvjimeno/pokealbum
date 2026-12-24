// Compara fuera del hilo principal para que la cámara no se congele.
import { parseIndex, recognize } from "./core.js";
let idx, langs;
const ready = Promise.all([fetch("cartas.json?v=1").then(r => r.json()), fetch("huellas.bin?v=1").then(r => { if (!r.ok) throw new Error("huellas " + r.status); return r.arrayBuffer() })])
  .then(([c, b]) => { idx = parseIndex(b, c.cards); langs = c.cards.map(([s]) => c.sets[s][1]); postMessage({ ready: true }) })
  .catch(e => postMessage({ error: String(e.message || e) }));
onmessage = async ({ data: { id, crops, lang } }) => {
  await ready; if (!idx) return;
  let best = null; const t = performance.now();
  for (const [n, img] of crops.entries()) { const r = recognize(img, idx, lang ? i => langs[i] === lang : undefined); if (r && !(best?.score >= r.score)) best = { ...r, n } }
  const tops = best?.top.map(t => ({ ...t, i: idx.twins.get(t.art) }));
  postMessage({ id, ms: performance.now() - t, r: best && { ...best, top: tops } });
};

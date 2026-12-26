// Compara fuera del hilo principal para que la cámara no se congele.
import { parseFoot, parseIndex, recognize } from "./core.js?v=4";
let idx, langs, last = null, lastZ = 0; // last: recuadro del fotograma anterior, para seguir la carta sin temblores
const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u.split("?")[0] + " " + r.status); return r };
const ready = Promise.all([get("cartas.json?v=3").then(r => r.json()), get("huellas.bin?v=3").then(r => r.arrayBuffer())])
  .then(([c, b]) => { idx = parseIndex(b, c.cards.map(x => x[6])); langs = c.cards.map(([s]) => c.sets[s][1]); postMessage({ ready: true }); get("pie.bin?v=2").then(r => r.arrayBuffer()).then(b => { idx.foot = parseFoot(b) }).catch(() => { }) }) // sin el pie funciona igual, pero duda más entre sets
  .catch(e => postMessage({ error: String(e.message || e) }));
onmessage = async ({ data: { id, crops, lang, track } }) => {
  await ready; if (!idx) return;
  if (track !== lastZ) last = null; lastZ = track; // track: zoom del recorte; al cambiar, el recuadro anterior no vale
  let best = null; const t = performance.now(), ok = lang ? i => langs[i] === lang : undefined;
  for (const [n, img] of crops.entries()) { const r = recognize(img, idx, ok, track ? last : null); if (!best || r.score > best.score) best = { ...r, n } }
  last = track && best.score > .7 ? best.q : null;
  postMessage({ id, ms: performance.now() - t, r: best });
};

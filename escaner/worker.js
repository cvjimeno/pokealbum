// Compara fuera del hilo principal para que la cámara no se congele.
import { NAME, parseIndex, parsePatch, PIE, recognize } from "./core.js?v=6";
let idx, langs, last = null, lastZ = 0; // last: recuadro del fotograma anterior, para seguir la carta sin temblores
const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u.split("?")[0] + " " + r.status); return r };
const ready = Promise.all([get("cartas.json?v=9").then(r => r.json()), get("huellas.bin?v=8").then(r => r.arrayBuffer())])
  .then(([c, b]) => { idx = parseIndex(b, c.cards.map(x => x[6])); idx.langs = langs = c.cards.map(([s]) => c.sets[s][1]); postMessage({ ready: true }); for (const [f, k, Z] of [["pie.bin?v=6", "foot", PIE], ["nombre.bin?v=2", "name", NAME]]) get(f).then(r => r.arrayBuffer()).then(b => { idx[k] = parsePatch(b, Z) }).catch(() => { }) }) // sin ellos funciona igual, pero duda más entre sets y con el chino
  .catch(e => postMessage({ error: String(e.message || e) }));
onmessage = async ({ data: { id, crops, lang, track, prev, quick } }) => {
  await ready; if (!idx) return;
  const only = lang ? i => langs[i] === lang : undefined;
  if (prev !== undefined) return postMessage({ id, r: recognize(crops[0], idx, only, prev, quick) }); // binder: un hueco, con su recuadro anterior (o null)
  if (track !== lastZ) last = null; lastZ = track; // track: zoom del recorte; al cambiar, el recuadro anterior no vale
  let best = null; const t = performance.now();
  for (const [n, img] of crops.entries()) { const r = recognize(img, idx, only, track ? last : null); if (!best || r.score > best.score) best = { ...r, n } }
  last = track && best.score > .7 ? best.q : null;
  postMessage({ id, ms: performance.now() - t, r: best });
};

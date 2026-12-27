// Hoja de binder: dónde cae cada carta de una rejilla de cols × rows. Sin DOM, para poder probarlo fuera de la página.
// Medidas en las unidades de la imagen que se ve (CW × CH).
import { CW, CH, GW, GH } from "./core.js?v=5";
const GX = 6, GY = 5, PAD = 13; // separación entre cartas (mm, con 63 × 88 de carta) y margen de la imagen
export const parseGrid = s => { const m = /^([2-4])x([2-4])$/.exec(s || ""); return m && { cols: +m[1], rows: +m[2] } };
// Huecos de la rejilla de guía, de izquierda a derecha y de arriba abajo: centro y ancho de cada carta
export function cells({ cols, rows }) {
  const W = cols * 63 + (cols - 1) * GX, H = rows * 88 + (rows - 1) * GY, k = Math.min((CW - 2 * PAD) / W, (CH - 2 * PAD) / H), out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ c, r, x: CW / 2 + k * (c * (63 + GX) + 31.5 - W / 2), y: CH / 2 + k * (r * (88 + GY) + 44 - H / 2), w: k * 63 });
  return out;
}
// Recorte que se analiza alrededor de un hueco, y paso de sus coordenadas a las de la imagen
export const area = ({ x, y, w }, z = 1) => { const k = w / GW * z; return [x - CW * k / 2, y - CH * k / 2, CW * k, CH * k] };
export const toPage = (q, cell, z = 1) => { const [x0, y0, w] = area(cell, z), k = w / CW; return q.map(([x, y]) => [x0 + x * k, y0 + y * k]) };
export const toCell = (q, cell, z = 1) => { const [x0, y0, w] = area(cell, z), k = w / CW; return q.map(([x, y]) => [(x - x0) / k, (y - y0) / k]) };
export const middle = q => [(q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4];
const side = (q, a, b) => Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1]);
export const widthOf = q => (side(q, 0, 1) + side(q, 3, 2)) / 4 + (side(q, 0, 3) + side(q, 1, 2)) / 4 * GW / GH;
// Con las cartas ya encontradas se deduce dónde están las demás, aunque la hoja esté girada, lejos o en perspectiva.
// found: {índice: cuadrilátero en la imagen}. Ajuste lineal del desplazamiento de cada carta respecto a la guía, que tira hacia la guía si hay pocas.
export function predict(base, found) {
  const F = Object.entries(found).map(([i, q]) => { const g = base[i], [x, y] = middle(q); return { u: (g.x - CW / 2) / CW, v: (g.y - CH / 2) / CH, d: [x - g.x, y - g.y, widthOf(q) - g.w] } });
  if (!F.length) return base;
  const M = [[.05, 0, 0], [0, .01, 0], [0, 0, .01]], B = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const { u, v, d } of F) { const f = [1, u, v]; for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) M[a][b] += f[a] * f[b]; for (let k = 0; k < 3; k++) B[a][k] += f[a] * d[k] } }
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = 0; j < 3; j++) { M[r][j] -= k * M[c][j]; B[r][j] -= k * B[c][j] } } // definida positiva: no hace falta pivotar
  return base.map(g => { const f = [1, (g.x - CW / 2) / CW, (g.y - CH / 2) / CH], o = k => f.reduce((s, z, a) => s + z * B[a][k] / M[a][a], 0); return { ...g, x: g.x + o(0), y: g.y + o(1), w: g.w + Math.max(-.25 * g.w, Math.min(.25 * g.w, o(2))) } });
}
// ¿Tiene sentido el recuadro encontrado para ese hueco? Fuera los que se han ido a la carta de al lado o tienen otro tamaño
export const fits = (q, cell) => { const [x, y] = middle(q), w = widthOf(q); return Math.abs(x - cell.x) < cell.w * .3 && Math.abs(y - cell.y) < cell.w * .4 && w > cell.w * .78 && w < cell.w * 1.25 };

/* ---------- qué se ha visto en cada hueco ---------- */
// Un hueco pasa por: vacío → visto (art) → seguro (lock) → apuntado (noted). La hoja se apunta entera, no carta a carta: mientras
// se encuadra, una carta puede verse en el hueco de al lado. settled(c): si las lecturas de un hueco bastan para darlo por seguro.
const empty = () => ({ art: 0, hits: 0, acc: {}, r: null, lock: false, noted: false, was: 0, next: null, miss: 0, tries: 0, at: 0, snap: null });
export function sheet(n, settled, read) { // read(acc, r): añade una lectura a las anteriores
  const S = { cells: Array.from({ length: n }, empty), lastLock: 0, lastChg: -1e9, last: [], turned: 0 }, chg = new Set();
  const take = (c, art, r) => { Object.assign(c, { art, hits: 0, acc: {}, lock: false, noted: false, next: null, miss: 0, tries: 0, snap: null }); more(c, r) };
  const more = (c, r) => { c.hits++; c.r = r; read(c.acc, r) };
  // más de la mitad de las cartas ya no son las que eran: es otra hoja, y lo que quede de la anterior se olvida
  const changed = (i, now) => { chg.add(i); S.lastChg = now; if (chg.size * 2 > S.cells.filter((c, k) => c.lock || chg.has(k)).length) { S.cells.forEach((c, k) => { if (!chg.has(k)) Object.assign(c, empty()); c.was = 0 }); chg.clear(); S.turned++ } };
  S.see = (i, art, r, now) => {
    const c = S.cells[i]; c.at = now;
    if (!art) { c.miss++; c.tries++; c.next = null; if (c.lock && c.miss >= 5) { const was = c.noted ? c.art : 0; Object.assign(c, empty(), { was, at: now }); changed(i, now) } return }
    c.miss = 0;
    if (c.art === art) { c.next = null; if (c.noted) return; more(c, r) }
    else if (!c.lock) take(c, art, r);
    else { if (c.next?.art !== art) { c.next = { art, r }; return } const first = c.next.r; take(c, art, first); more(c, r); changed(i, now) } // dos lecturas seguidas de otra carta
    if (!c.lock && settled(c)) { c.lock = true; S.lastLock = now }
  };
  // Cartas que toca apuntar ahora ([] si aún no). Con huecos sin reconocer, espera a haberlos mirado varias veces
  S.due = now => {
    const fresh = S.cells.filter(c => c.lock && !c.noted), rest = S.cells.filter(c => !c.lock);
    if (!fresh.length || rest.length && !(now - S.lastLock > 3500 && rest.every(c => c.tries >= 4))) return { add: [], again: false };
    if (rest.length + chg.size && now - S.lastChg < 2500) return { add: [], again: false }; // se está pasando la hoja: puede que falten por cambiar más
    // la misma hoja otra vez (se apartó el móvil, o la rejilla quedó corrida un hueco): no se apunta dos veces
    const bag = [...S.last], known = fresh.filter(c => { const k = bag.indexOf(c.art); if (k >= 0) bag.splice(k, 1); return k >= 0 }), same = known.length >= fresh.length * .6;
    const add = fresh.filter(c => !(same && known.includes(c)) && c.was !== c.art); fresh.forEach(c => c.noted = true);
    S.last = S.cells.filter(c => c.lock).map(c => c.art); chg.clear(); return { add, again: !add.length };
  };
  S.forget = () => { S.last = []; S.cells.forEach((c, i) => S.cells[i] = empty()); chg.clear() };
  // Siguiente hueco por mirar: el que lleva más tiempo sin mirarse. Mientras se lee una hoja, los que ya están seguros van una de cada cuatro veces;
  // con la hoja apuntada, todos por igual y primero los que parecen haber cambiado, para enterarse pronto de que se ha pasado
  let turn = 0; S.pick = busy => {
    const free = S.cells.map((c, i) => [c, i]).filter(([, i]) => !busy.has(i)), a = free.filter(([c]) => !c.lock), b = free.filter(([c]) => c.lock), hot = b.filter(([c]) => c.next), l = hot.length ? hot : b.some(([c]) => c.noted) ? free : b.length && (!a.length || ++turn % 4 === 0) ? b : a;
    return l.sort((x, y) => x[0].at - y[0].at)[0]?.[1] ?? -1;
  };
  return S;
}

/* ---------- movimiento de la mano ---------- */
// Cuánto se ha desplazado la imagen entre dos miniaturas en gris de w × h (en sus píxeles): así los recuadros siguen a la hoja sin esperar a otra lectura
export function shift(a, b, w, h, R = 6) {
  const cost = (dx, dy) => { let s = 0, n = 0; for (let y = R; y < h - R; y += 2) for (let x = R + (y >> 1 & 1); x < w - R; x += 2) { const e = a[y * w + x] - b[(y + dy) * w + x + dx]; s += e < 0 ? -e : e; n++ } return s / n };
  let best = [cost(0, 0), 0, 0]; const still = best[0]; if (still < 1.5) return { x: 0, y: 0, d: still };
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const c = cost(dx, dy); if (c < best[0]) best = [c, dx, dy] }
  const [c, x, y] = best, sub = (m, p) => m + p - 2 * c > 0 ? (m - p) / (2 * (m + p - 2 * c)) : 0;
  return { x: x + (Math.abs(x) < R ? sub(cost(x - 1, y), cost(x + 1, y)) : 0), y: y + (Math.abs(y) < R ? sub(cost(x, y - 1), cost(x, y + 1)) : 0), d: c };
}

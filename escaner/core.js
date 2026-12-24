// Reconocimiento de cartas en el propio dispositivo: sin servidor ni IA de pago.
// 1) busca los bordes de la carta cerca de la guía, 2) la endereza, 3) la resume en una huella y la compara con las de todas las cartas.
// Sin DOM: lo usan igual la página y el generador de huellas (mkscan.mjs, scripts del proyecto).
export const GW = 240, GH = 335, MX = 44, MY = 44;      // guía dentro del recorte que se analiza, en píxeles
export const CW = GW + 2 * MX, CH = GH + 2 * MY;
export const guide = () => [[MX, MY], [MX + GW, MY], [MX + GW, MY + GH], [MX, MY + GH]];
const W = 48, H = 67, CX = 12, CY = 17;                 // rejilla de la huella: brillo y color
export const RAW = W * H + 2 * CX * CY;

// Homografía del cuadrado unidad al cuadrilátero q (esquinas en orden: arriba izq., arriba der., abajo der., abajo izq.)
export function homography([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const d = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / d, h = (dx1 * dy3 - dx3 * dy1) / d;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
}

// Endereza el cuadrilátero a w×h (RGB). img: {data (RGBA), width, height}
export function warp(img, q, w, h) {
  const [a, b, c, d, e, f, g, i] = homography(q), D = img.data, iw = img.width, ih = img.height, out = new Float32Array(w * h * 3);
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 3) {
    const u = (x + .5) / w, v = (y + .5) / h, z = 1 / (g * u + i * v + 1);
    let X = (a * u + b * v + c) * z - .5, Y = (d * u + e * v + f) * z - .5;
    X = X < 0 ? 0 : X > iw - 1.001 ? iw - 1.001 : X; Y = Y < 0 ? 0 : Y > ih - 1.001 ? ih - 1.001 : Y;
    const xi = X | 0, yi = Y | 0, fx = X - xi, fy = Y - yi, p = (yi * iw + xi) * 4, r = p + iw * 4;
    const A = (1 - fx) * (1 - fy), B = fx * (1 - fy), C = (1 - fx) * fy, E = fx * fy;
    out[o] = D[p] * A + D[p + 4] * B + D[r] * C + D[r + 4] * E;
    out[o + 1] = D[p + 1] * A + D[p + 5] * B + D[r + 1] * C + D[r + 5] * E;
    out[o + 2] = D[p + 2] * A + D[p + 6] * B + D[r + 2] * C + D[r + 6] * E;
  }
  return out;
}

// Media por cajas de radio r, separable
function box(src, w, h, r) {
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) { s += src[y * w + k]; n++ } t[y * w + x] = s / n }
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let s = 0, n = 0; for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) { s += t[k * w + x]; n++ } o[y * w + x] = s / n }
  return o;
}

// Rasgos de la carta enderezada: detalle local del brillo (aguanta sombras) y color grueso
export function features(img, q) {
  const p = warp(img, q, W * 2, H * 2), L = new Float32Array(W * H), out = new Float32Array(RAW), S = W * 2 * 3;
  const cr = new Float32Array(CX * CY), cb = new Float32Array(CX * CY), cn = new Float32Array(CX * CY);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * 2 * S + x * 6, R = (p[i] + p[i + 3] + p[i + S] + p[i + S + 3]) / 4, G = (p[i + 1] + p[i + 4] + p[i + S + 1] + p[i + S + 4]) / 4, B = (p[i + 2] + p[i + 5] + p[i + S + 2] + p[i + S + 5]) / 4;
    const l = .3 * R + .59 * G + .11 * B, c = Math.min(CY - 1, y * CY / H | 0) * CX + (x * CX / W | 0);
    L[y * W + x] = Math.log(l + 24); const s = R + G + B + 60; cr[c] += (R - G) / s; cb[c] += (B - G) / s; cn[c]++;
  }
  const s1 = box(L, W, H, 1), m = box(s1, W, H, 7), d2 = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { out[i] = s1[i] - m[i]; d2[i] = out[i] * out[i] }
  const v = box(d2, W, H, 7); let n = 0;
  for (let i = 0; i < W * H; i++) { out[i] /= Math.sqrt(v[i]) + .06; n += out[i] * out[i] }
  n = 1 / Math.sqrt(n + 1e-9); for (let i = 0; i < W * H; i++) out[i] *= n;
  // color: sin la media (balance de blancos) y con peso 0,6
  let mr = 0, mb = 0, k = 0; const C = CX * CY, o = W * H;
  for (let i = 0; i < C; i++) { cr[i] /= cn[i]; cb[i] /= cn[i]; mr += cr[i] / C; mb += cb[i] / C }
  for (let i = 0; i < C; i++) { out[o + i] = cr[i] - mr; out[o + C + i] = cb[i] - mb; k += out[o + i] ** 2 + out[o + C + i] ** 2 }
  k = .6 / Math.sqrt(k + .02); for (let i = o; i < RAW; i++) out[i] *= k;
  return out;
}

// Bordes de la carta: para cada lado, las rectas cercanas a la guía con más contraste. Devuelve cuadriláteros candidatos.
export function quads(img, keep = 3) {
  const { data: D, width: iw, height: ih } = img, R = 40, ST = 2, N = 36, G = guide(), sides = [];
  const at = (x, y, c) => D[((y < 0 ? 0 : y >= ih ? ih - 1 : y | 0) * iw + (x < 0 ? 0 : x >= iw ? iw - 1 : x | 0)) * 4 + c];
  for (let s = 0; s < 4; s++) {
    const [ax, ay] = G[s], [bx, by] = G[(s + 1) % 4], len = Math.hypot(bx - ax, by - ay), nx = (by - ay) / len, ny = -(bx - ax) / len; // normal hacia fuera
    const M = 2 * R + 1, g = new Float32Array(N * M);
    for (let i = 0; i < N; i++) {
      const t = .05 + .9 * i / (N - 1), px = ax + (bx - ax) * t, py = ay + (by - ay) * t;
      for (let k = 0; k < M; k++) {
        let best = 0; const o = k - R;
        for (let c = 0; c < 3; c++) {
          const v = at(px + nx * (o + 1), py + ny * (o + 1), c) + at(px + nx * (o + 3), py + ny * (o + 3), c) - at(px + nx * (o - 1), py + ny * (o - 1), c) - at(px + nx * (o - 3), py + ny * (o - 3), c);
          const w = v < 0 ? -v : v; if (w > best) best = w;
        }
        g[i * M + k] = Math.min(best, 70);
      }
    }
    const c = [];
    for (let a = -R; a <= R; a += ST) for (let b = Math.max(-R, a - 34); b <= Math.min(R, a + 34); b += ST) {
      let z = 0; for (let i = 0; i < N; i++) z += g[i * M + Math.round(a + (b - a) * (.05 + .9 * i / (N - 1))) + R];
      c.push([z / N, a, b]);
    }
    c.sort((x, y) => y[0] - x[0]); const top = [];
    for (const l of c) { if (top.every(t => Math.abs(t[1] - l[1]) + Math.abs(t[2] - l[2]) > 7)) top.push(l); if (top.length === keep) break }
    sides.push(top.map(([z, a, b]) => [z, [ax + nx * a, ay + ny * a], [bx + nx * b, by + ny * b]]));
  }
  const X = ([, [x1, y1], [x2, y2]], [, [x3, y3], [x4, y4]]) => { const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4), p = x1 * y2 - y1 * x2, q = x3 * y4 - y3 * x4; return [(p * (x3 - x4) - (x1 - x2) * q) / d, (p * (y3 - y4) - (y1 - y2) * q) / d] };
  const out = [];
  for (const t of sides[0]) for (const r of sides[1]) for (const b of sides[2]) for (const l of sides[3]) {
    const q = [X(l, t), X(t, r), X(r, b), X(b, l)], e = (i, j) => Math.hypot(q[i][0] - q[j][0], q[i][1] - q[j][1]);
    const w1 = e(0, 1), w2 = e(3, 2), h1 = e(0, 3), h2 = e(1, 2), ar = (w1 + w2) / (h1 + h2);
    if (ar < .66 || ar > .78 || Math.abs(w1 / w2 - 1) > .14 || Math.abs(h1 / h2 - 1) > .14) continue; // no tiene forma de carta
    out.push({ q, z: t[0] + r[0] + b[0] + l[0] });
  }
  return out.sort((a, b) => b.z - a.z).slice(0, 24);
}

// huellas.bin: cabecera [rasgos, cartas, d1, d2] y dos bloques (escala, media, matriz, huellas): el 1º reconoce el dibujo, el 2º el idioma
export function parseIndex(buf, refs) {
  const [raw, n, d1, d2] = new Uint32Array(buf, 0, 4); let o = 16;
  if (raw !== RAW || n !== refs.length) throw new Error("Las huellas no corresponden a esta versión");
  const block = d => {
    const s = new Float32Array(buf.slice(o, o += 4 * d)), off = new Float32Array(buf.slice(o, o += 4 * d)), T = new Int8Array(buf, o, d * raw); o += d * raw;
    const X = new Int8Array(buf, o, d * n); o += d * n; return { d, s, off, T, X };
  };
  const a = block(d1), b = block(d2);
  const art = refs.map(([s, id]) => s.replace(/(es|kr)$/, "") + ":" + id); // la misma carta en otro idioma
  const twins = new Map(); art.forEach((k, i) => twins.set(k, [...(twins.get(k) || []), i]));
  return { a, b, n, refs, art, twins };
}
function project({ d, s, off, T }, f) {
  const y = new Float32Array(d); let n = 0;
  for (let i = 0, o = 0; i < d; i++) { let z = 0; for (let j = 0; j < RAW; j++) z += T[o++] * f[j]; y[i] = z * s[i] - off[i]; n += y[i] * y[i] }
  n = 1 / Math.sqrt(n); for (let i = 0; i < d; i++) y[i] *= n; return y;
}
const dot = ({ d, X }, y, i) => { let z = 0; for (let j = 0, o = i * d; j < d; j++) z += X[o + j] * y[j]; return z / 400 };

// Reconoce la carta del recorte. ok(i): qué cartas entran (idioma). → {score, margin, top:[{art, s}], lang:[[i, s]…], q} o null
export function recognize(img, idx, ok = () => true) {
  let best = null;
  for (const { q } of [...quads(img), { q: guide() }]) {
    const f = features(img, q), y = project(idx.a, f), by = new Map();
    for (let i = 0; i < idx.n; i++) if (ok(i)) { const s = dot(idx.a, y, i), k = idx.art[i]; if (s > .15 && !(by.get(k) >= s)) by.set(k, s) }
    const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([art, s]) => ({ art, s }));
    if (top.length && (!best || top[0].s > best.score)) best = { score: top[0].s, margin: top[0].s - (top[1]?.s ?? 0), top, q, f };
  }
  if (!best) return null;
  const y = project(idx.b, best.f), c = idx.twins.get(best.top[0].art).filter(ok);
  best.lang = c.map(i => [i, dot(idx.b, y, i)]).sort((a, b) => b[1] - a[1]); delete best.f;
  return best;
}

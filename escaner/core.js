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

// Media por cajas de radio r, separable. Suma corrida: cuesta lo mismo con cualquier radio (puede dar un cero algo negativo)
function box(src, w, h, r) {
  const t = new Float32Array(w * h), o = new Float32Array(w * h), S = new Float64Array(w);
  for (let y = 0; y < h; y++) {
    const p = y * w; let s = 0, n = Math.min(w, r + 1); for (let k = 0; k < n; k++) s += src[p + k];
    for (let x = 0; x < w; x++) { t[p + x] = s / n; if (x + r + 1 < w) { s += src[p + x + r + 1]; n++ } if (x >= r) { s -= src[p + x - r]; n-- } }
  }
  let n = Math.min(h, r + 1); for (let k = 0; k < n; k++) for (let x = 0; x < w; x++) S[x] += t[k * w + x];
  for (let y = 0; y < h; y++) {
    const p = y * w, a = (y + r + 1) * w, b = (y - r) * w; for (let x = 0; x < w; x++) o[p + x] = S[x] / n;
    if (y + r + 1 < h) { for (let x = 0; x < w; x++) S[x] += t[a + x]; n++ } if (y >= r) { for (let x = 0; x < w; x++) S[x] -= t[b + x]; n-- }
  }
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
  for (let i = 0; i < W * H; i++) { out[i] /= Math.sqrt(Math.max(0, v[i])) + .06; n += out[i] * out[i] }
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

/* ---------- texto: distingue idiomas y reimpresiones con el mismo dibujo ---------- */
// Franjas de la carta con texto (nombre; ataques, debilidad y pie), a TW píxeles de ancho, resumidas en BITS signos.
const TW = 160, TH = 223, BANDS = [[4, 23], [112, 218]], N2 = 32768;
export const BITS = 1536;
const flip = new Float32Array(N2), pickAt = new Uint16Array(BITS);
{ let a = 0x9E3779B9 | 0; const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return (t ^ t >>> 14) >>> 0 }; for (let i = 0; i < N2; i++) flip[i] = r() & 64 ? 1 : -1; for (let i = 0; i < BITS; i++) pickAt[i] = 1 + r() % (N2 - 1) }
// q en las coordenadas de img; dx, dy: desplazamiento en píxeles de la rejilla de texto
export function textCode(img, q, dx = 0, dy = 0) {
  const [a, b, c, d, e, f, g, k] = homography(q), D = img.data, iw = img.width, ih = img.height, S = new Float32Array(N2); let o = 0, tot = 0;
  for (const [y0, y1] of BANDS) {
    const h = y1 - y0, L = new Float32Array(TW * h);
    for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < TW; x++, p++) {
      const u = (x + .5 + dx) / TW, v = (y + y0 + .5 + dy) / TH, z = 1 / (g * u + k * v + 1); let X = (a * u + b * v + c) * z - .5, Y = (d * u + e * v + f) * z - .5;
      X = X < 0 ? 0 : X > iw - 1.001 ? iw - 1.001 : X; Y = Y < 0 ? 0 : Y > ih - 1.001 ? ih - 1.001 : Y;
      const xi = X | 0, yi = Y | 0, fx = X - xi, fy = Y - yi, i = (yi * iw + xi) * 4, j = i + iw * 4, l = i => .3 * D[i] + .59 * D[i + 1] + .11 * D[i + 2];
      L[p] = (l(i) * (1 - fx) + l(i + 4) * fx) * (1 - fy) + (l(j) * (1 - fx) + l(j + 4) * fx) * fy;
    }
    const m = box(L, TW, h, 4), v = new Float32Array(TW * h); for (let i = 0; i < v.length; i++) { L[i] -= m[i]; v[i] = L[i] * L[i] }
    const s = box(v, TW, h, 8); for (let i = 0; i < v.length; i++) { const w = L[i] / (Math.sqrt(Math.max(0, s[i])) + 6); S[o] = w * flip[o]; tot += w * w; o++ }
  }
  for (let w = 1; w < N2; w *= 2) for (let i = 0; i < N2; i += w * 2) for (let j = i; j < i + w; j++) { const x = S[j], y = S[j + w]; S[j] = x + y; S[j + w] = x - y } // Walsh-Hadamard
  const out = new Float32Array(BITS), n = 1.2533 / (BITS * Math.sqrt(tot + 1e-6)); for (let i = 0; i < BITS; i++) out[i] = S[pickAt[i]] * n; return out;
}
export const packBits = y => { const b = new Uint8Array(BITS / 8); for (let i = 0; i < BITS; i++) if (y[i] > 0) b[i >> 3] |= 1 << (i & 7); return b };

/* ---------- zonas guardadas con más detalle que el texto ---------- */
// PIE: código del set y número, para cartas con el mismo dibujo e idioma en varios sets. NAME: el nombre, para las que existen en chino:
// el chino, el japonés y el coreano se parecen demasiado en el resumen del texto. x, y: zona de la carta; m: margen de búsqueda; r: radio del fondo que se resta
export const PIE = { x: [.035, .345], y: [.925, .978], w: 96, h: 23, m: 5, r: 4, sub: [[.5, .5]] };
export const NAME = { x: [.13, .66], y: [.025, .135], w: 96, h: 28, m: 4, r: 6, sub: [[.25, .25], [.75, .25], [.25, .75], [.75, .75]] };
export function patch(img, q, Z, m = Z.m) {
  const { x: FX, y: FY, w: FW, h: FH } = Z, [a, b, c, d, e, f, g, k] = homography(q), D = img.data, iw = img.width, ih = img.height, w = FW + 2 * m, h = FH + 2 * m, L = new Float32Array(w * h), l = i => .3 * D[i] + .59 * D[i + 1] + .11 * D[i + 2];
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) for (const [jx, jy] of Z.sub) {
    const u = FX[0] + (x - m + jx) / FW * (FX[1] - FX[0]), v = FY[0] + (y - m + jy) / FH * (FY[1] - FY[0]), z = 1 / (g * u + k * v + 1);
    const X = Math.min(iw - 1.01, Math.max(0, (a * u + b * v + c) * z - .5)), Y = Math.min(ih - 1.01, Math.max(0, (d * u + e * v + f) * z - .5)), i = ((Y | 0) * iw + (X | 0)) * 4, j = i + iw * 4, fx = X % 1, fy = Y % 1;
    L[o] += ((l(i) * (1 - fx) + l(i + 4) * fx) * (1 - fy) + (l(j) * (1 - fx) + l(j + 4) * fx) * fy) / Z.sub.length;
  }
  const s = box(L, w, h, Z.r); for (let i = 0; i < L.length; i++) L[i] -= s[i]; return L;
}
export function packPatch(L) { let t = 0; for (const v of L) t += v * v; const s = 3 / Math.sqrt(t / L.length + 1), o = new Uint8Array(L.length / 2), n = v => Math.max(0, Math.min(15, Math.round(v * s) + 8)); for (let i = 0; i < o.length; i++) o[i] = n(L[2 * i]) | n(L[2 * i + 1]) << 4; return o }
// pie.bin y nombre.bin: [cuántas], sus posiciones (u32) y su zona, a dos píxeles por byte
export function parsePatch(buf, Z) { const n = new Uint32Array(buf, 0, 1)[0], at = new Map([...new Uint32Array(buf, 4, n)].map((i, k) => [i, 4 + 4 * n + k * Z.w * Z.h / 2])); return { Z, at, B: new Uint8Array(buf) } }
function patchDot({ Z: { w: FW, h: FH, m: FM }, at, B }, L, i) { // mejor parecido moviendo la zona unos píxeles
  const o = at.get(i); if (o === undefined) return 0; const R = new Float32Array(FW * FH), W = FW + 2 * FM; let rr = 0, best = 0;
  for (let k = 0; k < R.length; k++) { R[k] = (k & 1 ? B[o + (k >> 1)] >> 4 : B[o + (k >> 1)] & 15) - 8; rr += R[k] * R[k] }
  for (let dy = 0; dy <= 2 * FM; dy++) for (let dx = 0; dx <= 2 * FM; dx++) { let s = 0, t = 0; for (let y = 0, k = 0; y < FH; y++) for (let x = 0, p = (y + dy) * W + dx; x < FW; x++, k++, p++) { const v = L[p]; s += R[k] * v; t += v * v } s /= Math.sqrt(rr * t + 1); if (s > best) best = s }
  return best;
}

/* ---------- índice y reconocimiento ---------- */
// huellas.bin: [rasgos, cartas, d, BITS], escala y media (f32), matriz y huellas del dibujo (i8), signos del texto (bits)
export function parseIndex(buf, groups) {
  const [raw, n, d, bits] = new Uint32Array(buf, 0, 4); let o = 16;
  if (raw !== RAW || n !== groups.length || bits !== BITS) throw new Error("Las huellas no corresponden a esta versión");
  const s = new Float32Array(buf.slice(o, o += 4 * d)), off = new Float32Array(buf.slice(o, o += 4 * d)), T = new Int8Array(buf, o, d * raw); o += d * raw;
  const X = new Int8Array(buf, o, d * n); o += d * n; const B = new Uint8Array(buf, o, n * bits / 8);
  const members = new Map(); groups.forEach((g, i) => { const m = members.get(g); m ? m.push(i) : members.set(g, [i]) });
  return { d, s, off, T, X, B, n, groups, members };
}
function project({ d, s, off, T }, f) {
  const y = new Float32Array(d); let n = 0;
  for (let i = 0, o = 0; i < d; i++) { let z = 0; for (let j = 0; j < RAW; j++) z += T[o++] * f[j]; y[i] = z * s[i] - off[i]; n += y[i] * y[i] }
  n = 1 / Math.sqrt(n); for (let i = 0; i < d; i++) y[i] *= n; return y;
}
const dot = ({ d, X }, y, i) => { // d es múltiplo de 4: de cuatro en cuatro tarda bastante menos
  let a = 0, b = 0, c = 0, e = 0; for (let j = 0, o = i * d; j < d; j += 4, o += 4) { a += X[o] * y[j]; b += X[o + 1] * y[j + 1]; c += X[o + 2] * y[j + 2]; e += X[o + 3] * y[j + 3] } return (a + b + c + e) / 400;
};
const textDot = ({ B }, y, i) => { let z = 0; for (let j = 0, o = i * BITS / 8; j < BITS; j++) z += B[o + (j >> 3)] >> (j & 7) & 1 ? y[j] : -y[j]; return z };

// Encaja el cuadrilátero con la carta i (Gauss-Newton amortiguado sobre la huella): corrige bordes mal cogidos
export function refine(img, idx, q, i, iters = 4) {
  const { d, X } = idx, ref = new Float32Array(d); for (let j = 0; j < d; j++) ref[j] = X[i * d + j] / 400;
  const ev = q => { const y = project(idx, features(img, q)); let s = 0; for (let j = 0; j < d; j++) s += y[j] * ref[j]; return [s, y] };
  let [s, y] = ev(q), lam = .02;
  for (let it = 0; it < iters; it++) {
    const J = []; for (let p = 0; p < 8; p++) { const e = q.map(c => [...c]); e[p >> 1][p & 1] += 1.5; const y1 = ev(e)[1]; J.push(y1.map((v, j) => (v - y[j]) / 1.5)) }
    const M = J.map((a, r) => { const row = J.map(b => { let z = 0; for (let j = 0; j < d; j++) z += a[j] * b[j]; return z }); let z = 0; for (let j = 0; j < d; j++) z += a[j] * (ref[j] - y[j]); return [...row, z] });
    const tr = M.reduce((z, r, k) => z + r[k], 0) / 8; for (let k = 0; k < 8; k++) M[k][k] += lam * tr + 1e-9;
    for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;[M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < 8; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j < 9; j++) M[r][j] -= k * M[c][j] } }
    const st = M.map((r, k) => Math.max(-8, Math.min(8, r[8] / r[k]))), e = q.map((c, k) => [c[0] + st[2 * k], c[1] + st[2 * k + 1]]), [s2, y2] = ev(e);
    if (s2 > s) { const small = s2 - s < .002; q = e; s = s2; y = y2; lam *= .4; if (small) break } else { lam *= 6; if (lam > 3) break }
  }
  return { q, s };
}

// Mitad de tamaño, promediando
export function half(img) {
  const w = img.width >> 1, h = img.height >> 1, D = img.data, S = img.width * 4, o = new Uint8ClampedArray(w * h * 4);
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) { const i = y * 2 * S + x * 8; for (let c = 0; c < 4; c++) o[p + c] = (D[i + c] + D[i + 4 + c] + D[i + S + c] + D[i + S + 4 + c]) / 4 }
  return { data: o, width: w, height: h };
}

// Reconoce la carta de un recorte de 2·CW × 2·CH. ok(i): qué cartas entran. prev: cuadrilátero del fotograma anterior.
// → {score, margin, top:[{g, s, i}], text:[[i, parecido del texto, parecido del pie]…], q, seen} ; score y margin comparan dibujos; text, cartas con ese dibujo
const MOVES = [[15, 1, 0], [15, 0, 1], [12, 0, 1], [6, 1, 0], [12, 1, 0], [6, 0, 1]]; // qué esquinas (bits) y hacia dónde: todas, abajo, derecha, inclinar
// Nitidez: cuánto cambia la imagen de un punto al siguiente frente a cuatro más allá, en la dirección peor (una foto movida solo se emborrona en una).
// En capturas reales: nítidas .16–.19, movida .10
function crisp({ data: d, width: w, height: h }) {
  const L = k => d[k] + 2 * d[k + 1] + d[k + 2]; let worst = 1;
  for (const s of [1, w, w + 1, 1 - w]) { let n = 0, f = 1; for (let y = h * .2 | 0; y < h * .85; y += 3) for (let x = w * .25 | 0; x < w * .75; x += 3) { const k = y * w + x, c = L(k * 4); n += (L((k + s) * 4) - c) ** 2; f += (L((k + s * 4) * 4) - c) ** 2 } worst = Math.min(worst, n / f) }
  return worst;
}
// quick: para los huecos de un binder, que ya se sabe dónde están. En cuanto un recuadro da una carta clara no prueba los demás (el ajuste de después lo afina)
export function recognize(img2, idx, ok = () => true, prev = null, quick = false) {
  const img = half(img2), match = q => {
    const y = project(idx, features(img, q)), by = new Map();
    for (let i = 0; i < idx.n; i++) if (ok(i)) { const s = dot(idx, y, i), g = idx.groups[i], b = by.get(g); if (s > .15 && !(b && b[0] >= s)) by.set(g, [s, i]) }
    const top = [...by].sort((a, b) => b[1][0] - a[1][0]).slice(0, 5).map(([g, [s, i]]) => ({ g, s, i }));
    return top.length ? { score: top[0].s, margin: top[0].s - (top[1]?.s ?? 0), top, q } : null;
  };
  let best = prev && match(prev), qs = null; if (best && best.score < .7) best = null;
  const clear = () => quick && best && best.score >= .8 && best.margin >= .15;
  if (!best && quick) best = match(guide());
  if (!best || quick && !clear() && best.q !== prev) { qs = quads(img); for (const q of [...qs.map(x => x.q), ...quick ? [] : [guide()]]) { const m = match(q); if (m && !(best?.score >= m.score)) best = m; if (clear()) break } }
  const seen = qs ? (qs[0]?.z || 0) / 4 : 99; if (!best) return { score: 0, margin: 0, top: [], text: [], q: null, seen };
  best.seen = seen;
  if (best.score > .42) { const r = refine(img, idx, best.q, best.top[0].i); if (r.s > best.score) { const m = match(r.q); if (m && m.score >= best.score) best = { ...m, seen } } }
  // Ajuste fino con el propio texto: mueve el recuadro hasta que las letras casan. Cada idioma por su cuenta: sus imágenes no están recortadas
  // igual y, encajado con otro idioma, el bueno queda corrido un par de píxeles y puede perder
  let q0 = best.q; const sets = new Map(), big = q => q.map(([x, y]) => [x * 2, y * 2]); let z = -1; best.text = [];
  for (const i of idx.members.get(best.top[0].g)) if (ok(i)) { const l = idx.langs?.[i]; sets.has(l) ? sets.get(l).push(i) : sets.set(l, [i]) }
  const named = idx.name && [...sets.values()].flat().every(i => idx.name.at.has(i)); // o la tienen todas, o no se puede comparar
  // primero el que más se parece de entrada; los demás salen de su recuadro, ya casi encajado, y les bastan pasos cortos
  const y0 = textCode(img2, big(q0)), order = [...sets.values()].map(c => [Math.max(...c.map(i => textDot(idx, y0, i))), c]).sort((a, b) => b[0] - a[0]);
  for (const [n, [, c]] of order.entries()) {
    const text = q => { const y = textCode(img2, big(q)), t = c.map(i => textDot(idx, y, i)); return [Math.max(...t), t] };
    let q = q0, [s, t] = text(q);
    for (const st of n ? [1.5, .7] : [3, 1.5, .7]) for (let go = 2; go-- && s < .88 && !(n && (s < z - .5 || z > .86 && s < z - .2));) { // ni si ya está descartado
      let hit = false;
      for (const [ks, x, y] of MOVES) for (const z of [st, -st]) { const e = q.map((p, k) => ks & 1 << k ? [p[0] + x * z, p[1] + y * z] : p), r = text(e); if (r[0] > s + .004) { q = e;[s, t] = r; hit = true; break } }
      if (!hit) break;
    }
    if (!n) q0 = q; if (s > z) { z = s; best.q = q }
    const F = idx.foot && c.some(i => idx.foot.at.has(i)) ? patch(img2, big(q), PIE) : null, N = named ? patch(img2, big(q), NAME) : null;
    c.forEach((i, k) => best.text.push([i, N ? (t[k] + patchDot(idx.name, N, i)) / 2 : t[k], F ? patchDot(idx.foot, F, i) : 0]));
  }
  best.text.sort((a, b) => b[1] - a[1]);
  best.sharp = crisp(img2); return best;
}

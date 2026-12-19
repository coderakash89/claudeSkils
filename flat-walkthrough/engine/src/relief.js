// Surface relief, drawn in the page: thread, wool, wood pores, tile joints and roller-painted walls.
// Every pattern is a repeating height picture, turned into a normal map (how light catches it) and a light shading map.
import * as T from 'three';
let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, TAU = Math.PI * 2;
function blur(a, w, h, r) { // repeating box blur, twice, so it looks round. Plain loops, as this runs while the page opens
  const d = 1 / (2 * r + 1); let o = a, b = new Float32Array(w * h), c = new Float32Array(w * h); const sum = new Float32Array(w);
  for (let k = 0; k < 2; k++) {
    for (let y = 0; y < h; y++) { const q = y * w; let t = 0; for (let i = -r; i <= r; i++) t += o[q + ((i + w) % w)]; for (let x = 0; x < w; x++) { b[q + x] = t * d; let i = x + r + 1, j = x - r; if (i >= w) i -= w; if (j < 0) j += w; t += o[q + i] - o[q + j] } }
    sum.fill(0); for (let i = -r; i <= r; i++) { const q = ((i + h) % h) * w; for (let x = 0; x < w; x++) sum[x] += b[q + x] }
    for (let y = 0; y < h; y++) { const q = y * w; let i = y + r + 1, j = y - r; if (i >= h) i -= h; if (j < 0) j += h; i *= w; j *= w; for (let x = 0; x < w; x++) { c[q + x] = sum[x] * d; sum[x] += b[i + x] - b[j + x] } } o = c }
  return c }
function noise(w, h, r) { const a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = rnd() - .5; const b = r ? blur(a, w, h, r) : a; let m = 0; for (const v of b) m += v * v; m = Math.sqrt(m / b.length) || 1; for (let i = 0; i < b.length; i++) b[i] /= m; return b }
// a picture starts as one flat colour, so the flat opens at once; the real one is worked out just after, one at a time
const blank = (w, h, col, srgb) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t };
const fill = (t, f) => { const c = t.image, w = c.width, h = c.height, g = c.getContext('2d'), I = g.createImageData(w, h), d = I.data; for (let i = 0, k = 0; i < w * h; i++, k += 4) { f(i, d, k); d[k + 3] = 255 } g.putImageData(I, 0, 0); t.needsUpdate = true };
const bumps = (t, H, k) => { const w = t.image.width, h = t.image.height; fill(t, (i, d, q) => { const x = i % w, y = i - x, dx = (H[y + (x + 1) % w] - H[y + (x + w - 1) % w]) * k, dy = (H[(y + w) % (w * h) + x] - H[(y - w + w * h) % (w * h) + x]) * k, l = 127.5 / Math.sqrt(dx * dx + dy * dy + 1); d[q] = 127.5 - dx * l; d[q + 1] = 127.5 + dy * l; d[q + 2] = 127.5 + l }) };
const FLAT = '#8080ff', jobs = []; let busy = false, shown = () => {};
export const onPaint = f => { shown = f }, painting = () => busy;
const step = () => { const j = jobs.shift(); if (!j) { busy = false; return } j(); shown(); setTimeout(step, 30) };
const later = j => { jobs.push(j); if (!busy) { busy = true; setTimeout(step, 400) } };
const made = {}, size = (t, m) => (t.repeat.set(1 / m, 1 / m), t);

// plain weave: threads go over and under each other. n threads across, each a little different
function threads(w, n, uneven) { const p = w / n, A = Array.from({ length: n }, () => 1 + (rnd() - .5) * uneven), B = Array.from({ length: n }, () => 1 + (rnd() - .5) * uneven), H = new Float32Array(w * w), N = noise(w, w, 0);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = x / p | 0, j = y / p | 0, u = Math.cos(Math.PI * (x / p - i - .5)), v = Math.cos(Math.PI * (y / p - j - .5)); H[y * w + x] = ((i + j) % 2 ? u * (.5 + .5 * v) * A[i] : v * (.5 + .5 * u) * B[j]) + N[y * w + x] * .05 } return H }
const KINDS = {
  // [pixels, metres, relief, shade, height picture]
  sofa: [768, .375, 1.3, .2, w => threads(w, 96, .6)],
  linen: [512, .45, 1, .1, w => { const H = threads(w, 128, .9), W = noise(w, w, 35), V = noise(w, w, 14); return H.map((v, i) => v * .55 + W[i] * 1.1 + V[i] * .15) }],
  curtain: [512, .5, 1.1, .14, w => { const H = threads(w, 128, 1.1), V = blur(noise(w, w, 0), w, w, 1); return H.map((v, i) => v * .8 + V[i] * .12) }],
  knit: [512, .19, 1.1, .2, w => { const H = new Float32Array(w * w), p = 32, q = 25.6, N = noise(w, w, 1); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const f = Math.abs(x / p % 1 - .5) * 2, k = (y / q + f * .85) % 1; H[y * w + x] = 2.4 * Math.sin(Math.PI * k) ** .7 * Math.sin(Math.PI * Math.min(.98, f * .86 + .1)) + N[y * w + x] * .12 } return H }],
  rug: [512, .36, 1.2, .22, w => { const a = noise(w, w, 2), b = noise(w, w, 5), c = noise(w, w, 1); return a.map((v, i) => v * .9 + b[i] * .8 + c[i] * .3) }],
  paint: [512, .55, 1, 0, w => { const a = noise(w, w, 3), b = noise(w, w, 9); return a.map((v, i) => v * .28 + b[i] * .5) }]
};
const MIX = { sofa: .032, curtain: .025, linen: .02, knit: .03 }; // yarns are never all one shade
export function relief(kind) { return made[kind] ||= (() => { const [w, m, k, sh, f] = KINDS[kind], n = size(blank(w, w, FLAT), m), map = sh ? size(blank(w, w, '#ededed', true), m) : null, e = kind == 'linen' ? 2 : 1, mix = MIX[kind] || 0;
  later(() => { const H = f(w); bumps(n, H, k); if (!map) return; const B = blur(H, w, w, e > 1 ? 2 : 4), Y = mix && noise(w, w, 2), Z = mix && noise(w, w, 7);
    fill(map, (i, d, q) => { d[q] = d[q + 1] = d[q + 2] = 255 * Math.max(.45, Math.min(1, .93 + sh * .55 * (H[i] - B[i]) * e + (mix ? mix * (Y[i] + .35 * Z[i] - 1) : 0))) }) });
  return { n, map } })() }

// joints between tiles: nx by ny tiles in the picture, every second row moved half a tile when brick is set
export function joints(m, nx, ny, brick, gap = .0035, res = 512) { return made['j' + [m, nx, ny, brick]] ||= (() => { const n = size(blank(res, res, FLAT), m);
  later(() => { const H = new Float32Array(res * res), e = gap / m * res, r = Math.max(2, e); for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) { const j = y / res * ny | 0, tw = res / nx, th = res / ny, u = (x + (brick && j % 2 ? tw / 2 : 0)) % tw, v = y % th, d = Math.min(u, tw - u, v, th - v); H[y * res + x] = Math.min(1, Math.max(0, (d - e * .5) / r)) * 2.2 } bumps(n, blur(H, res, res, 1), .45) });
  return n })() }

// wood: the dark lines of a grain picture are pores, a little lower and less shiny than the rest
const wood = new WeakMap();
export function pores(map) { if (!map?.image) return {}; if (wood.has(map)) return wood.get(map); const c0 = map.image, w = Math.min(512, c0.width), h = Math.round(c0.height * w / c0.width), n = blank(w, h, FLAT), r = blank(w, h, '#00d600'), o = { n, r }; for (const t of [n, r]) t.repeat.copy(map.repeat); wood.set(map, o);
  later(() => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(c0, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h); for (let i = 0; i < L.length; i++) L[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .6 + d[i * 4 + 2] * .1) / 255;
    const B = blur(L, w, h, Math.round(w / 50)), D = L.map((v, i) => Math.max(-.14, Math.min(.1, v - B[i]))); bumps(n, blur(D, w, h, 1), 3.2); fill(r, (i, o, q) => { o[q] = o[q + 2] = 0; o[q + 1] = 255 * Math.max(.6, Math.min(1, .84 - D[i] * 1.5)) }) });
  return o }
export function woody(m, k = .5) { const p = pores(m.map); m.normalMap = p.n || null; m.roughnessMap = p.r || null; m.normalScale.set(k, k); return m }
export function fabric(m, kind, k = 1, fuzz = .3) { const r = relief(kind); m.map = r.map; m.normalMap = r.n; m.normalScale.set(k, k); m.userData.fuzz = fuzz; return m }

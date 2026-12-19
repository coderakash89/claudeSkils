// The lobby outside the main door, worked out from where that door is: a corridor with a lift at its end, name plate, bell and mat.
// Seen only while walking. It is an example, not part of the plan. s runs along the outside wall, t goes away from the flat.
import * as T from 'three';
import { F, SH, HT } from './flat.js';
const m = SH.main, H = HT, rad = Math.PI / 180;
let N = null, P = null, L = 0, R = 0, D = 0, half = .5, back = 0;
if (m) {
  const k = m.rooms[0] ? 1 : -1, face = m.al ? (k > 0 ? m.rect[3] : m.rect[2]) : (k > 0 ? m.rect[1] : m.rect[0]); N = m.al ? [0, k] : [k, 0]; half = m.w / 2; back = m.thick;
  const o = m.al ? [m.mid[0], face] : [face, m.mid[1]]; P = (s, t) => [o[0] + s * N[1] + t * N[0], o[1] - s * N[0] + t * N[1]];
  const clear = (s, d) => { for (let t = .1; t <= d; t += .1) if (SH.inOut(...P(s, t))) return false; return true }, reach = (q, d, max) => { let s = half + .1; while (s < max && clear(q * (s + .1), d)) s += .1; return s };
  let best = 0; for (const d of [2.1, 1.8, 1.5, 1.2]) { const a = reach(-1, d, 5), b = reach(1, d, 5), q = Math.min(5, a + b) * d; if (q > best) { best = q; D = d; L = a; R = b } }
  const big = L > R ? -1 : 1; if (big > 0) { R = Math.min(R, 4.6); L = Math.min(L, 1.5) } else { L = Math.min(L, 4.6); R = Math.min(R, 1.5) }
}
const way = L > R ? -1 : 1, far = Math.max(L, R), rail = .22;
const local = (u, v) => { const o = P(0, 0), a = u - o[0], b = v - o[1]; return [a * N[1] - b * N[0], a * N[0] + b * N[1]] };
export const hallFree = (u, v) => { if (!m) return false; const [s, t] = local(u, v); return s > -L && s < R && t > -.02 && t < D };
const yaw = (s, t) => { const a = P(0, 0), b = P(s, t); return Math.atan2(-(b[0] - a[0]), b[1] - a[1]) / rad };
// the walk from the lift to just inside the main door: u, v, look left (degrees from straight at the front), look up, seconds to stop
export const ROUTE = (() => { if (!m) { const r = F.rooms[0].rect; return [[(r[0] + r[1]) / 2, (r[2] + r[3]) / 2, 0, 0, 1]] }
  const pts = [], add = (s, t, y, p, h) => { const q = pts.at(-1)?.[2]; if (q != null) while (y - q > 180) y -= 360; if (q != null) while (y - q < -180) y += 360; pts.push([...P(s, t), y, p, h]) };
  if (far > 1.9) { add(way * (far - .6), D * .55, yaw(-way, -.08), 0, 1.1); add(way * 1.25, D * .6, yaw(-way * .8, -.6), 0, 0) } add(far > 1.9 ? way * .1 : 0, D * .62, yaw(0, -1), -.02, 1.2); add(0, .1, yaw(0, -1), 0, 0); add(0, -back - .75, yaw(0, -1), 0, 0); return pts })();
export const lifted = far > 1.9;

export const hallLamps = [];
export function lobby({ X, Z, boxUV, floorMap, wood }) {
  const g = new T.Group(), M = {}; g.userData.evening = () => { }; if (!m) return g;
  const mat = (n, map) => M[n] ||= (() => { const q = new T.MeshBasicMaterial({ color: '#b8b8b8', vertexColors: true, map: map || null }); q.userData.glow = .3; return q })();
  const LAMP = hallLamps; for (let s = -L + Math.min(.9, L / 2); s < R; s += 1.9) LAMP.push(P(Math.min(s, R - .4), D / 2));
  const bake = (q, col, map, n) => {
    q.computeVertexNormals(); boxUV(q); const p = q.attributes.position, N_ = q.attributes.normal, C = new T.Color(col), c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = N_.getX(i), ny = N_.getY(i), nz = N_.getZ(i); let e = ny < -.5 ? .5 : .3;
      for (const [u, v] of LAMP) { const dx = X(u) - x, dy = H - .05 - y, dz = Z(v) - z, r = Math.hypot(dx, dy, dz) || .1; if (r > 6) continue; if (ny < -.5) { e += .1 * Math.exp(-r * r * .8); continue } const k = Math.max(0, (dx * nx + dy * ny + dz * nz) / r), f = Math.pow(Math.max(0, dy / r), .7); e += 1.75 * k * f / (r * r + .9) }
      const ao = Math.abs(ny) > .5 ? 1 : .8 + .2 * Math.min(1, Math.max(0, Math.min(Math.abs(y), Math.abs(H - y))) / .35); e = Math.min(1.25, e) * ao * (n == 'door' ? 1.6 : 1); c[3 * i] = C.r * e; c[3 * i + 1] = C.g * e; c[3 * i + 2] = C.b * e }
    q.setAttribute('color', new T.BufferAttribute(c, 3)); const o = new T.Mesh(q, mat(n || 'plain', map)); o.userData.col = col; g.add(o); return o };
  // an upright panel from (s0,t0) to (s1,t1); its face looks to the left of that direction
  const plane = (s0, t0, s1, t1, y0, y1, st = .15) => { const [u0, v0] = P(s0, t0), [u1, v1] = P(s1, t1), len = Math.hypot(u1 - u0, v1 - v0), q = new T.PlaneGeometry(len, y1 - y0, Math.max(1, Math.ceil(len / st)), Math.max(1, Math.ceil((y1 - y0) / st))); q.rotateY(Math.atan2(v1 - v0, u1 - u0) + Math.PI); q.translate(X((u0 + u1) / 2), (y0 + y1) / 2, Z((v0 + v1) / 2)); return q };
  const wall = (s0, t0, s1, t1, y0, y1, col, map, n) => bake(plane(s0, t0, s1, t1, y0, y1), col, map, n);
  const flat = (s0, s1, t0, t1, y, up, col, map, n) => { const a = P(s0, t0), b = P(s1, t1), w = Math.abs(a[0] - b[0]), d = Math.abs(a[1] - b[1]), q = new T.PlaneGeometry(w, d, Math.ceil(w / .2), Math.ceil(d / .2)); q.rotateX(up ? -Math.PI / 2 : Math.PI / 2); q.translate(X((a[0] + b[0]) / 2), y, Z((a[1] + b[1]) / 2)); return bake(q, col, map, n) };
  const cube = (a, b, c, d, y0, y1, col, map, n) => { wall(a, d, a, c, y0, y1, col, map, n); wall(b, d, a, d, y0, y1, col, map, n); wall(b, c, b, d, y0, y1, col, map, n); wall(a, c, b, c, y0, y1, col, map, n); flat(a, b, c, d, y1, true, col, map, n); if (y0 > .02) flat(a, b, c, d, y0, false, col, map, n) };
  const label = (s0, t0, s1, t1, y0, y1, px, draw, k = 1) => { const c = document.createElement('canvas'), l = Math.abs(s1 - s0) + Math.abs(t1 - t0); c.width = px; c.height = Math.round(px * (y1 - y0) / l); draw(c.getContext('2d'), c.width, c.height); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const q = new T.MeshBasicMaterial({ map: t }); q.color.setScalar(k); q.userData.thin = true; g.add(new T.Mesh(plane(s0, t0, s1, t1, y0, y1, 9), q)) };
  const W = '#eae0d0', band = '#b7a996', ST = '#b9bcbe', f = .006;
  const run = (s0, t0, s1, t1, holes = []) => { const l = Math.hypot(s1 - s0, t1 - t0), a = (s1 - s0) / l, b = (t1 - t0) / l, at = (s, o = 0) => [s0 + a * s - b * o, t0 + b * s + a * o], piece = (s, e, lo, hi) => { if (e - s > .001 && hi - lo > .001) { wall(...at(s), ...at(e), lo, hi, W); if (!lo && hi > .1) wall(...at(s, .008), ...at(e, .008), 0, .1, band) } }; let s = 0; for (const [p, q, lo, hi] of holes) { piece(s, p, 0, H); piece(p, q, 0, lo); piece(p, q, hi, H); s = q } piece(s, l, 0, H) };
  flat(-L, R, f, D, .002, true, '#ffffff', floorMap, 'floor'); flat(-L, R, f, D, H - .002, false, '#f2f0ea');
  run(-L, f, R, f, [[L - half - .03, L + half + .03, 0, m.head + .03]]); run(R, D, -L, D); run(R, f, R, D); run(-L, D, -L, f);
  // the neighbour's door on the opposite wall
  if (D > 1.4 && far > 2.4) { const c = way * 1.7, q = .48; wall(c + q, D - .012, c - q, D - .012, 0, 2.13, '#b98a72', wood, 'door'); wall(c + q - .06, D - .016, c - q + .06, D - .016, 0, 2.07, '#fff0e2', wood, 'door'); cube(c - q + .12, c - q + .25, D - .06, D - .02, 1, 1.025, '#e8e8e6') }
  // the lift at the far end
  if (lifted) { const e = way * far, k = t => way > 0 ? t : t, B = (t0, t1, lo, hi, d, col) => cube(way > 0 ? e - d : e, way > 0 ? e : e + d, t0, t1, lo, hi, col), c = D / 2, w = Math.min(.55, D / 2 - .2), x = e - way * .012; const pl = (t0, t1, lo, hi, d, col) => way > 0 ? wall(e - d, t0, e - d, t1, lo, hi, col) : wall(e + d, t1, e + d, t0, lo, hi, col);
    B(c - w - .1, c - w, 0, 2.2, .03, '#a6a9ab'); B(c + w, c + w + .1, 0, 2.2, .03, '#a6a9ab'); B(c - w, c + w, 2.1, 2.2, .03, '#a6a9ab'); pl(c - w, c + w, 0, 2.1, .01, '#55585a'); for (const q of [-1, 1]) pl(c + q * w / 2 - w / 2 + .003, c + q * w / 2 + w / 2 - .003, .012, 2.1, .014, ST);
    if (F.entry?.floor != null) { const dr = (q, a, b) => { q.fillStyle = '#0b0b0c'; q.fillRect(0, 0, a, b); q.fillStyle = '#ff4a36'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `700 ${Math.round(b * .86)}px Consolas,monospace`; q.fillText(F.entry.floor, a / 2, b * .54) }; way > 0 ? label(e - .012, c - .14, e - .012, c + .14, 2.28, 2.4, 224, dr, 1.1) : label(e + .012, c + .14, e + .012, c - .14, 2.28, 2.4, 224, dr, 1.1) } }
  // around the main door: frame, mat, bell and name plate
  for (const [p, q, lo, hi] of [[-half - .06, -half, 0, m.head + .05], [half, half + .06, 0, m.head + .05], [-half, half, m.head - .02, m.head + .05]]) cube(p, q, f, .032, lo, hi, '#fff0e2', wood, 'door');
  cube(-Math.min(.42, half), Math.min(.42, half), .12, .66, .003, .016, '#4b3a2d'); flat(-Math.min(.37, half - .05), Math.min(.37, half - .05), .17, .61, .0175, true, '#8d7352');
  const sd = (way > 0 ? R : L) > half + .75 ? way : -way, room = (sd > 0 ? R : L) - half; if (room > .25) { const b = sd * (half + .16); cube(b - .04, b + .04, f, .018, 1.2, 1.32, '#f3f1ec'); cube(b - .02, b + .02, .018, .022, 1.235, 1.285, '#d8d5cd') }
  const names = F.entry?.plate, no = F.entry?.number; if ((names?.length || no) && room > .75) { const c = sd * (half + .26 + Math.min(.31, (room - .3) / 2)), w = Math.min(.31, (room - .32) / 2), hh = names?.length ? w * 1.03 : w * .6, y = 1.46; cube(c - w - .012, c + w + .012, f, .02, y - .012, y + hh + .012, '#c9a56a');
    label(c - w, .0215, c + w, .0215, y, y + hh, 1024, (g, a, b) => { const q = g.createLinearGradient(0, 0, a, b); q.addColorStop(0, '#3a2a20'); q.addColorStop(1, '#2a1e17'); g.fillStyle = q; g.fillRect(0, 0, a, b); g.strokeStyle = '#c9a56a'; g.lineWidth = 5; g.strokeRect(24, 24, a - 48, b - 48); g.fillStyle = '#f0d9a8'; g.textAlign = 'center'; g.textBaseline = 'middle'; const T_ = [...(names || []).map(s => [s, .21]), ...(no ? [[no, names?.length ? .13 : .4]] : [])]; let sum = T_.reduce((t, q) => t + q[1] + .05, -.05), yy = (1 - sum) / 2; for (const [s, k] of T_) { let z = b * k; g.font = `600 ${z}px Georgia,'Times New Roman',serif`; const wd = g.measureText(s).width; if (wd > a * .84) { z *= a * .84 / wd; g.font = `600 ${z}px Georgia,'Times New Roman',serif` } g.fillText(s, a / 2, b * (yy + k / 2)); yy += k + .05 } }, 1.05) }
  const lm = new T.MeshBasicMaterial({ color: '#fff4e2' }); lm.userData.glow = .5; for (const [u, v] of LAMP) { const q = new T.CircleGeometry(.075, 24); q.rotateX(Math.PI / 2); q.translate(X(u), H - .006, Z(v)); g.add(new T.Mesh(q, lm)) }
  // one mesh per material
  for (const q0 of Object.values(M)) { const A = g.children.filter(o => o.material == q0), K = { position: 3, normal: 3, uv: 2, color: 3 }, q = new T.BufferGeometry(); for (const k in K) { const z = K[k], a = new Float32Array(A.reduce((t, o) => t + o.geometry.index.count * z, 0)); let j = 0; for (const o of A) { const I = o.geometry.index, b = o.geometry.attributes[k].array; for (let i = 0; i < I.count; i++) for (let d = 0; d < z; d++) a[j++] = b[I.getX(i) * z + d] } q.setAttribute(k, new T.BufferAttribute(a, z)) } const all = new T.Mesh(q, q0); let at = 0; all.userData.cols = A.map(o => { const n = o.geometry.index.count, r = [at, n, o.userData.col]; at += n; return r }); for (const o of A) { o.geometry.dispose(); g.remove(o) } g.add(all) }
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = false }); return g;
}

// a smooth walk along the route; call it with the seconds passed, it returns [u, v, yaw, pitch] or null when finished
export function walkAlong(route) {
  if (route.length < 2) { const [u, v, a, p] = route[0]; return s => s > .5 ? null : [u, v, a * rad, p] }
  const K = []; let t = 0; route.forEach(([u, v, a, p, hold], i) => { const q = route[i - 1]; if (q) t += Math.max(Math.hypot(u - q[0], v - q[1]) / .95, Math.abs(a - q[2]) / 34); const k = [u, v, a * rad, p]; K.push({ t, k, stop: !i || hold || i == route.length - 1 }); if (hold) K.push({ t: t += hold, k, stop: 1 }) });
  K.forEach((q, i) => q.m = q.k.map((_, d) => q.stop ? 0 : (K[i + 1].k[d] - K[i - 1].k[d]) / (K[i + 1].t - K[i - 1].t)));
  return s => { if (s >= t) return null; const i = K.findLastIndex(q => q.t <= s), a = K[i], b = K[i + 1], h = b.t - a.t, x = (s - a.t) / h, x2 = x * x, x3 = x2 * x; return a.k.map((p, d) => (2 * x3 - 3 * x2 + 1) * p + (x3 - 2 * x2 + x) * h * a.m[d] + (3 * x2 - 2 * x3) * b.k[d] + (x3 - x2) * h * b.m[d]) };
}

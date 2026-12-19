// The full tour: from the lift through every room. The way is worked out around the furniture as it stands now.
import { walkAlong, ROUTE } from './entry.js';
import { F as FLAT, SH, is, airy } from './flat.js';
// Stops are [room, where to stand (u, v), what to look at there, one after the other: u, v, height]. A flat file can list its own under "tour".
export function stopsFor(free) {
  const R = FLAT.rooms, near_ = (a, b) => { const [p, q] = [a.rect, b.rect], du = Math.max(p[0], q[0]) - Math.min(p[1], q[1]), dv = Math.max(p[2], q[2]) - Math.min(p[3], q[3]); return du < .02 && dv < .02 && Math.min(du, dv) < -.6 }, next = new Map(R.map(r => [r, new Set()]));
  for (const o of SH.ops) { const [a, b] = o.rooms.map(n => R.find(r => r.name == n)); if (a && b && o.sill < .05 && o.kind != 'window') { next.get(a).add(b); next.get(b).add(a) } } for (const a of R) for (const b of R) if (a != b && near_(a, b)) next.get(a).add(b);
  const mid = r => [(r.rect[0] + r.rect[1]) / 2, (r.rect[2] + r.rect[3]) / 2], small = r => Math.min(r.rect[1] - r.rect[0], r.rect[3] - r.rect[2]) < .95, seen = new Set(), order = [];
  const first = R.find(r => SH.main && r.name == (SH.main.rooms[0] || SH.main.rooms[1])) || R[0], walk = (r, from) => { seen.add(r); order.push(r); for (const n of [...next.get(r)].sort((a, b) => Math.hypot(mid(a)[0] - from[0], mid(a)[1] - from[1]) - Math.hypot(mid(b)[0] - from[0], mid(b)[1] - from[1]))) if (!seen.has(n)) walk(n, mid(n)) }; walk(first, mid(first));
  const out = []; let from = SH.main?.mid || mid(first);
  for (const r of order) { if (r.tour === false || small(r) || is(r.name, 'passage', 'entry')) continue; const [a, b, c, d] = r.rect, w = b - a, h = d - c, area = w * h, along = w >= h, m = mid(r);
    // the side one comes in from decides where to stand first; long rooms get a second place
    const door = SH.ops.filter(o => o.rooms.includes(r.name) && o.sill < .05 && o.kind != 'window').map(o => o.mid).sort((p, q) => Math.hypot(p[0] - from[0], p[1] - from[1]) - Math.hypot(q[0] - from[0], q[1] - from[1]))[0] || from, put = k => along ? [a + w * k, m[1]] : [m[0], c + h * k], lo = (along ? door[0] - a : door[1] - c) < (along ? w : h) / 2, K = area > 14 ? [.28, .74] : area > 5 ? [.36] : [.4], S = K.map(k => put(lo ? k : 1 - k));
    S.forEach((p, i) => { const ins = .35, P = [[a + ins, c + ins], [b - ins, c + ins], [b - ins, d - ins], [a + ins, d - ins], [m[0], d], [m[0], c], [a, m[1]], [b, m[1]]].filter(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > Math.min(w, h) * .42), yaw = q => Math.atan2(p[0] - q[0], q[1] - p[1]), y0 = yaw([2 * p[0] - door[0], 2 * p[1] - door[1]]), rel = q => near(y0, yaw(q)) - y0, half = P.map(q => [q, rel(q)]).sort((p, q) => p[1] - q[1]), keep = []; for (const q of half) if (!keep.length || q[1] - keep.at(-1)[1] > .55) keep.push(q);
      const used = (S.length > 1 ? keep.filter(q => i ? Math.abs(q[1]) < 2 : Math.abs(q[1]) < 1.7) : keep.filter(q => Math.abs(q[1]) < 2.4)); if (i % 2) used.reverse(); out.push([r.name, ...p, (used.length ? used : keep).map(([q]) => [q[0], q[1], is(r.name, 'toilet') ? .9 : 1.1])]) }); from = S.at(-1) }
  return out }
const FPS = 30, EYE = 1.58, rad = Math.PI / 180, near = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
// a grid of 5 cm squares: how far each is from the nearest wall, fitting or piece of furniture
function floorMap(free, u0, v0, nx, ny, c) {
  const ok = new Uint8Array(nx * ny), D = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; ok[k] = free(u0 + (i + .5) * c, v0 + (j + .5) * c) ? 1 : 0; D[k] = ok[k] ? 99 : 0 }
  const q = Math.SQRT2, up = (k, m, w) => { if (D[m] + w < D[k]) D[k] = D[m] + w };
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; up(k, k - 1, 1); up(k, k - nx, 1); up(k, k - nx - 1, q); up(k, k - nx + 1, q) }
  for (let j = ny - 2; j > 0; j--) for (let i = nx - 2; i > 0; i--) { const k = j * nx + i; up(k, k + 1, 1); up(k, k + nx, 1); up(k, k + nx + 1, q); up(k, k + nx - 1, q) }
  const at = (u, v) => { const i = Math.floor((u - u0) / c), j = Math.floor((v - v0) / c); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i }, mid = k => [u0 + (k % nx + .5) * c, v0 + (Math.floor(k / nx) + .5) * c], gap = (u, v) => { const k = at(u, v); return k < 0 ? 0 : D[k] * c };
  // the nearest good place to stand
  const stand = (u, v) => { let best = null, b = 1e9; for (let k = 0; k < D.length; k++) { if (D[k] * c < .24) continue; const [x, y] = mid(k), d = Math.hypot(x - u, y - v) + Math.max(0, .34 - D[k] * c) * 1.5; if (d < b && d < 1.3) { b = d; best = [x, y] } } return best };
  const way = (a, b, tight) => { // shortest way that also likes to keep its distance
    const s = at(...a), e = at(...b), G = new Float32Array(nx * ny).fill(1e9), P = new Int32Array(nx * ny).fill(-1), H = [], push = (f, k) => { let i = H.length; H.push([f, k]); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= f) break; H[i] = H[p]; i = p } H[i] = [f, k] }, pop = () => { const t = H[0], l = H.pop(); if (H.length) { let i = 0; for (; ;) { let m = 2 * i + 1; if (m >= H.length) break; if (m + 1 < H.length && H[m + 1][0] < H[m][0]) m++; if (H[m][0] >= l[0]) break; H[i] = H[m]; i = m } H[i] = l } return t };
    const ex = e % nx, ey = Math.floor(e / nx); G[s] = 0; push(0, s);
    while (H.length) { const [f, k] = pop(); if (k == e) break; const x = k % nx, y = Math.floor(k / nx); if (f > G[k] + Math.hypot(x - ex, y - ey) + .01) continue;
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dy) continue; const m = k + dy * nx + dx, d = D[m] * c; if (d < tight && m != e) continue; const g = G[k] + Math.hypot(dx, dy) * (1 + 7 * Math.max(0, .5 - d)); if (g < G[m] - 1e-4) { G[m] = g; P[m] = k; push(g + Math.hypot(x + dx - ex, y + dy - ey), m) } } }
    if (P[e] < 0) return null; const R = []; for (let k = e; k >= 0; k = P[k]) R.push(mid(k)); R.reverse(); R[0] = a; R[R.length - 1] = b; return R };
  return { gap, stand, way };
}
const even = (P, st) => { const O = [P[0]]; let left = st; for (let i = 1; i < P.length; i++) { let [a, b] = P[i - 1]; const [c, d] = P[i]; let L = Math.hypot(c - a, d - b); while (L >= left) { const k = left / L; a += (c - a) * k; b += (d - b) * k; O.push([a, b]); L -= left; left = st } left -= L } O.push(P[P.length - 1]); return O };
function soft(P, gap) { // rounds the corners as long as it stays clear of everything
  P = even(P, .04); for (const s of [9, 6, 4, 2]) { const Q = P.map((p, i) => { const r = Math.min(s * 2, i, P.length - 1 - i); let a = 0, b = 0, w = 0; for (let k = -r; k <= r; k++) { const g = Math.exp(-k * k / (2 * s * s)); a += P[i + k][0] * g; b += P[i + k][1] * g; w += g } return [a / w, b / w] }); if (Q.every((q, i) => gap(...q) >= Math.min(.22, gap(...P[i]) - .01))) return even(Q, .04) } return P }
// eases towards a goal without jerks, never faster than top
const ease = (q, goal, time, top, dt) => { const o = 2 / time, x = o * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), m = top * time; let d = Math.max(-m, Math.min(m, q.x - goal)); const g = q.x - d, t = (q.v + o * d) * dt; q.v = (q.v - o * t) * e; q.x = g + (d + t) * e };
export function plan({ free, rooms, name, grid: { u0, v0, nx, ny, c }, stops }) {
  const F = floorMap(free, u0, v0, nx, ny, c), T = [], dt = 1 / FPS, missed = [], lift = walkAlong(ROUTE), marks = [];
  for (let t = 0, q; (q = lift(t)); t += dt) T.push(q.slice(0, 4));
  for (let i = 0; i < 45; i++) T.unshift(T[0].slice());
  let pos = ROUTE[ROUTE.length - 1].slice(0, 2); const last = T[T.length - 1], Y = { x: last[2], v: 0 }, P = { x: last[3], v: 0 };
  const face = ([u, v, h]) => [Math.atan2(pos[0] - u, v - pos[1]), Math.max(-.5, Math.min(.3, Math.atan2(h - EYE, Math.hypot(u - pos[0], v - pos[1])) * .9))];
  const add = (goal, time, top) => { ease(Y, near(Y.x, goal[0]), time, top, dt); ease(P, goal[1], .8, 20 * rad, dt); T.push([pos[0], pos[1], Y.x, P.x]) };
  for (const [room, u, v, looks] of stops || FLAT.tour || stopsFor(free)) {
    const to = F.stand(u, v), raw = to && (F.way(pos, to, .24) || F.way(pos, to, .17)); if (!raw) { missed.push(room); continue }
    const W = soft(raw, F.gap), L = (W.length - 1) * .04, at = s => { const k = Math.max(0, Math.min(W.length - 1.001, s / .04)), i = Math.floor(k), f = k - i; return [W[i][0] + (W[i + 1][0] - W[i][0]) * f, W[i][1] + (W[i + 1][1] - W[i][1]) * f] };
    let s = 0, w = 0; for (let n = 0; W.length > 1 && L - s > .01 && n < 3000; n++) { const left = L - s, ahead = at(Math.min(L, s + .9)), far = left > 1.1 ? [Math.atan2(pos[0] - ahead[0], ahead[1] - pos[1]), -.04] : face(looks[0]), dir = at(s + .12), off = left > .3 ? Math.abs(near(0, Math.atan2(pos[0] - dir[0], dir[1] - pos[1]) - Y.x)) / rad : 0, go = left > 1.1 ? Math.max(0, Math.min(1, (95 - off) / 55)) : Math.max(.35, Math.min(1, (150 - off) / 70));
      const want = Math.min(.85 * go, Math.sqrt(2 * .5 * left) + .03); w += Math.max(-1.1 * dt, Math.min(.7 * dt, want - w)); s = Math.min(L, s + Math.max(0, w) * dt); pos = at(s); add(far, .75, 58 * rad) }
    marks.push({ room, t: T.length / FPS });
    looks.forEach((q, i) => { const g = face(q); let still = 0; for (let n = 0; n < 400 && still < (i == looks.length - 1 ? .35 : .5); n++) { add(g, .85, 34 * rad); if (Math.abs(near(0, g[0] - Y.x)) < 5 * rad) still += dt } });
  }
  for (let i = 0; i < 75; i++) add([Y.x, P.x], .85, 34 * rad);
  // one last pass over everything, so nothing starts or stops suddenly
  const N = T.length, S = 5, K = Array.from({ length: 4 * S + 1 }, (_, i) => Math.exp(-((i - 2 * S) ** 2) / (2 * S * S))), sum = K.reduce((a, b) => a + b), Q = T.map((_, i) => [0, 1, 2, 3].map(d => { let a = 0; for (let k = -2 * S; k <= 2 * S; k++) a += T[Math.max(0, Math.min(N - 1, i + k))][d] * K[k + 2 * S]; return a / sum }));
  const notes = [], seen = new Set(); Q.forEach(([u, v], i) => { const r = rooms.find(r => u > r[2][0] && u < r[2][1] && v > r[2][2] && v < r[2][3]); if (r && r[1] && !seen.has(r[0])) { seen.add(r[0]); notes.push({ t: i / FPS, name: name(r[0]), size: r[1] }) } });
  const end = (N - 1) / FPS; return { end, notes, missed, marks, track: Q, gap: F.gap, at: t => { const k = Math.max(0, Math.min(N - 1.001, t * FPS)), i = Math.floor(k), f = k - i; return Q[i].map((a, d) => a + (Q[i + 1][d] - a) * f) } };
}

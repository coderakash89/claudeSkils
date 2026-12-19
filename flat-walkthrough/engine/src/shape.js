// From measurements to solid shapes. No browser needed, so the plan check and the page use exactly the same numbers.
export const SIDES = { front: 1, back: 2, left: 3, right: 4 };
export const TYPES = ['living', 'dining', 'kitchen', 'bedroom', 'master', 'kids', 'study', 'toilet', 'wardrobe', 'passage', 'entry', 'balcony', 'utility', 'store', 'pooja'];
export const HEIGHTS = { ceiling: 2.74, door: 2.1, sill: .9, head: 2.1, slider: 2.4, vent_sill: 1.5, vent_head: 2.1, rail: 1.06, parapet: 1.1 };
const E = 1e-4, inside = (q, u, v, e = 0) => u > q[0] + e && u < q[1] - e && v > q[2] + e && v < q[3] - e;
const uniq = a => [...a].sort((x, y) => x - y).filter((x, i, b) => !i || x - b[i - 1] > 5e-4);
export function shape(F) {
  const hs = { ...HEIGHTS, ...F.heights }, H = hs.ceiling, R = F.rooms, out = F.outline, voids = [...(F.voids || [])], low = (F.low_walls || []).map(w => ({ height: hs.parapet, ...w })), errors = [];
  const inRoom = (u, v) => R.find(r => inside(r.rect, u, v)), inOut = (u, v) => out.some(q => inside(q, u, v)) && !voids.some(q => inside(q, u, v));
  // a balcony is open, with a railing, on the side opposite its door, unless the room says open_sides: ['front', 'left'] or [] for none
  for (const r of R) { if (r.type != 'balcony' && !r.open_sides) continue; const [a, b, c, d] = r.rect; let L = r.open_sides; if (!L) { const o = (F.openings || []).find(o => { const m = (o.span[0] + o.span[1]) / 2, [p, q] = o.dir == 'u' ? [m, o.at] : [o.at, m]; return o.kind != 'window' && p > a - .5 && p < b + .5 && q > c - .5 && q < d + .5 && !inside(r.rect, p, q) }); L = [!o ? 'front' : o.dir == 'u' ? o.at < (c + d) / 2 ? 'front' : 'back' : o.at < (a + b) / 2 ? 'right' : 'left'] }
    for (const n of L) { const k = SIDES[n]; if (!k) { errors.push(`${r.name}: open side "${n}" is not known`); continue } const at = t => k == 1 ? [(a + b) / 2, d + t] : k == 2 ? [(a + b) / 2, c - t] : k == 3 ? [a - t, (c + d) / 2] : [b + t, (c + d) / 2]; let t = .005; while (t < .5 && inOut(...at(t))) t += .005; if (t >= .5) { if (r.open_sides) errors.push(`${r.name}: the ${n} side cannot be open, because there is something behind it`); continue } if (t > .006) voids.push(k == 1 ? [a, b, d, d + t] : k == 2 ? [a, b, c - t, c] : k == 3 ? [a - t, a, c, d] : [b, b + t, c, d]) } }
  const solidAt = (u, v) => inOut(u, v) && !inRoom(u, v) && !low.some(w => inside(w.rect, u, v));
  // every opening is given by where it runs along the wall and one point inside the wall; the wall's thickness is found here
  const ops = (F.openings || []).map((o, i) => {
    const al = o.dir == 'u', mid = (o.span[0] + o.span[1]) / 2, at = al ? t => solidAt(mid, t) : t => solidAt(t, mid), n = `opening ${i + 1} (${o.kind}${o.name ? ', ' + o.name : ''})`;
    let c = o.at; if (!at(c)) { for (let k = 1; k < 40 && !at(c); k++) c = o.at + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .01 } if (!at(c)) { errors.push(`${n}: there is no wall at ${al ? 'v' : 'u'} = ${o.at}`); return null }
    let a = c, b = c; while (at(a - .0025) && c - a < .8) a -= .0025; while (at(b + .0025) && b - c < .8) b += .0025; a -= .0025; b += .0025;
    // snap to the real edges, so no sliver of wall is left
    const ed = uniq([...R.map(r => r.rect), ...out, ...voids, ...low.map(w => w.rect)].flatMap(q => al ? [q[2], q[3]] : [q[0], q[1]])), snap = t => ed.reduce((p, q) => Math.abs(q - t) < Math.abs(p - t) ? q : p, 1e9); const sa = snap(a), sb = snap(b); if (Math.abs(sa - a) < .012) a = sa; if (Math.abs(sb - b) < .012) b = sb;
    if (b - a > .6) errors.push(`${n}: the wall here is ${(b - a).toFixed(2)} m thick. Is a room or shaft missing?`);
    const rect = al ? [o.span[0], o.span[1], a, b] : [a, b, o.span[0], o.span[1]], side = s => { const t = s > 0 ? b + .06 : a - .06; return inRoom(al ? mid : t, al ? t : mid)?.name || null }, rooms = [side(-1), side(1)];
    const wet = rooms.some(q => R.find(r => r.name == q)?.type == 'toilet'), glass = /window|slider/.test(o.kind);
    const sill = o.sill ?? (o.kind == 'window' ? wet ? hs.vent_sill : hs.sill : 0), head = o.head ?? (o.kind == 'window' ? wet ? hs.vent_head : hs.head : o.kind == 'slider' ? hs.slider : hs.door);
    // which way a door opens, unless the file says so: into the more private room, against the nearer side wall
    const rank = n => n == null ? -1 : ['passage', 'living', 'dining', 'entry', 'kitchen', 'balcony', 'utility', 'bedroom', 'kids', 'study', 'master', 'store', 'pooja', 'wardrobe', 'toilet'].indexOf(R.find(r => r.name == n).type), swing = o.swing || (rank(rooms[1]) >= rank(rooms[0]) ? '+' : '-'), into = R.find(r => r.name == rooms[swing == '+' ? 1 : 0])?.rect, hinge = o.hinge || (into && (al ? into[1] - o.span[1] < o.span[0] - into[0] : into[3] - o.span[1] < o.span[0] - into[2]) ? 'b' : 'a');
    for (const e of o.span) { const p = al ? [e, c] : [c, e]; for (const d of [-.02, .02]) { const q = al ? [e + (e == o.span[0] ? .02 : -.02), c] : [c, e + (e == o.span[0] ? .02 : -.02)]; if (!solidAt(...q)) { errors.push(`${n}: it is wider than the wall it sits in, near ${p.map(x => x.toFixed(2)).join(', ')}`); break } } }
    return { ...o, swing, hinge, i, al, rect, rooms, sill, head: Math.min(head, H), wet, glass, thick: b - a, mid: [(rect[0] + rect[1]) / 2, (rect[2] + rect[3]) / 2], w: o.span[1] - o.span[0] }
  }).filter(Boolean);
  const rects = [...out, ...voids, ...R.map(r => r.rect), ...ops.map(o => o.rect), ...low.map(w => w.rect)], U = uniq(rects.flatMap(q => [q[0], q[1]])), V = uniq(rects.flatMap(q => [q[2], q[3]]));
  const ext = [Math.min(...out.map(q => q[0])), Math.max(...out.map(q => q[1])), Math.min(...out.map(q => q[2])), Math.max(...out.map(q => q[3]))];
  // height bands that are wall at a point
  const bands = (u, v) => { if (!inOut(u, v)) return []; const l = low.find(w => inside(w.rect, u, v)); if (inRoom(u, v)) return []; if (l) return [[0, l.height]]; const o = ops.find(o => inside(o.rect, u, v)); return o ? [[0, o.sill], [o.head, H]].filter(q => q[1] - q[0] > .002) : [[0, H]] };
  // a box grid with its lines on every edge; faces only where wall meets air
  const walls = top => {
    const Y = uniq([0, top, ...ops.flatMap(o => [o.sill, o.head]), ...low.map(w => w.height)].filter(y => y <= top + E)), nu = U.length - 1, nv = V.length - 1, ny = Y.length - 1, S = new Uint8Array((nu + 2) * (nv + 2) * (ny + 2)), ix = (i, j, k) => (i + 1) + (nu + 2) * ((j + 1) + (nv + 2) * (k + 1));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const b = bands((U[i] + U[i + 1]) / 2, (V[j] + V[j + 1]) / 2); if (b.length) for (let k = 0; k < ny; k++) { const y = (Y[k] + Y[k + 1]) / 2; if (b.some(q => y > q[0] && y < q[1])) S[ix(i, j, k)] = 1 } }
    const P = [], N = [], quad = (a, b, c, d, n) => { for (const p of [a, b, c, a, c, d]) { P.push(...p); N.push(...n) } }; // corners counter-clockwise seen from outside, as [u, v, y]
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) for (let k = 0; k < ny; k++) { if (!S[ix(i, j, k)]) continue; const a = U[i], b = U[i + 1], c = V[j], d = V[j + 1], p = Y[k], q = Y[k + 1];
      if (!S[ix(i + 1, j, k)]) quad([b, c, p], [b, d, p], [b, d, q], [b, c, q], [1, 0, 0]); if (!S[ix(i - 1, j, k)]) quad([a, d, p], [a, c, p], [a, c, q], [a, d, q], [-1, 0, 0]);
      if (!S[ix(i, j + 1, k)]) quad([b, d, p], [a, d, p], [a, d, q], [b, d, q], [0, 1, 0]); if (!S[ix(i, j - 1, k)]) quad([a, c, p], [b, c, p], [b, c, q], [a, c, q], [0, -1, 0]);
      if (!S[ix(i, j, k + 1)]) quad([a, c, q], [b, c, q], [b, d, q], [a, d, q], [0, 0, 1]); if (k && !S[ix(i, j, k - 1)]) quad([a, d, p], [b, d, p], [b, c, p], [a, c, p], [0, 0, -1]) }
    return { P, N } };
  // rails along the open edges of balconies
  const rails = []; for (const r of R) if (r.type == 'balcony' || r.rail) { const [a, b, c, d] = r.rect; for (const [p, q, n] of [[[a, d], [b, d], [0, 1]], [[a, c], [b, c], [0, -1]], [[a, c], [a, d], [-1, 0]], [[b, c], [b, d], [1, 0]]]) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.round(L / .05); let s = -1; for (let i = 0; i <= m; i++) { const t = (i + .5) / m, u = p[0] + (q[0] - p[0]) * t + n[0] * .04, v = p[1] + (q[1] - p[1]) * t + n[1] * .04, open = i < m && !inRoom(u, v) && !bands(u, v).length; if (open && s < 0) s = i; if (!open && s >= 0) { if ((i - s) * L / m > .25) rails.push({ a: [p[0] + (q[0] - p[0]) * s / m, p[1] + (q[1] - p[1]) * s / m], b: [p[0] + (q[0] - p[0]) * i / m, p[1] + (q[1] - p[1]) * i / m], n, h: hs.rail }); s = -1 } } } }
  // 5 cm floor squares: 0 free, 1 wall, 3 outside
  const cell = .05, x0 = Math.floor((ext[0] - .25) / cell) * cell, y0 = Math.floor((ext[2] - .25) / cell) * cell, nx = Math.ceil((ext[1] + .25 - x0) / cell), ny = Math.ceil((ext[3] + .25 - y0) / cell), cells = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = x0 + (i + .5) * cell + 7e-4, v = y0 + (j + .5) * cell + 7e-4; /* never exactly on the line between two rooms */ cells[j * nx + i] = !inOut(u, v) && !inRoom(u, v) ? 3 : inRoom(u, v) ? 0 : bands(u, v).some(b => b[0] < .05) ? 1 : 0 }
  for (const r of rails) { const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]); for (let t = 0; t <= L; t += .02) { const i = Math.floor((r.a[0] + (r.b[0] - r.a[0]) * t / L - r.n[0] * .03 - x0) / cell), j = Math.floor((r.a[1] + (r.b[1] - r.a[1]) * t / L - r.n[1] * .03 - y0) / cell); cells[j * nx + i] = 1 } }
  return { H, hs, ext, U, V, ops, low, rails, walls, bands, inRoom, inOut, errors, grid: { cell, x0, y0, nx, ny, cells }, main: ops.find(o => o.main) };
}

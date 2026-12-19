// Built-in fittings from the flat file: kitchen counters, island, bathrooms, the utility counter and the ceiling spotlights.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { F, HT, X, Z, is } from './flat.js';
import { SIDES } from './shape.js';
import { merge } from './shell.js';

const rectOf = n => F.rooms.find(r => r.name == n)?.rect;
// a frame standing at a wall: s runs along the wall (plan metres), t is the distance from the wall into the room
export function frame(room, side) {
  const [a, b, c, d] = rectOf(room), k = SIDES[side] || side, al = k < 3, at = (s, t) => k == 1 ? [s, d - t] : k == 2 ? [s, c + t] : k == 3 ? [a + t, s] : [b - t, s], ry = [0, 0, Math.PI, Math.PI / 2, -Math.PI / 2][k]; // ry turns a piece whose back is at -z
  return { k, al, at, ry, rect: (s0, s1, t0, t1) => { const p = at(s0, t0), q = at(s1, t1); return [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])] }, lo: al ? a : c, hi: al ? b : d };
}
const bathDefaults = { basin: [.7, .5], wc: [.6, .55] };

// floor rectangles taken up by fittings; used for walking, fit checks and the 2D drawing
export function taken() {
  const K = {}, B = []; for (const l of F.kitchen?.layouts || []) K[l.id] = { runs: l.runs.map(r => frame(r.room || F.kitchen.room, r.side).rect(r.from, r.to, 0, r.depth || .6)), tall: [], isl: l.island || null, up: l.runs.flatMap(r => { const f = frame(r.room || F.kitchen.room, r.side); return [...(r.uppers || []).map(([a, b]) => [...f.rect(a, b, 0, .34), 1.49, 2.25]), ...(r.hob != null ? [[...f.rect(r.hob - .3, r.hob + .3, 0, .48), 1.6, HT]] : [])] }) };
  for (const q of F.bath || []) { if (q.basin) { const f = frame(q.room, q.basin.side); B.push(f.rect(q.basin.at - .35, q.basin.at + .35, 0, .5)) } if (q.wc) { const f = frame(q.room, q.wc.side); B.push(f.rect(q.wc.at - .24, q.wc.at + .24, 0, .62)) } if (q.tub) B.push(q.tub) }
  const u = F.utility, U = u ? frame(u.room, u.side).rect(u.from, u.to, 0, .6) : null; return { K, B, U };
}

export function fittings({ boxUV, M }) {
  const grp = () => new T.Group(), add = (g, q, m) => { const o = new T.Mesh(boxUV(q), m); o.castShadow = !m.transparent; o.receiveShadow = true; g.add(o); return o };
  const box = (g, [a, b, c, d], y0, y1, m, r) => { const w = b - a, h = y1 - y0, e = d - c; if (w < 1e-4 || h < 1e-4 || e < 1e-4) return; const q = r ? new RoundedBoxGeometry(w, h, e, 3, Math.min(r, w / 2.1, h / 2.1, e / 2.1)) : new T.BoxGeometry(w, h, e); q.translate(X((a + b) / 2), (y0 + y1) / 2, Z((c + d) / 2)); return add(g, q, m) };
  const loft = (pts, rows, cap) => { const n = pts.length, p = [], ix = []; rows.forEach(([y, s, dx = 0]) => pts.forEach(([x, z]) => p.push(x * s + dx, y, z * s))); for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n, c = a + n, d = b + n; ix.push(a, c, b, b, c, d) } if (cap) { const k = p.length / 3, l = rows.at(-1); p.push(l[2] || 0, l[0], 0); for (let i = 0; i < n; i++) ix.push((rows.length - 1) * n + i, k, (rows.length - 1) * n + (i + 1) % n) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g };
  const oval = (a, b, e = 2.6, n = 48) => Array.from({ length: n }, (_, i) => { const t = i / n * 6.28319, c = Math.cos(t), s = Math.sin(t); return [a * Math.sign(c) * Math.abs(c) ** (2 / e), b * Math.sign(s) * Math.abs(s) ** (2 / e)] });
  // shapes below are drawn with the wall towards +x; turn() makes them face the room from any wall
  const turn = { 1: Math.PI / 2, 2: -Math.PI / 2, 3: Math.PI, 4: 0 }, put = (g, q, m, f, s, t) => { q.rotateY(turn[f.k]); const [u, v] = f.at(s, t); q.translate(X(u), 0, Z(v)); return add(g, q, m) };
  const rod = (g, r, A, B, m) => { const a = new T.Vector3(X(A[0]), A[2], Z(A[1])), b = new T.Vector3(X(B[0]), B[2], Z(B[1])), q = new T.CylinderGeometry(r, r, a.distanceTo(b), 16); q.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())); q.translate(...a.add(b).multiplyScalar(.5).toArray()); add(g, q, m) };
  const holed = (g, f, [s0, s1, t0, t1], y0, y1, m, h) => { if (!h) return box(g, f.rect(s0, s1, t0, t1), y0, y1, m); const [a, b, c, d] = h; box(g, f.rect(s0, a, t0, t1), y0, y1, m); box(g, f.rect(b, s1, t0, t1), y0, y1, m); box(g, f.rect(a, b, t0, c), y0, y1, m); box(g, f.rect(a, b, d, t1), y0, y1, m) };
  const bowl = (g, f, [a, b, c, d], y, h) => { const t = .006, m = M.sink; for (const [p, lo, hi] of [[[a, b, c, d], y - h, y - h + t], [[a, a + t, c, d], y - h, y], [[b - t, b, c, d], y - h, y], [[a, b, c, c + t], y - h, y], [[a, b, d - t, d], y - h, y]]) box(g, f.rect(...p), lo, hi, m); const q = new T.CylinderGeometry(.028, .028, .004, 20), [u, v] = f.at((a + b) / 2, (c + d) / 2); q.translate(X(u), y - h + t + .002, Z(v)); add(g, q, M.chrome) };
  const tap = (g, f, s, t, y) => { const P = (t, h) => [...f.at(s, t), h]; rod(g, .02, P(t, y), P(t, y + .03), M.chrome); rod(g, .012, P(t, y), P(t, y + .27), M.chrome); rod(g, .011, P(t, y + .265), P(t + .18, y + .255), M.chrome); rod(g, .012, P(t + .18, y + .26), P(t + .18, y + .21), M.chrome) };

  // ---- kitchen layouts: counters against walls, upper cabinets, chimney, island
  const layouts = {}, splash = {}, isl = {}, upper = {}, hand = {};
  for (const l of F.kitchen?.layouts || []) {
    const k = layouts[l.id] = grp(), sp = splash[l.id] = grp(), is_ = isl[l.id] = grp();
    for (const r of l.runs) {
      const f = frame(r.room || F.kitchen.room, r.side), D = r.depth || .6, a = r.from, b = r.to, sink = r.sink != null ? [r.sink - .3, r.sink + .3, .13, .48] : null, n = Math.max(1, Math.round((b - a) / .75)), w = (b - a) / n;
      box(k, f.rect(a, b, 0, D - .05), 0, .1, M.gap); box(k, f.rect(a + .002, b - .002, 0, D - .022), .1, .86, M.gap);
      for (let i = 0; i < n; i++) { const s0 = a + i * w + .0015, s1 = a + (i + 1) * w - .0015, mid = (s0 + s1) / 2, door = sink && mid > sink[0] - .15 && mid < sink[1] + .15; for (const [p, q] of door ? [[.1, .835]] : [[.1, .345], [.365, .61], [.63, .835]]) { box(k, f.rect(s0, s1, D - .02, D), p, q, M.base); box(k, f.rect(mid - Math.min(.16, w * .25), mid + Math.min(.16, w * .25), D, D + .018), q - .035, q - .025, M.hand) } }
      for (const e of [a, b]) if (e > f.lo + .05 && e < f.hi - .05) box(k, f.rect(e == a ? e - .016 : e, e == a ? e : e + .016, 0, D), 0, .86, M.base);
      holed(k, f, [a - (a > f.lo + .05 ? .018 : 0), b + (b < f.hi - .05 ? .018 : 0), 0, D + .022], .86, .9, M.count, sink);
      box(sp, f.rect(a, b, 0, .01), .9, 1.5, M.splash);
      if (sink) { bowl(k, f, sink, .902, .18); holed(k, f, [sink[0] - .04, sink[1] + .04, .09, .52], .9, .903, M.steel, sink); tap(k, f, r.sink, .07, .9) }
      if (r.hob != null) { const s = r.hob; box(k, f.rect(s - .3, s + .3, .08, .52), .9, .908, M.gap); for (const [x, t] of [[-.15, .19], [.15, .19], [-.15, .41], [.15, .41]]) { const q = new T.TorusGeometry(.07, .0025, 6, 36), [u, v] = f.at(s + x, t); q.rotateX(Math.PI / 2); q.translate(X(u), .909, Z(v)); add(k, q, M.steel) }
        box(k, f.rect(s - .3, s + .3, 0, .48), 1.6, 1.66, M.hood); box(k, f.rect(s - .22, s + .22, 0, .36), 1.66, 1.8, M.hood); box(k, f.rect(s - .13, s + .13, 0, .27), 1.8, HT, M.hood); box(sp, f.rect(s - .32, s + .32, 0, .008), 1.5, HT, M.splash) }
      for (const [p, q] of r.uppers || []) { const c = Math.max(1, Math.round((q - p) / .5)), e = (q - p) / c; box(k, f.rect(p, q, 0, .32), 1.5, 2.25, M.gap); for (let i = 0; i < c; i++) box(k, f.rect(p + i * e + .0015, p + (i + 1) * e - .0015, .32, .34), 1.49, 2.25, M.top); for (const x of [p, q]) box(k, f.rect(x == p ? x : x - .016, x == p ? x + .016 : x, 0, .321), 1.49, 2.25, M.top); box(k, f.rect(p, q, 0, .32), 1.488, 1.5, M.top); box(k, f.rect(p, q, 0, .322), 2.25, 2.262, M.top); box(k, f.rect(p + .03, q - .03, .28, .295), 1.48, 1.488, M.strip) }
    }
    if (l.island) { const [a, b, c, d] = l.island, n = Math.max(1, Math.round((d - c) / .6)), m = Math.max(1, Math.round((b - a) / .6)), lng = b - a > d - c; box(is_, [a + .05, b - .05, c + .05, d - .05], 0, .08, M.gap); box(is_, [a + .03, b - .03, c + .03, d - .03], .08, .86, M.gap); const g = .0015; for (const [p, q] of [[.08, .345], [.365, .61], [.63, .835]]) { if (lng) for (let i = 0; i < m; i++) for (const y of [c + .012, d - .03]) box(is_, [a + .012 + i * (b - a - .024) / m + g, a + .012 + (i + 1) * (b - a - .024) / m - g, y, y + .018], p, q, M.base); else for (let i = 0; i < n; i++) for (const x of [a + .012, b - .03]) box(is_, [x, x + .018, c + .012 + i * (d - c - .024) / n + g, c + .012 + (i + 1) * (d - c - .024) / n - g], p, q, M.base) } if (lng) for (const x of [a + .012, b - .03]) box(is_, [x, x + .018, c + .012, d - .012], .08, .86, M.base); else for (const y of [c + .012, d - .03]) box(is_, [a + .012, b - .012, y, y + .018], .08, .86, M.base); box(is_, l.island, .86, .9, M.count) }
  }

  // ---- bathrooms: basin on a slim slab with a mirror above, wall-hung WC on a ledge, shower glass, bathtub
  const bath = grp(), mirrors = [], slabs = {}, Dp = (() => { const p = []; for (let i = 0; i <= 8; i++) p.push([.14 - .3 * i / 8, .18]); for (let i = 1; i < 24; i++) { const t = Math.PI / 2 + Math.PI * i / 24; p.push([-.16 + .2 * Math.cos(t), .18 * Math.sin(t)]) } for (let i = 0; i <= 8; i++) p.push([-.16 + .3 * i / 8, -.18]); return p })();
  for (const q of F.bath || []) {
    const st = slabs[q.room] = M.ledge(q.room);
    if (q.basin) { const f = frame(q.room, q.basin.side), s = q.basin.at, P = (t, y) => [...f.at(s, t), y]; box(bath, f.rect(s - .35, s + .35, 0, .5), .8, .86, M.white, .006); put(bath, loft(oval(.17, .25), [[.86, .74], [.9, .86], [.99, 1], [.995, .985], [.985, .95], [.91, .8], [.885, .55]], true), M.white, f, s, .26);
      rod(bath, .016, P(.26, .5), P(.26, .8), M.chrome); rod(bath, .032, P(.26, .455), P(.26, .585), M.chrome); rod(bath, .014, P(.005, .5), P(.26, .5), M.chrome); rod(bath, .013, P(.05, .86), P(.05, 1.1), M.chrome); rod(bath, .01, P(.05, 1.095), P(.17, 1.085), M.chrome);
      if (q.basin.mirror !== false) { const t = .022; box(bath, f.rect(s - .315, s + .315, .002, .018), 1.085, 1.915, M.chrome); mirrors.push([f.al ? 'z' : 'x', f.al ? Z(f.at(s, t)[1]) : X(f.at(s, t)[0]), { 1: 1, 2: -1, 3: 1, 4: -1 }[f.k], ...(f.al ? [X(s - .3), X(s + .3)] : [Z(s + .3), Z(s - .3)]), 1.1, 1.9]) } }
    if (q.wc) { const f = frame(q.room, q.wc.side), s = q.wc.at; box(bath, f.rect(s - .29, s + .29, 0, .16), 0, 1.12, st); box(bath, f.rect(s - .3, s + .3, 0, .172), 1.12, 1.145, M.white); box(bath, f.rect(s - .12, s + .12, .16, .172), .86, 1.02, M.chrome, .005); put(bath, loft(Dp, [[.09, .34, .07], [.12, .5, .055], [.2, .74, .03], [.3, .94, .008], [.375, 1]], true), M.white, f, s, .3); put(bath, loft(Dp, [[.378, 1.015], [.382, 1.03], [.412, 1.03], [.42, 1]], true), M.white, f, s, .3); const j = q.basin && q.basin.at < s ? -.35 : .35; rod(bath, .011, [...f.at(s + j, .195), .5], [...f.at(s + j, .195), .7], M.chrome); box(bath, f.rect(s + j - .025, s + j + .025, .16, .22), .69, .74, M.chrome, .008) }
    if (q.shower) { const { side, at, glass } = q.shower, f = frame(q.room, side), P = (t, y) => [...f.at(at, t), y]; box(bath, f.rect(at - .04, at + .04, 0, .03), .95, 1.12, M.chrome, .006); rod(bath, .01, P(.04, 1.1), P(.04, 2.05), M.chrome); rod(bath, .01, P(.04, 2.05), P(.34, 2.05), M.chrome); { const c = new T.CylinderGeometry(.1, .1, .012, 36), [u, v] = f.at(at, .34); c.translate(X(u), 2.03, Z(v)); add(bath, c, M.chrome) } if (glass) { const [a, b, c, d] = glass; box(bath, glass, 0, 2, M.glass); const al = b - a > d - c; box(bath, al ? [a, b, c - .006, d + .006] : [a - .006, b + .006, c, d], 2, 2.02, M.chrome) } }
    if (q.tub) { const [a, b, c, d] = q.tub, r = rectOf(q.room), o = oval((b - a) / 2 - .05, (d - c) / 2 - .05, 5, 72), m = [(a + b) / 2, (c + d) / 2]; for (const [p, e] of [[[a, b, c, c + .02], Math.abs(c - r[2]) > .03], [[a, b, d - .02, d], Math.abs(d - r[3]) > .03], [[a, a + .02, c, d], Math.abs(a - r[0]) > .03], [[b - .02, b, c, d], Math.abs(b - r[1]) > .03]]) if (e) box(bath, p, 0, .54, st); const t = loft(o, [[.545, 1.08], [.565, 1.07], [.57, 1], [.565, .95], [.5, .92], [.22, .84], [.16, .72]], true); t.translate(X(m[0]), 0, Z(m[1])); add(bath, t, M.white); box(bath, [a, b, c, c + .05], .5, .56, st); box(bath, [a, b, d - .05, d], .5, .56, st); box(bath, [a, a + .05, c, d], .5, .56, st); box(bath, [b - .05, b, c, d], .5, .56, st);
      const lng = b - a > d - c, e = lng ? [b - .09, (c + d) / 2] : [(a + b) / 2, d - .09], g = lng ? [-.2, 0] : [0, -.2]; rod(bath, .016, [...e, .56], [...e, .73], M.chrome); rod(bath, .013, [...e, .72], [e[0] + g[0], e[1] + g[1], .72], M.chrome) }
  }
  // ---- utility: counter with a sink, space below for a washing machine
  const dry = grp(); if (F.utility) { const u = F.utility, f = frame(u.room, u.side), h = u.sink != null ? [u.sink - .22, u.sink + .22, .13, .49] : null; holed(dry, f, [u.from, u.to, 0, .6], .865, .9, M.granite, h); for (const s of [u.from, u.to]) { const w = s == u.from ? s : s - .03; if (Math.abs(s - f.lo) > .05 && Math.abs(s - f.hi) > .05) box(dry, f.rect(w, w + .03, 0, .58), 0, .865, M.granite) } if (h) { bowl(dry, f, h, .902, .2); holed(dry, f, [h[0] - .04, h[1] + .04, .09, .53], .9, .904, M.steel, h); tap(dry, f, u.sink, .06, .9); rod(dry, .02, [...f.at(u.sink, .31), .09], [...f.at(u.sink, .31), .7], M.white) } }
  // ---- the lamp over the dining table
  const pend = (u, v) => { const pend = grp(); rod(pend, .003, [u, v, 1.75], [u, v, HT], M.gap); const q = new T.CylinderGeometry(.04, .22, .2, 48, 1, true); q.translate(X(u), 1.62, Z(v)); const m = M.shade; add(pend, q, m); const c = new T.CylinderGeometry(.04, .04, .05, 20); c.translate(X(u), 1.74, Z(v)); add(pend, c, m); const r = new T.CylinderGeometry(.05, .05, .03, 24); r.translate(X(u), HT - .015, Z(v)); add(pend, r, m); return join(pend) };
  const join = g => { const M_ = new Map(); for (const o of [...g.children]) { (M_.get(o.material) || M_.set(o.material, []).get(o.material)).push(o); g.remove(o) } for (const L of M_.values()) g.add(merge(L)); return g };
  for (const L of [layouts, splash, isl]) for (const k in L) join(L[k]); return { layouts, splash, isl, bath: join(bath), dry: join(dry), pend, mirrors, slabs };
}

// small ceiling spotlights in a line near every wall
export const PITCH = 1.3, OFF = .28;
export function spots(rects) {
  const g = new T.Group(), L = []; for (const [x0, x1, z0, z1] of rects) for (const [a, b, f] of [[x0, x1, t => [t, z0 + OFF]], [x0, x1, t => [t, z1 - OFF]], [z0, z1, t => [x0 + OFF, t]], [z0, z1, t => [x1 - OFF, t]]]) { const n = Math.max(1, Math.floor((b - a) / PITCH + .5)), p = (b - a) / n; for (let i = 0; i < n; i++) L.push(f(a + (i + .5) * p)) }
  const m = new T.Matrix4(), ring = new T.InstancedMesh(new T.CylinderGeometry(.042, .042, .006, 24), new T.MeshStandardMaterial({ color: '#d9d7d2', roughness: .4 }), L.length), lit = new T.InstancedMesh(new T.CylinderGeometry(.026, .026, .004, 20), new T.MeshBasicMaterial({ color: '#fff3dd' }), L.length);
  g.userData.at = L; g.userData.lit = lit; lit.material.color.set('#ffffff'); L.forEach(([x, z], i) => { ring.setMatrixAt(i, m.makeTranslation(x, HT - .001, z)); lit.setMatrixAt(i, m.makeTranslation(x, HT - .005, z)) }); for (const o of [ring, lit]) { o.computeBoundingSphere(); g.add(o) } return g }

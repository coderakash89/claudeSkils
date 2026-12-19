// Dining sets: a table with its chairs, moved as one piece. Centre at 0, long side along x. Metres.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const H = .75, cyl = (a, b, h, n = 24) => new T.CylinderGeometry(a, b, h, n);
// id: [name, size text, kind, length, depth, chairs as [x, z, turn]] ; turn 0 = chair on the +z side, facing the table
const row = (xs, d) => xs.flatMap(x => [[x, d / 2, 0], [x, -d / 2, Math.PI]]), ends = w => [[w / 2, 0, Math.PI / 2], [-w / 2, 0, -Math.PI / 2]];
const ring = (n, r, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i * 2 * Math.PI / n; return [Math.sin(a) * r, Math.cos(a) * r, a] });
export const DINING = {
  dt2: ['Small table for 2', '75 × 75 cm', 'rect', .75, .75, ends(.75)],
  dt4: ['Square table for 4', '95 × 95 cm', 'rect', .95, .95, [...row([0], .95), ...ends(.95)]],
  dtr4: ['Round table for 4', '110 cm across', 'round', 1.1, 1.1, ring(4, .55)],
  dt4l: ['Table for 4', '120 × 75 cm', 'rect', 1.2, .75, row([-.28, .28], .75)],
  dt6: ['Table for 6', '165 × 90 cm', 'rect', 1.65, .9, row([-.52, 0, .52], .9)],
  dto6: ['Oval table for 6', '180 × 100 cm', 'oval', 1.8, 1, [...row([-.3, .3], 1), ...ends(1.8)]],
  dtr6: ['Round table for 6', '135 cm across', 'round', 1.35, 1.35, ring(6, .675)],
  dtb: ['Table for 6 with a bench', '160 × 90 cm', 'bench', 1.6, .9, [-.5, 0, .5].map(x => [x, -.45, Math.PI])],
  dt8: ['Long table for 8', '210 × 100 cm', 'rect', 2.1, 1, [...row([-.6, 0, .6], 1), ...ends(2.1)]]
};
export const TOPS = { room: 'Room wood', oak: 'Oak', walnut: 'Walnut', teak: 'Teak', white: 'White', marble: 'White marble', granite: 'Black granite', glass: 'Glass' };
export const SEATS = { wood: 'Wooden', soft: 'Cushioned', cane: 'Cane back', shell: 'White shell' };
export const TUCK = .1; // how far a chair stands under the table
const rx = (q, a) => q.rotateX(a), leg = (x, z, h, m, r = .018, s = .06) => { const q = cyl(r, r * .65, h, 14); q.rotateZ(x > 0 ? s : -s); q.rotateX(z > 0 ? -s : s); return [q, 0, 0, x, h / 2, z, m] };
// a chair facing -z, its front edge at z = 0; seat 45 cm high
function seat(kind, wood) {
  const F = 'Cushion_Fabric', z = .23, P = [];
  if (kind == 'shell') {
    const n = 18, m = 26, V = [], I = [], wh = 'shell';
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { // profile: flat seat, then a curve up into the back
      const t = j / m, u = i / n * 2 - 1, k = Math.max(0, (t - .5) / .5), w = (.225 - .035 * k * k) * (t < .12 ? .86 + t * 1.17 : 1), y = .44 + .38 * Math.pow(k, 1.35), zz = .02 + Math.min(t, .5) / .5 * .34 + .1 * Math.sin(k * Math.PI / 2);
      V.push(u * w, y + u * u * .035 * (1 - k) - .13 * u ** 4 * k * k, zz - u * u * .06 * k * (1 - .5 * k));
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1) }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(V, 3)); q.setIndex(I); q.computeVertexNormals();
    P.push([q, 0, 0, 0, 0, 0, wh], [.36, .03, .32, 0, .455, .2, F, .014]);
    for (const x of [-.15, .15]) for (const d of [.08, .34]) P.push(leg(x, d - z, .43, wood, .015)); for (const p of P.slice(-4)) p[5] += z;
    return P;
  }
  if (kind == 'soft') {
    const b = new RoundedBoxGeometry(.45, .42, .07, 3, .032); rx(b, .12);
    P.push([.46, .1, .44, 0, .43, .23, F, .035], [b, 0, 0, 0, .68, .445, F]); for (const x of [-.17, .17]) for (const d of [.07, .39]) { const l = leg(x, d - z, .39, wood, .017, .04); l[5] += z; P.push(l) } return P;
  }
  const bar = (w, h, d, x, y, zz, m = wood, r = .008) => P.push([w, h, d, x, y, zz, m, r]);
  bar(.44, .03, .43, 0, .435, .225); bar(.4, .035, .38, 0, .466, .215, F, .015);
  for (const x of [-.195, .195]) { bar(.034, .42, .034, x, .21, .035); bar(.034, .86, .034, x, .43, .425); bar(.02, .03, .36, x, .2, .23) }
  bar(.38, .04, .022, 0, .395, .03); bar(.38, .05, .024, 0, .835, .425);
  if (kind == 'cane') { bar(.38, .03, .022, 0, .53, .425); bar(.36, .27, .008, 0, .68, .425, 'cane', .001) } else for (const y of [.56, .645, .73]) bar(.38, .045, .016, 0, y, .425);
  return P;
}
export function diningParts(id, top, kind) {
  const [, , shape, w, d, S] = DINING[id], woody = !/marble|granite|glass/.test(top), B = woody ? (top == 'white' ? 'room' : top) : 'black', th = woody ? .035 : top == 'glass' ? .012 : .022, P = [], y = H - th / 2, u = H - th;
  const wood = /room|oak|walnut|teak/.test(top) ? top : 'room';
  if (shape == 'round' || shape == 'oval') {
    const q = cyl(w / 2, w / 2 - (woody ? .012 : .003), th, 72); if (shape == 'oval') q.scale(1, 1, d / w); P.push([q, 0, 0, 0, y, 0, top]);
    for (const x of shape == 'oval' ? [-.42, .42] : [0]) { const r = shape == 'oval' ? .21 : w * .24; P.push([cyl(.05, .07, u - .03, 32), 0, 0, x, (u - .03) / 2 + .02, 0, B], [cyl(r, r + .015, .025, 48), 0, 0, x, .0125, 0, B], [cyl(.16, .06, .03, 32), 0, 0, x, u - .015, 0, B]) }
  } else {
    P.push([w, th, d, 0, y, 0, top, woody ? .01 : .004]); const lx = w / 2 - .06, lz = d / 2 - .06;
    if (woody) { for (const a of [-1, 1]) { for (const b of [-1, 1]) P.push([.06, u, .06, a * lx, u / 2, b * lz, B, .01]); P.push([.022, .07, d - .18, a * lx, u - .035, 0, B, .004]) } for (const b of [-1, 1]) P.push([w - .18, .07, .022, 0, u - .035, b * lz, B, .004]) }
    else for (const a of [-1, 1]) { for (const b of [-1, 1]) P.push([.045, u, .045, a * lx, u / 2, b * lz, B, .004]); for (const v of [.0175, u - .0175]) P.push([.045, .035, d - .165, a * lx, v, 0, B, .003]) }
    if (!woody) P.push([w - .165, .03, .03, 0, u - .016, 0, B, .003]);
  }
  if (shape == 'bench') { const W = w - .25, z = d / 2 + .1; P.push([W, .04, .34, 0, .43, z, wood, .01], [W - .04, .035, .31, 0, .466, z, 'Cushion_Fabric', .015]); for (const a of [-1, 1]) P.push([.04, .41, .3, a * (W / 2 - .1), .205, z, B, .008]) }
  const C = seat(kind, wood);
  return { table: P, chairs: S.map(([x, z, a]) => { const k = -TUCK; return { x: x + Math.sin(a) * k, z: z + Math.cos(a) * k, a } }), chair: C };
}
// floor boxes for the fit check: [x, z, width, depth]
export const diningBoxes = id => {
  const [, , shape, w, d, S] = DINING[id], r = shape == 'round' ? .86 : 1, B = [[0, 0, w * r, d * r]];
  for (const [x, z, a] of S) { const c = .23 - TUCK; B.push([x + Math.sin(a) * c, z + Math.cos(a) * c, .46, .46]) }
  if (shape == 'bench') B.push([0, d / 2 + .1, w - .25, .34]); return B;
};
export function build(id, top, kind, M, mat, mesh, boxUV, solo) {
  const { table, chair, chairs } = solo ? { table: [], chair: seat(kind, 'room'), chairs: [{ x: 0, z: 0, a: 2.5 }] } : diningParts(id, top, kind), by = {}, g = new T.Group();
  const geo = ([w, h, d, x, y, z, m, r]) => { let q = typeof w == 'object' ? w.clone() : new RoundedBoxGeometry(w, h, d, 2, Math.min(r ?? .01, w / 2.1, h / 2.1, d / 2.1)); q.translate(x, y, z); if (q.index) q = q.toNonIndexed(); boxUV(q); return [m, q] };
  for (const p of table) { const [m, q] = geo(p); (by[m] ||= []).push(q) }
  const one = chair.map(geo); for (const c of chairs) for (const [m, q] of one) { const t = q.clone(); t.rotateY(c.a); t.translate(c.x, 0, c.z); (by[m] ||= []).push(t) }
  for (const m in by) { const q = mergeGeometries(by[m].map(t => { for (const k in t.attributes) if (!/^(position|normal|uv)$/.test(k)) t.deleteAttribute(k); return t })), o = mesh(q, M[m] || mat(m)); o.userData.m = m == 'room' ? 'Walnut_Wood' : M[m] ? 'Dine_' + m : m; g.add(o) }
  return g;
}

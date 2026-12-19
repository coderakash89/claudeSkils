// Fans and air conditioners. Ceiling units hang from y = 0 (the slab). Wall units sit on z = 0 and face +z.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const FANS = [['none', 'No fan'], ['classic', 'Classic'], ['wood', 'Wooden'], ['light', 'With light'], ['flower', 'Flower'], ['rainbow', 'Rainbow'], ['wall', 'Wall fan'], ['exhaust', 'Exhaust']];
export const ACS = [['none', 'No AC'], ['split', 'Wall mounted'], ['slim', 'Slim black'], ['inwall', 'Inside wall'], ['cassette', 'In ceiling']];
export const FCOL = [['White', '#f4f3ef'], ['Brown', '#5a3a26'], ['Black', '#2b2c2e'], ['Brass', '#b58a45'], ['Pink', '#f3a3c0'], ['Lilac', '#b9a2ea'], ['Sky', '#8cc6ea'], ['Mint', '#93d6bd']];
// wall units: width, lowest and highest point that must be clear
export const WALL = { split: [.95, 2.14, 2.44], slim: [1, 2.14, 2.42], inwall: [1.15, 2.28, 2.46], wall: [.5, 1.68, 2.2], exhaust: [.34, 2.14, 2.46] };
const M = {}, mat = (c, r = .45, m = 0, e = 0) => M[c + r + m + e] || (M[c + r + m + e] = new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: e ? c : '#000', emissiveIntensity: e, side: T.DoubleSide }));
const add = (g, q, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(q, m); o.position.set(x, y, z); o.receiveShadow = true; g.add(o); return o; };
const cyl = (a, b, h, n = 32) => new T.CylinderGeometry(a, b, h, n), rbox = (w, h, d, r = .02) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const RB = ['#ee5f5f', '#f59a4a', '#f7d154', '#6cc57a', '#5aa9e6', '#9a78dd'];
// a blade runs along +x from a to b; w0 and w1 are its widths, round makes a petal
function blade(a, b, w0, w1, round, m, tilt = .2) {
  const s = new T.Shape(); if (round) s.absellipse((a + b) / 2, 0, (b - a) / 2, w1 / 2, 0, Math.PI * 2, false, 0); else { s.moveTo(a, -w0 / 2); s.lineTo(b - w1 * .35, -w1 / 2); s.quadraticCurveTo(b, -w1 / 2, b, 0); s.quadraticCurveTo(b, w1 / 2, b - w1 * .35, w1 / 2); s.lineTo(a, w0 / 2); s.closePath(); }
  const q = new T.ExtrudeGeometry(s, { depth: .008, bevelEnabled: false, curveSegments: 16 }); q.rotateX(Math.PI / 2 + tilt); return new T.Mesh(q, m);
}
export function ceilingFan(kind, col, R, wood) {
  const g = new T.Group(), s = new T.Group(), kid = kind == 'flower' || kind == 'rainbow', c = mat(kid ? '#ffffff' : col, .35, col == '#b58a45' && !kid ? .7 : 0), drop = -.34, k = Math.max(.6, R / .6);
  add(g, cyl(.065, .05, .05), c, 0, -.025); add(g, cyl(.013, .013, .24, 12), c, 0, -.16); add(g, cyl(.045, .09 * k, .05), c, 0, -.28); s.position.y = drop; s.name = 'spin';
  add(s, cyl(.095 * k, .085 * k, .07), kind == 'flower' ? mat('#f9cf55', .5) : c);
  const n = { classic: 3, wood: 3, light: 5, flower: 6, rainbow: 6 }[kind], bw = { classic: .13, wood: .17, light: .12, flower: Math.min(.34, R * .62), rainbow: .2 }[kind] * (kind == 'flower' ? 1 : k);
  for (let i = 0; i < n; i++) { const m = kind == 'wood' ? wood : kind == 'rainbow' ? mat(RB[i], .5) : kind == 'flower' ? mat(i % 2 ? '#f7b6cf' : '#f38fb4', .5) : c, o = blade(.08 * k, R, bw * (kind == 'wood' ? .55 : .8), bw, kid, m, kid ? .1 : .2); o.rotation.y = i * Math.PI * 2 / n; s.add(o); }
  g.add(s);
  if (kind == 'light') { const o = add(g, new T.SphereGeometry(.1 * k, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#fff1d6', .4, 0, 1.1), 0, drop - .035); o.scale.y = .6; } else if (!kid) add(g, cyl(.06 * k, .03 * k, .03), c, 0, drop - .05); else add(g, new T.SphereGeometry(.07 * k, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#f9cf55', .5), 0, drop - .03);
  return g;
}
export function wallFan(kind, col) {
  const g = new T.Group(), c = mat(col, .35, col == '#b58a45' ? .7 : 0), s = new T.Group(); s.name = 'spin'; s.userData.z = 1;
  const ring = (r, t, z, m) => add(g, new T.TorusGeometry(r, t, 8, 44), m, 0, 0, z);
  const vane = (R, n, m, z) => { for (let i = 0; i < n; i++) { const q = new T.Shape(); q.absellipse(R * .55, 0, R * .45, R * .24, 0, Math.PI * 2, false, 0); const b = new T.ExtrudeGeometry(q, { depth: .006, bevelEnabled: false, curveSegments: 14 }); b.rotateX(.35); const o = new T.Mesh(b, m); o.rotation.z = i * Math.PI * 2 / n; s.add(o); } const h = add(s, cyl(R * .18, R * .18, .05), m); h.rotation.x = Math.PI / 2; s.position.z = z; g.add(s); };
  if (kind == 'exhaust') {
    const w = mat('#f1f0ec', .5); for (const [a, b, x, y] of [[.32, .045, 0, .1375], [.32, .045, 0, -.1375], [.045, .23, .1375, 0], [.045, .23, -.1375, 0]]) add(g, rbox(a, b, .04, .008), w, x, y, .02);
    add(g, new T.CircleGeometry(.16, 32), mat('#33363a', .9), 0, 0, .004); vane(.115, 5, mat('#c9ccce', .4), .022); for (const r of [.05, .09]) ring(r, .003, .042, w); for (let i = 0; i < 3; i++) { const o = add(g, new T.BoxGeometry(.24, .004, .004), w, 0, 0, .042); o.rotation.z = i * 1.047; }
  } else {
    add(g, rbox(.13, .24, .05), c, 0, -.1, .025); const a = add(g, cyl(.02, .02, .2, 12), c, 0, -.03, .12); a.rotation.x = Math.PI / 2; const h = add(g, cyl(.075, .055, .12), c, 0, 0, .17); h.rotation.x = Math.PI / 2;
    vane(.2, 3, mat(new T.Color(col).lerp(new T.Color('#9fc4d8'), .35).getStyle(), .3), .25); const w = mat('#d7d9da', .3, .5); ring(.23, .007, .25, w); for (const z of [.215, .29]) for (const r of [.08, .15, .21]) ring(r, .0022, z, w);
    for (let i = 0; i < 18; i++) for (const z of [.215, .29]) { const o = add(g, new T.BoxGeometry(.2, .0035, .0035), w, 0, 0, z); o.geometry.translate(.125, 0, 0); o.rotation.z = i * Math.PI / 9; }
    const b = add(g, cyl(.045, .045, .012), c, 0, 0, .295); b.rotation.x = Math.PI / 2;
  }
  return g;
}
export function wallAC(kind) {
  const g = new T.Group(), dark = mat('#2c2f33', .8);
  if (kind == 'inwall') { const w = mat('#f3f1ec', .6); add(g, new T.BoxGeometry(1.1, .12, .006), dark, 0, 0, .003); for (const [a, b, x, y] of [[1.14, .022, 0, .066], [1.14, .022, 0, -.066], [.022, .14, .559, 0], [.022, .14, -.559, 0]]) add(g, new T.BoxGeometry(a, b, .016), w, x, y, .008); for (const y of [-.036, -.012, .012, .036]) { const o = add(g, new T.BoxGeometry(1.1, .003, .016), w, 0, y, .009); o.rotation.x = .5; } return g; }
  const sl = kind == 'slim', w = sl ? .96 : .9, h = sl ? .26 : .29, d = sl ? .17 : .21, body = sl ? mat('#17191c', .12) : mat('#f7f7f4', .3);
  add(g, rbox(w, h, d, sl ? .025 : .05), body, 0, 0, d / 2); const f = add(g, new T.BoxGeometry(w * .9, .035, .05), dark, 0, -h / 2 + .022, d - .035); f.rotation.x = -.5;
  const v = add(g, rbox(w * .88, .006, .065, .003), sl ? mat('#8f949a', .3, .6) : body, 0, -h / 2 + .008, d - .012); v.rotation.x = .55;
  if (sl) add(g, new T.BoxGeometry(w * .98, .006, .004), mat('#b58a45', .3, .8), 0, -h / 2 + .055, d + .001); else add(g, new T.BoxGeometry(w * .94, .003, .004), mat('#c9cac8', .5), 0, h * .02, d - .001);
  add(g, new T.BoxGeometry(.035, .008, .004), mat('#6fe0a0', .5, 0, 1.4), w * .38, -h / 2 + .085, d + .001); return g;
}
export function cassette(s) {
  const g = new T.Group(), w = mat('#f5f4f0', .5), dark = mat('#2c2f33', .8), y = -.165; add(g, new T.BoxGeometry(s * .92, .15, s * .92), w, 0, -.075); add(g, rbox(s, .025, s, .01), w, 0, y);
  for (let i = 0; i < 4; i++) { const a = new T.Group(); a.rotation.y = i * Math.PI / 2; add(a, new T.BoxGeometry(s * .62, .004, .05), dark, 0, y - .0125, s * .4); const v = add(a, new T.BoxGeometry(s * .6, .004, .035), w, 0, y - .018, s * .395); v.rotation.x = .5; g.add(a); }
  add(g, new T.BoxGeometry(s * .56, .004, s * .56), mat('#d4d5d3', .6), 0, y - .0125); for (let i = -4; i < 5; i++) add(g, new T.BoxGeometry(s * .54, .004, .006), dark, 0, y - .015, i * s * .06); return g;
}

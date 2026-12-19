// Study tables with drawers, a bookshelf on top and lights built into the shelf; and chairs that fit them.
// The back of a table is at +z (against the wall); the child sits at -z.
import * as T from 'three';
export const STUDY = {
  studyc: ['Compact study table', .86, .6, 1], studyk: ['Kids study table', 1.1, .6, 1], study: ['Big study table', 1.2, .75, 1], study2: ['Study table for two', 1.9, .68, 2]
};
const BOOK = ['#e2586b', '#f2a541', '#4fa3d8', '#6bbf8a', '#8d6fd1', '#f3d15c', '#ef8fb3', '#3f5d8a'];
const cyl = (a, b, h, n = 24) => new T.CylinderGeometry(a, b, h, n);
export function studyParts(w, h, n, oak, white, colour) {
  const P = [], D = .6, pw = w < 1 ? .34 : .4, px = n == 2 ? 0 : w / 2 - pw / 2, hh = 1.07, dz = .18, sh = [h + .45, h + .76, h + hh - .01], bx = (a, b, c, x, y, z, m, r = .004) => P.push([a, b, c, x, y, z, m, r]);
  bx(w, .03, D, 0, h - .015, 0, oak, .01); bx(.025, h - .03, D - .05, -w / 2 + .0125, (h - .03) / 2, .015, oak); if (n == 2) bx(.025, h - .03, D - .05, w / 2 - .0125, (h - .03) / 2, .015, oak);
  bx(w - .05, .26, .015, 0, h - .16, .28, white); bx(pw, h - .03, .53, px, (h - .03) / 2, .03, white);
  const fh = (h - .03 - .05) / 3 - .012; for (let i = 0; i < 3; i++) { const y = .05 + fh / 2 + i * (fh + .012); bx(pw - .02, fh, .02, px, y, -.245, 'Study_Front', .006); bx(.12, .012, .018, px, y + fh / 2 - .045, -.263, 'Rail_Steel'); }
  for (const s of [-1, 1]) bx(.022, hh, .24, s * (w / 2 - .011), h + hh / 2, dz, oak); bx(w - .04, hh, .012, 0, h + hh / 2, .292, white); for (const y of sh) bx(w - .04, .02, .24, 0, y, dz, oak);
  const cols = n == 2 ? [-w / 4, 0, w / 4] : [0]; for (const x of cols) bx(.018, hh - .46, .22, x, h + .45 + (hh - .46) / 2, dz, oak);
  // books, with a few gaps and ornaments
  const edge = [-w / 2 + .03, ...cols, w / 2 - .03]; let k = 0;
  for (let r = 0; r < 2; r++) for (let c = 0; c + 1 < edge.length; c++) { let x = edge[c] + .015; const end = edge[c + 1] - ((r + c) % 2 ? .05 : .17); while (x < end - .04) { const t = .02 + (k * 7 % 5) * .005, g = .18 + (k * 11 % 6) * .012; bx(t, g, .15, x + t / 2, sh[r] + .01 + g / 2, .19, colour(BOOK[k * 5 % 8]), .003); x += t + .002; k++; }
    if (!((r + c) % 2)) { const q = new T.SphereGeometry(.045, 20, 14), y = sh[r] + .055; P.push([q, 0, 0, edge[c + 1] - .085, y, .16, colour(r ? '#f3d15c' : '#ef8fb3')]); } }
  // on the desk: pencil pot, open notebook
  for (const x of n == 2 ? [-w / 4, w / 4] : [-pw / 2]) { P.push([cyl(.035, .03, .09), 0, 0, x - .24, h + .045, .14, colour('#8d6fd1')]); for (let i = 0; i < 5; i++) { const q = cyl(.004, .004, .16, 8); q.rotateZ((i - 2) * .09); q.rotateX((i % 2 - .5) * .16); P.push([q, 0, 0, x - .24 + (i - 2) * .009, h + .115, .14, colour(BOOK[i])]); } bx(.15, .008, .21, x - .077, h + .005, -.1, colour('#fdfcf6'), .002); bx(.15, .008, .21, x + .077, h + .005, -.1, colour('#f6f3e8'), .002); }
  return P;
}
export const kidChair = oak => [[.35, .025, .33, 0, .35, 0, 'Study_Seat', .012], [.33, .12, .02, 0, .6, -.15, 'Study_Seat', .01], ...[-1, 1].flatMap(x => [[.028, .34, .028, x * .15, .17, .14, oak, .008], [.028, .65, .028, x * .15, .325, -.15, oak, .008]]), [.28, .02, .02, 0, .16, .14, oak, .006], [.28, .02, .02, 0, .16, -.15, oak, .006]];
export function swivelChair(white) {
  const P = [[.42, .06, .4, 0, .44, 0, 'Study_Seat', .03], [.38, .34, .05, 0, .72, -.2, 'Study_Seat', .03], [.05, .3, .025, 0, .54, -.215, white, .01], [cyl(.022, .022, .3), 0, 0, 0, .26, 0, 'Rail_Steel'], [cyl(.04, .05, .05), 0, 0, 0, .1, 0, white]];
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + .3, q = new T.BoxGeometry(.22, .022, .035); q.translate(.11, 0, 0); q.rotateY(a); P.push([q, 0, 0, 0, .085, 0, white], [new T.SphereGeometry(.028, 14, 10), 0, 0, Math.cos(a) * .215, .028, -Math.sin(a) * .215, 'Rail_Steel']); }
  return P;
}
// light: thin strips under each shelf, and a soft pool of light on the desk and the back panel
const soft = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), m = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 255 * Math.max(0, Math.min(1, f(x / (w - 1), y / (h - 1)))), i = (y * w + x) * 4; m.data[i] = m.data[i + 1] = m.data[i + 2] = v; m.data[i + 3] = 255; } g.putImageData(m, 0, 0); return new T.CanvasTexture(c); };
let tx; const LM = {};
export function lightMat(kind, c) {
  tx ||= { desk: soft(96, 64, (u, v) => Math.exp(-Math.pow((v - .32) * 2.1, 2)) * Math.min(1, Math.sin(Math.PI * u) * 2.2)), wall: soft(64, 64, (u, v) => Math.exp(-v * 2.6) * Math.min(1, .35 + Math.sin(Math.PI * u) * 1.4)) };
  return LM[kind + c] ||= kind == 'strip' ? new T.MeshBasicMaterial({ color: new T.Color(c).lerp(new T.Color('#fff'), .45) }) : new T.MeshBasicMaterial({ map: tx[kind], color: new T.Color(c).multiplyScalar(kind == 'desk' ? .2 : .26), transparent: true, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
export function addLights(g, w, h) {
  const put = (q, k, x, y, z) => { const o = new T.Mesh(q, lightMat(k, '#ffd9a0')); o.position.set(x, y, z); o.userData.glow = k; g.add(o); };
  for (const y of [h + .45, h + .76, h + 1.06]) put(new T.BoxGeometry(w - .07, .008, .014), 'strip', 0, y - .015, .085);
  const d = new T.PlaneGeometry(w - .03, .58); d.rotateX(-Math.PI / 2); put(d, 'desk', 0, h + .0012, 0);
  for (const [y, t] of [[h + .435, .43], [h + .745, .28], [h + 1.045, .27]]) { const q = new T.PlaneGeometry(w - .05, t); q.rotateY(Math.PI); put(q, 'wall', 0, y - t / 2, .2845); }
}

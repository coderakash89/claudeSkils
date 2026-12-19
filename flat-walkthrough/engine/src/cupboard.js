// Cupboards with a choice of doors. Front at -z, back at +z, then turned by rot so it can replace a wardrobe from the model.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {lightMat} from './study.js';
export const DOORS_ = [['plain', 'Plain colour'], ['oak', 'Oak wood'], ['walnut', 'Walnut wood'], ['teak', 'Teak wood'], ['clear', 'Clear glass'], ['frosted', 'Frosted glass'], ['half', 'Glass and wood'], ['mirror', 'Mirror']];
export const SEE = /^(clear|frosted|half)$/;
export const CUPS = { cup2: ['Cupboard, 2 doors', .92, .56, 2.1, 'oak'], cup4: ['Cupboard, 4 doors', 1.8, .6, 2.3, 'clear'], cupk: ['Low toy cupboard', 1, .42, .95, 'clear'] };
const M = {}, paint = (c, r = .5, m = 0) => M[c + r + m] ||= new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const CLOTH = ['#e2586b', '#4fa3d8', '#f2c14e', '#8d6fd1', '#6bbf8a', '#ef8fb3', '#3f5d8a', '#f4f1ea', '#f2a541', '#9aa3ad'];
export function cupboard({ w, d, h, rot = 0 }, door, col, woods) {
  const g = new T.Group(), see = SEE.test(door), wd = door == 'mirror' ? null : woods[door == 'half' ? 'oak' : door], body = col ? paint(col) : wd || paint('#f1eee7'), steel = paint('#8f9498', .3, .9), z0 = -d / 2, n = Math.max(1, Math.round(w / .47)), dw = w / n;
  const add = (q, m, x, y, z, o = {}) => { q.translate(x, y, z); if (rot) q.rotateY(rot); const e = new T.Mesh(q, m); e.castShadow = !m.transparent && !o.glow; e.receiveShadow = !o.glow; Object.assign(e.userData, o); g.add(e); return e; };
  const uv = (q, turn) => { const p = q.attributes.position, N = q.attributes.normal, u = q.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(N.getX(i)) > .6 ? p.getZ(i) : p.getX(i); u.setXY(i, a * 1.1 + turn * .37, p.getY(i) * .55 + turn * .23); } return q; };
  const bx = (a, b, c, x, y, z, m, r = 0, k = 0) => add(uv(r ? new RoundedBoxGeometry(a, b, c, 2, Math.min(r, a / 2.1, b / 2.1, c / 2.1)) : new T.BoxGeometry(a, b, c), k), m, x, y, z);
  const t = .02, depth = d - .03, zc = .015; bx(w, .07, depth - .04, 0, .035, zc + .02, body);
  if (!see) bx(w, h - .07, depth, 0, .07 + (h - .07) / 2, zc, body);
  else {
    for (const s of [-1, 1]) bx(t, h - .07, depth, s * (w / 2 - t / 2), .07 + (h - .07) / 2, zc, body); for (const y of [.07 + t / 2, h - t / 2]) bx(w - 2 * t, t, depth, 0, y, zc, body); bx(w - 2 * t, h - .1, .01, 0, .07 + (h - .07) / 2, d / 2 - .006, paint('#faf8f2', .8));
    const nb = Math.max(1, Math.round(n / 2)), bw = (w - 2 * t) / nb, shelf = paint('#f3efe6', .6); let k = 1;
    for (let b = 0; b < nb; b++) {
      const x0 = -w / 2 + t + b * bw, cx = x0 + bw / 2; if (b) bx(t, h - .11, depth - .03, x0, .07 + (h - .07) / 2, zc + .01, shelf);
      const fold = (y, m) => { for (let i = 0; i < m; i++) { const cnt = 2 + (k % 3); for (let j = 0; j < cnt; j++) bx(Math.min(.27, bw / m - .06), .045, .3 * Math.min(1, d / .5), cx - bw / 2 + (i + .5) * bw / m, y + .024 + j * .047, zc + .03, paint(CLOTH[(k + j * 3) % 10], .9), .02); k++; } }, lvl = y => bx(bw - t, .018, depth - .05, cx, y, zc + .015, shelf);
      if (h < 1.3) { for (const [y, r] of [[.09, 0], [.09 + (h - .12) / 2, 1]]) { if (r) lvl(y); for (let i = 0; i < 3; i++) { const x = cx - bw / 2 + (i + .5) * bw / 3, c = paint(CLOTH[(i * 3 + r * 4) % 10], .7); if ((i + r) % 2) add(new T.SphereGeometry(.085, 24, 16), c, x, y + .097, zc); else bx(bw / 3 - .07, .2, .24, x, y + .112, zc, c, .02); } } }
      else if (b % 2 == 0) { const ry = h - .34; lvl(h - .25); fold(h - .24, 2); const q = new T.CylinderGeometry(.011, .011, bw - t, 12); q.rotateZ(Math.PI / 2); add(q, steel, cx, ry, zc + .02); const m = Math.floor((bw - .12) / .062); for (let i = 0; i < m; i++) { if (i % 7 == 5) continue; const L = .62 + (i * 5 % 4) * .09; bx(.03, L, Math.min(.42, d - .16), cx - bw / 2 + .07 + i * .062, ry - .06 - L / 2, zc + .02, paint(CLOTH[(i * 3 + b) % 10], .95), .014); bx(.006, .07, .006, cx - bw / 2 + .07 + i * .062, ry - .03, zc + .02, steel); } lvl(.42); fold(.09, 2); fold(.43, 2); }
      else { const m = 5, st = (h - .14) / m; for (let i = 0; i < m; i++) { if (i) lvl(.09 + i * st); fold(.1 + i * st, 2); } }
      add(new T.BoxGeometry(bw - .06, .008, .012), lightMat('strip', '#ffd9a0'), cx, h - t - .006, z0 + .05, { glow: 'strip' }); const p = new T.PlaneGeometry(bw - .03, h - .12); p.rotateY(Math.PI); add(p, lightMat('wall', '#ffd9a0'), cx, .07 + (h - .07) / 2, d / 2 - .013, { glow: 'wall' });
    }
  }
  const glass = door == 'frosted' ? woods.frost : woods.glass, H = h - .08, yc = .075 + H / 2, f = .04, zf = z0 + .011;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + .5) * dw, a = dw - .006, frame = col ? body : door == 'half' ? wd : door == 'mirror' ? paint('#b9bcc0', .35, .8) : body;
    const ring = (y, b) => { for (const s of [-1, 1]) { bx(f, b, .022, x + s * (a / 2 - f / 2), y, zf, frame); bx(a - 2 * f, f, .022, x, y + s * (b / 2 - f / 2), zf, frame); } };
    if (door == 'clear' || door == 'frosted') { ring(yc, H); add(new T.BoxGeometry(a - 2 * f, H - 2 * f, .006), glass, x, yc, zf); }
    else if (door == 'half') { const lo = H * .38; bx(a, lo - .003, .022, x, .075 + lo / 2, zf, wd, .004, i + 1); ring(.075 + lo + (H - lo) / 2, H - lo); add(new T.BoxGeometry(a - 2 * f, H - lo - 2 * f, .006), glass, x, .075 + lo + (H - lo) / 2, zf); }
    else if (door == 'mirror') { bx(a, H, .016, x, yc, zf + .003, frame); add(new T.BoxGeometry(a - .02, H - .02, .006), woods.mirror, x, yc, zf - .008); }
    else bx(a, H, .022, x, yc, zf, wd || body, .004, i + 1);
    const s = n == 1 ? 1 : i % 2 ? -1 : 1, L = h < 1.3 ? .16 : .34; bx(.012, L, .012, x + s * (a / 2 - .02), h < 1.3 ? h * .62 : 1.08, z0 - .018, steel, .004); for (const e of [-1, 1]) bx(.01, .01, .02, x + s * (a / 2 - .02), (h < 1.3 ? h * .62 : 1.08) + e * L * .4, z0 - .008, steel);
  }
  return g;
}

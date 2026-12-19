// Kitchen and dry balcony pieces that can be added, moved and removed. Front at -z, back (the wall side) at +z. Metres.
import * as T from 'three';
const cyl = (r, h, n = 24, r2 = r) => new T.CylinderGeometry(r, r2, h, n), rot = (q, a, v) => (q['rotate' + a](v), q), H = Math.PI / 2;
// a worktop with an opening: [x0, x1, z0, z1, y0, y1], hole [x0, x1, z0, z1]
const holed = ([a, b, c, d, y0, y1], [p, q, r, s], m) => [[a, p, c, d], [q, b, c, d], [p, q, c, r], [p, q, s, d]].map(([a, b, c, d]) => [b - a, y1 - y0, d - c, (a + b) / 2, (y0 + y1) / 2, (c + d) / 2, m, 0]);
const bowl = ([a, b, c, d], y, h) => {
  const t = .006, x = (a + b) / 2, z = (c + d) / 2;
  return [[b - a, t, d - c, x, y - h, z, 'sink', 0], [t, h, d - c, a + t / 2, y - h / 2, z, 'sink', 0], [t, h, d - c, b - t / 2, y - h / 2, z, 'sink', 0], [b - a, h, t, x, y - h / 2, c + t / 2, 'sink', 0], [b - a, h, t, x, y - h / 2, d - t / 2, 'sink', 0], [cyl(.028, .005), 0, 0, x, y - h + .006, z, 'chrome']];
};
const pipe = (r, a, b, m = 'chrome') => {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), q = cyl(r, A.distanceTo(B), 14);
  q.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  return [q, 0, 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, m];
};
const tap = (x, y, z, reach = .2) => [[rot(cyl(.028, .012), 'X', H), 0, 0, x, y, z - .006, 'chrome'], pipe(.012, [x, y, z], [x, y, z - .06]), pipe(.012, [x, y - .01, z - .06], [x, y + .16, z - .06]), pipe(.011, [x, y + .155, z - .06], [x, y + .14, z - reach]), pipe(.012, [x, y + .145, z - reach], [x, y + .1, z - reach]), pipe(.006, [x - .035, y + .02, z - .07], [x + .035, y + .02, z - .07])];
const doors = (w, y0, y1, z, n, m) => Array.from({ length: n }, (_, i) => [w / n - .005, y1 - y0, .02, -w / 2 + (i + .5) * w / n, (y0 + y1) / 2, z, m, .003]);
const seams = (w, a, b, z, n) => Array.from({ length: n - 1 }, (_, i) => [.005, b - a - .01, .012, -w / 2 + (i + 1) * w / n, (a + b) / 2, z, 'gap', 0]);
const knobs = (w, y, z, n) => Array.from({ length: n }, (_, i) => { const s = n == 1 ? 1 : i % 2 ? -1 : 1; return [.011, .13, .012, -w / 2 + (i + .5) * w / n + s * (w / n / 2 - .035), y + .1, z, 'steel', .004] });
const stack = (x, y, z, n, r, m) => Array.from({ length: n }, (_, i) => [cyl(r, .012, 28, r * .55), 0, 0, x, y + .008 + i * .014, z, m]);
const cups = (x, y, z, n) => Array.from({ length: n }, (_, i) => [cyl(.032, .075, 20, .026), 0, 0, x + i * .078, y + .038, z, i % 2 ? 'dishB' : 'dish']);
const jar = (x, y, z, h, m) => [[cyl(.042, h), 0, 0, x, y + h / 2, z, m], [cyl(.044, .022), 0, 0, x, y + h + .011, z, 'lid']];
// plates standing on edge in a row
const upright = (x, y, z, n, step, r) => Array.from({ length: n }, (_, i) => [rot(cyl(r, .006, 28, r * .8), 'Z', H - .2), 0, 0, x + i * step, y + r, z, i % 3 ? 'steel' : 'dish']);

const top = (w, n) => { const a = 1.5, b = 2.2, D = .34; return [[w, b - a, D - .03, 0, (a + b) / 2, .013, 'top', .003], ...doors(w, a + .002, b - .002, -D / 2 + .01, n, 'top'), ...seams(w, a, b, -D / 2 + .012, n), ...knobs(w, a, -D / 2 - .008, n)] };
const glassTop = (w, n) => {
  const a = 1.5, b = 2.2, D = .34, t = .018, m = (a + b) / 2, z = -D / 2 + .01, P = [[w, t, D - .03, 0, a + t / 2, .013, 'top', 0], [w, t, D - .03, 0, b - t / 2, .013, 'top', 0], [w, b - a, .01, 0, m, D / 2 - .007, 'inner', 0], [w - .04, .012, D - .07, 0, a + .35, .02, 'glass', 0]];
  for (const s of [-1, 1]) P.push([t, b - a, D - .03, s * (w / 2 - t / 2), m, .013, 'top', 0]);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + .5) * w / n, q = w / n - .006;
    for (const s of [-1, 1]) P.push([.035, b - a, .02, x + s * (q / 2 - .0175), m, z, 'top', .002], [q, .035, .02, x, m + s * ((b - a) / 2 - .0175), z, 'top', .002]);
    P.push([q - .07, b - a - .07, .005, x, m, z, 'glass', 0]);
    if (i % 2) P.push(...cups(x - .13, a + t, .03, 4), ...stack(x - .08, a + .356, .02, 5, .07, 'dish'), ...stack(x + .1, a + .356, .02, 4, .06, 'dishB'));
    else P.push(...stack(x, a + t, .02, 7, .115, 'dish'), ...cups(x - .13, a + .356, .03, 4));
  }
  return [...P, ...knobs(w, a, -D / 2 - .008, n)];
};
const loft = (w, n) => { const a = 2.22, b = 2.7, D = .6; return [[w, b - a, D - .03, 0, (a + b) / 2, .013, 'top', .003], ...doors(w, a + .002, b - .002, -D / 2 + .01, n, 'top'), ...seams(w, a, b, -D / 2 + .012, n)] };
const shelf = () => {
  const P = []; for (const y of [1.5, 1.85]) { P.push([.9, .028, .24, 0, y, 0, 'wood', .004]); for (const x of [-.36, .36]) P.push([.02, .012, .22, x, y - .02, .005, 'blackm', 0], [.02, .12, .012, x, y - .07, .113, 'blackm', 0]) }
  [-.36, -.25, -.14].forEach((x, i) => P.push(...jar(x, 1.514, 0, .15, ['jarA', 'jarB', 'jarC'][i]))); P.push(...stack(.08, 1.514, 0, 6, .085, 'dish'), ...cups(.22, 1.514, 0, 3));
  [-.34, -.22, -.1, .02].forEach((x, i) => P.push(...jar(x, 1.864, 0, .1 + i % 2 * .04, ['jarC', 'jarA', 'jarB', 'jarC'][i])));
  P.push([cyl(.06, .1, 24, .045), 0, 0, .3, 1.915, 0, 'pot'], ...Array.from({ length: 9 }, (_, i) => [new T.SphereGeometry(.035, 10, 8), 0, 0, .3 + Math.cos(i * 2.4) * .045, 1.98 + i % 3 * .028, Math.sin(i * 2.4) * .045, 'leaf'])); return P;
};
const hood = () => { const q = new T.CylinderGeometry(.17, .424, .16, 4, 1); q.rotateY(Math.PI / 4); q.scale(1, 1, .8); return [[.6, .05, .48, 0, 1.575, 0, 'steel', .006], [q.toNonIndexed(), 0, 0, 0, 1.68, 0, 'steel'], [.24, .98, .22, 0, 2.245, .11, 'steel', .004], [.5, .006, .38, 0, 1.549, 0, 'mesh', 0], ...[-.15, .15].map(x => [cyl(.025, .004), 0, 0, x, 1.546, -.17, 'lamp']), [.2, .02, .004, 0, 1.575, -.242, 'glossb', 0]] };
const hoodBlack = () => [[rot(new T.BoxGeometry(.6, .5, .018), 'X', -.62), 0, 0, 0, 1.78, -.05, 'glossb'], [.56, .4, .16, 0, 1.79, .15, 'blackm', .01], [.24, .75, .22, 0, 2.365, .12, 'blackm', .004]];
const purifier = () => [[.28, .48, .22, 0, 1.5, 0, 'body', .03], [.2, .2, .012, 0, 1.6, -.108, 'glossb', .004], [.18, .14, .02, 0, 1.36, -.1, 'grey', .006], pipe(.008, [0, 1.42, -.1], [0, 1.4, -.13]), [cyl(.004, .006, 12), 0, 0, .07, 1.66, -.115, 'blue']];
const rack = () => {
  const P = []; for (const y of [1.52, 1.82]) { for (const z of [-.12, 0, .12]) P.push(pipe(.005, [-.4, y, z], [.4, y, z], 'steel')); for (let i = 0; i <= 14; i++) P.push(pipe(.003, [-.4 + i * .0571, y, -.12], [-.4 + i * .0571, y, .12], 'steel')); P.push(pipe(.004, [-.4, y + .06, -.12], [.4, y + .06, -.12], 'steel')) }
  for (const x of [-.4, .4]) P.push([.012, .52, .012, x, 1.76, .125, 'steel', 0], pipe(.005, [x, 1.52, -.12], [x, 1.9, .12], 'steel')); return [...P, ...upright(-.34, 1.525, 0, 8, .05, .1), ...cups(.12, 1.526, 0, 4), ...cups(-.3, 1.826, 0, 7)];
};
const fridge = two => {
  const w = two ? .9 : .6, h = two ? 1.78 : 1.62, D = two ? .72 : .66, z = -D / 2, P = [[w, h - .06, D - .07, 0, .05 + (h - .06) / 2, .03, 'bodyS', .008], [w - .06, .05, D - .12, 0, .025, .02, 'blackm', 0]];
  if (two) { for (const s of [-1, 1]) P.push([w / 2 - .004, h - .07, .055, s * w / 4, .06 + (h - .07) / 2, z + .0275, 'bodyS', .012], [.018, .9, .022, s * .035, 1, z - .028, 'steel', .006], ...[-.42, .42].map(y => [.014, .02, .03, s * .035, 1 + y, z - .012, 'steel', 0])); P.push([.2, .32, .008, -w / 4, 1.2, z - .002, 'glossb', .003]) }
  else P.push([w - .004, .48, .055, 0, h - .25, z + .0275, 'bodyS', .012], [w - .004, h - .56, .055, 0, .06 + (h - .56) / 2, z + .0275, 'bodyS', .012], [.018, .28, .022, -w / 2 + .05, h - .28, z - .028, 'steel', .006], [.018, .45, .022, -w / 2 + .05, h - .78, z - .028, 'steel', .006]);
  return P;
};
const shell = () => [[.6, .8, .57, 0, .42, .015, 'body', .012], [.56, .03, .5, 0, .015, .02, 'blackm', 0]], F = -.3;
const washer = () => [...shell(), [.58, .1, .012, 0, .765, F + .012, 'grey', .004], [rot(cyl(.032, .022), 'X', H), 0, 0, .05, .765, F + .004, 'steel'], [.14, .045, .006, .19, .765, F + .004, 'glossb', .002], [new T.TorusGeometry(.175, .022, 14, 48), 0, 0, 0, .41, F + .012, 'steel'], [rot(cyl(.165, .02, 40), 'X', H), 0, 0, 0, .41, F + .008, 'glossb']];
const dishwasher = () => [...shell(), [.585, .66, .02, 0, .4, F + .008, 'bodyS', .004], [.585, .075, .02, 0, .775, F + .008, 'glossb', .004], [.42, .018, .022, 0, .7, F - .016, 'steel', .006], ...[-.19, .19].map(x => [.014, .014, .02, x, .7, F - .002, 'steel', 0])];
const topLoad = () => [[.55, .84, .56, 0, .45, 0, 'body', .03], [.5, .05, .5, 0, .025, 0, 'blackm', 0], [.49, .025, .4, 0, .88, -.05, 'glossb', .01], [.53, .09, .1, 0, .905, .225, 'grey', .02], ...[-.12, 0, .12].map(x => [cyl(.018, .016), 0, 0, x, .957, .225, 'steel'])];
const base = w => { const D = .6, f = [[.1, .345], [.365, .61], [.63, .835]]; return [[w, .1, D - .07, 0, .05, .035, 'gap', 0], [w, .76, D - .03, 0, .48, .015, 'base', 0], ...f.map(([a, b]) => [w - .004, b - a, .02, 0, (a + b) / 2, -D / 2 + .01, 'base', .002]), ...[.355, .62, .847].map(y => [w - .002, .024, .012, 0, y, -D / 2 + .012, 'gap', 0]), [w, .04, D + .02, 0, .88, -.01, 'count', .003]] };
const tall = oven => {
  const w = .6, h = 2.2, D = .6, z = -D / 2 + .01, P = [[w, .1, D - .07, 0, .05, .035, 'gap', 0], [w, h - .1, D - .03, 0, .1 + (h - .1) / 2, .015, 'top', .002]];
  if (oven) P.push([w - .004, .5, .02, 0, .36, z, 'top', .002], [w - .02, .58, .024, 0, .93, z - .002, 'glossb', .004], [.46, .016, .02, 0, 1.15, z - .03, 'steel', .005], [w - .02, .38, .024, 0, 1.43, z - .002, 'glossb', .004], [.012, .26, .02, .22, 1.43, z - .028, 'steel', .005], [.36, .26, .004, -.07, 1.43, z - .015, 'mesh', 0], [w - .004, .55, .02, 0, 1.92, z, 'top', .002]);
  else P.push(...doors(w, .102, 1.3, z, 1, 'top'), ...doors(w, 1.306, h - .002, z, 1, 'top'), [.012, .3, .014, .25, 1.1, z - .018, 'steel', .004], [.012, .3, .014, .25, 1.5, z - .018, 'steel', .004]); return P;
};
// marble slab to wash dishes on: steel sink, draining side, open marble shelf below
const washSlab = () => {
  const w = 1.2, D = .6, s = w / 2, hole = [s - .58, s - .1, -.2, .2], y = .9, x = s - .34;
  return [...holed([-s, s, -D / 2, D / 2, y - .04, y], hole, 'marble'), ...bowl(hole, y - .002, .22), [w, .07, .02, 0, y - .07, -D / 2 + .012, 'marble', .002], ...[-1, 1].map(q => [.04, y - .04, D - .02, q * (s - .02), (y - .04) / 2, .01, 'marble', .002]), [w - .08, .03, D - .08, 0, .3, .02, 'marble', .002], [w, .4, .015, 0, y + .2, D / 2 - .0075, 'marble', .001],
    ...Array.from({ length: 5 }, (_, i) => [.4, .004, .012, -s + .28, y + .001, -.2 + i * .05, 'groove', 0]), ...tap(x, y + .2, D / 2 - .015, .26), pipe(.02, [x, y - .22, 0], [x, .315, 0], 'white'), [cyl(.14, .16, 32, .12), 0, 0, -s + .24, .395, .02, 'steel'], [cyl(.11, .1, 32, .09), 0, 0, -s + .52, .365, .02, 'steel'], ...upright(-s + .16, y + .004, .14, 5, .055, .1)];
};
// low washing place on the floor: marble tray with a raised edge, drain and taps, marble on the wall behind
const washFloor = () => {
  const w = 1.1, D = .75, e = .05, h = .13, b = D / 2 - .018;
  return [[w, .03, D, 0, .015, 0, 'marble', 0], [w, h, e, 0, h / 2, -D / 2 + e / 2, 'marble', .006], ...[-1, 1].map(s => [e, h, D - e, s * (w / 2 - e / 2), h / 2, e / 2, 'marble', .006]), [w, 1.1, .018, 0, .55, D / 2 - .009, 'marble', .001], [.1, .004, .1, .32, .032, .1, 'steel', 0], ...tap(0, .62, b), pipe(.011, [-.32, .42, b], [-.32, .42, b - .08]), pipe(.01, [-.32, .42, b - .077], [-.32, .37, b - .077]), [cyl(.16, .2, 32, .13), 0, 0, -.28, .13, .02, 'bucket'], [.3, .16, .24, .3, .11, -.14, 'wood', .01]];
};
const openTop = w => { const D = .62; return [[w, .035, D, 0, .8825, 0, 'marble', .002], ...[-1, 1].map(s => [.03, .865, D - .02, s * (w / 2 - .015), .4325, .01, 'marble', 0])] };
const stove = () => [[.72, .06, .38, 0, .945, 0, 'glossb', .01], ...[-.24, 0, .24].flatMap((x, i) => [[cyl(i == 1 ? .035 : .05, .02), 0, 0, x, .985, .02, 'steel'], ...[0, 1, 2, 3].map(k => { const q = new T.BoxGeometry(.075, .01, .012); q.translate(.06, 0, 0); q.rotateY(k * H + H / 2); return [q, 0, 0, x, 1, .02, 'blackm'] }), [rot(cyl(.018, .025), 'X', H), 0, 0, x, .945, -.2, 'steel']]), ...[-.3, .3].flatMap(x => [-.13, .13].map(z => [cyl(.015, .015), 0, 0, x, .909, z, 'blackm']))];
const micro = () => [[.5, .28, .36, 0, 1.047, .01, 'grey', .01], [.36, .24, .012, -.055, 1.047, -.175, 'glossb', .004], [.1, .24, .012, .19, 1.047, -.175, 'blackm', .004], [cyl(.004, .004), 0, 0, .19, 1.12, -.183, 'blue'], [rot(cyl(.022, .016), 'X', H), 0, 0, .19, .99, -.186, 'steel'], [.012, .2, .018, .12, 1.047, -.192, 'steel', .004]];
const mixer = () => [[cyl(.085, .16, 32, .1), 0, 0, 0, .985, 0, 'body'], [rot(cyl(.025, .02), 'X', H), 0, 0, 0, .97, -.1, 'grey'], [cyl(.075, .2, 32, .055), 0, 0, 0, 1.165, 0, 'steel'], [cyl(.078, .025, 32), 0, 0, 0, 1.277, 0, 'glossb'], [.018, .13, .03, .1, 1.18, 0, 'blackm', .006]];
const cylinder = () => { const d = new T.SphereGeometry(.155, 40, 16, 0, 6.2832, 0, H); d.scale(1, .55, 1); return [[cyl(.155, .42, 40), 0, 0, 0, .27, 0, 'gas'], [d, 0, 0, 0, .48, 0, 'gas'], [cyl(.12, .06, 32), 0, 0, 0, .03, 0, 'gas'], [rot(new T.TorusGeometry(.085, .012, 10, 32), 'X', H), 0, 0, 0, .62, 0, 'gas'], ...[0, 1, 2].map(i => [.02, .08, .012, Math.cos(i * 2.094) * .085, .585, Math.sin(i * 2.094) * .085, 'gas', 0]), [cyl(.03, .05), 0, 0, 0, .585, 0, 'blackm']] };
const airer = () => {
  const P = [[1.5, .03, .06, 0, 2.715, 0, 'white', .005]]; for (const z of [-.25, -.15, -.05, .05, .15, .25]) P.push(pipe(.008, [-.75, 2.2, z], [.75, 2.2, z], 'steel')); for (const x of [-.7, .7]) P.push([.02, .02, .56, x, 2.2, 0, 'white', .004], pipe(.003, [x, 2.2, 0], [x, 2.7, 0], 'white'));
  for (const [m, x, z, l] of [['jarC', -.5, .05, .42], ['dishB', -.1, -.15, .5], ['dish', .35, .15, .38]]) P.push([.34, l, .006, x, 2.2 - l / 2, z + .011, m, .002], [.34, l * .8, .006, x, 2.2 - l * .4, z - .011, m, .002]); return P;
};
// id: [name, parts, kind]. Kinds: wall, floor, top (stands on a counter), hob (hangs over the hob), roof
export const KITCHEN = {
  kt60: ['Top cabinet, 60 cm', top(.6, 1), 'wall'], kt90: ['Top cabinet, 90 cm', top(.9, 2), 'wall'], kt120: ['Top cabinet, 120 cm', top(1.2, 3), 'wall'], kglass: ['Glass cabinet, 90 cm', glassTop(.9, 2), 'wall'], kloft: ['Loft cabinet, 120 cm', loft(1.2, 3), 'wall'], kshelf: ['Open shelves, 90 cm', shelf(), 'wall'], krack: ['Steel dish rack', rack(), 'wall'],
  khood: ['Chimney, steel', hood(), 'hob'], khoodb: ['Chimney, black glass', hoodBlack(), 'hob'], kstove: ['Gas stove', stove(), 'top'], kmicro: ['Microwave', micro(), 'top'], kmixer: ['Mixer grinder', mixer(), 'top'], kpure: ['Water purifier', purifier(), 'wall'], kgas: ['Gas cylinder', cylinder(), 'floor'],
  kfr1: ['Fridge, 60 cm', fridge(0), 'floor'], kfr2: ['Side-by-side fridge', fridge(1), 'floor'], kdish: ['Dishwasher', dishwasher(), 'floor'], kbase: ['Drawers with counter, 90 cm', base(.9), 'floor'], ktall: ['Tall store cupboard', tall(0), 'floor'], koven: ['Tall unit with oven', tall(1), 'floor'],
  kslab: ['Marble sink counter', washSlab(), 'floor'], kwplace: ['Marble washing place, floor', washFloor(), 'floor'], kopen: ['Marble counter, open below', openTop(1.3), 'floor'], kwash: ['Washing machine, front door', washer(), 'floor'], kwtop: ['Washing machine, top lid', topLoad(), 'floor'], kair: ['Ceiling clothes airer', airer(), 'roof']
};
export const KGROUPS = [['Top cabinets and shelves', ['kt60', 'kt90', 'kt120', 'kglass', 'kloft', 'kshelf', 'krack']], ['Cooking', ['khood', 'khoodb', 'kstove', 'kmicro', 'kmixer', 'kpure', 'kgas']], ['Fridge, dishwasher, storage', ['kfr1', 'kfr2', 'kdish', 'kbase', 'ktall', 'koven']], ['Washing', ['kslab', 'kwplace', 'kopen', 'kwash', 'kwtop', 'kair']]];
// ready sets: pieces as [id, offset along the wall]; the first one decides the place
export const KSETS = { swash: ['Marble sink, cabinets above', [['kslab', 0], ['kt120', 0]]], sdrum: ['Washing machine and dishwasher under a counter', [['kopen', 0], ['kwash', -.315], ['kdish', .315]]] };

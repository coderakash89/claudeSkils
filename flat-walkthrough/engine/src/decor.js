// False ceilings: every style is real geometry hung under the slab, sized to the room it is built for.
import * as T from 'three';
import { HT } from './flat.js';
export const H = HT + .003;
export const CEILS = [['none', 'Plain'], ['cove', 'Cove light'], ['float', 'Floating panel'], ['oval', 'Oval'], ['coffer', 'Coffered'], ['slats', 'Wood slats'], ['beams', 'Wood beams']];
export const KIDS = [['unicorn', 'Unicorn'], ['rainbow', 'Rainbow'], ['space', 'Space'], ['clouds', 'Clouds'], ['balloons', 'Balloons'], ['garden', 'Flower garden'], ['mermaid', 'Mermaid'], ['castle', 'Princess castle'], ['butterfly', 'Butterflies'], ['ballet', 'Ballerina'], ['sweets', 'Sweet shop'], ['hearts', 'Hearts'], ['fairy', 'Fairy forest'], ['kitty', 'Kitten'], ['bunny', 'Bunny'], ['moon', 'Sweet dreams'], ['snow', 'Snowflakes'], ['dino', 'Dinosaur']];
export const LEDS = [['Warm', '#ffc98a'], ['White', '#fff4e6'], ['Pink', '#ff8fc8'], ['Purple', '#b18cff'], ['Blue', '#7cc0ff'], ['Mint', '#8ff0cd'], ['Off', 'off']];
const SKY = { unicorn: '#d6c0f5', rainbow: '#a9d4f5', space: '#1d2450', clouds: '#86c4f0', balloons: '#a8d8f2', garden: '#c0e2aa', mermaid: '#7fd0d6', castle: '#f3b9d6', butterfly: '#c9b8f2', ballet: '#f6c3cf', sweets: '#a9e3d6', hearts: '#f7b5c6', fairy: '#9fd0a0', kitty: '#f9d29b', bunny: '#b9dcf3', moon: '#4a4a8f', snow: '#8fc3ea', dino: '#f9dc93' };
const RB = ['#ee6a6a', '#f6a25c', '#f8d866', '#86cf8d', '#74b4ea', '#a98be0'];

// ---- flat shapes, unit = half the short side of the ceiling
function shape(d) {
  const s = new T.Shape(), t = d.trim().split(/[\s,]+/); let i = 0; const n = () => +t[i++];
  while (i < t.length) { const c = t[i++]; if (c == 'M') s.moveTo(n(), n()); else if (c == 'L') s.lineTo(n(), n()); else if (c == 'C') s.bezierCurveTo(n(), n(), n(), n(), n(), n()); else if (c == 'Z') s.closePath(); }
  return s;
}
const disc = (x, y, r, ry = r, rot = 0) => { const s = new T.Shape(); s.absellipse(x, y, r, ry, 0, Math.PI * 2, false, rot); return s; };
const star = (x, y, r, k = .45, n = 5) => { const s = new T.Shape(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + Math.PI / 2, q = i % 2 ? r * k : r; s[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } s.closePath(); return s; };
const band = (x, y, r0, r1) => { const s = new T.Shape(); s.absarc(x, y, r1, 0, Math.PI, false); s.absarc(x, y, r0, Math.PI, 0, true); s.closePath(); return s; };
// a lock of hair: a leaf from a to b, bulging by w to one side
const lock = (ax, ay, bx, by, w) => { const dx = bx - ax, dy = by - ay, nx = -dy * w, ny = dx * w; return shape(`M ${ax} ${ay} C ${ax + dx * .2 + nx} ${ay + dy * .2 + ny} ${ax + dx * .75 + nx} ${ay + dy * .75 + ny} ${bx} ${by} C ${ax + dx * .85 - nx * .25} ${ay + dy * .85 - ny * .25} ${ax + dx * .4 - nx * .9} ${ay + dy * .4 - ny * .9} ${ax} ${ay} Z`); };
const cloud = (x, y, s, c = '#ffffff', l = 1) => [[-.5, 0, .27], [-.2, .16, .34], [.18, .2, .3], [.48, 0, .26], [0, -.04, .34]].map(([a, b, r]) => [disc(x + a * s, y + b * s, r * s), c, l]);
const fl = (x, y, s, c) => [...[0, 1, 2, 3, 4, 5].map(i => [disc(x + Math.cos(i * 1.047) * s * .6, y + Math.sin(i * 1.047) * s * .6, s * .42, s * .3, i * 1.047), c, 3]), [disc(x, y, s * .3), '#f8cf55', 4]];
const bf = (x, y, s, c) => [[disc(x - s * .5, y + s * .25, s * .5, s * .36, -.6), c, 4], [disc(x + s * .5, y + s * .25, s * .5, s * .36, .6), c, 4], [disc(x - s * .36, y - s * .32, s * .32, s * .25, .6), c, 4], [disc(x + s * .36, y - s * .32, s * .32, s * .25, -.6), c, 4], [disc(x, y, s * .08, s * .5), '#4a4560', 5]];
const heart = (x, y, s) => shape(`M ${x} ${y - s * .9} C ${x - s * 1.35} ${y - s * .05} ${x - s * .8} ${y + s * 1.05} ${x} ${y + s * .38} C ${x + s * .8} ${y + s * 1.05} ${x + s * 1.35} ${y - s * .05} ${x} ${y - s * .9} Z`);
const bar = (x, y, w, h, a = 0) => { const s = new T.Shape(), c = Math.cos(a), n = Math.sin(a); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], i) => { const u = p * w / 2, v = q * h / 2; s[i ? 'lineTo' : 'moveTo'](x + u * c - v * n, y + u * n + v * c); }); s.closePath(); return s; };
const tri = (x, y, w, h) => shape(`M ${x - w / 2} ${y} L ${x + w / 2} ${y} L ${x} ${y + h} Z`);
const moon = (x, y, r, a) => { const s = new T.Shape(); s.absarc(x, y, r, a + .78, a + Math.PI * 2 - .78, false); s.absarc(x + Math.cos(a) * r * .45, y + Math.sin(a) * r * .45, r * .75, a - 1.215, a + 1.215, true); s.closePath(); return s; };
const smile = (x, y, s) => shape(`M ${x - s} ${y} C ${x - s * .6} ${y - s * 1.1} ${x + s * .6} ${y - s * 1.1} ${x + s} ${y} C ${x + s * .5} ${y - s * .65} ${x - s * .5} ${y - s * .65} ${x - s} ${y} Z`);
const wink = (x, y, s) => shape(`M ${x - s} ${y} C ${x - s * .5} ${y - s} ${x + s * .5} ${y - s} ${x + s} ${y} C ${x + s * .5} ${y - s * .55} ${x - s * .5} ${y - s * .55} ${x - s} ${y} Z`);
const face = (x, y, s, l) => [[disc(x - s * .42, y + s * .08, s * .085, s * .12), '#4a3b4f', l], [disc(x + s * .42, y + s * .08, s * .085, s * .12), '#4a3b4f', l], [disc(x - s * .62, y - s * .22, s * .15, s * .1), '#f59bb0', l], [disc(x + s * .62, y - s * .22, s * .15, s * .1), '#f59bb0', l], [smile(x, y - s * .18, s * .2), '#4a3b4f', l]];
const flake = (x, y, s, c, l) => { const o = [disc(x, y, s * .16)]; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, ux = Math.cos(a), uy = Math.sin(a); o.push(bar(x + ux * s * .5, y + uy * s * .5, s, s * .1, a)); for (const t of [-1, 1]) { const b = a + t * .9; o.push(bar(x + ux * s * .58 + Math.cos(b) * s * .16, y + uy * s * .58 + Math.sin(b) * s * .16, s * .34, s * .085, b)); } } return o.map(q => [q, c, l]); };
const bow = (x, y, s, c, l) => [[shape(`M ${x} ${y} C ${x - s * .5} ${y + s * .7} ${x - s * 1.1} ${y + s * .6} ${x - s} ${y} C ${x - s * 1.1} ${y - s * .6} ${x - s * .5} ${y - s * .7} ${x} ${y} Z`), c, l], [shape(`M ${x} ${y} C ${x + s * .5} ${y + s * .7} ${x + s * 1.1} ${y + s * .6} ${x + s} ${y} C ${x + s * 1.1} ${y - s * .6} ${x + s * .5} ${y - s * .7} ${x} ${y} Z`), c, l], [disc(x, y, s * .22), '#ffffff', l + 1]];
const paw = (x, y, s, c, l) => [[disc(x, y - s * .2, s * .5, s * .4), c, l], ...[[-.55, .25], [-.2, .55], [.2, .55], [.55, .25]].map(([a, b]) => [disc(x + a * s, y + b * s, s * .18, s * .23), c, l])];
const fish = (x, y, s, c) => [[disc(x, y, s, s * .6), c, 3], [shape(`M ${x + s * .7} ${y} L ${x + s * 1.5} ${y + s * .55} L ${x + s * 1.5} ${y - s * .55} Z`), c, 3], [disc(x - s * .5, y + s * .12, s * .13), '#3b3f5c', 4], [disc(x + s * .15, y, s * .14, s * .5), '#ffffff', 4]];
const PINKS = ['#f07ba3', '#ffffff', '#b58cf0', '#f7c65a', '#f4588a', '#7fbdf2'];
let sd = 3; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
function scatter(W, V, n, keep, f) { sd = 11; const out = [], used = []; for (let i = 0; i < n * 14 && used.length < n; i++) { const x = (rnd() * 2 - 1) * (W - .1), y = (rnd() * 2 - 1) * (V - .1); if (keep(x, y) || used.some(u => Math.hypot(u[0] - x, u[1] - y) < .26)) continue; used.push([x, y]); out.push(...f(x, y, rnd(), used.length)); } return out; }

export function art(kind, W = 1, V = 1) {
  const A = [];
  if (kind == 'unicorn') {
    A.push([disc(0, -.02, .93), '#f7effd', 1]);
    const mane = [[-.02, .5, -.42, .5], [-.14, .44, -.62, .22], [-.28, .3, -.74, -.04], [-.38, .1, -.78, -.32], [-.46, -.12, -.76, -.56], [-.5, -.36, -.66, -.76]], col = ['#f48fb8', '#b79af0', '#7fbdf2', '#8bdcc4', '#f9d676', '#f48fb8'];
    mane.forEach((m, i) => A.push([lock(...m, .36), col[i], 2 + (i % 2)]));
    A.push([shape('M .04 .5 L .2 .42 L .42 .96 Z'), '#f2bf4b', 2]);
    for (const [a, b, c, d] of [[.1, .64, .255, .55], [.2, .77, .315, .7]]) A.push([shape(`M ${a} ${b} L ${c} ${d} L ${c + .018} ${d + .045} L ${a + .03} ${b + .035} Z`), '#fff0bd', 3]);
    A.push([shape('M -.56 -.74 C -.6 -.3 -.5 .2 -.14 .42 L -.12 .7 L .05 .48 C .2 .42 .3 .3 .38 .14 C .46 0 .63 -.06 .65 -.2 C .67 -.36 .5 -.42 .4 -.37 C .28 -.32 .18 -.3 .13 -.34 C .04 -.46 .06 -.62 .16 -.78 C -.08 -.92 -.36 -.9 -.56 -.74 Z'), '#ffffff', 4]);
    A.push([shape('M -.085 .6 L -.09 .47 L .0 .47 Z'), '#f9c3d8', 5], [disc(.29, -.13, .075), '#f9c3d8', 5], [disc(.545, -.2, .022, .032), '#b98aa6', 5]);
    A.push([shape('M .12 .12 C .16 .02 .27 .02 .31 .1 C .27 .055 .17 .055 .12 .12 Z'), '#4a3b63', 5], [shape('M .13 .085 L .08 .05 L .145 .062 Z'), '#4a3b63', 5], [shape('M .185 .045 L .165 -.015 L .21 .04 Z'), '#4a3b63', 5]);
    A.push([lock(.02, .5, .2, .14, -.3), '#f48fb8', 5], [lock(-.05, .48, .06, .1, -.3), '#b79af0', 5]);
    A.push(...scatter(W, V, 16, (x, y) => Math.hypot(x, y) < 1.06, (x, y, r, i) => [[star(x, y, .07 + r * .05), ['#f9d676', '#ffffff', '#f9b8d2'][i % 3], 1]]));
    if (W < 1.2 && V < 1.2) for (const [x, y, r] of [[-.86, .86, .1], [.86, .86, .09], [.86, -.86, .11], [-.88, -.84, .08], [.62, .5, .06]]) A.push([star(x, y, r), '#f9d676', 2]);
    else A.push([star(.62, .5, .07), '#f9d676', 2]);
  } else if (kind == 'rainbow') {
    RB.forEach((c, i) => A.push([band(0, -.38, .86 - i * .1 - .1, .86 - i * .1), c, 5 - Math.floor(i * .8)]));
    A.push(...cloud(-.6, -.42, .5, '#ffffff', 6), ...cloud(.6, -.42, .5, '#ffffff', 6), [disc(.6, .68, .17), '#f9d05c', 1]);
    A.push(...scatter(W, V, 12, (x, y) => Math.abs(x) < .95 && y > -.75 && y < .9, (x, y, r, i) => i % 3 ? [[star(x, y, .07 + r * .04), RB[i % 6], 1]] : cloud(x, y, .22)));
    if (W < 1.2) for (const [x, y] of [[-.8, .78], [-.55, .88], [0, -.82], [.3, -.88], [-.35, -.85]]) A.push([star(x, y, .07), '#f8d866', 1]);
  } else if (kind == 'space') {
    A.push([disc(-.45, .35, .36), '#f0a35e', 2], [disc(-.55, .42, .09), '#d9853f', 3], [disc(-.32, .22, .12), '#d9853f', 3]);
    const ring = disc(.5, -.42, .46, .15, .4); ring.holes.push(disc(.5, -.42, .36, .09, .4)); A.push([disc(.5, -.42, .25), '#8e7be6', 2], [ring, '#f5d37a', 4]);
    A.push([disc(.62, .62, .13), '#e9ecf5', 2], [disc(-.7, -.62, .16), '#69c9c0', 2]);
    A.push([shape('M -.02 -.5 L -.2 -.72 L -.16 -.4 Z'), '#e6564f', 2], [shape('M .06 -.36 L .02 -.6 L -.12 -.5 Z'), '#e6564f', 2], [shape('M -.17 -.43 C -.2 -.1 .02 .18 .22 .26 C .24 .04 .12 -.3 -.05 -.5 Z'), '#f4f6fb', 3], [shape('M .07 .18 C .12 .22 .17 .25 .22 .26 C .23 .2 .22 .14 .2 .07 Z'), '#e6564f', 4], [disc(.07, .02, .07), '#59a9e8', 4], [shape('M -.15 -.5 L -.25 -.8 L -.06 -.54 Z'), '#f9c74f', 2]);
    A.push(...scatter(W, V, 34, () => false, (x, y, r) => [[star(x, y, .025 + r * .045, .35, 4), '#fff3c4', 1]]));
  } else if (kind == 'clouds') {
    A.push([disc(.5, .52, .24), '#fbd75f', 1], ...cloud(-.35, .3, .85, '#ffffff', 3), ...cloud(.38, -.42, .95, '#ffffff', 2), ...cloud(.62, .3, .42, '#f2f8fd', 4), ...cloud(-.66, -.55, .45, '#f2f8fd', 2));
    A.push(...scatter(W, V, 8, (x, y) => Math.hypot(x, y) < 1.05, (x, y, r) => cloud(x, y, .3 + r * .25, '#ffffff', 2)));
  } else if (kind == 'balloons') {
    const bal = (x, y, s, a, b) => [[shape(`M ${x - s} ${y} C ${x - s} ${y + s * 1.25} ${x + s} ${y + s * 1.25} ${x + s} ${y} C ${x + s * .95} ${y - s * .6} ${x + s * .35} ${y - s * .85} ${x + s * .22} ${y - s * 1.1} L ${x - s * .22} ${y - s * 1.1} C ${x - s * .35} ${y - s * .85} ${x - s * .95} ${y - s * .6} ${x - s} ${y} Z`), a, 3], [shape(`M ${x - s * .42} ${y} C ${x - s * .42} ${y + s * 1.2} ${x + s * .42} ${y + s * 1.2} ${x + s * .42} ${y} C ${x + s * .4} ${y - s * .6} ${x + s * .16} ${y - s * .9} ${x + s * .1} ${y - s * 1.1} L ${x - s * .1} ${y - s * 1.1} C ${x - s * .16} ${y - s * .9} ${x - s * .4} ${y - s * .6} ${x - s * .42} ${y} Z`), b, 4], [shape(`M ${x - s * .2} ${y - s * 1.25} L ${x + s * .2} ${y - s * 1.25} L ${x + s * .15} ${y - s * 1.55} L ${x - s * .15} ${y - s * 1.55} Z`), '#a9744a', 3]];
    A.push(...bal(-.35, .3, .42, '#ee7b7b', '#fff3df'), ...bal(.45, -.02, .34, '#6fb1e6', '#f8d866'), ...bal(-.5, -.52, .2, '#8bcf95', '#ffffff'), ...cloud(.45, .68, .42, '#ffffff', 2), ...cloud(.1, -.68, .5, '#ffffff', 2));
    A.push(...scatter(W, V, 8, (x, y) => Math.hypot(x, y) < 1.05, (x, y, r, i) => i % 2 ? cloud(x, y, .35) : bal(x, y, .15, RB[i % 6], '#ffffff')));
  } else if (kind == 'garden') {
    A.push(...fl(-.45, .35, .42, '#f59ab5'), ...fl(.5, -.3, .46, '#ffffff'), ...fl(-.35, -.58, .3, '#b79af0'), ...fl(.62, .62, .26, '#f6a25c'), ...bf(.2, .3, .24, '#74b4ea'), ...bf(-.05, -.2, .17, '#f6a25c'), ...bf(-.78, -.2, .15, '#ee7b7b'));
    for (const [x, y, a] of [[-.02, .72, .5], [-.85, .75, 2], [.1, -.78, 1], [.85, .12, 2.4], [-.8, -.82, .4]]) A.push([disc(x, y, .15, .06, a), '#79b26b', 2]);
    A.push(...scatter(W, V, 12, (x, y) => Math.hypot(x, y) < 1.05, (x, y, r, i) => fl(x, y, .13 + r * .1, RB[i % 6])));
  } else if (kind == 'mermaid') {
    const sk = '#f7cfae', hr = '#f0647f', tl = '#2fa79f';
    A.push([disc(0, -.02, .93), '#c5f0ee', 1]);
    A.push([shape('M 0 .76 C -.46 .78 -.4 .28 -.56 -.16 C -.36 -.14 -.22 -.02 -.14 .1 L .14 .1 C .2 .0 .3 -.06 .42 -.04 C .3 .22 .42 .78 0 .76 Z'), hr, 2]);
    A.push([shape('M -.17 0 C -.28 -.5 -.06 -.84 .25 -.82 C .5 -.8 .62 -.6 .6 -.38 L .5 -.38 C .5 -.52 .43 -.59 .33 -.57 C .2 -.54 .14 -.3 .17 0 Z'), tl, 3], [lock(.56, -.42, .3, -.1, .4), '#58cfc0', 4], [lock(.54, -.42, .84, -.1, -.4), '#58cfc0', 4]);
    for (const [x, y] of [[-.08, -.14], [.06, -.14], [-.09, -.28], [.05, -.28], [-.04, -.42], [.08, -.42], [.02, -.56], [.14, -.62], [.28, -.68]]) A.push([disc(x, y, .045, .035), '#8be0d2', 4]);
    A.push([shape('M -.14 .22 L .14 .22 C .18 .12 .13 .04 .18 -.03 L -.18 -.03 C -.13 .04 -.18 .12 -.14 .22 Z'), sk, 3], [shape('M -.155 .17 C -.08 .21 .08 .21 .155 .17 C .16 .1 .145 .07 .15 .03 L -.15 .03 C -.145 .07 -.16 .1 -.155 .17 Z'), '#9a6fe0', 4], [lock(-.13, .2, -.36, -.06, -.16), sk, 4], [lock(.13, .2, .36, .02, .16), sk, 4]);
    A.push([disc(0, .42, .2), sk, 4], ...face(0, .4, .19, 5), [shape('M -.2 .44 C -.22 .74 .22 .74 .2 .44 C .12 .56 0 .52 -.06 .58 C -.1 .52 -.16 .5 -.2 .44 Z'), hr, 5], [star(.15, .6, .08), '#f9d05c', 6]);
    A.push(...fish(-.62, .42, .12, '#f6a25c'), ...fish(.66, .42, .1, '#f48fb8'), [star(-.55, -.6, .14, .5), '#f9b04c', 3], [disc(.6, .68, .05), '#ffffff', 2], [disc(.46, .76, .035), '#ffffff', 2], [disc(-.42, .72, .05), '#ffffff', 2]);
    A.push(...scatter(W, V, 14, (x, y) => Math.hypot(x, y) < 1.06, (x, y, r, i) => i % 3 ? [[disc(x, y, .03 + r * .05), '#e6fbfa', 1]] : fish(x, y, .09, ['#f48fb8', '#f9d05c', '#9a6fe0'][i % 9 / 3 | 0])));
  } else if (kind == 'castle') {
    const tower = (x, y, w, h, c, f) => [[bar(x, y + h / 2, w, h), c, 3], [tri(x, y + h, w * 1.4, w * 1.5), f, 4], [bar(x, y + h + w * 1.6, .012, .16), '#8a6bb8', 3], [shape(`M ${x} ${y + h + w * 1.6 + .08} L ${x + .13} ${y + h + w * 1.6 + .04} L ${x} ${y + h + w * 1.6} Z`), '#f9c74f', 4], [disc(x, y + h * .74, w * .17, w * .25), '#7a64b8', 4]];
    A.push([disc(0, -.02, .93), '#fdeaf4', 1], ...tower(0, -.5, .34, .72, '#fffafc', '#e8609a'), ...tower(-.46, -.5, .24, .6, '#f6dff0', '#9a78dd'), ...tower(.46, -.5, .24, .6, '#f6dff0', '#9a78dd'));
    A.push([bar(0, -.36, 1.02, .34), '#f9eaf6', 4]); for (let i = 0; i < 7; i++) A.push([bar(-.45 + i * .15, -.16, .08, .08), '#f9eaf6', 4]);
    A.push([shape('M -.12 -.54 L -.12 -.32 C -.12 -.18 .12 -.18 .12 -.32 L .12 -.54 Z'), '#b5763f', 5], [heart(0, -.36, .05), '#f9c74f', 6], [heart(-.32, -.34, .07), '#e8609a', 5], [heart(.32, -.34, .07), '#e8609a', 5]);
    A.push(...cloud(-.52, -.62, .46, '#ffffff', 5), ...cloud(.52, -.62, .46, '#ffffff', 5), ...cloud(0, -.7, .4, '#ffffff', 5));
    A.push(...scatter(W, V, 18, (x, y) => Math.hypot(x, y) < 1.05, (x, y, r, i) => [[i % 2 ? star(x, y, .07 + r * .05) : heart(x, y, .07 + r * .03), ['#ffffff', '#e8609a', '#f9d05c'][i % 3], 1]]), [star(-.68, .42, .08), '#f9c74f', 2], [star(.68, .42, .08), '#f9c74f', 2]);
  } else if (kind == 'butterfly') {
    const big = (x, y, s, c, d) => [...bf(x, y, s, c), [disc(x - s * .55, y + s * .3, s * .22, s * .15, -.6), d, 5], [disc(x + s * .55, y + s * .3, s * .22, s * .15, .6), d, 5], [disc(x - s * .38, y - s * .34, s * .12), d, 5], [disc(x + s * .38, y - s * .34, s * .12), d, 5], [bar(x - s * .12, y + s * .62, s * .05, s * .36, .4), '#4a4560', 5], [bar(x + s * .12, y + s * .62, s * .05, s * .36, -.4), '#4a4560', 5]];
    A.push(...big(-.1, .2, .62, '#ee6fa4', '#ffd9e8'), ...big(.58, -.42, .36, '#f7b84b', '#fff1c9'), ...big(-.55, -.55, .34, '#4fa9e0', '#d5eefc'), ...big(.66, .62, .24, '#8b62d8', '#e8dcfb'), ...big(-.74, .72, .18, '#48b79a', '#d4f5ea'), ...fl(.1, -.72, .18, '#ffffff'), ...fl(-.82, .02, .15, '#ffffff'));
    A.push(...scatter(W, V, 14, (x, y) => Math.max(Math.abs(x), Math.abs(y)) < 1.02, (x, y, r, i) => bf(x, y, .13 + r * .07, PINKS[i % 6])));
  } else if (kind == 'ballet') {
    const sk = '#f6cdb0', pk = '#ee6f9b';
    A.push([disc(0, -.02, .93), '#fff0f3', 1]);
    A.push([lock(-.1, .3, -.2, .82, .22), sk, 3], [lock(.1, .3, .2, .82, -.22), sk, 3]);
    A.push([lock(-.06, -.08, .0, -.86, .12), sk, 2], [lock(.06, -.08, .02, -.86, -.12), sk, 2], [shape('M -.07 -.68 L .08 -.68 L .02 -.9 Z'), pk, 3]);
    A.push([disc(0, -.1, .56, .17), '#f9b3c9', 3], [disc(0, -.06, .46, .13), '#f48fb0', 4], [disc(0, -.02, .34, .09), pk, 5]);
    A.push([shape('M -.12 .3 C -.06 .25 .06 .25 .12 .3 C .13 .18 .09 .1 .11 -.02 L -.11 -.02 C -.09 .1 -.13 .18 -.12 .3 Z'), pk, 6], [bar(0, .31, .09, .1), sk, 4], [disc(0, .48, .16), sk, 5], [disc(0, .68, .085), '#6b4030', 5], [shape('M -.165 .47 C -.18 .7 .18 .7 .165 .47 C .1 .57 -.1 .57 -.165 .47 Z'), '#6b4030', 6], ...face(0, .455, .14, 6), [star(0, .62, .05), '#f9c74f', 7]);
    A.push(...bow(-.58, .34, .17, '#e8608f', 3), ...bow(.58, .34, .17, '#b58cf0', 3), ...bow(-.5, -.52, .13, '#b58cf0', 3), ...bow(.5, -.52, .13, '#e8608f', 3));
    A.push(...scatter(W, V, 14, (x, y) => Math.hypot(x, y) < 1.07, (x, y, r, i) => i % 2 ? bow(x, y, .12, ['#e8608f', '#ffffff'][i % 4 >> 1], 1) : [[star(x, y, .07 + r * .04), '#ffffff', 1]]));
  } else if (kind == 'sweets') {
    const lolly = (x, y, s, c) => [[bar(x, y - s * 1.5, s * .16, s * 1.6), '#ffffff', 2], ...[1, .76, .52, .28].map((k, i) => [disc(x, y, s * k), i % 2 ? '#ffffff' : c, 3 + i])];
    const candy = (x, y, s, c, a = .4) => { const n = Math.cos(a), m = Math.sin(a); return [...[-1, 1].map(t => [disc(x + n * s * t, y + m * s * t, s * .32, s * .5, a), '#ffffff', 2]), [disc(x, y, s * .75, s * .6, a), c, 3], [disc(x, y, s * .2, s * .58, a), '#ffffff', 4]]; };
    A.push([shape('M -.64 -.04 L -.04 -.04 L -.34 -.86 Z'), '#dc9a55', 3]); for (const [x, y, a] of [[-.42, -.24, -1.22], [-.26, -.24, 1.22], [-.34, -.34, -1.22], [-.34, -.4, 1.22]]) A.push([bar(x, y, .34, .025, a), '#b9763a', 4]);
    A.push([disc(-.5, .12, .23), '#f27ba2', 4], [disc(-.18, .12, .23), '#fff3d6', 4], [disc(-.34, .4, .24), '#9d7be6', 5], [disc(-.34, .68, .08), '#e6424f', 6], ...[[-.42, .48, .5], [-.26, .42, 2], [-.36, .3, 1], [-.24, .54, 0], [-.46, .34, 2.4]].map(([x, y, a], i) => [bar(x, y, .07, .022, a), ['#ffffff', '#f9d05c', '#7be0cf'][i % 3], 6]));
    A.push([shape('M .2 -.4 L .8 -.4 L .7 -.82 L .3 -.82 Z'), '#e8609a', 3], ...[.34, .5, .66].map(x => [bar(x, -.62, .035, .4), '#f9b9d0', 4]), [disc(.34, -.34, .17), '#fff6ec', 4], [disc(.66, -.34, .17), '#fff6ec', 4], [disc(.5, -.22, .2), '#ffffff', 5], [disc(.5, .02, .075), '#e6424f', 6]);
    A.push(...lolly(.52, .52, .25, '#f5734f'), ...candy(-.78, .78, .13, '#4fa9e0'), ...candy(.02, .84, .12, '#f7b84b', -.5), ...candy(0, -.84, .11, '#9d7be6'));
    A.push(...scatter(W, V, 14, (x, y) => Math.max(Math.abs(x), Math.abs(y)) < 1.02, (x, y, r, i) => i % 3 ? candy(x, y, .1 + r * .03, PINKS[[0, 2, 3, 4, 5][i % 5]], r * 3) : lolly(x, y + .08, .11, PINKS[[0, 2, 5][i % 9 / 3 | 0]])));
  } else if (kind == 'hearts') {
    ['#ffffff', '#f0517f', '#f98aa9', '#ffd2de'].forEach((c, i) => A.push([heart(0, .02, .78 - i * .17), c, 2 + i]));
    A.push(...[[-.76, .72, .16, '#b58cf0'], [.76, .72, .17, '#f7b84b'], [-.78, -.52, .17, '#f7b84b'], [.78, -.52, .16, '#b58cf0'], [-.46, -.84, .1, '#ffffff'], [.46, -.84, .1, '#ffffff'], [0, .86, .09, '#ffffff']].flatMap(([x, y, s, c]) => [[heart(x, y, s), c, 3], [heart(x, y, s * .5), '#fff0f4', 4]]));
    A.push(...scatter(W, V, 22, (x, y) => Math.max(Math.abs(x), Math.abs(y)) < 1.02, (x, y, r, i) => [[heart(x, y, .07 + r * .07), PINKS[i % 5], 1 + i % 3]]));
  } else if (kind == 'fairy') {
    const shroom = (x, y, s, c) => [[shape(`M ${x - s * .34} ${y} C ${x - s * .28} ${y - s * .5} ${x - s * .42} ${y - s * .8} ${x - s * .4} ${y - s} L ${x + s * .4} ${y - s} C ${x + s * .42} ${y - s * .8} ${x + s * .28} ${y - s * .5} ${x + s * .34} ${y} Z`), '#fff3dd', 3], [shape(`M ${x - s} ${y - s * .05} C ${x - s * .95} ${y + s * 1.15} ${x + s * .95} ${y + s * 1.15} ${x + s} ${y - s * .05} C ${x + s * .5} ${y - s * .22} ${x - s * .5} ${y - s * .22} ${x - s} ${y - s * .05} Z`), c, 4], ...[[-.5, .28, .16], [.05, .52, .19], [.52, .22, .15], [-.08, .1, .11]].map(([a, b, r]) => [disc(x + a * s, y + b * s, r * s), '#ffffff', 5])];
    A.push([disc(0, -.02, .93), '#d9f0cf', 1], ...shroom(-.16, 0, .55, '#e6504f'), [shape('M -.28 -.55 L -.28 -.34 C -.28 -.22 -.04 -.22 -.04 -.34 L -.04 -.55 Z'), '#a5683a', 5], [disc(-.08, -.42, .018), '#f9d05c', 6], [disc(-.16, -.14, .065), '#f9d05c', 5], ...shroom(.52, -.28, .27, '#e678a8'), ...shroom(-.7, -.32, .2, '#9a78dd'));
    A.push([bar(0, -.61, 1.36, .13), '#6fb46a', 5], ...[-.6, -.4, .16, .34, .62].map((x, i) => [tri(x, -.56, .09, .14 + i % 2 * .06), '#4f9a55', 6]), ...fl(.24, -.6, .1, '#ffffff'), ...fl(-.5, -.62, .1, '#f59ab5'));
    // the fairy
    A.push([disc(.36, .5, .17, .11, -.6), '#ffffff', 3], [disc(.68, .5, .17, .11, .6), '#ffffff', 3], [tri(.52, .24, .28, .3), '#ee6fa4', 4], [disc(.52, .6, .1), '#f7cfae', 5], [shape('M .41 .6 C .4 .76 .64 .76 .63 .6 C .58 .67 .46 .67 .41 .6 Z'), '#f2b63c', 6], ...face(.52, .585, .085, 6), [bar(.72, .34, .016, .2, -.6), '#f2b63c', 4], [star(.79, .44, .075), '#f9d05c', 5]);
    A.push(...scatter(W, V, 16, (x, y) => Math.hypot(x, y) < 1.05, (x, y, r, i) => i % 4 == 0 ? shroom(x, y, .12, '#e6504f') : i % 2 ? fl(x, y, .12, ['#ffffff', '#f59ab5'][i % 4 >> 1]) : [[star(x, y, .06 + r * .04), '#fff3a8', 1]]));
  } else if (kind == 'kitty') {
    const c = '#f08f4f', d = '#cf6a30';
    A.push([disc(0, -.02, .93), '#fff3dd', 1]);
    for (const t of [-1, 1]) A.push([shape(`M ${t * .56} .1 L ${t * .55} .76 L ${t * .12} .48 Z`), c, 3], [shape(`M ${t * .47} .28 L ${t * .48} .62 L ${t * .26} .46 Z`), '#f9b9c8', 4]);
    A.push([disc(0, -.02, .62, .54), c, 4], [disc(0, -.24, .3, .22), '#fff6ea', 5], ...[[-.12, .4, .2], [0, .42, .24], [.12, .4, .2]].map(([x, y, h]) => [bar(x, y, .055, h), d, 5]));
    for (const t of [-1, 1]) { A.push([disc(t * .27, .08, .095, .12), '#3d3247', 5], [disc(t * .27 + .03, .125, .035), '#ffffff', 6], [disc(t * .43, -.13, .085, .06), '#f9a3a8', 5]); for (const a of [-.16, 0, .16]) A.push([bar(t * .57, -.2 - a * .6, .3, .014, -t * a), '#6b4a3a', 6]); }
    A.push([shape('M -.06 -.12 L .06 -.12 L 0 -.19 Z'), '#e6647a', 6], [smile(-.065, -.22, .065), '#6b4a3a', 6], [smile(.065, -.22, .065), '#6b4a3a', 6], ...fl(.42, .5, .13, '#b58cf0'));
    A.push(...paw(-.68, -.62, .14, '#e6647a', 2), ...paw(.68, -.62, .14, '#e6647a', 2), [disc(.08, -.78, .12), '#5fb3d9', 3], ...[-.05, 0, .05].map(o => [bar(.08, -.78 + o, .22, .012, .5), '#d5eefc', 4]));
    A.push(...scatter(W, V, 14, (x, y) => Math.hypot(x, y) < 1.06, (x, y, r, i) => paw(x, y, .1 + r * .03, ['#ffffff', '#e6647a', '#9a78dd'][i % 3], 1)));
  } else if (kind == 'bunny') {
    const carrot = (x, y, s) => [[shape(`M ${x - s * .35} ${y + s * .4} C ${x - s * .3} ${y + s * .7} ${x + s * .3} ${y + s * .7} ${x + s * .35} ${y + s * .4} L ${x} ${y - s * .9} Z`), '#f28a3c', 3], [lock(x, y + s * .5, x - s * .3, y + s * 1.15, .25), '#5fae5c', 2], [lock(x, y + s * .5, x + s * .3, y + s * 1.15, -.25), '#5fae5c', 2]];
    A.push([disc(0, -.02, .93), '#e7f5fd', 1]);
    for (const t of [-1, 1]) A.push([disc(t * .22, .5, .13, .38, -t * .16), '#ffffff', 3], [disc(t * .22, .48, .065, .28, -t * .16), '#f7b0c4', 4]);
    A.push([disc(0, -.18, .5, .44), '#ffffff', 4], ...face(0, -.14, .42, 5), [disc(0, -.14, .04, .03), '#ee6f9b', 6], [bar(-.022, -.335, .04, .07), '#dfe9f2', 6], [bar(.022, -.335, .04, .07), '#dfe9f2', 6], ...bow(.0, -.58, .16, '#ee6f9b', 6));
    A.push(...fl(-.34, .18, .12, '#f7b84b'), ...fl(-.16, .25, .1, '#b58cf0'), ...carrot(-.68, .22, .2), ...carrot(.68, .22, .2), ...fl(-.66, -.48, .17, '#f59ab5'), ...fl(.66, -.48, .17, '#f59ab5'));
    A.push(...scatter(W, V, 14, (x, y) => Math.hypot(x, y) < 1.07, (x, y, r, i) => i % 3 ? fl(x, y, .12 + r * .05, ['#ffffff', '#f59ab5', '#f7b84b', '#b58cf0'][i % 4]) : carrot(x, y, .13)));
  } else if (kind == 'moon') {
    A.push([moon(-.08, .1, .66, .25), '#fbd976', 3], [wink(-.46, .16, .075), '#8a6420', 4], [disc(-.5, -.04, .07, .05), '#f5a56c', 4], [smile(-.33, -.12, .07), '#8a6420', 4]);
    for (const a of [-.6, 0, .6]) A.push([bar(-.46 + a * .1, .09, .014, .05, a), '#8a6420', 4]);
    A.push([shape('M -.5 .58 C -.3 .95 .15 .95 .3 .62 L .42 .34 C .24 .6 -.1 .72 -.5 .58 Z'), '#9d7be6', 4], [disc(.42, .32, .08), '#ffffff', 5]);
    for (const [x, y, r] of [[.3, -.02, .17], [.62, .12, .11], [.6, .7, .12]]) A.push([bar(x, y + r + .6, .01, 1.2), '#8f90cc', 1], [star(x, y, r, .5), '#fff0b0', 3]);
    A.push(...cloud(-.46, -.66, .56, '#c9c6f2', 4), ...cloud(.4, -.6, .68, '#e6e4fb', 5), ...cloud(-.78, .74, .3, '#c9c6f2', 2));
    A.push(...scatter(W, V, 30, () => false, (x, y, r) => [[star(x, y, .025 + r * .04, .35, 4), '#fff3c4', 1]]));
  } else if (kind == 'snow') {
    A.push([disc(0, 0, .74), '#cfe7f8', 1], ...flake(0, 0, .68, '#ffffff', 3), ...flake(-.74, .72, .22, '#ffffff', 2), ...flake(.76, .7, .26, '#e7dcfb', 2), ...flake(.74, -.74, .22, '#ffffff', 2), ...flake(-.74, -.7, .27, '#e7dcfb', 2), [star(0, 0, .13, .5, 6), '#7a9fe0', 5]);
    A.push(...scatter(W, V, 20, (x, y) => Math.max(Math.abs(x), Math.abs(y)) < 1.02, (x, y, r, i) => i % 2 ? flake(x, y, .1 + r * .07, '#ffffff', 1) : [[disc(x, y, .025 + r * .03), '#ffffff', 1]]));
  } else if (kind == 'dino') {
    const c = '#3fae8c';
    A.push([disc(0, -.02, .93), '#fff6d8', 1], [disc(.6, .58, .15), '#f28a3c', 2]);
    for (const [x, y, a] of [[-.28, .5, 1.2], [-.2, .26, .95], [-.08, .06, .6], [.12, .02, .1], [.32, -.04, -.35], [.5, -.2, -.6]]) { const s = .09; A.push([shape(`M ${x - Math.cos(a) * s} ${y + Math.sin(a) * s} L ${x + Math.sin(a) * s * 1.6} ${y + Math.cos(a) * s * 1.6} L ${x + Math.cos(a) * s} ${y - Math.sin(a) * s} Z`), '#ee6f9b', 3]); }
    for (const x of [-.22, .24]) A.push([shape(`M ${x - .09} -.3 L ${x - .09} -.68 L ${x + .09} -.68 L ${x + .09} -.3 Z`), '#2f8f72', 3]);
    for (const x of [-.06, .4]) A.push([shape(`M ${x - .09} -.3 L ${x - .09} -.7 L ${x + .09} -.7 L ${x + .09} -.3 Z`), c, 4]);
    A.push([shape('M -.62 .5 C -.64 .74 -.3 .76 -.28 .5 C -.27 .28 -.16 .04 .1 .02 C .4 0 .5 -.14 .62 -.28 C .7 -.38 .78 -.4 .86 -.38 C .78 -.5 .62 -.52 .5 -.48 C .3 -.56 -.1 -.58 -.28 -.44 C -.42 -.32 -.42 0 -.44 .32 C -.54 .34 -.61 .38 -.62 .5 Z'), c, 5], [disc(-.46, .56, .035, .045), '#33304a', 6], [disc(-.45, .575, .012), '#ffffff', 7], [disc(-.44, .45, .045, .03), '#f59bb0', 6], [smile(-.54, .46, .05), '#33304a', 6], ...[[.0, -.16, .07], [.2, -.2, .055], [.1, -.34, .05], [-.2, -.2, .05], [.38, -.3, .045]].map(([x, y, r]) => [disc(x, y, r), '#8bdcc0', 6]));
    A.push([bar(0, -.73, 1.1, .08), '#8cc46a', 5], [lock(-.66, -.7, -.82, -.2, .3), '#5fae5c', 2], [lock(-.66, -.7, -.5, -.24, -.3), '#5fae5c', 2], [disc(.64, -.6, .1, .13), '#f3e3ff', 5], [disc(.62, -.57, .025), '#b58cf0', 6], [disc(.67, -.64, .025), '#b58cf0', 6], ...cloud(.2, .6, .26, '#ffffff', 2));
    A.push(...scatter(W, V, 14, (x, y) => Math.hypot(x, y) < 1.06, (x, y, r, i) => i % 2 ? [[disc(x, y, .07, .09), ['#ffffff', '#b58cf0'][i % 4 >> 1], 2], [disc(x, y, .025), '#ee6f9b', 3]] : [[lock(x, y - .1, x + (r - .5) * .16, y + .14, .4), '#5fae5c', 2]]));
  }
  return A;
}

// ---- small pictures for the buttons
export function thumb(kind, woodCanvas) {
  const c = document.createElement('canvas'); c.width = 150; c.height = 110; const g = c.getContext('2d'), w = 150, h = 110;
  g.fillStyle = '#e9e6df'; g.fillRect(0, 0, w, h);
  const box = (m, f, glow) => { g.save(); g.fillStyle = f; if (glow) { g.shadowColor = '#ffb347'; g.shadowBlur = 16; } g.fillRect(m, m, w - 2 * m, h - 2 * m); g.restore(); };
  if (SKY[kind]) {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = SKY[kind]; g.fillRect(9, 9, w - 18, h - 18); g.save(); g.beginPath(); g.rect(9, 9, w - 18, h - 18); g.clip(); g.translate(w / 2, h / 2); const k = 47; g.scale(k, -k);
    for (const [s, col] of art(kind, 1.4, 1).sort((a, b) => a[2] - b[2])) { g.fillStyle = col; g.beginPath(); for (const p of [s, ...s.holes]) { p.getPoints(16).forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q.x, q.y)); g.closePath(); } g.fill('evenodd'); }
    g.restore();
  } else if (kind == 'cove') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); box(20, '#ffd9a0'); box(30, '#f4efe6'); }
  else if (kind == 'float') { box(22, '#ffffff', true); box(22, '#ffffff', true); }
  else if (kind == 'oval') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd9a0'; g.beginPath(); g.ellipse(w / 2, h / 2, 56, 38, 0, 0, 7); g.fill(); g.fillStyle = '#f4efe6'; g.beginPath(); g.ellipse(w / 2, h / 2, 47, 30, 0, 0, 7); g.fill(); }
  else if (kind == 'coffer') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { g.fillStyle = '#cfc9bd'; g.fillRect(8 + i * 47, 8 + j * 49, 40, 43); g.fillStyle = '#e6e2d8'; g.fillRect(13 + i * 47, 14 + j * 49, 35, 37); } }
  else if (kind == 'slats') { for (let i = 0; i < 15; i++) { g.drawImage(woodCanvas, 0, 0, 300, 60, 0, 0, 0, 0); g.fillStyle = i % 2 ? '#8a5a34' : '#996640'; g.fillRect(3 + i * 10, 0, 6.5, h); } }
  else if (kind == 'beams') for (let i = 0; i < 4; i++) { g.fillStyle = '#7a4d2b'; g.fillRect(14 + i * 36, 0, 14, h); g.fillStyle = '#5f3a1f'; g.fillRect(25 + i * 36, 0, 3, h); }
  return c.toDataURL('image/jpeg', .85);
}

// ---- the real thing
const white = new T.MeshStandardMaterial({ color: '#f6f3ec', roughness: .9 });
const lampM = new T.MeshStandardMaterial({ color: '#fff', emissive: '#fff0d6', emissiveIntensity: 2 });
const artM = {}; const am = c => artM[c] || (artM[c] = new T.MeshStandardMaterial({ color: c, roughness: .75, emissive: c, emissiveIntensity: .28 }));
// light falling off from the edge of the recess (inside) or from the edge of a hung panel (outside)
function glow(w, d, led, inside, m, base, oval) {
  const k = 48, cw = Math.max(8, Math.round(w * k)), ch = Math.max(8, Math.round(d * k)), c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d'), im = g.createImageData(cw, ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const px = (x + .5) / k, py = (y + .5) / k; let q;
    if (oval) { const a = (px - w / 2) / (w / 2), b = (py - d / 2) / (d / 2); q = (1 - Math.hypot(a, b)) * Math.min(w, d) / 2; q = Math.max(0, q); }
    else { const ex = Math.min(px, w - px), ey = Math.min(py, d - py); q = inside ? Math.min(ex, ey) : Math.hypot(Math.max(0, m - ex), Math.max(0, m - ey)); }
    const v = 255 * Math.exp(-q * 3.2), i = (y * cw + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c);
  return new T.MeshStandardMaterial({ color: base, roughness: .92, emissive: led || '#000000', emissiveMap: t, emissiveIntensity: led ? 1.5 : 0 });
}
export function buildCeiling(r, kind, led, wood) {
  const g = new T.Group(); if (kind == 'none') return g;
  const w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, on = led != 'off', L = on ? led : null; g.position.set(cx, 0, cz);
  const box = (a, b, c, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(a, b, c), m); o.position.set(x, y, z); o.receiveShadow = true; g.add(o); return o; };
  const down = (a, b, y, m) => { const o = new T.Mesh(new T.PlaneGeometry(a, b), m); o.rotation.x = Math.PI / 2; o.position.y = y; g.add(o); return o; };
  const ledM = on ? new T.MeshBasicMaterial({ color: new T.Color(L).lerp(new T.Color('#fff'), .35) }) : white;
  const spot = (x, y, z) => { const o = new T.Mesh(new T.CylinderGeometry(.04, .04, .006, 20), lampM); o.position.set(x, y, z); g.add(o); };
  const flat = (s, dep, y, m, k = 1) => { const q = new T.ExtrudeGeometry(s, { depth: dep / k, bevelEnabled: false, curveSegments: 20 }); q.scale(k, k, k); q.rotateX(Math.PI / 2); const o = new T.Mesh(q, m); o.position.y = y; g.add(o); return o; };
  const kid = SKY[kind], b = Math.min(.42, Math.min(w, d) * (kid ? .11 : .17)), low = H - .16;
  if (kind == 'cove' || kid) {
    const iw = w - 2 * b, id = d - 2 * b;
    for (const s of [-1, 1]) { box(w, .16, b, 0, H - .08, s * (d - b) / 2, white); box(b, .16, id, s * (w - b) / 2, H - .08, 0, white); box(iw, .014, .014, 0, low + .012, s * (id / 2 - .007), ledM); box(.014, .014, id, s * (iw / 2 - .007), low + .012, 0, ledM); }
    const gm = glow(iw, id, L, true, 0, kid || '#f8f5ee'); if (kid) gm.emissiveIntensity *= .4; down(iw, id, H - .006, gm);
    if (kid) { const k = Math.min(iw, id) / 2 * .96; for (const [s, c, l] of art(kind, iw / 2 / k, id / 2 / k)) flat(s, .012 + l * .016, H - .006, am(c), k); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (b > .16) spot(sx * (w - b) / 2, low - .002, sz * (d - b) / 2);
    if (w > 4.2) for (const sz of [-1, 1]) for (const x of [-w / 6, w / 6]) spot(x, low - .002, sz * (d - b) / 2);
  } else if (kind == 'float') {
    const m = Math.min(.55, Math.min(w, d) * .2), pw = w - 2 * m, pd = d - 2 * m;
    down(w, d, H - .005, glow(w, d, L, false, m, '#f8f5ee')); box(pw, .05, pd, 0, H - .125, 0, white);
    for (const s of [-1, 1]) { box(pw - .1, .014, .014, 0, H - .093, s * (pd / 2 - .05), ledM); box(.014, .014, pd - .1, s * (pw / 2 - .05), H - .093, 0, ledM); }
    for (const x of [-pw / 3, 0, pw / 3]) for (const z of [-pd / 3, pd / 3]) if (x || w > 3) spot(x, H - .152, z);
  } else if (kind == 'oval') {
    const s = new T.Shape(); s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2); s.lineTo(-w / 2, d / 2); s.closePath(); const a = w / 2 - b, e = d / 2 - b, o = new T.Path(); o.absellipse(0, 0, a, e, 0, Math.PI * 2, true); s.holes.push(o);
    const q = new T.ExtrudeGeometry(s, { depth: .15, bevelEnabled: false, curveSegments: 48 }); q.rotateX(Math.PI / 2); const f = new T.Mesh(q, white); f.position.y = H - .005; g.add(f);
    down(2 * a, 2 * e, H - .006, glow(2 * a, 2 * e, L, true, 0, '#f8f5ee', true));
    const pts = Array.from({ length: 72 }, (_, i) => new T.Vector3(Math.cos(i / 72 * 6.28319) * (a - .008), low + .02, Math.sin(i / 72 * 6.28319) * (e - .008))); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 120, .009, 6, true), ledM));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) spot(sx * (w / 2 - b * .8), low - .002, sz * (d / 2 - b * .8));
  } else if (kind == 'coffer') {
    const nx = Math.max(2, Math.round(w / 1.15)), nz = Math.max(2, Math.round(d / 1.15)), q = .13;
    for (let i = 0; i <= nx; i++) box(q, .13, d, -w / 2 + q / 2 + i * (w - q) / nx, H - .065, 0, white);
    for (let j = 0; j <= nz; j++) box(w, .128, q, 0, H - .064, -d / 2 + q / 2 + j * (d - q) / nz, white);
    const cw = (w - q) / nx - q, cd = (d - q) / nz - q, gm = glow(cw, cd, L, true, 0, '#f8f5ee'); gm.emissiveIntensity *= .6;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -w / 2 + q / 2 + (i + .5) * (w - q) / nx, z = -d / 2 + q / 2 + (j + .5) * (d - q) / nz, o = down(cw, cd, H - .006, gm); o.position.x = x; o.position.z = z; spot(x, H - .012, z); }
  } else {
    const along = w >= d, len = along ? d : w, run = along ? w : d, sl = kind == 'slats', st = sl ? .13 : Math.max(.7, run / Math.max(2, Math.round(run / .95))), n = Math.floor(run / st), th = sl ? .055 : .14, h = sl ? .07 : .17;
    const im = new T.InstancedMesh(new T.BoxGeometry(along ? th : len, h, along ? len : th), wood, n), M = new T.Matrix4(); for (let i = 0; i < n; i++) { const p = -run / 2 + (run - (n - 1) * st) / 2 + i * st; M.setPosition(along ? p : 0, H - (sl ? .12 : h / 2), along ? 0 : p); im.setMatrixAt(i, M); } g.add(im);
    if (sl) { down(w, d, H - .006, glow(w, d, L, true, 0, '#57483a')); for (const s of [-1, 1]) { box(w, .014, .014, 0, H - .03, s * (d / 2 - .01), ledM); box(.014, .014, d, s * (w / 2 - .01), H - .03, 0, ledM); } }
    else for (let i = 0; i < n - 1; i++) for (const s of [-.3, .3]) { const p = -run / 2 + (run - (n - 1) * st) / 2 + (i + .5) * st; spot(along ? p : s * len, H - .004, along ? s * len : p); }
  }
  return g;
}
export function dropCeiling(g) { g.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (o.material.emissiveMap) { o.material.emissiveMap.dispose(); o.material.dispose(); } }); }

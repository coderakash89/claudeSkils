// Real light for walking mode. Daylight is traced from the windows through the flat and bounced off floors,
// paint and furniture. The result is kept in a 3D grid (a point every 25 cm) that every material reads.
import * as T from 'three';
import { EXT, HT, NR } from './flat.js';

// a grid of 10 cm cells around this flat, and a light point every 25 cm
const H = .1, PH = .25, pad = .15, N = [Math.ceil((EXT.w + 2 * pad) / H), Math.ceil((HT + .25) / H), Math.ceil((EXT.d + 2 * pad) / H)], P = N.map(n => Math.ceil(n * H / PH)), O = { x: -EXT.w / 2 - pad, y: -.1, z: -EXT.d / 2 - pad }, TOP = (HT - .54).toFixed(3);
export const U = { uLon: { value: 0 }, uLk: { value: new T.Vector3(1, 1, 1) }, uLs: { value: 1 }, uLo: { value: new T.Vector3(O.x, O.y, O.z) }, uLd: { value: new T.Vector3(P[0] * PH, P[1] * PH, P[2] * PH) }, uLq: { value: Array.from({ length: NR }, () => new T.Vector4()) }, uLr: { value: null }, uLg: { value: null }, uLb: { value: null } };
const blank = new T.Data3DTexture(new Uint16Array(4), 1, 1, 1); blank.type = T.HalfFloatType; blank.needsUpdate = true;
U.uLr.value = U.uLg.value = U.uLb.value = blank;

// every standard material reads the grid
T.MeshStandardMaterial.prototype.onBeforeCompile = function (s) {
  Object.assign(s.uniforms, U); s.uniforms.uFuzz = { value: this.userData?.fuzz || 0 };
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler3D;uniform float uLon,uLs,uFuzz;uniform vec3 uLo,uLd,uLk;uniform sampler3D uLr,uLg,uLb;
uniform vec4 uLq[${NR}];
// stay a grid step away from the walls of the room, or light from next door would show in the corners
vec3 gridAt(vec3 p,vec3 n){vec3 q=p+n*.25;vec2 a=p.xz+n.xz*.08;for(int i=0;i<${NR};i++){vec4 b=uLq[i];if(a.x>b.x&&a.x<b.y&&a.y>b.z&&a.y<b.w){q.xz=clamp(q.xz,b.xz+.25,b.yw-.25);break;}}
#ifdef LIGHT_WALL
q.y=min(q.y,${TOP});
#endif
if(n.y<-.7&&p.y>${TOP})q.y=1.2;
return q;}
vec3 gridLight(vec3 s,vec3 n){vec3 q=(s-uLo)/uLd;vec4 m=vec4(1.,n),r=texture(uLr,q),g=texture(uLg,q),b=texture(uLb,q);vec3 c=vec3(r.x,g.x,b.x);return max(vec3(dot(r,m),dot(g,m),dot(b,m)),c*(n.y<-.7?.88:.12));}`)
    .replace('#include <lights_fragment_end>', `if(uFuzz>0.)irradiance*=1.+uFuzz*(2.2*pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),2.5)-.12);
#include <lights_fragment_end>`)
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
if(uLon>.5){vec3 wp=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz,wn=normalize((vec4(geometryNormal,0.)*viewMatrix).xyz),vd=normalize(wp-cameraPosition);
vec3 gp=gridAt(wp,wn);vec3 gLit=gridLight(gp,wn);if(wn.y<-.7&&wp.y>${TOP}){gLit=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-.45:.45,i%2<1?-.45:.45);vec3 g2=gp+vec3(o.x,0.,o.y);for(int k=0;k<${NR};k++){vec4 b=uLq[k];if(wp.x>b.x&&wp.x<b.y&&wp.z>b.z&&wp.z<b.w){g2.xz=clamp(g2.xz,b.xz+.25,b.yw-.25);break;}}gLit+=gridLight(g2,wn)*.25;}}irradiance=gLit*uLk;iblIrradiance=vec3(0.);radiance*=gridLight(gp,mix(reflect(vd,wn),wn,material.roughness*.5))*uLk*uLs;}`);
};

// ---- the solver. Self-contained, so it can run in a worker.
function solve({ solid, col, emi, want, lamps, tint, sun, sunE, sky, ground, O, H, N, PH, P, rays }) {
  const [nx, ny, nz] = N, [px, py, pz] = P, np = px * py * pz, ix = (x, y, z) => x + nx * (y + ny * z), E = 1e-9;
  // walks through the 10 cm cells; returns the hit cell or -1 when the ray leaves the flat
  let face = 0, air = -1;
  const trace = (ox, oy, oz, dx, dy, dz, max) => {
    let gx = (ox - O.x) / H, gy = (oy - O.y) / H, gz = (oz - O.z) / H, x = Math.floor(gx), y = Math.floor(gy), z = Math.floor(gz);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ax = Math.abs(1 / (dx || E)), ay = Math.abs(1 / (dy || E)), az = Math.abs(1 / (dz || E));
    let tx = (dx > 0 ? x + 1 - gx : gx - x) * ax, ty = (dy > 0 ? y + 1 - gy : gy - y) * ay, tz = (dz > 0 ? z + 1 - gz : gz - z) * az, t = 0; const end = max / H; air = ix(x, y, z);
    for (;;) {
      if (tx < ty && tx < tz) { x += sx; t = tx; tx += ax; face = sx > 0 ? 1 : 0 } else if (ty < tz) { y += sy; t = ty; ty += ay; face = sy > 0 ? 3 : 2 } else { z += sz; t = tz; tz += az; face = sz > 0 ? 5 : 4 }
      if (t > end) return -2;
      if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) return -1;
      const i = ix(x, y, z); if (solid[i]) return i; air = i;
    }
  };
  const probe = []; for (let z = 0; z < pz; z++) for (let y = 0; y < py; y++) for (let x = 0; x < px; x++) {
    const i = x + px * (y + py * z), wx = O.x + (x + .5) * PH, wy = O.y + (y + .5) * PH, wz = O.z + (z + .5) * PH;
    if (!want[i]) continue; const c = ix(Math.floor((wx - O.x) / H), Math.floor((wy - O.y) / H), Math.floor((wz - O.z) / H)); if (solid[c]) continue; probe.push(i, wx, wy, wz) }
  const n = probe.length / 4, D = []; for (let k = 0; k < rays; k++) { const y = 1 - 2 * (k + .5) / rays, r = Math.sqrt(1 - y * y), a = k * 2.399963; D.push([r * Math.cos(a), y, r * Math.sin(a)]) }
  const hit = new Int32Array(n * rays), hf = new Uint8Array(n * rays), ha = new Int32Array(n * rays), base = new Float32Array(np * 12), dw = 4 * Math.PI / rays;
  const add1 = (A, o, L, x, y, z) => { A[o] += L * .25; L *= .5; A[o + 1] += L * x; A[o + 2] += L * y; A[o + 3] += L * z }, add = (A, i, r, g, b, x, y, z) => { i *= 12; add1(A, i, r, x, y, z); add1(A, i + 4, g, x, y, z); add1(A, i + 8, b, x, y, z) };
  // each grid point turns the same set of directions by its own angle, so no pattern shows on the walls
  const turn = i => { const a = ((i * 16807) % 8191) / 8191 * 6.2832; tc = Math.cos(a); ts = Math.sin(a) }; let tc = 1, ts = 0;
  for (let k = 0; k < n; k++) {
    const i = probe[k * 4], x = probe[k * 4 + 1], y = probe[k * 4 + 2], z = probe[k * 4 + 3];
    turn(i); for (let j = 0; j < rays; j++) { const d = D[j], d0 = d[0] * tc - d[2] * ts, d2 = d[0] * ts + d[2] * tc, h = trace(x, y, z, d0, d[1], d2, 60), o = k * rays + j; hit[o] = h; hf[o] = face; ha[o] = air;
      if (h == -1) { const s = d[1] > -.02 ? sky : ground, u = d[1] > -.02 ? 1 + .5 * Math.max(0, 1 - d[1] * 2.2) : 1; add(base, i, s[0] * u * dw, s[1] * u * dw, s[2] * u * dw, d0, d[1], d2) } }
    for (const l of lamps) { const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, q = dx * dx + dy * dy + dz * dz; if (q > 30) continue; const r = Math.sqrt(q) || .01, c = l[4] ? 1 : dy / r; if (c <= .02) continue;
      if (trace(x, y, z, dx / r, dy / r, dz / r, Math.max(0, r - (l[4] ? .2 : .12))) != -2) continue; const e = l[3] * Math.pow(c, 1.6) / (q + .15); add(base, i, e * tint[0], e * tint[1], e * tint[2], dx / r, dy / r, dz / r) } }
  // is the sun visible from an air cell? worked out once per cell
  const seen = new Int8Array(nx * ny * nz), sunAt = c => { if (!seen[c]) { const x = c % nx, y = (c / nx | 0) % ny, z = c / (nx * ny) | 0; seen[c] = trace(O.x + (x + .5) * H, O.y + (y + .5) * H, O.z + (z + .5) * H, sun[0], sun[1], sun[2], 60) == -1 ? 2 : 1 } return seen[c] == 2 };
  const tmp = new Float32Array(12), NB = [1, -1, px, -px, px * py, -px * py], ok = new Uint8Array(np); for (let k = 0; k < n; k++) ok[probe[k * 4]] = 1;
  const spread = A => { let v = ok.slice(); for (let r = 0; r < 2; r++) { const w = v.slice(); for (let z = 0; z < pz; z++) for (let y = 0; y < py; y++) for (let x = 0; x < px; x++) { const i = x + px * (y + py * z); if (v[i]) continue; let c = 0; const s = new Float32Array(12);
    for (const [a, b, e] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + a, Y = y + b, Z = z + e; if (X < 0 || Y < 0 || Z < 0 || X >= px || Y >= py || Z >= pz) continue; const j = X + px * (Y + py * Z); if (v[j]) { c++; for (let q = 0; q < 12; q++) s[q] += A[j * 12 + q] } }
    if (c) { for (let q = 0; q < 12; q++) A[i * 12 + q] = s[q] / c; w[i] = 1 } } v = w } };
  // for every ray: the grid point in front of the surface it hit, and how much sun falls there
  const hq = new Int32Array(n * rays), hs = new Float32Array(n * rays); for (let o = 0; o < n * rays; o++) { if (hit[o] < 0) continue; const a = ha[o], f = hf[o];
    hq[o] = 12 * (Math.min(px - 1, ((a % nx) + .5) * H / PH | 0) + px * (Math.min(py - 1, (((a / nx | 0) % ny) + .5) * H / PH | 0) + py * Math.min(pz - 1, ((a / (nx * ny) | 0) + .5) * H / PH | 0)));
    const cs = sun[f >> 1] * (f & 1 ? -1 : 1); hs[o] = cs > 0 && sunAt(a) ? cs : 0 }
  let cur = base.slice(); spread(cur);
  for (let pass = 0; pass < 3; pass++) {
    const nxt = base.slice();
    for (let k = 0; k < n; k++) { const i = probe[k * 4]; turn(i); for (let j = 0; j < rays; j++) { const o = k * rays + j, h = hit[o]; if (h < 0) continue;
      const f = hf[o], q = hq[o], S = hs[o], ax = f >> 1, sg = f & 1 ? -1 : 1, d = D[j], d0 = d[0] * tc - d[2] * ts, d2 = d[0] * ts + d[2] * tc; let t = i * 12;
      for (let c = 0; c < 3; c++) { const e = q + c * 4, v = cur[e], I = Math.max(v * .1, v + cur[e + 1 + ax] * sg) + S * sunE[c]; add1(nxt, t + c * 4, (col[h * 3 + c] * I * .00124824 + emi[h * 3 + c] * .014) * dw, d0, d[1], d2) } } }
    spread(nxt); cur = nxt;
  }
  // smoothing between open neighbours hides the sampling noise
  let out = cur; for (let g = 0; g < 3; g++) { const src = out; out = src.slice(); for (let k = 0; k < n; k++) { const i = probe[k * 4]; let c = 2; for (let q = 0; q < 12; q++) tmp[q] = 2 * src[i * 12 + q]; for (let e = 0; e < 6; e++) { const j = i + NB[e]; if (ok[j]) { c++; for (let q = 0; q < 12; q++) tmp[q] += src[j * 12 + q] } } for (let q = 0; q < 12; q++) out[i * 12 + q] = tmp[q] / c } }
  spread(out); return { out, n };
}

// ---- turn the visible model into 10 cm cells with a colour each
const avg = new WeakMap();
function mean(t) { if (!t?.image) return [1, 1, 1]; if (avg.has(t)) return avg.get(t); let r = [.6, .6, .6]; try { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(t.image, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data, k = new T.Color(); r = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { k.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, T.SRGBColorSpace); r[0] += k.r / 256; r[1] += k.g / 256; r[2] += k.b / 256 } } catch { } avg.set(t, r); return r }
function cells(roots, wallMat, paint, from) {
  const nc = N[0] * N[1] * N[2], solid = from ? from.solid.slice() : new Uint8Array(nc), col = from ? from.col.slice() : new Uint8Array(nc * 3), emi = from ? from.emi.slice() : new Uint8Array(nc * 3), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3();
  const visit = o => { if (!o.visible) return; if (o.isMesh && o.material && !o.material.transparent && !o.material.userData.thin && o.geometry?.attributes.position) one(o); o.children.forEach(visit) };
  const one = o => { const m = o.material, g = o.geometry, p = g.attributes.position, I = g.index, cnt = I ? I.count : p.count, glow = m.isMeshBasicMaterial, t = mean(m.map), K = m.color || { r: .7, g: .7, b: .7 };
    let C = glow ? [.6, .6, .6] : [K.r * t[0], K.g * t[1], K.b * t[2]]; if (m.metalness > .6) C = C.map(v => Math.max(v, .3)); const e = glow ? [K.r, K.g, K.b].map(v => v * (m.userData.glow ?? 1)) : m.emissive && m.emissiveIntensity ? [m.emissive.r, m.emissive.g, m.emissive.b].map(v => v * Math.min(1, m.emissiveIntensity)) : [0, 0, 0];
    const mats = o.isInstancedMesh ? Array.from({ length: o.count }, (_, i) => { const q = new T.Matrix4(); o.getMatrixAt(i, q); return q.premultiply(o.matrixWorld) }) : [o.matrixWorld];
    for (const M of mats) for (let i = 0; i < cnt; i += 3) { const v = j => I ? I.getX(j) : j; a.fromBufferAttribute(p, v(i)).applyMatrix4(M); b.fromBufferAttribute(p, v(i + 1)).applyMatrix4(M); c.fromBufferAttribute(p, v(i + 2)).applyMatrix4(M); e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2).normalize();
      const s = Math.max(1, Math.ceil(Math.max(e1.length(), e2.length(), b.distanceTo(c)) / .085)), wall = m == wallMat;
      for (let u = 0; u <= s; u++) for (let w = 0; w <= s - u; w++) { const x = a.x + (e1.x * u + e2.x * w) / s - n.x * .012, y = a.y + (e1.y * u + e2.y * w) / s - n.y * .012, z = a.z + (e1.z * u + e2.z * w) / s - n.z * .012, X = Math.floor((x - O.x) / H), Y = Math.floor((y - O.y) / H), Z = Math.floor((z - O.z) / H); if (X < 0 || Y < 0 || Z < 0 || X >= N[0] || Y >= N[1] || Z >= N[2]) continue;
        const i = X + N[0] * (Y + N[1] * Z), q = wall ? paint(x + n.x * .08, z + n.z * .08, n) : C; solid[i] = 1; for (let k = 0; k < 3; k++) { col[i * 3 + k] = Math.min(225, q[k] * 255); if (e[k]) emi[i * 3 + k] = Math.min(255, e[k] * 40) } } } };
  roots.forEach(r => r.children.forEach(visit)); return { solid, col, emi };
}

export function lightRig({ still, moving, key, wallMat, paint, rooms, inner, lamps, sunDir, tag, full, onReady }) {
  inner.forEach((q, i) => U.uLq.value[i].fromArray(q));
  const want = new Uint8Array(P[0] * P[1] * P[2]);
  for (let z = 0; z < P[2]; z++) for (let x = 0; x < P[0]; x++) { const X = O.x + (x + .5) * PH, Z = O.z + (z + .5) * PH; if (rooms.some(r => X > r[0] - .1 && X < r[1] + .1 && Z > r[2] - .1 && Z < r[3] + .1)) for (let y = 0; y < P[1]; y++) want[x + P[0] * (y + P[1] * z)] = 1 }
  let w = null, job = 0, base = null, was = '', busy = false, again = false;
  try { w = new Worker(URL.createObjectURL(new Blob([`const solve=${solve.toString()};onmessage=e=>{const r=solve(e.data);postMessage({...r,job:e.data.job,tag:e.data.tag,memo:e.data.memo},[r.out.buffer])}`], { type: 'text/javascript' }))); w.onmessage = e => put(e.data); w.onerror = () => { w = null; busy = false; run() } } catch { w = null }
  const kept = new Map(), put = ({ out, tag: t0, memo }) => { busy = false; if (memo) { kept.delete(memo); kept.set(memo, out); if (kept.size > 8) kept.delete(kept.keys().next().value) } const half = T.DataUtils.toHalfFloat, np = P[0] * P[1] * P[2];
    ['uLr', 'uLg', 'uLb'].forEach((k, q) => { const d = new Uint16Array(np * 4); for (let i = 0; i < np; i++) for (let j = 0; j < 4; j++) d[i * 4 + j] = half(out[i * 12 + q * 4 + j]);
      let t = U[k].value; if (t == blank) { t = new T.Data3DTexture(d, P[0], P[1], P[2]); t.format = T.RGBAFormat; t.type = T.HalfFloatType; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; U[k].value = t } else t.image.data = d; t.needsUpdate = true });
    rig.out = out; rig.memo = {}; rig.ready = true; rig.ms = Math.round(performance.now() - rig.t0); onReady(t0); if (again) { again = false; run() } };
  const run = () => { if (busy) { again = true; return } rig.t0 = performance.now(); const memo = full(), t0 = tag(); if (kept.has(memo)) return put({ out: kept.get(memo), tag: t0, memo }); busy = true; const q = key(); if (q != was) { was = q; still.forEach(r => r.updateMatrixWorld(true)); base = cells(still, wallMat, paint) } moving.updateMatrixWorld(true); const g = cells([moving], wallMat, paint, base); rig.cellMs = Math.round(performance.now() - rig.t0);
    const d = { ...g, want, lamps: lamps(), tint: rig.tint, tag: t0, memo, sun: rig.sunDir, sunE: rig.sunE, sky: rig.sky, ground: rig.ground, O, H, N, PH, P, rays: 88, job: ++job }; if (w) w.postMessage(d); else setTimeout(() => put({ ...solve(d), tag: t0, memo }), 20) };
  let timer; const rig = { ready: false, run, sunDir, tint: [1, .9, .74], get busy() { return busy }, memo: {},
    // how bright a room is on average, like a camera's light meter
    meter(i) { if (rig.memo[i] == null) { const r = rooms[i]; let a = 0, c = 0; for (let z = 0; z < P[2]; z++) for (let x = 0; x < P[0]; x++) { const X = O.x + (x + .5) * PH, Z = O.z + (z + .5) * PH; if (X < r[0] || X > r[1] || Z < r[2] || Z > r[3]) continue; for (let y = 2; y < 10; y++) { const o = 12 * (x + P[0] * (y + P[1] * z)); a += Math.log(.02 + .3 * rig.out[o] + .6 * rig.out[o + 4] + .1 * rig.out[o + 8]); c++ } } rig.memo[i] = c ? Math.exp(a / c) : 1 } return rig.memo[i] }, sunE: [11, 10, 8.4], sky: [1.1, 1.13, 1.17], ground: [.46, .46, .44], later(ms = 350) { clearTimeout(timer); timer = setTimeout(run, ms) } };
  return rig;
}

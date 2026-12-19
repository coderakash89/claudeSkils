// Polished floors: the room is drawn once more from below the floor and shown in the stone, as in a real glossy floor.
import * as T from 'three';
const MU = { uMir: { value: 0 }, uMirT: { value: null }, uMirM: { value: new T.Matrix4() } }, Y = .01;
export function glossy(m) {
  m.onBeforeCompile = function (s) {
    T.MeshStandardMaterial.prototype.onBeforeCompile.call(this, s); Object.assign(s.uniforms, MU);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vMir;uniform mat4 uMirM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMir=uMirM*modelMatrix*vec4(position,1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vMir;uniform float uMir;uniform sampler2D uMirT;').replace('#include <lights_fragment_end>', `if(uMir>0.){vec2 q=vMir.xy/vMir.w;float d=.0016,l=roughnessFactor*9.;vec3 r=(textureLod(uMirT,q,l).rgb*2.+textureLod(uMirT,q+vec2(d,d),l).rgb+textureLod(uMirT,q-vec2(d,d),l).rgb+textureLod(uMirT,q+vec2(-d,d),l).rgb+textureLod(uMirT,q+vec2(d,-d),l).rgb)/6.;radiance=r*uMir;}\n#include <lights_fragment_end>`);
  }; return m;
}
const vc = new T.PerspectiveCamera(), eye = new T.Vector3(), to = new T.Vector3(), up = new T.Vector3(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), cut = new T.Plane(), q4 = new T.Vector4(), cp = new T.Vector4();
// draws the room as seen from behind the plane axis = at. Anything behind the plane is cut away.
function behind(gl, scene, cam, axis, at, side, rt, hide, M) {
  const f = p => { p[axis] = 2 * at - p[axis]; return p };
  f(eye.setFromMatrixPosition(cam.matrixWorld)); f(to.set(0, 0, -1).applyMatrix4(cam.matrixWorld)); up.set(0, 1, 0).transformDirection(cam.matrixWorld); up[axis] *= -1;
  vc.position.copy(eye); vc.up.copy(up); vc.lookAt(to); vc.projectionMatrix.copy(cam.projectionMatrix); vc.near = cam.near; vc.far = cam.far; vc.updateMatrixWorld();
  M.copy(bias).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
  if (axis != 'y') { const n = new T.Vector3(); n[axis] = side; const o = new T.Vector3(); o[axis] = at; cut.setFromNormalAndCoplanarPoint(n, o).applyMatrix4(vc.matrixWorldInverse); cp.set(cut.normal.x, cut.normal.y, cut.normal.z, cut.constant); const e = vc.projectionMatrix.elements; q4.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q4)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w }
  vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
  const was = hide.filter(o => o.visible), t = gl.getRenderTarget(); was.forEach(o => o.visible = false);
  gl.setRenderTarget(rt); gl.clear(); gl.render(scene, vc); gl.setRenderTarget(t); was.forEach(o => o.visible = true);
}
const size = new T.Vector2(), target = (rt, w, h, mip) => { if (!rt) return new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: mip ? 0 : 4, generateMipmaps: mip, minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter }); if (rt.width != w || rt.height != h) rt.setSize(w, h); return rt };
let rt = null;
export function mirror(gl, scene, cam, hide, on, small) {
  MU.uMir.value = 0; if (!on) return;
  gl.getDrawingBufferSize(size).multiplyScalar(small ? .3 : .5).ceil(); rt = target(rt, size.x, size.y, true); MU.uMirT.value = rt.texture;
  behind(gl, scene, cam, 'y', Y, 1, rt, hide, MU.uMirM.value); MU.uMir.value = 1.5;
}
// wall mirrors: [axis, place on it, which way it faces, from, to along the wall, y from, y to]
const gm = new T.ShaderMaterial({ uniforms: { t: { value: null }, M: { value: new T.Matrix4() } }, vertexShader: 'varying vec4 q;uniform mat4 M;void main(){vec4 w=modelMatrix*vec4(position,1.);q=M*w;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec4 q;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2DProj(t,q).rgb*vec3(.9,.93,.92),1.);}' });
let gt = null; const fr = new T.Frustum(), pv = new T.Matrix4(), bb = new T.Box3();
export function glasses(scene, L) { const G = L.map(([axis, x, s, a, b, y0, y1]) => { const g = new T.PlaneGeometry(b - a, y1 - y0), m = (a + b) / 2, h = (y0 + y1) / 2, c = axis == 'x' ? [x, h, m] : [m, h, x]; if (axis == 'x') g.rotateY(s * Math.PI / 2); else if (s < 0) g.rotateY(Math.PI); g.translate(...c); const o = new T.Mesh(g, gm); o.visible = false; o.userData = { axis, x, s, mid: new T.Vector3(...c), room: null }; scene.add(o); return o });
  // the nearest mirror in view, in the room you are in
  return (gl, scene, cam, on, small, same) => { G.forEach(o => o.visible = false); if (!on) return; eye.setFromMatrixPosition(cam.matrixWorld); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pv); const at = eye.clone(), c = G.filter(o => (at[o.userData.axis] - o.userData.x) * o.userData.s > .02 && same(o.userData.mid) && fr.intersectsBox(bb.setFromObject(o))).sort((a, b) => a.userData.mid.distanceTo(at) - b.userData.mid.distanceTo(at))[0]; if (!c) return;
    gl.getDrawingBufferSize(size).multiplyScalar(small ? .4 : .8).ceil(); gt = target(gt, size.x, size.y, false); gm.uniforms.t.value = gt.texture; behind(gl, scene, cam, c.userData.axis, c.userData.x, c.userData.s, gt, G, gm.uniforms.M.value); c.visible = true } }

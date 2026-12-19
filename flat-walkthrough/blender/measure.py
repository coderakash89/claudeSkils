"""A builder's own 3D file -> a measured plan, so that a flat file can be written from it.

blender -b --factory-startup -P measure.py -- <model.blend|glb|gltf|fbx|obj|stl|usd> <out folder> [--floor 0] [--scale 1] [--heights 0.4,1.2,2.25] [--box u0,u1,v0,v1]
Cuts the model at three heights above the floor: low (window sills still closed), middle (doors and windows open), high (above most doors). Writes slices.svg and walls.json.
"""
import bpy, json, math, os, sys
import numpy as np
A = sys.argv[sys.argv.index("--") + 1:]; opt = lambda k, d=None: A[A.index("--" + k) + 1] if "--" + k in A else d; f, out = os.path.abspath(A[0]), os.path.abspath(A[1]); os.makedirs(out, exist_ok=True); x = os.path.splitext(f)[1].lower()
if x == ".blend": bpy.ops.wm.open_mainfile(filepath=f)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    {".glb": bpy.ops.import_scene.gltf, ".gltf": bpy.ops.import_scene.gltf, ".fbx": bpy.ops.import_scene.fbx, ".obj": bpy.ops.wm.obj_import, ".stl": bpy.ops.wm.stl_import, ".usd": bpy.ops.wm.usd_import, ".usdz": bpy.ops.wm.usd_import, ".usdc": bpy.ops.wm.usd_import}[x](filepath=f)
D = bpy.context.evaluated_depsgraph_get(); S = float(opt("scale", 1)) * (bpy.context.scene.unit_settings.scale_length or 1 if x == ".blend" else 1); tris, src = [], []
for i in D.object_instances:
    o = i.object
    if o.type != "MESH" or o.hide_render: continue
    me = o.to_mesh(); me.calc_loop_triangles()
    if not me.loop_triangles: o.to_mesh_clear(); continue
    V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", V); M = np.array(i.matrix_world); V = (V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]) * S; T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("vertices", T); t = V[T.reshape(-1, 3)]; tris.append(t); src += [o.name] * len(t); o.to_mesh_clear()
P = np.concatenate(tris); src = np.array(src); bx = [float(q) for q in opt("box").split(",")] if opt("box") else None
if bx: k = (P[:, :, 0].max(1) > bx[0]) & (P[:, :, 0].min(1) < bx[1]) & (P[:, :, 1].max(1) > bx[2]) & (P[:, :, 1].min(1) < bx[3]); P, src = P[k], src[k]
lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0); print("SIZE", [round(float(v), 3) for v in hi - lo], "m, from", [round(float(v), 3) for v in lo], "to", [round(float(v), 3) for v in hi])
if not 2 < hi[2] - lo[2] < 400: print("CHECK the units: the height is", round(float(hi[2] - lo[2]), 3), "m. Use --scale (millimetres 0.001, feet 0.3048, inches 0.0254).")
fl = float(opt("floor", 0)); R = {}; COL = {0: "#c08a2b", 1: "#1b2a6b", 2: "#2f9e6e"}; svg = []; u0, v1 = float(lo[0]) - .5, float(hi[1]) + .5; k_ = 100; X = lambda u: (u - u0) * k_; Y = lambda v: (v1 - v) * k_; W, Hh = (float(hi[0]) + .5 - u0) * k_, (v1 - float(lo[1]) + .5) * k_
for g in range(math.ceil(u0), math.ceil(float(hi[0]) + .5)): svg.append(f'<path d="M{X(g):.0f} 0V{Hh:.0f}" stroke="#dddddd"/><text x="{X(g) + 2:.0f}" y="14" font-size="14" fill="#777">{g}</text>')
for g in range(math.ceil(float(lo[1]) - .5), math.ceil(v1)): svg.append(f'<path d="M0 {Y(g):.0f}H{W:.0f}" stroke="#dddddd"/><text x="2" y="{Y(g) - 3:.0f}" font-size="14" fill="#777">{g}</text>')
for n, h in enumerate(float(q) for q in opt("heights", "0.4,1.2,2.25").split(",")):
    z = fl + h + 1e-4; d = P[:, :, 2] - z; k = (d.min(1) < 0) & (d.max(1) > 0); Q, d, s = P[k], d[k], src[k]; L = []
    for t, e, nm in zip(Q, d, s):
        p = [t[a] + (t[b] - t[a]) * e[a] / (e[a] - e[b]) for a, b in ((0, 1), (1, 2), (2, 0)) if (e[a] < 0) != (e[b] < 0)]
        if len(p) == 2: L.append((*map(float, p[0][:2]), *map(float, p[1][:2]), nm))
    svg.append(f'<path d="{"".join(f"M{X(a):.1f} {Y(b):.1f}L{X(c):.1f} {Y(e):.1f}" for a, b, c, e, _ in L)}" stroke="{COL.get(n, "#999")}" stroke-width="{[5, 2.5, 1.2][min(n, 2)]}" fill="none" opacity=".85"/>')
    G = {}  # straight wall faces: where they are and from where to where they run
    for a, b, c, e, nm in L:
        if abs(a - c) < .004 and abs(b - e) > .004: G.setdefault(("u", round(a, 2)), []).append(sorted((b, e)))
        elif abs(b - e) < .004 and abs(a - c) > .004: G.setdefault(("v", round(b, 2)), []).append(sorted((a, c)))
    F = []
    for (ax, at), I in sorted(G.items()):
        I.sort(); m = [I[0][:]]
        for q in I[1:]:
            if q[0] <= m[-1][1] + .006: m[-1][1] = max(m[-1][1], q[1])
            else: m.append(q[:])
        F += [dict(**{ax: at}, run=[round(q[0], 3), round(q[1], 3)]) for q in m if q[1] - q[0] > .25]
    R[f"{h} m"] = F; print("CUT", h, "m:", len(L), "lines,", len(F), "straight faces longer than 25 cm")
json.dump(R, open(os.path.join(out, "walls.json"), "w"), indent=0); open(os.path.join(out, "slices.svg"), "w", encoding="utf8").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {Hh:.0f}" width="{W:.0f}" height="{Hh:.0f}" font-family="Segoe UI,Arial"><rect width="100%" height="100%" fill="#fff"/>{"".join(svg)}<text x="30" y="{Hh - 12:.0f}" font-size="18">Gold: low cut. Blue: middle cut. Green: high cut. Grid 1 m.</text></svg>')
names = {}
for q in src: names[q] = names.get(q, 0) + 1
print("OBJECTS", len(names), sorted(names, key=lambda q: -names[q])[:40]); print("DONE", out)

"""Furniture made or bought in Blender -> pieces.json for the web page (build.mjs --pieces pieces.json).

blender -b furniture.blend -P pieces.py -- <pieces.json> [--collections "Sofa,Lamp"]
Each collection becomes one piece. Without --collections every collection with meshes is taken. Model it in metres, standing on z = 0, with its front towards -Y (Blender's Front view).
Only plain colours, roughness, metal and transparency go over; pictures on the surface become their average colour. Keep a piece below about 20,000 triangles.
"""
import base64, bpy, json, os, re, sys
import numpy as np
A = sys.argv[sys.argv.index("--") + 1:]; want = [q.strip() for q in A[A.index("--collections") + 1].split(",")] if "--collections" in A else None; D = bpy.context.evaluated_depsgraph_get(); out = []


def colour(m):
    b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if m and m.node_tree else None
    if not b: return dict(color=[round(v, 4) for v in (m.diffuse_color if m else (.6, .6, .6))[:3]], rough=.6, metal=0, alpha=1)
    s = b.inputs["Base Color"]; c = list(s.default_value[:3])
    if s.is_linked:
        n = s.links[0].from_node; i = getattr(n, "image", None)
        if i and i.size[0]: a = np.empty(len(i.pixels), np.float32); i.pixels.foreach_get(a); c = a.reshape(-1, i.channels)[::37, :3].mean(0); c = [float(((v + .055) / 1.055) ** 2.4 if v > .04 else v / 12.92) for v in c] if i.colorspace_settings.name == "sRGB" else [float(v) for v in c]
    g = b.inputs["Transmission Weight"].default_value; return dict(color=[round(float(v), 4) for v in c], rough=round(b.inputs["Roughness"].default_value, 3), metal=round(b.inputs["Metallic"].default_value, 3), alpha=round(min(b.inputs["Alpha"].default_value, 1 - .8 * g), 3))


for c in bpy.data.collections:
    if want and c.name not in want: continue
    B = {}
    for o in c.all_objects:
        if o.hide_render or o.type not in ("MESH", "CURVE", "SURFACE", "FONT", "META"): continue
        e = o.evaluated_get(D); me = e.to_mesh(); me.calc_loop_triangles()
        if not me.loop_triangles: continue
        V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", V); M = np.array(o.matrix_world); V = V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("vertices", T); T = T.reshape(-1, 3); K = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get("material_index", K)
        if np.linalg.det(M[:3, :3]) < 0: T = T[:, ::-1]
        for k in set(K.tolist()):
            m = o.material_slots[k].material if k < len(o.material_slots) else None; t = T[K == k]; u, inv = np.unique(t, return_inverse=True); q = B.setdefault(m.name if m else "plain", [colour(m), [], [], 0]); q[1].append(V[u]); q[2].append(inv.reshape(-1) + q[3]); q[3] += len(u)
        e.to_mesh_clear()
    if not B: continue
    P = np.concatenate([p for q in B.values() for p in q[1]]); lo, hi = P.min(0), P.max(0); mid = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2] if lo[2] < .3 else 0)
    if max(hi - lo) > 12: print("SKIPPED", c.name, "is", [round(float(v), 2) for v in hi - lo], "m big. Is it modelled in metres?"); continue
    parts = []
    for n, (m, p, i, cnt) in B.items(): p = np.concatenate(p) - mid; p = np.stack([-p[:, 0], p[:, 2], p[:, 1]], 1); wide = cnt > 65535; parts.append(dict(p=base64.b64encode(np.round(p * 1000).astype("<i2").tobytes()).decode(), i=base64.b64encode(np.concatenate(i).astype("<u4" if wide else "<u2").tobytes()).decode(), w=wide, m=dict(name=re.sub(r"[^A-Za-z0-9]+", "_", n), **m)))
    tri = sum(len(i) for q in B.values() for i in q[2]) // 3; out.append(dict(id="own_" + re.sub(r"[^a-z0-9]+", "_", c.name.lower()).strip("_"), name=c.name, parts=parts)); print("PIECE", c.name, [round(float(v), 2) for v in hi - lo], "m,", tri, "triangles", "(heavy)" if tri > 20000 else "")
json.dump(dict(pieces=out), open(os.path.abspath(A[0]), "w")); print("DONE", len(out), "pieces")

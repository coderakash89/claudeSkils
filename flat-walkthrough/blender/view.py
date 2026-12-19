"""The area around a flat as simple blocks, from OpenStreetMap data (c) OpenStreetMap contributors, ODbL.

blender -b --factory-startup -P view.py -- <flat.json> <osm_map.json> <out folder> [--width 4096] [--samples 64] [--hour 10]
Writes view.blend (to put behind the photoreal flat) and view.jpg (the 360 degree picture for the web page).
The flat file needs lat, lon, facing, and floor or height_above_ground (metres from the road to the flat's floor).
Flat frame: +X to the right on the plan, +Y out of the front, floor of the flat at z = 0.
"""
import json
import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

ARGS = sys.argv[sys.argv.index("--") + 1:]
opt = lambda k, d=None: ARGS[ARGS.index("--" + k) + 1] if "--" + k in ARGS else d
FL = json.load(open(ARGS[0], encoding="utf-8-sig"))
MAP, OUT = ARGS[1], os.path.abspath(ARGS[2])
os.makedirs(OUT, exist_ok=True)
LAT, LON, FACING = FL["lat"], FL["lon"], math.radians(FL["facing"])
GROUND = -float(FL.get("height_above_ground") or (int(FL.get("floor") or 3) * 3.05 + 0.6))
FLOORS = {int(k): v for k, v in (FL.get("neighbour_floors") or {}).items()}   # map id of a building: its number of floors
EX = [min(q[0] for q in FL["outline"]), max(q[1] for q in FL["outline"]), min(q[2] for q in FL["outline"]), max(q[3] for q in FL["outline"])]
CEN = Vector(((EX[0] + EX[1]) / 2, (EX[2] + EX[3]) / 2))
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(201)

N_AX = Vector((math.sin(FACING), math.cos(FACING)))      # out of the front (east, north)
S_AX = Vector((math.cos(FACING), -math.sin(FACING)))     # to the right on the plan


def to_flat(e, n):
    p = Vector((e, n))
    return CEN + Vector((p.dot(S_AX), p.dot(N_AX)))


# ---------------------------------------------------------------- cleanup
old = bpy.data.collections.get("Surroundings")
if old:
    bpy.data.batch_remove(list(old.all_objects))
    for c in list(old.children_recursive) + [old]:
        bpy.data.collections.remove(c)
for m in [m for m in bpy.data.meshes if m.name.startswith("SUR_")]:
    bpy.data.meshes.remove(m)
for m in [m for m in bpy.data.materials if m.name.startswith("SUR_")]:
    bpy.data.materials.remove(m)
col = bpy.data.collections.new("Surroundings")
bpy.context.scene.collection.children.link(col)


# ---------------------------------------------------------------- materials
def new_mat(name, rough=0.85):
    m = bpy.data.materials.new("SUR_" + name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs["Roughness"].default_value = rough
    return m, nt, b


def add_haze(nt, shader_socket):
    """Fade far surfaces towards the sky colour so the distance looks natural."""
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    cam = nt.nodes.new("ShaderNodeCameraData")
    d = nt.nodes.new("ShaderNodeMath"); d.operation = 'DIVIDE'; d.inputs[1].default_value = -6000.0
    ex = nt.nodes.new("ShaderNodeMath"); ex.operation = 'EXPONENT'
    inv = nt.nodes.new("ShaderNodeMath"); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (0.60, 0.70, 0.84, 1); em.inputs["Strength"].default_value = 1.1
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(cam.outputs["View Distance"], d.inputs[0]); nt.links.new(d.outputs[0], ex.inputs[0])
    nt.links.new(ex.outputs[0], inv.inputs[1]); nt.links.new(inv.outputs[0], mix.inputs[0])
    nt.links.new(shader_socket, mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])


def noise_mat(name, c1, c2, scale, rough=0.9, c3=None):
    m, nt, b = new_mat(name, rough)
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    no = nt.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = scale; no.inputs["Detail"].default_value = 8
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position = 0.38; r.color_ramp.elements[0].color = (*c1, 1)
    r.color_ramp.elements[1].position = 0.62; r.color_ramp.elements[1].color = (*c2, 1)
    if c3:
        e = r.color_ramp.elements.new(0.5); e.color = (*c3, 1)
    nt.links.new(geo.outputs["Position"], no.inputs["Vector"]); nt.links.new(no.outputs[0], r.inputs[0])
    nt.links.new(r.outputs[0], b.inputs["Base Color"])
    add_haze(nt, b.outputs[0])
    return m


M_EARTH = noise_mat("Earth", (0.125, 0.085, 0.048), (0.042, 0.062, 0.018), 0.035, c3=(0.088, 0.072, 0.034))
M_GREEN = noise_mat("Green", (0.025, 0.05, 0.011), (0.05, 0.078, 0.02), 0.08)
M_ROAD = noise_mat("Asphalt", (0.045, 0.045, 0.047), (0.07, 0.069, 0.068), 0.3)
M_PAVE = noise_mat("Paving", (0.17, 0.155, 0.135), (0.22, 0.20, 0.18), 0.5)
M_WHITE = noise_mat("RoadPaint", (0.6, 0.6, 0.57), (0.75, 0.75, 0.72), 2.0)
M_LEAF = noise_mat("Leaf", (0.016, 0.040, 0.007), (0.048, 0.080, 0.016), 0.25, 0.6)
M_BARK = noise_mat("Bark", (0.07, 0.045, 0.03), (0.12, 0.085, 0.055), 3.0)
M_SLAT = noise_mat("Podium", (0.12, 0.05, 0.03), (0.16, 0.07, 0.04), 1.0, 0.5)
M_TOWER = noise_mat("TowerWhite", (0.62, 0.61, 0.59), (0.70, 0.69, 0.67), 0.5, 0.6)
for c_, rgb in {"CarWhite": (0.7, 0.7, 0.7), "CarGrey": (0.12, 0.13, 0.14), "CarRed": (0.3, 0.02, 0.02)}.items():
    m, nt, b = new_mat(c_, 0.25)
    b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Coat Weight"].default_value = 0.6
    add_haze(nt, b.outputs[0])


def facade_mat():
    """Painted walls with a window grid worked out from position and facing; wall colour comes from the 'tint' attribute."""
    m, nt, b = new_mat("Facade", 0.8)
    N, L = nt.nodes, nt.links

    def math_(op, a, c=None):
        n = N.new("ShaderNodeMath"); n.operation = op
        for i, v in enumerate((a, c)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    geo = N.new("ShaderNodeNewGeometry")
    up = N.new("ShaderNodeVectorMath"); up.operation = 'CROSS_PRODUCT'; up.inputs[1].default_value = (0, 0, 1)
    L.new(geo.outputs["True Normal"], up.inputs[0])
    dot = N.new("ShaderNodeVectorMath"); dot.operation = 'DOT_PRODUCT'
    L.new(geo.outputs["Position"], dot.inputs[0]); L.new(up.outputs[0], dot.inputs[1])
    sp = N.new("ShaderNodeSeparateXYZ"); L.new(geo.outputs["Position"], sp.inputs[0])
    sn = N.new("ShaderNodeSeparateXYZ"); L.new(geo.outputs["True Normal"], sn.inputs[0])
    u = math_('DIVIDE', math_('ADD', dot.outputs["Value"], 5000.0), 3.4)
    v = math_('DIVIDE', math_('SUBTRACT', sp.outputs[2], GROUND), 3.05)
    fu, fv = math_('FRACT', u), math_('FRACT', v)
    win = math_('MULTIPLY', math_('MULTIPLY', math_('GREATER_THAN', fu, 0.24), math_('LESS_THAN', fu, 0.74)),
                math_('MULTIPLY', math_('GREATER_THAN', fv, 0.33), math_('LESS_THAN', fv, 0.80)))
    side = math_('LESS_THAN', math_('ABSOLUTE', sn.outputs[2]), 0.5)
    win = math_('MULTIPLY', win, side)
    band = math_('MULTIPLY', math_('LESS_THAN', fv, 0.07), side)
    wn = N.new("ShaderNodeTexWhiteNoise"); wn.noise_dimensions = '2D'
    cb = N.new("ShaderNodeCombineXYZ"); L.new(math_('FLOOR', u), cb.inputs[0]); L.new(math_('FLOOR', v), cb.inputs[1])
    L.new(cb.outputs[0], wn.inputs["Vector"])
    gl = N.new("ShaderNodeMix"); gl.data_type = 'RGBA'
    gl.inputs[6].default_value = (0.02, 0.028, 0.035, 1); gl.inputs[7].default_value = (0.16, 0.17, 0.17, 1)
    L.new(math_('POWER', wn.outputs["Value"], 3.0), gl.inputs[0])
    at = N.new("ShaderNodeAttribute"); at.attribute_name = "tint"
    dk = N.new("ShaderNodeMix"); dk.data_type = 'RGBA'; dk.blend_type = 'MULTIPLY'
    L.new(math_('MULTIPLY', band, 0.45), dk.inputs[0]); L.new(at.outputs["Color"], dk.inputs[6])
    dk.inputs[7].default_value = (0.35, 0.33, 0.31, 1)
    mx = N.new("ShaderNodeMix"); mx.data_type = 'RGBA'
    L.new(win, mx.inputs[0]); L.new(dk.outputs[2], mx.inputs[6]); L.new(gl.outputs[2], mx.inputs[7])
    L.new(mx.outputs[2], b.inputs["Base Color"])
    L.new(math_('SUBTRACT', 0.85, math_('MULTIPLY', win, 0.72)), b.inputs["Roughness"])
    add_haze(nt, b.outputs[0])
    return m


M_FACADE = facade_mat()


def add_mesh(name, verts, faces, mats, tints=None, mat_idx=None, smooth=False):
    me = bpy.data.meshes.new("SUR_" + name)
    me.from_pydata(verts, [], faces)
    for m in mats: me.materials.append(m)
    if mat_idx: me.polygons.foreach_set("material_index", mat_idx)
    if tints:
        a = me.color_attributes.new("tint", 'FLOAT_COLOR', 'CORNER')
        flat = []
        for p in me.polygons: flat += [*tints[p.index], 1.0] * p.loop_total
        a.data.foreach_set("color", flat)
    if smooth: me.shade_smooth()
    me.update()
    o = bpy.data.objects.new("SUR_" + name, me); col.objects.link(o)
    return o


# ---------------------------------------------------------------- OSM data
els = json.load(open(MAP, encoding="utf8"))["elements"]
KX, KY = 111320 * math.cos(math.radians(LAT)), 110660
nodes = {e["id"]: to_flat((e["lon"] - LON) * KX, (e["lat"] - LAT) * KY) for e in els if e["type"] == "node"}
ways = [(dict(e.get("tags", {}), _id=e["id"]), [nodes[n] for n in e["nodes"] if n in nodes]) for e in els if e["type"] == "way"]


def area(P): return sum(P[i].x * P[i - 1].y - P[i - 1].x * P[i].y for i in range(len(P))) / 2


def inside(p, P):
    r = False
    for i in range(len(P)):
        a, b = P[i], P[i - 1]
        if (a.y > p.y) != (b.y > p.y) and p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x: r = not r
    return r


OWN = next((P for t, P in ways if "building" in t and len(P) > 3 and inside(CEN, P)), None)      # the building the flat is in, if the map has it


def in_plot(p, pad=0.0):  # the flat's own building is left out
    return EX[0] - 5 - pad < p.x < EX[1] + 5 + pad and EX[2] - 5 - pad < p.y < EX[3] + 5 + pad or (OWN is not None and inside(p, OWN))


PALETTE = [(0.62, 0.56, 0.46), (0.68, 0.65, 0.60), (0.55, 0.42, 0.31), (0.50, 0.49, 0.47), (0.64, 0.50, 0.38),
           (0.70, 0.68, 0.64), (0.44, 0.36, 0.30), (0.58, 0.60, 0.60)]
V, F, T = [], [], []
footprints, n_est, n_tag, n_skip = [], 0, 0, 0


def extrude(P, z0, z1, tint):
    if area(P) < 0: P = P[::-1]
    P = P[::-1] if area(P) < 0 else P
    b = len(V); n = len(P)
    V.extend((p.x, p.y, z0) for p in P); V.extend((p.x, p.y, z1) for p in P)
    ccw = sum(P[i].x * P[(i + 1) % n].y - P[(i + 1) % n].x * P[i].y for i in range(n)) > 0
    for i in range(n):
        j = (i + 1) % n
        q = (b + i, b + j, b + n + j, b + n + i)
        F.append(q if ccw else q[::-1]); T.append(tint)
    for t in tessellate_polygon([[Vector((p.x, p.y, 0)) for p in P]]):
        a, c, d = (P[k] for k in t)
        up = (c - a).x * (d - a).y - (c - a).y * (d - a).x > 0
        t = t if up else t[::-1]
        F.append(tuple(b + n + k for k in t)); T.append(tuple(x * 0.75 for x in tint))


for t, P in ways:
    if "building" not in t or len(P) < 4: continue
    if (P[0] - P[-1]).length < 0.01: P = P[:-1]
    if len(P) < 3: continue
    c = sum(P, Vector((0, 0))) / len(P)
    if in_plot(c) or any(in_plot(p) for p in P):
        n_skip += 1; continue
    A = abs(area(P))
    if A < 8: continue
    try:
        h = float(str(t.get("height", "")).replace("m", "")) if t.get("height") else float(t["building:levels"]) * 3.05; n_tag += 1
    except (KeyError, ValueError):
        n_est += 1
        kind = t["building"]
        if kind in ("shed", "hut", "garage", "roof"): lv = 1
        elif kind == "apartments" or A > 420: lv = random.choice((7, 7, 8, 10, 11))
        elif A > 220: lv = random.choice((3, 4, 4, 5))
        elif A > 70: lv = random.choice((1, 2, 2, 3))
        else: lv = 1
        h = lv * 3.05
    k_ = random.uniform(0.48, 0.60)
    if t["_id"] in FLOORS: h = FLOORS[t["_id"]] * 3.05
    tint = tuple(x * k_ for x in random.choice(PALETTE))
    extrude(P, GROUND - 0.5, GROUND + h + 0.9, tint)
    if h > 9 and A > 150:  # stair head / tank room on the roof
        s = 0.16
        extrude([c + (p - c) * s for p in P], GROUND + h, GROUND + h + 4.0, tint)
    if h > 14 and (c - Vector((10, 0))).length < 260:  # projecting balconies on the nearby towers
        for a, b in zip(P, P[1:] + P[:1]):
            L = (b - a).length
            if L < 7: continue
            d = (b - a) / L; o_ = Vector((d.y, -d.x))
            if inside((a + b) / 2 + o_ * 0.3, P): o_ = -o_
            nb = max(1, int(L // 9)); bw = min(4.2, L * 0.45)
            for q in range(nb):
                m0 = a + d * L * (q + 0.5) / nb
                for fl in range(1, int(h / 3.05)):
                    z = GROUND + fl * 3.05
                    A_, B_ = m0 - d * bw / 2, m0 + d * bw / 2
                    extrude([A_, B_, B_ + o_ * 1.4, A_ + o_ * 1.4], z - 0.15, z, (0.30, 0.29, 0.27))
                    extrude([A_ + o_ * 1.3, B_ + o_ * 1.3, B_ + o_ * 1.4, A_ + o_ * 1.4], z, z + 0.95, tuple(x * 1.15 for x in tint))
    footprints.append((P, c, max((p - c).length for p in P)))
add_mesh("Buildings", V, F, [M_FACADE], T)

# ---------------------------------------------------------------- ground and green areas
R = 7000
add_mesh("Ground", [(-R, -R, GROUND), (R, -R, GROUND), (R, R, GROUND), (-R, R, GROUND)], [(0, 1, 2, 3)], [M_EARTH])
greens = []
gv, gf = [], []
for t, P in ways:
    if not (t.get("leisure") in ("park", "garden", "pitch") or t.get("natural") in ("wood", "scrub", "grassland")
            or t.get("landuse") in ("grass", "forest", "farmland", "orchard", "meadow", "recreation_ground")): continue
    if len(P) < 4 or (P[0] - P[-1]).length > 0.01: continue
    P = P[:-1]; b = len(gv)
    gv.extend((p.x, p.y, GROUND + 0.04) for p in P)
    for tri in tessellate_polygon([[Vector((p.x, p.y, 0)) for p in P]]): gf.append(tuple(b + k for k in tri))
    greens.append(P)
if gf: add_mesh("GreenAreas", gv, gf, [M_GREEN])

# ---------------------------------------------------------------- roads
WIDTH = {"primary": 11, "secondary": 10, "tertiary": 9, "residential": 6, "unclassified": 6, "living_street": 5, "service": 4,
         "footway": 1.8, "path": 1.5, "track": 3}
rv, rf, ri = [], [], []
road_segs, main_road = [], []


def ribbon(P, w, z, mat, off=0.0):
    ribbon.n = getattr(ribbon, "n", 0) + 1; z += (ribbon.n % 60) * 0.0012      # crossing roads must not share one height
    b = len(rv); n = len(P)
    for i, p in enumerate(P):
        d = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)])
        d = d.normalized() if d.length > 1e-6 else Vector((1, 0))
        s = Vector((-d.y, d.x))
        for k in (-w / 2, w / 2):
            q = p + s * (k + off); rv.append((q.x, q.y, z))
    for i in range(n - 1):
        f = (b + 2 * i, b + 2 * i + 1, b + 2 * i + 3, b + 2 * i + 2)
        a, c, d = (Vector(rv[k]) for k in f[:3])
        rf.append(f if (c - a).cross(d - a).z > 0 else f[::-1]); ri.append(mat)


def dashes(P, z):
    for a, b in zip(P, P[1:]):
        L = (b - a).length
        if L < 1: continue
        d = (b - a) / L; s = 0.0
        while s + 3 < L:
            ribbon([a + d * s, a + d * (s + 3)], 0.14, z, 2); s += 7.5


BIG = ("primary", "secondary", "tertiary", "residential", "unclassified", "trunk")
near = sorted(((min((p - CEN).length for p in P), BIG.index(t["highway"]), t.get("name") or t["_id"]) for t, P in ways if t.get("highway") in BIG and P), key=lambda q: q[:2])
MAIN = near[0][2] if near else None      # the nearest real road gets lane marks, trees and cars
for t, P in ways:
    k = t.get("highway")
    if not k or len(P) < 2: continue
    k = k.replace("_link", "")
    main = k in BIG and (t.get("name") or t["_id"]) == MAIN
    w = 9.0 if main else WIDTH.get(k, 4)
    if not main and any(in_plot(p) for p in P): continue
    ribbon(P, w + (3.6 if main else 1.2 if w >= 5 else 0), GROUND + 0.06, 1)
    ribbon(P, w, GROUND + (0.12 if main else 0.10), 0)
    if main:
        dashes(P, GROUND + 0.14)
        for s in (-w / 2 + 0.3, w / 2 - 0.3): ribbon(P, 0.12, GROUND + 0.14, 2, s)
        main_road += list(zip(P, P[1:]))
    road_segs += [(a, b, w) for a, b in zip(P, P[1:])]
add_mesh("Roads", rv, rf, [M_ROAD, M_PAVE, M_WHITE], mat_idx=ri)


# ---------------------------------------------------------------- trees (four shared meshes, instanced)
def make_tree(i, h, r):
    rnd = random.Random(i); v, f, mi = [], [], []
    for k in range(7):
        a = k / 7 * math.tau; v.append((0.16 * math.cos(a), 0.16 * math.sin(a), 0)); v.append((0.09 * math.cos(a), 0.09 * math.sin(a), h * 0.6))
    for k in range(7):
        j = (k + 1) % 7; f.append((2 * k, 2 * j, 2 * j + 1, 2 * k + 1)); mi.append(1)
    blobs = [(Vector((rnd.uniform(-.55, .55) * r, rnd.uniform(-.55, .55) * r, h * rnd.uniform(0.5, 0.86))), r * rnd.uniform(0.38, 0.6)) for _ in range(11)]
    for c, br in blobs:
        for _ in range(420):
            d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1) * 0.8)).normalized()
            p = c + d * br * rnd.uniform(0.72, 1.05)
            a = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 0.6))).normalized() * rnd.uniform(0.14, 0.26)
            b_ = d.cross(a); b_ = (b_.normalized() if b_.length > 1e-4 else Vector((1, 0, 0))) * rnd.uniform(0.09, 0.17)
            n = len(v); v += [tuple(p - a), tuple(p + b_), tuple(p + a), tuple(p - b_)]; f.append((n, n + 1, n + 2, n + 3)); mi.append(0)
    me = bpy.data.meshes.new(f"SUR_Tree{i}"); me.from_pydata(v, [], f)
    me.materials.append(M_LEAF); me.materials.append(M_BARK); me.polygons.foreach_set("material_index", mi); me.update()
    return me


trees = [make_tree(1, 7.5, 2.9), make_tree(2, 9.5, 3.6), make_tree(3, 6.0, 2.3), make_tree(4, 11.5, 4.2)]
tcol = bpy.data.collections.new("Surroundings_Trees"); col.children.link(tcol)
n_tree = 0


def seg_dist(p, a, b):
    ab = b - a; L2 = ab.length_squared
    k = 0 if L2 == 0 else max(0, min(1, (p - a).dot(ab) / L2))
    return (p - a - ab * k).length


def free(p, pad):
    if in_plot(p, pad): return False
    if any(seg_dist(p, a, b) < w / 2 + 1.0 for a, b, w in road_segs): return False
    return not any((p - c).length < r + pad and (inside(p, P) or min(seg_dist(p, P[i], P[i - 1]) for i in range(len(P))) < pad) for P, c, r in footprints)


def plant(p, big=False):
    global n_tree
    o = bpy.data.objects.new(f"SUR_T{n_tree:04d}", random.choice(trees[1:] if big else trees))
    s = random.uniform(0.75, 1.2)
    o.location = (p.x, p.y, GROUND); o.rotation_euler.z = random.uniform(0, math.tau); o.scale = (s, s, s * random.uniform(0.9, 1.15))
    tcol.objects.link(o); n_tree += 1


for a, b in main_road:  # street trees on both sides
    L = (b - a).length; d = (b - a).normalized() if L else None
    s = random.uniform(0, 6)
    while d and s < L:
        side = Vector((-d.y, d.x)) * random.choice((-1, 1)) * 7.2
        p = a + d * s + side
        if p.length < 450 and free(p, 1.5): plant(p)
        s += random.uniform(7, 12)
for _ in range(9000):  # gardens, vacant plots and the river side
    p = CEN + Vector((random.uniform(-520, 520), random.uniform(-520, 520)))
    dens = 0.85 if any(inside(p, P) for P in greens) else 0.17
    if random.random() < dens and free(p, 2.0): plant(p, big=random.random() < .3)

# ---------------------------------------------------------------- parked and moving cars
cars = []
for m_ in ("SUR_CarWhite", "SUR_CarGrey", "SUR_CarRed"):
    bm = bmesh.new()
    for sx, sy, sz, z in ((1.75, 4.2, 0.65, 0.65), (1.5, 2.1, 0.55, 1.22)):
        r_ = bmesh.ops.create_cube(bm, size=1)
        for q in r_["verts"]: q.co = Vector((q.co.x * sx, q.co.y * sy, q.co.z * sz + z))
    me = bpy.data.meshes.new("SUR_Car"); bm.to_mesh(me); bm.free(); me.materials.append(bpy.data.materials[m_]); cars.append(me)
ccol = bpy.data.collections.new("Surroundings_Cars"); col.children.link(ccol)


def car(p, ang):
    o = bpy.data.objects.new("SUR_Car", random.choice((cars[0], cars[0], cars[1], cars[2])))
    o.location = (p.x, p.y, GROUND + 0.14); o.rotation_euler.z = ang
    b = o.modifiers.new("Bevel", 'BEVEL'); b.width = 0.14; b.segments = 3
    ccol.objects.link(o)


for a, b in main_road:
    L = (b - a).length; d = (b - a).normalized() if L else None
    s = random.uniform(0, 25)
    while d and s < L:
        p = a + d * s + Vector((-d.y, d.x)) * random.choice((-2.2, 2.2))
        if p.length < 350: car(p, math.atan2(d.y, d.x) - math.pi / 2)
        s += random.uniform(14, 45)

# ---------------------------------------------------------------- low hills on the horizon
hv, hf = [], []
K = 240
for i in range(K):
    a = i / K * math.tau
    h = 45 + 38 * math.sin(a * 3 + 1) + 24 * math.sin(a * 7 + 2) + 10 * math.sin(a * 17)
    for rr, zz in ((4200, GROUND), (5200, GROUND + max(12, h))): hv.append((rr * math.cos(a), rr * math.sin(a), zz))
for i in range(K):
    j = (i + 1) % K; hf.append((2 * i, 2 * i + 1, 2 * j + 1, 2 * j))
add_mesh("Hills", hv, hf, [M_GREEN])

result = {"own_building_on_map": OWN is not None, "buildings": len(footprints), "height_from_map": n_tag, "height_estimated": n_est, "removed_on_plot": n_skip,
          "trees": n_tree, "cars": len(ccol.objects), "green_areas": len(greens), "road_segments": len(road_segs)}
print("VIEW", json.dumps(result))

# ---------------------------------------------------------------- sky, sun and the 360 degree picture
sc = bpy.context.scene
la = math.radians(LAT); hour = float(opt("hour", 10)); B = 2 * math.pi * (355 - 81) / 364
ha = math.radians(15 * (hour + (4 * (LON - 15 * (FL.get("tz") or 5.5)) + 9.87 * math.sin(2 * B) - 7.53 * math.cos(B) - 1.5 * math.sin(B)) / 60 - 12)); de = math.radians(-23.45)
el = math.asin(math.sin(la) * math.sin(de) + math.cos(la) * math.cos(de) * math.cos(ha)); az = math.atan2(-math.cos(de) * math.sin(ha), math.sin(de) * math.cos(la) - math.cos(de) * math.sin(la) * math.cos(ha)) - FACING
el = max(el, math.radians(20)); d = Vector((math.cos(el) * math.sin(az), math.cos(el) * math.cos(az), math.sin(el)))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "view.blend"), compress=True)
l = bpy.data.lights.new("Sun", "SUN"); l.energy = 4; l.angle = .01; l.color = (1, .95, .88); o = bpy.data.objects.new("Sun", l); sc.collection.objects.link(o); o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
w = bpy.data.worlds.new("Sky"); sc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); wo = nt.nodes.new("ShaderNodeOutputWorld"); bg = nt.nodes.new("ShaderNodeBackground"); g = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); rp = nt.nodes.new("ShaderNodeValToRGB")
for p, c in ((0, (.72, .80, .90, 1)), (.35, (.34, .52, .84, 1))):
    e = rp.color_ramp.elements[0] if p == 0 else rp.color_ramp.elements[1]; e.position, e.color = p, c
nt.links.new(g.outputs["Generated"], sp.inputs[0]); nt.links.new(sp.outputs[2], rp.inputs[0]); nt.links.new(rp.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], wo.inputs[0]); bg.inputs[1].default_value = 1.05
front = max(FL["outline"], key=lambda q: q[3])
cd = bpy.data.cameras.new("Pano"); co = bpy.data.objects.new("Pano", cd); sc.collection.objects.link(co); sc.camera = co; cd.type = "PANO"; cd.panorama_type = "EQUIRECTANGULAR"; cd.clip_start = .05; cd.clip_end = 9000
co.location = ((front[0] + front[1]) / 2, EX[3] + 1.2, 1.55); co.rotation_euler = (math.pi / 2, 0, 0)      # the middle of the picture looks out of the front
W = int(opt("width", 4096)); r_ = sc.render; r_.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = int(opt("samples", 64)); sc.cycles.use_denoising = True; r_.resolution_x, r_.resolution_y, r_.resolution_percentage = W, W // 2, 100
sc.view_settings.view_transform = "AgX"; sc.view_settings.exposure = 1.0; r_.image_settings.file_format = "JPEG"; r_.image_settings.quality = 88; r_.filepath = os.path.join(OUT, "view.jpg"); bpy.ops.render.render(write_still=True); print("DONE", r_.filepath)

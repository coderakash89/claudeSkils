"""flat.glb + scene.json -> a Blender file with sun, sky, lamps, window view and one camera per room.

blender -b --factory-startup -P build.py -- <folder with flat.glb> <out.blend> [--view view.blend] [--picture view.jpg] [--hour 10]
"""
import bpy, json, math, os, sys
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; opt = lambda k, d=None: A[A.index("--" + k) + 1] if "--" + k in A else d
src, out = os.path.abspath(A[0]), os.path.abspath(A[1]); J = json.load(open(os.path.join(src, "scene.json"), encoding="utf8")); H = J["ceiling"]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=os.path.join(src, "flat.glb"))


def coll(n):
    c = bpy.data.collections.get(n)
    if not c: c = bpy.data.collections.new(n); sc.collection.children.link(c)
    return c


# ---- collections: walls, fixed parts, ceiling, furniture
bpy.context.view_layer.update()
for o in [o for o in bpy.data.objects if o.type == "MESH"]:
    n = o.name; c = coll("Walls" if n.startswith("Wall") else "Furniture" if n.startswith("Item") else "Ceiling" if n.startswith("Ceiling") else "Fixed")
    m = o.matrix_world.copy(); o.parent = None; o.matrix_world = m
    for q in list(o.users_collection): q.objects.unlink(o)
    c.objects.link(o)
for o in [o for o in bpy.data.objects if o.type == "EMPTY"]: bpy.data.objects.remove(o)


# ---- join the split corners and work out the surface directions again
import bmesh
for me in {o.data for o in bpy.data.objects if o.type == "MESH"}:
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6); bm.to_mesh(me); bm.free()
    if me.has_custom_normals:
        a = me.attributes.get("custom_normal")
        if a: me.attributes.remove(a)
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38)); me.update()


# ---- materials that need more than the page can show
def bsdf(m): return next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if m.node_tree else None


def glass(m, rough, tint):  # thin glass: light and sun pass straight through
    nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new("ShaderNodeOutputMaterial"); mix = nt.nodes.new("ShaderNodeMixShader"); t = nt.nodes.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = tint
    if rough < .1: g = nt.nodes.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .01; f = nt.nodes.new("ShaderNodeLayerWeight"); f.inputs[0].default_value = .5; e = nt.nodes.new("ShaderNodeMath"); e.operation = "POWER"; e.inputs[1].default_value = 5; k = nt.nodes.new("ShaderNodeMath"); k.operation = "MULTIPLY_ADD"; k.inputs[1].default_value = .5; k.inputs[2].default_value = .03; nt.links.new(f.outputs["Facing"], e.inputs[0]); nt.links.new(e.outputs[0], k.inputs[0]); nt.links.new(k.outputs[0], mix.inputs[0]); nt.links.new(t.outputs[0], mix.inputs[1]); nt.links.new(g.outputs[0], mix.inputs[2])
    else: g = nt.nodes.new("ShaderNodeBsdfTranslucent"); g.inputs[0].default_value = (.9, .95, .95, 1); mix.inputs[0].default_value = .8; nt.links.new(t.outputs[0], mix.inputs[1]); nt.links.new(g.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], o.inputs[0])


for m in bpy.data.materials:
    if not m.node_tree: continue
    if m.name.startswith("Glass_Clear"): glass(m, 0, (.97, .99, .985, 1)); continue
    if m.name.startswith("Glass_Frosted"): glass(m, .5, (.9, .95, .95, 1)); continue
    b = bsdf(m)
    if not b: continue
    r = b.inputs["Roughness"]
    if any(k in m.name for k in ("Fabric", "Duvet", "Linen", "Wool", "Knit")): b.inputs["Sheen Weight"].default_value = .25
    if m.name.startswith("Wall_c"):  # a very fine plaster surface
        no = m.node_tree.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 260; g = m.node_tree.nodes.new("ShaderNodeTexCoord"); bu = m.node_tree.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .06; bu.inputs["Distance"].default_value = .002; L = m.node_tree.links; L.new(g.outputs["Object"], no.inputs["Vector"]); L.new(no.outputs[0], bu.inputs["Height"]); L.new(bu.outputs[0], b.inputs["Normal"])


# ---- sun and sky
def sun_dir(hour, day=355):
    if J["facing"] is None: return Vector((-.45, .62, .62)).normalized(), False
    la = math.radians(J["lat"] or 18.5); B = 2 * math.pi * (day - 81) / 364; eq = 9.87 * math.sin(2 * B) - 7.53 * math.cos(B) - 1.5 * math.sin(B); ha = math.radians(15 * (hour + (4 * ((J["lon"] or 73.8) - 15 * (J["tz"] or 5.5)) + eq) / 60 - 12)); de = math.radians(23.45 * math.sin(2 * math.pi * (284 + day) / 365))
    el = math.asin(math.sin(la) * math.sin(de) + math.cos(la) * math.cos(de) * math.cos(ha)); az = math.atan2(-math.cos(de) * math.sin(ha), math.sin(de) * math.cos(la) - math.cos(de) * math.sin(la) * math.cos(ha)); a = az - math.radians(J["facing"]); el = max(el, math.radians(12))
    return Vector((math.cos(el) * math.sin(a), math.cos(el) * math.cos(a), math.sin(el))), True


d, real = sun_dir(float(opt("hour", 10)))
l = bpy.data.lights.new("Sun", "SUN"); l.energy = 4.2; l.angle = .0093; l.color = (1, .93, .84); so = bpy.data.objects.new("Sun", l); coll("Light").objects.link(so); so.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
w = bpy.data.worlds.new("World"); sc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); N, L = nt.nodes, nt.links; wo = N.new("ShaderNodeOutputWorld"); bg = N.new("ShaderNodeBackground"); sky = N.new("ShaderNodeTexSky")
for k in ("MULTIPLE_SCATTERING", "NISHITA", "HOSEK_WILKIE"):
    try: sky.sky_type = k; break
    except TypeError: pass
if hasattr(sky, "sun_disc"): sky.sun_disc = False
sky.sun_elevation = math.asin(d.z); sky.sun_rotation = math.atan2(d.x, d.y); bg.name = "Sky"; bg.inputs[1].default_value = 2.1; hs = N.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = .55; L.new(sky.outputs[0], hs.inputs["Color"]); L.new(hs.outputs[0], bg.inputs[0]); last = bg.outputs[0]
pic = opt("picture")
if pic and not opt("view"):  # a 360 degree picture: seen through the windows, but the sky gives the light
    e = N.new("ShaderNodeTexEnvironment"); e.image = bpy.data.images.load(os.path.abspath(pic)); tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value[2] = math.pi / 2; L.new(tc.outputs["Generated"], mp.inputs[0]); L.new(mp.outputs[0], e.inputs[0])
    b2 = N.new("ShaderNodeBackground"); b2.name = "View"; b2.inputs[1].default_value = 1.25; L.new(e.outputs[0], b2.inputs[0]); lp = N.new("ShaderNodeLightPath"); mx = N.new("ShaderNodeMixShader"); L.new(lp.outputs["Is Camera Ray"], mx.inputs[0]); L.new(bg.outputs[0], mx.inputs[1]); L.new(b2.outputs[0], mx.inputs[2]); last = mx.outputs[0]
L.new(last, wo.inputs[0])
if opt("view"):
    with bpy.data.libraries.load(os.path.abspath(opt("view"))) as (a, b): b.collections = [c for c in a.collections if c == "Surroundings"]
    for c in b.collections: sc.collection.children.link(c)

# ---- windows bring in the daylight; ceiling lights and lamps
for i, g in enumerate(J["glass"]):
    a, b, c, e = g["rect"]; W, Hh = (b - a if g["al"] else e - c), g["head"] - g["sill"]; q = bpy.data.lights.new(f"Portal_{i}", "AREA"); q.shape = "RECTANGLE"; q.size, q.size_y = W, Hh; q.cycles.is_portal = True; o = bpy.data.objects.new(q.name, q); coll("Light").objects.link(o)
    def inroom(u, v): return next((r for r in J["rooms"] if r["rect"][0] < u < r["rect"][1] and r["rect"][2] < v < r["rect"][3] and r["type"] not in ("balcony", "utility")), None)
    u, v = (a + b) / 2, (c + e) / 2; s = None
    for n in ((0, 1), (0, -1)) if g["al"] else ((1, 0), (-1, 0)):
        t = (e - c if g["al"] else b - a) / 2
        if inroom(u + n[0] * (t + .1), v + n[1] * (t + .1)): s = n; break
    if not s: bpy.data.objects.remove(o); continue
    o.location = (u - s[0] * (t + .02), v - s[1] * (t + .02), g["sill"] + Hh / 2); o.rotation_euler = Vector((-s[0], -s[1], 0)).to_track_quat("Z", "Y").to_euler()


def lamp(name, kind, p, watt, col, size=.04, share=1):
    q = bpy.data.lights.new(name, kind); q.energy = watt; q.color = col; q.shadow_soft_size = size; q["day"] = watt; q["night"] = watt * share; o = bpy.data.objects.new(name, q); o.location = p; coll("Light").objects.link(o); return o, q


for i, (u, v) in enumerate(J["spots"]): o, q = lamp(f"Spot_{i}", "SPOT", (u, v, H - .03), 9, (1, .86, .68), .03, 2); q.spot_size = math.radians(95); q.spot_blend = .7
if J["pendant"]: lamp("Pendant", "POINT", J["pendant"], 16, (1, .82, .6), .05, 2)
for i, p in enumerate(J["lamps"]): lamp(f"Lamp_{i}", "POINT", p, 5, (1, .78, .55), .06, 3)

for i, (u, v) in enumerate(J.get("hall") or []): lamp(f"Lift_lobby_{i}", "POINT", (u, v, H - .3), 11, (1, .9, .78), .12, 1)

# ---- one camera for each room, and the walk
cams = coll("Cameras")
for r in J["rooms"]:
    c = bpy.data.cameras.new("Cam " + r["name"]); c.sensor_width = 36; c.lens = 17 if r["type"] in ("toilet", "kitchen", "wardrobe", "passage", "entry", "balcony", "utility") else 19; c.clip_start = .03; c.clip_end = 9000; o = bpy.data.objects.new(c.name, c); s, t = r["stand"], r["look"]; o.location = (s[0], s[1], 1.5); h = t[2] if len(t) > 2 else 1
    dz = max(h, 1.12) - 1.5 if r["type"] != "toilet" else h - 1.5; o.rotation_euler = Vector((t[0] - s[0], t[1] - s[1], dz)).to_track_quat("-Z", "Y").to_euler(); cams.objects.link(o)
for name, key in (("Cam Walk in", "walk"), ("Cam Full tour", "tour")):
    if not J[key]: continue
    c = bpy.data.cameras.new(name); c.lens = 18; c.clip_start = .03; c.clip_end = 9000; o = bpy.data.objects.new(name, c); cams.objects.link(o); o.rotation_mode = "XYZ"; f = 30 * J["step"]
    for i, (u, v, yaw, pitch) in enumerate(J[key]): o.location = (u, v, 1.58); o.rotation_euler = (math.pi / 2 + pitch, 0, yaw); o.keyframe_insert("location", frame=1 + i * f); o.keyframe_insert("rotation_euler", frame=1 + i * f)
    o["frames"] = int((len(J[key]) - 1) * f)
r = sc.render; r.engine = "CYCLES"; r.fps = 30; r.resolution_x, r.resolution_y = 1920, 1080; y = sc.cycles; y.samples = 256; y.use_denoising = True; y.max_bounces = 10; y.diffuse_bounces = 6; y.transparent_max_bounces = 16; y.sample_clamp_indirect = 10; y.caustics_reflective = y.caustics_refractive = False
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = .8
sc.camera = next(o for o in cams.objects if o.name.endswith(next(q["name"] for q in J["rooms"] if q["type"] in ("living", "dining"))) ); sc["flat"] = J["title"]
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=out, compress=True); print("SAVED", out, "objects", len(bpy.data.objects), "cameras", [o.name for o in cams.objects], "sun", "from the facing" if real else "example only")

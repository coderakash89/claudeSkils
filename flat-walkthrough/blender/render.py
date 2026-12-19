"""blender -b flat.blend -P render.py -- <out folder> [--rooms "Kitchen,Balcony"|all] [--size 1920x1080] [--samples 256] [--light day|evening] [--video "Full tour"|"Walk in"] [--from 1 --to 300]"""
import bpy, os, sys, time
A = sys.argv[sys.argv.index("--") + 1:]; opt = lambda k, d=None: A[A.index("--" + k) + 1] if "--" + k in A else d
out = os.path.abspath(A[0]); os.makedirs(out, exist_ok=True); sc = bpy.context.scene; r = sc.render; W, H = map(int, opt("size", "1920x1080").split("x")); r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100; sc.cycles.samples = int(opt("samples", 256)); sc.cycles.use_adaptive_sampling = True
P = bpy.context.preferences.addons["cycles"].preferences; dev = "CPU"
for k in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
    try: P.compute_device_type = k; P.refresh_devices(); g = [d for d in P.devices if d.type == k]
    except Exception: continue
    if g:
        for d in P.devices: d.use = d.type == k
        dev = k; sc.cycles.device = "GPU"; break
else: sc.cycles.device = "CPU"
print("DEVICE", dev)
if opt("light", "day") == "evening":
    bpy.data.objects["Sun"].hide_render = True; N = sc.world.node_tree; b = N.nodes["Sky"]
    for l in list(b.inputs[0].links): N.links.remove(l)
    b.inputs[0].default_value = (.035, .07, .19, 1); b.inputs[1].default_value = .5
    if "View" in N.nodes: N.nodes["View"].inputs[1].default_value = .04
    for l in bpy.data.lights:
        if "night" in l: l.energy = l["night"]
    sc.view_settings.exposure += .3
cams = [o for o in bpy.data.collections["Cameras"].objects]
if opt("video"):
    o = bpy.data.objects["Cam " + opt("video")]; sc.camera = o; sc.frame_start, sc.frame_end = int(opt("from", 1)), int(opt("to", o["frames"])); r.image_settings.file_format = "JPEG"; r.image_settings.quality = 93; r.use_persistent_data = True; r.use_overwrite = False; r.filepath = os.path.join(out, "frame_"); bpy.ops.render.render(animation=True)
else:
    want = opt("rooms", "all"); want = None if want == "all" else [q.strip().lower() for q in want.split(",")]
    for o in cams:
        n = o.name[4:]
        if n in ("Walk in", "Full tour") or want and n.lower() not in want: continue
        t = time.time(); sc.camera = o; r.image_settings.file_format = "PNG"; r.filepath = os.path.join(out, n.replace(" ", "-") + ("-evening" if opt("light") == "evening" else "") + ".png"); bpy.ops.render.render(write_still=True); print("DONE", n, round(time.time() - t), "seconds")

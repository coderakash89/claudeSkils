"""All towers of a project, pictured from a full circle. Run through outside.py, which makes the surroundings first:
blender -b --factory-startup --python-exit-code 3 -P outside.py -- <flat.json> <osm_map.json> <out folder> --towers project.json
   [--test]     12 small pictures around the circle, to look at first
   [--width 1600] [--samples 32] [--when evening]      the full set: round-00.jpg ... and close.jpg, a large one for choosing a floor
Pictures that are already there are kept, so a stopped run goes on."""
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools'))
import towers_lib
J = towers_lib.load(opt('towers')); GROUND = J['ground']; FA = J.get('facade')
bpy.data.objects['Tower'].hide_render = True
WHITE = plain('TowerWhite', (.55, .56, .58), .5)
if FA:
    PIC = bpy.data.images.load(FA['path']); PW_, PH_ = PIC.size
    k = Nt('Front'); im = k.n('ShaderNodeTexImage', image=PIC, extension='EXTEND'); k.l(k.n('ShaderNodeUVMap', uv_map='uv').outputs[0], im.inputs[0])
    k.set(base=k.mix(1.0, im.outputs[0], (.55, .55, .55), 'MULTIPLY'), rough=.45); k.put(k.b.inputs['Emission Color'], im.outputs[0]); k.b.inputs['Emission Strength'].default_value = FA.get('glow', .25); FRONTM = k.done()
class Sheets:      # flat pieces of the picture in space
    def __init__(s): s.v, s.f, s.uv = [], [], []
    def add(s, P, Q): b = len(s.v); s.v += [tuple(p) for p in P]; s.f.append(tuple(range(b, b + len(P)))); s.uv += [(x / PW_, 1 - y / PH_) for x, y in Q]
    def obj(s, n):
        me = bpy.data.meshes.new(n); me.from_pydata(s.v, [], s.f); me.materials.append(FRONTM); u = me.uv_layers.new(name='uv'); u.data.foreach_set('uv', [c for q in s.uv for c in q]); me.update(); o = bpy.data.objects.new(n, me); C_OWN.objects.link(o)
def pictured(name, b):
    """A block with the builder's front picture on its front and back. The ends repeat one window column of the picture."""
    x0, x1, y0, y1 = b['rect']; n = Vector(b['out']); o = Vector({(0, 1): (x0, y1), (0, -1): (x1, y0), (1, 0): (x1, y1), (-1, 0): (x0, y0)}[tuple(b['out'])]); d = Vector((n.y, -n.x))
    S = Sheets(); B = MB(WHITE, ROOF, SLAT, TRIM); L, depth, mx, mz, r, gz = b['wide'], b['deep'], b['mx'], b['mz'], FA['right'], FA['ground']; Z = lambda y: GROUND + (gz - y) * mz; base = Z(FA['shops'])
    def front(o_, e, n_, shops):
        P = lambda x, y, out: (*(o_ + e * ((r - x) * mx) + n_ * out), Z(y))
        def sheet(a, c, t, u, out): S.add([P(c, u, out), P(a, u, out), P(a, t, out), P(c, t, out)], [(c, u), (a, u), (a, t), (c, t)])
        for a, c, t, out in FA['parts']: sheet(a, c, t, FA['shops'], out)
        B.box(-.4, L + .4, -.5, 2.9, GROUND, base, SLAT, o_, e, n_)
        if shops: sheet(*(FA.get('shop_span') or (FA['left'], r)), FA['shops'], gz, 3.0)
        for (a, c, t, u), (a2, c2, t2, u2) in zip(FA['parts'], FA['parts'][1:]):      # the sides of the pieces that stand forward
            x = (r - c) * mx; lo, hi = sorted((u, u2)); B.box(x - .04, x + .04, lo, hi, base, Z(t if u > u2 else t2), WHITE, o_, e, n_)
        for a, c, t, u in FA.get('frames', []): B.box((r - c) * mx, (r - a) * mx, -9, 2.6, Z(u), Z(t), WHITE, o_, e, n_)      # white frames on the roof
        for x, t in FA.get('posts', []): B.box((r - x) * mx - .6, (r - x) * mx + .6, 1.0, 2.2, base, Z(t), WHITE, o_, e, n_)
    front(o, d, n, b.get('shops', False)); front(o + d * L - n * depth, -d, -n, False); s0, s1, st = FA['side']; top_ = b['roof']
    for oo, dd, nn in ((o - n * depth, n, -d), (o + d * L, -n, d)):
        c = max(1, round(depth / mx / (s1 - s0)))
        for i in range(c):
            a, e = depth * i / c, depth * (i + 1) / c; q = (s1, s0) if i % 2 else (s0, s1); g = lambda s, z: (*(oo + dd * s), z)
            S.add([g(a, base), g(e, base), g(e, top_), g(a, top_)], [(q[0], FA['shops']), (q[1], FA['shops']), (q[1], st), (q[0], st)])
        B.box(0, depth, -.5, .3, GROUND, base, SLAT, oo, dd, nn)
    inn = rect(b['rect']); top(B, inn, top_, ROOF); walls(B, grow(inn, sum(inn, Vector((0, 0))) / 4, -.3), top_ - 1, top_ + 1.2, TRIM, (1, 1, 1))
    for f_ in (.18, .32, .68, .82): B.box(L * f_ - 3, L * f_ + 3, -depth * .57, -depth * .33, top_, top_ + 4, WHITE, o, d, n)
    S.obj(name); B.obj(name + 'Solid', C_OWN)
def plain_block(name, b):
    """No picture of the front: a modern front with balconies at the flats' ends, glass between, and white floor bands."""
    B = MB(WALL, TRIM, SLAT, ROOF, WHITE); P = rect(b['rect']); fh, z0 = J['floors']['height'], GROUND + J['floors']['first']; nf = b.get('floors', J['floors']['count']); H = z0 + nf * fh; tint = lin(b.get('colour', '#d8d3c8')); acc = lin(b.get('accent', '#6b4a38'))
    walls(B, P, GROUND, z0, SLAT, (1, 1, 1)); walls(B, P, z0, H + 1.1, WALL, tint); top(B, P, H, ROOF); c = sum(P, Vector((0, 0))) / 4
    for i in range(4):
        a, q = P[i], P[(i + 1) % 4]; L = (q - a).length; d = (q - a) / L; o = Vector((d.y, -d.x)); ang = math.atan2(d.y, d.x) + math.pi; m = max(1, round(L / 4.1)); w = L / m
        if b.get('shops') and abs(o.x - b['out'][0]) + abs(o.y - b['out'][1]) < .1:
            for k in range(int(L / 4)): inst(PS, C_OWN, a + d * (k + .5) * L / int(L / 4) + o * .05, GROUND + .1, ang)
        for f in range(nf + 1): B.box(-.1, L + .1, 0, .16, z0 + f * fh - .22, z0 + f * fh + .03, TRIM, a, d, o)
        for k in range(m + 1):
            if k % 3 == 0: B.box(k * w - .25, k * w + .25, 0, .7, z0, H + 1.6, WALL, a, d, o, tint=acc)
        for k in range(m):
            bal = k % 3 != 1
            for f in range(nf): inst(random.choice(PB['glass']) if bal else PW[3], C_OWN, a + d * w * (k + .5), z0 + f * fh + .02, ang)
    for s in (-1, 1): e = (P[1] - P[0]).normalized(); g = Vector((-e.y, e.x)); B.box(-3, 3, -3, 3, H, H + 4.2, WALL, c + e * s * (P[1] - P[0]).length * .25, e, g, tint=tint)
    B.obj(name, C_OWN)
for i, b in enumerate(J['blocks']): (pictured if FA else plain_block)(f'Block{i}', b)
for i, p in enumerate(J.get('podium', [])):      # parking floors under the towers, with a garden on top
    P = rect(p['rect']); z = GROUND + p['height']; B = MB(SLAT, PAVE, TRIM, GREENL); walls(B, P, GROUND, z, SLAT, (1, 1, 1)); top(B, P, z, PAVE); c = sum(P, Vector((0, 0))) / 4; walls(B, P, z, z + 1.1, TRIM, (1, 1, 1)); inn = grow(P, c, -.3); walls(B, inn[::-1], z, z + 1.1, TRIM, (1, 1, 1)); top(B, grow(P, c, -3), z + .05, GREENL); B.obj(f'Podium{i}', C_OWN)
    for _ in range(int(abs(area(P)) / 22)):
        q = Vector((random.uniform(P[0].x + 2, P[1].x - 2), random.uniform(P[0].y + 2, P[2].y - 2)))
        if not any(inside(q, grow(rect(b['rect']), sum(rect(b['rect']), Vector((0, 0))) / 4, 2)) for b in J['blocks']): put(random.choice(SLIM + PALMS + BUSH * 2), q, .5, .8, p['height'])

when = opt('when', J.get('time', 'evening')); set_time(when); sc.view_settings.exposure += .45 if when == 'evening' else 0
cd = bpy.data.cameras.new('Fly'); co = bpy.data.objects.new('Fly', cd); sc.collection.objects.link(co); sc.camera = co; cd.clip_end = 9000; cd.sensor_width = 36; cd.lens = J['camera']['lens']
TEST = '--test' in ARGS; W = int(opt('width', 640 if TEST else 1600)); R = sc.render; R.engine = 'CYCLES'; y = sc.cycles; y.device = 'CPU'; y.use_adaptive_sampling = True; y.adaptive_threshold = .04; y.use_denoising = True; y.max_bounces = 3; y.transparent_max_bounces = 6; y.caustics_reflective = y.caustics_refractive = False; y.sample_clamp_indirect = 4
y.samples = int(opt('samples', 16 if TEST else 32)); R.use_persistent_data = True; R.resolution_percentage = 100; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; R.image_settings.file_format = 'JPEG'; R.image_settings.quality = 88
def fly(name, k, w):
    f = os.path.join(OUT, name + '.jpg')
    if os.path.exists(f): print('kept', f); return
    R.resolution_x, R.resolution_y = w, w * 10 // 16; M = Vector(J['camera']['mid']); co.location = towers_lib.position(J, k); co.rotation_euler = (M - co.location).to_track_quat('-Z', 'Y').to_euler(); R.filepath = f + '.part.jpg'; q = time.time(); bpy.ops.render.render(write_still=True); os.replace(f + '.part.jpg', f); print('DONE', name, round(time.time() - q), 's', flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'towers.blend'), compress=True); N_ = J['pictures']
if TEST:
    for i in range(12): fly(f'test-{i * N_ // 12:02d}', i * N_ // 12, W)
else:
    order = sorted(range(N_), key=lambda k: (k != J['start'], k % 4 != 0, k % 2 != 0, k))
    for k in order: fly(f'round-{k:02d}', k, W)
    fly('close', J['start'], 3840)
print('FINISHED', flush=True)

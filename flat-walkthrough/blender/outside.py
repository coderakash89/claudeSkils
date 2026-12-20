"""Realistic views from the windows of a flat, for four times of day, from map data (c) OpenStreetMap contributors, ODbL.
Everything that is not on the map (fronts, trees, cars, most heights) is made here and is a guess. Nothing is downloaded.

blender -b --factory-startup --python-exit-code 3 -P outside.py -- <flat.json> <osm_map.json> <out folder>
   [--test]                 small straight pictures out of the front, to look at first
   [--times morning,afternoon,evening,night] [--width 4096] [--samples 32]
   [--rear u,v]             also a set seen from this point at the back of the flat (rear-<time>.jpg)
   [--towers project.json]  instead: pictures of all the towers from outside, see towers.py
Pictures that are already there are kept, so a stopped run goes on; use a new folder after a change.
The flat file needs lat, lon, facing and floor or height_above_ground; "site" is optional (see references/flat-file.md).
Flat frame: +X to the right on the plan, +Y out of the front, floor of the flat at z = 0.
"""
import json, math, os, random, sys, time
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix
from mathutils.geometry import tessellate_polygon

ARGS = sys.argv[sys.argv.index('--') + 1:]
opt = lambda k, d=None: ARGS[ARGS.index('--' + k) + 1] if '--' + k in ARGS else d
FL = json.load(open(ARGS[0], encoding='utf-8-sig')); MAP, OUT = ARGS[1], os.path.abspath(ARGS[2]); os.makedirs(OUT, exist_ok=True)
SITE = FL.get('site') or {}; LAT, LON, FACING = FL['lat'], FL['lon'], math.radians(FL['facing']); FH = 3.05
GROUND = -float(FL.get('height_above_ground') or (int(FL.get('floor') or 3) * FH + .6))
FLOORS = {int(k): v for k, v in (FL.get('neighbour_floors') or {}).items()}
lin = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))
COLOURS = {int(k): (lin(v[0]), lin(v[-1])) for k, v in (FL.get('neighbour_colours') or {}).items()}
EX = [f(q[i] for q in FL['outline']) for i, f in enumerate((min, max, min, max))]; CEN = Vector(((EX[0] + EX[1]) / 2, (EX[2] + EX[3]) / 2))
FRONT = max(FL['outline'], key=lambda q: q[3]); EYE = Vector(((FRONT[0] + FRONT[1]) / 2, EX[3] + 1.2)); NEAR = 340; TOWERS = opt('towers')
random.seed(201); rng = np.random.default_rng(201)
N_AX = Vector((math.sin(FACING), math.cos(FACING))); S_AX = Vector((math.cos(FACING), -math.sin(FACING)))   # out of the front, and to the right (east, north)
def to_flat(e, n): p = Vector((e, n)); return CEN + Vector((p.dot(S_AX), p.dot(N_AX)))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def coll(n, parent=None):
    c = bpy.data.collections.new(n); (parent or sc.collection).children.link(c); return c
C_BUILD, C_TREE, C_STREET, C_OWN = coll('Buildings'), coll('Trees'), coll('Street'), coll('OwnTower')

# ------------------------------------------------------------------ materials
HAZE = (0.60, 0.66, 0.74)
MATS = {}
class Nt:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
        s.b = s.n('ShaderNodeBsdfPrincipled'); MATS[name] = s.m
    def n(s, k, **kw):
        x = s.t.nodes.new(k)
        for a, v in kw.items(): setattr(x, a, v)
        return x
    def l(s, a, b): s.t.links.new(a, b)
    def put(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.l(v, sock)
        elif isinstance(v, tuple) and len(v) == 3: sock.default_value = (*v, 1)
        else: sock.default_value = v
    def math(s, op, a, b=None, c=None):
        x = s.n('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b, c)):
            if v is not None: s.put(x.inputs[i], v)
        return x.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        x = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.put(x.inputs[0], f); s.put(x.inputs[6], a); s.put(x.inputs[7], b); return x.outputs[2]
    def noise(s, scale, detail=6, vec=None, stretch=None, rough=.55):
        if vec is None: vec = s.n('ShaderNodeNewGeometry').outputs['Position']
        if stretch:
            mp = s.n('ShaderNodeMapping'); s.l(vec, mp.inputs[0]); mp.inputs['Scale'].default_value = stretch; vec = mp.outputs[0]
        x = s.n('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough
        s.l(vec, x.inputs['Vector']); return x.outputs[0]
    def ramp(s, f, *stops, const=False):
        x = s.n('ShaderNodeValToRGB'); e = x.color_ramp.elements
        if const: x.color_ramp.interpolation = 'CONSTANT'
        while len(e) < len(stops): e.new(.5)
        for q, (p, c) in zip(e, stops): q.position = p; q.color = (*c, 1)
        s.l(f, x.inputs[0]); return x.outputs[0]
    def rand(s): return s.n('ShaderNodeObjectInfo').outputs['Random']
    def set(s, **kw):
        for k, v in kw.items(): s.put(s.b.inputs[{'base': 'Base Color', 'rough': 'Roughness', 'metal': 'Metallic', 'ior': 'IOR', 'coat': 'Coat Weight', 'alpha': 'Alpha'}[k]], v)
        return s
    def bump(s, h, strength=.3, dist=.02):
        x = s.n('ShaderNodeBump'); x.inputs['Strength'].default_value = strength; x.inputs['Distance'].default_value = dist; s.l(h, x.inputs['Height']); s.l(x.outputs[0], s.b.inputs['Normal'])
    def lit(s, col, k=1.0):
        v = s.n('ShaderNodeValue'); v.name = v.label = 'Lit'; v.outputs[0].default_value = 0; s.put(s.b.inputs['Emission Color'], col); s.l(s.math('MULTIPLY', v.outputs[0], k), s.b.inputs['Emission Strength']); return s
    def done(s, shader=None):
        o = s.n('ShaderNodeOutputMaterial'); d = s.n('ShaderNodeCameraData').outputs['View Distance']
        f = s.math('SUBTRACT', 1.0, s.math('EXPONENT', s.math('DIVIDE', d, -4200.0)))
        e = s.n('ShaderNodeEmission'); e.inputs[0].default_value = (*HAZE, 1); e.inputs[1].default_value = 1.0; e.name = e.label = 'Haze'
        x = s.n('ShaderNodeMixShader'); s.l(f, x.inputs[0]); s.l(shader or s.b.outputs[0], x.inputs[1]); s.l(e.outputs[0], x.inputs[2]); s.l(x.outputs[0], o.inputs[0]); return s.m

def plain(name, base, rough=.6, **kw): return Nt(name).set(base=base, rough=rough, **kw).done()
def objcol(name, cols, rough=.6, **kw):
    k = Nt(name); return k.set(base=k.ramp(k.rand(), *[(i / len(cols), c) for i, c in enumerate(cols)], const=True), rough=rough, **kw).done()

def wall_mat(far):
    k = Nt('WallFar' if far else 'Wall')
    tint = k.n('ShaderNodeAttribute', attribute_name='tint').outputs['Color']
    stain = k.ramp(k.noise(.9, 8, stretch=(1, 1, .12)), (.36, (.60, .56, .51)), (.6, (1, 1, 1)))
    blot = k.ramp(k.noise(.12, 5), (.3, (.86, .85, .83)), (.7, (1.05, 1.04, 1.02)))
    col = k.mix(1.0, k.mix(.55, tint, stain, 'MULTIPLY'), blot, 'MULTIPLY'); rough = .85
    if far:  # windows drawn by position, for buildings too far away to need real ones
        g = k.n('ShaderNodeNewGeometry'); up = k.n('ShaderNodeVectorMath', operation='CROSS_PRODUCT'); up.inputs[1].default_value = (0, 0, 1); k.l(g.outputs['True Normal'], up.inputs[0])
        dt = k.n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); k.l(g.outputs['Position'], dt.inputs[0]); k.l(up.outputs[0], dt.inputs[1])
        z = k.n('ShaderNodeSeparateXYZ'); k.l(g.outputs['Position'], z.inputs[0]); nz = k.n('ShaderNodeSeparateXYZ'); k.l(g.outputs['True Normal'], nz.inputs[0])
        u = k.math('DIVIDE', k.math('ADD', dt.outputs['Value'], 5000.0), 3.3); v = k.math('DIVIDE', k.math('SUBTRACT', z.outputs[2], GROUND), FH)
        fu, fv, side = k.math('FRACT', u), k.math('FRACT', v), k.math('LESS_THAN', k.math('ABSOLUTE', nz.outputs[2]), .5)
        bal = k.math('LESS_THAN', k.math('FRACT', k.math('DIVIDE', k.math('FLOOR', u), 3.0)), .3)
        w0 = k.math('MULTIPLY', k.math('GREATER_THAN', fu, .22), k.math('LESS_THAN', fu, .76)); w1 = k.math('MULTIPLY', k.math('GREATER_THAN', fv, .3), k.math('LESS_THAN', fv, .78))
        b1 = k.math('MULTIPLY', k.math('GREATER_THAN', fv, .36), k.math('LESS_THAN', fv, .95))
        win = k.math('MULTIPLY', side, k.math('MAXIMUM', k.math('MULTIPLY', w0, w1), k.math('MULTIPLY', bal, b1)))
        shade = k.math('MULTIPLY', side, k.math('MULTIPLY', k.math('GREATER_THAN', fv, .70), k.math('LESS_THAN', fv, .78)))
        wn = k.n('ShaderNodeTexWhiteNoise', noise_dimensions='2D'); cb = k.n('ShaderNodeCombineXYZ'); k.l(k.math('FLOOR', u), cb.inputs[0]); k.l(k.math('FLOOR', v), cb.inputs[1]); k.l(cb.outputs[0], wn.inputs['Vector'])
        gl = k.mix(k.math('POWER', wn.outputs['Value'], 3.0), (.018, .024, .03), (.17, .15, .12))
        gl = k.mix(shade, gl, (.008, .009, .01)); bandc = k.mix(k.math('MULTIPLY', side, k.math('LESS_THAN', fv, .06)), col, (.16, .14, .12))
        k.lit(k.ramp(wn.outputs['Value'], (0, (1, .5, .2)), (.5, (1, .68, .38)), (1, (.85, .9, .95))), k.math('MULTIPLY', k.math('MULTIPLY', win, k.math('LESS_THAN', k.math('FRACT', k.math('MULTIPLY', wn.outputs['Value'], 23.0)), .36)), .55))
        col = k.mix(win, bandc, gl); rough = k.math('SUBTRACT', .85, k.math('MULTIPLY', win, .7))
    k.set(base=col, rough=rough)
    if not far: k.bump(k.noise(6, 4), .12, .02)
    return k.done()
WALL, FAR = wall_mat(False), wall_mat(True)
TRIM = plain('Trim', (.62, .60, .56), .7); CONC = Nt('Concrete'); CONC.set(base=CONC.ramp(CONC.noise(.7, 9), (.35, (.15, .14, .13)), (.65, (.33, .315, .29))), rough=.9); CONC = CONC.done()
ROOF = Nt('Roof'); ROOF.set(base=ROOF.ramp(ROOF.noise(.35, 9), (.34, (.13, .12, .11)), (.52, (.30, .28, .255)), (.7, (.42, .40, .37))), rough=.95); ROOF = ROOF.done()
def glass():
    k = Nt('Glass'); r = k.rand(); p = k.math('GREATER_THAN', r, .62)
    cur = k.ramp(k.math('FRACT', k.math('MULTIPLY', r, 37.0)), (0, (.30, .25, .19)), (.3, (.33, .33, .32)), (.6, (.20, .11, .08)), (.8, (.12, .18, .22)), const=True)
    on = k.math('LESS_THAN', k.math('FRACT', k.math('MULTIPLY', r, 91.7)), .42); warm = k.ramp(k.math('FRACT', k.math('MULTIPLY', r, 53.3)), (0, (1, .50, .18)), (.35, (1, .66, .34)), (.65, (.85, .88, .92)), (.85, (1, .42, .20)), const=True)
    k.lit(warm, k.math('MULTIPLY', on, k.math('ADD', .35, k.math('FRACT', k.math('MULTIPLY', r, 17.9)))))
    return k.set(base=k.mix(p, (.012, .017, .022), cur), rough=.06, ior=1.65).done()
GLASS = glass(); DARK = plain('DarkInside', (.018, .017, .016), .9)
STEEL = plain('Rail', (.20, .205, .21), .35, metal=.8); GRILL = plain('Grill', (.035, .035, .037), .5); RGLASS = plain('RailGlass', (.10, .17, .18), .05, ior=1.6)
ACM = plain('ACunit', (.55, .55, .52), .5); TANK = objcol('Tank', [(.015, .015, .016), (.015, .015, .016), (.60, .60, .57), (.05, .12, .26)], .45)
SOLAR = plain('Solar', (.012, .018, .045), .12); CLOTH = objcol('Cloth', [(.30, .05, .04), (.5, .48, .45), (.05, .11, .24), (.42, .26, .07), (.07, .18, .12), (.28, .09, .16), (.42, .40, .34)], .95)
SHUT = plain('Shutter', (.16, .17, .18), .5, metal=.4); k_ = Nt('Sign'); c_ = [(.45, .03, .02), (.02, .09, .30), (.55, .33, .02), (.55, .55, .52), (.02, .20, .09), (.04, .04, .045)]; c_ = k_.ramp(k_.rand(), *[(i / 6, q) for i, q in enumerate(c_)], const=True); SIGN = k_.set(base=c_, rough=.4).lit(c_, 2.2).done(); SHOPIN = Nt('ShopInside').set(base=(.05, .05, .05), rough=.1).lit((1, .85, .65), 1.6).done()

def ground_mat():
    k = Nt('Ground'); big, mid, fine = k.noise(.018, 6), k.noise(.11, 9, rough=.65), k.noise(1.6, 9, rough=.7)
    f = k.math('ADD', k.math('MULTIPLY', big, .55), k.math('ADD', k.math('MULTIPLY', mid, .35), k.math('MULTIPLY', fine, .10)))
    c = k.ramp(f, (.40, (.175, .115, .068)), (.455, (.185, .145, .078)), (.49, (.135, .125, .050)), (.54, (.072, .092, .028)), (.62, (.040, .066, .018)))
    c = k.mix(.75, c, k.ramp(fine, (.3, (.55, .55, .52)), (.7, (1.25, 1.22, 1.15))), 'MULTIPLY'); k.set(base=c, rough=.97); k.bump(fine, .6, .12); return k.done()
def road_mat():
    k = Nt('Asphalt'); c = k.ramp(k.noise(.22, 10, rough=.7), (.34, (.052, .050, .048)), (.5, (.075, .073, .070)), (.68, (.105, .100, .094)))
    c = k.mix(.6, c, k.ramp(k.noise(14, 4), (.3, (.72, .72, .72)), (.7, (1.2, 1.2, 1.2))), 'MULTIPLY'); c = k.mix(k.ramp(k.noise(.06, 3), (.60, (0, 0, 0)), (.615, (.6, .6, .6))), c, (.036, .035, .035))
    return k.set(base=c, rough=.82).done()
def pave_mat():
    k = Nt('Pavers'); b = k.n('ShaderNodeTexBrick'); b.inputs['Scale'].default_value = 1.6; b.inputs['Mortar Size'].default_value = .02
    for i, c in ((1, (.28, .20, .155)), (2, (.24, .225, .205)), (3, (.11, .10, .09))): b.inputs[i].default_value = (*c, 1)
    k.l(k.n('ShaderNodeNewGeometry').outputs['Position'], b.inputs[0]); c = k.mix(.7, b.outputs[0], k.ramp(k.noise(.5, 8), (.3, (.62, .6, .57)), (.7, (1.12, 1.1, 1.08))), 'MULTIPLY'); return k.set(base=c, rough=.9).done()
GREENL = Nt('Lawn'); GREENL.set(base=GREENL.ramp(GREENL.noise(1.2, 8), (.35, (.035, .070, .015)), (.65, (.065, .105, .026))), rough=.95); GREENL = GREENL.done()
EARTH, ROAD, PAVE = ground_mat(), road_mat(), pave_mat()
PAINT = Nt('RoadPaint'); PAINT.set(base=PAINT.ramp(PAINT.noise(3, 8), (.40, (.12, .12, .115)), (.5, (.62, .62, .58))), rough=.7); PAINT = PAINT.done()
KERB_B, KERB_W = plain('KerbBlack', (.025, .025, .025)), plain('KerbYellow', (.55, .36, .03))
WATER = plain('Water', (.02, .035, .03), .08)
def leaf(name, cols, trans=.35):
    k = Nt(name); c = k.ramp(k.rand(), *[(i / max(1, len(cols) - 1), q) for i, q in enumerate(cols)]); v = k.ramp(k.noise(1.3, 3), (.3, (.55, .6, .5)), (.7, (1.35, 1.3, 1.1))); c = k.mix(1.0, c, v, 'MULTIPLY')
    k.set(base=c, rough=.68); k.b.inputs['Specular IOR Level'].default_value = .25; t = k.n('ShaderNodeBsdfTranslucent'); k.l(k.mix(1.0, c, (1.5, 1.7, .7), 'MULTIPLY'), t.inputs[0]); m = k.n('ShaderNodeMixShader'); m.inputs[0].default_value = trans; k.l(k.b.outputs[0], m.inputs[1]); k.l(t.outputs[0], m.inputs[2]); return k.done(m.outputs[0])
LEAF = leaf('Leaf', [(.028, .060, .012), (.045, .085, .018), (.062, .092, .022), (.034, .070, .020), (.080, .098, .028)]); LEAFD = leaf('LeafDark', [(.016, .045, .012), (.028, .062, .016)]); PALM = leaf('LeafPalm', [(.045, .080, .018), (.075, .095, .025)])
GRASS = leaf('Grass', [(.060, .088, .022), (.135, .125, .045), (.200, .165, .075), (.095, .105, .032)]); FLOWER = leaf('Bougainvillea', [(.40, .03, .16), (.45, .05, .10), (.50, .20, .03)])
BARK = Nt('Bark'); BARK.set(base=BARK.ramp(BARK.noise(5, 6), (.3, (.06, .045, .034)), (.7, (.17, .135, .105))), rough=.95); BARK = BARK.done()
PAINTC = objcol('CarPaint', [(.72, .72, .71), (.72, .72, .71), (.36, .37, .38), (.055, .058, .062), (.72, .72, .71), (.30, .018, .015), (.03, .07, .18), (.16, .115, .08), (.40, .41, .42)], .28, coat=1.0)
TYRE, CGLASS = plain('Tyre', (.018, .018, .018), .9), plain('CarGlass', (.010, .013, .016), .05, ior=1.6)
LAMPW, LAMPR = Nt('HeadLamp').set(base=(.7, .7, .68), rough=.15).lit((1, .93, .8), 9.0).done(), Nt('TailLamp').set(base=(.35, .01, .01), rough=.25).lit((1, .02, .01), 4.0).done(); LED = Nt('StreetLED').set(base=(.6, .6, .58), rough=.4).lit((1, .86, .66), 14.0).done(); AUTOY, AUTOB = plain('AutoYellow', (.60, .36, .02), .45), plain('AutoBlack', (.02, .02, .02), .6); BUSR = plain('BusRed', (.36, .025, .02), .35, coat=.5)
SKIN = plain('Skin', (.22, .11, .065), .7); SLAT = plain('Screen', (.13, .055, .032), .55)

# ------------------------------------------------------------------ mesh helper
class MB:
    def __init__(s, *mats): s.v, s.f, s.m, s.t, s.mats = [], [], [], [], list(mats)
    def mi(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def face(s, pts, m, tint=(1, 1, 1)):
        b = len(s.v); s.v += [tuple(p) for p in pts]; s.f.append(tuple(range(b, b + len(pts)))); s.m.append(s.mi(m)); s.t.append(tint)
    def box(s, x0, x1, y0, y1, z0, z1, m, o=None, d=None, n=None, tint=(1, 1, 1)):
        """Box in local axes. With o, d, n: x runs along d, y along n, from the point o."""
        b = len(s.v)
        for z in (z0, z1):
            for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1)): s.v.append((x, y, z) if o is None else (o.x + d.x * x + n.x * y, o.y + d.y * x + n.y * y, z))
        q = ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))
        if o is not None and d.x * n.y - d.y * n.x < 0: q = tuple(k[::-1] for k in q)
        for k in q: s.f.append(tuple(b + i for i in k)); s.m.append(s.mi(m)); s.t.append(tint)
    def tube(s, a, b, r0, r1, m, k=7, cap=False):
        a, b = Vector(a), Vector(b); z = (b - a).normalized(); x = z.orthogonal().normalized(); y = z.cross(x); i0 = len(s.v)
        for p, r in ((a, r0), (b, r1)):
            for i in range(k): w = i / k * math.tau; s.v.append(tuple(p + (x * math.cos(w) + y * math.sin(w)) * r))
        for i in range(k): j = (i + 1) % k; s.f.append((i0 + i, i0 + j, i0 + k + j, i0 + k + i)); s.m.append(s.mi(m)); s.t.append((1, 1, 1))
        if cap: s.f.append(tuple(i0 + k + i for i in range(k))); s.m.append(s.mi(m)); s.t.append((1, 1, 1))
    def quads(s, P, m):  # P: n x 4 x 3
        b = len(s.v); s.v += [tuple(p) for p in P.reshape(-1, 3).tolist()]; n = len(P); s.f += [(b + 4 * i, b + 4 * i + 1, b + 4 * i + 2, b + 4 * i + 3) for i in range(n)]; s.m += [s.mi(m)] * n; s.t += [(1, 1, 1)] * n
    def mesh(s, name, smooth=False):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f)
        for m in s.mats: me.materials.append(m)
        me.polygons.foreach_set('material_index', s.m)
        if any(t != (1, 1, 1) for t in s.t):
            a = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER'); n = np.array([len(f) for f in s.f]); a.data.foreach_set('color', np.repeat(np.c_[np.array(s.t, float), np.ones(len(s.t))], n, axis=0).ravel())
        if smooth: me.shade_smooth()
        me.update(); return me
    def obj(s, name, c, **k): o = bpy.data.objects.new(name, s.mesh(name, **k)); c.objects.link(o); return o
def inst(me, c, p, z, ang=0, s=1, sz=None):
    o = bpy.data.objects.new(me.name, me); o.location = (p.x, p.y, z); o.rotation_euler.z = ang; o.scale = (s, s, sz or s); c.objects.link(o); return o

# ------------------------------------------------------------------ parts of a building front (x along the wall, y outwards, z from the floor)
def window(w=1.7, h=1.35, sill=.95, shade=True, grill=False, ac=False):
    b = MB(); W = w / 2; z0, z1 = sill, sill + h
    for x0, x1, a, c in ((-W - .1, -W, z0 - .1, z1 + .1), (W, W + .1, z0 - .1, z1 + .1), (-W, W, z0 - .1, z0), (-W, W, z1, z1 + .1)): b.box(x0, x1, 0, .13, a, c, TRIM)
    b.box(-W, W, 0, .02, z0, z1, GLASS)
    for x in (0, -W + .02, W - .02): b.box(x - .025, x + .025, .02, .06, z0, z1, STEEL)
    if shade: b.box(-W - .25, W + .25, 0, .55, z1 + .18, z1 + .27, TRIM)
    if grill:
        for i in range(int(w / .13) + 1): x = -W + i * .13; b.box(x - .009, x + .009, .30, .318, z0 - .05, z1 + .05, GRILL)
        for z in (z0 - .05, (z0 + z1) / 2, z1 + .05): b.box(-W, W, .29, .325, z - .012, z + .012, GRILL)
        for x in (-W, W): b.box(x - .01, x + .01, 0, .31, z0 - .06, z0 - .03, GRILL)
    if ac: b.box(W + .25, W + 1.05, .08, .38, sill - .5, sill + .05, ACM); b.box(W + .42, W + .85, .38, .385, sill - .44, sill, GRILL); b.tube((W + 1.12, .07, sill - .5), (W + 1.12, .07, sill + 2.5), .035, .035, TRIM, 6)
    return b
def balcony(kind, stuff):
    b = MB(); W, D = 1.75, 1.45
    b.box(-W, W, 0, D, -.14, .02, TRIM); b.box(-1.35, 1.35, 0, .03, .04, 2.25, GLASS)
    for x in (-1.35, -.45, .45, 1.35): b.box(x - .03, x + .03, .03, .07, .04, 2.25, STEEL)
    b.box(-W, W, 0, .012, 2.25, 2.9, DARK)
    if kind == 'solid':
        b.box(-W, W, D - .12, D, .02, 1.02, TRIM)
        for x in (-W, W - .12): b.box(x, x + .12, 0, D - .12, .02, 1.02, TRIM)
    else:
        b.box(-W, W, D - .05, D, 1.0, 1.05, STEEL)
        for x in (-W, W - .05): b.box(x, x + .05, 0, D, 1.0, 1.05, STEEL)
        if kind == 'glass': b.box(-W + .03, W - .03, D - .035, D - .02, .08, .98, RGLASS)
        else:
            for i in range(28): x = -W + .03 + i * (2 * W - .06) / 27; b.box(x - .009, x + .009, D - .04, D - .022, .02, 1.0, GRILL)
    if stuff == 1:
        b.tube((-1.5, 1.1, 1.75), (1.5, 1.1, 1.75), .008, .008, GRILL, 4)
        for i, w in enumerate((.5, .7, .45, .8)): x = -1.3 + i * .72; b.face([(x, 1.1, 1.74), (x + w * .8, 1.1, 1.74), (x + w * .8, 1.13, .95 + .2 * (i % 2)), (x, 1.12, .95 + .2 * (i % 2))], CLOTH)
    if stuff == 2:
        for x in (-1.5, -1.15, -.7, 1.2, 1.5):
            b.tube((x, 1.22, .02), (x, 1.22, .3), .10, .14, SLAT, 8); P = rng.normal(0, 1, (70, 3)) * (.14, .10, .17) + (x, 1.22, .58); a = rng.normal(0, .07, (70, 3)); c = rng.normal(0, .07, (70, 3)); b.quads(np.stack([P - a, P + c, P + a, P - c], 1), LEAF)
    return b
def shop():
    b = MB(); b.box(-1.5, 1.5, 0, .05, 0, 2.5, SHUT); b.box(-1.5, .3, .05, .07, .1, 2.4, SHOPIN); b.box(-1.6, 1.6, 0, .3, 2.55, 3.15, SIGN); b.box(-1.6, 1.6, .3, 1.5, 2.45, 2.5, CLOTH); return b
PW = [window().mesh('W1'), window(grill=True).mesh('W2'), window(ac=True).mesh('W3'), window(w=2.1, h=1.5, sill=.8, shade=False).mesh('W4'), window(w=2.1, h=1.5, sill=.8, shade=False, ac=True).mesh('W5')]
PT = [window(w=.6, h=.75, sill=1.45).mesh('T1')]
PB = {k: [balcony(k, s).mesh(f'B{k}{s}') for s in (0, 0, 0, 1, 2, 0)] for k in ('solid', 'glass', 'bars')}; PS = shop().mesh('Shop')
def tank():
    b = MB(); z = 0
    for r0, r1, h in ((.72, .75, .25), (.75, .72, .3), (.72, .75, .3), (.75, .72, .3), (.72, .28, .25), (.28, .28, .1)): b.tube((0, 0, z), (0, 0, z + h), r0, r1, TANK, 16, True); z += h
    return b.mesh('Tank')
TK = tank(); s_ = MB()
for k in range(3): s_.face([(k * 1.15, 0, .3), (k * 1.15 + 1.05, 0, .3), (k * 1.15 + 1.05, 1.7, 1.1), (k * 1.15, 1.7, 1.1)], SOLAR)
s_.tube((0, 1.8, 1.25), (3.4, 1.8, 1.25), .24, .24, TRIM, 10, True); s_.tube((.2, 1.7, 0), (.2, 1.7, 1.1), .03, .03, STEEL, 5); s_.tube((3.2, 1.7, 0), (3.2, 1.7, 1.1), .03, .03, STEEL, 5); SH = s_.mesh('SolarHeater')

# ------------------------------------------------------------------ map
els = json.load(open(MAP, encoding='utf8'))['elements']; KX, KY = 111320 * math.cos(math.radians(LAT)), 110660
nodes = {e['id']: to_flat((e['lon'] - LON) * KX, (e['lat'] - LAT) * KY) for e in els if e['type'] == 'node'}
ways = [(dict(e.get('tags', {}), _id=e['id']), [nodes[n] for n in e['nodes'] if n in nodes]) for e in els if e['type'] == 'way']
def area(P): return sum(P[i - 1].x * P[i].y - P[i].x * P[i - 1].y for i in range(len(P))) / 2   # + = counter-clockwise
def inside(p, P):
    r = False
    for i in range(len(P)):
        a, b = P[i], P[i - 1]
        if (a.y > p.y) != (b.y > p.y) and p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x: r = not r
    return r
def rect(q): return [Vector(c) for c in ((q[0], q[2]), (q[1], q[2]), (q[1], q[3]), (q[0], q[3]))]
def seg_dist(p, a, b):
    ab = b - a; L2 = ab.length_squared; k = 0 if L2 == 0 else max(0, min(1, (p - a).dot(ab) / L2)); return (p - a - ab * k).length
def edge(p, P): return min(seg_dist(p, P[i], P[i - 1]) for i in range(len(P)))
def grow(P, c, by): r = sum((p - c).length for p in P) / len(P); return [c + (p - c) * (1 + by / r) for p in P]
def ring(P): P = P[:-1] if (P[0] - P[-1]).length < .01 else P; return P if area(P) > 0 else P[::-1]
OWN = next((ring(P) for t, P in ways if 'building' in t and len(P) > 3 and inside(CEN, P)), None); ON_MAP = OWN is not None; OWN = OWN or rect(EX)
PLOT = rect(SITE['plot']) if SITE.get('plot') else grow(OWN, sum(OWN, Vector((0, 0))) / len(OWN), 6); BLOCKS = [(rect(b['rect']), b) for b in SITE.get('blocks') or []]
if TOWERS: q_ = json.load(open(TOWERS, encoding='utf-8-sig')); BLOCKS = [(rect(b['rect']), {}) for b in q_['blocks'] + q_.get('podium', [])]
KEEP = [PLOT, rect((EX[0] - 2, EX[1] + 2, EX[2] - 2, EX[3] + 2))] + [P for P, b in BLOCKS]; REACH = [(P, sum(P, Vector((0, 0))) / len(P)) for P in KEEP]; REACH = [(P, c, max((p - c).length for p in P)) for P, c in REACH]
def in_plot(p, pad=0): return any((p - c).length < R + pad and (inside(p, P) or pad and edge(p, P) < pad) for P, c, R in REACH)
BIG = ('trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified'); ident = lambda t: t.get('name') or t['_id']
near_ = sorted(((min(seg_dist(CEN, a, b) for a, b in zip(P, P[1:])), str(ident(t)), ident(t)) for t, P in ways if t.get('highway') in BIG and len(P) > 1), key=lambda q: q[:2])
MAIN_ROAD = SITE.get('main_road') or (near_[0][2] if near_ else None)      # gets lane marks, street lights, trees and traffic
WIDTH = dict(primary=11, secondary=10, tertiary=9, residential=6, unclassified=6, living_street=5, service=4, footway=1.8, path=1.5, track=3)
roads = []; ONE = set()
for t, P in ways:
    k = (t.get('highway') or '').replace('_link', '')
    if not k or len(P) < 2: continue
    main = k in BIG and MAIN_ROAD in (t.get('name'), t['_id'])
    if not main and any(in_plot(p) for p in P): continue
    if t.get('oneway') == 'yes': ONE |= {(a.x, a.y, b.x, b.y) for a, b in zip(P, P[1:])}
    roads.append((P, 9.0 if main else WIDTH.get(k, 4), main))
SEG = [(a, b, w, m) for P, w, m in roads for a, b in zip(P, P[1:])]
def road_gap(p, main=False): return min((seg_dist(p, a, b) - w / 2 for a, b, w, m in SEG if m or not main), default=1e9)

PAL = [((.60, .53, .40), (.30, .13, .07)), ((.66, .64, .59), (.16, .17, .19)), ((.56, .40, .26), (.62, .58, .50)), ((.66, .62, .52), (.36, .20, .10)), ((.62, .46, .33), (.22, .10, .06)), ((.68, .66, .62), (.08, .16, .24)), ((.50, .47, .42), (.60, .30, .12)), ((.64, .56, .34), (.28, .24, .20)), ((.60, .38, .30), (.64, .60, .54)), ((.52, .57, .56), (.20, .26, .28))]
near, far, foot = MB(WALL, TRIM, ROOF, DARK, CONC), MB(FAR, ROOF), []
def top(b, P, z, m, tint=(1, 1, 1)):
    for t in tessellate_polygon([[Vector((p.x, p.y, 0)) for p in P]]):
        a, c, d = (P[k] for k in t); t = t if (c - a).x * (d - a).y - (c - a).y * (d - a).x > 0 else t[::-1]; b.face([(P[k].x, P[k].y, z) for k in t], m, tint)
def walls(b, P, z0, z1, m, tint):
    for i in range(len(P)): p, q = P[i], P[(i + 1) % len(P)]; b.face([(p.x, p.y, z0), (q.x, q.y, z0), (q.x, q.y, z1), (p.x, p.y, z1)], m, tint)
def detailed(P, c, A, h, pal, key):
    """One nearby building with real windows, balconies, shades, floor lines, roof tanks and a wall around it."""
    rnd = random.Random(key); wall, acc = (tuple(x * rnd.uniform(.9, 1.08) for x in q) for q in pal); fl = max(1, round(h / FH)); H = GROUND + fl * FH; tall = fl >= 5
    street = road_gap(c, True) < 30 and fl > 1; stilt = tall and not street; base = GROUND + FH if stilt or street else GROUND - .3
    walls(near, P, base, H + 1.05, WALL, wall); top(near, P, H, ROOF); inner = grow(P, c, -.22); walls(near, inner[::-1], H, H + 1.05, WALL, wall)
    if stilt or street: walls(near, grow(P, c, -2.2 if stilt else -.1), GROUND - .3, base, DARK if stilt else WALL, wall); top(near, P, base + .01, CONC);
    rail = 'bars' if key in FLOORS else rnd.choice(('glass', 'bars', 'solid')); wins = rnd.choice(((0, 0, 2), (1, 1, 2), (3, 3, 4), (1, 0, 2))); fins = rnd.random() < .6; n = len(P)
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]; L = (b - a).length
        if L < 1.2: continue
        d = (b - a) / L; o = Vector((d.y, -d.x)); ang = math.atan2(d.y, d.x); mir = math.pi
        near.box(-.12, L + .12, -.02, .14, H + 1.0, H + 1.14, TRIM, a, d, o)
        for f in range(1, fl): near.box(0, L, 0, .05, GROUND + f * FH - .12, GROUND + f * FH + .02, TRIM, a, d, o)
        if stilt:
            for k in range(int(L / 4.2) + 1): x = .25 + k * (L - .5) / max(1, int(L / 4.2)); near.box(x - .22, x + .22, -.6, -.05, GROUND - .3, base + .02, CONC, a, d, o)
        nb = int((L - .6) / 3.5)
        if nb < 1:
            if L > 1.6 and tall:
                for f in range(1, fl): q = a + d * L / 2; inst(PT[0], C_BUILD, q, GROUND + f * FH, ang + math.pi)
            continue
        step = L / nb; pat = [rnd.choice('WWBT' if tall else 'WWWB') for _ in range((nb + 1) // 2)]
        if tall and nb >= 2 and 'B' not in pat: pat[-1] = 'B'
        pat = (pat + pat[::-1])[:nb] if nb % 2 == 0 else pat + pat[:-1][::-1]
        if key in FLOORS: pat = [('B', 'W', 'B')[min(k, nb - 1 - k) % 3] for k in range(nb)]
        for k, ty in enumerate(pat):
            q = a + d * step * (k + .5)
            if fins and k and (pat[k] == 'B') != (pat[k - 1] == 'B'): near.box(step * k - .22, step * k + .22, 0, .55 if tall else .2, base, H + 1.05, WALL, a, d, o, tint=acc)
            for f in range(1 if stilt or street else 0, fl):
                z = GROUND + f * FH
                if ty == 'B' and f > 0 and step >= 3.5: me = rnd.choice(PB[rail])
                elif ty == 'T': me = PT[0]
                else: me = PW[rnd.choice(wins)]
                inst(me, C_BUILD, q, z, ang + mir)
            if street: inst(PS, C_BUILD, q, GROUND + .1, ang + mir)
    # roof: stair room, tanks, solar water heaters
    if A > 90:
        ax = max(((P[(i + 1) % n] - P[i]) for i in range(n)), key=lambda v: v.length); d = ax.normalized(); o = Vector((-d.y, d.x)); near.box(-2.6, 2.6, -1.8, 1.8, H, H + 2.8, WALL, c, d, o, tint=wall); near.box(-2.8, 2.8, -2, 2, H + 2.8, H + 2.95, TRIM, c, d, o)
        R = math.sqrt(A) * .33
        for k in range(2 + int(A > 200) * 2 + int(A > 400) * 2):
            p = c + d * rnd.uniform(3.6, max(4, R * 1.2)) * rnd.choice((-1, 1)) + o * rnd.uniform(-R * .6, R * .6)
            if inside(p, P): inst(TK, C_BUILD, p, H + .02, rnd.random() * 6, rnd.uniform(.85, 1.25))
        for k in range(3 if tall else 1):
            p = c + d * (4.2 + k * 4.1) * rnd.choice((-1, 1)) + o * rnd.uniform(-R * .7, R * .2)
            if inside(p, P) and inside(p + d * 3.4 + o * 1.8, P): inst(SH, C_BUILD, p, H + .02, math.atan2(d.y, d.x))
    else: inst(TK, C_BUILD, c, H + .02)
    # yard with a compound wall
    if A > 110:
        Y = grow(P, c, 5.0 if tall else 3.0)
        if not any(in_plot(p) for p in Y): top(near, Y, GROUND + .05, PAVE)
        for i in range(n):
            a, b = Y[i], Y[(i + 1) % n]; L = (b - a).length; m = max(1, int(L / 3)); d = (b - a) / max(L, .01); o = Vector((d.y, -d.x))
            for k in range(m):
                q = a + d * (k + .5) * L / m
                if road_gap(q) > .9 and not in_plot(q) and not (k == m // 2 and i == 0): near.box(k * L / m, (k + 1) * L / m, -.09, .09, GROUND, GROUND + 1.55, WALL, a, d, o, tint=wall); near.box(k * L / m, (k + 1) * L / m, -.14, .14, GROUND + 1.55, GROUND + 1.63, TRIM, a, d, o)
    YARDS.append((P, c, A, tall))
YARDS = []; nd = 0
for t, P in ways:
    if 'building' not in t or len(P) < 4: continue
    if (P[0] - P[-1]).length < .01: P = P[:-1]
    if len(P) < 3: continue
    c = sum(P, Vector((0, 0))) / len(P)
    if in_plot(c) or any(in_plot(p) for p in P): continue
    A = abs(area(P))
    if A < 8: continue
    if area(P) < 0: P = P[::-1]
    try: h = float(str(t.get('height', '')).replace('m', '')) if t.get('height') else float(t['building:levels']) * FH
    except (KeyError, ValueError):
        kind = t['building']
        lv = 1 if kind in ('shed', 'hut', 'garage', 'roof') else random.choice((7, 7, 8, 10, 11)) if kind == 'apartments' or A > 420 else random.choice((3, 4, 4, 5)) if A > 220 else random.choice((1, 2, 2, 3)) if A > 70 else 1
        h = lv * FH
    if t['_id'] in FLOORS: h = FLOORS[t['_id']] * FH
    pal = COLOURS.get(t['_id']) or PAL[t['_id'] % len(PAL)]; foot.append((P, c, max((p - c).length for p in P)))
    if (c - EYE).length < (NEAR if TOWERS or c.y > EX[2] - 40 else 180): detailed(P, c, A, h, pal, t['_id']); nd += 1
    else:
        walls(far, P, GROUND - .5, GROUND + h + .9, FAR, pal[0]); top(far, P, GROUND + h + .5, ROOF)
        if h > 9 and A > 150: Q = [c + (p - c) * .16 for p in P]; walls(far, Q, GROUND + h, GROUND + h + 3.5, ROOF, pal[0]); top(far, Q, GROUND + h + 3.5, ROOF)
for i, (P, b) in enumerate(BLOCKS):      # other towers of the same project, or a wall close to the windows
    c = sum(P, Vector((0, 0))) / len(P); pal = tuple(lin(h) for h in b['colours']) if b.get('colours') else ((.60, .59, .57), (.17, .08, .05)); foot.append((P, c, max((p - c).length for p in P)))
    if TOWERS: continue      # towers.py makes these
    if b.get('floors'): detailed(P, c, abs(area(P)), b['floors'] * FH, pal, f'block{i}'); YARDS.pop()
    else:
        z0, z1 = b.get('from', GROUND), b.get('to', 30); walls(near, P, z0, z1, WALL, pal[0]); top(near, P, z1, ROOF)
        for z in range(math.ceil(z0 / FH), math.floor(z1 / FH) + 1): walls(near, grow(P, c, .06), z * FH - .15, z * FH, TRIM, (1, 1, 1))
near.obj('NearBuildings', C_BUILD); far.obj('FarBuildings', C_BUILD); print('near', nd, 'all', len(foot), flush=True)

# ------------------------------------------------------------------ ground, roads
g = MB(); R = 7000; g.face([(-R, -R, GROUND), (R, -R, GROUND), (R, R, GROUND), (-R, R, GROUND)], EARTH); greens = []
for t, P in ways:
    if len(P) < 4 or (P[0] - P[-1]).length > .01: continue
    P = P[:-1]
    if t.get('natural') == 'water' or t.get('waterway') == 'riverbank': top(g, P, GROUND + .03, WATER)
    elif t.get('leisure') in ('park', 'garden', 'pitch') or t.get('natural') in ('wood', 'scrub', 'grassland') or t.get('landuse') in ('grass', 'forest', 'farmland', 'orchard', 'meadow', 'recreation_ground'): greens.append(P)
hv = []
for i in range(240):
    a = i / 240 * math.tau; h = 70 + 45 * math.sin(a * 3 + 1) + 26 * math.sin(a * 7 + 2) + 12 * math.sin(a * 17); hv.append((a, GROUND + max(15, h)))
for (a, h), (b, k) in zip(hv, hv[1:] + hv[:1]): g.face([(4300 * math.cos(b), 4300 * math.sin(b), GROUND), (4300 * math.cos(a), 4300 * math.sin(a), GROUND), (5600 * math.cos(a), 5600 * math.sin(a), h), (5600 * math.cos(b), 5600 * math.sin(b), k)], EARTH)
g.obj('Land', C_STREET)
r = MB(ROAD, PAVE, PAINT); lift = 0
def ribbon(P, w, z, m, off=0.0):
    n = len(P); S = []
    for i, p in enumerate(P):
        d = P[min(i + 1, n - 1)] - P[max(i - 1, 0)]; d = d.normalized() if d.length > 1e-6 else Vector((1, 0)); s = Vector((-d.y, d.x)); S.append((p + s * (off + w / 2), p + s * (off - w / 2)))
    for (a, b), (c, d) in zip(S, S[1:]): r.face([(a.x, a.y, z), (b.x, b.y, z), (d.x, d.y, z), (c.x, c.y, z)], m)
def disc(p, rad, z, m): r.face([(p.x + rad * math.cos(i / 16 * math.tau), p.y + rad * math.sin(i / 16 * math.tau), z) for i in range(16)], m)
for j, (P, w, main) in enumerate(sorted(roads, key=lambda q: q[1])):
    e = j * .0006; side = 4.4 if main else 1.6 if w >= 5 else 0
    if side: ribbon(P, w + side, GROUND + .06 + e * .2, PAVE)
    m = PAVE if w < 2.5 else ROAD; ribbon(P, w, GROUND + .16 + e, m)
    for p in (P[0], P[-1]): disc(p, w / 2, GROUND + .16 + e + .0003, m)
    if main:
        z = GROUND + .16 + e + .012
        clear = lambda p: min((seg_dist(p, A_, B_) - W_ / 2 for A_, B_, W_, M_ in SEG if not (A_ in P and B_ in P)), default=9) > .1
        for a, b in zip(P, P[1:]):
            L = (b - a).length; d = (b - a) / max(L, .01); s = 0
            while s + 3 < L:
                if clear(a + d * s) and clear(a + d * (s + 3)): ribbon([a + d * s, a + d * (s + 3)], .14, z, PAINT)
                s += 7.5
            for k in range(int(L)):
                for s in (-w / 2 + .35, w / 2 - .35):
                    if (a - EYE).length < 400 and clear(a + d * (k + .5) + Vector((-d.y, d.x)) * s): ribbon([a + d * k, a + d * (k + 1)], .12, z, PAINT, s)
        for a, b in zip(P, P[1:]):  # painted kerb stones
            L = (b - a).length; d = (b - a) / max(L, .01); o = Vector((-d.y, d.x))
            if (a - EYE).length > 260: continue
            for q in range(int(L)):
                for sg in (-1, 1):
                    p = a + d * (q + .5) + o * sg * (w / 2 + .1)
                    if min((seg_dist(p, A_, B_) - W_ / 2 for A_, B_, W_, M_ in SEG if not (A_ in P and B_ in P)), default=9) > .2: r.box(q, q + 1, sg * (w / 2), sg * (w / 2) + sg * .2 if sg > 0 else -w / 2, GROUND, GROUND + .30, KERB_B if q % 2 else KERB_W, a, d, o) if sg > 0 else r.box(q, q + 1, -w / 2 - .2, -w / 2, GROUND, GROUND + .30, KERB_B if q % 2 else KERB_W, a, d, o)
r.obj('Roads', C_STREET)

# ------------------------------------------------------------------ trees
def leaves(b, C, spread, n, size, mat, flat=.75):
    C = np.asarray(C, float); P = np.repeat(C, n, 0) + rng.normal(0, 1, (len(C) * n, 3)) * np.array([spread, spread, spread * flat]); k = len(P)
    a = rng.normal(0, 1, (k, 3)); a[:, 2] *= .55; a /= np.linalg.norm(a, axis=1)[:, None]; c = np.cross(a, rng.normal(0, 1, (k, 3)) + (0, 0, 1.2)); c /= np.linalg.norm(c, axis=1)[:, None] + 1e-6
    s = size * rng.uniform(.65, 1.3, (k, 1)); b.quads(np.stack([P - a * s, P + c * s * .5, P + a * s, P - c * s * .5], 1), mat)
def tree(i, H, trunk, spread, up, depth, per, size, mat=LEAF, cloud=.55, flower=None):
    rnd = random.Random(i); b = MB(BARK, mat); tips = []
    def grow_(p, d, L, r, k):
        q = p
        for _ in range(3): e = (q + d * L / 3); b.tube(q, e, r, r * .86, BARK, 6 if k else 8); q = e; r *= .86; d = (d + Vector((rnd.gauss(0, .13), rnd.gauss(0, .13), rnd.gauss(.03, .06)))).normalized()
        if k >= depth: tips.append(tuple(q)); tips.append(tuple(q - d * L * .45)); return
        n = rnd.choice((3, 4, 4)) if k else rnd.choice((4, 5)); a0 = rnd.uniform(0, 6.3)
        for j in range(n):
            a = a0 + j / n * math.tau + rnd.uniform(-.4, .4); v = Vector((math.cos(a) * spread, math.sin(a) * spread, up * rnd.uniform(.5, 1.3))); grow_(q, (d * .55 + v).normalized(), L * rnd.uniform(.58, .8), r * .62, k + 1)
        if k: tips.append(tuple(q))
    grow_(Vector((0, 0, -.2)), Vector((rnd.gauss(0, .05), rnd.gauss(0, .05), 1)).normalized(), H * trunk, H * .021, 0)
    leaves(b, tips, cloud, per, size, mat)
    if flower: leaves(b, tips[::3], cloud * 1.05, per // 3, size * .8, flower)
    z = max(t[2] for t in tips) + cloud; me = b.mesh(f'Tree{i}'); me['height'] = z; print('tree', i, 'tips', len(tips), 'faces', len(b.f), 'h', round(z, 1), flush=True); return me
def ashoka(i, H):
    b = MB(BARK, LEAFD); b.tube((0, 0, -.2), (0, 0, H), .12, .03, BARK, 6); z = np.linspace(.9, H, 46); w = .15 + .8 * (1 - (z - .9) / (H - .9)) ** .7 * np.minimum(1, (z - .4) / 1.4); C = []
    for q, e in zip(z, w):
        for a in rng.uniform(0, 6.28, 7): C.append((math.cos(a) * e * .75, math.sin(a) * e * .75, q))
    leaves(b, C, .16, 38, .12, LEAFD, 1.6); return b.mesh(f'Ashoka{i}')
def palm(i, H):
    b = MB(BARK, PALM); rnd = random.Random(i); p = Vector((0, 0, -.2)); d = Vector((.06, .03, 1)).normalized()
    for k in range(8): q = p + d * H / 8; b.tube(p, q, .16 - k * .007, .155 - k * .007, BARK, 8); p = q; d = (d + Vector((rnd.gauss(0, .02), rnd.gauss(0, .02), 0))).normalized()
    Q = []
    for f in range(24):
        a = f * 2.4; e = rnd.uniform(-.25, 1.1); u = Vector((math.cos(a), math.sin(a), 0)); c = Vector((-u.y, u.x, 0)); q = p.copy()
        for k in range(26):
            s = k / 26; z = math.sin(e) - 1.9 * s * s * .8; n = q + (u * math.cos(e * .7) + Vector((0, 0, z))).normalized() * .12; L = .62 * math.sin(math.pi * min(1, s * .9 + .12));
            for sg in (-1, 1): v = (c * sg + u * .45 + Vector((0, 0, -.45))).normalized() * L; w = (n - q) * .42; Q.append([tuple(q - w), tuple(q + w), tuple(q + v + w * .2), tuple(q + v)])
            q = n
    b.quads(np.array(Q), PALM); return b.mesh(f'Palm{i}')
def bush(i, rad, mat, flower=None, n=9, per=90, size=.10):
    b = MB(mat); C = [(rng.normal(0, rad * .5), rng.normal(0, rad * .5), rad * rng.uniform(.25, .9)) for _ in range(n)]; leaves(b, C, rad * .3, per, size, mat)
    if flower: leaves(b, C, rad * .34, per // 2, size * .8, flower)
    return b.mesh(f'Bush{i}')
def tuft(i):
    b = MB(GRASS); n = 260; p = rng.uniform(-1, 1, (n, 2)); h = rng.uniform(.15, .65, n); a = rng.uniform(0, 6.28, n); l = rng.normal(0, .16, (n, 2)); w = .025; B = np.c_[p * .95, np.zeros(n)]; d = np.c_[np.cos(a) * w, np.sin(a) * w, np.zeros(n)]; T = B + np.c_[l, h]; b.quads(np.stack([B - d, B + d, T + d * .2, T - d * .2], 1), GRASS); return b.mesh(f'Tuft{i}')
ROUND = [tree(1, 8, .30, 1.0, .75, 3, 87, .12), tree(2, 10, .30, .95, .85, 3, 95, .12), tree(3, 6.5, .30, 1.05, .7, 3, 64, .10), tree(4, 11, .24, 1.45, .42, 3, 98, .12, cloud=.6), tree(5, 8.5, .28, 1.3, .5, 3, 76, .10, flower=None), tree(6, 9, .34, .75, 1.0, 3, 87, .12, LEAFD)]
SLIM = [ashoka(1, 8), ashoka(2, 10)]; PALMS = [palm(1, 7.5), palm(2, 9.5)]; BUSH = [bush(1, .8, LEAF), bush(2, 1.2, LEAFD, n=14), bush(3, 1.0, LEAF, FLOWER), bush(4, 1.7, LEAF, n=18)]; TUFT = [tuft(1), tuft(2), tuft(3)]
def free(p, pad):
    if in_plot(p, pad) or road_gap(p) < 1.3: return False
    return not any((p - c).length < rr + pad and (inside(p, P) or min(seg_dist(p, P[i], P[i - 1]) for i in range(len(P))) < pad) for P, c, rr in foot)
PLANTED = []
def put(me, p, lo=.8, hi=1.2, z=0): o = inst(me, C_TREE, p, GROUND + z, random.uniform(0, 6.28), random.uniform(lo, hi)); o.rotation_euler.x = random.gauss(0, .03); return o
for a, b, w, m in SEG:  # street trees
    if w < 5: continue
    L = (b - a).length; d = (b - a) / max(L, .01); s = random.uniform(0, 5)
    while s < L:
        p = a + d * s + Vector((-d.y, d.x)) * random.choice((-1, 1)) * (w / 2 + (1.7 if m else 1.6))
        if (p - EYE).length < 600 and free(p, 1.6) and all((p - q).length > 4 for q in PLANTED[-60:]): put(random.choice(ROUND + PALMS[:1]), p, 1.0, 1.45); PLANTED.append(p)
        s += random.uniform(6, 13) if m else random.uniform(8, 20)
for P, c, A, tall in YARDS:  # planting inside compounds
    Y = grow(P, c, 3.7 if tall else 2.2)
    for i in range(len(Y)):
        a, b = Y[i], Y[(i + 1) % len(Y)]; L = (b - a).length; k = 1.5
        while k < L - 1:
            p = a + (b - a) / L * k
            if free(p, 1.2) and A > 110 and random.random() < .75: put(random.choice(SLIM + SLIM + PALMS + BUSH + ROUND[2:3]), p, .55, .9)
            k += random.uniform(2.2, 5)
for _ in range(20000):  # gardens and open plots
    p = EYE + Vector((random.uniform(-560, 560), random.uniform(-560, 560))); n = math.sin(p.x * .021 + 1.3) * math.cos(p.y * .027) + .5 * math.sin(p.x * .06 + p.y * .05)
    dens = .9 if any(inside(p, P) for P in greens) else .16 + .30 * max(0, n)
    if random.random() < dens and free(p, 2.2): put(random.choice(ROUND + ROUND + PALMS[:1]), p, .75, 1.75)
k = 0
while k < 2600:  # bushes
    p = EYE + Vector((random.uniform(-180, 180), random.uniform(-70, 290))); k += 1
    if free(p, .8): put(random.choice(BUSH[:2] + BUSH), p, .6, 1.5)
k = 0
while k < 16000:  # dry grass
    w = random.uniform(0, math.tau); p = EYE + Vector((math.cos(w), math.sin(w))) * (6 + 190 * random.random() ** .8); k += 1
    if free(p, .4): put(random.choice(TUFT), p, .45, .95)
print('plants', len(C_TREE.objects), flush=True)

# ------------------------------------------------------------------ vehicles and street things
def carmesh(name, st, hw, paint=PAINTC):
    """st: stations from nose to tail (y, bottom, belt, roof, half width of roof). Glass where the roof rises or falls."""
    b = MB(paint, CGLASS, TYRE, LAMPW, LAMPR, GRILL); S = []
    for i, (y, zb, zw, zr, rw) in enumerate(st):
        e = .82 if i in (0, len(st) - 1) else .97 if i in (1, len(st) - 2) else 1; w = hw * e; S.append([(-w * .93, y, zb), (-w, y, zb + .28), (-w * .985, y, zw), (-(rw if zr > zw else w * .9), y, zr if zr > zw else zw + .045), ((rw if zr > zw else w * .9), y, zr if zr > zw else zw + .045), (w * .985, y, zw), (w, y, zb + .28), (w * .93, y, zb)])
    for i in range(len(S) - 1):
        A, B = S[i], S[i + 1]; ha, hb = st[i][3] > st[i][2], st[i + 1][3] > st[i + 1][2]
        for k in range(7): m = CGLASS if (k in (2, 4) and (ha or hb)) or (k == 3 and ha != hb) else paint; b.face([A[k], A[k + 1], B[k + 1], B[k]][::-1], m)
    b.face(S[0], paint); b.face(S[-1][::-1], paint); y0, y1, n = st[0][0], st[-1][0], len(st)
    for i in range(1, n - 1):  # pillars
        if st[i][3] > st[i][2]:
            for k in (2, 4): b.tube(S[i][k], S[i][k + 1], .035, .035, paint, 5)
    for sx in (-1, 1):
        x = sx * hw * .62; b.box(min(x, x + sx * .28), max(x, x + sx * .28), y0 - .02, y0 + .1, st[0][2] - .2, st[0][2] - .04, LAMPW); b.box(min(x, x + sx * .24), max(x, x + sx * .24), y1 - .1, y1 + .02, st[-1][2] - .22, st[-1][2] - .02, LAMPR)
        b.box(sx * hw - .02 if sx > 0 else -hw - .16, sx * hw + .16 if sx > 0 else -hw + .02, st[3][0] + .1, st[3][0] + .26, st[3][2], st[3][2] + .15, paint)
        for yy in (y0 + .78, y1 - .72): b.tube((sx * (hw - .2), yy, .32), (sx * (hw + .012), yy, .32), .33, .33, TYRE, 18, True); b.tube((sx * (hw + .012), yy, .32), (sx * (hw + .02), yy, .32), .21, .20, ACM, 12, True)
    b.box(-hw * .45, hw * .45, y0 - .02, y0 + .05, st[0][1] + .12, st[0][2] - .12, GRILL); body = len(b.f)
    for sx in (-1, 1):
        for yy in (y0 + .78, y1 - .72): b.tube((sx * (hw - .3), yy, .36), (sx * (hw + .004), yy, .36), .41, .41, GRILL, 20, True)
        for yy in (-.05, .95): b.box(min(sx * hw, sx * (hw + .004)), max(sx * hw, sx * (hw + .004)), yy - .008, yy + .008, .35, st[3][2] - .04, GRILL); b.box(min(sx * hw, sx * (hw + .03)), max(sx * hw, sx * (hw + .03)), yy + .1 - .25, yy + .1 - .08, st[3][2] - .13, st[3][2] - .10, STEEL)
    for yy in (y0 - .03, y1 + .005): b.box(-.25, .25, yy, yy + .025, st[0][1] + .05, st[0][1] + .17, TRIM)
    me = b.mesh(name); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005); bm.normal_update(); pi = [i for i, m in enumerate(me.materials) if m in (paint, CGLASS)]
    E = [e for e in bm.edges if len(e.link_faces) == 2 and all(f.material_index in pi for f in e.link_faces) and e.calc_face_angle(0) > .22 and e.calc_length() > .12]
    bmesh.ops.bevel(bm, geom=E, offset=.045, segments=3, profile=.6, affect='EDGES', clamp_overlap=True, material=pi[0]); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=.6); return me
HATCH = carmesh('Hatch', [(-1.88, .3, .78, 0, 0), (-1.7, .2, .86, 0, 0), (-1.25, .18, .93, 0, 0), (-.82, .18, .97, 0, 0), (-.12, .18, .97, 1.48, .62), (.55, .18, .97, 1.52, .63), (1.35, .18, .98, 1.46, .61), (1.82, .22, .98, 0, 0), (1.9, .3, .86, 0, 0)], .84)
SUV = carmesh('Suv', [(-2.12, .4, .95, 0, 0), (-1.95, .28, 1.03, 0, 0), (-1.4, .26, 1.1, 0, 0), (-.95, .26, 1.13, 0, 0), (-.3, .26, 1.13, 1.7, .7), (.6, .26, 1.13, 1.75, .71), (1.8, .26, 1.13, 1.70, .69), (2.12, .3, 1.12, 0, 0), (2.2, .4, 1.0, 0, 0)], .92)
SEDAN = carmesh('Sedan', [(-2.2, .3, .74, 0, 0), (-2.0, .2, .82, 0, 0), (-1.5, .18, .9, 0, 0), (-.95, .18, .94, 0, 0), (-.2, .18, .94, 1.44, .62), (.4, .18, .94, 1.47, .63), (1.0, .18, .95, 1.41, .6), (1.65, .18, .97, 0, 0), (2.15, .22, .95, 0, 0), (2.22, .32, .82, 0, 0)], .87)
def auto():
    b = MB(); b.box(-.62, .62, -.3, 1.2, .3, .85, AUTOB); b.face([(-.5, -1.15, .45), (.5, -1.15, .45), (.6, -.3, .3), (-.6, -.3, .3)][::-1], AUTOB); b.face([(-.45, -1.2, .9), (.45, -1.2, .9), (.5, -1.15, .4), (-.5, -1.15, .4)], AUTOY); b.face([(-.58, -.85, 1.65), (.58, -.85, 1.65), (.45, -1.2, .9), (-.45, -1.2, .9)], CGLASS)
    b.box(-.64, .64, -.88, 1.22, 1.62, 1.74, AUTOY); b.box(-.64, .64, 1.1, 1.22, .8, 1.65, AUTOY); b.box(-.63, .63, .2, .95, .85, 1.05, AUTOB)
    for x in (-.6, .6): b.tube((x, .1, .85), (x, .1, 1.65), .03, .03, AUTOB, 5)
    for x, y in ((0, -1.0), (-.52, .8), (.52, .8)): b.tube((x - .07, y, .23), (x + .07, y, .23), .23, .23, TYRE, 14, True)
    return b.mesh('Auto')
def bus():
    b = MB(); b.box(-1.25, 1.25, -5.5, 5.5, .35, 3.0, BUSR); b.box(-1.262, 1.262, -5.2, 5.2, 1.45, 2.4, CGLASS); b.box(-1.15, 1.15, -5.515, -5.5, 1.2, 2.6, CGLASS); b.box(-1.26, 1.26, -5.4, 5.4, 1.25, 1.36, TRIM); b.box(-.8, .8, -1.5, 1.8, 3.0, 3.25, TRIM)
    for k in range(8): y = -5.2 + k * 1.486; b.box(-1.27, 1.27, y - .05, y + .05, 1.45, 2.4, BUSR)
    for sx in (-1, 1):
        for y in (-3.6, 3.0): b.tube((sx * 1.0, y, .5), (sx * 1.27, y, .5), .5, .5, TYRE, 18, True)
    return b.mesh('Bus')
def person(b, y=0, z=0, sit=False):
    if sit: b.tube((-.1, y, z + .5), (-.16, y - .4, z + .42), .08, .06, GRILL, 6); b.tube((.1, y, z + .5), (.16, y - .4, z + .42), .08, .06, GRILL, 6)
    else: b.tube((-.09, y - .08, z), (-.08, y, z + .85), .06, .09, GRILL, 6); b.tube((.09, y + .1, z), (.08, y, z + .85), .06, .09, GRILL, 6)
    k = .45 if sit else .82; b.tube((0, y, z + k), (0, y - (.08 if sit else 0), z + k + .6), .16, .2, CLOTH, 8, True); b.tube((0, y - .05, z + k + .6), (0, y - .05, z + k + .72), .05, .07, SKIN, 6); b.tube((0, y - .05, z + k + .7), (0, y - .05, z + k + .92), .1, .075, GRILL if not sit else SIGN, 8, True)
    for x in (-.23, .23): b.tube((x * .9, y, z + k + .55), (x * 1.1, y - (.4 if sit else .06), z + k + (.25 if sit else .02)), .055, .04, SKIN, 5)
def bike():
    b = MB()
    for y in (-.62, .62): b.tube((-.045, y, .29), (.045, y, .29), .29, .29, TYRE, 14, True)
    b.tube((0, -.6, .3), (0, -.42, 1.0), .03, .03, STEEL, 5); b.box(-.14, .14, -.4, .15, .42, .86, PAINTC); b.box(-.13, .13, .1, .8, .66, .80, GRILL); b.tube((-.33, -.42, 1.02), (.33, -.42, 1.02), .02, .02, GRILL, 5); person(b, .2, .38, True); return b.mesh('Bike')
pm = MB(); person(pm); PERSON, AUTO, BUS, BIKE = pm.mesh('Person'), auto(), bus(), bike()
MAIN = [(a, b, w) for a, b, w, m in SEG if m]; taken = []
def drive(me, p, ang, gap):
    if any((p - q).length < gap + g2 for q, g2 in taken): return
    taken.append((p, gap)); inst(me, C_STREET, p, GROUND + .17, ang)
for a, b, w in MAIN:  # left-hand traffic
    L = (b - a).length; d = (b - a) / max(L, .01); o = Vector((-d.y, d.x)); s = random.uniform(3, 9)
    if L < 9: continue
    while s < L - 3:
        sg = random.choice((-1, 1)); p = a + d * s + o * (sg * 2.35 + random.uniform(-.3, .3)); ang = math.atan2(d.y, d.x) + math.pi / 2 + (0 if sg > 0 or (a.x, a.y, b.x, b.y) in ONE else math.pi); x = random.random()
        if (p - EYE).length < 420: drive(BUS if x < .05 else AUTO if x < .20 else BIKE if x < .40 else random.choice((HATCH, HATCH, SUV, SEDAN)), p, ang, 5.8 if x < .05 else 1.9 if x < .4 else 2.8)
        s += random.uniform(4, 9)
for P, c, A, tall in YARDS:  # parked in compounds
    if not tall: continue
    Y = grow(P, c, 2.6)
    for i in range(len(Y)):
        a, b = Y[i], Y[(i + 1) % len(Y)]; L = (b - a).length
        for k in range(int(L / 5.2)):
            p = a + (b - a) / L * (3 + k * 5.2)
            if L > 8 and random.random() < .45: drive(random.choice((HATCH, SUV, SEDAN)), p, math.atan2((b - a).y, (b - a).x) + math.pi / 2, 2.4)
lp = MB(); lp.tube((0, 0, 0), (0, 0, 8.2), .09, .055, STEEL, 8); lp.tube((0, 0, 8.1), (0, -1.9, 8.75), .045, .035, STEEL, 6); lp.box(-.13, .13, -2.5, -1.8, 8.70, 8.80, ACM); lp.box(-.10, .10, -2.45, -1.85, 8.68, 8.70, LED); LAMP = lp.mesh('StreetLight'); lamp_at = []
for a, b, w in MAIN:
    L = (b - a).length; d = (b - a) / max(L, .01); o = Vector((-d.y, d.x))
    for k in range(max(1, int(L / 27))):
        p = a + d * L * (k + .5) / max(1, int(L / 27)) + o * (w / 2 + .6)
        if (p - EYE).length < 420 and min(seg_dist(p, q, r_) - w2 / 2 for q, r_, w2, m in SEG) > .3: inst(LAMP, C_STREET, p, GROUND, math.atan2(d.y, d.x)); lamp_at.append(p - o * 2.15)
    for k in range(int(L / 9)):
        p = a + d * random.uniform(0, L) + o * random.choice((-1, 1)) * (w / 2 + random.uniform(.6, 1.6))
        if (p - EYE).length < 220: inst(PERSON, C_STREET, p, GROUND + .08, random.uniform(0, 6.3), random.uniform(.9, 1.02))

C_NIGHT = coll('NightLights'); sl = bpy.data.lights.new('StreetSpot', 'SPOT'); sl.energy = 650; sl.color = (1, .80, .55); sl.spot_size = math.radians(140); sl.spot_blend = .8; sl.shadow_soft_size = .15
for p in lamp_at:
    if (p - EYE).length < (420 if TOWERS else 260): o = bpy.data.objects.new('StreetSpot', sl); o.location = (p.x, p.y, GROUND + 8.6); C_NIGHT.objects.link(o)
# ------------------------------------------------------------------ own building: only its shadow is seen, the page draws the flat itself
t = MB(WALL); c = sum(OWN, Vector((0, 0))) / len(OWN); hi = GROUND + FH * (SITE.get('floors') or int(FL.get('floor') or 3) + 4); walls(t, OWN, GROUND, hi, WALL, (.5, .49, .47)); top(t, OWN, hi, WALL); t = t.obj('Tower', C_OWN); t.visible_camera = t.visible_glossy = False
f = MB(); pc = sum(PLOT, Vector((0, 0))) / len(PLOT); top(f, PLOT, GROUND + .05, PAVE); inner = grow(PLOT, pc, -1.4)
for i in range(len(PLOT)):  # compound wall, planting inside it, some parked cars
    a, b = PLOT[i], PLOT[(i + 1) % len(PLOT)]; L = (b - a).length; d = (b - a) / max(L, .01); o = Vector((d.y, -d.x)); m = max(1, int(L / 2))
    for k in range(m):
        if road_gap(a + d * (k + .5) * L / m) > .9: f.box(k * L / m, (k + 1) * L / m, -.1, .1, GROUND, GROUND + 1.6, TRIM, a, d, o)
    a, b = inner[i], inner[(i + 1) % len(inner)]; L = (b - a).length; s = 1.5
    while s < L - 1:
        p = a + (b - a) / L * s
        if road_gap(p) > 1.3 and not inside(p, OWN): put(random.choice(BUSH[:3] * 3 + SLIM + PALMS), p, .55, .85)
        s += random.uniform(1.2, 3.5)
    for k in range(int(L / 6)):
        p = a + (b - a) / L * (3 + k * 6) - o * 2.2
        if random.random() < .4 and not inside(p, OWN) and edge(p, OWN) > 1.3 and road_gap(p) > 2: drive(random.choice((HATCH, SUV, SEDAN)), p, math.atan2(d.y, d.x) + math.pi / 2, 2.4)
f.obj('OwnPlot', C_OWN)

# ------------------------------------------------------------------ sun and sky: a clear winter day
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); N = nt.nodes.new; lk = nt.links.new
def sun_at(hour):      # 21 December, as in the page: angle from +X towards +Y, and height
    la = math.radians(LAT); B = 2 * math.pi * (355 - 81) / 364; ha = math.radians(15 * (hour + (4 * (LON - 15 * (FL['tz'] if FL.get('tz') is not None else 5.5)) + 9.87 * math.sin(2 * B) - 7.53 * math.cos(B) - 1.5 * math.sin(B)) / 60 - 12)); de = math.radians(-23.45)
    el = math.asin(math.sin(la) * math.sin(de) + math.cos(la) * math.cos(de) * math.cos(ha)); az = math.atan2(-math.cos(de) * math.sin(ha), math.sin(de) * math.cos(la) - math.cos(de) * math.sin(la) * math.cos(ha)) - FACING
    return math.pi / 2 - az, max(el, math.radians(20))
AZ, EL = sun_at(9.75)
sky = N('ShaderNodeTexSky'); kinds = [i.identifier for i in sky.bl_rna.properties['sky_type'].enum_items]; sky.sky_type = next(k for k in ('MULTIPLE_SCATTERING', 'NISHITA', 'SINGLE_SCATTERING') if k in kinds)
sky.name = 'SkyTex'; sky.sun_disc = False; sky.sun_elevation = EL; sky.sun_rotation = math.pi / 2 - AZ; sky.altitude = 560
for k, v in (('aerosol_density', 1.6), ('dust_density', 1.6), ('air_density', 1.0)):
    if hasattr(sky, k): setattr(sky, k, v)
tc = N('ShaderNodeTexCoord'); sp = N('ShaderNodeSeparateXYZ'); lk(tc.outputs['Generated'], sp.inputs[0])
def mth(op, a, b):
    m = N('ShaderNodeMath'); m.operation = op
    for i, v in enumerate((a, b)):
        if isinstance(v, (int, float)): m.inputs[i].default_value = v
        else: lk(v, m.inputs[i])
    return m.outputs[0]
zz = mth('MAXIMUM', mth('ADD', sp.outputs[2], .10), .02); sp.name = 'Dir'; cb = N('ShaderNodeCombineXYZ'); lk(mth('DIVIDE', sp.outputs[0], zz), cb.inputs[0]); lk(mth('DIVIDE', sp.outputs[1], zz), cb.inputs[1])
no = N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .62; no.inputs['Detail'].default_value = 11; no.inputs['Roughness'].default_value = .58; no.inputs['Distortion'].default_value = .35; lk(cb.outputs[0], no.inputs['Vector'])
rp = N('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position = .47; rp.color_ramp.elements[1].position = .70; lk(no.outputs[0], rp.inputs[0])
st = N('ShaderNodeVectorMath'); st.operation = 'SCALE'; lk(sky.outputs[0], st.inputs[0]); st.inputs['Scale'].default_value = 1.0; st.name = 'SkyScale'
mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; lk(mth('MULTIPLY', rp.outputs[0], .75), mx.inputs[0]); lk(st.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (1.0, .99, .97, 1); mx.name = 'Cloud'
bg = N('ShaderNodeBackground'); lk(mx.outputs[2], bg.inputs[0]); wo = N('ShaderNodeOutputWorld'); lk(bg.outputs[0], wo.inputs[0]); bg.name = 'Sky'
sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = 4.2; sl.angle = math.radians(.6); sl.color = (1, .91, .78); so = bpy.data.objects.new('Sun', sl); sc.collection.objects.link(so)
D = Vector((math.cos(AZ) * math.cos(EL), math.sin(AZ) * math.cos(EL), math.sin(EL))); so.rotation_euler = D.to_track_quat('Z', 'Y').to_euler()
result = {'own_building_on_map': ON_MAP, 'main_road': MAIN_ROAD, 'near_buildings': nd, 'buildings': len(foot), 'plants': len(C_TREE.objects)}; print('OUTSIDE', json.dumps(result), flush=True)
if not foot: print('WARNING: the map has no buildings here')

# ------------------------------------------------------------------ the four times of day
# sun power, sun colour, sky strength, cloud colour, haze, lit windows, street lights, exposure
TIME = {'morning': (9.75, 4.6, (1, .90, .76), .105, (1.0, .97, .92), (.66, .69, .73), 0, 0, 1.0), 'afternoon': (15.5, 5.0, (1, .91, .78), .10, (1.0, .99, .97), (.60, .66, .74), 0, 0, 1.0),
        'evening': (None, 0, (1, 1, 1), .10, (.30, .20, .21), (.17, .15, .19), .50, 650, 1.1), 'night': (None, 0, (1, 1, 1), 0, (.022, .019, .021), (.019, .020, .028), .22, 357, 2.1)}
DUSK = {'evening': ((0, (.20, .17, .20)), (.06, (.36, .25, .23)), (.2, (.20, .22, .31)), (.5, (.085, .125, .24)), (1, (.04, .07, .16))), 'night': ((0, (.030, .027, .030)), (.08, (.028, .027, .034)), (.3, (.012, .016, .030)), (.6, (.006, .010, .022)), (1, (.004, .007, .017)))}
dusk = N('ShaderNodeValToRGB'); lk(sp.outputs[2], dusk.inputs[0]); e = dusk.color_ramp.elements
while len(e) < 5: e.new(.5)
KNOB = [(q.label, q) for m in bpy.data.materials if m.node_tree for q in m.node_tree.nodes if q.label in ('Lit', 'Haze')]
def set_time(T):
    hour, P, C, SK, CL, HZ, LIT, LAMP_, EXP = TIME[T]; st.inputs['Scale'].default_value = SK; mx.inputs[7].default_value = (*CL, 1); so.hide_render = P == 0; so.data.energy = P; so.data.color = C
    if hour:
        az, el = sun_at(hour); sky.sun_elevation = el; sky.sun_rotation = math.pi / 2 - az; lk(st.outputs[0], mx.inputs[6])
        so.rotation_euler = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el))).to_track_quat('Z', 'Y').to_euler()
    else:      # after sunset: a hand-made sky, because the calculated one turns purple
        for x, (p_, c_) in zip(e, DUSK[T]): x.position = p_; x.color = (*c_, 1)
        lk(dusk.outputs[0], mx.inputs[6])
    for k, q in KNOB:
        if k == 'Lit': q.outputs[0].default_value = LIT
        else: q.inputs[0].default_value = (*HZ, 1)
    C_NIGHT.hide_render = LIT == 0; bpy.data.lights['StreetSpot'].energy = LAMP_; sc.view_settings.exposure = EXP

if TOWERS: f_ = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'towers.py'); exec(compile(open(f_, encoding='utf8').read(), f_, 'exec')); sys.exit(0)

TEST = '--test' in ARGS; W = int(opt('width', 960 if TEST else 4096)); cd = bpy.data.cameras.new('Eye'); co = bpy.data.objects.new('Eye', cd); sc.collection.objects.link(co); sc.camera = co; cd.clip_start, cd.clip_end = .05, 9000
R = sc.render; R.engine = 'CYCLES'; y = sc.cycles; y.device = 'CPU'; y.samples = int(opt('samples', 24 if TEST else 32)); y.use_adaptive_sampling = True; y.adaptive_threshold = .03; y.use_denoising = True; y.max_bounces = 4; y.transparent_max_bounces = 6; y.caustics_reflective = y.caustics_refractive = False; y.sample_clamp_indirect = 6
R.resolution_percentage = 100; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; R.image_settings.file_format = 'PNG'
def shot(name, T, at, back=False):
    f = os.path.join(OUT, name + '.jpg')
    if os.path.exists(f): print('kept', f); return
    set_time(T); co.location = (at[0], at[1], 1.55)
    if TEST: cd.type = 'PERSP'; cd.lens = 20; co.rotation_euler = (math.radians(82), 0, math.pi if back else 0); R.resolution_x, R.resolution_y = W, W * 9 // 16
    else: cd.type = 'PANO'; cd.panorama_type = 'EQUIRECTANGULAR'; co.rotation_euler = (math.pi / 2, 0, 0); R.resolution_x, R.resolution_y = W, W // 2      # the middle looks out of the front, also in the rear set
    png = f[:-4] + '.part.png'; R.filepath = png; k = time.time(); bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(png); px = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(px)
    if T == 'night': px = px.reshape(-1, 4); px[:, :3] = px[:, :3] ** .74 + np.array([5, 7, 12], np.float32) / 255; px = px.clip(0, 1).ravel(); im.pixels.foreach_set(px)      # moonlight: trees must not be plain black
    im.filepath_raw = f; im.file_format = 'JPEG'; im.save(quality=90); bpy.data.images.remove(im); os.remove(png); print('DONE', name, round(time.time() - k), 's', flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'outside.blend'), compress=True)
rear = [float(v) for v in opt('rear').split(',')] if opt('rear') else None; pre = 'test-' if TEST else ''
for T in opt('times', 'morning,afternoon,evening,night').split(','):
    shot(pre + T, T, EYE)
    if rear: shot(pre + 'rear-' + T, T, rear, True)
print('FINISHED', flush=True)

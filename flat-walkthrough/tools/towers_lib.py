"""Reads project.json (see references/project-file.md) and works out the towers, the camera circle and the best angle for each tower.
Used by blender/towers.py (inside Blender) and tools/site.py, so the pictures and the page always agree. No extra packages.
Frame: the plan of the first flat. +X to the right, +Y out of its front, its floor at z = 0."""
import json, math, os
OUTWARD = {'front': (0, 1), 'back': (0, -1), 'right': (1, 0), 'left': (-1, 0)}

def load(path):
    path = os.path.abspath(path); base = os.path.dirname(path); J = json.load(open(path, encoding='utf-8-sig')); J['base'] = base
    J['flat_path'] = os.path.join(base, J['flat']); F = json.load(open(J['flat_path'], encoding='utf-8-sig'))
    J['ground'] = G = -float(F.get('height_above_ground') or (int(F.get('floor') or 3) * 3.05 + .6))      # the same rule as outside.py
    fl = J['floors']; bad = []
    for k in ('count', 'height', 'first'):
        if k not in fl: bad.append(f'floors.{k} is missing')
    P = J.get('facade')
    if P: P['path'] = os.path.join(base, P['picture'])
    T = J['towers'] = {}
    for i, b in enumerate(J['blocks']):
        x0, x1, y0, y1 = b['rect']; n = OUTWARD[b.get('front', 'front')]; b['wide'] = W = x1 - x0 if n[0] == 0 else y1 - y0; b['deep'] = y1 - y0 if n[0] == 0 else x1 - x0; b['out'] = n
        if x1 <= x0 or y1 <= y0: bad.append(f'blocks[{i}].rect must be left, right, back, front')
        b['roof'] = G + fl['first'] + b.get('floors', fl['count']) * fl['height']; b['top'] = b['roof'] + 3
        if P:      # heights are read from the picture, at the scale of its own width
            first = J['blocks'][0]; w0 = first['wide']; b['mz'] = w0 / (P['right'] - P['left']) * b.get('scale', 1); b['mx'] = W / (P['right'] - P['left'])
            b['roof'] = G + (P['ground'] - P['roof']) * b['mz']; b['top'] = G + (P['ground'] - min([P['roof']] + [q[2] for q in P['parts']] + [q[2] for q in P.get('frames', [])])) * b['mz']
        tw = b.get('towers') or {}
        for name, (a, c) in tw.items():
            if name in T: bad.append(f'tower {name} is there twice')
            r = (a, c, y0, y1) if n[0] == 0 else (x0, x1, a, c); pad = [0, 0, 0, 0]; pad[{(0, 1): 3, (0, -1): 2, (1, 0): 1, (-1, 0): 0}[n]] = 1
            T[name] = dict(id=name, block=i, rect=list(r), box=[r[0] - pad[0], r[1] + pad[1], r[2] - pad[2], r[3] + pad[3]], top=b['top'], front=b.get('front', 'front'), floors=b.get('floors', fl['count']))
    if not T: bad.append('no towers in blocks')
    for i, f in enumerate(J.get('flats', [])):
        t = T.get(f['tower']); r = f['rect']
        if not t: bad.append(f"flats[{i}]: there is no tower {f['tower']}"); continue
        if r[0] < t['rect'][0] - 1.6 or r[1] > t['rect'][1] + 1.6 or r[2] < t['rect'][2] - 1.6 or r[3] > t['rect'][3] + 1.6: bad.append(f"flats[{i}] ({f['tower']}, {f['no']}) is outside its tower")
    for k, p in (J.get('ready') or {}).items():
        if '-' not in k or k.split('-')[0] not in T or not any(f['tower'] == k.split('-')[0] and k.split('-')[1].endswith(f['no']) for f in J.get('flats', [])): bad.append(f'ready: {k} does not match a tower and a flat')
    if bad: raise SystemExit('Mistakes in project.json:\n  ' + '\n  '.join(bad))
    camera(J); return J

def camera(J):
    N = J.setdefault('pictures', 72); c = J.setdefault('camera', {}); R = [b['rect'] for b in J['blocks']] + [p['rect'] for p in J.get('podium', [])]; G = J['ground']
    x0, x1, y0, y1 = min(r[0] for r in R), max(r[1] for r in R), min(r[2] for r in R), max(r[3] for r in R); H = max(b['top'] for b in J['blocks']) - G; far = math.hypot(x1 - x0, y1 - y0) / 2
    c.setdefault('mid', [(x0 + x1) / 2, (y0 + y1) / 2, G + .43 * H]); c.setdefault('r', max(H / 2 / .375, far / .55) + 1.05 * far); c.setdefault('eye', G + max(.74 * H, 62)); c.setdefault('lens', 30)
    T = list(J['towers'].values())
    def score(t, k):      # how much of the tower is seen from picture k; its front counts more
        w = math.pi / 2 + k / N * math.tau; E = (c['mid'][0] + c['r'] * math.cos(w), c['mid'][1] + c['r'] * math.sin(w), c['eye']); s = 0; a0, a1, b0, b1 = t['box']
        for side, n in OUTWARD.items():
            m = ((a0 + a1) / 2 + n[0] * (a1 - a0) / 2, (b0 + b1) / 2 + n[1] * (b1 - b0) / 2); d = (E[0] - m[0], E[1] - m[1]); cos = (d[0] * n[0] + d[1] * n[1]) / math.hypot(*d)
            if cos <= .05: continue
            L = (a1 - a0) if n[0] == 0 else (b1 - b0); seen = 0
            for i in range(7):
                u = (i + .5) / 7 - .5; p = (m[0] + (u * L if n[0] == 0 else n[0] * .05), m[1] + (u * L if n[1] == 0 else n[1] * .05))
                for z in (.15, .5, .85): q = (*p, G + (t['top'] - G) * z); seen += not any(hit(E, q, o) for o in T if o is not t)
            s += seen / 21 * L * cos * (1.35 if side == t['front'] else 1)
        return s
    def hit(E, q, o):
        lo, hi = 0, .999
        for j, (p0, p1) in enumerate(((o['box'][0], o['box'][1]), (o['box'][2], o['box'][3]), (G, o['top']))):
            d = q[j] - E[j]
            if abs(d) < 1e-9:
                if not p0 <= E[j] <= p1: return False
                continue
            a, b = sorted(((p0 - E[j]) / d, (p1 - E[j]) / d)); lo, hi = max(lo, a), min(hi, b)
        return lo < hi
    for t in T: t['k'] = J.get('best', {}).get(t['id']) if t['id'] in J.get('best', {}) else max(range(N), key=lambda k: score(t, k))
    first = next(iter(J.get('ready') or {}), T[0]['id'] + '-').split('-')[0]; J['start'] = J['towers'][first]['k']

def position(J, k):
    c = J['camera']; w = math.pi / 2 + k / J['pictures'] * math.tau; return (c['mid'][0] + c['r'] * math.cos(w), c['mid'][1] + c['r'] * math.sin(w), c['eye'])

if __name__ == '__main__':
    import sys; J = load(sys.argv[1]); print('ground', J['ground'], 'camera', J['camera'], 'start', J['start'])
    for t in J['towers'].values(): print(t['id'], 'top', round(t['top'], 1), 'best picture', t['k'], 'box', [round(v, 1) for v in t['box']])

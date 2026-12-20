"""Puts the pictures of the towers and the finished flats together into one page.
python site.py project.json --pictures <folder made by towers.py> --out <site folder> [--draft]      --draft fills missing pictures with the nearest test picture
The result opens by double click: <site folder>/index.html"""
import json, os, re, shutil, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import towers_lib
A = sys.argv[1:]; opt = lambda k, d=None: A[A.index('--' + k) + 1] if '--' + k in A else d
J = towers_lib.load(A[0]); pics, out = opt('pictures'), os.path.abspath(opt('out', 'site')); os.makedirs(os.path.join(out, 'around'), exist_ok=True); N = J['pictures']
have = {int(m[2]): os.path.join(pics, f) for f in sorted(os.listdir(pics), reverse=True) if (m := re.fullmatch(r'(round|test)-(\d+)\.jpg', f)) and (m[1] == 'round' or '--draft' in A)}
for f in os.listdir(pics):
    if (m := re.fullmatch(r'round-(\d+)\.jpg', f)): have[int(m[1])] = os.path.join(pics, f)
miss = [k for k in range(N) if k not in have]
if not have or (miss and '--draft' not in A): sys.exit(f'{len(miss)} of {N} pictures are missing in {pics}. Run towers.py again, or use --draft.')
size = 0
def pack(a, b, w):
    global size; im = Image.open(a).convert('RGB'); im = im.resize((w, w * 10 // 16)) if im.width != w else im; im.save(b, quality=82, method=5); size += os.path.getsize(b)
for k in range(N): near = min(have, key=lambda q: min(abs(q - k), N - abs(q - k))); pack(have[near], os.path.join(out, 'around', f'{k:02d}.webp'), 1600)
c = os.path.join(pics, 'close.jpg'); pack(c if os.path.exists(c) else have[min(have, key=lambda q: abs(q - J['start']))], os.path.join(out, 'around', 'close.webp'), 3840 if os.path.exists(c) else 1600)
ready = {}
for n, p in (J.get('ready') or {}).items():
    w, rest = n.split('-', 1); f = next(q for q in J['flats'] if q['tower'] == w and rest.endswith(q['no'])); src = os.path.join(J['base'], p); src = os.path.join(src, 'index.html') if os.path.isdir(src) else src
    if not os.path.exists(src): sys.exit(f'{n}: the page {src} is not there. Build the flat first.')
    if os.path.commonpath([os.path.abspath(src), out]) == out: url = os.path.relpath(src, out).replace('\\', '/')
    else: to = os.path.join(out, 'flats', n.lower()); shutil.rmtree(to, ignore_errors=True); shutil.copytree(os.path.dirname(src), to, ignore=shutil.ignore_patterns('test', '*-3d.html')); url = f'flats/{n.lower()}/{os.path.basename(src)}'
    ready[n] = dict(w=w, f=int(rest[:-len(f['no'])]), no=f['no'], rect=f['rect'], page=url)
D = dict(pictures=N, camera=J['camera'], start=J['start'], ground=J['ground'], floors=J['floors'], towers={t['id']: {k: t[k] for k in ('box', 'top', 'front', 'floors', 'k')} for t in J['towers'].values()}, flats=J.get('flats', []), ready=ready,
         wing=J.get('wing', 'Tower #'), wingWord=J.get('wing', 'Tower #').replace('#', '').strip().capitalize(), frontWord=J.get('front_word', 'Road side'), note=J.get('note', "Artist's impression, not an offer. The surroundings and everything not shown on the plans are assumed."))
t = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'engine', 'tower', 'index.html'), encoding='utf8').read(); esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;')
open(os.path.join(out, 'index.html'), 'w', encoding='utf8', newline='\n').write(t.replace('/*TITLE*/', esc(J['title'])).replace('/*DATA*/', json.dumps(D, ensure_ascii=False).replace('<', '\\u003c')))
print(f"{out}: {N} pictures, {size / 1e6:.1f} MB, {len(ready)} flat(s) to walk through" + (f', DRAFT: {len(miss)} pictures are stand-ins' if miss else ''))

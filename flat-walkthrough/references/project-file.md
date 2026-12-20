# project.json: all towers of a project

Used by `blender/towers.py` (pictures), `tools/site.py` (website) and `tools/towers_lib.py` (checks). All places are in metres in the plan of the **first flat** (`flat`): right is +, the front is +, its floor is 0. So turn and shift the site plan until that flat lies on its own plan.

```jsonc
{
 "title": "Project name", "wing": "# wing",                // how a tower is called; # becomes its letter. Default "Tower #"
 "flat": "a-302/flat.json",                                // needs lat, lon, facing, floor or height_above_ground
 "note": "Artist's impression, not an offer. …",           // shown on the page: say what is assumed
 "front_word": "Road side", "time": "evening",
 "floors": {"count": 32, "height": 3.05, "first": 7.2},    // first: height of the floor line of floor 1 above the ground (shops and parking are below it)
 "blocks": [                                               // one block = one building; twin towers are one block
  {"rect": [left, right, back, front], "front": "front", "shops": true, "towers": {"A": [0, 36], "B": [36, 72]}},
  {"rect": [-20, 6, -105, -30], "front": "right", "floors": 30, "towers": {"C": [-67, -30], "D": [-105, -67]}}
 ],
 "podium": [{"rect": [l, r, b, f], "height": 17}],         // parking floors with a garden on top
 "flats": [{"tower": "A", "no": "01", "rect": [0, 20, -12, 0], "type": "3 bedrooms"}, …],      // every flat of the typical floor
 "ready": {"A-302": "a-302/page"}                          // tower-floor+number: folder of its finished page (or an html file)
}
```
- `front`: the side of the block with its main front: `front`, `back`, `left` or `right` of the plan. The `towers` ranges run along that front.
- `shops`: shops at the bottom of the front. `floors`, `colour`, `accent` per block are optional.

**With the builder's picture of the front** (straight on, large; first block = the one in the picture). All numbers are pixels of the picture, measured from its left top corner:
```jsonc
 "facade": {"picture": "front.jpg", "left": 210, "right": 1180, "ground": 1700, "shops": 1500, "roof": 140,   // edges of the building; shops = line between shops and flats
  "parts": [[x0, x1, top, out], …],       // upright strips from left to right; out = metres in front of the wall (balconies 1 to 2, deep gaps below 0)
  "side": [1080, 1180, 200],              // one plain window strip (x0, x1, top): repeated on the ends of the towers
  "shop_span": [205, 1185], "frames": [[x0, x1, y0, y1]], "posts": [[x, top]], "glow": 0.25}     // optional
```
Heights then follow from the picture; check `floors` against it: count the floors in the picture, `height` = their distance in pixels × metres per pixel.

Optional: `camera` (`mid`, `r`, `eye`, `lens`), `pictures` (72), `best` (`{"A": 4}`: number of the picture that shows a tower best). Normally these are worked out. If a neighbour hides the towers in a test picture, copy the camera that `towers_lib.py` prints and raise `eye`.

```
python -P tools/towers_lib.py project.json                                             # mistakes, and the camera
blender … -P blender/outside.py -- flat.json osm_map.json towers --towers project.json [--test]
.venv/Scripts/python.exe tools/site.py project.json --pictures towers --out site [--draft]
node tools/site-test.mjs site/index.html
```
Limits: straight towers along or across the plan; every floor of a tower has the same flats; the pictures show one time of day.

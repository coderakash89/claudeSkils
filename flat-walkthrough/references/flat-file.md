# The flat file (flat.json)

All lengths in metres. `u` runs to the right on the plan, `v` runs up the plan towards the **front** (the side with the main balcony or road). Turn the plan so that the front is at the top. The zero point can be anywhere; the outer left wall at u = 0 is handy. Centimetre accuracy is enough.

## How walls are made
You do not draw walls. `outline` is the whole flat with its outer walls, as rectangles that may touch or overlap. `rooms` are the clear inside spaces. **Everything inside the outline that is not a room or a void is solid wall.** So:
- the gap between two rooms is the wall between them: leave exactly the wall's thickness
- two rooms whose edges touch have no wall between them (passage and living room, entry and living room)
- a lift shaft, duct or open-to-sky hole inside the outline goes into `voids`, or it becomes solid wall
- an L-shaped room is two rooms that touch. Give the small part type `passage` or `entry`
- keep the outline tight, or walls get too thick. The checker complains when an opening sits in a wall thicker than 60 cm

Measure from the printed room sizes, not from the picture. Start in one corner and add: wall, room, wall, room. The sums must agree with the plan's total length; if they do not, a wall is wrong.

## Fields
```jsonc
{
 "title": "Flat B-904", "subtitle": "2 bedrooms, to scale from the plan", "key": "b904",        // key: name under which a browser keeps the design
 "facing": 200,                           // compass direction out of the front: 0 north, 90 east, 180 south
 "lat": 18.5, "lon": 73.8, "tz": 5.5, "floor": 9, "height_above_ground": 28,                     // all optional
 "heights": {"ceiling": 2.74, "door": 2.1, "sill": 0.9, "head": 2.1, "slider": 2.4, "vent_sill": 1.5, "vent_head": 2.1, "rail": 1.06, "parapet": 1.1},   // only the known ones
 "sources": {"rooms": "plan", "walls": "plan", "doors": "plan", "windows": "plan", "kitchen": "plan", "bath": "assumed", "ceiling": "user", "facing": "user"},
                                          // plan | user | assumed, for each height above and for: rooms walls doors windows kitchen bath facing floor view. Missing means assumed
 "outline": [[left, right, back, front], …],
 "voids": [[left, right, back, front], …],
 "rooms": [{"name": "Kitchen", "type": "kitchen", "plan_size": "3.35 × 2.68 m", "rect": [0.2, 3.55, 0.2, 2.88],
            "label": "shown name, if different", "stand": [u, v], "look": [u, v, height], "tour": false, "open": true, "open_sides": ["front", "left"], "head": "left"}],
```
Room types: `living dining kitchen master bedroom kids study toilet wardrobe passage entry balcony utility store pooja`. `open`: nothing above (terrace). `open_sides`: sides of a balcony with a railing; without it, the side opposite its door is open; `[]` means walls all round. `head`: side of the bed's head, for fans and ACs. `stand`/`look`: first view of the room; normally automatic.

```jsonc
 "openings": [{"kind": "door", "main": true, "name": "main", "dir": "v", "span": [3.2, 4.2], "at": 0.1, "hinge": "a", "swing": "+", "sill": 0.9, "head": 2.1, "panes": 2}],
```
- `kind`: `door`, `opening` (no door), `sliding-door` (wooden), `slider` (glass balcony door), `window`
- `dir`: the direction the wall runs, `u` (left-right) or `v` (up-down). `span`: from and to along it. `at`: any point inside the wall's thickness on the other axis
- exactly one door has `"main": true`, on the outside of the flat. The lobby is built in front of it
- `hinge`: `a` is the smaller end of the span, `b` the larger. `swing`: `+` opens towards larger u or v. Both are chosen automatically; compare with the plan
- `slider`: `open` is `a` or `b`, the end that stands open. `sliding-door`: `"glazed": true` for frosted glass
- `frosted`, `curtain` (`false` for none), `frame` (`false` for no frame)

```jsonc
 "low_walls": [{"rect": [0.2, 3.55, -1.3, -1.2], "height": 1.1, "slats": true}],      // parapet; slats: wooden strips up to the ceiling
 "kitchen": {"room": "Kitchen", "layouts": [{"id": "L", "name": "L-shape",
    "runs": [{"side": "left", "from": 0.2, "to": 2.8, "depth": 0.6, "hob": 1.9, "sink": null, "uppers": [[0.25, 1.4]]}], "island": [left, right, back, front]}]},
 "bath": [{"room": "Common toilet", "basin": {"side": "right", "at": 2.0}, "wc": {"side": "left", "at": 1.25}, "shower": {"side": "back", "at": 4.9, "glass": [l, r, b, f]}, "tub": [l, r, b, f]}],
 "utility": {"room": "Utility", "side": "left", "from": -1.2, "to": -0.05, "sink": -0.6},
 "pendant": [u, v],
```
`side` is `front`, `back`, `left` or `right` of that room. `from`, `to`, `at`, `hob`, `sink` run along that wall, in plan metres (not from the room's corner). Several kitchen layouts give the user a choice in the page; the first one is shown.

```jsonc
 "furniture": "auto",
```
Automatic furniture keeps doors and the way through every room free. To place pieces by hand, give a list for the whole flat: `{"t": "sofa", "room": "Living", "side": "left", "at": 5.2, "off": 0.04, "turn": 0}` (against a wall) or `{"t": "dining", "at": [u, v], "r": 90}`. An easy way: build with `auto`, rearrange in the page, download, then build with `--design`.

Useful `t`: `sofa two arm coffee rug media tv lamp side plant plantS` · dining `dt2 dt4 dtr4 dt4l dt6 dto6 dtr6 dtb dt8` · beds `bedM bed2 bed3`, bedside `bsM1 bs2a`, `rugM rug3` · `ward2 ward3 wardW cup2 cup4 cupk dresser shelf` · study `studyc studyk study study2` · kids `tent ktable bag` · kitchen `fridge kfr1 kfr2 kmicro kdish kpure` · `washer kwash kwplace shoe`.

```jsonc
 "finish": {"name": "Use the builder's finish", "note": "Colours from the sample flat.", "wall": "#d6d3cb", "walls": {"Bedroom 2": "#c9d6cf"},
    "slab": {"Master toilet": "panda"}, "floor": {"bed": "oak", "liv": "cream", "rooms": {"Balcony": "deck"}},
    "kitchen": {"base": "taupe", "top": "taupe", "count": "taupe", "splash": "taupe", "hand": "black"}, "sofa": "#b9ab97"},
 "entry": {"plate": "Name on the door", "number": "B - 904", "floor": "9"},
 "view": {"picture": "view.jpg", "note": "What the picture is, and its credit."},
 "neighbour_floors": {"123456789": 9}, "neighbour_colours": {"123456789": ["#c9b79a", "#6b3a22"]},       // map id of a building: floors; wall and accent colour from a photo
 "site": {"main_road": "Station Road", "floors": 22, "plot": [left, right, back, front],                  // for the realistic view; all optional
          "blocks": [{"rect": [l, r, b, f], "floors": 22}, {"rect": [l, r, b, f], "from": -3, "to": 60, "colours": ["#cbc8c2"]}]}
}
```
- marble (`slab`): `panda patagonia smoke forest` · floors: `oak walnut ash grey herring ivory marble slate cream deck stone`
- cabinets (`base`, `top`): `white cream sage forest navy blue blush grey charcoal red glossw oak walnut taupe` · counter: `taupe granite quartz marble grey terrazzo brown wood` · tiles (`splash`): `none taupe subway green blue marble moroccan terrazzo black` · handles: `black steel brass copper`
- one picture for each time of day, and a second set for rooms that look out at the back, instead of `picture`:
  `"view": {"pictures": {"morning": "outside/morning.jpg", "afternoon": …, "evening": …, "night": …}, "rear": {"rooms": ["Kitchen", "Utility"], "pictures": {"morning": "outside/rear-morning.jpg", …}}, "note": "…"}`. Times left out are worked out from the morning picture
- `site` (used by `blender/outside.py`): `main_road` is the name on the map; `floors` of the own building, for its shadow; `plot` is the project's land; `blocks` are other towers of the project that are not on the map (`floors`), or a plain wall close to the windows (`from`, `to` in metres above the flat's floor)
- the view picture is a full 360° picture, twice as wide as high; its middle looks straight out of the front

## Common mistakes
- Room sizes on plans are often width × depth of the drawing as printed. If you turned the plan, swap them in `rect`. The checker accepts both orders.
- Feet and inches: 10'6" is 3.20 m. Write metres in `plan_size`.
- A main door that opens into a room next door: the outside of that wall is inside the outline. Cut the outline back.
- Toilets between rooms: check the WC and basin against the plan's symbols and the door's swing.

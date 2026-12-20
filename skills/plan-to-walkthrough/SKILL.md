---
name: plan-to-walkthrough
description: Turns a flat's floor plan (PDF, picture or measurements) into a 3D web page that a buyer can walk through - no Blender needed. The page has the Full tour, walk in from the lift, day to night light, moving and adding furniture, room themes, tiles, kitchen looks, fans and ACs. Use for "make a 3D walkthrough from this plan", "create the three.js page for this flat", "2BHK/3BHK plan to 3D", or a new flat for a builder. For photoreal pictures, a real window view from the map, or a flat that already exists as a 3D file, use blender-walkthrough.
---

# Floor plan to 3D walkthrough

Engine folder (call it `$FW`): `D:\workspace\skills\flat-walkthrough`. Every feature lives in `$FW\engine` and is the same for every flat. **The only thing you write for a new flat is one file of measurements, `flat.json`.** Never edit the engine for one flat, and never rewrite its features: if the engine lacks something, say so and ask before changing it, then run the tests on both examples.

Work in a new folder for each flat: `D:\workspace\flats\<flat-name>\` (D:, because C: is nearly full). Never change `D:\workspace\apartment_2bhk`: it is an older, finished project.

Speak plain, simple language to the user. No jargon in questions or results.

## 1. Read the plan first

Open the plan. For a PDF, make large pictures of the page and of each area (four parts are left, top, right, bottom, from 0 to 1):
```
$FW\.venv\Scripts\python.exe $FW\tools\plan.py plan.pdf part.png 1 0.38 0.02 0.65 0.30 2000
```
On such a picture, lengths follow from one printed size: metres per pixel. Use it for doors, windows and walls; printed sizes always win.

 Write down every size, door, window, balcony, shaft and the scale. Two different numbers for one wall, or a number you cannot read: note it, do not guess silently.

## 2. Ask, in one message

Ask only for what the plan does not show. Show the default, so that "use defaults" is a full answer. Mark what you found on the plan.

| Ask | If not given |
|---|---|
| Wall thickness, outside and inside | from the plan; else 20 cm outside, 12 cm inside |
| Ceiling height (floor to slab) | 2.74 m (9 ft) |
| Door height | 2.10 m |
| Window: height of the sill, and of the top | 0.90 m and 2.10 m |
| Balcony door height | 2.40 m |
| Bathroom window: sill and top | 1.50 m and 2.10 m |
| Balcony railing height | 1.06 m |
| Which way the flat faces (or the north arrow) | unknown: sunlight is then only an example |
| Floor number, and a map pin of the building | unknown: an example view is shown outside the windows |
| A real photo of the view: a 360° or drone photo at that floor is best | none |
| Tiles, wall colours, marble, kitchen colours | the neutral designer finish |
| Name plate, flat number | left empty |

Also ask which rooms are children's rooms if the plan says only "Bedroom". If the user gives no answer, go on with the defaults.

Put each value's origin in `sources`: `plan`, `user` or `assumed`. The page's Save tab and the 2D drawing list the assumed ones. Never present an assumed number as a real one.

## 3. Write `flat.json`

Read `$FW\references\flat-file.md` (fields, names, how to measure) and look at `$FW\examples\2bhk\flat.json` for the pattern. Flats made earlier are in `D:\workspace\flats`; each has its own `flat.json`. Keep each size printed on the plan in `plan_size`, so the checker can compare it.

## 4. Check, then show the 2D drawing

```
node $FW\tools\check.mjs flat.json
```

Correct every MISTAKE. Read every NOTE and fix it or explain it. Then open `plan-check.png` yourself and compare it with the plan, room by room: door positions, which way doors open, windows, the kitchen counter, the WC, shafts, wall thickness.

**Show the user `plan-check.png` and wait for their yes before building the 3D page.** Ask them to check walls, doors, windows and sizes. This is the cheapest moment to find a mistake.

## 5. Build and test

```
node $FW\tools\build.mjs flat.json --out page
node $FW\tools\test.mjs page\index.html
```

The test opens the page without a window, visits every room, presses the main buttons and checks the Full tour. Look at the pictures in `page\test` yourself: `1-plan`, every `2-…` room and the `3-…` pictures. Fix problems in `flat.json`:
- A room the tour misses: furniture or a door blocks the way. Set `furniture` by hand for that room, or change a door's swing.
- A dull first view of a room: give the room `stand` and `look`.
- A bare room: no wall was free. Place furniture by hand.

`page\index.html` is for publishing. `page\<title>-3d.html` is one file to send by WhatsApp or email; it works without internet.

## 6. Hand over

Show a few pictures and say: what came from the plan, what was assumed, and that the lobby, the furniture and an example view are only illustrations. The user can now furnish the flat in the page; their changes are kept in their browser, and **Save → Download HTML file** gives them a copy with the design inside.

Publish only after the user says yes: `publish_files` with `index.html`, and the files in the folder `views` if there is one, under the same paths. Artifacts start private; the user shares them. Never put a family's name on a public page without asking.

## Later changes

- Walls, doors or sizes change: edit `flat.json`, then steps 4 and 5 again. The design a user saved in the browser stays as long as `key` (or the title) stays the same.
- To start the page with a design the user made: `build.mjs flat.json --design <their downloaded page>`.
- A talking tour video: the user records the Full tour with a screen recorder. Voice: Indian English, sales tone, sizes only from the plan.
- Photoreal pictures, a realistic window view for morning, afternoon, evening and night, own furniture from Blender: use the `blender-walkthrough` skill.

## Limits to tell the user when they matter

Walls must be straight, along or across the plan; slanted and round walls become steps. One level only, so no duplex stairs. Sizes are as good as the plan. It is an illustration for sales, not a construction drawing.

---
name: blender-walkthrough
description: Uses Blender together with the 3D web walkthrough of a flat. Makes the three.js walkthrough page from a builder's existing 3D file (Blender, FBX, GLB, OBJ, USD), puts furniture modelled in Blender into the page, makes photoreal pictures or a photoreal walk video of a flat (with the furniture and themes the client chose in the page), and makes the real window view from a map pin. Use for "create the walkthrough from this Blender file", "photoreal pictures of this flat", "put this Blender sofa in the page", "real view outside the window". For a flat that exists only as a floor plan, start with plan-to-walkthrough.
---

# Blender and the 3D walkthrough

Engine folder (call it `$FW`): `D:\workspace\skills\flat-walkthrough`. Blender: `D:\Software\Blender Foundation\Blender 5.3\blender.exe` (call it `$BL`). Run Blender in the background (`-b`). The user may have their own Blender window open: never close it, save over its file or change it. Open a user's `.blend` only to read; write to new files in `D:\workspace\flats\<flat-name>\`. Keep everything on D:. Never change `D:\workspace\apartment_2bhk`.

The web page and the photoreal file are both made from the same `flat.json`, so they always agree. Find the job:

| The user has / wants | Do |
|---|---|
| A 3D file of the flat, wants the web page | A |
| Furniture from Blender in the page | B |
| The real view outside the windows | C |
| Photoreal pictures or video | D |

## A. A 3D file to the web page

The page is rebuilt from measurements, not by converting the file. That is what keeps walking, doors, fans, ACs, room themes, tiles and furniture checks working; a converted file would be only a fixed model.

1. Measure:
   ```
   & $BL -b --factory-startup -P $FW\blender\measure.py -- <model file> measure
   node $FW\tools\shot.mjs measure\slices.svg measure\slices.png
   ```
   Check the printed SIZE. A flat 9,000 "m" wide is in millimetres: `--scale 0.001` (feet 0.3048, inches 0.0254). If the floor is not at 0, give `--floor`. If the file holds a whole building, cut out one flat with `--box u0,u1,v0,v1`.
2. Look at `slices.png`: gold is the cut at 0.4 m, blue at 1.2 m, green at 2.25 m. A gap in gold, blue and green is an opening; a gap in gold and blue only is a door; a gap in blue with gold running through is a window. `walls.json` gives the exact faces. Turn the plan so that the balcony or main front is at the top.
3. Ask the questions of the `plan-to-walkthrough` skill, step 2, that the 3D file does not answer. Read its SKILL.md and go on from its step 3: `flat.json`, 2D drawing, the user's yes, build, test. Use `"sources": {"rooms": "plan", …}` for measured values and say in the notes that they came from the 3D file.

## B. Blender furniture into the page

Each collection becomes one piece, in metres, standing on z = 0, front towards -Y.
```
& $BL -b furniture.blend -P $FW\blender\pieces.py -- pieces.json --collections "Green armchair,Temple"
node $FW\tools\build.mjs flat.json --out page --pieces pieces.json
```
The pieces appear under Furniture → Add furniture and can be moved, turned and checked like the others. Plain colours go over, pictures on the surface become one colour. Tell the user if a piece is above 20,000 triangles: it slows phones. Check the licence of bought or downloaded models before they go on a public page.

## C. The real view outside the windows

Best first: (1) a 360° photo or drone panorama taken at that floor, whose centre looks straight out of the front; put it in as `"view": {"picture": "view.jpg", "note": "…"}`. (2) A view built from the map:

Needed in `flat.json`: `lat`, `lon` (from the Google Maps pin), `facing`, `floor` (or `height_above_ground` in metres).
**Ask first: the next command sends the position of the building to openstreetmap.org.**
```
node $FW\tools\map.mjs flat.json
& $BL -b --factory-startup -P $FW\blender\view.py -- flat.json osm_map.json view --width 4096 --samples 64
```
Open `view\view.jpg`: the middle looks out of the front. Compare it with what the user knows of the place: main road on the correct side, big towers where they should be. Heights of most buildings are estimates; set known ones with `"neighbour_floors": {"<map id>": 9}`. Then add to `flat.json`
`"view": {"picture": "view/view.jpg", "note": "The view outside is a model made from map data © OpenStreetMap contributors. Building heights are partly estimated."}` and build the page again. The credit line is required by the map's licence. New buildings may be missing; say so.

(3) Without a pin, the example view stays and the page says that it is not the real view.

## D. Photoreal pictures and video

1. Choose the design: either the built `page\index.html`, or the page the client downloaded with **Save → Download HTML file** after furnishing it. The second one brings their furniture, colours, themes, fans and ACs along.
2. ```
   node $FW\tools\export.mjs <page.html> --out blender
   & $BL -b --factory-startup -P $FW\blender\build.py -- blender blender\flat.blend --view view\view.blend
   ```
   Without a map view, use `--picture <360 picture>` (the example is `$FW\engine\src\view.jpg`). `--hour 16` moves the sun.
3. Test small, then look at each picture: `& $BL -b blender\flat.blend -P $FW\blender\render.py -- pictures\test --size 800x450 --samples 48`
4. Final: `--size 1920x1080 --samples 256`, or `--rooms "Kitchen,Master bedroom"`, and `--light evening`. Run it in the background. This laptop has no suitable graphics card: measure the time of one test picture and work out the total from it before promising anything.
5. Video: `--video "Walk in"` or `--video "Full tour" --from 1 --to 300` writes frames (frames already in the folder are skipped, so a stopped run goes on; use a new folder after a change); join them with ffmpeg at 30 frames per second. A whole tour is thousands of frames. On this laptop that is days, so offer Google Colab or the page's own Full tour with a screen recorder instead. `flat.blend` holds everything, so it can be uploaded to Colab as one file, but only after the user says yes.

The cameras, sun, lamps and furniture in `flat.blend` can be changed by hand in Blender. Save under a new name: `build.py` writes `flat.blend` new each time.

## Always

Say which values were measured and which assumed. Call photoreal pictures an artist's impression, not a photo of the finished flat. Publish or upload only after the user's yes.

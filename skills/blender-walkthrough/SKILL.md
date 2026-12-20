---
name: blender-walkthrough
description: Uses Blender together with the 3D web walkthrough of a flat. Makes the three.js walkthrough page from a builder's existing 3D file (Blender, FBX, GLB, OBJ, USD), puts furniture modelled in Blender into the page, makes photoreal pictures or a photoreal walk video of a flat (with the furniture and themes the client chose in the page), and makes a realistic window view (morning, afternoon, evening, night) from a map pin. Use for "create the walkthrough from this Blender file", "photoreal pictures of this flat", "put this Blender sofa in the page", "real view outside the window", "make the balcony view look natural". For a flat that exists only as a floor plan, start with plan-to-walkthrough.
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

Best first: (1) a 360° photo or drone panorama taken at that floor, whose centre looks straight out of the front: `"view": {"picture": "view.jpg", "note": "…"}`. Nothing looks more real. (2) The realistic view below, built from the map. Ordinary phone photos from the site cannot replace it, but they show the real colours and heights to copy. (3) Without a pin, the example view stays and the page says that it is not the real view.

**The realistic view: morning, afternoon, evening and night, and a second set for the kitchen side.** Real road and building positions, seen from the flat's own height, with sunlight worked out by Blender, balconies, plants, shops, trees, traffic and lit windows.

Needed in `flat.json`: `lat`, `lon` (from the Google Maps pin, on the flat's side of the building), `facing`, `floor` (or `height_above_ground` in metres).

1. **Ask first: this command sends the position of the building to openstreetmap.org.**
   ```
   node $FW\tools\map.mjs flat.json
   ```
2. Small straight pictures out of the front, about 30 seconds each:
   ```
   & $BL -b --factory-startup --python-exit-code 3 -P $FW\blender\outside.py -- flat.json osm_map.json outside_test --test --rear 2.0,-1.3
   ```
   `--rear u,v` is a point just outside the kitchen or dry balcony; leave it out if no room looks out at the back. Show the pictures to the user and ask: is the main road on the correct side? Which building stands opposite, how many floors, which colours? Is anything new missing?
3. Put the answers into `flat.json` (see `references\flat-file.md`): `neighbour_floors`, `neighbour_colours`, and `site` with the main road's name, the height of the own building, the project's land, and other towers of the project or a flat close behind the kitchen (`blocks`). The map does not know buildings that are not built yet; take them from the approved layout plan. Test again in a new folder.
4. Full size, in the background. Finished pictures are kept if the run stops:
   ```
   & $BL -b --factory-startup --python-exit-code 3 -P $FW\blender\outside.py -- flat.json osm_map.json outside --rear 2.0,-1.3
   ```
   Eight pictures took about 10 minutes each on this laptop. It must stay awake: during sleep the work stands still.
5. Add them to `flat.json` and build the page again:
   ```jsonc
   "view": {"pictures": {"morning": "outside/morning.jpg", "afternoon": "outside/afternoon.jpg", "evening": "outside/evening.jpg", "night": "outside/night.jpg"},
            "rear": {"rooms": ["Kitchen", "Utility"], "pictures": {"morning": "outside/rear-morning.jpg", …}},
            "note": "The view outside is an artist's impression made from map data © OpenStreetMap contributors. Building heights and looks are partly estimated."}
   ```
   `rooms` are the rooms that look out at the back. The credit is required by the map's licence.
6. Look out of every window and balcony at all four times. Then publish `index.html` **and every file in the folder `views`**, under the same paths (`views/evening.js`, …). The file `…-3d.html` already holds all of them. A copy the client downloads from the published page falls back to evening and night worked out from the morning picture.

The quick, simple model (one morning picture, about 10 minutes) is still there, and section D uses it behind the photoreal flat:
```
& $BL -b --factory-startup -P $FW\blender\view.py -- flat.json osm_map.json view --width 4096 --samples 64
```
It writes `view\view.jpg` and `view\view.blend`.

Always say what is real (positions from the map) and what is a guess (most heights, colours, trees, cars). The view is a picture: cars do not move, and near things do not shift while walking along the balcony. `lat`, `lon`, the map file and `site` show where a real home is: keep them out of any public place.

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

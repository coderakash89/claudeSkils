# Flat walkthrough skills for Claude Code

Three skills turn a floor plan into a 3D website a buyer can walk through.

| Skill | What it does |
|---|---|
| `client-demo` | **Start here for a new client.** Asks its questions once, then goes step by step from the plan to the finished website: towers to go around, floors to pick, flats to walk through. Stops for your check after the walls, the furniture and the outside. |
| `plan-to-walkthrough` | Floor plan (PDF, picture or measurements) to a three.js walkthrough page. No Blender needed. |
| `blender-walkthrough` | A builder's 3D file to the same page, Blender furniture into the page, photoreal pictures, and a realistic window view made from a map for four times of day. |

## Install on a new Windows computer

You need Git, Node.js 24 or newer, Python 3.12 or newer, Chrome or Edge, and Blender 5.3 for the towers, the outside view and photoreal pictures.

```powershell
git clone https://github.com/coderakash89/claudeSkils.git D:\workspace\skills
powershell -ExecutionPolicy Bypass -File D:\workspace\skills\install.ps1
```

Other folders work too: `install.ps1 -Flats E:\flats -Blender "C:\...\blender.exe"`. Then open a new Claude Code session, attach a plan and write:

> /client-demo New client. Here are the plan and the brochure

## What is inside

- `agents/` the plan checker, a second pair of eyes for the walls.
- `skills/` the instructions Claude reads. Change them here, then run `install.ps1` again.
- `flat-walkthrough/engine/` all features of the page. The same for every flat.
- `flat-walkthrough/tools/` check, build and test.
- `flat-walkthrough/blender/` the Blender scripts.
- `flat-walkthrough/references/` `questions.md` what is asked at the start, `lessons.md` what we learnt so far, `project-file.md` how the towers are written down.
- `flat-walkthrough/references/flat-file.md` how one flat is described in `flat.json`.
- `flat-walkthrough/examples/2bhk/` a made-up flat to try.

Try it: `node flat-walkthrough/tools/build.mjs flat-walkthrough/examples/2bhk/flat.json --out page`

## Not in this repository

Real flats, plans and finished pages are private and stay on your own computer. Back them up elsewhere.

## Credits

three.js (MIT) and esbuild (MIT), installed by npm. The example window view is a model made from map data © OpenStreetMap contributors (ODbL). Example view: around Shaniwar Wada, Pune.

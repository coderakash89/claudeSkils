---
name: client-demo
description: The complete job for a builder or client, from a floor plan to the finished website - go around the towers, pick a floor, walk through the flat, real view outside the windows. Asks all its questions at the start, then works in phases and stops for the user's check after the walls, after the furnished flat, and after the outside test pictures. Start here for "new client", "I have a plan", "make the full demo", "build this project", "same as we did for the last flat", or when the user gives a plan, brochure or site photos of a building. For one single part only, such as just the page of a flat or just photoreal pictures, use plan-to-walkthrough or blender-walkthrough.
---

# Client demo: from a plan to the finished website

You lead the whole job. The user gives a plan and answers questions once; after that they only look at three checks and say yes or what is wrong. They do not want to sit and fix things, so find the mistakes yourself before each check.

Folders: engine `$FW` = `D:\workspace\skills\flat-walkthrough`. Project: `D:\workspace\flats\<client>\`. Keep everything on D:. How to do each part is in the skills `plan-to-walkthrough` (called PLAN below) and `blender-walkthrough` (BLENDER); read their SKILL.md when a phase needs them.

**Read `$FW\references\lessons.md` first, every time.** It holds the mistakes already paid for.

Plain, simple language to the user. No jargon.

## The phases

| | Phase | Ends with |
|---|---|---|
| 0 | Read everything, ask once | answers written down |
| 1 | Walls only | **CHECK 1: walls, doors, windows, sizes** |
| 2 | Finish and furniture | **CHECK 2: the furnished flat** |
| 3 | Outside: test pictures of the window view and of the towers | **CHECK 3: right roads, right neighbours, right towers** |
| 4 | Long run of pictures, website put together, tested | the finished website |
| 5 | Publish, learn | link, only after a yes |

Never start a phase before the check in front of it has a clear yes. A wrong wall found in phase 4 costs a day; in phase 1 it costs a minute. After a "no": correct it, run the phase's own checks again, show the same check again. Do not ask for approval anywhere else, except where a question is marked **ask first**.

Keep `PROJECT.md` in the project folder: what the files are, every answer and its origin (plan / user / assumed), the phase you are in, each yes with its date, what is still open. Update it at the end of each phase. When the user comes back in a new session ("go on with <client>"), read it and continue from there.

## Phase 0: read, then ask once

1. Make the project folder. Copy the user's files into `input\`. Open **all** of them before asking anything: plan, parking or site plan, brochure (look at every page for a front view, a typical floor plan, a finish list), photos. Open only files the user named.
2. Fill in the list in `$FW\references\questions.md` from the files. Cross out what is answered.
3. Send **one** message: what you found (flat, rooms, sizes, floors, towers), then only the open questions, numbered, each with its default. End by saying that "defaults" is a full answer. At most about 10 questions; leave out those that do not matter for this job.
4. Say which parts are possible with what they have (the table "What each file makes possible" in questions.md). The scope is everything that is possible, unless the user wants less.
5. Write the answers down. Missing answers take the default and are marked assumed. Do not ask again.

## Phase 1: walls only

1. PLAN steps 1 to 4: `flat.json` in `<client>\<flat>\`, with `"furniture": []`. `check.mjs` must show no MISTAKE.
2. Compare `plan-check.png` with the plan yourself, room by room.
3. Run the `plan-checker` agent with the paths of the plan, `flat.json` and `plan-check.png`. It has not seen your reasoning, so it catches what you have got used to. Tell it nothing about your doubts. Correct what it finds, or note why it is wrong; run it again after a correction. Go on when it reports no mistakes.
4. Build the bare flat (PLAN step 5) and look at the pictures.
5. **CHECK 1.** Show `plan-check.png` beside the plan, and the bare page. Ask them to look at: walls and room sizes, where each door is and which way it opens, windows and balcony, toilets and kitchen counter, the main door and the lobby outside it, which way is the road. List every assumed size. Wait for the yes.

Several flats or types: do all of them up to here before one common CHECK 1. A mirrored flat is a flat of its own.

## Phase 2: finish and furniture

1. Set `"furniture": "auto"`, finish, kitchen, name plate, lobby (shoe rack, lift doors) from the answers. A list of tiles from the builder: match each name to a surface.
2. Build, run `test.mjs`, look at every room picture. Nothing in front of a door or window, the tour reaches every room, no bare room, no piece inside a wall.
3. **CHECK 2.** A few pictures and the page. Ask about rooms, colours, anything missing. Wait for the yes. Small wishes later do not need a new check.

## Phase 3: the outside, small test pictures first

Needs a map pin. **Ask first** before `map.mjs`: it sends the building's position to openstreetmap.org.

1. Window view: BLENDER part C, steps 1 and 2 (`--test`, with `--rear` for the kitchen side).
2. Towers: write `project.json` (`$FW\references\project-file.md`). Place the towers from the site or parking plan, never by eye. `python -P $FW\tools\towers_lib.py project.json` finds mistakes and shows the best picture of each tower. Then 12 small pictures:
   ```
   & $BL -b --factory-startup --python-exit-code 3 -P $FW\blender\outside.py -- <flat.json> osm_map.json towers_test --towers project.json --test
   ```
3. Look at all of them yourself: no neighbour inside the project's land, no tower in a road, shops on the road side, the front not mirrored (read the name on it), no picture blocked by a building close to the camera.
4. Build the website now with these small pictures (`site.py … --draft`) so that the user can already go around, and run `site-test.mjs`.
5. **CHECK 3.** Show the window tests and the draft website. Ask: is the main road on the correct side? What stands opposite, how many floors, what colour? Are the towers in the right place, with the right names? Say what is guessed. Wait for the yes: the next step takes hours.

Without a pin: leave the window view as the example view and say so. Without a site plan or brochure: no towers; the flat's page is the result.

## Phase 4: long run, website, tests

1. Tell the user how long it takes and that the lid must stay open and the charger in. Ask the app to keep the computer awake if there is a tool for it. Run in the background, one Blender at a time, both continue after a stop:
   - window views, full size (BLENDER part C)
   - towers: the command above without `--test` into a **new** folder `towers`. 72 pictures at about 90 seconds each, plus one large one: about two hours
2. Put the views into `flat.json`, build the flat again, run `test.mjs`.
3. ```
   $FW\.venv\Scripts\python.exe $FW\tools\site.py project.json --pictures towers --out site
   node $FW\tools\site-test.mjs site\index.html
   ```
   Must end with "No problems found". Look at its pictures yourself.
4. Go through the list "Before you say finished" in lessons.md.
5. Tell the user the result: where to open it, what came from their files, what is assumed, what is not ready. One result, not a list of things for them to fix.

## Phase 5: publish and learn

- **Ask first** before publishing. `publish_files` with everything in `site`, private at first. Never publish a family name, a map pin, or a builder's internal plans or prices. A project without RERA approval and number is shown only to the builder, not to buyers.
- **Learn:** for every correction the user made and every fault you found late, add one line to `$FW\references\lessons.md`, in general words, without names or places of the client (the folder is in a public repository). If a correction means a question was missing, add it to questions.md. If it is about the engine, fix the engine once, run the tests of PLAN and `site-test.mjs`, and do not patch the single project. Tell the user in one line what was learnt. Run `install.ps1` if a SKILL.md changed. **Ask first** before pushing to GitHub.

## Extras, only when the user asks

Photoreal pictures or video, own furniture from Blender: BLENDER. Talking tour video: PLAN, "Later changes". AI-made realistic photos laid onto a room ("photo look"): only an experiment; it needs the furniture exactly where the photos show it and leaves patches where no photo looked.

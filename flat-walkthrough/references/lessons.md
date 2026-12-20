# Lessons learnt

Read this before every project. Add a line after every correction: what went wrong, and what to do instead. General words only: no client names, places or numbers of real flats. Delete a line when the engine makes the mistake impossible.

## Plan
- Check walls, doors and windows with the user before anything else. Everything later is built on them.
- Turned plans swap width and depth. Compare the long side of each room with the picture, not only the numbers.
- Look for what plans show only faintly: dry balcony wall, shafts, lift lobby, the beam or step at the balcony, where the main door really opens.
- What is outside the flat's own walls matters too: lobby, neighbour's door, stairs, lift. Buyers look there first.
- Never fill a gap with a silent guess. Mark it assumed and list it at the check.

## Flat
- The view must be the same through every opening: from the main door you already see the living room balcony. Test from the entry, not only from inside each room.
- Kitchen and dry balcony often look at the other side of the building. They need a view of their own (`--rear`).
- Offer choices the client will ask for at once: size of dining table, sofa, tiles, wall colours, lamps, time of day.
- Pictures from a fixed light look flat. Sun direction, warm and white lamps and surface textures make the biggest difference.
- A saved design in the user's browser differs from the original. Test with moved furniture too, not only with a fresh page.

## Outside
- Ask which building stands opposite, its floors and colour, before the long run. This is what the family recognises.
- Near things make the view believable: railings, plants, balconies, cars, shops, lit windows. Far things need only haze.
- Evening and night need lit windows and street lamps; at night lift the dark parts a little or trees turn into black holes.
- Always small test pictures first. Never start hours of pictures before the user has seen a small one.

## Towers and website
- One single view: go around the towers, point at a floor, click it, enter the flat. No separate front page and no second place to choose a floor.
- Only finished flats can be opened; mark them on the tower so that people see where to click. Everything else says "coming soon".
- The builder's own front picture laid on a simple 3D tower looks more real than a modelled front. Give balconies and roof frames some depth.
- Towers stand where the site plan puts them. Check on the plan which wing is which before writing names.
- Seen from outside, left and right are swapped compared with the plan when the front is at the top. Read the name board in the picture to see that it is not mirrored.
- A neighbour can stand between the camera and a low tower: look at all 12 test pictures, and raise the camera if needed.
- The small floor drawing must have the road side at the bottom, as seen from outside, like the tower beside it.
- Put draft pictures into the page at once so that the user can judge the steps while the sharp ones are made.

## Working
- Show the result in the place where the user will open it, and say exactly how to open it. After a change they need Ctrl + F5.
- Local and online versions differ until published again. Say which one was changed.
- The computer sleeps or the lid closes: long runs must continue where they stopped. Run only one Blender at a time; two take twice as long.
- Builders' plans, brochures, prices and family names never go to the public repository or a public page.

## Before you say finished
- [ ] The checks of the flat and of the website both end with no problems
- [ ] Looked at every picture of the tests, also the phone ones
- [ ] From the entry, living room, each bedroom, kitchen and dry balcony: the outside is right at all four times of day
- [ ] Every ready flat opens from the tower and from the list, and leads back
- [ ] Opened by double click, without a server
- [ ] No family name, private plan or price in it unless the user wants it
- [ ] The page says "artist's impression", and what is assumed
- [ ] No draft pictures left (`site.py` without `--draft` worked)

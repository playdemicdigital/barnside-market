# Barnside Market

A 3D arcade-idle farm market game for phones, built as a PWA with three.js.

Play it: https://playdemicdigital.github.io/barnside-market/

Drag anywhere to walk. Harvest crops by walking through them, carry them to the matching stall,
ring up customers at the counter, collect the cash and stand on a pad to build something new.
Build everything on a farm to open the next one on the level map.

## Adding a level

Add an entry to `LEVELS` in `js/levels.js` (copy an existing one). The file's header comment lists
what a pad can do. List the models the level needs in its `models` array.

Testing shortcut: on the level map, tap the title "Choose a farm" seven times to open every level.

## Layout

- `index.html` – page, HUD and styles
- `js/main.js` – game logic (world, customers, helpers, save, menus)
- `js/levels.js` – the levels: map, products, stations and the list of pads for each farm
- `js/menu.js` – the scrolling level map
- `js/nav.js` – grid pathfinding for customers and helpers
- `js/build.js` – built-in shapes (fences, pads, fallbacks for every model)
- `js/assets.js` – model list and loader
- `js/audio.js` – synthesised sound effects and the music player
- `audio/bgm.mp3` – background music (looped)
- `models/` – each model is a `.json` file of mesh numbers plus a `.jpg` texture
- `sw.js`, `manifest.webmanifest`, `icons/` – PWA install and offline support
- `vendor/` – three.js (MIT)
- `tools/` – scripts that turn `.glb` files into the format in `models/`

## Run locally

Any static file server works, for example `python3 -m http.server` in this folder.

## Adding or replacing a model

1. Put `name.glb` files in a folder.
2. `npm install @gltf-transform/core @gltf-transform/functions sharp`
3. `node tools/1-shrink-glb.mjs <glb folder> <tmp folder> name1 name2 ...`
4. `node tools/2-glb-to-mesh-json.mjs <tmp folder> <output folder>` (the output folder is emptied first, so
   use a scratch folder and copy the results into `models/`)
5. List the model in `MANIFEST` in `js/assets.js`.

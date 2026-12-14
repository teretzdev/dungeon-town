# The town square — Blender build export

Everything needed to rebuild, re-render and inspect the walled town-square diorama,
including the colossal founder statue whose head is a photogrammetry scan and whose
body is modelled procedurally.

## What is here

- `blender_town.py` — the whole scene: walls, gates, paving, fountain, houses, ruins,
  lights, camera and the pedestal. Run it to build the scene from nothing.
- `statue_body.py` — the founder's body (torso, legs, feet, arms, fists) and the cape.
- `statue_face.py` — puts the scanned head, beard and moustache on the body.
- `town_shots.py` — the two hero renders (Cycles).
- `town_plan.py` — the straight-down orthographic plan render.
- `face_shot.py` — the close-up of the statue.
- `town_glb.py` — exports the scene to glTF.
- `test_body.py`, `test_face.py` — quick four-shot harnesses used while sculpting.
- `blender_build.py`, `knot_layout.py`, `knot_v2.py`, `build_board.py`, `compare.py` —
  the earlier dungeon/level layout work.
- `assets/LeePerrySmith.glb` — the head scan (required by `statue_face.py`).
- `files/` — the finished models (`dungeon-town.blend`, `dungeon-town.glb`), every
  render as PNG and JPEG, and `index.html`, the gallery page that shows them all.
  `level-3d.html` is the interactive model viewer.

## Riverwatch — the Scrapring (web scene)

The town wall from the Riverwatch map rebuilt as a junkyard rampart of crushed
cars, and the yard inside it rebuilt as a settlement round a fighting bowl:
`index.html` at the repo root and the `src/` modules. `npm install` then
`npm run dev`. The same scene exports to `files/riverwatch-junkyard.glb` — open
`/export.html` on the dev server, or call `exportSiteGlb()` from `src/exportGlb.js`.
Both the gallery and the model viewer (`level-3d.html`, entry VI) show it.

### The settlement

Everything inside the walls is now cut into seven pieces. `src/plan.js` holds the
whole plan as plain numbers in metres — the bowl, six territories, the gate road
and the alley — and the tests check that every piece stands on the ground with
room to the wall and no overlaps.

- **The bowl** (centre 7, −16). A sunken sand pit 3.1 m down, ten tiers of welded
  benches, a scrap barrier, a champion gate on the gate-road side, four floodlight
  masts, bunting, braziers and a chalk odds tower. `src/arena.js`.
- **Bookmaker's Row** (south). Six payout windows under striped awnings, a barred
  cage, a chalk odds wall and queue rails.
- **The Exchange** (west). Five stalls: water and fuel, armoury, cookshop, parts
  trader and a clinic.
- **The Camp** (north-east). Tarps, cook fires and a water tower for the crews.
- **The Sump** (far south-west). A chained pump house at the end of the alley.
  These four are `src/market.js`.
- **The Thrill Yard** (east). A wheel of car rims, a shooting gallery, a dunk tank,
  a strength test and a small cage pit. `src/fair.js`.
- **The Crooked House** (north-west). A leaning shack of mirrors, a wonky tower
  and a slide, `src/funhouse.js`.
- **The showground** (south-east). A striped big top and a sideshow tent with a
  band of blacklight murals, a mirror tunnel with neon rings from Bookmaker's Row
  into the big top, and a crooked high bridge from the Crooked House over the
  gate road to the Camp. `src/showground.js`.

The funhouse is also the glue. A crooked covered midway runs all the way round the
bowl at 18.2 m, every bay leaning its own way, with mirrors, bunting, bare bulbs
and neon tubes; each territory opens onto it through a bent frame, and a long
crooked alley runs off it to the Sump. `src/settlement.js` lays the walkways and
the loose salvage, then calls the four builders and the showground, so no crane,
watchtower or spoil mound stands on the settlement. The showground is in
`src/showground.js`; the blacklight paint is `blacklightTexture` in
`src/textures.js`, and it stays bright because it is unlit.

### Blacklight and spooks

The funhouse territory is lit for blacklight. `src/spooks.js` stands a crew of
clowns round the bowl: nine figures in near-black suits with UV paint on them,
each with hollow eye sockets, a pin of cyan light in each eye, angry brows, drips
down the cheeks and a grin with fangs. Four more clowns are in front of the Crooked House, four walk
the midway, one waits at the gate arch, one is at the big top porch and the rest
are down the alley. Above the midway hang blacklit clown-face boards, and scrap
hoods hold violet tubes with a haze cone under them. Splashes of UV paint lie on
the boards below. The clown face over the Crooked House door is painted the same
way, and two bone boards with skulls stand where the alley meets the Sump. All of
it is unlit, so it keeps its colour in shade, and none of it casts a shadow. The
Tour button "blacklight" frames it.

### The two scenes

`/` is the base stronghold. `/?variant=war` is the war-party variant on the same
circuit: a .50 cal on every bastion, gun trucks in a laager and across three
gates, flamethrower trailers firing over the North Gate and the Old Bridge, and
three extra cranes. It has its own camera framing (42 m off the North Gate), its
own GLB and viewer entry VII. The base scene is untouched by the variant.

    /export.html?variant=war     # downloads riverwatch-warparty.glb
    /export.html?level=1         # downloads riverwatch-level.json
    /export.html?level=1&variant=war

The level file is the same place as plain data: the 44 wall corners, the gates
and towers in metres, every gun, flamer, truck and crane with its position and
facing, and the settlement plan under `settlement` — the bowl, each territory's
plot and yaw, and the doorway where it meets the midway.
`window.riverwatch.levelData` holds the same object in the live app.

### Views

Five camera presets: `3D` over the south-east corner, `Ring` from the sand,
`Midway` along the crooked walkway, `Show` over the tents and `Plan` straight
down. Four tour chips under them jump to one attraction each: the big tops, the
mirror tunnel, the high bridge and the funhouse.

### Assets

Stills are WebP at 2048×1536, about 1.8 MB for all eight. Both GLBs are texture-
and meshopt-compressed (`gltf-transform webp` then `meshopt`): 963 kB and 1.09 MB
against 5.2 MB and 7.0 MB raw. Each carries one 24 s loop, `riverwatch-loop`:
the flamethrower jets flicker, the crane jibs slew, and the baled cars on the
hooks swing. The live scene plays the same loop from `src/motion.js`, and the
3D viewer plays the baked clip with an `AnimationMixer`. The viewer registers `MeshoptDecoder` for that
reason; a plain `GLTFLoader` cannot open them. Blender needs 5.2 or later to
import a meshopt GLB, or the Compressed GLB Importer add-on on 4.2.

The build is seeded (`BaleField(seed)` plus a fixed stream per builder), so a
rebuild puts the same bales in the same colours, the same stalls in the same
plots and the same trucks in the same slots. `npm test` checks the circuit, the
gates, the moat offsets and the settlement plan.

## Rebuilding

Blender 4.2.3 was used. From this folder:

    blender -b -P blender_town.py
    blender -b files/dungeon-town.blend -P town_shots.py
    blender -b files/dungeon-town.blend -P town_plan.py
    blender -b files/dungeon-town.blend -P face_shot.py
    blender -b files/dungeon-town.blend -P town_glb.py

The first command writes `files/dungeon-town.blend`; the rest render or export from it.
Cycles CPU rendering; the hero renders take a couple of minutes each.

## Viewing the gallery

Open `files/index.html` in a browser. Serve the folder over HTTP if the GLB download
or the model viewer misbehaves from a local file:

    cd files && python3 -m http.server 3000

## Conventions

Wet carved limestone, stalactites, torchlight and haze; roofed houses, roofless ruins;
the statue is twice human scale on its plinth, facing local +Y.

## Credit

The founder's head is built on a head scan by Lee Perry-Smith (Infinite-Realities),
CC BY 3.0.

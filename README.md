# Blender builds

Two scenes live here: **the ring court** (newest) and **the town square**.

## Setup

Run `./setup.sh` once on a fresh machine. It installs Blender 4.2.3 into
`/tmp/blender` with a `bl` wrapper, plus the X libraries Blender needs in
`/tmp/sysroot`. It needs no root rights and stops early if the install works.
Use `bl` in place of `blender` in every command below.

## The ring court — battle map in 3D

A hand-drawn arena battle map rebuilt as a 3D diorama: a sunken amphitheatre of
thirteen stepped rows inside a walled precinct, with store wings, a garden and pool
suite, a north plaza and a gatehouse whose passage steps down into the bowl.

- `arena_lib.py` — material library (procedural limestone with ashlar joints, polar UV
  for the ring, cavity darkening, erosion displacement) and the mesh kit (walls with
  coping, seat bowl, stairs, columns, urns, barrels, crates, trees, rocks, puddles).
- `arena_scene.py` — the whole layout, lighting rig, cameras and materials.
  Run it to build the scene from nothing; it writes `files/arena-diorama.blend`.
- `arena_shots.py` — the renders. `-- quick` for 560 px previews, `-- full` for the
  finals, then name any of `hero bowl gate plan`. `-- hero2k` renders the single
  presentation hero (2048 px, 112 samples) to `arena-hero-2k.png`; `ARENA_RES` and
  `ARENA_SAMPLES` override its size and sample count.
- `arena_shots.py -- vtt` renders the tabletop map: straight down, framed on the
  precinct, 4096 px and 8-bit, so one 5 ft square is exactly 100 px.
- `arena_grid.py` — draws a uniform mid-grey grid over a top-down render, centred
  with equal margins (`arena-vtt.png` becomes `arena-vtt-grid.png`).
- `arena_jpeg.py` — turns a rendered PNG into a chat-sized JPEG (long edge 1400 px).
- `arena_glb.py` — exports `files/arena-diorama.glb` (flat palette, Draco).

    ./setup.sh
    bl -b -P arena_scene.py
    bl -b files/arena-diorama.blend -P arena_shots.py -- full hero bowl gate plan
    bl -b files/arena-diorama.blend -P arena_shots.py -- hero2k
    bl -b files/arena-diorama.blend -P arena_shots.py -- vtt
    bl -b -P arena_grid.py -- files/arena-vtt.png
    bl -b -P arena_jpeg.py -- files/arena-hero-2k.png files/arena-vtt.png files/arena-vtt-grid.png
    bl -b files/arena-diorama.blend -P arena_glb.py

Open `files/arena.html` for the stills, or `files/arena-3d.html` for the interactive
model viewer (`model-viewer`; serve the folder over HTTP so the GLB loads).

---

## The town square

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
- `files/` — the finished models (`dungeon-town.blend`, `dungeon-town.glb`,
  `arena-diorama.blend`, `arena-diorama.glb`), every render as PNG and JPEG, and
  `index.html` / `arena.html`, the gallery pages. `level-3d.html` and
  `arena-3d.html` are the interactive model viewers.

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

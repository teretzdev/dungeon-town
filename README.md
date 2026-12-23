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
  precinct, 4096 px, denoised and 8-bit, so one 5 ft square is exactly 100 px.
  Cycles skips the denoiser on border crops and OpenImageDenoise fails on a full
  4096 px frame here, so the map renders as four quarters; each quarter is a
  whole 2048 px frame with a half-size orthographic camera moved onto it.
- `arena_grid.py` — draws a uniform mid-grey grid over a top-down render, centred
  with equal margins (`arena-vtt.png` becomes `arena-vtt-grid.png`).
- `arena_jpeg.py` — turns a rendered PNG into a chat-sized JPEG (long edge 1400 px).
- `arena_compress.py` — writes a compressed JPEG copy of a tabletop PNG at the same
  4096 px, quality 92 without colour subsampling, so the 100 px grid stays lined up
  and the file fits upload caps (`arena-vtt.png` becomes `arena-vtt.jpg`). It needs
  Pillow: `python3 -m venv /tmp/vtools && /tmp/vtools/bin/pip install pillow`.
- `arena_glb.py` — exports `files/arena-diorama.glb` (flat palette, Draco).

    ./setup.sh
    bl -b -P arena_scene.py
    bl -b files/arena-diorama.blend -P arena_shots.py -- full hero bowl gate plan
    bl -b files/arena-diorama.blend -P arena_shots.py -- hero2k
    bl -b files/arena-diorama.blend -P arena_shots.py -- vtt
    bl -b -P arena_grid.py -- files/arena-vtt.png
    bl -b -P arena_jpeg.py -- files/arena-hero-2k.png files/arena-vtt.png files/arena-vtt-grid.png
    /tmp/vtools/bin/python arena_compress.py files/arena-vtt.png files/arena-vtt-grid.png
    bl -b files/arena-diorama.blend -P arena_glb.py

Open `files/arena.html` for the stills, or `files/arena-3d.html` for the interactive
model viewer (`model-viewer`; serve the folder over HTTP so the GLB loads).

## The quarry court — second battle map in 3D

A long walled precinct cut into a hillside: a sunken ring arena at the centre, a west
wing of rooms with a spiral stair, a gallery round the north of the ring, a hall along
the south, and a terraced quarry with two cave mouths on the east. It is a separate
build from the ring court and does not touch it.

- `quarry_scene.py` — the whole layout on the same kit (`arena_lib.py`); it writes
  `files/quarry-diorama.blend`. The site is 60 m by 30 m, the ring is 5.6 m to 9.8 m
  in radius and 2.9 m deep.
- `quarry_shots.py` — the renders, same modes as `arena_shots.py`: `-- quick`,
  `-- full`, `-- hero2k`, and `-- vtt` for the tabletop map. `vtt` writes 4096 by 2048
  at 48 samples, denoised, so one 5 ft square is exactly 100 px; it renders the same
  four saved quarter-frames as the ring court and joins them, so a stopped run resumes.
- `arena_grid.py`, `arena_jpeg.py` and `arena_compress.py` serve both scenes: the grid
  and the JPEG copies are made from the PNG, not from a second render.

    bl -b -P quarry_scene.py
    bl -b files/quarry-diorama.blend -P quarry_shots.py -- full hero bowl hall quarry plan
    bl -b files/quarry-diorama.blend -P quarry_shots.py -- hero2k
    bl -b files/quarry-diorama.blend -P quarry_shots.py -- vtt
    bl -b -P arena_grid.py -- files/quarry-vtt.png
    bl -b -P arena_jpeg.py -- files/quarry-vtt.png files/quarry-vtt-grid.png
    /tmp/vtools/bin/python arena_compress.py files/quarry-vtt.png files/quarry-vtt-grid.png

Open `files/quarry.html` for the stills and both tabletop maps.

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

Open `files/index.html` in a browser (it links to the ring court and the quarry court
at the top). Serve the folder over HTTP if the GLB download or the model viewer
misbehaves from a local file:

    cd files && python3 -m http.server 3000

The same gallery is public at https://dungeon-town-galleries-9p311o.freebuff.site
(the index page, both courts, the 3D viewer and the downloads). It is a Freebuff
site: the deploy manifest is `site/manifest.json`, the site id is in
`site/site-id.txt`, and `site/assets` holds links to the files the pages use.
The preview build is at https://dungeon-town-galleries-9p311o-preview.freebuff.site.

## Conventions

Wet carved limestone, stalactites, torchlight and haze; roofed houses, roofless ruins;
the statue is twice human scale on its plinth, facing local +Y.

## Credit

The founder's head is built on a head scan by Lee Perry-Smith (Infinite-Realities),
CC BY 3.0.

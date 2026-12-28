# Assets

Every model, texture, render and clip the build can use, with its path in the
repo. Paths are relative to the repo root. The pack keeps copies of the content
files in `CONTENT/`; the art stays in the repo.

## 1. The live park (Three.js, no image files)

The park draws its art in code. There is nothing to load.

| Art | Where it comes from |
| --- | --- |
| Ground, wall, rusted steel, canvas, bunting | `src/textures.js` (canvas textures, made at runtime) |
| Blacklight paint, klown faces, suits, cocoons | `klownTexture`, `klownSuitTexture`, `cocoonTexture`, `darkHarlequinTexture` in `src/textures.js` |
| Grand Top roof and lining | `vortexTexture`, `psycheTexture` in `src/textures.js` |
| Neon tents, signs, fake fronts | `neonTentTexture`, `signTexture`, `facadeTexture` |
| Cool World corner | `cartoonCityTexture`, `doodleTexture`, `checkerTexture`, `cartoonPanelTexture` |
| Sky, moon, stars | `duskSkyTexture` and `drawSky` in `src/textures.js` |

Benefit: the scene loads with no image request and no asset pipeline. Cost: the
look is code, so a new agent must read the texture code before it changes art.

## 2. Baked models (glTF, for viewers and other engines)

| File | Size | What it is |
| --- | --- | --- |
| `files/riverwatch-junkyard.glb` | 963 kB | The park, meshopt and WebP compressed. One 24 s clip, `riverwatch-loop`. |
| `files/riverwatch-warparty.glb` | 1.09 MB | The war-party variant of the same circuit. |
| `files/dungeon-town.glb` | - | Blender town-square diorama. |
| `files/arena-diorama.glb` | - | Arena bowl diorama. |

A plain `GLTFLoader` cannot open the compressed GLBs. Register
`MeshoptDecoder`. Blender needs 5.2 or later, or the Compressed GLB Importer
add-on on 4.2.

## 3. Stills (for a design doc, a store page or a canvas)

Park stills, 2048x1536 WebP, in `files/`:

- `riverwatch-junkyard-3d.webp` - the park from the south-east corner.
- `riverwatch-junkyard-plan.webp` - straight down.
- `riverwatch-junkyard-wall.webp` - the rampart.
- `riverwatch-dusk-3d.webp` - the park at dusk, blacklight on.
- `riverwatch-dusk-spook.webp` - the blacklight clowns at the Crooked House.
- `riverwatch-warparty-3d.webp`, `riverwatch-warparty-gate.webp`,
  `riverwatch-warparty-guns.webp`, `riverwatch-warparty-plan.webp`,
  `riverwatch-warparty-wall.webp` - the war variant.

Working screenshots, 24 files in `docs/shots/`: `park-midway-fixed.jpg`
(the Midway camera fix), `grand-top-inside.png`, and the scrapring set
(`scrapring-3d.png`, `scrapring-dusk` style views, `scrapring-plan.png`,
`scrapring-shut*.png` and so on). These are checks, not hero art.

The draft-room checks from the last session are in `docs/scratch/`
(`f3-room5.jpg`, `f3-room8.jpg`, `f-room1..10.jpg`).

## 4. The draft level

| Asset | Path |
| --- | --- |
| WorldSmith map PNG, 1228x1780, 10 rooms | `worldsmith/maps/riverwatch-scrapring-klown-keep-run.png` |
| Map settings and room links | `worldsmith/maps/README.md` |
| Session text, 5 scenes | `worldsmith/sessions/riverwatch-big-top-key.md` |

The draft level has no image art of its own. It reuses the park materials from
`makeMaterials()` in `src/materials.js` and four park builders: `buildGrandTop`,
`buildCrookedHouse`, `buildTeacupShop` and `buildShowTent`.

## 5. WorldSmith content copies

| File | What it holds |
| --- | --- |
| `worldsmith/parts.json` | 32 parts: id, name, kind, generator, anchor, size, odd-scale note, prompt, status. |
| `worldsmith/ATTRACTIONS.md` | Every attraction with place, size and what happens. |
| `worldsmith/generators/*.md` | One saved generator recipe per part (32 files). Four carry a live WorldSmith output. |
| `worldsmith/README.md` | How the part system works and its limits. |

`Export/CONTENT/` holds copies of `parts.json`, `ATTRACTIONS.md`, the session
text, the map PNG and both READMEs, so the pack reads on its own.

## 6. Audio

There are no audio files. `src/sound.js` makes the sound with WebAudio: a
filtered-noise crowd, a 16-note calliope loop, a bass line and a klaxon every
32 steps. Sound is off until the visitor presses S or the Sound button.

## 7. Credit and licence

- Repo: MIT, `LICENSE`.
- `assets/LeePerrySmith.glb`: head scan by Lee Perry-Smith
  (Infinite-Realities), CC BY 3.0. Used by the Blender town build only.
- WorldSmith text and images: made on worldsmith.io, use follows that site's
  terms.
- No film art is copied. The tone is a reference, not a source.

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

The funhouse end is dark on purpose. A black canopy of near-black board and a
near-black floor run over that stretch of the midway. The Crooked House itself is
painted black with neon checks, its roof is a night-striped tent, and the frames
and roofs of its door run are dark too. The clowns under it are unlit UV paint,
so they are the only bright thing in the shade. New art: `klownTexture` (a pale
klown face on black with rays), `klownSuitTexture` (striped costume cloth),
`cocoonTexture` (pink spun sugar) and `darkHarlequinTexture` (neon checks on
black). Cocoons hang from the canopy, and two big klown heads hang over the walk.

`src/spooks.js` stands a crew of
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

### The Dark Carnival

Three big tents in neon stripes stand on the open ground between the plots:
`src/carnival.js` builds them from `CARNIVAL` in `src/plan.js`. Each has a neon
ring round the eave and the foot, a crown of light at the peak, a band of
blacklight murals at the foot, a klown face over the porch and a painted sign
beside the door. The klown tent and the blacklight tent carry the same kit.

Round them: three fake fronts, flat painted walls on legs with neon windows and a
jagged skyline, the way a cheap show is dressed; a giant klown mouth that the
crowd walks into, with a black throat, painted lips, big teeth and a neon rim; and
four blacklight signs on posts, painted words on black that glow in the dark.

New art: `neonTentTexture` (neon stripes on black), `signTexture` (painted words
and an icon), and `facadeTexture` (a fake front with neon windows). The tents and
fronts take the sun; the paint and the signs are unlit, so they glow and cast no
shadow. The Tour button "carnival" frames it.

Round the three big tents, `src/rides.js` fills the rest of the ground: twelve
small neon tents, twelve more fake fronts, sixteen blacklight signs, eight klown
heads on poles with strings of bulbs between them, three ticket booths and three
neon arches over the roads. `src/wrecks.js` adds the wreck belt: twenty-six rusted
cars, twelve spiked buggies, tankers, walls of tyres, welded spike barricades,
burning drums and scrap lookouts, all out in the open grit. Both file their
placements in plain data first (`rideLayout`, `wreckLayout`), and the tests check
every piece against the bowl, the plots as real rectangles, the roads and the
wall, and against each other. `openGround` in `src/plan.js` does that check, so
loose ground is measured by shape and not by a circle drawn round a plot.

### The cartoon corner

The north gate has a corner painted in the flat ink of Cool World: a cut-out
city front, a checkerboard floor and doodle cards. `COOL` in `src/plan.js` holds
the sites, and `src/coolworld.js` builds them.

- **The city front**: a 6.4 m board painted as a backlot flat, with wobbly
  buildings in flat neon paint, a heavy black outline, a big moon, a road and
  comic speed lines. A blacklit sign on it reads COOL WORLD / DOODLES ONLY.
- **Doodle cards**: three painted cut-outs on posts, each a girl on a black card
  with flat skin, long lashes, a red pout and a neon rim.
- **The floor**: a 9 m checkerboard patch with a neon border, under the front.

New art: `cartoonCityTexture`, `doodleTexture`, `checkerTexture` and
`cartoonPanelTexture`, all drawn flat with a heavy black line. The boards take the
sun; the cards and the sign are unlit, so they stay bright.

### The three big rides

Three rides stand out past the midway, tall enough to be seen from the walkway
over the plots. Their sites are fixed in `BIG_RIDES` (`src/plan.js`), and
`src/bigrides.js` builds them. They take their ground first, so the small rides
and the wreck belt keep clear of them.

- **Big wheel**: two A-frames of scaffold, a 6.2 m rim in two planes with zigzag
  bracing, two rings of neon, and a scrap car hanging from every other spoke.
- **Helter-skelter**: a 10 m mast with a striped cap, a klown face over the
  mouth, and a chute that works like the local service: one turn round the mast,
  then the board drops onto the ring walkway and runs a full lap of the bowl,
  calling at four stops (carnival, fair, funhouse, gate) with a platform, a rail,
  a ladder and a named sign. It ends at a mat with a LOCAL SERVICE board. The
  walkway is shut in four places: hoarding, scaffold rail and a wrecked hull
  stand across its full width between the stops, each under a NO WAY ROUND
  board, so the slide is the only way round the ring. The route and its shuts
  are `HELTER_ROUTE` in `src/plan.js`, so the test can check that the line keeps
  to the walkway, runs downhill, and that every stretch between two stops is
  shut exactly once with room to reach the stop. Every shut also keeps
  `gateClear` (5 m) of walkway between it and any gate opening on the bowl
  (`BOWL_GATES`: the six plot portals and the north gate), so no shut seals the
  entrance. The slide can be ridden: a click on the ride, or the Ride the
  helter-skelter button under the views, sets the camera on the top of the
  chute and carries it round the mast, out onto the walkway, round the full lap
  and down onto the mat, where the orbit controls take over level. Escape or
  any view button stops the ride. `src/ride.js` builds that camera course from
  the same `HELTER_ROUTE` numbers as the built chute, so the ride follows the
  board.
- **The plot doors are shut too**: each territory opens onto the ring by a
  crooked door run, so a shut stands at its front where that run ends
  (`PORTAL_SHUTS` in `src/plan.js`). These are timber hoarding and steel rail
  with a pasted bill, a wrecked hull or scaffold rail and a rag flag, and a NO
  WAY ROUND board. No plot gives a way round the ring. The gate avenue stays
  open: it is the way in from outside, not a way round the bowl.
- **Wall of death**: a 24-panel drum of neon stripes and black, a blacklit mural
  inside, neon rings, a gate with a ramp, a rail round the top, two bikes waiting
  outside, and a pylon with a klown face so the ride shows above the camp.

Each has a sawdust floor, tyre or rag dressing, and its name on a blacklit sign
facing the bowl (`signWheel`, `signHelter`, `signWall`). `signTexture` now shrinks
long names to fit the board, so no name is cut off at the edge.

### The Grand Top

One tent roofs the fighting bowl: a single cone of vortex cloth 20.6 m in radius
at the eave and 40 m at the peak, on eight masts stood on the fence round the
tiers (`GRAND_TOP` in `src/plan.js`, built in `src/grandtop.js`). It is twice
as wide and twice as high as any other tent in the yard, and it reaches out past
the ring walkway, so the bowl sits under it.

- The roof cloth is `vortexTexture` (spinning arms and warped rings in hot
  carnival colour), tiled six times round the cone, on a standard material that
  takes the sun.
- The lining under it is `psycheTexture` on an unlit material: neon spirals on
  near-black cloth and a ringed eye at the peak, so the ceiling glows from below.
- Inside hang three rings of neon at the pitch of the roof, eighteen spiralling
  ribbons off them, and a mirrored orb on a cable over the middle of the bowl
  with three tilted neon hoops.
- A fringe of cloth hangs round the eave between two neon rings, with a THE
  GRAND TOP board over the north gate side. Sixteen steel ribs run from the peak
  to the eave; the masts and ribs cast shadow, the cloth does not, so the bowl,
  the tiers and the walkway keep their light.
- The test checks the size against every other tent, that the roof passes the
  walkway edge, that the eave clears the helter chute, and that the masts stand
  clear of the slide and its stops.

### Slow motion

Park motion runs on the same 24 s loop (`src/motion.js`), with whole turns or a
whole number of flaps per loop so it repeats clean:

- **Grand Top.** The roof turns once a loop about the mast ring: cloth, lining,
  fringe, both eave neon rims and the 28 bulbs round the fringe. Under it, the
  outer ribbon ring turns one way, the inner ring the other, the small lime ring
  carries sixteen violet bulbs, and the three tilted hoops round the orb turn
  like a gyroscope.
- **Big wheel.** The scrap big wheel turns once a loop on its axle, with rim
  bulbs riding round with it. Its seven scrap cars turn back by the same angle
  on their own pivots, so they stay upright as they ride round.
- **Flags.** Peak flags on the three carnival tents and the small tents, the
  streamers on the gate-road poles, the four rim banners and the Crooked House
  tower flag flap about their poles, each on its own pivot and phase.
- **Bulbs.** Every bulb and violet tube on `mats.lamp` / `mats.uvLamp` chases:
  a shader on those materials moves a slow brightness wave through the yard by
  world position, four sweeps a loop. The chase is a material effect, so it is
  live-only and not in the baked GLB clip; the turning parts and the flags are
  node motion and bake into the clip like the cranes and jets.

### Dusk and blacklight switch

One key toggles dusk: press `N`, or the Dusk button under the ride button. The
switch dims the sun to a cool violet moon, drops the hemisphere and rim fill,
swaps the sky and reflections to a dusk gradient (`duskSkyTexture` in
`src/textures.js`), darkens the fog, and turns on six violet blacklight lamps:
two under the midway canopy over the funhouse stretch, one over the UV clowns
at the Crooked House front, one inside the blacklight tent, one at the gate arch
face and one down the alley. The UV tubes and haze cones brighten and the warm
bulbs rise a step, so all the unlit neon, signs and UV paint show at full
strength against the dark. The lamps sit in the scene at zero by day, so the
switch only changes light strengths and textures, with no rebuild. Press `N`
again, or the button, to return to daylight.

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
hooks swing. The live scene plays that loop from `src/motion.js` and adds the
park motion (Grand Top roof and rings, flapping flags, the turning big wheel)
in the same loop; rebuild the GLB to bake those channels in. The 3D viewer plays
the baked clip with an `AnimationMixer`. The viewer registers `MeshoptDecoder` for that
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

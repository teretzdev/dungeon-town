# Build plan — Riverwatch Scrapring as a playable game

This plan takes what is in this repo today and turns it into a game a person can
walk through. It is written for an agent (OhMyGame, the Hermes desktop app, or a
coding agent) that imports this folder. Read `Export/GAME-DESIGN.md` for the
world and `Export/AGENTS.md` for the rules before you start.

The target is a real-time action game, not a turn-based one. The session text
and the draft code use tabletop turn wording; every such rule must be
refactored into seconds on the live game clock.

## 1. What exists and works today

### The park scene (browser, Three.js)

| What | File |
| --- | --- |
| Page and HUD | `index.html`, `src/style.css` |
| Scene, camera views, click picking, dusk switch, guided tour | `src/main.js` |
| Every position and size in metres | `src/plan.js` |
| Scene assembly | `src/buildScene.js`, `src/settlement.js` |
| Bowl, tiers, walkway | `src/arena.js` |
| Market, bookmakers, camp, sump | `src/market.js` |
| Thrill Yard | `src/fair.js` |
| Crooked House and the blacklight klowns | `src/funhouse.js`, `src/spooks.js` |
| Showground, big top, mirror tunnel, high bridge | `src/showground.js` |
| Three dark carnival tents, fake fronts, klown mouth | `src/carnival.js` |
| Big wheel, helter-skelter, wall of death | `src/bigrides.js` |
| Small rides, booths, signs | `src/rides.js` |
| Wreck belt outside the plots | `src/wrecks.js` |
| Grand Top (40 m tent over the bowl) | `src/grandtop.js` |
| Cartoon corner | `src/coolworld.js` |
| Wall, gates, towers, cranes | `src/mapWall.js`, `src/stronghold.js`, `src/warMachines.js` |
| Crowd walkers and queues | `src/visitors.js` |
| 24 s motion loop | `src/motion.js` |
| Camera rides (slide, mirror tunnel) | `src/ride.js` |
| WebAudio crowd, calliope, klaxon | `src/sound.js` |
| GLB export of the scene | `src/exportGlb.js`, `export.html` |

Working features you can check in a browser:

- Five camera views (`1` to `5`), six tour chips, a nine-view guided tour (`T`).
- Dusk switch (`N` or `?dusk=1`) with six blacklight lamps.
- Click picking on the wheel, the drum, the Grand Top, big tents, the slide and
  the tunnel.
- Two camera rides, `R` and `M`.
- The Klown Keep quest: click the gate, answer the riddle, take the 2.3 m key,
  break the warden head, roll the DC 13 save for each klown.
- One 24 s loop drives the roof, rings, wheel, flags, bulbs and cranes.

### The draft level (browser, Three.js)

| What | File |
| --- | --- |
| Page | `new-level.html`, `src/newLevel.css` |
| Page logic, room cards, map markers, walk list | `src/newLevelPage.js` |
| Level data: 10 rooms, 9 crossings, 5 scenes, 18-step walk | `src/newLevel.js` |
| 3D islands, scene boards, crossing badges, room cameras | `src/newLevelBuild.js` |

Working features: every crossing can be ridden, the full walk plays, a room
camera frames each island, scene boards face the camera, the WorldSmith map
draws with markers.

### The static and tabletop material

- `worldsmith/parts.json` (32 parts, 8 draft), `worldsmith/ATTRACTIONS.md`.
- `worldsmith/sessions/riverwatch-big-top-key.md` (five scenes).
- `worldsmith/maps/riverwatch-scrapring-klown-keep-run.png` (10 rooms).
- `worldsmith/generators/*.md` (one recipe per part).
- Blender: `blender_town.py`, `town_shots.py`, `town_glb.py`, `files/`,
  `README.md` (the town-square diorama, not the park).

### The checks

`npm test` runs 38 tests in `test/plan.test.js` and `test/mapWall.test.js`. They
check the wall circuit, the gates, the moat, every plot and territory position,
tent sizes, ride clearance, the wreck belt, the helter route and both camera
rides, the keep, key, pits, coasters, teacup shop, klowns, warden head, the
WorldSmith part set, and the draft level rooms, crossings and route.
`npx vite build` passes with one chunk-size warning.

## 2. What a game needs that does not exist

| Gap | Today | Why it matters |
| --- | --- | --- |
| Player character | None. The camera flies; nothing walks. | A game needs a body on the ground. |
| Ground movement and collision | None. View buttons and rides only. | The visitor must walk the midway and cross the pit. |
| Crossing gameplay | Crossings are camera rides. | The islands are apart on purpose: the crossing must be the challenge. |
| Combat or conflict | Clicks on the warden head only. Klowns sway in place. The source uses tabletop turn wording (AC, HP, saves, "each turn"). | The climax needs a real-time rule the player can lose. Refactor turns into action on the game clock. |
| Stealth or timing | None. | Six 5 m klowns need a way past them that is not a straight fight. |
| Quest state | Key count and gate state live in the HUD for one page load. | Progress must survive a reload. |
| Save and load | None. | Same. |
| Win and lose | None. | The level has no end. |
| Menus and start screen | HUD buttons only. | A published game needs a front door. |
| Audio hooks | Sound is a single on/off ambient loop. | Events (gate bite, head break, klaxon) need their own cues. |
| Mobile input | Layout folds below 640 px; no touch controls. | OhMyGame publishes to a browser link that phones open. |
| Performance budget | Pixel ratio steps down on slow frames. | Six tall klowns plus a 40 m tent plus a crowd will need a budget. |
| Publish path | GLB and level JSON export only. | The game must ship as a web app. |

## 3. Phase plan

Each phase has one goal, a file list, a check a person can run, and the risk
that could sink it. Do not start a phase before the phase above it passes.

### Phase 0 — Import and check (half a day)

Goal: the folder runs unchanged, and you know what you inherited.

Files to read, not change: `package.json`, `vite.config.js`, `index.html`,
`src/main.js`, `src/plan.js`, `new-level.html`, `handoff/` notes.

Checks a person can run:

1. `npm install`
2. `npm run dev`, open `/` and `/new-level.html`. Both pages draw.
3. `npm test` gives 38 pass.
4. `npx vite build` passes.
5. The browser console shows only the `THREE.Clock` deprecation warning.

Risk: the OhMyGame importer may choke on `node_modules`, `dist/` or the large
`files/` folder. Keep `node_modules` and `dist` out of the import, or import a
copy of the source only.

### Phase 1 — Playable walk (two to three days)

Goal: a player spawns at the north gate, walks the midway at human scale, and
crosses the Ticket Plank from room 1 to room 2.

Files to add: `src/player.js` (capsule body, speed, step, jump, footstep),
`src/walk.js` (ground height and blockers from `plan.js`), `src/controls.js`
(keyboard, pointer lock, touch stick), `src/cameraFollow.js`.
Files to change: `src/main.js` (start mode), `src/newLevelBuild.js` (spawn
points, island walkable radius, crossing entry), `index.html` (control hint).

Acceptance: load the page, press W, walk from the gate to the ticket plank,
cross it without falling, and stop on island 2. Touch works on a phone 640 px
wide.

Risk: the islands are islands. If a crossing has no walk-on surface at both
ends, the player falls into the pit every time. Build the walk-on surface from
the same numbers as the crossing ride in `src/newLevel.js`.

### Phase 2 — Quest chain (three to four days)

Goal: key, riddle, gate and coasters form one chain with saved state.

Files to add: `src/quest.js` (state machine: entered, key taken, gate opened,
warden hurt, warden broken, exited), `src/save.js` (localStorage, versioned),
`src/inventory.js` (the key as a carried object).
Files to change: `src/expansion.js` (gate and key take a quest handle),
`src/main.js` (HUD reads quest state), `src/newLevelPage.js` (same chain on the
draft level).

Acceptance: take the key, answer "The key" at the gate, see the gate open, reload
the page, and find the gate still open and the quest at the same step. A wrong
answer still trips the teeth trap for 60 s.

Risk: rule drift. The session text, the park build and the draft level already
disagree about the Warden Morale timing. Pick one real-time rule and write it in
`Export/GAME-DESIGN.md` before you code it: the save repeats every 6 s of play,
not each turn.

### Phase 3 — Combat and stealth (one week)

Goal: the keep is a real-time action fight or a sneak, and both can be won and
lost. No turns and no rounds.

Files to add: `src/combat.js` (real-time attack with a cooldown, hit resolution
against AC 12, 24 hp head), `src/klowns.js` (six klowns, sway, stomp, morale
save on a timer, panic run to the nearest exit), `src/stealth.js` (line of
sight, noise, cover behind hoardings), `src/lose.js` (caught, knocked out,
reset to the gate).
Files to change: `src/expansion.js` (klown state), `src/motion.js` (klown sway
on the shared loop, unique node names).

Acceptance: in live play, three hits break the lime warden head; each hit makes
every klown that can see or hear it roll a DC 13 Wisdom save with a +1 bonus;
a klown that fails runs for the nearest open exit for 60 s and repeats the save
every 6 s of play. A player who walks in the open is caught and sent back to
the gate. The fight runs on the game clock; there are no turns or turn order.

Risk: motion conflicts. `Motion._channel` throws on two animated nodes that
share a name; klowns added with the same name will crash the scene. Also watch
frame time with six 5 m figures plus a crowd plus a 40 m tent. Rule risk: do not
carry the source's turn-based loop into the new code; if a rule says "turn",
convert it to seconds before you implement it.

### Phase 4 — Polish and publish (three to five days)

Goal: a stranger can start, play, finish and share it.

Files to add: `src/ui/start.js`, `src/ui/pause.js`, `src/ui/end.js`,
`src/audio-events.js` (gate bite, honk, head break, klaxon, crowd swell),
`src/mobile.js` (touch layout, safe areas).
Files to change: `new-level.html` or a new `game.html` as the entry page,
`vite.config.js` (manual chunks, so the build warning goes away).

Acceptance: a start screen, a pause, a win screen and a lose screen. Sound starts
only on a press. The game plays on a phone at 640 px. The build has no chunk
warning. The published link opens in a browser that is not signed in.

Risk: bundle size and publish limits. Keep `files/` and the Blender renders out
of the game bundle; load the GLB only if a phase needs it, with meshopt decoding.

## 4. What not to break

1. Every part marked `status: "existing"` in `src/worldsmith.js`. Do not delete,
   move or replace it. That covers the wall, bowl, Grand Top, showground,
   carnival, market, fair, funhouse, rides, cartoon corner, camp, sump, crowd.
2. The draft rule: `status: "draft-unapproved"` stays until the user approves
   that part in writing. `handoff/draft-approval-sheet.md` holds the list.
3. The 24 s loop in `src/motion.js`. Every frequency stays a whole multiple of
   `LOOP_SECONDS`, so the loop repeats clean and the GLB clip matches.
4. Motion is opt-in. `buildShowTent`, `buildTeacupShop` and the park builders
   take an optional `motion` argument. Park calls pass nothing, so the park
   stays still. Keep it that way, or the park changes without a request.
5. Unique animated node names. `Motion._channel` throws on a duplicate name.
   Suffix every new animated group.
6. `src/plan.js` is the only source of positions and sizes. Do not hard-code a
   coordinate in a builder.
7. The scene boards, crossing types, the Cross buttons, the click crossing and
   the 18-step walk. They are the draft level's interface.
8. The Midway camera fix in `src/main.js` (commit `4ec8575`). The clowns must
   not block that view again.
9. `npm test`. Add a test for every new part and every new rule.

## 5. Integration order for the approved draft parts

Add one part at a time, lowest risk first, and check the park and the draft
level after each one. Do not rebuild a part that already has a builder.

1. Settle the approval sheet. Flip the status in `src/worldsmith.js`, then run
   `npm run worldsmith` so `parts.json`, `ATTRACTIONS.md` and the generator
   copies agree.
2. Add a test in `test/plan.test.js` for the part's place and size, next to the
   existing keep, key, pit, coaster and teacup tests. Run `npm test` and see it
   pass before you touch the builder.
3. Build or adjust the part in `src/expansion.js` (the coasters and the keep
   live there, not in a new file). A part that is already built keeps its
   numbers; only add what the approval asks for.
4. Check the park page: the part stands where the plan says, and no existing
   part moved. Compare against `docs/shots/` stills if you need a baseline.
5. Check the draft level page: the room that shows this part still frames it,
   the scene board still faces the camera, and the crossing still rides.
6. Commit with a short message that says why, then move to the next part.

Order: key and sign, gate, pits, keep, klowns, teacup shop, outer coasters, then
the draft level rooms. The coasters come late because they sit outside the moat
and touch no built part, but they cost the most geometry.

## 6. Handover notes for the next agent

- The user writes quickly and with typos. Read "empyt" as empty, "wokr" as work.
- Report only what you saw. A build passing is not a game working.
- Push only when the user asks. Short commit messages that say why.
- The repo is public, under MIT since 2026-12-23, and secret scanning and push
  protection are on.
- Open points that block a clean build: the draft approvals, the draft versus
  park relationship, and the Warden Morale timing. The big-top pennant
  sightline was settled on 2026-12-23: the flag now flies from an eave mast.
  They are the first rows of `Export/TASKS.md`.

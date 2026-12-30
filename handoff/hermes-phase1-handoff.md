# Hermes handoff — Phase 1 real-time walk (Export pack)

Date: 2026-12-28

This note records the handoff of the `Export/` planning pack to Hermes, what
Hermes built, the coordinator fixes and checks after it, and a handoff message
for the next session.

## 1. What was asked

1. Make sure the Export pack says the game must be refactored as real-time
   action, not turn-based.
2. Hand the `Export/` planning pack to Hermes and show the game it builds.
3. Commit and push all work and conversation, then return resource links, repo
   links and a handoff message.

## 2. Real-time action rule (commit `648207f`)

Every doc in `Export/` now states the target is real-time action. The rule sits
in `Export/AGENTS.md` (hard rule 3) and is repeated in `GAME-DESIGN.md`,
`BUILD-PLAN.md` (Phases 2 and 3 rewritten in seconds, not turns), `TASKS.md`
(new T30 "Refactor turn-based rules to real-time action"), `MCP-HANDOFF.md`,
`README.md`, `DATA.md` and `handoff/integration-kickoff.md`. The only remaining
"turn" wording in `Export/` is the legacy text being refactored.

## 3. Handoff to Hermes

- OhMyGame (`omg`) is not installed on this machine, so Hermes was the target.
- A Thoth board was created in `.thoth/` with task **T1 "Build Phase 1 from the
  Export pack: real-time playable walk"** (branch `thoth/T1-build-phase-1-from-the-export-pa`,
  worktree `.thoth/worktrees/T1`, based on `648207f`).
- Thoth's `hermes_worker` setting is "self", so `thoth_assign` does not launch a
  process. Hermes was started by hand as a headless CLI process in the T1
  worktree:

  ```
  HERMES_HOME="C:/Users/Owner/AppData/Local/hermes" hermes --ignore-rules \
    --provider nous -m "upstage/solar-mini-4-5:free" --oneshot "<prompt>"
  ```

  (Without `HERMES_HOME` Hermes reads `~/.hermes/config.yaml` and routes to
  OpenRouter with no credits — HTTP 402.)
- The free Nous model is rate-limited (HTTP 429, roughly one call every 1–2
  minutes) and Hermes falls back to OpenRouter when 429 hits. Runs took several
  attempts. The first two briefs made Hermes read the whole repo; after each
  context compression it restarted reading from the top and never wrote code.
  Run R1c worked: a write-first brief (`brief-R1c.md`, in the T1 worktree's
  ignored `.thoth/scratch/`) carrying the layout numbers made Hermes create the
  three new files on its second API call, then finish the edits and checks after
  a resumed session.

## 4. What Hermes built (`f6a15b2`, Thoth run R1, task T1 "built")

| File | Change |
| --- | --- |
| `play.html` | New standalone page: stage, HUD, touch controls, `/src/play.js` |
| `src/play.js` | Real-time player, walkable ground, follow camera, HUD, touch stick, jump |
| `src/play.css` | HUD, stick and Jump button styling; touch controls shown at ≤640 px or coarse pointers |
| `vite.config.js` | `play.html` added to the build inputs |
| `new-level.html` | "Play the walk (Phase 1)" link in the header links |
| `index.html` | Same link beside the new-level link |

How it plays:

- A cyan capsule (0.35 m radius, 1.7 m tall) spawns on the room 1 (North Gate)
  island. WASD/arrows move, Shift runs (7 m/s vs 4.2 m/s walk), Space jumps with
  gravity. All timing is in seconds on a live clock; there are no turns.
- Walkable ground: the room 1 and room 2 island rectangles (inset by the player
  radius) and a 1.1 m wide strip along the `north-plank` crossing, built from
  `layoutRooms()` and `layoutCrossings()` in `src/newLevelBuild.js`.
- Gaining room 2 sets the objective to "Reached room 2 — Phase 1 walk complete.
  Real-time action, no turns.", the room line to "Room 2 — The Three Dark
  Carnival Tents" and the note "Room 2 - The Three Dark Carnival Tents reached".
- Jumping into the pit drops the player; below y = -2 it resets to the spawn
  and shows "You fell. Back at the gate.".
- Follow camera behind the player with smoothing, a raycast pull-in and steeper
  fallback angles so it does not sit inside tents.
- Touch: left stick (push past 85% to run) and a Jump button.
- The level comes from `buildNewLevelGroup()` unchanged; the 24 s motion loop
  still runs. No existing part, `status` field, `src/newLevelBuild.js`,
  `src/newLevel.js` or `src/plan.js` was touched.

## 5. Coordinator fixes and checks after Hermes

- Closed a 0.17 m gap where the plank strip stopped short of the walkable island
  at each end, which had stopped the player at room 1's south edge.
- Initialised the camera look target and reset the camera yaw on spawn/reset.
- Added the camera raycast (with `raycaster.camera` set so sprite labels do not
  throw) and steeper camera fallback angles.
- Fixed indentation of the three one-line edits Hermes made.

Checks run in the T1 worktree and again after merging:

- `npm test` — 38 pass, 0 fail.
- `npx vite build` — passes; emits `dist/index.html`, `dist/play.html`,
  `dist/new-level.html` (the >500 kB motion chunk warning is pre-existing).

Play check (headless Chrome 1280×720 with GPU via CDP, dev server on
`http://127.0.0.1:5217/play.html`), holding real key events:

- Shift+W from spawn: z 18.98 → 7.6 (reaching the plank edge) → room 2 at z −7.1;
  HUD objective, room line and note updated as above.
- W to room 2's south edge (z −13.3), then Space+W: airborne to y 0.85 at z −14.8,
  then reset to the gate at z ≈ 15.3 with the note "You fell. Back at the gate.".
- 390×760 viewport (mobile emulation): HUD wraps, stick and Jump button shown.
- Page console: no errors (only the pre-existing `THREE.Clock` deprecation
  warning from three.js).
- Screenshots saved in `docs/shots/`: `play-spawn.png`, `play-plank.png`,
  `play-room2.png`, `play-reset.png`, `play-touch.png`.

Not verified: the in-app preview tab (the Freebuff window could not be brought
forward, so its tab stayed hidden and drew no frames); the game was not played
with a real touch screen — the stick and Jump button were only checked for
presence and layout. The spawn view is crowded by the tent next to the player,
and the room 2 arrival shot looks down between the tents; the camera does not
orbit and there is no collision with buildings themselves (only the walkable
ground checks and camera raycast).

## 6. How to run

```
npm install
npm run dev
# open http://localhost:3000/play.html  (or use the "Play the walk (Phase 1)" link on / and /new-level.html)
```

`npm test`, `npx vite build` and `npm run preview` also work as before.

## 7. Links

- Repo: https://github.com/teretzdev/dungeon-town
- Branch: `freebuff/post-apocalyptic-arena-settlement-build`
- Merged earlier work: PR https://github.com/teretzdev/dungeon-town/pull/1
  (merged as `299ace1`); this session's commits `648207f`, `f6a15b2` and
  `655e326` are pushed on the branch above (a new PR is needed to land them on
  `main`).
- Export pack: `Export/README.md`, `Export/AGENTS.md`, `Export/GAME-DESIGN.md`,
  `Export/BUILD-PLAN.md`, `Export/TASKS.md`, `Export/MCP-HANDOFF.md`,
  `Export/DATA.md`, `Export/ASSETS.md`, `Export/CONTENT/`
- Game page: `play.html`, `src/play.js`, `src/play.css`
- Screenshots: `docs/shots/play-spawn.png`, `docs/shots/play-plank.png`,
  `docs/shots/play-room2.png`, `docs/shots/play-reset.png`,
  `docs/shots/play-touch.png`
- Thoth board snapshot and Hermes briefs (copied from the local `.thoth/` board):
  `handoff/thoth-board/BRAIN.md`, `handoff/thoth-board/brain.db`,
  `handoff/thoth-board/brief-R1.md`, `brief-R1b.md`, `brief-R1c.md`
  (the live board and the T1 worktree stay local in `.thoth/`)
- Helper scripts and screenshots from this session: `scratch/cdp-walk.mjs`,
  `scratch/cdp-fall.mjs`, `scratch/cdp-probe.mjs`, `scratch/hermes-session.py`,
  `scratch/thoth-brief.py`, `scratch/thoth-inspect.py`, `scratch/hermes-R1*.out`,
  `scratch/play-*.png`, `scratch/park-*.png`, `scratch/nl-room8-pennant.png`
- Previous handoff docs: `handoff/integration-kickoff.md`,
  `handoff/worldsmith-draft-rooms-session-log.md`,
  `handoff/draft-approval-sheet.md`

## 8. Handoff message (paste to the next session)

> Riverwatch Scrapring is a real-time action game, not turn-based. The Export
> pack (`Export/AGENTS.md` rule 3 and the rest of `Export/`) now says so, and
> Hermes built Phase 1 from it: `play.html` + `src/play.js` + `src/play.css`
> give a third-person walk at human scale — a capsule player spawns at the
> North Gate island (room 1), WASD/arrows walk, Shift runs, Space jumps, and the
> Ticket Plank leads to room 2 ("The Three Dark Carnival Tents"). Falling into
> the pit resets you to the gate; touch stick and Jump show at 640 px or less.
> Walkable ground and the plank come from `layoutRooms()` / `layoutCrossings()`
> in `src/newLevelBuild.js`; no existing parts, status fields or `src/plan.js`
> were touched, and the 24 s motion loop still runs. Run `npm install`,
> `npm run dev` and open `/play.html` (or the "Play the walk (Phase 1)" link on
> `/` and `/new-level.html`). Checks: `npm test` 38 pass, `npx vite build` ok,
> walk and fall verified in headless Chrome (GPU); screenshots in
> `docs/shots/play-*.png`. Next: Phase 2 of `Export/BUILD-PLAN.md` — key,
> riddle, gate and coasters as one quest chain with saved state — and T30
> (refactor the remaining turn-based rules to real-time action).

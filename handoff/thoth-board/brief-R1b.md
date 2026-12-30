# Task: Phase 1 playable walk (real-time action) - build it now

You are Hermes. Work only in this folder, the T1 worktree on branch
`thoth/T1-build-phase-1-from-the-export-pa`. This is a time-boxed build: spend
at most 5 tool calls reading, then start writing code. Do not read the whole
repository.

## Target

Riverwatch Scrapring is a real-time action game, NOT turn-based. Movement,
timers and any attack run on a live clock in seconds. Do not write turns,
rounds or turn order.

## Read only this much first

1. `Export/AGENTS.md` and the "Phase 1 - Playable walk" section of
   `Export/BUILD-PLAN.md`.
2. `src/newLevelBuild.js` lines 1-95 and 1375-1445 (`SCALE`, `layoutRooms()`,
   `layoutCrossings()` with `start`, `end`, `ux`, `uz`, `gap`, and
   `createNewLevelView`). Do not read the rest of this 1629-line file unless
   you need one specific function.
3. `src/newLevel.js` lines 1-60 (room 1, room 2 and the `north-plank` crossing)
   and `src/newLevel.css` (stage and page look).
4. `package.json`, `vite.config.js`.

Skip `src/main.js`, `src/plan.js` detail and the long `Export/GAME-DESIGN.md`.

## Deliverable

Add a standalone page `play.html` at the repo root with `src/play.js` (add
`src/player.js`, `src/walk.js`, `src/controls.js`, `src/cameraFollow.js` if it
keeps things clean). It must give a real-time third-person playable walk:

- Scene: Three.js scene with a dusk sky/fog/lights like the top of
  `createNewLevelView`, plus the level from `buildNewLevelGroup()` in
  `src/newLevelBuild.js` (it returns `{ root, rooms, crossingDots,
  crossingLabels, motion }`). You own the camera and the loop.
- Player: a capsule or simple body about 0.35 m radius and 1.7 m tall in a
  bright colour so it is easy to see. It spawns on room 1 (North Gate island).
  Use `layoutRooms()` for room centres and half extents (`wx`, `wz`, `hx`,
  `hz`, all in world metres at y = 0).
- Third-person follow camera: behind the player (about 6 m back, 3 m up),
  smoothed with a lerp, looking at the player's upper body.
- Controls: W/S/A/D and arrow keys move, Shift runs, Space jumps with gravity.
  Walk speed about 4.2 m/s, run about 7 m/s, using frame delta in seconds.
- Ground and pit: the player can walk on the room 1 island (rectangle
  `wx +- hx`, `wz +- hz` at y = 0) and on the `north-plank` crossing. That
  crossing is a plank from room 1 edge to room 2 edge: use its `start`, `end`,
  `ux`, `uz` and `gap` from `layoutCrossings()`. Allow walking when within about
  0.9 m of the plank centre line. Off the island or plank the player falls;
  below y = -2 reset to the room 1 spawn and show the note "You fell. Back at
  the gate." On reaching room 2's island, show "Room 2 - The Three Dark
  Carnival Tents reached" and clear the objective. Room 2 is also walkable
  (rectangle at y = 0); the other rooms and crossings can stay scenery for now.
- HUD (plain HTML and CSS, matching the dark neon look: pink `#ff2fb4`, cyan
  `#22e6ff`): an objective line ("Walk from the North Gate across the Ticket
  Plank to room 2"), a room line, a short note line, and a control hint.
- Touch: show a left virtual stick (move) and a Jump button when the viewport is
  640 px wide or less or on touch pointers. Use pointer events so a mouse also
  works.
- Resize handling and a clean loop. All times are in seconds.

Do not change built parts, do not change any `status` field, and keep the park
page `/` and the draft page `/new-level.html` working. Do not edit
`src/newLevelBuild.js` unless essential. Add a link to `/play.html` at the top
of `new-level.html` (and `index.html` if simple), labelled
"Play the walk (Phase 1)".

## Checks you must run

- `npm test` - the existing tests must still pass.
- `npx vite build` - must pass. The chunk-size warning is fine.
- If practical: start `npm run dev -- --port 5199` in the background, fetch
  `http://127.0.0.1:5199/play.html` to confirm it serves, then stop the server.
  Do not leave a server running.

Do not commit or push. Report the files added and changed, how to run the
game, the commands you ran and what you saw, and any limits.

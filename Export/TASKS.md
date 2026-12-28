# Tasks — backlog for the playable build

One row per piece of work. Status is `todo`, `doing`, `blocked` or `done`.
Size is S (under a day), M (one to three days) or L (a week or more).
The first rows are the open points that this repo's own notes name. Settle them
before the build grows.

| ID | Title | Area | Size | Depends on | Acceptance | Status |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | Settle the draft approvals | content | S | — | Every part in `handoff/draft-approval-sheet.md` has approve or hold from the user. | todo |
| T2 | Decide how the draft level relates to the park | content | S | T1 | One written choice: second level, quest inside the park, or replacement. Written in `Export/GAME-DESIGN.md`. | todo |
| T3 | Fix or accept the big-top pennant sightline | draft level | S | — | Room 8 camera shows the pennant, or the user accepts that it stays hidden behind the scene board. | done 2026-12-23: pennant moved to an eave mast at about 4.6 m in room 8, clear of the scene board by the ray test; not seen in a screenshot. |
| T4 | Choose the real-time Warden Morale timer | content | S | — | One real-time rule for park, session text and draft level: the save repeats every N seconds of play (legacy text says "each 6 s turn" or start of each klown turn). No turns. Test and `ATTRACTIONS.md` agree. | todo |
| T5 | Verify the park page after the motion change | park | S | — | `/` opens with no console error, the Midway view is clear of the blacklight clowns, and the showground big top does not animate. Partly checked on 2026-12-23: the page loads with no console error and the HUD is right; the Midway view and the still big top were not seen, because no screenshot could be taken. | todo |
| T6 | Gather the other project threads | repo | M | — | `handoff/threads.md` lists every "WS - ..." and "1 - ..." thread with subject, files, state and what it needs. | todo |
| T7 | Remove the `THREE.Clock` deprecation warning | park | S | — | The console shows no `THREE.Clock` warning on `/` or `/new-level.html`. Time comes from one place. | todo |
| T8 | Split the large vite chunk | tools | S | — | `npx vite build` finishes with no chunk-size warning. Three.js sits in its own chunk. | todo |
| T9 | Add a licence file | repo | S | — | `LICENSE` exists and the scan head credit stays in it. | done 2026-12-23 |
| T10 | Turn on secret scanning and push protection | repo | S | — | The GitHub API reports secret scanning and push protection enabled. | done 2026-12-23 |
| T11 | Move the dev screenshots into `docs/` | repo | S | — | `docs/shots/` holds the stills and no doc points at the old `shots/` path. | done 2026-12-23 |
| T12 | Player body and third-person camera | park | L | T2 | A capsule spawns at the north gate and the camera follows it. | todo |
| T13 | Ground movement and collision | park | L | T12 | The player walks the midway and cannot pass a hoarding, a tent wall or the bowl rim. | todo |
| T14 | Walkable crossing surfaces | draft level | M | T13 | Each of the 9 crossings can be walked on from either end, built from the numbers in `src/newLevel.js`. | todo |
| T15 | Quest state machine | draft level | M | T2 | entered, key, gate, warden hurt, broken and escaped are one chain in `src/quest.js`. | todo |
| T16 | Save and load | draft level | M | T15 | A reload restores the quest step and the gate state. Versioned localStorage. | todo |
| T17 | Inventory and the carried key | draft level | S | T15 | The key can be taken, carried, dropped and shown in the HUD. | todo |
| T18 | Win and lose states | draft level | M | T15 | Reaching an exit wins. Being caught in the keep loses and resets to the gate. | todo |
| T19 | Klown combat in real time | park | L | T15 | Real-time action, not turn-based: the player attacks the warden head with a live control and a cooldown; three hits break it; each hit rolls the DC 13 save for klowns in sight. No turns or rounds. | todo |
| T20 | Klown panic behaviour | park | M | T19 | A panicked klown runs to the nearest open exit for 60 s and repeats the save every 6 s of play, not each turn. | todo |
| T21 | Stealth and line of sight | park | L | T19 | Hoardings and trailers break sight; noise from the pits draws klowns. | todo |
| T22 | Start, pause and end screens | draft level | M | T18 | A stranger can start, pause and finish without a keyboard shortcut. | todo |
| T23 | Event audio cues | park | M | — | Gate bite, honk, head break and klaxon each have a cue. Sound stays off until a press. | todo |
| T24 | Touch controls | draft level | M | T13 | The game plays at 640 px wide with a stick and two buttons. | todo |
| T25 | Performance budget | park | M | T19 | 30 fps on the test laptop at 1280 x 800 with six klowns and the crowd. Measured, not guessed. | todo |
| T26 | Publish the build | tools | M | T22 | A public link opens in a browser that is not signed in and the game is playable there. | todo |
| T27 | Test every new part and rule | repo | M | T19 | `npm test` covers each new part place, the combat rule and the save format. | todo |
| T28 | Update the park and level docs | content | S | T1 | `README.md`, `worldsmith/ATTRACTIONS.md` and `Export/` match the built code. | todo |
| T29 | Keep `scratch/` out of the game bundle | tools | S | T8 | The build and the publish package skip `scratch/`, `docs/` and `files/`. | todo |
| T30 | Refactor turn-based rules to real-time action | content | M | — | Every rule in the new game runs on a live clock in seconds. No turns, rounds or "each 6 s turn" wording in new code or docs. AC, HP, DC and damage numbers stay as data. | todo |

## Notes

- The build target is real-time action, not turn-based (user decision,
  2026-12-28). The session text and draft code use tabletop turns; refactor
  them to seconds on the game clock. T4, T19, T20 and T30 cover this.
- T9 and T10 were done on 2026-12-23. The repo is public, the licence is MIT
  with the CC BY 3.0 credit for the scan head, and secret scanning plus push
  protection are on.
- T11 is half done on 2026-12-23. `docs/shots/` holds the 24 stills and the docs
  point there, but `scratch/` stayed at the repo root: a file in it was locked
  during the move. T29 covers keeping both out of the game bundle.
- Rows T1 to T5 block a clean build. Do them before T12 or later work.

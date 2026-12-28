# Integration session — start here

This note is for the separate session that combines every "WS - ..." and
"1 - ..." thread into one unified game build. It says what to read, what to
keep, and how to start. Read it before you change any file.

## 1. What you own

- One unified build of Riverwatch Scrapring: the built park plus the approved
  parts of the WorldSmith draft level.
- The rule book below. Do not change the rules without the user's word.

## 2. What this session already did (do not redo it)

| Work | Commit | State |
| --- | --- | --- |
| Midway camera moved clear of the blacklight clowns (`src/main.js`) | `4ec8575` | on `main` |
| Draft rooms: framing, key and sign, motion on reused park models | `f9a3344` | on `main` |
| Session log, screenshots and dev probes | `bcd050b` | on `main` |

Full detail: `handoff/worldsmith-draft-rooms-session-log.md`.

## 3. What you must gather yourself

This session never read the other threads. Before you plan, collect:

1. Every "WS - ..." thread: the WorldSmith outputs, prompts and decisions.
2. Every "1 - ..." thread: the numbered build threads.
3. For each thread: the files it touched, its rules, and what it left open.

Put the result in `handoff/threads.md` as one row per thread: name, subject,
files, state (done, open, blocked), and what it needs from the unified build.

## 4. Rules that do not change

- `status: "existing"` parts are built. Do not delete, move or replace them.
- `status: "draft-unapproved"` parts stay drafts until the user approves each
  part in writing. See `handoff/draft-approval-sheet.md`.
- Park motion is opt-in (`motion` argument). Park calls pass no `motion`, so
  the park stays still.
- Animated nodes need unique names; `Motion._channel` throws on a duplicate.
- `src/plan.js` holds every position and size. Change it there, not in a
  builder.
- The game is real-time action, not turn-based. Refactor tabletop turn wording
  in the session text and draft code into seconds on the live game clock.
- Short commit messages that say why. Push only when the user asks.

## 5. Paste this into the integration session

    You are the integration session for teretzdev/dungeon-town.
    Read handoff/integration-kickoff.md first, then
    handoff/worldsmith-draft-rooms-session-log.md.
    Gather every "WS - ..." and "1 - ..." thread, write handoff/threads.md with
    one row per thread (subject, files, state, what it needs), and send me that
    table before you change code.
    Then propose one build order that adds the approved draft parts to the park
    without moving or replacing anything already built.
    Keep draft parts at draft-unapproved until I approve each one.
    Build it as real-time action, not turn-based: refactor any tabletop turn
    wording into seconds on the live game clock.

## 6. Checks to run before you push

    npm test
    npx vite build

Then open `/` and `/new-level.html` on the dev server and look for console
errors. `THREE.Clock` deprecation is the only warning that is expected.

## 7. Open points to settle with the user

1. Which draft parts become real park parts (approval sheet).
2. The pennant on the Showground Big Top. Settled on 2026-12-23: it now flies
   from a short mast on the eave at about 4.6 m in room 8, below the scene board
   (lower edge 11.9 m), so the room camera can see it. Not seen in a screenshot
   yet.
3. Whether the draft level replaces the park, sits beside it as a second level,
   or becomes a quest inside the park.
4. Licence and credit line for the repo (MIT is now in `LICENSE`).

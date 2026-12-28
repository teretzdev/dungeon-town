# AGENTS.md — rules for the building agent

Read this before you change anything. These rules come from the Riverwatch
project and the user. They are not suggestions.

## The job

Build one unified playable game from the park in `src/` and the approved parts
of the WorldSmith draft level. Keep the look: a crushed-car salvage rampart
with a blacklight carnival inside it, where the scale is wrong on purpose.
The game is real-time action, not turn-based. The tabletop material in
`CONTENT/` is source text; refactor its turn rules to action.

## Hard rules

1. **Built parts stay.** A part with `status: "existing"` in
   `worldsmith/parts.json` is finished. Do not delete it, move it or replace
   it. Add around it.
2. **Drafts stay drafts.** A part with `status: "draft-unapproved"` is in the
   code but not approved. Keep its status until the user approves that part in
   writing. Never let a draft part become the base on your own word.
3. **Real-time action, not turn-based.** The game runs on a live clock in
   seconds of play. Attacks, hits, saves, cooldowns, trap timers and panics
   are measured in seconds, never in turns or rounds. The session text and
   the draft code use tabletop turn wording ("each turn", "each 6 s turn");
   refactor every such rule into continuous real-time action. Keep AC, HP, DC
   and damage numbers as data. Do not build a turn-based loop or a turn order.
4. **`src/plan.js` is the only place for numbers.** Every position, size and
   route lives there as plain numbers in metres. Builders read it. Do not
   hard-code a coordinate in a builder when `plan.js` can hold it.
5. **The 24 s loop is the clock.** Every moving part turns a whole number of
   turns, or flaps a whole number of times, per `LOOP_SECONDS` (24 s) in
   `src/motion.js`, so the loop repeats clean. A new moving part must keep that
   true.
6. **Motion is opt-in.** Builders that the park shares with the draft level
   take an optional `motion` argument. The park calls them with no argument, so
   the park stays still. Follow that pattern.
7. **Animated nodes need unique names.** `Motion._channel` throws if two
   animated nodes share a name. Give each one its own name.
8. **No copied film art.** The tone is Mad Max scrap plus blacklight carnival
   paint. Make the art, do not trace a film.
9. **Short commits that say why.** Push only when the user asks.

## Style rules for code and text

- Plain English. Short sentences. Active voice. One idea per sentence.
- No em dashes. Use a hyphen or rewrite the sentence.
- Name things after what they are in the park, not after the code.
- Comments say why, not what.

## Checks before you say the work is done

    npm install
    npm test
    npx vite build
    npm run dev

Then open `/` and `/new-level.html` and read the console. A `THREE.Clock`
deprecation warning is expected. An error is not.

## What to read, in order

1. `README.md` in this folder.
2. `GAME-DESIGN.md` for the game.
3. `BUILD-PLAN.md` for the order of work.
4. `TASKS.md` for the backlog.
5. `DATA.md` for the numbers, `ASSETS.md` for the art.
6. In the repo: `src/plan.js`, `src/motion.js`, `src/newLevel.js`.

## Ask the user before

- Changing a `status` field.
- Deleting any part, texture or model.
- Changing the plan numbers in a way that moves a built part.
- Publishing, deploying or pushing.

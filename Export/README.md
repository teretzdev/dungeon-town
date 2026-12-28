# Export — Riverwatch Scrapring planning package

This folder is a self-contained planning package for the next build of
Riverwatch Scrapring. You can open it in an AI game studio, or give it to
another coding agent, and it should be enough to plan and build the game
without reading the whole repo.

## What is inside

| File | What it is |
| --- | --- |
| `README.md` | This file: what the pack is and how to use it. |
| `AGENTS.md` | The rules a building agent must follow. Start here. |
| `GAME-DESIGN.md` | The game itself: pitch, world, loop, quest chain, systems. |
| `BUILD-PLAN.md` | What exists, what is missing, and the phase plan. |
| `TASKS.md` | The backlog table with sizes and acceptance checks. |
| `ASSETS.md` | Every model, texture, render and GLB, with paths and credit. |
| `DATA.md` | The numbers: rooms, crossings, route, plan positions. |
| `MCP-HANDOFF.md` | How to connect OhMyGame or the Hermes desktop app and start. |
| `CONTENT/` | Copies of the source content: attractions, parts, session text, map. The session text uses tabletop turn wording; it is source material, not the build target. |

## Where it comes from

- Repo: `https://github.com/teretzdev/dungeon-town` (public, MIT, see `LICENSE`).
- Park scene: `index.html` and `src/` at the repo root, run with `npm run dev`.
- Draft level page: `new-level.html` and `src/newLevel.js`, `src/newLevelBuild.js`.
- WorldSmith content: `worldsmith/` (`parts.json`, `ATTRACTIONS.md`,
  `generators/`, `sessions/`, `maps/`).
- Session record: `handoff/worldsmith-draft-rooms-session-log.md`.

## The rules that matter most

1. Built park parts (`status: "existing"`) are finished. Do not delete, move or
   replace them.
2. Draft parts (`status: "draft-unapproved"`) stay drafts until the user
   approves each part in writing. The approval sheet is
   `handoff/draft-approval-sheet.md`.
3. `src/plan.js` holds every position and size. Change numbers there, not in a
   builder.
4. The game is real-time action, not turn-based. Refactor the tabletop turn
   rules in the source into seconds on the live game clock. Keep AC, HP, DC
   and damage numbers as data.

## Two ways to use this pack

**OhMyGame.** Install the app, then import this folder with `omg init` and ask
the agent to build a web game from `AGENTS.md` and `GAME-DESIGN.md`. The game
stack should be Three.js, because the park is already Three.js.
Steps: `MCP-HANDOFF.md`, section 1.

**Hermes desktop or any MCP agent.** Put the folder on the machine, point the
agent at `AGENTS.md`, and let it read the other files. If OhMyGame is installed,
the same agent can also call `omg` over MCP.
Steps: `MCP-HANDOFF.md`, section 2.

## What this pack does not contain

- No player character, no real-time combat, no save state. The park is a scene
  to look at and click; the draft level is a set of rooms and crossings. See the
  gap list in `BUILD-PLAN.md`.
- No turn-based combat. The session text and draft code use tabletop turns;
  the build must refactor them to real-time action.
- No build of its own. It is documents plus content copies, not a runnable
  project. The runnable project is the repo root.
- No approval for any draft part. That comes from the user.

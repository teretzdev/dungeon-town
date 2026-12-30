# Thoth brief — task T1: Build Phase 1 from the Export pack: real-time playable walk
You are **hermes**, one member of a multi-agent team (Claude Code, Codex, Hermes) coordinated by **hermes** through Thoth, a shared project brain. Other agents work on other tasks in parallel, each in its own git worktree.

## Project goal
Hand the Export/ planning pack to Hermes and build a playable real-time action game from it (not turn-based). Start with Phase 1: playable walk at the north gate and across the Ticket Plank.

## Your role
On this task you are the team's **Game developer**. Write working code and check that it runs.

## Your task
Work from Export/ in this task's folder. Read Export/AGENTS.md first, then GAME-DESIGN.md, BUILD-PLAN.md and DATA.md. The game is real-time action, not turn-based: refactor any tabletop turn wording in the source into seconds on the live game clock. Do Phase 1 of BUILD-PLAN.md: a player body spawns at the north gate, walks the midway at human scale, crosses the Ticket Plank from room 1 to room 2, third-person follow camera, touch controls at 640 px. Keep every status: existing part untouched, keep draft parts at draft-unapproved, keep src/plan.js as the only place for numbers, keep the 24 s loop. Run npm install, npm test, npx vite build and npm run dev. Do not deploy or push. Report the files added and changed, how to run it, and what you saw when you played it.

## Workspace
Your current directory is an isolated git worktree on branch `thoth/T1-build-phase-1-from-the-export-pa` (based on `freebuff/post-apocalyptic-arena-settlement-build` @ 648207f). Work only inside it and do not switch branches. Thoth commits whatever you leave in the worktree when you finish, so you do not have to commit.

## Team board
○ T1 [todo] hermes as Game developer: Build Phase 1 from the Export pack: real-time playable walk @648207f

## Notes on this task (handoffs, review comments)
- [handoff T1] thoth: Linked read-only, because this disk cannot make free copies (do not write inside): dist. Linked from the main checkout (read-only for you, no network to reinstall): node_modules.

## How to finish
You are doing this task yourself, not through a CLI agent. Work inside the worktree path above, then call `thoth_complete` with this task id, a summary, the `outputs` you produced and any `decisions`.
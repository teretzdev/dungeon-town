# Handing the pack to OhMyGame or to Hermes

Two routes. Both end with an agent reading this folder and building.

The target is real-time action, not turn-based. Tell the agent this in the
first message. Any tabletop turn wording in the source ("each turn", "each 6 s
turn") must be refactored into seconds on the live game clock.

## 1. OhMyGame (AI game studio)

OhMyGame is an open-source studio from White Tower AI that builds browser games
with Three.js, React Three Fiber or Phaser. It imports an existing folder and
works from there. Docs: <https://www.ohmygame.ai/docs>. External agents:
<https://www.ohmygame.ai/docs/external-agents/>.

### Install

Windows: download the installer from <https://ohmygame.ai/download/windows>.
macOS: <https://ohmygame.ai/download/mac>. Linux: the install script
`https://ohmygame.ai/install.sh`.

### Start a project from this folder

    cd Export
    omg init          # add OhMyGame to this folder
    omg preview       # print a local address to preview the game
    omg setup         # install the ohmygame Skill for the agent
    omg status        # check the engine and the current folder

### Connect an external agent over MCP

Turn on Settings, then External agents, then MCP Server in the app. Add this to
the MCP client config:

    {
      "mcpServers": {
        "ohmygame": {
          "command": "omg",
          "args": ["mcp"]
        }
      }
    }

Every `omg` command then shows up as a tool. `omg play` is the useful one: it
opens the game in a real browser and reports screenshots and console errors.

### First message to the OhMyGame agent

    Read AGENTS.md, then GAME-DESIGN.md, then BUILD-PLAN.md in this folder.
    Build a web game with Three.js that keeps the park's look.
    Build it as real-time action, not turn-based: refactor any turn or
    "each 6 s turn" wording in the source into seconds on the game clock.
    Do not change any part whose status is "existing".
    Do not approve draft parts; ask me.
    Start with Phase 1 in BUILD-PLAN.md and show me the game running.

### Notes

- Keep the keys in the app, not in the folder. The engine holds them.
- Web games are the safe choice here. The park is already Three.js.
- Import this folder, not the whole repo, unless you want the Blender files
  and the WorldSmith copies too. The whole repo is fine if there is room.

## 2. Hermes desktop, or any agent with MCP

Hermes is the desktop agent the user runs on this machine. It can read files,
run commands and use MCP servers.

### Put the pack where the agent can see it

    git clone https://github.com/teretzdev/dungeon-town.git
    # then work in dungeon-town/Export

Or copy the `Export` folder alone. It is self-contained apart from the images
in `CONTENT/` and the paths named in `ASSETS.md`.

### Start

1. Point the agent at `Export/AGENTS.md`.
2. Ask it to read `GAME-DESIGN.md`, `BUILD-PLAN.md` and `DATA.md`.
3. Ask for `TASKS.md` to be worked top down, or pick a task id.
4. If OhMyGame is installed, run `omg setup` first, then the agent can also use
   OhMyGame's canvas, asset generation and `omg play` playtests.

### First message to the Hermes agent

    Work in dungeon-town/Export.
    Read AGENTS.md first, then GAME-DESIGN.md, BUILD-PLAN.md, DATA.md.
    Build it as real-time action, not turn-based: refactor any turn or
    "each 6 s turn" wording in the source into seconds on the game clock.
    Report the phase plan back to me before you write code.
    Then do Phase 1 and show me how to run it.

## 3. What to send with the pack

- The repo link: `https://github.com/teretzdev/dungeon-town`
- The dev server: `npm install`, then `npm run dev`, then open `http://127.0.0.1:3000/`
  (`/new-level.html` is the draft level).
- The approval sheet: `handoff/draft-approval-sheet.md`. The agent must not
  approve drafts on its own.
- The session record: `handoff/worldsmith-draft-rooms-session-log.md`.

## 4. What the agent will ask you

1. Does the draft level become a second level, or a quest area inside the park?
2. Which draft parts are approved?
3. Is there a player character, and how does it fight in real-time action?
4. Should it publish a link, or stay local?

Answer those four and the agent can start Phase 1 without more input.

# Session log: Scrapyard Circuit design doc and build pass (27-28 Dec 2026)

- Chat id: `7f2dd0103870ed9a7877df8a` (branch `freebuff/7f2dd0103870ed9a7877df8a`).
- Workspace: `/workspace/chats/7f2dd0103870ed9a7877df8a` (this repo, `teretzdev/dungeon-town`).
- Build repo: `teretzdev/sable-wake`, branch `freebuff/7f2dd0103870ed9a7877df8a` (Unity 6000.3.22f1, Built-in pipeline).
- Tool used for checks: dotnet 8 harness (`/tmp/check`, rebuilt in the VM), Roslyn 4.8 syntax parse. No Unity Editor or Unity CLI in the VM.
- Date range: 2026-12-27 to 2026-12-28 (UTC).

The real code work is in `teretzdev/sable-wake`. This folder holds the standalone design doc copy (`SCRAPYARD_CIRCUIT_RAID_DESIGN.md`, 1,396 lines), which matches `docs/reference/scrapyard-circuit/SCRAPYARD_CIRCUIT_RAID_DESIGN.md` in sable-wake byte for byte.

## Commits in `teretzdev/sable-wake` (branch `freebuff/7f2dd0103870ed9a7877df8a`, pushed)

| Commit | What |
|---|---|
| `ba9e631` | Scrapyard build pass: closed 5 rule gaps in the design doc parts 1-8 and rebuilt it; Arena (T13), save store (T14), raid loop (T21), raid enemies (T22, box enemies with `RaidAiRules`, no Emerald AI), 7 raid maps (T23), content depth T30-T34; self-tests; docs (decision rows 56-62). |
| `597f3c0` | Raid loop gaps: 10 loose crates, exfil pad colours follow the rolled types, Goblin Town trader stalls. `RaidLoopSelfTest` 58 -> 75 checks. |
| `ba05fee` | No-wager arena option: `CanEnter`, `TryEnterArena`, `ApplyArenaResult` take `wager = false`; `ArenaSession.WagerOn`; `LeagueUI` passes its toggle into the entry; `GarageModel` takes the option. |
| `5cecea9` | `LeagueUI`, `LoadoutUI`, `CraftUI` open over the Garage; `TraderUI` stays raid-only from Goblin Town stalls; Garage Raid button (`GarageModel.RaidBlock`); `TryEnterRaid` refuses a wrecked mech; New Game adds Pistol C + Armor Plate C (`SaveRules.StarterGear`, `save-defaults.json` matches); raid brings the loadout's picked cards (`RaidBringIn.BringLoadoutCards`). |

## Conversation flow

1. **"All of those are good. Do them all."** (8 ranked next steps for the Scrapyard Circuit build)
   - Closed 5 rule gaps in the design doc: raid wording (rival raiders in the solo build), quit = loss rule, Variant 3 priority over map traits, `saveVersion: 1` rule, Esc pause menu rule. Rebuilt the assembled doc with `assemble-design-doc.sh`.
   - Built Arena (T13), save store (T14), raid loop (T21), raid enemies (T22), 7 maps (T23), content T30-T34 in sable-wake.
   - T22 uses simple box enemies (`RaidAiRules`) until the user confirms pasting Emerald AI (decision row 59).
   - Economy simulation (200,000 runs): common run 339.8 scrap + 0.80 fuel; deep run 505.5 scrap + 1.59 fuel; deep is above the 0.8-1.2 fuel target - recorded as a finding only, no rule changed (decision row 61).
2. **Raid loop gaps:** 10 loose crates wire into `RaidMission` (30-80 scrap, 30% Ammo C, 15% common gear, 3% card; F opens; crate hides when empty). Exfil pads re-skin to rolled types (Standard amber, Quiet teal, Hot orange). Goblin Town (`RaidBootstrap.mapKey = "goblin-town"`) gets 2 trader stalls with a TRADER sign; F opens `TraderUI` through `RaidTraderBridge`.
3. **No-wager arena option:** the forced 50-500 scrap stake blocked a 0-scrap starter. The wager is now optional as section 5.7 says: no scrap needed, no stake taken, a win pays only the prize, a draw pays nothing, a loss still wrecks.
4. **Garage wiring:** league buttons open `LeagueUI` (the Garage gate no longer counts the stake, so a 0-scrap starter can pick "no wager"); new Loadout and Craft (blueprints) buttons; Raid button shows "Mech is wrecked", "Need 1 fuel cell" or "Pick a weapon" when blocked; New Game adds Pistol C and Armor Plate C.
5. **Final turn:** commit and push all work and this conversation record; return links and handoff.

## Checks run (no Unity Editor in the VM)

- Dotnet 8 harness on the engine-free code: `RulesSelfTest` 179 PASS (`RULES ALL PASS`), `ArenaSelfTest` 74 PASS, plus 12 `GarageModel` / loadout / bring-in checks - all pass.
- Earlier harness runs on the same branch: `RaidLoopSelfTest` 75 PASS, `RaidMapSelfTest` and `ContentSelfTest` pass in scratch runs.
- Roslyn syntax parse of all 73 C# files: 0 errors (syntax only, no Unity types).
- NOT verified in Unity: the Unity view, scene and UI scripts (`GarageUI`, `LeagueUI`, `CraftUI`, `LoadoutUI`, `TraderUI`, `RaidMission` view, `ArenaMatch`, `ArenaHud`, `RaidHud`) were not compiled or run. `Arena.unity` is not built (run `ArenaSceneBuilder.Build` in the Editor first). The edited Unity self-tests (`GarageSelfTest`, `UISelfTest`, `ContentSelfTest`, `DataSelfTest`, `SaveSelfTest`) were not run.

## Open items

- Run in Unity: `ArenaSceneBuilder.Build`, then `ArenaSelfTest`, `SaveSelfTest`, `RaidLoopSelfTest`, `RaidMapSelfTest`, `ContentSelfTest`, `DataSelfTest`, `GarageSelfTest`, `UISelfTest`.
- Check in play mode: new Garage buttons and layout, league screen open/enter/back, loadout pick and raid card bring-in, craft from a blueprint, raid button block messages, crate prompt and loot panel, exfil pad colours, TRADER sign, stall panel clicks.
- Step 14 raid effects (wired 30 Dec, decision row 66): armor HP, rig bag slots, picked weapon in hand and brought gear leaving the stash are now in `RaidMission.Start` via `RaidBringIn.BeginRaid`; exfil returns the gear, death loses it. `RaidLoopSelfTest` passed in the dotnet 8 harness (`RAID LOOP ALL PASS`, 12 new loadout-start checks). `RaidMission` / `RaidHud` still not run in Unity.
- Tuning (resolved 28 Dec, decision row 65): deep node fuel is now 1 fuel cell at 25% with the Uncommon part at 20%; 4 deep nodes = 504.1 scrap + 1.001 fuel (inside the 0.8-1.2 target).
- Goblin Town has 14 candidate spots; the built `Raid.unity` has 12 bays (mission logs a warning, uses 12).
- Open tasks: T03, T10, T24, T40 (WebGL build), T42, T50 (playtests), T51.
- `.meta` files are not created for most new files; Unity makes them on first import.

## Update 31 Dec 2026: MoveenSquad self-test gated

- Repo `teretzdev/sable-wake`, branch `freebuff/7f2dd0103870ed9a7877df8a-moveen-gate` (based on `main` `330d23c`; the old chat branch stopped at `9965709` and does not contain the Moveen files), commit `78869c3`.
- `MoveenSquadSelfTest` ran on every Play of `MoveenSquad.unity` and moved the squad, so the parked boot state was hidden. New `runOnStart` switch (Inspector: **Run On Start**, off by default) plus `-moveenSquadSelfTest` on the command line; `Start` logs that the test is gated, disables the component and yields. To run the test: tick **Run On Start** on `Squad SelfTest` and press Play.
- The saved scene and prefabs are unchanged (`AGENTS.md`: no hand edits to scene YAML). Check: Roslyn 4.8 syntax parse of `MoveenSquadSelfTest.cs` and `MoveenEmeraldBuilder.cs` passes, 0 errors. Not compiled or run in Unity Play mode.

# Handoff — Sable-Wake: raid loadout (Step 14), Moveen boot check and self-test gate

Date: 30-31 Dec 2026
Chat id: `7f2dd0103870ed9a7877df8a`

This workspace is `teretzdev/dungeon-town` (public). The game code is in `teretzdev/sable-wake`
(public, Unity 6000.3.22f1). This file summarizes all work done in this chat so the next person or
agent can pick it up. The standalone design copy is `SCRAPYARD_CIRCUIT_RAID_DESIGN.md` in this
workspace; it matches `docs/reference/scrapyard-circuit/SCRAPYARD_CIRCUIT_RAID_DESIGN.md` in
sable-wake byte for byte.

## 1. Where the work is

| Repo | Branch | Commit | What |
| --- | --- | --- | --- |
| `teretzdev/sable-wake` | `freebuff/7f2dd0103870ed9a7877df8a` | `9965709` | Raid start applies the Garage loadout (Step 14). This branch was made from an older tree; `main` has the same step as `89b5631`. |
| `teretzdev/sable-wake` | `freebuff/7f2dd0103870ed9a7877df8a-moveen-gate` (based on `main` `330d23c`) | `78869c3` | `MoveenSquadSelfTest` runs only on purpose. **Open: merge into `main`.** |
| `teretzdev/dungeon-town` | `freebuff/7f2dd0103870ed9a7877df8a` | `a01ab52`, `ec128ee`, this handoff | Session log notes and this handoff. |

Links:
- Game repo: https://github.com/teretzdev/sable-wake
- Open a pull request for the gate:
  https://github.com/teretzdev/sable-wake/pull/new/freebuff/7f2dd0103870ed9a7877df8a-moveen-gate
- Session log: `docs/session-log-2026-12-28-scrapyard-circuit.md`

`main` was not pushed from this chat. Other chats have pending work on the PC's `main` copy
(`GuardBays.unity`, `RefitBay*` materials); it is not part of this handoff.

## 2. Step 14: loadout at raid start (sable-wake `9965709`)

What changed:
- `Assets/Scripts/Raid/RaidActions.cs`: `RaidInventory.equipped`; `RaidStartState`;
  `RaidBringIn.BeginRaid(save, inv)` moves the worn gear (weapon, attachment, armor, rig) out of
  the stash and sets max HP from the armor, the bag slots from the rig, lifts the picked weapon,
  and moves brought items and picked cards from the stash to the bag. `Ammo C` adds 2 reserve
  magazines. `BuildHaul` returns the equipped gear on exfil; death loses it. `Clear` clears the
  equipped set.
- `Assets/Scripts/Raid/RaidMission.cs`: `Start` applies the loadout (`applyLoadoutOnStart`),
  `PlayerHp` / `PlayerMaxHp`, the weapon in hand (`SetupWeaponInHand`, `WithAttachment`), and
  `UpdateHud` shows HP and the weapon.
- `Assets/Scripts/UI/RaidHud.cs`: `hpText`, `weaponText`, `SetHp`, `SetWeapon`; the top bar moved
  to fit them.
- Self-tests: `Assets/Editor/RaidLoopSelfTest.cs` new `LoadoutStartChecks` (12 checks);
  `Assets/Editor/ContentSelfTest.cs` 2 `BeginRaid` checks.
- Docs: `planning/33-scrapyard-build-pass.md`, decision row 66, `HANDOFF.md`.

Rules used:
- Worn or fitted gear takes 0 bag slots; brought consumables take 1 slot each; `Ammo C` adds 2
  reserve magazines (melee stays 0). Exfil returns worn and carried gear; death loses it.

## 3. MoveenSquad boot check (no code change)

Question: should the companion and enemy mechs start parked at boot?

- Yes. `MechPilotable` starts in `Parked`; `Start()` calls `ParkNow(true)` and suspends the AI after
  0.25 s. A mech becomes `Active` only from a saved Active state or from `WakeAiOwner()`, which
  `PilotController.DismountRoutine` calls after the pilot gets out.
- All three prefabs (`Moveen_Player`, `Moveen_Companion`, `Moveen_Enemy`) serialize `state: 0`
  (Parked); the scene has no override.
- The boot view came from `Squad SelfTest`: the object was active in `MoveenSquad.unity`, so
  `MoveenSquadSelfTest` ran on every Play, took over all three mechs and ended with the bot behind
  the patrolling enemy at `(18, 0, -10.8)`.
- Fix: do not change the wake code. Gate the self-test instead.

## 4. Self-test gate (sable-wake `78869c3`)

- `Assets/SelfTest/MoveenSquadSelfTest.cs`: new `runOnStart` switch (Inspector: **Run On Start**,
  off by default) and the command-line switch `-moveenSquadSelfTest`. If neither is set, `Start`
  logs `[MoveenSquad] self-test gated (off): ...`, disables the component and returns. A normal
  Play leaves all three mechs parked with the companion and enemy AI paused.
- To run the test: open `Assets/Scenes/MoveenSquad.unity`, select `Squad SelfTest`, tick
  **Run On Start**, press Play. The result goes to `Temp/moveen-squad-result.txt` (`ALL PASS` or
  `N FAILED`). Press Stop to drop the tick; do not save the scene with it on.
- The scene YAML and prefabs were not hand-edited (`AGENTS.md`: scenes are rebuilt by
  `MoveenEmeraldBuilder`). A rebuilt scene adds the same component, which defaults to gated.
- Docs: `HANDOFF.md` new section, `TASKS.md` T22 note, decision row 92.

## 5. Checks

Run here (cloud VM, no Unity Editor or CLI):
- Step 14: dotnet 8 harness compiled the real `RaidActions.cs` with stubs -> `RAID LOOP ALL PASS`,
  0 FAIL (includes the 12 `LoadoutStartChecks`); mirrored `ContentSelfTest` block -> PASS;
  Unity-stub compile of `RaidMission.cs`, `RaidHud.cs`, `RaidActions.cs`, `Weapon.cs`,
  `RaidMaps.cs`, `TraderUI.cs` and the UI scripts -> 0 errors, 0 warnings; Roslyn parse of 73 C#
  files -> 0 errors.
- Gate: Roslyn 4.8 syntax parse of `MoveenSquadSelfTest.cs` and `MoveenEmeraldBuilder.cs` ->
  0 errors.

Not checked here:
- Nothing ran in Unity. The raid view and `RaidHud` were not compiled or run in Unity;
  `MoveenSquad.unity` was not opened in Play mode; the PC project was not reachable (Unity MCP
  was offline in other chats).
- The gate was only syntax-checked; it was not compiled or run in Unity.

## 6. To check on the PC

1. Merge the `-moveen-gate` branch into `main` (or open the pull request above).
2. Open `Assets/Scenes/MoveenSquad.unity`, leave **Run On Start** off, press Play: the console shows
   the gated line, all three mechs stay parked, and the companion and enemy AI stay paused.
3. Tick **Run On Start**, press Play: `MoveenSquadSelfTest` runs to `ALL PASS`; result in
   `Temp/moveen-squad-result.txt`. Untick it before a normal run.
4. Run `RaidLoopSelfTest` and `ContentSelfTest` in Unity, then check that the Raid HUD shows HP and
   the weapon magazine and reserve.

## 7. Open follow-ups (not in this work)

- Raid: shield HUD, medkit and grenade use, player damage to HP.
- Weapon and attachment stats exist in two tables (`Weapon.cs` and `PartData.cs`); one source
  would be cleaner.
- `MoveenSquad.unity` was not rebuilt; the builder adds the gated component on the next rebuild.

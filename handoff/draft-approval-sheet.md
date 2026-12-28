# Draft approval sheet

Every part below is `draft-unapproved` in `src/worldsmith.js` and
`worldsmith/parts.json`. Nothing here moves or replaces a built part. A part
becomes real only when the user writes the word approve next to it.

How to use it: read the row, look at the part on the dev server, then write
`approve` or `hold` in the last column. Send the sheet back. The integration
session then flips the status in `src/worldsmith.js`, reruns
`npm run worldsmith`, and adds the part to the tests.

## Park parts (built in `src/expansion.js`, `src/coasters.js`)

| # | Part | id | Place (x, z) | Size | Check before approval | Decision |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | The Tilted Teacup Exchange | `teacup-shop` | (-42, 43) | 9.1 m cracked teacup, 3.66 m counter | Reads as a shop, click gives Mags's stock line, wind-up heads turn | approve \| hold |
| 2 | The Klown Keep | `klown-keep` | (-18.5, 43) | 10 x 11 m pen, 3.2 m hoarding, 12 m head | Fits between the carnival tent and the Sump | approve \| hold |
| 3 | The Klown Gate | `klown-gate` | (-18.5, 37.5) | 4.0 x 4.4 m gate, padlock | Riddle opens it only while the key is carried; the teeth trap fires on a bad answer | approve \| hold |
| 4 | The Big-Top Key | `big-top-key` | (34.1, 23.2) | 2.3 m key on a crate | Turns on the 24 s loop, click takes it, sign reads at the room camera | approve \| hold |
| 5 | The Killer Klowns | `killer-klowns` | (-18.5, 43) | 6 figures, 4.3-5.2 m | The warden head breaks on the third hit; the DC 13 save fires | approve \| hold |
| 6 | The Spiked Pits | `spiked-pits` | (-25.05, 43) | 5 pits, r 1.3-1.7 m | Closes every way round the keep except gate and doors | approve \| hold |
| 7 | The Bone Rattler | `bone-rattler` | (79, 22) | 21 x 11 m plan, 13 m tall | Runs two trains, clear of the moat and the wall | approve \| hold |
| 8 | The Violet Comet | `violet-comet` | (-66, 80) | 21 x 11 m plan, 15 m tall | Runs two trains, billboard faces the yard | approve \| hold |

## Draft level rooms (the 10 rooms on `/new-level.html`)

| Room | Scene | Landmark | Note | Decision |
| --- | --- | --- | --- | --- |
| 1 | 1 | North gate arch, ticket booths, weapon-rack turnstile | Entry | approve \| hold |
| 2 | 3 | Three dark carnival tents | Midway hub | approve \| hold |
| 3 | 2 | Fighting bowl under the Grand Top (park model, 0.34 scale) | Hub | approve \| hold |
| 4 | 3 | Crooked House (park model, 0.72 scale) | Hides the crawlspace | approve \| hold |
| 5 | 3 | Tilted Teacup shop (park model, 1.15 scale) | Shop | approve \| hold |
| 6 | 3 | Spiked pits | Trap run | approve \| hold |
| 7 | 4 | Klownlock Gate mouth | Riddle | approve \| hold |
| 8 | 3 | Showground Big Top (park model, 0.9 scale) with the key | Key room | approve \| hold |
| 9 | 5 | Keep exit service chute | Exit | approve \| hold |
| 10 | 5 | Klown Keep towers, warden head, klowns | Climax | approve \| hold |

## Known gaps before approval

1. Settled on 2026-12-23: the big-top pennant was hidden behind the room scene
   board from the room camera, so it now flies from a short mast on the tent eave
   at about 4.6 m in room 8, below the board's 11.9 m lower edge. The ray test
   puts it in the centre of the room 8 view. Not seen in a screenshot yet.
2. The Warden Morale save fires at the end of each 6 s turn in the park, but at
   the start of each klown turn in the WorldSmith session. Pick one.
3. The draft level and the park show the same models at different scales. Check
   the teacup shop (1.15) and the big top (0.9) for doorway scale.
4. No sound cue marks the gate opening or the warden head breaking.

## Status rule

A part that is approved keeps its geometry and its place. A part that is held
stays in the code and on the dev server, and stays out of the base park.
Rejecting a part means the user says so; do not delete it without that word.

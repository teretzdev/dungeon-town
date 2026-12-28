# Data

The numbers a builder needs. Everything here is in the repo; this file is the
readable copy. Metres, unless a table says pixels.

## 1. Coordinate system

- Ground plane is XZ, up is +Y, units are metres.
- The bowl centre is (7, -16). The wall circuit covers about 409 m.
- `src/plan.js` is the only source of positions and sizes. Builders read it.
- The WorldSmith map is a PNG, 1228 x 1780 pixels. Room markers use PNG pixels
  with the origin at the top left.

## 2. Park plan (from `src/plan.js` and `worldsmith/ATTRACTIONS.md`)

| Thing | Place (x, z) | Size |
| --- | --- | --- |
| The Scrapring bowl | (7, -16) | pit 12.8 m across, 3.1 m deep; tiers to 28.4 m; walkway at 18.2 m |
| The Grand Top | (7, -16) | eave r 20.6 m, eave 19.6 m, peak 40 m, 8 masts, orb at 24.5 m |
| Showground Big Top | (32, 25) | r 7 m, eave 4.2 m, peak 11 m |
| Sideshow Tent | (21, 31) | r 4 m, eave 3.1 m, peak 6.4 m |
| Mirror Tunnel | (25.2, 16.55) | 7.5 m run, 2.9 m wide, 2.5 m tall |
| The High Bridge | (7.25, -38.75) | 17.5 m span, deck 5.4 m, 2 m wide |
| Dark Carnival main tent | (-7.4, 27.7) | r 8 m, peak 14 m |
| Dark Carnival klown tent | (36.5, -25.6) | r 7 m, peak 13 m |
| Dark Carnival blacklight tent | (-24.4, -26) | r 6.4 m, peak 11 m |
| The Klown Mouth | (-19, -33) | mouth gate |
| Fake Fronts | (-16, 25) | 3 fronts, 7-8 m wide, 8.5-9.5 m tall |
| Big Wheel | (37, -40) | 6.2 m rim, 5 m ground |
| Helter-Skelter | (11, 22) | 10 m mast, chute 9.2 m to 3.2 m, one lap of the 18.2 m ring, 4 stops |
| Wall of Death | (23, -49) | 24 panels, 7.4 m tall, 5.4 m ground |
| The Thrill Yard | (31, -3) | 15 x 13 m |
| The Exchange | (-16, -9) | 18 x 8 m, 5 stalls |
| Bookmaker's Row | (9, 10) | 26 x 8 m, 6 windows |
| The Crooked House | (-7, -38) | 16 x 9 m |
| The Camp | (22, -36) | 10 x 9 m |
| The Sump | (-31, 36) | 9 x 9 m |
| The Cool World Wall | (-1, -53) | 6.4 x 5.2 m front, 9 m checkerboard |
| The Scrapring Wall | (0, 0) | 409 m, 5 gates, 5 m moat, 9 towers, 2 cranes |

## 3. Draft parts (all `draft-unapproved`)

| id | Place (x, z) | Size |
| --- | --- | --- |
| `teacup-shop` | (-42, 43) | 9.1 m teacup, 3.66 m counter |
| `klown-keep` | (-18.5, 43) | 10 x 11 m, hoarding 3.2 m, head about 12 m |
| `klown-gate` | (-18.5, 37.5) | 4.0 x 4.4 m |
| `big-top-key` | (34.1, 23.2) | 2.3 m key on a 1.5 m crate |
| `killer-klowns` | (-18.5, 43) | 6 figures, 4.27-5.18 m |
| `spiked-pits` | (-25.05, 43) | 5 pits, r 1.3-1.7 m |
| `bone-rattler` | (79, 22) | 21 x 11 m plan, 13 m tall |
| `violet-comet` | (-66, 80) | 21 x 11 m plan, 15 m tall |

## 4. Draft level rooms

`format: riverwatch-new-level/1`, entry room 1, 10 rooms, 9 crossings.

| Room | Shape | PNG x, y | Size (px) | Scene | Links | Title |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | square | 437, 1088 | 130 x 140 | 1 | 2, 3 | North Gate Into the Scrapring |
| 2 | square | 438, 888 | 140 x 115 | 3 | 1, 4, 5 | The Three Dark Carnival Tents |
| 3 | square | 578, 1088 | 145 x 155 | 2 | 1, 6, 7 | The Scrapring Fighting Bowl |
| 4 | square | 478, 705 | 118 x 125 | 3 | 2, 8 | The Crooked House |
| 5 | square | 642, 898 | 170 x 135 | 3 | 2 | The Tilted Teacup Exchange |
| 6 | square | 785, 1098 | 170 x 135 | 3 | 3 | The Spiked Pits of the Smiling Floor |
| 7 | circle | 585, 1392 | r 100 | 4 | 3, 9, 10 | The Klownlock Gate |
| 8 | circle | 520, 495 | r 108 | 3 | 4 | The Showground Big Top |
| 9 | circle | 880, 1392 | r 100 | 5 | 7 | Keep Exit: Service Chute |
| 10 | square | 335, 1415 | 168 x 132 | 5 | 7 | The Klown Keep and the Lime Warden Head |

## 5. Crossings

Every pair of rooms is split by a pit, so a player cannot walk across. Each
link is its own kind of crossing.

| id | From - to | Kind | Name |
| --- | --- | --- | --- |
| `north-plank` | 1 - 2 | plank | Ticket Plank |
| `gate-bowl` | 1 - 3 | plank | Gate Walk |
| `bowl-pits` | 3 - 6 | plank | Pit Walk |
| `tents-funhouse` | 2 - 4 | slide | Crooked Crawl Tube |
| `funhouse-bigtop` | 4 - 8 | slide | Service Chute |
| `tents-teacup` | 2 - 5 | spring | Teacup Spring Pads |
| `bowl-gate` | 3 - 7 | coaster | Scrap Coaster |
| `gate-keep` | 7 - 10 | spring | Keep Spring Pads |
| `gate-exit` | 7 - 9 | chute | Exit Chute |

Kinds: `plank` boards over the pit, `spring` launch pads, `slide` funhouse tube,
`chute` ribbed service slide, `coaster` short neon track.

## 6. Walk route

18 steps, out and back on each branch, the way a tabletop party would walk it:

    1 - 3 - 6 - 3 - 1 - 2 - 4 - 8 - 4 - 2 - 5 - 2 - 1 - 3 - 7 - 10 - 7 - 9

`routeIsLinked()` in `src/newLevel.js` proves each step joins two linked rooms.

## 7. Scenes

| Scene | Title | Rooms | Objective |
| --- | --- | --- | --- |
| 1 | North Gate Into the Scrapring | 1 | Get in safely and learn the rules, threats and shortcuts. |
| 2 | The Scrapring Fighting Bowl | 3 | Survive or exploit the bowl to reach the key route. |
| 3 | Crossing the Midway of Bad Ideas | 2, 4, 5, 6, 8 | Cross the midway, gather clues, take the key. |
| 4 | The Klownlock Gate | 7 | Answer the riddle, avoid the teeth, open the gate. |
| 5 | Klown Keep and the Lime Warden Head | 10, 9 | Survive, break the warden head, escape. |

## 8. Rules numbers

| Rule | Value |
| --- | --- |
| Motion loop | 24 s (`LOOP_SECONDS`) |
| Lamp chase | 4 sweeps a loop |
| Baked clip name | `riverwatch-loop`, 12 keys a second |
| Teeth trap sulk | 60 s |
| Gate seal after the key opens it | 10 min |
| Klown panic | 1 min, save repeated every 6 s of play (legacy text says "turn") |
| Warden head | AC 12, 24 hp, 8 damage a hit, so it breaks on the third hit |
| Warden Morale save | DC 13 Wisdom, +1, 18 m |
| Klown hit roll | d20 against AC 12; 12 or more hits, natural 1 misses, natural 20 hits |
| Key | 2.3 m, 8 lb, on a crate in the Showground Big Top |
| Riddle answer | "The key" |
| Gate stash | 300 gp of neon junk |
| Dusk fade | 1.5 s |
| Reduced motion | jumps to the end state |

Every time above is seconds on the live game clock. The session text and the
draft code use tabletop turn wording ("each turn", "each 6 s turn"); the build
must refactor those rules into real-time action. AC, HP, DC and damage numbers
stay as data; turns and rounds do not.

## 9. Animated node names

Node names must be unique, because `Motion._channel` throws on a duplicate.

`big-top-key`, `big-top-pennant`, `teacup-klown-0`, `teacup-klown-1`, plus the
names `Motion` makes itself: `wheel-N`, `rider-N`, `spin-N`, `flap-N`.

The `big-top-pennant` flag flies from a short mast on the tent eave, at angle
`0.2 + (TAU / 8) * 1.5` round the rim, radius `r + 0.35`, height `eave + 0.9`.
In room 8 (0.9 scale, eave 4.2) that is about 4.6 m, below the scene board's
11.9 m lower edge, so the room camera sees it.

## 10. Content format

- `worldsmith/parts.json`: `format: "riverwatch-worldsmith/1"`, 32 parts, each
  with `status` `existing` or `draft-unapproved`.
- `src/newLevel.js`: `format: "riverwatch-new-level/1"`, `status:
  "draft-unapproved"`.
- `newLevelSummary()` gives the level as plain data for a level file or a HUD.

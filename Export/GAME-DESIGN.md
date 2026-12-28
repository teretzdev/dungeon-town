# Riverwatch Scrapring - unified game design

Status: design doc for the integration build. Format: draft, written to be
rebuilt as one playable game.
Source of truth for every number: `src/plan.js`, `worldsmith/ATTRACTIONS.md`,
`src/newLevel.js`. Where this doc proposes something new, it says so.

Build target: **real-time action, not turn-based.** The game runs on a live
clock, in seconds of play. The session text and the draft code borrow tabletop
language (turns, "each 6 s turn", AC, HP, saves). Keep the AC, HP, DC and
damage numbers as data, but refactor every turn-based rule into continuous
real-time action. No turns, no rounds, no turn order.

---

## 1. Pitch

Riverwatch Scrapring is a walled salvage stronghold with a blacklight carnival
crammed inside it. The player arrives through the North Gate, crosses a crooked
midway lit by UV paint, and finds a fighting bowl under a single 40 m tent. The
town runs on scrap, bets and bad jokes. To leave the midway and reach the
Klown Keep, the player must take an oversized key from the Showground Big Top,
answer a riddle spoken by a gate that bites, then break the lime warden head
that keeps six killer klowns in step. The hour is night. The paint is glowing.
Everything is one size too big.

The fantasy: a Mad Max junkyard dressed as a cheap carnival, where the rides
are load-bearing and the jokes are threats.

What exists today: a Three.js park scene at `/` (about 45 parts, 409 m of
wall), and a separate draft level page at `/new-level.html` built from a
WorldSmith session and a ten room map. Neither is a game with a player yet. The
park is a place to look at and click. The draft level is a place to ride
crossings through.

---

## 2. Tone and art rules

- Scrap first. Every structure is welded, bolted, baled or propped. Cars are
  crushed into bales for the wall. A tent is a mast and torn canvas.
- Blacklight second. UV paint, neon tubes and unlit materials carry the colour.
  By day the yard is grit and rust. At dusk the paint wakes up.
- Weird scale is on purpose. Things are too big, too small or in the wrong
  place. A 40 m tent covers a 12.8 m pit. A 12 m klown head guards a 4 m gate.
  A 2.3 m key opens a padlock the size of a chest. A 9.1 m teacup is a shop.
- No copied film art. The reference is the feel of a junkyard carnival, not a
  frame from a film. Names, signs and faces are original.
- Palette from `worldsmith/parts.json`: `#ff2fb4`, `#2ee6ff`, `#a6ff3d`,
  `#9b5bff`, `#ffb066`, plus rust `#50463a`.
- Two light states only: day (sun, low fog, rust and canvas) and dusk (violet
  moon, six blacklight lamps, glowing paint). The switch is one 1.5 s blend.
- Motion is slow and loops. One loop is 24 s. Nothing in the park moves faster
  than a fairground ride unless the player clicks it.

---

## 3. The park as a place

The wall: 44 corners, 409 m of crushed car rampart, five gates, a 5 m moat,
nine towers and two cranes. The yard inside holds one ring and six territories,
joined by a covered crooked midway at 18.2 m from the ring centre.

| Part | Place (x, z) | Size | Role |
| --- | --- | --- | --- |
| The Scrapring (bowl) | (7, -16) | pit r 6.4 m, 3.1 m deep, tiers to r 14.2 m, walkway r 18.2 m | hub and arena |
| The Grand Top | (7, -16) | eave r 20.6 m at 19.6 m, peak 40 m, 8 masts at r 15 m, orb at 24.5 m | the one roof over the bowl |
| Bookmaker's Row | (9, 10) | 26 x 8 m | betting |
| The Exchange | (-16, -9) | 18 x 8 m | water, fuel, armour, food, clinic |
| The Thrill Yard | (31, -3) | 15 x 13 m | five fairground games |
| The Crooked House | (-7, -38) | 16 x 9 m | funhouse, UV klowns |
| The Camp | (22, -36) | 10 x 9 m | crews, cook fires, water tower |
| The Sump | (-31, 36) | 9 x 9 m | chained pump house at the alley end |
| Showground Big Top | (32, 25) | r 7 m, eave 4.2 m, peak 11 m | holds the big-top key |
| Sideshow Tent | (21, 31) | r 4 m, peak 6.4 m | barker and two acts |
| Mirror Tunnel | (25.2, 16.55) | 7.5 m run, 2.9 m wide | walk and ride into the big top |
| The High Bridge | (7.25, -38.75) | 17.5 m span, deck 5.4 m | crooked bridge over the gate road |
| Dark Carnival, main tent | (-7.4, 27.7) | r 8 m, peak 14 m | blacklight tent with a lamp switch |
| Dark Carnival, klown tent | (36.5, -25.6) | r 7 m, peak 13 m | same kit |
| Dark Carnival, blacklight tent | (-24.4, -26) | r 6.4 m, peak 11 m | same kit |
| The Klown Mouth | (-19, -33) | gate sized painted mouth | a door that is a mouth |
| Fake Fronts | (-16, 25) and two more | 7 to 8 m wide, 8.5 to 9.5 m tall | flat painted buildings |
| Big Wheel | (37, -40) | rim 6.2 m, two planes | one turn a loop |
| Helter-Skelter | (11, 22) | 10 m mast, chute 9.2 m to 3.2 m, one lap | the only way round the ring |
| Wall of Death | (23, -49) | 24 panels, 7.4 m tall | two bikes on the rim |
| The Cool World Wall | (-1, -53) | 6.4 x 5.2 m board, 9 m floor | flat cartoon ink |
| Bone Rattler | (79, 22) | 21 x 11 m plan, 13 m tall | coaster outside the moat |
| Violet Comet | (-66, 80) | 21 x 11 m plan, 15 m tall | coaster outside the moat |

Rules the plan enforces:

- The walkway round the bowl is shut in four places between the four slide
  stops, so no walker gets round the ring. Each shut keeps 5 m clear of every
  gate opening (`gateClear`), so no shut seals an entrance.
- The six plot doors are shut on the ring side too. The gate avenue is open.
- Every loose piece (wrecks, small tents, signs) is checked against plots as
  rectangles, the bowl, the roads and the wall by `openGround` in
  `src/plan.js`.

Draft parts, not yet approved, sit on ground outside or beside the park:

- Tilted Teacup Exchange at (-42, 43), a 9.1 m cracked cup on a 4.4 m saucer.
- Klown Keep at (-18.5, 43), a 10 x 11 m pen, walls 3.2 m, gate at
  (-18.5, 37.5) 4.0 x 4.4 m, one open stage door east, one back door south.
- Big-Top Key at (34.1, 23.2) on a crate, 2.3 m long, turning.
- Six killer klowns inside the keep, 4.3 to 5.2 m tall, plus a lime warden
  head (AC 12, 24 hp).
- Five spiked pits round the keep, r 1.3 to 1.7 m.
- Two coasters outside the moat.

---

## 4. The draft level as a playable run

The draft level takes the ten room WorldSmith map and the five scene session.
Each room is an island in a spiked pit. A player cannot walk between islands;
every map link is a crossing.

### Rooms

| Room | Scene | Landmark | What it is for |
| --- | --- | --- | --- |
| 1 | 1 | North gate arch, two ticket booths, weapon-rack turnstile | entry, sets the rules |
| 2 | 3 | Three dark carnival tents | midway hub, keeps three clues |
| 3 | 2 | Fighting bowl under the Grand Top | hub, arena hazards |
| 4 | 3 | Crooked House | hides the crawlspace |
| 5 | 3 | Tilted Teacup Exchange | shop, Mags "Teeth" Volgrin |
| 6 | 3 | Spiked pits | trap run |
| 7 | 4 | Klownlock Gate mouth | riddle door |
| 8 | 3 | Showground Big Top with the key | key room |
| 9 | 5 | Keep exit service chute | escape |
| 10 | 5 | Klown Keep, warden head, klowns | climax |

### Crossings

| Crossing | Rooms | Kind | Name |
| --- | --- | --- | --- |
| north-plank | 1 to 2 | plank | Ticket Plank |
| gate-bowl | 1 to 3 | plank | Gate Walk |
| bowl-pits | 3 to 6 | plank | Pit Walk |
| tents-funhouse | 2 to 4 | slide | Crooked Crawl Tube |
| funhouse-bigtop | 4 to 8 | slide | Service Chute |
| tents-teacup | 2 to 5 | spring | Teacup Spring Pads |
| bowl-gate | 3 to 7 | coaster | Scrap Coaster |
| gate-keep | 7 to 10 | spring | Keep Spring Pads |
| gate-exit | 7 to 9 | chute | Exit Chute |

Crossing kinds: `plank` boards over the pit, `spring` launch pads, `slide`
striped funhouse tube, `chute` ribbed service slide, `coaster` a short neon
track with a seat.

The walk is 18 steps, and branches are walked out and back:
1, 3, 6, 3, 1, 2, 4, 8, 4, 2, 5, 2, 1, 3, 7, 10, 7, 9.

### Scenes

| Scene | Title | Rooms | Objective |
| --- | --- | --- | --- |
| 1 | North Gate Into the Scrapring | 1 | Get in safely and learn the yard's rules, threats and shortcuts |
| 2 | The Scrapring Fighting Bowl | 3 | Survive or work the bowl to reach the route to the big top |
| 3 | Crossing the Midway of Bad Ideas | 2, 4, 5, 6, 8 | Gather clues and take the big-top key |
| 4 | The Klownlock Gate | 7 | Solve the riddle, avoid the teeth trap, open the gate |
| 5 | Klown Keep and the Lime Warden Head | 10, 9 | Break the warden head and escape |

Per room, from `src/newLevel.js`: read-aloud text, 3 to 5 key features, one
monster with AC and HP, NPCs, traps, puzzles and loot. Examples: the Scrapring
Lookout (AC 12, HP 11), Ringmaster Bolo Vane, Fortuna Stitch, Mags "Teeth"
Volgrin, the Klown Gate Biter (AC 16, HP 45), Killer Klowns (AC 15, HP 52),
the Lime Warden Head (AC 12, HP 24), the Helter-Skelter Ring Drop and the
Klownlock Teeth Trap. Loot includes the Scrapring Entry Token, the Arena Token
(a reroll), Route Chalk, Fortuna's Marked Card, Teacup Exchange Scrip, the
Big-Top Key, the Keep Keyring, the Warden Core Shard and the Klown Scrap
Trophy.

Every island carries one 6.8 x 3.4 m scene board at 13.6 m with the room number,
scene name and objective, and every crossing carries a 4.8 x 1.8 m badge with
its type and both room numbers.

---

## 5. Core loop and quest chain

1. Enter through the North Gate. Read the yard: blacklight arrows, ticket
   booths, roaming scavengers, ride music.
2. Reach the bowl under the Grand Top. Win, cheat or talk the ringmaster round
   for a Ring Exit Token. Take the route toward the showground.
3. Cross the midway. Three tents give clues; the Crooked House hides a
   crawlspace to the big top service platform; the teacup shop sells hints.
4. Enter the Showground Big Top. Click the 2.3 m key on its crate to take it.
5. Go to the Klown Gate. Wrong answers ("A klown", "A padlock"), and picking the
   lock, trip the teeth trap.
6. Answer "The key" while carrying the key. The gate swings open and a 300 gp
   neon cache shows in the threshold. Clicking the opened gate again trips a
   hidden mechanism: it seals for 10 minutes behind barred teeth.
7. Inside the keep, the player attacks the lime warden head in real time. Each
   hit rolls a d20 against AC 12 and deals 8 damage out of 24, so the third hit
   breaks it. Each hit, and the breaking hit, makes every klown within 18 m
   roll a DC 13 Wisdom save (+1) or panic. Today this is a single click on the
   head; in the build it becomes a live attack with a cooldown, not a
   turn-based action.
8. A panicking klown runs for the nearest open exit for 60 s and repeats the
   save every 6 s of play. Break the head and the keep breaks with it.
9. Leave by the service chute, the stage door or the back door.

Timers:

| Timer | Value | What it does |
| --- | --- | --- |
| Motion loop | 24 s | every moving part repeats whole turns or flaps |
| Teeth trap lockout | 60 s | the gate stays shut and noisy after a bad answer |
| Gate seal | 600 s | the gate stays barred after a second click |
| Klown panic | 60 s | one panicked minute, save every 6 s of play |
| Note line | 4.6 s | a HUD message fades out |

Gap: the WorldSmith session repeats the Warden Morale save at the start of each
klown turn; the park code repeats it at the end of each 6 s turn. Both use
legacy turn wording. The build is real-time action, so pick one timer in
seconds of play (T4) and drop the turn words.

---

## 6. Player verbs and controls today

These exist in the source. None of them is a player character. Click attacks
and click picks are placeholders: the build replaces them with real-time
action controls (move, aim, attack with a cooldown, dodge or run). Do not copy
a turn-based combat loop into the new game.

| Input | Action |
| --- | --- |
| drag, scroll | orbit and zoom the camera |
| `1` to `5` | views: 3D, Ring, Midway, Show, Plan |
| `N` or Dusk button | day and dusk blend, or `?dusk=1` at start |
| `T` or Tour button | nine view guided tour, 5.2 s a stop |
| `R` | ride the helter-skelter camera course |
| `M` | ride the mirror tunnel course |
| `S` or Sound button | ambience on or off |
| `Escape` | stop the ride, stop the tour, close the riddle panel |
| click a wheel, drum or tent | a short speed surge, or a lamp on and off |
| click a ride or attraction | start its camera ride |
| click the key | take it |
| click the locked gate | open the riddle panel |
| click the warden head | one attack roll |
| `new-level.html`: click a room or crossing | select, or ride the crossing |
| `new-level.html`: Walk the route | ride all 18 steps, pausing per room |

The riddle panel offers three spoken answers and one "Pick the lock" button.
A click on the park only fires when the pointer moves less than 6 px, so a drag
does not trigger it.

---

## 7. Systems

Motion (`src/motion.js`): one class, one loop of 24 s, baked to a glTF clip at
12 keys a second for the export. Parts turn once a loop, flags flap a whole
number of times, bulbs chase four times a loop through a shader. Live extras
(visitors, kicks) are not baked. An animated node needs a unique name; a
duplicate throws. Motion is opt-in: builders take an optional `motion` argument,
so the park calls stay still unless they ask.

Dusk (`src/main.js`): one blend of 1.5 s over sun, hemisphere, rim, fog,
environment and lamp intensity, plus a redrawn sky canvas with a moon, halo and
520 stars. Six violet lamps stand over the midway, the Crooked House front, one
tent, the gate arch and the alley. Reduced motion cuts to the end state.

Visitors (`src/visitors.js`): 12 walkers on the midway, 12 queue figures at the
slide stops, 16 round the bowl. Live only, no shadows.

Sound (`src/sound.js`): WebAudio only, off until asked, because browsers block
audio before a click. A filtered noise crowd, a 16 note calliope loop, a bass
line and a klaxon every 32 steps.

Reduced motion, phones and weak graphics: view changes and the tour jump
instead of gliding; under 640 px the panel folds to a title bar; the pixel ratio
steps down from 1 to 0.8 and 0.65 on slow frames.

---

## 8. Failure and feedback

The HUD shows one quest line and one note line.

- Quest line: `Key 0/1 · Klown Gate locked`, then `open`, `closed`, `sealed`,
  `locked (sulking)`, and a warden segment: `Warden hurt (16/24)` or
  `Warden broken`.
- Note line: one sentence per event, shown 4.6 s. It reports a hit, a miss, the
  hp left, how many klowns failed the save, a wrong answer, the gate biting, and
  the stash.
- Nothing else reports state. There is no health bar, no ammo, no timer bar and
  no save.

Gap for the game build: the player has no body, so there is no failure state
today. A rebuild needs a health or nerve bar, and a reason to fear the pits.

---

## 9. Open design questions

1. Park and draft level: is the ten room level a second page, a level above the
   park, or does the park become the room 1 to 3 area of one map? The code
   keeps them apart today.
2. Approval: eight draft parts are `draft-unapproved`. Each needs a yes or no
   before it joins the base. See `handoff/draft-approval-sheet.md`.
3. Player body: first person walk, third person follow, or the current camera
   rides plus clickable points? Proposal: third person follow, because the
   scale joke reads better with a small figure next to a 12 m head.
4. Combat: the draft has tabletop numbers (AC, HP, saves) and turn wording.
   Decision: the game is real-time action, not turn-based. Keep AC, HP, DC and
   damage as data, then refactor attacks, saves and panics into live mechanics
   on the game clock: an attack control with a cooldown, hit feedback, and
   saves repeated every 6 s of play. Drop turns and rounds from every rule.
5. Failure: proposal is a nerve meter that drops with each scare and pit fall,
   refilled by the crowd and the teacup shop.
6. Save state: key held, gate state, warden hp and the room visited flags are
   the only state that must persist.
7. Multiplayer: not planned. The park is a place to walk alone. If it is wanted
   later, the bowl is the only natural arena.
8. Sound for events: the gate opening and the warden head breaking have no cue
   today. Proposal: two short WebAudio hits.
9. Talk, trade and riddle text live in `src/newLevel.js` and `ATTRACTIONS.md`
   only. A rebuild needs them as one dialogue file.
10. Art budget: the park is procedural geometry and canvas textures, with four
    GLB stills and two compressed scene GLBs (963 kB and 1.09 MB).

# Task R1c — Phase 1 real-time playable walk. WRITE CODE FIRST.

You are Hermes, working in the current folder (the T1 git worktree). The game is
a REAL-TIME ACTION game, not turn-based.

**Do NOT call read_file, search_files or read any repo file — except this brief.**
Every fact you need is below. Your first tool call after reading this brief must
CREATE the files. Prefer one `execute_code` call that writes all three new files
with Python `open(..., "w")`, then one call that edits the three existing files,
then one call that runs the checks.

## 1. Create these files (one tool call)

### `play.html` (repo root)
- Standard HTML5 doctype, viewport meta, title "Riverwatch Scrapring — Phase 1 walk (real-time action)".
- `<link rel="stylesheet" href="/src/play.css" />`
- Body: `<div id="stage" class="stage"></div>` filling the viewport (canvas goes inside).
- HUD overlay (absolute, pointer-events none, children buttons pointer-events auto):
  - `<div class="hud-obj" id="hudObj">Walk from the North Gate across the Ticket Plank to room 2</div>`
  - `<div class="hud-room" id="hudRoom">Room 1 — North Gate</div>`
  - `<div class="hud-note" id="hudNote" aria-live="polite"></div>`
  - `<div class="hud-hint">WASD / arrows move · Shift run · Space jump · on touch: left stick, Jump</div>`
  - `<div class="hud-links"><a href="/">Built park</a><a href="/new-level.html">New level draft</a></div>`
- Touch controls markup: `<div class="touch" id="touch"><div class="stick" id="stick"><div class="knob" id="knob"></div></div><button type="button" class="jump" id="jumpBtn">Jump</button></div>`
- `<script type="module" src="/src/play.js"></script>`

### `src/play.css`
- `html, body { margin:0; height:100%; background:#1a1815; overflow:hidden; color:#ece6da; font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; }`
- `.stage { position:fixed; inset:0; }` canvas display block, full size.
- HUD: fixed top-left panel, dark translucent background `rgba(18,17,15,0.78)`, border `1px solid rgba(236,230,218,0.16)`, padding 10px 14px, font-size 12px, line-height 1.5, max-width min(420px, 92vw), z-index 5, pointer-events none; `.hud-obj` colour `#22e6ff`, letter-spacing .04em; `.hud-room` colour `#ff2fb4`; `.hud-note` colour `#ffd66b`, min-height 1.2em; `.hud-hint` opacity .65, font-size 10.5px, margin-top 6px.
- `.hud-links` fixed bottom-right, font-size 11px, z-index 5; links `#ffd66b`.
- `.touch { display:none; }` and `@media (max-width: 640px), (pointer: coarse) { .touch { display:block; } }`.
- `.stick` fixed bottom-left 24px, 108px circle, translucent dark with `#22e6ff` border, touch-action none; `.knob` 44px circle centred, `#ff2fb4` background, transform translate. `.jump` fixed bottom-right 28px, 82px circle, `#ff2fb4` border, dark fill, colour `#ece6da`, bold, touch-action none, user-select none.

### `src/play.js` (ES module, real-time)
Imports:
```js
import * as THREE from "three";
import { buildNewLevelGroup, layoutRooms, layoutCrossings } from "./newLevelBuild.js";
import { duskSkyTexture } from "./textures.js";
```
Setup:
- `const stage = document.getElementById("stage");`
- Renderer: `new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" })`; `setPixelRatio(Math.min(window.devicePixelRatio, 2))`; `setSize(stage.clientWidth, stage.clientHeight)`; `shadowMap.enabled = true; shadowMap.type = THREE.PCFShadowMap; toneMapping = THREE.ACESFilmicToneMapping; toneMappingExposure = 1.22; outputColorSpace = THREE.SRGBColorSpace;` append `renderer.domElement` to stage.
- Scene: `const dusk = duskSkyTexture(); dusk.mapping = THREE.EquirectangularReflectionMapping; scene.background = dusk; scene.fog = new THREE.Fog(0x2a1748, 120, 360); const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromEquirectangular(dusk).texture; scene.environmentIntensity = 0.7;`
- Lights: `new THREE.HemisphereLight(0x9db4ff, 0x2a2140, 1.0)`; sun `new THREE.DirectionalLight(0xffe8cf, 2.4)` at (-46, 90, 40), castShadow, shadow.mapSize 2048x2048, shadow camera left/right/top/bottom ±70, near 10, far 260, bias -0.0005, normalBias 0.05; rim `new THREE.DirectionalLight(0x66d9ff, 0.9)` at (60, 40, -50).
- Camera: `new THREE.PerspectiveCamera(52, w / h, 0.1, 700)`.
- Level: `const { root, motion } = buildNewLevelGroup(); scene.add(root);`
- Layout (use real functions, the numbers are given so you can test): `const rooms = layoutRooms(); const room1 = rooms.find(r => r.id === 1); const room2 = rooms.find(r => r.id === 2); const crossings = layoutCrossings(rooms); const plank = crossings.find(c => c.id === "north-plank");`
  - room1: wx -19.03, wz 14.08, hx 6.6, hz 7.15 (x span -25.63..-12.43, z span 6.93..21.23)
  - room2: wx -18.92, wz -7.92, hx 7.15, hz 5.775 (z span -13.695..-2.145)
  - north-plank: from 1 to 2, ux 0.005, uz -1, start (-18.994, 6.93), end (-18.949, -2.145), gap 9.075.

Player:
- Mesh: `new THREE.CapsuleGeometry(0.35, 1.0, 6, 12)` (radius 0.35, total height 1.7) with `MeshStandardMaterial({ color: 0x22e6ff, emissive: 0x0b6c7a, roughness: 0.4 })`, castShadow true; a small visor `BoxGeometry(0.36, 0.12, 0.14)` in `0xff2fb4` at local (0, 0.55, 0.28) (forward is +Z in local space). Group `player`; group.position is the FEET (y = ground height), capsule mesh sits at local y = 0.85, visor at local y = 1.25, z = 0.3. Add a small radial glow point light? Not needed.
- Spawn: `x = room1.wx + 0.05, z = room1.wz + 4.9, y = 0` (inside room 1, near its north edge), heading `yaw = Math.PI` so forward is -Z (toward the plank). Forward vector = `(Math.sin(yaw), 0, Math.cos(yaw))`.
- Player state: `const p = { x, y, z, yaw, vy: 0, grounded: true }`, `const RADIUS = 0.35`.

Walkable test `function groundHeight(x, z)`:
- Room 1 rect: `Math.abs(x - room1.wx) <= room1.hx - RADIUS && Math.abs(z - room1.wz) <= room1.hz - RADIUS` → return 0.
- Room 2 rect: same with room2 → return 0.
- Plank: project point on segment `plank.start → plank.end`: `const dx = plank.end.x - plank.start.x, dz = plank.end.z - plank.start.z; const L = Math.hypot(dx, dz); const t = ((x - plank.start.x) * dx + (z - plank.start.z) * dz) / (L * L);` if `t >= -0.02 && t <= 1.02` and perpendicular distance `<= 0.55` → return 0. That makes a 1.1 m-wide walkway on the 9.075 m Ticket Plank.
- Else return `null` (pit).

Movement each frame (`dt = Math.min(clock.getDelta(), 0.05)`):
- Input vector from keys (KeyW/ArrowUp forward +1, KeyS/ArrowDown back, KeyA/ArrowLeft left, KeyD/ArrowRight right) plus touch stick: `ix = (d ? 1 : 0) - (a ? 1 : 0) + stickX`, `iz = (w ? 1 : 0) - (s ? 1 : 0) + stickY`; clamp vector length to 1. Camera-relative: camera forward on XZ is from the follow camera toward the player; use `camYaw` (the camera's current yaw) so forward = `(-sin(camYaw), 0, -cos(camYaw))` when the camera looks along its own direction. Simpler: compute cam forward `f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize();` right = `f × up`... right = `new THREE.Vector3(-f.z, 0, f.x)`. `move = f * iz + right * ix`; if length > 1 normalise.
- Speed `const speed = (keys.has("ShiftLeft") || keys.has("ShiftRight") || touchRun) ? 7 : 4.2;` (touchRun can be stick pushed past 0.85 → run). New candidate x/z = p.x + move.x * speed * dt, p.z + move.z * speed * dt. Slide by axis: try (nx, nz); if `groundHeight(nx, nz) !== null` accept both; else try (nx, p.z) then (p.x, nz) separately (only when grounded at/near y 0; while airborne in the air test against ground height at position, same rule: if ground is null and y <= 0 keep falling). Keep it simple/fair: allow move if `groundHeight(nx, nz) !== null || p.y > 0.05`; when airborne and the target has no ground, let the player move over the pit (so they can jump gaps) — horizontal motion always allowed while airborne.
- If moving (move.length > 0.01): target yaw `Math.atan2(move.x, move.z)`; turn with shortest-angle lerp: `let d = targetYaw - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * Math.min(1, dt * 12);`
- Jump: on Space keydown (and Jump button pointerdown) if `p.grounded` set `p.vy = 5.4; p.grounded = false;`. Gravity: if not grounded, `p.vy -= 16 * dt; p.y += p.vy * dt;` ground = groundHeight(p.x, p.z); if `ground !== null && p.y <= ground && p.vy <= 0` → `p.y = ground; p.vy = 0; p.grounded = true;`. If grounded, `const g = groundHeight(p.x, p.z); if (g === null) { p.grounded = false; p.vy = 0; }` else `p.y = g;`.
- Fall reset: if `p.y < -2` → `p.x = spawn.x; p.z = spawn.z; p.y = 0; p.vy = 0; p.grounded = true; p.yaw = Math.PI;` reset camera snap, `showNote("You fell. Back at the gate.")`, `noteTimer = 3.2`.
- Room 2 reached: if `!reached && p.grounded && Math.abs(p.x - room2.wx) <= room2.hx - RADIUS && Math.abs(p.z - room2.wz) <= room2.hz - RADIUS` → `reached = true; hudObj.textContent = "Reached room 2 — Phase 1 walk complete. Real-time action, no turns."; hudRoom.textContent = "Room 2 — The Three Dark Carnival Tents"; showNote("Room 2 - The Three Dark Carnival Tents reached"); noteTimer = 5;`. Before that, hudRoom stays "Room 1 — North Gate".
- Note line: if `noteTimer > 0`, `noteTimer -= dt; if (noteTimer <= 0) hudNote.textContent = "";`.
- Update `player.position.set(p.x, p.y, p.z)`, `player.rotation.y = p.yaw`.

Follow camera:
- `const camState = { yaw: Math.PI, pos: new THREE.Vector3(), target: new THREE.Vector3() };` Target = `(p.x, p.y + 1.35, p.z)`. Desired yaw follows player yaw with lag: `let dy = p.yaw - camState.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); camState.yaw += dy * Math.min(1, dt * 3.5);` Desired camera position = `target - forward(camState.yaw) * 6.0 + (0, 3.0, 0)` where forward(yaw) = `(sin(yaw), 0, cos(yaw))`. Smooth: `const k = 1 - Math.exp(-dt * 6); camera.position.lerp(desiredPos, k); camLook.lerp(target, k); camera.lookAt(camLook);` On spawn/reset: snap camera to desiredPos and camLook to target. Make sure the camera never goes under the ground (`camera.position.y = Math.max(camera.position.y, 0.8)`).

Touch stick:
- On `stick` pointerdown: capture pointer, show knob; on pointermove compute dx,dy from centre, clamp to radius 42 px; stickX = dx/42, stickY = -dy/42 (up = forward). On pointerup/cancel reset to 0 and knob transform to none. Keydown ignores when `e.repeat`. Keyup clears. Window `blur` clears all keys.
- Jump button `pointerdown` → tryJump(); `e.preventDefault()`.

Loop:
- `const clock = new THREE.Clock(); let elapsed = 0;` `renderer.setAnimationLoop(() => { const dt = Math.min(clock.getDelta(), 0.05); elapsed += dt; step(dt); motion.update(elapsed); renderer.render(scene, camera); });`
- Resize: `ResizeObserver` on stage → renderer.setSize(w, h), camera.aspect = w/h, camera.updateProjectionMatrix().
- No turns, rounds, or turn order anywhere in the code or text.

## 2. Edit these existing files (one tool call)
- `vite.config.js`: add `play: resolve(process.cwd(), "play.html"),` inside `rollupOptions.input`.
- `new-level.html`: inside `<p class="nl-links">` add `<a href="/play.html">Play the walk (Phase 1)</a>` as the first link.
- `index.html`: add one link `<a href="/play.html">Play the walk (Phase 1)</a>` near the top header links (match the existing markup style; read only lines 1-95 of index.html if you need it).

Do NOT touch `src/newLevel.js`, `src/newLevelBuild.js`, `src/plan.js`, `src/main.js`, or any `status` field. Do NOT touch built park parts. Keep the 24 s loop in `src/motion.js` unchanged.

## 3. Checks (one tool call, report the output)
```
npm test
npx vite build
```
Both must pass (the chunk-size warning is fine). Do NOT run `npm install`. Do NOT commit or push.

Then finish with a short report: files created and changed, and the test/build result.

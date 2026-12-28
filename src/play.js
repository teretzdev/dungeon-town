import * as THREE from "three";
import { buildNewLevelGroup, layoutRooms, layoutCrossings } from "./newLevelBuild.js";
import { duskSkyTexture } from "./textures.js";

const stage = document.getElementById("stage");

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(stage.clientWidth, stage.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const dusk = duskSkyTexture();
dusk.mapping = THREE.EquirectangularReflectionMapping;
scene.background = dusk;
scene.fog = new THREE.Fog(0x2a1748, 120, 360);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromEquirectangular(dusk).texture;
scene.environmentIntensity = 0.7;

scene.add(new THREE.HemisphereLight(0x9db4ff, 0x2a2140, 1.0));

const sun = new THREE.DirectionalLight(0xffe8cf, 2.4);
sun.position.set(-46, 90, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -70;
sun.shadow.camera.right = 70;
sun.shadow.camera.top = 70;
sun.shadow.camera.bottom = -70;
sun.shadow.camera.near = 10;
sun.shadow.camera.far = 260;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.05;
scene.add(sun);

const rim = new THREE.DirectionalLight(0x66d9ff, 0.9);
rim.position.set(60, 40, -50);
scene.add(rim);

const camera = new THREE.PerspectiveCamera(52, stage.clientWidth / stage.clientHeight, 0.1, 700);

const { root, motion } = buildNewLevelGroup();
scene.add(root);

const rooms = layoutRooms();
const room1 = rooms.find((r) => r.id === 1);
const room2 = rooms.find((r) => r.id === 2);
const crossings = layoutCrossings(rooms);
const plank = crossings.find((c) => c.id === "north-plank");

const RADIUS = 0.35;

function groundHeight(x, z) {
  if (Math.abs(x - room1.wx) <= room1.hx - RADIUS && Math.abs(z - room1.wz) <= room1.hz - RADIUS) return 0;
  if (Math.abs(x - room2.wx) <= room2.hx - RADIUS && Math.abs(z - room2.wz) <= room2.hz - RADIUS) return 0;

  const dx = plank.end.x - plank.start.x;
  const dz = plank.end.z - plank.start.z;
  const L = Math.hypot(dx, dz);
  const t = ((x - plank.start.x) * dx + (z - plank.start.z) * dz) / (L * L);
  if (t >= -0.06 && t <= 1.06) {
    const px = plank.start.x + dx * t;
    const pz = plank.start.z + dz * t;
    if (Math.hypot(x - px, z - pz) <= 0.55) return 0;
  }
  return null;
}

const player = new THREE.Group();
const body = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.35, 1.0, 6, 12),
  new THREE.MeshStandardMaterial({ color: 0x22e6ff, emissive: 0x0b6c7a, roughness: 0.4 })
);
body.position.y = 0.85;
body.castShadow = true;
player.add(body);

const visor = new THREE.Mesh(
  new THREE.BoxGeometry(0.36, 0.12, 0.14),
  new THREE.MeshStandardMaterial({ color: 0xff2fb4, emissive: 0x5a0b3a, roughness: 0.35 })
);
visor.position.set(0, 1.25, 0.3);
player.add(visor);

scene.add(player);

const spawn = { x: room1.wx + 0.05, z: room1.wz + 4.9, y: 0, yaw: Math.PI };
const p = { x: spawn.x, y: spawn.y, z: spawn.z, yaw: spawn.yaw, vy: 0, grounded: true };

const hudObj = document.getElementById("hudObj");
const hudRoom = document.getElementById("hudRoom");
const hudNote = document.getElementById("hudNote");
const stick = document.getElementById("stick");
const knob = document.getElementById("knob");
const jumpBtn = document.getElementById("jumpBtn");

let noteTimer = 0;
let reached = false;

function showNote(text, seconds = 3.2) {
  hudNote.textContent = text;
  noteTimer = seconds;
}

function snapCamera() {
  camTarget.set(p.x, p.y + 1.35, p.z);
  pickCamera(camTarget, p.yaw, camDesired);
  camera.position.copy(camDesired);
  camera.lookAt(camTarget);
  camLook.copy(camTarget);
  camState.yaw = p.yaw;
}

const camState = { yaw: Math.PI, pos: new THREE.Vector3(), target: new THREE.Vector3() };
const camLook = new THREE.Vector3();
const camDesired = new THREE.Vector3();
const camTarget = new THREE.Vector3();
const camForward = new THREE.Vector3();
const camRay = new THREE.Raycaster();
const camDir = new THREE.Vector3();

// Camera places to try behind the player: distance back, height above the feet.
// The first one with a clear line to the player wins, so the camera looks over
// roofs instead of sitting inside a tent.
const CAM_TRIES = [[6.0, 3.0], [5.0, 4.6], [4.4, 6.2], [3.6, 8.0]];

function pickCamera(target, yaw, out) {
  camForward.set(Math.sin(yaw), 0, Math.cos(yaw));
  let blocked = null;
  for (const [back, up] of CAM_TRIES) {
    out.copy(target).addScaledVector(camForward, -back);
    out.y = p.y + up;
    camDir.copy(out).sub(target);
    const want = camDir.length();
    camDir.divideScalar(want);
    camRay.set(target, camDir);
    camRay.camera = camera;
    camRay.far = want;
    const hits = camRay.intersectObject(root, true);
    if (!hits.length) return out;
    if (!blocked) blocked = { dir: camDir.clone(), dist: Math.max(1.6, hits[0].distance - 0.35) };
  }
  out.copy(target).addScaledVector(blocked.dir, blocked.dist);
  return out;
}

snapCamera();
camState.pos.copy(camera.position);
camState.target.copy(camera.position);

function updateCamera(dt) {
  let dy = p.yaw - camState.yaw;
  dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  camState.yaw += dy * Math.min(1, dt * 3.5);

  camTarget.set(p.x, p.y + 1.35, p.z);
  pickCamera(camTarget, camState.yaw, camDesired);

  const k = 1 - Math.exp(-dt * 6);
  camera.position.lerp(camDesired, k);
  camLook.lerp(camTarget, k);
  camera.lookAt(camLook);

  if (camera.position.y < 0.8) camera.position.y = 0.8;
}

const keys = new Set();
let stickX = 0;
let stickY = 0;
let touchRun = false;
let stickPointerId = null;

const MOVE_CODES = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD",
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "ShiftLeft", "ShiftRight"
]);

function tryJump() {
  if (p.grounded) {
    p.vy = 5.4;
    p.grounded = false;
  }
}

window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (e.code === "Space") {
    e.preventDefault();
    tryJump();
    return;
  }
  if (MOVE_CODES.has(e.code)) {
    e.preventDefault();
    keys.add(e.code);
  }
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});

window.addEventListener("blur", () => {
  keys.clear();
  stickX = 0;
  stickY = 0;
  touchRun = false;
  stickPointerId = null;
  knob.style.transform = "none";
});

function stickCenter() {
  const r = stick.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function updateStick(e) {
  const c = stickCenter();
  let dx = e.clientX - c.x;
  let dy = e.clientY - c.y;
  const max = 42;
  const len = Math.hypot(dx, dy);
  if (len > max) {
    dx = (dx / len) * max;
    dy = (dy / len) * max;
  }
  stickX = dx / max;
  stickY = -dy / max;
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
  touchRun = Math.hypot(stickX, stickY) > 0.85;
}

function endStick(e) {
  if (e.pointerId !== stickPointerId) return;
  stickPointerId = null;
  stickX = 0;
  stickY = 0;
  touchRun = false;
  knob.style.transform = "none";
}

stick.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  stickPointerId = e.pointerId;
  stick.setPointerCapture(e.pointerId);
  updateStick(e);
});

stick.addEventListener("pointermove", (e) => {
  if (e.pointerId !== stickPointerId) return;
  updateStick(e);
});

stick.addEventListener("pointerup", endStick);
stick.addEventListener("pointercancel", endStick);

jumpBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  tryJump();
});

const ro = new ResizeObserver(() => {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
});
ro.observe(stage);

const clock = new THREE.Clock();
let elapsed = 0;

function step(dt) {
  const f = new THREE.Vector3();
  camera.getWorldDirection(f);
  f.y = 0;
  f.normalize();
  const right = new THREE.Vector3(-f.z, 0, f.x);

  const w = keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0;
  const s = keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0;
  const a = keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0;
  const d = keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0;

  const ix = (d ? 1 : 0) - (a ? 1 : 0) + stickX;
  const iz = (w ? 1 : 0) - (s ? 1 : 0) + stickY;

  const move = new THREE.Vector3(right.x * ix, 0, right.z * ix)
    .add(new THREE.Vector3(f.x * iz, 0, f.z * iz));
  if (move.length() > 1) move.normalize();

  const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") || touchRun ? 7 : 4.2;
  const nx = p.x + move.x * speed * dt;
  const nz = p.z + move.z * speed * dt;

  if (move.length() > 0.01) {
    if (p.grounded) {
      if (groundHeight(nx, nz) !== null) {
        p.x = nx;
        p.z = nz;
      } else if (groundHeight(nx, p.z) !== null) {
        p.x = nx;
      } else if (groundHeight(p.x, nz) !== null) {
        p.z = nz;
      }
    } else {
      p.x = nx;
      p.z = nz;
    }

    const targetYaw = Math.atan2(move.x, move.z);
    let delta = targetYaw - p.yaw;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    p.yaw += delta * Math.min(1, dt * 12);
  }

  if (!p.grounded) {
    p.vy -= 16 * dt;
    p.y += p.vy * dt;
    const g = groundHeight(p.x, p.z);
    if (g !== null && p.y <= g && p.vy <= 0) {
      p.y = g;
      p.vy = 0;
      p.grounded = true;
    }
  } else {
    const g = groundHeight(p.x, p.z);
    if (g === null) {
      p.grounded = false;
      p.vy = 0;
    } else {
      p.y = g;
    }
  }

  if (p.y < -2) {
    p.x = spawn.x;
    p.z = spawn.z;
    p.y = 0;
    p.vy = 0;
    p.grounded = true;
    p.yaw = Math.PI;
    snapCamera();
    showNote("You fell. Back at the gate.", 3.2);
  }

  if (!reached && p.grounded &&
      Math.abs(p.x - room2.wx) <= room2.hx - RADIUS &&
      Math.abs(p.z - room2.wz) <= room2.hz - RADIUS) {
    reached = true;
    hudObj.textContent = "Reached room 2 — Phase 1 walk complete. Real-time action, no turns.";
    hudRoom.textContent = "Room 2 — The Three Dark Carnival Tents";
    showNote("Room 2 - The Three Dark Carnival Tents reached", 5);
  }

  if (noteTimer > 0) {
    noteTimer -= dt;
    if (noteTimer <= 0) hudNote.textContent = "";
  }

  player.position.set(p.x, p.y, p.z);
  player.rotation.y = p.yaw;

  updateCamera(dt);
}

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  step(dt);
  motion.update(elapsed);
  renderer.render(scene, camera);
});


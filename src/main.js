import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  POLY,
  GATES,
  perimeter,
  closestOnPath,
  outwardNormal,
  WALL_BASE,
} from "./mapWall.js";
import { buildSite } from "./buildScene.js";
import { buildLevelData } from "./levelData.js";
import { skyTexture, duskSkyTexture } from "./textures.js";
import {
  RING as BOWL,
  ringPoint,
  CARNIVAL,
  SUMP_ALLEY,
  section,
  sectionPoint,
  portalOf,
} from "./plan.js";
import { helterRideCourse, helterRidePose } from "./ride.js";

const app = document.getElementById("app");

// the war-party variant keeps the circuit and adds the armoury
const WAR = new URLSearchParams(location.search).get("variant") === "war";

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.42;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const sky = skyTexture();
sky.mapping = THREE.EquirectangularReflectionMapping;
const nightSky = duskSkyTexture();
nightSky.mapping = THREE.EquirectangularReflectionMapping;
scene.background = sky;

// the day sky and the dusk sky each light the scene, so the night switch can
// swap both the backdrop and the reflections the metal picks up
const pmrem = new THREE.PMREMGenerator(renderer);
const envDay = pmrem.fromEquirectangular(sky).texture;
const envNight = pmrem.fromEquirectangular(nightSky).texture;
scene.environment = envDay;
scene.environmentIntensity = 0.55;
scene.fog = new THREE.Fog(0xb0aa9d, 210, 700);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 3000);

const centre = POLY.reduce((acc, p) => acc.add(p), new THREE.Vector2()).multiplyScalar(1 / POLY.length);

// Stand off the west-south-west face: that stretch points into the low sun, so
// the whole five-course car wall reads lit instead of in its own shadow. The
// war variant instead frames the north gate, where a flamethrower is firing.
const anchorAt = WAR ? new THREE.Vector2(6, -52) : new THREE.Vector2(-48, 32);
const anchor = closestOnPath(POLY, anchorAt);
const out = outwardNormal(anchor.point, anchor.dir, POLY);
// the war variant pulls further back and climbs, so the wall face, the gun
// trucks in the gateway and the flamethrower jet all sit in the frame
const faceStand = WAR ? 42 : 30;
const faceLift = WAR ? 13.5 : 5.0;
const faceSide = WAR ? 9 : 12;
const faceAim = WAR ? 2.6 : 3.4;
const facePos = new THREE.Vector3(
  anchor.point.x + out.x * faceStand + anchor.dir.x * faceSide,
  WALL_BASE + faceLift,
  anchor.point.y + out.y * faceStand + anchor.dir.y * faceSide,
);
const faceTarget = new THREE.Vector3(
  anchor.point.x + anchor.dir.x * 4,
  WALL_BASE + faceAim,
  anchor.point.y + anchor.dir.y * 4,
);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 4;
controls.maxDistance = 900;
// a little past level, so the sand-level view can stand below its target and
// look up at the tiers instead of being pushed back above the rim
controls.maxPolarAngle = Math.PI * 0.62;

// eye-level framing of the settlement: from the sand, and from the midway
const lowRing = new THREE.Vector3(BOWL.x - 0.8, WALL_BASE - 0.85, BOWL.z + 7.4);
const lowRingAim = new THREE.Vector3(BOWL.x + 0.5, WALL_BASE + 2.1, BOWL.z - 10);
// stood on the walkway between two bent frames, looking along the crooked run
const midAngle = Math.PI * 0.3;
const midAt = ringPoint(midAngle, BOWL.rMid + 0.9);
const midNext = ringPoint(midAngle + 0.8, BOWL.rMid + 0.1);

const VIEWS = {
  "3d": {
    // high over the south-east corner: the bowl sits in the middle of the frame
    // and the territories spread either side of it, clear of the HUD panel
    pos: new THREE.Vector3(centre.x + (WAR ? 78 : 58), WAR ? 112 : 128, centre.y + (WAR ? 128 : 142)),
    target: new THREE.Vector3(centre.x + (WAR ? -4 : -2), 2, centre.y + (WAR ? -4 : -4)),
  },
  ring: {
    pos: lowRing,
    target: lowRingAim,
  },
  midway: {
    pos: new THREE.Vector3(midAt.x, WALL_BASE + 1.62, midAt.z),
    target: new THREE.Vector3(midNext.x, WALL_BASE + 1.5, midNext.z),
  },
  show: {
    // over the south-east yard: the big top, the sideshow, the mirror tunnel
    pos: new THREE.Vector3(58, 33, 55),
    target: new THREE.Vector3(26, 3, 20),
  },
  mirror: {
    // at the mouth of the mirror tunnel, looking down the neon rings
    pos: new THREE.Vector3(20.8, WALL_BASE + 2.0, 11.6),
    target: new THREE.Vector3(27.0, WALL_BASE + 1.2, 19.0),
  },
  bridge: {
    // from the gate road, under the high plank bridge that crosses it
    pos: new THREE.Vector3(2.5, WALL_BASE + 11.4, -55),
    target: new THREE.Vector3(7.5, WALL_BASE + 3.4, -38.5),
  },
  house: {
    // in front of the Crooked House, where the clown face and the slide show
    pos: new THREE.Vector3(13, WALL_BASE + 14, -9),
    target: new THREE.Vector3(-6.5, WALL_BASE + 4, -37),
  },
  carnival: {
    // over the bowl, south-west: the three big neon tents, the fake fronts and
    // the blacklight signs of the Dark Carnival
    pos: new THREE.Vector3(-2, WALL_BASE + 40.4, 60),
    target: new THREE.Vector3(-7, WALL_BASE + 3.4, 24),
  },
  spook: {
    // from the bowl, over the near edge of the blacklight tent: the dark board
    // of the Crooked House, the clown face, the paint on the deck and the
    // bright fairground beyond it, so the dark end reads as blacklight
    pos: new THREE.Vector3(10, WALL_BASE + 9.0, -16),
    target: new THREE.Vector3(-5, WALL_BASE + 3.4, -34),
  },
  wall: {
    pos: facePos,
    target: faceTarget,
  },
  plan: {
    // far up with a long lens, so the circuit reads flat like the drawn map
    pos: new THREE.Vector3(centre.x - 4, 640, centre.y + 4),
    target: new THREE.Vector3(centre.x - 4, 0, centre.y),
  },
};

camera.position.copy(VIEWS["3d"].pos);
controls.target.copy(VIEWS["3d"].target);

// low sun raking the wall face, cool sky fill, faint bounce from the west
const sun = new THREE.DirectionalLight(0xffeed4, 3.6);
sun.position.set(centre.x - 104, 138, centre.y + 86);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -140;
sun.shadow.camera.right = 140;
sun.shadow.camera.top = 140;
sun.shadow.camera.bottom = -140;
sun.shadow.camera.near = 10;
sun.shadow.camera.far = 460;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.06;
sun.target.position.set(centre.x, 0, centre.y);
scene.add(sun, sun.target);

const hemi = new THREE.HemisphereLight(0xb9cddb, 0x594936, 1.7);
scene.add(hemi);

const rim = new THREE.DirectionalLight(0xd7dee4, 1.0);
rim.position.set(centre.x + 120, 56, centre.y - 120);
scene.add(rim);

// build it
const { root, mats, field, war, motion, settlement } = buildSite({ variant: WAR ? "war" : "base" });
scene.add(root);

document.getElementById("cars").textContent = field.count.toLocaleString("en-GB");
document.getElementById("length").textContent = Math.round(perimeter(POLY)).toLocaleString("en-GB");
document.getElementById("gates").textContent = String(GATES.length);
document.getElementById("sections").textContent = String(settlement.sections);
document.getElementById("portals").textContent = String(settlement.portals);

if (WAR) {
  document.getElementById("eyebrow").textContent = "Riverwatch — war party";
  document.getElementById("title").textContent = "Guns on the ramparts";
  document.getElementById("blurb").textContent =
    "The same circuit, garrisoned: a .50 cal on every bastion, armoured box trucks " +
    "parked as a laager and on the approaches, flamethrowers firing across the north " +
    "gate and the old bridge, and cranes still working the yard.";
  const ordnance = document.getElementById("ordnance");
  ordnance.hidden = false;
  document.getElementById("guns").textContent = String(war.guns);
  document.getElementById("flamers").textContent = String(war.flamers);
  document.getElementById("trucks").textContent = String(war.trucks);
  document.getElementById("cranes").textContent = String(war.cranes + 2);
  document.title = "Riverwatch — war party";
}

// camera presets
const goalPos = VIEWS["3d"].pos.clone();
const goalTarget = VIEWS["3d"].target.clone();
const buttons = {
  "3d": document.getElementById("view3d"),
  ring: document.getElementById("viewRing"),
  midway: document.getElementById("viewMidway"),
  show: document.getElementById("viewShow"),
  plan: document.getElementById("viewPlan"),
};

// the plan camera sits 250 m up, where the scene fog would wash the yard out,
// so each framing carries its own fog range
const FOG = {
  "3d": [230, 760],
  ring: [90, 420],
  midway: [90, 420],
  show: [110, 460],
  mirror: [60, 300],
  bridge: [80, 360],
  house: [70, 330],
  carnival: [140, 560],
  spook: [50, 240],
  wall: [120, 480],
  plan: [700, 2200],
};

function setView(name) {
  if (ride.active) stopRide();
  const view = VIEWS[name];
  goalPos.copy(view.pos);
  goalTarget.copy(view.target);
  const [near, far] = FOG[name];
  scene.fog.near = near;
  scene.fog.far = far;
  camera.fov = name === "plan" ? 17 : 42;
  camera.updateProjectionMatrix();
  Object.entries(buttons).forEach(([key, el]) => el.classList.toggle("active", key === name));
}

Object.entries(buttons).forEach(([name, el]) => el.addEventListener("click", () => setView(name)));

// the tour chips under the buttons jump straight to one attraction
document.querySelectorAll("[data-view]").forEach((el) => {
  el.addEventListener("click", () => setView(el.dataset.view));
});

/* ------------------------------------------------------ the helter ride */

// A click on the slide, or the ride button, sets the camera on the top of the
// chute and carries it round the tower, out onto the walkway, down the full lap
// and onto the mat. Escape or any view button stops the ride and gives the
// camera back to the orbit controls.
const HINT = "drag to orbit · scroll to zoom · right-drag to pan";
const helter = root.getObjectByName("helter-skelter");
const rideButton = document.getElementById("rideHelter");
const hint = document.getElementById("hint");
const ride = {
  active: false,
  course: helterRideCourse(WALL_BASE),
  started: 0,
  savedFov: 42,
};

function startRide() {
  if (ride.active) return;
  ride.active = true;
  ride.started = clock.elapsedTime;
  ride.savedFov = camera.fov;
  camera.fov = 56;
  camera.updateProjectionMatrix();
  scene.fog.near = 70;
  scene.fog.far = 380;
  controls.enabled = false;
  Object.values(buttons).forEach((el) => el.classList.remove("active"));
  if (rideButton) {
    rideButton.textContent = "Stop the ride";
    rideButton.classList.add("on");
  }
  if (hint) hint.textContent = "riding the helter-skelter · press Esc to stop";
}

function stopRide({ finished = false } = {}) {
  if (!ride.active) return;
  ride.active = false;
  controls.enabled = true;
  camera.fov = finished ? 42 : ride.savedFov;
  camera.updateProjectionMatrix();
  scene.fog.near = 90;
  scene.fog.far = 420;
  if (finished) {
    controls.target.copy(ride.course.endLook);
  } else {
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    controls.target.copy(camera.position).addScaledVector(dir, 10);
  }
  goalPos.copy(camera.position);
  goalTarget.copy(controls.target);
  controls.update();
  if (rideButton) {
    rideButton.textContent = "Ride the helter-skelter";
    rideButton.classList.remove("on");
  }
  if (hint) hint.textContent = HINT;
}

rideButton?.addEventListener("click", () => (ride.active ? stopRide() : startRide()));

// a click on the ride itself (not a drag of the orbit) steps onto the slide
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDown = null;

function overHelter(event) {
  if (!helter) return false;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObject(helter, true).length > 0;
}

renderer.domElement.addEventListener("pointerdown", (event) => {
  pointerDown = { x: event.clientX, y: event.clientY, button: event.button };
});
renderer.domElement.addEventListener("pointerup", (event) => {
  const down = pointerDown;
  pointerDown = null;
  if (!down || ride.active || down.button !== 0) return;
  if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 6) return;
  if (overHelter(event)) startRide();
});
renderer.domElement.addEventListener("pointermove", (event) => {
  if (ride.active) return;
  renderer.domElement.style.cursor = overHelter(event) ? "pointer" : "";
});
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && ride.active) stopRide();
});

/* ------------------------------------------- the dusk and blacklight switch */

// One key (N), or the Dusk button under the ride button, drops the sun to a
// violet moon, turns the sky, fog, fill and reflections to night, and lights
// six violet lamps over the blacklight end: two under the midway canopy, one at
// the Crooked House front, one in the blacklight tent, one at the gate arch and
// one down the alley. The unlit neon, signs and UV paint then show at full
// strength, and the bulbs and blacklight tubes brighten.
const DAY = {
  fog: scene.fog.color.clone(),
  sunColor: sun.color.clone(),
  sunIntensity: sun.intensity,
  hemiSky: hemi.color.clone(),
  hemiGround: hemi.groundColor.clone(),
  hemiIntensity: hemi.intensity,
  rimColor: rim.color.clone(),
  rimIntensity: rim.intensity,
  env: scene.environmentIntensity,
  glow: mats.uvGlow.opacity,
  lamp: mats.lamp.color.clone(),
  uvLamp: mats.uvLamp.color.clone(),
};
const DUSK = {
  fog: new THREE.Color(0x160f2c),
  sunColor: new THREE.Color(0x93a2e6),
  sunIntensity: 0.62,
  hemiSky: new THREE.Color(0x41348a),
  hemiGround: new THREE.Color(0x171029),
  hemiIntensity: 1.15,
  rimColor: new THREE.Color(0x8a5cff),
  rimIntensity: 0.85,
  env: 0.26,
  glow: 0.62,
  lamp: mats.lamp.color.clone().multiplyScalar(1.25),
  uvLamp: mats.uvLamp.color.clone().multiplyScalar(1.5),
};

// the violet blacklight lamps stand at the spots the UV tubes and hoods mark;
// they sit in the scene at zero strength by day, so the switch costs no rebuild
const duskLamps = [];
{
  const fh = section("funhouse");
  const a = portalOf(fh).angle;
  const lampAt = (x, y, z, intensity, distance) => {
    const lamp = new THREE.PointLight(0xb064ff, 0, distance, 2);
    lamp.position.set(x, y, z);
    lamp.userData.dusk = intensity;
    lamp.name = "blacklight lamp";
    scene.add(lamp);
    duskLamps.push(lamp);
  };
  // two under the black canopy over the funhouse stretch of the midway
  for (const t of [a - 0.22, a + 0.22]) {
    const p = ringPoint(t, BOWL.rMid + 0.4);
    lampAt(p.x, WALL_BASE + 3.4, p.z, 34, 17);
  }
  // over the UV clowns at the Crooked House front
  const front = sectionPoint(fh, 0.4, 5.8);
  lampAt(front.x, WALL_BASE + 4.0, front.z, 34, 18);
  // inside the blacklight tent of the Dark Carnival
  const tent = CARNIVAL.tents.find((t) => t.id === "blacklight");
  lampAt(tent.x, WALL_BASE + 4.2, tent.z, 46, 22);
  // at the klown face on the gate arch, and down the crooked alley
  lampAt(11.2, WALL_BASE + 4.4, -45.2, 26, 15);
  const alley = SUMP_ALLEY[3];
  lampAt(alley.x, WALL_BASE + 3.0, alley.z, 26, 15);
}

const dusk = { active: false };
const duskButton = document.getElementById("duskToggle");

function setDusk(on) {
  on = Boolean(on);
  const k = on ? DUSK : DAY;
  dusk.active = on;
  scene.fog.color.copy(k.fog);
  sun.color.copy(k.sunColor);
  sun.intensity = k.sunIntensity;
  hemi.color.copy(k.hemiSky);
  hemi.groundColor.copy(k.hemiGround);
  hemi.intensity = k.hemiIntensity;
  rim.color.copy(k.rimColor);
  rim.intensity = k.rimIntensity;
  scene.background = on ? nightSky : sky;
  scene.environment = on ? envNight : envDay;
  scene.environmentIntensity = k.env;
  mats.uvGlow.opacity = k.glow;
  mats.lamp.color.copy(k.lamp);
  mats.uvLamp.color.copy(k.uvLamp);
  for (const lamp of duskLamps) lamp.intensity = on ? lamp.userData.dusk : 0;
  if (duskButton) {
    duskButton.textContent = on ? "Back to daylight (N)" : "Dusk · blacklight (N)";
    duskButton.classList.toggle("on", on);
    duskButton.setAttribute("aria-pressed", String(on));
  }
}

function toggleDusk() {
  setDusk(!dusk.active);
}

duskButton?.addEventListener("click", toggleDusk);
window.addEventListener("keydown", (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  const el = event.target;
  if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
  if (event.key === "n" || event.key === "N") {
    event.preventDefault();
    toggleDusk();
  }
});

// handles for scripted stills: lets a screenshot tool frame the yard exactly
window.riverwatch = {
  scene,
  camera,
  controls,
  renderer,
  setView,
  // the same place as a game or map tool can read it
  levelData: buildLevelData(root, { variant: WAR ? "war" : "base" }),
  motion,
  ride,
  startRide,
  stopRide,
  dusk,
  setDusk,
  toggleDusk,
  jump(pos, target) {
    camera.position.copy(pos);
    controls.target.copy(target);
    goalPos.copy(pos);
    goalTarget.copy(target);
    controls.update();
  },
};

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// The sun never moves and nothing in the sun's path turns fast, so the shadow
// map is drawn once instead of every frame: the shadow pass then costs nothing
// and the shadows stay on at any frame rate.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

// A weak graphics chip draws this scene slowly, and then the camera crawl makes
// the view buttons look dead. Judge that by the time the draw itself takes, not
// by the gap between frames: a tab that throttles its animation frames looks
// slow while the draw is quick. Only the pixel ratio steps down, and only after
// half a second of genuinely slow frames, so shadows and resolution stay.
const STEPS = [1, 0.8, 0.65];
let qualityStep = 0;
let slowFor = 0;

function adaptQuality(renderMs) {
  if (qualityStep >= STEPS.length - 1) return;
  slowFor = renderMs > 26 ? slowFor + renderMs : Math.max(0, slowFor - renderMs * 2);
  if (slowFor < 600) return;
  slowFor = 0;
  qualityStep += 1;
  renderer.setPixelRatio(STEPS[qualityStep]);
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// time-based easing, so a view change takes the same wall-clock time on a slow
// software renderer as on a fast GPU
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const raw = clock.getDelta();
  // the pad and the wall settle on the first frames, so keep the shadow map
  // fresh while it does, then leave it alone
  if (clock.elapsedTime < 2.5) renderer.shadowMap.needsUpdate = true;
  motion.update(clock.elapsedTime);
  if (ride.active) {
    // the helter-skelter ride drives the camera down the chute
    const p = (clock.elapsedTime - ride.started) / ride.course.duration;
    const pose = helterRidePose(ride.course, p);
    camera.position.copy(pose.pos);
    camera.lookAt(pose.look);
    if (p >= 1) stopRide({ finished: true });
  } else {
    // ease on the real frame time, so a slow frame lands the new view at once
    // instead of crawling towards it over several seconds
    const k = 1 - Math.exp(-Math.min(raw, 1) * 8);
    camera.position.lerp(goalPos, k);
    controls.target.lerp(goalTarget, k);
    controls.update();
  }
  const drawAt = performance.now();
  renderer.render(scene, camera);
  adaptQuality(performance.now() - drawAt);
});

/**
 * The new level in 3D, built from the WorldSmith map and session.
 *
 * The ten map rooms become groups of buildings on islands in a spiked pit, so
 * a player cannot walk from one group to the next. Every link on the map is a
 * crossing: planks over the pit, funhouse tubes, a ribbed exit chute, spring
 * launch pads, or a short neon coaster track. Each island has a fence round it
 * with a door frame, a lintel and a room sign at every crossing.
 *
 * Nothing here touches the built park: `buildNewLevelGroup()` returns its own
 * group for `/new-level.html`.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { NEW_LEVEL, sceneById, roomSign, crossingFor } from "./newLevel.js";

/** Metres per map pixel. */
export const SCALE = 0.11;
const OX = 610;
const OY = 960;
const PIT_Y = -2.6;

const SCENE_COLOUR = { 1: 0xffd24a, 2: 0xff8a3d, 3: 0x22e6ff, 4: 0xff2fb4, 5: 0xa6ff3d };
const SCENE_CSS = { 1: "#ffd24a", 2: "#ff8a3d", 3: "#22e6ff", 4: "#ff2fb4", 5: "#a6ff3d" };
const WALL_COLOURS = {
  1: [0x6b5a4a, 0x8a7a62, 0x4a4038],
  2: [0x9a4a2a, 0x6e5c4a, 0x3a3540],
  3: [0x2a5f6e, 0x3a4e66, 0x4a3a6e],
  4: [0x8a2a6a, 0x4a2a5a, 0x7a3a3a],
  5: [0x4a7a2a, 0x6a2a6a, 0x2a2a2a],
};

function rngFor(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Every room in world metres, from its pixel place on the map. */
export function layoutRooms() {
  return NEW_LEVEL.rooms.map((r) => {
    const wx = (r.x - OX) * SCALE;
    const wz = (r.y - OY) * SCALE;
    // a small inset creates a pit gap even where the map draws two rooms
    // sharing a wall (rooms 1 and 3)
    const hx = r.shape === "circle" ? r.r * SCALE - 0.4 : (r.w * SCALE) / 2 - 0.55;
    const hz = r.shape === "circle" ? r.r * SCALE - 0.4 : (r.h * SCALE) / 2 - 0.55;
    return { ...r, wx, wz, hx, hz };
  });
}

/** How far from the room centre its edge lies along a unit direction. */
function extentAlong(room, dx, dz) {
  if (room.shape === "circle") return room.hx;
  const tx = Math.abs(dx) > 1e-6 ? room.hx / Math.abs(dx) : Infinity;
  const tz = Math.abs(dz) > 1e-6 ? room.hz / Math.abs(dz) : Infinity;
  return Math.min(tx, tz);
}

/** The start and end points of every crossing, in world metres. */
export function layoutCrossings(rooms = layoutRooms()) {
  const byId = new Map(rooms.map((r) => [r.id, r]));
  return NEW_LEVEL.crossings.map((c) => {
    const a = byId.get(c.from);
    const b = byId.get(c.to);
    const dx = b.wx - a.wx;
    const dz = b.wz - a.wz;
    const dist = Math.hypot(dx, dz);
    const ux = dx / dist;
    const uz = dz / dist;
    const ra = extentAlong(a, ux, uz);
    const rb = extentAlong(b, -ux, -uz);
    const start = { x: a.wx + ux * ra, z: a.wz + uz * ra, y: 0 };
    const end = { x: b.wx - ux * rb, z: b.wz - uz * rb, y: 0 };
    return { ...c, ux, uz, start, end, gap: Math.hypot(end.x - start.x, end.z - start.z), a, b };
  });
}

/**
 * The path a traveller takes across one crossing, in world metres: eye height
 * over the planks, the launch arc of the spring pads, the inside of the tube
 * or chute, and a seat in the coaster train.
 */
export function crossingPath(c) {
  const S = c.start;
  const E = c.end;
  const mix = (t) => ({ x: S.x + (E.x - S.x) * t, z: S.z + (E.z - S.z) * t });
  const pts = [];
  if (c.kind === "plank") {
    // a low hop over the boards; short door-to-door walks hop higher so the camera
    // clears the door signs and shows the pit below
    const lift = c.gap < 3.5 ? 4.2 : 1.1;
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const p = mix(t);
      pts.push(V(p.x, 2.6 + Math.sin(t * Math.PI) * lift, p.z));
    }
  } else if (c.kind === "spring") {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const p = mix(t);
      pts.push(V(p.x, 1.4 + Math.pow(Math.sin(t * Math.PI), 0.8) * 4.6, p.z));
    }
  } else if (c.kind === "slide" || c.kind === "chute") {
    const arc = c.kind === "slide" ? 2.6 : 1.2;
    const a = mix(0.28);
    const m = mix(0.5);
    const b = mix(0.72);
    pts.push(V(S.x, 0.55, S.z), V(a.x, arc * 0.8, a.z), V(m.x, arc, m.z), V(b.x, arc * 0.8, b.z), V(E.x, 0.55, E.z));
  } else {
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const p = mix(t);
      pts.push(V(p.x, 1.6 + Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 4.6, p.z));
    }
  }
  return new THREE.CatmullRomCurve3(pts);
}

export const KIND_WORD = { plank: "PLANKS", spring: "SPRING PADS", slide: "TUBE", chute: "CHUTE", coaster: "COASTER" };
export const KIND_CSS = { plank: "#e09a52", spring: "#ffd66b", slide: "#22e6ff", chute: "#d6cff0", coaster: "#ff2fb4" };

function wrapLines(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** A large board for one island: the scene name and its objective. */
function sceneBoardTexture(sign) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const colour = SCENE_CSS[sign.colour];
  ctx.fillStyle = "#0d0a16";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 1004, 492);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = colour;
  ctx.font = "bold 32px ui-monospace, Menlo, Consolas, monospace";
  ctx.fillText(`ROOM ${sign.room} · SCENE ${sign.scene}`, 42, 32);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 54px Georgia, serif";
  let y = 80;
  for (const line of wrapLines(ctx, sign.title.toUpperCase(), 940).slice(0, 2)) {
    ctx.fillText(line, 42, y);
    y += 60;
  }
  ctx.fillStyle = colour;
  ctx.fillRect(42, y + 4, 940, 4);
  y += 26;
  ctx.fillStyle = "#ece6da";
  ctx.font = "33px Georgia, serif";
  for (const line of wrapLines(ctx, sign.objective, 940).slice(0, 4)) {
    ctx.fillText(line, 42, y);
    y += 40;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** A floating badge over a crossing: its kind, name and room pair. */
function crossingLabelTexture(c) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(13, 10, 22, 0.9)";
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = KIND_CSS[c.kind];
  ctx.lineWidth = 9;
  ctx.strokeRect(5, 5, 502, 182);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = KIND_CSS[c.kind];
  ctx.font = "bold 70px Georgia, serif";
  ctx.fillText(KIND_WORD[c.kind], 256, 76);
  ctx.fillStyle = "#ece6da";
  let size = 40;
  ctx.font = `bold ${size}px Georgia, serif`;
  const sub = `${c.name} · ${c.from}–${c.to}`;
  while (ctx.measureText(sub).width > 478 && size > 22) {
    size -= 2;
    ctx.font = `bold ${size}px Georgia, serif`;
  }
  ctx.fillText(sub, 256, 148);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function signTexture(text, sub, colour) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#100d18";
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = colour;
  ctx.font = "bold 62px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 62);
  ctx.fillStyle = "#ece6da";
  ctx.font = "26px Georgia, serif";
  ctx.fillText(sub.slice(0, 30), 256, 118);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build the whole draft level. Returns the group and handles for selection. */
export function buildNewLevelGroup() {
  const root = new THREE.Group();
  root.name = "worldsmith-new-level";
  const rooms = layoutRooms();
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const crossings = layoutCrossings(rooms);

  const platformMat = new THREE.MeshStandardMaterial({ color: 0x24212b, roughness: 0.92 });
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x424854, roughness: 0.55, metalness: 0.45 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x17151c, roughness: 0.8 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x2f3540, roughness: 0.6, metalness: 0.4 });
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0xd8cfb6, roughness: 0.6 });
  const pitMat = new THREE.MeshBasicMaterial({ color: 0x05050b });
  const neon = (hex) => new THREE.MeshBasicMaterial({ color: hex });

  /* ------------------------------------------------------------- the pit */

  const pit = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), pitMat);
  pit.rotation.x = -Math.PI / 2;
  pit.position.y = PIT_Y;
  pit.name = "pit floor";
  root.add(pit);

  {
    const rnd = rngFor(4711);
    const geos = [];
    let made = 0;
    let tries = 0;
    while (made < 300 && tries < 4000) {
      tries += 1;
      const x = (rnd() - 0.5) * 92;
      const z = (rnd() - 0.5) * 118;
      let inside = false;
      for (const r of rooms) {
        const dx = Math.max(0, Math.abs(x - r.wx) - r.hx - 1.0);
        const dz = Math.max(0, Math.abs(z - r.wz) - r.hz - 1.0);
        if (Math.hypot(dx, dz) <= 0) {
          inside = true;
          break;
        }
        if (r.shape === "circle" && Math.hypot(x - r.wx, z - r.wz) < r.hx + 1.0) {
          inside = true;
          break;
        }
      }
      if (inside) continue;
      const h = 0.7 + rnd() * 1.5;
      const cone = new THREE.ConeGeometry(0.12 + rnd() * 0.2, h, 5);
      cone.rotateZ((rnd() - 0.5) * 0.25);
      cone.translate(x, PIT_Y + h / 2, z);
      geos.push(cone);
      made += 1;
    }
    const spikeGrp = new THREE.Group();
    spikeGrp.name = "pit spikes";
    for (const g of geos) spikeGrp.add(new THREE.Mesh(g, spikeMat));
    root.add(spikeGrp);
  }

  /* ------------------------------------------------------ plan the doors */

  const doorsByRoom = new Map(rooms.map((r) => [r.id, []]));
  for (const c of crossings) {
    doorsByRoom.get(c.from).push({ x: c.start.x, z: c.start.z, dx: c.ux, dz: c.uz, crossing: c, other: c.to });
    doorsByRoom.get(c.to).push({ x: c.end.x, z: c.end.z, dx: -c.ux, dz: -c.uz, crossing: c, other: c.from });
  }

  /* ---------------------------------------------------------- the rooms */

  const roomGroups = new Map();
  const crossingDots = new Map();

  for (const room of rooms) {
    const g = new THREE.Group();
    g.name = `room-${room.id}`;
    g.userData.roomId = room.id;
    root.add(g);
    roomGroups.set(room.id, g);
    const colour = SCENE_COLOUR[room.scene];
    const neonMat = neon(colour);
    const doors = doorsByRoom.get(room.id);

    // platform
    let plat;
    if (room.shape === "circle") {
      plat = new THREE.Mesh(new THREE.CylinderGeometry(room.hx, room.hx + 0.3, 1.0, 32), platformMat);
      plat.position.set(room.wx, -0.5, room.wz);
    } else {
      plat = new THREE.Mesh(new THREE.BoxGeometry(room.hx * 2, 1.0, room.hz * 2), platformMat);
      plat.position.set(room.wx, -0.5, room.wz);
    }
    plat.userData.roomId = room.id;
    plat.receiveShadow = true;
    g.add(plat);

    // neon rim round the platform top
    if (room.shape === "circle") {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(room.hx - 0.08, 0.07, 6, 48), neonMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(room.wx, 0.04, room.wz);
      g.add(rim);
    } else {
      for (const [w, d, ox, oz] of [
        [room.hx * 2, 0.1, 0, -room.hz + 0.05],
        [room.hx * 2, 0.1, 0, room.hz - 0.05],
        [0.1, room.hz * 2, -room.hx + 0.05, 0],
        [0.1, room.hz * 2, room.hx - 0.05, 0],
      ]) {
        const rim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), neonMat);
        rim.position.set(room.wx + ox, 0.04, room.wz + oz);
        g.add(rim);
      }
    }

    // fence round the island, with a gap at every door
    addFence(g, room, doors, colour, { fenceMat, postMat, neonMat });

    // door frames and room signs
    for (const door of doors) {
      addDoor(g, room, door, colour, { postMat, neonMat });
    }

    // buildings: a group of 3-5 on each island
    addBuildings(g, room, doors, { platformMat, roofMat, woodMat });

    // a big readable board in 3D: scene name and objective, facing south so the
    // overview and the room camera both read it
    const sign = roomSign(room.id);
    const boardY = room.id === 10 ? 14.8 : 12.4;
    const boardZ = room.wz - room.hz + 1.2;
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 8),
      new THREE.MeshBasicMaterial({ map: sceneBoardTexture(sign), side: THREE.DoubleSide }),
    );
    board.position.set(room.wx, boardY, boardZ);
    board.name = `scene-board room ${room.id}`;
    board.userData.roomId = room.id;
    g.add(board);
    for (const sd of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, boardY - 4, 6), postMat);
      leg.position.set(room.wx + sd * 5.6, (boardY - 4) / 2, boardZ - 0.18);
      g.add(leg);
    }
  }

  /* ------------------------------------------------------- the crossings */

  for (const c of crossings) {
    const g = new THREE.Group();
    g.name = `crossing-${c.id}`;
    g.userData.crossingId = c.id;
    root.add(g);
    const colour = SCENE_COLOUR[c.a.scene];
    const ctx = { woodMat, postMat, neon, colour };
    g.userData.crossingId = c.id;
    g.userData.kind = c.kind;
    if (c.kind === "plank") addPlank(g, c, ctx);
    else if (c.kind === "spring") addSpring(g, c, ctx);
    else if (c.kind === "slide") addSlide(g, c, ctx, 2.6, 1.15);
    else if (c.kind === "chute") addSlide(g, c, ctx, 1.2, 1.05, true);
    else if (c.kind === "coaster") addCoaster(g, c, ctx);

    // guide dots along the crossing, shown when either end room is selected
    const path = crossingPath(c);
    const dots = new THREE.Group();
    dots.name = `crossing-dots-${c.id}`;
    dots.visible = false;
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xfff2a8 });
    const inside = c.kind === "slide" || c.kind === "chute";
    const dotCount = c.kind === "plank" ? 9 : 15;
    for (let i = 1; i < dotCount; i++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(inside ? 0.4 : 0.36, 8, 6), dotMat);
      dot.position.copy(path.getPointAt(i / dotCount));
      // tubes hide their centre from outside, so their dots ride above the roof
      if (inside) dot.position.y += 1.45;
      dots.add(dot);
    }
    g.add(dots);
    crossingDots.set(c.id, dots);

    // a floating badge over the crossing: kind, name and room pair
    const mid = between(c, 0.5);
    const labelY = { plank: 5.2, spring: 10.4, slide: 5.8, chute: 5.6, coaster: 10.2 }[c.kind] || 6;
    const label = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: crossingLabelTexture(c), transparent: true, depthWrite: false }),
    );
    label.position.set(mid.x, labelY, mid.z);
    label.scale.set(9, 3.4, 1);
    label.name = `crossing-label ${c.id}`;
    g.add(label);
  }

  // verify every room's board sign uses its scene title and objective
  for (const r of rooms) {
    const sign = roomSign(r.id);
    const scene = sceneById(r.scene);
    if (sign.title !== scene.title || sign.objective !== scene.objective) {
      throw new Error(`room ${r.id} sign does not match scene ${r.scene}`);
    }
    crossingFor(r.id, r.links[0]);
  }

  return { root, rooms: roomGroups, crossings, crossingDots, sceneColours: SCENE_CSS, roomColours: SCENE_CSS };
}

/* ---------------------------------------------------------------- fences */

function addFence(g, room, doors, colour, mats) {
  const { fenceMat, postMat, neonMat } = mats;
  const H = 1.75;
  const R = 1.9;
  const post = (x, y, z, h = H + 0.15, r = 0.08) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), postMat);
    m.position.set(x, y + h / 2, z);
    g.add(m);
  };
  const rail = (ax, az, bx, bz, y, r = 0.045) => {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.2) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, r * 2, r * 2), fenceMat);
    m.position.set((ax + bx) / 2, y, (az + bz) / 2);
    m.rotation.y = Math.atan2(-(bz - az), bx - ax);
    g.add(m);
  };

  if (room.shape === "circle") {
    const gaps = doors
      .map((d) => ({ a: Math.atan2(d.dz, d.dx), w: 2.2 / room.hx }))
      .sort((p, q) => p.a - q.a);
    // rails as arcs between the gaps
    const rr = room.hx - 0.15;
    if (!gaps.length) arcs(0, Math.PI * 2);
    else {
      for (let i = 0; i < gaps.length; i++) {
        const a0 = gaps[i].a + gaps[i].w;
        const a1 = gaps[(i + 1) % gaps.length].a - gaps[(i + 1) % gaps.length].w + (i + 1 === gaps.length ? Math.PI * 2 : 0);
        arcs(a0, a1);
      }
    }
    function arcs(a0, a1) {
      if (a1 - a0 < 0.05) return;
      for (const y of [0.45, 0.95, 1.45]) {
        const arc = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.045, 4, 28, a1 - a0), fenceMat);
        arc.rotation.x = Math.PI / 2;
        arc.rotation.z = a0;
        arc.position.set(room.wx, y, room.wz);
        // TorusGeometry lies in XY; after rotateX the arc starts at angle a0 in XZ
        arc.rotation.set(Math.PI / 2, 0, 0);
        arc.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -a0);
        g.add(arc);
      }
      const count = Math.max(1, Math.round(((a1 - a0) * rr) / 2.1));
      for (let i = 0; i <= count; i++) {
        const a = a0 + ((a1 - a0) * i) / count;
        post(room.wx + Math.cos(a) * rr, 0, room.wz + Math.sin(a) * rr);
      }
    }
    // a brighter band at the top of the fence
    if (!gaps.length) arcsNeon(0, Math.PI * 2);
    else {
      for (let i = 0; i < gaps.length; i++) {
        const a0 = gaps[i].a + gaps[i].w;
        const a1 = gaps[(i + 1) % gaps.length].a - gaps[(i + 1) % gaps.length].w + (i + 1 === gaps.length ? Math.PI * 2 : 0);
        arcsNeon(a0, a1);
      }
    }
    function arcsNeon(a0, a1) {
      if (a1 - a0 < 0.05) return;
      const arc = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.03, 4, 28, a1 - a0), neonMat);
      arc.rotation.set(Math.PI / 2, 0, 0);
      arc.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -a0);
      arc.position.set(room.wx, H, room.wz);
      g.add(arc);
    }
    return;
  }

  // square island: four sides, each split round any door gap on it
  const sides = [
    { id: "n", alongX: true, fixed: -room.hz, from: -room.hx, to: room.hx },
    { id: "s", alongX: true, fixed: room.hz, from: -room.hx, to: room.hx },
    { id: "w", alongX: false, fixed: -room.hx, from: -room.hz, to: room.hz },
    { id: "e", alongX: false, fixed: room.hx, from: -room.hz, to: room.hz },
  ];
  const inset = 0.16;
  for (const side of sides) {
    const gaps = [];
    for (const d of doors) {
      if (side.alongX) {
        if (Math.abs(d.z - (room.wz + side.fixed)) < 0.8) gaps.push(d.x - room.wx);
      } else if (Math.abs(d.x - (room.wx + side.fixed)) < 0.8) gaps.push(d.z - room.wz);
    }
    gaps.sort((p, q) => p - q);
    const runs = [];
    let cur = side.from;
    for (const gpos of gaps) {
      runs.push([cur, Math.min(gpos - 1.45, side.to)]);
      cur = Math.max(cur, gpos + 1.45);
    }
    runs.push([cur, side.to]);
    for (const [a, b] of runs) {
      if (b - a < 0.3) continue;
      const n = Math.max(1, Math.round((b - a) / 2.1));
      for (let i = 0; i <= n; i++) {
        const t = a + ((b - a) * i) / n;
        if (side.alongX) post(room.wx + t * (1 - inset / room.hx), 0, room.wz + side.fixed * (1 - inset / room.hz));
        else post(room.wx + side.fixed * (1 - inset / room.hx), 0, room.wz + t * (1 - inset / room.hz));
      }
      const f = 1 - inset / (side.alongX ? room.hx : room.hz);
      for (const y of [0.45, 0.95, 1.45]) {
        if (side.alongX) rail(room.wx + a * f, room.wz + side.fixed * f, room.wx + b * f, room.wz + side.fixed * f, y);
        else rail(room.wx + side.fixed * f, room.wz + a * f, room.wx + side.fixed * f, room.wz + b * f, y);
      }
      // neon top strip
      const len = b - a;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), neonMat);
      if (side.alongX) strip.position.set(room.wx + ((a + b) / 2) * f, H, room.wz + side.fixed * f);
      else {
        strip.position.set(room.wx + side.fixed * f, H, room.wz + ((a + b) / 2) * f);
        strip.rotation.y = Math.PI / 2;
      }
      g.add(strip);
    }
  }
}

/* ------------------------------------------------------------ door frames */

function addDoor(g, room, door, colour, mats) {
  const { postMat, neonMat } = mats;
  const px = -door.dz;
  const pz = door.dx;
  const half = 1.5;
  for (const sd of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.7, 0.26), postMat);
    post.position.set(door.x + px * half * sd, 1.35, door.z + pz * half * sd);
    g.add(post);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.3, 0.09), neonMat);
    strip.position.set(door.x + px * half * sd * 1.06, 1.3, door.z + pz * half * sd * 1.06);
    g.add(strip);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, half * 2 + 0.5), postMat);
  lintel.position.set(door.x, 2.82, door.z);
  lintel.rotation.y = Math.atan2(door.dx, door.dz);
  g.add(lintel);

  // room sign over the door, readable from outside
  const tex = signTexture(`ROOM ${room.id}`, room.title, SCENE_CSS[room.scene]);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.38),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }),
  );
  board.position.set(door.x + door.dx * 0.25, 3.72, door.z + door.dz * 0.25);
  board.rotation.y = Math.atan2(door.dx, door.dz);
  board.name = `sign room ${room.id}`;
  g.add(board);
  const signPostA = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), postMat);
  signPostA.position.set(door.x - px * 1.4, 2.95, door.z - pz * 1.4);
  g.add(signPostA);
  const signPostB = signPostA.clone();
  signPostB.position.set(door.x + px * 1.4, 2.95, door.z + pz * 1.4);
  g.add(signPostB);
}

/* -------------------------------------------------------------- buildings */

function addBuildings(g, room, doors, mats) {
  const rnd = rngFor(1000 + room.id * 97);
  const palette = WALL_COLOURS[room.scene];
  const neonMat = new THREE.MeshBasicMaterial({ color: SCENE_COLOUR[room.scene] });
  const placed = [];
  const want = 3 + (room.id % 3); // 3 to 5 buildings

  const inner = room.shape === "circle" ? room.hx - 2.9 : Math.min(room.hx, room.hz) - 2.9;
  if (inner < 2) return;
  for (let n = 0; n < 120 && placed.length < want; n++) {
    const angle = rnd() * Math.PI * 2;
    const rad = Math.sqrt(rnd()) * inner;
    const cx = room.wx + Math.cos(angle) * rad;
    const cz = room.wz + Math.sin(angle) * rad;
    const w = 2.2 + rnd() * 1.7;
    const d = 2.2 + rnd() * 1.7;
    if (Math.hypot(cx - room.wx, cz - room.wz) + Math.hypot(w, d) / 2 > inner + 2.0) continue;
    if (room.shape !== "circle" && (Math.abs(cx - room.wx) + w / 2 > room.hx - 1.2 || Math.abs(cz - room.wz) + d / 2 > room.hz - 1.2)) continue;
    // keep the doorway lanes clear
    let blocked = false;
    for (const dr of doors) {
      const ux = -(dr.z - room.wz);
      const uz = dr.x - room.wx;
      const len = Math.hypot(ux, uz) || 1;
      const nx = ux / len;
      const nz = uz / len;
      const relX = cx - room.wx;
      const relZ = cz - room.wz;
      const along = relX * (dr.x - room.wx) + relZ * (dr.z - room.wz);
      const lane = Math.abs(relX * nx + relZ * nz);
      if (along > 0 && lane < 2.6 + Math.max(w, d) / 2) blocked = true;
    }
    if (blocked) continue;
    if (placed.some((p) => Math.hypot(p.x - cx, p.z - cz) < (p.r + Math.hypot(w, d) / 2 + 0.7))) continue;
    placed.push({ x: cx, z: cz, r: Math.hypot(w, d) / 2 });

    const bg = new THREE.Group();
    bg.position.set(cx, 0, cz);
    bg.rotation.y = Math.round(rnd() * 3) * (Math.PI / 2) + (rnd() - 0.5) * 0.5;
    const h = (room.id === 10 ? 3.6 : 2.4) + rnd() * (room.id === 10 ? 4.0 : 2.6);
    const mat = new THREE.MeshStandardMaterial({
      color: palette[Math.floor(rnd() * palette.length)],
      roughness: 0.8,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData.roomId = room.id;
    bg.add(body);

    if (rnd() < 0.65) {
      const roofH = 1.3 + rnd() * 1.4;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.12, roofH, 4), mats.roofMat);
      cone.position.y = h + roofH / 2;
      cone.rotation.y = Math.PI / 4;
      cone.castShadow = true;
      bg.add(cone);
    } else {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.22, d + 0.35), mats.roofMat);
      slab.position.y = h + 0.11;
      bg.add(slab);
    }

    // glowing windows on the two long faces
    const winMat = rnd() < 0.5 ? neonMat : new THREE.MeshBasicMaterial({ color: 0xffe6a8 });
    for (const sd of [-1, 1]) {
      if (rnd() < 0.25) continue;
      const rows = Math.max(1, Math.floor(h / 2));
      for (let row = 0; row < rows; row++) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(w * (0.35 + rnd() * 0.3), 0.3, 0.06), winMat);
        strip.position.set((rnd() - 0.5) * w * 0.3, 1.15 + row * 1.5, sd * (d / 2 + 0.03));
        bg.add(strip);
      }
    }
    g.add(bg);
  }

  // a landmark in key rooms
  if (room.id === 3) {
    // the fighting bowl: a neon ring in the middle of the hub
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.14, 6, 40), neonMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(room.wx, 0.12, room.wz);
    g.add(ring);
  }
  if (room.id === 10) {
    // the lime warden head on its pedestal at the back of the keep
    const grp = new THREE.Group();
    grp.position.set(room.wx, 0, room.wz + 4.2);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 2.2, 10), mats.postMat);
    pedestal.position.y = 1.1;
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.25, 14, 10), new THREE.MeshStandardMaterial({ color: 0xa6ff3d, emissive: 0x3f6b00, roughness: 0.5 }));
    head.scale.set(1, 1.15, 1);
    head.position.y = 3.5;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.0, 8), new THREE.MeshStandardMaterial({ color: 0xff2fb4 }));
    hat.position.y = 5.5;
    grp.add(pedestal, head, hat);
    grp.traverse((o) => (o.userData.roomId = 10));
    g.add(grp);
  }
  if (room.id === 8) {
    // the oversized key on its crate inside the big top room
    const key = new THREE.Group();
    key.position.set(room.wx, 2.6, room.wz);
    const keyMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.26, 0.3), keyMat);
    const bitA = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 0.3), keyMat);
    bitA.position.set(1.2, -0.45, 0);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.18, 8, 18), keyMat);
    bow.position.x = -1.65;
    key.add(shaft, bitA, bow);
    key.rotation.y = 0.6;
    key.traverse((o) => (o.userData.roomId = 8));
    g.add(key);
  }
}

/* ------------------------------------------------------------- crossings */

const between = (c, t) => ({ x: c.start.x + (c.end.x - c.start.x) * t, z: c.start.z + (c.end.z - c.start.z) * t });
const yawOf = (c) => Math.atan2(-c.uz, c.ux);

function addPlank(g, c, ctx) {
  const { woodMat, postMat } = ctx;
  const yaw = yawOf(c);
  const n = Math.max(3, Math.floor(c.gap / 0.66));
  const missing = c.id === "bowl-pits" ? Math.floor(n / 2) : -1;
  const wide = c.id === "gate-bowl" ? 2.9 : 2.2;
  for (let i = 0; i < n; i++) {
    if (i === missing) continue;
    const p = between(c, (i + 0.5) / n);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(c.gap / n - 0.1, 0.11, wide + (i % 3 === 0 ? 0.3 : 0)), woodMat);
    plank.position.set(p.x + (i % 2 ? 0.04 : -0.04), 0.04, p.z);
    plank.rotation.y = yaw + ((i % 5) - 2) * 0.025;
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);
  }
  // side ropes on posts
  const px = -c.uz;
  const pz = c.ux;
  for (const sd of [-1, 1]) {
    const off = (wide / 2 + 0.12) * sd;
    let prev = null;
    for (let i = 0; i <= 4; i++) {
      const p = between(c, i / 4);
      const x = p.x + px * off;
      const z = p.z + pz * off;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.15, 6), postMat);
      post.position.set(x, 0.55, z);
      g.add(post);
      if (prev) {
        const len = Math.hypot(x - prev.x, z - prev.z);
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 5), ctx.woodMat);
        rope.position.set((x + prev.x) / 2, 1.08, (z + prev.z) / 2);
        rope.rotation.z = Math.PI / 2;
        rope.rotation.y = Math.atan2(-(z - prev.z), x - prev.x);
        g.add(rope);
      }
      prev = { x, z };
    }
  }
}

function addSpring(g, c, ctx) {
  const { postMat, colour } = ctx;
  const padMat = new THREE.MeshBasicMaterial({ color: colour });
  const coilMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd4, metalness: 0.7, roughness: 0.35 });
  // spring pads at both ends and two floating pads across the gap
  for (const t of [0.06, 0.36, 0.68, 0.94]) {
    const p = between(c, t);
    const pad = new THREE.Group();
    pad.position.set(p.x, 0, p.z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.22, 14), postMat);
    base.position.y = 0.11;
    pad.add(base);
    for (let k = 0; k < 3; k++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 6, 18), coilMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = 0.28 + k * 0.2;
      pad.add(coil);
    }
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.16, 16), padMat);
    top.position.y = 0.98;
    pad.add(top);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.06, 6, 20), padMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.06;
    pad.add(ring);
    g.add(pad);
  }
  // dotted launch arc between the pads
  const dotMat = new THREE.MeshBasicMaterial({ color: colour });
  for (let k = 0; k < 14; k++) {
    const t = 0.12 + (k / 13) * 0.76;
    const p = between(c, t);
    const y = 1.5 + Math.sin((t - 0.12) / 0.76 * Math.PI) * 3.0;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), dotMat);
    dot.position.set(p.x, y, p.z);
    g.add(dot);
  }
}

function addSlide(g, c, ctx, arc, radius, ribbed = false) {
  const { postMat, colour } = ctx;
  const mid = between(c, 0.5);
  const pts = [
    V(c.start.x, 0.35, c.start.z),
    V(c.start.x + (c.end.x - c.start.x) * 0.28, arc * 0.8, c.start.z + (c.end.z - c.start.z) * 0.28),
    V(mid.x, arc, mid.z),
    V(c.end.x - (c.end.x - c.start.x) * 0.28, arc * 0.8, c.end.z - (c.end.z - c.start.z) * 0.28),
    V(c.end.x, 0.35, c.end.z),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: ribbed ? 0x3a3550 : colour,
    roughness: 0.45,
    side: THREE.DoubleSide,
    transparent: ribbed,
    opacity: ribbed ? 0.86 : 1,
  });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 56, radius, 12, false), bodyMat);
  tube.castShadow = true;
  g.add(tube);
  // ribs and supports
  const ribMat = new THREE.MeshBasicMaterial({ color: ribbed ? 0xffe066 : 0x14121a });
  const up = V(0, 0, 1);
  for (let i = 2; i <= 18; i += 2) {
    const t = i / 20;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const rib = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.07, ribbed ? 0.1 : 0.06, 6, 20), ribMat);
    rib.position.copy(p);
    rib.quaternion.setFromUnitVectors(up, tan);
    g.add(rib);
    if (i % 4 === 0) {
      const h = p.y - PIT_Y;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, h, 6), postMat);
      post.position.set(p.x, PIT_Y + h / 2, p.z);
      g.add(post);
    }
  }
  // a neon mouth at each end
  for (const end of [curve.getPointAt(0), curve.getPointAt(1)]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.12, 0.1, 6, 22), ribMat);
    rim.position.copy(end);
    rim.rotation.x = Math.PI / 2;
    g.add(rim);
  }
}

function addCoaster(g, c, ctx) {
  const { postMat, colour } = ctx;
  const P = (t, side) => {
    const p = between(c, t);
    const y = 0.6 + Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 4.6;
    return V(p.x - c.uz * side, y, p.z + c.ux * side);
  };
  const left = [];
  const right = [];
  const spine = [];
  const N = 32;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    left.push(P(t, 0.58));
    right.push(P(t, -0.58));
    spine.push(P(t, 0));
  }
  const railMatA = new THREE.MeshBasicMaterial({ color: colour });
  const railMatB = new THREE.MeshBasicMaterial({ color: 0xff2fb4 });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(left), 64, 0.1, 6, false), railMatA));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(right), 64, 0.1, 6, false), railMatB));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spine), 48, 0.08, 5, false), new THREE.MeshBasicMaterial({ color: 0x1c1a22 })));
  // ties
  for (let i = 1; i < N; i += 2) {
    const a = left[i];
    const b = right[i];
    const len = a.distanceTo(b);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(len, 0.09, 0.18), postMat);
    tie.position.set((a.x + b.x) / 2, a.y, (a.z + b.z) / 2);
    tie.rotation.y = yawOf(c) + Math.PI / 2;
    g.add(tie);
  }
  // supports from the pit floor
  for (let i = 4; i < N - 2; i += 4) {
    const p = spine[i];
    const h = p.y - PIT_Y;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, h, 6), postMat);
    post.position.set(p.x, PIT_Y + h / 2, p.z);
    g.add(post);
  }
  // a little three-car train part way up the track
  const trainCurve = new THREE.CatmullRomCurve3(spine);
  for (let k = 0; k < 3; k++) {
    const t = 0.42 + k * 0.045;
    const p = trainCurve.getPointAt(t);
    const tan = trainCurve.getTangentAt(t);
    const car = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 1.05), new THREE.MeshStandardMaterial({ color: k === 1 ? 0x22202a : 0xc9663a, roughness: 0.5 }));
    car.position.copy(p).add(V(0, 0.58, 0));
    car.rotation.y = Math.atan2(-tan.z, tan.x);
    g.add(car);
  }
}

/* --------------------------------------------------------------- the view */

export const VIEW_POINTS = {
  overview: { pos: [7, 82, 98], target: [0, 0, 2] },
  gate: { pos: [-24, 9, 38], target: [-9, 2, 8] },
  bowl: { pos: [10, 24, 42], target: [-4, 1, 12] },
  keep: { pos: [-44, 21, 84], target: [-24, 2, 46] },
  top: { pos: [0, 150, 2], target: [0, 0, 0] },
};

/** Mount the draft level in a container and return handles to drive it. */
export function createNewLevelView(container, { onSelect, onCrossing } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));
  renderer.setSize(container.clientWidth || 640, container.clientHeight || 520);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e0b18);
  scene.fog = new THREE.Fog(0x0e0b18, 110, 320);
  const camera = new THREE.PerspectiveCamera(46, (container.clientWidth || 640) / (container.clientHeight || 520), 0.5, 700);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 6;
  controls.maxDistance = 240;
  controls.maxPolarAngle = Math.PI * 0.62;

  scene.add(new THREE.HemisphereLight(0x9db4ff, 0x2a2140, 2.0));
  const sun = new THREE.DirectionalLight(0xfff0dd, 2.8);
  sun.position.set(-46, 90, 40);
  scene.add(sun);
  const pink = new THREE.PointLight(0xff2fb4, 260, 90, 2);
  pink.position.set(-2, 14, 26);
  const lime = new THREE.PointLight(0xa6ff3d, 260, 90, 2);
  lime.position.set(-26, 14, 46);
  const cyan = new THREE.PointLight(0x22e6ff, 220, 80, 2);
  cyan.position.set(-8, 14, -28);
  scene.add(pink, lime, cyan);

  const { root, rooms, crossingDots } = buildNewLevelGroup();
  scene.add(root);

  const roomList = layoutRooms();
  const byId = new Map(roomList.map((r) => [r.id, r]));
  const crossingsWorld = layoutCrossings(roomList);
  const crossingById = new Map(crossingsWorld.map((c) => [c.id, c]));
  const goalPos = new THREE.Vector3();
  const goalTarget = new THREE.Vector3();
  let trip = null;
  const clock = new THREE.Clock();

  function snap() {
    camera.position.copy(goalPos);
    controls.target.copy(goalTarget);
    controls.update();
  }

  function setView(name) {
    const v = VIEW_POINTS[name] || VIEW_POINTS.overview;
    goalPos.set(...v.pos);
    goalTarget.set(...v.target);
  }

  function focusRoom(id) {
    const r = byId.get(id);
    if (!r) return;
    // always stand south of the island so the scene board (on the north edge,
    // facing south) reads the right way round and fills the top of the frame
    goalTarget.set(r.wx, 6.2, r.wz - 2);
    goalPos.set(r.wx + 8, 24, r.wz + 36);
  }

  /** Show the guide dots of every crossing that touches this room. */
  function highlightRoom(id) {
    for (const c of crossingsWorld) {
      const dots = crossingDots.get(c.id);
      if (dots) dots.visible = c.from === id || c.to === id;
    }
  }

  /**
   * Travel across one crossing between two linked rooms. The camera rides the
   * crossing path: over the planks, on the spring arc, inside the tube or
   * chute, or in a coaster car. Calls `onArrive(to)` when it reaches the far
   * room. Returns the crossing or null.
   */
  function travel(from, to, { onArrive } = {}) {
    const c = crossingsWorld.find((x) => (x.from === from && x.to === to) || (x.from === to && x.to === from));
    if (!c) return null;
    const curve = crossingPath(c);
    const dir = c.from === from && c.to === to ? 1 : -1;
    const speed = { plank: 0.36, spring: 0.4, slide: 0.3, chute: 0.32, coaster: 0.3 }[c.kind] || 0.34;
    trip = {
      curve,
      dir,
      started: clock.elapsedTime,
      duration: Math.max(1.5, Math.min(5, c.gap * speed)),
      from,
      to,
      crossing: c,
      onArrive,
    };
    controls.enabled = false;
    // keep the selected room's crossing glow on while we ride
    highlightRoom(c.from);
    highlightRoom(c.to);
    return c;
  }

  /** Stop a ride in its tracks and hand the camera back to orbit controls. */
  function stopTravel() {
    if (!trip) return;
    trip = null;
    controls.enabled = true;
    goalPos.copy(camera.position);
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    goalTarget.copy(camera.position).addScaledVector(dir, 10);
  }

  setView("overview");
  snap();

  // click a room, building or crossing to select it or ride across it
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener("pointerdown", (e) => {
    down = { x: e.clientX, y: e.clientY };
  });
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
    down = null;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(root.children, true);
    for (const hit of hits) {
      let o = hit.object;
      while (o && o.userData.roomId === undefined && o.userData.crossingId === undefined) o = o.parent;
      if (o && o.userData.roomId !== undefined) {
        onSelect?.(o.userData.roomId);
        break;
      }
      if (o && o.userData.crossingId !== undefined) {
        onCrossing?.(o.userData.crossingId);
        break;
      }
    }
  });

  renderer.setAnimationLoop(() => {
    const raw = clock.getDelta();
    if (trip) {
      const t = Math.min(1, (clock.elapsedTime - trip.started) / trip.duration);
      const u = trip.dir > 0 ? t : 1 - t;
      const pos = trip.curve.getPointAt(Math.min(1, Math.max(0, u)));
      const aheadU = Math.min(1, Math.max(0, u + trip.dir * 0.03));
      const ahead = trip.curve.getPointAt(aheadU);
      camera.position.copy(pos);
      camera.lookAt(ahead.x, ahead.y - 0.55, ahead.z);
      if (t >= 1) {
        const done = trip;
        trip = null;
        controls.enabled = true;
        focusRoom(done.to);
        controls.target.copy(camera.position);
        done.onArrive?.(done.to, done.crossing);
      }
    } else {
      const k = 1 - Math.exp(-Math.min(raw, 1) * 8);
      camera.position.lerp(goalPos, k);
      controls.target.lerp(goalTarget, k);
      controls.update();
    }
    renderer.render(scene, camera);
  });

  const resize = () => {
    const w = container.clientWidth || 640;
    const h = container.clientHeight || 520;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);

  return {
    setView,
    focusRoom,
    highlightRoom,
    travel,
    stopTravel,
    crossingById,
    get traveling() {
      return Boolean(trip);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

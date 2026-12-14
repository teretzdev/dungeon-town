/**
 * The settlement plan: one ring (the fighting bowl) and six territories round
 * it, joined by a crooked covered midway. Everything here is plain numbers in
 * metres, so the builders, the level file and the tests all read the same plan.
 *
 * The site is the walled salvage yard from `mapWall.js`. The ring sits on the
 * roomiest ground inside it; each territory sits on a rectangle of its own,
 * clear of the wall, the ring and its neighbours.
 */
import * as THREE from "three";
import { POLY, GATES, distToEdge, insidePoly } from "./mapWall.js";

/** The bowl. `rTier` is the top of the seating, `rMid` the walkway round it. */
export const RING = {
  x: 7,
  z: -16,
  rPit: 6.4,
  rTier: 14.2,
  rFence: 15.4,
  rConcourse: 16.6,
  rMid: 18.2,
  halfMid: 1.5,
  rOuter: 20.0,
};

/**
 * The territories. `w` is the frontage, `d` the depth, and the front of every
 * plot looks at the ring. `kind` picks the builder that dresses it.
 */
export const SECTIONS = [
  {
    id: "bookmakers",
    name: "Bookmaker's Row",
    kind: "betting",
    x: 9,
    z: 10,
    w: 26,
    d: 8,
    blurb: "Six payout windows, a chalk odds wall and a cage behind bars.",
  },
  {
    id: "shops",
    name: "The Exchange",
    kind: "shop",
    x: -16,
    z: -9,
    w: 18,
    d: 8,
    blurb: "Water, parts, powder and hot food, all sold from welded stalls.",
  },
  {
    id: "fair",
    name: "The Thrill Yard",
    kind: "fair",
    x: 31,
    z: -3,
    w: 15,
    d: 13,
    blurb: "A rim-and-axle wheel, a shooting gallery, a dunk tank and a cage.",
  },
  {
    id: "funhouse",
    name: "The Crooked House",
    kind: "funhouse",
    x: -7,
    z: -38,
    w: 16,
    d: 9,
    blurb: "A leaning shack of tilted floors, mirrors and one long slide.",
  },
  {
    id: "camp",
    name: "The Camp",
    kind: "camp",
    x: 22,
    z: -36,
    w: 10,
    d: 9,
    blurb: "Tarps, cook fires and a water tower for the fighters and the crews.",
  },
  {
    id: "sump",
    name: "The Sump",
    kind: "sump",
    x: -31,
    z: 36,
    w: 9,
    d: 9,
    link: "alley",
    blurb: "The far pump house, reached by the long crooked alley.",
  },
];

/** The main approach: the North Gate road, straight to the ring's north door. */
export const AVENUE = {
  from: { x: 10.2, z: -63.4 },
  to: { x: RING.x, z: RING.z - RING.rOuter },
  width: 7,
};

/**
 * The showground: the big top, the sideshow tent and the run of the mirror
 * tunnel between them and Bookmaker's Row. The high bridge spans the gate road
 * up at the north end of the yard.
 */
export const SHOWGROUND = {
  bigTop: { x: 32, z: 25, r: 7 },
  sideshow: { x: 21, z: 31, r: 4 },
  tunnel: [
    { x: 23, z: 13.5 },
    { x: 27.4, z: 19.6 },
  ],
  bridge: [
    { x: -1.5, z: -40 },
    { x: 16, z: -37.5 },
  ],
};

/** The long crooked alley from the Exchange to the far pump house. */
export const SUMP_ALLEY = [
  { x: -22, z: -8 },
  { x: -17, z: -2 },
  { x: -11, z: 7 },
  { x: -13, z: 15 },
  { x: -22, z: 23 },
  { x: -28, z: 30.5 },
];

/** Direction from the ring centre to a point, in radians. */
export function angleTo(x, z) {
  return Math.atan2(z - RING.z, x - RING.x);
}

/** Yaw that turns a group's local +x to face the ring from a territory. */
export function sectionYaw(s) {
  return Math.atan2(-(RING.z - s.z), RING.x - s.x);
}

/**
 * A point in a territory's own frame. `u` runs across the frontage, `v` runs
 * from the back (negative) to the front (positive, at `d / 2`).
 */
export function sectionPoint(s, u, v) {
  const yaw = sectionYaw(s);
  const c = Math.cos(yaw);
  const sn = Math.sin(yaw);
  return { x: s.x + c * v + sn * u, z: s.z - sn * v + c * u };
}

/** The four corners of a territory, in world metres. */
export function sectionCorners(s) {
  const out = [];
  for (const u of [-s.w / 2, s.w / 2]) {
    for (const v of [-s.d / 2, s.d / 2]) out.push(sectionPoint(s, u, v));
  }
  return out;
}

/** The middle of a territory's front, where its door opens on the midway. */
export function frontPoint(s) {
  return sectionPoint(s, 0, s.d / 2);
}

/** A point on the ring's midway walkway, at an angle. */
export function ringPoint(angle, r = RING.rMid) {
  return { x: RING.x + Math.cos(angle) * r, z: RING.z + Math.sin(angle) * r };
}

/** Where a territory meets the midway, and how far the two are apart. */
export function portalOf(s) {
  const angle = angleTo(s.x, s.z);
  const p = ringPoint(angle);
  const f = frontPoint(s);
  return {
    id: s.id,
    angle,
    at: p,
    door: f,
    gap: Math.hypot(f.x - p.x, f.z - p.z),
  };
}

/** The ring's north door, where the gate avenue comes in. */
export const NORTH_DOOR = {
  angle: angleTo(AVENUE.from.x, AVENUE.from.z),
  ...ringPoint(angleTo(AVENUE.from.x, AVENUE.from.z)),
};

/** The gate that the avenue starts from. */
export const MAIN_GATE = GATES.find((g) => g.main);

/** Section lookup by id. */
export function section(id) {
  const found = SECTIONS.find((s) => s.id === id);
  if (!found) throw new Error(`no section called ${id}`);
  return found;
}

/**
 * Everything a builder must keep clear of when it scatters loose scrap, as
 * circles of `{ x, z, r }`: the bowl, its midway and every territory.
 */
export function reservedCircles() {
  const circles = [{ x: RING.x, z: RING.z, r: RING.rOuter + 1.2 }];
  for (const s of SECTIONS) {
    circles.push({ x: s.x, z: s.z, r: Math.hypot(s.w, s.d) / 2 + 1.5 });
  }
  // the gate road and the alley are walked ground, so nothing is parked on them
  const along = (points, step, r) => {
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const steps = Math.max(1, Math.round(len / step));
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        circles.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, r });
      }
    }
  };
  along([AVENUE.from, AVENUE.to], 6, AVENUE.width * 0.62);
  along(SUMP_ALLEY, 6, 2.4);
  // the showground and the high bridge
  circles.push({ x: SHOWGROUND.bigTop.x, z: SHOWGROUND.bigTop.z, r: SHOWGROUND.bigTop.r + 3.2 });
  circles.push({ x: SHOWGROUND.sideshow.x, z: SHOWGROUND.sideshow.z, r: SHOWGROUND.sideshow.r + 2.6 });
  along(SHOWGROUND.tunnel, 4, 4.2);
  along(SHOWGROUND.bridge, 4, 4);
  return circles;
}

/** True when a point keeps `margin` metres clear of every reserved circle. */
export function isFree(x, z, circles, margin = 0) {
  for (const c of circles) {
    if (Math.hypot(x - c.x, z - c.z) < c.r + margin) return false;
  }
  return true;
}

/** Map points are 2D, so the yard geometry reads z as y. */
const flat = (p) => new THREE.Vector2(p.x, p.z);

/** How much room a territory has to the wall at its tightest corner. */
export function sectionClearance(s) {
  let min = Infinity;
  for (const p of sectionCorners(s)) {
    min = Math.min(min, distToEdge(flat(p), POLY));
  }
  return min;
}

/** True when a point is inside the walled yard. */
export function onPad(x, z) {
  return insidePoly(flat({ x, z }), POLY);
}

/** The settlement as one line, for the HUD and the level file. */
export function planSummary() {
  return {
    ring: { x: RING.x, z: RING.z, rTier: RING.rTier },
    sections: SECTIONS.map((s) => ({
      id: s.id,
      name: s.name,
      kind: s.kind,
      x: s.x,
      z: s.z,
      w: s.w,
      d: s.d,
      yaw: sectionYaw(s),
      clearance: sectionClearance(s),
      portal: portalOf(s),
    })),
    avenue: AVENUE,
    sumpAlley: SUMP_ALLEY,
  };
}

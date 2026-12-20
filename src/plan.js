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

/**
 * The Dark Carnival: big neon tents, a row of fake fronts and blacklight signs,
 * stood on the open ground between the territories. `r` is the ground the piece
 * needs, so the tests can check it against the bowl, the plots and the roads.
 */
export const CARNIVAL = {
  tents: [
    { id: "main", x: -7.4, z: 27.7, r: 8, eave: 4.8, peak: 14, paint: 0 },
    { id: "klown", x: 36.5, z: -25.6, r: 7, eave: 4.6, peak: 13, paint: 1 },
    { id: "blacklight", x: -24.4, z: -26, r: 6.4, eave: 4.2, peak: 11, paint: 2 },
  ],
  // fake fronts: flat painted walls on legs, the way a cheap show is dressed
  walls: [
    { id: "wall-a", x: -16, z: 25, yaw: 0.6, w: 8, h: 9 },
    { id: "wall-b", x: 1, z: 24, yaw: 0.4, w: 8, h: 9.5 },
    { id: "wall-c", x: -20, z: 31, yaw: 0.9, w: 7, h: 8.5 },
  ],
  // the klown mouth: a giant face the crowd walks into
  mouth: { id: "mouth", x: -19, z: -33, yaw: 1.2 },
  // blacklight signs on posts, over the roads and the carnival ground
  signs: [
    { id: "gate", x: 14.5, z: -50, yaw: 2.5, kind: "carnival", w: 6.4, h: 3.2 },
    { id: "funhouse", x: -17, z: -25, yaw: 2.2, kind: "funhouse", w: 3.6, h: 2.4 },
    { id: "freaks", x: 2, z: 19, yaw: 0.4, kind: "freaks", w: 3.6, h: 2.4 },
    { id: "hatchet", x: -14, z: 30, yaw: 0.7, kind: "hatchet", w: 3.2, h: 2.6 },
  ],
};

/**
 * The Grand Top: the one tent over the fighting bowl. Its roof is a vortex of
 * colour on eight masts stood on the fence round the tiers, so it reaches out
 * over the walkway and up far above every other tent and ride in the yard.
 * `r` is the eave radius, `eave` and `peak` the heights in metres, `mastR` the
 * ring the masts stand on and `orbY` the height of the mirrored orb hung in the
 * middle of the bowl.
 */
export const GRAND_TOP = {
  x: RING.x,
  z: RING.z,
  r: 20.6,
  eave: 19.6,
  peak: 40,
  mastR: 15.0,
  masts: 8,
  orbY: 24.5,
};

/**
 * The three big rides: a scrap big wheel, a helter-skelter and a wall of death.
 * They stand out past the midway where the ground is still free, tall enough to
 * be seen from the walkway over the plots. `r` is the ground each one needs.
 */
export const BIG_RIDES = [
  { id: "wheel", x: 37, z: -40, yaw: 0.9, r: 5.0 },
  { id: "helter", x: 11, z: 22, yaw: 0.4, r: 4.5 },
  { id: "wall", x: 23, z: -49, yaw: 0.2, r: 5.4 },
];

/**
 * The helter-skelter line. Out of the tower the chute drops onto the ring
 * walkway and runs a full lap of the bowl, calling at four stops like a local
 * service. `at` is a fraction of the lap, `from` the angle where it joins.
 */
export const HELTER_ROUTE = {
  radius: RING.rMid,
  laps: 1,
  from: Math.atan2(22 - RING.z, 11 - RING.x),
  top: 9.2,
  bottom: 3.2,
  stops: [
    { id: "carnival", at: 0.18 },
    { id: "fair", at: 0.43 },
    { id: "funhouse", at: 0.68 },
    { id: "gate", at: 0.93 },
  ],
  /**
   * The walkway is shut in four places: hoarding and wreck stand across the full
   * width of it between the stops, so the slide is the only way round. `at` is a
   * fraction of the lap, `kind` picks the dressing. `barrierSpan` is the width of
   * walkway each shut covers, inside edge to outside edge. Every shut keeps at
   * least `gateClear` metres of walkway between it and any gate in the bowl, so
   * no shut blocks a gate opening.
   */
  barriers: [
    { id: "gate-carnival", at: 0.061, kind: "fence" },
    { id: "carnival-fair", at: 0.32, kind: "wreck" },
    { id: "fair-funhouse", at: 0.574, kind: "fence" },
    { id: "funhouse-gate", at: 0.768, kind: "wreck" },
  ],
  gateClear: 5.0,
  barrierSpan: { inner: RING.rFence - 0.1, outer: RING.rOuter + 0.1 },
};

/**
 * The cartoon corner, in the bright flat ink of Cool World: a painted city front
 * at the north gate, doodle cards on posts round the yard, and a checkerboard
 * patch of floor. `r` is the ground each piece needs.
 */
export const COOL = {
  wall: { id: "coolwall", x: -1, z: -53, yaw: 0.12, w: 6.4, h: 5.2, r: 4.6 },
  doodles: [
    { id: "doodle-a", x: -12, z: -46, yaw: -0.5, r: 2.2 },
    { id: "doodle-b", x: 29, z: -42, yaw: 2.1, r: 2.2 },
    { id: "doodle-c", x: -28, z: -15, yaw: 0.8, r: 2.2 },
  ],
  plaza: { x: -1, z: -53, w: 9, d: 9 },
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

/**
 * The six plot doors are shut on the ring side. Each territory opens onto the
 * ring by a crooked door run, and a shut stands at the plot front where that run
 * ends, so no plot gives a way round the walkway. `ry` turns the shut across the
 * frontage, `len` is the width of doorway it closes and `kind` picks the
 * dressing. The gate avenue is not shut: it is the way into the yard.
 */
export const PORTAL_SHUTS = SECTIONS.map((s, i) => {
  const p = portalOf(s);
  const yaw = sectionYaw(s);
  return {
    id: s.id,
    // a little in front of the plot frontage, on the walkway side
    x: p.door.x - Math.cos(yaw) * 0.25,
    z: p.door.z + Math.sin(yaw) * 0.25,
    ry: yaw - Math.PI / 2,
    len: 3.2,
    kind: i % 2 ? "wreck" : "fence",
  };
});

/** The ring's north door, where the gate avenue comes in. */
export const NORTH_DOOR = {
  angle: angleTo(AVENUE.from.x, AVENUE.from.z),
  ...ringPoint(angleTo(AVENUE.from.x, AVENUE.from.z)),
};

/** The gate that the avenue starts from. */
export const MAIN_GATE = GATES.find((g) => g.main);

/**
 * Every gate opening on the bowl: the six plot portals and the north gate where
 * the avenue comes in. A shut on the walkway keeps clear of all of them.
 */
export const BOWL_GATES = SECTIONS.map((s) => ({ id: s.id, angle: portalOf(s).angle })).concat([
  { id: "north-gate", angle: NORTH_DOOR.angle },
]);

/** Section lookup by id. */
export function section(id) {
  const found = SECTIONS.find((s) => s.id === id);
  if (!found) throw new Error(`no section called ${id}`);
  return found;
}

/**
 * The bowl, the roads, the showground and the bridge as `{ x, z, r }` circles.
 * The plots are left out: they are rectangles, and `plotGap` measures them.
 */
export function roadCircles() {
  const circles = [];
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

/**
 * Everything a builder must keep clear of when it scatters loose scrap, as
 * circles of `{ x, z, r }`: the bowl, every territory and the roads.
 */
export function reservedCircles() {
  const circles = [{ x: RING.x, z: RING.z, r: RING.rOuter + 1.2 }];
  for (const s of SECTIONS) {
    circles.push({ x: s.x, z: s.z, r: Math.hypot(s.w, s.d) / 2 + 1.5 });
  }
  return circles.concat(roadCircles());
}

/** How close a point comes to a territory's plot, in metres. 0 when on it. */
export function plotGap(x, z) {
  let best = Infinity;
  for (const s of SECTIONS) {
    const yaw = sectionYaw(s);
    const c = Math.cos(yaw);
    const sn = Math.sin(yaw);
    const dx = x - s.x;
    const dz = z - s.z;
    const u = sn * dx + c * dz;
    const v = c * dx - sn * dz;
    const du = Math.max(0, Math.abs(u) - s.w / 2);
    const dv = Math.max(0, Math.abs(v) - s.d / 2);
    best = Math.min(best, Math.hypot(du, dv));
  }
  return best;
}

/**
 * True when a piece needing `room` metres of ground can stand at (x, z): on the
 * pad, off the wall, off every plot measured as a rectangle, off the bowl and off
 * the roads. Loose ground is checked by shape, not by a circle drawn round a plot.
 */
export function openGround(x, z, room = 0) {
  const p = flat({ x, z });
  if (!insidePoly(p, POLY)) return false;
  if (distToEdge(p, POLY) < room + 3) return false;
  if (plotGap(x, z) < room + 1) return false;
  return isFree(x, z, [{ x: RING.x, z: RING.z, r: RING.rOuter + 1.2 }].concat(roadCircles()), room);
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

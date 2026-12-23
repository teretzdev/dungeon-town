import * as THREE from "three";
import { POLY, distToEdge, insidePoly } from "../src/mapWall.js";
import { CARNIVAL, SECTIONS, RING, sectionPoint, SUMP_ALLEY } from "../src/plan.js";

const flat = (x, z) => new THREE.Vector2(x, z);

/** Closest distance from a point to a territory's plot, 0 when it is on it. */
function toPlot(x, z, s) {
  let best = Infinity;
  for (let u = -0.5; u <= 0.5; u += 0.05) {
    for (let v = -0.5; v <= 0.5; v += 0.05) {
      const p = sectionPoint(s, u * s.w, v * s.d);
      best = Math.min(best, Math.hypot(p.x - x, p.z - z));
    }
  }
  return best;
}

function toRoad(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2));
    best = Math.min(best, Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)));
  }
  return best;
}

const items = [
  ...CARNIVAL.tents.map((t) => ({ ...t, kind: "tent", need: t.r })),
  ...CARNIVAL.walls.map((w) => ({ ...w, kind: "wall", need: Math.hypot(w.w, w.h) / 3 })),
  { ...CARNIVAL.mouth, kind: "mouth", need: 5 },
  ...CARNIVAL.signs.map((s) => ({ ...s, kind: "sign", need: 2 })),
];

for (const it of items) {
  const wall = distToEdge(flat(it.x, it.z), POLY);
  const bowl = Math.hypot(it.x - RING.x, it.z - RING.z);
  let plot = { d: Infinity, id: "" };
  for (const s of SECTIONS) {
    const d = toPlot(it.x, it.z, s);
    if (d < plot.d) plot = { d, id: s.id };
  }
  const alley = toRoad(it.x, it.z, SUMP_ALLEY);
  console.log(
    `${it.kind} ${it.id.padEnd(10)} inside=${insidePoly(flat(it.x, it.z), POLY)} wall=${wall.toFixed(1)} bowl=${bowl.toFixed(1)} (need>${(RING.rOuter + it.need).toFixed(1)}) plot=${plot.id}:${plot.d.toFixed(1)} alley=${alley.toFixed(1)}`,
  );
}

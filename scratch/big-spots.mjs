import * as THREE from "three";
import { POLY, distToEdge, insidePoly } from "../src/mapWall.js";
import { RING, CARNIVAL, plotGap, roadCircles, isFree } from "../src/plan.js";

const flat = (x, z) => new THREE.Vector2(x, z);

const takes = [
  ...CARNIVAL.tents.map((t) => ({ x: t.x, z: t.z, r: t.r, kind: "tent " + t.id })),
  ...CARNIVAL.walls.map((w) => ({ x: w.x, z: w.z, r: 3.4, kind: "wall " + w.id })),
  { x: CARNIVAL.mouth.x, z: CARNIVAL.mouth.z, r: 4.5, kind: "mouth" },
  ...CARNIVAL.signs.map((s) => ({ x: s.x, z: s.z, r: 1.6, kind: "sign " + s.id })),
];

/** How much clear ground a point has, in metres, for a piece of this radius. */
function clearance(x, z, room) {
  if (!insidePoly(flat(x, z), POLY)) return -1;
  let gap = distToEdge(flat(x, z), POLY) - 3 - room;
  gap = Math.min(gap, plotGap(x, z) - 1 - room);
  gap = Math.min(gap, Math.hypot(x - RING.x, z - RING.z) - (RING.rOuter + 1.2) - room);
  for (const c of roadCircles()) gap = Math.min(gap, Math.hypot(x - c.x, z - c.z) - c.r - room);
  for (const t of takes) gap = Math.min(gap, Math.hypot(x - t.x, z - t.z) - t.r - room);
  return gap;
}

for (const room of [9, 7, 5]) {
  const spots = [];
  for (let x = -45; x <= 50; x += 1) {
    for (let z = -60; z <= 50; z += 1) {
      const d = Math.hypot(x - RING.x, z - RING.z);
      if (d < 26 || d > 40) continue;
      const gap = clearance(x, z, room);
      if (gap < 0) continue;
      spots.push({ x, z, gap: +gap.toFixed(1), d: +d.toFixed(1) });
    }
  }
  spots.sort((a, b) => b.gap - a.gap);
  const picked = [];
  for (const s of spots) {
    if (picked.every((p) => Math.hypot(p.x - s.x, p.z - s.z) > 16)) picked.push(s);
    if (picked.length >= 8) break;
  }
  console.log(`--- room ${room}: ${spots.length} points`);
  for (const p of picked) console.log(`  (${p.x}, ${p.z}) loose by ${p.gap} m, ${p.d} m from the ring`);
}

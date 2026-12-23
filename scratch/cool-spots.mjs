import * as THREE from "three";
import { POLY, distToEdge, insidePoly } from "../src/mapWall.js";
import { RING, CARNIVAL, BIG_RIDES, plotGap, roadCircles } from "../src/plan.js";

const flat = (x, z) => new THREE.Vector2(x, z);
const takes = [
  ...CARNIVAL.tents.map((t) => ({ x: t.x, z: t.z, r: t.r })),
  ...CARNIVAL.walls.map((w) => ({ x: w.x, z: w.z, r: 3.4 })),
  { x: CARNIVAL.mouth.x, z: CARNIVAL.mouth.z, r: 4.5 },
  ...CARNIVAL.signs.map((s) => ({ x: s.x, z: s.z, r: 1.6 })),
  ...BIG_RIDES.map((r) => ({ x: r.x, z: r.z, r: r.r })),
];

function gapAt(x, z, room) {
  if (!insidePoly(flat(x, z), POLY)) return -1;
  let g = distToEdge(flat(x, z), POLY) - 3 - room;
  g = Math.min(g, plotGap(x, z) - 1 - room);
  g = Math.min(g, Math.hypot(x - RING.x, z - RING.z) - (RING.rOuter + 1.2) - room);
  for (const c of roadCircles()) g = Math.min(g, Math.hypot(x - c.x, z - c.z) - c.r - room);
  for (const t of takes) g = Math.min(g, Math.hypot(x - t.x, z - t.z) - t.r - room);
  return g;
}

for (const room of [6, 3.4, 2.2]) {
  const spots = [];
  for (let x = -50; x <= 55; x += 1) {
    for (let z = -62; z <= 55; z += 1) {
      const d = Math.hypot(x - RING.x, z - RING.z);
      if (d < 24 || d > 38) continue;
      const g = gapAt(x, z, room);
      if (g < 0) continue;
      spots.push({ x, z, g: +g.toFixed(1), d: +d.toFixed(1) });
    }
  }
  spots.sort((a, b) => b.g - a.g);
  const keep = [];
  for (const s of spots) {
    if (keep.every((k) => Math.hypot(k.x - s.x, k.z - s.z) > 12)) keep.push(s);
    if (keep.length >= 6) break;
  }
  console.log(`--- room ${room}: ${spots.length} points`);
  for (const p of keep) console.log(`  (${p.x}, ${p.z}) loose ${p.g} m, ${p.d} from ring`);
}

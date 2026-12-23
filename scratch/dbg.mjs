import * as THREE from "three";
import { POLY, distToEdge, insidePoly } from "../src/mapWall.js";
import { RING, reservedCircles, roadCircles, plotGap, isFree, openGround } from "../src/plan.js";
import { rideLayout } from "../src/rides.js";

const rides = rideLayout();
const rnd = (() => { let s = 12345; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; })();
const flat = (x, z) => new THREE.Vector2(x, z);
const reasons = { outside: 0, wall: 0, plot: 0, roads: 0, ok: 0 };
for (let i = 0; i < 20000; i++) {
  const a = rnd() * Math.PI * 2;
  const r = 20 + rnd() * 28;
  const x = RING.x + Math.cos(a) * r;
  const z = RING.z + Math.sin(a) * r;
  if (!insidePoly(flat(x, z), POLY)) { reasons.outside++; continue; }
  if (distToEdge(flat(x, z), POLY) < 6) { reasons.wall++; continue; }
  if (plotGap(x, z) < 4) { reasons.plot++; continue; }
  if (!isFree(x, z, [{ x: RING.x, z: RING.z, r: RING.rOuter + 1.2 }].concat(roadCircles()), 3)) { reasons.roads++; continue; }
  reasons.ok++;
}
console.log(reasons);
console.log("plot gap at a few points:", [[7,-16],[25,5],[-25,10],[30,-30]].map(([x,z]) => plotGap(x,z).toFixed(1)));

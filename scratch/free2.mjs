import * as THREE from "three";
import { POLY, distToEdge, insidePoly } from "../src/mapWall.js";
import { reservedCircles, isFree } from "../src/plan.js";

const circles = reservedCircles();
const flat = (x, z) => new THREE.Vector2(x, z);

for (const margin of [9, 7, 5]) {
  const picked = [];
  for (let a = 0; a < Math.PI * 2; a += 0.03) {
    for (let r = 20; r <= 46; r += 1) {
      const x = 7 + Math.cos(a) * r;
      const z = -16 + Math.sin(a) * r;
      if (!insidePoly(flat(x, z), POLY)) continue;
      if (distToEdge(flat(x, z), POLY) < margin + 4) continue;
      if (!isFree(x, z, circles, margin)) continue;
      if (picked.some((p) => Math.hypot(p.x - x, p.z - z) < margin * 2.2)) continue;
      picked.push({ x: +x.toFixed(1), z: +z.toFixed(1) });
      if (picked.length >= 14) break;
    }
  }
  console.log(`--- margin ${margin}: ${picked.length} spots`);
  console.log(picked.map((p) => `${p.x},${p.z}`).join("  "));
}

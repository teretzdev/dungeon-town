import * as THREE from "three";
import { POLY, distToEdge, insidePoly } from "../src/mapWall.js";
import { reservedCircles, isFree } from "../src/plan.js";

const circles = reservedCircles();
const flat = (x, z) => new THREE.Vector2(x, z);
const spots = [];

for (let a = 0; a < Math.PI * 2; a += 0.04) {
  for (let r = 22; r <= 44; r += 1) {
    const x = 7 + Math.cos(a) * r;
    const z = -16 + Math.sin(a) * r;
    if (!insidePoly(flat(x, z), POLY)) continue;
    if (distToEdge(flat(x, z), POLY) < 8) continue;
    if (!isFree(x, z, circles, 1.0)) continue;
    spots.push({ x: +x.toFixed(1), z: +z.toFixed(1), a: +a.toFixed(2), r });
  }
}

// keep only spots that are not next to each other, so they read as separate plots
const picked = [];
for (const s of spots) {
  if (picked.every((p) => Math.hypot(p.x - s.x, p.z - s.z) > 9)) picked.push(s);
}

console.log("free spots:", picked.length);
for (const p of picked) console.log(p.x, p.z, "angle", p.a, "r", p.r);

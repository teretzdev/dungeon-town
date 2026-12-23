import { POLY, distToEdge, insidePoly } from "../src/mapWall.js";
import { SECTIONS, sectionCorners, RING } from "../src/plan.js";
import * as THREE from "three";

const check = (name, x, z, r) => {
  let min = Infinity;
  let out = 0;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    for (const rr of [0, r * 0.5, r]) {
      const p = new THREE.Vector2(x + Math.cos(a) * rr, z + Math.sin(a) * rr);
      if (!insidePoly(p, POLY)) out++;
      min = Math.min(min, distToEdge(p, POLY));
    }
  }
  let clash = "";
  for (const s of SECTIONS) {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r };
      const dx = p.x - s.x;
      const dz = p.z - s.z;
      const yaw = Math.atan2(-(RING.z - s.z), RING.x - s.x);
      const u = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      const v = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      if (Math.abs(u) < s.w / 2 + 1.5 && Math.abs(v) < s.d / 2 + 1.5) clash = `clash ${s.id}`;
    }
  }
  const ringDist = Math.hypot(x - RING.x, z - RING.z);
  console.log(`${name.padEnd(10)} ${x},${z} r${r}  clear ${min.toFixed(1)}  out ${out}  ring ${ringDist.toFixed(1)} ${clash}`);
};

check("bigtop", 33, 26, 8);
check("bigtop", 34, 24, 8);
check("bigtop", 30, 26, 8);
check("sideshow", 21, 33, 4.5);
check("sideshow", 23, 30, 4.5);
check("mirror in", 26, 30, 3);
check("mirror in", 24, 33, 3);
check("bridge A", -2, -40, 2);
check("bridge B", 15, -38, 2);
for (const s of SECTIONS) console.log(s.id, s.x, s.z, s.w, s.d);

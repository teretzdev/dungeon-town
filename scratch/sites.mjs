import * as THREE from "three";
import { POLY, distToEdge, insidePoly } from "../src/mapWall.js";
import { reservedCircles, isFree } from "../src/plan.js";

const circles = reservedCircles();
const flat = (x, z) => new THREE.Vector2(x, z);

const sites = [
  ["tent big top east", 20, 21.8, 8.5],
  ["tent small south", 12.7, 27.6, 7.5],
  ["tent tunnel side", 33.8, 9.5, 8],
  ["klown mouth", -17.4, -21.4, 6],
  ["fake wall row", -17, -30.4, 6],
  ["sign midway east", 26, 3, 2],
  ["sign midway west", -13, -24, 2],
  ["sign gate road", 15, -50, 2],
];

for (const [name, x, z, margin] of sites) {
  const edge = distToEdge(flat(x, z), POLY);
  const inside = insidePoly(flat(x, z), POLY);
  const ok = isFree(x, z, circles, margin);
  // nearest reserved circle, to show what it is close to
  let near = null;
  for (const c of circles) {
    const d = Math.hypot(x - c.x, z - c.z) - c.r;
    if (!near || d < near.d) near = { d: +d.toFixed(1), x: c.x, z: c.z, r: c.r };
  }
  console.log(
    `${name.padEnd(20)} inside=${inside} wall=${edge.toFixed(1)}m free@${margin}=${ok} nearestBlocker=${near.d}m at ${near.x},${near.z} r${near.r}`,
  );
}

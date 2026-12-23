import * as THREE from "three";
import { POLY, GATES, distToEdge, insidePoly } from "../src/mapWall.js";
import { reservedCircles, isFree, plotGap, BIG_RIDES, CARNIVAL, COOL, SHOWGROUND } from "../src/plan.js";
import { rideLayout } from "../src/rides.js";
import { wreckLayout } from "../src/wrecks.js";

const bigs = BIG_RIDES.map((r) => ({ x: r.x, z: r.z, r: r.r }));
const cool = [{ x: COOL.wall.x, z: COOL.wall.z, r: COOL.wall.r }, ...COOL.doodles.map((d) => ({ x: d.x, z: d.z, r: d.r }))];
const taken = bigs.concat(cool);
const rides = rideLayout(20261, taken);
const wrecks = wreckLayout(31337, rides.concat(taken));
const fixed = [
  { x: CARNIVAL.tents[0].x, z: CARNIVAL.tents[0].z, r: 10.6 },
  { x: CARNIVAL.tents[1].x, z: CARNIVAL.tents[1].z, r: 9.6 },
  { x: CARNIVAL.tents[2].x, z: CARNIVAL.tents[2].z, r: 9.0 },
  { x: CARNIVAL.mouth.x, z: CARNIVAL.mouth.z, r: 5 },
  { x: SHOWGROUND.sideshow.x, z: SHOWGROUND.sideshow.z, r: 6.6 },
  ...CARNIVAL.walls.map((w) => ({ x: w.x, z: w.z, r: 5.5 })),
];
const blockers = reservedCircles()
  .concat(fixed)
  .concat(rides.map((r) => ({ x: r.x, z: r.z, r: (r.r || 1.4) + 1.0 })))
  .concat(wrecks.map((r) => ({ x: r.x, z: r.z, r: (r.r || 1.6) + 1.0 })));

const check = (label, x, z, margin = 0, opts = {}) => {
  const p = new THREE.Vector2(x, z);
  const hit = blockers.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + margin);
  const problems = [];
  const d = distToEdge(p, POLY);
  if (opts.outside) {
    if (insidePoly(p, POLY)) problems.push("inside wall");
    if (d < opts.outside) problems.push(`wall edge ${d.toFixed(1)}`);
  } else {
    if (!insidePoly(p, POLY)) problems.push("outside wall");
    if (d < 4) problems.push(`wall edge ${d.toFixed(1)}`);
    if (plotGap(x, z) < 2) problems.push(`plot gap ${plotGap(x, z).toFixed(1)}`);
    if (hit && !opts.ignoreBlockers) problems.push(`blocker at (${hit.x},${hit.z}) r=${hit.r.toFixed(1)}`);
  }
  console.log(label, x, z, problems.length ? "FAIL: " + problems.join("; ") : "ok", `edge=${d.toFixed(1)}`);
  return !problems.length;
};

const W = { x: -18.5, z: 43, w: 10, d: 11 };
console.log("WARD", W);
for (const [x, z] of [[W.x - W.w / 2, W.z - W.d / 2], [W.x + W.w / 2, W.z - W.d / 2], [W.x + W.w / 2, W.z + W.d / 2], [W.x - W.w / 2, W.z + W.d / 2], [W.x, W.z - W.d / 2], [W.x + W.w / 2, W.z], [W.x, W.z + W.d / 2], [W.x - W.w / 2, W.z], [W.x, W.z]]) check("ward", x, z, 0.5, { ignoreBlockers: true });
for (const [x, z] of [[W.x - W.w / 2, W.z - W.d / 2], [W.x + W.w / 2, W.z - W.d / 2], [W.x + W.w / 2, W.z + W.d / 2], [W.x - W.w / 2, W.z + W.d / 2]]) {
  const hit = blockers.find((c) => Math.hypot(x - c.x, z - c.z) < c.r);
  if (hit) console.log("  corner blocker note", x, z, "near", hit.x, hit.z, "r", hit.r.toFixed(1), "dist", Math.hypot(x - hit.x, z - hit.z).toFixed(1));
}

console.log("pits");
for (const [x, z, r] of [[-25.0, 43.0, 1.4], [-9.6, 40.5, 1.7], [-13.0, 52.0, 1.8], [-21.5, 51.0, 1.7], [-14.6, 33.8, 1.7], [0.5, 46.0, 2.0]]) check("pit", x, z, r + 0.4);

console.log("coasters centres");
for (const [x, z] of [[79, 22], [-66, 80]]) check("coaster", x, z, 0, { outside: 20 });

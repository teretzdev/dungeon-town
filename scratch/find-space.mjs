import * as THREE from "three";
import { POLY, GATES, distToEdge, insidePoly, WALL_BASE } from "../src/mapWall.js";
import {
  RING, SECTIONS, AVENUE, SUMP_ALLEY, SHOWGROUND, CARNIVAL, BIG_RIDES, COOL,
  reservedCircles, isFree, openGround, plotGap, ringPoint, sectionPoint, section
} from "../src/plan.js";
import { rideLayout } from "../src/rides.js";
import { wreckLayout } from "../src/wrecks.js";

const bigs = BIG_RIDES.map((r) => ({ x: r.x, z: r.z, r: r.r }));
const cool = [{ x: COOL.wall.x, z: COOL.wall.z, r: COOL.wall.r }, ...COOL.doodles.map((d) => ({ x: d.x, z: d.z, r: d.r }))];
const taken = bigs.concat(cool);
const rides = rideLayout(20261, taken);
const wrecks = wreckLayout(31337, rides.concat(taken));
console.log("rides", rides.length, rides.slice(0, 3));
console.log("wrecks", wrecks.length, wrecks.slice(0, 3));

// candidate interior spots for the ward: scan grid inside the yard
const blockers = reservedCircles()
  .concat(rides.map((r) => ({ x: r.x, z: r.z, r: (r.r || 1.4) + 1.5 })))
  .concat(wrecks.map((r) => ({ x: r.x, z: r.z, r: (r.r || 1.6) + 1.5 })))
  .concat([
    { x: CARNIVAL.tents[0].x, z: CARNIVAL.tents[0].z, r: 10 },
    { x: CARNIVAL.tents[1].x, z: CARNIVAL.tents[1].z, r: 9 },
    { x: CARNIVAL.tents[2].x, z: CARNIVAL.tents[2].z, r: 8 },
    { x: CARNIVAL.mouth.x, z: CARNIVAL.mouth.z, r: 5 },
    { x: SHOWGROUND.sideshow.x, z: SHOWGROUND.sideshow.z, r: 6 },
    { x: BIG_RIDES[0].x, z: BIG_RIDES[0].z, r: 9 },
    { x: BIG_RIDES[1].x, z: BIG_RIDES[1].z, r: 8 },
    { x: BIG_RIDES[2].x, z: BIG_RIDES[2].z, r: 8 },
    ...CARNIVAL.walls.map((w) => ({ x: w.x, z: w.z, r: 5 })),
    ...CARNIVAL.signs.map((w) => ({ x: w.x, z: w.z, r: 3 })),
  ]);

const free = [];
for (let x = -50; x <= 50; x += 2) {
  for (let z = -64; z <= 64; z += 2) {
    const p = new THREE.Vector2(x, z);
    if (!insidePoly(p, POLY)) continue;
    if (distToEdge(p, POLY) < 6) continue;
    if (!isFree(x, z, blockers, 0)) continue;
    free.push({ x, z, room: distToEdge(p, POLY) });
  }
}
// cluster free points: list clusters of points with >= 9m spacing groups
const used = new Set();
const clusters = [];
for (const f of free) {
  if (used.has(f.x + "," + f.z)) continue;
  const group = [f];
  used.add(f.x + "," + f.z);
  for (const g of free) {
    if (used.has(g.x + "," + g.z)) continue;
    if (Math.hypot(g.x - f.x, g.z - f.z) <= 12) { group.push(g); used.add(g.x + "," + g.z); }
  }
  clusters.push(group);
}
clusters.sort((a, b) => b.length - a.length);
for (const c of clusters.slice(0, 12)) {
  const cx = c.reduce((s, p) => s + p.x, 0) / c.length;
  const cz = c.reduce((s, p) => s + p.z, 0) / c.length;
  console.log("free cluster", c.length, "centre", cx.toFixed(1), cz.toFixed(1), "bounds x", Math.min(...c.map((p) => p.x)), Math.max(...c.map((p) => p.x)), "z", Math.min(...c.map((p) => p.z)), Math.max(...c.map((p) => p.z)));
}

// outside the wall: coaster candidates clear of moat and bridge approaches
const out = [];
for (let x = -90; x <= 90; x += 2) {
  for (let z = -100; z <= 100; z += 2) {
    const p = new THREE.Vector2(x, z);
    if (insidePoly(p, POLY)) continue;
    const d = distToEdge(p, POLY);
    if (d < 22 || d > 46) continue;
    if (GATES.some((g) => Math.hypot(g.at.x - x, g.at.y - z) < 34)) continue;
    out.push({ x, z, d });
  }
}
const uo = new Set();
const ocl = [];
for (const f of out) {
  if (uo.has(f.x + "," + f.z)) continue;
  const group = [f];
  uo.add(f.x + "," + f.z);
  for (const g of out) {
    if (uo.has(g.x + "," + g.z)) continue;
    if (Math.hypot(g.x - f.x, g.z - f.z) <= 10) { group.push(g); uo.add(g.x + "," + g.z); }
  }
  ocl.push(group);
}
ocl.sort((a, b) => b.length - a.length);
for (const c of ocl.slice(0, 10)) {
  const cx = c.reduce((s, p) => s + p.x, 0) / c.length;
  const cz = c.reduce((s, p) => s + p.z, 0) / c.length;
  console.log("outside cluster", c.length, "centre", cx.toFixed(1), cz.toFixed(1), "bounds x", Math.min(...c.map((p) => p.x)), Math.max(...c.map((p) => p.x)), "z", Math.min(...c.map((p) => p.z)), Math.max(...c.map((p) => p.z)), "d", Math.min(...c.map((p) => p.d)).toFixed(1), Math.max(...c.map((p) => p.d)).toFixed(1));
}

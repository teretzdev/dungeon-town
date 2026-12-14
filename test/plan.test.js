import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
  POLY,
  distToEdge,
  insidePoly,
  closestOnPath,
} from "../src/mapWall.js";
import { rideLayout } from "../src/rides.js";
import { wreckLayout } from "../src/wrecks.js";
import {
  RING,
  SECTIONS,
  AVENUE,
  SUMP_ALLEY,
  MAIN_GATE,
  sectionCorners,
  sectionPoint,
  sectionClearance,
  portalOf,
  reservedCircles,
  isFree,
  openGround,
  CARNIVAL,
  BIG_RIDES,
  COOL,
  HELTER_ROUTE,
} from "../src/plan.js";

/** The yard helpers take 2D points, where z is y. */
const flat = (p) => new THREE.Vector2(p.x, p.z);

/** Separating-axis test for two oriented rectangles given as corner lists. */
function overlaps(a, b) {
  for (const corners of [a, b]) {
    for (let i = 0; i < 4; i++) {
      const p = corners[i];
      const q = corners[(i + 1) % 4];
      const axis = { x: -(q.z - p.z), z: q.x - p.x };
      const len = Math.hypot(axis.x, axis.z);
      axis.x /= len;
      axis.z /= len;
      const project = (set) => {
        let lo = Infinity;
        let hi = -Infinity;
        for (const c of set) {
          const v = c.x * axis.x + c.z * axis.z;
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
        return [lo, hi];
      };
      const [a0, a1] = project(a);
      const [b0, b1] = project(b);
      if (a1 < b0 + 0.01 || b1 < a0 + 0.01) return false;
    }
  }
  return true;
}

test("the bowl stands on the roomiest ground in the yard", () => {
  assert.ok(distToEdge(flat({ x: RING.x, z: RING.z }), POLY) > RING.rOuter + 10);
  assert.ok(RING.rPit < RING.rTier && RING.rTier < RING.rMid && RING.rMid < RING.rOuter);
});

test("every territory stands inside the wall with room to spare", () => {
  assert.equal(SECTIONS.length, 6);
  assert.equal(new Set(SECTIONS.map((s) => s.id)).size, SECTIONS.length);
  for (const s of SECTIONS) {
    for (const c of sectionCorners(s)) {
      assert.equal(insidePoly(flat(c), POLY), true, `${s.name} reaches past the wall`);
    }
    const clear = sectionClearance(s);
    assert.ok(clear > 4, `${s.name} has only ${clear.toFixed(1)} m to the wall`);
    assert.ok(s.w > 6 && s.d > 6, `${s.name} is too small to hold a stall`);
  }
});

test("no territory sits on the bowl or on another territory", () => {
  for (let i = 0; i < SECTIONS.length; i++) {
    const s = SECTIONS[i];
    let nearest = Infinity;
    for (let u = -0.5; u <= 0.5; u += 0.25) {
      for (let v = -0.5; v <= 0.5; v += 0.25) {
        const p = sectionPoint(s, u * s.w, v * s.d);
        nearest = Math.min(nearest, Math.hypot(p.x - RING.x, p.z - RING.z));
      }
    }
    assert.ok(
      nearest > RING.rMid + 1.5,
      `${s.name} closes to ${nearest.toFixed(1)} m of the bowl`,
    );
    for (let k = i + 1; k < SECTIONS.length; k++) {
      assert.equal(
        overlaps(sectionCorners(s), sectionCorners(SECTIONS[k])),
        false,
        `${s.name} overlaps ${SECTIONS[k].name}`,
      );
    }
  }
});

test("every territory has a door: on the midway, or on its own alley", () => {
  for (const s of SECTIONS) {
    if (s.link === "alley") continue;
    const portal = portalOf(s);
    assert.ok(portal.gap > 0 && portal.gap < 9, `${s.name}'s door is ${portal.gap.toFixed(1)} m from the midway`);
    assert.ok(Math.hypot(portal.at.x - RING.x, portal.at.z - RING.z) > RING.rMid - 0.01);
  }
});

test("the gate road runs from the north gate to the ring", () => {
  const gap = closestOnPath(POLY, MAIN_GATE.at).dist;
  assert.ok(gap < 1, "the main gate moved off the wall");
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const x = AVENUE.from.x + (AVENUE.to.x - AVENUE.from.x) * t;
    const z = AVENUE.from.z + (AVENUE.to.z - AVENUE.from.z) * t;
    if (t > 0.08 && t < 0.94) assert.equal(insidePoly(flat({ x, z }), POLY), true, "the gate road leaves the yard");
  }
  assert.ok(Math.hypot(AVENUE.to.x - RING.x, AVENUE.to.z - RING.z) > RING.rMid);
});

test("the crooked alley to the sump stays on the pad", () => {
  for (let i = 0; i < SUMP_ALLEY.length - 1; i++) {
    const a = SUMP_ALLEY[i];
    const b = SUMP_ALLEY[i + 1];
    for (let t = 0; t <= 1.0001; t += 0.2) {
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      assert.equal(insidePoly(flat({ x, z }), POLY), true, `the alley leaves the yard near ${x.toFixed(1)},${z.toFixed(1)}`);
      assert.ok(distToEdge(flat({ x, z }), POLY) > 2.2, "the alley runs too close to the wall");
    }
  }
});

test("the carnival stands clear of the bowl, the plots and the walls", () => {
  const circles = reservedCircles();
  for (const t of CARNIVAL.tents) {
    assert.equal(insidePoly(flat(t), POLY), true, `${t.id} is outside the wall`);
    assert.ok(distToEdge(flat(t), POLY) > t.r + 3, `${t.id} has only ${distToEdge(flat(t), POLY).toFixed(1)} m to the wall`);
    assert.ok(isFree(t.x, t.z, circles, t.r), `${t.id} stands on something else`);
    assert.ok(
      Math.hypot(t.x - RING.x, t.z - RING.z) > RING.rOuter + t.r,
      `${t.id} reaches the bowl`,
    );
    for (const o of CARNIVAL.tents) {
      if (o.id === t.id) continue;
      assert.ok(
        Math.hypot(t.x - o.x, t.z - o.z) > t.r + o.r + 1,
        `${t.id} closes on ${o.id}`,
      );
    }
  }
  // the fake fronts, the klown mouth and the signs are thin, so they only need
  // room off the wall and off the bowl
  for (const item of [...CARNIVAL.walls, CARNIVAL.mouth, ...CARNIVAL.signs]) {
    assert.equal(insidePoly(flat(item), POLY), true, `${item.id} is outside the wall`);
    assert.ok(distToEdge(flat(item), POLY) > 6, `${item.id} is too close to the wall`);
    assert.ok(
      Math.hypot(item.x - RING.x, item.z - RING.z) > RING.rOuter + 2,
      `${item.id} stands on the bowl`,
    );
  }
});

test("the helter-skelter line runs round the walkway, downhill", () => {
  const r = HELTER_ROUTE;
  // the board keeps to the ring walkway, clear of the tiers and the plots
  assert.ok(r.radius > RING.rConcourse && r.radius < RING.rOuter, "the line leaves the walkway");
  assert.ok(r.top > r.bottom, "the line does not run downhill");
  assert.ok(r.top < 10.4, "the line starts above the tower");
  for (const s of r.stops) {
    assert.ok(s.at > 0 && s.at < 1, `${s.id} is not on the lap`);
  }
  for (let i = 1; i < r.stops.length; i++) {
    assert.ok(r.stops[i].at > r.stops[i - 1].at, "the stops are out of order");
  }
});

test("the cartoon corner stands on free ground", () => {
  const w = COOL.wall;
  assert.equal(openGround(w.x, w.z, w.r), true, "the painted city front has no room");
  for (const d of COOL.doodles) {
    assert.equal(openGround(d.x, d.z, d.r), true, `${d.id} has no room where it stands`);
    assert.ok(
      Math.hypot(d.x - w.x, d.z - w.z) > d.r + w.r,
      `${d.id} crowds the city front`,
    );
    for (const o of BIG_RIDES) {
      assert.ok(Math.hypot(d.x - o.x, d.z - o.z) > d.r + o.r, `${d.id} crowds the ${o.id}`);
    }
  }
});

test("the three big rides stand on free ground, clear of each other", () => {
  for (const r of BIG_RIDES) {
    assert.equal(openGround(r.x, r.z, r.r), true, `${r.id} has no room where it stands`);
    for (const o of BIG_RIDES) {
      if (o.id === r.id) continue;
      assert.ok(
        Math.hypot(r.x - o.x, r.z - o.z) > r.r + o.r + 2,
        `${r.id} closes on ${o.id}`,
      );
    }
    // close enough to the bowl that the crowd on the walkway can see it
    assert.ok(
      Math.hypot(r.x - RING.x, r.z - RING.z) < RING.rMid + 22,
      `${r.id} stands too far out to be seen from the walkway`,
    );
  }
});

test("the carnival rides stand clear of everything", () => {
  const items = rideLayout();
  assert.ok(items.length > 45, "the rides layout is too thin");
  for (const it of items) {
    if (it.kind === "arch") continue; // an arch spans a road on purpose
    assert.equal(openGround(it.x, it.z, it.r - 0.2), true, `${it.kind} at ${it.x},${it.z} stands on something`);
  }
});

test("the wreck belt stands clear of the grounds and the rides", () => {
  const rides = rideLayout();
  const belt = wreckLayout(31337, rides);
  const circles = reservedCircles();
  assert.ok(belt.length > 60, "the wreck belt is too thin");
  for (const it of belt) {
    assert.equal(openGround(it.x, it.z, it.r - 0.2), true, `a ${it.kind} at ${it.x},${it.z} stands on something`);
    for (const other of rides) {
      assert.ok(
        Math.hypot(it.x - other.x, it.z - other.z) > it.r + other.r - 0.5,
        `a ${it.kind} at ${it.x},${it.z} sits on a ${other.kind}`,
      );
    }
  }
});

test("the reserved ground is inside the wall or on its line", () => {
  for (const c of reservedCircles()) {
    const inside = insidePoly(flat(c), POLY);
    assert.ok(inside || distToEdge(flat(c), POLY) < 4, `reserved ground at ${c.x},${c.z} is out in the field`);
  }
});

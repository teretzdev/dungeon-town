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
import { helterRideCourse, helterRidePose, rideProgress } from "../src/ride.js";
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
  GRAND_TOP,
  SHOWGROUND,
  PORTAL_SHUTS,
  BOWL_GATES,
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

test("the helter-skelter ride follows the chute from the top deck to the mat", () => {
  const course = helterRideCourse();
  const site = BIG_RIDES.find((r) => r.id === "helter");
  // it starts at the top of the tower, above the landing deck
  assert.ok(Math.hypot(course.start.x - site.x, course.start.z - site.z) < 3.6, "the ride does not start on the tower");
  assert.ok(course.start.y > course.baseY + 10, "the ride does not start up the tower");
  // it ends stood on the mat on the walkway, lower than the start by the drop
  const r = HELTER_ROUTE;
  assert.ok(Math.abs(Math.hypot(course.stand.x - RING.x, course.stand.z - RING.z) - (r.radius + 1)) < 0.01, "the ride does not end on the mat");
  assert.ok(Math.abs(course.stand.y - (course.baseY + 1.7)) < 1e-6, "the ride does not end at eye height");
  assert.ok(course.start.y - course.stand.y > 7, "the ride does not drop down the slide");
  // the middle of the ride stays on the lap, over the walkway board
  const pose = helterRidePose(course, 0.5);
  const rho = Math.hypot(pose.pos.x - RING.x, pose.pos.z - RING.z);
  assert.ok(Math.abs(rho - r.radius) < 0.8, "the ride leaves the lap");
  assert.ok(pose.pos.y > course.baseY + 3, "the ride drops below the board");
  // the whole course keeps off the ground, and the pose closes on the mat facing the walkway
  for (let i = 0; i <= 40; i++) {
    const q = helterRidePose(course, i / 40);
    assert.ok(q.pos.y > course.baseY + 1.5, "the camera goes underground on the ride");
  }
  const end = helterRidePose(course, 1);
  assert.ok(end.pos.distanceTo(course.stand) < 1e-4, "the ride does not stop on the mat");
  assert.ok(end.look.distanceTo(course.endLook) < 1e-4, "the ride does not settle facing the walkway");
  // the ride moves along the course over time and has a sane length in seconds
  assert.equal(rideProgress(0), 0);
  assert.equal(rideProgress(1), 1);
  const early = helterRidePose(course, 0.25).pos;
  const late = helterRidePose(course, 0.75).pos;
  assert.ok(early.distanceTo(late) > 20, "the ride barely moves");
  assert.ok(course.duration > 15 && course.duration < 45, `the ride takes ${course.duration} s`);
});

test("the walkway is shut between the stops, so the slide is the only way on", () => {
  const r = HELTER_ROUTE;
  // one shut for each stretch of walkway between two stops
  assert.equal(r.barriers.length, r.stops.length, "a stretch of walkway is left open");
  // the shut covers the walkway from its inside edge to its outside edge
  assert.ok(r.barrierSpan.inner <= RING.rConcourse, "the shut leaves a way past on the inside");
  assert.ok(r.barrierSpan.outer >= RING.rOuter, "the shut leaves a way past on the outside");
  const stops = r.stops.map((s) => s.at).sort((a, b) => a - b);
  const shuts = r.barriers.map((b) => b.at).sort((a, b) => a - b);
  const lap = 2 * Math.PI * r.radius;
  for (let i = 0; i < stops.length; i++) {
    const lo = stops[i];
    const hi = i + 1 < stops.length ? stops[i + 1] : stops[0] + 1;
    const inGap = shuts.filter((t) => (t > lo && t < hi) || (t + 1 > lo && t + 1 < hi));
    assert.equal(inGap.length, 1, `the stretch from ${lo} to ${hi} is not shut once`);
    // standing room either side of the shut, so the crowd can still reach the stop
    for (const t of inGap) {
      for (const st of stops) {
        const d = Math.min(Math.abs(t - st), Math.abs(t + 1 - st));
        assert.ok(d * lap > 6, `a shut stands on top of the stop at ${st}`);
      }
    }
  }
  // no shut stands in a gate opening on the bowl: the north gate and the six
  // plot portals all stay clear
  assert.equal(BOWL_GATES.length, SECTIONS.length + 1);
  for (const b of r.barriers) {
    const a = r.from + b.at * r.laps * 2 * Math.PI;
    for (const g of BOWL_GATES) {
      const d = Math.abs(Math.atan2(Math.sin(a - g.angle), Math.cos(a - g.angle)));
      assert.ok(
        d * r.radius >= r.gateClear,
        `${b.id} shuts the gate to ${g.id}, only ${(d * r.radius).toFixed(1)} m away`,
      );
    }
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

test("every plot door on the ring side is shut", () => {
  assert.equal(PORTAL_SHUTS.length, SECTIONS.length, "a plot door is left open");
  for (const s of SECTIONS) {
    const sh = PORTAL_SHUTS.find((p) => p.id === s.id);
    assert.ok(sh, `${s.id} has no shut on its door`);
    const p = portalOf(s);
    // the shut stands at the plot front, where the crooked door run ends
    assert.ok(Math.hypot(sh.x - p.door.x, sh.z - p.door.z) < 0.5, `${s.id} shut is off its door`);
    // it is wider than the door run (posts at 1.35 m each side), so it closes it
    assert.ok(sh.len >= 2.9, `${s.id} shut leaves a gap at the door`);
    // it faces along the door run, so its length runs across the doorway
    const run = { x: p.door.x - p.at.x, z: p.door.z - p.at.z };
    const rl = Math.hypot(run.x, run.z);
    const face = { x: Math.sin(sh.ry), z: Math.cos(sh.ry) };
    assert.ok((face.x * run.x + face.z * run.z) / rl > 0.99, `${s.id} shut is turned off the doorway`);
    // and it stands outside the ring walkway, clear of the slide and its stops
    const rd = Math.hypot(sh.x - RING.x, sh.z - RING.z);
    assert.ok(rd > RING.rMid + 1.5, `${s.id} shut stands on the ring walkway`);
  }
});

test("the Grand Top roofs the bowl and is the biggest tent in the yard", () => {
  // it stands over the middle of the bowl
  assert.equal(GRAND_TOP.x, RING.x);
  assert.equal(GRAND_TOP.z, RING.z);
  // wider and higher than every other tent, by a long way
  for (const t of CARNIVAL.tents) {
    assert.ok(GRAND_TOP.r > t.r * 2, `${t.id} is close in width to the Grand Top`);
    assert.ok(GRAND_TOP.peak > t.peak * 2, `${t.id} is close in height to the Grand Top`);
  }
  assert.ok(GRAND_TOP.r > SHOWGROUND.bigTop.r * 2, "the showground top is close in width");
  assert.ok(GRAND_TOP.r > SHOWGROUND.sideshow.r * 4, "the sideshow is close in width");
  // the roof reaches past the outer edge of the walkway
  assert.ok(GRAND_TOP.r > RING.rOuter + 0.3, "the roof stops short of the walkway");
  // the eave clears the floodlight masts and the top of the helter chute
  assert.ok(GRAND_TOP.eave > HELTER_ROUTE.top + 8, "the eave hangs too low over the walkway");
  // the masts stand on the fence round the tiers, clear of the slide and its stops
  assert.ok(GRAND_TOP.mastR <= RING.rFence && GRAND_TOP.mastR > RING.rTier, "the masts miss the fence round the tiers");
  assert.ok(HELTER_ROUTE.radius - GRAND_TOP.mastR > 2.5, "a mast stands in the way of the slide");
  // the orb hangs over the middle of the bowl, well under the roof
  assert.ok(GRAND_TOP.orbY > 12 && GRAND_TOP.orbY < GRAND_TOP.peak - 8, "the orb does not hang under the roof");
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

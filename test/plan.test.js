import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
  POLY,
  distToEdge,
  insidePoly,
  closestOnPath,
} from "../src/mapWall.js";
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

test("the reserved ground is inside the wall or on its line", () => {
  for (const c of reservedCircles()) {
    const inside = insidePoly(flat(c), POLY);
    assert.ok(inside || distToEdge(flat(c), POLY) < 4, `reserved ground at ${c.x},${c.z} is out in the field`);
  }
});

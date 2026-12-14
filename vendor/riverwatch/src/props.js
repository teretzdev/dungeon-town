import * as THREE from "three";
import { seeded } from "./textures.js";
import { randomPaint, BALE_H, BALE_L } from "./carBale.js";
import { insidePoly, distToEdge } from "./mapWall.js";

const COURSE = BALE_H * 0.94;
const DRUM_COLOURS = ["#7d3a2a", "#3f5b46", "#4c5560", "#8a7a58", "#6a5040", "#2f3a3f"];

/**
 * The yard floor, the raised pad inside the rampart (a slab, so the wall stands
 * above the moat), and standing water on top of it.
 */
export function buildGround(scene, mats, poly, { size = 2400, baseY = 0 } = {}) {
  const rnd = seeded(5);

  // vertex-coloured so the plane has metre-scale variation without any
  // texture repeat showing where one tile meets the next
  const groundGeo = new THREE.PlaneGeometry(size, size, 48, 48);
  const gpos = groundGeo.attributes.position;
  const colours = [];
  const dark = new THREE.Color(0x6d6252);
  const light = new THREE.Color(0x8f8269);
  const shade = new THREE.Color();
  for (let i = 0; i < gpos.count; i++) {
    const x = gpos.getX(i);
    const y = gpos.getY(i);
    const n =
      0.5 +
      0.28 * Math.sin(x * 0.011 + Math.sin(y * 0.007) * 2.1) * Math.cos(y * 0.009 - x * 0.004) +
      0.14 * Math.sin(x * 0.041 + y * 0.037);
    shade.copy(dark).lerp(light, Math.min(1, Math.max(0, n)));
    colours.push(shade.r, shade.g, shade.b);
  }
  groundGeo.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));

  const ground = new THREE.Mesh(groundGeo, mats.ground);
  ground.name = "yard ground";
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const shape = new THREE.Shape(poly.map((p) => new THREE.Vector2(p.x, -p.y)));
  const slab = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: baseY, bevelEnabled: false, curveSegments: 1 }),
    mats.yard,
  );
  slab.name = "yard pad";
  slab.rotation.x = -Math.PI / 2;
  slab.castShadow = true;
  slab.receiveShadow = true;
  scene.add(slab);

  for (let i = 0; i < 8; i++) {
    const p = pickInside(poly, rnd, 6);
    if (!p) continue;
    const r = 1.2 + rnd() * 2.4;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(r, 22), mats.water);
    pool.rotation.x = -Math.PI / 2;
    pool.rotation.z = rnd() * Math.PI;
    pool.position.set(p.x, baseY + 0.045, p.y);
    scene.add(pool);
  }
}

export function pickInside(poly, rnd, clearance = 0) {
  for (let tries = 0; tries < 40; tries++) {
    const [[minX, minZ], [maxX, maxZ]] = bounds(poly);
    const p = new THREE.Vector2(minX + rnd() * (maxX - minX), minZ + rnd() * (maxZ - minZ));
    if (insidePoly(p, poly) && distToEdge(p, poly) > clearance) return p;
  }
  return null;
}

export function bounds(poly) {
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  for (const p of poly) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.y);
    maxZ = Math.max(maxZ, p.y);
  }
  return [
    [minX, minZ],
    [maxX, maxZ],
  ];
}

/** Inventory inside the walls: baled rows, tyre stacks, drums, scrap heaps. */
export function buildInterior(scene, field, poly, gates, mats, { baseY = 0 } = {}) {
  const rnd = seeded(97);

  // keep stock clear of the wall, the gate approaches and each other
  const [[minX, minZ], [maxX, maxZ]] = bounds(poly);
  const spots = [];
  for (let x = minX + 8; x < maxX - 8; x += 7.5) {
    for (let z = minZ + 8; z < maxZ - 8; z += 7.5) {
      const p = new THREE.Vector2(x + (rnd() - 0.5) * 3, z + (rnd() - 0.5) * 3);
      if (!insidePoly(p, poly)) continue;
      if (distToEdge(p, poly) < 9.5) continue;
      if (gates.some((g) => p.distanceTo(g.at) < 13)) continue;
      if (spots.some((q) => q.distanceTo(p) < 11.5)) continue;
      spots.push(p);
    }
  }

  const rows = Math.min(spots.length, 18);
  for (let i = 0; i < rows; i++) {
    const p = spots[i];
    const yaw = rnd() * Math.PI;
    const ca = Math.cos(yaw);
    const sa = Math.sin(yaw);
    const cols = 4;
    const depth = 2;
    const courses = 3;
    for (let c = 0; c < courses; c++) {
      for (let r = 0; r < depth; r++) {
        for (let k = 0; k < cols; k++) {
          if (c === courses - 1 && rnd() < 0.18) continue;
          const along = (k - (cols - 1) / 2) * (BALE_L + 0.12);
          const across = (r - (depth - 1) / 2) * 1.78;
          field.add({
            x: p.x + ca * along - sa * across,
            y: baseY + c * COURSE + 0.03,
            z: p.y + sa * along + ca * across,
            yaw: yaw + (rnd() - 0.5) * 0.07,
            lean: (rnd() - 0.5) * 0.03,
            roll: (rnd() - 0.5) * 0.05,
            scale: 0.95 + rnd() * 0.06,
            color: randomPaint(),
          });
        }
      }
    }
  }

  // loose bales dropped across the yard
  for (let i = 0; i < 22; i++) {
    const p = pickInside(poly, rnd, 5);
    if (!p) continue;
    field.add({
      x: p.x,
      y: baseY + 0.03,
      z: p.y,
      yaw: rnd() * Math.PI,
      roll: (rnd() - 0.5) * 0.14,
      scale: 0.93 + rnd() * 0.07,
      color: randomPaint(),
    });
  }

  // tyre stacks
  const tireGeo = new THREE.TorusGeometry(0.44, 0.15, 7, 18);
  tireGeo.rotateX(Math.PI / 2);
  const tireMatrices = [];
  for (let i = 0; i < 26; i++) {
    const p = pickInside(poly, rnd, 6);
    if (!p) continue;
    const count = 3 + Math.floor(rnd() * 4);
    for (let k = 0; k < count; k++) {
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(
          p.x + (rnd() - 0.5) * 0.14,
          baseY + 0.16 + k * 0.29,
          p.y + (rnd() - 0.5) * 0.14,
        ),
        new THREE.Quaternion().setFromEuler(
          new THREE.Euler((rnd() - 0.5) * 0.2, rnd() * Math.PI, (rnd() - 0.5) * 0.2),
        ),
        new THREE.Vector3(1, 1, 1),
      );
      tireMatrices.push(m);
    }
  }
  const tires = new THREE.InstancedMesh(tireGeo, mats.tire, tireMatrices.length);
  tireMatrices.forEach((m, i) => tires.setMatrixAt(i, m));
  tires.instanceMatrix.needsUpdate = true;
  tires.castShadow = true;
  tires.receiveShadow = true;
  scene.add(tires);

  // oil drums, some on their sides
  const drumGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.88, 14);
  const drumCount = 84;
  const drums = new THREE.InstancedMesh(drumGeo, mats.drum, drumCount);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  for (let i = 0; i < drumCount; i++) {
    const p = pickInside(poly, rnd, 4.5) || new THREE.Vector2(0, 0);
    const tipped = rnd() < 0.3;
    q.setFromEuler(
      new THREE.Euler(tipped ? Math.PI / 2 : 0, rnd() * Math.PI, tipped ? rnd() * Math.PI : 0),
    );
    m4.compose(
      new THREE.Vector3(p.x, baseY + (tipped ? 0.3 : 0.45), p.y),
      q,
      new THREE.Vector3(1, 1, 1),
    );
    drums.setMatrixAt(i, m4);
    drums.setColorAt(i, new THREE.Color(DRUM_COLOURS[i % DRUM_COLOURS.length]));
  }
  drums.instanceMatrix.needsUpdate = true;
  if (drums.instanceColor) drums.instanceColor.needsUpdate = true;
  drums.castShadow = true;
  drums.receiveShadow = true;
  scene.add(drums);

  // crushed scrap heaps
  for (let i = 0; i < 11; i++) {
    const p = pickInside(poly, rnd, 8);
    if (!p) continue;
    const size = 1.5 + rnd() * 2.1;
    const geo = new THREE.IcosahedronGeometry(size, 2);
    const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k);
      const y = pos.getY(k);
      const z = pos.getZ(k);
      const s = 1 + 0.28 * Math.sin(x * 1.9 + z * 1.3) * Math.cos(z * 2.2 - y * 1.7);
      pos.setXYZ(k, x * s, Math.max(y * s * 0.55, -size * 0.1), z * s);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    const heap = new THREE.Mesh(geo, mats.scrap);
    heap.position.set(p.x, baseY + size * 0.3, p.y);
    heap.rotation.y = rnd() * Math.PI;
    heap.castShadow = true;
    heap.receiveShadow = true;
    scene.add(heap);
  }
}

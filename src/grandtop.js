import * as THREE from "three";
import { box, strut, addMerged } from "./parts.js";
import { GRAND_TOP, RING, AVENUE } from "./plan.js";

const TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/**
 * The Grand Top: the one tent over the fighting bowl.
 *
 * A single great cone of vortex cloth, wider and higher than every other tent
 * in the yard, stood on eight masts on the fence round the tiers so it roofs the
 * bowl and the ring walkway. Under it a blacklit lining glows with spirals and
 * a ringed eye at the peak, so from the bowl the ceiling is a vortex. Rings of
 * neon, ribbons of rag and a mirrored orb hung on a cable fill the air under it.
 *
 * Only the masts and ribs take the sun and cast shadow. The cloth does not cast
 * shadow, so the bowl, the tiers and the walkway keep their light under the roof.
 */
export function buildGrandTop(root, mats, { baseY = 0 } = {}) {
  const G = GRAND_TOP;
  const grp = new THREE.Group();
  grp.position.set(G.x, baseY, G.z);
  grp.name = "the grand top";
  root.add(grp);

  let store = new Map();
  const put = (mat, geo) => {
    if (!store.has(mat)) store.set(mat, []);
    store.get(mat).push(geo);
  };
  // cloth and paint never cast shadow, so the arena stays lit under the roof
  const flush = (label, { cast = false } = {}) => {
    for (const [mat, geoms] of store) {
      const mesh = addMerged(grp, geoms, mat, `${label} ${mat.name || "part"}`);
      if (mesh) {
        mesh.castShadow = cast;
        mesh.receiveShadow = cast;
      }
    }
    store = new Map();
  };

  const roofH = G.peak - G.eave;
  /** Height of the roof cloth at a horizontal radius from the middle. */
  const roofY = (rho) => G.eave + (1 - rho / G.r) * roofH;

  /* ------------------------------------------------------------------ roof */

  // the roof: one cone of vortex cloth, then the blacklit lining under it
  {
    const roof = new THREE.ConeGeometry(G.r, roofH, 64, 1, true);
    roof.translate(0, G.eave + roofH / 2, 0);
    put(mats.grandRoof, roof);
    const lining = new THREE.ConeGeometry(G.r - 0.5, roofH - 0.3, 64, 1, true);
    lining.translate(0, G.eave - 0.25 + (roofH - 0.3) / 2, 0);
    put(mats.psyche, lining);
  }

  // the fringe: a hanging band of the cloth round the eave, and neon on its rims
  {
    const fringe = new THREE.CylinderGeometry(G.r, G.r + 0.3, 2.8, 64, 1, true);
    fringe.translate(0, G.eave - 1.4, 0);
    put(mats.grandRoof, fringe);
    for (const [rho, y, mat, tube] of [
      [G.r + 0.04, G.eave, mats.uvCyan, 0.18],
      [G.r + 0.32, G.eave - 2.8, mats.uvPink, 0.15],
    ]) {
      const ring = new THREE.TorusGeometry(rho, tube, 5, 72);
      ring.rotateX(Math.PI / 2);
      ring.translate(0, y, 0);
      put(mat, ring);
    }
  }

  // the name, over the north gate side of the rim
  {
    const nd = Math.atan2(AVENUE.from.z - RING.z, AVENUE.from.x - RING.x);
    put(mats.signGrand, box(9.4, 3.0, 0.2, Math.cos(nd) * (G.r + 0.35), G.eave - 1.35, Math.sin(nd) * (G.r + 0.35), Math.PI / 2 - nd));
    put(mats.uvLamp, box(9.0, 0.1, 0.08, Math.cos(nd) * (G.r + 0.5), G.eave - 2.95, Math.sin(nd) * (G.r + 0.5), Math.PI / 2 - nd));
  }
  flush("grand top cloth");

  /* ------------------------------------------------------- masts and ribs */

  const topY = roofY(G.mastR) + 0.2;
  for (let i = 0; i < G.masts; i++) {
    const a = (i / G.masts) * TAU + 0.4;
    const mx = Math.cos(a) * G.mastR;
    const mz = Math.sin(a) * G.mastR;
    // a stepped mast: a heavy foot, a slimmer shaft and a striped sleeve up top
    put(mats.steel, box(0.62, 3.2, 0.62, mx, 1.6, mz, -a));
    put(mats.steel, box(0.4, topY - 3.0, 0.4, mx, 3.0 + (topY - 3.0) / 2, mz, -a));
    const sleeve = new THREE.CylinderGeometry(0.32, 0.32, 3.4, 10);
    sleeve.translate(mx, topY - 2.2, mz);
    put(mats.candy, sleeve);
    // four braces off the foot, and a collar where the roof meets the mast
    for (let k = 0; k < 4; k++) {
      const b = a + Math.PI / 4 + (k / 4) * TAU;
      put(mats.steel, strut(V(mx + Math.cos(b) * 0.9, 0.15, mz + Math.sin(b) * 0.9), V(mx, 3.0, mz), 0.14, 0.14));
    }
    put(mats.steel, box(0.8, 0.3, 0.8, mx, topY - 0.2, mz, -a));
  }
  // sixteen ribs down the cloth from the peak to the eave
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + 0.14;
    const p0 = V(Math.cos(a) * (G.r - 0.15), roofY(G.r - 0.15) + 0.16, Math.sin(a) * (G.r - 0.15));
    const p1 = V(Math.cos(a) * 0.7, roofY(0.7) + 0.16, Math.sin(a) * 0.7);
    put(mats.steel, strut(p0, p1, 0.16, 0.12));
  }
  // the king pole over the peak, with a bone finial and two halos
  {
    put(mats.steel, strut(V(0, G.peak - 0.6, 0), V(0, G.peak + 5.2, 0), 0.36, 0.36));
    const finial = new THREE.SphereGeometry(1.1, 18, 12);
    finial.translate(0, G.peak + 5.4, 0);
    put(mats.uvBone, finial);
    for (const [rad, y, mat, tube] of [
      [2.0, G.peak + 5.4, mats.uvPink, 0.17],
      [3.0, G.peak + 6.0, mats.uvCyan, 0.12],
    ]) {
      const halo = new THREE.TorusGeometry(rad, tube, 6, 36);
      halo.rotateX(Math.PI / 2);
      halo.translate(0, y, 0);
      put(mat, halo);
    }
    // a spray of rays off the finial, so the peak reads as a burning star
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU;
      put(k % 2 ? mats.uvCyan : mats.uvPink, box(2.6, 0.26, 0.06, Math.cos(a) * 2.8, G.peak + 4.5, Math.sin(a) * 2.8, -a));
    }
  }
  flush("grand top frame", { cast: true });

  /* ---------------------------------------------------- all under the roof */

  // neon halos hung inside the cone, following the pitch of the lining
  for (const [rho, drop, mat, tube] of [
    [13.0, 1.8, mats.uvPink, 0.18],
    [9.0, 1.5, mats.uvCyan, 0.15],
    [5.0, 1.2, mats.uvLime, 0.13],
  ]) {
    const ring = new THREE.TorusGeometry(rho, tube, 6, 64);
    ring.rotateX(Math.PI / 2);
    ring.translate(0, roofY(rho) - drop, 0);
    put(mat, ring);
  }

  // spiralling ribbons hung off the halos, so the air is full of colour
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * TAU + 0.2;
    const low = k % 2 === 0;
    const rho = low ? 13.0 : 9.0;
    const yTop = roofY(rho) - (low ? 1.8 : 1.5) - 0.15;
    const drop = 5.4 + (k % 3) * 1.3;
    const segs = 12;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const a0 = a + t0 * 0.85;
      const a1 = a + t1 * 0.85;
      const p0 = V(Math.cos(a0) * rho, yTop - t0 * drop, Math.sin(a0) * rho);
      const p1 = V(Math.cos(a1) * rho, yTop - t1 * drop, Math.sin(a1) * rho);
      put((s + k) % 2 ? mats.uvPink : mats.uvCyan, strut(p0, p1, 0.46, 0.05));
    }
  }

  // the mirrored orb on its cable in the middle of the bowl, with neon hoops
  {
    put(mats.steel, strut(V(0, G.peak - 1.4, 0), V(0, G.orbY + 2.3, 0), 0.14, 0.14));
    const orb = new THREE.SphereGeometry(2.4, 26, 18);
    orb.translate(0, G.orbY, 0);
    put(mats.mirror, orb);
    put(mats.steel, box(0.5, 0.5, 0.5, 0, G.orbY + 2.5, 0));
    for (const [rad, tilt, mat, tube] of [
      [3.2, 0.4, mats.uvPink, 0.15],
      [3.7, -0.7, mats.uvCyan, 0.13],
      [4.3, 1.0, mats.uvLime, 0.11],
    ]) {
      const hoop = new THREE.TorusGeometry(rad, tube, 6, 48);
      hoop.rotateX(Math.PI / 2 + tilt);
      hoop.rotateY(tilt * 1.6);
      hoop.translate(0, G.orbY, 0);
      put(mat, hoop);
    }
  }
  flush("grand top hangings");

  return { group: grp, r: G.r, peak: G.peak };
}

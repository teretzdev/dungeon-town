// One-off: move the park's tent, crooked house, teacup shop and klown head into
// exported builders so the new level can reuse them.
import { readFileSync, writeFileSync } from "node:fs";

const read = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const write = (p, s) => writeFileSync(p, s);
const once = (s, m) => {
  const i = s.indexOf(m);
  if (i < 0 || s.indexOf(m, i + 1) >= 0) throw new Error(`marker not unique: ${m.slice(0, 60)}`);
  return i;
};

/* ------------------------------------------------------------ showground */
{
  let s = read("src/showground.js");
  const a = once(s, "  function tent({ x, z, r, eave, peak, seed }) {\n");
  const bEnd = "  flush(\"tent\");\n";
  const b = once(s, bEnd) + bEnd.length;
  const old = s.slice(a, b);
  const bodyStart = old.indexOf("{\n") + 2;
  const bodyEnd = old.lastIndexOf("  }\n");
  let body = old.slice(bodyStart, bodyEnd);
  if (!body.includes("const face = Math.atan2(RING.z - z, RING.x - x);")) throw new Error("face line");
  body = body.replace(
    "const face = Math.atan2(RING.z - z, RING.x - x);",
    "const face = faceIn ?? Math.atan2(RING.z - z, RING.x - x);",
  );
  const fn = `/**
 * One striped tent of the showground (the big top or its sideshow), built round
 * a local origin so a new-level island can reuse the same model. \`face\` turns
 * the porch; by default it looks at the fighting bowl.
 */
export function buildShowTent(mats, { x = 0, z = 0, r, eave, peak, seed = 11, face: faceIn } = {}) {
  const grp = new THREE.Group();
  grp.name = "show tent";
  const cream = mats.paint.clone();
  cream.color.set(0xd8c9a8);
  const patchMat = mats.paint.clone();
  patchMat.color.set(0x6b5a44);
  let store = new Map();
  const put = (mat, geo) => {
    if (!store.has(mat)) store.set(mat, []);
    store.get(mat).push(geo);
  };
  const flush = (label) => {
    for (const [mat, geoms] of store) addMerged(grp, geoms, mat, \`\${label} \${mat.name || "part"}\`);
    store = new Map();
  };
${body}  flush("tent");
  return grp;
}

`;
  s = s.slice(0, a) + `  grp.add(buildShowTent(mats, { x: 32, z: 25, r: 7, eave: 4.2, peak: 11, seed: 11 }));
  grp.add(buildShowTent(mats, { x: 21, z: 31, r: 4, eave: 3.1, peak: 6.4, seed: 12 }));
` + s.slice(b);
  const ins = once(s, "export function buildShowground(");
  s = s.slice(0, ins) + fn + s.slice(ins);
  write("src/showground.js", s);
  console.log("showground ok");
}

/* -------------------------------------------------------------- funhouse */
{
  let s = read("src/funhouse.js");
  const head = "  /* ----------------------------------------------------- the crooked house */\n";
  const tail = "  flush(house, \"crooked house\");\n";
  const a = once(s, head);
  const b = once(s, tail) + tail.length;
  let block = s.slice(a, b);
  const hdr = `  /* ----------------------------------------------------- the crooked house */

  const s = section("funhouse");
  const yaw = sectionYaw(s);
  const house = new THREE.Group();
  house.position.set(s.x, baseY, s.z);
  house.rotation.y = yaw;
  house.name = "crooked house";
  root.add(house);

`;
  if (!block.startsWith(hdr)) throw new Error("funhouse header mismatch");
  let body = block.slice(hdr.length);
  // make sure the house body does not lean on midway-only names
  for (const bad of ["section(", "sectionYaw(", "root.", "baseY", "midway", "portals", "SEGMENTS"]) {
    if (body.includes(bad)) throw new Error(`house body uses ${bad}`);
  }
  body = body.replace("  flush(house, \"crooked house\");\n", "");
  const fn = `/**
 * The Crooked House funhouse on its own plot, built round a local origin so a
 * new-level island can reuse the same model. Its door and clown face look
 * toward local +x.
 */
export function buildCrookedHouse(mats, { motion } = {}) {
  const rnd = seeded(8123);

  const CANDY = ["#ff4fa3", "#31d6ff", "#ffd23f", "#7bff6a", "#ff7a3d", "#b46bff"];
  const candyMats = CANDY.map((hex) => {
    const m = mats.satin.clone();
    m.color.set(hex);
    m.name = "paint";
    return m;
  });
  const candy = (i = 0) => candyMats[Math.abs(Math.round(i)) % candyMats.length];
  const cream = mats.satin.clone();
  cream.color.set(0xf6ecd4);
  cream.name = "cream";

  let store = new Map();
  const put = (mat, geo) => {
    if (!store.has(mat)) store.set(mat, []);
    store.get(mat).push(geo);
  };
  const flush = (parent, label) => {
    for (const [mat, geoms] of store) addMerged(parent, geoms, mat, \`\${label} \${mat.name || "part"}\`);
    store = new Map();
  };
  const post = (a, b, w = 0.15) => strut(a, b, w, w);
  const bulb = (x, y, z, r = 0.11) => {
    const g = new THREE.SphereGeometry(r, 8, 6);
    g.translate(x, y, z);
    put(mats.lamp, g);
  };

  const house = new THREE.Group();
  house.name = "crooked house";
${body}  flush(house, "crooked house");
  return house;
}
`;
  s =
    s.slice(0, a) +
    `  const s = section("funhouse");
  const yaw = sectionYaw(s);
  const house = buildCrookedHouse(mats, { motion });
  house.position.set(s.x, baseY, s.z);
  house.rotation.y = yaw;
  root.add(house);
` +
    s.slice(b);
  s = s.trimEnd() + "\n\n" + fn;
  write("src/funhouse.js", s);
  console.log("funhouse ok");
}

/* ------------------------------------------------------------- expansion */
{
  let s = read("src/expansion.js");
  // 1) hoist klownHead to module scope with mats as its first argument
  const kHead = "  function klownHead(putFn, px, py, pz, scale, yaw, pal, deadEye = 0) {\n";
  const kEnd = "  /* ---------------------------------------------- the locked klown gate */";
  const ka = once(s, kHead);
  const kb = once(s, kEnd);
  let kfn = s.slice(ka, kb).trimEnd();
  if (!kfn.endsWith("  }\n}") && !kfn.endsWith("  }\n  }")) {
    // function closes with "  }" on its own line
  }
  // drop the last "  }" closing the inner function, keep it in the hoisted text
  s = s.slice(0, ka) + s.slice(kb);
  kfn = kfn.replace(
    "  function klownHead(putFn, px, py, pz, scale, yaw, pal, deadEye = 0) {",
    "export function klownHead(mats, putFn, px, py, pz, scale, yaw, pal, deadEye = 0) {",
  );
  for (const [from, to] of [
    ["klownHead(put, gate.x,", "klownHead(mats, put, gate.x,"],
    ["klownHead(wput, 0, 2.4,", "klownHead(mats, wput, 0, 2.4,"],
    ["klownHead(tput, kx,", "klownHead(mats, tput, kx,"],
  ]) {
    const i = once(s, from);
    s = s.slice(0, i) + to + s.slice(i + from.length);
  }
  // 2) move the teacup shop into an exported builder
  const sa = once(s, "  const porcelain = new THREE.MeshStandardMaterial({\n");
  const sEndM = "    for (const [mat, geoms] of ts) {\n      const mesh = addMerged(teaRoot, geoms, mat, `teacup ${mat.name || \"part\"}`);\n      noShadow(mesh);\n    }\n  }\n";
  const sb = once(s, sEndM) + sEndM.length;
  const shopOld = s.slice(sa, sb);
  const shopBodyStart = once(shopOld, "    let ts = new Map();\n");
  let shopBody = shopOld.slice(shopBodyStart);
  for (const bad of ["signTea", "root.", "baseY", "TEACUP.yaw"]) {
    const inBody = shopBody.split("const board = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.0, 0.16), signTea);").join("");
    if (inBody.includes(bad)) throw new Error(`shop body still uses ${bad}`);
  }
  s =
    s.slice(0, sa) +
    `  const teaRoot = buildTeacupShop(mats, klownHead);
  teaRoot.position.set(TEACUP.x, baseY, TEACUP.z);
  teaRoot.rotation.y = TEACUP.yaw;
  teaRoot.userData.click = "shop";
  root.add(teaRoot);
` +
    s.slice(sb);
  const shopFn = `/**
 * The Tilted Teacup Exchange shop, built round a local origin so the park and
 * a new-level island both stand the same model. The cup mouth opens toward
 * local +z.
 */
export function buildTeacupShop(mats, klownHead) {
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf2ece0,
    roughness: 0.3,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  porcelain.name = "porcelain";
  const gilt = new THREE.MeshStandardMaterial({ color: 0xd8a33c, roughness: 0.34, metalness: 0.72 });
  gilt.name = "gilt";
  const signTea = new THREE.MeshBasicMaterial({
    map: signTexture({
      title: "TILTED TEACUP EXCHANGE",
      sub: 'MAGS "TEETH" VOLGRIN',
      colour: "#ff2fb4",
      icon: "eye",
      seed: 206,
    }),
    side: THREE.DoubleSide,
  });
  const noShadow = (mesh) => {
    if (mesh && mesh.material === signTea) mesh.castShadow = false;
    return mesh;
  };
  const teaRoot = new THREE.Group();
  teaRoot.name = TEACUP.id;
${shopBody}
  return teaRoot;
}

`;
  s = s.trimEnd() + "\n\n" + kfn + "\n\n" + shopFn;
  write("src/expansion.js", s);
  console.log("expansion ok");
}

/* -------------------------------------------------------------- grandtop */
{
  let s = read("src/grandtop.js");
  const a = once(s, "export function buildGrandTop(root, mats, { baseY = 0, motion } = {}) {\n  const G = GRAND_TOP;\n  const grp = new THREE.Group();\n  grp.position.set(G.x, baseY, G.z);\n");
  s = s.replace(
    "export function buildGrandTop(root, mats, { baseY = 0, motion } = {}) {\n  const G = GRAND_TOP;\n  const grp = new THREE.Group();\n  grp.position.set(G.x, baseY, G.z);\n",
    "export function buildGrandTop(root, mats, { baseY = 0, motion, x = null, z = null, scale = 1 } = {}) {\n  const G = GRAND_TOP;\n  const grp = new THREE.Group();\n  grp.position.set(x ?? G.x, baseY, z ?? G.z);\n  if (scale !== 1) grp.scale.setScalar(scale);\n",
  );
  if (!s.includes("if (scale !== 1) grp.scale.setScalar(scale);")) throw new Error("grandtop");
  write("src/grandtop.js", s);
  console.log("grandtop ok");
}

import { readFileSync, writeFileSync } from "node:fs";

const file = "src/newLevelBuild.js";
const src = readFileSync(file, "utf8");
const block = readFileSync("scratch/landmarks-block.txt", "utf8").replace(/function roofMatFor\(mats\) \{\n  return mats\.roofMat;\n\}\n?$/, "");
const startMark = "/* -------------------------------------------------------------- buildings */";
const endMark = "/* ------------------------------------------------------------- crossings */";
const a = src.indexOf(startMark);
const b = src.indexOf(endMark);
if (a < 0 || b < 0 || b < a) throw new Error("markers not found");
let out = src.slice(0, a) + block.trimEnd() + "\n\n" + src.slice(b);
out = out.replace("addBuildings(g, room, doors, { platformMat, roofMat, woodMat });", "addLandmarks(g, room, doors, { platformMat, roofMat, woodMat });");
out = out.replace("roof: boxM(3.9, 0.3, 3.6, roofMatFor(mats), hx - 0.35, 9.55, hz + 0.1);", "roof: boxM(3.9, 0.3, 3.6, mats.roofMat, hx - 0.35, 9.55, hz + 0.1);");
writeFileSync(file, out);
console.log("spliced; addLandmarks call present:", out.includes("addLandmarks(g, room, doors"), "old addBuildings gone:", !out.includes("addBuildings"));

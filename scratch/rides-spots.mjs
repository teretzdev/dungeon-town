import { RING, openGround } from "../src/plan.js";

const want = [
  ["wheel", 8.5],
  ["helter", 4.8],
  ["wall", 7.0],
];

for (const [name, room] of want) {
  const spots = [];
  for (let a = 0; a < Math.PI * 2; a += 0.02) {
    for (let r = 22; r <= 34; r += 0.5) {
      const x = RING.x + Math.cos(a) * r;
      const z = RING.z + Math.sin(a) * r;
      if (!openGround(x, z, room)) continue;
      spots.push({ x: +x.toFixed(1), z: +z.toFixed(1), a: +a.toFixed(2), r });
    }
  }
  // group them into runs, and print the middle of each run
  const runs = [];
  for (const s of spots) {
    const last = runs[runs.length - 1];
    if (last && Math.abs(s.a - last[last.length - 1].a) < 0.06) last.push(s);
    else runs.push([s]);
  }
  console.log(`--- ${name} room ${room}: ${spots.length} points in ${runs.length} runs`);
  for (const run of runs) {
    const mid = run[Math.floor(run.length / 2)];
    console.log(`  run at angle ${mid.a} r ${mid.r} -> (${mid.x}, ${mid.z}) span ${run.length}`);
  }
}

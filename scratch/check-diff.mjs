import { openPage } from "./cdp.mjs";
import { readFileSync, unlinkSync } from "node:fs";

const page = await openPage("http://localhost:3003/new-level.html", { width: 1440, height: 1100, port: 3017 });
try {
  await page.waitFor("!!document.querySelector('#nl3d canvas')", 30000);
  await page.sleep(3000);
  for (const id of [3, 8, 4]) {
    await page.evaluate(`document.querySelectorAll('.nl-marker')[${id - 1}].click()`);
    await page.sleep(6000);
    await page.screenshot("scratch/d-a.jpg", { format: "jpeg", quality: 85, clip: { x: 83, y: 371, width: 549, height: 548 } });
    const a = readFileSync("scratch/d-a.jpg");
    await page.sleep(1200);
    await page.screenshot("scratch/d-b.jpg", { format: "jpeg", quality: 85, clip: { x: 83, y: 371, width: 549, height: 548 } });
    const b = readFileSync("scratch/d-b.jpg");
    let diff = 0;
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) diff++;
    console.log(`room ${id}: bytes ${a.length}/${b.length} differing ${diff}`);
  }
  console.log(JSON.stringify({ logs: page.logs }, null, 2));
} finally {
  await page.close();
  try { unlinkSync("scratch/d-a.jpg"); unlinkSync("scratch/d-b.jpg"); } catch {}
}

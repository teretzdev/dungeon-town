import { openPage } from "./cdp.mjs";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";

const exit = (code) => {
  try { writeFileSync("scratch/exit3.json", JSON.stringify({ code })); } catch {}
  process.exit(code);
};
const page = await openPage("http://localhost:3003/new-level.html", { width: 1440, height: 1100, port: 3018 });
try {
  await page.waitFor("!!document.querySelector('#nl3d canvas')", 30000);
  await page.sleep(3000);
  for (const id of [5, 8]) {
    await page.evaluate(`document.querySelectorAll('.nl-marker')[${id - 1}].click()`);
    await page.sleep(6000);
    await page.screenshot("scratch/d3-a.jpg", { format: "jpeg", quality: 85, clip: { x: 83, y: 371, width: 549, height: 548 } });
    const a = readFileSync("scratch/d3-a.jpg");
    await page.sleep(1200);
    await page.screenshot("scratch/d3-b.jpg", { format: "jpeg", quality: 85, clip: { x: 83, y: 371, width: 549, height: 548 } });
    const b = readFileSync("scratch/d3-b.jpg");
    let diff = 0;
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) diff++;
    console.log(`room ${id}: bytes ${a.length}/${b.length} differing ${diff}`);
  }
  console.log(JSON.stringify({ logs: page.logs }, null, 2));
  await page.close();
  try { unlinkSync("scratch/d3-a.jpg"); unlinkSync("scratch/d3-b.jpg"); } catch {}
  exit(0);
} catch (e) {
  console.log("ERR", e && e.stack || e);
  try { await page.close(); } catch {}
  exit(1);
}

import { openPage } from "./cdp.mjs";
import { writeFileSync } from "node:fs";

const port = 3040;
const page = await openPage("http://localhost:3003/new-level.html", { width: 1600, height: 1000, port });
try {
  await page.waitFor("!!document.querySelector('#nl3d canvas')", 30000);
  await page.sleep(3000);
  const rect = await page.evaluate(`(() => { const r = document.querySelector('#nl3d').getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }; })()`);
  for (let i = 0; i < 10; i++) {
    await page.evaluate(`document.querySelectorAll('.nl-marker')[${i}].click()`);
    await page.sleep(2600);
    await page.screenshot(`scratch/q-room${i+1}.jpg`, { format: "jpeg", quality: 88, clip: rect });
    console.log("shot room", i+1);
  }
} finally {
  await page.close();
}

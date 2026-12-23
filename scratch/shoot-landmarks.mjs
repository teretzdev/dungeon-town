import { openPage } from "./cdp.mjs";
import { writeFileSync } from "node:fs";

const port = 3014;
const page = await openPage("http://localhost:3003/new-level.html", { width: 1440, height: 1100, port });
const shots = [];
try {
  await page.waitFor("!!document.querySelector('#nl3d canvas')", 30000);
  await page.sleep(2600);
  await page.screenshot("scratch/lm-overview.jpg", { format: "jpeg", quality: 85 });
  for (let i = 0; i < 10; i++) {
    const id = i + 1;
    await page.evaluate(`document.querySelectorAll('.nl-marker')[${i}].click()`);
    await page.sleep(2200);
    const clip = { x: 88, y: 290, width: 536, height: 620 };
    await page.screenshot(`scratch/lm-room${id}.jpg`, { format: "jpeg", quality: 85, clip });
    shots.push(id);
  }
  writeFileSync("scratch/lm-out.json", JSON.stringify({ shots, logs: page.logs }, null, 2));
  console.log(JSON.stringify({ shots, logs: page.logs }));
} finally {
  await page.close();
}

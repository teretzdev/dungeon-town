import { openPage } from "./cdp.mjs";
import { writeFileSync } from "node:fs";

const port = 3013;
const page = await openPage("http://localhost:3003/new-level.html", { width: 1440, height: 1100, port });
try {
  await page.waitFor("!!document.querySelector('#nl3d canvas')", 30000);
  await page.sleep(2600);
  const info = await page.evaluate(`(() => ({
    canvases: document.querySelectorAll('canvas').length,
    markers: document.querySelectorAll('.nl-marker').length,
    markerKinds: [...document.querySelectorAll('.nl-marker-links')].map(e => e.textContent),
    svgLines: document.querySelectorAll('.nl-map-svg line').length,
    svgLabels: [...document.querySelectorAll('.nl-map-kind')].map(e => e.textContent),
    scenes: document.querySelectorAll('.nl-scene').length,
  }))()`);
  await page.screenshot("scratch/nl-overview2.png", { format: "jpeg", quality: 85 });

  // select room 8 (Showground Big Top) and let the camera settle on its board
  await page.evaluate(`document.querySelectorAll('.nl-marker')[7].click()`);
  await page.sleep(2600);
  const room8 = await page.evaluate(`({ title: document.querySelector('#nlRoom h2')?.textContent })`);
  await page.screenshot("scratch/nl-board-room8.png", { format: "jpeg", quality: 85 });

  // select room 10 (Keep) board check
  await page.evaluate(`document.querySelectorAll('.nl-marker')[9].click()`);
  await page.sleep(2600);
  await page.screenshot("scratch/nl-board-room10.png", { format: "jpeg", quality: 85 });

  // open the WorldSmith map and scroll it into view
  await page.evaluate(`document.getElementById('nlMapToggle').click()`);
  await page.sleep(700);
  await page.evaluate(`document.getElementById('nlMapPanel').scrollIntoView({ block: 'start' })`);
  await page.sleep(500);
  await page.screenshot("scratch/nl-map2.png", { format: "jpeg", quality: 85 });

  writeFileSync("scratch/nl-out.json", JSON.stringify({ info, room8, logs: page.logs }, null, 2));
  console.log(JSON.stringify({ info, room8, logs: page.logs }, null, 2));
} finally {
  await page.close();
}

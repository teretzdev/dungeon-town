import { openPage } from "./cdp.mjs";

const port = 3020;
const page = await openPage("http://localhost:3003/new-level.html", { width: 2200, height: 1600, port });
try {
  await page.waitFor("!!document.querySelector('#nl3d canvas')", 30000);
  await page.sleep(2600);
  const rect = await page.evaluate(`(() => { const r = document.querySelector('#nl3d').getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }; })()`);
  await page.evaluate(`document.querySelectorAll('.nl-marker')[0].click()`);
  await page.sleep(2600);
  await page.screenshot("scratch/zoom-room1.jpg", { format: "jpeg", quality: 88, clip: rect });
  console.log("shot room1", JSON.stringify(rect), JSON.stringify(page.logs.filter((l) => !l.includes("THREE.Clock"))));
} finally {
  await page.close();
}

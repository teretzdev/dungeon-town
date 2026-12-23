import { openPage } from "./cdp.mjs";

const port = 3018;
const page = await openPage("http://localhost:3003/new-level.html", { width: 2200, height: 1600, port });
try {
  await page.waitFor("!!document.querySelector('#nl3d canvas')", 30000);
  await page.sleep(2600);
  const rect = await page.evaluate(`(() => { const r = document.querySelector('#nl3d').getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }; })()`);
  console.log("rect", JSON.stringify(rect));
  for (const id of [1]) {
    await page.evaluate(`document.querySelectorAll('.nl-marker')[${id - 1}].click()`);
    await page.sleep(2500);
    await page.screenshot(`scratch/zoom-room1-${id}.jpg`, { format: "jpeg", quality: 88, clip: rect });
  }
  await page.evaluate(`document.querySelector('.nl-views [data-view="overview"]').click()`);
  await page.sleep(2500);
  await page.screenshot("scratch/zoom-overview.jpg", { format: "jpeg", quality: 88, clip: rect });
  console.log(JSON.stringify(page.logs));
} finally {
  await page.close();
}

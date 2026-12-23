import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/new-level.html", { width: 1440, height: 1100, port: 3016 });
try {
  await page.waitFor("!!document.querySelector('#nl3d canvas')", 30000);
  console.log("canvas ready");
  await page.sleep(3000);
  for (const id of [3, 1, 5, 8, 4, 2, 6, 7, 9, 10]) {
    await page.evaluate(`document.querySelectorAll('.nl-marker')[${id - 1}].click()`);
    await page.sleep(4000);
    await page.screenshot(`scratch/f-room${id}.jpg`, { format: "jpeg", quality: 85 });
    console.log("shot", id);
  }
  console.log(JSON.stringify({ logs: page.logs }, null, 2));
} finally {
  await page.close();
}

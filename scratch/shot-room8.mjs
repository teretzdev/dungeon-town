import { openPage } from "./cdp.mjs";
const page = await openPage("http://localhost:3003/new-level.html", { width: 1440, height: 1100, port: 3018 });
try {
  await page.waitFor("!!document.querySelector('#nl3d canvas')", 30000);
  await page.sleep(3000);
  await page.evaluate(`document.querySelectorAll('.nl-marker')[7].click()`);
  await page.sleep(5000);
  await page.screenshot("scratch/f-room8b.jpg", { format: "jpeg", quality: 85 });
  console.log("logs", JSON.stringify(page.logs));
} finally {
  await page.close();
}

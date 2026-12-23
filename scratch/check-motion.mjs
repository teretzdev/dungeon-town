import { openPage } from "./cdp.mjs";
import { createHash } from "node:crypto";

const port = 3014;
const page = await openPage("http://localhost:3003/new-level.html", { width: 1440, height: 1100, port });
const hash = (buf) => createHash("sha1").update(buf).digest("hex").slice(0, 12);
try {
  await page.waitFor("!!document.querySelector('#nl3d canvas')", 30000);
  await page.sleep(6000);
  // overview: two frames 1.5 s apart should differ only if models move
  await page.screenshot("scratch/m-overview-a.jpg", { format: "jpeg", quality: 85 });
  await page.sleep(1500);
  await page.screenshot("scratch/m-overview-b.jpg", { format: "jpeg", quality: 85 });

  // room 3: Grand Top over the fighting bowl
  await page.evaluate(`document.querySelectorAll('.nl-marker')[2].click()`);
  await page.sleep(6000);
  await page.screenshot("scratch/m-room3.jpg", { format: "jpeg", quality: 85 });
  // room 8: Showground Big Top with the key
  await page.evaluate(`document.querySelectorAll('.nl-marker')[7].click()`);
  await page.sleep(6000);
  await page.screenshot("scratch/m-room8.jpg", { format: "jpeg", quality: 85 });
  // room 5: tilted teacup
  await page.evaluate(`document.querySelectorAll('.nl-marker')[4].click()`);
  await page.sleep(6000);
  await page.screenshot("scratch/m-room5.jpg", { format: "jpeg", quality: 85 });
  console.log(JSON.stringify({ logs: page.logs }, null, 2));
  console.log("frames-overview", hash(await page.screenshot("scratch/m-overview-a.jpg")), hash(await page.screenshot("scratch/m-overview-b.jpg")));
} finally {
  await page.close();
}

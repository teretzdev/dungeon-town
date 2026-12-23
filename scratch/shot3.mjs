import { openPage } from "./cdp.mjs";
import { writeFileSync } from "node:fs";
const exit = (code) => { try { writeFileSync("scratch/exit3.json", JSON.stringify({ code })); } catch {} process.exit(code); };
const page = await openPage("http://localhost:3003/new-level.html", { width: 1440, height: 1100, port: 3019 });
try {
  await page.waitFor("!!document.querySelector('#nl3d canvas')", 30000);
  await page.sleep(3000);
  for (const [id, file] of [[5, "scratch/f3-room5.jpg"], [8, "scratch/f3-room8.jpg"]]) {
    await page.evaluate(`document.querySelectorAll('.nl-marker')[${id - 1}].click()`);
    await page.sleep(5000);
    await page.screenshot(file, { format: "jpeg", quality: 85 });
  }
  console.log("logs", JSON.stringify(page.logs));
  await page.close();
  exit(0);
} catch (e) {
  console.log("ERR", (e && e.stack) || e);
  try { await page.close(); } catch {}
  exit(1);
}

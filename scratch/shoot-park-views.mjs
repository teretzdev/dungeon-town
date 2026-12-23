import { openPage } from "./cdp.mjs";

// Capture the park's named views after a change and report console problems.
const views = ["3d", "ring", "midway", "show", "plan", "mirror", "bridge", "house", "carnival", "spook", "wall"];
const page = await openPage("http://127.0.0.1:3003/", { width: 1280, height: 800, port: 3026 });
try {
  await page.waitFor("window.riverwatch && !!window.riverwatch.levelData", 90000);
  await page.sleep(6000);
  for (const v of views) {
    await page.evaluate(`window.riverwatch.setView(${JSON.stringify(v)})`);
    await page.sleep(v === "midway" ? 2600 : 1800);
    await page.screenshot(`scratch/v-${v}.jpg`, { format: "jpeg", quality: 78 });
  }
  const state = await page.evaluate(`JSON.stringify({ title: document.title, logs: 0, cam: window.riverwatch.camera.position.toArray().map(n => +n.toFixed(2)) })`);
  console.log(state);
  console.log("LOGS", JSON.stringify(page.logs));
} finally {
  await page.close();
}

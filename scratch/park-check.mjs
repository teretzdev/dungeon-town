import { openPage } from "./cdp.mjs";
import { writeFileSync } from "node:fs";

const port = 3016;
const page = await openPage("http://localhost:3003/", { width: 1280, height: 800, port });
try {
  await page.waitFor("window.riverwatch && !!window.riverwatch.levelData", 90000);
  await page.sleep(3000);
  await page.screenshot("scratch/park-after-reuse.jpg", { format: "jpeg", quality: 80 });
  const info = await page.evaluate(`(() => {
    const r = window.riverwatch;
    const ex = r.expansion;
    const top = r.scene ? r.scene.getObjectByName("the grand top") : null;
    const house = r.scene ? r.scene.getObjectByName("crooked house") : null;
    const tea = ex && ex.teacupGroup;
    const sg = r.scene ? r.scene.getObjectByName("showground") : null;
    return {
      top: top ? top.position.toArray().map((v) => +v.toFixed(2)) : null,
      house: house ? house.position.toArray().map((v) => +v.toFixed(2)) : null,
      tea: tea ? tea.position.toArray().map((v) => +v.toFixed(2)) : null,
      tents: sg ? sg.children.filter((c) => c.name === "show tent").length : null,
    };
  })()`);
  writeFileSync("scratch/park-after-reuse.json", JSON.stringify({ info, logs: page.logs }, null, 2));
  console.log(JSON.stringify({ info, logs: page.logs }));
} finally {
  await page.close();
}

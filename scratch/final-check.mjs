import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 1280, height: 800, port: 9352 });
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(3000);
  const res = await page.evaluate(`(() => {
    const r = window.riverwatch;
    r.expansion.pickKey();
    const a = r.expansion.toggleGate();
    const b = r.expansion.toggleGate();
    return {
      worldsmithParts: r.worldsmith.parts.length,
      draft: r.worldsmith.parts.filter((p) => p.status === "draft-unapproved").map((p) => p.id),
      gate: { a, b, state: { ...r.expansion.state } },
      quest: document.getElementById("quest").textContent,
      clicks: r.clickables.length,
      live: r.motion.live.length,
    };
  })()`);
  const g = await page.evaluate(`(() => { const r = window.riverwatch; const grp = r.scene.getObjectByName("klown keep"); return { keep: !!grp, kids: grp ? grp.children.length : 0 }; })()`);
  console.log(JSON.stringify({ res, g, logs: page.logs.filter((l) => !l.includes("THREE.Clock")) }, null, 2));
} finally {
  await page.close();
}

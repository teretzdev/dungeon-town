import { openPage } from "./cdp.mjs";
import { writeFileSync } from "node:fs";

const page = await openPage("http://localhost:3003/", { width: 1600, height: 1200, port: 9344 });
const out = {};
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(3000);
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await page.sleep(300);

  // wall of death bikes: slow on the loop, fast after a kick
  const rot = () => page.evaluate(`(() => { const r = window.riverwatch; const o = r.scene.getObjectByName("wall-bikes"); const b = r.scene.getObjectByName("wall-bikes").children[0]; return { orbit: o.rotation.y, bike: b.getWorldPosition(new r.camera.position.constructor()).toArray().map(v => +v.toFixed(1)) }; })()`);
  const w0 = await rot();
  await page.sleep(900);
  const w1 = await rot();
  await page.evaluate(`(() => { const r = window.riverwatch; const w = r.clickables.find(o => o.userData.click === "wall"); r.motion.kick(w.userData.kick, { gain: 12, dur: 8 }); })()`);
  await page.sleep(1600);
  const w2 = await rot();
  await page.sleep(900);
  const w3 = await rot();
  out.wall = { slowRate: +((w1.orbit - w0.orbit) / 0.9).toFixed(2), kickRate: +((w3.orbit - w2.orbit) / 0.9).toFixed(2), bikeWorld: w2.bike };

  // top view of the wall of death to see the bikes on the rim
  await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.setView("3d"); r.jump(new V(19, 21, -38), new V(23, 7, -49)); })()`);
  await page.sleep(900);
  await page.screenshot("scratch/rev3-wall.jpg", { format: "jpeg", quality: 78 });

  // draw cost, day and dusk at the 3D view
  const drawMs = () => page.evaluate(`(() => { const r = window.riverwatch; r.renderer.render(r.scene, r.camera); const t0 = performance.now(); for (let i = 0; i < 15; i++) r.renderer.render(r.scene, r.camera); const gl = r.renderer.getContext(); gl.finish(); return +((performance.now() - t0) / 15).toFixed(2); })()`);
  await page.evaluate(`(() => { const r = window.riverwatch; r.setDusk(true, { instant: true }); r.setView("3d"); r.camera.position.copy(r.controls.target); })()`);
  // use the real 3d goal by letting the fly finish
  await page.evaluate(`(() => { window.riverwatch.setView("3d"); })()`);
  await page.sleep(1800);
  await page.evaluate(`(() => { const r = window.riverwatch; r.setDusk(false, { instant: true }); })()`);
  await page.sleep(400);
  out.drawDayMs = await drawMs();
  await page.evaluate(`window.riverwatch.setDusk(true, { instant: true })`);
  await page.sleep(400);
  out.drawDuskMs = await drawMs();

  // clean night stills for the gallery, no HUD
  await page.evaluate(`(() => { document.querySelector(".hud").style.display = "none"; document.querySelector(".hint").style.display = "none"; const r = window.riverwatch; r.setDusk(true, { instant: true }); r.setView("3d"); })()`);
  await page.sleep(2200);
  const shot = async (path) => {
    const r = await page.send("Page.captureScreenshot", { format: "webp", quality: 86 });
    writeFileSync(path, Buffer.from(r.data, "base64"));
    return Buffer.from(r.data, "base64").length;
  };
  out.dusk3dBytes = await shot("files/riverwatch-dusk-3d.webp");
  await page.evaluate(`window.riverwatch.setView("spook")`);
  await page.sleep(2600);
  out.duskSpookBytes = await shot("files/riverwatch-dusk-spook.webp");

  out.logs = page.logs.filter((l) => !l.includes("THREE.Clock"));
  console.log(JSON.stringify(out, null, 2));
} catch (e) {
  console.error("FAIL", e, page.logs);
  process.exitCode = 1;
} finally {
  await page.close();
}

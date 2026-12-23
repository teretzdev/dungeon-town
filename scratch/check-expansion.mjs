import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 1200, height: 760, port: 9350 });
const out = {};
const jump = (px, py, pz, tx, ty, tz) =>
  page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.setView("3d"); r.jump(new V(${px},${py},${pz}), new V(${tx},${ty},${tz})); r.camera.fov = 42; r.camera.updateProjectionMatrix(); r.scene.fog.near = 80; r.scene.fog.far = 520; })()`);
const project = (x, y, z) =>
  page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; const p = new V(${x},${y},${z}).project(r.camera); const rect = r.renderer.domElement.getBoundingClientRect(); return { x: rect.left + (p.x * 0.5 + 0.5) * rect.width, y: rect.top + (-p.y * 0.5 + 0.5) * rect.height, z: p.z }; })()`);
const clickAt = async (x, y) => {
  await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await page.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
  await page.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
};
const snap = (name) => page.screenshot(`scratch/${name}.jpg`, { format: "jpeg", quality: 78 });
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(3500);
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await page.sleep(300);
  out.build = await page.evaluate(`(() => { const r = window.riverwatch; const e = r.expansion; if (!e) return { missing: true }; return { state: { ...e.state }, info: e.info, clicks: r.clickables.reduce((m, o) => { const k = o.userData.click; m[k] = (m[k] || 0) + 1; return m; }, {}), live: r.motion.live.length, klowns: e.klownGroup.children.length }; })()`);

  // 1. ward from the yard: locked gate click
  await jump(-7, 11, 17, -18.5, 4.6, 38.5);
  await page.sleep(800);
  await snap("revx-ward-day");
  const g = await project(-18.5, 3.8, 37.3);
  await clickAt(g.x, g.y);
  await page.sleep(350);
  out.lockedClick = await page.evaluate(`({ state: { ...window.riverwatch.expansion.state }, note: document.getElementById("note").textContent, quest: document.getElementById("quest").textContent })`);
  await snap("revx-ward-locked");

  // 2. key under the big top
  await jump(32.0, 4.2, 25.8, 34.1, 2.4, 23.2);
  await page.sleep(800);
  await snap("revx-key");
  const k = await project(34.1, 3.0, 23.2);
  await clickAt(k.x, k.y);
  await page.sleep(350);
  out.keyClick = await page.evaluate(`({ state: { ...window.riverwatch.expansion.state }, keyVisible: window.riverwatch.expansion.keyGroup.visible, note: document.getElementById("note").textContent, quest: document.getElementById("quest").textContent })`);

  // 3. back to the gate and open it
  await jump(-7, 11, 17, -18.5, 4.6, 38.5);
  await page.sleep(800);
  const g2 = await project(-18.5, 3.8, 37.3);
  await clickAt(g2.x, g2.y);
  await page.sleep(1500);
  out.openClick = await page.evaluate(`(() => { const r = window.riverwatch; const e = r.expansion; const leaves = e.gateGroup.children.filter((c) => c.isGroup && c.name !== "gate-lock"); return { state: { ...e.state }, leaves: leaves.map((l) => +l.rotation.y.toFixed(2)), lockVisible: e.gateGroup.getObjectByName("gate-lock").visible, note: document.getElementById("note").textContent, quest: document.getElementById("quest").textContent }; })()`);
  await snap("revx-ward-open");

  // 4. pit click
  await jump(-2, 9, 29, -14, 2.2, 41);
  await page.sleep(800);
  const pit = await project(-9.6, 1.75, 40.5);
  await clickAt(pit.x, pit.y);
  await page.sleep(300);
  out.pitClick = await page.evaluate(`({ note: document.getElementById("note").textContent })`);

  // 5. coasters outside the wall
  await jump(48, 28, 0, 79, 7, 22);
  await page.sleep(900);
  await snap("revx-coaster-east");
  out.eastTrain = await page.evaluate(`(() => { const e = window.riverwatch.expansion; const tr = []; window.riverwatch.scene.traverse((o) => { if (o.name === "coaster-bone-rattler train") tr.push(o); }); return tr.map((t) => t.position.toArray().map((v) => +v.toFixed(2))); })()`);
  await page.sleep(900);
  out.eastTrainLater = await page.evaluate(`(() => { const tr = []; window.riverwatch.scene.traverse((o) => { if (o.name === "coaster-bone-rattler train") tr.push(o); }); return tr.map((t) => t.position.toArray().map((v) => +v.toFixed(2))); })()`);

  await jump(-36, 30, 58, -66, 8, 80);
  await page.sleep(900);
  await snap("revx-coaster-sw");

  // 6. ward at dusk
  await jump(-7, 11, 17, -18.5, 4.6, 38.5);
  await page.evaluate(`window.riverwatch.setDusk(true, { instant: true })`);
  await page.sleep(1000);
  await snap("revx-ward-dusk");
  await page.evaluate(`window.riverwatch.setDusk(false, { instant: true })`);

  out.logs = page.logs.filter((l) => !l.includes("THREE.Clock"));
  console.log(JSON.stringify(out, null, 2));
} catch (e) {
  console.error("FAIL", e, page.logs);
  process.exitCode = 1;
} finally {
  await page.close();
}

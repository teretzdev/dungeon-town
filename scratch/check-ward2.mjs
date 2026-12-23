import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 1200, height: 760, port: 9351 });
const out = {};
const jump = (px, py, pz, tx, ty, tz) =>
  page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.setView("3d"); r.jump(new V(${px},${py},${pz}), new V(${tx},${ty},${tz})); r.camera.fov = 42; r.camera.updateProjectionMatrix(); r.scene.fog.near = 80; r.scene.fog.far = 560; })()`);
const project = (x, y, z) =>
  page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; const p = new V(${x},${y},${z}).project(r.camera); const rect = r.renderer.domElement.getBoundingClientRect(); return { x: Math.round(rect.left + (p.x * 0.5 + 0.5) * rect.width), y: Math.round(rect.top + (-p.y * 0.5 + 0.5) * rect.height), z: +p.z.toFixed(3) }; })()`);
const clickAt = async (x, y) => {
  await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await page.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
  await page.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
};
const snap = (name) => page.screenshot(`scratch/${name}.jpg`, { format: "jpeg", quality: 78 });
const state = () => page.evaluate(`({ state: { ...window.riverwatch.expansion.state }, note: document.getElementById("note").textContent, quest: document.getElementById("quest").textContent, leaves: window.riverwatch.expansion.gateGroup.children.filter((c) => c.isGroup && c.name !== "gate-lock").map((l) => +l.rotation.y.toFixed(2)), lock: window.riverwatch.expansion.gateGroup.getObjectByName("gate-lock").visible })`);
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(3500);
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await page.sleep(300);

  // view of the gate from the north-west, clear of the big tent
  await jump(-36, 13, 20, -18.5, 4.6, 38.5);
  await page.sleep(900);
  await snap("revx2-gate-closed");
  const g = await project(-19.4, 3.6, 37.45);
  out.gatePoint = g;
  await clickAt(g.x, g.y);
  await page.sleep(350);
  out.locked = await state();

  // key inside the big top
  await jump(32.0, 4.2, 25.8, 34.1, 2.4, 23.2);
  await page.sleep(800);
  const k = await project(34.1, 3.0, 23.2);
  await clickAt(k.x, k.y);
  await page.sleep(350);
  out.key = await state();

  // back to the gate and open it
  await jump(-36, 13, 20, -18.5, 4.6, 38.5);
  await page.sleep(900);
  const g2 = await project(-19.4, 3.6, 37.45);
  out.gatePoint2 = g2;
  await clickAt(g2.x, g2.y);
  await page.sleep(1600);
  out.opened = await state();
  await snap("revx2-gate-open");

  // inside the keep, from the south-east above the wall
  await jump(2, 21, 64, -18.5, 3.6, 42);
  await page.sleep(1000);
  await snap("revx2-keep-above");
  const pit = await project(-9.6, 1.7, 40.5);
  out.pitPoint = pit;
  await clickAt(pit.x, pit.y);
  await page.sleep(300);
  out.pit = await state();

  // keep at dusk
  await jump(-36, 13, 20, -18.5, 4.6, 38.5);
  await page.evaluate(`window.riverwatch.setDusk(true, { instant: true })`);
  await page.sleep(1100);
  await snap("revx2-gate-dusk");

  out.trains = await page.evaluate(`(() => { const tr = []; window.riverwatch.scene.traverse((o) => { if (/train/.test(o.name)) tr.push({ name: o.name, p: o.position.toArray().map((v) => +v.toFixed(1)) }); }); return tr; })()`);
  await page.sleep(700);
  out.trainsLater = await page.evaluate(`(() => { const tr = []; window.riverwatch.scene.traverse((o) => { if (/train/.test(o.name)) tr.push({ name: o.name, p: o.position.toArray().map((v) => +v.toFixed(1)) }); }); return tr; })()`);
  out.logs = page.logs.filter((l) => !l.includes("THREE.Clock"));
  console.log(JSON.stringify(out, null, 2));
} catch (e) {
  console.error("FAIL", e, page.logs);
  process.exitCode = 1;
} finally {
  await page.close();
}

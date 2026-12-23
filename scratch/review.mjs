import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 1200, height: 760, port: 9340 });
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(3000);
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await page.sleep(300);

  // dusk spook view
  await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.setDusk(true, { instant: true }); r.setView("spook"); r.jump(new V(10, 10.6, -16), new V(-5, 5.0, -34)); })()`);
  await page.sleep(900);
  await page.screenshot("scratch/rev-spook.jpg", { format: "jpeg", quality: 78 });

  // day carnival view
  await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.setDusk(false, { instant: true }); r.setView("carnival"); r.jump(new V(-2, 42, 60), new V(-7, 5, 24)); })()`);
  await page.sleep(900);
  await page.screenshot("scratch/rev-carnival.jpg", { format: "jpeg", quality: 78 });

  // wall of death
  await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.jump(new V(12, 12.5, -33), new V(23, 4, -49)); })()`);
  await page.sleep(900);
  await page.screenshot("scratch/rev-wall.jpg", { format: "jpeg", quality: 78 });

  // queue at the carnival slide stop from outside the ring
  await page.evaluate(`(async () => { const plan = await import("/src/plan.js"); const r = window.riverwatch; const V = r.camera.position.constructor; const route = plan.HELTER_ROUTE; const a = route.from + route.stops[0].at * Math.PI * 2; const p = plan.ringPoint(a, 18.2); const q = plan.ringPoint(a + 0.35, 30); const t = plan.ringPoint(a - 0.02, 18.2); r.jump(new V(q.x, 5.6, q.z), new V(p.x, 3.4, p.z)); })()`);
  await page.sleep(900);
  await page.screenshot("scratch/rev-queue.jpg", { format: "jpeg", quality: 78 });

  // tunnel ride part-way through
  await page.evaluate(`(() => { const r = window.riverwatch; r.setView("3d"); r.startRide("tunnel"); })()`);
  await page.sleep(6000);
  await page.screenshot("scratch/rev-tunnel.jpg", { format: "jpeg", quality: 78 });
  const mid = await page.evaluate(`(() => { const r = window.riverwatch; return { active: r.ride.active, cam: r.camera.position.toArray().map(v => +v.toFixed(1)), dur: r.ride.course.duration }; })()`);
  await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);

  // ?dusk=1
  await page.send("Page.navigate", { url: "http://localhost:3003/?dusk=1" });
  await page.waitFor("!!window.riverwatch");
  await page.sleep(3200);
  const urlDusk = await page.evaluate(`(() => { const r = window.riverwatch; let s = null; r.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) s = o; }); return { active: r.dusk.active, mix: r.dusk.mix, sun: +s.intensity.toFixed(2), button: document.getElementById("duskToggle").textContent, reduce: r.reducedMotion }; })()`);
  await page.screenshot("scratch/rev-url-dusk.jpg", { format: "jpeg", quality: 78 });

  // phone layout
  await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await page.send("Page.navigate", { url: "http://localhost:3003/" });
  await page.waitFor("!!window.riverwatch");
  await page.sleep(3200);
  const phone = await page.evaluate(`(() => { const hud = document.querySelector(".hud"); const rect = hud.getBoundingClientRect(); return { collapsed: hud.classList.contains("collapsed"), toggle: document.getElementById("hudToggle").textContent, hudH: Math.round(rect.height), hudW: Math.round(rect.width), vh: innerHeight, vw: innerWidth }; })()`);
  await page.screenshot("scratch/rev-phone.jpg", { format: "jpeg", quality: 78 });
  await page.evaluate(`document.getElementById("hudToggle").click()`);
  await page.sleep(300);
  const phoneOpen = await page.evaluate(`(() => { const hud = document.querySelector(".hud"); const rect = hud.getBoundingClientRect(); return { collapsed: hud.classList.contains("collapsed"), toggle: document.getElementById("hudToggle").textContent, hudH: Math.round(rect.height) }; })()`);

  console.log(JSON.stringify({ mid, urlDusk, phone, phoneOpen, logs: page.logs.filter((l) => !l.includes("THREE.Clock")) }, null, 2));
} catch (e) {
  console.error("FAIL", e, page.logs);
  process.exitCode = 1;
} finally {
  await page.close();
}

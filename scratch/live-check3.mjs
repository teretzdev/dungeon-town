import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 1440, height: 900 });
const out = {};
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(2500);
  out.defaultQuery = await page.evaluate(`({ reduce: matchMedia("(prefers-reduced-motion: reduce)").matches, reduced: window.riverwatch.reducedMotion })`);

  // force normal motion and test the dusk fade timing
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await page.sleep(400);
  out.afterNoPref = await page.evaluate(`window.riverwatch.reducedMotion`);
  const sun = () => page.evaluate(`(() => { const r = window.riverwatch; let s = null; r.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) s = o; }); return { sun: +s.intensity.toFixed(2), mix: +r.dusk.mix.toFixed(2) }; })()`);
  await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'n' }))`);
  out.fade0 = await sun();
  await page.sleep(350);
  out.fade350 = await sun();
  await page.sleep(500);
  out.fade850 = await sun();
  await page.sleep(1100);
  out.fade1950 = await sun();

  // spook view at dusk, smaller frame for review
  await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.setView("spook"); r.jump(new V(10, 10.6, -16), new V(-5, 5.0, -34)); })()`);
  await page.sleep(1200);
  await page.screenshot("scratch/live-dusk-spook.png");

  // midway view with visitors
  await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.setDusk(false, { instant: true }); r.setView("carnival"); r.jump(new V(-2, 42, 60), new V(-7, 5, 24)); })()`);
  await page.sleep(1200);
  await page.screenshot("scratch/live-carnival-day.png");

  // reduced motion: instant view and dusk
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await page.sleep(400);
  out.reduceOn = await page.evaluate(`window.riverwatch.reducedMotion`);
  out.reduceSnap = await page.evaluate(`(() => { const r = window.riverwatch; r.setDusk(false, { instant: true }); r.setView("ring"); const a = r.camera.position.toArray().map(v => +v.toFixed(1)); r.setDusk(true); return { cam: a, mixInstant: r.dusk.mix }; })()`);
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });

  // wall of death look
  await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.setDusk(false, { instant: true }); r.jump(new V(12, 12, -34), new V(23, 4, -49)); })()`);
  await page.sleep(700);
  await page.screenshot("scratch/live-wall.png");

  out.logs = page.logs.filter((l) => !l.includes("THREE.Clock"));
  console.log(JSON.stringify(out, null, 2));
} catch (e) {
  console.error("FAIL", e, page.logs);
  process.exitCode = 1;
} finally {
  await page.close();
}

// ?dusk=1 and phone HUD
const p2 = await openPage("http://localhost:3003/?dusk=1", { width: 1440, height: 900, port: 9334 });
try {
  await p2.waitFor("!!window.riverwatch");
  await p2.sleep(2500);
  console.log("urlDusk", JSON.stringify(await p2.evaluate(`(() => { const r = window.riverwatch; return { active: r.dusk.active, mix: r.dusk.mix, button: document.getElementById("duskToggle").textContent, sun: +(() => { let s = null; r.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) s = o; }); return s.intensity; })().toFixed(2) }; })()`)));
} finally {
  await p2.close();
}

const p3 = await openPage("http://localhost:3003/", { width: 390, height: 844, port: 9335 });
try {
  await p3.waitFor("!!window.riverwatch");
  await p3.sleep(2500);
  console.log("phone", JSON.stringify(await p3.evaluate(`(() => { const hud = document.querySelector(".hud"); const rect = hud.getBoundingClientRect(); return { collapsed: hud.classList.contains("collapsed"), toggle: document.getElementById("hudToggle").textContent, hudH: Math.round(rect.height), hudW: Math.round(rect.width), vh: innerHeight }; })()`)));
  await p3.screenshot("scratch/live-phone.png");
  await p3.evaluate(`document.getElementById("hudToggle").click()`);
  await p3.sleep(300);
  console.log("phoneOpen", JSON.stringify(await p3.evaluate(`(() => { const hud = document.querySelector(".hud"); const rect = hud.getBoundingClientRect(); return { collapsed: hud.classList.contains("collapsed"), toggle: document.getElementById("hudToggle").textContent, hudH: Math.round(rect.height) }; })()`)));
} finally {
  await p3.close();
}

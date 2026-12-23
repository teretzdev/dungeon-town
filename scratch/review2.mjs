import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 1100, height: 700, port: 9343 });
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(3000);
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await page.sleep(300);

  // dusk spook view
  await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.setDusk(true, { instant: true }); r.setView("spook"); r.jump(new V(10, 10.6, -16), new V(-5, 5.0, -34)); })()`);
  await page.sleep(900);
  await page.screenshot("scratch/rev2-spook.jpg", { format: "jpeg", quality: 78 });

  // dusk sky with moon and stars, looking up over the yard
  await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.jump(new V(-12, 9, 34), new V(2, 34, -30)); })()`);
  await page.sleep(900);
  await page.screenshot("scratch/rev2-sky.jpg", { format: "jpeg", quality: 78 });

  // queue at the carnival slide stop
  await page.evaluate(`(async () => { const plan = await import("/src/plan.js"); const r = window.riverwatch; const V = r.camera.position.constructor; r.setDusk(false, { instant: true }); const route = plan.HELTER_ROUTE; const a = route.from + route.stops[0].at * Math.PI * 2; const c = plan.ringPoint(a - 0.12, 18.5); const t = plan.ringPoint(a + 0.03, 19.5); r.jump(new V(c.x, 3.4, c.z), new V(t.x, 3.2, t.z)); })()`);
  await page.sleep(900);
  await page.screenshot("scratch/rev2-queue.jpg", { format: "jpeg", quality: 78 });

  // wall of death with the bikes on the rim
  await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.jump(new V(14, 15, -35), new V(23, 6, -49)); })()`);
  await page.sleep(900);
  await page.screenshot("scratch/rev2-wall.jpg", { format: "jpeg", quality: 78 });

  console.log(JSON.stringify({ logs: page.logs.filter((l) => !l.includes("THREE.Clock")) }));
} finally {
  await page.close();
}

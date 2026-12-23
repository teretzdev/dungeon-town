import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 1280, height: 800, port: 9345 });
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(4000);
  const measure = () =>
    page.evaluate(`(() => {
      const r = window.riverwatch;
      const gl = r.renderer.getContext();
      r.renderer.render(r.scene, r.camera);
      gl.finish();
      const t0 = performance.now();
      for (let i = 0; i < 12; i++) r.renderer.render(r.scene, r.camera);
      gl.finish();
      const ms = (performance.now() - t0) / 12;
      return { ms: +ms.toFixed(1), calls: r.renderer.info.render.calls, tris: r.renderer.info.render.triangles, pr: r.renderer.getPixelRatio() };
    })()`);
  const set = (day) => page.evaluate(`window.riverwatch.setDusk(${day ? "false" : "true"}, { instant: true })`);
  const res = {};
  await set(true);
  await page.sleep(300);
  res.day1 = await measure();
  await set(false);
  await page.sleep(300);
  res.dusk1 = await measure();
  await set(true);
  await page.sleep(300);
  res.day2 = await measure();
  // dusk with lamps off
  await set(false);
  await page.evaluate(`(() => { const r = window.riverwatch; r.scene.traverse(o => { if (o.isPointLight && o.name === "blacklight lamp") o.intensity = 0; }); })()`);
  await page.sleep(200);
  res.duskNoLamps = await measure();
  // dusk with sky dome hidden
  await page.evaluate(`(() => { const r = window.riverwatch; r.scene.traverse(o => { if (o.isPointLight && o.name === "blacklight lamp") o.intensity = 30; }); const d = r.scene.getObjectByName("sky-dome"); if (d) d.visible = false; })()`);
  await page.sleep(200);
  res.duskNoDome = await measure();
  console.log(JSON.stringify(res, null, 2));
} finally {
  await page.close();
}

import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 1100, height: 700, port: 9341 });
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(2500);
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await page.sleep(300);
  const info = await page.evaluate(`(() => {
    const r = window.riverwatch;
    r.setDusk(true, { instant: true });
    const cv = r.scene.background.image;
    const g = cv.getContext("2d");
    const top = Array.from(g.getImageData(512, 30, 1, 1).data);
    const mid = Array.from(g.getImageData(512, 260, 1, 1).data);
    const V = r.camera.position.constructor;
    r.setView("spook");
    r.jump(new V(10, 10.6, -16), new V(-5, 5.0, -34));
    r.renderer.render(r.scene, r.camera);
    return { w: cv.width, h: cv.height, top, mid, bgHasImage: !!r.scene.background.image, mix: r.dusk.mix };
  })()`);
  await page.sleep(1200);
  const after = await page.evaluate(`(() => { const cv = window.riverwatch.scene.background.image; const g = cv.getContext("2d"); return { top: Array.from(g.getImageData(512, 30, 1, 1).data), mix: window.riverwatch.dusk.mix }; })()`);
  await page.screenshot("scratch/sky-spook.jpg", { format: "jpeg", quality: 78 });
  console.log(JSON.stringify({ info, after, logs: page.logs.filter((l) => !l.includes("THREE.Clock")) }));
} finally {
  await page.close();
}

import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 900, height: 500, port: 9342 });
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(2500);
  await page.evaluate(`(() => {
    const r = window.riverwatch;
    r.setDusk(true, { instant: true });
    const root = r.scene.getObjectByName("riverwatch-salvage");
    if (root) root.visible = false;
    const V = r.camera.position.constructor;
    r.setView("spook");
    r.jump(new V(10, 10.6, -16), new V(-5, 5.0, -34));
    r.camera.position.copy(new V(10, 10.6, -16));
    r.controls.target.copy(new V(-5, 5.0, -34));
    r.controls.update();
    r.renderer.render(r.scene, r.camera);
  })()`);
  await page.sleep(600);
  const px = await page.evaluate(`(() => {
    const r = window.riverwatch;
    r.renderer.render(r.scene, r.camera);
    const gl = r.renderer.getContext();
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const read = (fx, fy) => { const b = new Uint8Array(4); gl.readPixels(Math.floor(fx * w), Math.floor((1 - fy) * h), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return Array.from(b); };
    return { top: read(0.5, 0.05), mid: read(0.5, 0.3), low: read(0.5, 0.7), bg: r.scene.background === r.scene.background, type: r.scene.background.constructor.name, ver: r.scene.background.version };
  })()`);
  await page.screenshot("scratch/bg-only.jpg", { format: "jpeg", quality: 80 });
  console.log(JSON.stringify({ px }));
} finally {
  await page.close();
}

import { openPage } from "./cdp.mjs";

// Refined midway view candidates: camera at rMid+RO, eye EY, target a+DA at rMid+RI.
const list = process.argv.slice(2).map(Number);
const angles = list.length ? list : [0.65, 0.8, 1.05, 1.2, 2.05, 2.2, 2.35, 3.0, 3.2, 3.95, 4.55];
const RO = 0.7, EY = 3.05, DA = 0.95, RI = 0.0, TY = 2.75;

const page = await openPage("http://127.0.0.1:3003/", { width: 1280, height: 800, port: 3025 });
try {
  await page.waitFor("window.riverwatch && !!window.riverwatch.levelData", 90000);
  await page.sleep(6000);
  await page.evaluate(`window.riverwatch.setView("midway")`);
  await page.sleep(1500);
  const out = await page.evaluate(`(async () => {
    const urls = performance.getEntriesByType("resource").map(e => e.name).filter(n => /three\\.js|three\\.module/.test(n));
    let THREE = null;
    for (const u of urls) { try { THREE = await import(u); if (THREE && THREE.Raycaster) break; } catch (e) {} }
    const rw = window.riverwatch;
    rw.scene.updateMatrixWorld(true);
    const rc = new THREE.Raycaster();
    const R = { x: 7, z: -16, rMid: 18.2 };
    const ring = (a, r) => ({ x: R.x + Math.cos(a) * r, z: R.z + Math.sin(a) * r });
    const res = [];
    for (const a of ${JSON.stringify(angles)}) {
      const p = ring(a, R.rMid + ${RO});
      const t = ring(a + ${DA}, R.rMid + ${RI});
      rw.jump({ x: p.x, y: ${EY}, z: p.z }, { x: t.x, y: ${TY}, z: t.z });
      rw.camera.updateMatrixWorld(true);
      let minD = 999, blocker = null;
      const hits = [];
      for (let ix = -0.85; ix <= 0.86; ix += 0.34) {
        for (let iy = -0.65; iy <= 0.66; iy += 0.32) {
          rc.setFromCamera(new THREE.Vector2(ix, iy), rw.camera);
          const h = rc.intersectObjects(rw.scene.children, true).find(hh => hh.object.isMesh && hh.object.visible && hh.distance > 0.05);
          if (h && h.distance < minD) { minD = h.distance; blocker = { name: h.object.name, parent: h.object.parent && h.object.parent.name, d: +h.distance.toFixed(2) }; }
          hits.push(h ? +h.distance.toFixed(1) : null);
        }
      }
      res.push({ a, minD: +minD.toFixed(2), blocker });
    }
    return JSON.stringify(res);
  })()`);
  console.log(out);
  for (const a of angles) {
    await page.evaluate(`(() => { const R = { x: 7, z: -16, rMid: 18.2 }; const ring = (a, r) => ({ x: R.x + Math.cos(a) * r, z: R.z + Math.sin(a) * r }); const p = ring(${a}, R.rMid + ${RO}); const t = ring(${a} + ${DA}, R.rMid + ${RI}); window.riverwatch.jump({ x: p.x, y: ${EY}, z: p.z }, { x: t.x, y: ${TY}, z: t.z }); })()`);
    await page.sleep(800);
    await page.screenshot(`scratch/m2-${a}.jpg`, { format: "jpeg", quality: 78 });
  }
} finally {
  await page.close();
}

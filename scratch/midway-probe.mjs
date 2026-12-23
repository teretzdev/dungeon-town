import { openPage } from "./cdp.mjs";

const page = await openPage("http://127.0.0.1:3003/", { width: 1280, height: 800, port: 3023 });
try {
  await page.waitFor("window.riverwatch && !!window.riverwatch.levelData", 90000);
  await page.sleep(6000);
  await page.evaluate(`window.riverwatch.setView("midway")`);
  await page.sleep(2500);
  const out = await page.evaluate(`(async () => {
    const urls = performance.getEntriesByType("resource").map(e => e.name).filter(n => /three\\.js|three\\.module/.test(n));
    let THREE = null;
    for (const u of urls) { try { THREE = await import(u); if (THREE && THREE.Raycaster) break; } catch (e) {} }
    if (!THREE) return "no three";
    const rw = window.riverwatch;
    rw.scene.updateMatrixWorld(true);
    const rc = new THREE.Raycaster();
    const pts = [[0,0],[0.3,0.1],[0.6,0.2],[0.8,0.4],[0.5,-0.5],[0.2,-0.2],[-0.2,0.0]];
    const res = [];
    for (const [x,y] of pts) {
      rc.setFromCamera(new THREE.Vector2(x,y), rw.camera);
      const hits = rc.intersectObjects(rw.scene.children, true).filter(h => h.object.isMesh && h.object.visible);
      const h = hits.find(hh => hh.distance > 0.05);
      if (!h) { res.push({x,y,hit:null}); continue; }
      const o = h.object;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      res.push({ x, y, d: +h.distance.toFixed(2), name: o.name, parent: o.parent && o.parent.name, mat: m && (m.name || m.type), color: m && m.color ? m.color.getHexString() : null, pos: h.point.toArray().map(v=>+v.toFixed(2)) });
    }
    // also list objects within 3m of the camera
    const near = [];
    const c = rw.camera.position;
    rw.scene.traverse(o => {
      if (!o.isMesh || !o.visible) return;
      let p = o; while (p) { if (!p.visible) return; p = p.parent; }
      if (!o.geometry) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const bs = o.geometry.boundingSphere; if (!bs) return;
      const wc = bs.center.clone().applyMatrix4(o.matrixWorld);
      const d = wc.distanceTo(c);
      if (d < bs.radius + 3.5) {
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        near.push({ d: +(d).toFixed(2), r: +bs.radius.toFixed(2), name: o.name, parent: o.parent && o.parent.name, mat: m && (m.name || m.type), color: m && m.color ? m.color.getHexString() : null });
      }
    });
    near.sort((a,b)=>a.d-b.d);
    return JSON.stringify({ res, near: near.slice(0, 20) }, null, 1);
  })()`);
  console.log(out);
} finally {
  await page.close();
}

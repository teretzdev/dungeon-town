import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 1440, height: 900 });
const out = {};
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(3000);

  out.clickables = await page.evaluate(`window.riverwatch.clickables.map(o => ({ name: o.name, click: o.userData.click, kick: !!o.userData.kick, kicks: (o.userData.kicks || []).length, lamp: !!o.userData.lamp }))`);
  out.visitors = await page.evaluate(`(() => { const r = window.riverwatch; const grp = r.scene.getObjectByName("visitors"); return { found: !!grp, children: grp ? grp.children.length : 0, live: r.motion.live.length }; })()`);

  // walkers move
  const walkerPos = () => page.evaluate(`(() => { const r = window.riverwatch; const w = r.scene.getObjectByName("visitor-0-0"); return w ? w.position.toArray().map(v => +v.toFixed(2)) : null; })()`);
  const w0 = await walkerPos();
  await page.sleep(1200);
  const w1 = await walkerPos();
  out.walker = { w0, w1 };

  // wheel kick
  const wheelSpeed = async (waitMs) => {
    const a = await page.evaluate(`window.riverwatch.scene.getObjectByName("big-wheel").rotation.z`);
    await page.sleep(waitMs);
    const b = await page.evaluate(`window.riverwatch.scene.getObjectByName("big-wheel").rotation.z`);
    return (b - a) / (waitMs / 1000);
  };
  out.wheelSlow = +(await wheelSpeed(600)).toFixed(2);
  await page.evaluate(`(() => { const r = window.riverwatch; const t = r.clickables.find(o => o.userData.click === "wheel"); r.motion.kick(t.userData.kick, { gain: 8, dur: 6 }); })()`);
  await page.sleep(2400);
  out.wheelFast = +(await wheelSpeed(600)).toFixed(2);

  // tent lamp and grandtop through a real pointer click at a projected point
  const clickPiece = async (kind) => {
    return page.evaluate(`(() => {
      const r = window.riverwatch;
      const target = r.clickables.find(o => o.userData.click === "${kind}");
      if (!target) return { error: "no target" };
      // frame the piece from just outside it, then find a screen ray that hits it
      const THREE = window.__THREE || null;
      return { framed: true };
    })()`);
  };
  // move camera over the carnival and click the "main" tent via screen ray
  out.tentClick = await page.evaluate(`(async () => {
    const THREE = await import("/node_modules/.vite/deps/three.js");
    const r = window.riverwatch;
    const V = r.camera.position.constructor;
    const tent = r.clickables.find(o => o.userData.click === "tent" && o.name === "tent-main");
    const center = new V(-7.4, 5.5, 27.7);
    r.jump(new V(-7.4, 16, 56), center);
    r.camera.position.copy(new V(-7.4, 16, 56));
    r.controls.target.copy(center);
    r.controls.update();
    r.renderer.render(r.scene, r.camera);
    const rc = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    const rect = r.renderer.domElement.getBoundingClientRect();
    let hit = null;
    outer: for (let y = 0.2; y <= 0.8; y += 0.04) {
      for (let x = 0.35; x <= 0.95; x += 0.04) {
        ptr.set(x * 2 - 1, -(y * 2 - 1));
        rc.setFromCamera(ptr, r.camera);
        const hits = rc.intersectObjects(r.clickables, true);
        if (hits.length) {
          let o = hits[0].object;
          while (o && !(o.userData && o.userData.click)) o = o.parent;
          if (o === tent) { hit = { px: rect.left + x * rect.width, py: rect.top + y * rect.height }; break outer; }
        }
      }
    }
    if (!hit) return { hit: null };
    const c = r.renderer.domElement;
    c.dispatchEvent(new PointerEvent("pointerdown", { clientX: hit.px, clientY: hit.py, button: 0, pointerId: 1, bubbles: true }));
    c.dispatchEvent(new PointerEvent("pointerup", { clientX: hit.px, clientY: hit.py, button: 0, pointerId: 1, bubbles: true }));
    return { hit, lamp: +tent.userData.lamp.intensity.toFixed(1) };
  })()`);

  // dusk: fade over ~1.5 s
  const sun = () => page.evaluate(`(() => { const r = window.riverwatch; let s = null; r.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) s = o; }); return { sun: +s.intensity.toFixed(2), mix: +r.dusk.mix.toFixed(2), active: r.dusk.active }; })()`);
  out.duskBefore = await sun();
  await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'n' }))`);
  await page.sleep(350);
  out.dusk350 = await sun();
  await page.sleep(1600);
  out.duskAfter = await sun();
  await page.evaluate(`window.riverwatch.setView("3d"); window.riverwatch.jump(window.riverwatch.camera.position.clone(), window.riverwatch.controls.target.clone());`);
  await page.evaluate(`(() => { const r = window.riverwatch; r.setView("3d"); r.renderer.render(r.scene, r.camera); })()`);
  await page.sleep(1200);
  await page.screenshot("scratch/live-dusk-3d.png");

  // spook view at dusk
  await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.setView("spook"); r.jump(new V(10, 10.6, -16), new V(-5, 5.0, -34)); })()`);
  await page.sleep(1400);
  await page.screenshot("scratch/live-dusk-spook.png");

  // tour advances
  await page.evaluate(`(() => { const r = window.riverwatch; r.setView("3d"); r.startTour(); })()`);
  await page.sleep(400);
  out.tourStart = await page.evaluate(`(() => { const r = window.riverwatch; return { active: r.tour.active, index: r.tour.index, button: document.getElementById("tourPark").textContent, cam: r.camera.position.toArray().map(v => +v.toFixed(0)) }; })()`);
  await page.sleep(6400);
  out.tourNext = await page.evaluate(`(() => { const r = window.riverwatch; return { active: r.tour.active, index: r.tour.index, cam: r.camera.position.toArray().map(v => +v.toFixed(0)) }; })()`);
  await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
  out.tourStopped = await page.evaluate(`(() => { const r = window.riverwatch; return { active: r.tour.active, button: document.getElementById("tourPark").textContent }; })()`);

  // tunnel ride
  await page.evaluate(`(() => { const r = window.riverwatch; r.setView("3d"); r.startRide("tunnel"); })()`);
  await page.sleep(2500);
  out.tunnelMid = await page.evaluate(`(() => { const r = window.riverwatch; return { active: r.ride.active, kind: r.ride.kind, cam: r.camera.position.toArray().map(v => +v.toFixed(1)), button: document.getElementById("rideTunnel").textContent }; })()`);
  await page.screenshot("scratch/live-tunnel-mid.png");
  await page.evaluate(`window.riverwatch.ride.started -= window.riverwatch.ride.course.duration - 1.0`);
  await page.sleep(2200);
  out.tunnelEnd = await page.evaluate(`(() => { const r = window.riverwatch; return { active: r.ride.active, cam: r.camera.position.toArray().map(v => +v.toFixed(1)), fov: r.camera.fov, controls: r.controls.enabled }; })()`);

  // keys: 2 = ring; sound toggle
  await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: '2' }))`);
  await page.sleep(200);
  out.key2 = await page.evaluate(`(() => { const r = window.riverwatch; return { activeView: Object.entries({view3d:document.getElementById("view3d"),viewRing:document.getElementById("viewRing"),viewMidway:document.getElementById("viewMidway"),viewShow:document.getElementById("viewShow"),viewPlan:document.getElementById("viewPlan")}).filter(([k,e]) => e.classList.contains("active")).map(([k]) => k), fov: r.camera.fov }; })()`);
  await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 's' }))`);
  await page.sleep(300);
  out.soundOn = await page.evaluate(`(() => { const r = window.riverwatch; return { on: r.sound.on, button: document.getElementById("soundToggle").textContent }; })()`);
  await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 's' }))`);
  out.soundOff = await page.evaluate(`(() => ({ on: window.riverwatch.sound.on, button: document.getElementById("soundToggle").textContent }))()`);

  out.logs = page.logs.filter((l) => !l.includes("THREE.Clock"));
  console.log(JSON.stringify(out, null, 2));
} catch (e) {
  console.error("FAIL", e);
  console.error("logs", page.logs);
  process.exitCode = 1;
} finally {
  await page.close();
}

import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/");
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(3000);

  // slow motion: read a few moving nodes, wait, read again
  const snap = () =>
    page.evaluate(`(() => {
      const r = window.riverwatch;
      const wheel = r.scene.getObjectByName("big-wheel");
      const roof = r.motion.spins[0] && r.motion.spins[0].node;
      const flag = r.motion.flaps[0] && r.motion.flaps[0].node;
      return { wheel: wheel && wheel.rotation.z, roof: roof && roof.rotation.y, flag: flag && flag.rotation.y, chase: r.scene.getObjectByName("helter-skelter") ? 1 : 0 };
    })()`);
  const a = await snap();
  await page.sleep(1500);
  const b = await snap();
  console.log("motion", JSON.stringify({ before: a, after: b }));

  // ride live: start, wait, check camera moved along, then jump near the end
  const r0 = await page.evaluate(`(() => {
    const r = window.riverwatch;
    r.startRide();
    return { active: r.ride.active, cam: r.camera.position.toArray().map(v => +v.toFixed(1)), fov: r.camera.fov };
  })()`);
  await page.sleep(2000);
  const r1 = await page.evaluate(`(() => {
    const r = window.riverwatch;
    return { active: r.ride.active, cam: r.camera.position.toArray().map(v => +v.toFixed(1)), fov: r.camera.fov, target: r.controls.target.toArray().map(v => +v.toFixed(1)) };
  })()`);
  await page.evaluate(`window.riverwatch.ride.started -= window.riverwatch.ride.course.duration - 1.2`);
  await page.sleep(2500);
  const r2 = await page.evaluate(`(() => {
    const r = window.riverwatch;
    return { active: r.ride.active, cam: r.camera.position.toArray().map(v => +v.toFixed(1)), fov: r.camera.fov, controls: r.controls.enabled };
  })()`);
  console.log("ride", JSON.stringify({ start: r0, after2s: r1, afterEnd: r2 }));

  // dusk live via key: sample the sun over the fade
  const sun = () => page.evaluate(`(() => { const r = window.riverwatch; let s = null; r.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) s = o; }); return { sun: s ? +s.intensity.toFixed(2) : null, dusk: r.dusk.active }; })()`);
  const d0 = await sun();
  await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'n' }))`);
  await page.sleep(300);
  const d1 = await sun();
  await page.sleep(1800);
  const d2 = await sun();
  console.log("dusk", JSON.stringify({ day: d0, at300ms: d1, at2100ms: d2 }));

  console.log("logs", JSON.stringify(page.logs.filter((l) => !l.includes("THREE.Clock"))));
} finally {
  await page.close();
}

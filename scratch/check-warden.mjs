import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 1200, height: 760, port: 9352 });
const out = {};
const jump = (px, py, pz, tx, ty, tz) =>
  page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.setView("3d"); r.jump(new V(${px},${py},${pz}), new V(${tx},${ty},${tz})); r.camera.fov = 42; r.camera.updateProjectionMatrix(); r.scene.fog.near = 80; r.scene.fog.far = 520; })()`);
const clickAt = async (x, y) => {
  await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await page.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
  await page.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
};
const snap = (name) => page.screenshot(`scratch/${name}.jpg`, { format: "jpeg", quality: 78 });
const wardenPoint = () =>
  page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; const e = r.expansion; const p = e.wardenGroup.localToWorld(new V(0, 6.6, 0)); const q = p.clone().project(r.camera); const rect = r.renderer.domElement.getBoundingClientRect(); return { x: rect.left + (q.x * 0.5 + 0.5) * rect.width, y: rect.top + (-q.y * 0.5 + 0.5) * rect.height }; })()`);
const info = () =>
  page.evaluate(`(() => { const e = window.riverwatch.expansion; const s = e.state; return {
    hp: s.wardenHp, hits: s.wardenHits, swings: s.wardenSwings, broken: s.wardenSmashed,
    note: document.getElementById("note").textContent,
    quest: document.getElementById("quest").textContent,
    tilt: +e.wardenGroup.rotation.z.toFixed(2), tiltY: +e.wardenGroup.position.y.toFixed(2),
    klowns: e.klownStatus(),
  }; })()`);
const brief = (s) => s && ({
  hp: s.hp, hits: s.hits, swings: s.swings, broken: s.broken, tilt: s.tilt, tiltY: s.tiltY,
  note: s.note, quest: s.quest,
  panicked: s.klowns.filter((k) => k.panicked).length,
  modes: [...new Set(s.klowns.map((k) => k.mode))],
  pos: s.klowns.map((k) => [k.x, k.z]),
});

try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(3500);
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await page.sleep(300);
  // queue roller values: d20 = 1 + floor(value * 20), so 0.55 = 12, 0.2 = 5, 0 = 1
  const rollQueue = (vals) => page.evaluate(`(() => { const q = ${JSON.stringify(vals)}; let i = 0; window.riverwatch.expansion.setRoller(() => q[Math.min(i++, q.length - 1)]); })()`);
  const baseY = await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; return +r.expansion.gateGroup.getWorldPosition(new V()).y.toFixed(2); })()`);
  out.info = await page.evaluate(`window.riverwatch.expansion.info.wardenHead`);
  out.morale = await page.evaluate(`window.riverwatch.expansion.info.morale`);

  await jump(-4, baseY + 11, 53, -18.5, baseY + 5.6, 44);
  await page.sleep(1100);

  // 0. a missed attack (d20 = 5 vs AC 12): no damage, no save, no panic
  await rollQueue([0.2]);
  let w = await wardenPoint();
  await clickAt(w.x, w.y);
  await page.sleep(400);
  out.miss = brief(await info());

  // 1. hit 1 (attack 12 vs AC 12) with every save failing: all six klowns panic and run for the doors
  await rollQueue([0.55, 0, 0, 0, 0, 0, 0]);
  w = await wardenPoint();
  await clickAt(w.x, w.y);
  await page.sleep(400);
  out.hit1 = brief(await info());
  await page.sleep(1300);
  out.hit1Later = brief(await info());
  await snap("wd-hit1");

  // 2. no exit open: panicked klowns charge the viewer instead
  await jump(-18.5, baseY + 6, 43, -18.5, baseY + 2, 45);
  await page.sleep(700);
  await page.evaluate(`window.riverwatch.expansion.setExitsAvailable(false)`);
  await page.sleep(1400);
  out.noExit = brief(await info());
  out.noExitDist = await page.evaluate(`window.riverwatch.expansion.klownStatus().map((k) => +Math.hypot(k.x + 18.5, k.z - 43).toFixed(1))`);
  await page.sleep(900);
  out.noExitDistLater = await page.evaluate(`window.riverwatch.expansion.klownStatus().map((k) => +Math.hypot(k.x + 18.5, k.z - 43).toFixed(1))`);
  await snap("wd-noexit");

  // 3. exits back, every save succeeds: the turn-end repeat save ends the panic
  await jump(-4, baseY + 11, 53, -18.5, baseY + 5.6, 44);
  await page.sleep(700);
  await page.evaluate(`(() => { const e = window.riverwatch.expansion; e.setExitsAvailable(true); e.setRoller(() => 0.99); })()`);
  await page.sleep(6800);
  out.repeatSave = brief(await info());

  // 4. hit 2 with saves succeeding: the head leans, no one panics
  await rollQueue([0.55, 0.99, 0.99, 0.99, 0.99, 0.99, 0.99]);
  w = await wardenPoint();
  await clickAt(w.x, w.y);
  await page.sleep(500);
  out.hit2 = brief(await info());

  // 5. hit 3 with saves failing: the head breaks and all six panic again
  await rollQueue([0.55, 0, 0, 0, 0, 0, 0]);
  w = await wardenPoint();
  await clickAt(w.x, w.y);
  await page.sleep(700);
  out.hit3 = brief(await info());
  await snap("wd-broken");

  // 6. a broken head takes no more hits
  w = await wardenPoint();
  await clickAt(w.x, w.y);
  await page.sleep(300);
  out.hit4 = brief(await info());

  out.logs = page.logs.filter((l) => !l.includes("THREE.Clock"));
  console.log(JSON.stringify(out, null, 2));
} catch (e) {
  console.error("FAIL", e, page.logs);
  process.exitCode = 1;
} finally {
  await page.close();
}

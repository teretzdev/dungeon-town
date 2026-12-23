import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 1200, height: 760, port: 9351 });
const out = {};
const jump = (px, py, pz, tx, ty, tz) =>
  page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; r.setView("3d"); r.jump(new V(${px},${py},${pz}), new V(${tx},${ty},${tz})); r.camera.fov = 42; r.camera.updateProjectionMatrix(); r.scene.fog.near = 80; r.scene.fog.far = 520; })()`);
const project = (x, y, z) =>
  page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; const p = new V(${x},${y},${z}).project(r.camera); const rect = r.renderer.domElement.getBoundingClientRect(); return { x: rect.left + (p.x * 0.5 + 0.5) * rect.width, y: rect.top + (-p.y * 0.5 + 0.5) * rect.height, z: p.z }; })()`);
const clickAt = async (x, y) => {
  await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await page.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
  await page.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
};
const snap = (name) => page.screenshot(`scratch/${name}.jpg`, { format: "jpeg", quality: 78 });
const status = () =>
  page.evaluate(`(() => { const r = window.riverwatch; const e = r.expansion; const s = e.state; return {
    hasKey: s.hasKey, unlocked: s.gateUnlocked, open: s.gateOpen, attempts: s.attempts,
    warden: s.wardenSmashed, gate: e.gateStatus(),
    note: document.getElementById("note").textContent,
    quest: document.getElementById("quest").textContent,
    puzzleOpen: !document.getElementById("gatePuzzle").hidden,
    puzzleStatus: document.getElementById("gatePuzzleStatus").textContent,
    lockVisible: e.gateGroup.getObjectByName("gate-lock").visible,
    stashVisible: e.stashGroup.visible,
    teethVisible: e.teethBar.visible,
    keyVisible: e.keyGroup.visible,
  }; })()`);
try {
  await page.waitFor("!!window.riverwatch");
  await page.sleep(3500);
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await page.sleep(300);

  out.build = await page.evaluate(`(() => { const r = window.riverwatch; const e = r.expansion; const V = r.camera.position.constructor; const baseY = e.gateGroup.getWorldPosition(new V()).y; return {
    baseY: +baseY.toFixed(2),
    clicks: r.clickables.reduce((m, o) => { const key = o.userData.click; m[key] = (m[key] || 0) + 1; return m; }, {}),
    klowns: e.klownGroup.children.map((g) => ({ name: g.name, h: +(g.scale.x * 3.74).toFixed(2) })),
    shop: !!e.teacupGroup, shopChildren: e.teacupGroup.children.length,
    warden: !!e.wardenGroup, info: e.info,
  }; })()`);
  const baseY = out.build.baseY;

  // 1. shop view (day), click it, then dusk
  await jump(-29, 8, 31, -42, 3.2, 43);
  await page.sleep(900);
  await snap("ri-teacup-day");
  const shopPt = await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; const e = r.expansion; const p = e.teacupGroup.localToWorld(new V(0, 6.2, 2.9)); const q = p.clone().project(r.camera); const rect = r.renderer.domElement.getBoundingClientRect(); return { x: rect.left + (q.x * 0.5 + 0.5) * rect.width, y: rect.top + (-q.y * 0.5 + 0.5) * rect.height }; })()`);
  await clickAt(shopPt.x, shopPt.y);
  await page.sleep(350);
  out.shopClick = await page.evaluate(`document.getElementById("note").textContent`);
  await page.evaluate(`window.riverwatch.setDusk(true, { instant: true })`);
  await page.sleep(900);
  await snap("ri-teacup-dusk");
  await page.evaluate(`window.riverwatch.setDusk(false, { instant: true })`);

  // 2. locked gate click opens the riddle panel
  await jump(-18.5, baseY + 7, 27, -18.5, baseY + 4.2, 38.5);
  await page.sleep(1100);
  const g = await project(-18.5, baseY + 3.8, 37.3);
  await clickAt(g.x, g.y);
  await page.sleep(400);
  out.riddleOpen = await status();
  await jump(-3, baseY + 12, 29, -16.5, baseY + 3.4, 40);
  await page.sleep(1100);
  await snap("ri-riddle");

  // 3. wrong answer trips the teeth trap
  await page.evaluate(`document.querySelector('#gatePuzzle [data-answer="A klown"]').click()`);
  await page.sleep(300);
  out.wrong = await status();
  await snap("ri-trap");
  await page.evaluate(`window.riverwatch.expansion.state.lockedUntil = 0`);

  // 4. right answer without the key does not open it
  await page.evaluate(`document.querySelector('#gatePuzzle [data-answer="The key"]').click()`);
  await page.sleep(200);
  out.answerNoKey = await status();

  // 5. bad pick trips the trap again
  await page.evaluate(`document.getElementById("gatePick").click()`);
  await page.sleep(200);
  out.pick = await status();
  await page.evaluate(`window.riverwatch.expansion.state.lockedUntil = 0`);

  // 6. take the key under the big top
  await jump(32.0, 4.2, 25.8, 34.1, 2.4, 23.2);
  await page.sleep(800);
  const k = await project(34.1, 3.0, 23.2);
  await clickAt(k.x, k.y);
  await page.sleep(350);
  out.keyClick = await status();

  // 7. back to the gate, answer "The key": it opens and shows the stash
  await jump(-18.5, baseY + 7, 27, -18.5, baseY + 4.2, 38.5);
  await page.sleep(1100);
  const g2 = await project(-18.5, baseY + 3.8, 37.3);
  await clickAt(g2.x, g2.y);
  await page.sleep(400);
  await page.evaluate(`document.querySelector('#gatePuzzle [data-answer="The key"]').click()`);
  await page.sleep(1600);
  out.unlocked = await status();
  await jump(-3, baseY + 12, 29, -16.5, baseY + 3.4, 40);
  await page.sleep(1100);
  await snap("ri-gate-open");

  // 8. click the open gate again: hidden mechanism seals it with barred teeth
  await jump(-18.5, baseY + 7, 27, -18.5, baseY + 4.2, 38.5);
  await page.sleep(1100);
  const leafPt = await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; const e = r.expansion; const p = e.gateGroup.localToWorld(new V(2.24, 2.2, 0.95)); const q = p.clone().project(r.camera); const rect = r.renderer.domElement.getBoundingClientRect(); return { x: rect.left + (q.x * 0.5 + 0.5) * rect.width, y: rect.top + (-q.y * 0.5 + 0.5) * rect.height }; })()`);
  await clickAt(leafPt.x, leafPt.y);
  await page.sleep(900);
  out.sealed = await status();
  await jump(-3, baseY + 12, 29, -16.5, baseY + 3.4, 40);
  await page.sleep(1100);
  await snap("ri-gate-sealed");
  await page.evaluate(`window.riverwatch.expansion.state.sealedUntil = Date.now() - 1`);
  await page.sleep(1200);
  out.resealed = await status();

  // 9. smash the warden head: klowns panic and stampede for the doors
  await jump(-4, baseY + 11, 53, -18.5, baseY + 5.6, 44);
  await page.sleep(900);
  await snap("ri-klowns");
  out.klownsBefore = await page.evaluate(`window.riverwatch.expansion.klownGroup.children.map((g) => [+g.position.x.toFixed(1), +g.position.z.toFixed(1)])`);
  const w = await page.evaluate(`(() => { const r = window.riverwatch; const V = r.camera.position.constructor; const e = r.expansion; const p = e.wardenGroup.localToWorld(new V(0, 6.6, 0)); const q = p.clone().project(r.camera); const rect = r.renderer.domElement.getBoundingClientRect(); return { x: rect.left + (q.x * 0.5 + 0.5) * rect.width, y: rect.top + (-q.y * 0.5 + 0.5) * rect.height, world: p.toArray().map((v) => +v.toFixed(1)) }; })()`);
  out.wardenPoint = w;
  await clickAt(w.x, w.y);
  await page.sleep(500);
  out.wardenClick = await status();
  await page.sleep(3500);
  out.klownsAfter = await page.evaluate(`window.riverwatch.expansion.klownGroup.children.map((g) => [+g.position.x.toFixed(1), +g.position.z.toFixed(1)])`);
  out.wardenTilt = await page.evaluate(`(() => { const g = window.riverwatch.expansion.wardenGroup; return { rz: +g.rotation.z.toFixed(2), y: +g.position.y.toFixed(2) }; })()`);
  await snap("ri-klowns-panic");

  out.logs = page.logs.filter((l) => !l.includes("THREE.Clock"));
  console.log(JSON.stringify(out, null, 2));
} catch (e) {
  console.error("FAIL", e, page.logs);
  process.exitCode = 1;
} finally {
  await page.close();
}

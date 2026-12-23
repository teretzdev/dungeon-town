import { openPage } from "./cdp.mjs";

const port = 3019;
const page = await openPage("http://localhost:3003/new-level.html", { width: 1440, height: 1100, port });
const out = { chips: [], walk: {}, click3d: {} };

const travelText = () => page.evaluate(`document.getElementById('nlTravel')?.textContent || ''`);
const selectedRoom = () => page.evaluate(`window.__sel || (document.querySelector('.nl-marker.on .nl-marker-num')?.textContent || '')`);

const waitText = async (re, timeout = 20000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const t = await travelText();
    if (re.test(t)) return t;
    await page.sleep(150);
  }
  return null;
};

try {
  await page.waitFor("!!document.querySelector('#nl3d canvas')", 30000);
  await page.sleep(2600);

  /* 1. every crossing chip starts a ride and arrives at the far room */
  const chips = await page.evaluate(`[...document.querySelectorAll('#nlCrossings .nl-chip')].map((b) => b.title)`);
  for (let i = 0; i < chips.length; i++) {
    const m = chips[i].match(/from room (\d+) to room (\d+)/);
    const to = m[2];
    await page.evaluate(`document.querySelectorAll('#nlCrossings .nl-chip')[${i}].click()`);
    const ride = await waitText(/^Riding /, 1500);
    const arr = await waitText(new RegExp(`Arrived at room ${to}:`), 20000);
    await page.sleep(250);
    const sel = await selectedRoom();
    out.chips.push({ i, title: chips[i], started: !!ride, arrived: !!arr, selected: sel, ok: !!ride && !!arr && sel === to });
    await page.sleep(300);
  }

  /* 2. click a crossing badge in the 3D view to ride it */
  await page.evaluate(`document.querySelectorAll('.nl-marker')[0].click()`);
  await page.sleep(400);
  await page.evaluate(`document.querySelector('.nl-views [data-view="overview"]').click()`);
  await page.sleep(2600);
  const rect = await page.evaluate(`(() => { const r = document.querySelector('#nl3d canvas').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
  // world midpoint of the Gate Walk crossing (rooms 1-3), at the floating badge height
  const P = [-11.69, 4.6, 14.08];
  const C = [8, 82, 116];
  const T = [0, 2, 10];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = norm(sub(T, C));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const d = sub(P, C);
  const depth = dot(d, f);
  const tan = Math.tan((46 * Math.PI) / 360);
  const nx = dot(d, r) / (depth * tan * (rect.w / rect.h));
  const ny = dot(d, u) / (depth * tan);
  const px = rect.x + (nx * 0.5 + 0.5) * rect.w;
  const py = rect.y + (1 - (ny * 0.5 + 0.5)) * rect.h;
  const click = async (x, y) => {
    await page.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await page.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  };
  await click(px, py);
  const ride3d = await waitText(/^Riding /, 1500);
  const arr3d = await waitText(/Arrived at room (\d+):/, 20000);
  await page.sleep(250);
  out.click3d = { px: Math.round(px), py: Math.round(py), ride: ride3d, arrived: arr3d, selected: await selectedRoom() };
  out.click3d.ok = !!ride3d && /Arrived at room 3:/.test(arr3d || "");

  /* 3. walk the whole 18-step route */
  await page.evaluate(`document.querySelector('.nl-views [data-view="overview"]').click()`);
  await page.sleep(1500);
  const seen = [];
  await page.evaluate(`document.getElementById('nlPlay').click()`);
  const t0 = Date.now();
  let end = null;
  while (Date.now() - t0 < 150000) {
    const t = await travelText();
    const sel = await selectedRoom();
    if (sel && seen[seen.length - 1] !== sel) seen.push(sel);
    if (/End of the walk: room /.test(t)) { end = t; break; }
    await page.sleep(120);
  }
  const btn = await page.evaluate(`document.getElementById('nlPlay').textContent`);
  out.walk = { seen: seen.join(","), end, btn, seconds: Math.round((Date.now() - t0) / 1000) };
  out.walk.ok = seen.join(",") === "1,3,6,3,1,2,4,8,4,2,5,2,1,3,7,10,7,9" && /room 9/.test(end || "");

  out.logs = page.logs.filter((l) => !l.includes("THREE.Clock"));
  console.log(JSON.stringify(out, null, 2));
  const allOk = out.chips.every((c) => c.ok) && out.click3d.ok && out.walk.ok && out.logs.length === 0;
  console.log("ALL_OK=" + allOk);
} finally {
  await page.close();
}

import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const URL = process.argv[2] || "http://127.0.0.1:5217/play.html";
const OUT = process.argv[3] || "scratch";
const PORT = 9336;
const profile = mkdtempSync(join(tmpdir(), "cdp-play-"));
const chrome = spawn(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  [
    "--headless=new",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    "--window-size=1280,720",
    "--no-first-run",
    "--disable-extensions",
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    "--use-angle=d3d11",
    "about:blank",
  ],
  { stdio: "ignore" }
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWs() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error("no CDP target");
}

const ws = new WebSocket(await getWs());
await new Promise((r, j) => {
  ws.onopen = r;
  ws.onerror = j;
});
let seq = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) p.reject(new Error(JSON.stringify(m.error)));
    else p.resolve(m.result);
  }
};
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}
async function evaluate(expression) {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
async function shot(name) {
  const r = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, name), Buffer.from(r.data, "base64"));
  console.log("saved", name);
}
const key = (type, code, k, vk) =>
  send("Input.dispatchKeyEvent", {
    type,
    code,
    key: k,
    windowsVirtualKeyCode: vk,
    nativeVirtualKeyCode: vk,
  });

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: URL });
await sleep(4000);
const state = () =>
  evaluate(
    `(() => { const d = window.__playDebug; return { obj: document.getElementById('hudObj').textContent, room: document.getElementById('hudRoom').textContent, note: document.getElementById('hudNote').textContent, touch: getComputedStyle(document.getElementById('touch')).display, x: +d.p.x.toFixed(2), y: +d.p.y.toFixed(2), z: +d.p.z.toFixed(2), grounded: d.p.grounded }; })()`
  );
console.log("spawn:", JSON.stringify(await state()));
await shot("play-spawn.png");

// Walk to room 2: Shift + W
await key("keyDown", "ShiftLeft", "Shift", 16);
await key("keyDown", "KeyW", "w", 87);
await sleep(1600);
console.log("on plank:", JSON.stringify(await state()));
await shot("play-plank.png");
await sleep(1800);
await key("keyUp", "KeyW", "w", 87);
await key("keyUp", "ShiftLeft", "Shift", 16);
await sleep(500);
console.log("after walk:", JSON.stringify(await state()));
await shot("play-room2.png");

// Touch viewport on a fresh load (spawn view)
await send("Page.navigate", { url: URL });
await sleep(3500);
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 760, deviceScaleFactor: 2, mobile: true });
await sleep(1500);
console.log("narrow:", JSON.stringify(await state()));
await shot("play-touch.png");

ws.close();
chrome.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}

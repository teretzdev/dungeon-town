import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const URL = "http://127.0.0.1:5217/play.html";
const PORT = 9337;
const profile = mkdtempSync(join(tmpdir(), "cdp-fall-"));
const chrome = spawn(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--window-size=1280,720", "--no-first-run", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11", "about:blank"],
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
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0;
const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); } };
function send(method, params = {}) { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((resolve, reject) => pending.set(id, { resolve, reject })); }
async function evaluate(expression) { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; }
async function shot(name) { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(join("scratch", name), Buffer.from(r.data, "base64")); console.log("saved", name); }
const key = (type, code, k, vk) => send("Input.dispatchKeyEvent", { type, code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
const state = () => evaluate(`(() => { const d = window.__playDebug; return { obj: document.getElementById('hudObj').textContent.slice(0, 40), room: document.getElementById('hudRoom').textContent, note: document.getElementById('hudNote').textContent, x: +d.p.x.toFixed(2), y: +d.p.y.toFixed(2), z: +d.p.z.toFixed(2), grounded: d.p.grounded }; })()`);

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: URL });
await sleep(4000);

// walk south past the plank into room 2 and to its south edge
await key("keyDown", "KeyW", "w", 87);
await sleep(5000);
console.log("walking:", JSON.stringify(await state()));
await sleep(3400);
console.log("at room2 south edge:", JSON.stringify(await state()));
await shot("play-edge.png");

// jump while holding W to leave the island
await key("keyDown", "Space", " ", 32);
await key("keyUp", "Space", " ", 32);
await sleep(350);
console.log("airborne:", JSON.stringify(await state()));
await shot("play-air.png");
await sleep(1200);
console.log("after fall:", JSON.stringify(await state()));
await shot("play-reset.png");
await key("keyUp", "KeyW", "w", 87);
await sleep(800);
console.log("settled:", JSON.stringify(await state()));
await shot("play-reset.png");
ws.close();
chrome.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}

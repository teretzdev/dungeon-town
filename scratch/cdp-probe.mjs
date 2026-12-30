import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const URL = "http://127.0.0.1:5217/play.html";
const PORT = 9335;
const profile = mkdtempSync(join(tmpdir(), "cdp-probe-"));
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
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.method === "Runtime.exceptionThrown") { console.log("EXC:", JSON.stringify(m.params.exceptionDetails).slice(0, 900)); } if (m.method === "Runtime.consoleAPICalled") { console.log("CONSOLE:", m.params.type, (m.params.args||[]).map(a=>a.value||a.description).join(" ").slice(0,300)); } if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); } };
function send(method, params = {}) { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((resolve, reject) => pending.set(id, { resolve, reject })); }
async function evaluate(expression) { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; }
const key = (type, code, k, vk) => send("Input.dispatchKeyEvent", { type, code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
await send("Page.enable");
await send("Runtime.enable");
await send("Page.navigate", { url: URL });
await sleep(4000);
console.log("fps:", JSON.stringify(await evaluate(`new Promise((res)=>{let n=0;const t0=performance.now();const tick=()=>{n++; if(performance.now()-t0>2000) res({frames:n, ms:Math.round(performance.now()-t0)}); else requestAnimationFrame(tick);}; requestAnimationFrame(tick);})`)));
console.log("probe:", JSON.stringify(await evaluate(`(() => { const d = window.__playDebug; if (!d) return 'no debug'; return { p: { ...d.p }, g: [d.groundHeight(-18.98, 7.27), d.groundHeight(-18.98, 7.28), d.groundHeight(-18.98, 5), d.groundHeight(-18.98, 7.0), d.groundHeight(-18.92, -2.49), d.groundHeight(-18.92, -3)], plank: { sx: d.plank.start.x, sz: d.plank.start.z, ex: d.plank.end.x, ez: d.plank.end.z, gap: d.plank.gap } }; })()`)));
await key("keyDown", "KeyW", "w", 87);
for (let i = 0; i < 1; i++) {
  await sleep(800);
  console.log("t+" + ((i + 1) * 0.8).toFixed(1), JSON.stringify(await evaluate(`(() => { const d = window.__playDebug; return { x: +d.p.x.toFixed(2), y: +d.p.y.toFixed(2), z: +d.p.z.toFixed(2), yaw: +d.p.yaw.toFixed(2), grounded: d.p.grounded, obj: document.getElementById('hudObj').textContent.slice(0, 30) }; })()`)));
}
await key("keyUp", "KeyW", "w", 87);
ws.close();
chrome.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}

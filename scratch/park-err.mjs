import { openPage } from "./cdp.mjs";

const port = 3017;
const page = await openPage("http://localhost:3003/", { width: 1280, height: 800, port });
try {
  await page.sleep(15000);
  const state = await page.evaluate(`({ ready: !!window.riverwatch, title: document.title, body: document.body.innerText.slice(0, 300) })`);
  console.log(JSON.stringify({ state, logs: page.logs.slice(0, 12) }, null, 2));
} finally {
  await page.close();
}

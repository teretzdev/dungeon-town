import { openPage } from "./cdp.mjs";

const page = await openPage("http://localhost:3003/", { width: 1280, height: 800, port: 3014 });
try {
  await page.waitFor("window.riverwatch && !!window.riverwatch.levelData", 60000);
  const info = await page.evaluate(`(() => {
    const link = document.querySelector('a.new-level-link');
    const d = window.riverwatch.levelData.draftLevel;
    return {
      link: link ? { href: link.getAttribute('href'), text: link.textContent } : null,
      draft: d ? { format: d.format, status: d.status, rooms: d.rooms.length, scenes: d.scenes.length, route: d.route.length } : null,
    };
  })()`);
  console.log(JSON.stringify({ info, logs: page.logs }, null, 2));
} finally {
  await page.close();
}

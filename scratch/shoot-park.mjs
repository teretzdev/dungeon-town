import { openPage } from "./cdp.mjs";

const page = await openPage("http://127.0.0.1:3003/", { width: 1280, height: 800, port: 3021 });
try {
  await page.waitFor("window.riverwatch && !!window.riverwatch.levelData", 90000);
  await page.sleep(6000);
  const info = await page.evaluate(`(() => {
    const rw = window.riverwatch;
    const l = document.querySelector("a.new-level-link");
    const d = rw.levelData.draftLevel;
    return {
      link: l ? { href: l.getAttribute("href"), text: l.textContent.trim() } : null,
      draft: d ? { status: d.status, rooms: d.rooms.length, scenes: d.scenes.length, route: d.route.length } : null,
      dusk: rw.dusk && rw.dusk.active !== undefined ? rw.dusk.active : null,
    };
  })()`);
  console.log(JSON.stringify(info));

  const shot = async (name) => {
    await page.sleep(2500);
    await page.screenshot(`scratch/${name}.jpg`, { format: "jpeg", quality: 82 });
  };

  await page.evaluate(`window.riverwatch.setView("3d")`);
  await shot("park-day-3d");
  await page.evaluate(`window.riverwatch.setDusk(true)`);
  await shot("park-dusk-3d");
  await page.evaluate(`window.riverwatch.setDusk(false)`);
  await page.evaluate(`window.riverwatch.setView("show")`);
  await shot("park-day-show");
  await page.evaluate(`window.riverwatch.setView("midway")`);
  await shot("park-day-midway");
  await page.evaluate(`window.riverwatch.setView("ring")`);
  await shot("park-day-ring");
  // open the HUD to see the new-level link
  await page.evaluate(`window.riverwatch.setView("3d"); document.querySelector(".hud")?.classList.remove("collapsed");`);
  const hud = await page.evaluate(`(() => { const l = document.querySelector("a.new-level-link"); const r = l && l.getBoundingClientRect(); return JSON.stringify({ link: l ? l.textContent.trim() : null, rect: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null, visible: !!(l && r.width > 0 && r.height > 0) }); })()`);
  console.log("HUD", hud);
  await shot("park-day-hud");
  console.log("LOGS", JSON.stringify(page.logs));
} finally {
  await page.close();
}

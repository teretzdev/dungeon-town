import { NEW_LEVEL } from "../src/newLevel.js";
import { layoutRooms, roomViews, SCALE } from "../src/newLevelBuild.js";

const rooms = layoutRooms();
const views = roomViews(rooms);
for (const r of rooms) {
  const base = Math.atan2(r.wx - rooms.reduce((s, q) => s + q.wx, 0) / rooms.length, r.wz - rooms.reduce((s, q) => s + q.wz, 0) / rooms.length);
  let bestClear = 0;
  for (let deg = -90; deg <= 90; deg += 15) {
    const a = base + (deg * Math.PI) / 180;
    const ux = Math.sin(a), uz = Math.cos(a);
    let clear = 60;
    for (let t = Math.max(r.hx, r.hz); t <= 60; t += 0.5) {
      const px = r.wx + ux * t, pz = r.wz + uz * t;
      let hit = false;
      for (const o of rooms) {
        if (o === r) continue;
        if (o.shape === "circle") { if (Math.hypot(px - o.wx, pz - o.wz) < o.hx + 2.5) hit = true; }
        else if (Math.abs(px - o.wx) < o.hx + 2.5 && Math.abs(pz - o.wz) < o.hz + 2.5) hit = true;
        if (hit) break;
      }
      if (hit) { clear = t; break; }
    }
    bestClear = Math.max(bestClear, clear);
  }
  const v = views.get(r.id);
  console.log(`room ${r.id} ${r.shape} hx=${r.hx.toFixed(1)} hz=${r.hz.toFixed(1)} maxClear=${bestClear.toFixed(1)} dist=${v.dist.toFixed(1)} up=${v.up.toFixed(1)}`);
}

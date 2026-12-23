import { layoutRooms, roomViews } from "../src/newLevelBuild.js";
const rooms = layoutRooms();
const views = roomViews(rooms);
for (const r of rooms) {
  const v = views.get(r.id);
  console.log(r.id, "wx", r.wx.toFixed(1), "wz", r.wz.toFixed(1), "out", v.x.toFixed(2), v.z.toFixed(2), "dist", v.dist.toFixed(1), "up", v.up.toFixed(1));
}

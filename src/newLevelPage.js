import mapUrl from "../worldsmith/maps/riverwatch-scrapring-klown-keep-run.png?url";
import { NEW_LEVEL, roomById, sceneById, crossingFor } from "./newLevel.js";
import { createNewLevelView } from "./newLevelBuild.js";

let view;

const SCENE_COLOURS = { 1: "#ffd24a", 2: "#ff8a3d", 3: "#22e6ff", 4: "#ff2fb4", 5: "#a6ff3d" };

const h = (tag, attrs = {}, children = []) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("data-")) node.setAttribute(k, v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const child of [].concat(children).flat(Infinity)) {
    if (child === undefined || child === null || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
};

const { w: IW, h: IH } = NEW_LEVEL.image;
const pct = (v, total) => `${((v / total) * 100).toFixed(2)}%`;

/* ------------------------------------------------------------ the lede */

const lede = document.getElementById("nlLede");
lede.textContent = `${NEW_LEVEL.tagline} A new 3D level built from the live WorldSmith session (5 scenes) and the live WorldSmith procgen map (10 rooms). The rooms are groups of buildings on islands in a spiked pit. You cannot walk between them: every link is a crossing — planks, spring pads, a funhouse tube, a coaster track or a service chute. Each island has fences with a door frame and sign at every crossing. Status: draft-unapproved. The built park does not change.`;

/* ------------------------------------------------------- the map toggle */

const mapPanel = document.getElementById("nlMapPanel");
const mapToggle = document.getElementById("nlMapToggle");
mapToggle?.addEventListener("click", () => {
  const show = mapPanel.hidden;
  mapPanel.hidden = !show;
  mapToggle.classList.toggle("on", show);
  mapToggle.setAttribute("aria-pressed", String(show));
});

/* --------------------------------------------------------------- the map */

const mapWrap = document.getElementById("nlMap");
const mapImg = h("img", { class: "nl-map-img", src: mapUrl, alt: "WorldSmith procgen map: ten numbered rooms, rooms 7, 8 and 9 round, entry stairs at room 1", draggable: "false" });
mapWrap.append(mapImg);

const markers = new Map();
for (const room of NEW_LEVEL.rooms) {
  const colour = SCENE_COLOURS[room.scene];
  const marker = h(
    "button",
    {
      type: "button",
      class: "nl-marker",
      title: `Room ${room.id} · ${room.title}`,
      "aria-label": `Room ${room.id}: ${room.title}. Scene ${room.scene}.`,
      style: `left:${pct(room.x, IW)};top:${pct(room.y, IH)};--sc:${colour}`,
      onclick: () => selectRoom(room.id),
    },
    [h("span", { class: "nl-marker-scene", text: `S${room.scene}` }), h("span", { class: "nl-marker-num", text: String(room.id) })],
  );
  mapWrap.append(marker);
  markers.set(room.id, marker);
}

const legend = document.getElementById("nlLegend");
legend.append(
  h("span", { text: "Marker: room number and scene (S1–S5)." }),
  ...NEW_LEVEL.scenes.map((s) => h("span", { class: "nl-legend-item", style: `--sc:${SCENE_COLOURS[s.id]}` }, [h("i", {}), `Scene ${s.id}`])),
  h("span", { text: `Map: ${NEW_LEVEL.source.mapTitle} · ${NEW_LEVEL.source.mapSettings.layout} · rooms ${NEW_LEVEL.source.mapSettings.rooms} · ${NEW_LEVEL.source.mapSettings.circularChance} round rooms.` }),
);

/* --------------------------------------------------------- room details */

const roomCard = document.getElementById("nlRoom");

function selectRoom(id) {
  const room = roomById(id);
  view?.focusRoom(id);
  for (const [rid, m] of markers) {
    m.classList.toggle("on", rid === id);
    m.setAttribute("aria-pressed", String(rid === id));
  }
  const colour = SCENE_COLOURS[room.scene];
  const scene = sceneById(room.scene);
  roomCard.replaceChildren(
    h("p", { class: "nl-eyebrow", style: `color:${colour}`, text: `Room ${room.id} · ${room.role}` }),
    h("h2", { text: room.title }),
    h("p", { class: "nl-small" }, [
      `${room.shape === "circle" ? "Round room" : "Square room"}. Joined to `,
      ...room.links.map((n, i) => {
        const linkRoom = roomById(n);
        return [
          i ? ", " : "",
          h("button", { type: "button", class: "nl-chip", onclick: () => selectRoom(n), text: `room ${n} · ${linkRoom.title}` }),
        ];
      }),
      ".",
    ]),
    h("p", { class: "nl-small" }, ["Part of ", h("a", { href: `#scene-${scene.id}`, text: `Scene ${scene.id}: ${scene.title}` }), "."]),
    h("ul", { class: "nl-crossings-list" }, room.links.map((n) => {
      const c = crossingFor(room.id, n);
      const other = roomById(n);
      return h("li", {}, [
        h("span", { class: "nl-kind", style: `--sc:${colour}`, text: c.kind }),
        " ",
        h("strong", { text: c.name }),
        ` to room ${n} (${other.title}): ${c.note}`,
      ]);
    })),
    h("ul", { class: "nl-points" }, room.points.map((p) => h("li", { text: p }))),
  );
}

/* ------------------------------------------------------------- the walk */

const walk = document.getElementById("nlWalk");
document.getElementById("nlWalkNote").textContent = `Entry at room ${NEW_LEVEL.entry}. Each step is a link on the map. Branch rooms are walked out and back.`;
NEW_LEVEL.route.forEach((rid, i) => {
  const room = roomById(rid);
  walk.append(
    h("li", {}, [
      h(
        "button",
        { type: "button", class: "nl-walk-btn", style: `--sc:${SCENE_COLOURS[room.scene]}`, onclick: () => selectRoom(rid) },
        [
          h("span", { class: "nl-walk-step", text: String(i + 1) }),
          h("span", { class: "nl-walk-room", text: `Room ${rid}` }),
          h("span", { class: "nl-walk-title", text: room.title }),
          h("span", { class: "nl-walk-scene", text: `S${room.scene}` }),
        ],
      ),
    ]),
  );
});

/* -------------------------------------------------------------- scenes */

const scenesEl = document.getElementById("nlScenes");
scenesEl.append(h("h2", { class: "nl-scenes-head", text: "The five scenes, mapped onto the rooms" }));

const section = (title, items) => (items && items.length ? [h("h4", { text: title }), items] : null);
const list = (items) => h("ul", { class: "nl-list" }, items.map((t) => h("li", { text: t })));

for (const scene of NEW_LEVEL.scenes) {
  const colour = SCENE_COLOURS[scene.id];
  const card = h("article", { class: "nl-scene", id: `scene-${scene.id}`, style: `--sc:${colour}` }, [
    h("header", {}, [
      h("p", { class: "nl-scene-kicker", text: `Scene ${scene.id}` }),
      h("h3", { text: scene.title }),
      h("p", { class: "nl-scene-sub", text: scene.subtitle }),
      h("p", { class: "nl-scene-rooms" }, [
        "Rooms: ",
        ...scene.rooms.map((rid) => {
          const room = roomById(rid);
          return h("button", { type: "button", class: "nl-chip", onclick: () => selectRoom(rid), text: `Room ${rid} · ${room.title}` });
        }),
      ]),
    ]),
    h("p", { class: "nl-objective" }, [h("strong", { text: "Objective. " }), scene.objective]),
    scene.readAloud ? [h("h4", { text: "Set the scene" }), h("blockquote", { class: "nl-read", text: scene.readAloud })] : null,
    scene.features && scene.features.length
      ? [
          h("h4", { text: "Key features" }),
          h(
            "dl",
            { class: "nl-features" },
            scene.features.flatMap((f) => [h("dt", { text: f.name }), h("dd", { text: f.text })]),
          ),
        ]
      : null,
    h("div", { class: "nl-facts" }, [
      section("Monsters", scene.monsters.length ? list(scene.monsters.map((m) => `${m.name} — AC ${m.ac}, HP ${m.hp}`)) : null),
      section("NPCs", scene.npcs.length ? list(scene.npcs) : null),
      section("Traps", scene.traps.length ? list(scene.traps) : null),
      section("Puzzles", scene.puzzles.length ? list(scene.puzzles) : null),
      section("Loot", scene.loot.length ? list(scene.loot) : null),
    ]),
  ]);
  scenesEl.append(card);
}

/* ----------------------------------------------- crossings and 3D view */

const crossingsEl = document.getElementById("nlCrossings");
const KIND_LABEL = { plank: "Planks over pits", spring: "Spring pads", slide: "Funhouse tube", chute: "Service chute", coaster: "Coaster track" };
crossingsEl.append(
  h(
    "span",
    {},
    [
      h("strong", { text: "Crossings (you cannot walk across the pit): " }),
      ...NEW_LEVEL.crossings.map((c, i) => [
        i ? " · " : "",
        h("button", { type: "button", class: "nl-chip", onclick: () => selectRoom(c.from), title: `Rooms ${c.from} to ${c.to}` }, [
          `${KIND_LABEL[c.kind]}: ${c.name} (${c.from}–${c.to})`,
        ]),
      ]),
    ],
  ),
);

document.querySelectorAll(".nl-views [data-view]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nl-views [data-view]").forEach((b) => b.classList.toggle("on", b === btn));
    view?.setView(btn.dataset.view);
  });
});

/* ---------------------------------------------------------------- foot */

const foot = document.getElementById("nlFoot");
foot.append(
  h("p", {
    text: `Sources: WorldSmith session saved as ${NEW_LEVEL.source.session}; WorldSmith procgen map saved as ${NEW_LEVEL.source.mapImage} (${NEW_LEVEL.source.mapTitle}); map notes ${NEW_LEVEL.source.mapNotes}. Both generated live on ${NEW_LEVEL.source.sessionGenerator} and ${NEW_LEVEL.source.mapGenerator} and saved to My Creations.`,
  }),
  h("ul", { class: "nl-list" }, NEW_LEVEL.notes.map((n) => h("li", { text: n }))),
);

selectRoom(NEW_LEVEL.entry);
view = createNewLevelView(document.getElementById("nl3d"), { onSelect: (id) => selectRoom(id) });

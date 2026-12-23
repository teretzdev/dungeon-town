import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const raw = readFileSync("scratch/ws-session-4.txt", "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");

const promptStart = raw.indexOf("A five-scene session set in Riverwatch Scrapring");
const promptEnd = raw.indexOf("Keep sizes strange on purpose.") + "Keep sizes strange on purpose.".length;
const prompt = raw.slice(promptStart, promptEnd).replace(/\n+/g, " ").trim();

const outStart = raw.indexOf("Riverwatch Scrapring: Big-Top Key, Small-Time Terror", promptEnd);
const outEnd = raw.lastIndexOf("WorldSmith Logo");
let out = raw.slice(outStart, outEnd).trim();

// split the copied page text into lines, drop blank runs, keep headings
const lines = out
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l.length > 0);

const sceneHeads = {
  "Scene 1: North Gate Into the Scrapring": 1,
  "Scene 2: The Scrapring Fighting Bowl": 2,
  "Scene 3: Crossing the Midway of Bad Ideas": 3,
  "Scene 4: The Klownlock Gate": 4,
  "Scene 5: Klown Keep and the Lime Warden Head": 5,
};

let md = `# ${lines[0]}

WorldSmith Session output. Saved from worldsmith.io (Session generator, logged in as
JASONJAMES) to My Creations on 2026-12-20 as
"Riverwatch Scrapring: Big-Top Key, Small-Time Terror".
The whole page was expanded and copied, so all five scenes are complete.

## Generator prompt (custom note)

${prompt}

## Session output

`;

// walk the copied lines
let seenTitle = false;
let seenScene = null;
let sceneCount = 0;
let inScenes = false;
const body = [];
const push = (s) => body.push(s);

for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  if (l === lines[0] && !seenTitle) {
    seenTitle = true;
    continue;
  }
  if (l === "Scenes") {
    inScenes = true;
    push("## Scenes");
    push("");
    continue;
  }
  if (sceneHeads[l] !== undefined) {
    sceneCount += 1;
    if (sceneCount % 2 === 1) {
      // first of the pair is the heading in the outline; second is the scene section
      const n = sceneHeads[l];
      // skip the duplicate title line that follows the second heading
      if (lines[i + 1] === l) i += 1;
      push(`### ${l}`);
      push("");
    }
    continue;
  }
  const fixed = l
    .replace(/^·\s*/, "- ")
    .replace(/^\(-\)/, "- ");
  if (/^(Description|Key Details|Objectives|Scene \d+:)/.test(fixed)) {
    // plain section labels handled above; these are the top-level labels
  }
  if (fixed === "Description" || fixed === "Key Details" || fixed === "Objectives") {
    // inside a scene, Description belongs to a monster or NPC stat block
    push(inScenes && fixed === "Description" ? "##### Description" : `## ${fixed}`);
    push("");
    continue;
  }
  const sub = {
    "Set the Scene": "#### Set the Scene",
    Objective: "#### Objective",
    "Key Features": "#### Key Features",
    Monsters: "#### Monsters",
    NPCs: "#### NPCs",
    Traps: "#### Traps",
    Puzzles: "#### Puzzles",
    Loot: "#### Loot",
  }[fixed];
  if (sub) {
    push(sub);
    push("");
    continue;
  }
  push(fixed);
  push("");
}

md += body.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
mkdirSync("worldsmith/sessions", { recursive: true });
writeFileSync("worldsmith/sessions/riverwatch-big-top-key.md", md);
console.log("wrote", md.length, "bytes;", sceneCount, "scene headings seen");

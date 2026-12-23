import { mkdirSync, writeFileSync } from "node:fs";
import { WORLDSMITH_PARTS, BASELINE_TEMPLATE, worldsmithPack } from "../src/worldsmith.js";

mkdirSync("worldsmith/generators", { recursive: true });
writeFileSync("worldsmith/parts.json", JSON.stringify(worldsmithPack(), null, 2) + "\n");

const baseline = `## Baseline template (start every generation from this)

- **Theme:** ${BASELINE_TEMPLATE.theme}
- **Look, day:** ${BASELINE_TEMPLATE.look.day}
- **Look, dusk:** ${BASELINE_TEMPLATE.look.dusk}
- **Palette:** ${BASELINE_TEMPLATE.palette.join(" ")}
- **Scale rule:** ${BASELINE_TEMPLATE.scaleRule}
- **Graphics baseline:** ${BASELINE_TEMPLATE.graphics.join(", ")}
- **Model baseline:** ${BASELINE_TEMPLATE.model}
- **Numbers:** ${BASELINE_TEMPLATE.numbers}
- **Safety rule:** ${BASELINE_TEMPLATE.approvalRule}
`;

for (const p of WORLDSMITH_PARTS) {
  const md = `# Generator copy — ${p.name}

- **Part id:** \`${p.id}\`
- **Kind:** ${p.kind}
- **Status:** ${p.status}
- **WorldSmith generator:** \`https://www.worldsmith.io/generator/${p.generator}\`
- **Settings:** model smart (balanced where offered), "Use inspiration" / custom note on, no campaign files needed. Paste the baseline template into the custom note when the generator allows a long note; otherwise paste the prompt and attach one baseline still as a campaign file.
- **Anchor on the pad (m):** x ${p.anchor.x}, z ${p.anchor.z}
- **Size:** ${p.size}
- **Strange scale:** ${p.oddScale}

${baseline}
## Prompt

${p.prompt}

## Output from WorldSmith

_Not generated in the browser yet. WorldSmith's custom generator feature is marked COMING SOON on its pricing page and the open Chrome tab (Shop Generator, account JASONJAMES) was minimized, so the Generate click was refused. Paste this prompt on the generator page, then save the result under this heading._
`;
  writeFileSync(`worldsmith/generators/${p.id}.md`, md);
}

// attractions list
const group = (status) => WORLDSMITH_PARTS.filter((p) => p.status === status);
const row = (p) => `| ${p.name} | ${p.kind} | (${p.anchor.x}, ${p.anchor.z}) | ${p.size} | ${p.oddScale} |`;
let at = `# Riverwatch Scrapring — attractions and what is going on

Every attraction in the park, where it stands on the pad (metres, x and z), and what happens there.
The draft expansion is marked **draft**. Nothing existing was moved or replaced.

## Built park

| Attraction | Kind | Place (x, z) | Size | What happens / strange scale |
| --- | --- | --- | --- | --- |
${group("existing").map(row).join("\n")}

## Draft expansion — not approved yet

| Attraction | Kind | Place (x, z) | Size | What happens / strange scale |
| --- | --- | --- | --- | --- |
${group("draft-unapproved").map(row).join("\n")}

## Things going on in the park

- **24 s loop (`src/motion.js`)** — Grand Top roof, rings and hoops turn; the big wheel turns and its cars stay upright; flags and streamers flap; bulbs and UV tubes chase; cranes slew and hooks swing; flame jets flicker.
- **Clicks** — big wheel, wall of death, Grand Top and the big tents answer a click; the helter-skelter and mirror tunnel start camera rides; the new key, gate and pits answer clicks too.
- **Camera rides** — the helter-skelter follows the slide round the ring and ends on the mat; the mirror tunnel ride bends into the big top and stops at the centre, beside the key crate.
- **Guided tour** — button or \`T\`: nine views with a 5.2 s pause; drag or Escape stops it.
- **Visitors** — walkers on the midway, queues at the four slide stops, groups round the bowl (live only).
- **Dusk** — \`N\` or \`?dusk=1\`: a 1.5 s fade to violet night, moon and stars, six blacklight lamps.
- **Klown Keep quest** — click the locked Klown Gate: locked. Ride the tunnel to the big top and click the oversized key on the crate. Click the gate again: it swings open and the padlock disappears.
- **Audio** — off until \`S\` or the Sound button: crowd murmur, calliope, bass and a klaxon every 32 steps.
- **Outer coasters** — two neon blacklight figure-eight coasters run outside the moat (east and south-west), two three-car trains each.
`;
writeFileSync("worldsmith/ATTRACTIONS.md", at);
console.log("wrote", WORLDSMITH_PARTS.length, "parts and generator copies");

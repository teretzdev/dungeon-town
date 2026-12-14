import * as THREE from "three";

/** Deterministic PRNG so the yard looks the same on every load. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function surface(size) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return [canvas, canvas.getContext("2d")];
}

function finish(canvas, repeat) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) tex.repeat.set(repeat, repeat);
  return tex;
}

const RUST = ["#6f5a46", "#7d6750", "#5c4c3d", "#8f7c63", "#4f463c", "#9a7a55"];
const BLOOM = ["#7a5a44", "#5f5448", "#8d7a63", "#4a3f35", "#a08466"];

/** Scrap metal: painted sheet gone patchy, pitted, streaked with rust. */
export function metalTexture(seed = 7) {
  const rnd = seeded(seed);
  const [canvas, g] = surface(512);
  const S = 512;

  g.fillStyle = "#cdc7bc";
  g.fillRect(0, 0, S, S);

  for (let i = 0; i < 90; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 24 + rnd() * 120;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, BLOOM[i % BLOOM.length]);
    grd.addColorStop(0.65, "rgba(90, 74, 58, 0.35)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = 0.14 + rnd() * 0.2;
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // rust runs down the panels
  for (let i = 0; i < 130; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const len = 20 + rnd() * 150;
    const grd = g.createLinearGradient(x, y, x, y + len);
    grd.addColorStop(0, "rgba(74, 55, 40, 0.5)");
    grd.addColorStop(1, "rgba(74, 55, 40, 0)");
    g.strokeStyle = grd;
    g.lineWidth = 0.6 + rnd() * 2.4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 6, y + len);
    g.stroke();
  }

  // bare-metal scratches
  for (let i = 0; i < 220; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const a = rnd() * Math.PI;
    const len = 4 + rnd() * 34;
    g.strokeStyle = rnd() < 0.5 ? "rgba(232, 228, 218, 0.5)" : "rgba(52, 46, 40, 0.4)";
    g.lineWidth = rnd() < 0.85 ? 0.7 : 1.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.stroke();
  }

  // pitting
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 0.3 + rnd() * 1.5;
    g.fillStyle = rnd() < 0.6 ? "rgba(40, 34, 28, 0.22)" : "rgba(236, 232, 224, 0.2)";
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  return finish(canvas, 1);
}

/**
 * Yard dirt. Deliberately low contrast: the plane is hundreds of metres wide
 * and repeated, so big blotches or heavy tyre marks read as a quilt.
 */
export function dirtTexture(seed = 3, repeat = 1, wet = false) {
  const rnd = seeded(seed);
  const [canvas, g] = surface(1024);
  const S = 1024;

  g.fillStyle = wet ? "#6d6152" : "#877963";
  g.fillRect(0, 0, S, S);

  const tones = ["#7e7159", "#8f8168", "#796c55", "#948770", "#726652"];

  for (let i = 0; i < 280; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 40 + rnd() * 190;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, tones[i % tones.length]);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = 0.05 + rnd() * 0.07;
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // a few oil soaks, small and soft
  for (let i = 0; i < 7; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 12 + rnd() * 32;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, "rgba(32, 27, 22, 0.3)");
    grd.addColorStop(0.7, "rgba(40, 34, 27, 0.12)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  // gravel: fine, low contrast grit
  for (let i = 0; i < 15000; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 0.35 + rnd() * 1.4;
    const v = 100 + Math.floor(rnd() * 55);
    g.fillStyle = `rgba(${v + 12}, ${v + 4}, ${v - 12}, ${0.06 + rnd() * 0.18})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  return finish(canvas, repeat);
}

/**
 * Fine grit for the open ground: no blotches at all, so a hundreds-of-metres
 * plane tiled at a few metres never shows where one tile ends.
 */
export function gritTexture(seed = 31, repeat = 1) {
  const rnd = seeded(seed);
  const [canvas, g] = surface(512);
  const S = 512;

  g.fillStyle = "#d8d0c1";
  g.fillRect(0, 0, S, S);

  for (let i = 0; i < 22000; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 0.3 + rnd() * 1.1;
    const v = 150 + Math.floor(rnd() * 90);
    g.fillStyle = `rgba(${v + 8}, ${v}, ${v - 16}, ${0.08 + rnd() * 0.2})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  return finish(canvas, repeat);
}

/**
 * Faded striped canvas for awnings and the funhouse roof. The stripes run
 * across the weave, then get sun-bleached in patches and torn in places, so a
 * row of stalls never reads as one clean sheet.
 */
export function awningTexture(seed = 5) {
  const rnd = seeded(seed);
  const [canvas, g] = surface(512);
  const S = 512;
  const stripe = 38;
  // one dark dyed stripe against one bleached ground, so the canvas reads as
  // painted cloth at a distance instead of as one pale sheet
  const darks = ["#7a3226", "#2f3d3a", "#4e3550", "#6a3a24", "#294052"];
  const pales = ["#cdbb96", "#bcae8c", "#d4c4a2"];
  const a = darks[Math.floor(rnd() * darks.length)];
  const b = pales[Math.floor(rnd() * pales.length)];

  g.fillStyle = b;
  g.fillRect(0, 0, S, S);
  g.fillStyle = a;
  for (let x = 0; x < S; x += stripe * 2) g.fillRect(x, 0, stripe, S);

  // sun bleach: the top of a sheet fades faster than the hem
  const grd = g.createLinearGradient(0, 0, 0, S);
  grd.addColorStop(0, "rgba(236, 228, 206, 0.32)");
  grd.addColorStop(1, "rgba(40, 34, 26, 0.28)");
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);

  // weave, then grime and a few tears
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
    g.fillRect(x, y, 1, 1);
  }
  for (let i = 0; i < 26; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 8 + rnd() * 46;
    const grd2 = g.createRadialGradient(x, y, 0, x, y, r);
    grd2.addColorStop(0, "rgba(52, 40, 28, 0.3)");
    grd2.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd2;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 7; i++) {
    g.fillStyle = "rgba(24, 20, 16, 0.55)";
    const x = rnd() * S;
    const y = rnd() * S;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 6 + rnd() * 22, y + 4 + rnd() * 10);
    g.lineTo(x + rnd() * 10, y + 14 + rnd() * 26);
    g.fill();
  }

  return finish(canvas, 1);
}

/** Rough sawn boards: grain, knots, dark joints and nail heads. */
export function plankTexture(seed = 17) {
  const rnd = seeded(seed);
  const [canvas, g] = surface(512);
  const S = 512;
  const board = 64;

  g.fillStyle = "#9b8a70";
  g.fillRect(0, 0, S, S);

  for (let x = 0; x < S; x += board) {
    const v = 74 + Math.floor(rnd() * 40);
    g.fillStyle = `rgb(${v + 62}, ${v + 46}, ${v + 22})`;
    g.fillRect(x + 2, 0, board - 4, S);
    // grain
    for (let i = 0; i < 26; i++) {
      const gx = x + 4 + rnd() * (board - 8);
      g.strokeStyle = `rgba(58, 44, 28, ${0.05 + rnd() * 0.16})`;
      g.lineWidth = 0.6 + rnd() * 1.2;
      g.beginPath();
      g.moveTo(gx, 0);
      for (let y = 0; y <= S; y += 32) g.lineTo(gx + Math.sin(y * 0.02 + i) * 2.4, y);
      g.stroke();
    }
    // nails
    for (const y of [18, S - 18]) {
      g.fillStyle = "rgba(42, 34, 26, 0.7)";
      g.beginPath();
      g.arc(x + board / 2 + (rnd() - 0.5) * 8, y, 2.2, 0, Math.PI * 2);
      g.fill();
    }
    // joint shadow
    g.fillStyle = "rgba(24, 18, 12, 0.55)";
    g.fillRect(x, 0, 2.5, S);
  }

  return finish(canvas, 1);
}

/**
 * Blacklight paint on board: black ground, twisted neon swirls, stars and
 * zigzags. Unlit, so it stays bright in the shade exactly like UV paint does.
 */
export function blacklightTexture(seed = 9) {
  const rnd = seeded(seed);
  const [canvas, g] = surface(512);
  const S = 512;
  const neon = ["#ff2fb4", "#22e6ff", "#9dff3d", "#ffb02e", "#b46bff"];

  // a deep indigo ground, not black: painted board still catches a little light
  g.fillStyle = "#170a2c";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = neon[Math.floor(rnd() * neon.length)];
    g.globalAlpha = 0.05 + rnd() * 0.09;
    g.beginPath();
    g.arc(rnd() * S, rnd() * S, 20 + rnd() * 90, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // big spirals and swooshes
  for (let i = 0; i < 9; i++) {
    const cx = rnd() * S;
    const cy = rnd() * S;
    const turns = 1.4 + rnd() * 2.2;
    const rad = 26 + rnd() * 110;
    g.strokeStyle = neon[Math.floor(rnd() * neon.length)];
    g.lineWidth = 4 + rnd() * 8;
    g.beginPath();
    for (let t = 0; t <= 1.0001; t += 0.02) {
      const a = t * turns * Math.PI * 2;
      const r = rad * (1 - t * 0.82);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (t === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }

  // lightning zigzags
  for (let i = 0; i < 14; i++) {
    g.strokeStyle = neon[Math.floor(rnd() * neon.length)];
    g.lineWidth = 2.5 + rnd() * 5;
    let x = rnd() * S;
    let y = rnd() * S;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      x += (rnd() - 0.5) * 90;
      y += 20 + rnd() * 50;
      g.lineTo(x, y);
    }
    g.stroke();
  }

  // stars and dots
  for (let i = 0; i < 130; i++) {
    g.fillStyle = neon[Math.floor(rnd() * neon.length)];
    g.globalAlpha = 0.35 + rnd() * 0.6;
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 0.8 + rnd() * 2.6;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // drips of paint running off the swirls
  for (let i = 0; i < 18; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    g.strokeStyle = neon[Math.floor(rnd() * neon.length)];
    g.globalAlpha = 0.5;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y + 10 + rnd() * 46);
    g.stroke();
  }
  g.globalAlpha = 1;

  return finish(canvas, 1);
}

/**
 * Circus paint: bold candy stripes in magenta, cream, teal and yellow, then
 * scuffed and grubby at the hem. Used on the Crooked House walls and the
 * midway roofs, so the funhouse territory reads as painted fairground board
 * and not as bare timber.
 */
export function circusTexture(seed = 13) {
  const rnd = seeded(seed);
  const [canvas, g] = surface(512);
  const S = 512;
  const band = 64;
  const colours = ["#e0397e", "#f4e7c4", "#28b6b2", "#f2c33f"];

  for (let i = 0; i < S / band; i++) {
    g.fillStyle = colours[i % colours.length];
    g.fillRect(i * band, 0, band, S);
  }

  // a pale pin stripe down the middle of every band, like signwriter's tape
  g.strokeStyle = "rgba(250, 244, 226, 0.5)";
  g.lineWidth = 2;
  for (let i = 0; i < S / band; i++) {
    g.beginPath();
    g.moveTo(i * band + band / 2, 0);
    g.lineTo(i * band + band / 2, S);
    g.stroke();
  }

  // paint wear: chips down to primer, and grime along the bottom edge
  for (let i = 0; i < 220; i++) {
    g.fillStyle = rnd() < 0.6 ? "rgba(120, 108, 92, 0.55)" : "rgba(236, 230, 214, 0.35)";
    const x = rnd() * S;
    const y = rnd() * S;
    g.beginPath();
    g.arc(x, y, 0.8 + rnd() * 4.2, 0, Math.PI * 2);
    g.fill();
  }
  const grd = g.createLinearGradient(0, S * 0.55, 0, S);
  grd.addColorStop(0, "rgba(30, 24, 18, 0)");
  grd.addColorStop(1, "rgba(30, 24, 18, 0.38)");
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);

  return finish(canvas, 1);
}

/** Harlequin diamonds: two candy tones on a cream ground, chipped and dusty. */
export function harlequinTexture(seed = 17) {
  const rnd = seeded(seed);
  const [canvas, g] = surface(512);
  const S = 512;
  const cell = 128;

  g.fillStyle = "#f2e6c8";
  g.fillRect(0, 0, S, S);

  // half-drop diamond grid in two tones
  for (let row = 0; row < S / cell + 2; row++) {
    for (let col = 0; col < S / cell + 2; col++) {
      const cx = col * cell + (row % 2 ? cell / 2 : 0);
      const cy = row * (cell / 2);
      g.fillStyle = (row + col) % 2 ? "#d93470" : "#25a8a6";
      g.beginPath();
      g.moveTo(cx, cy - cell / 2);
      g.lineTo(cx + cell / 2, cy);
      g.lineTo(cx, cy + cell / 2);
      g.lineTo(cx - cell / 2, cy);
      g.closePath();
      g.fill();
    }
  }

  for (let i = 0; i < 260; i++) {
    g.fillStyle = rnd() < 0.55 ? "rgba(120, 108, 92, 0.5)" : "rgba(244, 238, 222, 0.3)";
    g.beginPath();
    g.arc(rnd() * S, rnd() * S, 0.7 + rnd() * 3.6, 0, Math.PI * 2);
    g.fill();
  }

  return finish(canvas, 1);
}

/**
 * A blacklit clown face, painted in UV colours on black board: bone plate,
 * hollow sockets with a pin of cyan light, angry brows, paint running down the
 * cheeks and a wide grin with fangs. Unlit, so it burns in the shade the way
 * blacklight paint does.
 */
export function clownFaceTexture(seed = 21) {
  const rnd = seeded(seed);
  const [canvas, g] = surface(512);
  const S = 512;
  const neon = ["#ff2fb4", "#22e6ff", "#9dff3d", "#ffb02e", "#b46bff"];
  const cx = S / 2;
  const cy = S * 0.53;

  // deep UV ground, with a haze of paint round the face
  g.fillStyle = "#120720";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 34; i++) {
    g.fillStyle = neon[Math.floor(rnd() * neon.length)];
    g.globalAlpha = 0.05 + rnd() * 0.07;
    g.beginPath();
    g.arc(rnd() * S, rnd() * S, 30 + rnd() * 110, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // the bone plate of the face, wider at the jaw than a real head
  g.fillStyle = "#efe6ff";
  g.beginPath();
  g.ellipse(cx, cy, 166, 206, 0, 0, Math.PI * 2);
  g.fill();
  // a shadow of violet under the brow and round the jaw
  const shade = g.createRadialGradient(cx, cy - 30, 40, cx, cy, 210);
  shade.addColorStop(0, "rgba(180, 107, 255, 0)");
  shade.addColorStop(0.72, "rgba(150, 80, 230, 0.18)");
  shade.addColorStop(1, "rgba(60, 20, 120, 0.5)");
  g.fillStyle = shade;
  g.beginPath();
  g.ellipse(cx, cy, 166, 206, 0, 0, Math.PI * 2);
  g.fill();

  // hair: two ragged sprays of paint either side of the head
  for (let i = 0; i < 22; i++) {
    const sd = i % 2 ? 1 : -1;
    const a = -0.9 + rnd() * 1.8;
    const rad = 150 + rnd() * 30;
    g.strokeStyle = neon[Math.floor(rnd() * neon.length)];
    g.lineWidth = 5 + rnd() * 8;
    g.beginPath();
    g.moveTo(cx + sd * rad * 0.9, cy + Math.sin(a) * 40);
    g.lineTo(cx + sd * (rad + 40 + rnd() * 40), cy - 60 + rnd() * 140);
    g.stroke();
  }

  // hollow sockets: black, ringed in pink, with a small cyan light inside
  for (const sd of [-1, 1]) {
    const ex = cx + sd * 66;
    const ey = cy - 34;
    g.fillStyle = "#0b0313";
    g.beginPath();
    g.ellipse(ex, ey, 48, 56, sd * 0.12, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#ff2fb4";
    g.lineWidth = 6;
    g.stroke();
    const glow = g.createRadialGradient(ex + sd * 4, ey + 6, 1, ex + sd * 4, ey + 6, 22);
    glow.addColorStop(0, "#b9fbff");
    glow.addColorStop(0.45, "#22e6ff");
    glow.addColorStop(1, "rgba(34, 230, 255, 0)");
    g.fillStyle = glow;
    g.beginPath();
    g.arc(ex + sd * 4, ey + 6, 22, 0, Math.PI * 2);
    g.fill();
    // the brow, dragged down and in
    g.strokeStyle = "#9dff3d";
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(ex + sd * 54, ey - 76);
    g.lineTo(ex - sd * 30, ey - 40);
    g.stroke();
    // paint running out of the socket, down the cheek
    g.strokeStyle = "#ff2fb4";
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(ex, ey + 52);
    g.lineTo(ex + sd * 6, ey + 104 + rnd() * 40);
    g.stroke();
    g.beginPath();
    g.arc(ex + sd * 6, ey + 112 + rnd() * 30, 5, 0, Math.PI * 2);
    g.fillStyle = "#ff2fb4";
    g.fill();
  }

  // nose: a fat ball of orange light
  const nose = g.createRadialGradient(cx - 6, cy + 34, 2, cx, cy + 40, 34);
  nose.addColorStop(0, "#ffe6c2");
  nose.addColorStop(0.5, "#ffb02e");
  nose.addColorStop(1, "rgba(255, 122, 46, 0)");
  g.fillStyle = nose;
  g.beginPath();
  g.arc(cx, cy + 40, 32, 0, Math.PI * 2);
  g.fill();

  // the grin: a wide dark mouth with a zigzag of teeth
  g.fillStyle = "#0b0313";
  g.beginPath();
  g.moveTo(cx - 118, cy + 82);
  g.quadraticCurveTo(cx, cy + 168, cx + 118, cy + 82);
  g.quadraticCurveTo(cx, cy + 126, cx - 118, cy + 82);
  g.fill();
  g.strokeStyle = "#ff2fb4";
  g.lineWidth = 7;
  g.stroke();
  g.fillStyle = "#f3eaff";
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const x0 = cx - 96 + t * 192;
    const drop = Math.sin(t * Math.PI) * 46;
    g.beginPath();
    g.moveTo(x0 - 11, cy + 90);
    g.lineTo(x0 + 11, cy + 90);
    g.lineTo(x0, cy + 108 + drop);
    g.fill();
  }

  // stars and drips over the whole board
  for (let i = 0; i < 80; i++) {
    g.fillStyle = neon[Math.floor(rnd() * neon.length)];
    g.globalAlpha = 0.4 + rnd() * 0.55;
    g.beginPath();
    g.arc(rnd() * S, rnd() * S, 0.9 + rnd() * 2.4, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  return finish(canvas, 1);
}

/**
 * Bone on black: a blacklit skull board with splashes of UV paint, for the far
 * end of the crooked alley. Unlit, like all the blacklight paint here.
 */
export function spookyTexture(seed = 23) {
  const rnd = seeded(seed);
  const [canvas, g] = surface(512);
  const S = 512;
  const neon = ["#ff2fb4", "#22e6ff", "#9dff3d", "#ffb02e", "#b46bff"];

  g.fillStyle = "#0f0619";
  g.fillRect(0, 0, S, S);

  // thrown splashes of paint
  for (let i = 0; i < 26; i++) {
    g.fillStyle = neon[Math.floor(rnd() * neon.length)];
    g.globalAlpha = 0.12 + rnd() * 0.16;
    g.beginPath();
    g.arc(rnd() * S, rnd() * S, 20 + rnd() * 90, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // three skulls, the middle one the largest
  const skulls = [
    { x: S * 0.29, y: S * 0.36, r: 56 },
    { x: S * 0.7, y: S * 0.3, r: 46 },
    { x: S * 0.52, y: S * 0.7, r: 74 },
  ];
  for (const sk of skulls) {
    g.fillStyle = "#efe6ff";
    g.beginPath();
    g.ellipse(sk.x, sk.y, sk.r * 0.92, sk.r, 0, 0, Math.PI * 2);
    g.fill();
    // jaw
    g.fillRect(sk.x - sk.r * 0.5, sk.y + sk.r * 0.55, sk.r, sk.r * 0.55);
    g.fillStyle = "#0b0313";
    for (const sd of [-1, 1]) {
      g.beginPath();
      g.ellipse(sk.x + sd * sk.r * 0.42, sk.y - sk.r * 0.05, sk.r * 0.26, sk.r * 0.3, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.beginPath();
    g.moveTo(sk.x, sk.y + sk.r * 0.16);
    g.lineTo(sk.x - sk.r * 0.14, sk.y + sk.r * 0.45);
    g.lineTo(sk.x + sk.r * 0.14, sk.y + sk.r * 0.45);
    g.fill();
    // teeth
    g.strokeStyle = "#0b0313";
    g.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      const tx = sk.x - sk.r * 0.42 + (i / 4) * sk.r * 0.84;
      g.beginPath();
      g.moveTo(tx, sk.y + sk.r * 0.66);
      g.lineTo(tx, sk.y + sk.r * 1.02);
      g.stroke();
    }
    // a glow of cyan round the sockets
    g.strokeStyle = "#22e6ff";
    g.lineWidth = 3;
    for (const sd of [-1, 1]) {
      g.beginPath();
      g.ellipse(sk.x + sd * sk.r * 0.42, sk.y - sk.r * 0.05, sk.r * 0.26, sk.r * 0.3, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }

  // drips of paint and a few stars
  for (let i = 0; i < 26; i++) {
    const x = rnd() * S;
    const y = rnd() * S * 0.8;
    g.strokeStyle = neon[Math.floor(rnd() * neon.length)];
    g.globalAlpha = 0.45;
    g.lineWidth = 1.5 + rnd() * 2.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 6, y + 14 + rnd() * 60);
    g.stroke();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 90; i++) {
    g.fillStyle = neon[Math.floor(rnd() * neon.length)];
    g.globalAlpha = 0.3 + rnd() * 0.5;
    g.beginPath();
    g.arc(rnd() * S, rnd() * S, 0.8 + rnd() * 2, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  return finish(canvas, 1);
}

/** Overcast late-afternoon sky for the background plane. */
export function skyTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 512;
  const g = canvas.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, "#5f707c");
  grd.addColorStop(0.34, "#8d99a0");
  grd.addColorStop(0.6, "#b9b6ac");
  grd.addColorStop(0.8, "#cbc2b0");
  grd.addColorStop(1, "#8e8375");
  g.fillStyle = grd;
  g.fillRect(0, 0, 16, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * VR play areas for the three interiors.
 *
 * A headset has no mouse and no camera trick: the viewer stands on the deck and
 * walks where their own room lets them. So each room needs a floor height, a
 * clear spot to stand on, and the solid things to keep out of.
 *
 * All values are in room-local metres: x across the room, z toward the bow
 * (+Z is where the room looks), y up from the room anchor. The anchor of each
 * room is the point where its group sits in the world (see crawler.js).
 *
 * `floor` is the top face of the deck, so it is where the headset's own
 * local-floor origin goes. It is not the height of the eye.
 */

export const VR_ROOMS = {
  // Command bay: 5.7 x 4.5 m, deck at -1.72, glazing forward.
  interior: {
    floor: -1.72,
    yaw: Math.PI, // the rig turns so the viewer faces the glazing
    spawn: { x: 0.1, z: -1.35 },
    bounds: { x0: -2.6, x1: 2.6, z0: -2.05, z1: 1.95 },
    blockers: [
      { x0: -1.4, x1: 1.4, z0: -0.12, z1: 1.8 }, // holomap table and its rail
      { x0: 1.88, x1: 2.9, z0: -0.7, z1: 0.9 }, // starboard console
      { x0: -2.9, x1: -1.88, z0: -0.7, z1: 0.9 }, // port console
      { x0: 1.27, x1: 1.83, z0: -0.83, z1: -0.27 }, // chair, starboard
      { x0: -1.88, x1: -1.32, z0: -0.68, z1: -0.12 }, // chair, port
      { x0: 0.74, x1: 1.3, z0: 0.67, z1: 1.23 }, // crew at the table
      { x0: -2.23, x1: -1.67, z0: -0.18, z1: 0.38 }, // crew by the port console
      { x0: -1.78, x1: -1.22, z0: 1.27, z1: 1.83 }, // crew by the glazing
    ],
  },

  // Cantina: 5.0 x 7.4 m, deck at -1.40, counter forward.
  cantina: {
    floor: -1.4,
    yaw: Math.PI,
    spawn: { x: 0, z: 0 },
    bounds: { x0: -2.35, x1: 2.35, z0: -0.6, z1: 5.5 },
    blockers: [
      { x0: -1.85, x1: 1.55, z0: 1.57, z1: 3.13 }, // forward table and benches
      { x0: -1.85, x1: 1.55, z0: 3.42, z1: 4.98 }, // aft table and benches
      { x0: -1.7, x1: 1.9, z0: 5.6, z1: 6.3 }, // serving counter
      { x0: 1.55, x1: 2.45, z0: 4.15, z1: 5.05 }, // stove
      { x0: 1.55, x1: 2.5, z0: -0.35, z1: 1.35 }, // crates
      { x0: -2.6, x1: -1.75, z0: 0.65, z1: 1.65 }, // drums
    ],
  },

  // Mech bay: 8.2 x 8.8 m, deck at -1.70, door forward.
  mechbay: {
    floor: -1.7,
    yaw: Math.PI,
    spawn: { x: 0, z: -0.9 },
    bounds: { x0: -3.95, x1: 3.95, z0: -2.25, z1: 6.2 },
    blockers: [
      { x0: -3.65, x1: -0.75, z0: 2.35, z1: 5.05 }, // scout stall and its mech
      { x0: 0.3, x1: 3.6, z0: 3.0, z1: 6.36 }, // covered mech stall
      { x0: -3.85, x1: -2.1, z0: 0.0, z1: 2.6 }, // pilot bench and crate table
      { x0: 3.1, x1: 3.9, z0: 0.85, z1: 2.95 }, // workbench and tools
      { x0: -4.0, x1: -3.66, z0: 2.75, z1: 5.6 }, // lockers
      { x0: 2.9, x1: 3.5, z0: 5.3, z1: 5.9 }, // spare leg
      { x0: -3.95, x1: -3.1, z0: -2.2, z1: -0.5 }, // drums and crates, port aft
      { x0: 3.0, x1: 3.85, z0: -2.2, z1: -1.05 }, // crates, starboard aft
      { x0: -1.85, x1: -1.39, z0: 2.3, z1: 2.8 }, // card players
      { x0: -0.55, x1: -0.09, z0: 2.37, z1: 2.87 },
    ],
  },
};

/**
 * Keep a head at x/z inside the room, out of the solid things.
 * `radius` is the room a person takes up: a head does not reach the wall first.
 * Returns the nearest allowed spot, so a step that would enter the holomap
 * table slides along its edge instead of stopping dead.
 */
export function clampHead(x, z, bounds, blockers, radius = 0.28) {
  const lo = { x: bounds.x0 + radius, z: bounds.z0 + radius };
  const hi = { x: bounds.x1 - radius, z: bounds.z1 - radius };
  const inRoom = (px, pz) =>
    px >= lo.x - 1e-9 && px <= hi.x + 1e-9 && pz >= lo.z - 1e-9 && pz <= hi.z + 1e-9;

  let px = Math.min(Math.max(x, lo.x), hi.x);
  let pz = Math.min(Math.max(z, lo.z), hi.z);

  // A push off one box can put you inside a neighbour, so go round again.
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const b of blockers) {
      const x0 = b.x0 - radius;
      const x1 = b.x1 + radius;
      const z0 = b.z0 - radius;
      const z1 = b.z1 + radius;
      if (px <= x0 || px >= x1 || pz <= z0 || pz >= z1) continue;

      // Push to the nearest side that is still inside the room. The wall side
      // of a bench is not an escape: the room stops you before it does.
      const ways = [
        { x: x0, z: pz, d: px - x0 },
        { x: x1, z: pz, d: x1 - px },
        { x: px, z: z0, d: pz - z0 },
        { x: px, z: z1, d: z1 - pz },
      ].filter((w) => inRoom(w.x, w.z));
      if (!ways.length) continue; // boxed against a wall: nothing better to give

      const best = ways.reduce((a, w) => (w.d < a.d ? w : a));
      px = best.x;
      pz = best.z;
      moved = true;
    }
    if (!moved) break;
  }

  return { x: px, z: pz };
}

// ─────────────────────────────────────────────────────────────
//  Drop-in 3D models.
//  Put a .glb file in /models and set its url below. The built-in
//  (procedural) version of that station is hidden and your model is
//  scaled to the same footprint and set on the floor in its place.
//  Fine-tune with scale / offset / rotationY if it needs nudging.
// ─────────────────────────────────────────────────────────────
export const MODELS = {
  // Left corner: fashion workstation (desk, sewing machine, laptop…)
  atelier: { url: null /* 'models/fashion_station.glb' */, scale: 1, offset: [0, 0, 0], rotationY: 0 },
  // Right corner: lab (3D printer, PC, robot, parts…)
  lab:     { url: null /* 'models/lab_station.glb' */,     scale: 1, offset: [0, 0, 0], rotationY: 0 },
  // Floating "what comes next" drone in the middle of the room
  next:    { url: null /* 'models/drone.glb' */,           scale: 1, offset: [0, 0, 0], rotationY: 0 },
};

// Extra models placed freely in the room (world coordinates, metres).
// The room is 12 × 12 m, floor at y = 0, you start at z = +5.4 facing −z.
// Example: { url: 'models/robot.glb', position: [2.6, 0, -2.2], rotationY: -0.8, height: 0.6 }
export const EXTRA_MODELS = [];

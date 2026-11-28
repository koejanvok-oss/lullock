// moon-phases.js — the eight phases of the moon, and how to draw one.
//
// The puzzle is the lunar cycle itself: the night asks for the phases in
// order, new moon first and waning crescent last, and the player turns the
// ring until the matching phase sits under the marker.

/** One phase: its share of light and which side the light sits on. */
export const PHASES = [
  { id: 'new', name: 'new moon', lit: 0.0, waxing: true },
  { id: 'waxing-crescent', name: 'waxing crescent', lit: 0.25, waxing: true },
  { id: 'first-quarter', name: 'first quarter', lit: 0.5, waxing: true },
  { id: 'waxing-gibbous', name: 'waxing gibbous', lit: 0.75, waxing: true },
  { id: 'full', name: 'full moon', lit: 1.0, waxing: true },
  { id: 'waning-gibbous', name: 'waning gibbous', lit: 0.75, waxing: false },
  { id: 'last-quarter', name: 'last quarter', lit: 0.5, waxing: false },
  { id: 'waning-crescent', name: 'waning crescent', lit: 0.25, waxing: false },
];

/** A phase by its id, or undefined when there is none. */
export function phaseById(id) {
  return PHASES.find((phase) => phase.id === id);
}

// How far a dark disc must slide sideways to leave `lit` of the moon lit:
// two equal circles overlap fully when concentric and not at all when their
// centres are two radii apart, so the slide grows with the lit share.
const SLIDE_POINTS = [
  [0.0, 0.0],
  [0.25, 0.42],
  [0.5, 0.82],
  [0.75, 1.28],
  [1.0, 2.0],
];

function slideForLit(lit) {
  for (let i = 1; i < SLIDE_POINTS.length; i++) {
    const [f0, d0] = SLIDE_POINTS[i - 1];
    const [f1, d1] = SLIDE_POINTS[i];
    if (lit <= f1) {
      const t = (lit - f0) / (f1 - f0);
      return d0 + (d1 - d0) * t;
    }
  }
  return 2;
}

/**
 * Draw one moon phase: a pale disc with a dark disc slid across it, so the
 * lit sliver sits on the waxing side (right) or the waning side (left).
 * `glow` (0..1) adds a soft halo for the phase the night is asking for.
 */
export function drawMoonPhase(ctx, x, y, r, phase, glow = 0) {
  const pale = '#f6ead0';
  const dark = '#262b4a';
  ctx.save();
  if (glow > 0) {
    ctx.shadowColor = 'rgba(246, 234, 208, 0.85)';
    ctx.shadowBlur = 20 * glow;
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = pale;
  ctx.fill();
  ctx.shadowBlur = 0;
  if (phase.lit < 1) {
    const slide = slideForLit(phase.lit) * r;
    const dx = phase.waxing ? -slide : slide;
    // Clip the dark disc to the pale one, so it never spills past the rim.
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(x + dx, y, r, 0, Math.PI * 2);
    ctx.fillStyle = dark;
    ctx.fill();
    ctx.restore();
  }
  // A faint outline, so even a new moon can be found in the dark.
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(246, 234, 208, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

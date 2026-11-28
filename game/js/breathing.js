// breathing.js — the closing breathing cue.
//
// Four slow breaths, five seconds in and five seconds out, drawn as one
// circle that grows and shrinks. No counting aloud, no timer on screen:
// just the words "breathe in…" and "breathe out…" and a circle moving at
// the pace of a slow breath.

/** How long one half-breath lasts, in seconds. */
export const BREATH_HALF_SECONDS = 5;
/** How many whole breaths close the session. */
export const BREATH_COUNT = 4;

/** A fresh breathing cue: about to breathe in for the first time. */
export function createBreathing() {
  return { breath: 0, t: 0, phase: 'in', done: false, elapsed: 0 };
}

/** Advance the cue by dt seconds; done after four whole breaths. */
export function updateBreathing(b, dt) {
  if (b.done) return;
  b.elapsed += dt;
  b.t += dt;
  if (b.t >= BREATH_HALF_SECONDS) {
    b.t -= BREATH_HALF_SECONDS;
    if (b.phase === 'in') {
      b.phase = 'out';
    } else {
      b.phase = 'in';
      b.breath += 1;
      if (b.breath >= BREATH_COUNT) b.done = true;
    }
  }
}

/** The circle's radius now: swelling on the in-breath, easing on the out. */
export function breathingRadius(b) {
  const p = Math.min(1, b.t / BREATH_HALF_SECONDS);
  const eased = p * p * (3 - 2 * p);
  return b.phase === 'in' ? 70 + 100 * eased : 170 - 100 * eased;
}

/** The words for this half-breath. */
export function breathingText(b) {
  return b.phase === 'in' ? 'breathe in…' : 'breathe out…';
}

/** The cue fades in over its first two seconds, so it never appears suddenly. */
export function breathingAlpha(b) {
  return Math.min(1, b.elapsed / 2);
}

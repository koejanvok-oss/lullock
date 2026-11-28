// ambience.js — the sound of the night, made from nothing but oscillators.
//
// A low hum (two detuned sines, breathing slowly through an LFO) and one
// soft chime per settled phase, each a little higher than the last. No
// audio files, no network: everything is synthesised in the browser. The
// sound only starts after the player's first gesture, as browsers require,
// and it can be silenced with the sound button or the M key.

/** The chime scale: one soft note per settled phase, rising through the night. */
const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

/** A fresh ambience: silent until the player's first gesture wakes it. */
export function createAmbience() {
  return { ctx: null, master: null, enabled: true, started: false };
}

/** Start the hum, once, on the player's first gesture. Never throws. */
export function ensureAmbience(a) {
  if (a.started) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const hum = ctx.createGain();
    hum.gain.value = 0.05;
    hum.connect(master);
    const low = ctx.createOscillator();
    low.type = 'sine';
    low.frequency.value = 108;
    low.connect(hum);
    low.start();
    const high = ctx.createOscillator();
    high.type = 'sine';
    high.frequency.value = 162;
    high.connect(hum);
    high.start();
    // A very slow swell, so the hum itself seems to breathe.
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(hum.gain);
    lfo.start();
    a.ctx = ctx;
    a.master = master;
    a.started = true;
    // A fresh context may start suspended; wake it now that the player
    // has gestured, so the first settle is heard, not swallowed.
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    master.gain.setTargetAtTime(a.enabled ? 0.9 : 0, ctx.currentTime, 1.5);
  } catch (e) {
    // Silence is fine; the game stays quiet and playable.
  }
}

/** Follow the dimmer's volume, smoothing every change over a second or so. */
export function setAmbienceVolume(a, v) {
  if (!a.started || !a.master) return;
  a.master.gain.setTargetAtTime(a.enabled ? v * 0.9 : 0, a.ctx.currentTime, 1.2);
}

/** One soft chime for a settled phase, a little higher each time. */
export function playSettleChime(a, step) {
  if (!a.started || !a.master) return;
  try {
    const ctx = a.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = CHIME_NOTES[Math.min(step, CHIME_NOTES.length - 1)];
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.8);
    osc.connect(g);
    g.connect(a.master);
    osc.start();
    osc.stop(ctx.currentTime + 3);
  } catch (e) {
    // A missed chime is no reason to stop the night.
  }
}

/** Flip the sound on or off; returns the new state. */
export function toggleAmbience(a) {
  a.enabled = !a.enabled;
  if (a.started && a.master) {
    a.master.gain.setTargetAtTime(a.enabled ? 0.9 : 0, a.ctx.currentTime, 0.4);
  }
  return a.enabled;
}

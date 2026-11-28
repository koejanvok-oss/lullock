// dimmer.js — how the night darkens and the hum quiets, slowly.
//
// Every settled phase lowers the target light and the target volume a
// little; the actual values creep towards their targets on a slow ease, so
// nothing ever jumps. The final fade, after the last phase settles, takes
// the scene to near-dark and the hum to a whisper.

/** A fresh dimmer: full light, full hum. */
export function createDimmer() {
  return { dim: 0, targetDim: 0, volume: 1, targetVolume: 1 };
}

/** The light and volume the night is heading for, for a stage of the session. */
export function setDimTargets(dimmer, settledCount, stage) {
  if (stage === 'fading' || stage === 'breathing' || stage === 'goodnight') {
    dimmer.targetDim = 0.88;
    dimmer.targetVolume = 0.12;
  } else {
    dimmer.targetDim = (settledCount / 8) * 0.65;
    dimmer.targetVolume = 1 - (settledCount / 8) * 0.7;
  }
}

/** Creep the light and volume towards their targets — never a jump. */
export function updateDimmer(dimmer, dt) {
  dimmer.dim += (dimmer.targetDim - dimmer.dim) * Math.min(1, dt * 0.45);
  dimmer.volume += (dimmer.targetVolume - dimmer.volume) * Math.min(1, dt * 0.3);
  if (Math.abs(dimmer.targetDim - dimmer.dim) < 0.0005) dimmer.dim = dimmer.targetDim;
  if (Math.abs(dimmer.targetVolume - dimmer.volume) < 0.0005) {
    dimmer.volume = dimmer.targetVolume;
  }
}

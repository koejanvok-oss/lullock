// main.js — Lullock's bootstrap: the game loop, the input, and the stages.
//
// One session runs playing → fading → breathing → goodnight. The keyboard
// turns the ring and settles a phase; the mouse drags the ring, clicks a
// tile to bring it to the marker, or clicks the moon to settle. R begins
// again once the night has said goodnight.

import { wantedPhase, markerTileIndex, rotateStep, rotateTileToMarker, trySettle, updateRing, isRingStill, createRingPuzzle } from './ring-puzzle.js';
import { createDimmer, setDimTargets, updateDimmer } from './dimmer.js';
import { createAmbience, ensureAmbience, setAmbienceVolume, playSettleChime, toggleAmbience } from './ambience.js';
import { createBreathing, updateBreathing } from './breathing.js';
import { VIEW, createStars, ringPosition, drawScene } from './renderer.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const soundButton = document.getElementById('sound-toggle');

let puzzle = createRingPuzzle();
const dimmer = createDimmer();
const ambience = createAmbience();
const breathing = createBreathing();
const stars = createStars(110);

// playing | fading | breathing | goodnight
let stage = 'playing';
let fadeT = 0;
let hint = { text: '', alpha: 0, until: 0 };
let last = performance.now();

function showHint(text, seconds = 3.5) {
  hint.text = text;
  hint.alpha = 1;
  hint.until = performance.now() / 1000 + seconds;
}

/** Settle the tile under the marker, if the night wants it. */
function attemptSettle() {
  if (stage !== 'playing') return;
  ensureAmbience(ambience);
  const result = trySettle(puzzle);
  if (result.ok) {
    const pos = ringPosition(puzzle, result.slot);
    result.tile.fromX = pos.x;
    result.tile.fromY = pos.y;
    playSettleChime(ambience, puzzle.settledCount - 1);
    if (puzzle.complete) {
      stage = 'fading';
      fadeT = 0;
      setDimTargets(dimmer, 8, 'fading');
      showHint('the last moon settles — the night grows dark', 4);
    } else {
      setDimTargets(dimmer, puzzle.settledCount, 'playing');
      showHint(`the ${result.tile.phase.name} settles — the night grows a little darker`);
    }
  } else if (result.reason === 'wrong') {
    showHint(`not the ${wantedPhase(puzzle).name} yet — turn the ring gently`);
  } else if (result.reason === 'turning') {
    showHint('wait for the ring to slow…');
  } else if (result.reason === 'already') {
    showHint('that moon has settled — turn the ring to the next one');
  }
}

/** Begin a fresh night: a new ring, full light, full hum. */
function restart() {
  puzzle = createRingPuzzle();
  dimmer.dim = 0;
  dimmer.targetDim = 0;
  dimmer.volume = 1;
  dimmer.targetVolume = 1;
  breathing.breath = 0;
  breathing.t = 0;
  breathing.phase = 'in';
  breathing.done = false;
  stage = 'playing';
  fadeT = 0;
  hint.alpha = 0;
  hint.text = '';
}

function toggleSound() {
  ensureAmbience(ambience);
  const on = toggleAmbience(ambience);
  soundButton.textContent = on ? 'sound: on' : 'sound: off';
  soundButton.setAttribute('aria-pressed', String(on));
}

soundButton.addEventListener('click', toggleSound);

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    if (stage === 'playing') {
      ensureAmbience(ambience);
      rotateStep(puzzle, -1);
    }
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    if (stage === 'playing') {
      ensureAmbience(ambience);
      rotateStep(puzzle, 1);
    }
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    attemptSettle();
  } else if (e.key === 'r' || e.key === 'R') {
    if (stage === 'goodnight') restart();
  } else if (e.key === 'm' || e.key === 'M') {
    toggleSound();
  }
});

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (canvas.width / rect.width),
    y: (e.clientY - rect.top) * (canvas.height / rect.height),
  };
}

let drag = null;

canvas.addEventListener('pointerdown', (e) => {
  ensureAmbience(ambience);
  const p = canvasPoint(e);
  drag = { x: p.x, y: p.y, startAngle: puzzle.targetAngle, moved: false };
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!drag || stage !== 'playing') return;
  const p = canvasPoint(e);
  const dx = p.x - drag.x;
  const dy = p.y - drag.y;
  if (Math.abs(dx) > 4 || Math.abs(dy) > 4) drag.moved = true;
  puzzle.targetAngle = drag.startAngle + dx / VIEW.ringR;
});

canvas.addEventListener('pointerup', (e) => {
  if (!drag) return;
  const p = canvasPoint(e);
  if (!drag.moved) {
    handleClick(p);
  } else if (stage === 'playing') {
    // Let go of the ring and it settles onto the nearest tile.
    const steps = Math.round(puzzle.targetAngle / (Math.PI / 4));
    puzzle.targetAngle = steps * (Math.PI / 4);
  }
  drag = null;
});

// A cancelled gesture (the pointer stolen away) ends the drag the same way.
canvas.addEventListener('pointercancel', () => {
  if (drag && drag.moved && stage === 'playing') {
    const steps = Math.round(puzzle.targetAngle / (Math.PI / 4));
    puzzle.targetAngle = steps * (Math.PI / 4);
  }
  drag = null;
});

function handleClick(p) {
  if (stage !== 'playing') return;
  // A tile clicked: turn the ring so that tile comes to the marker.
  for (let i = 0; i < 8; i++) {
    const tile = puzzle.tiles[i];
    if (tile.settled) continue;
    const pos = ringPosition(puzzle, i);
    if (Math.hypot(p.x - pos.x, p.y - pos.y) < 58) {
      rotateTileToMarker(puzzle, i);
      return;
    }
  }
  // The moon, or the marker, clicked: try to settle.
  const moonD = Math.hypot(p.x - VIEW.cx, p.y - VIEW.cy);
  const markerD = Math.hypot(p.x - VIEW.cx, p.y - (VIEW.cy - VIEW.ringR));
  if (moonD < 85 || markerD < 60) attemptSettle();
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  updateRing(puzzle, dt);
  updateDimmer(dimmer, dt);
  setAmbienceVolume(ambience, dimmer.volume);
  if (hint.alpha > 0 && t > hint.until) {
    hint.alpha = Math.max(0, hint.alpha - dt * 0.5);
  }
  if (stage === 'fading') {
    fadeT += dt;
    setDimTargets(dimmer, 8, 'fading');
    if (fadeT >= 4) {
      stage = 'breathing';
      breathing.t = 0;
      breathing.phase = 'in';
      breathing.breath = 0;
    }
  } else if (stage === 'breathing') {
    updateBreathing(breathing, dt);
    if (breathing.done) stage = 'goodnight';
  }
  drawScene(ctx, { puzzle, dimmer, breathing, stage, hint, stars }, t);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// A small read-only window into the session, for testing and screenshots:
// the stage, how many moons have settled, what the night wants next, which
// tile sits under the marker, and whether the ring has come to rest.
window.lullock = {
  get stage() {
    return stage;
  },
  get settled() {
    return puzzle.settledCount;
  },
  get wanted() {
    return puzzle.complete ? null : wantedPhase(puzzle).id;
  },
  get ringStill() {
    return isRingStill(puzzle);
  },
  get dim() {
    return dimmer.dim;
  },
  get breath() {
    return breathing.breath;
  },
  get markerTile() {
    return puzzle.tiles[markerTileIndex(puzzle)].phase.id;
  },
  get tiles() {
    return puzzle.tiles.map((tile) => ({ phase: tile.phase.id, settled: tile.settled }));
  },
};

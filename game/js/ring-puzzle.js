// ring-puzzle.js — the slow rotating ring and the rules for settling a phase.
//
// Eight phase tiles ride one ring, scrambled. The night asks for the phases
// in lunar order; the player turns the ring until the wanted phase sits
// under the marker at the top, then settles it. A settled tile drifts down
// to its home in the constellation arc and never comes back. There is no
// wrong move that punishes the player: settling the wrong phase simply does
// nothing, with a gentle word about turning a little more.

import { PHASES, phaseById } from './moon-phases.js';

/** The angle between two neighbouring tiles: one eighth of a turn. */
export const STEP = Math.PI / 4;

/** The scramble the tiles start in — fixed, so every session opens the same. */
const RING_ORDER = [
  'full',
  'new',
  'first-quarter',
  'waning-crescent',
  'waxing-gibbous',
  'waning-gibbous',
  'waxing-crescent',
  'last-quarter',
];

/** A fresh ring: no phase settled, the new moon wanted first. */
export function createRingPuzzle() {
  return {
    tiles: RING_ORDER.map((id) => ({
      phase: phaseById(id),
      settled: false,
      // 0..1 along the drift from the ring to the constellation arc.
      anim: 0,
      fromX: 0,
      fromY: 0,
      // The arc slot this phase comes home to, once settled.
      homeIndex: -1,
    })),
    angle: 0,
    targetAngle: 0,
    wantedIndex: 0,
    settledCount: 0,
    complete: false,
  };
}

/** The phase the night is asking for next, or undefined once all have settled. */
export function wantedPhase(puzzle) {
  return PHASES[puzzle.wantedIndex];
}

function wrapIndex(i) {
  return ((i % 8) + 8) % 8;
}

/** The tile nearest the marker at the top of the ring. */
export function markerTileIndex(puzzle, useTarget = false) {
  const angle = useTarget ? puzzle.targetAngle : puzzle.angle;
  return wrapIndex(Math.round(-angle / STEP));
}

/** The ring angle a tile sits at, measured from the top. */
export function tileAngle(puzzle, i) {
  return puzzle.angle + i * STEP;
}

/** Turn the ring one tile clockwise (dir 1) or anticlockwise (dir -1). */
export function rotateStep(puzzle, dir) {
  puzzle.targetAngle += dir * STEP;
}

/** Turn the ring, by the shortest way, so `tileIndex` comes to the marker. */
export function rotateTileToMarker(puzzle, tileIndex) {
  const current = markerTileIndex(puzzle, true);
  let delta = wrapIndex(tileIndex - current);
  if (delta > 4) delta -= 8;
  puzzle.targetAngle -= delta * STEP;
}

/** True when the ring has come to rest on its target angle. */
export function isRingStill(puzzle) {
  return Math.abs(puzzle.targetAngle - puzzle.angle) < 0.002;
}

/**
 * Try to settle the tile under the marker. Succeeds only when the ring is
 * still and the tile is the phase the night asked for; every other case is
 * a soft refusal with a reason, never a penalty.
 */
export function trySettle(puzzle) {
  if (puzzle.complete) return { ok: false, reason: 'complete' };
  if (!isRingStill(puzzle)) return { ok: false, reason: 'turning' };
  const i = markerTileIndex(puzzle);
  const tile = puzzle.tiles[i];
  if (tile.settled) return { ok: false, reason: 'already' };
  if (tile.phase.id !== wantedPhase(puzzle).id) {
    return { ok: false, reason: 'wrong', tile };
  }
  tile.settled = true;
  tile.anim = 0;
  tile.homeIndex = PHASES.indexOf(tile.phase);
  puzzle.settledCount += 1;
  puzzle.wantedIndex += 1;
  if (puzzle.settledCount === 8) puzzle.complete = true;
  return { ok: true, tile, slot: i };
}

/** Ease the ring towards its target and drift settled tiles home. */
export function updateRing(puzzle, dt) {
  const diff = puzzle.targetAngle - puzzle.angle;
  puzzle.angle += diff * Math.min(1, dt * 2.2);
  if (Math.abs(puzzle.targetAngle - puzzle.angle) < 0.0005) {
    puzzle.angle = puzzle.targetAngle;
  }
  for (const tile of puzzle.tiles) {
    if (tile.settled && tile.anim < 1) {
      tile.anim = Math.min(1, tile.anim + dt / 1.4);
    }
  }
}

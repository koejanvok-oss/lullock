// renderer.js — everything the player sees, drawn on one canvas.
//
// The sky, the moon, the ring of phases, the marker, the wanted phase, the
// constellation arc of settled moons, the dimming veil, and finally the
// breathing circle and the goodnight. The dimming veil is drawn over the
// whole scene but under the breathing cue, so the cue stays readable in the
// near-dark.

import { drawMoonPhase, PHASES } from './moon-phases.js';
import { markerTileIndex, STEP } from './ring-puzzle.js';
import { breathingAlpha, breathingRadius, breathingText } from './breathing.js';

/** The fixed stage: a 1280 by 800 sky with the ring at its heart. */
export const VIEW = { w: 1280, h: 800, cx: 640, cy: 445, ringR: 230, tileR: 42 };

/** A quiet field of stars, placed once so the sky never shimmers or jumps. */
export function createStars(count) {
  const stars = [];
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rnd() * VIEW.w,
      y: rnd() * VIEW.h,
      r: 0.6 + rnd() * 1.4,
      tw: rnd() * Math.PI * 2,
      sp: 0.15 + rnd() * 0.25,
    });
  }
  return stars;
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/** Where a tile sits on the ring, in canvas coordinates. */
export function ringPosition(puzzle, i) {
  const a = puzzle.angle + i * STEP - Math.PI / 2;
  return { x: VIEW.cx + VIEW.ringR * Math.cos(a), y: VIEW.cy + VIEW.ringR * Math.sin(a) };
}

/** Where a settled phase comes to rest, in the arc under the ring. */
export function arcSlot(orderIndex) {
  return {
    x: VIEW.cx + (orderIndex - 3.5) * 82,
    y: 752 - Math.abs(orderIndex - 3.5) * 6,
  };
}

function drawText(ctx, str, x, y, font, color, alpha = 1, align = 'center') {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

/** Draw one whole frame of the session. */
export function drawScene(ctx, s, time) {
  const { puzzle, dimmer, breathing, stage, hint, stars } = s;

  // The sky: dusk indigo, a little brighter at the top.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, '#2c3459');
  sky.addColorStop(1, '#171c33');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Stars, twinkling very slowly, fading with the dimming.
  for (const st of stars) {
    const a = (0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * st.sp + st.tw))) * (1 - dimmer.dim * 0.6);
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = '#e8e4d2';
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The title, quiet in the top-left corner.
  drawText(ctx, 'Lullock', 48, 60, '44px Georgia, serif', '#f2e7c9', 1, 'left');
  drawText(ctx, 'a bedtime puzzle', 48, 96, '18px Georgia, serif', 'rgba(233, 226, 204, 0.75)', 1, 'left');

  // The moon at the heart of the ring, with a soft halo and two sleepy craters.
  const halo = ctx.createRadialGradient(VIEW.cx, VIEW.cy, 10, VIEW.cx, VIEW.cy, 130);
  halo.addColorStop(0, 'rgba(242, 231, 201, 0.20)');
  halo.addColorStop(1, 'rgba(242, 231, 201, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(VIEW.cx, VIEW.cy, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(VIEW.cx, VIEW.cy, 62, 0, Math.PI * 2);
  ctx.fillStyle = '#f2e7c9';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(VIEW.cx - 18, VIEW.cy - 12, 12, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(190, 175, 140, 0.35)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(VIEW.cx + 20, VIEW.cy + 16, 9, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(190, 175, 140, 0.3)';
  ctx.fill();

  // The ring itself, a faint circle the tiles ride on.
  ctx.beginPath();
  ctx.arc(VIEW.cx, VIEW.cy, VIEW.ringR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(246, 234, 208, 0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // The phase the night is asking for, shown above the ring.
  if (!puzzle.complete) {
    const wanted = PHASES[puzzle.wantedIndex];
    drawMoonPhase(ctx, VIEW.cx, 92, 24, wanted, 0.7);
    drawText(ctx, `settle the ${wanted.name}`, VIEW.cx, 140, '26px Georgia, serif', '#e9e2cc');
  } else {
    drawText(ctx, 'the sky is settled', VIEW.cx, 120, '26px Georgia, serif', '#e9e2cc');
  }

  // The marker: a soft chevron pointing down at the top tile, shown only
  // while there is still a phase to settle.
  if (stage === 'playing') {
    const topY = VIEW.cy - VIEW.ringR;
    ctx.save();
    ctx.strokeStyle = 'rgba(246, 234, 208, 0.85)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(VIEW.cx - 14, topY - 62);
    ctx.lineTo(VIEW.cx, topY - 48);
    ctx.lineTo(VIEW.cx + 14, topY - 62);
    ctx.stroke();
    ctx.restore();
  }

  // The tiles: on the ring while waiting, drifting home once settled.
  const marker = markerTileIndex(puzzle);
  puzzle.tiles.forEach((tile, i) => {
    if (tile.settled) {
      const home = arcSlot(tile.homeIndex);
      const e = easeInOut(tile.anim);
      const x = tile.fromX + (home.x - tile.fromX) * e;
      const y = tile.fromY + (home.y - tile.fromY) * e;
      drawMoonPhase(ctx, x, y, 15, tile.phase, 0.4 + 0.6 * e);
      return;
    }
    const pos = ringPosition(puzzle, i);
    const isMarker = i === marker && stage === 'playing';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, VIEW.tileR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(42, 47, 82, 0.92)';
    ctx.fill();
    ctx.strokeStyle = isMarker ? 'rgba(246, 234, 208, 0.9)' : 'rgba(246, 234, 208, 0.35)';
    ctx.lineWidth = isMarker ? 2.5 : 1.5;
    ctx.stroke();
    drawMoonPhase(ctx, pos.x, pos.y, 26, tile.phase, isMarker ? 0.8 : 0.15);
  });

  // A gentle word under the moon, when there is one to say.
  if (hint.alpha > 0) {
    drawText(ctx, hint.text, VIEW.cx, 565, 'italic 20px Georgia, serif', '#e9e2cc', hint.alpha);
  }

  // The dimming veil over the whole scene — never a jump, only a slow dusk.
  if (dimmer.dim > 0.001) {
    ctx.fillStyle = `rgba(5, 7, 18, ${(dimmer.dim * 0.9).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }

  // The breathing cue, and then goodnight, drawn over the near-dark. The
  // cue fades in gently, so it never appears with a start.
  if (stage === 'breathing') {
    ctx.save();
    ctx.globalAlpha = breathingAlpha(breathing);
    const r = breathingRadius(breathing);
    const glow = ctx.createRadialGradient(VIEW.cx, 400, 10, VIEW.cx, 400, r);
    glow.addColorStop(0, 'rgba(246, 234, 208, 0.16)');
    glow.addColorStop(1, 'rgba(246, 234, 208, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(VIEW.cx, 400, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(VIEW.cx, 400, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(246, 234, 208, 0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawText(ctx, breathingText(breathing), VIEW.cx, 600, '30px Georgia, serif', '#f2e7c9');
    drawText(ctx, 'slow breaths, in and out', VIEW.cx, 640, 'italic 18px Georgia, serif', 'rgba(233, 226, 204, 0.7)');
    ctx.restore();
  } else if (stage === 'goodnight') {
    drawText(ctx, 'goodnight', VIEW.cx, 400, '54px Georgia, serif', '#f2e7c9');
    drawText(ctx, 'the sky is settled — press R to begin again', VIEW.cx, 462, '20px Georgia, serif', 'rgba(233, 226, 204, 0.8)');
  }
}

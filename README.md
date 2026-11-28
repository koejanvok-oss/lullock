# Lullock — the bedtime puzzle that dims you to sleep

[![Lullock — make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/competitions/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/koejanvok-oss/lullock/rank.svg)](https://make.fun/competitions/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/koejanvok-oss/lullock/reward.svg)](https://make.fun/competitions/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A complete, original, playable web app for the make.fun bounty
[Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/competitions/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95).
One session, one slow puzzle: turn a ring of moon phases, settle each phase
in lunar order, and watch the night dim and quiet a little with every moon
that settles. After the eighth moon the screen fades to near-dark and a
short breathing cue — four slow breaths, in and out — closes the night with
a soft goodnight.

There is no score, no timer, no fail state and no fast action. The whole
point is a calm wind-down for a tired adult.

## How to open it

Serve `game/` with any static HTTP server and open `index.html` — no
install, no build step, no network:

```sh
python3 -m http.server --directory game
```

then open <http://localhost:8000/> in desktop Chrome.

## How to play

- **Turn the ring:** ← → arrow keys, drag the ring, or click a tile to
  bring it to the marker at the top.
- **Settle a phase:** Enter, Space, or click the moon — only when the phase
  under the marker is the one the night is asking for. A wrong phase simply
  waits; nothing punishes you.
- **Sound:** the soft hum and chimes start on your first gesture; the
  button at the top right (or the M key) silences them.
- **Again:** press R after goodnight to begin a fresh night.

## The session, in order

1. The night asks for the eight moon phases in lunar order, new moon first.
2. Each settled phase drifts down into the constellation arc, dims the scene
   a little, and softens the hum a little — gradually, never in a jump.
3. After the last phase the screen fades to near-dark over a few seconds.
4. A breathing circle grows and shrinks for four slow breaths — five
   seconds in, five seconds out, about forty seconds in all
   ("breathe in… breathe out…"), then the night says goodnight.

## Structure

- `game/index.html` — the page shell.
- `game/css/lullock.css` — the calm low-contrast palette and layout.
- `game/js/moon-phases.js` — the eight phases and how to draw one.
- `game/js/ring-puzzle.js` — the rotating ring and the settle rules.
- `game/js/dimmer.js` — the slow dimming of light and sound.
- `game/js/ambience.js` — the synthesised hum and settle chimes (WebAudio).
- `game/js/breathing.js` — the closing breathing cue.
- `game/js/renderer.js` — everything drawn on the canvas.
- `game/js/main.js` — the game loop, the input, and the stages.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the dossier house library.
- `vendor/makefun-game.ts` — the dossier house library, copied unchanged
  from the competition kit.
- `screenshots/` — three real renders of the app: the bright opening, the
  dimmed late session, and the breathing cue.

## License

MIT — see [LICENSE](LICENSE).

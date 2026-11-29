# Lullock — a slow puzzle for sleep

One session is one slow rotating puzzle: eight lights drift in from the dark, and you
turn a ring to settle each one into the hollow of its own colour. Every settled light
dims the room a little and quiets the hum. When all eight are home, the puzzle ends on
a short breathing cue — four slow breaths — and then, sleep well.

No score. No timer. No fail state. No fast action.

- Play: open `game/index.html` in desktop Chrome (or `node serve.ts`, then
  http://localhost:8080). Drag the ring, or use ← →. Space begins. M mutes.
- Screenshots: `shots.json` lists the three staged scenes (`?shot=start|play|end`).
- Hand in: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to
  `out/` and writes `out/dossier.json`.

Entry for the make.fun bounty "Lullock: the bedtime puzzle that dims you to sleep".
MIT licensed.

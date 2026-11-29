# neon-clash-arena

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mr1229751/neon-clash-arena/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mr1229751/neon-clash-arena/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Neon Clash Arena** — an original two-player fighting game on a neon rooftop. Four fighters (Blaze, Viper, Bruno, Nova), each with a quick jab, a long-reach heavy, and a meter-costing special that behaves differently per fighter: a fireball, a dash strike, a floor shockwave, and an arcing bolt. Blocking negates damage, hits freeze the action for a beat with sparks and damage numbers, and matches are best-of-three rounds with a 60-second timer. A drawn round scores for both fighters, so a match always reaches a winner; the winner celebrates over the fallen loser on the victory screen, and the persistent rooftop record (kept in localStorage) tracks the rivalry across sessions. Play local versus on one keyboard, or solo against the CPU.

- P1: A/D move · W jump · S block · F jab · G heavy · H special
- P2: Arrow keys move/jump · Down block · K jab · L heavy · ; special
- M toggles sound, R rematches, Enter navigates menus.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — the game is plain static files under `game/`, no build step, no network requests. `node main.ts` is the make.fun hand-in program: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>

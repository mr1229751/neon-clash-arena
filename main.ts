// Neon Clash Arena — hand-in program (Node 22, standard library only).
// The game itself is the static site in game/ (open game/index.html in a
// browser and play; no build step, no network). This program performs the
// make.fun hand-in: it copies game/ and screenshots/ into the output
// directory and writes dossier.json there with the vendored make.fun
// library, so the judge receives exactly the files in this repository.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy the playable game first, then the maker's screenshots beside it.
mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
const shotsDir = join(repoDir, 'screenshots');
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
}

// The caps mirror the scorer's own limits (at most 4 screenshots of
// 256 KiB, at most 993 files and 48 MiB under game/, no game path over
// 1000 bytes, dossier source text held to 160 KiB), so a hand-in this
// program writes is one the gate can accept.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

// Deterministic screenshot scenes behind ?shot=select|fight|special|victory.
// Each scene builds a real Match and steps it with scripted inputs for a
// fixed number of fixed steps, so the same scene always renders the same
// frame: the pictures are honest renders of the game's own code.
import { STEP } from './config.js';
import { ROSTER } from './fighters.js';
import { Match, PHASE } from './engine.js';
import { Effects } from './effects.js';
import { CpuBrain } from './ai.js';

const IDLE = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };

function run(match, seconds, scriptA, scriptB) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    match.step(STEP, scriptA(i * STEP, match), scriptB(i * STEP, match));
    match.effects.update(STEP);
  }
}

export function stageShot(name) {
  const effects = new Effects();
  if (name === 'select') return { screen: 'select', selA: 0, selB: 3, mode: 'versus' };
  const match = new Match(ROSTER[0], ROSTER[3], effects);
  const brain = new CpuBrain();
  const cpu = (t, m) => brain.think(m.b, m.a, STEP);
  const chase = (t, m) => ({ ...IDLE, right: m.a.x < m.b.x - 90, light: t > 2.2 && t < 2.3, heavy: t > 3.1 && t < 3.2 });
  if (name === 'victory') {
    run(match, 26, chase, cpu);
    if (match.phase !== PHASE.MATCH_END) {
      // Guarantee a finished match for the victory scene.
      match.b.health = 1;
      run(match, 4, chase, cpu);
      match.a.wins = 2;
      match.phase = PHASE.MATCH_END;
    }
    return { screen: 'fight', match, mode: 'versus' };
  }
  if (name === 'special') {
    run(match, 2.0, (t) => ({ ...IDLE, right: t < 0.8 }), cpu);
    match.a.meter = 100;
    match.step(STEP, { ...IDLE, special: true }, IDLE);
    run(match, 0.42, () => IDLE, () => IDLE);
    return { screen: 'fight', match, mode: 'versus' };
  }
  // Default: mid-fight action, both fighters in range, a heavy connecting.
  run(match, 3.4, chase, cpu);
  return { screen: 'fight', match, mode: 'versus' };
}

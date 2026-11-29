// Boot and game loop: title -> character select -> match -> victory,
// with rematch. A fixed-timestep loop keeps play identical at any refresh
// rate, and ?shot=<scene> renders one deterministic frame for screenshots.
import { VIEW, STEP } from './config.js';
import { fighterByIndex } from './fighters.js';
import { Match, PHASE } from './engine.js';
import { Effects } from './effects.js';
import { CpuBrain } from './ai.js';
import { bindKeyboard, endFrame, menuInput, readP1, readP2 } from './input.js';
import { drawBanner, drawHud, drawProjectiles, drawSelect, drawStage, drawFighter, drawTitle, drawVictory } from './render.js';
import { stageShot } from './shots.js';
import { sfx, toggleSound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
bindKeyboard(window);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let screen = 'title';
let mode = 'versus';
let selA = 0;
let selB = 3;
let match = null;
let brain = new CpuBrain();
let elapsed = 0;

function startMatch() {
  match = new Match(fighterByIndex(selA), fighterByIndex(selB), new Effects());
  brain = new CpuBrain();
  screen = 'fight';
}

function drawFight() {
  ctx.save();
  if (match.effects.shake > 0) ctx.translate((elapsed * 977 % 1 - 0.5) * match.effects.shake, (elapsed * 613 % 1 - 0.5) * match.effects.shake);
  drawStage(ctx, elapsed);
  drawProjectiles(ctx, match);
  drawFighter(ctx, match.a, elapsed);
  drawFighter(ctx, match.b, elapsed + 2);
  match.effects.draw(ctx);
  ctx.restore();
  drawHud(ctx, match);
  drawBanner(ctx, match);
}

function frame(now) {
  elapsed = now / 1000;
  const menu = menuInput();
  if (menu.sound) toggleSound();
  if (shot) {
    const staged = stageShot(shot);
    if (staged.screen === 'select') drawSelect(ctx, 1.2, staged.selA, staged.selB, staged.mode);
    else {
      match = staged.match;
      if (match.phase === PHASE.MATCH_END) drawVictory(ctx, 1.2, match, staged.mode);
      else drawFight();
    }
    endFrame();
    return;
  }
  if (screen === 'title') {
    if (menu.up || menu.down) { mode = mode === 'versus' ? 'cpu' : 'versus'; sfx.select(); }
    drawTitle(ctx, elapsed, mode);
    if (menu.confirm) { screen = 'select'; sfx.select(); }
  } else if (screen === 'select') {
    if (menu.p1Left) selA = (selA + 3) % 4;
    if (menu.p1Right) selA = (selA + 1) % 4;
    if (menu.p2Left) selB = (selB + 3) % 4;
    if (menu.p2Right) selB = (selB + 1) % 4;
    drawSelect(ctx, elapsed, selA, selB, mode);
    if (menu.confirm) startMatch();
  } else if (screen === 'fight' && match) {
    const inputB = mode === 'cpu' ? brain.think(match.b, match.a, STEP) : readP2();
    match.step(STEP, readP1(), inputB);
    match.effects.update(STEP);
    if (match.phase === PHASE.MATCH_END) drawVictory(ctx, elapsed, match, mode);
    else drawFight();
    if (match.phase === PHASE.MATCH_END) {
      if (menu.rematch) startMatch();
      else if (menu.confirm) screen = 'select';
    }
  }
  endFrame();
  requestAnimationFrame(frame);
}

canvas.width = VIEW.width;
canvas.height = VIEW.height;
requestAnimationFrame(frame);

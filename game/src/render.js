// All drawing: the neon rooftop stage, the fighters (distinct silhouettes
// and colours per roster entry), the HUD (health, meter, timer, round pips)
// and the title / select / victory screens.
import { FLOOR_Y, MAX_HEALTH, MAX_METER, ROUNDS_TO_WIN, VIEW } from './config.js';
import { ROSTER } from './fighters.js';
import { PHASE } from './engine.js';
import { soundOn } from './audio.js';

export const SCREEN = { TITLE: 'title', SELECT: 'select', FIGHT: 'fight' };

function text(ctx, value, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

export function drawStage(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#171233');
  sky.addColorStop(0.62, '#3a1c54');
  sky.addColorStop(1, '#120d24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Skyline silhouettes with lit windows: the stage never fights the sprites.
  ctx.fillStyle = '#241a44';
  const towers = [[0, 150, 90], [110, 110, 70], [200, 180, 100], [330, 130, 80], [430, 170, 90], [540, 120, 70], [640, 185, 100], [760, 140, 80], [860, 165, 100]];
  for (const [x, h, w] of towers) ctx.fillRect(x, FLOOR_Y - h - 60, w, h + 60);
  ctx.fillStyle = '#ffd23c';
  for (let i = 0; i < towers.length; i += 1) {
    const [x, h, w] = towers[i];
    for (let wy = 0; wy < 4; wy += 1) for (let wx = 0; wx < 3; wx += 1) {
      if ((i * 7 + wy * 3 + wx) % 3 === 0) ctx.fillRect(x + 10 + wx * (w / 3), FLOOR_Y - h - 40 + wy * 26, 9, 12);
    }
  }
  // Neon sign glow behind the arena.
  ctx.globalAlpha = 0.5 + Math.sin(t * 2.2) * 0.08;
  text(ctx, 'NEON CLASH', 480, 120, 44, '#ff4fd8');
  ctx.globalAlpha = 1;
  // Rooftop floor with a glowing centre line.
  ctx.fillStyle = '#1d1836';
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.fillStyle = '#ff4fd8';
  ctx.fillRect(0, FLOOR_Y, VIEW.width, 4);
  ctx.fillStyle = 'rgba(120,220,255,0.25)';
  ctx.fillRect(430, FLOOR_Y + 34, 100, 5);
}

export function drawFighter(ctx, f, t) {
  const d = f.def;
  const bob = f.state === 'idle' && f.onGround ? Math.sin(t * 6 + f.x) * 2 : 0;
  const top = f.y - d.height + bob;
  const flash = f.flash > 0.4;
  const body = flash ? '#ffffff' : d.body;
  ctx.save();
  ctx.translate(f.x, 0);
  ctx.scale(f.facing, 1);
  // Legs.
  ctx.fillStyle = d.dark;
  const stride = f.state === 'idle' && (Math.abs(f.vx) > 20) ? Math.sin(t * 14) * 9 : 0;
  ctx.fillRect(-d.width / 2 + 4 + stride, top + d.height - 34, 13, 34 - bob);
  ctx.fillRect(d.width / 2 - 17 - stride, top + d.height - 34, 13, 34 - bob);
  // Torso.
  ctx.fillStyle = body;
  ctx.fillRect(-d.width / 2, top + 34, d.width, d.height - 68);
  ctx.fillStyle = d.trim;
  ctx.fillRect(-d.width / 2, top + 52, d.width, 8);
  // Head with a coloured headband: silhouette cue per fighter.
  ctx.fillStyle = d.skin;
  ctx.fillRect(-13, top + 4, 26, 28);
  ctx.fillStyle = d.trim;
  ctx.fillRect(-14, top + 8, 28, 7);
  // Arms: pose follows state so hits and blocks read at a glance.
  ctx.fillStyle = body;
  if (f.blocking || f.state === 'blockstun') {
    ctx.fillStyle = '#bfe9ff';
    ctx.fillRect(d.width / 2 - 2, top + 30, 10, 52);
    ctx.fillStyle = body;
    ctx.fillRect(d.width / 2 - 12, top + 40, 12, 30);
  } else if (f.state === 'attack' && f.move) {
    const m = f.move;
    const reach = f.move.kind === 'heavy' ? m.reach : m.reach * 0.92;
    const extended = f.stateT >= m.startup && f.stateT <= m.startup + m.active + 0.05;
    const len = extended ? reach : reach * 0.35;
    ctx.fillRect(d.width / 2 - 4, top + (m.kind === 'heavy' ? 58 : 42), len, 13);
    if (extended && m.kind === 'special' && d.specialKind === 'shockwave') {
      ctx.strokeStyle = d.trim;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, f.y - 2, 60 + f.stateT * 160, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.fillRect(d.width / 2 - 6, top + 44, 22, 11);
    ctx.fillRect(-d.width / 2 - 14, top + 48, 20, 11);
  }
  ctx.restore();
  if (f.state === 'hit') {
    ctx.fillStyle = 'rgba(255,80,60,0.25)';
    ctx.fillRect(f.x - d.width / 2 - 4, top - 4, d.width + 8, d.height + 6);
  }
}

function bar(ctx, x, y, w, frac, color, back) {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, 20);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, w * frac), 20);
  ctx.strokeStyle = '#0b0820';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 20);
}

export function drawHud(ctx, match) {
  const { a, b } = match;
  text(ctx, a.def.name, 36, 30, 20, '#ffffff', 'left');
  text(ctx, b.def.name, 924, 30, 20, '#ffffff', 'right');
  bar(ctx, 36, 40, 380, a.health / MAX_HEALTH, a.health > 30 ? '#3ddc5a' : '#ff4040', '#3a0f1e');
  bar(ctx, 544, 40, 380, b.health / MAX_HEALTH, b.health > 30 ? '#3ddc5a' : '#ff4040', '#3a0f1e');
  // Meter bars under health: specials cost 25.
  ctx.fillStyle = '#101c3f';
  ctx.fillRect(36, 66, 240, 10);
  ctx.fillRect(684, 66, 240, 10);
  ctx.fillStyle = '#39c2ff';
  ctx.fillRect(36, 66, 240 * (a.meter / MAX_METER), 10);
  ctx.fillRect(684, 66, 240 * (b.meter / MAX_METER), 10);
  // Round timer and pips.
  ctx.fillStyle = '#0b0820';
  ctx.fillRect(448, 26, 64, 48);
  text(ctx, String(Math.max(0, Math.ceil(match.timer))), 480, 62, 32, '#ffe14d');
  for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
    ctx.fillStyle = i < a.wins ? '#ffe14d' : '#443a6e';
    ctx.beginPath(); ctx.arc(52 + i * 26, 92, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < b.wins ? '#ffe14d' : '#443a6e';
    ctx.beginPath(); ctx.arc(908 - i * 26, 92, 8, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, `ROUND ${match.round}`, 480, 100, 15, '#cfc4ff');
  if (match.lastHit && match.phase === PHASE.FIGHT) {
    text(ctx, `${match.lastHit.by}: ${match.lastHit.move}${match.lastHit.blocked ? ' — BLOCKED' : ''}`, 480, 132, 15, '#ffd9a8');
  }
}

export function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    ctx.fillStyle = p.kind === 'ember' ? '#ff9a3c' : '#7dffce';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.kind === 'ember' ? 13 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(p.x - 3, p.y - 3, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawBanner(ctx, match) {
  if (match.phase === PHASE.INTRO) {
    text(ctx, `ROUND ${match.round}`, 480, 250, 64, '#ffffff');
    if (match.phaseT > 0.8) text(ctx, 'FIGHT!', 480, 320, 54, '#ffe14d');
  } else if (match.phase === PHASE.ROUND_END) {
    text(ctx, match.winner ? 'K.O.!' : 'TIME!', 480, 240, 72, '#ff4040');
    if (match.winner) text(ctx, `${match.winner.def.name} TAKES THE ROUND`, 480, 300, 28, '#ffffff');
  }
}

export function drawTitle(ctx, t, mode) {
  drawStage(ctx, t);
  ctx.fillStyle = 'rgba(8,6,20,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'NEON CLASH ARENA', 480, 150, 62, '#ff4fd8');
  text(ctx, 'an original two-player rooftop fighting game', 480, 192, 20, '#cfc4ff', 'center', 'normal');
  text(ctx, mode === 'cpu' ? '> 1 PLAYER vs CPU <' : '> 2 PLAYERS — LOCAL VERSUS <', 480, 268, 28, '#ffe14d');
  text(ctx, 'UP / DOWN or W / S: choose mode      ENTER: character select', 480, 306, 17, '#ffffff', 'center', 'normal');
  text(ctx, 'P1  A/D move · W jump · S block · F jab · G heavy · H special', 480, 356, 17, '#9fe8ff', 'center', 'normal');
  text(ctx, 'P2  Arrows move/jump · Down block · K jab · L heavy · ; special', 480, 384, 17, '#ffb3d9', 'center', 'normal');
  text(ctx, 'Block stops damage · specials cost 25 meter · first to 2 rounds wins', 480, 424, 16, '#cfc4ff', 'center', 'normal');
  text(ctx, `M: sound ${soundOn() ? 'ON' : 'OFF'}`, 480, 492, 15, '#8f86b8', 'center', 'normal');
}

export function drawSelect(ctx, t, selA, selB, mode) {
  drawStage(ctx, t);
  ctx.fillStyle = 'rgba(8,6,20,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'CHOOSE YOUR FIGHTER', 480, 74, 38, '#ffffff');
  text(ctx, mode === 'cpu' ? 'P1 picks with A/D, CPU picks with arrows' : 'P1 picks with A/D · P2 picks with arrow keys', 480, 106, 16, '#cfc4ff', 'center', 'normal');
  ROSTER.forEach((d, i) => {
    const x = 108 + i * 196;
    ctx.fillStyle = 'rgba(16,12,36,0.9)';
    ctx.fillRect(x - 78, 140, 156, 218);
    if (selA === i) { ctx.strokeStyle = '#39c2ff'; ctx.lineWidth = 5; ctx.strokeRect(x - 78, 140, 156, 218); }
    if (selB === i) { ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 5; ctx.strokeRect(x - 70, 148, 140, 202); }
    const fake = { def: d, x, y: 300, vx: 0, vy: 0, facing: 1, state: 'idle', stateT: 0, move: null, blocking: false, onGround: true, flash: 0 };
    drawFighter(ctx, fake, t + i);
    text(ctx, d.name, x, 388, 22, d.body === '#ff5a3c' ? '#ffb59f' : '#ffffff');
    text(ctx, d.title, x, 410, 12, '#cfc4ff', 'center', 'normal');
  });
  const a = ROSTER[selA];
  const b = ROSTER[selB];
  text(ctx, `P1: ${a.name} — ${a.blurb}`, 480, 452, 16, '#9fe8ff', 'center', 'normal');
  text(ctx, `P2: ${b.name} — ${b.blurb}`, 480, 478, 16, '#ffb3d9', 'center', 'normal');
  text(ctx, 'ENTER: FIGHT!', 480, 516, 18, '#ffe14d');
}

export function drawVictory(ctx, t, match, mode) {
  drawStage(ctx, t);
  drawFighter(ctx, match.a, t);
  drawFighter(ctx, match.b, t);
  ctx.fillStyle = 'rgba(8,6,20,0.6)';
  ctx.fillRect(0, 130, VIEW.width, 240);
  const w = match.a.wins > match.b.wins ? match.a : match.b;
  text(ctx, `${w.def.name} WINS THE MATCH!`, 480, 226, 48, '#ffe14d');
  text(ctx, `${match.a.def.name} ${match.a.wins} — ${match.b.wins} ${match.b.def.name}`, 480, 276, 26, '#ffffff');
  text(ctx, mode === 'cpu' ? 'You fought the CPU on the neon rooftop.' : 'A local-versus classic on one keyboard.', 480, 312, 16, '#cfc4ff', 'center', 'normal');
  text(ctx, 'R: REMATCH      ENTER: back to character select', 480, 352, 19, '#9fe8ff');
}

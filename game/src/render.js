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

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

export function drawStage(ctx, t, opts = {}) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#171233');
  sky.addColorStop(0.62, '#3a1c54');
  sky.addColorStop(1, '#120d24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Stars and a moon: a night sky with depth, deterministic positions.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 64; i += 1) {
    const sx = (i * 149 + 37) % VIEW.width;
    const sy = (i * 83 + 19) % 250;
    if ((i * 31) % 5 !== 0) ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath(); ctx.arc(118, 158, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(244,234,210,0.16)';
  ctx.beginPath(); ctx.arc(118, 158, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241a44';
  ctx.beginPath(); ctx.arc(127, 151, 16, 0, Math.PI * 2); ctx.fill();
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
  // Rooftop props at the edges: a water tower, an antenna with a blinking
  // beacon, vents — set dressing that stays clear of the fighting line.
  ctx.fillStyle = '#1b1436';
  ctx.fillRect(52, FLOOR_Y - 118, 64, 62);
  ctx.fillRect(46, FLOOR_Y - 126, 76, 10);
  ctx.fillRect(60, FLOOR_Y - 56, 10, 56);
  ctx.fillRect(98, FLOOR_Y - 56, 10, 56);
  ctx.fillRect(884, FLOOR_Y - 150, 5, 150);
  ctx.fillRect(862, FLOOR_Y - 128, 49, 4);
  ctx.fillRect(870, FLOOR_Y - 106, 33, 4);
  if (Math.sin(t * 2.6) > 0.2) {
    ctx.fillStyle = '#ff4040';
    ctx.beginPath(); ctx.arc(886, FLOOR_Y - 154, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#1b1436';
  ctx.fillRect(150, FLOOR_Y - 26, 54, 26);
  ctx.fillRect(772, FLOOR_Y - 20, 44, 20);
  // The neon sign belongs to the fight screen only, hung low in the sky gap
  // where it can never collide with the HUD, menus or screen titles.
  if (opts.sign) {
    ctx.globalAlpha = 0.30 + Math.sin(t * 2.2) * 0.05;
    text(ctx, 'NEON CLASH', 480, 182, 38, '#ff4fd8');
    ctx.globalAlpha = 1;
  }
  // Rooftop floor with a glowing centre line and panel seams.
  ctx.fillStyle = '#1d1836';
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.fillStyle = '#ff4fd8';
  ctx.fillRect(0, FLOOR_Y, VIEW.width, 4);
  ctx.fillStyle = 'rgba(120,220,255,0.20)';
  for (let x = 78; x < VIEW.width; x += 118) ctx.fillRect(x, FLOOR_Y + 12, 3, VIEW.height - FLOOR_Y - 20);
  ctx.fillStyle = 'rgba(120,220,255,0.25)';
  ctx.fillRect(430, FLOOR_Y + 34, 100, 5);
}

export function drawFighter(ctx, f, t, opts = {}) {
  const d = f.def;
  const bob = f.state === 'idle' && f.onGround ? Math.sin(t * 6 + f.x) * 2 : 0;
  const top = f.y - d.height + bob;
  const flash = f.flash > 0.4;
  const body = flash ? '#ffffff' : d.body;
  const darkBody = flash ? '#e8e8e8' : shade(d.body, 0.62);
  ctx.save();
  ctx.translate(f.x, 0);
  if (opts.rotate) { ctx.translate(0, f.y); ctx.rotate(opts.rotate); ctx.translate(0, -f.y); }
  ctx.scale(f.facing, 1);
  // Ground shadow: grounds the sprite on the rooftop.
  if (!opts.rotate) {
    const air = Math.max(0, FLOOR_Y - f.y);
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0.12, 0.34 - air / 500)})`;
    ctx.beginPath();
    ctx.ellipse(0, FLOOR_Y + 8, d.width * (0.72 - Math.min(0.25, air / 600)), 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const legTop = top + d.height - 42;
  const stride = f.state === 'idle' && (Math.abs(f.vx) > 20) ? Math.sin(t * 14) * 10 : 0;
  // Legs with boots.
  ctx.fillStyle = d.dark;
  ctx.fillRect(-d.width / 2 + 5 + stride, legTop, 15, 42 - bob);
  ctx.fillRect(d.width / 2 - 20 - stride, legTop, 15, 42 - bob);
  ctx.fillStyle = shade(d.dark, 0.55);
  ctx.fillRect(-d.width / 2 + 3 + stride, top + d.height - 9, 19, 9);
  ctx.fillRect(d.width / 2 - 22 - stride, top + d.height - 9, 19, 9);
  // Torso: shaded base, outline, belt and a trim chest emblem.
  ctx.fillStyle = body;
  ctx.fillRect(-d.width / 2, top + 40, d.width, d.height - 82);
  ctx.fillStyle = darkBody;
  ctx.fillRect(-d.width / 2, top + d.height - 56, d.width, 14);
  ctx.strokeStyle = 'rgba(5,3,14,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-d.width / 2, top + 40, d.width, d.height - 82);
  ctx.fillStyle = d.trim;
  ctx.fillRect(-d.width / 2, top + 62, d.width, 7);
  ctx.save();
  ctx.translate(0, top + 50);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();
  // Head: hair cap, face, headband and an eye visor line.
  ctx.fillStyle = d.dark;
  ctx.fillRect(-15, top, 30, 10);
  ctx.fillStyle = d.skin;
  ctx.fillRect(-14, top + 8, 28, 26);
  ctx.fillStyle = d.trim;
  ctx.fillRect(-15, top + 12, 30, 7);
  ctx.fillStyle = 'rgba(8,6,18,0.85)';
  ctx.fillRect(2, top + 23, 11, 4);
  // Arms: pose follows state so hits, blocks and wins read at a glance.
  if (opts.pose === 'win') {
    ctx.fillStyle = body;
    ctx.fillRect(-d.width / 2 - 8, top - 16, 13, 44);
    ctx.fillRect(d.width / 2 - 5, top - 16, 13, 44);
    ctx.fillStyle = d.trim;
    ctx.beginPath(); ctx.arc(-d.width / 2 - 2, top - 18, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(d.width / 2 + 2, top - 18, 8, 0, Math.PI * 2); ctx.fill();
  } else if (f.blocking || f.state === 'blockstun') {
    // A translucent guard shield in front of the body.
    ctx.fillStyle = 'rgba(160,225,255,0.30)';
    ctx.fillRect(d.width / 2 + 2, top + 28, 16, d.height - 62);
    ctx.strokeStyle = '#bfe9ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(d.width / 2 + 2, top + 28, 16, d.height - 62);
    ctx.fillStyle = body;
    ctx.fillRect(d.width / 2 - 12, top + 48, 14, 32);
  } else if (f.state === 'attack' && f.move) {
    const m = f.move;
    const reach = f.move.kind === 'heavy' ? m.reach : m.reach * 0.92;
    const extended = f.stateT >= m.startup && f.stateT <= m.startup + m.active + 0.05;
    const len = extended ? reach : reach * 0.35;
    const armY = top + (m.kind === 'heavy' ? 66 : 50);
    ctx.fillStyle = darkBody;
    ctx.fillRect(-d.width / 2 - 12, top + 54, 18, 11);
    ctx.fillStyle = body;
    ctx.fillRect(d.width / 2 - 4, armY, len, 14);
    // The striking fist: a trim-coloured glove at the end of the arm.
    ctx.fillStyle = d.trim;
    ctx.beginPath(); ctx.arc(d.width / 2 - 4 + len, armY + 7, extended ? 10 : 8, 0, Math.PI * 2); ctx.fill();
    if (extended && m.kind === 'heavy') {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(d.width / 2, armY + 8, reach * 0.8, -0.7, 0.45);
      ctx.stroke();
    }
    if (extended && m.kind === 'special' && d.specialKind === 'shockwave') {
      ctx.strokeStyle = d.trim;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, f.y - 2, 60 + f.stateT * 160, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Guard stance: front fist up, rear fist at the hip.
    ctx.fillStyle = body;
    ctx.fillRect(d.width / 2 - 6, top + 50, 24, 12);
    ctx.fillRect(-d.width / 2 - 14, top + 58, 20, 11);
    ctx.fillStyle = d.trim;
    ctx.beginPath(); ctx.arc(d.width / 2 + 16, top + 56, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-d.width / 2 - 6, top + 63, 7, 0, Math.PI * 2); ctx.fill();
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
  // Name plates tinted with each fighter's own colour.
  ctx.fillStyle = shade(a.def.body, 0.5);
  ctx.fillRect(30, 8, 150, 26);
  ctx.fillStyle = shade(b.def.body, 0.5);
  ctx.fillRect(780, 8, 150, 26);
  text(ctx, a.def.name, 40, 29, 19, '#ffffff', 'left');
  text(ctx, b.def.name, 920, 29, 19, '#ffffff', 'right');
  bar(ctx, 36, 40, 380, a.health / MAX_HEALTH, a.health > 30 ? '#3ddc5a' : '#ff4040', '#3a0f1e');
  bar(ctx, 544, 40, 380, b.health / MAX_HEALTH, b.health > 30 ? '#3ddc5a' : '#ff4040', '#3a0f1e');
  // Meter bars under health: specials cost 25, ticks mark each charge.
  ctx.fillStyle = '#101c3f';
  ctx.fillRect(36, 66, 240, 10);
  ctx.fillRect(684, 66, 240, 10);
  ctx.fillStyle = '#39c2ff';
  ctx.fillRect(36, 66, 240 * (a.meter / MAX_METER), 10);
  ctx.fillRect(684, 66, 240 * (b.meter / MAX_METER), 10);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (const base of [36, 684]) for (let i = 1; i < 4; i += 1) ctx.fillRect(base + i * 60, 66, 2, 10);
  if (a.meter >= 25) text(ctx, 'SPECIAL READY', 284, 93, 13, '#7dffce', 'right');
  if (b.meter >= 25) text(ctx, 'SPECIAL READY', 676, 93, 13, '#7dffce', 'left');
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
    text(ctx, `${match.lastHit.by}: ${match.lastHit.move}${match.lastHit.blocked ? ' — BLOCKED' : ''}`, 480, 128, 15, '#ffd9a8');
  }
}

export function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    // A trailing tail so a projectile in flight reads as motion, not a dot.
    const tail = p.vx > 0 ? -1 : 1;
    ctx.fillStyle = p.kind === 'ember' ? 'rgba(255,122,40,0.35)' : 'rgba(125,255,206,0.35)';
    ctx.beginPath();
    ctx.moveTo(p.x + tail * 10, p.y - 6);
    ctx.lineTo(p.x + tail * 44, p.y);
    ctx.lineTo(p.x + tail * 10, p.y + 6);
    ctx.closePath();
    ctx.fill();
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
    if (match.draw) {
      text(ctx, 'DRAW!', 480, 240, 72, '#ffe14d');
      text(ctx, 'BOTH FIGHTERS SCORE THE ROUND', 480, 300, 26, '#ffffff');
    } else {
      text(ctx, match.winner ? 'K.O.!' : 'TIME!', 480, 240, 72, '#ff4040');
      if (match.winner) text(ctx, `${match.winner.def.name} TAKES THE ROUND`, 480, 300, 28, '#ffffff');
    }
  }
}

export function drawTitle(ctx, t, mode, record) {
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
  if (record && record.matches > 0) {
    text(ctx, `ROOFTOP RECORD — P1 ${record.p1} · P2 ${record.p2} · ${record.matches} matches played`, 480, 458, 15, '#7dffce', 'center', 'normal');
  }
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
    const fake = { def: d, x, y: 344, vx: 0, vy: 0, facing: 1, state: 'idle', stateT: 0, move: null, blocking: false, onGround: true, flash: 0 };
    drawFighter(ctx, fake, t + i);
    text(ctx, d.name, x, 388, 22, d.body === '#ff5a3c' ? '#ffb59f' : '#ffffff');
    text(ctx, d.title, x, 410, 12, '#cfc4ff', 'center', 'normal');
  });
  const a = ROSTER[selA];
  const b = ROSTER[selB];
  text(ctx, `P1: ${a.name} — ${a.blurb}`, 480, 440, 16, '#9fe8ff', 'center', 'normal');
  text(ctx, `P2: ${b.name} — ${b.blurb}`, 480, 470, 16, '#ffb3d9', 'center', 'normal');
  text(ctx, 'ENTER: FIGHT!', 480, 516, 18, '#ffe14d');
}

export function drawVictory(ctx, t, match, mode) {
  drawStage(ctx, t);
  ctx.fillStyle = 'rgba(8,6,20,0.6)';
  ctx.fillRect(0, 84, VIEW.width, 228);
  const w = match.matchWinner || (match.a.wins > match.b.wins ? match.a : match.b);
  const loser = w === match.a ? match.b : match.a;
  text(ctx, `${w.def.name} WINS THE MATCH!`, 480, 160, 48, '#ffe14d');
  text(ctx, `${match.a.def.name} ${match.a.wins} — ${match.b.wins} ${match.b.def.name}`, 480, 212, 26, '#ffffff');
  text(ctx, mode === 'cpu' ? 'You fought the CPU on the neon rooftop.' : 'A local-versus classic on one keyboard.', 480, 248, 16, '#cfc4ff', 'center', 'normal');
  text(ctx, 'R: REMATCH      ENTER: back to character select', 480, 284, 19, '#9fe8ff');
  // Below the panel: the winner celebrates with both fists up while the
  // loser lies flat on the rooftop — the result reads without any text.
  drawFighter(ctx, w, t, { pose: 'win' });
  drawFighter(ctx, loser, t, { rotate: loser === match.a ? -1.5 : 1.5 });
  ctx.fillStyle = '#ffe14d';
  const lx = loser.x + (loser === match.a ? -loser.def.height * 0.82 : loser.def.height * 0.82);
  for (const [dx, dy, s] of [[-16, -30, 5], [4, -42, 6], [22, -28, 5]]) {
    ctx.save();
    ctx.translate(lx + dx, FLOOR_Y + dy);
    ctx.rotate(0.6);
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.restore();
  }
}

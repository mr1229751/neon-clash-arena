// The match engine: two fighters, one stage, best-of-three rounds.
// States: intro (ROUND banner) -> fight -> roundEnd (KO banner) -> next round
// or matchEnd. Hits freeze the action for a few frames (hitstop), blocking
// negates damage but not pushback, and specials spend meter for tools whose
// reach and shape differ per fighter (see fighters.js).
import { FLOOR_Y, GRAVITY, MAX_HEALTH, MAX_METER, METER_ON_BLOCK, METER_ON_HIT, METER_ON_TAKE, ROUNDS_TO_WIN, ROUND_TIME, WALL_LEFT, WALL_RIGHT } from './config.js';
import { MOVES } from './fighters.js';
import { sfx } from './audio.js';

export const PHASE = { INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'roundEnd', MATCH_END: 'matchEnd' };

function makeFighter(def, x, facing) {
  return {
    def, x, y: FLOOR_Y, vx: 0, vy: 0, facing,
    health: MAX_HEALTH, meter: 30, wins: 0,
    state: 'idle', stateT: 0, move: null, hasHit: false,
    blocking: false, onGround: true, flash: 0, dashT: 0,
    damageDealt: 0,
  };
}

export class Match {
  constructor(defA, defB, effects) {
    this.effects = effects;
    this.a = makeFighter(defA, 300, 1);
    this.b = makeFighter(defB, 660, -1);
    this.projectiles = [];
    this.round = 1;
    this.phase = PHASE.INTRO;
    this.phaseT = 0;
    this.timer = ROUND_TIME;
    this.hitstop = 0;
    this.winner = null;
    this.draw = false;
    this.matchWinner = null;
    this.lastHit = null;
  }

  resetRound() {
    for (const [f, x, facing] of [[this.a, 300, 1], [this.b, 660, -1]]) {
      f.x = x; f.y = FLOOR_Y; f.vx = 0; f.vy = 0; f.facing = facing;
      f.health = MAX_HEALTH; f.state = 'idle'; f.stateT = 0; f.move = null;
      f.hasHit = false; f.blocking = false; f.flash = 0; f.dashT = 0;
      f.meter = Math.min(MAX_METER, f.meter + 15);
    }
    this.projectiles = [];
    this.timer = ROUND_TIME;
    this.phase = PHASE.INTRO;
    this.phaseT = 0;
    this.winner = null;
    this.draw = false;
  }

  startAttack(f, kind) {
    const move = { ...MOVES[kind], kind };
    if (kind === 'special') {
      if (f.meter < move.meter) return;
      f.meter -= move.meter;
      move.name = f.def.specialName;
      sfx.special();
      if (f.def.specialKind === 'projectile') {
        this.projectiles.push({ x: f.x + f.facing * 40, y: f.y - f.def.height + 44, vx: f.facing * 430, owner: f, damage: move.damage, kind: 'ember', life: 1.6 });
      } else if (f.def.specialKind === 'arcbolt') {
        this.projectiles.push({ x: f.x + f.facing * 30, y: f.y - f.def.height + 16, vx: f.facing * 300, vy: -260, owner: f, damage: move.damage, kind: 'arc', life: 1.6 });
      } else if (f.def.specialKind === 'dash') {
        f.dashT = 0.22;
      }
    } else if (kind === 'heavy') sfx.heavy(); else sfx.light();
    f.state = 'attack';
    f.stateT = 0;
    f.move = move;
    f.hasHit = false;
  }

  fighterStep(f, foe, input, dt) {
    f.stateT += dt;
    f.flash = Math.max(0, f.flash - dt * 6);
    f.blocking = false;
    if (f.state === 'hit' || f.state === 'blockstun') {
      const stun = f.state === 'hit' ? 0.26 : 0.16;
      if (f.stateT >= stun) { f.state = 'idle'; f.stateT = 0; }
    } else if (f.state === 'attack') {
      const m = f.move;
      const total = m.startup + m.active + m.recovery;
      if (f.dashT > 0) { f.vx = f.facing * 620; f.dashT -= dt; }
      if (f.stateT >= total) { f.state = 'idle'; f.stateT = 0; f.move = null; }
    } else {
      // Idle: the only state that reads fresh inputs.
      if (input.block && f.onGround) {
        f.blocking = true;
        f.vx = 0;
      } else {
        f.vx = (input.left ? -f.def.speed : 0) + (input.right ? f.def.speed : 0);
        if (input.jump && f.onGround) { f.vy = -f.def.jump; f.onGround = false; sfx.jump(); }
        if (input.light) this.startAttack(f, 'light');
        else if (input.heavy) this.startAttack(f, 'heavy');
        else if (input.special) this.startAttack(f, 'special');
      }
      if (f.state === 'idle' && foe.x !== f.x) f.facing = foe.x > f.x ? 1 : -1;
    }
    f.x += f.vx * dt;
    if (!f.onGround || f.y < FLOOR_Y) {
      f.y += f.vy * dt;
      f.vy += GRAVITY * dt;
      if (f.y >= FLOOR_Y) { f.y = FLOOR_Y; f.vy = 0; f.onGround = true; }
    }
    if (f.state !== 'attack') f.vx *= Math.pow(0.0001, dt);
    f.x = Math.max(WALL_LEFT + f.def.width / 2, Math.min(WALL_RIGHT - f.def.width / 2, f.x));
  }

  attackBox(f) {
    const m = f.move;
    if (f.state !== 'attack' || !m) return null;
    if (f.stateT < m.startup || f.stateT > m.startup + m.active) return null;
    const reach = f.def.specialKind === 'shockwave' && m.kind === 'special' ? 120 : m.reach + f.def.width / 2;
    const strikeY = f.y - f.def.height + 44;
    return { x1: f.facing > 0 ? f.x : f.x - reach, x2: f.facing > 0 ? f.x + reach : f.x, y1: strikeY - m.height / 2, y2: strikeY + m.height / 2 };
  }

  bodyBox(f) {
    return { x1: f.x - f.def.width / 2, x2: f.x + f.def.width / 2, y1: f.y - f.def.height, y2: f.y };
  }

  resolveHit(attacker, defender, move, hitX, hitY) {
    if (attacker.hasHit) return;
    attacker.hasHit = true;
    const blocked = defender.blocking && defender.onGround;
    this.lastHit = { move: move.name, blocked, by: attacker.def.name };
    if (blocked) {
      defender.state = 'blockstun'; defender.stateT = 0;
      defender.vx = attacker.facing * move.push * 0.7;
      defender.meter = Math.min(MAX_METER, defender.meter + METER_ON_BLOCK);
      this.effects.blockSpark(hitX, hitY);
      this.effects.damage(defender.x, defender.y - defender.def.height - 18, 0, true);
      sfx.block();
    } else {
      defender.health = Math.max(0, defender.health - move.damage);
      if (typeof attacker.damageDealt === 'number') attacker.damageDealt += move.damage;
      defender.state = 'hit'; defender.stateT = 0; defender.flash = 1;
      defender.vx = attacker.facing * move.push;
      if (move.kind === 'heavy') { defender.vy = -260; defender.onGround = false; }
      attacker.meter = Math.min(MAX_METER, attacker.meter + METER_ON_HIT);
      defender.meter = Math.min(MAX_METER, defender.meter + METER_ON_TAKE);
      this.effects.burst(hitX, hitY, attacker.def.trim, move.kind === 'light' ? 'light' : 'heavy');
      this.effects.damage(defender.x, defender.y - defender.def.height - 18, move.damage, false);
      this.hitstop = move.kind === 'light' ? 0.045 : 0.09;
    }
    defender.x += attacker.facing * 6;
  }

  step(dt, inputA, inputB) {
    this.phaseT += dt;
    if (this.phase === PHASE.INTRO) {
      if (this.phaseT > 1.4) { this.phase = PHASE.FIGHT; this.phaseT = 0; sfx.bell(); }
      return;
    }
    if (this.phase === PHASE.ROUND_END) {
      if (this.phaseT > 2.2) {
        if (this.a.wins >= ROUNDS_TO_WIN || this.b.wins >= ROUNDS_TO_WIN) {
          this.phase = PHASE.MATCH_END;
          this.phaseT = 0;
          // Match winner: round wins first, then total damage dealt as the
          // tie-break for double-score draws, so a winner always exists.
          this.matchWinner = this.a.wins !== this.b.wins
            ? (this.a.wins > this.b.wins ? this.a : this.b)
            : (this.a.damageDealt >= this.b.damageDealt ? this.a : this.b);
        } else { this.round += 1; this.resetRound(); }
      }
      return;
    }
    if (this.phase !== PHASE.FIGHT) return;
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    this.timer -= dt;
    this.fighterStep(this.a, this.b, inputA, dt);
    this.fighterStep(this.b, this.a, inputB, dt);
    // Body push-apart so fighters never overlap.
    const gap = (this.a.def.width + this.b.def.width) / 2;
    if (Math.abs(this.a.x - this.b.x) < gap && this.a.y > FLOOR_Y - 40 && this.b.y > FLOOR_Y - 40) {
      const push = (gap - Math.abs(this.a.x - this.b.x)) / 2;
      const dir = this.a.x < this.b.x ? -1 : 1;
      this.a.x += dir * push; this.b.x -= dir * push;
    }
    for (const [atk, def] of [[this.a, this.b], [this.b, this.a]]) {
      const box = this.attackBox(atk);
      if (!box) continue;
      const body = this.bodyBox(def);
      if (box.x1 < body.x2 && box.x2 > body.x1 && box.y1 < body.y2 && box.y2 > body.y1) {
        this.resolveHit(atk, def, atk.move, (box.x1 + box.x2) / 2, def.y - 84);
      }
    }
    for (const p of this.projectiles) {
      p.x += p.vx * dt;
      if (p.vy) { p.y += p.vy * dt; p.vy += 900 * dt; }
      p.life -= dt;
      const foe = p.owner === this.a ? this.b : this.a;
      const body = this.bodyBox(foe);
      if (p.life > 0 && p.x > body.x1 && p.x < body.x2 && p.y > body.y1 && p.y < body.y2) {
        const fake = { hasHit: false, facing: Math.sign(p.vx), def: p.owner.def, meter: 0 };
        const move = { name: p.owner.def.specialName, kind: 'special', damage: p.damage, push: 220 };
        const saved = foe.meter;
        const hpBefore = foe.health;
        this.resolveHit(fake, foe, move, p.x, p.y);
        if (!fake.hasHit) foe.meter = saved;
        else p.owner.damageDealt += hpBefore - foe.health;
        p.life = 0;
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0 && p.x > 8 && p.x < 952);
    this.effects.update(dt);
    if (this.a.health <= 0 || this.b.health <= 0 || this.timer <= 0) {
      this.phase = PHASE.ROUND_END;
      this.phaseT = 0;
      if (this.a.health === this.b.health) {
        // Drawn round (time-out tie or double K.O.): BOTH fighters score.
        // Without this a passive or perfectly mirrored match could replay
        // drawn rounds forever and never reach a match end.
        this.winner = null;
        this.draw = true;
        this.a.wins += 1;
        this.b.wins += 1;
      } else {
        this.winner = this.a.health > this.b.health ? this.a : this.b;
        this.winner.wins += 1;
      }
      if (this.a.health <= 0 || this.b.health <= 0) sfx.ko();
    }
  }
}

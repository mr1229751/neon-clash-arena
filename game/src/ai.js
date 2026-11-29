// CPU opponent for single-player mode: approaches, keeps its favourite
// range, blocks some incoming attacks, and spends meter on its special.
// Reaction rolls use a seeded counter so a staged screenshot is repeatable.
export class CpuBrain {
  constructor() {
    this.tick = 0;
    this.plan = 'approach';
    this.planT = 0;
    this.queued = {};
  }

  think(me, foe, dt) {
    this.tick += 1;
    this.planT -= dt;
    const input = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
    Object.assign(input, this.queued);
    this.queued = {};
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const away = foe.x > me.x ? 'left' : 'right';
    if (this.planT <= 0) {
      this.planT = 0.28 + (this.tick % 5) * 0.05;
      const roll = (this.tick * 37) % 10;
      if (foe.state === 'attack' && dist < 130 && roll < 5) this.plan = 'block';
      else if (dist > 190) this.plan = 'approach';
      else if (dist < 70 && roll < 3) this.plan = 'retreat';
      else if (me.meter >= 25 && dist > 150 && roll < 6) this.plan = 'special';
      else this.plan = roll < 6 ? 'light' : 'heavy';
    }
    if (this.plan === 'approach') input[toward] = true;
    else if (this.plan === 'retreat') input[away] = true;
    else if (this.plan === 'block') input.block = true;
    else if (this.plan === 'light' && dist < 105) this.queued.light = true;
    else if (this.plan === 'heavy' && dist < 135) this.queued.heavy = true;
    else if (this.plan === 'special') this.queued.special = true;
    if (this.plan === 'approach' && dist < 120 && this.tick % 47 === 0) this.queued.jump = true;
    return input;
  }
}

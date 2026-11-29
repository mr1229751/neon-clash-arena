// Hit sparks, floating damage numbers and screen shake.
// Effects are pure decoration driven by the engine's hit events; they use a
// seeded-free but harmless visual jitter and never touch match state.
export class Effects {
  constructor() {
    this.sparks = [];
    this.numbers = [];
    this.shake = 0;
  }

  burst(x, y, color, power) {
    const count = power === 'heavy' ? 16 : 10;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.4;
      const speed = 90 + (i % 5) * 46;
      this.sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40, life: 0.32, color, size: power === 'heavy' ? 5 : 4 });
    }
    this.shake = power === 'heavy' ? 7 : 4;
  }

  blockSpark(x, y) {
    for (let i = 0; i < 8; i += 1) {
      this.sparks.push({ x, y, vx: (i - 4) * 40, vy: -60 - (i % 3) * 30, life: 0.22, color: '#bfe9ff', size: 3 });
    }
    this.shake = 2;
  }

  damage(x, y, amount, blocked) {
    this.numbers.push({ x, y, amount, blocked, life: 0.8 });
  }

  update(dt) {
    for (const s of this.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 500 * dt; s.life -= dt; }
    for (const n of this.numbers) { n.y -= 42 * dt; n.life -= dt; }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    this.numbers = this.numbers.filter((n) => n.life > 0);
    this.shake = Math.max(0, this.shake - dt * 26);
  }

  draw(ctx) {
    for (const s of this.sparks) {
      ctx.globalAlpha = Math.max(0, s.life / 0.32);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const n of this.numbers) {
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillStyle = n.blocked ? '#bfe9ff' : '#ffe14d';
      ctx.strokeStyle = 'rgba(10,8,24,0.9)';
      ctx.lineWidth = 4;
      const text = n.blocked ? 'BLOCK' : `-${n.amount}`;
      ctx.strokeText(text, n.x, n.y);
      ctx.fillText(text, n.x, n.y);
    }
  }
}

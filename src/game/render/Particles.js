export class VFXManager {
  constructor() {
    this.sparks = [];
    this.rings = [];
    this.arcOrbs = [];
    this.texts = [];
  }

  spawnSpark(x, y, color, count = 3, speed = 80, life = 0.35) {
    for (let i = 0; i < count; i++) {
      if (this.sparks.length > 260) this.sparks.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.8);
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        life,
        maxLife: life,
        size: 2 + Math.random() * 2.8,
      });
    }
  }

  spawnBurst(x, y, color, count = 12) {
    this.spawnSpark(x, y, color, count, 145, 0.48);
  }

  spawnRing(x, y, color, maxRadius = 56) {
    if (this.rings.length > 40) this.rings.shift();
    this.rings.push({
      x,
      y,
      color,
      radius: 8,
      maxRadius,
      life: 0.38,
      maxLife: 0.38,
    });
  }

  spawnArcOrb(x0, y0, x1, y1, color, duration = 0.25) {
    if (this.arcOrbs.length > 100) this.arcOrbs.shift();
    this.arcOrbs.push({
      x0,
      y0,
      x1,
      y1,
      color,
      t: 0,
      duration,
      lift: 22 + Math.random() * 18,
    });
  }

  spawnFloatingText(x, y, text, color = '#4ade80', size = 13) {
    if (this.texts.length > 65) this.texts.shift();
    this.texts.push({
      x,
      y,
      text,
      color,
      size,
      life: 0.85,
      maxLife: 0.85,
      vy: -42,
    });
  }

  update(dt) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const p = 1 - r.life / r.maxLife;
      r.radius = 8 + (r.maxRadius - 8) * (1 - Math.pow(1 - p, 2));
    }

    for (let i = this.arcOrbs.length - 1; i >= 0; i--) {
      const o = this.arcOrbs[i];
      o.t += dt / o.duration;
      if (o.t >= 1) {
        this.arcOrbs.splice(i, 1);
      }
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.94;
    }
  }

  render(ctx) {
    // Expanding shockwave rings
    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Sparks
    for (const p of this.sparks) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Arc orbs (resources / credits flying)
    for (const o of this.arcOrbs) {
      const t = Math.min(1, o.t);
      const x = o.x0 + (o.x1 - o.x0) * t;
      const y = o.y0 + (o.y1 - o.y0) * t - Math.sin(t * Math.PI) * o.lift;
      ctx.save();
      ctx.shadowColor = o.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating texts
    for (const t of this.texts) {
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${t.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(7, 11, 20, 0.85)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}

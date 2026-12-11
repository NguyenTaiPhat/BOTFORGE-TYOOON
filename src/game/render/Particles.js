// 16-bit Pixel Art VFX + Ambient Biome Pixel Weather + patch-gg/pixelfx live effects

import { PixelFxBridge } from './PixelFxBridge.js';

export class VFXManager {
  constructor() {
    this.sparks = [];
    this.rings = [];
    this.arcOrbs = [];
    this.texts = [];
    this.afterimages = [];
    this.weather = [];
    this.textScale = 1.15;
    this.pixelfx = new PixelFxBridge();
    this._initWeather();
  }

  setTextScale(scale) {
    this.textScale = Math.max(0.85, Math.min(1.5, Number(scale) || 1.0));
  }

  playFx(name, x, y, opts = {}) {
    this.pixelfx.spawn(name, x, y, opts);
  }

  _initWeather() {
    for (let i = 0; i < 42; i++) {
      this.weather.push({
        x: Math.random() * 1400,
        y: Math.random() * 900,
        size: i % 3 === 0 ? 4 : 2,
        speed: 18 + Math.random() * 34,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  spawnAfterimage(x, y, angle, color = '#38bdf8') {
    if (this.afterimages.length > 24) this.afterimages.shift();
    this.afterimages.push({
      x,
      y,
      angle,
      color,
      life: 0.24,
      maxLife: 0.24,
    });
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
        size: Math.random() < 0.35 ? 6 : 4,
      });
    }
  }

  spawnBurst(x, y, color, count = 12) {
    this.spawnSpark(x, y, color, count, 145, 0.45);
  }

  spawnRing(x, y, color, maxRadius = 56) {
    if (this.rings.length > 44) this.rings.shift();
    this.rings.push({
      x,
      y,
      color,
      radius: 10,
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
    if (this.texts.length > 70) this.texts.shift();
    this.texts.push({
      x,
      y,
      text,
      color,
      size,
      life: 0.88,
      maxLife: 0.88,
      vy: -42,
    });
  }

  update(dt) {
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i];
      a.life -= dt;
      if (a.life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.91;
      p.vy *= 0.91;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const p = 1 - r.life / r.maxLife;
      r.radius = 10 + (r.maxRadius - 10) * (1 - Math.pow(1 - p, 2));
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

    this.pixelfx.update(dt);
  }

  updateWeather(dt, weatherType, width, height) {
    const w = Math.max(400, width || 1280);
    const h = Math.max(300, height || 800);
    for (const p of this.weather) {
      p.phase += dt * 2.2;
      if (weatherType === 'ember') {
        p.y -= p.speed * 1.15 * dt;
        p.x += Math.sin(p.phase) * 18 * dt;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
      } else if (weatherType === 'snow') {
        p.y += p.speed * 0.95 * dt;
        p.x += (22 + Math.sin(p.phase) * 14) * dt;
        if (p.y > h + 10) {
          p.y = -10;
          p.x = Math.random() * w;
        }
        if (p.x > w + 10) p.x = -10;
      } else if (weatherType === 'aether') {
        p.y -= p.speed * 0.7 * dt;
        p.x += Math.cos(p.phase) * 14 * dt;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
      } else {
        // terra subtle ambient sparks
        p.y -= p.speed * 0.45 * dt;
        p.x += Math.sin(p.phase) * 10 * dt;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
      }
    }
  }

  renderWeather(ctx, weatherType) {
    ctx.save();
    for (let i = 0; i < this.weather.length; i++) {
      const p = this.weather[i];
      const px = Math.round(p.x / 2) * 2;
      const py = Math.round(p.y / 2) * 2;
      if (weatherType === 'ember') {
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#fde047';
      } else if (weatherType === 'snow') {
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = i % 2 === 0 ? '#e0f2fe' : '#67e8f9';
      } else if (weatherType === 'aether') {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#c084fc';
      } else {
        ctx.globalAlpha = 0.26;
        ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#7dd3fc';
      }
      ctx.fillRect(px, py, p.size, p.size);
    }
    ctx.restore();
  }

  render(ctx) {
    // 1. Pixel Dash Afterimages (crisp stepped squares)
    for (const a of this.afterimages) {
      const alpha = Math.max(0, a.life / a.maxLife) * 0.48;
      const ax = Math.round(a.x);
      const ay = Math.round(a.y);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = a.color;
      ctx.fillRect(ax - 12, ay - 12, 24, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ax - 4, ay - 4, 8, 8);
      ctx.restore();
    }

    // 2. Stepped Pixel Shockwave Rings
    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      const steps = Math.max(16, Math.min(36, Math.round(r.radius * 0.5)));
      const sz = alpha > 0.5 ? 4 : 2;
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = r.color;
      for (let k = 0; k < steps; k++) {
        const ang = (k / steps) * Math.PI * 2;
        const px = Math.round((r.x + Math.cos(ang) * r.radius) / 2) * 2;
        const py = Math.round((r.y + Math.sin(ang) * r.radius) / 2) * 2;
        ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
      }
      ctx.restore();
    }

    // 3. Crisp Pixel Square Sparks
    for (const p of this.sparks) {
      const alpha = Math.max(0, p.life / p.maxLife);
      const sz = alpha > 0.45 ? p.size : Math.max(2, p.size - 2);
      const px = Math.round(p.x / 2) * 2;
      const py = Math.round(p.y / 2) * 2;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(px - 1, py - 1, sz + 2, sz + 2);
      ctx.fillStyle = p.color;
      ctx.fillRect(px, py, sz, sz);
      ctx.restore();
    }

    // 4. Crisp Pixel Arc Orbs
    for (const o of this.arcOrbs) {
      const t = Math.min(1, o.t);
      const x = Math.round((o.x0 + (o.x1 - o.x0) * t) / 2) * 2;
      const y = Math.round((o.y0 + (o.y1 - o.y0) * t - Math.sin(t * Math.PI) * o.lift) / 2) * 2;
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(x - 5, y - 5, 10, 10);
      ctx.fillStyle = o.color;
      ctx.fillRect(x - 4, y - 4, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }

    // 4.5. Live 2-buffer color+light pixelfx animations
    this.pixelfx.render(ctx);

    // 5. Crisp Pixel Floating Texts
    for (const t of this.texts) {
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.6);
      const tx = Math.round(t.x);
      const ty = Math.round(t.y);
      ctx.save();
      ctx.globalAlpha = alpha;
      const sz = Math.max(10, Math.round(t.size * this.textScale));
      ctx.font = `700 ${sz}px "Pixelify Sans", "VT323", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#070a12';
      ctx.fillText(t.text, tx + 2, ty + 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#070a12';
      ctx.strokeText(t.text, tx, ty);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, tx, ty);
      ctx.restore();
    }
  }
}

import { formatMoney } from '../../data/format.js';
import { WORLD, ZONES, RESOURCES } from '../../data/resources.js';
import { CONVEYOR_LINES, MACHINES, DROPPERS, DRONE_CONFIGS } from '../../data/pads.js';

function elasticOut(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas, minimapCanvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.minimapCanvas = minimapCanvas;
    this.mctx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.resize();
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
  }

  screenToWorld(sx, sy, camera, zoom) {
    return {
      x: (sx - this.width / 2) / zoom + camera.x,
      y: (sy - this.height / 2) / zoom + camera.y,
    };
  }

  render(engine) {
    const ctx = this.ctx;
    const now = engine.time;
    const zoom = engine.input.zoom;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Clear deep background
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, this.width, this.height);

    // Camera transform + subtle screen shake
    const shakeX = engine.screenShake > 0 ? (Math.random() - 0.5) * engine.screenShake * 2 : 0;
    const shakeY = engine.screenShake > 0 ? (Math.random() - 0.5) * engine.screenShake * 2 : 0;

    ctx.save();
    ctx.translate(this.width / 2 + shakeX, this.height / 2 + shakeY);
    ctx.scale(zoom, zoom);
    ctx.translate(-engine.camera.x, -engine.camera.y);

    this._drawWorldGrid(ctx, engine);
    this._drawZones(ctx, engine, now);
    this._drawFactoryCore(ctx, engine, now);
    this._drawConveyors(ctx, engine, now);
    this._drawDroppers(ctx, engine, now);
    this._drawBeltItems(ctx, engine, now);
    this._drawMachines(ctx, engine, now);
    this._drawUpgradeTerminal(ctx, engine, now);
    this._drawAGICore(ctx, engine, now);
    this._drawBuyPads(ctx, engine, now);
    this._drawResourceNodes(ctx, engine, now);
    this._drawEnergyBarriers(ctx, engine, now);
    this._drawDrones(ctx, engine, now);
    this._drawPlayer(ctx, engine, now);
    this._drawObjectiveArrow(ctx, engine, now);
    engine.vfx.render(ctx);

    ctx.restore();

    // Screen-space Overclock vignette & Virtual Joystick
    if (engine.overclockActive > 0) {
      this._drawOverclockVignette(ctx, now);
    }
    this._drawJoystick(ctx, engine.input.joystick);

    ctx.restore();

    // Radar Minimap
    if (this.mctx) {
      this._drawMinimap(engine, now);
    }
  }

  _drawWorldGrid(ctx) {
    const step = 48;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = WORLD.minX; x <= WORLD.maxX; x += step) {
      ctx.moveTo(x, WORLD.minY);
      ctx.lineTo(x, WORLD.maxY);
    }
    for (let y = WORLD.minY; y <= WORLD.maxY; y += step) {
      ctx.moveTo(WORLD.minX, y);
      ctx.lineTo(WORLD.maxX, y);
    }
    ctx.stroke();

    // World outer border
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 4;
    ctx.strokeRect(WORLD.minX, WORLD.minY, WORLD.maxX - WORLD.minX, WORLD.maxY - WORLD.minY);
  }

  _drawZones(ctx, engine) {
    for (const z of ZONES) {
      const unlocked = engine.isZoneUnlocked(z.id);
      const b = z.bounds;
      ctx.save();
      ctx.fillStyle = unlocked ? z.bgTint : 'rgba(15, 23, 42, 0.32)';
      roundRect(ctx, b.x, b.y, b.w, b.h, 24);
      ctx.fill();

      ctx.strokeStyle = unlocked ? `${z.color}55` : 'rgba(100, 116, 139, 0.22)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 8]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Zone header watermark
      ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = unlocked ? `${z.color}aa` : 'rgba(148, 163, 184, 0.35)';
      ctx.textAlign = 'center';
      ctx.fillText(z.name, b.x + b.w / 2, b.y + 30);
      if (!unlocked) {
        ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = 'rgba(248, 113, 113, 0.55)';
        ctx.fillText('LOCKED — MỞ KHÓA CỔNG NĂNG LƯỢNG TẠI NHÀ MÁY', b.x + b.w / 2, b.y + 52);
      }
      ctx.restore();
    }
  }

  _drawFactoryCore(ctx, engine, now) {
    const c = WORLD.core;
    ctx.save();

    // Base industrial floor deck
    ctx.fillStyle = '#0e1628';
    roundRect(ctx, c.x, c.y, c.w, c.h, 26);
    ctx.fill();

    // Subtle glowing circuit lines inside factory floor
    ctx.strokeStyle = engine.overclockActive > 0
      ? 'rgba(251, 191, 36, 0.28)'
      : 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(-190, -155);
    ctx.moveTo(0, 10);
    ctx.lineTo(110, -155);
    ctx.moveTo(0, 10);
    ctx.lineTo(-170, 215);
    ctx.moveTo(0, 10);
    ctx.lineTo(155, 215);
    ctx.stroke();

    // Perimeter border
    ctx.strokeStyle = engine.overclockActive > 0
      ? 'rgba(251, 191, 36, 0.72)'
      : 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 3;
    roundRect(ctx, c.x, c.y, c.w, c.h, 26);
    ctx.stroke();

    // Corner beacons
    const corners = [
      [c.x + 18, c.y + 18],
      [c.x + c.w - 18, c.y + 18],
      [c.x + 18, c.y + c.h - 18],
      [c.x + c.w - 18, c.y + c.h - 18],
    ];
    const pulse = 0.55 + Math.sin(now * 4) * 0.45;
    for (const [cx, cy] of corners) {
      ctx.fillStyle = engine.overclockActive > 0 ? '#fbbf24' : '#38bdf8';
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Drone Docking Rings for unlocked drones
    for (const cfg of Object.values(DRONE_CONFIGS)) {
      if (!engine.unlockedPads.has(cfg.id)) continue;
      ctx.save();
      ctx.strokeStyle = `${cfg.color}66`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cfg.homeX, cfg.homeY, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `${cfg.color}18`;
      ctx.fill();
      ctx.font = '700 9px "Segoe UI", sans-serif';
      ctx.fillStyle = `${cfg.color}bb`;
      ctx.textAlign = 'center';
      ctx.fillText('DRONE BAY', cfg.homeX, cfg.homeY + 33);
      ctx.restore();
    }

    // Core label
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.textAlign = 'center';
    ctx.fillText('FACTORY CORE // BOTFORGE INDUSTRIES', 0, c.y + 24);

    ctx.restore();
  }

  _drawConveyors(ctx, engine, now) {
    const isOC = engine.overclockActive > 0;
    for (const line of CONVEYOR_LINES) {
      const unlocked = engine.isLineUnlocked(line.id);
      if (!unlocked) {
        // Subtle blueprint silhouette for Line 2 before unlock
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        roundRect(ctx, line.startX, line.y - line.width / 2, line.endX - line.startX, line.width, 10);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        continue;
      }

      const anim = engine.unlockAnims.has(line.unlockPadId)
        ? elasticOut(engine.unlockAnims.get(line.unlockPadId))
        : 1;

      ctx.save();
      if (anim < 1) {
        const cx = (line.startX + line.endX) / 2;
        ctx.translate(cx, line.y);
        ctx.scale(anim, anim);
        ctx.translate(-cx, -line.y);
      }

      const len = line.endX - line.startX;
      const topY = line.y - line.width / 2;

      // Belt track base
      ctx.fillStyle = '#182235';
      roundRect(ctx, line.startX, topY, len, line.width, 10);
      ctx.fill();

      // Side rails
      ctx.strokeStyle = isOC ? '#fbbf24' : '#334155';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Animated scrolling chevron arrows
      ctx.save();
      ctx.beginPath();
      ctx.rect(line.startX + 10, topY + 4, len - 20, line.width - 8);
      ctx.clip();
      ctx.strokeStyle = isOC ? 'rgba(251, 191, 36, 0.65)' : 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = 2.5;
      for (let x = line.startX - 32 + engine.beltScroll; x < line.endX + 32; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x - 7, line.y - 11);
        ctx.lineTo(x + 5, line.y);
        ctx.lineTo(x - 7, line.y + 11);
        ctx.stroke();
      }
      ctx.restore();

      // Intake Hopper
      const intake = line.intake;
      const pulse = 1 + Math.sin(now * 5) * 0.06;
      ctx.save();
      ctx.translate(intake.x, intake.y);
      ctx.fillStyle = 'rgba(6, 182, 212, 0.16)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, intake.r * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0c4a6e';
      roundRect(ctx, -26, -26, 52, 52, 12);
      ctx.fill();
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '800 10px "Segoe UI", sans-serif';
      ctx.fillStyle = '#e0f2fe';
      ctx.textAlign = 'center';
      ctx.fillText('NẠP LIỆU', 0, -2);
      ctx.font = '700 9px "Segoe UI", sans-serif';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`LINE ${line.id === 1 ? 'A' : 'B'}`, 0, 12);
      ctx.restore();

      // Export Sell Gate
      const gate = line.sellGate;
      ctx.save();
      ctx.translate(gate.x, gate.y);
      ctx.fillStyle = 'rgba(34, 197, 94, 0.15)';
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.5;
      roundRect(ctx, -28, -32, 56, 64, 12);
      ctx.fill();
      ctx.stroke();

      // Laser scanner beam
      ctx.strokeStyle = '#4ade80';
      ctx.shadowColor = '#22c55e';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(0, 26);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.font = '900 12px "Segoe UI", sans-serif';
      ctx.fillStyle = '#86efac';
      ctx.textAlign = 'center';
      ctx.fillText('XUẤT $', 0, -38);
      ctx.restore();

      ctx.restore();
    }
  }

  _drawDroppers(ctx, engine, now) {
    for (const d of Object.values(DROPPERS)) {
      if (!engine.unlockedPads.has(d.id)) continue;
      const anim = engine.unlockAnims.has(d.id) ? elasticOut(engine.unlockAnims.get(d.id)) : 1;
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(anim, anim);

      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 2.5;
      roundRect(ctx, -24, -22, 48, 44, 10);
      ctx.fill();
      ctx.stroke();

      // Pulsing core nozzle
      const glow = 0.55 + Math.sin(now * 6) * 0.45;
      ctx.fillStyle = d.color;
      ctx.globalAlpha = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.font = '800 9px "Segoe UI", sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText('AUTO', 0, -27);
      ctx.restore();
    }
  }

  _drawBeltItems(ctx, engine) {
    for (const item of engine.beltItems) {
      ctx.save();
      ctx.translate(item.x, item.y);

      if (item.tier === 0) {
        // Raw ore chunk
        ctx.fillStyle = item.color;
        ctx.strokeStyle = item.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-7, -5);
        ctx.lineTo(2, -8);
        ctx.lineTo(8, -2);
        ctx.lineTo(6, 7);
        ctx.lineTo(-5, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (item.tier === 1) {
        // Refined glowing ingot
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 8;
        ctx.fillStyle = '#fb923c';
        ctx.strokeStyle = '#ffedd5';
        ctx.lineWidth = 1.5;
        roundRect(ctx, -9, -6, 18, 12, 3);
        ctx.fill();
        ctx.stroke();
      } else if (item.tier === 2) {
        // Cyber microchip
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#0891b2';
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 1.6;
        roundRect(ctx, -8, -8, 16, 16, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(-3, -3, 6, 6);
      } else if (item.tier === 3) {
        // Quantum rotating prism
        ctx.rotate(item.pulse * 0.4);
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#c084fc';
        ctx.strokeStyle = '#f5d0fe';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(10, 0);
        ctx.lineTo(0, 10);
        ctx.lineTo(-10, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Tier 4: Radiant Singularity Core
        ctx.rotate(item.pulse * 0.7);
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const r = k % 2 === 0 ? 11 : 5;
          const a = (k * Math.PI) / 4;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  _drawMachines(ctx, engine, now) {
    for (const m of Object.values(MACHINES)) {
      if (!engine.unlockedPads.has(m.id)) continue;
      const anim = engine.unlockAnims.has(m.id) ? elasticOut(engine.unlockAnims.get(m.id)) : 1;
      const flash = engine.machineFlash[m.id] || 0;

      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.scale(anim, anim);

      // Top & Bottom arch pillars straddling the belt
      ctx.fillStyle = flash > 0.1 ? m.color : '#17233a';
      ctx.strokeStyle = m.color;
      ctx.lineWidth = 2.5;
      roundRect(ctx, -22, -36, 44, 15, 5);
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, -22, 21, 44, 15, 5);
      ctx.fill();
      ctx.stroke();

      // Active processing beam across belt
      ctx.save();
      ctx.shadowColor = m.color;
      ctx.shadowBlur = 10 + flash * 14;
      ctx.strokeStyle = m.accent;
      ctx.lineWidth = 2.5 + flash * 3;
      if (m.style === 'laser') {
        const sweep = Math.sin(now * 8) * 10;
        ctx.beginPath();
        ctx.moveTo(sweep, -21);
        ctx.lineTo(sweep, 21);
        ctx.stroke();
      } else if (m.style === 'quantum') {
        ctx.beginPath();
        ctx.arc(0, 0, 18, now * 3, now * 3 + Math.PI * 1.4);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-10, -21);
        ctx.lineTo(-10, 21);
        ctx.moveTo(10, -21);
        ctx.lineTo(10, 21);
        ctx.stroke();
      }
      ctx.restore();

      // Multiplier pill badge above machine
      ctx.fillStyle = '#090e1a';
      ctx.strokeStyle = m.color;
      ctx.lineWidth = 1.6;
      roundRect(ctx, -28, -55, 56, 17, 6);
      ctx.fill();
      ctx.stroke();
      ctx.font = '800 10px "Segoe UI", sans-serif';
      ctx.fillStyle = m.accent;
      ctx.textAlign = 'center';
      ctx.fillText(`x${m.mult}`, 0, -43);

      ctx.restore();
    }
  }

  _drawUpgradeTerminal(ctx, engine, now) {
    const t = WORLD.upgradeTerminal;
    ctx.save();
    ctx.translate(t.x, t.y);

    // Outer rotating dashed ring
    ctx.save();
    ctx.rotate(now * 0.8);
    ctx.strokeStyle = engine.canAffordAnyUpgrade() ? '#22c55e' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, t.r + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Base pad
    ctx.fillStyle = 'rgba(14, 42, 68, 0.85)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hover fill ring
    if (engine.player.onUpgradeTerminal && !engine.player.terminalOpenedOnce) {
      const p = Math.min(1, engine.player.terminalHoverTime / 0.45);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, t.r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
      ctx.stroke();
    }

    ctx.font = '900 16px "Segoe UI", sans-serif';
    ctx.fillStyle = '#e0f2fe';
    ctx.textAlign = 'center';
    ctx.fillText('⚡', 0, 2);
    ctx.font = '800 9px "Segoe UI", sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('NÂNG CẤP [U]', 0, 17);

    ctx.restore();
  }

  _drawAGICore(ctx, engine, now) {
    const c = WORLD.agiCore;
    const stage = engine.getAGIStage();
    ctx.save();
    ctx.translate(c.x, c.y);

    // Pedestal base
    ctx.fillStyle = '#0c1324';
    ctx.strokeStyle = stage >= 3 ? '#fbbf24' : stage >= 2 ? '#c084fc' : stage >= 1 ? '#38bdf8' : 'rgba(148,163,184,0.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (stage === 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, c.r - 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '800 10px "Segoe UI", sans-serif';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.textAlign = 'center';
      ctx.fillText('AGI CORE', 0, -2);
      ctx.fillText('CHƯA LẮP RÁP', 0, 12);
    } else {
      // Stage 1: Cooling turbines
      ctx.save();
      ctx.rotate(now * 1.1);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
        ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
        ctx.stroke();
      }
      ctx.restore();

      if (stage >= 2) {
        // Stage 2: Neural matrix orbiters
        ctx.save();
        ctx.rotate(-now * 2.2);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          ctx.fillStyle = '#e879f9';
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 34, Math.sin(a) * 34, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (stage >= 3) {
        // Stage 3: Blazing Singularity Core
        const r = 18 + Math.sin(now * 6) * 3;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 24;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '900 10px "Segoe UI", sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText('REBOOT READY [R]', 0, c.r + 16);
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '800 10px "Segoe UI", sans-serif';
        ctx.fillStyle = '#bae6fd';
        ctx.textAlign = 'center';
        ctx.fillText(`AGI CORE (${stage}/3)`, 0, c.r + 16);
      }
    }

    ctx.restore();
  }

  _drawBuyPads(ctx, engine, now) {
    const w = 114;
    const h = 58;

    for (const pad of engine.visiblePads) {
      const paid = engine.padProgress[pad.id] || 0;
      const remaining = Math.max(0, pad.cost - paid);
      const progress = Math.min(1, paid / pad.cost);
      const canFinish = engine.credits >= remaining;
      const canPaySome = engine.credits > 0;
      const pulse = canFinish ? 0.5 + Math.sin(now * 6) * 0.5 : 0;

      ctx.save();
      ctx.translate(pad.x, pad.y);

      // Subtle glowing halo if affordable
      if (canFinish) {
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 12 + pulse * 10;
      }

      // Pad base plate
      ctx.fillStyle = canFinish
        ? 'rgba(20, 83, 45, 0.85)'
        : canPaySome
          ? 'rgba(15, 23, 42, 0.92)'
          : 'rgba(15, 23, 42, 0.78)';
      roundRect(ctx, -w / 2, -h / 2, w, h, 11);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Progress fill bar inside pad
      if (progress > 0) {
        ctx.save();
        roundRect(ctx, -w / 2 + 2, -h / 2 + 2, w - 4, h - 4, 9);
        ctx.clip();
        ctx.fillStyle = 'rgba(34, 197, 94, 0.36)';
        ctx.fillRect(-w / 2, -h / 2, w * progress, h);
        ctx.restore();
      }

      // Neon border
      ctx.strokeStyle = canFinish ? '#4ade80' : pad.accent || '#64748b';
      ctx.lineWidth = canFinish ? 2.6 : 1.8;
      roundRect(ctx, -w / 2, -h / 2, w, h, 11);
      ctx.stroke();

      // Texts
      ctx.textAlign = 'center';
      ctx.font = '800 11px "Segoe UI", sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(pad.title, 0, -10);

      ctx.font = '600 9px "Segoe UI", sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(pad.sub, 0, 4);

      ctx.font = '900 13px "Segoe UI", sans-serif';
      ctx.fillStyle = canFinish ? '#4ade80' : '#fbbf24';
      ctx.fillText(formatMoney(remaining), 0, 21);

      ctx.restore();
    }
  }

  _drawResourceNodes(ctx, engine, now) {
    for (const node of engine.nodes) {
      const res = RESOURCES[node.type];
      ctx.save();

      if (!node.alive) {
        if (node.isEvent) {
          ctx.restore();
          continue;
        }
        // Holographic respawn ring
        const pct = 1 - Math.max(0, node.respawnTimer / res.respawn);
        ctx.translate(node.x, node.y);
        ctx.strokeStyle = `${res.color}33`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, node.radius * 0.72, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `${res.color}aa`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, node.radius * 0.72, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      const sx = node.hitShake > 0 ? (Math.random() - 0.5) * 5 : 0;
      const sy = node.hitShake > 0 ? (Math.random() - 0.5) * 5 : 0;
      ctx.translate(node.x + sx, node.y + sy);

      // Satellite event radar ping
      if (node.isEvent) {
        const ringR = node.radius + ((now * 55) % 48);
        const alpha = 1 - ((now * 55) % 48) / 48;
        ctx.strokeStyle = `rgba(250, 204, 21, ${alpha * 0.8})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Shadow base
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, node.radius * 0.5, node.radius * 0.9, node.radius * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crystal / Ore body
      ctx.save();
      ctx.rotate(node.rot);
      if (node.isMega || node.isEvent) {
        ctx.shadowColor = res.color;
        ctx.shadowBlur = 16;
      }
      ctx.fillStyle = node.hitFlash > 0 ? '#ffffff' : res.color;
      ctx.strokeStyle = res.accent;
      ctx.lineWidth = 2;
      const sides = node.isEvent ? 8 : node.isMega ? 7 : 6;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i * Math.PI * 2) / sides;
        const rad = node.radius * (i % 2 === 0 ? 1.0 : 0.76);
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner crystal facet
      ctx.fillStyle = `${res.accent}66`;
      ctx.beginPath();
      ctx.arc(-node.radius * 0.2, -node.radius * 0.2, node.radius * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Event label
      if (node.isEvent) {
        ctx.font = '900 11px "Segoe UI", sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText('★ SATELLITE CORE ★', 0, -node.radius - 14);
      }

      // HP bar when damaged
      if (node.hp < node.maxHp) {
        const bw = node.radius * 2;
        const pct = Math.max(0, node.hp / node.maxHp);
        ctx.fillStyle = 'rgba(7, 11, 20, 0.85)';
        roundRect(ctx, -bw / 2, -node.radius - 12, bw, 6, 3);
        ctx.fill();
        ctx.fillStyle = res.accent;
        roundRect(ctx, -bw / 2, -node.radius - 12, bw * pct, 6, 3);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  _drawEnergyBarriers(ctx, engine, now) {
    for (const z of ZONES) {
      if (engine.isZoneUnlocked(z.id) || !z.barrier) continue;
      const b = z.barrier;
      const pulse = 0.6 + Math.sin(now * 7) * 0.35;
      ctx.save();
      ctx.shadowColor = z.color;
      ctx.shadowBlur = 14;
      ctx.strokeStyle = z.color;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      // White inner laser core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      // Pylons
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = z.color;
      ctx.lineWidth = 2.5;
      for (const [px, py] of [[b.x1, b.y1], [b.x2, b.y2]]) {
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawDrones(ctx, engine) {
    for (const d of engine.drones) {
      // Mining laser beam
      if (d.state === 'MINE' && d.targetNode && d.targetNode.alive) {
        ctx.save();
        ctx.shadowColor = d.color;
        ctx.shadowBlur = 10;
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.targetNode.x, d.targetNode.y);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(d.x, d.y);

      // Subtle shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(0, 12, 13, 0, Math.PI * 2);
      ctx.fill();

      // 4 spinning hover rotors
      ctx.strokeStyle = `${d.color}88`;
      ctx.lineWidth = 1.5;
      const offsets = [[-12, -10], [12, -10], [-12, 10], [12, 10]];
      for (const [ox, oy] of offsets) {
        ctx.beginPath();
        ctx.arc(ox, oy, 5.5, d.rotorAngle, d.rotorAngle + Math.PI * 1.3);
        ctx.stroke();
      }

      // Drone chassis
      ctx.rotate(d.angle);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-10, -10);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Status LED
      ctx.fillStyle = d.cargo.length > 0 ? '#fbbf24' : d.color;
      ctx.beginPath();
      ctx.arc(2, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Mini cargo count dot if carrying
      if (d.cargo.length > 0) {
        ctx.save();
        ctx.font = '800 9px "Segoe UI", sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText(`${d.cargo.length}`, d.x, d.y - 16);
        ctx.restore();
      }
    }
  }

  _drawPlayer(ctx, engine, now) {
    const p = engine.player;
    const range = engine.getPlayerMagnetRange();

    // Subtle magnet/laser field ring when mining
    if (p.laserTargets.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, range, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Active Mining Laser Beams
    for (const target of p.laserTargets) {
      if (!target.alive) continue;
      ctx.save();
      const wobble = Math.sin(now * 40) * 1.5;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 16;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4.5 + wobble * 0.4;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(p.angle) * 16, p.y + Math.sin(p.angle) * 16);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Impact glow
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.arc(target.x, target.y, 5 + Math.abs(wobble), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Player shadow
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 19, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rotating Cyber-Engineer Bot body
    ctx.save();
    ctx.rotate(p.angle);

    // Side thruster pods
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    roundRect(ctx, -14, -18, 15, 7, 3);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -14, 11, 15, 7, 3);
    ctx.fill();
    ctx.stroke();

    // Main circular armored core
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing cyber visor
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#38bdf8';
    roundRect(ctx, 4, -8, 9, 16, 4);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Laser emitter barrel
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(14, -2.5, 6, 5);
    ctx.restore();

    // Visible Cargo Backpack Stack above robot!
    const maxShow = Math.min(p.cargo.length, 14);
    for (let i = 0; i < maxShow; i++) {
      const itemType = p.cargo[p.cargo.length - maxShow + i];
      const res = RESOURCES[itemType] || RESOURCES.scrap;
      const yOff = -22 - i * 4.2;
      ctx.fillStyle = res.color;
      ctx.strokeStyle = '#090e1a';
      ctx.lineWidth = 1;
      roundRect(ctx, -8, yOff, 16, 5.5, 2);
      ctx.fill();
      ctx.stroke();
    }

    // FULL badge if backpack at capacity
    const cap = engine.getPlayerCapacity();
    if (p.cargo.length >= cap) {
      const bounce = Math.sin(now * 9) * 2.5;
      ctx.font = '900 10px "Segoe UI", sans-serif';
      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'center';
      ctx.fillText('BALO ĐẦY! → NẠP LIỆU', 0, -28 - maxShow * 4.2 + bounce);
    }

    ctx.restore();
  }

  _drawObjectiveArrow(ctx, engine, now) {
    const target = engine.getObjectiveTarget();
    if (!target) return;

    const dx = target.x - engine.player.x;
    const dy = target.y - engine.player.y;
    const d = Math.hypot(dx, dy);
    if (d < 85) return;

    const ang = Math.atan2(dy, dx);
    const orbit = 42 + Math.sin(now * 7) * 3;
    const ax = engine.player.x + Math.cos(ang) * orbit;
    const ay = engine.player.y + Math.sin(ang) * orbit;

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.shadowColor = target.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = target.color;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, -6.5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawOverclockVignette(ctx, now) {
    const alpha = 0.12 + Math.sin(now * 8) * 0.05;
    const grad = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      Math.min(this.width, this.height) * 0.35,
      this.width / 2,
      this.height / 2,
      Math.max(this.width, this.height) * 0.7
    );
    grad.addColorStop(0, 'rgba(251, 191, 36, 0)');
    grad.addColorStop(1, `rgba(251, 191, 36, ${alpha})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  _drawJoystick(ctx, joy) {
    if (!joy.active || !joy.moved) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.fillStyle = 'rgba(14, 23, 42, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(joy.originX, joy.originY, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.beginPath();
    ctx.arc(joy.curX, joy.curY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawMinimap(engine, now) {
    const mctx = this.mctx;
    const mw = this.minimapCanvas.width;
    const mh = this.minimapCanvas.height;
    const worldW = WORLD.maxX - WORLD.minX;
    const worldH = WORLD.maxY - WORLD.minY;

    const toMX = (wx) => ((wx - WORLD.minX) / worldW) * mw;
    const toMY = (wy) => ((wy - WORLD.minY) / worldH) * mh;

    mctx.clearRect(0, 0, mw, mh);
    mctx.fillStyle = '#070b14';
    mctx.fillRect(0, 0, mw, mh);

    // Zones
    for (const z of ZONES) {
      const unlocked = engine.isZoneUnlocked(z.id);
      const b = z.bounds;
      mctx.fillStyle = unlocked ? `${z.color}2a` : 'rgba(51, 65, 85, 0.25)';
      mctx.fillRect(toMX(b.x), toMY(b.y), (b.w / worldW) * mw, (b.h / worldH) * mh);
    }

    // Factory Core
    const c = WORLD.core;
    mctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    mctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    mctx.lineWidth = 1;
    mctx.fillRect(toMX(c.x), toMY(c.y), (c.w / worldW) * mw, (c.h / worldH) * mh);
    mctx.strokeRect(toMX(c.x), toMY(c.y), (c.w / worldW) * mw, (c.h / worldH) * mh);

    // Visible Buy Pads
    for (const pad of engine.visiblePads) {
      const rem = pad.cost - (engine.padProgress[pad.id] || 0);
      mctx.fillStyle = engine.credits >= rem ? '#4ade80' : '#f59e0b';
      mctx.fillRect(toMX(pad.x) - 2, toMY(pad.y) - 2, 4, 4);
    }

    // Satellite Drop Event ping
    if (engine.satelliteNode && engine.satelliteNode.alive) {
      const sx = toMX(engine.satelliteNode.x);
      const sy = toMY(engine.satelliteNode.y);
      const r = 3 + ((now * 10) % 7);
      mctx.strokeStyle = '#fde047';
      mctx.lineWidth = 1.5;
      mctx.beginPath();
      mctx.arc(sx, sy, r, 0, Math.PI * 2);
      mctx.stroke();
      mctx.fillStyle = '#fde047';
      mctx.beginPath();
      mctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      mctx.fill();
    }

    // Drones
    for (const d of engine.drones) {
      mctx.fillStyle = d.color;
      mctx.beginPath();
      mctx.arc(toMX(d.x), toMY(d.y), 2.2, 0, Math.PI * 2);
      mctx.fill();
    }

    // Player dot
    mctx.fillStyle = '#ffffff';
    mctx.beginPath();
    mctx.arc(toMX(engine.player.x), toMY(engine.player.y), 3.4, 0, Math.PI * 2);
    mctx.fill();
  }
}

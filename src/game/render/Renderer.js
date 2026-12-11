import { formatMoney } from '../../data/format.js';
import { RESOURCES } from '../../data/resources.js';
import { MATERIALS } from '../../data/crafting.js';
import {
  CONVEYOR_LINES,
  MACHINES,
  DROPPERS,
  DRONE_CONFIGS,
  SUPPORT_STRUCTURES,
} from '../../data/pads.js';
import { canPayPadRequirements } from '../systems/PadSystem.js';
import { WORLD_FEATURES } from '../../data/worldFeatures.js';
import { PixelSpriteBank } from './PixelSprites.js';
import { PixelTileBank } from './PixelTiles.js';
import { MapEnvironmentRenderer } from './MapEnvironmentRenderer.js';

const PIXEL_FONT = '"Pixelify Sans", "VT323", monospace';
let WORLD_TEXT_SCALE = 1.15;

function elasticOut(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
}

function drawPixelPanel(ctx, x, y, w, h, fill, border, hi = null) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);

  // Hard dark outline
  ctx.fillStyle = '#0d111d';
  ctx.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);

  // Main fill
  ctx.fillStyle = fill;
  ctx.fillRect(rx, ry, rw, rh);

  // Inner pixel border
  ctx.fillStyle = border;
  ctx.fillRect(rx, ry, rw, 2);
  ctx.fillRect(rx, ry + rh - 2, rw, 2);
  ctx.fillRect(rx, ry, 2, rh);
  ctx.fillRect(rx + rw - 2, ry, 2, rh);

  // Subtle top highlight strip
  if (hi) {
    ctx.fillStyle = hi;
    ctx.fillRect(rx + 2, ry + 2, rw - 4, 2);
  }
}

function drawPixelCircleDots(ctx, cx, cy, r, color, stepCount = 24, dotSize = 3, phase = 0) {
  ctx.fillStyle = color;
  for (let i = 0; i < stepCount; i++) {
    const a = phase + (i / stepCount) * Math.PI * 2;
    const px = Math.round(cx + Math.cos(a) * r);
    const py = Math.round(cy + Math.sin(a) * r);
    ctx.fillRect(px - Math.floor(dotSize / 2), py - Math.floor(dotSize / 2), dotSize, dotSize);
  }
}

function drawPixelText(ctx, text, x, y, size, color, align = 'center') {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const scaledSize = Math.max(9, Math.round(size * WORLD_TEXT_SCALE));
  ctx.font = `700 ${scaledSize}px ${PIXEL_FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = '#070a12';
  ctx.fillText(text, rx + 1, ry + 2);
  ctx.fillStyle = color;
  ctx.fillText(text, rx, ry);
}

export class Renderer {
  constructor(canvas, minimapCanvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.minimapCanvas = minimapCanvas;
    this.mctx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
    this.sprites = new PixelSpriteBank();
    this.tiles = new PixelTileBank();
    this.envRenderer = new MapEnvironmentRenderer();
    this._groundPatterns = {};
    this._deckPatterns = {};
    this._lastRenderTime = 0;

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
    this.ctx.imageSmoothingEnabled = false;
    if (this.mctx) this.mctx.imageSmoothingEnabled = false;
  }

  setTextScale(scale) {
    const s = Math.max(0.85, Math.min(1.5, Number(scale) || 1.0));
    WORLD_TEXT_SCALE = s;
    this.envRenderer.setTextScale(s);
  }

  _getGroundPattern(mapId) {
    if (!this._groundPatterns[mapId]) {
      this._groundPatterns[mapId] = this.tiles.getGroundPattern(this.ctx, mapId);
    }
    return this._groundPatterns[mapId];
  }

  _getDeckPattern(mapId) {
    if (!this._deckPatterns[mapId]) {
      this._deckPatterns[mapId] = this.tiles.getDeckPattern(this.ctx, mapId);
    }
    return this._deckPatterns[mapId];
  }

  screenToWorld(sx, sy, camera, zoom) {
    return {
      x: (sx - this.width / 2) / zoom + camera.x,
      y: (sy - this.height / 2) / zoom + camera.y,
    };
  }

  minimapToWorld(mx, my, mapCfg) {
    const mw = this.minimapCanvas ? this.minimapCanvas.width : 170;
    const mh = this.minimapCanvas ? this.minimapCanvas.height : 140;
    const b = mapCfg.bounds;
    return {
      x: b.minX + (mx / mw) * (b.maxX - b.minX),
      y: b.minY + (my / mh) * (b.maxY - b.minY),
    };
  }

  worldToMinimap(wx, wy, mapCfg) {
    const mw = this.minimapCanvas ? this.minimapCanvas.width : 170;
    const mh = this.minimapCanvas ? this.minimapCanvas.height : 140;
    const b = mapCfg.bounds;
    return {
      x: ((wx - b.minX) / (b.maxX - b.minX)) * mw,
      y: ((wy - b.minY) / (b.maxY - b.minY)) * mh,
    };
  }

  render(engine) {
    const ctx = this.ctx;
    const now = engine.time;
    const dt = Math.min(0.05, Math.max(0.001, now - this._lastRenderTime));
    this._lastRenderTime = now;
    const animFrame = Math.floor(now * 6) & 1;
    const slowFrame = Math.floor(now * 3) & 1;
    const zoom = engine.input.zoom;
    const mapCfg = engine.getCurrentMapConfig();
    const state = engine.getCurrentMapState();
    const mapId = engine.currentMapId;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.scale(this.dpr, this.dpr);

    ctx.fillStyle = mapCfg.theme.bg;
    ctx.fillRect(0, 0, this.width, this.height);

    const shakeX = engine.screenShake > 0 ? Math.round((Math.random() - 0.5) * engine.screenShake * 2) : 0;
    const shakeY = engine.screenShake > 0 ? Math.round((Math.random() - 0.5) * engine.screenShake * 2) : 0;

    ctx.save();
    ctx.translate(Math.round(this.width / 2 + shakeX), Math.round(this.height / 2 + shakeY));
    ctx.scale(zoom, zoom);
    ctx.translate(-Math.round(engine.camera.x), -Math.round(engine.camera.y));

    this.envRenderer.drawTerrainBackdrop(ctx, engine, mapCfg, mapId, this._getGroundPattern(mapId), now);
    this._drawZones(ctx, engine, mapCfg, mapId);
    this._drawFactoryCore(ctx, engine, mapCfg, mapId, state, now);
    this.envRenderer.drawDecorAndFeatures(ctx, engine, mapId, now);
    this._drawConveyors(ctx, engine, mapId, now);
    this._drawDroppers(ctx, engine, mapId, now);
    this._drawSupportStructures(ctx, engine, mapId, now, slowFrame);
    this._drawBeltItems(ctx, state);
    this._drawMachines(ctx, engine, mapId, now, animFrame);
    this._drawTerminals(ctx, engine, mapCfg, now);
    if (mapCfg.agiCore) this._drawAGICore(ctx, engine, mapCfg.agiCore, now);
    this._drawBuyPads(ctx, engine, now);
    this._drawHazards(ctx, state, now);
    this._drawSweepers(ctx, engine, state, mapId, now);
    this._drawWorldProps(ctx, engine, state, mapId, now, slowFrame);
    this._drawResourceNodes(ctx, engine, state, mapId, now, slowFrame);
    this._drawEnergyOrbs(ctx, state, now);
    this._drawEnergyBarriers(ctx, engine, mapCfg, mapId, now);
    this.envRenderer.drawAmbientLoops(ctx, engine, mapCfg, mapId, dt, engine.camera, this.width, this.height, zoom);
    this._drawDrones(ctx, engine, mapId, now, animFrame);
    this._drawRogueBots(ctx, state, mapId, now, animFrame);
    this._drawTurretBeams(ctx, state);
    this._drawProjectiles(ctx, state);
    this._drawPlayer(ctx, engine, now, animFrame);
    if (engine.started) this._drawObjectiveArrow(ctx, engine, now);
    engine.vfx.render(ctx);

    ctx.restore();

    // Screen-space Cryo Blizzard fog + conical Robot Headlamp
    this.envRenderer.drawCryoBlizzardAndHeadlamp(ctx, engine, this.width, this.height, engine.camera, zoom, now);

    // Screen-space ambient biome pixel weather
    engine.vfx.renderWeather(ctx, mapCfg.theme.weather);

    // Status edge vignettes
    if (engine.overclockActive > 0) {
      this._drawScreenBorderGlow(ctx, '#fbbf24', 0.25 + Math.sin(now * 8) * 0.1);
    } else if (engine.player.isChilled) {
      this._drawScreenBorderGlow(ctx, '#67e8f9', 0.28);
    } else if (engine.player.shieldFlash > 0) {
      this._drawScreenBorderGlow(ctx, '#f43f5e', 0.4);
    }

    this._drawJoystick(ctx, engine.input.joystick);
    ctx.restore();

    if (this.mctx) {
      this._drawMinimap(engine, mapCfg, state, mapId, now);
    }
  }

  _drawWorldTerrain(ctx, mapCfg, mapId) {
    const b = mapCfg.bounds;
    const w = b.maxX - b.minX;
    const h = b.maxY - b.minY;

    ctx.fillStyle = this._getGroundPattern(mapId);
    ctx.fillRect(b.minX, b.minY, w, h);

    // Crisp pixel world perimeter wall
    ctx.fillStyle = '#0d111d';
    ctx.fillRect(b.minX - 6, b.minY - 6, w + 12, 8);
    ctx.fillRect(b.minX - 6, b.maxY - 2, w + 12, 8);
    ctx.fillRect(b.minX - 6, b.minY - 6, 8, h + 12);
    ctx.fillRect(b.maxX - 2, b.minY - 6, 8, h + 12);

    ctx.strokeStyle = mapCfg.theme.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(b.minX, b.minY, w, h);
  }

  _drawZones(ctx, engine, mapCfg, mapId) {
    for (const z of mapCfg.zones) {
      const unlocked = engine.isZoneUnlocked(z.id, mapId);
      const isSurged = engine.marketSurge && engine.marketSurge.mapId === mapId && engine.marketSurge.zone === z.id;
      const b = z.bounds;

      ctx.save();
      ctx.fillStyle = unlocked ? z.bgTint : 'rgba(9, 13, 24, 0.48)';
      ctx.fillRect(b.x, b.y, b.w, b.h);

      // Crisp pixel dashed border
      ctx.strokeStyle = isSurged
        ? '#38bdf8'
        : unlocked
          ? `${z.color}88`
          : 'rgba(100, 116, 139, 0.32)';
      ctx.lineWidth = isSurged ? 4 : 2;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
      ctx.setLineDash([]);

      // Zone title pixel plaque
      const cx = b.x + b.w / 2;
      drawPixelText(
        ctx,
        z.name,
        cx,
        b.y + 28,
        15,
        unlocked ? z.color : 'rgba(148, 163, 184, 0.5)'
      );
      if (!unlocked) {
        drawPixelText(ctx, '[KHÓA] MỞ CỔNG NĂNG LƯỢNG TẠI CĂN CỨ', cx, b.y + 48, 12, '#f87171');
      } else if (isSurged) {
        drawPixelText(
          ctx,
          `SỐT GIÁ x${engine.marketSurge.mult} (${Math.ceil(engine.marketSurge.timeLeft)}s)`,
          cx,
          b.y + 48,
          13,
          '#38bdf8'
        );
      }
      ctx.restore();
    }
  }

  _drawFactoryCore(ctx, engine, mapCfg, mapId, state, now) {
    const c = mapCfg.core;
    const pwr = engine.getPowerStats();
    ctx.save();

    // Outer dark pixel outline
    ctx.fillStyle = '#0d111d';
    ctx.fillRect(c.x - 6, c.y - 6, c.w + 12, c.h + 12);

    // Seamless pixel riveted deck tile pattern
    ctx.fillStyle = this._getDeckPattern(mapId);
    ctx.fillRect(c.x, c.y, c.w, c.h);

    // Industrial yellow/black pixel hazard stripe along top & bottom edges
    const stripeW = 16;
    const stripeColor = pwr.brownout
      ? '#ef4444'
      : engine.overclockActive > 0
        ? '#fde047'
        : mapCfg.theme.accent;
    for (let sx = c.x; sx < c.x + c.w; sx += stripeW) {
      const idx = Math.floor((sx - c.x) / stripeW);
      ctx.fillStyle = idx % 2 === 0 ? stripeColor : '#0d111d';
      ctx.fillRect(sx, c.y, Math.min(stripeW, c.x + c.w - sx), 4);
      ctx.fillRect(sx, c.y + c.h - 4, Math.min(stripeW, c.x + c.w - sx), 4);
    }

    // Crisp perimeter border
    ctx.strokeStyle = pwr.brownout
      ? '#ef4444'
      : engine.overclockActive > 0
        ? '#fbbf24'
        : state.rogueBots.length > 0
          ? '#fb7185'
          : mapCfg.theme.coreStroke;
    ctx.lineWidth = 4;
    ctx.strokeRect(c.x, c.y, c.w, c.h);

    // Corner pixel beacon lamps
    const corners = [
      [c.x + 14, c.y + 14],
      [c.x + c.w - 22, c.y + 14],
      [c.x + 14, c.y + c.h - 22],
      [c.x + c.w - 22, c.y + c.h - 22],
    ];
    const on = (Math.floor(now * 4) & 1) === 0;
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(cx - 2, cy - 2, 12, 12);
      ctx.fillStyle = on
        ? pwr.brownout
          ? '#ef4444'
          : engine.overclockActive > 0
            ? '#fde047'
            : mapCfg.theme.accent
        : '#334155';
      ctx.fillRect(cx, cy, 8, 8);
    }

    // Drone Bays for current map
    for (const cfg of Object.values(DRONE_CONFIGS)) {
      if ((cfg.mapId || 'terra') !== mapId || !engine.unlockedPads.has(cfg.id)) continue;
      drawPixelPanel(ctx, cfg.homeX - 20, cfg.homeY - 20, 40, 40, '#101a2d', cfg.color);
      ctx.fillStyle = cfg.color;
      ctx.fillRect(cfg.homeX - 4, cfg.homeY - 4, 8, 8);
      drawPixelText(ctx, cfg.role === 'support' ? 'SUPPORT' : 'DRONE BAY', cfg.homeX, cfg.homeY + 32, 10, cfg.color);
    }

    // Core Header Plaque (centered dynamically on any asymmetric core!)
    drawPixelText(
      ctx,
      pwr.brownout
        ? `SỤT ÁP ĐIỆN (${pwr.used}/${pwr.capacity} MW) - XÂY THÊM LÒ ĐIỆN!`
        : `${mapCfg.name} // BOTFORGE PIXEL v4.5`,
      Math.round(c.x + c.w / 2),
      c.y + 24,
      13,
      pwr.brownout ? '#fca5a5' : '#94a3b8'
    );

    ctx.restore();
  }

  _drawConveyors(ctx, engine, mapId, now) {
    const isOC = engine.overclockActive > 0;
    const isMaglev = engine.unlockedPads.has('belt_speed_2');

    for (const line of CONVEYOR_LINES) {
      if ((line.mapId || 'terra') !== mapId) continue;
      const unlocked = engine.isLineUnlocked(line.id);
      const len = line.endX - line.startX;
      const topY = Math.round(line.y - line.width / 2);

      if (!unlocked) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.strokeRect(line.startX, topY, len, line.width);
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

      // Outer conveyor frame
      const beltBg =
        mapId === 'aether'
          ? '#241b38'
          : mapId === 'volcano'
            ? '#2b140e'
            : mapId === 'cryo'
              ? '#0e2236'
              : '#162033';
      const railCol = isOC ? '#fbbf24' : isMaglev ? '#38bdf8' : '#475569';

      ctx.fillStyle = '#0d111d';
      ctx.fillRect(line.startX - 2, topY - 4, len + 4, line.width + 8);
      ctx.fillStyle = railCol;
      ctx.fillRect(line.startX, topY - 2, len, 4);
      ctx.fillRect(line.startX, topY + line.width - 2, len, 4);
      ctx.fillStyle = beltBg;
      ctx.fillRect(line.startX, topY + 2, len, line.width - 4);

      // Scrolling pixel conveyor slats + pixel chevrons
      ctx.save();
      ctx.beginPath();
      ctx.rect(line.startX + 4, topY + 3, len - 8, line.width - 6);
      ctx.clip();
      const scrollSnap = Math.round(engine.beltScroll / 2) * 2;
      const chevCol = isOC
        ? '#fde047'
        : mapId === 'aether'
          ? '#fbbf24'
          : mapId === 'volcano'
            ? '#f97316'
            : mapId === 'cryo'
              ? '#67e8f9'
              : '#38bdf8';

      for (let x = line.startX - 32 + scrollSnap; x < line.endX + 32; x += 32) {
        // Steel slat line
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(Math.round(x - 14), topY + 4, 2, line.width - 8);
        // Pixel right-arrow chevron
        ctx.fillStyle = chevCol;
        const ax = Math.round(x);
        const ay = Math.round(line.y);
        ctx.fillRect(ax - 6, ay - 8, 4, 4);
        ctx.fillRect(ax - 2, ay - 4, 4, 4);
        ctx.fillRect(ax + 2, ay - 2, 4, 4);
        ctx.fillRect(ax - 2, ay + 2, 4, 4);
        ctx.fillRect(ax - 6, ay + 6, 4, 4);
      }
      ctx.restore();

      // Pixel Intake Hopper
      const intake = line.intake;
      const pulseOff = Math.floor(now * 4) % 2 === 0 ? 0 : 2;
      const lineLetter = ['?', 'A', 'B', 'C', 'D', 'E'][line.id] || 'A';
      drawPixelPanel(
        ctx,
        intake.x - 28 - pulseOff,
        intake.y - 28 - pulseOff,
        56 + pulseOff * 2,
        56 + pulseOff * 2,
        '#0c3757',
        '#38bdf8',
        '#7dd3fc'
      );
      drawPixelText(ctx, 'NẠP LIỆU', intake.x, intake.y - 2, 11, '#f0f9ff');
      drawPixelText(ctx, `LINE ${lineLetter}`, intake.x, intake.y + 13, 10, '#38bdf8');

      // Pixel Export Sell Gate
      const gate = line.sellGate;
      drawPixelPanel(ctx, gate.x - 26, gate.y - 32, 52, 64, '#0f2e1f', '#4ade80', '#86efac');
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(Math.round(gate.x - 2), Math.round(gate.y - 26), 4, 52);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(gate.x - 1), Math.round(gate.y - 24), 2, 48);
      drawPixelText(ctx, 'XUẤT $', gate.x, gate.y - 38, 12, '#86efac');

      ctx.restore();
    }
  }

  _drawDroppers(ctx, engine, mapId, now) {
    const pulse = (Math.floor(now * 5) & 1) === 0;
    for (const d of Object.values(DROPPERS)) {
      if ((d.mapId || 'terra') !== mapId || !engine.unlockedPads.has(d.id)) continue;
      const anim = engine.unlockAnims.has(d.id) ? elasticOut(engine.unlockAnims.get(d.id)) : 1;
      const lv = engine.getDropperLevel(d.id);
      const line = CONVEYOR_LINES.find((l) => l.id === d.lineId);

      // Pixel chute pipe to conveyor
      if (line && Math.abs(d.y - line.y) > 20) {
        const px = Math.round(d.x - 5);
        const py0 = Math.round(d.y + 18);
        const ph = Math.round(line.y - 12 - py0);
        ctx.fillStyle = '#0d111d';
        ctx.fillRect(px - 2, py0, 14, ph);
        ctx.fillStyle = '#334155';
        ctx.fillRect(px, py0, 10, ph);
        ctx.fillStyle = d.color;
        ctx.fillRect(px + 3, py0, 4, ph);
      }

      ctx.save();
      ctx.translate(Math.round(d.x), Math.round(d.y));
      ctx.scale(anim, anim);

      drawPixelPanel(ctx, -22, -20, 44, 40, '#1e293b', d.color, '#64748b');
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(-10, -10, 20, 20);
      ctx.fillStyle = pulse ? d.color : '#fde047';
      ctx.fillRect(-8, -8, 16, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-4, -4, 6, 6);

      drawPixelText(ctx, lv > 1 ? `AUTO Lv.${lv}` : 'AUTO', 0, -26, 10, '#f8fafc');
      ctx.restore();
    }
  }

  _drawSupportStructures(ctx, engine, mapId, now, slowFrame) {
    for (const st of Object.values(SUPPORT_STRUCTURES)) {
      if ((st.mapId || 'terra') !== mapId || !engine.unlockedPads.has(st.id)) continue;
      const anim = engine.unlockAnims.has(st.id) ? elasticOut(engine.unlockAnims.get(st.id)) : 1;

      ctx.save();
      ctx.translate(Math.round(st.x), Math.round(st.y));
      ctx.scale(anim, anim);

      if (st.isReactor) {
        const spr = this.sprites.getReactor(st.id, st.color, slowFrame);
        const w = spr.width * 3;
        const h = spr.height * 3;
        ctx.drawImage(spr, -Math.round(w / 2), -Math.round(h / 2), w, h);
        drawPixelText(ctx, `+${st.powerGen} MW`, 0, -Math.round(h / 2) - 8, 11, st.color);
      } else if (st.dps) {
        const spr = this.sprites.getTurret(st.id, st.color, slowFrame);
        const w = spr.width * 3;
        const h = spr.height * 3;
        ctx.drawImage(spr, -Math.round(w / 2), -Math.round(h / 2), w, h);
        drawPixelText(ctx, 'DEFENSE PYLON', 0, -Math.round(h / 2) - 8, 10, st.color);
      } else if (st.id === 'capacitor_1') {
        drawPixelPanel(ctx, -30, -20, 60, 40, '#172033', '#fbbf24', '#fde047');
        const col = slowFrame === 0 ? '#fbbf24' : '#fef08a';
        ctx.fillStyle = '#0d111d';
        ctx.fillRect(-20, -10, 14, 20);
        ctx.fillRect(6, -10, 14, 20);
        ctx.fillStyle = col;
        ctx.fillRect(-18, -8, 10, 16);
        ctx.fillRect(8, -8, 10, 16);
        drawPixelText(ctx, 'OC CAPACITOR', 0, -26, 10, '#fde047');
      } else if (st.id === 'market_tower') {
        drawPixelPanel(ctx, -24, -24, 48, 48, '#112520', '#4ade80', '#86efac');
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(-4, -14, 8, 28);
        ctx.fillRect(-14, -4, 28, 8);
        ctx.fillStyle = slowFrame === 0 ? '#ffffff' : '#fde047';
        ctx.fillRect(-4, -4, 8, 8);
        drawPixelText(ctx, 'MARKET UPLINK', 0, -30, 10, '#86efac');
      } else if (st.id === 'alloy_lab') {
        drawPixelPanel(ctx, -28, -24, 56, 48, '#1f1433', '#c084fc', '#e9d5ff');
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(-12, -12, 24, 24);
        ctx.fillStyle = slowFrame === 0 ? '#fde047' : '#ffffff';
        ctx.fillRect(-6, -6, 12, 12);
        drawPixelText(ctx, 'ALLOY LAB', 0, -30, 10, '#e9d5ff');
      }
      ctx.restore();
    }
  }

  _drawBeltItems(ctx, state) {
    for (const item of state.beltItems) {
      const spr = this.sprites.getBeltItem(item.tier, item.color, item.accent, item.isGolden);
      const w = spr.width * 2;
      const h = spr.height * 2;
      const ix = Math.round(item.x - w / 2);
      const iy = Math.round(item.y - h / 2);

      if (item.isGolden) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ix - 2, iy - 2, 4, 2);
        ctx.fillRect(ix + w - 2, iy - 2, 4, 2);
        ctx.fillRect(ix - 2, iy + h, 4, 2);
        ctx.fillRect(ix + w - 2, iy + h, 4, 2);
      } else if (item.isClone) {
        ctx.fillStyle = '#6ee7b7';
        ctx.fillRect(ix - 2, iy - 2, 3, 3);
        ctx.fillRect(ix + w - 1, iy + h - 1, 3, 3);
      }

      ctx.drawImage(spr, ix, iy, w, h);
    }
  }

  _drawMachines(ctx, engine, mapId, now, animFrame) {
    for (const m of Object.values(MACHINES)) {
      if ((m.mapId || 'terra') !== mapId || !engine.unlockedPads.has(m.id)) continue;
      const anim = engine.unlockAnims.has(m.id) ? elasticOut(engine.unlockAnims.get(m.id)) : 1;
      const flash = engine.machineFlash[m.id] || 0;
      const lv = engine.getMachineLevel(m.id);
      const isBoosted = engine.boostedMachineId === m.id;
      const isGlitched = engine.glitchedMachines.has(m.id);

      ctx.save();
      ctx.translate(Math.round(m.x), Math.round(m.y));
      ctx.scale(anim, anim);

      if (isBoosted) {
        drawPixelCircleDots(ctx, 0, 0, 38, '#4ade80', 16, 4, now * 3);
      } else if (isGlitched) {
        drawPixelCircleDots(ctx, 0, 0, 38, '#fb7185', 16, 4, -now * 5);
      }

      const spr = this.sprites.getMachine(m.id, m.color, m.accent, m.style, flash > 0.2 ? 1 : animFrame);
      const sw = spr.width * 2.6;
      const sh = spr.height * 2.6;
      ctx.drawImage(spr, -Math.round(sw / 2), -Math.round(sh / 2), Math.round(sw), Math.round(sh));

      // Level pips on bottom rail
      if (lv > 1) {
        const pips = Math.min(lv - 1, 5);
        const startX = -((pips - 1) * 8) / 2;
        for (let p = 0; p < pips; p++) {
          ctx.fillStyle = '#0d111d';
          ctx.fillRect(Math.round(startX + p * 8 - 3), 26, 6, 6);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(Math.round(startX + p * 8 - 2), 27, 4, 4);
        }
      }

      const effMult = engine.getMachineEffectiveMult(m.id);
      const label = m.isDuplicator
        ? `CLONE ${Math.round(engine.getDuplicatorChance(m.id) * 100)}%`
        : `x${effMult.toFixed(effMult % 1 === 0 ? 0 : 1)}`;

      drawPixelPanel(
        ctx,
        -34,
        -58,
        68,
        18,
        '#090e1a',
        isGlitched ? '#fb7185' : isBoosted ? '#4ade80' : m.color
      );
      drawPixelText(
        ctx,
        label,
        0,
        -45,
        11,
        isGlitched ? '#fda4af' : isBoosted ? '#86efac' : m.accent
      );

      ctx.restore();
    }
  }

  _drawTerminals(ctx, engine, mapCfg, now) {
    if (mapCfg.upgradeTerminal) {
      this._drawPixelTerminal(ctx, mapCfg.upgradeTerminal, {
        kind: 'upgrade',
        label: 'NÂNG CẤP [U]',
        color: '#38bdf8',
        highlight: engine.canAffordAnyUpgrade() ? '#4ade80' : '#38bdf8',
        hoverPct:
          engine.player.onUpgradeTerminal && !engine.player.terminalOpenedOnce && !engine.activeModal
            ? Math.min(1, engine.player.terminalHoverTime / 0.45)
            : 0,
        now,
      });
    }
    if (mapCfg.workshopTerminal) {
      this._drawPixelTerminal(ctx, mapCfg.workshopTerminal, {
        kind: 'workshop',
        label: 'CHẾ TẠO [C]',
        color: '#f59e0b',
        highlight: engine.canCraftAnything() ? '#fde047' : '#f59e0b',
        hoverPct:
          engine.player.onWorkshopTerminal && !engine.player.workshopOpenedOnce && !engine.activeModal
            ? Math.min(1, engine.player.workshopHoverTime / 0.45)
            : 0,
        now: -now,
      });
    }
  }

  _drawPixelTerminal(ctx, t, { kind, label, color, highlight, hoverPct, now }) {
    const r = t.r;
    ctx.save();
    ctx.translate(Math.round(t.x), Math.round(t.y));

    drawPixelCircleDots(ctx, 0, 0, r + 8, highlight, 16, 4, now * 0.9);
    drawPixelPanel(ctx, -r, -r, r * 2, r * 2, '#101d32', color, highlight);

    // Draw crisp pixel emblem (ZERO emojis!)
    if (kind === 'upgrade') {
      // Pixel Lightning Bolt
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-2, -18, 8, 6);
      ctx.fillRect(-6, -12, 10, 6);
      ctx.fillRect(-10, -6, 18, 4);
      ctx.fillRect(-2, -2, 8, 6);
      ctx.fillRect(-6, 4, 8, 6);
    } else {
      // Pixel Anvil / Wrench
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-12, -14, 24, 6);
      ctx.fillRect(-8, -8, 16, 6);
      ctx.fillRect(-4, -2, 8, 6);
      ctx.fillRect(-10, 4, 20, 4);
    }

    if (hoverPct > 0) {
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(-r + 4, r - 10, (r - 4) * 2, 6);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(-r + 4, r - 10, Math.round((r - 4) * 2 * hoverPct), 6);
    }

    drawPixelText(ctx, label, 0, r + 14, 11, color);
    ctx.restore();
  }

  _drawAGICore(ctx, engine, c, now) {
    const stage = engine.getAGIStage();
    const borderCol =
      stage >= 3 ? '#fbbf24' : stage >= 2 ? '#c084fc' : stage >= 1 ? '#38bdf8' : '#475569';
    ctx.save();
    ctx.translate(Math.round(c.x), Math.round(c.y));

    drawPixelPanel(ctx, -c.r, -c.r, c.r * 2, c.r * 2, '#0b1224', borderCol);

    if (stage === 0) {
      drawPixelCircleDots(ctx, 0, 0, c.r - 16, '#334155', 16, 3, 0);
      drawPixelText(ctx, 'AGI CORE', 0, -2, 12, '#94a3b8');
      drawPixelText(ctx, 'CHƯA LẮP RÁP', 0, 14, 10, '#64748b');
    } else {
      drawPixelCircleDots(ctx, 0, 0, 40, '#38bdf8', 12, 4, now * 1.2);
      if (stage >= 2) {
        drawPixelCircleDots(ctx, 0, 0, 28, '#c084fc', 8, 5, -now * 2.1);
      }
      const coreSize = stage >= 3 ? 28 + Math.round(Math.sin(now * 6) * 4) : 20;
      const half = Math.round(coreSize / 2);
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(-half - 2, -half - 2, coreSize + 4, coreSize + 4);
      ctx.fillStyle = stage >= 3 ? '#fde047' : '#38bdf8';
      ctx.fillRect(-half, -half, coreSize, coreSize);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-Math.round(half / 2), -Math.round(half / 2), half, half);

      drawPixelText(
        ctx,
        stage >= 3 ? 'REBOOT READY [R]' : `AGI CORE (${stage}/3)`,
        0,
        c.r + 16,
        12,
        stage >= 3 ? '#fde047' : '#bae6fd'
      );
    }
    ctx.restore();
  }

  _drawBuyPads(ctx, engine, now) {
    const w = 122;
    const h = 64;

    for (const pad of engine.visiblePads) {
      const paid = engine.padProgress[pad.id] || 0;
      const remaining = Math.max(0, pad.cost - paid);
      const progress = Math.min(1, paid / pad.cost);
      const req = canPayPadRequirements(engine, pad);
      const canFinish = req.ok && engine.credits >= remaining;
      const isPinned = engine.pinnedPadId === pad.id;
      const blink = (Math.floor(now * 5) & 1) === 0;

      ctx.save();
      ctx.translate(Math.round(pad.x), Math.round(pad.y));

      const fill = canFinish ? '#144428' : !req.ok ? '#26182c' : '#111c33';
      const border = isPinned
        ? blink
          ? '#fde047'
          : '#f59e0b'
        : canFinish
          ? blink
            ? '#86efac'
            : '#4ade80'
          : !req.ok
            ? '#f59e0b'
            : pad.accent || '#64748b';

      drawPixelPanel(ctx, -w / 2, -h / 2, w, h, fill, border);

      if (progress > 0) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
        ctx.fillRect(-w / 2 + 2, -h / 2 + 2, Math.round((w - 4) * progress), h - 4);
      }

      if (isPinned) {
        drawPixelPanel(ctx, -22, -h / 2 - 14, 44, 14, '#78350f', '#fde047');
        drawPixelText(ctx, 'GPS', 0, -h / 2 - 4, 10, '#fef08a');
      }

      drawPixelText(ctx, pad.title, 0, -14, 11, '#f8fafc');

      if (pad.requiresRecipe) {
        drawPixelText(
          ctx,
          req.ok ? 'CÓ MA TRẬN!' : 'CẦN MA TRẬN [C]',
          0,
          0,
          10,
          req.ok ? '#86efac' : '#fde047'
        );
      } else if (pad.materials) {
        const matStr = Object.entries(pad.materials)
          .map(([id, qty]) => `${MATERIALS[id]?.short || id} x${qty}`)
          .join(' | ');
        drawPixelText(ctx, matStr, 0, 0, 10, req.ok ? '#86efac' : '#fdba74');
      } else {
        drawPixelText(ctx, pad.sub, 0, 0, 10, '#94a3b8');
      }

      drawPixelText(ctx, formatMoney(remaining), 0, 20, 13, canFinish ? '#4ade80' : '#fbbf24');
      ctx.restore();
    }
  }

  _drawHazards(ctx, state, now) {
    for (const h of state.hazards) {
      const isAether = h.kind === 'aether';
      ctx.save();
      ctx.translate(Math.round(h.x), Math.round(h.y));

      if (h.phase === 'warn') {
        const pct = 1 - Math.max(0, h.timer / h.maxTimer);
        ctx.fillStyle = isAether
          ? `rgba(251, 191, 36, ${0.14 + pct * 0.2})`
          : `rgba(239, 68, 68, ${0.16 + pct * 0.2})`;
        ctx.fillRect(-h.radius, -h.radius, h.radius * 2, h.radius * 2);

        drawPixelCircleDots(ctx, 0, 0, h.radius, isAether ? '#fde047' : '#ef4444', 20, 4, now * 3);
        drawPixelCircleDots(ctx, 0, 0, h.radius * pct, isAether ? '#ffffff' : '#fb923c', 16, 4, -now * 2);

        drawPixelText(ctx, isAether ? 'QUANG TRỤ!' : 'DUNG NHAM!', 0, 4, 13, '#fde047');
      } else {
        const r = Math.round(h.radius);
        ctx.fillStyle = isAether ? 'rgba(251, 191, 36, 0.8)' : 'rgba(249, 115, 22, 0.82)';
        ctx.fillRect(-r, -r, r * 2, r * 2);
        const ir = Math.round(r * 0.5);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-ir, -ir, ir * 2, ir * 2);
      }
      ctx.restore();
    }
  }

  _drawSweepers(ctx, engine, state, mapId, now) {
    if (!state.sweepers || state.sweepers.length === 0) return;
    const flicker = (Math.floor(now * 16) & 1) === 0;
    for (const sw of state.sweepers) {
      if (!engine.isZoneUnlocked(sw.zone, mapId)) continue;
      const y = Math.round(sw.y);
      const x1 = Math.round(sw.x1);
      const x2 = Math.round(sw.x2);

      // Outer laser glow + white pixel core
      ctx.fillStyle = flicker ? 'rgba(239, 68, 68, 0.5)' : 'rgba(251, 191, 36, 0.55)';
      ctx.fillRect(x1, y - 6, x2 - x1, 12);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x1, y - 3, x2 - x1, 6);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(x1, y - 1, x2 - x1, 2);

      // Left & Right pixel laser emitter nodes
      drawPixelPanel(ctx, x1 - 12, y - 12, 24, 24, '#2b1a3d', '#fbbf24');
      drawPixelPanel(ctx, x2 - 12, y - 12, 24, 24, '#2b1a3d', '#fbbf24');
    }
  }

  _drawWorldProps(ctx, engine, state, mapId, now, slowFrame) {
    // 1. Supply Crates
    const crateSpr = this.sprites.getCrate();
    for (const cr of state.crates || []) {
      if (!cr.alive || (cr.zone > 0 && !engine.isZoneUnlocked(cr.zone, mapId))) continue;
      const sx = cr.hitShake > 0 ? Math.round((Math.random() - 0.5) * 6) : 0;
      const sy = Math.round(Math.sin(cr.pulse) * 2);
      const w = crateSpr.width * 3;
      const h = crateSpr.height * 3;
      const cx = Math.round(cr.x + sx);
      const cy = Math.round(cr.y + sy);

      // Pixel ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(cx - 18, Math.round(cr.y) + 14, 36, 8);

      ctx.drawImage(crateSpr, cx - Math.round(w / 2), cy - Math.round(h / 2), w, h);
      if (cr.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(cx - Math.round(w / 2), cy - Math.round(h / 2), w, h);
      }

      drawPixelText(ctx, 'HÒM TIẾP TẾ', cx, cy - Math.round(h / 2) - 8, 10, '#fde047');

      if (cr.hp < cr.maxHp) {
        const bw = 44;
        const pct = Math.max(0, cr.hp / cr.maxHp);
        ctx.fillStyle = '#0d111d';
        ctx.fillRect(cx - bw / 2 - 1, cy - Math.round(h / 2) - 20, bw + 2, 7);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(cx - bw / 2, cy - Math.round(h / 2) - 19, Math.round(bw * pct), 5);
      }
    }

    // 2. Ancient Data Shrines
    const shrineSpr = this.sprites.getShrine(slowFrame);
    for (const sh of state.shrines || []) {
      if (!sh.active || (sh.zone > 0 && !engine.isZoneUnlocked(sh.zone, mapId))) continue;
      const sx = Math.round(sh.x);
      const sy = Math.round(sh.y);
      const w = shrineSpr.width * 3;
      const h = shrineSpr.height * 3;

      drawPixelCircleDots(ctx, sx, sy + 6, 48, '#38bdf8', 18, 3, now * 1.4);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(sx - 20, sy + 16, 40, 8);
      ctx.drawImage(shrineSpr, sx - Math.round(w / 2), sy - Math.round(h / 2), w, h);

      drawPixelText(ctx, 'ĐỀN DỮ LIỆU', sx, sy - Math.round(h / 2) - 8, 11, '#67e8f9');

      if (sh.channel > 0) {
        const bw = 54;
        ctx.fillStyle = '#0d111d';
        ctx.fillRect(sx - bw / 2 - 1, sy + Math.round(h / 2) + 4, bw + 2, 8);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(sx - bw / 2, sy + Math.round(h / 2) + 5, Math.round(bw * sh.channel), 6);
      }
    }
  }

  _drawProjectiles(ctx, state) {
    for (const p of state.projectiles) {
      const px = Math.round(p.x);
      const py = Math.round(p.y);
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(px - 7, py - 7, 14, 14);
      ctx.fillStyle = p.color;
      ctx.fillRect(px - 5, py - 5, 10, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 2, py - 2, 4, 4);
    }
  }

  _drawResourceNodes(ctx, engine, state, mapId, now, slowFrame) {
    for (const node of state.nodes) {
      const res = RESOURCES[node.type];
      ctx.save();

      if (!node.alive) {
        if (node.isEvent) {
          ctx.restore();
          continue;
        }
        const pct = 1 - Math.max(0, node.respawnTimer / res.respawn);
        const nx = Math.round(node.x);
        const ny = Math.round(node.y);
        drawPixelCircleDots(ctx, nx, ny, Math.round(node.radius * 0.65), `${res.color}55`, 12, 3, 0);
        ctx.fillStyle = '#0d111d';
        ctx.fillRect(nx - 16, ny - 3, 32, 6);
        ctx.fillStyle = res.color;
        ctx.fillRect(nx - 15, ny - 2, Math.round(30 * pct), 4);
        ctx.restore();
        continue;
      }

      const sx = node.hitShake > 0 ? Math.round((Math.random() - 0.5) * 6) : 0;
      const sy = node.hitShake > 0 ? Math.round((Math.random() - 0.5) * 6) : 0;
      const nx = Math.round(node.x + sx);
      const ny = Math.round(node.y + sy);
      ctx.translate(nx, ny);

      if (engine.getMarketSurgeMultiplier(node.type) > 1 && engine.isZoneUnlocked(node.zone, mapId)) {
        drawPixelCircleDots(ctx, 0, 0, node.radius + 10, '#38bdf8', 14, 3, now * 2);
      }

      if (node.isGolden && !node.isEvent) {
        drawPixelCircleDots(ctx, 0, 0, node.radius + 9, '#fde047', 12, 4, now * 2.2);
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.fillRect(-Math.round(node.radius * 0.8), Math.round(node.radius * 0.45), Math.round(node.radius * 1.6), 10);

      if (node.isBoss) {
        const isPhase2 = (node.phase || 1) >= 2;
        const ringR = node.radius + ((now * 68) % 64);
        drawPixelCircleDots(ctx, 0, 0, ringR, isPhase2 ? '#ef4444' : node.color || '#f97316', 24, 4, now);
        const bossSpr = this.sprites.getBoss(node.mapId || mapId, slowFrame, isPhase2);
        const bw = bossSpr.width * 4;
        const bh = bossSpr.height * 4;
        ctx.drawImage(bossSpr, -Math.round(bw / 2), -Math.round(bh / 2), bw, bh);
        if (node.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fillRect(-Math.round(bw / 2), -Math.round(bh / 2), bw, bh);
        }
        drawPixelText(
          ctx,
          `${node.bossName || 'SECTOR BOSS'}${isPhase2 ? ' [PHA 2]' : ''}`,
          0,
          -Math.round(bh / 2) - 18,
          13,
          isPhase2 ? '#fca5a5' : '#fde047'
        );
      } else if (node.isEvent) {
        const ringR = node.radius + ((now * 55) % 44);
        drawPixelCircleDots(ctx, 0, 0, ringR, '#fde047', 16, 4, -now * 2);
        drawPixelPanel(ctx, -26, -26, 52, 52, '#3b2c0a', '#fde047', '#fef9c3');
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-12, -12, 24, 24);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-6, -6, 12, 12);
        drawPixelText(ctx, 'SATELLITE CORE', 0, -34, 12, '#fde047');
      } else {
        const hpRatio = node.hp / Math.max(1, node.maxHp);
        const crackLevel = hpRatio < 0.34 ? 2 : hpRatio < 0.68 ? 1 : 0;
        const oreSpr = this.sprites.getOre(node.type, res.color, res.accent, node.isMega, node.isGolden, crackLevel);
        const scale = node.isMega ? 3.5 : node.radius >= 24 ? 3.0 : 2.5;
        const ow = Math.round(oreSpr.width * scale);
        const oh = Math.round(oreSpr.height * scale);
        ctx.drawImage(oreSpr, -Math.round(ow / 2), -Math.round(oh / 2), ow, oh);
        if (node.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.fillRect(-Math.round(ow / 2) + 4, -Math.round(oh / 2) + 4, ow - 8, oh - 8);
        }
        if (node.isGolden) {
          drawPixelText(ctx, 'GOLDEN x1.8', 0, -Math.round(oh / 2) - 14, 10, '#fde047');
        }
      }

      if (node.hp < node.maxHp || node.isBoss) {
        const bw = node.isBoss ? 116 : Math.max(node.radius * 2, 42);
        const bh = node.isBoss ? 10 : 6;
        const barY = node.isBoss ? -52 : -node.radius - 12;
        const pct = Math.max(0, node.hp / node.maxHp);
        ctx.fillStyle = '#0d111d';
        ctx.fillRect(-Math.round(bw / 2) - 2, barY - 2, bw + 4, bh + 4);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-Math.round(bw / 2), barY, bw, bh);
        ctx.fillStyle = node.isBoss
          ? (node.phase || 1) >= 2
            ? '#ef4444'
            : '#f97316'
          : node.isGolden
            ? '#fde047'
            : res.accent;
        ctx.fillRect(-Math.round(bw / 2), barY, Math.round(bw * pct), bh);
      }

      ctx.restore();
    }
  }

  _drawEnergyOrbs(ctx, state, now) {
    for (const orb of state.energyOrbs) {
      const bob = Math.round(Math.sin(orb.phase) * 4);
      const ox = Math.round(orb.x);
      const oy = Math.round(orb.y + bob);
      drawPixelCircleDots(ctx, ox, oy, 16, '#7dd3fc', 8, 3, now * 3);
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(ox - 10, oy - 10, 20, 20);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox - 8, oy - 8, 16, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox - 4, oy - 4, 8, 8);
    }
  }

  _drawEnergyBarriers(ctx, engine, mapCfg, mapId, now) {
    const pulse = (Math.floor(now * 8) & 1) === 0;
    for (const z of mapCfg.zones) {
      if (engine.isZoneUnlocked(z.id, mapId)) continue;
      const list = z.barriers ? z.barriers : z.barrier ? [z.barrier] : [];
      for (const b of list) {
        ctx.save();
        ctx.strokeStyle = z.color;
        ctx.lineWidth = pulse ? 6 : 4;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        for (const [px, py] of [
          [b.x1, b.y1],
          [b.x2, b.y2],
        ]) {
          drawPixelPanel(ctx, px - 10, py - 10, 20, 20, '#1e293b', z.color);
        }
        ctx.restore();
      }
    }
  }

  _drawDrones(ctx, engine, mapId, now, animFrame) {
    for (const d of engine.drones) {
      if ((d.mapId || 'terra') !== mapId) continue;

      if (d.role === 'support' && d.state === 'BOOST' && d.boostTargetId) {
        const target = MACHINES[d.boostTargetId];
        if (target) {
          this._drawPixelBeam(ctx, d.x, d.y, target.x, target.y, '#4ade80', 4);
        }
      }

      if (d.state === 'MINE' && d.targetNode && d.targetNode.alive) {
        this._drawPixelBeam(ctx, d.x, d.y, d.targetNode.x, d.targetNode.y, d.color, 3);
      }

      const dx = Math.round(d.x);
      const dy = Math.round(d.y);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(dx - 12, dy + 10, 24, 6);

      const spr = this.sprites.getDrone(d.id, d.color, d.role, animFrame);
      const dw = Math.round(spr.width * 2.4);
      const dh = Math.round(spr.height * 2.4);
      ctx.drawImage(spr, dx - Math.round(dw / 2), dy - Math.round(dh / 2), dw, dh);

      if (d.cargo.length > 0) {
        drawPixelText(ctx, `${d.cargo.length}`, dx, dy - 18, 10, '#fde047');
      }
    }
  }

  _drawRogueBots(ctx, state, mapId, now, animFrame) {
    for (const bot of state.rogueBots) {
      if (bot.hp <= 0) continue;

      if (bot.tethered && bot.targetMachineId && MACHINES[bot.targetMachineId]) {
        const m = MACHINES[bot.targetMachineId];
        this._drawPixelBeam(ctx, bot.x, bot.y, m.x, m.y, '#fb7185', 3);
      }

      const bx = Math.round(bot.x);
      const by = Math.round(bot.y);
      const isFrozen = (bot.frozenTimer || 0) > 0;

      drawPixelCircleDots(ctx, bx, by, 24, isFrozen ? '#67e8f9' : '#f43f5e', 12, 3, isFrozen ? 0 : now * 4);

      const spr = this.sprites.getEnemy(mapId, isFrozen ? 0 : animFrame);
      const ew = Math.round(spr.width * 2.5);
      const eh = Math.round(spr.height * 2.5);
      ctx.drawImage(spr, bx - Math.round(ew / 2), by - Math.round(eh / 2), ew, eh);
      if (isFrozen) {
        ctx.fillStyle = 'rgba(103, 232, 249, 0.45)';
        ctx.fillRect(bx - Math.round(ew / 2) - 2, by - Math.round(eh / 2) - 2, ew + 4, eh + 4);
      } else if (bot.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(bx - Math.round(ew / 2), by - Math.round(eh / 2), ew, eh);
      }

      const bw = 42;
      const pct = Math.max(0, bot.hp / bot.maxHp);
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(bx - bw / 2 - 1, by - 30, bw + 2, 7);
      ctx.fillStyle = isFrozen ? '#67e8f9' : '#fb7185';
      ctx.fillRect(bx - bw / 2, by - 29, Math.round(bw * pct), 5);

      drawPixelText(
        ctx,
        isFrozen ? `ĐÓNG BĂNG (${bot.frozenTimer.toFixed(1)}s)` : bot.label || 'GLITCH BOT',
        bx,
        by - 34,
        10,
        isFrozen ? '#a5f3fc' : '#fda4af'
      );
    }
  }

  _drawPixelBeam(ctx, x0, y0, x1, y1, color, width = 4) {
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#0d111d';
    ctx.lineWidth = width + 4;
    ctx.beginPath();
    ctx.moveTo(Math.round(x0), Math.round(y0));
    ctx.lineTo(Math.round(x1), Math.round(y1));
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, Math.floor(width * 0.4));
    ctx.stroke();
    ctx.restore();
  }

  _drawTurretBeams(ctx, state) {
    for (const beam of state.turretBeams) {
      this._drawPixelBeam(ctx, beam.x0, beam.y0, beam.x1, beam.y1, beam.color, 4);
    }
  }

  _drawPlayer(ctx, engine, now, animFrame) {
    const p = engine.player;
    const range = engine.getPlayerMagnetRange() + (p.hyperbeamTimer > 0 ? 32 : 0);
    const isHyper = p.hyperbeamTimer > 0;
    const tier = engine.getRobotTier();
    const maxShield = engine.getPlayerMaxShield();
    const shieldPct = Math.max(0, Math.min(1, p.shield / Math.max(1, maxShield)));
    const px = Math.round(p.x);
    const py = Math.round(p.y);

    if (p.laserTargets.length > 0 || p.combatTargets.length > 0 || isHyper) {
      drawPixelCircleDots(
        ctx,
        px,
        py,
        range,
        isHyper ? 'rgba(253, 224, 71, 0.5)' : 'rgba(56, 189, 248, 0.35)',
        32,
        3,
        now * 0.8
      );
    }

    const muzzleX = px + Math.cos(p.angle) * 16;
    const muzzleY = py + Math.sin(p.angle) * 16;

    for (const bot of p.combatTargets) {
      if (bot.hp <= 0) continue;
      this._drawPixelBeam(ctx, muzzleX, muzzleY, bot.x, bot.y, isHyper ? '#fde047' : '#fb7185', isHyper ? 6 : 4);
    }

    for (const target of p.laserTargets) {
      if (!target.alive) continue;
      const beamColor = isHyper
        ? '#fde047'
        : p.inThermalVent
          ? '#fb923c'
          : engine.equippedGear.weapon === 'wpn_aether_lance'
            ? '#fbbf24'
            : engine.equippedGear.weapon === 'wpn_void_shredder'
              ? '#c084fc'
              : '#38bdf8';
      this._drawPixelBeam(ctx, muzzleX, muzzleY, target.x, target.y, beamColor, isHyper ? 6 : 4);

      const sz = isHyper ? 12 : 8;
      ctx.fillStyle = beamColor;
      ctx.fillRect(Math.round(target.x - sz / 2), Math.round(target.y - sz / 2), sz, sz);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(target.x - 2), Math.round(target.y - 2), 4, 4);
    }

    ctx.save();
    ctx.translate(px, py);

    // Pixel shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(-16, 14, 32, 8);

    // Shield pixel halo
    if (shieldPct > 0) {
      const shCol =
        p.shieldFlash > 0
          ? '#fb7185'
          : p.isChilled
            ? '#67e8f9'
            : engine.shrineBuff?.id === 'regen'
              ? '#4ade80'
              : 'rgba(56, 189, 248, 0.45)';
      drawPixelCircleDots(ctx, 0, 0, 26, shCol, 16, p.shieldFlash > 0 ? 4 : 2, now * 1.6);
    }

    if (tier >= 3 || isHyper) {
      drawPixelCircleDots(ctx, 0, 0, 31, isHyper ? '#fde047' : '#c084fc', 12, 3, -now * 2.8);
    }

    // Pixel Mecha-Bot sprite rotated toward facing angle!
    const spr = this.sprites.getPlayer(tier, animFrame, isHyper);
    const pw = Math.round(spr.width * 2.8);
    const ph = Math.round(spr.height * 2.8);
    ctx.save();
    ctx.rotate(p.angle);
    ctx.drawImage(spr, -Math.round(pw / 2), -Math.round(ph / 2), pw, ph);
    ctx.restore();

    // Cargo pixel blocks stacked above robot
    const maxShow = Math.min(p.cargo.length, 14);
    for (let i = 0; i < maxShow; i++) {
      const entry = p.cargo[p.cargo.length - maxShow + i];
      const itemType = typeof entry === 'string' ? entry : entry.type;
      const isGold = typeof entry === 'object' ? !!entry.golden : false;
      const res = RESOURCES[itemType] || RESOURCES.scrap;
      const yOff = -28 - i * 4;
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(-9, yOff - 1, 18, 6);
      ctx.fillStyle = isGold ? '#fde047' : res.color;
      ctx.fillRect(-8, yOff, 16, 4);
    }

    const cap = engine.getPlayerCapacity();
    if (p.cargo.length >= cap) {
      const bounce = Math.round(Math.sin(now * 9) * 3);
      drawPixelText(ctx, 'BALO ĐẦY! -> NẠP LIỆU', 0, -34 - maxShow * 4 + bounce, 11, '#fde047');
    }

    // Inline pixel shield bar when damaged
    let barOffsetY = 25;
    if (shieldPct < 0.99) {
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(-21, barOffsetY, 42, 7);
      ctx.fillStyle = shieldPct < 0.35 ? '#fb7185' : '#38bdf8';
      ctx.fillRect(-20, barOffsetY + 1, Math.round(40 * shieldPct), 5);
      barOffsetY += 9;
    }

    // Inline Volcano Thermal Vent Heat gauge
    if ((p.heat || 0) > 2) {
      const heatPct = Math.min(1, p.heat / 100);
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(-21, barOffsetY, 42, 7);
      ctx.fillStyle = heatPct >= 0.85 ? '#ef4444' : '#f97316';
      ctx.fillRect(-20, barOffsetY + 1, Math.round(40 * heatPct), 5);
      barOffsetY += 9;
    }

    const tagY = Math.max(44, barOffsetY + 11);
    if (p.repairLockout > 0) {
      drawPixelText(ctx, `SỬA CHỮA (${p.repairLockout.toFixed(1)}s)`, 0, tagY, 11, '#fb7185');
    } else if (p.overheated) {
      drawPixelText(ctx, 'QUÁ NHIỆT! RỜI LỖ LỬA!', 0, tagY, 11, '#ef4444');
    } else if (p.inThermalVent) {
      drawPixelText(ctx, 'LỖ NHIỆT (+45% LASER)', 0, tagY, 10, '#fb923c');
    } else if (p.boostTimer > 0) {
      drawPixelText(ctx, 'BOOST +65%!', 0, tagY, 10, '#38bdf8');
    } else if (p.onIce) {
      drawPixelText(ctx, 'TRƯỢT BĂNG (+25%)', 0, tagY, 10, '#67e8f9');
    } else if (p.isChilled) {
      drawPixelText(ctx, engine.hasMapRelicBonus('cryo') ? 'KHÍ LẠNH (-16%)' : 'BỊ LÀM CHẬM (-32%)', 0, tagY, 10, '#67e8f9');
    } else if (engine.comboMultiplier > 1.05) {
      drawPixelText(ctx, `COMBO x${engine.comboMultiplier.toFixed(2)}`, 0, tagY, 11, '#fde047');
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
    const orbit = 46 + Math.round(Math.sin(now * 7) * 3);
    const ax = Math.round(engine.player.x + Math.cos(ang) * orbit);
    const ay = Math.round(engine.player.y + Math.sin(ang) * orbit);

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.fillStyle = '#0d111d';
    ctx.fillRect(-8, -8, 18, 16);
    ctx.fillStyle = target.color;
    ctx.fillRect(-6, -6, 10, 12);
    ctx.fillRect(4, -3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }

  _drawScreenBorderGlow(ctx, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    const t = 8;
    ctx.fillRect(0, 0, this.width, t);
    ctx.fillRect(0, this.height - t, this.width, t);
    ctx.fillRect(0, 0, t, this.height);
    ctx.fillRect(this.width - t, 0, t, this.height);
    ctx.restore();
  }

  _drawJoystick(ctx, joy) {
    if (!joy.active || !joy.moved) return;
    ctx.save();
    drawPixelCircleDots(ctx, joy.originX, joy.originY, 52, '#38bdf8', 20, 4, 0);
    ctx.fillStyle = '#0d111d';
    ctx.fillRect(Math.round(joy.curX - 16), Math.round(joy.curY - 16), 32, 32);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(Math.round(joy.curX - 14), Math.round(joy.curY - 14), 28, 28);
    ctx.restore();
  }

  _drawMinimap(engine, mapCfg, state, mapId, now) {
    const mctx = this.mctx;
    mctx.imageSmoothingEnabled = false;
    const mw = this.minimapCanvas.width;
    const mh = this.minimapCanvas.height;
    const b = mapCfg.bounds;
    const worldW = b.maxX - b.minX;
    const worldH = b.maxY - b.minY;

    const toMX = (wx) => Math.round(((wx - b.minX) / worldW) * mw);
    const toMY = (wy) => Math.round(((wy - b.minY) / worldH) * mh);
    const feat = WORLD_FEATURES[mapId] || {};

    mctx.fillStyle = feat.isFloatingIslands ? '#090614' : mapCfg.theme.bg;
    mctx.fillRect(0, 0, mw, mh);

    if (feat.isFloatingIslands) {
      for (const br of feat.bridges || []) {
        mctx.fillStyle = engine.isZoneUnlocked(br.requiresZone, mapId) ? '#fbbf24' : 'rgba(192,132,252,0.28)';
        mctx.fillRect(toMX(br.x), toMY(br.y), Math.max(2, Math.round((br.w / worldW) * mw)), Math.max(2, Math.round((br.h / worldH) * mh)));
      }
      for (const isl of feat.islands || []) {
        const unlocked = isl.zone === 0 || engine.isZoneUnlocked(isl.zone, mapId);
        mctx.fillStyle = unlocked ? 'rgba(139, 92, 246, 0.35)' : 'rgba(30, 27, 54, 0.45)';
        mctx.fillRect(toMX(isl.x), toMY(isl.y), Math.round((isl.w / worldW) * mw), Math.round((isl.h / worldH) * mh));
        mctx.strokeStyle = unlocked ? '#fbbf24' : '#4c1d95';
        mctx.lineWidth = 1;
        mctx.strokeRect(toMX(isl.x), toMY(isl.y), Math.round((isl.w / worldW) * mw), Math.round((isl.h / worldH) * mh));
      }
    } else {
      for (const z of mapCfg.zones) {
        const unlocked = engine.isZoneUnlocked(z.id, mapId);
        const zb = z.bounds;
        mctx.fillStyle = unlocked ? `${z.color}33` : 'rgba(30, 41, 59, 0.4)';
        mctx.fillRect(toMX(zb.x), toMY(zb.y), Math.round((zb.w / worldW) * mw), Math.round((zb.h / worldH) * mh));
      }
    }

    // Special terrain overlays on minimap (Volcano Lava Rivers + Bridges, Cryo Ice Sheets)
    for (const rv of feat.lavaRivers || []) {
      mctx.fillStyle = '#ea580c';
      mctx.fillRect(toMX(rv.x), toMY(rv.y), Math.max(3, Math.round((rv.w / worldW) * mw)), Math.max(3, Math.round((rv.h / worldH) * mh)));
    }
    if (mapId === 'volcano') {
      for (const br of feat.bridges || []) {
        mctx.fillStyle = engine.isZoneUnlocked(br.requiresZone, 'volcano') ? '#fde047' : '#78350f';
        mctx.fillRect(toMX(br.x), toMY(br.y), Math.max(3, Math.round((br.w / worldW) * mw)), Math.max(3, Math.round((br.h / worldH) * mh)));
      }
    }
    for (const sh of feat.iceSheets || []) {
      mctx.fillStyle = engine.isZoneUnlocked(sh.zone, 'cryo') ? 'rgba(103, 232, 249, 0.35)' : 'rgba(56, 189, 248, 0.14)';
      mctx.fillRect(toMX(sh.x), toMY(sh.y), Math.round((sh.w / worldW) * mw), Math.round((sh.h / worldH) * mh));
    }

    const c = mapCfg.core;
    mctx.fillStyle = `${mapCfg.theme.accent}28`;
    mctx.fillRect(toMX(c.x), toMY(c.y), Math.round((c.w / worldW) * mw), Math.round((c.h / worldH) * mh));
    mctx.strokeStyle = mapCfg.theme.accent;
    mctx.lineWidth = 1;
    mctx.strokeRect(toMX(c.x), toMY(c.y), Math.round((c.w / worldW) * mw), Math.round((c.h / worldH) * mh));

    // Waypoints on minimap (click to fast travel!)
    for (const wp of feat.waypoints || []) {
      const unlocked = wp.zone === 0 || engine.isZoneUnlocked(wp.zone, mapId);
      const wx = toMX(wp.x);
      const wy = toMY(wp.y);
      mctx.fillStyle = '#0d111d';
      mctx.fillRect(wx - 4, wy - 4, 8, 8);
      mctx.fillStyle = unlocked ? '#38bdf8' : '#475569';
      mctx.fillRect(wx - 3, wy - 3, 6, 6);
      if (unlocked) {
        mctx.fillStyle = '#ffffff';
        mctx.fillRect(wx - 1, wy - 1, 2, 2);
      }
    }

    // Crates & Shrines on minimap
    for (const cr of state.crates || []) {
      if (!cr.alive || !engine.isZoneUnlocked(cr.zone, mapId)) continue;
      mctx.fillStyle = '#fbbf24';
      mctx.fillRect(toMX(cr.x) - 2, toMY(cr.y) - 2, 4, 4);
    }
    for (const sh of state.shrines || []) {
      if (!sh.active || !engine.isZoneUnlocked(sh.zone, mapId)) continue;
      mctx.fillStyle = '#67e8f9';
      mctx.fillRect(toMX(sh.x) - 2, toMY(sh.y) - 2, 4, 4);
    }

    // Golden nodes
    for (const n of state.nodes) {
      if (!n.alive || !n.isGolden || n.isEvent || !engine.isZoneUnlocked(n.zone, mapId)) continue;
      mctx.fillStyle = '#fde047';
      mctx.fillRect(toMX(n.x) - 1, toMY(n.y) - 1, 3, 3);
    }

    // Buy pads (highlight pinned GPS pad)
    for (const pad of engine.visiblePads) {
      const rem = pad.cost - (engine.padProgress[pad.id] || 0);
      const ok = canPayPadRequirements(engine, pad).ok && engine.credits >= rem;
      const isPinned = engine.pinnedPadId === pad.id;
      mctx.fillStyle = isPinned ? '#fde047' : ok ? '#4ade80' : '#f59e0b';
      const sz = isPinned ? 6 : 4;
      mctx.fillRect(toMX(pad.x) - Math.floor(sz / 2), toMY(pad.y) - Math.floor(sz / 2), sz, sz);
    }

    // Boss & Satellite
    if (state.bossNode && state.bossNode.alive) {
      const bx = toMX(state.bossNode.x);
      const by = toMY(state.bossNode.y);
      const pulse = (Math.floor(now * 6) & 1) === 0 ? 8 : 6;
      mctx.fillStyle = '#ef4444';
      mctx.fillRect(bx - Math.floor(pulse / 2), by - Math.floor(pulse / 2), pulse, pulse);
      mctx.fillStyle = '#fde047';
      mctx.fillRect(bx - 2, by - 2, 4, 4);
    }

    if (state.satelliteNode && state.satelliteNode.alive) {
      mctx.fillStyle = '#fde047';
      mctx.fillRect(toMX(state.satelliteNode.x) - 2, toMY(state.satelliteNode.y) - 2, 5, 5);
    }

    for (const bot of state.rogueBots) {
      mctx.fillStyle = '#f43f5e';
      mctx.fillRect(toMX(bot.x) - 2, toMY(bot.y) - 2, 4, 4);
    }

    for (const d of engine.drones) {
      if ((d.mapId || 'terra') !== mapId) continue;
      mctx.fillStyle = d.color;
      mctx.fillRect(toMX(d.x) - 1, toMY(d.y) - 1, 3, 3);
    }

    // Custom GPS Flag on minimap
    if (engine.customGps && engine.customGps.mapId === mapId) {
      const gx = toMX(engine.customGps.x);
      const gy = toMY(engine.customGps.y);
      const blink = (Math.floor(now * 6) & 1) === 0;
      mctx.fillStyle = blink ? '#38bdf8' : '#fde047';
      mctx.fillRect(gx - 4, gy - 1, 9, 3);
      mctx.fillRect(gx - 1, gy - 4, 3, 9);
    }

    // Player pixel dot
    mctx.fillStyle = '#0d111d';
    mctx.fillRect(toMX(engine.player.x) - 3, toMY(engine.player.y) - 3, 7, 7);
    mctx.fillStyle = '#ffffff';
    mctx.fillRect(toMX(engine.player.x) - 2, toMY(engine.player.y) - 2, 5, 5);
  }
}

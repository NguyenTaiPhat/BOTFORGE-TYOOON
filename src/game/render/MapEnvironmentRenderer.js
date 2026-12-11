// Per-Map Pixel Landmarks, Terrain Mechanics (Lava Rivers, Ice Sheets, Floating Islands, Boost Pads,
// Chain Veins, Portals, Obelisks, Waypoints, Relics), Cryo Blizzard Headlamp & Frustum-Culled pixelfx Ambient Loops

import { dist } from '../../data/format.js';
import { WORLD_FEATURES } from '../../data/worldFeatures.js';

const PIXEL_FONT = '"Pixelify Sans", "VT323", monospace';
let ENV_TEXT_SCALE = 1.15;

function drawPixelPanel(ctx, x, y, w, h, fill, border, hi = null) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  ctx.fillStyle = '#0d111d';
  ctx.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);
  ctx.fillStyle = fill;
  ctx.fillRect(rx, ry, rw, rh);
  ctx.fillStyle = border;
  ctx.fillRect(rx, ry, rw, 2);
  ctx.fillRect(rx, ry + rh - 2, rw, 2);
  ctx.fillRect(rx, ry, 2, rh);
  ctx.fillRect(rx + rw - 2, ry, 2, rh);
  if (hi) {
    ctx.fillStyle = hi;
    ctx.fillRect(rx + 2, ry + 2, rw - 4, 2);
  }
}

function drawPixelText(ctx, text, x, y, size, color, align = 'center') {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const scaledSize = Math.max(9, Math.round(size * ENV_TEXT_SCALE));
  ctx.font = `700 ${scaledSize}px ${PIXEL_FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = '#070a12';
  ctx.fillText(text, rx + 1, ry + 2);
  ctx.fillStyle = color;
  ctx.fillText(text, rx, ry);
}

function drawPixelCircleDots(ctx, cx, cy, r, color, stepCount = 18, dotSize = 3, phase = 0) {
  ctx.fillStyle = color;
  for (let i = 0; i < stepCount; i++) {
    const a = phase + (i / stepCount) * Math.PI * 2;
    const px = Math.round(cx + Math.cos(a) * r);
    const py = Math.round(cy + Math.sin(a) * r);
    ctx.fillRect(px - Math.floor(dotSize / 2), py - Math.floor(dotSize / 2), dotSize, dotSize);
  }
}

export class MapEnvironmentRenderer {
  constructor() {
    this._lightCanvas = null;
    this._lightCtx = null;
    this._stars = this._generateStarfield();
  }

  setTextScale(scale) {
    ENV_TEXT_SCALE = Math.max(0.85, Math.min(1.5, Number(scale) || 1.0));
  }

  _generateStarfield() {
    const stars = [];
    let s = 1337;
    const next = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < 220; i++) {
      stars.push({
        x: -1450 + next() * 2900,
        y: -1200 + next() * 2400,
        size: i % 5 === 0 ? 4 : 2,
        phase: next() * Math.PI * 2,
        color: i % 7 === 0 ? '#fde047' : i % 4 === 0 ? '#c084fc' : '#e2e8f0',
      });
    }
    return stars;
  }

  // ---- Layer 1: Terrain Backdrop (Ground, Lava Rivers, Ice Sheets, Aether Floating Islands & Bridges) ----

  drawTerrainBackdrop(ctx, engine, mapCfg, mapId, groundPattern, now) {
    const b = mapCfg.bounds;
    const w = b.maxX - b.minX;
    const h = b.maxY - b.minY;
    const feat = WORLD_FEATURES[mapId] || {};

    if (feat.isFloatingIslands) {
      this._drawAetherStarAbyssAndIslands(ctx, engine, mapCfg, feat, groundPattern, now);
      return;
    }

    // Standard full ground fill
    ctx.fillStyle = groundPattern;
    ctx.fillRect(b.minX, b.minY, w, h);

    // Map 2: Volcano Lava Rivers, Bridges, Dash Gaps & Thermal Vents
    if (mapId === 'volcano') {
      this._drawVolcanoTerrain(ctx, engine, feat, now);
    }

    // Map 3: Cryo Ice Skating Sheets
    if (mapId === 'cryo') {
      this._drawCryoIceSheets(ctx, engine, feat, now);
    }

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

  _drawVolcanoTerrain(ctx, engine, feat, now) {
    const scroll = Math.floor(now * 28) % 32;

    // 1. Animated pixel lava rivers
    for (const rv of feat.lavaRivers || []) {
      const vertical = rv.h > rv.w;
      ctx.fillStyle = '#180705';
      ctx.fillRect(rv.x - 6, rv.y - 6, rv.w + 12, rv.h + 12);
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(rv.x - 2, rv.y - 2, rv.w + 4, rv.h + 4);
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(rv.x, rv.y, rv.w, rv.h);

      ctx.save();
      ctx.beginPath();
      ctx.rect(rv.x, rv.y, rv.w, rv.h);
      ctx.clip();

      // Scrolling glowing magma currents
      if (vertical) {
        for (let y = rv.y - 32 + scroll; y < rv.y + rv.h + 32; y += 32) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(rv.x + 12, y, rv.w - 24, 14);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(rv.x + 28, y + 4, rv.w - 56, 6);
        }
      } else {
        for (let x = rv.x - 32 + scroll; x < rv.x + rv.w + 32; x += 32) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(x, rv.y + 12, 16, rv.h - 24);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(x + 4, rv.y + 24, 8, rv.h - 48);
        }
      }
      ctx.restore();
    }

    // 2. Steel Energy Bridges over lava rivers
    for (const br of feat.bridges || []) {
      const unlocked = engine.isZoneUnlocked(br.requiresZone, 'volcano');
      if (unlocked) {
        drawPixelPanel(ctx, br.x, br.y, br.w, br.h, '#292524', '#fb923c', '#fde047');
        // Bridge deck steel planks
        ctx.fillStyle = '#44403c';
        if (br.w >= br.h) {
          for (let x = br.x + 12; x < br.x + br.w - 8; x += 18) {
            ctx.fillRect(x, br.y + 8, 8, br.h - 16);
          }
        } else {
          for (let y = br.y + 12; y < br.y + br.h - 8; y += 18) {
            ctx.fillRect(br.x + 8, y, br.w - 16, 8);
          }
        }
        drawPixelText(ctx, br.label, br.x + br.w / 2, br.y + br.h / 2 + 4, 11, '#fde047');
      } else {
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(br.x, br.y, br.w, br.h);
        ctx.setLineDash([]);
        drawPixelText(ctx, `[KHÓA] ${br.label}`, br.x + br.w / 2, br.y + br.h / 2 + 4, 10, '#fdba74');
        ctx.restore();
      }
    }

    // 3. Dash shortcut markers across lava
    const blink = (Math.floor(now * 4) & 1) === 0;
    for (const dg of feat.dashGaps || []) {
      drawPixelPanel(ctx, dg.x - 42, dg.y - 11, 84, 22, 'rgba(24, 7, 5, 0.85)', blink ? '#fde047' : '#f97316');
      drawPixelText(ctx, dg.label, dg.x, dg.y + 4, 10, '#fde047');
    }

    // 4. Thermal Vents (Overheat risk-reward rings)
    for (const v of feat.thermalVents || []) {
      const unlocked = engine.isZoneUnlocked(v.zone, 'volcano');
      const alpha = unlocked ? 0.24 + Math.sin(now * 5) * 0.06 : 0.1;
      ctx.save();
      ctx.fillStyle = `rgba(249, 115, 22, ${alpha})`;
      ctx.fillRect(v.x - v.radius, v.y - v.radius, v.radius * 2, v.radius * 2);
      drawPixelCircleDots(ctx, v.x, v.y, v.radius, unlocked ? '#fb923c' : '#7c2d12', 24, 4, now * 1.4);
      // Cracked volcanic crater core
      drawPixelPanel(ctx, v.x - 22, v.y - 16, 44, 32, '#431407', '#f97316', '#fde047');
      ctx.fillStyle = '#fde047';
      ctx.fillRect(v.x - 10, v.y - 6, 20, 12);
      if (unlocked) {
        drawPixelText(ctx, 'LỖ NHIỆT (+45% LASER)', v.x, v.y + v.radius - 10, 11, '#fde047');
      }
      ctx.restore();
    }
  }

  _drawCryoIceSheets(ctx, engine, feat, now) {
    const shimmer = Math.floor(now * 20) % 48;
    for (const sh of feat.iceSheets || []) {
      const unlocked = engine.isZoneUnlocked(sh.zone, 'cryo');
      ctx.save();
      ctx.fillStyle = unlocked ? 'rgba(56, 189, 248, 0.28)' : 'rgba(30, 58, 95, 0.24)';
      ctx.fillRect(sh.x, sh.y, sh.w, sh.h);

      // Diagonal frost pixel shine streaks
      ctx.beginPath();
      ctx.rect(sh.x, sh.y, sh.w, sh.h);
      ctx.clip();
      ctx.fillStyle = unlocked ? 'rgba(224, 242, 254, 0.18)' : 'rgba(148, 163, 184, 0.08)';
      for (let d = -sh.h; d < sh.w + sh.h; d += 48) {
        const x0 = sh.x + d + shimmer * 0.4;
        ctx.fillRect(Math.round(x0), sh.y + 8, 10, sh.h - 16);
      }
      ctx.restore();

      // Frosted pixel rim
      ctx.strokeStyle = unlocked ? '#67e8f9' : '#334155';
      ctx.lineWidth = 3;
      ctx.strokeRect(sh.x, sh.y, sh.w, sh.h);

      if (unlocked) {
        drawPixelText(
          ctx,
          'MẶT BĂNG TRƯỢT (+25% TỐC • EMP x1.5 ĐÓNG BĂNG)',
          sh.x + sh.w / 2,
          sh.y + sh.h - 12,
          11,
          '#bae6fd'
        );
      }
    }
  }

  _drawAetherStarAbyssAndIslands(ctx, engine, mapCfg, feat, groundPattern, now) {
    const b = mapCfg.bounds;
    // 1. Deep starfield abyss backdrop
    ctx.fillStyle = '#090614';
    ctx.fillRect(b.minX - 420, b.minY - 360, b.maxX - b.minX + 840, b.maxY - b.minY + 720);

    for (const st of this._stars) {
      const tw = 0.45 + 0.55 * Math.sin(now * 2.6 + st.phase);
      ctx.globalAlpha = tw;
      ctx.fillStyle = st.color;
      ctx.fillRect(Math.round(st.x), Math.round(st.y), st.size, st.size);
    }
    ctx.globalAlpha = 1;

    // 2. Light Bridges between floating islands
    const scroll = Math.floor(now * 36) % 24;
    for (const br of feat.bridges || []) {
      const unlocked = engine.isZoneUnlocked(br.requiresZone, 'aether');
      if (unlocked) {
        // Golden light energy bridge
        ctx.fillStyle = '#1e1038';
        ctx.fillRect(br.x - 4, br.y - 4, br.w + 8, br.h + 8);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
        ctx.fillRect(br.x, br.y, br.w, br.h);

        ctx.save();
        ctx.beginPath();
        ctx.rect(br.x, br.y, br.w, br.h);
        ctx.clip();
        ctx.fillStyle = '#fde047';
        if (br.h >= br.w) {
          for (let y = br.y - 24 + scroll; y < br.y + br.h + 24; y += 24) {
            ctx.fillRect(br.x + 12, y, br.w - 24, 6);
          }
        } else {
          for (let x = br.x - 24 + scroll; x < br.x + br.w + 24; x += 24) {
            ctx.fillRect(x, br.y + 12, 6, br.h - 24);
          }
        }
        ctx.restore();

        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.strokeRect(br.x, br.y, br.w, br.h);
        drawPixelText(ctx, br.label, br.x + br.w / 2, br.y + br.h / 2 + 4, 11, '#fef08a');
      } else {
        ctx.save();
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.32)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.strokeRect(br.x, br.y, br.w, br.h);
        ctx.setLineDash([]);
        drawPixelText(ctx, `[KHÓA] ${br.label}`, br.x + br.w / 2, br.y + br.h / 2 + 4, 10, '#c084fc');
        ctx.restore();
      }
    }

    // 3. The 4 Floating Marble Islands with beveled 3D cliff underside
    for (const isl of feat.islands || []) {
      const unlocked = isl.zone === 0 || engine.isZoneUnlocked(isl.zone, 'aether');
      const cliffH = 26;

      // Cliff underside shadow & layered pixel rock
      ctx.fillStyle = '#0d071c';
      ctx.fillRect(isl.x + 8, isl.y + isl.h, isl.w - 16, cliffH + 6);
      ctx.fillStyle = unlocked ? '#312154' : '#1b1330';
      ctx.fillRect(isl.x + 4, isl.y + isl.h, isl.w - 8, cliffH);
      ctx.fillStyle = unlocked ? '#4c327d' : '#261a42';
      ctx.fillRect(isl.x + 8, isl.y + isl.h, isl.w - 16, 10);

      // Vertical cliff pixel cracks
      ctx.fillStyle = '#140c26';
      for (let cx = isl.x + 32; cx < isl.x + isl.w - 24; cx += 56) {
        ctx.fillRect(cx, isl.y + isl.h + 2, 4, cliffH - 6);
      }

      // Walkable marble deck filled with aether ground tile
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(isl.x - 4, isl.y - 4, isl.w + 8, isl.h + 8);
      ctx.fillStyle = groundPattern;
      ctx.fillRect(isl.x, isl.y, isl.w, isl.h);
      if (!unlocked) {
        ctx.fillStyle = 'rgba(9, 6, 20, 0.55)';
        ctx.fillRect(isl.x, isl.y, isl.w, isl.h);
      }

      // Golden marble island border trim
      ctx.strokeStyle = unlocked ? '#fbbf24' : '#4c1d95';
      ctx.lineWidth = 4;
      ctx.strokeRect(isl.x, isl.y, isl.w, isl.h);
    }
  }

  // ---- Layer 2: Landmarks, Boost Pads, Chain Veins, Portals, Obelisks, Waypoints, Relics & GPS ----

  drawDecorAndFeatures(ctx, engine, mapId, now) {
    const feat = WORLD_FEATURES[mapId];
    const state = engine.getCurrentMapState();
    const mech = state.mech;
    if (!feat) return;

    // 1. Pixel Landmarks (non-blocking visual storytelling props)
    for (const d of feat.decor || []) {
      this._drawDecorProp(ctx, d, now);
    }

    // 2. Waypoints (Fast-Travel Pads)
    for (const wp of feat.waypoints || []) {
      const unlocked = wp.zone === 0 || engine.isZoneUnlocked(wp.zone, mapId);
      this._drawWaypointMarker(ctx, wp, unlocked, now);
    }

    // 3. Map 1 (Terra): Boost Pads + Chain Vein Electric Tether
    if (mapId === 'terra') {
      for (const bp of feat.boostPads || []) {
        const unlocked = engine.isZoneUnlocked(bp.zone, 'terra');
        this._drawBoostPad(ctx, bp, unlocked, now);
      }
      if (mech?.chainVein) {
        const target = state.nodes.find((n) => n.id === mech.chainVein.targetNodeId && n.alive);
        if (target) {
          this._drawChainVein(ctx, engine.player, target, mech.chainVein, now);
        }
      }
    }

    // 4. Map 4 (Aether): Internal Portals + 3 Ancient Obelisks
    if (mapId === 'aether') {
      for (const pt of feat.portals || []) {
        if (!engine.isZoneUnlocked(pt.requiresZone, 'aether')) continue;
        this._drawPortalPad(ctx, pt.a, pt.color, now);
        this._drawPortalPad(ctx, pt.b, pt.color, now);
      }
      for (const ob of mech?.obelisks || []) {
        const unlocked = engine.isZoneUnlocked(ob.zone, 'aether');
        this._drawObelisk(ctx, ob, unlocked, now);
      }
    }

    // 5. Uncollected Secret Relics
    for (const r of feat.relics || []) {
      if (engine.collectedRelics.has(r.id)) continue;
      if (!engine.isZoneUnlocked(r.zone, mapId)) continue;
      const d = dist(engine.player.x, engine.player.y, r.x, r.y);
      this._drawRelic(ctx, r, d, now);
    }

    // 6. Custom Minimap GPS Pin Beacon
    if (engine.customGps && engine.customGps.mapId === mapId) {
      this._drawCustomGpsBeacon(ctx, engine.customGps, now);
    }
  }

  _drawDecorProp(ctx, d, now) {
    const x = Math.round(d.x);
    const y = Math.round(d.y);
    const pulse = (Math.floor(now * 3) & 1) === 0;

    ctx.save();
    ctx.translate(x, y);

    if (d.kind === 'container') {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(-34, 14, 72, 10);
      drawPixelPanel(ctx, -34, -18, 68, 36, d.color, '#cbd5e1', '#f8fafc');
      // Corrugated steel ribs
      ctx.fillStyle = 'rgba(13, 17, 29, 0.35)';
      for (let rx = -24; rx <= 20; rx += 10) {
        ctx.fillRect(rx, -14, 4, 28);
      }
    } else if (d.kind === 'scrap_pile') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(-26, 8, 52, 10);
      drawPixelPanel(ctx, -22, -8, 44, 20, '#334155', d.color);
      drawPixelPanel(ctx, -14, -18, 28, 14, '#475569', '#94a3b8');
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-4, -14, 6, 4);
    } else if (d.kind === 'lamp') {
      // Soft stepped light pool on ground
      ctx.fillStyle = 'rgba(253, 224, 71, 0.12)';
      ctx.fillRect(-26, -12, 52, 32);
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(-4, -28, 8, 38);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-2, -26, 4, 34);
      drawPixelPanel(ctx, -8, -36, 16, 10, pulse ? d.color : '#f8fafc', '#0d111d');
    } else if (d.kind === 'satellite_wreck' || d.kind === 'frozen_sat') {
      const isIce = d.kind === 'frozen_sat';
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(-28, 10, 56, 10);
      drawPixelPanel(ctx, -24, -12, 48, 24, isIce ? '#164e63' : '#1e293b', d.color);
      drawPixelPanel(ctx, -14, -22, 28, 16, isIce ? '#0891b2' : '#334155', '#e2e8f0');
      ctx.fillStyle = pulse ? (isIce ? '#67e8f9' : '#f43f5e') : '#fde047';
      ctx.fillRect(-3, -17, 6, 6);
    } else if (d.kind === 'basalt_spire') {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-20, 12, 40, 10);
      drawPixelPanel(ctx, -18, -14, 36, 30, '#29150c', '#7c2d12');
      drawPixelPanel(ctx, -11, -30, 22, 20, '#3b1d10', '#ea580c');
      ctx.fillStyle = pulse ? '#f97316' : '#fde047';
      ctx.fillRect(-2, -24, 4, 24);
    } else if (d.kind === 'volcano_vent') {
      drawPixelPanel(ctx, -20, -14, 40, 28, '#29150c', '#ea580c');
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-10, -8, 20, 12);
      ctx.fillStyle = pulse ? '#fde047' : '#fb923c';
      ctx.fillRect(-6, -6, 12, 6);
    } else if (d.kind === 'ice_spire') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(-18, 12, 36, 10);
      drawPixelPanel(ctx, -16, -12, 32, 26, '#0c4a6e', d.color, '#e0f2fe');
      drawPixelPanel(ctx, -9, -30, 18, 20, '#0284c7', '#bae6fd', '#ffffff');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -26, 4, 16);
    } else if (d.kind === 'aether_pillar') {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(-16, 14, 32, 10);
      drawPixelPanel(ctx, -14, -26, 28, 42, '#2e1a47', d.color, '#fef08a');
      ctx.fillStyle = '#4c2b75';
      ctx.fillRect(-6, -22, 4, 34);
      ctx.fillRect(2, -22, 4, 34);
      // Floating gold cap gem
      const bob = Math.round(Math.sin(now * 4 + x) * 3);
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(-6, -40 + bob, 12, 12);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-4, -38 + bob, 8, 8);
    }

    ctx.restore();
  }

  _drawWaypointMarker(ctx, wp, unlocked, now) {
    const x = Math.round(wp.x);
    const y = Math.round(wp.y);
    const pulse = (Math.floor(now * 4) & 1) === 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = unlocked ? 0.92 : 0.38;
    drawPixelPanel(ctx, -20, -20, 40, 40, '#0f172a', unlocked ? (pulse ? '#38bdf8' : '#7dd3fc') : '#475569');
    ctx.fillStyle = unlocked ? '#38bdf8' : '#64748b';
    ctx.fillRect(-8, -2, 16, 4);
    ctx.fillRect(-2, -8, 4, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2, -2, 4, 4);
    drawPixelText(ctx, unlocked ? 'TRẠM DỊCH CHUYỂN' : 'TRẠM [KHÓA]', 0, 32, 9, unlocked ? '#7dd3fc' : '#64748b');
    ctx.restore();
  }

  _drawBoostPad(ctx, bp, unlocked, now) {
    const x = Math.round(bp.x);
    const y = Math.round(bp.y);
    const angle = Math.atan2(bp.dy, bp.dx);
    const phase = Math.floor(now * 9) % 3;

    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = unlocked ? 1 : 0.35;
    drawPixelPanel(ctx, -26, -26, 52, 52, '#0c2740', unlocked ? '#38bdf8' : '#475569', unlocked ? '#7dd3fc' : null);

    ctx.save();
    ctx.rotate(angle);
    for (let i = 0; i < 3; i++) {
      const cx = -12 + i * 11;
      ctx.fillStyle = i === phase && unlocked ? '#fde047' : '#38bdf8';
      ctx.fillRect(cx - 4, -10, 4, 4);
      ctx.fillRect(cx, -6, 4, 4);
      ctx.fillRect(cx + 4, -2, 4, 4);
      ctx.fillRect(cx, 2, 4, 4);
      ctx.fillRect(cx - 4, 6, 4, 4);
    }
    ctx.restore();

    if (unlocked) {
      drawPixelText(ctx, 'BOOST +65%', 0, 38, 10, '#38bdf8');
    }
    ctx.restore();
  }

  _drawChainVein(ctx, player, target, chainVein, now) {
    ctx.save();
    const tx = Math.round(target.x);
    const ty = Math.round(target.y);
    drawPixelCircleDots(ctx, tx, ty, target.radius + 16, '#38bdf8', 16, 4, now * 5);
    drawPixelCircleDots(ctx, tx, ty, target.radius + 22, '#fde047', 8, 4, -now * 4);

    // Jagged electric guide line when within 520px
    if (dist(player.x, player.y, tx, ty) < 520) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(Math.round(player.x), Math.round(player.y));
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    drawPixelText(
      ctx,
      `MẠCH CHUỖI ${chainVein.count}/3 (${chainVein.timer.toFixed(1)}s)`,
      tx,
      ty - target.radius - 26,
      12,
      '#38bdf8'
    );
    ctx.restore();
  }

  _drawPortalPad(ctx, pt, color, now) {
    const x = Math.round(pt.x);
    const y = Math.round(pt.y);
    ctx.save();
    ctx.translate(x, y);
    drawPixelCircleDots(ctx, 0, 0, 32, color, 16, 4, now * 2.5);
    drawPixelPanel(ctx, -22, -22, 44, 44, '#130c29', color, '#ffffff');
    ctx.fillStyle = color;
    ctx.fillRect(-10, -10, 20, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -4, 8, 8);
    drawPixelText(ctx, pt.label, 0, 36, 10, color);
    ctx.restore();
  }

  _drawObelisk(ctx, ob, unlocked, now) {
    const x = Math.round(ob.x);
    const y = Math.round(ob.y);
    const borderCol = ob.active ? '#fde047' : ob.cooldown > 0 ? '#64748b' : '#c084fc';

    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = unlocked ? 1 : 0.4;

    if (ob.active) {
      drawPixelCircleDots(ctx, 0, 0, 44, '#fde047', 16, 4, now * 3);
    }

    // Tall golden-obsidian pixel obelisk
    drawPixelPanel(ctx, -18, -32, 36, 56, '#1e1038', borderCol, ob.active ? '#fef08a' : null);
    ctx.fillStyle = ob.active ? '#fde047' : ob.cooldown > 0 ? '#475569' : '#a855f7';
    ctx.fillRect(-8, -22, 16, 34);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, -18, 6, 10);

    // Vertical charge bar when charging
    if (ob.charge > 0 && !ob.active) {
      const bw = 44;
      ctx.fillStyle = '#0d111d';
      ctx.fillRect(-bw / 2 - 1, -44, bw + 2, 8);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-bw / 2, -43, Math.round(bw * ob.charge), 6);
    }

    const tag = ob.active
      ? `${ob.label}: ĐÃ SẠC!`
      : ob.cooldown > 0
        ? `${ob.label} (Hồi ${Math.ceil(ob.cooldown)}s)`
        : unlocked
          ? `${ob.label} - BẮN LASER SẠC`
          : `${ob.label} [KHÓA]`;
    drawPixelText(ctx, tag, 0, 38, 10, ob.active ? '#fde047' : '#e9d5ff');
    ctx.restore();
  }

  _drawRelic(ctx, relic, playerDist, now) {
    const x = Math.round(relic.x);
    const y = Math.round(relic.y);
    const revealed = playerDist <= 280;
    const bob = Math.round(Math.sin(now * 4.5) * 3);

    ctx.save();
    ctx.translate(x, y);
    if (!revealed) {
      // Subtle golden pixel sparkle hint from afar
      const blink = (Math.floor(now * 5) & 1) === 0;
      ctx.fillStyle = blink ? '#fde047' : '#f59e0b';
      ctx.fillRect(-4, -1 + bob, 8, 2);
      ctx.fillRect(-1, -4 + bob, 2, 8);
      ctx.restore();
      return;
    }

    drawPixelCircleDots(ctx, 0, 0, 26, '#fde047', 12, 3, now * 2.4);
    drawPixelPanel(ctx, -14, -14 + bob, 28, 28, '#422006', '#fde047', '#fef9c3');
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-6, -6 + bob, 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2, -2 + bob, 4, 4);
    drawPixelText(ctx, `CỔ VẬT: ${relic.name}`, 0, -24 + bob, 11, '#fde047');
    ctx.restore();
  }

  _drawCustomGpsBeacon(ctx, gps, now) {
    const x = Math.round(gps.x);
    const y = Math.round(gps.y);
    const r = 16 + ((now * 36) % 24);
    ctx.save();
    drawPixelCircleDots(ctx, x, y, r, '#38bdf8', 14, 3, now * 3);
    ctx.fillStyle = '#0d111d';
    ctx.fillRect(x - 3, y - 34, 6, 36);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x - 1, y - 32, 2, 32);
    drawPixelPanel(ctx, x + 2, y - 34, 28, 14, '#0c4a6e', '#38bdf8', '#e0f2fe');
    drawPixelText(ctx, 'GPS', x + 16, y - 23, 9, '#f0f9ff');
    ctx.restore();
  }

  // ---- Layer 3: Frustum-Culled pixelfx Ambient Loops ----

  drawAmbientLoops(ctx, engine, mapCfg, mapId, dt, camera, viewW, viewH, zoom) {
    const feat = WORLD_FEATURES[mapId] || {};
    const state = engine.getCurrentMapState();
    const specs = [];

    // 1. AGI Core Energy Core loop (Terra)
    if (mapCfg.agiCore) {
      const stage = engine.getAGIStage();
      if (stage >= 1) {
        specs.push({
          id: `agi_${mapId}`,
          name: 'energyCore',
          x: mapCfg.agiCore.x,
          y: mapCfg.agiCore.y + 34,
          scale: 0.95 + stage * 0.14,
          speed: 0.9 + stage * 0.15,
          palette: stage >= 3 ? 'gold' : stage >= 2 ? 'arcane' : 'cyber',
          light: 0.95,
        });
      }
    }

    // 2. Volcano Thermal Vent Braziers
    if (mapId === 'volcano') {
      for (const v of feat.thermalVents || []) {
        if (!engine.isZoneUnlocked(v.zone, 'volcano')) continue;
        specs.push({
          id: `vent_${v.id}`,
          name: 'brazier',
          x: v.x,
          y: v.y + 18,
          scale: 0.92,
          speed: 1.0,
          light: 0.9,
        });
      }
    }

    // 3. Cryo Ambient Ice Crystals
    if (mapId === 'cryo') {
      (feat.ambientCrystals || []).forEach((c, idx) => {
        if (!engine.isZoneUnlocked(c.zone, 'cryo')) return;
        specs.push({
          id: `cryo_crys_${idx}`,
          name: 'iceCrystal',
          x: c.x,
          y: c.y + 24,
          scale: 0.92,
          speed: 0.95,
          light: 0.85,
        });
      });
    }

    // 4. Active Shrines Rune Circles (all maps)
    for (const sh of state.shrines || []) {
      if (!sh.active || (sh.zone > 0 && !engine.isZoneUnlocked(sh.zone, mapId))) continue;
      specs.push({
        id: `shrine_${sh.id}`,
        name: 'runeCircle',
        x: sh.x,
        y: sh.y + 24,
        scale: 0.95,
        speed: 0.95,
        palette: 'cyber',
        light: 0.85,
      });
    }

    // 5. Aether Internal Portals & Charged Obelisks
    if (mapId === 'aether') {
      for (const pt of feat.portals || []) {
        if (!engine.isZoneUnlocked(pt.requiresZone, 'aether')) continue;
        specs.push({
          id: `${pt.id}_a`,
          name: 'teleporterPad',
          x: pt.a.x,
          y: pt.a.y + 24,
          scale: 0.88,
          speed: 1.05,
          palette: pt.palette,
          light: 0.9,
        });
        specs.push({
          id: `${pt.id}_b`,
          name: 'teleporterPad',
          x: pt.b.x,
          y: pt.b.y + 24,
          scale: 0.88,
          speed: 1.05,
          palette: pt.palette,
          light: 0.9,
        });
      }
      for (const ob of state.mech?.obelisks || []) {
        if (!ob.active) continue;
        specs.push({
          id: `ob_${ob.id}`,
          name: 'runeCircle',
          x: ob.x,
          y: ob.y + 26,
          scale: 0.92,
          speed: 1.15,
          palette: 'gold',
          light: 0.95,
        });
      }
    }

    // 6. Nearby Uncollected Secret Relics Power Star
    for (const r of feat.relics || []) {
      if (engine.collectedRelics.has(r.id)) continue;
      if (!engine.isZoneUnlocked(r.zone, mapId)) continue;
      if (dist(engine.player.x, engine.player.y, r.x, r.y) <= 380) {
        specs.push({
          id: `relic_${r.id}`,
          name: 'powerStar',
          x: r.x,
          y: r.y + 22,
          scale: 0.88,
          speed: 1.05,
          light: 0.95,
        });
      }
    }

    engine.vfx.pixelfx.renderAmbient(ctx, specs, dt, camera, viewW, viewH, zoom);
  }

  // ---- Layer 4: Screen-Space Cryo Blizzard Fog + Conical Robot Headlamp ----

  drawCryoBlizzardAndHeadlamp(ctx, engine, width, height, camera, zoom, now) {
    if (engine.currentMapId !== 'cryo') return;
    const state = engine.getCurrentMapState();
    const blizz = state.mech?.blizzardActive || 0;
    if (blizz <= 0) return;

    const fade = Math.min(1, blizz / 2.0) * 0.72;
    const lw = Math.max(160, Math.ceil(width / 2));
    const lh = Math.max(120, Math.ceil(height / 2));

    if (!this._lightCanvas || this._lightCanvas.width !== lw || this._lightCanvas.height !== lh) {
      this._lightCanvas = document.createElement('canvas');
      this._lightCanvas.width = lw;
      this._lightCanvas.height = lh;
      this._lightCtx = this._lightCanvas.getContext('2d');
    }

    const lctx = this._lightCtx;
    lctx.clearRect(0, 0, lw, lh);
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgba(3, 12, 26, ${fade.toFixed(3)})`;
    lctx.fillRect(0, 0, lw, lh);

    // Punch crisp headlamp cone & player lantern out of blizzard darkness
    const toLX = (wx) => ((wx - camera.x) * zoom + width / 2) * 0.5;
    const toLY = (wy) => ((wy - camera.y) * zoom + height / 2) * 0.5;
    const px = toLX(engine.player.x);
    const py = toLY(engine.player.y);
    const ang = engine.player.angle;

    lctx.globalCompositeOperation = 'destination-out';

    // Warm circle around player
    const baseR = 95 * zoom * 0.5;
    const gPlayer = lctx.createRadialGradient(px, py, baseR * 0.25, px, py, baseR * 1.3);
    gPlayer.addColorStop(0, 'rgba(0,0,0,1)');
    gPlayer.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = gPlayer;
    lctx.beginPath();
    lctx.arc(px, py, baseR * 1.3, 0, Math.PI * 2);
    lctx.fill();

    // Conical Robot Headlamp beam ahead of facing angle!
    const beamLen = 350 * zoom * 0.5;
    const spread = 0.44;
    const gCone = lctx.createRadialGradient(px, py, 8, px, py, beamLen);
    gCone.addColorStop(0, 'rgba(0,0,0,0.96)');
    gCone.addColorStop(0.75, 'rgba(0,0,0,0.75)');
    gCone.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = gCone;
    lctx.beginPath();
    lctx.moveTo(px, py);
    lctx.arc(px, py, beamLen, ang - spread, ang + spread);
    lctx.closePath();
    lctx.fill();

    // Warm home base beacon glow at Cryo North Core
    const cx = toLX(0);
    const cy = toLY(-620);
    const coreR = 260 * zoom * 0.5;
    const gCore = lctx.createRadialGradient(cx, cy, coreR * 0.2, cx, cy, coreR);
    gCore.addColorStop(0, 'rgba(0,0,0,0.85)');
    gCore.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = gCore;
    lctx.beginPath();
    lctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    lctx.fill();

    lctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.drawImage(this._lightCanvas, 0, 0, width, height);

    // Diagonal pixel blizzard wind streaks across screen
    ctx.fillStyle = 'rgba(224, 242, 254, 0.34)';
    const driftX = (now * 420) % width;
    const driftY = (now * 160) % height;
    for (let i = 0; i < 34; i++) {
      const sx = Math.round(((i * 97 + driftX) % (width + 60)) - 30);
      const sy = Math.round(((i * 61 + driftY) % (height + 40)) - 20);
      ctx.fillRect(sx, sy, 18 + (i % 3) * 8, 2);
    }
    ctx.restore();
  }
}

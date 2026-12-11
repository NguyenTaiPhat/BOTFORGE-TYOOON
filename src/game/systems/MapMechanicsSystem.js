import { clamp, dist, formatMoney } from '../../data/format.js';
import { MAPS } from '../../data/maps.js';
import { WORLD_FEATURES, RELIC_BONUSES } from '../../data/worldFeatures.js';
import { damagePlayer } from './CombatSystem.js';

export function createMapMechanicState(mapId) {
  const feat = WORLD_FEATURES[mapId] || {};
  return {
    chainVein: null, // Terra: { targetNodeId, count, timer }
    blizzardTimer: mapId === 'cryo' ? 32 : 9999,
    blizzardActive: 0,
    obelisks: (feat.obelisks || []).map((o) => ({
      ...o,
      charge: 0,
      active: false,
      cooldown: 0,
    })),
    bossArmorBreakTimer: 0,
    portalCd: 0,
    padBoostCd: {},
    lavaBurnCd: 0,
    ventBurnCd: 0,
    dashLavaNoteCd: 0,
  };
}

function pointInRect(x, y, r, pad = 0) {
  return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
}

export function isPointOnIce(mapId, x, y) {
  const sheets = WORLD_FEATURES[mapId]?.iceSheets;
  if (!sheets) return false;
  return sheets.some((s) => pointInRect(x, y, s, 0));
}

export function enforceFloatingIslandBounds(engine, prevX, prevY) {
  if (engine.currentMapId !== 'aether') return;
  const feat = WORLD_FEATURES.aether;
  const p = engine.player;

  const walkable = [];
  for (const isl of feat.islands) {
    if (isl.zone === 0 || engine.isZoneUnlocked(isl.zone, 'aether')) walkable.push(isl);
  }
  for (const br of feat.bridges) {
    if (engine.isZoneUnlocked(br.requiresZone, 'aether')) walkable.push(br);
  }

  // Already inside an unlocked island or bridge?
  if (walkable.some((r) => pointInRect(p.x, p.y, r, -10))) return;

  // Slide cleanly along X or Y individually if one axis stays walkable!
  if (walkable.some((r) => pointInRect(p.x, prevY, r, -10))) {
    p.y = prevY;
    p.vy = 0;
    return;
  }
  if (walkable.some((r) => pointInRect(prevX, p.y, r, -10))) {
    p.x = prevX;
    p.vx = 0;
    return;
  }

  // Clamp onto nearest walkable island/bridge
  let bestX = prevX;
  let bestY = prevY;
  let bestD = Infinity;
  for (const r of walkable) {
    const cx = clamp(p.x, r.x + 14, r.x + r.w - 14);
    const cy = clamp(p.y, r.y + 14, r.y + r.h - 14);
    const d = dist(p.x, p.y, cx, cy);
    if (d < bestD) {
      bestD = d;
      bestX = cx;
      bestY = cy;
    }
  }
  p.x = bestX;
  p.y = bestY;
  p.vx *= 0.3;
  p.vy *= 0.3;
}

export function updateMapMechanics(engine, dt) {
  const mapId = engine.currentMapId;
  const feat = WORLD_FEATURES[mapId];
  const state = engine.getCurrentMapState();
  const mech = state.mech;
  const p = engine.player;
  const gear = engine.getGearBonuses();

  if (engine.waypointCooldown > 0) {
    engine.waypointCooldown = Math.max(0, engine.waypointCooldown - dt);
  }
  p.boostTimer = Math.max(0, (p.boostTimer || 0) - dt);
  p.onIce = false;
  p.inThermalVent = false;
  p.overheated = false;

  // Clear custom GPS pin when player arrives nearby
  if (engine.customGps && engine.customGps.mapId === mapId) {
    if (dist(p.x, p.y, engine.customGps.x, engine.customGps.y) < 68) {
      engine.customGps = null;
    }
  }

  if (!feat || !mech) return;

  // 1. Secret Relics Collection across ALL 4 maps!
  if (engine.started && !engine.activeModal && feat.relics) {
    for (const r of feat.relics) {
      if (engine.collectedRelics.has(r.id)) continue;
      if (!engine.isZoneUnlocked(r.zone, mapId)) continue;
      if (dist(p.x, p.y, r.x, r.y) <= 38) {
        collectRelic(engine, mapId, r);
      }
    }
  }

  // 2. Frozen enemy timers (from Cryo Ice EMP Resonance)
  for (const bot of state.rogueBots) {
    if (bot.frozenTimer > 0) {
      bot.frozenTimer = Math.max(0, bot.frozenTimer - dt);
    }
  }

  // 3. MAP 1 (TERRA): Boost Pads + Chain Vein timer
  if (mapId === 'terra') {
    for (const k of Object.keys(mech.padBoostCd)) {
      mech.padBoostCd[k] = Math.max(0, mech.padBoostCd[k] - dt);
    }
    if (engine.started && !engine.activeModal && p.repairLockout <= 0) {
      for (const bp of feat.boostPads || []) {
        if (!engine.isZoneUnlocked(bp.zone, 'terra')) continue;
        if ((mech.padBoostCd[bp.id] || 0) > 0) continue;
        if (dist(p.x, p.y, bp.x, bp.y) <= 34) {
          const relicBonus = engine.hasMapRelicBonus('terra') ? 1.2 : 1.0;
          p.boostTimer = 2.5 * relicBonus;
          mech.padBoostCd[bp.id] = 0.85;
          p.vx += bp.dx * 210;
          p.vy += bp.dy * 210;
          engine.sound.playBoostPad();
          engine.vfx.playFx('hitSpark', bp.x, bp.y, { palette: 'cyber', scale: 1.2, speed: 1.5 });
          engine.vfx.spawnFloatingText(bp.x, bp.y - 24, 'BOOST +65%!', '#38bdf8', 12);
        }
      }
    }

    if (mech.chainVein) {
      mech.chainVein.timer -= dt;
      const target = state.nodes.find((n) => n.id === mech.chainVein.targetNodeId);
      if (mech.chainVein.timer <= 0 || !target || !target.alive) {
        mech.chainVein = null;
      }
    }
  }

  // 4. MAP 2 (VOLCANO): Thermal Vents (Overheat risk-reward) + Lava Rivers
  if (mapId === 'volcano') {
    mech.lavaBurnCd = Math.max(0, (mech.lavaBurnCd || 0) - dt);
    mech.ventBurnCd = Math.max(0, (mech.ventBurnCd || 0) - dt);
    mech.dashLavaNoteCd = Math.max(0, (mech.dashLavaNoteCd || 0) - dt);

    // Thermal Vents
    for (const v of feat.thermalVents || []) {
      if (!engine.isZoneUnlocked(v.zone, 'volcano')) continue;
      if (dist(p.x, p.y, v.x, v.y) <= v.radius) {
        p.inThermalVent = true;
        break;
      }
    }

    if (p.inThermalVent && engine.started && !engine.activeModal) {
      const heatRate = engine.hasMapRelicBonus('volcano') ? 20 : 25;
      p.heat = Math.min(100, (p.heat || 0) + heatRate * dt);
      if (p.heat >= 100) {
        p.overheated = true;
        if (!gear.lavaImmune && p.dashTimer <= 0 && mech.ventBurnCd <= 0) {
          mech.ventBurnCd = 0.65;
          damagePlayer(engine, 14, 'Quá Nhiệt Lỗ Dung Nham');
        }
      }
    } else {
      p.heat = Math.max(0, (p.heat || 0) - 36 * dt);
    }

    // Lava Rivers check (safe on unlocked bridges or while Dashing!)
    if (engine.started && !engine.activeModal && p.repairLockout <= 0) {
      const inRiver = (feat.lavaRivers || []).some((rv) => pointInRect(p.x, p.y, rv, -6));
      if (inRiver) {
        const onBridge = (feat.bridges || []).some(
          (br) => engine.isZoneUnlocked(br.requiresZone, 'volcano') && pointInRect(p.x, p.y, br, 8)
        );
        if (!onBridge) {
          if (p.dashTimer > 0) {
            if (mech.dashLavaNoteCd <= 0) {
              mech.dashLavaNoteCd = 0.8;
              engine.vfx.spawnSpark(p.x, p.y, '#fde047', 6, 95, 0.25);
              engine.vfx.spawnFloatingText(p.x, p.y - 26, 'LƯỚT SÔNG!', '#fde047', 11);
            }
          } else if (gear.lavaImmune) {
            if (Math.random() < dt * 6) engine.vfx.spawnSpark(p.x, p.y, '#fb923c', 1, 55, 0.25);
          } else if (mech.lavaBurnCd <= 0) {
            mech.lavaBurnCd = 0.5;
            damagePlayer(engine, 16, 'Sông Dung Nham');
          }
        }
      }
    }
  } else {
    p.heat = Math.max(0, (p.heat || 0) - 50 * dt);
  }

  // 5. MAP 3 (CRYO): Ice Sheets + Periodic Blizzard with Headlamp
  if (mapId === 'cryo') {
    if (isPointOnIce('cryo', p.x, p.y)) {
      p.onIce = true;
    }

    if (engine.started) {
      if (mech.blizzardActive > 0) {
        mech.blizzardActive = Math.max(0, mech.blizzardActive - dt);
      } else {
        mech.blizzardTimer -= dt;
        if (mech.blizzardTimer <= 0) {
          mech.blizzardActive = feat.blizzardDurationSec || 18;
          mech.blizzardTimer = feat.blizzardCycleSec || 55;
          engine.sound.playBlizzard();
          engine.toast('BÃO TUYẾT ĐỔ BỘ! Đèn pha tự bật — tăng +25% Mảnh Băng trong 18s!', 'info', 'cryo');
        }
      }
    }
  }

  // 6. MAP 4 (AETHER): Internal Portals + 3 Ancient Obelisks
  if (mapId === 'aether') {
    mech.portalCd = Math.max(0, (mech.portalCd || 0) - dt);
    mech.bossArmorBreakTimer = Math.max(0, (mech.bossArmorBreakTimer || 0) - dt);

    if (engine.started && !engine.activeModal && mech.portalCd <= 0) {
      for (const pt of feat.portals || []) {
        if (!engine.isZoneUnlocked(pt.requiresZone, 'aether')) continue;
        if (dist(p.x, p.y, pt.a.x, pt.a.y) <= 30) {
          warpInternalPortal(engine, mech, pt.a, pt.b, pt.palette);
          break;
        }
        if (dist(p.x, p.y, pt.b.x, pt.b.y) <= 30) {
          warpInternalPortal(engine, mech, pt.b, pt.a, pt.palette);
          break;
        }
      }
    }

    for (const ob of mech.obelisks) {
      if (ob.cooldown > 0) {
        ob.cooldown = Math.max(0, ob.cooldown - dt);
      } else if (!ob.active && ob.charge > 0) {
        // Gentle discharge if left uncharged
        ob.charge = Math.max(0, ob.charge - dt * 0.12);
      }
    }
  }
}

function warpInternalPortal(engine, mech, from, to, palette) {
  mech.portalCd = 2.0;
  engine.vfx.playFx('manaBurst', from.x, from.y, { palette, scale: 1.2, speed: 1.5 });
  engine.player.x = to.x;
  engine.player.y = to.y;
  engine.player.vx = 0;
  engine.player.vy = 0;
  engine.sound.playWarp();
  engine.vfx.playFx('manaBurst', to.x, to.y, { palette, scale: 1.35, speed: 1.4 });
  engine.vfx.spawnFloatingText(to.x, to.y - 26, 'DỊCH CHUYỂN CỔNG!', '#fde047', 12);
}

export function chargeObelisk(engine, obelisk, dt) {
  if (!obelisk || obelisk.active || obelisk.cooldown > 0) return;
  obelisk.charge = Math.min(1, obelisk.charge + dt * 0.65);
  engine.sound.playObeliskCharge();
  if (Math.random() < dt * 10) {
    engine.vfx.spawnSpark(obelisk.x, obelisk.y, '#fde047', 2, 75, 0.25);
  }
  if (obelisk.charge < 1) return;

  obelisk.active = true;
  engine.sound.playShrine();
  engine.vfx.playFx('collectBurst', obelisk.x, obelisk.y, { palette: 'gold', scale: 1.3, speed: 1.35 });
  engine.vfx.spawnFloatingText(obelisk.x, obelisk.y - 34, `${obelisk.label} ĐÃ SẠC!`, '#fde047', 13);

  const state = engine.mapStates.aether;
  const mech = state.mech;
  const unlockedObs = mech.obelisks.filter((o) => engine.isZoneUnlocked(o.zone, 'aether'));
  const allReady = unlockedObs.length > 0 && unlockedObs.every((o) => o.active);

  if (allReady) {
    for (const o of unlockedObs) {
      o.active = false;
      o.charge = 0;
      o.cooldown = 32;
    }

    const tierCount = unlockedObs.length;
    if (state.bossNode && state.bossNode.alive) {
      mech.bossArmorBreakTimer = 25;
      engine.sound.playBossEnrage();
      engine.vfx.playFx('smite', state.bossNode.x, state.bossNode.y + 12, { palette: 'gold', scale: 1.65, speed: 1.25 });
      engine.vfx.spawnFloatingText(state.bossNode.x, state.bossNode.y - 62, 'PHÁ GIÁP +40% DMG!', '#fde047', 16);
      engine.toast('CỘNG HƯỞNG TRỤ AETHER! Boss Omega mất giáp (+40% sát thương trong 25s)!', 'gold', 'aether');
    } else {
      const matGain = tierCount >= 3 ? 12 : tierCount === 2 ? 7 : 4;
      const cashGain = Math.floor((tierCount >= 3 ? 85000000 : tierCount === 2 ? 32000000 : 12000000) * engine.getGlobalCreditMultiplier(false));
      engine.addMaterial('aetherEssence', matGain);
      engine.addCredits(cashGain, false);
      engine.addXp(55 + tierCount * 25);
      engine.sound.playObeliskComplete();
      engine.vfx.playFx('coinDrop', engine.player.x, engine.player.y + 10, { scale: 1.5, speed: 1.25 });
      engine.vfx.playFx('smite', obelisk.x, obelisk.y + 10, { palette: 'gold', scale: 1.45, speed: 1.3 });
      engine.toast(
        `KHO BÁU TRỤ AETHER (${tierCount}/${mech.obelisks.length} trụ): +${matGain} Aether & +${formatMoney(cashGain)}!`,
        'gold',
        'aetherEssence'
      );
    }
    engine.emitHUD(true);
  }
}

export function onTerraNodeHarvested(engine, node) {
  if (engine.currentMapId !== 'terra') return;
  const feat = WORLD_FEATURES.terra;
  if (!feat.chainVeinZones.includes(node.zone)) return;

  const state = engine.mapStates.terra;
  const mech = state.mech;

  const pickNextNode = () => {
    const cands = state.nodes.filter(
      (n) => n.alive && !n.isEvent && n.zone === node.zone && n.id !== node.id
    );
    if (cands.length === 0) return null;
    cands.sort((a, b) => dist(node.x, node.y, a.x, a.y) - dist(node.x, node.y, b.x, b.y));
    return cands[Math.min(cands.length - 1, Math.floor(Math.random() * Math.min(3, cands.length)))];
  };

  if (mech.chainVein && mech.chainVein.targetNodeId === node.id) {
    const nextCount = mech.chainVein.count + 1;
    if (nextCount >= 3) {
      mech.chainVein = null;
      const matId = node.zone >= 4 ? 'quantumCore' : 'circuit';
      engine.addMaterial(matId, 3);
      engine.addXp(40);
      engine.sound.playChainVein(3);
      engine.vfx.playFx('collectBurst', node.x, node.y, { palette: 'cyber', scale: 1.45, speed: 1.35 });
      engine.vfx.spawnFloatingText(node.x, node.y - 26, `MẠCH CHUỖI x3! +3 ${matId === 'quantumCore' ? 'Quantum' : 'Circuit'}`, '#38bdf8', 14);
      engine.toast('Hoàn tất Mạch Quặng Chuỗi x3! Thưởng +3 Vật Liệu & +40 XP!', 'info', 'bolt');
      return;
    }
    const next = pickNextNode();
    if (next) {
      mech.chainVein = { targetNodeId: next.id, count: nextCount, timer: 6.5 };
      engine.sound.playChainVein(nextCount);
      engine.vfx.spawnArcOrb(node.x, node.y, next.x, next.y, '#38bdf8', 0.35);
      engine.vfx.spawnFloatingText(next.x, next.y - 22, `CHUỖI ${nextCount}/3!`, '#38bdf8', 12);
    } else {
      mech.chainVein = null;
    }
    return;
  }

  if (!mech.chainVein && Math.random() < 0.36) {
    const next = pickNextNode();
    if (next) {
      mech.chainVein = { targetNodeId: next.id, count: 1, timer: 6.5 };
      engine.sound.playChainVein(1);
      engine.vfx.spawnArcOrb(node.x, node.y, next.x, next.y, '#38bdf8', 0.35);
      engine.vfx.spawnFloatingText(next.x, next.y - 22, 'MẠCH CHUỖI 1/3!', '#38bdf8', 12);
    }
  }
}

function collectRelic(engine, mapId, relic) {
  engine.collectedRelics.add(relic.id);
  const count = engine.getMapRelicCount(mapId);
  const baseReward =
    mapId === 'aether' ? 40000000 : mapId === 'cryo' ? 4500000 : mapId === 'volcano' ? 85000 : 1200;
  const reward = Math.floor(baseReward * engine.getGlobalCreditMultiplier(false));
  engine.addCredits(reward, false);
  engine.addXp(75);
  engine.sound.playRelic(count);
  engine.vfx.playFx('collectBurst', relic.x, relic.y, { palette: 'gold', scale: 1.6, speed: 1.25 });
  engine.vfx.spawnFloatingText(relic.x, relic.y - 26, `CỔ VẬT (${count}/3): ${relic.name}`, '#fde047', 14);

  if (count >= 3) {
    const bonus = RELIC_BONUSES[mapId];
    engine.vfx.playFx('manaBurst', engine.player.x, engine.player.y, { palette: 'gold', scale: 1.7, speed: 1.2 });
    engine.toast(`ĐỦ 3/3 CỔ VẬT ${MAPS[mapId].name}! Mở vĩnh viễn: ${bonus.desc}`, 'gold', 'star');
  } else {
    engine.toast(`Tìm thấy Cổ Vật bí mật: ${relic.name} (${count}/3) +${formatMoney(reward)} & +75 XP!`, 'gold', 'star');
  }
  engine.saveGame(true);
  engine.emitHUD(true);
}

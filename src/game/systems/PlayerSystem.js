import { clamp, dist } from '../../data/format.js';
import { MAPS } from '../../data/maps.js';
import { RESOURCES } from '../../data/resources.js';
import { CONVEYOR_LINES } from '../../data/pads.js';
import { getBestConveyorLine } from './DroneSystem.js';
import { damageCrate } from './WorldPropsSystem.js';
import {
  enforceFloatingIslandBounds,
  chargeObelisk,
  onTerraNodeHarvested,
} from './MapMechanicsSystem.js';

export function updatePlayer(engine, dt) {
  const { player, input } = engine;
  const mapId = engine.currentMapId;
  const mapCfg = MAPS[mapId];
  const state = engine.getCurrentMapState();
  const gear = engine.getGearBonuses();
  const talent = engine.getTalentBonuses();

  const canMove = engine.started && !engine.activeModal && player.repairLockout <= 0;
  const move = canMove ? input.getMoveVector() : { x: 0, y: 0 };

  if (player.dashTimer > 0) {
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    player.afterimageTimer -= dt;
    if (player.afterimageTimer <= 0) {
      player.afterimageTimer = 0.04;
      engine.vfx.spawnAfterimage(player.x, player.y, player.angle, mapCfg.theme.accent);
    }
  }
  if (player.hyperbeamTimer > 0) {
    player.hyperbeamTimer = Math.max(0, player.hyperbeamTimer - dt);
  }
  if (player.orbSpeedTimer > 0) {
    player.orbSpeedTimer = Math.max(0, player.orbSpeedTimer - dt);
  }

  let speed = engine.getPlayerSpeed() * gear.speedMult;
  if (player.isChilled) speed *= engine.hasMapRelicBonus('cryo') ? 0.84 : 0.68;
  if (player.onIce) speed *= 1.25;
  if (player.boostTimer > 0) speed *= 1.65;
  if (player.dashTimer > 0) speed *= 2.65;
  if (player.orbSpeedTimer > 0) speed *= 1.3;

  let dirX = move.x;
  let dirY = move.y;
  if (player.dashTimer > 0 && dirX === 0 && dirY === 0 && canMove) {
    dirX = Math.cos(player.angle);
    dirY = Math.sin(player.angle);
  }

  const targetVx = dirX * speed;
  const targetVy = dirY * speed;
  const accelRate = player.dashTimer > 0 ? 22 : player.onIce ? 3.8 : player.isChilled ? 7 : 14;
  const accel = Math.min(1, dt * accelRate);
  player.vx += (targetVx - player.vx) * accel;
  player.vy += (targetVy - player.vy) * accel;

  const prevX = player.x;
  const prevY = player.y;
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Map-specific boundary clamp
  const bnds = mapCfg.bounds;
  player.x = clamp(player.x, bnds.minX + 26, bnds.maxX - 26);
  player.y = clamp(player.y, bnds.minY + 26, bnds.maxY - 26);

  // Floating island containment on Map 4 (Aether Citadel)
  enforceFloatingIslandBounds(engine, prevX, prevY);

  // Enforce locked zone energy barriers for THIS map (supports segmented barriers + electric zap feedback!)
  let hitBarrierColor = null;
  for (const zone of mapCfg.zones) {
    if (engine.isZoneUnlocked(zone.id, mapId)) continue;
    const list = zone.barriers ? zone.barriers : zone.barrier ? [zone.barrier] : [];
    for (const b of list) {
      if (b.axis === 'x') {
        const inSpan = (b.minY === undefined || player.y >= b.minY) && (b.maxY === undefined || player.y <= b.maxY);
        if (!inSpan) continue;
        if (b.blockSide === 'gt' && player.x > b.limit) {
          player.x = b.limit;
          hitBarrierColor = zone.color;
        }
        if (b.blockSide === 'lt' && player.x < b.limit) {
          player.x = b.limit;
          hitBarrierColor = zone.color;
        }
      } else if (b.axis === 'y') {
        const inSpan = (b.minX === undefined || player.x >= b.minX) && (b.maxX === undefined || player.x <= b.maxX);
        if (!inSpan) continue;
        if (b.blockSide === 'lt' && player.y < b.limit) {
          player.y = b.limit;
          hitBarrierColor = zone.color;
        }
        if (b.blockSide === 'gt' && player.y > b.limit) {
          player.y = b.limit;
          hitBarrierColor = zone.color;
        }
      }
    }
  }
  if (hitBarrierColor && engine.started && !engine.activeModal && (Math.abs(move.x) > 0.05 || Math.abs(move.y) > 0.05)) {
    engine.sound.playBarrierZap();
    if (Math.random() < dt * 16) {
      engine.vfx.spawnSpark(player.x, player.y, hitBarrierColor, 3, 95, 0.22);
    }
  }

  // Smooth facing angle + thruster particles
  const speedMag = Math.hypot(player.vx, player.vy);
  if (speedMag > 18) {
    const desiredAngle = Math.atan2(player.vy, player.vx);
    let diff = desiredAngle - player.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.angle += diff * Math.min(1, dt * 14);

    player.thrusterTimer -= dt;
    if (player.thrusterTimer <= 0) {
      player.thrusterTimer = player.dashTimer > 0 ? 0.02 : 0.045;
      const bx = player.x - Math.cos(player.angle) * 18;
      const by = player.y - Math.sin(player.angle) * 18;
      engine.vfx.spawnSpark(
        bx,
        by,
        player.isChilled ? '#67e8f9' : player.hyperbeamTimer > 0 ? '#fde047' : mapCfg.theme.accent,
        player.dashTimer > 0 ? 2 : 1,
        player.dashTimer > 0 ? 65 : 35,
        0.25
      );
    }
  }

  if (!engine.started) {
    player.laserTargets = [];
    player.combatTargets = [];
    return;
  }

  // Collect nearby Solar Orbs
  const orbPickupRange = engine.getPlayerMagnetRange() * 0.65 + (player.dashTimer > 0 ? 45 : 0);
  for (let i = state.energyOrbs.length - 1; i >= 0; i--) {
    const orb = state.energyOrbs[i];
    const d = dist(player.x, player.y, orb.x, orb.y);
    if (d < orbPickupRange) {
      const pull = Math.min(1, dt * 9);
      orb.x += (player.x - orb.x) * pull;
      orb.y += (player.y - orb.y) * pull;
      if (d < 34) {
        engine.collectEnergyOrb(orb);
        state.energyOrbs.splice(i, 1);
      }
    }
  }

  // Auto-Mining Laser + Combat Defense Beam
  const maxCargo = engine.getPlayerCapacity();
  const range = engine.getPlayerMagnetRange() + (player.hyperbeamTimer > 0 ? 32 : 0);
  const hyperExtra = player.hyperbeamTimer > 0 ? 1 : 0;
  const maxBeams = 1 + (engine.techLevels.multiLaser || 0) + hyperExtra + gear.extraBeams;
  const skillPowerMult = 1 + (engine.upgradeLevels.skillCore || 0) * 0.14;
  const hyperMult = player.hyperbeamTimer > 0 ? 2.1 * skillPowerMult : 1.0;
  const comboMiningMult = 1 + (engine.getComboMultiplier() - 1) * 0.5;
  const ventOverheatMult = player.inThermalVent ? 1.45 : 1.0;
  const baseLaserDps = engine.getPlayerLaserPower() * hyperMult * comboMiningMult * ventOverheatMult;

  player.laserTargets = [];
  player.combatTargets = [];
  player.critTickTimer = Math.max(0, (player.critTickTimer || 0) - dt);
  player.mineSoundTimer = Math.max(0, (player.mineSoundTimer || 0) - dt);

  // 1. Prioritize enemies inside laser range
  const rogueCandidates = [];
  for (const bot of state.rogueBots) {
    if (bot.hp <= 0) continue;
    const d = dist(player.x, player.y, bot.x, bot.y);
    if (d <= range + 35) {
      rogueCandidates.push({ bot, d });
    }
  }
  rogueCandidates.sort((a, b) => a.d - b.d);

  let remainingBeams = maxBeams;
  for (const { bot } of rogueCandidates.slice(0, remainingBeams)) {
    player.combatTargets.push(bot);
    remainingBeams--;
    const dmg = baseLaserDps * 1.45 * dt;
    bot.hp -= dmg;
    bot.hitFlash = 0.08;
    if (Math.random() < dt * 14) {
      engine.vfx.spawnSpark(bot.x, bot.y, '#fb7185', 2, 110, 0.25);
    }
    if (bot.hp <= 0) {
      engine.onRogueDefeated(bot, 'player', mapId);
    }
  }

  // 2. Break nearby Supply Crates with laser!
  if (remainingBeams > 0 && state.crates && state.crates.length > 0) {
    const crateCandidates = [];
    for (const cr of state.crates) {
      if (!cr.alive) continue;
      if (cr.zone > 0 && !engine.isZoneUnlocked(cr.zone, mapId)) continue;
      const d = dist(player.x, player.y, cr.x, cr.y);
      if (d <= range + cr.radius) {
        crateCandidates.push({ cr, d });
      }
    }
    crateCandidates.sort((a, b) => a.d - b.d);

    for (const { cr } of crateCandidates.slice(0, remainingBeams)) {
      player.laserTargets.push(cr);
      remainingBeams--;
      damageCrate(engine, cr, baseLaserDps * 1.15 * dt, mapId);
      if (Math.random() < dt * 12) {
        engine.vfx.spawnSpark(cr.x, cr.y, '#fbbf24', 2, 90, 0.25);
      }
    }
  }

  // 2.5. Charge Map 4 Ancient Obelisks in laser range!
  if (remainingBeams > 0 && mapId === 'aether' && state.mech?.obelisks) {
    for (const ob of state.mech.obelisks) {
      if (remainingBeams <= 0) break;
      if (ob.active || ob.cooldown > 0 || !engine.isZoneUnlocked(ob.zone, 'aether')) continue;
      if (dist(player.x, player.y, ob.x, ob.y) <= range + 28) {
        player.laserTargets.push({ x: ob.x, y: ob.y, alive: true });
        remainingBeams--;
        chargeObelisk(engine, ob, dt);
      }
    }
  }

  // 3. Mine resource nodes & Sector Boss with remaining beams
  if (remainingBeams > 0 && (player.cargo.length < maxCargo || (state.bossNode && state.bossNode.alive))) {
    const candidates = [];
    for (const node of state.nodes) {
      if (!node.alive) continue;
      if (!node.isBoss && player.cargo.length >= maxCargo) continue;
      if (node.zone > 0 && !engine.isZoneUnlocked(node.zone, mapId)) continue;
      const d = dist(player.x, player.y, node.x, node.y);
      if (d <= range + node.radius) {
        candidates.push({ node, d });
      }
    }
    candidates.sort((a, b) => (a.node.isBoss ? -1 : 0) - (b.node.isBoss ? -1 : 0) || a.d - b.d);

    const critChance = player.hyperbeamTimer > 0 ? 1.0 : engine.getPlayerCritChance();
    let triggerCritPulse = false;
    if (player.critTickTimer <= 0 && candidates.length > 0) {
      player.critTickTimer = 0.42;
      if (Math.random() < critChance) triggerCritPulse = true;
    }

    for (const { node } of candidates.slice(0, remainingBeams)) {
      player.laserTargets.push(node);
      const aetherArmorBreak =
        node.isBoss && mapId === 'aether' && (state.mech?.bossArmorBreakTimer || 0) > 0 ? 1.4 : 1.0;
      const aetherRelicBoss = node.isBoss && engine.hasMapRelicBonus('aether') ? 1.15 : 1.0;
      const bossMult = node.isBoss
        ? (1 + (engine.techLevels.singularityOverdrive || 0) * 0.15) *
          gear.bossMult *
          talent.bossMult *
          aetherArmorBreak *
          aetherRelicBoss
        : 1;
      let dmg = baseLaserDps * bossMult * dt;
      if (triggerCritPulse) {
        dmg += baseLaserDps * bossMult * 0.42 * (1.2 + talent.critPower);
        engine.hitStopTimer = Math.max(engine.hitStopTimer, 0.028);
        engine.vfx.spawnSpark(node.x, node.y, '#fde047', 6, 130, 0.32);
        engine.vfx.playFx('critHit', node.x, node.y, { palette: 'gold', scale: 0.95, speed: 1.5 });
        engine.vfx.spawnFloatingText(node.x, node.y - node.radius - 10, 'CRIT!', '#fde047', 13);
        engine.sound.playCrit();
      }

      node.hp -= dmg;
      node.hitShake = 0.14;
      node.hitFlash = 0.08;

      if (Math.random() < dt * 14) {
        engine.vfx.spawnSpark(
          node.x,
          node.y,
          player.hyperbeamTimer > 0 ? '#fde047' : node.color,
          2,
          95,
          0.28
        );
      }

      if (node.hp <= 0) {
        harvestNode(engine, node, player, maxCargo, false, mapId);
      }
    }
  }

  // Unified crisp audio feedback outside multi-beam loops (zero stutter-echo!):
  // Combat shots against Rogue Bots or Boss get punchy laser pew; mining rocks/crates gets clean plasma cutter pulse.
  if (player.mineSoundTimer <= 0) {
    const isHyper = player.hyperbeamTimer > 0;
    const fightingBoss = player.laserTargets.some((t) => t && t.isBoss);
    if (player.combatTargets.length > 0 || fightingBoss) {
      player.mineSoundTimer = isHyper ? 0.14 : 0.165;
      engine.sound.playLaserShot(isHyper);
    } else if (player.laserTargets.length > 0) {
      player.mineSoundTimer = 0.185;
      engine.sound.playMineTick(engine.comboMultiplier, isHyper);
    }
  }

  // Auto-Deposit at unlocked Intake Hoppers ON CURRENT MAP
  player.depositCooldown = Math.max(0, player.depositCooldown - dt);
  if (player.cargo.length > 0 && player.depositCooldown <= 0) {
    for (const line of CONVEYOR_LINES) {
      if ((line.mapId || 'terra') !== mapId) continue;
      if (!engine.isLineUnlocked(line.id)) continue;
      const d = dist(player.x, player.y, line.intake.x, line.intake.y);
      if (d <= line.intake.r + 36) {
        const entry = player.cargo.pop();
        const itemType = typeof entry === 'string' ? entry : entry.type;
        const isGolden = typeof entry === 'object' ? !!entry.golden : false;
        engine.spawnBeltItem(line.id, itemType, line.startX + 6, { isGolden, mapId });
        engine.vfx.spawnArcOrb(
          player.x,
          player.y - 10,
          line.intake.x,
          line.intake.y,
          isGolden ? '#fde047' : RESOURCES[itemType]?.color || '#38bdf8',
          0.22
        );
        engine.sound.playDeposit();
        engine.addOverclockCharge(isGolden ? 6.5 : 3.5);
        engine.bumpCombo(0.035);
        player.depositCooldown = 0.075;
        break;
      }
    }
  }

  // Wireless Auto-Beam Upgrade
  const beamLv = engine.upgradeLevels.autoBeam || 0;
  if (beamLv > 0 && player.cargo.length > 0) {
    const interval = Math.max(0.55, 3.8 - beamLv * 0.32);
    player.autoBeamTimer = (player.autoBeamTimer ?? interval) - dt;
    if (player.autoBeamTimer <= 0) {
      player.autoBeamTimer = interval;
      const line = getBestConveyorLine(engine, mapId);
      const entry = player.cargo.pop();
      const itemType = typeof entry === 'string' ? entry : entry.type;
      const isGolden = typeof entry === 'object' ? !!entry.golden : false;
      engine.spawnBeltItem(line.id, itemType, line.startX + 6, { isGolden, mapId });
      engine.vfx.spawnArcOrb(player.x, player.y - 12, line.intake.x, line.intake.y, '#38bdf8', 0.38);
      engine.vfx.spawnRing(player.x, player.y, '#38bdf8', 28);
      engine.addOverclockCharge(2.8);
    }
  }

  // Upgrade Terminal & Workshop Terminal pad hover
  const uTerm = mapCfg.upgradeTerminal;
  if (uTerm && dist(player.x, player.y, uTerm.x, uTerm.y) < uTerm.r + 14) {
    if (!player.onUpgradeTerminal) {
      player.onUpgradeTerminal = true;
      player.terminalHoverTime = 0;
    }
    if (!engine.activeModal) {
      player.terminalHoverTime += dt;
      if (player.terminalHoverTime >= 0.45 && !player.terminalOpenedOnce) {
        player.terminalOpenedOnce = true;
        engine.openModal('upgrades');
      }
    }
  } else {
    player.onUpgradeTerminal = false;
    player.terminalOpenedOnce = false;
    player.terminalHoverTime = 0;
  }

  const wTerm = mapCfg.workshopTerminal;
  if (wTerm && dist(player.x, player.y, wTerm.x, wTerm.y) < wTerm.r + 14) {
    if (!player.onWorkshopTerminal) {
      player.onWorkshopTerminal = true;
      player.workshopHoverTime = 0;
    }
    if (!engine.activeModal) {
      player.workshopHoverTime += dt;
      if (player.workshopHoverTime >= 0.45 && !player.workshopOpenedOnce) {
        player.workshopOpenedOnce = true;
        engine.openModal('crafting');
      }
    }
  } else {
    player.onWorkshopTerminal = false;
    player.workshopOpenedOnce = false;
    player.workshopHoverTime = 0;
  }
}

export function harvestNode(engine, node, collector, maxCargo, isDrone = false, mapId = engine.currentMapId) {
  const res = RESOURCES[node.type];
  const wasGolden = !!node.isGolden;
  const isCurrent = mapId === engine.currentMapId;
  node.alive = false;
  node.isGolden = false;
  node.respawnTimer = node.isEvent ? 99999 : res.respawn;

  const scannerChance = isDrone ? (engine.upgradeLevels.droneScanner || 0) * 0.04 : 0;
  const drops = (res.drops || 1) + (wasGolden ? 1 : 0);
  let collected = 0;

  for (let i = 0; i < drops; i++) {
    if (collector.cargo.length < maxCargo) {
      const goldenItem = wasGolden || (scannerChance > 0 && Math.random() < scannerChance);
      collector.cargo.push({ type: node.type, golden: goldenItem });
      collected++;
      if (isCurrent) {
        engine.vfx.spawnArcOrb(
          node.x,
          node.y,
          collector.x,
          collector.y - 8,
          goldenItem ? '#fde047' : res.color,
          0.28
        );
      }
    }
  }

  if (isCurrent) {
    engine.vfx.spawnBurst(
      node.x,
      node.y,
      wasGolden ? '#fde047' : res.color,
      node.isMega || node.isEvent || wasGolden ? 20 : 10
    );
    engine.vfx.spawnRing(node.x, node.y, wasGolden ? '#fde047' : res.accent, node.radius + 16);
  }

  if (wasGolden) {
    engine.stats.goldenMined = (engine.stats.goldenMined || 0) + 1;
    engine.onContractProgress('golden', 1);
  }
  if (collected > 0) {
    engine.onContractProgress('mine_any', collected);
  }

  if (!isDrone) {
    engine.stats.itemsMined += Math.max(1, collected);
    engine.bumpCombo(wasGolden ? 0.1 : 0.05);
    engine.addOverclockCharge(wasGolden ? 10 : 2.0);
    engine.sound.playCollect(engine.comboMultiplier);

    if (node.isBoss) {
      engine.onBossDefeated(node, collected, mapId);
    } else if (node.isEvent) {
      engine.stats.satellitesMined += 1;
      engine.onContractProgress('golden', 1);
      engine.addXp(45);
      if (isCurrent) {
        engine.vfx.spawnFloatingText(node.x, node.y - 18, `SATELLITE CORE x${collected}!`, '#fde047', 15);
      }
      engine.toast('Thu thập thành công Lõi Vệ Tinh hiếm (+45 XP)!', 'gold', 'antenna');
      engine.clearSatelliteEvent(mapId);
    } else if (wasGolden && collected > 0) {
      engine.addXp(20);
      if (isCurrent) {
        engine.vfx.playFx('collectBurst', node.x, node.y, { palette: 'gold', scale: 1.2, speed: 1.4 });
        engine.vfx.spawnFloatingText(node.x, node.y - 16, `GOLDEN ${res.name} x${collected}!`, '#fde047', 13);
      }
      engine.toast(`Khai thác Mỏ Đột Biến Vàng (${res.name} x${collected}, +20 XP)!`, 'gold', 'star');
    } else if (collected > 0) {
      engine.addXp(node.isMega ? 18 : 8);
      if (isCurrent) {
        engine.vfx.spawnFloatingText(node.x, node.y - 14, `+${collected} ${res.name}`, res.accent, 12);
      }
    }
    if (!node.isEvent) {
      onTerraNodeHarvested(engine, node);
    }
  } else {
    engine.stats.droneItemsMined += Math.max(1, collected);
    if (!node.isBoss) engine.addXp(2);
    if (node.isBoss) {
      engine.onBossDefeated(node, collected, mapId);
    } else if (node.isEvent) {
      engine.clearSatelliteEvent(mapId);
    }
  }
}

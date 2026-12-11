import { dist, formatMoney } from '../../data/format.js';
import { CONVEYOR_LINES, MACHINES, DROPPERS } from '../../data/pads.js';
import { RESOURCES } from '../../data/resources.js';
import { MATERIALS } from '../../data/crafting.js';

function proximityVolume(engine, x, y, maxDist = 640) {
  const d = dist(engine.player.x, engine.player.y, x, y);
  return d >= maxDist ? 0 : Math.pow(1 - d / maxDist, 1.35);
}

export function updateConveyors(engine, dt) {
  const powerEff = engine.getPowerEfficiency();
  const beltSpeed = engine.getBeltSpeed() * powerEff;
  engine.beltScroll = (engine.beltScroll + beltSpeed * dt) % 32;

  for (const id of Object.keys(engine.machineFlash)) {
    engine.machineFlash[id] = Math.max(0, engine.machineFlash[id] - dt * 3.5);
  }

  // Update Auto-Droppers across ALL unlocked maps!
  const globalDropperMult = engine.getDropperSpeedMultiplier() * powerEff;
  for (const dropper of Object.values(DROPPERS)) {
    if (!engine.unlockedMaps.has(dropper.mapId)) continue;
    if (!engine.unlockedPads.has(dropper.id)) continue;
    if (!engine.isLineUnlocked(dropper.lineId)) continue;

    const lv = engine.getDropperLevel(dropper.id);
    const lvMult = 1 + (lv - 1) * 0.22;
    engine.dropperTimers[dropper.id] =
      (engine.dropperTimers[dropper.id] ?? 0.5) - dt * globalDropperMult * lvMult;

    if (engine.dropperTimers[dropper.id] <= 0) {
      engine.dropperTimers[dropper.id] = dropper.interval;
      const rareChance = Math.min(0.32, (lv - 1) * 0.06);
      const pick =
        dropper.rareResource && Math.random() < rareChance
          ? dropper.rareResource
          : dropper.resources[Math.floor(Math.random() * dropper.resources.length)];
      const isGolden = Math.random() < (lv - 1) * 0.03;
      const startX = dropper.spawnX ?? dropper.x + 28;
      engine.spawnBeltItem(dropper.lineId, pick, startX, { isGolden, mapId: dropper.mapId });
      if (dropper.mapId === engine.currentMapId) {
        const prox = proximityVolume(engine, dropper.x, dropper.y, 620);
        if (prox > 0.05) engine.sound.playDropperPlop(prox);
        engine.vfx.spawnSpark(
          dropper.x + 18,
          dropper.y,
          isGolden ? '#fde047' : dropper.color,
          4,
          55,
          0.25
        );
      }
    }
  }

  // Tick Belt Items across ALL unlocked maps
  for (const mapId of engine.unlockedMaps) {
    const state = engine.mapStates[mapId];
    if (!state) continue;
    const isCurrent = mapId === engine.currentMapId;
    const items = state.beltItems;
    const newlyCloned = [];

    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      const line = CONVEYOR_LINES.find((l) => l.id === item.lineId);
      if (!line) {
        items.splice(i, 1);
        continue;
      }

      const prevX = item.x;
      item.x += beltSpeed * dt;
      item.y = line.y + item.laneOffset;
      item.pulse += dt * 6;

      // Swept interval check so high belt speed never skips machines
      for (const machine of Object.values(MACHINES)) {
        if (machine.lineId !== item.lineId) continue;
        if (!engine.unlockedPads.has(machine.id)) continue;
        if (item.visited.has(machine.id)) continue;

        if (prevX <= machine.x + 14 && item.x >= machine.x - 14) {
          item.visited.add(machine.id);
          const effMult = engine.getMachineEffectiveMult(machine.id);
          item.value *= effMult;
          item.tier = Math.max(item.tier, machine.targetTier);
          engine.machineFlash[machine.id] = 1;

          const macLv = engine.getMachineLevel(machine.id);
          const goldenChance =
            (macLv >= 3 ? (macLv - 2) * 0.025 : 0) +
            (engine.unlockedPads.has('alloy_lab') ? 0.06 : 0);
          if (!item.isGolden && goldenChance > 0 && Math.random() < goldenChance) {
            item.isGolden = true;
            item.value *= 1.65;
            if (isCurrent) {
              const prox = proximityVolume(engine, machine.x, machine.y, 660);
              if (prox > 0.05) engine.sound.playMachineProcess(machine.style, true, prox);
              engine.vfx.spawnSpark(machine.x, machine.y, '#fde047', 8, 110, 0.35);
              engine.vfx.spawnFloatingText(machine.x, machine.y - 36, 'GOLDEN!', '#fde047', 12);
            }
          } else if (isCurrent) {
            const prox = proximityVolume(engine, machine.x, machine.y, 640);
            if (prox > 0.05) engine.sound.playMachineProcess(machine.style, false, prox);
            engine.vfx.spawnSpark(machine.x, machine.y, machine.color, 5, 80, 0.3);
            engine.vfx.spawnFloatingText(
              machine.x,
              machine.y - 26,
              `x${effMult.toFixed(effMult % 1 === 0 ? 0 : 1)}`,
              machine.accent,
              11
            );
          }

          if (machine.isDuplicator && !item.isClone && items.length + newlyCloned.length < 220) {
            const cloneChance = engine.getDuplicatorChance(machine.id);
            if (Math.random() < cloneChance) {
              const clone = {
                ...item,
                x: item.x - 10,
                laneOffset: item.laneOffset >= 0 ? -9 : 9,
                visited: new Set(item.visited),
                isClone: true,
                pulse: item.pulse + 1.5,
              };
              newlyCloned.push(clone);
              engine.stats.itemsCloned = (engine.stats.itemsCloned || 0) + 1;
              if (isCurrent) {
                engine.sound.playClone();
                engine.vfx.spawnRing(machine.x, machine.y, machine.color, 34);
                engine.vfx.spawnFloatingText(machine.x, machine.y - 42, 'CLONE +1!', '#6ee7b7', 11);
              }
            }
          }
        }
      }

      // Export Sell Gate -> Credits + Warehouse Materials!
      if (item.x >= line.sellGate.x - 8) {
        const surgeMult = engine.getMarketSurgeMultiplier(item.type);
        const payout = item.value * engine.getGlobalCreditMultiplier(true) * surgeMult * powerEff;
        engine.addCredits(payout, true);
        const gainedMat = awardExportMaterial(engine, item);
        engine.onItemSold(item, payout);

        if (isCurrent) {
          const textColor = item.isGolden ? '#fde047' : surgeMult > 1 ? '#38bdf8' : '#4ade80';
          const matSuffix = gainedMat ? ` +1 ${MATERIALS[gainedMat].short}` : '';
          engine.vfx.spawnBurst(line.sellGate.x, line.sellGate.y, textColor, item.isGolden ? 10 : 7);
          engine.vfx.spawnFloatingText(
            line.sellGate.x + (Math.random() * 24 - 12),
            line.sellGate.y - 22,
            `${item.isGolden ? '[GOLD] ' : ''}+${formatMoney(payout)}${matSuffix}`,
            textColor,
            item.isGolden ? 14 : 12
          );
          engine.sound.playSell(engine.comboMultiplier);
        }
        items.splice(i, 1);
      }
    }

    for (const c of newlyCloned) {
      items.push(c);
    }

    // Subtle mechanical conveyor roller movement audio when active items are riding near player
    if (isCurrent && engine.started && !engine.activeModal && items.length > 0) {
      let bestProx = 0;
      for (const line of CONVEYOR_LINES) {
        if ((line.mapId || 'terra') !== mapId || !engine.isLineUnlocked(line.id)) continue;
        const cx = Math.max(line.startX, Math.min(line.endX, engine.player.x));
        const p = proximityVolume(engine, cx, line.y, 520);
        if (p > bestProx) bestProx = p;
      }
      if (bestProx > 0.08) {
        engine.sound.playConveyorRoll(bestProx);
      }
    }
  }
}

function awardExportMaterial(engine, item) {
  const res = RESOURCES[item.type];
  const matBonusMult = engine.getMaterialDropMultiplier();

  let matId = null;
  let baseChance = 0;

  if (res?.matDrop) {
    matId = res.matDrop.id;
    baseChance = res.matDrop.chance;
  }

  if (res?.mapId === 'terra') {
    if (item.tier >= 3 && Math.random() < 0.45) {
      matId = 'quantumCore';
      baseChance = 0.65;
    } else if (item.tier >= 2 && matId === 'alloy' && Math.random() < 0.45) {
      matId = 'circuit';
      baseChance = 0.55;
    }
  }

  if (res?.mapId === 'terra' && item.tier === 0) {
    baseChance *= 0.35;
  }

  if (matId && Math.random() < Math.min(1, baseChance * matBonusMult)) {
    let relicMatMult = 1;
    if (matId === 'magmaIngot' && engine.hasMapRelicBonus('volcano')) relicMatMult *= 1.2;
    if (matId === 'cryoShard') {
      if (engine.hasMapRelicBonus('cryo')) relicMatMult *= 1.2;
      if ((engine.mapStates.cryo?.mech?.blizzardActive || 0) > 0) relicMatMult *= 1.25;
    }
    if (matId === 'aetherEssence' && engine.hasMapRelicBonus('aether')) relicMatMult *= 1.25;

    let qty = item.isGolden ? 2 : 1;
    if (relicMatMult > 1 && Math.random() < relicMatMult - 1) qty += 1;
    engine.addMaterial(matId, qty);
    return matId;
  }
  return null;
}

export function createBeltItem(engine, lineId, resourceType, startX, opts = {}) {
  const res = RESOURCES[resourceType] || RESOURCES.scrap;
  let baseVal = res.baseValue;
  const z = engine.getHighestUnlockedZone('terra');

  if (resourceType === 'satellite_core') {
    baseVal = [85, 85, 420, 2900, 21000][z] || 85;
  } else if (resourceType === 'glitch_core') {
    baseVal = [60, 60, 290, 2100, 14500][z] || 60;
  } else if (resourceType === 'titan_core') {
    const mapId = opts.mapId || engine.currentMapId;
    baseVal =
      mapId === 'aether'
        ? 520000
        : mapId === 'cryo'
          ? 95000
          : mapId === 'volcano'
            ? 14000
            : [220, 220, 1200, 9500, 72000][z] || 220;
  }

  const isGolden = !!opts.isGolden;
  if (isGolden) {
    const talent = engine.getTalentBonuses();
    baseVal *= 1.8 + talent.goldenValBonus;
  }

  const line = CONVEYOR_LINES.find((l) => l.id === lineId) || CONVEYOR_LINES[0];
  return {
    lineId,
    type: resourceType,
    x: startX,
    y: line.y,
    laneOffset: (Math.random() - 0.5) * 14,
    value: baseVal,
    tier: 0,
    isGolden,
    isClone: false,
    color: res.color,
    accent: res.accent,
    visited: new Set(),
    pulse: Math.random() * Math.PI * 2,
  };
}

import { formatMoney } from '../../data/format.js';
import { CONVEYOR_LINES, MACHINES, DROPPERS } from '../../data/pads.js';
import { RESOURCES } from '../../data/resources.js';

export function updateConveyors(engine, dt) {
  const beltSpeed = engine.getBeltSpeed();
  engine.beltScroll = (engine.beltScroll + beltSpeed * dt) % 32;

  // Decay machine flash animations
  for (const id of Object.keys(engine.machineFlash)) {
    engine.machineFlash[id] = Math.max(0, engine.machineFlash[id] - dt * 3.5);
  }

  // Update Auto-Droppers
  const dropperMult = engine.getDropperSpeedMultiplier();
  for (const dropper of Object.values(DROPPERS)) {
    if (!engine.unlockedPads.has(dropper.id)) continue;
    if (!engine.isLineUnlocked(dropper.lineId)) continue;

    engine.dropperTimers[dropper.id] = (engine.dropperTimers[dropper.id] ?? 0.5) - dt * dropperMult;
    if (engine.dropperTimers[dropper.id] <= 0) {
      engine.dropperTimers[dropper.id] = dropper.interval;
      const pick = dropper.resources[Math.floor(Math.random() * dropper.resources.length)];
      engine.spawnBeltItem(dropper.lineId, pick, dropper.x + 28);
      engine.vfx.spawnSpark(dropper.x + 24, dropper.y, dropper.color, 4, 55, 0.25);
    }
  }

  // Move Belt Items & Process Machines + Sell Gates
  const items = engine.beltItems;
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    const line = CONVEYOR_LINES.find((l) => l.id === item.lineId);
    if (!line) {
      items.splice(i, 1);
      continue;
    }

    item.x += beltSpeed * dt;
    item.y = line.y + item.laneOffset;
    item.pulse += dt * 6;

    // Check unlocked Upgrader Machines on this line
    for (const machine of Object.values(MACHINES)) {
      if (machine.lineId !== item.lineId) continue;
      if (!engine.unlockedPads.has(machine.id)) continue;
      if (item.visited.has(machine.id)) continue;

      if (Math.abs(item.x - machine.x) <= 14) {
        item.visited.add(machine.id);
        item.value *= machine.mult;
        item.tier = Math.max(item.tier, machine.targetTier);
        engine.machineFlash[machine.id] = 1;
        engine.vfx.spawnSpark(machine.x, machine.y, machine.color, 5, 80, 0.3);
        engine.vfx.spawnFloatingText(machine.x, machine.y - 26, `x${machine.mult}`, machine.accent, 11);
      }
    }

    // Check Export Sell Gate
    if (item.x >= line.sellGate.x - 8) {
      const payout = item.value * engine.getGlobalCreditMultiplier();
      engine.addCredits(payout, true);
      engine.stats.itemsSold += 1;
      engine.vfx.spawnBurst(line.sellGate.x, line.sellGate.y, '#4ade80', 7);
      engine.vfx.spawnFloatingText(
        line.sellGate.x + (Math.random() * 24 - 12),
        line.sellGate.y - 22,
        `+${formatMoney(payout)}`,
        '#4ade80',
        14
      );
      engine.sound.playSell();
      items.splice(i, 1);
    }
  }
}

export function createBeltItem(engine, lineId, resourceType, startX) {
  const res = RESOURCES[resourceType] || RESOURCES.scrap;
  let baseVal = res.baseValue;
  if (resourceType === 'satellite_core') {
    const z = engine.getHighestUnlockedZone();
    const scaleByZone = [1, 1, 4.5, 22, 85];
    baseVal = 140 * (scaleByZone[z] || 1);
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
    color: res.color,
    accent: res.accent,
    visited: new Set(),
    pulse: Math.random() * Math.PI * 2,
  };
}

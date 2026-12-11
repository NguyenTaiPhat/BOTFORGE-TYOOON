import { dist } from '../../data/format.js';
import { CONVEYOR_LINES, DRONE_CONFIGS, MACHINES } from '../../data/pads.js';
import { RESOURCES } from '../../data/resources.js';
import { harvestNode } from './PlayerSystem.js';

export function syncDrones(engine) {
  for (const cfg of Object.values(DRONE_CONFIGS)) {
    const shouldExist = engine.unlockedPads.has(cfg.id);
    const existing = engine.drones.find((d) => d.id === cfg.id);
    if (shouldExist && !existing) {
      engine.drones.push({
        id: cfg.id,
        mapId: cfg.mapId || 'terra',
        name: cfg.name,
        role: cfg.role || 'harvester',
        x: cfg.homeX,
        y: cfg.homeY,
        homeX: cfg.homeX,
        homeY: cfg.homeY,
        angle: 0,
        rotorAngle: 0,
        maxZone: cfg.maxZone,
        baseSpeed: cfg.speed,
        baseMinePower: cfg.minePower,
        baseCapacity: cfg.capacity,
        color: cfg.color,
        state: 'SEEK',
        targetNode: null,
        boostTargetId: null,
        boostTimer: 0,
        cargo: [],
        depositTimer: 0,
        targetLineId:
          cfg.mapId === 'aether' ? 5 : cfg.mapId === 'cryo' ? 4 : cfg.mapId === 'volcano' ? 3 : 1,
      });
    }
  }
}

export function getBestConveyorLine(engine, mapId = engine.currentMapId) {
  const mapLines = CONVEYOR_LINES.filter((l) => (l.mapId || 'terra') === mapId);
  const unlockedLines = mapLines.filter((l) => engine.isLineUnlocked(l.id));
  if (unlockedLines.length <= 1) return unlockedLines[0] || mapLines[0] || CONVEYOR_LINES[0];

  let bestLine = unlockedLines[0];
  let bestScore = -1;
  for (const line of unlockedLines) {
    let mult = 1;
    let cloneMult = 1;
    for (const m of Object.values(MACHINES)) {
      if (m.lineId === line.id && engine.unlockedPads.has(m.id)) {
        mult *= engine.getMachineEffectiveMult(m.id);
        if (m.isDuplicator) {
          cloneMult *= 1 + engine.getDuplicatorChance(m.id);
        }
      }
    }
    const score = mult * cloneMult;
    if (score > bestScore) {
      bestScore = score;
      bestLine = line;
    }
  }
  return bestLine;
}

export function updateDrones(engine, dt) {
  const powerEff = engine.getPowerEfficiency();
  const boost = engine.getDroneBoostMultiplier() * powerEff;
  const extraCargo = (engine.upgradeLevels.droneCargo || 0) * 2;
  engine.boostedMachineId = null;

  for (const drone of engine.drones) {
    if (!engine.unlockedMaps.has(drone.mapId)) continue;
    const isCurrent = drone.mapId === engine.currentMapId;
    const state = engine.mapStates[drone.mapId];
    if (!state) continue;

    drone.rotorAngle += dt * 18;
    const speed = drone.baseSpeed * boost;

    if (drone.role === 'support') {
      updateSupportDrone(engine, drone, speed, dt, isCurrent);
      continue;
    }

    const minePower = drone.baseMinePower * boost;
    const capacity = Math.round(
      (drone.baseCapacity + extraCargo) * (1 + (engine.upgradeLevels.droneBoost || 0) * 0.12)
    );

    if (drone.state === 'SEEK') {
      if (drone.cargo.length >= capacity) {
        drone.state = 'RETURN';
        drone.targetNode = null;
        continue;
      }

      if (!drone.targetNode || !drone.targetNode.alive) {
        drone.targetNode = pickBestNodeForDrone(engine, drone, state);
      }

      if (!drone.targetNode) {
        moveTowards(drone, drone.homeX, drone.homeY, speed * 0.65, dt);
        continue;
      }

      const d = dist(drone.x, drone.y, drone.targetNode.x, drone.targetNode.y);
      if (d <= 68 + drone.targetNode.radius) {
        drone.state = 'MINE';
      } else {
        moveTowards(drone, drone.targetNode.x, drone.targetNode.y, speed, dt);
      }
    } else if (drone.state === 'MINE') {
      if (drone.cargo.length >= capacity) {
        drone.state = 'RETURN';
        drone.targetNode = null;
        continue;
      }
      if (!drone.targetNode || !drone.targetNode.alive) {
        drone.state = 'SEEK';
        drone.targetNode = null;
        continue;
      }

      const d = dist(drone.x, drone.y, drone.targetNode.x, drone.targetNode.y);
      if (d > 82 + drone.targetNode.radius) {
        drone.state = 'SEEK';
        continue;
      }

      drone.angle = Math.atan2(drone.targetNode.y - drone.y, drone.targetNode.x - drone.x);
      drone.targetNode.hp -= minePower * dt;
      drone.targetNode.hitShake = 0.09;

      if (isCurrent && Math.random() < dt * 7) {
        engine.vfx.spawnSpark(drone.targetNode.x, drone.targetNode.y, drone.color, 1, 60, 0.22);
      }

      if (drone.targetNode.hp <= 0) {
        harvestNode(engine, drone.targetNode, drone, capacity, true, drone.mapId);
        drone.targetNode = null;
        drone.state = drone.cargo.length >= capacity ? 'RETURN' : 'SEEK';
      }
    } else if (drone.state === 'RETURN') {
      const bestLine = getBestConveyorLine(engine, drone.mapId);
      drone.targetLineId = bestLine.id;
      const d = dist(drone.x, drone.y, bestLine.intake.x, bestLine.intake.y);
      if (d <= bestLine.intake.r + 12) {
        drone.state = 'DEPOSIT';
        drone.depositTimer = 0;
      } else {
        moveTowards(drone, bestLine.intake.x, bestLine.intake.y, speed, dt);
      }
    } else if (drone.state === 'DEPOSIT') {
      const line = CONVEYOR_LINES.find((l) => l.id === drone.targetLineId) || CONVEYOR_LINES[0];
      drone.depositTimer -= dt;
      if (drone.cargo.length === 0) {
        drone.state = 'SEEK';
        continue;
      }
      if (drone.depositTimer <= 0) {
        const entry = drone.cargo.pop();
        const itemType = typeof entry === 'string' ? entry : entry.type;
        const isGolden = typeof entry === 'object' ? !!entry.golden : false;
        engine.spawnBeltItem(line.id, itemType, line.startX + 8, { isGolden, mapId: drone.mapId });
        if (isCurrent) {
          engine.vfx.spawnArcOrb(
            drone.x,
            drone.y,
            line.intake.x,
            line.intake.y,
            isGolden ? '#fde047' : RESOURCES[itemType]?.color || drone.color,
            0.18
          );
        }
        engine.addOverclockCharge(1.1);
        drone.depositTimer = 0.11;
      }
    }
  }
}

function updateSupportDrone(engine, drone, speed, dt, isCurrent) {
  const unlockedMachines = Object.values(MACHINES).filter(
    (m) => (m.mapId || 'terra') === drone.mapId && engine.unlockedPads.has(m.id)
  );
  if (unlockedMachines.length === 0) {
    moveTowards(drone, drone.homeX, drone.homeY, speed * 0.7, dt);
    return;
  }

  drone.boostTimer -= dt;
  let target = unlockedMachines.find((m) => m.id === drone.boostTargetId);
  if (!target || drone.boostTimer <= 0) {
    const idx = target ? unlockedMachines.indexOf(target) : -1;
    target = unlockedMachines[(idx + 1) % unlockedMachines.length];
    drone.boostTargetId = target.id;
    drone.boostTimer = 6.5;
  }

  const hoverX = target.x;
  const hoverY = target.y - 44;
  const d = dist(drone.x, drone.y, hoverX, hoverY);
  if (d > 14) {
    moveTowards(drone, hoverX, hoverY, speed, dt);
    drone.state = 'SEEK';
  } else {
    drone.state = 'BOOST';
    drone.angle = Math.PI / 2;
    engine.boostedMachineId = target.id;
    engine.addOverclockCharge(dt * 0.9);
    if (isCurrent && Math.random() < dt * 5) {
      engine.vfx.spawnSpark(target.x, target.y, '#4ade80', 1, 45, 0.25);
    }
  }
}

function moveTowards(drone, tx, ty, speed, dt) {
  const dx = tx - drone.x;
  const dy = ty - drone.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return;
  const step = Math.min(d, speed * dt);
  drone.x += (dx / d) * step;
  drone.y += (dy / d) * step;
  drone.angle = Math.atan2(dy, dx);
}

function pickBestNodeForDrone(engine, drone, state) {
  const mode = engine.droneMode || 'balanced';
  let best = null;
  let bestScore = -Infinity;

  for (const node of state.nodes) {
    if (!node.alive) continue;
    if (node.isEvent && !node.isBoss && mode !== 'value') continue;
    if (node.zone > drone.maxZone && !node.isEvent) continue;
    if (node.zone > 0 && !engine.isZoneUnlocked(node.zone, drone.mapId)) continue;

    const res = RESOURCES[node.type];
    const d = dist(drone.x, drone.y, node.x, node.y);
    const surgeBonus = engine.getMarketSurgeMultiplier(node.type) > 1 ? 1.8 : 1;
    const goldenBonus = node.isGolden ? 2.2 : 1;
    const bossBonus = node.isBoss ? 40000 : 0;
    const effVal = res.baseValue * surgeBonus * goldenBonus;

    let score;
    if (mode === 'value') {
      score = effVal * 95 + bossBonus + (node.isEvent ? 20000 : 0) - d * 0.45;
    } else if (mode === 'fast') {
      score = effVal * 8 - d * 2.4;
    } else {
      score = effVal * 42 + (node.isBoss ? 12000 : 0) - d;
    }

    if (score > bestScore) {
      bestScore = score;
      best = node;
    }
  }
  return best;
}

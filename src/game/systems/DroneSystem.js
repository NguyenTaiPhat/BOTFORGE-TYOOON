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
        name: cfg.name,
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
        cargo: [],
        depositTimer: 0,
        targetLineId: 1,
      });
    }
  }
}

export function getBestConveyorLine(engine) {
  const unlockedLines = CONVEYOR_LINES.filter((l) => engine.isLineUnlocked(l.id));
  if (unlockedLines.length <= 1) return unlockedLines[0] || CONVEYOR_LINES[0];

  let bestLine = unlockedLines[0];
  let bestMult = -1;
  for (const line of unlockedLines) {
    let mult = 1;
    for (const m of Object.values(MACHINES)) {
      if (m.lineId === line.id && engine.unlockedPads.has(m.id)) {
        mult *= m.mult;
      }
    }
    if (mult > bestMult) {
      bestMult = mult;
      bestLine = line;
    }
  }
  return bestLine;
}

export function updateDrones(engine, dt) {
  const boost = engine.getDroneBoostMultiplier();

  for (const drone of engine.drones) {
    drone.rotorAngle += dt * 18;
    const speed = drone.baseSpeed * boost;
    const minePower = drone.baseMinePower * boost;
    const capacity = Math.round(drone.baseCapacity * (1 + (engine.upgradeLevels.droneBoost || 0) * 0.15));

    if (drone.state === 'SEEK') {
      if (drone.cargo.length >= capacity) {
        drone.state = 'RETURN';
        drone.targetNode = null;
        continue;
      }

      if (!drone.targetNode || !drone.targetNode.alive) {
        drone.targetNode = pickBestNodeForDrone(engine, drone);
      }

      if (!drone.targetNode) {
        // Hover near home while waiting for nodes to respawn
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

      // Face node & fire laser
      drone.angle = Math.atan2(drone.targetNode.y - drone.y, drone.targetNode.x - drone.x);
      drone.targetNode.hp -= minePower * dt;
      drone.targetNode.hitShake = 0.09;

      if (Math.random() < dt * 7) {
        engine.vfx.spawnSpark(drone.targetNode.x, drone.targetNode.y, drone.color, 1, 60, 0.22);
      }

      if (drone.targetNode.hp <= 0) {
        harvestNode(engine, drone.targetNode, drone, capacity, true);
        drone.targetNode = null;
        drone.state = drone.cargo.length >= capacity ? 'RETURN' : 'SEEK';
      }
    } else if (drone.state === 'RETURN') {
      const bestLine = getBestConveyorLine(engine);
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
        const itemType = drone.cargo.pop();
        engine.spawnBeltItem(line.id, itemType, line.startX + 8);
        engine.vfx.spawnArcOrb(
          drone.x,
          drone.y,
          line.intake.x,
          line.intake.y,
          RESOURCES[itemType]?.color || drone.color,
          0.18
        );
        engine.addOverclockCharge(1.2);
        drone.depositTimer = 0.12;
      }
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

function pickBestNodeForDrone(engine, drone) {
  let best = null;
  let bestScore = -Infinity;
  for (const node of engine.nodes) {
    if (!node.alive || node.isEvent) continue;
    if (node.zone > drone.maxZone) continue;
    if (!engine.isZoneUnlocked(node.zone)) continue;

    const res = RESOURCES[node.type];
    const d = dist(drone.x, drone.y, node.x, node.y);
    // Favor highest unlocked zone value first, then closeness
    const score = res.baseValue * 40 - d;
    if (score > bestScore) {
      bestScore = score;
      best = node;
    }
  }
  return best;
}

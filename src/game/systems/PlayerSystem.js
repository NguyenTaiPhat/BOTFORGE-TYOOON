import { clamp, dist } from '../../data/format.js';
import { WORLD, RESOURCES, ZONES } from '../../data/resources.js';
import { CONVEYOR_LINES } from '../../data/pads.js';

export function updatePlayer(engine, dt) {
  const { player, input } = engine;
  const move = engine.activeModal ? { x: 0, y: 0 } : input.getMoveVector();

  const speed = engine.getPlayerSpeed();
  const targetVx = move.x * speed;
  const targetVy = move.y * speed;
  const accel = Math.min(1, dt * 14);
  player.vx += (targetVx - player.vx) * accel;
  player.vy += (targetVy - player.vy) * accel;

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // World boundary clamp
  player.x = clamp(player.x, WORLD.minX + 26, WORLD.maxX - 26);
  player.y = clamp(player.y, WORLD.minY + 26, WORLD.maxY - 26);

  // Enforce locked zone energy barriers
  for (const zone of ZONES) {
    if (engine.isZoneUnlocked(zone.id) || !zone.barrier) continue;
    const b = zone.barrier;
    if (b.axis === 'x') {
      if (b.blockSide === 'gt' && player.x > b.limit) player.x = b.limit;
      if (b.blockSide === 'lt' && player.x < b.limit) player.x = b.limit;
    } else if (b.axis === 'y') {
      if (b.blockSide === 'lt' && player.y < b.limit) player.y = b.limit;
      if (b.blockSide === 'gt' && player.y > b.limit) player.y = b.limit;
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
      player.thrusterTimer = 0.045;
      const bx = player.x - Math.cos(player.angle) * 18;
      const by = player.y - Math.sin(player.angle) * 18;
      engine.vfx.spawnSpark(bx, by, '#38bdf8', 1, 35, 0.25);
    }
  }

  // Auto-Mining Laser (supports Multi-Beam Tech!)
  const maxCargo = engine.getPlayerCapacity();
  const range = engine.getPlayerMagnetRange();
  const maxBeams = 1 + (engine.techLevels.multiLaser || 0);
  const laserDps = engine.getPlayerLaserPower();
  player.laserTargets = [];

  if (player.cargo.length < maxCargo) {
    const candidates = [];
    for (const node of engine.nodes) {
      if (!node.alive) continue;
      if (node.zone > 0 && !engine.isZoneUnlocked(node.zone)) continue;
      const d = dist(player.x, player.y, node.x, node.y);
      if (d <= range + node.radius) {
        candidates.push({ node, d });
      }
    }
    candidates.sort((a, b) => a.d - b.d);

    const chosen = candidates.slice(0, maxBeams);
    for (const { node } of chosen) {
      player.laserTargets.push(node);
      node.hp -= laserDps * dt;
      node.hitShake = 0.14;
      node.hitFlash = 0.08;

      if (Math.random() < dt * 14) {
        engine.vfx.spawnSpark(node.x, node.y, node.color, 2, 95, 0.28);
      }

      player.mineSoundTimer -= dt;
      if (player.mineSoundTimer <= 0) {
        player.mineSoundTimer = 0.18;
        engine.sound.playMineTick();
      }

      if (node.hp <= 0) {
        harvestNode(engine, node, player, maxCargo);
      }
    }
  }

  // Auto-Deposit at unlocked Intake Hoppers
  player.depositCooldown = Math.max(0, player.depositCooldown - dt);
  if (player.cargo.length > 0 && player.depositCooldown <= 0) {
    for (const line of CONVEYOR_LINES) {
      if (!engine.isLineUnlocked(line.id)) continue;
      const d = dist(player.x, player.y, line.intake.x, line.intake.y);
      if (d <= line.intake.r + 34) {
        const itemType = player.cargo.pop();
        engine.spawnBeltItem(line.id, itemType, line.startX + 6);
        engine.vfx.spawnArcOrb(
          player.x,
          player.y - 10,
          line.intake.x,
          line.intake.y,
          RESOURCES[itemType]?.color || '#38bdf8',
          0.22
        );
        engine.sound.playDeposit();
        engine.addOverclockCharge(4.5);
        player.depositCooldown = 0.085;
        break;
      }
    }
  }

  // Upgrade Terminal Pad auto-highlight & tap interaction
  const dTerm = dist(player.x, player.y, WORLD.upgradeTerminal.x, WORLD.upgradeTerminal.y);
  if (dTerm < WORLD.upgradeTerminal.r + 14) {
    if (!player.onUpgradeTerminal) {
      player.onUpgradeTerminal = true;
      player.terminalHoverTime = 0;
    }
    player.terminalHoverTime += dt;
    if (player.terminalHoverTime >= 0.45 && !player.terminalOpenedOnce) {
      player.terminalOpenedOnce = true;
      engine.openModal('upgrades');
    }
  } else {
    player.onUpgradeTerminal = false;
    player.terminalOpenedOnce = false;
    player.terminalHoverTime = 0;
  }
}

export function harvestNode(engine, node, collector, maxCargo, isDrone = false) {
  const res = RESOURCES[node.type];
  node.alive = false;
  node.respawnTimer = node.isEvent ? 99999 : res.respawn;

  const drops = res.drops || 1;
  let collected = 0;
  for (let i = 0; i < drops; i++) {
    if (collector.cargo.length < maxCargo) {
      collector.cargo.push(node.type);
      collected++;
      engine.vfx.spawnArcOrb(node.x, node.y, collector.x, collector.y - 8, res.color, 0.28);
    }
  }

  engine.vfx.spawnBurst(node.x, node.y, res.color, node.isMega || node.isEvent ? 18 : 10);
  engine.vfx.spawnRing(node.x, node.y, res.accent, node.radius + 16);

  if (!isDrone) {
    engine.stats.itemsMined += Math.max(1, collected);
    engine.sound.playCollect();
    if (node.isEvent) {
      engine.stats.satellitesMined += 1;
      engine.vfx.spawnFloatingText(node.x, node.y - 18, `SATELLITE CORE x${collected}!`, '#fde047', 16);
      engine.toast('Thu thập thành công Lõi Vệ Tinh hiếm!', 'gold');
      engine.clearSatelliteEvent();
    } else if (collected > 0) {
      engine.vfx.spawnFloatingText(node.x, node.y - 14, `+${collected} ${res.name}`, res.accent, 12);
    }
  } else {
    engine.stats.droneItemsMined += Math.max(1, collected);
  }
}

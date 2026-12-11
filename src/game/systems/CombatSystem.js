import { dist, randRange } from '../../data/format.js';
import { MAPS } from '../../data/maps.js';
import { SUPPORT_STRUCTURES } from '../../data/pads.js';

export function createMapSweepers(mapId) {
  if (mapId !== 'aether') return [];
  return [
    {
      id: 'sweeper_a1',
      zone: 1,
      x1: -475,
      x2: 475,
      y: 590,
      yMin: 430,
      yMax: 885,
      speed: 120,
      dir: 1,
      hitCd: 0,
    },
    {
      id: 'sweeper_a3',
      zone: 3,
      x1: -510,
      x2: 510,
      y: -620,
      yMin: -905,
      yMax: -455,
      speed: 145,
      dir: -1,
      hitCd: 0,
    },
  ];
}

export function updateCombatAndHazards(engine, dt) {
  const mapId = engine.currentMapId;
  const mapCfg = MAPS[mapId];
  const state = engine.getCurrentMapState();
  const player = engine.player;
  const gear = engine.getGearBonuses();

  // 1. Player Shield Hit-Cooldown, Repair Lockout & Auto-Regeneration
  if (player.repairLockout > 0) {
    player.repairLockout = Math.max(0, player.repairLockout - dt);
  }
  if (player.shieldHitCd > 0) {
    player.shieldHitCd = Math.max(0, player.shieldHitCd - dt);
  }
  if (player.shieldFlash > 0) {
    player.shieldFlash = Math.max(0, player.shieldFlash - dt);
  }

  const maxShield = engine.getPlayerMaxShield();
  const baseRegen = (10 + (engine.upgradeLevels.shield || 0) * 3.5) * gear.regenMult + gear.flatRegen;
  if (player.shield < maxShield) {
    const rate = player.shieldHitCd <= 0 ? baseRegen : gear.flatRegen;
    player.shield = Math.min(maxShield, player.shield + rate * dt);
  }

  // 2. Map 3 Cryo Frost Slow check
  player.isChilled = false;
  if (mapId === 'cryo' && !gear.frostImmune) {
    const c = mapCfg.core;
    const inCore =
      player.x >= c.x && player.x <= c.x + c.w && player.y >= c.y && player.y <= c.y + c.h;
    const nearHeater =
      engine.unlockedPads.has('reactor_cryo') &&
      dist(player.x, player.y, SUPPORT_STRUCTURES.reactor_cryo.x, SUPPORT_STRUCTURES.reactor_cryo.y) < 360;
    if (!inCore && !nearHeater) {
      player.isChilled = true;
    }
  }

  // 3. Map 4 Aether Laser Sweepers!
  if (state.sweepers && state.sweepers.length > 0) {
    for (const sw of state.sweepers) {
      sw.y += sw.dir * sw.speed * dt;
      if (sw.y >= sw.yMax) {
        sw.y = sw.yMax;
        sw.dir = -1;
      } else if (sw.y <= sw.yMin) {
        sw.y = sw.yMin;
        sw.dir = 1;
      }
      if (sw.hitCd > 0) sw.hitCd = Math.max(0, sw.hitCd - dt);

      if (
        engine.started &&
        !engine.activeModal &&
        engine.isZoneUnlocked(sw.zone, mapId)
      ) {
        // Proximity warning laser hum when player is near sweeping laser beam
        if (player.x >= sw.x1 - 90 && player.x <= sw.x2 + 90) {
          const dy = Math.abs(player.y - sw.y);
          if (dy < 280) {
            engine.sound.playSweeperHum(Math.pow(1 - dy / 280, 1.3));
          }
        }

        if (
          sw.hitCd <= 0 &&
          player.x >= sw.x1 &&
          player.x <= sw.x2 &&
          Math.abs(player.y - sw.y) <= 15
        ) {
          if (player.dashTimer > 0) {
            sw.hitCd = 0.45;
            engine.sound.playLaserDodge();
            engine.vfx.spawnFloatingText(player.x, player.y - 24, 'NÉ LASER!', '#fbbf24', 11);
          } else {
            sw.hitCd = 0.8;
            const dmg = Math.round(32 * (1 - (gear.laserResist || 0)));
            engine.sound.playLaserBurn();
            damagePlayer(engine, dmg, 'Bẫy Laser Aether');
          }
        }
      }
    }
  }

  // 4. Map 2 Volcanic Lava Geyser Hazards!
  if (mapId === 'volcano') {
    state.hazardTimer = (state.hazardTimer ?? 3.5) - dt;
    const c = mapCfg.core;
    const playerOutsideCore =
      player.x < c.x - 10 || player.x > c.x + c.w + 10 || player.y < c.y - 10 || player.y > c.y + c.h + 10;

    if (state.hazardTimer <= 0 && playerOutsideCore && engine.started && !engine.activeModal) {
      state.hazardTimer = randRange(2.8, 4.4);
      const count = state.bossNode && state.bossNode.alive ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const gx = player.x + randRange(-95, 95);
        const gy = player.y + randRange(-95, 95);
        spawnLavaGeyser(state, gx, gy, 58, 1.35);
      }
    }
  }

  // Update active telegraphed hazards (Lava Geysers & Aether Strikes)
  for (let i = state.hazards.length - 1; i >= 0; i--) {
    const h = state.hazards[i];
    h.timer -= dt;
    if (h.phase === 'warn' && h.timer <= 0) {
      h.phase = 'erupt';
      h.timer = 0.42;
      const col = h.kind === 'aether' ? '#fbbf24' : '#f97316';
      engine.vfx.spawnBurst(h.x, h.y, col, 18);
      engine.vfx.spawnRing(h.x, h.y, h.kind === 'aether' ? '#fde047' : '#ef4444', h.radius);
      if (h.kind === 'aether') {
        engine.vfx.playFx('smite', h.x, h.y + 12, { palette: 'holy', scale: 1.15, speed: 1.8 });
      } else {
        engine.vfx.playFx('flamePillar', h.x, h.y + 12, { palette: 'lava', scale: 1.0, speed: 2.2 });
      }
      engine.sound.playRogueExplode();

      if (engine.started && dist(player.x, player.y, h.x, h.y) <= h.radius + 14) {
        if (h.kind !== 'aether' && gear.lavaImmune) {
          engine.vfx.spawnFloatingText(player.x, player.y - 24, 'KHÁNG NHIỆT!', '#fb923c', 11);
        } else if (player.dashTimer <= 0) {
          const baseDmg = h.kind === 'aether' ? Math.round(36 * (1 - (gear.laserResist || 0))) : 28 + (mapId === 'cryo' ? 12 : 0);
          damagePlayer(engine, baseDmg, h.kind === 'aether' ? 'Trụ Quang Aether' : 'Cột Dung Nham');
        }
      }
    } else if (h.phase === 'erupt' && h.timer <= 0) {
      state.hazards.splice(i, 1);
    }
  }

  // 5. Active Sector Boss Multi-Phase Enrage & Special Attacks!
  if (state.bossNode && state.bossNode.alive) {
    const boss = state.bossNode;

    // Trigger Phase 2 Enrage at 50% HP!
    if ((boss.phase || 1) === 1 && boss.hp <= boss.maxHp * 0.5) {
      boss.phase = 2;
      boss.attackTimer = 0.9;
      engine.screenShake = Math.max(engine.screenShake, 12);
      engine.hitStopTimer = 0.05;
      engine.sound.playBossEnrage();
      engine.vfx.spawnRing(boss.x, boss.y, '#ef4444', 175);
      engine.vfx.spawnBurst(boss.x, boss.y, '#fde047', 34);
      engine.vfx.playFx('plasmaExplosion', boss.x, boss.y, { palette: 'fire', scale: 2.05, speed: 1.2 });
      engine.vfx.spawnFloatingText(boss.x, boss.y - 56, 'PHA 2: CUỒNG NỘ!', '#ef4444', 16);
      engine.toast(`${boss.bossName} bước vào PHA 2 CUỒNG NỘ! Đòn đánh tăng tốc!`, 'danger', 'bossCore');

      // Map 4 Omega Construct summons 2 Aether Guardians on Phase 2!
      if (mapId === 'aether' && state.rogueBots.length < 4) {
        const guardHp = Math.round(engine.getPlayerLaserPower() * 5.2);
        for (const side of [-1, 1]) {
          state.rogueBots.push({
            id: `aether_guard_${Date.now()}_${side}`,
            label: 'AETHER GUARDIAN',
            x: boss.x + side * 72,
            y: boss.y + 36,
            hp: guardHp,
            maxHp: guardHp,
            speed: 135,
            angle: 0,
            hitFlash: 0,
            shootTimer: 1.4,
            targetMachineId: null,
            tethered: false,
            zone: boss.zone,
          });
        }
      }
    }

    const isEnraged = (boss.phase || 1) >= 2;
    const cdScale = isEnraged ? 0.65 : 1.0;

    boss.attackTimer = (boss.attackTimer ?? 3.2) - dt;
    const dPlayer = dist(player.x, player.y, boss.x, boss.y);

    if (boss.attackTimer <= 0 && dPlayer < 600 && engine.started && !engine.activeModal) {
      if (mapId === 'volcano') {
        boss.attackTimer = 3.2 * cdScale;
        const geyserCount = isEnraged ? 5 : 3;
        for (let k = 0; k < geyserCount; k++) {
          const ang = (k * Math.PI * 2) / geyserCount + engine.time;
          spawnLavaGeyser(state, player.x + Math.cos(ang) * 78, player.y + Math.sin(ang) * 78, 54, isEnraged ? 1.05 : 1.25);
        }
        if (isEnraged) {
          const baseAng = Math.atan2(player.y - boss.y, player.x - boss.x);
          for (const sp of [-0.22, 0.22]) {
            spawnProjectile(state, boss.x, boss.y, Math.cos(baseAng + sp) * 225, Math.sin(baseAng + sp) * 225, 22, '#f97316');
          }
          engine.sound.playEnemyShot(true);
        }
      } else if (mapId === 'cryo') {
        boss.attackTimer = 2.6 * cdScale;
        const count = isEnraged ? 12 : 8;
        const offset = engine.time * (isEnraged ? 1.5 : 1.1);
        const spd = isEnraged ? 240 : 215;
        for (let k = 0; k < count; k++) {
          const ang = offset + (k * Math.PI * 2) / count;
          spawnProjectile(state, boss.x, boss.y, Math.cos(ang) * spd, Math.sin(ang) * spd, 24, '#e879f9');
        }
        engine.sound.playEnemyShot(true);
      } else if (mapId === 'aether') {
        boss.attackTimer = 2.4 * cdScale;
        const count = isEnraged ? 10 : 6;
        const baseAng = Math.atan2(player.y - boss.y, player.x - boss.x);
        for (let k = 0; k < count; k++) {
          const ang = baseAng + (k * Math.PI * 2) / count;
          spawnProjectile(state, boss.x, boss.y, Math.cos(ang) * 255, Math.sin(ang) * 255, 28, '#fbbf24');
        }
        if (isEnraged) {
          spawnLavaGeyser(state, player.x + randRange(-40, 40), player.y + randRange(-40, 40), 62, 1.05, 'aether');
        }
        engine.sound.playEnemyShot(true);
      } else {
        boss.attackTimer = 3.0 * cdScale;
        const baseAng = Math.atan2(player.y - boss.y, player.x - boss.x);
        const spreads = isEnraged ? [-0.48, -0.24, 0, 0.24, 0.48] : [-0.32, 0, 0.32];
        for (const spread of spreads) {
          const a = baseAng + spread;
          spawnProjectile(state, boss.x, boss.y, Math.cos(a) * (isEnraged ? 225 : 195), Math.sin(a) * (isEnraged ? 225 : 195), 18, '#fb923c');
        }
        engine.sound.playEnemyShot(true);
      }
    }
  }

  // 6. Rogue Bots / Sentinels / Aether Guardians Shooting Back!
  for (const bot of state.rogueBots) {
    if (bot.hp <= 0 || (bot.frozenTimer || 0) > 0) continue;
    bot.shootTimer = (bot.shootTimer ?? randRange(1.8, 3.2)) - dt;
    const dPlayer = dist(player.x, player.y, bot.x, bot.y);
    if (bot.shootTimer <= 0 && dPlayer < 380 && engine.started && !engine.activeModal) {
      bot.shootTimer = mapId === 'aether' ? 1.75 : mapId === 'cryo' ? 2.0 : mapId === 'volcano' ? 2.4 : 2.9;
      const ang = Math.atan2(player.y - bot.y, player.x - bot.x);
      const spd = mapId === 'aether' ? 240 : mapId === 'cryo' ? 215 : 175;
      const dmg = mapId === 'aether' ? 28 : mapId === 'cryo' ? 24 : mapId === 'volcano' ? 18 : 13;
      const color = mapId === 'aether' ? '#fbbf24' : mapId === 'cryo' ? '#c084fc' : mapId === 'volcano' ? '#f97316' : '#fb7185';
      spawnProjectile(state, bot.x, bot.y, Math.cos(ang) * spd, Math.sin(ang) * spd, dmg, color);
      engine.sound.playEnemyShot(false);
    }
  }

  // 7. Move & Collide Enemy Projectiles
  const hasTwinPlasma = engine.equippedGear.weapon === 'wpn_plasma_twin';
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) {
      state.projectiles.splice(i, 1);
      continue;
    }

    const d = dist(player.x, player.y, p.x, p.y);
    if (hasTwinPlasma && d < 64 && Math.random() < dt * 7) {
      engine.vfx.spawnSpark(p.x, p.y, '#38bdf8', 5, 90, 0.2);
      state.projectiles.splice(i, 1);
      continue;
    }

    if (engine.started && d <= 20) {
      if (player.dashTimer > 0) {
        engine.vfx.spawnFloatingText(player.x, player.y - 24, 'NÉ ĐÒN!', '#38bdf8', 11);
      } else {
        damagePlayer(engine, p.damage, 'Đạn Plasma');
      }
      engine.vfx.spawnBurst(p.x, p.y, p.color, 7);
      state.projectiles.splice(i, 1);
    }
  }
}

export function spawnLavaGeyser(state, x, y, radius = 56, warnSec = 1.35, kind = 'lava') {
  if (state.hazards.length > 12) state.hazards.shift();
  state.hazards.push({
    x,
    y,
    radius,
    kind,
    phase: 'warn',
    timer: warnSec,
    maxTimer: warnSec,
  });
}

export function spawnProjectile(state, x, y, vx, vy, damage, color = '#fb7185') {
  if (state.projectiles.length > 56) state.projectiles.shift();
  state.projectiles.push({
    x,
    y,
    vx,
    vy,
    damage,
    color,
    life: 4.0,
  });
}

export function damagePlayer(engine, amount, sourceLabel = 'Sát thương') {
  const p = engine.player;
  if (p.repairLockout > 0) return;

  p.shield = Math.max(0, p.shield - amount);
  p.shieldHitCd = 3.5;
  p.shieldFlash = 0.25;
  engine.screenShake = Math.max(engine.screenShake, 7);
  engine.sound.playHit();
  engine.vfx.spawnBurst(p.x, p.y, '#fb7185', 10);
  engine.vfx.playFx('hitSpark', p.x, p.y, { palette: 'fire', scale: 1.2, speed: 1.35 });
  engine.vfx.spawnFloatingText(p.x, p.y - 24, `-${Math.round(amount)} HP`, '#fb7185', 13);

  if (p.shield <= 0) {
    const mapCfg = MAPS[engine.currentMapId];
    const lostCount = Math.floor(p.cargo.length * 0.35);
    if (lostCount > 0) {
      p.cargo.splice(p.cargo.length - lostCount, lostCount);
    }
    p.x = mapCfg.spawn.x;
    p.y = mapCfg.spawn.y;
    p.vx = 0;
    p.vy = 0;
    p.shield = Math.round(engine.getPlayerMaxShield() * 0.5);
    p.repairLockout = 2.5;
    engine.comboMultiplier = 1.0;

    engine.sound.playAlarm();
    engine.vfx.spawnRing(p.x, p.y, '#fb7185', 90);
    engine.toast(
      `VỠ KHIÊN (${sourceLabel})! Tự dịch chuyển về căn cứ${lostCount > 0 ? ` (rơi ${lostCount} quặng)` : ''}!`,
      'danger',
      'warn'
    );
  }
}

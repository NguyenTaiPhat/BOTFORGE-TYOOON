import { dist, formatMoney, randRange } from '../../data/format.js';
import { MAPS } from '../../data/maps.js';
import { MATERIALS } from '../../data/crafting.js';

const SHRINE_BUFFS = [
  { id: 'mining', label: 'Đền Laser x1.5', desc: 'Tăng +50% sát thương Laser khai thác & đánh Boss', color: '#38bdf8', icon: 'bolt' },
  { id: 'materials', label: 'Đền Vật Liệu x2', desc: 'Nhân đôi tỉ lệ rơi Vật Liệu chế tạo', color: '#fbbf24', icon: 'alloy' },
  { id: 'regen', label: 'Đền Khiên +18/s', desc: 'Tự hồi +18 Khiên mỗi giây ngay cả khi giao tranh', color: '#4ade80', icon: 'shield' },
];

function pickSpawnPosInZone(zone) {
  const b = zone.bounds;
  return {
    x: Math.round(randRange(b.x + 85, b.x + b.w - 85)),
    y: Math.round(randRange(b.y + 85, b.y + b.h - 85)),
  };
}

export function createInitialWorldProps(mapId) {
  const cfg = MAPS[mapId];
  const z1 = cfg.zones[0];
  const cratePos = pickSpawnPosInZone(z1);
  const shrinePos = {
    x: Math.round(z1.bounds.x + z1.bounds.w * 0.24),
    y: Math.round(z1.bounds.y + z1.bounds.h * 0.45),
  };

  return {
    crates: [
      {
        id: `crate_${mapId}_init`,
        zone: z1.id,
        x: cratePos.x,
        y: cratePos.y,
        hp: mapId === 'aether' ? 2800 : mapId === 'cryo' ? 950 : mapId === 'volcano' ? 320 : 65,
        maxHp: mapId === 'aether' ? 2800 : mapId === 'cryo' ? 950 : mapId === 'volcano' ? 320 : 65,
        radius: 22,
        alive: true,
        hitShake: 0,
        hitFlash: 0,
        pulse: Math.random() * Math.PI * 2,
      },
    ],
    shrines: [
      {
        id: `shrine_${mapId}_1`,
        zone: z1.id,
        x: shrinePos.x,
        y: shrinePos.y,
        active: true,
        cooldown: 0,
        channel: 0,
        pulse: 0,
      },
    ],
    crateRespawnTimer: 26,
  };
}

export function updateWorldProps(engine, dt) {
  const mapId = engine.currentMapId;
  const mapCfg = MAPS[mapId];
  const state = engine.getCurrentMapState();
  const player = engine.player;

  // 1. Tick active Shrine buff
  if (engine.shrineBuff) {
    engine.shrineBuff.timeLeft -= dt;
    if (engine.shrineBuff.id === 'regen' && player.repairLockout <= 0) {
      player.shield = Math.min(engine.getPlayerMaxShield(), player.shield + 18 * dt);
    }
    if (engine.shrineBuff.timeLeft <= 0) {
      engine.shrineBuff = null;
    }
  }

  // 2. Supply Crates respawn & decay animations
  const unlockedZones = mapCfg.zones.filter((z) => engine.isZoneUnlocked(z.id, mapId));
  for (let i = state.crates.length - 1; i >= 0; i--) {
    const c = state.crates[i];
    if (!c.alive) {
      state.crates.splice(i, 1);
      continue;
    }
    c.pulse += dt * 4;
    if (c.hitShake > 0) c.hitShake = Math.max(0, c.hitShake - dt);
    if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);
  }

  if (state.crates.length < 2) {
    state.crateRespawnTimer = (state.crateRespawnTimer ?? 24) - dt;
    if (state.crateRespawnTimer <= 0) {
      state.crateRespawnTimer = randRange(24, 38);
      const z = unlockedZones[Math.floor(Math.random() * unlockedZones.length)] || mapCfg.zones[0];
      const pos = pickSpawnPosInZone(z);
      const hp = Math.round(Math.max(60, engine.getPlayerLaserPower() * 1.9));
      state.crates.push({
        id: `crate_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        zone: z.id,
        x: pos.x,
        y: pos.y,
        hp,
        maxHp: hp,
        radius: 22,
        alive: true,
        hitShake: 0,
        hitFlash: 0,
        pulse: 0,
      });
      engine.vfx.spawnRing(pos.x, pos.y, '#fbbf24', 44);
    }
  }

  // 3. Ancient Data Shrines
  for (const sh of state.shrines) {
    sh.pulse += dt * 3;
    if (!sh.active) {
      sh.cooldown -= dt;
      if (sh.cooldown <= 0) {
        const z = unlockedZones[Math.floor(Math.random() * unlockedZones.length)] || mapCfg.zones[0];
        const pos = pickSpawnPosInZone(z);
        sh.zone = z.id;
        sh.x = pos.x;
        sh.y = pos.y;
        sh.active = true;
        sh.channel = 0;
        engine.vfx.spawnRing(sh.x, sh.y, '#38bdf8', 56);
      }
      continue;
    }

    if (!engine.started || engine.activeModal || player.repairLockout > 0) {
      sh.channel = Math.max(0, sh.channel - dt * 1.2);
      continue;
    }

    const d = dist(player.x, player.y, sh.x, sh.y);
    if (d <= 54) {
      sh.channel = Math.min(1, sh.channel + dt / 0.8);
      if (Math.random() < dt * 10) {
        engine.vfx.spawnArcOrb(sh.x, sh.y, player.x, player.y, '#38bdf8', 0.22);
      }
      if (sh.channel >= 1) {
        activateShrine(engine, sh);
      }
    } else {
      sh.channel = Math.max(0, sh.channel - dt * 1.4);
    }
  }
}

function activateShrine(engine, sh) {
  sh.active = false;
  sh.channel = 0;
  sh.cooldown = 70;

  const talent = engine.getTalentBonuses();
  const pick = SHRINE_BUFFS[Math.floor(Math.random() * SHRINE_BUFFS.length)];
  const dur = Math.round(45 * talent.shrineDurMult);

  engine.shrineBuff = {
    ...pick,
    timeLeft: dur,
    maxTime: dur,
  };
  engine.stats.shrinesUsed = (engine.stats.shrinesUsed || 0) + 1;
  engine.addXp(45);
  engine.addOverclockCharge(18);
  engine.sound.playShrine();
  engine.vfx.spawnBurst(sh.x, sh.y, pick.color, 24);
  engine.vfx.spawnRing(sh.x, sh.y, pick.color, 92);
  engine.vfx.playFx('manaBurst', sh.x, sh.y, { palette: 'cyber', scale: 1.45, speed: 1.2 });
  engine.vfx.spawnFloatingText(sh.x, sh.y - 26, `${pick.label.toUpperCase()} (${dur}s)!`, pick.color, 14);
  engine.toast(`Kích hoạt Đền Dữ Liệu: ${pick.label} trong ${dur}s (+45 XP)!`, 'info', 'shrine');
  engine.emitHUD(true);
}

export function damageCrate(engine, crate, dmg, mapId = engine.currentMapId) {
  if (!crate || !crate.alive) return;
  crate.hp -= dmg;
  crate.hitShake = 0.14;
  crate.hitFlash = 0.08;
  if (crate.hp > 0) return;

  crate.alive = false;
  engine.stats.cratesOpened = (engine.stats.cratesOpened || 0) + 1;

  const hiZone = engine.getHighestUnlockedZone('terra');
  const zoneCash =
    mapId === 'aether'
      ? 14000000
      : mapId === 'cryo'
        ? 1800000
        : mapId === 'volcano'
          ? 42000
          : [55, 55, 1100, 26000, 1400000][hiZone] || 55;
  const reward = Math.floor(zoneCash * engine.getGlobalCreditMultiplier(false));
  engine.addCredits(reward, false);

  const matId =
    mapId === 'aether'
      ? 'aetherEssence'
      : mapId === 'cryo'
        ? 'cryoShard'
        : mapId === 'volcano'
          ? 'magmaIngot'
          : hiZone >= 3
            ? 'quantumCore'
            : hiZone >= 2
              ? 'circuit'
              : 'alloy';
  const matQty = Math.max(2, Math.round(2 * engine.getMaterialDropMultiplier()));
  engine.addMaterial(matId, matQty);

  engine.player.shield = Math.min(engine.getPlayerMaxShield(), engine.player.shield + 15);
  engine.addOverclockCharge(12);
  engine.addXp(35);

  if (mapId === engine.currentMapId) {
    engine.sound.playCrateOpen();
    engine.vfx.spawnBurst(crate.x, crate.y, '#fbbf24', 20);
    engine.vfx.spawnRing(crate.x, crate.y, '#fde047', 64);
    engine.vfx.playFx('coinDrop', crate.x, crate.y + 8, { scale: 1.45, speed: 1.35 });
    engine.vfx.playFx('collectBurst', crate.x, crate.y, { palette: 'gold', scale: 1.25, speed: 1.4 });
    engine.vfx.spawnFloatingText(
      crate.x,
      crate.y - 22,
      `+${formatMoney(reward)} +${matQty} ${MATERIALS[matId].short}`,
      '#fde047',
      13
    );
  }
  engine.toast(
    `Mở Hòm Tiếp Tế: +${formatMoney(reward)}, +${matQty} ${MATERIALS[matId].short}, +15 Khiên & +35 XP!`,
    'gold',
    'crate'
  );
  engine.emitHUD(true);
}

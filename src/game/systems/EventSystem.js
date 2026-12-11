import { dist, formatMoney, randRange } from '../../data/format.js';
import { MAPS } from '../../data/maps.js';
import { MACHINES, SUPPORT_STRUCTURES } from '../../data/pads.js';
import { MATERIALS } from '../../data/crafting.js';

const SURGE_POOLS = [
  { id: 'terra1', mapId: 'terra', zone: 1, label: 'Scrap & Silicon', types: ['scrap', 'silicon'], mult: 1.75 },
  { id: 'terra2', mapId: 'terra', zone: 2, label: 'Copper & Plasma', types: ['copper', 'plasma'], mult: 1.8 },
  { id: 'terra3', mapId: 'terra', zone: 3, label: 'Fiber & Quantum', types: ['fiber', 'quantum', 'mega_quantum'], mult: 1.9 },
  { id: 'terra4', mapId: 'terra', zone: 4, label: 'Neural & Singularity', types: ['neural', 'antimatter'], mult: 2.0 },
  { id: 'volc', mapId: 'volcano', zone: 1, label: 'Quặng Dung Nham (Map 2)', types: ['basalt_ore', 'magma_ore', 'obsidian', 'pyro_crystal', 'solar_core'], mult: 1.85 },
  { id: 'cryo', mapId: 'cryo', zone: 1, label: 'Tinh Thể Băng & Void (Map 3)', types: ['cryo_ore', 'frost_diamond', 'nebula_prism', 'void_matter'], mult: 1.95 },
  { id: 'aether', mapId: 'aether', zone: 1, label: 'Tinh Thể Aether & Omega (Map 4)', types: ['aether_stone', 'aether_crystal', 'omega_shard'], mult: 2.1 },
];

export function updateWorldEvents(engine, dt) {
  const mapId = engine.currentMapId;
  const state = engine.getCurrentMapState();

  // 1. Combo decay & Contract Buff
  if (engine.comboTimer > 0) {
    engine.comboTimer -= dt;
    if (engine.comboTimer <= 0) engine.comboMultiplier = 1.0;
  }
  if (engine.contractBuffTimer > 0) {
    engine.contractBuffTimer = Math.max(0, engine.contractBuffTimer - dt);
  }

  // 2. Factory Overclock
  if (engine.overclockActive > 0) {
    engine.overclockActive = Math.max(0, engine.overclockActive - dt);
    const maxDur = engine.getOverclockDuration();
    engine.overclockCharge = (engine.overclockActive / maxDur) * 100;
    if (engine.overclockActive <= 0) {
      engine.overclockReady = false;
      engine.overclockCharge = 0;
    }
  } else if (engine.overclockCharge >= 100) {
    engine.overclockReady = true;
    if ((engine.techLevels.autoOverclock || 0) > 0) {
      engine.activateOverclock(true);
    }
  } else if (engine.overclockCharge > 0) {
    engine.overclockReady = false;
    engine.overclockCharge = Math.max(0, engine.overclockCharge - dt * 0.75);
  }

  // Only trigger world combat/boss events once gameplay has started!
  if (!engine.started) return;

  // 3. Satellite Crash on current map
  if (state.satelliteNode && state.satelliteNode.alive) {
    state.satelliteTimeLeft -= dt;
    if (state.satelliteTimeLeft <= 0) {
      state.satelliteNode.alive = false;
      engine.clearSatelliteEvent(mapId);
    }
  } else {
    state.satelliteTimer -= dt;
    if (state.satelliteTimer <= 0) {
      spawnSatelliteEvent(engine, mapId);
    }
  }

  // 4. Sector Boss Event on current map
  const bossEligible = mapId !== 'terra' || engine.isZoneUnlocked(2, 'terra');
  if (state.bossNode && state.bossNode.alive) {
    state.bossTimeLeft -= dt;
    if (state.bossTimeLeft <= 0) {
      state.bossNode.alive = false;
      engine.clearBossEvent(mapId);
      engine.toast(`Sector Boss tại ${MAPS[mapId].name} đã rút lui!`, 'danger', 'bossCore');
    }
  } else if (bossEligible) {
    state.bossTimer -= dt;
    if (state.bossTimer <= 0) {
      spawnBossEvent(engine, mapId);
    }
  }

  // 5. Global Market Surge
  if (engine.marketSurge) {
    engine.marketSurge.timeLeft -= dt;
    if (engine.marketSurge.timeLeft <= 0) {
      engine.marketSurge = null;
      engine.marketSurgeTimer = randRange(55, 80);
    }
  } else {
    engine.marketSurgeTimer -= dt;
    if (engine.marketSurgeTimer <= 0) {
      spawnMarketSurge(engine);
    }
  }

  // 6. Solar Energy Storm on current map
  if (state.energyOrbs.length > 0) {
    for (let i = state.energyOrbs.length - 1; i >= 0; i--) {
      const orb = state.energyOrbs[i];
      orb.life -= dt;
      orb.phase += dt * 4.5;
      if (orb.life <= 0) state.energyOrbs.splice(i, 1);
    }
  } else {
    state.energyStormTimer -= dt;
    if (state.energyStormTimer <= 0) {
      spawnEnergyStorm(engine, mapId);
    }
  }

  // 7. Rogue / Sentinel / Guardian Raid on current map
  const canRaid = mapId !== 'terra' || engine.unlockedPads.has('smelter_1');
  if (canRaid && state.rogueBots.length === 0) {
    state.rogueTimer -= dt;
    if (state.rogueTimer <= 0) {
      spawnRogueRaid(engine, mapId);
    }
  }
  updateRogueBotsAndTurrets(engine, mapId, state, dt);

  // 8. Active Contract
  if (!engine.activeContract && engine.stats.itemsSold >= 3) {
    engine.activeContract = generateContract(engine);
  }
}

export function spawnSatelliteEvent(engine, mapId) {
  const mapCfg = MAPS[mapId];
  const state = engine.mapStates[mapId];
  const unlockedZones = mapCfg.zones.filter((z) => engine.isZoneUnlocked(z.id, mapId));
  const zone = unlockedZones[unlockedZones.length - 1] || mapCfg.zones[0];
  const b = zone.bounds;
  const x = randRange(b.x + 80, b.x + b.w - 80);
  const y = randRange(b.y + 80, b.y + b.h - 80);

  const hp = Math.round(Math.max(180, engine.getPlayerLaserPower() * 4.2));

  const sat = {
    id: `sat_${Date.now()}`,
    type: 'satellite_core',
    zone: zone.id,
    x,
    y,
    hp,
    maxHp: hp,
    radius: 34,
    color: '#facc15',
    alive: true,
    respawnTimer: 9999,
    hitShake: 0,
    hitFlash: 0,
    rot: 0,
    isMega: true,
    isEvent: true,
    isGolden: false,
  };

  state.nodes.push(sat);
  state.satelliteNode = sat;
  state.satelliteTimeLeft = 48;
  state.satelliteTimer = randRange(78, 105);

  engine.sound.playSatellite();
  engine.vfx.spawnBurst(x, y, '#facc15', 26);
  engine.vfx.spawnRing(x, y, '#fde047', 110);
  engine.toast(`VỆ TINH RƠI TẠI ${zone.shortName.toUpperCase()}! Ra khai thác ngay!`, 'gold', 'antenna');
}

export function spawnBossEvent(engine, mapId) {
  const mapCfg = MAPS[mapId];
  const state = engine.mapStates[mapId];
  const unlockedZones = mapCfg.zones.filter((z) => engine.isZoneUnlocked(z.id, mapId));
  const zone = unlockedZones[unlockedZones.length - 1] || mapCfg.zones[0];
  const b = zone.bounds;
  const x = randRange(b.x + 110, b.x + b.w - 110);
  const y = randRange(b.y + 110, b.y + b.h - 110);

  const bossMeta = {
    terra: { name: 'TITAN METEOR BOSS', color: '#f97316', hpMult: 18 },
    volcano: { name: 'MAGMA LEVIATHAN BOSS', color: '#ef4444', hpMult: 24 },
    cryo: { name: 'VOID OVERLORD BOSS', color: '#c084fc', hpMult: 30 },
    aether: { name: 'OMEGA CONSTRUCT BOSS', color: '#fbbf24', hpMult: 38 },
  }[mapId] || { name: 'TITAN METEOR BOSS', color: '#f97316', hpMult: 18 };

  const hp = Math.round(Math.max(2200, engine.getPlayerLaserPower() * bossMeta.hpMult));

  const boss = {
    id: `boss_${Date.now()}`,
    type: 'titan_core',
    mapId,
    bossName: bossMeta.name,
    phase: 1,
    zone: zone.id,
    x,
    y,
    hp,
    maxHp: hp,
    radius: 48,
    color: bossMeta.color,
    alive: true,
    respawnTimer: 9999,
    hitShake: 0,
    hitFlash: 0,
    rot: 0,
    attackTimer: 2.8,
    isMega: true,
    isEvent: true,
    isBoss: true,
    isGolden: false,
  };

  state.nodes.push(boss);
  state.bossNode = boss;
  state.bossTimeLeft = 70;
  state.bossTimer = randRange(105, 138);

  engine.sound.playAlarm();
  engine.screenShake = Math.max(engine.screenShake, 8);
  engine.vfx.spawnBurst(x, y, bossMeta.color, 34);
  engine.vfx.spawnRing(x, y, '#fde047', 150);
  if (mapId === 'cryo') {
    engine.vfx.playFx('frostNova', x, y + 18, { palette: 'ice', scale: 1.5, speed: 1.2 });
  } else if (mapId === 'aether') {
    engine.vfx.playFx('smite', x, y + 14, { palette: 'gold', scale: 1.55, speed: 1.25 });
  } else if (mapId === 'volcano') {
    engine.vfx.playFx('flamePillar', x, y + 14, { palette: 'lava', scale: 1.35, speed: 1.8 });
  } else {
    engine.vfx.playFx('plasmaExplosion', x, y, { palette: 'fire', scale: 1.75, speed: 1.2 });
  }
  engine.toast(
    `${bossMeta.name} XUẤT HIỆN TẠI ${zone.shortName.toUpperCase()}! Né đòn [Shift] & dồn [Q]+[E]!`,
    'danger',
    'bossCore'
  );
  engine.emitHUD(true);
}

export function spawnMarketSurge(engine) {
  const eligible = SURGE_POOLS.filter(
    (p) => engine.unlockedMaps.has(p.mapId) && engine.isZoneUnlocked(p.zone, p.mapId)
  );
  const pick = eligible[Math.floor(Math.random() * eligible.length)] || SURGE_POOLS[0];
  const bonusDur = (engine.techLevels.contractMaster || 0) * 10;
  const dur = 38 + bonusDur;

  engine.marketSurge = { ...pick, timeLeft: dur, maxTime: dur };
  engine.sound.playSatellite();
  engine.toast(`SỐT GIÁ THỊ TRƯỜNG: ${pick.label} x${pick.mult} trong ${dur}s!`, 'info', 'dollar');
}

export function spawnEnergyStorm(engine, mapId) {
  const mapCfg = MAPS[mapId];
  const state = engine.mapStates[mapId];
  const unlockedZones = mapCfg.zones.filter((z) => engine.isZoneUnlocked(z.id, mapId));
  for (let i = 0; i < 6; i++) {
    const z = unlockedZones[Math.floor(Math.random() * unlockedZones.length)] || mapCfg.zones[0];
    const b = z.bounds;
    state.energyOrbs.push({
      id: `orb_${Date.now()}_${i}`,
      x: randRange(b.x + 60, b.x + b.w - 60),
      y: randRange(b.y + 60, b.y + b.h - 60),
      zone: z.id,
      life: 36,
      phase: Math.random() * Math.PI * 2,
    });
  }
  state.energyStormTimer = randRange(72, 100);
  engine.sound.playOverclock();
  engine.toast('BÃO NĂNG LƯỢNG! Thu thập Quả Cầu Năng Lượng để nhận thưởng & sạc Overclock!', 'info', 'bolt');
}

export function spawnRogueRaid(engine, mapId) {
  const mapCfg = MAPS[mapId];
  const state = engine.mapStates[mapId];
  const unlockedZones = mapCfg.zones.filter((z) => engine.isZoneUnlocked(z.id, mapId));
  const hiZone = engine.getHighestUnlockedZone(mapId);
  const count = mapId === 'aether' || mapId === 'cryo' || mapId === 'volcano' ? 3 : hiZone >= 3 ? 3 : 2;
  const mapPowerMult = mapId === 'aether' ? 2.2 : mapId === 'cryo' ? 1.7 : mapId === 'volcano' ? 1.35 : 1.0;
  const baseHp = Math.round(engine.getPlayerLaserPower() * (2.6 + hiZone * 0.45) * mapPowerMult);

  const label =
    mapId === 'aether'
      ? 'AETHER GUARDIAN'
      : mapId === 'cryo'
        ? 'VOID SENTINEL'
        : mapId === 'volcano'
          ? 'MAGMA GOLEM'
          : 'GLITCH BOT';

  for (let i = 0; i < count; i++) {
    const z = unlockedZones[Math.floor(Math.random() * unlockedZones.length)] || mapCfg.zones[0];
    const b = z.bounds;
    state.rogueBots.push({
      id: `rogue_${Date.now()}_${i}`,
      label,
      x: randRange(b.x + 60, b.x + b.w - 60),
      y: randRange(b.y + 60, b.y + b.h - 60),
      hp: baseHp,
      maxHp: baseHp,
      speed: (92 + hiZone * 12) * (mapId === 'aether' ? 1.22 : mapId === 'cryo' ? 1.15 : 1),
      angle: 0,
      hitFlash: 0,
      shootTimer: randRange(1.6, 2.8),
      targetMachineId: null,
      tethered: false,
      zone: hiZone,
    });
  }

  state.rogueTimer = randRange(62, 86);
  engine.sound.playAlarm();
  engine.toast(`ĐỘT KÍCH ${label} (${count} con)! Né đạn bằng [Shift] & diệt bằng [Q]!`, 'danger', 'skull');
}

function updateRogueBotsAndTurrets(engine, mapId, state, dt) {
  engine.glitchedMachines.clear();
  state.turretBeams = [];

  const talent = engine.getTalentBonuses();
  const unlockedMachines = Object.values(MACHINES).filter(
    (m) => (m.mapId || 'terra') === mapId && engine.unlockedPads.has(m.id)
  );

  for (let i = state.rogueBots.length - 1; i >= 0; i--) {
    const bot = state.rogueBots[i];
    if (bot.hp <= 0) {
      state.rogueBots.splice(i, 1);
      continue;
    }
    if (bot.hitFlash > 0) bot.hitFlash = Math.max(0, bot.hitFlash - dt);
    if ((bot.frozenTimer || 0) > 0) continue;

    let target = unlockedMachines.find((m) => m.id === bot.targetMachineId);
    if (!target && unlockedMachines.length > 0) {
      target = unlockedMachines[Math.floor(Math.random() * unlockedMachines.length)];
      bot.targetMachineId = target.id;
    }

    const tx = target ? target.x : 0;
    const ty = target ? target.y : 0;
    const dx = tx - bot.x;
    const dy = ty - bot.y;
    const d = Math.hypot(dx, dy);

    if (d > 58) {
      bot.tethered = false;
      const step = Math.min(d, bot.speed * dt);
      bot.x += (dx / d) * step;
      bot.y += (dy / d) * step;
      bot.angle = Math.atan2(dy, dx);
    } else {
      bot.tethered = true;
      bot.angle += dt * 3;
      if (target) engine.glitchedMachines.add(target.id);
      if (Math.random() < dt * 4) engine.vfx.spawnSpark(tx, ty, '#fb7185', 1, 55, 0.25);
    }
  }

  // Defense Pylons on current map auto-fire at enemies!
  for (const st of Object.values(SUPPORT_STRUCTURES)) {
    if (!st.dps || (st.mapId || 'terra') !== mapId) continue;
    if (!engine.unlockedPads.has(st.id)) continue;

    let nearest = null;
    let bestD = st.range;
    for (const bot of state.rogueBots) {
      if (bot.hp <= 0) continue;
      const d = dist(st.x, st.y, bot.x, bot.y);
      if (d < bestD) {
        bestD = d;
        nearest = bot;
      }
    }
    if (nearest) {
      const scaledDps =
        Math.max(st.dps, engine.getPlayerLaserPower() * 0.85) * talent.turretMult * engine.getPowerEfficiency();
      nearest.hp -= scaledDps * dt;
      nearest.hitFlash = 0.08;
      state.turretBeams.push({ x0: st.x, y0: st.y, x1: nearest.x, y1: nearest.y, color: st.color });
      if (mapId === engine.currentMapId) engine.sound.playTurretShot();
      if (Math.random() < dt * 10) engine.vfx.spawnSpark(nearest.x, nearest.y, st.color, 1, 80, 0.2);
      if (nearest.hp <= 0) {
        engine.onRogueDefeated(nearest, 'turret', mapId);
      }
    }
  }
}

export function generateContract(engine) {
  const hiZone = engine.getHighestUnlockedZone('terra');
  const streak = engine.stats.contractsDone || 0;
  const hasTier2 = engine.unlockedPads.has('etcher_1') || engine.unlockedPads.has('assembler_2');
  const hasSmelter = engine.unlockedPads.has('smelter_1');

  const pool = [];
  const baseQty = 12 + Math.min(40, streak * 3);
  pool.push({ kind: 'sell_any', title: `Giao ${baseQty} sản phẩm xuất xưởng`, target: baseQty, progress: 0 });

  if (hasTier2) {
    const qty = 10 + Math.min(28, streak * 2);
    pool.push({ kind: 'sell_tier2', title: `Xuất xưởng ${qty} sản phẩm Tier 2+`, target: qty, progress: 0 });
  }

  const mineQty = 10 + Math.min(26, streak * 2);
  pool.push({ kind: 'mine_any', title: `Khai thác ${mineQty} khối tài nguyên`, target: mineQty, progress: 0 });

  if (hasSmelter) {
    pool.push({ kind: 'rogue', title: 'Tiêu diệt 2 kẻ địch đột kích', target: 2, progress: 0 });
    pool.push({
      kind: 'overclock_sell',
      title: `Xuất ${8 + Math.min(20, streak * 2)} SP trong Overclock`,
      target: 8 + Math.min(20, streak * 2),
      progress: 0,
    });
  }
  if (hiZone >= 2) {
    pool.push({ kind: 'golden', title: 'Khai thác 2 Mỏ Vàng / Vệ Tinh / Boss', target: 2, progress: 0 });
  }

  const pick = pool[Math.floor(Math.random() * pool.length)];

  const zoneBaseReward = [110, 110, 2600, 62000, 4200000][hiZone] || 110;
  const mapBonus = engine.unlockedMaps.has('aether')
    ? 8.0
    : engine.unlockedMaps.has('cryo')
      ? 3.5
      : engine.unlockedMaps.has('volcano')
        ? 1.6
        : 1.0;
  const permMult = engine.getGlobalCreditMultiplier(false);
  const baselinePassive = engine.estimateBaselinePassivePerSec();
  const passiveCap = zoneBaseReward * mapBonus * permMult * 2.0;
  const passiveAdd = Math.min(passiveCap, baselinePassive * 9);

  const marketMult = engine.unlockedPads.has('market_tower') ? 1.25 : 1.0;
  const techMult = 1 + (engine.techLevels.contractMaster || 0) * 0.25;
  const streakMult = 1 + Math.min(0.8, streak * 0.05);
  const reward = Math.floor((zoneBaseReward * mapBonus * permMult + passiveAdd) * marketMult * techMult * streakMult);

  return { id: `ctr_${Date.now()}`, ...pick, reward };
}

export function completeActiveContract(engine) {
  const c = engine.activeContract;
  if (!c) return;
  engine.addCredits(c.reward, false);
  const hiZone = engine.getHighestUnlockedZone('terra');
  const matReward = engine.unlockedMaps.has('aether')
    ? 'aetherEssence'
    : engine.unlockedMaps.has('cryo')
      ? 'cryoShard'
      : engine.unlockedMaps.has('volcano')
        ? 'magmaIngot'
        : hiZone >= 3
          ? 'quantumCore'
          : hiZone >= 2
            ? 'circuit'
            : 'alloy';
  engine.addMaterial(matReward, 3);
  engine.addXp(60);
  engine.stats.contractsDone = (engine.stats.contractsDone || 0) + 1;
  engine.contractBuffTimer = 25;
  engine.sound.playContract();
  engine.vfx.spawnRing(engine.player.x, engine.player.y, '#4ade80', 95);
  engine.toast(
    `Hoàn thành Hợp Đồng! +${formatMoney(c.reward)}, +3 ${MATERIALS[matReward].short}, +60 XP & x1.25 Thu nhập (25s)!`,
    'success',
    'contract'
  );
  engine.activeContract = generateContract(engine);
  engine.saveGame(true);
  engine.emitHUD(true);
}

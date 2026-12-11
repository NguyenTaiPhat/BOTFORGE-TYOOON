// Detailed Multi-Step Offline AFK Simulation Engine
// - Zero AFK earnings until `afk_core` Lv.1 is unlocked.
// - Simulates chronological time slices on an isolated snapshot (nothing mutated until claimed!).
// - Follows strict process order: Power Safety -> Blueprints -> Machine/Dropper Upgrades -> Map Unlocks.
// - Always earns substantially less than active play (22%..45% of baseline passive).

import { formatMoney } from '../../data/format.js';
import { MAPS, MAP_ORDER } from '../../data/maps.js';
import { RESOURCES } from '../../data/resources.js';
import { MATERIALS, KEY_RECIPES } from '../../data/crafting.js';
import {
  BUY_PADS,
  CONVEYOR_LINES,
  MACHINES,
  DROPPERS,
  DRONE_CONFIGS,
  SUPPORT_STRUCTURES,
  getMachineLevelCost,
  getDropperLevelCost,
} from '../../data/pads.js';
import { getAfkCapabilities } from '../../data/afk.js';

const MAP_INDEX = { terra: 1, volcano: 2, cryo: 3, aether: 4 };

const MAP_PRIMARY_MAT = {
  terra: ['alloy', 'circuit', 'quantumCore'],
  volcano: ['magmaIngot'],
  cryo: ['cryoShard'],
  aether: ['aetherEssence'],
};

function fmtOffset(sec) {
  const totalMin = Math.max(0, Math.floor(sec / 60));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function createSandbox(engine) {
  return {
    credits: engine.credits,
    currentMapId: engine.currentMapId,
    unlockedMaps: new Set(engine.unlockedMaps),
    unlockedPads: new Set(engine.unlockedPads),
    craftedRecipes: new Set(engine.craftedRecipes),
    materials: { ...engine.materials },
    machineLevels: { ...engine.machineLevels },
    dropperLevels: { ...engine.dropperLevels },
    techLevels: { ...engine.techLevels },
    upgradeLevels: { ...engine.upgradeLevels },
    talentBonuses: engine.getTalentBonuses(),
    gearBonuses: engine.getGearBonuses(),
    baseGlobalMult: engine.getGlobalCreditMultiplier(false),
    baseDropSpeed: engine.getDropperSpeedMultiplier(false),
    baseDroneBoost: engine.getDroneBoostMultiplier(),
    matDropMult: engine.getMaterialDropMultiplier(),
    hasRelicBonus: {
      terra: engine.hasMapRelicBonus('terra'),
      volcano: engine.hasMapRelicBonus('volcano'),
      cryo: engine.hasMapRelicBonus('cryo'),
      aether: engine.hasMapRelicBonus('aether'),
    },
  };
}

function sbPowerStats(sb) {
  let capacity = 30 + (sb.techLevels.fastBlueprint ? 40 : 0);
  let rawUsed = 0;
  for (const st of Object.values(SUPPORT_STRUCTURES)) {
    if (!sb.unlockedPads.has(st.id)) continue;
    if (st.powerGen) capacity += st.powerGen;
    if (st.powerDraw) rawUsed += st.powerDraw;
  }
  for (const m of Object.values(MACHINES)) {
    if (sb.unlockedPads.has(m.id) && m.powerDraw) rawUsed += m.powerDraw;
  }
  for (const d of Object.values(DROPPERS)) {
    if (sb.unlockedPads.has(d.id) && d.powerDraw) rawUsed += d.powerDraw;
  }
  for (const dr of Object.values(DRONE_CONFIGS)) {
    if (sb.unlockedPads.has(dr.id) && dr.powerDraw) rawUsed += dr.powerDraw;
  }
  const used = Math.max(0, Math.round(rawUsed * (1 - (sb.talentBonuses.powerSave || 0))));
  const brownout = used > capacity;
  const efficiency = brownout ? Math.max(0.45, capacity / Math.max(1, used)) : 1.0;
  return { used, capacity, brownout, efficiency };
}

function sbIsZoneUnlocked(sb, zoneId, mapId) {
  const cfg = MAPS[mapId];
  if (!cfg) return false;
  const z = cfg.zones.find((item) => item.id === zoneId);
  if (!z) return false;
  return z.unlockedByDefault || (z.gatePadId && sb.unlockedPads.has(z.gatePadId));
}

function sbHighestZone(sb, mapId) {
  const cfg = MAPS[mapId];
  if (!cfg) return 1;
  let hi = 1;
  for (const z of cfg.zones) {
    if (sbIsZoneUnlocked(sb, z.id, mapId)) hi = Math.max(hi, z.id);
  }
  return hi;
}

function sbIsLineUnlocked(sb, lineId) {
  const line = CONVEYOR_LINES.find((l) => l.id === lineId);
  if (!line || !sb.unlockedMaps.has(line.mapId || 'terra')) return false;
  return line.unlockedByDefault || (line.unlockPadId && sb.unlockedPads.has(line.unlockPadId));
}

function sbLineMult(sb, lineId) {
  let m = 1;
  for (const mac of Object.values(MACHINES)) {
    if (mac.lineId === lineId && sb.unlockedPads.has(mac.id)) {
      const lv = sb.machineLevels[mac.id] || 1;
      const eff = (mac.mult + (lv - 1) * (mac.multPerLevel || 0)) * (1 + (sb.talentBonuses.machineBonus || 0));
      m *= eff;
      if (mac.isDuplicator) {
        const cloneChance = Math.min(
          0.78,
          (mac.cloneChance || 0) +
            (lv - 1) * (mac.clonePerLevel || 0) +
            (sb.techLevels.cloneMastery || 0) * 0.06 +
            (sb.talentBonuses.cloneBonus || 0)
        );
        m *= 1 + cloneChance;
      }
    }
  }
  return m;
}

function sbBestLineForMap(sb, mapId) {
  const mapLines = CONVEYOR_LINES.filter((l) => (l.mapId || 'terra') === mapId && sbIsLineUnlocked(sb, l.id));
  if (mapLines.length === 0) return CONVEYOR_LINES.find((l) => (l.mapId || 'terra') === mapId) || CONVEYOR_LINES[0];
  let best = mapLines[0];
  let bestM = sbLineMult(sb, best.id);
  for (const l of mapLines.slice(1)) {
    const m = sbLineMult(sb, l.id);
    if (m > bestM) {
      bestM = m;
      best = l;
    }
  }
  return best;
}

function sbGlobalMult(sb) {
  let m = sb.baseGlobalMult;
  // Reflect newly auto-built passive structures during offline session
  return m;
}

/**
 * Estimates baseline passive Credits/sec on a specific map.
 */
function sbMapPassivePerSec(sb, mapId) {
  if (!sb.unlockedMaps.has(mapId)) return 0;
  const pwr = sbPowerStats(sb);
  const globalMult = sbGlobalMult(sb) * pwr.efficiency;
  let total = 0;

  for (const d of Object.values(DROPPERS)) {
    if ((d.mapId || 'terra') !== mapId || !sb.unlockedPads.has(d.id) || !sbIsLineUnlocked(sb, d.lineId)) continue;
    const lv = sb.dropperLevels[d.id] || 1;
    const avgBase = d.resources.reduce((acc, r) => acc + (RESOURCES[r]?.baseValue || 10), 0) / d.resources.length;
    const itemsPerSec = (sb.baseDropSpeed * (1 + (lv - 1) * 0.22)) / d.interval;
    total += itemsPerSec * avgBase * sbLineMult(sb, d.lineId) * globalMult;
  }

  for (const cfg of Object.values(DRONE_CONFIGS)) {
    if (cfg.role === 'support' || (cfg.mapId || 'terra') !== mapId || !sb.unlockedPads.has(cfg.id)) continue;
    const bestLine = sbBestLineForMap(sb, mapId);
    const bestMult = sbLineMult(sb, bestLine.id);
    const effectiveZone = Math.min(cfg.maxZone, sbHighestZone(sb, mapId));
    const zoneAvgVal =
      mapId === 'aether'
        ? [95000, 95000, 260000, 620000][effectiveZone] || 95000
        : mapId === 'cryo'
          ? [14000, 14000, 35000, 85000][effectiveZone] || 14000
          : mapId === 'volcano'
            ? [700, 700, 2600, 9000][effectiveZone] || 700
            : [16, 16, 125, 1000, 9000][effectiveZone] || 16;
    total += 0.24 * sb.baseDroneBoost * zoneAvgVal * bestMult * globalMult;
  }

  // Tiny baseline robot trickle ONLY on current map if player hasn't built droppers/drones yet (so Lv.1 AFK is never $0!)
  if (total <= 0 && mapId === sb.currentMapId) {
    const hiZone = sbHighestZone(sb, mapId);
    const fallback =
      mapId === 'aether'
        ? 45000
        : mapId === 'cryo'
          ? 6500
          : mapId === 'volcano'
            ? 320
            : [12, 12, 65, 360, 2200][hiZone] || 12;
    total = fallback * globalMult * 0.35;
  }

  return total;
}

function getActivePlanetWeight(sb, mapId, caps) {
  if (!sb.unlockedMaps.has(mapId)) return 0;
  if (mapId === sb.currentMapId) return 1.0;
  if (caps.multiLv <= 0) return 0;
  const tier = MAP_INDEX[mapId] || 1;
  if (tier > caps.maxSimultaneousMaps) return 0;
  return caps.secondaryPlanetRate;
}

function sbCanPayMaterials(sb, mats) {
  if (!mats) return true;
  for (const [id, qty] of Object.entries(mats)) {
    if ((sb.materials[id] || 0) < qty) return false;
  }
  return true;
}

function sbSpendMaterials(sb, mats) {
  if (!mats) return;
  for (const [id, qty] of Object.entries(mats)) {
    sb.materials[id] = Math.max(0, (sb.materials[id] || 0) - qty);
  }
}

function getPadPowerDelta(pad) {
  if (SUPPORT_STRUCTURES[pad.id]) {
    const st = SUPPORT_STRUCTURES[pad.id];
    return (st.powerDraw || 0) - (st.powerGen || 0);
  }
  if (MACHINES[pad.id]) return MACHINES[pad.id].powerDraw || 0;
  if (DROPPERS[pad.id]) return DROPPERS[pad.id].powerDraw || 0;
  if (DRONE_CONFIGS[pad.id]) return DRONE_CONFIGS[pad.id].powerDraw || 0;
  return 0;
}

function pickNextAutoBlueprint(sb, caps, availableBudget) {
  const allowedCats =
    caps.bpLv === 1
      ? new Set(['structure', 'line', 'machine', 'dropper'])
      : caps.bpLv === 2
        ? new Set(['structure', 'line', 'machine', 'dropper', 'drone', 'gate'])
        : new Set(['structure', 'line', 'machine', 'dropper', 'drone', 'gate', 'speed']);

  const pwr = sbPowerStats(sb);
  const candidates = [];

  for (const pad of BUY_PADS) {
    const mapId = pad.mapId || 'terra';
    if (!sb.unlockedMaps.has(mapId)) continue;
    if (getActivePlanetWeight(sb, mapId, caps) <= 0) continue;
    if (sb.unlockedPads.has(pad.id)) continue;
    if (pad.category === 'agi' || pad.requiresRecipe) continue; // Keep AGI Core manual milestone!
    if (!allowedCats.has(pad.category)) continue;
    if (!pad.requires.every((r) => sb.unlockedPads.has(r))) continue;
    if (pad.cost > availableBudget) continue;
    if (!sbCanPayMaterials(sb, pad.materials)) continue;

    const delta = getPadPowerDelta(pad);
    const isPowerGen = SUPPORT_STRUCTURES[pad.id]?.powerGen > 0;
    // Avoid causing a brownout unless we're building a Power Generator!
    if (!isPowerGen && delta > 0 && pwr.used + delta > pwr.capacity) continue;

    // Process Priority: 0=Power Gen when low headroom, 1=Line/Dropper, 2=Machine, 3=Drone, 4=Gate/Structure
    const lowHeadroom = pwr.capacity - pwr.used <= 20 || pwr.brownout;
    let prio = 4;
    if (isPowerGen && lowHeadroom) prio = 0;
    else if (pad.category === 'line' || pad.category === 'dropper') prio = 1;
    else if (pad.category === 'machine') prio = 2;
    else if (pad.category === 'drone') prio = 3;
    else if (pad.category === 'gate') prio = 3.5;

    candidates.push({ pad, prio });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.prio - b.prio || a.pad.cost - b.pad.cost);
  return candidates[0].pad;
}

function pickNextAutoMachineUpgrade(sb, caps, availableBudget) {
  const candidates = [];
  for (const m of Object.values(MACHINES)) {
    const mapId = m.mapId || 'terra';
    if (getActivePlanetWeight(sb, mapId, caps) <= 0) continue;
    if (!sb.unlockedPads.has(m.id)) continue;
    const lv = sb.machineLevels[m.id] || 1;
    if (lv >= m.maxLevel) continue;
    const cost = getMachineLevelCost(m, lv);
    if (cost <= availableBudget) {
      candidates.push({ kind: 'machine', id: m.id, name: m.name, mapId, lv, cost });
    }
  }
  if (caps.macLv >= 2) {
    for (const d of Object.values(DROPPERS)) {
      const mapId = d.mapId || 'terra';
      if (getActivePlanetWeight(sb, mapId, caps) <= 0) continue;
      if (!sb.unlockedPads.has(d.id)) continue;
      const lv = sb.dropperLevels[d.id] || 1;
      if (lv >= d.maxLevel) continue;
      const cost = getDropperLevelCost(d, lv);
      if (cost <= availableBudget) {
        candidates.push({ kind: 'dropper', id: d.id, name: d.label, mapId, lv, cost });
      }
    }
  }
  if (candidates.length === 0) return null;
  // Cheapest upgrade first across unlocked active maps
  candidates.sort((a, b) => a.cost - b.cost);
  return candidates[0];
}

function pickNextAutoMapUnlock(sb, caps, availableBudget) {
  if (!caps.autoMapEnabled) return null;
  const maxTier = caps.multiLv >= 3 ? 4 : caps.multiLv >= 2 ? 3 : 1;
  for (const rec of KEY_RECIPES) {
    if (!rec.unlocksMap) continue;
    if (sb.unlockedMaps.has(rec.unlocksMap) || sb.craftedRecipes.has(rec.id)) continue;
    const targetTier = MAP_INDEX[rec.unlocksMap] || 1;
    if (targetTier > maxTier) continue;
    if ((rec.credits || 0) > availableBudget) continue;
    if (!sbCanPayMaterials(sb, rec.materials)) continue;
    return rec;
  }
  return null;
}

/**
 * Generates a live AFK forecast for the `[U] -> AFK / Offline` panel without mutating state.
 */
export function getAfkForecast(engine) {
  const caps = getAfkCapabilities(engine.afkLevels, engine.afkSettings);
  const sb = createSandbox(engine);
  const perMap = [];
  let totalPerSec = 0;

  for (const mapId of MAP_ORDER) {
    const unlocked = sb.unlockedMaps.has(mapId);
    const weight = getActivePlanetWeight(sb, mapId, caps);
    const baseSec = unlocked ? sbMapPassivePerSec(sb, mapId) : 0;
    const afkSec = baseSec * caps.efficiency * weight;
    totalPerSec += afkSec;
    perMap.push({
      mapId,
      name: MAPS[mapId].name,
      icon: MAPS[mapId].icon,
      unlocked,
      weight,
      afkPerHour: Math.floor(afkSec * 3600),
    });
  }

  // Preview next queued automation items (assuming affordable)
  const nextBp = caps.autoBlueprintEnabled ? pickNextAutoBlueprint(sb, caps, Infinity) : null;
  const nextMac = caps.autoMachineEnabled ? pickNextAutoMachineUpgrade(sb, caps, Infinity) : null;
  const nextMap = caps.autoMapEnabled ? pickNextAutoMapUnlock(sb, caps, Infinity) : null;

  return {
    caps,
    totalPerHour: Math.floor(totalPerSec * 3600),
    perMap,
    nextBp,
    nextMac,
    nextMap,
  };
}

/**
 * Runs a chronological multi-slice offline AFK simulation.
 * Returns null if away < 45s; returns `{ locked: true, ... }` if away >= 120s without `afk_core`;
 * otherwise returns a complete detailed report ready for display & claim.
 */
export function simulateOfflineSession(engine, rawElapsedSec) {
  const caps = getAfkCapabilities(engine.afkLevels, engine.afkSettings);

  if (!caps.unlocked) {
    if (rawElapsedSec >= 120) {
      return {
        locked: true,
        rawDurationSec: rawElapsedSec,
        durationSec: 0,
        maxDurationSec: 0,
        efficiency: 0,
        grossEarned: 0,
        spentOnAuto: 0,
        earned: 0,
        xpEarned: 0,
        materialsGained: {},
        perMap: [],
        logs: [],
        mutations: null,
      };
    }
    return null;
  }

  if (rawElapsedSec < 45) return null;

  const durationSec = Math.min(caps.maxSeconds, rawElapsedSec);
  const slices = Math.max(1, Math.min(16, Math.ceil(durationSec / 600))); // 1 slice per ~10 min, max 16 slices
  const sliceSec = durationSec / slices;

  const sb = createSandbox(engine);
  const startPads = new Set(sb.unlockedPads);
  const startMaps = new Set(sb.unlockedMaps);
  const startRecipes = new Set(sb.craftedRecipes);
  const startMaterials = { ...sb.materials };
  const startMachineLevels = { ...sb.machineLevels };
  const startDropperLevels = { ...sb.dropperLevels };

  let grossEarned = 0;
  let spentOnAuto = 0;
  let autoPool = 0; // Only a capped fraction of AFK earnings can be auto-spent!
  let machineSteps = 0;
  let blueprintSteps = 0;

  const perMapTotals = {};
  for (const mapId of MAP_ORDER) {
    perMapTotals[mapId] = {
      mapId,
      name: MAPS[mapId].name,
      icon: MAPS[mapId].icon,
      active: false,
      weight: 0,
      earned: 0,
      materials: {},
    };
  }

  const materialsGained = {};
  const logs = [];
  const matFrac = {}; // fractional accumulator for smooth low-rate offline material gathering

  for (let s = 0; s < slices; s++) {
    const simTimeSec = (s + 1) * sliceSec;

    // 1. Produce Credits & reduced Offline Materials on each active planet
    let sliceGross = 0;
    for (const mapId of MAP_ORDER) {
      const weight = getActivePlanetWeight(sb, mapId, caps);
      if (weight <= 0) continue;

      const rate = sbMapPassivePerSec(sb, mapId) * caps.efficiency * weight;
      const sliceCash = rate * sliceSec;
      sliceGross += sliceCash;

      perMapTotals[mapId].active = true;
      perMapTotals[mapId].weight = weight;
      perMapTotals[mapId].earned += sliceCash;

      // Offline material gathering (strictly lower than active play: ~1.8–4 mats/hour per unlocked tier)
      const tier = MAP_INDEX[mapId] || 1;
      if (caps.maxMatMapTier >= tier) {
        const hiZone = sbHighestZone(sb, mapId);
        const pool =
          mapId === 'terra'
            ? MAP_PRIMARY_MAT.terra.slice(0, Math.min(3, hiZone))
            : MAP_PRIMARY_MAT[mapId];
        const relicMatMult =
          mapId === 'aether' && sb.hasRelicBonus.aether
            ? 1.25
            : (mapId === 'volcano' && sb.hasRelicBonus.volcano) || (mapId === 'cryo' && sb.hasRelicBonus.cryo)
              ? 1.2
              : 1.0;
        const ratePerHour = 2.6 * caps.efficiency * weight * Math.min(2.2, sb.matDropMult) * relicMatMult;
        const gainedFloat = (ratePerHour / 3600) * sliceSec;

        for (const matId of pool) {
          const share = gainedFloat / pool.length;
          matFrac[matId] = (matFrac[matId] || 0) + share;
          const whole = Math.floor(matFrac[matId]);
          if (whole >= 1) {
            matFrac[matId] -= whole;
            sb.materials[matId] = (sb.materials[matId] || 0) + whole;
            materialsGained[matId] = (materialsGained[matId] || 0) + whole;
            perMapTotals[mapId].materials[matId] = (perMapTotals[mapId].materials[matId] || 0) + whole;
          }
        }
      }
    }

    grossEarned += sliceGross;
    sb.credits += sliceGross;
    autoPool += sliceGross * Math.max(caps.autoMachineBudget, caps.autoBlueprintEnabled ? 0.5 : 0);

    // 2. Process-ordered Automation inside this time slice!
    // 2a. Auto-Unlock Next Planet (if enabled & affordable within autoPool + existing bank)
    if (caps.autoMapEnabled) {
      const mapRec = pickNextAutoMapUnlock(sb, caps, Math.min(sb.credits, autoPool));
      if (mapRec) {
        const cost = mapRec.credits || 0;
        sb.credits -= cost;
        autoPool = Math.max(0, autoPool - cost);
        spentOnAuto += cost;
        sbSpendMaterials(sb, mapRec.materials);
        sb.craftedRecipes.add(mapRec.id);
        sb.unlockedMaps.add(mapRec.unlocksMap);
        logs.push({
          time: fmtOffset(simTimeSec),
          kind: 'map',
          icon: MAPS[mapRec.unlocksMap].icon,
          text: `Tự chế tạo & mở khóa ${MAPS[mapRec.unlocksMap].viName} (-${formatMoney(cost)})`,
        });
      }
    }

    // 2b. Auto-Build Blueprints in process order (Power Safety -> Lines/Droppers -> Machines -> Drones -> Gates)
    if (caps.autoBlueprintEnabled && blueprintSteps < caps.autoBlueprintCap) {
      const pad = pickNextAutoBlueprint(sb, caps, Math.min(sb.credits, autoPool));
      if (pad) {
        sb.credits -= pad.cost;
        autoPool = Math.max(0, autoPool - pad.cost);
        spentOnAuto += pad.cost;
        sbSpendMaterials(sb, pad.materials);
        sb.unlockedPads.add(pad.id);
        blueprintSteps++;
        logs.push({
          time: fmtOffset(simTimeSec),
          kind: 'blueprint',
          icon: pad.category === 'gate' ? 'map' : pad.category === 'drone' ? 'drone' : 'factory',
          text: `Tự xây [${MAPS[pad.mapId || 'terra'].name}] ${pad.title} (-${formatMoney(pad.cost)})`,
        });
      }
    }

    // 2c. Auto-Upgrade Machines & Droppers (within budget cap!)
    if (caps.autoMachineEnabled && machineSteps < caps.autoMachineCap) {
      const upg = pickNextAutoMachineUpgrade(sb, caps, Math.min(sb.credits, autoPool));
      if (upg) {
        sb.credits -= upg.cost;
        autoPool = Math.max(0, autoPool - upg.cost);
        spentOnAuto += upg.cost;
        if (upg.kind === 'machine') sb.machineLevels[upg.id] = upg.lv + 1;
        else sb.dropperLevels[upg.id] = upg.lv + 1;
        machineSteps++;
        logs.push({
          time: fmtOffset(simTimeSec),
          kind: 'upgrade',
          icon: upg.kind === 'dropper' ? 'dropper' : 'wrench',
          text: `Tự nâng [${MAPS[upg.mapId].name}] ${upg.name} Lv.${upg.lv} -> Lv.${upg.lv + 1} (-${formatMoney(upg.cost)})`,
        });
      }
    }
  }

  const netCashDelta = Math.max(0, Math.floor(grossEarned - spentOnAuto));
  if (grossEarned < 5 && logs.length === 0) return null;

  // Low Engineer XP trickle during AFK (~15% of active play: 10–25 XP/hour scaled by coreLv)
  const xpEarned = Math.max(1, Math.floor((durationSec / 3600) * (10 + caps.coreLv * 4)));

  // Collect exact mutations to apply cleanly when player clicks Claim
  const newPads = Array.from(sb.unlockedPads).filter((id) => !startPads.has(id));
  const newMaps = Array.from(sb.unlockedMaps).filter((id) => !startMaps.has(id));
  const newRecipes = Array.from(sb.craftedRecipes).filter((id) => !startRecipes.has(id));
  const machineDeltas = {};
  for (const [id, lv] of Object.entries(sb.machineLevels)) {
    if (lv > (startMachineLevels[id] || 1)) machineDeltas[id] = lv;
  }
  const dropperDeltas = {};
  for (const [id, lv] of Object.entries(sb.dropperLevels)) {
    if (lv > (startDropperLevels[id] || 1)) dropperDeltas[id] = lv;
  }

  // Exact net material deltas (gained minus auto-spent) so concurrent live drops are never overwritten
  const materialDeltas = {};
  for (const matId of Object.keys(MATERIALS)) {
    const delta = (sb.materials[matId] || 0) - (startMaterials[matId] || 0);
    if (delta !== 0) materialDeltas[matId] = delta;
  }

  return {
    locked: false,
    rawDurationSec: rawElapsedSec,
    durationSec,
    maxDurationSec: caps.maxSeconds,
    cappedByLimit: rawElapsedSec > caps.maxSeconds + 30,
    efficiency: caps.efficiency,
    grossEarned: Math.floor(grossEarned),
    spentOnAuto: Math.floor(spentOnAuto),
    earned: netCashDelta,
    xpEarned,
    materialsGained,
    perMap: MAP_ORDER.map((id) => ({
      ...perMapTotals[id],
      earned: Math.floor(perMapTotals[id].earned),
    })),
    logs,
    mutations: {
      newPads,
      newMaps,
      newRecipes,
      machineDeltas,
      dropperDeltas,
      materialDeltas,
    },
  };
}

/**
 * Commits a simulated offline AFK report cleanly onto live GameEngine state.
 */
export function applyOfflineReport(engine, report) {
  if (!report || report.locked) return false;

  if (report.earned > 0) {
    engine.addCredits(report.earned, false);
  }
  if (report.spentOnAuto > 0) {
    engine.lifetimeCredits += report.spentOnAuto;
  }

  const mut = report.mutations;
  if (mut) {
    for (const id of mut.newMaps || []) engine.unlockedMaps.add(id);
    for (const id of mut.newRecipes || []) engine.craftedRecipes.add(id);
    for (const id of mut.newPads || []) {
      engine.unlockedPads.add(id);
      delete engine.padProgress[id];
    }
    for (const [id, lv] of Object.entries(mut.machineDeltas || {})) {
      engine.machineLevels[id] = Math.max(engine.machineLevels[id] || 1, lv);
    }
    for (const [id, lv] of Object.entries(mut.dropperDeltas || {})) {
      engine.dropperLevels[id] = Math.max(engine.dropperLevels[id] || 1, lv);
    }
    if (mut.materialDeltas) {
      for (const [matId, delta] of Object.entries(mut.materialDeltas)) {
        if (MATERIALS[matId]) {
          engine.materials[matId] = Math.max(0, Math.floor((engine.materials[matId] || 0) + delta));
        }
      }
    }
  }

  if (report.xpEarned > 0) {
    engine.addXp(report.xpEarned);
  }
  return true;
}

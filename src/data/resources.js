import { MAPS } from './maps.js';

export const WORLD = {
  minX: MAPS.terra.bounds.minX,
  maxX: MAPS.terra.bounds.maxX,
  minY: MAPS.terra.bounds.minY,
  maxY: MAPS.terra.bounds.maxY,
  core: MAPS.terra.core,
  upgradeTerminal: MAPS.terra.upgradeTerminal,
  workshopTerminal: MAPS.terra.workshopTerminal,
  agiCore: MAPS.terra.agiCore,
  spawn: MAPS.terra.spawn,
};

export const RESOURCES = {
  // ---- MAP 1: TERRA OUTPOST ----
  scrap: { id: 'scrap', mapId: 'terra', name: 'Scrap Metal', zone: 1, baseValue: 9, hp: 48, respawn: 5.2, color: '#94a3b8', accent: '#f59e0b', radius: 22, drops: 1, matDrop: { id: 'alloy', chance: 0.35 } },
  silicon: { id: 'silicon', mapId: 'terra', name: 'Raw Silicon', zone: 1, baseValue: 22, hp: 105, respawn: 6.5, color: '#38bdf8', accent: '#bae6fd', radius: 24, drops: 1, matDrop: { id: 'alloy', chance: 0.55 } },
  copper: { id: 'copper', mapId: 'terra', name: 'Copper Coil', zone: 2, baseValue: 75, hp: 320, respawn: 7.0, color: '#fb923c', accent: '#fed7aa', radius: 24, drops: 1, matDrop: { id: 'circuit', chance: 0.4 } },
  plasma: { id: 'plasma', mapId: 'terra', name: 'Plasma Cell', zone: 2, baseValue: 175, hp: 640, respawn: 8.2, color: '#06b6d4', accent: '#67e8f9', radius: 26, drops: 1, matDrop: { id: 'circuit', chance: 0.65 } },
  fiber: { id: 'fiber', mapId: 'terra', name: 'Optic Fiber', zone: 3, baseValue: 580, hp: 1900, respawn: 9.0, color: '#c084fc', accent: '#f5d0fe', radius: 25, drops: 1, matDrop: { id: 'quantumCore', chance: 0.45 } },
  quantum: { id: 'quantum', mapId: 'terra', name: 'Quantum Crystal', zone: 3, baseValue: 1450, hp: 4200, respawn: 10.5, color: '#a855f7', accent: '#f0abfc', radius: 29, drops: 1, matDrop: { id: 'quantumCore', chance: 0.75 } },
  mega_quantum: { id: 'mega_quantum', mapId: 'terra', name: 'Mega Quantum Spire', zone: 3, baseValue: 1900, hp: 9500, respawn: 17.0, color: '#e879f9', accent: '#ffffff', radius: 38, drops: 3, isMega: true, matDrop: { id: 'quantumCore', chance: 1.0 } },
  neural: { id: 'neural', mapId: 'terra', name: 'Neural Shard', zone: 4, baseValue: 5400, hp: 15000, respawn: 11.0, color: '#fbbf24', accent: '#fef08a', radius: 28, drops: 1, matDrop: { id: 'quantumCore', chance: 0.9 } },
  antimatter: { id: 'antimatter', mapId: 'terra', name: 'Singularity Ore', zone: 4, baseValue: 14500, hp: 34000, respawn: 16.0, color: '#f43f5e', accent: '#fecdd3', radius: 34, drops: 2, isMega: true, matDrop: { id: 'quantumCore', chance: 1.0 } },

  // ---- MAP 2: VOLCANIC FORGEWORLD ----
  basalt_ore: { id: 'basalt_ore', mapId: 'volcano', name: 'Bazan Nhiệt', zone: 1, baseValue: 420, hp: 1200, respawn: 7.5, color: '#78716c', accent: '#fb923c', radius: 25, drops: 1, matDrop: { id: 'magmaIngot', chance: 0.45 } },
  magma_ore: { id: 'magma_ore', mapId: 'volcano', name: 'Quặng Dung Nham', zone: 1, baseValue: 920, hp: 2400, respawn: 8.5, color: '#f97316', accent: '#fde047', radius: 27, drops: 1, matDrop: { id: 'magmaIngot', chance: 0.75 } },
  obsidian: { id: 'obsidian', mapId: 'volcano', name: 'Hắc Diện Thạch', zone: 2, baseValue: 2600, hp: 6500, respawn: 10.0, color: '#581c87', accent: '#f97316', radius: 28, drops: 1, matDrop: { id: 'magmaIngot', chance: 0.95 } },
  pyro_crystal: { id: 'pyro_crystal', mapId: 'volcano', name: 'Tinh Thể Hỏa Lõi', zone: 3, baseValue: 7800, hp: 16500, respawn: 12.0, color: '#ef4444', accent: '#fef08a', radius: 31, drops: 1, matDrop: { id: 'magmaIngot', chance: 1.0 } },
  solar_core: { id: 'solar_core', mapId: 'volcano', name: 'Thiên Thạch Mặt Trời', zone: 3, baseValue: 11500, hp: 28000, respawn: 16.0, color: '#fbbf24', accent: '#ffffff', radius: 36, drops: 2, isMega: true, matDrop: { id: 'magmaIngot', chance: 1.0 } },

  // ---- MAP 3: CRYO NEBULA STATION ----
  cryo_ore: { id: 'cryo_ore', mapId: 'cryo', name: 'Băng Tinh Thể', zone: 1, baseValue: 9500, hp: 19000, respawn: 9.0, color: '#38bdf8', accent: '#e0f2fe', radius: 26, drops: 1, matDrop: { id: 'cryoShard', chance: 0.55 } },
  frost_diamond: { id: 'frost_diamond', mapId: 'cryo', name: 'Kim Cương Băng', zone: 2, baseValue: 22000, hp: 38000, respawn: 11.0, color: '#67e8f9', accent: '#ffffff', radius: 29, drops: 1, matDrop: { id: 'cryoShard', chance: 0.85 } },
  nebula_prism: { id: 'nebula_prism', mapId: 'cryo', name: 'Lăng Kính Tinh Vân', zone: 2, baseValue: 48000, hp: 72000, respawn: 13.0, color: '#818cf8', accent: '#e0e7ff', radius: 32, drops: 1, matDrop: { id: 'cryoShard', chance: 1.0 } },
  void_matter: { id: 'void_matter', mapId: 'cryo', name: 'Vật Chất Hư Không', zone: 3, baseValue: 115000, hp: 145000, respawn: 16.5, color: '#c084fc', accent: '#fdf4ff', radius: 36, drops: 2, isMega: true, matDrop: { id: 'cryoShard', chance: 1.0 } },

  // ---- MAP 4: AETHER CITADEL ----
  aether_stone: { id: 'aether_stone', mapId: 'aether', name: 'Đá Cổ Aether', zone: 1, baseValue: 165000, hp: 190000, respawn: 10.5, color: '#d97706', accent: '#fde68a', radius: 27, drops: 1, matDrop: { id: 'aetherEssence', chance: 0.6 } },
  aether_crystal: { id: 'aether_crystal', mapId: 'aether', name: 'Tinh Thể Hoàng Kim', zone: 2, baseValue: 380000, hp: 360000, respawn: 12.5, color: '#fbbf24', accent: '#ffffff', radius: 31, drops: 1, matDrop: { id: 'aetherEssence', chance: 0.9 } },
  omega_shard: { id: 'omega_shard', mapId: 'aether', name: 'Mảnh Thánh Điện Omega', zone: 3, baseValue: 920000, hp: 750000, respawn: 17.5, color: '#fef08a', accent: '#38bdf8', radius: 37, drops: 2, isMega: true, matDrop: { id: 'aetherEssence', chance: 1.0 } },

  // ---- SPECIAL EVENT & BOSS DROPS ----
  satellite_core: { id: 'satellite_core', name: 'Orbital Satellite Core', zone: 0, baseValue: 85, hp: 260, respawn: 9999, color: '#facc15', accent: '#fffbeb', radius: 34, drops: 3, isEvent: true },
  glitch_core: { id: 'glitch_core', name: 'Corrupted Data Core', zone: 0, baseValue: 65, hp: 100, respawn: 9999, color: '#fb7185', accent: '#fef08a', radius: 20, drops: 1, isEvent: true },
  titan_core: { id: 'titan_core', name: 'Sector Boss Core', zone: 0, baseValue: 260, hp: 1400, respawn: 9999, color: '#f97316', accent: '#fef08a', radius: 44, drops: 4, isEvent: true, isBoss: true },
};

export const ZONES = MAPS.terra.zones;
export const INITIAL_NODES = MAPS.terra.initialNodes;

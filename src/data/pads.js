export const CONVEYOR_LINES = [
  { id: 1, mapId: 'terra', name: 'LINE A // SILICON ASSEMBLY', y: -155, startX: -335, endX: 335, width: 48, unlockedByDefault: true, unlockPadId: null, intake: { x: -335, y: -155, r: 44 }, sellGate: { x: 335, y: -155, r: 42 } },
  { id: 2, mapId: 'terra', name: 'LINE B // ROBOTICS HYPER-LINE', y: 215, startX: -335, endX: 335, width: 48, unlockedByDefault: false, unlockPadId: 'line_2', intake: { x: -335, y: 215, r: 44 }, sellGate: { x: 335, y: 215, r: 42 } },
  { id: 3, mapId: 'volcano', name: 'LINE C // THERMAL MAGMA FORGE', y: -85, startX: -1005, endX: -415, width: 48, unlockedByDefault: true, unlockPadId: null, intake: { x: -1005, y: -85, r: 44 }, sellGate: { x: -415, y: -85, r: 42 } },
  { id: 4, mapId: 'cryo', name: 'LINE D // CRYO VOID SYNTHESIS', y: -685, startX: -315, endX: 315, width: 48, unlockedByDefault: true, unlockPadId: null, intake: { x: -315, y: -685, r: 44 }, sellGate: { x: 315, y: -685, r: 42 } },
  { id: 5, mapId: 'aether', name: 'LINE E // AETHER HYPER-FORGE', y: -95, startX: -315, endX: 315, width: 48, unlockedByDefault: true, unlockPadId: null, intake: { x: -315, y: -95, r: 44 }, sellGate: { x: 315, y: -95, r: 42 } },
];

export const MACHINES = {
  // MAP 1: LINE A
  smelter_1: { id: 'smelter_1', mapId: 'terra', lineId: 1, x: -215, y: -155, name: 'Smelter', icon: 'fire', mult: 1.45, multPerLevel: 0.14, powerDraw: 4, maxLevel: 6, baseUpgradeCost: 420, upgradeScale: 3.0, targetTier: 1, color: '#f97316', accent: '#fed7aa', style: 'furnace' },
  etcher_1: { id: 'etcher_1', mapId: 'terra', lineId: 1, x: -95, y: -155, name: 'Chip Etcher', icon: 'circuit', mult: 1.65, multPerLevel: 0.18, powerDraw: 8, maxLevel: 6, baseUpgradeCost: 18000, upgradeScale: 3.0, targetTier: 2, color: '#06b6d4', accent: '#a5f3fc', style: 'laser' },
  duplicator_1: { id: 'duplicator_1', mapId: 'terra', lineId: 1, x: 25, y: -155, name: 'Holo-Duplicator A', icon: 'clone', mult: 1.06, multPerLevel: 0.04, cloneChance: 0.14, clonePerLevel: 0.04, powerDraw: 14, maxLevel: 5, baseUpgradeCost: 130000, upgradeScale: 3.2, targetTier: 2, color: '#10b981', accent: '#a7f3d0', style: 'duplicator', isDuplicator: true },
  infuser_1: { id: 'infuser_1', mapId: 'terra', lineId: 1, x: 145, y: -155, name: 'Quantum Infuser', icon: 'quantumCore', mult: 1.95, multPerLevel: 0.22, powerDraw: 18, maxLevel: 6, baseUpgradeCost: 1100000, upgradeScale: 3.1, targetTier: 3, color: '#a855f7', accent: '#e9d5ff', style: 'quantum' },
  overclock_1: { id: 'overclock_1', mapId: 'terra', lineId: 1, x: 265, y: -155, name: 'Overclock Arch', icon: 'bolt', mult: 1.8, multPerLevel: 0.2, powerDraw: 22, maxLevel: 6, baseUpgradeCost: 18000000, upgradeScale: 3.1, targetTier: 4, color: '#fbbf24', accent: '#fef08a', style: 'arch' },

  // MAP 1: LINE B
  polisher_2: { id: 'polisher_2', mapId: 'terra', lineId: 2, x: -185, y: 215, name: 'Nano Polisher', icon: 'gem', mult: 1.75, multPerLevel: 0.2, powerDraw: 12, maxLevel: 6, baseUpgradeCost: 260000, upgradeScale: 3.0, targetTier: 1, color: '#38bdf8', accent: '#bae6fd', style: 'laser' },
  assembler_2: { id: 'assembler_2', mapId: 'terra', lineId: 2, x: -55, y: 215, name: 'Neural Assembler', icon: 'chip', mult: 2.1, multPerLevel: 0.25, powerDraw: 20, maxLevel: 6, baseUpgradeCost: 5800000, upgradeScale: 3.1, targetTier: 2, color: '#ec4899', accent: '#fbcfe8', style: 'quantum' },
  duplicator_2: { id: 'duplicator_2', mapId: 'terra', lineId: 2, x: 75, y: 215, name: 'Quantum Cloner B', icon: 'clone', mult: 1.1, multPerLevel: 0.05, cloneChance: 0.16, clonePerLevel: 0.04, powerDraw: 26, maxLevel: 5, baseUpgradeCost: 110000000, upgradeScale: 3.2, targetTier: 3, color: '#14b8a6', accent: '#99f6e4', style: 'duplicator', isDuplicator: true },
  singularity_2: { id: 'singularity_2', mapId: 'terra', lineId: 2, x: 205, y: 215, name: 'Singularity Forge', icon: 'hyper', mult: 2.6, multPerLevel: 0.32, powerDraw: 34, maxLevel: 6, baseUpgradeCost: 480000000, upgradeScale: 3.2, targetTier: 4, color: '#f43f5e', accent: '#fde047', style: 'arch' },

  // MAP 2: LINE C (West Core)
  magma_smelter_3: { id: 'magma_smelter_3', mapId: 'volcano', lineId: 3, x: -865, y: -85, name: 'Lò Nung Magma', icon: 'volcano', mult: 1.9, multPerLevel: 0.22, powerDraw: 14, maxLevel: 6, baseUpgradeCost: 220000, upgradeScale: 3.0, targetTier: 2, color: '#f97316', accent: '#fed7aa', style: 'furnace' },
  pyro_press_3: { id: 'pyro_press_3', mapId: 'volcano', lineId: 3, x: -710, y: -85, name: 'Máy Ép Hắc Diện', icon: 'fire', mult: 2.35, multPerLevel: 0.28, powerDraw: 22, maxLevel: 6, baseUpgradeCost: 3500000, upgradeScale: 3.1, targetTier: 3, color: '#ef4444', accent: '#fecaca', style: 'laser' },
  thermal_cloner_3: { id: 'thermal_cloner_3', mapId: 'volcano', lineId: 3, x: -555, y: -85, name: 'Cổng Nhân Bản Nhiệt', icon: 'clone', mult: 1.15, multPerLevel: 0.06, cloneChance: 0.18, clonePerLevel: 0.04, powerDraw: 26, maxLevel: 5, baseUpgradeCost: 24000000, upgradeScale: 3.2, targetTier: 4, color: '#fbbf24', accent: '#fef08a', style: 'duplicator', isDuplicator: true },

  // MAP 3: LINE D (North Core)
  cryo_condenser_4: { id: 'cryo_condenser_4', mapId: 'cryo', lineId: 4, x: -165, y: -685, name: 'Máy Ngưng Tụ Băng', icon: 'cryo', mult: 2.2, multPerLevel: 0.26, powerDraw: 28, maxLevel: 6, baseUpgradeCost: 22000000, upgradeScale: 3.1, targetTier: 2, color: '#38bdf8', accent: '#e0f2fe', style: 'laser' },
  void_synth_4: { id: 'void_synth_4', mapId: 'cryo', lineId: 4, x: 0, y: -685, name: 'Lò Tổng Hợp Hư Không', icon: 'quantumCore', mult: 2.8, multPerLevel: 0.35, powerDraw: 36, maxLevel: 6, baseUpgradeCost: 190000000, upgradeScale: 3.15, targetTier: 3, color: '#a855f7', accent: '#f3e8ff', style: 'quantum' },
  nebula_prism_4: { id: 'nebula_prism_4', mapId: 'cryo', lineId: 4, x: 165, y: -685, name: 'Cổng Siêu Dẫn Tinh Vân', icon: 'gem', mult: 3.1, multPerLevel: 0.4, cloneChance: 0.15, clonePerLevel: 0.04, powerDraw: 42, maxLevel: 5, baseUpgradeCost: 1200000000, upgradeScale: 3.2, targetTier: 4, color: '#67e8f9', accent: '#ffffff', style: 'duplicator', isDuplicator: true },

  // MAP 4: LINE E (Central Floating Island)
  aether_forge_5: { id: 'aether_forge_5', mapId: 'aether', lineId: 5, x: -165, y: -95, name: 'Lò Luyện Aether', icon: 'aether', mult: 2.6, multPerLevel: 0.3, powerDraw: 34, maxLevel: 6, baseUpgradeCost: 180000000, upgradeScale: 3.15, targetTier: 2, color: '#f59e0b', accent: '#fef08a', style: 'furnace' },
  prism_cloner_5: { id: 'prism_cloner_5', mapId: 'aether', lineId: 5, x: 0, y: -95, name: 'Lăng Kính Phân Thân', icon: 'clone', mult: 1.35, multPerLevel: 0.08, cloneChance: 0.22, clonePerLevel: 0.05, powerDraw: 42, maxLevel: 5, baseUpgradeCost: 850000000, upgradeScale: 3.2, targetTier: 3, color: '#fde047', accent: '#ffffff', style: 'duplicator', isDuplicator: true },
  omega_amp_5: { id: 'omega_amp_5', mapId: 'aether', lineId: 5, x: 165, y: -95, name: 'Cổng Khuếch Đại Omega', icon: 'hyper', mult: 3.5, multPerLevel: 0.45, powerDraw: 48, maxLevel: 6, baseUpgradeCost: 3500000000, upgradeScale: 3.25, targetTier: 4, color: '#fbbf24', accent: '#38bdf8', style: 'arch' },
};

export const DROPPERS = {
  dropper_1: { id: 'dropper_1', mapId: 'terra', lineId: 1, x: -405, y: -155, spawnX: -372, interval: 2.5, powerDraw: 5, resources: ['scrap', 'silicon'], rareResource: 'copper', color: '#f59e0b', label: 'Scrap Dropper', icon: 'dropper', maxLevel: 6, baseUpgradeCost: 2600, upgradeScale: 2.9 },
  dropper_2: { id: 'dropper_2', mapId: 'terra', lineId: 2, x: -405, y: 215, spawnX: -372, interval: 2.4, powerDraw: 10, resources: ['copper', 'plasma'], rareResource: 'fiber', color: '#06b6d4', label: 'Plasma Dropper', icon: 'dropper', maxLevel: 6, baseUpgradeCost: 420000, upgradeScale: 2.95 },
  dropper_3: { id: 'dropper_3', mapId: 'terra', lineId: 2, x: -335, y: 148, spawnX: -315, interval: 2.5, powerDraw: 18, resources: ['quantum', 'neural'], rareResource: 'antimatter', color: '#a855f7', label: 'Quantum Dropper', icon: 'dropper', maxLevel: 6, baseUpgradeCost: 900000000, upgradeScale: 3.05 },
  dropper_volcano: { id: 'dropper_volcano', mapId: 'volcano', lineId: 3, x: -1070, y: -85, spawnX: -1035, interval: 2.5, powerDraw: 14, resources: ['basalt_ore', 'magma_ore'], rareResource: 'obsidian', color: '#f97316', label: 'Magma Dropper', icon: 'volcano', maxLevel: 6, baseUpgradeCost: 2200000, upgradeScale: 3.0 },
  dropper_cryo: { id: 'dropper_cryo', mapId: 'cryo', lineId: 4, x: -385, y: -685, spawnX: -350, interval: 2.5, powerDraw: 24, resources: ['cryo_ore', 'frost_diamond'], rareResource: 'nebula_prism', color: '#67e8f9', label: 'Cryo Dropper', icon: 'cryo', maxLevel: 6, baseUpgradeCost: 160000000, upgradeScale: 3.1 },
  dropper_aether: { id: 'dropper_aether', mapId: 'aether', lineId: 5, x: -385, y: -95, spawnX: -350, interval: 2.5, powerDraw: 30, resources: ['aether_stone', 'aether_crystal'], rareResource: 'omega_shard', color: '#fbbf24', label: 'Aether Dropper', icon: 'aether', maxLevel: 6, baseUpgradeCost: 1200000000, upgradeScale: 3.15 },
};

export const SUPPORT_STRUCTURES = {
  reactor_solar: { id: 'reactor_solar', mapId: 'terra', name: 'Trạm Pin Mặt Trời', x: -255, y: -265, color: '#38bdf8', powerGen: 45, isReactor: true, desc: '+45 MW điện năng cho hệ thống nhà máy' },
  reactor_fusion: { id: 'reactor_fusion', mapId: 'terra', name: 'Lò Nhiệt Hạch Terra', x: 265, y: -265, color: '#a855f7', powerGen: 140, isReactor: true, desc: '+140 MW điện năng cao cấp' },
  reactor_geothermal: { id: 'reactor_geothermal', mapId: 'volcano', name: 'Lò Địa Nhiệt Magma', x: -875, y: -230, color: '#f97316', powerGen: 160, isReactor: true, desc: '+160 MW điện từ lõi dung nham!' },
  reactor_cryo: { id: 'reactor_cryo', mapId: 'cryo', name: 'Lò Phản Vật Chất Cryo', x: -175, y: -805, color: '#67e8f9', powerGen: 240, isReactor: true, desc: '+240 MW điện siêu dẫn & tỏa nhiệt chống lạnh!' },
  reactor_aether: { id: 'reactor_aether', mapId: 'aether', name: 'Tháp Năng Lượng Aether', x: -160, y: -210, color: '#fbbf24', powerGen: 320, isReactor: true, desc: '+320 MW điện cổ đại cho toàn vũ trụ!' },
  capacitor_1: { id: 'capacitor_1', mapId: 'terra', name: 'Overclock Capacitor', x: -125, y: -265, color: '#fbbf24', powerDraw: 6, desc: '+30% tốc độ sạc & +5s thời lượng Overclock' },
  market_tower: { id: 'market_tower', mapId: 'terra', name: 'Market Uplink Tower', x: 130, y: -265, color: '#4ade80', powerDraw: 8, desc: '+12% giá xuất xưởng & +25% thưởng Hợp đồng' },
  alloy_lab: { id: 'alloy_lab', mapId: 'terra', name: 'Research & Alloy Lab', x: 295, y: 35, color: '#c084fc', powerDraw: 14, desc: '+20% giá trị & +35% sản lượng Vật Liệu chế tạo!' },
  turret_1: { id: 'turret_1', mapId: 'terra', name: 'Defense Pylon A', x: 400, y: -265, range: 460, dps: 140, powerDraw: 8, color: '#38bdf8' },
  turret_2: { id: 'turret_2', mapId: 'terra', name: 'Defense Pylon B', x: 350, y: 290, range: 480, dps: 320, powerDraw: 14, color: '#f43f5e' },
  turret_volcano: { id: 'turret_volcano', mapId: 'volcano', name: 'Pyro Defense Pylon', x: -555, y: -230, range: 520, dps: 450, powerDraw: 14, color: '#f97316' },
  turret_cryo: { id: 'turret_cryo', mapId: 'cryo', name: 'Void Defense Pylon', x: 175, y: -805, range: 540, dps: 1100, powerDraw: 22, color: '#c084fc' },
  turret_aether: { id: 'turret_aether', mapId: 'aether', name: 'Aether Defense Pylon', x: 180, y: -210, range: 560, dps: 3200, powerDraw: 28, color: '#fbbf24' },
};

export const DRONE_CONFIGS = {
  drone_1: { id: 'drone_1', mapId: 'terra', name: 'Harvester Mk.I', homeX: -170, homeY: 30, maxZone: 1, speed: 185, minePower: 34, capacity: 4, powerDraw: 4, color: '#38bdf8', role: 'harvester' },
  drone_2: { id: 'drone_2', mapId: 'terra', name: 'Plasma Drone Mk.II', homeX: 170, homeY: 30, maxZone: 2, speed: 220, minePower: 135, capacity: 6, powerDraw: 7, color: '#22d3ee', role: 'harvester' },
  drone_3: { id: 'drone_3', mapId: 'terra', name: 'Quantum Drone Mk.III', homeX: -170, homeY: 105, maxZone: 3, speed: 265, minePower: 680, capacity: 8, powerDraw: 12, color: '#c084fc', role: 'harvester' },
  drone_4: { id: 'drone_4', mapId: 'terra', name: 'Orbital Carrier Mk.IV', homeX: 170, homeY: 105, maxZone: 4, speed: 315, minePower: 3800, capacity: 12, powerDraw: 18, color: '#fbbf24', role: 'harvester' },
  drone_5: { id: 'drone_5', mapId: 'terra', name: 'Overclock Support Drone', homeX: 295, homeY: 130, maxZone: 4, speed: 250, minePower: 0, capacity: 0, powerDraw: 10, color: '#4ade80', role: 'support' },
  drone_volcano: { id: 'drone_volcano', mapId: 'volcano', name: 'Magma Harvester Mk.V', homeX: -710, homeY: 95, maxZone: 3, speed: 270, minePower: 1400, capacity: 10, powerDraw: 14, color: '#f97316', role: 'harvester' },
  drone_cryo: { id: 'drone_cryo', mapId: 'cryo', name: 'Cryo Void Harvester Mk.VI', homeX: 0, homeY: -515, maxZone: 3, speed: 320, minePower: 7500, capacity: 14, powerDraw: 22, color: '#67e8f9', role: 'harvester' },
  drone_aether: { id: 'drone_aether', mapId: 'aether', name: 'Aether Sovereign Mk.VII', homeX: 0, homeY: 65, maxZone: 3, speed: 360, minePower: 36000, capacity: 18, powerDraw: 28, color: '#fde047', role: 'harvester' },
};

// 60 Progressive Buy Pads across all 4 Asymmetric Planetary Maps
export const BUY_PADS = [
  // ================= MAP 1: TERRA OUTPOST =================
  { id: 'smelter_1', mapId: 'terra', title: 'Smelter x1.45', sub: 'Line A (-4 MW)', category: 'machine', cost: 75, x: -215, y: -80, requires: [], accent: '#f97316' },
  { id: 'drone_1', mapId: 'terra', title: 'Harvester Drone #1', sub: 'Đào Zone 1 (-4 MW)', category: 'drone', cost: 260, x: -170, y: 30, requires: [], accent: '#38bdf8' },
  { id: 'reactor_solar', mapId: 'terra', title: 'Trạm Pin Mặt Trời', sub: '+45 MW Điện năng', category: 'structure', cost: 420, x: -255, y: -265, requires: ['smelter_1'], accent: '#38bdf8' },
  { id: 'belt_speed_1', mapId: 'terra', title: 'Turbo Rollers', sub: '+40% Tốc băng chuyền', category: 'belt', cost: 680, x: -390, y: -265, requires: ['smelter_1'], accent: '#38bdf8' },
  { id: 'dropper_1', mapId: 'terra', title: 'Scrap Dropper', sub: 'Thả liệu A (-5 MW)', category: 'dropper', cost: 1200, materials: { alloy: 6 }, x: -405, y: -80, requires: ['smelter_1'], accent: '#f59e0b' },
  { id: 'capacitor_1', mapId: 'terra', title: 'Overclock Capacitor', sub: '+30% Sạc & +5s OC', category: 'structure', cost: 2200, materials: { alloy: 10 }, x: -125, y: -265, requires: ['reactor_solar'], accent: '#fbbf24' },
  { id: 'gate_zone2', mapId: 'terra', title: 'Mở Zone 2', sub: 'Lưới Điện Plasma', category: 'gate', zoneId: 2, cost: 4500, materials: { alloy: 14 }, x: 415, y: 20, requires: ['smelter_1'], accent: '#06b6d4' },
  { id: 'etcher_1', mapId: 'terra', title: 'Chip Etcher x1.65', sub: 'Line A (-8 MW)', category: 'machine', cost: 8500, materials: { alloy: 18 }, x: -95, y: -80, requires: ['smelter_1', 'gate_zone2'], accent: '#06b6d4' },
  { id: 'drone_2', mapId: 'terra', title: 'Plasma Drone #2', sub: 'Đào Zone 1-2 (-7 MW)', category: 'drone', cost: 16000, materials: { circuit: 8 }, x: 170, y: 30, requires: ['drone_1', 'gate_zone2'], accent: '#22d3ee' },
  { id: 'market_tower', mapId: 'terra', title: 'Market Uplink', sub: '+12% $ & +25% HĐ', category: 'structure', cost: 26000, materials: { circuit: 10 }, x: 130, y: -265, requires: ['etcher_1'], accent: '#4ade80' },
  { id: 'line_2', mapId: 'terra', title: 'Mở Dây Chuyền B', sub: 'Băng chuyền Robotics', category: 'line', cost: 45000, materials: { alloy: 30, circuit: 12 }, x: -280, y: 215, requires: ['etcher_1', 'gate_zone2'], accent: '#38bdf8' },
  { id: 'duplicator_1', mapId: 'terra', title: 'Holo-Duplicator A', sub: '14% Clone (-14 MW)', category: 'machine', cost: 72000, materials: { circuit: 18 }, x: 25, y: -80, requires: ['etcher_1'], accent: '#10b981' },
  { id: 'turret_1', mapId: 'terra', title: 'Defense Pylon A', sub: 'Tự bắn Bot (-8 MW)', category: 'structure', cost: 88000, materials: { alloy: 25, circuit: 12 }, x: 400, y: -265, requires: ['gate_zone2'], accent: '#38bdf8' },
  { id: 'polisher_2', mapId: 'terra', title: 'Nano Polisher x1.75', sub: 'Line B (-12 MW)', category: 'machine', cost: 130000, materials: { circuit: 20 }, x: -185, y: 290, requires: ['line_2'], accent: '#38bdf8' },
  { id: 'dropper_2', mapId: 'terra', title: 'Plasma Dropper', sub: 'Thả Plasma (-10 MW)', category: 'dropper', cost: 195000, materials: { circuit: 24 }, x: -415, y: 290, requires: ['line_2'], accent: '#06b6d4' },
  { id: 'gate_zone3', mapId: 'terra', title: 'Mở Zone 3', sub: 'Mỏ Tinh Thể Lượng Tử', category: 'gate', zoneId: 3, cost: 340000, materials: { circuit: 30, magmaIngot: 10 }, x: -415, y: 15, requires: ['gate_zone2', 'etcher_1'], accent: '#a855f7' },
  { id: 'reactor_fusion', mapId: 'terra', title: 'Lò Nhiệt Hạch Terra', sub: '+140 MW Điện năng', category: 'structure', cost: 580000, materials: { circuit: 32, magmaIngot: 14 }, x: 265, y: -265, requires: ['reactor_solar', 'gate_zone3'], accent: '#a855f7' },
  { id: 'infuser_1', mapId: 'terra', title: 'Quantum Infuser x1.95', sub: 'Line A (-18 MW)', category: 'machine', cost: 650000, materials: { quantumCore: 14 }, x: 145, y: -80, requires: ['etcher_1', 'gate_zone3'], accent: '#a855f7' },
  { id: 'drone_3', mapId: 'terra', title: 'Quantum Drone #3', sub: 'Đào Zone 1-3 (-12 MW)', category: 'drone', cost: 1200000, materials: { quantumCore: 18 }, x: -170, y: 105, requires: ['drone_2', 'gate_zone3'], accent: '#c084fc' },
  { id: 'belt_speed_2', mapId: 'terra', title: 'Maglev Hyper-Track', sub: '+50% Tốc băng chuyền', category: 'belt', cost: 2100000, materials: { quantumCore: 20 }, x: -390, y: -265, requires: ['belt_speed_1', 'gate_zone3'], accent: '#38bdf8' },
  { id: 'assembler_2', mapId: 'terra', title: 'Neural Assembler x2.1', sub: 'Line B (-20 MW)', category: 'machine', cost: 3400000, materials: { quantumCore: 22, magmaIngot: 20 }, x: -55, y: 290, requires: ['polisher_2', 'gate_zone3'], accent: '#ec4899' },
  { id: 'drone_5', mapId: 'terra', title: 'Support Booster Drone', sub: '+25% máy (-10 MW)', category: 'drone', cost: 5800000, materials: { quantumCore: 25 }, x: 295, y: 130, requires: ['drone_3', 'infuser_1'], accent: '#4ade80' },
  { id: 'overclock_1', mapId: 'terra', title: 'Overclock Arch x1.8', sub: 'Line A (-22 MW)', category: 'machine', cost: 9500000, materials: { quantumCore: 28, magmaIngot: 24 }, x: 265, y: -80, requires: ['infuser_1'], accent: '#fbbf24' },
  { id: 'alloy_lab', mapId: 'terra', title: 'Research & Alloy Lab', sub: '+20% $ & +35% Vật Liệu', category: 'structure', cost: 16000000, materials: { quantumCore: 30, magmaIngot: 25 }, x: 295, y: 35, requires: ['assembler_2', 'market_tower'], accent: '#c084fc' },
  { id: 'gate_zone4', mapId: 'terra', title: 'Mở Zone 4', sub: 'Hố Vệ Tinh AI', category: 'gate', zoneId: 4, cost: 28000000, materials: { quantumCore: 36, magmaIngot: 32, bossCore: 1 }, x: 0, y: -305, requires: ['gate_zone3', 'infuser_1'], accent: '#f43f5e' },
  { id: 'duplicator_2', mapId: 'terra', title: 'Quantum Cloner B', sub: '16% Clone (-26 MW)', category: 'machine', cost: 58000000, materials: { quantumCore: 42, cryoShard: 15 }, x: 75, y: 290, requires: ['assembler_2', 'gate_zone4'], accent: '#14b8a6' },
  { id: 'turret_2', mapId: 'terra', title: 'Defense Pylon B', sub: 'Phòng thủ (-14 MW)', category: 'structure', cost: 82000000, materials: { magmaIngot: 35, cryoShard: 16 }, x: 350, y: 290, requires: ['turret_1', 'gate_zone4'], accent: '#f43f5e' },
  { id: 'drone_4', mapId: 'terra', title: 'Orbital Drone #4', sub: 'Đào Zone 3-4 (-18 MW)', category: 'drone', cost: 140000000, materials: { quantumCore: 48, cryoShard: 22 }, x: 170, y: 105, requires: ['drone_3', 'gate_zone4'], accent: '#fbbf24' },
  { id: 'singularity_2', mapId: 'terra', title: 'Singularity Forge x2.6', sub: 'Line B (-34 MW)', category: 'machine', cost: 260000000, materials: { quantumCore: 55, cryoShard: 28, bossCore: 1 }, x: 205, y: 290, requires: ['assembler_2', 'gate_zone4'], accent: '#f43f5e' },
  { id: 'dropper_3', mapId: 'terra', title: 'Quantum Dropper', sub: 'Thả Neural (-18 MW)', category: 'dropper', cost: 480000000, materials: { quantumCore: 60, cryoShard: 30 }, x: -335, y: 148, requires: ['singularity_2'], accent: '#a855f7' },
  { id: 'agi_stage_1', mapId: 'terra', title: 'AGI Core: Giai đoạn 1', sub: 'Khung làm mát (+25% $)', category: 'agi', stage: 1, cost: 950000000, materials: { alloy: 120, magmaIngot: 50 }, x: 0, y: 92, requires: ['gate_zone4', 'overclock_1'], accent: '#38bdf8' },
  { id: 'agi_stage_2', mapId: 'terra', title: 'AGI Core: Giai đoạn 2', sub: 'Ma trận Neural (+35% Tốc)', category: 'agi', stage: 2, cost: 2800000000, materials: { quantumCore: 85, cryoShard: 45, bossCore: 2 }, x: 0, y: 92, requires: ['agi_stage_1'], accent: '#c084fc' },
  { id: 'agi_stage_3', mapId: 'terra', title: 'AGI Core: KÍCH HOẠT', sub: 'Cần Ma Trận Singularity!', category: 'agi', stage: 3, cost: 8000000000, requiresRecipe: 'singularity_matrix', x: 0, y: 92, requires: ['agi_stage_2'], accent: '#fbbf24' },

  // ================= MAP 2: VOLCANIC FORGEWORLD (WEST CORE) =================
  { id: 'magma_smelter_3', mapId: 'volcano', title: 'Lò Nung Magma x1.9', sub: 'Line C (-14 MW)', category: 'machine', cost: 95000, materials: { magmaIngot: 8 }, x: -865, y: 5, requires: [], accent: '#f97316' },
  { id: 'reactor_geothermal', mapId: 'volcano', title: 'Lò Địa Nhiệt Magma', sub: '+160 MW Điện năng', category: 'structure', cost: 160000, materials: { alloy: 30, magmaIngot: 12 }, x: -875, y: -230, requires: [], accent: '#f97316' },
  { id: 'drone_volcano', mapId: 'volcano', title: 'Magma Harvester Mk.V', sub: 'Đào Map 2 (-14 MW)', category: 'drone', cost: 320000, materials: { magmaIngot: 18 }, x: -710, y: 95, requires: ['magma_smelter_3'], accent: '#f97316' },
  { id: 'gate_volcano_2', mapId: 'volcano', title: 'Mở Cầu Caldera (V2)', sub: 'Hắc Diện Đông Bắc', category: 'gate', zoneId: 2, cost: 650000, materials: { magmaIngot: 22 }, x: -380, y: -225, requires: ['magma_smelter_3'], accent: '#ef4444' },
  { id: 'dropper_volcano', mapId: 'volcano', title: 'Magma Dropper', sub: 'Thả liệu C (-14 MW)', category: 'dropper', cost: 1100000, materials: { magmaIngot: 26 }, x: -1045, y: 5, requires: ['magma_smelter_3'], accent: '#f97316' },
  { id: 'pyro_press_3', mapId: 'volcano', title: 'Máy Ép Hắc Diện x2.35', sub: 'Line C (-22 MW)', category: 'machine', cost: 2200000, materials: { magmaIngot: 32 }, x: -710, y: 5, requires: ['gate_volcano_2'], accent: '#ef4444' },
  { id: 'turret_volcano', mapId: 'volcano', title: 'Pyro Defense Pylon', sub: 'Phòng thủ Map 2 (-14 MW)', category: 'structure', cost: 2800000, materials: { magmaIngot: 30 }, x: -555, y: -230, requires: ['gate_volcano_2'], accent: '#f97316' },
  { id: 'gate_volcano_3', mapId: 'volcano', title: 'Mở Cầu Lõi (V3)', sub: 'Địa Nhiệt Đông Nam', category: 'gate', zoneId: 3, cost: 7500000, materials: { magmaIngot: 45, bossCore: 1 }, x: -380, y: 245, requires: ['pyro_press_3'], accent: '#fbbf24' },
  { id: 'thermal_cloner_3', mapId: 'volcano', title: 'Cổng Clone Nhiệt', sub: '18% Clone C (-26 MW)', category: 'machine', cost: 16000000, materials: { magmaIngot: 55 }, x: -555, y: 5, requires: ['gate_volcano_3'], accent: '#fbbf24' },

  // ================= MAP 3: CRYO NEBULA STATION (NORTH CORE) =================
  { id: 'cryo_condenser_4', mapId: 'cryo', title: 'Ngưng Tụ Băng x2.2', sub: 'Line D (-28 MW)', category: 'machine', cost: 12000000, materials: { cryoShard: 10 }, x: -165, y: -605, requires: [], accent: '#38bdf8' },
  { id: 'reactor_cryo', mapId: 'cryo', title: 'Lò Phản Vật Chất Cryo', sub: '+240 MW & Chống Lạnh', category: 'structure', cost: 20000000, materials: { magmaIngot: 30, cryoShard: 14 }, x: -175, y: -805, requires: [], accent: '#67e8f9' },
  { id: 'drone_cryo', mapId: 'cryo', title: 'Cryo Harvester Mk.VI', sub: 'Đào Map 3 (-22 MW)', category: 'drone', cost: 42000000, materials: { cryoShard: 22 }, x: 0, y: -515, requires: ['cryo_condenser_4'], accent: '#67e8f9' },
  { id: 'gate_cryo_2', mapId: 'cryo', title: 'Mở Hầm Băng Tây (C2)', sub: 'Lăng Kính Tinh Vân', category: 'gate', zoneId: 2, cost: 75000000, materials: { cryoShard: 28 }, x: -360, y: -395, requires: ['cryo_condenser_4'], accent: '#38bdf8' },
  { id: 'dropper_cryo', mapId: 'cryo', title: 'Cryo Dropper', sub: 'Thả liệu D (-24 MW)', category: 'dropper', cost: 120000000, materials: { cryoShard: 32 }, x: -365, y: -605, requires: ['cryo_condenser_4'], accent: '#67e8f9' },
  { id: 'void_synth_4', mapId: 'cryo', title: 'Lò Hư Không x2.8', sub: 'Line D (-36 MW)', category: 'machine', cost: 210000000, materials: { cryoShard: 38 }, x: 0, y: -605, requires: ['gate_cryo_2'], accent: '#a855f7' },
  { id: 'turret_cryo', mapId: 'cryo', title: 'Void Defense Pylon', sub: 'Phòng thủ Map 3 (-22 MW)', category: 'structure', cost: 260000000, materials: { cryoShard: 35 }, x: 175, y: -805, requires: ['gate_cryo_2'], accent: '#c084fc' },
  { id: 'gate_cryo_3', mapId: 'cryo', title: 'Mở Khe Hư Không (C3)', sub: 'Vật Chất Hư Không Đông', category: 'gate', zoneId: 3, cost: 520000000, materials: { cryoShard: 50, bossCore: 2 }, x: 360, y: -395, requires: ['void_synth_4'], accent: '#c084fc' },
  { id: 'nebula_prism_4', mapId: 'cryo', title: 'Siêu Dẫn Tinh Vân x3.1', sub: 'Line D Clone (-42 MW)', category: 'machine', cost: 1400000000, materials: { cryoShard: 65, bossCore: 2 }, x: 165, y: -605, requires: ['gate_cryo_3'], accent: '#67e8f9' },

  // ================= MAP 4: AETHER CITADEL (FLOATING ISLANDS) =================
  { id: 'aether_forge_5', mapId: 'aether', title: 'Lò Luyện Aether x2.6', sub: 'Line E (-34 MW)', category: 'machine', cost: 120000000, materials: { aetherEssence: 10 }, x: -165, y: -15, requires: [], accent: '#f59e0b' },
  { id: 'reactor_aether', mapId: 'aether', title: 'Tháp Điện Aether', sub: '+320 MW Điện cổ đại', category: 'structure', cost: 180000000, materials: { cryoShard: 30, aetherEssence: 14 }, x: -160, y: -210, requires: [], accent: '#fbbf24' },
  { id: 'drone_aether', mapId: 'aether', title: 'Aether Drone Mk.VII', sub: 'Đào Map 4 (-28 MW)', category: 'drone', cost: 340000000, materials: { aetherEssence: 22 }, x: 0, y: 65, requires: ['aether_forge_5'], accent: '#fde047' },
  { id: 'gate_aether_2', mapId: 'aether', title: 'Mở Cầu Đảo Tây (A2)', sub: 'Hành Lang Lăng Kính', category: 'gate', zoneId: 2, cost: 560000000, materials: { aetherEssence: 28 }, x: -375, y: 190, requires: ['aether_forge_5'], accent: '#f59e0b' },
  { id: 'dropper_aether', mapId: 'aether', title: 'Aether Dropper', sub: 'Thả liệu E (-30 MW)', category: 'dropper', cost: 820000000, materials: { aetherEssence: 34 }, x: -365, y: -15, requires: ['aether_forge_5'], accent: '#fbbf24' },
  { id: 'prism_cloner_5', mapId: 'aether', title: 'Lăng Kính Clone E', sub: '22% Clone (-42 MW)', category: 'machine', cost: 1350000000, materials: { aetherEssence: 40 }, x: 0, y: -15, requires: ['gate_aether_2'], accent: '#fde047' },
  { id: 'turret_aether', mapId: 'aether', title: 'Aether Defense Pylon', sub: 'Phòng thủ Map 4 (-28 MW)', category: 'structure', cost: 1600000000, materials: { aetherEssence: 38 }, x: 180, y: -210, requires: ['gate_aether_2'], accent: '#fbbf24' },
  { id: 'gate_aether_3', mapId: 'aether', title: 'Mở Cầu Thánh Điện A3', sub: 'Đảo Bắc Omega', category: 'gate', zoneId: 3, cost: 3200000000, materials: { aetherEssence: 52, bossCore: 2 }, x: 0, y: -225, requires: ['prism_cloner_5'], accent: '#fef08a' },
  { id: 'omega_amp_5', mapId: 'aether', title: 'Khuếch Đại Omega x3.5', sub: 'Line E (-48 MW)', category: 'machine', cost: 6200000000, materials: { aetherEssence: 68, bossCore: 3 }, x: 165, y: -15, requires: ['gate_aether_3'], accent: '#fbbf24' },
];

export function getMachineLevelCost(machine, level) {
  return Math.floor(machine.baseUpgradeCost * Math.pow(machine.upgradeScale, Math.max(0, level - 1)));
}

export function getDropperLevelCost(dropper, level) {
  return Math.floor(dropper.baseUpgradeCost * Math.pow(dropper.upgradeScale, Math.max(0, level - 1)));
}

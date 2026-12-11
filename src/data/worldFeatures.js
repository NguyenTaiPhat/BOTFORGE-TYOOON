// Per-Map Environment Features, Asymmetric Landmarks, Terrain Mechanics, Waypoints & 12 Secret Relics (Zero Emojis)

export const RELIC_BONUSES = {
  terra: {
    title: 'Di Tích Địa Cầu (3/3)',
    desc: '+20% tốc độ mọi Băng Chuyền & Boost Pad vĩnh viễn.',
    icon: 'terra',
  },
  volcano: {
    title: 'Trái Tim Núi Lửa (3/3)',
    desc: '+20% Phôi Dung Nham & chịu nhiệt Lỗ Thông Nhiệt lâu hơn +25%.',
    icon: 'volcano',
  },
  cryo: {
    title: 'Mảnh Băng Vĩnh Cửu (3/3)',
    desc: '+20% Mảnh Băng Tinh Vân & giảm 50% hiệu ứng làm chậm khí lạnh.',
    icon: 'cryo',
  },
  aether: {
    title: 'Thánh Ấn Aether (3/3)',
    desc: '+25% Tinh Chất Aether & +15% sát thương lên mọi Sector Boss.',
    icon: 'aether',
  },
};

export const WORLD_FEATURES = {
  terra: {
    decor: [
      { kind: 'container', x: -395, y: 470, color: '#ea580c' },
      { kind: 'container', x: 395, y: 475, color: '#0284c7' },
      { kind: 'scrap_pile', x: -510, y: 840, color: '#64748b' },
      { kind: 'scrap_pile', x: 515, y: 820, color: '#64748b' },
      { kind: 'lamp', x: -165, y: 380, color: '#fde047' },
      { kind: 'lamp', x: 165, y: 380, color: '#fde047' },
      { kind: 'lamp', x: 500, y: -180, color: '#38bdf8' },
      { kind: 'lamp', x: 500, y: 180, color: '#38bdf8' },
      { kind: 'lamp', x: -500, y: -180, color: '#c084fc' },
      { kind: 'lamp', x: -500, y: 180, color: '#c084fc' },
      { kind: 'container', x: 960, y: -390, color: '#0891b2' },
      { kind: 'scrap_pile', x: -1080, y: -390, color: '#7e22ce' },
      { kind: 'satellite_wreck', x: -490, y: -860, color: '#f43f5e' },
      { kind: 'satellite_wreck', x: 495, y: -855, color: '#f43f5e' },
    ],
    boostPads: [
      { id: 'boost_t_s', x: 0, y: 350, dx: 0, dy: 1, zone: 1, label: 'Z1' },
      { id: 'boost_t_e', x: 468, y: 0, dx: 1, dy: 0, zone: 2, label: 'Z2' },
      { id: 'boost_t_w', x: -468, y: 0, dx: -1, dy: 0, zone: 3, label: 'Z3' },
      { id: 'boost_t_n', x: 0, y: -350, dx: 0, dy: -1, zone: 4, label: 'Z4' },
    ],
    chainVeinZones: [3, 4],
    waypoints: [
      { id: 'wp_terra_core', label: 'Căn Cứ Terra', x: 0, y: 150, zone: 0 },
      { id: 'wp_terra_z1', label: 'Zone 1: Phế Liệu', x: 0, y: 570, zone: 1 },
      { id: 'wp_terra_z2', label: 'Zone 2: Plasma', x: 740, y: 0, zone: 2 },
      { id: 'wp_terra_z3', label: 'Zone 3: Lượng Tử', x: -740, y: 0, zone: 3 },
      { id: 'wp_terra_z4', label: 'Zone 4: Hố AI', x: 0, y: -600, zone: 4 },
    ],
    relics: [
      { id: 'relic_terra_1', name: 'Lõi Chip Cổ Terra', zone: 1, x: 505, y: 895 },
      { id: 'relic_terra_2', name: 'Pin Mặt Trời Nguyên Bản', zone: 2, x: 1115, y: -395 },
      { id: 'relic_terra_3', name: 'Đĩa Dữ Liệu Vệ Tinh', zone: 4, x: -555, y: -895 },
    ],
  },

  volcano: {
    decor: [
      { kind: 'basalt_spire', x: -165, y: -680, color: '#451a03' },
      { kind: 'basalt_spire', x: 210, y: -560, color: '#7c2d12' },
      { kind: 'basalt_spire', x: -155, y: 690, color: '#451a03' },
      { kind: 'basalt_spire', x: 205, y: 630, color: '#7c2d12' },
      { kind: 'volcano_vent', x: 520, y: -670, color: '#ea580c' },
      { kind: 'volcano_vent', x: 1090, y: -150, color: '#ea580c' },
      { kind: 'volcano_vent', x: 530, y: 670, color: '#f97316' },
      { kind: 'basalt_spire', x: 1120, y: 200, color: '#7c2d12' },
    ],
    lavaRivers: [
      { id: 'river_v_main', x: 310, y: -820, w: 86, h: 1640 },
      { id: 'river_v_split', x: 396, y: -38, w: 824, h: 76 },
    ],
    bridges: [
      { id: 'bridge_v2', x: 298, y: -445, w: 110, h: 110, requiresZone: 2, label: 'CẦU V2' },
      { id: 'bridge_v3', x: 298, y: 305, w: 110, h: 110, requiresZone: 3, label: 'CẦU V3' },
      { id: 'bridge_v23', x: 755, y: -50, w: 110, h: 100, requiresZone: 3, label: 'CẦU LÕI' },
    ],
    dashGaps: [
      { x: 353, y: -120, label: 'DASH [Shift]' },
      { x: 353, y: 140, label: 'DASH [Shift]' },
    ],
    thermalVents: [
      { id: 'vent_v1', x: 35, y: -230, radius: 92, zone: 1 },
      { id: 'vent_v2', x: 785, y: -410, radius: 96, zone: 2 },
      { id: 'vent_v3', x: 805, y: 410, radius: 96, zone: 3 },
    ],
    waypoints: [
      { id: 'wp_volc_core', label: 'Căn Cứ Tây', x: -710, y: 130, zone: 0 },
      { id: 'wp_volc_v1', label: 'V1: Đồng Bazan', x: 35, y: 20, zone: 1 },
      { id: 'wp_volc_v2', label: 'V2: Hắc Diện', x: 790, y: -410, zone: 2 },
      { id: 'wp_volc_v3', label: 'V3: Lõi Địa Nhiệt', x: 790, y: 410, zone: 3 },
    ],
    relics: [
      { id: 'relic_volcano_1', name: 'Mảnh Thạch Anh Lửa', zone: 1, x: 225, y: 715 },
      { id: 'relic_volcano_2', name: 'Ấn Ký Hắc Diện', zone: 2, x: 1135, y: -710 },
      { id: 'relic_volcano_3', name: 'Lõi Địa Nhiệt Cổ', zone: 3, x: 1135, y: 710 },
    ],
  },

  cryo: {
    decor: [
      { kind: 'ice_spire', x: -310, y: -220, color: '#38bdf8' },
      { kind: 'ice_spire', x: 310, y: -220, color: '#38bdf8' },
      { kind: 'ice_spire', x: -305, y: 760, color: '#67e8f9' },
      { kind: 'ice_spire', x: 305, y: 760, color: '#67e8f9' },
      { kind: 'frozen_sat', x: -1030, y: -155, color: '#67e8f9' },
      { kind: 'frozen_sat', x: 1030, y: -155, color: '#c084fc' },
      { kind: 'ice_spire', x: -640, y: 745, color: '#38bdf8' },
      { kind: 'ice_spire', x: 640, y: 745, color: '#c084fc' },
    ],
    iceSheets: [
      { id: 'ice_c1', x: -250, y: 120, w: 500, h: 480, zone: 1 },
      { id: 'ice_c2', x: -1020, y: 60, w: 520, h: 520, zone: 2 },
      { id: 'ice_c3', x: 500, y: 60, w: 520, h: 520, zone: 3 },
    ],
    ambientCrystals: [
      { x: -310, y: 180, zone: 1 },
      { x: 310, y: 540, zone: 1 },
      { x: -1050, y: 310, zone: 2 },
      { x: 1050, y: 310, zone: 3 },
    ],
    blizzardCycleSec: 55,
    blizzardDurationSec: 18,
    waypoints: [
      { id: 'wp_cryo_core', label: 'Trạm Bắc Cryo', x: 0, y: -470, zone: 0 },
      { id: 'wp_cryo_c1', label: 'C1: Vành Đai Băng', x: 0, y: 340, zone: 1 },
      { id: 'wp_cryo_c2', label: 'C2: Hầm Băng Tây', x: -760, y: 310, zone: 2 },
      { id: 'wp_cryo_c3', label: 'C3: Khe Hư Không Đông', x: 760, y: 310, zone: 3 },
    ],
    relics: [
      { id: 'relic_cryo_1', name: 'Khối Băng Tuyệt Đối', zone: 1, x: 0, y: 835 },
      { id: 'relic_cryo_2', name: 'Mảnh Kính Tinh Vân', zone: 2, x: -1095, y: 745 },
      { id: 'relic_cryo_3', name: 'Tinh Thể Hư Không', zone: 3, x: 1095, y: 745 },
    ],
  },

  aether: {
    isFloatingIslands: true,
    islands: [
      { id: 'isl_core', x: -440, y: -280, w: 880, h: 560, zone: 0 },
      { id: 'isl_a1', x: -500, y: 390, w: 1000, h: 540, zone: 1 },
      { id: 'isl_a2', x: -1160, y: -390, w: 580, h: 780, zone: 2 },
      { id: 'isl_a3', x: -540, y: -950, w: 1080, h: 540, zone: 3 },
    ],
    bridges: [
      { id: 'bridge_a1', x: -105, y: 274, w: 210, h: 124, requiresZone: 1, label: 'CẦU A1' },
      { id: 'bridge_a2', x: -588, y: -95, w: 156, h: 190, requiresZone: 2, label: 'CẦU A2' },
      { id: 'bridge_a3', x: -110, y: -418, w: 220, h: 146, requiresZone: 3, label: 'CẦU A3' },
    ],
    decor: [
      { kind: 'aether_pillar', x: -435, y: 450, color: '#fbbf24' },
      { kind: 'aether_pillar', x: 435, y: 450, color: '#fbbf24' },
      { kind: 'aether_pillar', x: -435, y: 870, color: '#f59e0b' },
      { kind: 'aether_pillar', x: -1095, y: -325, color: '#fbbf24' },
      { kind: 'aether_pillar', x: -645, y: -325, color: '#fbbf24' },
      { kind: 'aether_pillar', x: -470, y: -885, color: '#fef08a' },
      { kind: 'aether_pillar', x: 470, y: -470, color: '#fef08a' },
    ],
    portals: [
      {
        id: 'portal_blue',
        color: '#38bdf8',
        palette: 'cyber',
        requiresZone: 2,
        a: { x: -355, y: 215, label: 'CỔNG XANH -> A2' },
        b: { x: -870, y: 15, label: 'CỔNG XANH -> CĂN CỨ' },
      },
      {
        id: 'portal_gold',
        color: '#fde047',
        palette: 'gold',
        requiresZone: 3,
        a: { x: 355, y: -215, label: 'CỔNG VÀNG -> A3' },
        b: { x: 0, y: -635, label: 'CỔNG VÀNG -> CĂN CỨ' },
      },
    ],
    obelisks: [
      { id: 'obelisk_a1', x: 0, y: 660, zone: 1, label: 'TRỤ A1' },
      { id: 'obelisk_a2', x: -870, y: -225, zone: 2, label: 'TRỤ A2' },
      { id: 'obelisk_a3', x: 0, y: -765, zone: 3, label: 'TRỤ A3' },
    ],
    waypoints: [
      { id: 'wp_aeth_core', label: 'Đảo Trung Tâm', x: 0, y: 120, zone: 0 },
      { id: 'wp_aeth_a1', label: 'A1: Sân Đá Cổ', x: 0, y: 555, zone: 1 },
      { id: 'wp_aeth_a2', label: 'A2: Lăng Kính Tây', x: -870, y: 110, zone: 2 },
      { id: 'wp_aeth_a3', label: 'A3: Thánh Điện Omega', x: 0, y: -560, zone: 3 },
    ],
    relics: [
      { id: 'relic_aether_1', name: 'Thánh Ấn Sân Đá', zone: 1, x: 435, y: 865 },
      { id: 'relic_aether_2', name: 'Lăng Kính Hoàng Kim', zone: 2, x: -1095, y: 325 },
      { id: 'relic_aether_3', name: 'Vương Miện Omega', zone: 3, x: 475, y: -885 },
    ],
  },
};

export function getAllRelics() {
  const out = [];
  for (const [mapId, f] of Object.entries(WORLD_FEATURES)) {
    for (const r of f.relics || []) {
      out.push({ ...r, mapId });
    }
  }
  return out;
}

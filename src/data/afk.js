// Offline AFK Automation Upgrades & Balanced Scaling (Zero Emojis)
// Core Rule: Player earns ZERO offline income until unlocking `afk_core` Lv.1 ($2,500).
// Efficiency is strictly capped at 22%..45% of baseline passive income (far lower than active play!).

export const AFK_UPGRADES = [
  {
    id: 'afk_core',
    name: 'Bộ Điều Khiển AFK (Bắt Buộc)',
    icon: 'factory',
    maxLevel: 5,
    costs: [2500, 35000, 450000, 6500000, 95000000],
    requires: null,
    desc: 'Bắt buộc mở Lv.1 để nhà máy tự chạy khi tắt game. Hiệu suất AFK luôn thấp hơn chơi trực tiếp (22% -> 45%) và mở dần giới hạn thời gian + thu gom vật liệu.',
    formatLevel: (lv) => {
      if (lv <= 0) return 'Chưa kích hoạt (0% AFK)';
      const eff = Math.round(getAfkEfficiency(lv) * 100);
      const hrs = getAfkMaxHours(lv);
      const mat = lv >= 2 ? ` • Gom VL Map 1${lv >= 3 ? `-${Math.min(4, lv - 1)}` : ''}` : '';
      return `Hiệu suất ${eff}% • Tối đa ${hrs}h${mat}`;
    },
  },
  {
    id: 'afk_auto_machine',
    name: 'Quản Đốc Tự Nâng Cấp Máy',
    icon: 'wrench',
    maxLevel: 3,
    costs: [18000, 220000, 3200000],
    requires: { id: 'afk_core', level: 1 },
    desc: 'Trích một phần tiền kiếm được lúc AFK để tự động nâng cấp Máy chế biến & Auto-Dropper đang mở khóa theo thứ tự giá hợp lý (tối đa Lv.6).',
    formatLevel: (lv) => {
      if (lv <= 0) return 'Chưa mở (Không tự nâng máy)';
      const pct = Math.round(getAutoMachineBudget(lv) * 100);
      const cap = getAutoMachineStepCap(lv);
      return `Dùng tối đa ${pct}% tiền AFK • Tối đa ${cap} lần nâng/phiên`;
    },
  },
  {
    id: 'afk_auto_blueprint',
    name: 'Kiến Trúc Sư Tự Xây Theo Quy Trình',
    icon: 'map',
    maxLevel: 3,
    costs: [120000, 2400000, 38000000],
    requires: { id: 'afk_auto_machine', level: 1 },
    desc: 'Tự xây công trình mới theo đúng quy trình trên các Map đã mở (tự ưu tiên xây Lò Điện nếu sắp sụt áp, rồi tới Máy, Dropper, Drone & Cổng Khu).',
    formatLevel: (lv) => {
      if (lv <= 0) return 'Chưa mở (Không tự xây mới)';
      const cap = getAutoBlueprintStepCap(lv);
      const scope =
        lv === 1 ? 'Máy, Lò Điện, Dropper' : lv === 2 ? '+ Drone & Cổng Khu' : 'Toàn bộ quy trình (trừ AGI Core)';
      return `Tối đa ${cap} công trình/phiên • ${scope}`;
    },
  },
  {
    id: 'afk_multi_planet',
    name: 'Mạng Lưới AFK Liên Hành Tinh',
    icon: 'rocket',
    maxLevel: 3,
    costs: [150000, 4500000, 75000000],
    requires: { id: 'afk_core', level: 2 },
    desc: 'Mặc định AFK chỉ chạy Map hiện tại. Nâng cấp để vận hành đồng thời nhiều hành tinh (map phụ chạy 65%-85% hiệu suất AFK) và tự mở khóa Map tiếp theo khi đủ nguyên liệu.',
    formatLevel: (lv) => {
      if (lv <= 0) return 'Chỉ chạy Map hiện tại';
      if (lv === 1) return 'Chạy Map 1-2 (Map phụ 65%)';
      if (lv === 2) return 'Chạy Map 1-3 (Map phụ 75%) • Tự mở Map 2-3';
      return 'Chạy cả 4 Map (Map phụ 85%) • Tự mở Map 2-4';
    },
  },
];

export function getAfkUpgradeCost(upg, currentLevel) {
  if (!upg || currentLevel >= upg.maxLevel) return Infinity;
  return upg.costs[currentLevel] ?? Infinity;
}

// Strict AFK efficiency curve: ALWAYS significantly lower than active play (22%..45% of baseline passive!)
export function getAfkEfficiency(coreLevel) {
  const table = [0, 0.22, 0.28, 0.34, 0.4, 0.45];
  return table[Math.max(0, Math.min(5, coreLevel || 0))] || 0;
}

export function getAfkMaxHours(coreLevel) {
  const table = [0, 2, 4, 6, 8, 12];
  return table[Math.max(0, Math.min(5, coreLevel || 0))] || 0;
}

export function getAutoMachineBudget(lv) {
  const table = [0, 0.35, 0.45, 0.55];
  return table[Math.max(0, Math.min(3, lv || 0))] || 0;
}

export function getAutoMachineStepCap(lv) {
  const table = [0, 3, 8, 16];
  return table[Math.max(0, Math.min(3, lv || 0))] || 0;
}

export function getAutoBlueprintStepCap(lv) {
  const table = [0, 3, 6, 12];
  return table[Math.max(0, Math.min(3, lv || 0))] || 0;
}

export function getSecondaryPlanetRate(multiLevel) {
  const table = [0, 0.65, 0.75, 0.85];
  return table[Math.max(0, Math.min(3, multiLevel || 0))] || 0;
}

export function getAfkCapabilities(afkLevels = {}, afkSettings = {}) {
  const coreLv = afkLevels.afk_core || 0;
  const macLv = afkLevels.afk_auto_machine || 0;
  const bpLv = afkLevels.afk_auto_blueprint || 0;
  const multiLv = afkLevels.afk_multi_planet || 0;
  return {
    unlocked: coreLv >= 1,
    coreLv,
    macLv,
    bpLv,
    multiLv,
    efficiency: getAfkEfficiency(coreLv),
    maxHours: getAfkMaxHours(coreLv),
    maxSeconds: getAfkMaxHours(coreLv) * 3600,
    maxMatMapTier: coreLv >= 2 ? Math.min(4, coreLv - 1) : 0, // Lv2->Map1, Lv3->Map1-2, Lv4->Map1-3, Lv5->Map1-4
    autoMachineEnabled: coreLv >= 1 && macLv >= 1 && afkSettings.autoMachine !== false,
    autoMachineBudget: getAutoMachineBudget(macLv),
    autoMachineCap: getAutoMachineStepCap(macLv),
    autoBlueprintEnabled: coreLv >= 1 && bpLv >= 1 && afkSettings.autoBlueprint !== false,
    autoBlueprintCap: getAutoBlueprintStepCap(bpLv),
    autoMapEnabled: coreLv >= 2 && multiLv >= 2 && afkSettings.autoMap !== false,
    maxSimultaneousMaps: multiLv === 0 ? 1 : Math.min(4, multiLv + 1),
    secondaryPlanetRate: getSecondaryPlanetRate(multiLv),
  };
}

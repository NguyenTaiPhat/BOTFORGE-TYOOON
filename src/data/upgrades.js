export const PLAYER_UPGRADES = [
  { id: 'laser', tab: 'robot', name: 'Công suất Laser', icon: 'bolt', desc: 'Tăng sát thương khai thác mỏ, diệt Bot & Boss (+30%/cấp)', baseCost: 95, costScale: 1.76, maxLevel: 35, formatValue: (lv) => `${Math.round(30 * Math.pow(1.3, lv))} DMG/s` },
  { id: 'shield', tab: 'robot', name: 'Giáp Khiên Năng Lượng', icon: 'shield', desc: 'Tăng +35 Khiên tối đa & tốc độ hồi Khiên chống đạn địch / dung nham', baseCost: 110, costScale: 1.75, maxLevel: 20, formatValue: (lv) => `${100 + lv * 35} HP` },
  { id: 'speed', tab: 'robot', name: 'Động cơ Phản lực', icon: 'rocket', desc: 'Tăng tốc độ di chuyển & cự ly né đòn Dash (+9%/cấp)', baseCost: 120, costScale: 1.78, maxLevel: 18, formatValue: (lv) => `${Math.round(255 * (1 + lv * 0.09))} px/s` },
  { id: 'capacity', tab: 'robot', name: 'Khoang chứa Balo', icon: 'cargo', desc: 'Mang thêm +3 khối tài nguyên mỗi cấp', baseCost: 140, costScale: 1.72, maxLevel: 25, formatValue: (lv) => `${8 + lv * 3} khối` },
  { id: 'magnet', tab: 'robot', name: 'Trường Từ tính', icon: 'magnet', desc: 'Tăng tầm bắn Laser & phạm vi EMP Nova (+16px/cấp)', baseCost: 280, costScale: 1.92, maxLevel: 12, formatValue: (lv) => `${130 + lv * 16} px` },
  { id: 'crit', tab: 'robot', name: 'Laser Bạo Kích', icon: 'crit', desc: 'Tăng tỉ lệ chí mạng khi đào & đánh Boss (+4%/cấp, x2.2 DMG)', baseCost: 520, costScale: 2.1, maxLevel: 12, formatValue: (lv) => `${5 + lv * 4}% Crit` },
  { id: 'skillCore', tab: 'robot', name: 'Lõi Kỹ Năng [Shift/Q/E]', icon: 'emp', desc: 'Giảm hồi chiêu (-5%/cấp) & tăng sát thương EMP/Hyperbeam', baseCost: 800, costScale: 2.18, maxLevel: 10, formatValue: (lv) => `-${lv * 5}% CD / +${lv * 14}% DMG` },
  { id: 'autoBeam', tab: 'robot', name: 'Truyền Tải Không Dây', icon: 'antenna', desc: 'Tự dịch chuyển quặng từ Balo về Băng Chuyền trên hành tinh hiện tại!', baseCost: 6000, costScale: 2.65, maxLevel: 10, formatValue: (lv) => (lv === 0 ? 'Chưa mở' : `Mỗi ${Math.max(0.55, 3.8 - lv * 0.32).toFixed(2)}s`) },
  { id: 'droneBoost', tab: 'drones', name: 'AI Drone Overdrive', icon: 'drone', desc: 'Tăng +24% tốc độ bay & sức đào cho toàn bộ Drone ở cả 4 Map', baseCost: 950, costScale: 2.05, maxLevel: 18, formatValue: (lv) => `x${(1 + lv * 0.24).toFixed(2)}` },
  { id: 'droneCargo', tab: 'drones', name: 'Khoang Chứa Drone', icon: 'cargo', desc: 'Tăng +2 sức chứa cho mọi Harvester Drone mỗi cấp', baseCost: 1900, costScale: 2.18, maxLevel: 12, formatValue: (lv) => `+${lv * 2} khối` },
  { id: 'droneScanner', tab: 'drones', name: 'Cảm Biến Quặng Hoàng Kim', icon: 'star', desc: 'Drone đào được thêm +4%/cấp cơ hội tạo quặng Đột Biến x1.8 giá trị', baseCost: 7500, costScale: 2.4, maxLevel: 10, formatValue: (lv) => `${lv * 4}% Quặng Vàng` },
];

export const DRONE_MODES = [
  { id: 'balanced', name: 'Cân Bằng', icon: 'compass', desc: 'Tối ưu giữa giá trị quặng và quãng đường bay.' },
  { id: 'value', name: 'Săn Quặng VIP', icon: 'gem', desc: 'Ưu tiên mỏ giá trị cao nhất, Mỏ Vàng, Vệ Tinh & Boss.' },
  { id: 'fast', name: 'Tốc Độ Cao', icon: 'bolt', desc: 'Ưu tiên mỏ gần nhất để cày sản lượng & sạc Overclock nhanh.' },
];

export const QUANTUM_TECH = [
  { id: 'starterDrones', name: 'Đội Drone Khởi Đầu', icon: 'drone', desc: 'Sau mỗi lần Reboot, tự động mở khóa sẵn +1 Harvester Drone tại Terra.', baseCost: 2, costScale: 2.6, maxLevel: 3 },
  { id: 'hyperBelts', name: 'Băng Chuyền Siêu Dẫn', icon: 'dash', desc: '+25% tốc độ băng chuyền và tốc độ Auto-Dropper vĩnh viễn trên cả 4 Map.', baseCost: 2, costScale: 2.15, maxLevel: 5 },
  { id: 'multiLaser', name: 'Laser Đa Mục Tiêu', icon: 'hyper', desc: 'Robot bắn thêm +1 tia Laser cùng lúc sang các mỏ & Boss lân cận.', baseCost: 3, costScale: 2.8, maxLevel: 3 },
  { id: 'quantumYield', name: 'Lượng Tử Hóa Giá Trị', icon: 'gem', desc: 'Tăng +28% giá trị sản phẩm & +20% sản lượng Vật Liệu chế tạo.', baseCost: 2, costScale: 2.3, maxLevel: 5 },
  { id: 'goldenVein', name: 'Mạch Quặng Hoàng Kim', icon: 'star', desc: '+6% tỉ lệ xuất hiện Mỏ Đột Biến Vàng (x1.8 giá trị) trên cả 4 Map.', baseCost: 3, costScale: 2.35, maxLevel: 4 },
  { id: 'cloneMastery', name: 'Lượng Tử Nhân Bản', icon: 'clone', desc: '+6% cơ hội nhân đôi vật phẩm ở mọi cổng Duplicator.', baseCost: 4, costScale: 2.45, maxLevel: 4 },
  { id: 'autoOverclock', name: 'Lõi Overclock Siêu Tải', icon: 'fire', desc: 'Tự kích hoạt Super Overclock & tăng hệ số Overclock thêm +0.25x/cấp.', baseCost: 5, costScale: 2.6, maxLevel: 3 },
  { id: 'contractMaster', name: 'Đế Chế Hợp Đồng', icon: 'contract', desc: '+25% thưởng Hợp Đồng & kéo dài Market Surge thêm +10s/cấp.', baseCost: 3, costScale: 2.3, maxLevel: 4 },
  { id: 'fastBlueprint', name: 'Bản Thiết Kế Tức Thời', icon: 'wrench', desc: 'Buy Pad nạp tiền nhanh gấp 3x, khởi đầu vòng mới với $500 + 40 MW điện gốc.', baseCost: 6, costScale: 2.5, maxLevel: 1 },
  { id: 'singularityOverdrive', name: 'Thăng Hoa Singularity (Vô Hạn)', icon: 'aether', desc: 'Công nghệ vô hạn: +22% thu nhập, +15% sát thương Boss & +20 Khiên mỗi cấp!', baseCost: 10, costScale: 1.75, maxLevel: 999 },
];

export const ASCENSION_RANKS = [
  { minReboots: 0, title: 'Kỹ sư Tập sự', color: '#94a3b8' },
  { minReboots: 1, title: 'Kiến trúc sư Nhà máy', color: '#38bdf8' },
  { minReboots: 3, title: 'Tài phiệt Đa Hành Tinh', color: '#4ade80' },
  { minReboots: 6, title: 'Chúa tể Lượng tử', color: '#c084fc' },
  { minReboots: 10, title: 'Đấng Sáng Thế Aether', color: '#fde047' },
];

export const GUIDED_QUESTS = [
  { id: 'q_mine', title: 'Khai thác phế liệu đầu tiên', desc: 'Chạy xuống Zone 1 (phía dưới) hoặc nhấn [Q] EMP Nova để khai thác nhanh!', reward: 50, check: (s) => Math.min(1, s.stats.itemsMined / 4) },
  { id: 'q_smelter', title: 'Xây Smelter & tích trữ Hợp Kim', desc: 'Bước lên ô "Smelter x1.45" ($75) rồi nạp liệu để vừa kiếm $ vừa sản xuất Hợp Kim.', reward: 110, check: (s) => (s.unlockedPads.has('smelter_1') && (s.materials.alloy || 0) >= 3 ? 1 : s.unlockedPads.has('smelter_1') ? 0.5 : 0) },
  { id: 'q_power', title: 'Xây Trạm Pin Mặt Trời (+45 MW)', desc: 'Cân bằng Điện năng (MW)! Xây Trạm Pin Mặt Trời phía trên Line A để tránh Sụt áp.', reward: 180, check: (s) => (s.unlockedPads.has('reactor_solar') ? 1 : 0) },
  { id: 'q_talent', title: 'Lên cấp Kỹ Sư & cộng Điểm Tài Năng', desc: 'Đào mỏ, phá Hòm Tiếp Tế để đạt Level 2, rồi nhấn [T] mở bảng Tài Năng!', reward: 320, check: (s) => (Object.values(s.talentLevels || {}).some((v) => v > 0) ? 1 : Math.min(0.8, (s.level - 1))) },
  { id: 'q_zone2', title: 'Mở Zone 2: Lưới Điện Plasma', desc: 'Nâng cấp Laser/Khiên [U], gom $4.5K + 14 Alloy để mở cổng phía Đông.', reward: 1100, check: (s) => (s.unlockedPads.has('gate_zone2') ? 1 : 0) },
  { id: 'q_craft_gear', title: 'Chế tạo & Trang bị Module đầu tiên', desc: 'Mở Xưởng Chế Tạo [C] -> Tab Trang Bị Robot -> chế Giáp Titan hoặc Súng Plasma!', reward: 2500, check: (s) => (s.ownedGear.size >= 1 ? 1 : 0) },
  { id: 'q_warp_volcano', title: 'Chế Lõi Warp & Bay tới Hành Tinh Dung Nham', desc: 'Vào Xưởng [C] chế Lõi Dịch Chuyển Map 2 rồi bấm [Tab] Bản Đồ!', reward: 18000, check: (s) => (s.unlockedMaps.has('volcano') ? 1 : 0) },
  { id: 'q_volcano_factory', title: 'Xây Lò Nung Magma tại Map 2', desc: 'Né cột dung nham bằng [Shift] Dash, đào Quặng Magma và xây Lò Nung Magma!', reward: 45000, check: (s) => (s.unlockedPads.has('magma_smelter_3') ? 1 : 0) },
  { id: 'q_zone3', title: 'Mở Zone 3 Terra: Mỏ Lượng Tử', desc: 'Mang 10 Phôi Dung Nham về Terra mở Zone 3 để sản xuất Lõi Lượng Tử.', reward: 95000, check: (s) => (s.unlockedPads.has('gate_zone3') ? 1 : 0) },
  { id: 'q_boss', title: 'Đánh bại Sector Boss đầu tiên', desc: 'Dùng [Q] EMP + [E] Hyperbeam tiêu diệt Sector Boss lấy Lõi Boss Vũ Trụ!', reward: 350000, check: (s) => ((s.stats.bossesDefeated || 0) >= 1 ? 1 : 0) },
  { id: 'q_warp_cryo', title: 'Mở khóa Map 3: Trạm Băng Tinh Vân', desc: 'Vào Xưởng [C] chế Khóa Dịch Chuyển Map 3 để khai thác Mảnh Băng!', reward: 1500000, check: (s) => (s.unlockedMaps.has('cryo') ? 1 : 0) },
  { id: 'q_warp_aether', title: 'Chinh Phục Map 4: Thành Cổ Aether', desc: 'Chế Cổng Thánh Điện Aether trong Xưởng [C] để mở Endgame Map 4!', reward: 25000000, check: (s) => (s.unlockedMaps.has('aether') ? 1 : 0) },
  { id: 'q_agi', title: 'Chế Ma Trận Singularity & Kích hoạt AGI Core', desc: 'Chế Ma Trận Singularity trong Xưởng [C] và hoàn tất 3 giai đoạn AGI Core!', reward: 1500000000, check: (s) => { let c = 0; if (s.unlockedPads.has('agi_stage_1')) c++; if (s.unlockedPads.has('agi_stage_2')) c++; if (s.unlockedPads.has('agi_stage_3')) c++; return c / 3; } },
  { id: 'q_reboot', title: 'Thực hiện System Reboot & Thăng Hoa', desc: 'Nhấn [R] Reboot để nhận Quantum Chips và leo hạng Thăng Hoa!', reward: 0, check: (s) => (s.reboots > 0 ? 1 : 0) },
];

export const ACHIEVEMENTS = [
  { id: 'ach_first_sell', name: 'Đơn hàng đầu tiên', desc: 'Xuất xưởng 15 sản phẩm qua băng chuyền', check: (s) => s.stats.itemsSold >= 15 },
  { id: 'ach_crate_hunter', name: 'Thợ Săn Kho Báu', desc: 'Phá vỡ 5 Hòm Tiếp Tế trên bản đồ', check: (s) => (s.stats.cratesOpened || 0) >= 5 },
  { id: 'ach_shrine', name: 'Phước Lành Cổ Đại', desc: 'Kích hoạt 3 Đền Dữ Liệu Cổ', check: (s) => (s.stats.shrinesUsed || 0) >= 3 },
  { id: 'ach_level10', name: 'Kỹ Sư Lão Luyện', desc: 'Đạt Cấp độ Kỹ Sư Lv.10', check: (s) => (s.level || 1) >= 10 },
  { id: 'ach_first_craft', name: 'Thợ rèn Cyber', desc: 'Chế tạo thành công 1 Module Trang Bị Robot', check: (s) => s.ownedGear.size >= 1 },
  { id: 'ach_full_gear', name: 'Chiến Giáp Tối Thượng', desc: 'Trang bị đủ cả 3 ô Vũ Khí + Giáp + Lõi Hỗ Trợ', check: (s) => Object.values(s.equippedGear).filter(Boolean).length >= 3 },
  { id: 'ach_map_volcano', name: 'Chinh Phục Dung Nham', desc: 'Mở khóa Map 2: Volcanic Forgeworld', check: (s) => s.unlockedMaps.has('volcano') },
  { id: 'ach_map_cryo', name: 'Kẻ Xuyên Tinh Vân', desc: 'Mở khóa Map 3: Cryo Nebula Station', check: (s) => s.unlockedMaps.has('cryo') },
  { id: 'ach_map_aether', name: 'Kẻ Chạm Thành Cổ', desc: 'Mở khóa Map 4: Aether Citadel', check: (s) => s.unlockedMaps.has('aether') },
  { id: 'ach_first_contract', name: 'Đối tác Uy tín', desc: 'Hoàn thành 3 Hợp đồng Khẩn cấp', check: (s) => (s.stats.contractsDone || 0) >= 3 },
  { id: 'ach_glitch_hunter', name: 'Thợ săn Bot Lỗi', desc: 'Tiêu diệt 8 kẻ địch đột kích', check: (s) => (s.stats.roguesDefeated || 0) >= 8 },
  { id: 'ach_boss_slayer', name: 'Kẻ Diệt Boss Vũ Trụ', desc: 'Đánh bại 1 Sector Boss', check: (s) => (s.stats.bossesDefeated || 0) >= 1 },
  { id: 'ach_boss_legend', name: 'Huyền Thoại Săn Boss', desc: 'Đánh bại 5 Sector Boss', check: (s) => (s.stats.bossesDefeated || 0) >= 5 },
  { id: 'ach_golden_miner', name: 'Bàn tay Hoàng Kim', desc: 'Khai thác 5 Mỏ Đột Biến Vàng', check: (s) => (s.stats.goldenMined || 0) >= 5 },
  { id: 'ach_cloner', name: 'Nhân bản Vô cực', desc: 'Nhân bản thành công 30 sản phẩm', check: (s) => (s.stats.itemsCloned || 0) >= 30 },
  { id: 'ach_machine_master', name: 'Kỹ sư Tinh chỉnh', desc: 'Nâng cấp bất kỳ máy móc nào lên Lv.4', check: (s) => Object.values(s.machineLevels || {}).some((lv) => lv >= 4) },
  { id: 'ach_power_grid', name: 'Ông Trùm Năng Lượng', desc: 'Đạt công suất điện nhà máy từ 450 MW trở lên', check: (s) => s.getPowerStats().capacity >= 450 },
  { id: 'ach_drone_army', name: 'Hạm Đội Tự Động', desc: 'Sở hữu ít nhất 6 Drone trên các hành tinh', check: (s) => s.drones.length >= 6 },
  { id: 'ach_billionaire', name: 'Tỷ phú Liên Hành Tinh', desc: 'Đạt tổng thu nhập $1.00B trong 1 vòng', check: (s) => s.lifetimeCredits >= 1_000_000_000 },
  { id: 'ach_reboot', name: 'Kỷ nguyên AGI v4.0', desc: 'Hoàn thành lần System Reboot đầu tiên', check: (s) => s.reboots >= 1 },
];

export function getUpgradeCost(upg, level) {
  return Math.floor(upg.baseCost * Math.pow(upg.costScale, level));
}

export function getBulkUpgradeInfo(upg, currentLevel, credits, mode = 1) {
  const remaining = Math.max(0, upg.maxLevel - currentLevel);
  if (remaining <= 0) return { count: 0, totalCost: 0, affordable: false };

  if (mode === 'max') {
    let count = 0;
    let totalCost = 0;
    while (count < remaining) {
      const nextCost = getUpgradeCost(upg, currentLevel + count);
      if (totalCost + nextCost <= credits) {
        totalCost += nextCost;
        count++;
      } else {
        break;
      }
    }
    if (count === 0) {
      const single = getUpgradeCost(upg, currentLevel);
      return { count: 1, totalCost: single, affordable: false };
    }
    return { count, totalCost, affordable: true };
  }

  const targetCount = Math.min(remaining, Number(mode) || 1);
  let totalCost = 0;
  for (let i = 0; i < targetCount; i++) {
    totalCost += getUpgradeCost(upg, currentLevel + i);
  }
  return { count: targetCount, totalCost, affordable: credits >= totalCost };
}

export function getTechCost(tech, level) {
  return Math.floor(tech.baseCost * Math.pow(tech.costScale || 2.0, level));
}

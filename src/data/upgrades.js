export const PLAYER_UPGRADES = [
  {
    id: 'laser',
    name: 'Công suất Laser',
    icon: '⚡',
    desc: 'Tăng sát thương khai thác mỏ (+38%/cấp)',
    baseCost: 50,
    costScale: 1.54,
    maxLevel: 20,
    formatValue: (lv) => `${Math.round(38 * Math.pow(1.38, lv))} DMG/s`,
  },
  {
    id: 'speed',
    name: 'Động cơ Phản lực',
    icon: '🚀',
    desc: 'Tăng tốc độ di chuyển của Robot (+10%/cấp)',
    baseCost: 60,
    costScale: 1.52,
    maxLevel: 15,
    formatValue: (lv) => `${Math.round(265 * (1 + lv * 0.10))} px/s`,
  },
  {
    id: 'capacity',
    name: 'Khoang chứa Balo',
    icon: '📦',
    desc: 'Mang được thêm +4 khối tài nguyên mỗi cấp',
    baseCost: 75,
    costScale: 1.50,
    maxLevel: 20,
    formatValue: (lv) => `${8 + lv * 4} khối`,
  },
  {
    id: 'magnet',
    name: 'Trường Từ tính',
    icon: '🧲',
    desc: 'Tăng tầm bắn Laser & hút tài nguyên (+18px/cấp)',
    baseCost: 120,
    costScale: 1.62,
    maxLevel: 10,
    formatValue: (lv) => `${135 + lv * 18} px`,
  },
  {
    id: 'droneBoost',
    name: 'AI Drone Overdrive',
    icon: '🤖',
    desc: 'Tăng +28% tốc độ & sức đào cho toàn bộ Drone',
    baseCost: 400,
    costScale: 1.68,
    maxLevel: 12,
    formatValue: (lv) => `x${(1 + lv * 0.28).toFixed(2)}`,
  },
];

export const QUANTUM_TECH = [
  {
    id: 'starterDrones',
    name: 'Đội Drone Khởi Đầu',
    icon: '🛸',
    desc: 'Sau mỗi lần Reboot, tự động mở khóa sẵn +1 Harvester Drone.',
    baseCost: 1,
    costStep: 1,
    maxLevel: 3,
  },
  {
    id: 'hyperBelts',
    name: 'Băng Chuyền Siêu Dẫn',
    icon: '⏩',
    desc: '+35% tốc độ băng chuyền và tốc độ Auto-Dropper vĩnh viễn.',
    baseCost: 1,
    costStep: 1,
    maxLevel: 5,
  },
  {
    id: 'multiLaser',
    name: 'Laser Đa Mục Tiêu',
    icon: '✦',
    desc: 'Robot bắn thêm +1 tia Laser cùng lúc sang các mỏ lân cận.',
    baseCost: 2,
    costStep: 2,
    maxLevel: 3,
  },
  {
    id: 'quantumYield',
    name: 'Lượng Tử Hóa Giá Trị',
    icon: '💎',
    desc: 'Tăng +50% giá trị cơ bản của mọi tài nguyên & sản phẩm.',
    baseCost: 2,
    costStep: 1,
    maxLevel: 5,
  },
  {
    id: 'fastBlueprint',
    name: 'Bản Thiết Kế Tức Thời',
    icon: '📐',
    desc: 'Buy Pad nạp tiền nhanh gấp 3 lần và khởi đầu vòng mới với $300.',
    baseCost: 3,
    costStep: 3,
    maxLevel: 1,
  },
];

export const GUIDED_QUESTS = [
  {
    id: 'q_mine',
    title: 'Khai thác phế liệu đầu tiên',
    desc: 'Chạy xuống Zone 1 (phía dưới) và đứng gần mỏ để Laser tự đào.',
    reward: 25,
    check: (s) => Math.min(1, s.stats.itemsMined / 3),
  },
  {
    id: 'q_deposit',
    title: 'Nạp liệu lên Băng Chuyền A',
    desc: 'Mang đồ về Phễu nạp (Intake A) màu xanh ở góc trên bên trái nhà máy.',
    reward: 40,
    check: (s) => Math.min(1, s.stats.itemsSold / 3),
  },
  {
    id: 'q_smelter',
    title: 'Xây máy Smelter x2',
    desc: 'Bước lên ô nút sáng "Smelter x2" để nhân đôi giá trị tài nguyên.',
    reward: 75,
    check: (s) => (s.unlockedPads.has('smelter_1') ? 1 : 0),
  },
  {
    id: 'q_drone1',
    title: 'Kích hoạt Harvester Drone #1',
    desc: 'Mua Drone #1 trên sàn để nó tự bay đi đào và nạp băng chuyền thay bạn.',
    reward: 120,
    check: (s) => (s.unlockedPads.has('drone_1') ? 1 : 0),
  },
  {
    id: 'q_zone2',
    title: 'Mở Cổng Zone 2: Lưới Điện Plasma',
    desc: 'Nâng cấp Laser (phím U) rồi bước lên nút mở cổng năng lượng phía Đông.',
    reward: 350,
    check: (s) => (s.unlockedPads.has('gate_zone2') ? 1 : 0),
  },
  {
    id: 'q_line2',
    title: 'Xây Dây Chuyền Robotics B',
    desc: 'Mở khóa Chip Etcher rồi xây thêm Dây Chuyền B ở phía dưới nhà máy.',
    reward: 1200,
    check: (s) => (s.unlockedPads.has('line_2') ? 1 : 0),
  },
  {
    id: 'q_zone3',
    title: 'Chinh phục Zone 3: Mỏ Lượng Tử',
    desc: 'Mở cổng phía Tây để khai thác Optic Fiber & Tinh thể Lượng tử.',
    reward: 3500,
    check: (s) => (s.unlockedPads.has('gate_zone3') ? 1 : 0),
  },
  {
    id: 'q_zone4',
    title: 'Tiến vào Zone 4: Hố Vệ Tinh AI',
    desc: 'Hoàn thiện Quantum Infuser rồi mở cổng phía Bắc.',
    reward: 20000,
    check: (s) => (s.unlockedPads.has('gate_zone4') ? 1 : 0),
  },
  {
    id: 'q_agi',
    title: 'Lắp ráp & Kích hoạt AGI Singularity Core',
    desc: 'Hoàn thành cả 3 giai đoạn của Lõi AGI ở trung tâm nhà máy để mở Reboot!',
    reward: 150000,
    check: (s) => {
      let c = 0;
      if (s.unlockedPads.has('agi_stage_1')) c++;
      if (s.unlockedPads.has('agi_stage_2')) c++;
      if (s.unlockedPads.has('agi_stage_3')) c++;
      return c / 3;
    },
  },
  {
    id: 'q_reboot',
    title: 'Thực hiện System Reboot v2.0',
    desc: 'Nhấn nút Reboot (phím R) để nhận Quantum Chips và nâng cấp cây công nghệ!',
    reward: 0,
    check: (s) => (s.reboots > 0 ? 1 : 0),
  },
];

export const ACHIEVEMENTS = [
  { id: 'ach_first_sell', name: 'Đơn hàng đầu tiên', desc: 'Xuất xưởng 10 sản phẩm qua băng chuyền', check: (s) => s.stats.itemsSold >= 10 },
  { id: 'ach_drone_army', name: 'Đội quân Tự động', desc: 'Sở hữu đủ 4 Harvester Drones', check: (s) => ['drone_1', 'drone_2', 'drone_3', 'drone_4'].every((id) => s.unlockedPads.has(id)) },
  { id: 'ach_overclock', name: 'Quá tải Điện năng', desc: 'Kích hoạt Factory Overclock lần đầu', check: (s) => s.stats.overclocksTriggered >= 1 },
  { id: 'ach_satellite', name: 'Thợ săn Vệ tinh', desc: 'Khai thác thành công 1 vệ tinh rơi', check: (s) => s.stats.satellitesMined >= 1 },
  { id: 'ach_all_zones', name: 'Làm chủ Toàn bản đồ', desc: 'Mở khóa toàn bộ 4 khu vực tài nguyên', check: (s) => ['gate_zone2', 'gate_zone3', 'gate_zone4'].every((id) => s.unlockedPads.has(id)) },
  { id: 'ach_millionaire', name: 'Triệu phú Công nghệ', desc: 'Đạt tổng thu nhập $1.00M trong 1 vòng', check: (s) => s.lifetimeCredits >= 1_000_000 },
  { id: 'ach_full_factory', name: 'Siêu Nhà Máy Hoàn Hảo', desc: 'Mở khóa tất cả 22 Buy Pads', check: (s) => s.unlockedPads.size >= 22 },
  { id: 'ach_reboot', name: 'Kỷ nguyên AGI v2.0', desc: 'Hoàn thành lần System Reboot đầu tiên', check: (s) => s.reboots >= 1 },
];

export function getUpgradeCost(upg, level) {
  return Math.floor(upg.baseCost * Math.pow(upg.costScale, level));
}

export function getTechCost(tech, level) {
  return tech.baseCost + level * tech.costStep;
}

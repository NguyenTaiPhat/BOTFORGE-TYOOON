// Engineer XP Leveling & 3 Specialization Talent Branches (zero emojis — uses pixel icon keys)

export function getXpForLevel(level) {
  return Math.floor(100 * Math.pow(1.36, Math.max(0, level - 1)));
}

export const TALENT_BRANCHES = [
  {
    id: 'vanguard',
    name: 'Chiến Binh (Vanguard)',
    icon: 'sword',
    color: '#ef4444',
    desc: 'Chuyên săn Boss, dồn sát thương Laser/EMP và hồi Khiên trong giao tranh.',
  },
  {
    id: 'architect',
    name: 'Kỹ Sư Tự Động (Architect)',
    icon: 'factory',
    color: '#38bdf8',
    desc: 'Tối ưu lưới điện MW, tăng sức mạnh máy móc, Drone và tỉ lệ nhân bản.',
  },
  {
    id: 'prospector',
    name: 'Nhà Thám Hiểm (Prospector)',
    icon: 'gem',
    color: '#f59e0b',
    desc: 'Săn Mỏ Vàng, Hòm Tiếp Tế, tăng Vật Liệu chế tạo và tốc độ di chuyển.',
  },
];

export const TALENTS = [
  // ---- VANGUARD ----
  {
    id: 'van_laser',
    branch: 'vanguard',
    name: 'Khuếch Đại Plasma',
    icon: 'bolt',
    maxLevel: 5,
    desc: '+12% sát thương Laser & +10% sát thương Boss mỗi cấp.',
    effect: (lv) => ({ laserMult: 1 + lv * 0.12, bossMult: 1 + lv * 0.1 }),
  },
  {
    id: 'van_vamp',
    branch: 'vanguard',
    name: 'Hút Khiên Chiến Đấu',
    icon: 'shield',
    maxLevel: 4,
    desc: 'Hồi ngay +15 Khiên/cấp mỗi khi tiêu diệt quái đột kích hoặc Boss.',
    effect: (lv) => ({ shieldOnKill: lv * 15 }),
  },
  {
    id: 'van_emp',
    branch: 'vanguard',
    name: 'Xung EMP Siêu Tụ',
    icon: 'emp',
    maxLevel: 4,
    desc: '+22% sát thương EMP Nova & giảm -5% hồi chiêu tất cả kỹ năng mỗi cấp.',
    effect: (lv) => ({ empMult: 1 + lv * 0.22, cdReduction: lv * 0.05 }),
  },
  {
    id: 'van_crit',
    branch: 'vanguard',
    name: 'Xuyên Giáp Chí Mạng',
    icon: 'crit',
    maxLevel: 3,
    desc: '+5% tỉ lệ chí mạng & +0.35x hệ số sát thương chí mạng mỗi cấp.',
    effect: (lv) => ({ critChance: lv * 0.05, critPower: lv * 0.35 }),
  },

  // ---- ARCHITECT ----
  {
    id: 'arc_grid',
    branch: 'architect',
    name: 'Lưới Điện Tiết Kiệm',
    icon: 'battery',
    maxLevel: 5,
    desc: 'Giảm -6% điện năng tiêu thụ (MW) của toàn bộ nhà máy mỗi cấp.',
    effect: (lv) => ({ powerSave: lv * 0.06 }),
  },
  {
    id: 'arc_machines',
    branch: 'architect',
    name: 'Tinh Chỉnh Dây Chuyền',
    icon: 'factory',
    maxLevel: 5,
    desc: '+8% hệ số nhân của mọi máy trên 5 dây chuyền A-E mỗi cấp.',
    effect: (lv) => ({ machineBonus: lv * 0.08 }),
  },
  {
    id: 'arc_clone',
    branch: 'architect',
    name: 'Phân Tách Lượng Tử',
    icon: 'clone',
    maxLevel: 4,
    desc: '+4% tỉ lệ nhân bản tại các cổng Duplicator & +10% tốc độ Drone mỗi cấp.',
    effect: (lv) => ({ cloneBonus: lv * 0.04, droneSpeedBonus: lv * 0.1 }),
  },
  {
    id: 'arc_firewall',
    branch: 'architect',
    name: 'Tường Lửa Nhà Máy',
    icon: 'shield',
    maxLevel: 3,
    desc: 'Giảm ảnh hưởng Glitch từ địch & tăng +25% sát thương Trụ phòng thủ mỗi cấp.',
    effect: (lv) => ({ turretMult: 1 + lv * 0.25, glitchResist: lv * 0.25 }),
  },

  // ---- PROSPECTOR ----
  {
    id: 'pro_mats',
    branch: 'prospector',
    name: 'Khai Khoáng Tinh Khiết',
    icon: 'alloy',
    maxLevel: 5,
    desc: '+14% sản lượng Vật Liệu chế tạo khi xuất xưởng & từ Hòm Tiếp Tế.',
    effect: (lv) => ({ matBonus: lv * 0.14 }),
  },
  {
    id: 'pro_gold',
    branch: 'prospector',
    name: 'Mắt Quặng Hoàng Kim',
    icon: 'star',
    maxLevel: 4,
    desc: '+4% tỉ lệ xuất hiện Mỏ Đột Biến Vàng & +15% giá trị Mỏ Vàng mỗi cấp.',
    effect: (lv) => ({ goldenChance: lv * 0.04, goldenValBonus: lv * 0.15 }),
  },
  {
    id: 'pro_speed',
    branch: 'prospector',
    name: 'Bộ Đẩy Thám Hiểm',
    icon: 'rocket',
    maxLevel: 4,
    desc: '+7% tốc độ di chuyển & +25px tầm hút tài nguyên mỗi cấp.',
    effect: (lv) => ({ speedMult: 1 + lv * 0.07, magnetBonus: lv * 25 }),
  },
  {
    id: 'pro_shrine',
    branch: 'prospector',
    name: 'Cộng Hưởng Cổ Vật',
    icon: 'shrine',
    maxLevel: 3,
    desc: '+20% thời lượng Buff Đền Dữ Liệu & +25% XP nhận được mỗi cấp.',
    effect: (lv) => ({ shrineDurMult: 1 + lv * 0.2, xpMult: 1 + lv * 0.25 }),
  },
];

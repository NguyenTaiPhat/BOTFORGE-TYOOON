import { dist, formatMoney, randRange } from '../data/format.js';
import { WORLD, RESOURCES, ZONES, INITIAL_NODES } from '../data/resources.js';
import { CONVEYOR_LINES, MACHINES, DROPPERS, DRONE_CONFIGS, BUY_PADS } from '../data/pads.js';
import {
  PLAYER_UPGRADES,
  QUANTUM_TECH,
  GUIDED_QUESTS,
  ACHIEVEMENTS,
  getUpgradeCost,
  getTechCost,
} from '../data/upgrades.js';
import { InputManager } from './Input.js';
import { VFXManager } from './render/Particles.js';
import { SoundManager } from './audio/SoundManager.js';
import { Renderer } from './render/Renderer.js';
import { SaveManager } from './persistence/SaveManager.js';
import { updatePlayer } from './systems/PlayerSystem.js';
import { updateConveyors, createBeltItem } from './systems/ConveyorSystem.js';
import { updatePads, getVisiblePads } from './systems/PadSystem.js';
import { syncDrones, updateDrones, getBestConveyorLine } from './systems/DroneSystem.js';

export class GameEngine {
  constructor(canvas, minimapCanvas, uiCallbacks = {}) {
    this.uiCallbacks = uiCallbacks;
    this.vfx = new VFXManager();
    this.sound = new SoundManager();
    this.renderer = new Renderer(canvas, minimapCanvas);

    this.time = 0;
    this.lastFrame = performance.now();
    this.running = false;
    this.activeModal = null;
    this.screenShake = 0;

    // Economy & progression state
    this.credits = 0;
    this.lifetimeCredits = 0;
    this.quantumChips = 0;
    this.reboots = 0;

    this.unlockedPads = new Set();
    this.padProgress = {};
    this.visiblePads = [];
    this.unlockAnims = new Map();

    this.upgradeLevels = {
      laser: 0,
      speed: 0,
      capacity: 0,
      magnet: 0,
      droneBoost: 0,
    };

    this.techLevels = {
      starterDrones: 0,
      hyperBelts: 0,
      multiLaser: 0,
      quantumYield: 0,
      fastBlueprint: 0,
    };

    this.completedQuests = new Set();
    this.achievements = new Set();
    this.stats = {
      itemsMined: 0,
      droneItemsMined: 0,
      itemsSold: 0,
      overclocksTriggered: 0,
      satellitesMined: 0,
    };

    // World entities
    this.player = this._createPlayer();
    this.camera = { x: WORLD.spawn.x, y: WORLD.spawn.y };
    this.nodes = this._createInitialNodes();
    this.beltItems = [];
    this.drones = [];
    this.beltScroll = 0;
    this.machineFlash = {};
    this.dropperTimers = {};
    this.padTickTimer = 0;

    // Events & rolling telemetry
    this.overclockCharge = 0;
    this.overclockActive = 0;
    this.satelliteTimer = 42;
    this.satelliteNode = null;
    this.satelliteTimeLeft = 0;

    this.incomeSamples = [];
    this.incomePerSec = 0;
    this.uiSyncTimer = 0;
    this.autoSaveTimer = 0;
    this.lastSaveAt = Date.now();
    this.pendingOffline = null;

    this.input = new InputManager(canvas, {
      onUserInteract: () => this.sound.unlock(),
      onTeleportHome: () => this.teleportHome(),
      onToggleModal: (name) => this.toggleModal(name),
      onCloseModals: () => this.closeModal(),
      onCanvasTap: (sx, sy) => this.handleCanvasTap(sx, sy),
    });

    window.addEventListener('resize', () => this.renderer.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.saveGame(true);
      } else {
        this.lastFrame = performance.now();
      }
    });

    this._loadSavedState();
    this.visiblePads = getVisiblePads(this);
    syncDrones(this);
  }

  _createPlayer() {
    return {
      x: WORLD.spawn.x,
      y: WORLD.spawn.y,
      vx: 0,
      vy: 0,
      angle: Math.PI / 2,
      cargo: [],
      laserTargets: [],
      thrusterTimer: 0,
      mineSoundTimer: 0,
      depositCooldown: 0,
      onUpgradeTerminal: false,
      terminalHoverTime: 0,
      terminalOpenedOnce: false,
    };
  }

  _createInitialNodes() {
    return INITIAL_NODES.map((n, idx) => {
      const res = RESOURCES[n.type];
      return {
        id: `node_${idx}`,
        type: n.type,
        zone: res.zone,
        x: n.x,
        y: n.y,
        hp: res.hp,
        maxHp: res.hp,
        radius: res.radius,
        color: res.color,
        alive: true,
        respawnTimer: 0,
        hitShake: 0,
        hitFlash: 0,
        rot: Math.random() * Math.PI * 2,
        isMega: !!res.isMega,
        isEvent: false,
      };
    });
  }

  _loadSavedState() {
    const saved = SaveManager.loadRaw();
    if (!saved) return;
    this.applySaveData(saved, true);
  }

  applySaveData(data, calcOffline = false) {
    this.credits = Number.isFinite(data.credits) ? data.credits : 0;
    this.lifetimeCredits = Number.isFinite(data.lifetimeCredits) ? data.lifetimeCredits : 0;
    this.quantumChips = Number.isFinite(data.quantumChips) ? data.quantumChips : 0;
    this.reboots = Number.isFinite(data.reboots) ? data.reboots : 0;

    this.unlockedPads = new Set(Array.isArray(data.unlockedPads) ? data.unlockedPads : []);
    this.padProgress = data.padProgress && typeof data.padProgress === 'object' ? { ...data.padProgress } : {};
    this.upgradeLevels = { ...this.upgradeLevels, ...(data.upgradeLevels || {}) };
    this.techLevels = { ...this.techLevels, ...(data.techLevels || {}) };
    this.completedQuests = new Set(Array.isArray(data.completedQuests) ? data.completedQuests : []);
    this.achievements = new Set(Array.isArray(data.achievements) ? data.achievements : []);
    this.stats = { ...this.stats, ...(data.stats || {}) };

    if (typeof data.soundEnabled === 'boolean') {
      this.sound.setEnabled(data.soundEnabled);
    }

    this.drones = [];
    this.beltItems = [];
    syncDrones(this);
    this.visiblePads = getVisiblePads(this);

    // Offline earnings (at least 45 seconds away & passive income > 0)
    if (calcOffline && data.savedAt) {
      const elapsedSec = Math.min(28800, Math.max(0, (Date.now() - data.savedAt) / 1000));
      const rate = Math.max(data.passiveRate || 0, this.estimatePassiveIncomePerSec());
      if (elapsedSec >= 45 && rate > 0) {
        const earned = Math.floor(elapsedSec * rate * 0.65);
        if (earned >= 10) {
          this.pendingOffline = { durationSec: elapsedSec, earned };
        }
      }
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();

    if (this.pendingOffline) {
      this.uiCallbacks.onOfflineEarnings?.(this.pendingOffline);
    }
    this.emitHUD(true);

    const loop = (now) => {
      if (!this.running) return;
      const rawDt = (now - this.lastFrame) / 1000;
      this.lastFrame = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.1);
      this.tick(dt);
      this.renderer.render(this);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  tick(dt) {
    this.time += dt;
    this.screenShake = Math.max(0, this.screenShake - dt * 18);
    this.input.updateZoom(dt);

    updatePlayer(this, dt);
    updatePads(this, dt);
    updateDrones(this, dt);
    updateConveyors(this, dt);
    this._updateNodes(dt);
    this._updateEvents(dt);
    this.vfx.update(dt);

    // Smooth camera follow
    const camLerp = Math.min(1, dt * 8.5);
    this.camera.x += (this.player.x - this.camera.x) * camLerp;
    this.camera.y += (this.player.y - this.camera.y) * camLerp;

    // Rolling 8-second income calculation
    const cutoff = this.time - 8;
    while (this.incomeSamples.length > 0 && this.incomeSamples[0].t < cutoff) {
      this.incomeSamples.shift();
    }
    const sum = this.incomeSamples.reduce((acc, s) => acc + s.v, 0);
    const windowSpan = Math.min(8, Math.max(1, this.time));
    this.incomePerSec = sum / windowSpan;

    // Quests & Achievements
    this._checkQuestsAndAchievements();

    // Auto-save every 10 seconds
    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= 10) {
      this.autoSaveTimer = 0;
      this.saveGame(true);
    }

    // Throttled HUD update (~12Hz)
    this.uiSyncTimer += dt;
    if (this.uiSyncTimer >= 0.08) {
      this.uiSyncTimer = 0;
      this.emitHUD(false);
    }
  }

  _updateNodes(dt) {
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i];
      if (n.hitShake > 0) n.hitShake = Math.max(0, n.hitShake - dt);
      if (n.hitFlash > 0) n.hitFlash = Math.max(0, n.hitFlash - dt);

      if (!n.alive) {
        if (n.isEvent) {
          this.nodes.splice(i, 1);
          continue;
        }
        n.respawnTimer -= dt;
        if (n.respawnTimer <= 0) {
          const res = RESOURCES[n.type];
          n.alive = true;
          n.hp = res.hp;
          n.maxHp = res.hp;
          this.vfx.spawnRing(n.x, n.y, res.color, n.radius + 10);
        }
      }
    }
  }

  _updateEvents(dt) {
    // Factory Overclock countdown
    if (this.overclockActive > 0) {
      this.overclockActive = Math.max(0, this.overclockActive - dt);
      this.overclockCharge = (this.overclockActive / 20) * 100;
    } else if (this.overclockCharge > 0) {
      // Gentle decay only when idle
      this.overclockCharge = Math.max(0, this.overclockCharge - dt * 1.1);
    }

    // Satellite Crash Mini-Event
    if (this.satelliteNode && this.satelliteNode.alive) {
      this.satelliteTimeLeft -= dt;
      if (this.satelliteTimeLeft <= 0) {
        this.satelliteNode.alive = false;
        this.clearSatelliteEvent();
      }
    } else {
      this.satelliteTimer -= dt;
      if (this.satelliteTimer <= 0) {
        this._spawnSatelliteEvent();
      }
    }
  }

  _spawnSatelliteEvent() {
    const unlockedZones = ZONES.filter((z) => this.isZoneUnlocked(z.id));
    const zone = unlockedZones[unlockedZones.length - 1] || ZONES[0];
    const b = zone.bounds;
    const x = randRange(b.x + 80, b.x + b.w - 80);
    const y = randRange(b.y + 80, b.y + b.h - 80);

    const zScale = [1, 1, 2.5, 6.5, 16][zone.id] || 1;
    const hp = Math.round(130 * zScale);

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
    };

    this.nodes.push(sat);
    this.satelliteNode = sat;
    this.satelliteTimeLeft = 48;
    this.satelliteTimer = randRange(70, 95);

    this.sound.playSatellite();
    this.vfx.spawnBurst(x, y, '#facc15', 26);
    this.vfx.spawnRing(x, y, '#fde047', 110);
    this.toast(`VỆ TINH RƠI TẠI ${zone.shortName.toUpperCase()}! Hãy ra khai thác ngay!`, 'gold');
  }

  clearSatelliteEvent() {
    this.satelliteNode = null;
    this.satelliteTimeLeft = 0;
  }

  addOverclockCharge(amount) {
    if (this.overclockActive > 0) return;
    this.overclockCharge = Math.min(100, this.overclockCharge + amount);
    if (this.overclockCharge >= 100) {
      this.overclockActive = 20;
      this.stats.overclocksTriggered += 1;
      this.sound.playOverclock();
      this.screenShake = Math.max(this.screenShake, 7);
      this.vfx.spawnRing(this.player.x, this.player.y, '#fbbf24', 120);
      this.toast('FACTORY OVERCLOCK! x2 Tốc độ & x2 Giá trị trong 20s!', 'gold');
    }
  }

  // ---- Stats & Formula Helpers ----

  isZoneUnlocked(zoneId) {
    const z = ZONES.find((item) => item.id === zoneId);
    if (!z) return false;
    return z.unlockedByDefault || (z.gatePadId && this.unlockedPads.has(z.gatePadId));
  }

  getHighestUnlockedZone() {
    let highest = 1;
    for (const z of ZONES) {
      if (this.isZoneUnlocked(z.id)) highest = Math.max(highest, z.id);
    }
    return highest;
  }

  isLineUnlocked(lineId) {
    const line = CONVEYOR_LINES.find((l) => l.id === lineId);
    if (!line) return false;
    return line.unlockedByDefault || (line.unlockPadId && this.unlockedPads.has(line.unlockPadId));
  }

  getAGIStage() {
    if (this.unlockedPads.has('agi_stage_3')) return 3;
    if (this.unlockedPads.has('agi_stage_2')) return 2;
    if (this.unlockedPads.has('agi_stage_1')) return 1;
    return 0;
  }

  getPlayerSpeed() {
    return 265 * (1 + (this.upgradeLevels.speed || 0) * 0.1);
  }

  getPlayerLaserPower() {
    return 38 * Math.pow(1.38, this.upgradeLevels.laser || 0);
  }

  getPlayerCapacity() {
    return 8 + (this.upgradeLevels.capacity || 0) * 4;
  }

  getPlayerMagnetRange() {
    return 135 + (this.upgradeLevels.magnet || 0) * 18;
  }

  getDroneBoostMultiplier() {
    let m = 1 + (this.upgradeLevels.droneBoost || 0) * 0.28;
    if (this.unlockedPads.has('agi_stage_2')) m *= 1.5;
    return m;
  }

  getBeltSpeed() {
    let spd = 95;
    if (this.unlockedPads.has('belt_speed_1')) spd *= 1.45;
    spd *= 1 + (this.techLevels.hyperBelts || 0) * 0.35;
    if (this.overclockActive > 0) spd *= 2.0;
    return spd;
  }

  getDropperSpeedMultiplier() {
    let m = 1 + (this.techLevels.hyperBelts || 0) * 0.35;
    if (this.unlockedPads.has('agi_stage_2')) m *= 1.5;
    if (this.overclockActive > 0) m *= 1.5;
    return m;
  }

  getGlobalCreditMultiplier() {
    let m = 1 + this.quantumChips * 0.25;
    m *= 1 + (this.techLevels.quantumYield || 0) * 0.5;
    if (this.unlockedPads.has('agi_stage_1')) m *= 1.35;
    if (this.unlockedPads.has('agi_stage_3')) m *= 2.0;
    if (this.overclockActive > 0) m *= 2.0;
    return m;
  }

  estimatePassiveIncomePerSec() {
    let total = 0;
    const globalMult = this.getGlobalCreditMultiplier();
    const dropSpeed = this.getDropperSpeedMultiplier();

    const lineMult = (lineId) => {
      let m = 1;
      for (const mac of Object.values(MACHINES)) {
        if (mac.lineId === lineId && this.unlockedPads.has(mac.id)) m *= mac.mult;
      }
      return m;
    };

    for (const d of Object.values(DROPPERS)) {
      if (!this.unlockedPads.has(d.id) || !this.isLineUnlocked(d.lineId)) continue;
      const avgBase =
        d.resources.reduce((acc, r) => acc + (RESOURCES[r]?.baseValue || 10), 0) /
        d.resources.length;
      const itemsPerSec = dropSpeed / d.interval;
      total += itemsPerSec * avgBase * lineMult(d.lineId) * globalMult;
    }

    const bestLine = getBestConveyorLine(this);
    const bestMult = lineMult(bestLine.id);
    const droneBoost = this.getDroneBoostMultiplier();
    for (const cfg of Object.values(DRONE_CONFIGS)) {
      if (!this.unlockedPads.has(cfg.id)) continue;
      const effectiveZone = Math.min(cfg.maxZone, this.getHighestUnlockedZone());
      const zoneAvgVal = [18, 18, 95, 500, 3000][effectiveZone] || 18;
      const itemsPerSec = 0.28 * droneBoost;
      total += itemsPerSec * zoneAvgVal * bestMult * globalMult;
    }
    return total;
  }

  // ---- Actions ----

  addCredits(amount, trackSample = false) {
    if (amount <= 0) return;
    this.credits += amount;
    this.lifetimeCredits += amount;
    if (trackSample) {
      this.incomeSamples.push({ t: this.time, v: amount });
    }
  }

  spawnBeltItem(lineId, resourceType, startX) {
    if (this.beltItems.length > 220) {
      // Safety cap: immediately sell oldest to prevent visual clutter
      const oldest = this.beltItems.shift();
      this.addCredits(oldest.value * this.getGlobalCreditMultiplier(), true);
    }
    this.beltItems.push(createBeltItem(this, lineId, resourceType, startX));
  }

  onPadUnlocked(pad) {
    if (pad.category === 'drone') {
      syncDrones(this);
      this.toast(`${pad.title} đã cất cánh làm việc!`, 'success');
    } else if (pad.category === 'gate') {
      this.toast(`Cổng năng lượng đã mở! Khám phá ${pad.sub}!`, 'purple');
    } else if (pad.category === 'line') {
      this.toast('Dây chuyền Robotics B đã đi vào hoạt động!', 'success');
    } else if (pad.category === 'agi') {
      if (pad.stage === 3) {
        this.toast('AGI SINGULARITY CORE ĐÃ KÍCH HOẠT! Sẵn sàng System Reboot!', 'gold');
      } else {
        this.toast(`Hoàn tất ${pad.title}!`, 'purple');
      }
    } else {
      this.toast(`Đã xây dựng ${pad.title}!`, 'success');
    }
    this.visiblePads = getVisiblePads(this);
    this.saveGame(true);
    this.emitHUD(true);
  }

  buyPlayerUpgrade(upgradeId) {
    const upg = PLAYER_UPGRADES.find((u) => u.id === upgradeId);
    if (!upg) return false;
    const lv = this.upgradeLevels[upgradeId] || 0;
    if (lv >= upg.maxLevel) return false;
    const cost = getUpgradeCost(upg, lv);
    if (this.credits < cost) return false;

    this.credits -= cost;
    this.upgradeLevels[upgradeId] = lv + 1;
    this.sound.playUnlock();
    this.vfx.spawnRing(this.player.x, this.player.y, '#38bdf8', 56);
    this.toast(`Nâng cấp ${upg.name} lên Lv.${lv + 1}!`, 'success');
    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  buyQuantumTech(techId) {
    const tech = QUANTUM_TECH.find((t) => t.id === techId);
    if (!tech) return false;
    const lv = this.techLevels[techId] || 0;
    if (lv >= tech.maxLevel) return false;
    const cost = getTechCost(tech, lv);
    if (this.quantumChips < cost) return false;

    this.quantumChips -= cost;
    this.techLevels[techId] = lv + 1;
    if (techId === 'starterDrones') {
      this._applyStarterDrones();
    }
    this.sound.playUnlock();
    this.toast(`Mở khóa công nghệ lượng tử: ${tech.name} (Lv.${lv + 1})!`, 'purple');
    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  _applyStarterDrones() {
    const count = this.techLevels.starterDrones || 0;
    const droneIds = ['drone_1', 'drone_2', 'drone_3'];
    for (let i = 0; i < Math.min(count, droneIds.length); i++) {
      this.unlockedPads.add(droneIds[i]);
    }
    syncDrones(this);
  }

  getPendingRebootChips() {
    const base = Math.floor(Math.sqrt(this.lifetimeCredits / 1_000_000));
    const agiBonus = this.unlockedPads.has('agi_stage_3') ? 2 : 0;
    return base + agiBonus;
  }

  canReboot() {
    return this.getPendingRebootChips() >= 1;
  }

  performReboot() {
    const gain = this.getPendingRebootChips();
    if (gain < 1) return false;

    this.quantumChips += gain;
    this.reboots += 1;

    // Reset factory & run stats while preserving Quantum Chips, Tech Tree & Achievements
    this.credits = this.techLevels.fastBlueprint ? 300 : 0;
    this.lifetimeCredits = 0;
    this.unlockedPads = new Set();
    this.padProgress = {};
    this.upgradeLevels = { laser: 0, speed: 0, capacity: 0, magnet: 0, droneBoost: 0 };
    this.beltItems = [];
    this.drones = [];
    this.overclockCharge = 0;
    this.overclockActive = 0;
    this.incomeSamples = [];
    this.player = this._createPlayer();
    this.camera = { x: WORLD.spawn.x, y: WORLD.spawn.y };
    this.nodes = this._createInitialNodes();
    this.clearSatelliteEvent();

    this._applyStarterDrones();
    this.visiblePads = getVisiblePads(this);

    this.sound.playReboot();
    this.screenShake = 12;
    this.vfx.spawnBurst(0, 10, '#c084fc', 36);
    this.vfx.spawnRing(0, 10, '#fde047', 160);
    this.toast(`SYSTEM REBOOT v${this.reboots + 1}.0! Nhận +${gain} Quantum Chips!`, 'purple');

    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  claimOfflineEarnings() {
    if (!this.pendingOffline) return;
    const amt = this.pendingOffline.earned;
    this.addCredits(amt, false);
    this.pendingOffline = null;
    this.sound.playUnlock();
    this.toast(`Đã nhận +${formatMoney(amt)} thu nhập ngoại tuyến!`, 'success');
    this.saveGame(true);
    this.emitHUD(true);
  }

  canAffordAnyUpgrade() {
    return PLAYER_UPGRADES.some((u) => {
      const lv = this.upgradeLevels[u.id] || 0;
      return lv < u.maxLevel && this.credits >= getUpgradeCost(u, lv);
    });
  }

  getActiveQuest() {
    for (const q of GUIDED_QUESTS) {
      if (!this.completedQuests.has(q.id)) return q;
    }
    return null;
  }

  _checkQuestsAndAchievements() {
    const q = this.getActiveQuest();
    if (q && q.check(this) >= 1) {
      this.completedQuests.add(q.id);
      if (q.reward > 0) {
        this.addCredits(q.reward, false);
        this.toast(`Hoàn thành nhiệm vụ: ${q.title} (+${formatMoney(q.reward)})`, 'success');
      } else {
        this.toast(`Hoàn thành nhiệm vụ cuối: ${q.title}!`, 'purple');
      }
      this.sound.playUnlock();
    }

    for (const ach of ACHIEVEMENTS) {
      if (!this.achievements.has(ach.id) && ach.check(this)) {
        this.achievements.add(ach.id);
        this.toast(`★ Thành tựu mới: ${ach.name}!`, 'gold');
        this.sound.playUnlock();
      }
    }
  }

  getObjectiveTarget() {
    // 1. Satellite Drop if active and player has space
    if (this.satelliteNode && this.satelliteNode.alive && this.player.cargo.length < this.getPlayerCapacity()) {
      return { x: this.satelliteNode.x, y: this.satelliteNode.y, color: '#facc15' };
    }
    // 2. If backpack is full -> point to best Intake Hopper
    if (this.player.cargo.length >= this.getPlayerCapacity()) {
      const line = getBestConveyorLine(this);
      return { x: line.intake.x, y: line.intake.y, color: '#38bdf8' };
    }
    // 3. If any visible Buy Pad is fully affordable -> point to cheapest affordable pad
    let bestAffordable = null;
    for (const pad of this.visiblePads) {
      const rem = pad.cost - (this.padProgress[pad.id] || 0);
      if (this.credits >= rem) {
        if (!bestAffordable || rem < bestAffordable.rem) {
          bestAffordable = { pad, rem };
        }
      }
    }
    if (bestAffordable) {
      return { x: bestAffordable.pad.x, y: bestAffordable.pad.y, color: '#4ade80' };
    }
    // 4. Otherwise point to nearest alive resource node in highest unlocked zone
    const hiZone = this.getHighestUnlockedZone();
    let bestNode = null;
    let bestDist = Infinity;
    for (const n of this.nodes) {
      if (!n.alive || n.zone !== hiZone) continue;
      const d = dist(this.player.x, this.player.y, n.x, n.y);
      if (d < bestDist) {
        bestDist = d;
        bestNode = n;
      }
    }
    if (bestNode) {
      return { x: bestNode.x, y: bestNode.y, color: bestNode.color };
    }
    return null;
  }

  handleCanvasTap(sx, sy) {
    if (this.activeModal) return;
    const world = this.renderer.screenToWorld(sx, sy, this.camera, this.input.zoom);
    if (dist(world.x, world.y, WORLD.upgradeTerminal.x, WORLD.upgradeTerminal.y) <= WORLD.upgradeTerminal.r + 14) {
      this.openModal('upgrades');
    } else if (dist(world.x, world.y, WORLD.agiCore.x, WORLD.agiCore.y) <= WORLD.agiCore.r + 10) {
      this.openModal('reboot');
    }
  }

  teleportHome() {
    this.player.x = WORLD.spawn.x;
    this.player.y = WORLD.spawn.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.vfx.spawnRing(this.player.x, this.player.y, '#38bdf8', 54);
    this.sound.playDeposit();
  }

  openModal(name) {
    this.activeModal = name;
    this.uiCallbacks.onOpenModal?.(name);
    this.emitHUD(true);
  }

  toggleModal(name) {
    if (this.activeModal === name) {
      this.closeModal();
    } else {
      this.openModal(name);
    }
  }

  closeModal() {
    this.activeModal = null;
    this.uiCallbacks.onCloseModal?.();
  }

  saveGame(silent = false) {
    const ok = SaveManager.save(this);
    if (ok) {
      this.lastSaveAt = Date.now();
      if (!silent) this.toast('Đã lưu tiến độ thành công!', 'success');
    }
  }

  hardReset() {
    SaveManager.clear();
    window.location.reload();
  }

  toast(message, variant = 'info') {
    this.uiCallbacks.onToast?.(message, variant);
  }

  emitHUD(forceModals = false) {
    this.uiCallbacks.onHUDUpdate?.(this, forceModals);
  }
}

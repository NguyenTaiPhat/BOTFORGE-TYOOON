import { dist, formatMoney } from '../data/format.js';
import { MAPS, MAP_ORDER } from '../data/maps.js';
import { WORLD_FEATURES, RELIC_BONUSES } from '../data/worldFeatures.js';
import { RESOURCES } from '../data/resources.js';
import { MATERIALS, KEY_RECIPES, GEAR_MODULES } from '../data/crafting.js';
import { TALENTS, getXpForLevel } from '../data/talents.js';
import { AFK_UPGRADES, getAfkUpgradeCost } from '../data/afk.js';
import {
  CONVEYOR_LINES,
  MACHINES,
  DROPPERS,
  DRONE_CONFIGS,
  SUPPORT_STRUCTURES,
  getMachineLevelCost,
  getDropperLevelCost,
} from '../data/pads.js';
import {
  PLAYER_UPGRADES,
  QUANTUM_TECH,
  ASCENSION_RANKS,
  GUIDED_QUESTS,
  ACHIEVEMENTS,
  getUpgradeCost,
  getBulkUpgradeInfo,
  getTechCost,
} from '../data/upgrades.js';
import { InputManager } from './Input.js';
import { VFXManager } from './render/Particles.js';
import { SoundManager } from './audio/SoundManager.js';
import { Renderer } from './render/Renderer.js';
import { SaveManager } from './persistence/SaveManager.js';
import { updatePlayer, harvestNode } from './systems/PlayerSystem.js';
import { updateConveyors, createBeltItem } from './systems/ConveyorSystem.js';
import { updatePads, getVisiblePads, canPayPadRequirements } from './systems/PadSystem.js';
import { syncDrones, updateDrones, getBestConveyorLine } from './systems/DroneSystem.js';
import { updateWorldEvents, generateContract, completeActiveContract } from './systems/EventSystem.js';
import { updateCombatAndHazards, createMapSweepers } from './systems/CombatSystem.js';
import { createInitialWorldProps, updateWorldProps, damageCrate } from './systems/WorldPropsSystem.js';
import { createMapMechanicState, updateMapMechanics } from './systems/MapMechanicsSystem.js';
import { simulateOfflineSession, applyOfflineReport } from './systems/OfflineAfkSystem.js';

export class GameEngine {
  constructor(canvas, minimapCanvas, uiCallbacks = {}) {
    this.uiCallbacks = uiCallbacks;
    this.vfx = new VFXManager();
    this.sound = new SoundManager();
    this.renderer = new Renderer(canvas, minimapCanvas);

    this.time = 0;
    this.lastFrame = performance.now();
    this.running = false;
    this.started = false;
    this.hasExistingSave = false;
    this._isResetting = false;
    this.activeModal = null;
    this.upgradeTab = 'robot';
    this.craftingTab = 'recipes';
    this.focusedMachineId = null;
    this.screenShake = 0;
    this.hitStopTimer = 0;

    // Economy, multi-map, RPG level/talents & crafting state
    this.credits = 0;
    this.lifetimeCredits = 0;
    this.quantumChips = 0;
    this.reboots = 0;
    this.level = 1;
    this.xp = 0;
    this.talentPoints = 0;
    this.talentLevels = {};
    this.shrineBuff = null;
    this.pinnedPadId = null;
    this.collectedRelics = new Set();
    this.customGps = null;
    this.waypointCooldown = 0;

    this.currentMapId = 'terra';
    this.unlockedMaps = new Set(['terra']);
    this.materials = this._defaultMaterials();
    this.craftedRecipes = new Set();
    this.ownedGear = new Set();
    this.equippedGear = { weapon: null, armor: null, utility: null };

    this.unlockedPads = new Set();
    this.padProgress = {};
    this.visiblePads = [];
    this.unlockAnims = new Map();
    this.padWarnCd = 0;

    this.upgradeLevels = this._defaultUpgradeLevels();
    this.afkLevels = this._defaultAfkLevels();
    this.afkSettings = this._defaultAfkSettings();
    this.machineLevels = {};
    this.dropperLevels = {};
    this.techLevels = this._defaultTechLevels();
    this.droneMode = 'balanced';
    this.buyMode = 1;
    this.uiScale = 1.05;
    this.textScale = 1.15;

    this.completedQuests = new Set();
    this.achievements = new Set();
    this.stats = this._defaultStats();

    this.skillCooldowns = { dash: 0, emp: 0, hyperbeam: 0 };
    this.contractRerollCd = 0;

    // World entities across all 4 maps
    this.mapStates = this._createAllMapStates();
    this.player = this._createPlayer();
    this.camera = { x: MAPS.terra.spawn.x, y: MAPS.terra.spawn.y };
    this.drones = [];
    this.beltScroll = 0;
    this.machineFlash = {};
    this.dropperTimers = {};
    this.padTickTimer = 0;
    this.boostedMachineId = null;
    this.glitchedMachines = new Set();

    // Global events & buffs
    this.overclockCharge = 0;
    this.overclockActive = 0;
    this.overclockReady = false;
    this.marketSurge = null;
    this.marketSurgeTimer = 38;
    this.activeContract = null;
    this.contractBuffTimer = 0;
    this.comboMultiplier = 1.0;
    this.comboTimer = 0;

    this.incomeSamples = [];
    this.incomePerSec = 0;
    this.uiSyncTimer = 0;
    this.autoSaveTimer = 0;
    this.lastSaveAt = Date.now();
    this.pendingOffline = null;
    this.pendingLegacyMigration = null;

    this.input = new InputManager(canvas, {
      onUserInteract: () => this.sound.unlock(),
      onTeleportHome: () => this.started && this.teleportHome(),
      onSkillDash: () => this.started && this.triggerDash(),
      onSkillEmp: () => this.started && this.triggerEmpNova(),
      onSkillHyperbeam: () => this.started && this.triggerHyperbeam(),
      onTriggerOverclock: () => this.started && this.activateOverclock(false),
      onToggleModal: (name) => this.started && this.toggleModal(name),
      onCloseModals: () => this.started && this.closeModal(),
      onCanvasTap: (sx, sy) => this.started && this.handleCanvasTap(sx, sy),
    });

    const handleViewportResize = () => this.renderer.resize();
    window.addEventListener('resize', handleViewportResize);
    window.addEventListener('orientationchange', () => {
      handleViewportResize();
      setTimeout(handleViewportResize, 120);
      setTimeout(handleViewportResize, 320);
    });
    window.visualViewport?.addEventListener('resize', handleViewportResize);
    document.addEventListener('visibilitychange', () => {
      this.sound.setHidden(document.hidden);
      if (document.hidden) {
        if (this.started) this.saveGame(true);
      } else {
        this.lastFrame = performance.now();
      }
    });

    this._loadSavedState();
    this.renderer.setTextScale(this.textScale);
    this.vfx.setTextScale(this.textScale);
    this.visiblePads = getVisiblePads(this, this.currentMapId);
    syncDrones(this);
  }

  _defaultMaterials() {
    return {
      alloy: 0,
      circuit: 0,
      quantumCore: 0,
      magmaIngot: 0,
      cryoShard: 0,
      aetherEssence: 0,
      bossCore: 0,
    };
  }

  _defaultUpgradeLevels() {
    return {
      laser: 0,
      shield: 0,
      speed: 0,
      capacity: 0,
      magnet: 0,
      crit: 0,
      skillCore: 0,
      autoBeam: 0,
      droneBoost: 0,
      droneCargo: 0,
      droneScanner: 0,
    };
  }

  _defaultAfkLevels() {
    return {
      afk_core: 0,
      afk_auto_machine: 0,
      afk_auto_blueprint: 0,
      afk_multi_planet: 0,
    };
  }

  _defaultAfkSettings() {
    return {
      autoMachine: true,
      autoBlueprint: true,
      autoMap: true,
    };
  }

  _defaultTechLevels() {
    return {
      starterDrones: 0,
      hyperBelts: 0,
      multiLaser: 0,
      quantumYield: 0,
      goldenVein: 0,
      cloneMastery: 0,
      autoOverclock: 0,
      contractMaster: 0,
      fastBlueprint: 0,
      singularityOverdrive: 0,
    };
  }

  _defaultStats() {
    return {
      itemsMined: 0,
      droneItemsMined: 0,
      itemsSold: 0,
      itemsCloned: 0,
      goldenMined: 0,
      roguesDefeated: 0,
      bossesDefeated: 0,
      contractsDone: 0,
      overclocksTriggered: 0,
      satellitesMined: 0,
      cratesOpened: 0,
      shrinesUsed: 0,
      maxCombo: 1.0,
    };
  }

  _createPlayer() {
    const sp = MAPS[this.currentMapId]?.spawn || MAPS.terra.spawn;
    const maxS = this.getPlayerMaxShield();
    return {
      x: sp.x,
      y: sp.y,
      vx: 0,
      vy: 0,
      angle: Math.PI / 2,
      shield: maxS,
      shieldHitCd: 0,
      shieldFlash: 0,
      repairLockout: 0,
      isChilled: false,
      boostTimer: 0,
      heat: 0,
      onIce: false,
      inThermalVent: false,
      overheated: false,
      cargo: [],
      laserTargets: [],
      combatTargets: [],
      thrusterTimer: 0,
      mineSoundTimer: 0,
      critTickTimer: 0,
      depositCooldown: 0,
      autoBeamTimer: 0,
      dashTimer: 0,
      afterimageTimer: 0,
      hyperbeamTimer: 0,
      orbSpeedTimer: 0,
      onUpgradeTerminal: false,
      terminalHoverTime: 0,
      terminalOpenedOnce: false,
      onWorkshopTerminal: false,
      workshopHoverTime: 0,
      workshopOpenedOnce: false,
    };
  }

  _createNodesForMap(mapId) {
    const cfg = MAPS[mapId];
    return cfg.initialNodes.map((n, idx) => {
      const res = RESOURCES[n.type];
      const isGolden = idx === 8 || idx === 16 || idx === 22;
      return {
        id: `${mapId}_node_${idx}`,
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
        isGolden,
      };
    });
  }

  _createAllMapStates() {
    const out = {};
    for (const mapId of MAP_ORDER) {
      const props = createInitialWorldProps(mapId);
      out[mapId] = {
        nodes: this._createNodesForMap(mapId),
        crates: props.crates,
        shrines: props.shrines,
        crateRespawnTimer: props.crateRespawnTimer,
        sweepers: createMapSweepers(mapId),
        mech: createMapMechanicState(mapId),
        beltItems: [],
        rogueBots: [],
        energyOrbs: [],
        hazards: [],
        projectiles: [],
        turretBeams: [],
        satelliteNode: null,
        satelliteTimeLeft: 0,
        satelliteTimer: 46,
        bossNode: null,
        bossTimeLeft: 0,
        bossTimer: mapId === 'terra' ? 70 : 42,
        energyStormTimer: 54,
        rogueTimer: mapId === 'terra' ? 48 : 30,
        hazardTimer: 3.5,
      };
    }
    return out;
  }

  getCurrentMapConfig() {
    return MAPS[this.currentMapId] || MAPS.terra;
  }

  getCurrentMapState() {
    return this.mapStates[this.currentMapId] || this.mapStates.terra;
  }

  _loadSavedState() {
    const saved = SaveManager.loadRaw();
    if (!saved) return;
    this.hasExistingSave = true;
    this.applySaveData(saved, true);
  }

  applySaveData(data, calcOffline = false) {
    this.credits = Number.isFinite(data.credits) ? data.credits : 0;
    this.lifetimeCredits = Number.isFinite(data.lifetimeCredits) ? data.lifetimeCredits : 0;
    this.quantumChips = Number.isFinite(data.quantumChips) ? data.quantumChips : 0;
    this.reboots = Number.isFinite(data.reboots) ? data.reboots : 0;
    this.level = Number.isFinite(data.level) && data.level >= 1 ? Math.floor(data.level) : 1;
    this.xp = Number.isFinite(data.xp) && data.xp >= 0 ? data.xp : 0;
    this.talentPoints = Number.isFinite(data.talentPoints) && data.talentPoints >= 0 ? Math.floor(data.talentPoints) : 0;
    this.talentLevels = data.talentLevels && typeof data.talentLevels === 'object' ? { ...data.talentLevels } : {};
    this.pinnedPadId = typeof data.pinnedPadId === 'string' ? data.pinnedPadId : null;
    this.collectedRelics = new Set(Array.isArray(data.collectedRelics) ? data.collectedRelics : []);
    this.customGps = null;
    this.waypointCooldown = 0;

    this.unlockedMaps = new Set(
      Array.isArray(data.unlockedMaps) && data.unlockedMaps.length > 0 ? data.unlockedMaps : ['terra']
    );
    this.unlockedMaps.add('terra');
    this.currentMapId = this.unlockedMaps.has(data.currentMapId) ? data.currentMapId : 'terra';

    this.materials = { ...this._defaultMaterials(), ...(data.materials || {}) };
    this.craftedRecipes = new Set(Array.isArray(data.craftedRecipes) ? data.craftedRecipes : []);
    this.ownedGear = new Set(Array.isArray(data.ownedGear) ? data.ownedGear : []);
    this.equippedGear = { weapon: null, armor: null, utility: null, ...(data.equippedGear || {}) };

    this.unlockedPads = new Set(Array.isArray(data.unlockedPads) ? data.unlockedPads : []);
    this.padProgress = data.padProgress && typeof data.padProgress === 'object' ? { ...data.padProgress } : {};
    this.upgradeLevels = { ...this._defaultUpgradeLevels(), ...(data.upgradeLevels || {}) };
    this.afkLevels = { ...this._defaultAfkLevels(), ...(data.afkLevels || {}) };
    this.afkSettings = { ...this._defaultAfkSettings(), ...(data.afkSettings || {}) };
    this.machineLevels = data.machineLevels && typeof data.machineLevels === 'object' ? { ...data.machineLevels } : {};
    this.dropperLevels = data.dropperLevels && typeof data.dropperLevels === 'object' ? { ...data.dropperLevels } : {};
    this.techLevels = { ...this._defaultTechLevels(), ...(data.techLevels || {}) };
    this.droneMode = ['balanced', 'value', 'fast'].includes(data.droneMode) ? data.droneMode : 'balanced';
    this.buyMode = [1, 5, 'max'].includes(data.buyMode) ? data.buyMode : 1;
    this.activeContract = data.activeContract && typeof data.activeContract === 'object' ? { ...data.activeContract } : null;
    this.completedQuests = new Set(Array.isArray(data.completedQuests) ? data.completedQuests : []);
    this.achievements = new Set(Array.isArray(data.achievements) ? data.achievements : []);
    this.stats = { ...this._defaultStats(), ...(data.stats || {}) };

    if (typeof data.soundEnabled === 'boolean') {
      this.sound.setEnabled(data.soundEnabled);
    }
    if (typeof data.bgmEnabled === 'boolean') {
      this.sound.bgmEnabled = data.bgmEnabled; // starts on user gesture in startGame()
    }
    if (Number.isFinite(data.sfxVolume)) {
      this.sound.setSfxVolume(data.sfxVolume);
    }
    if (Number.isFinite(data.bgmVolume)) {
      this.sound.setBgmVolume(data.bgmVolume);
    }
    if (Number.isFinite(data.uiScale)) {
      this.uiScale = Math.max(0.85, Math.min(1.35, data.uiScale));
    }
    if (Number.isFinite(data.textScale)) {
      this.textScale = Math.max(0.85, Math.min(1.5, data.textScale));
      this.renderer.setTextScale(this.textScale);
      this.vfx.setTextScale(this.textScale);
    }
    this.sound.setBiome(this.currentMapId);

    if ((data.version || 1) < 3 && (this.quantumChips > 120 || this.credits > 1e11)) {
      this.pendingLegacyMigration = {
        oldChips: this.quantumChips,
        oldCredits: this.credits,
      };
    }

    this.drones = [];
    this.mapStates = this._createAllMapStates();
    this.player = this._createPlayer();
    this.camera = { x: this.player.x, y: this.player.y };
    syncDrones(this);
    this.visiblePads = getVisiblePads(this, this.currentMapId);

    if (calcOffline && data.savedAt && !this.pendingLegacyMigration) {
      const rawElapsedSec = Math.max(0, (Date.now() - data.savedAt) / 1000);
      const report = simulateOfflineSession(this, rawElapsedSec);
      if (report) {
        this.pendingOffline = report;
      }
    }
  }

  startGame(fresh = false) {
    if (fresh) {
      SaveManager.clear();
      this.credits = 0;
      this.lifetimeCredits = 0;
      this.quantumChips = 0;
      this.reboots = 0;
      this.level = 1;
      this.xp = 0;
      this.talentPoints = 0;
      this.talentLevels = {};
      this.shrineBuff = null;
      this.pinnedPadId = null;
      this.collectedRelics = new Set();
      this.customGps = null;
      this.waypointCooldown = 0;
      this.currentMapId = 'terra';
      this.unlockedMaps = new Set(['terra']);
      this.materials = this._defaultMaterials();
      this.craftedRecipes = new Set();
      this.ownedGear = new Set();
      this.equippedGear = { weapon: null, armor: null, utility: null };
      this.unlockedPads = new Set();
      this.padProgress = {};
      this.upgradeLevels = this._defaultUpgradeLevels();
      this.afkLevels = this._defaultAfkLevels();
      this.afkSettings = this._defaultAfkSettings();
      this.machineLevels = {};
      this.dropperLevels = {};
      this.techLevels = this._defaultTechLevels();
      this.completedQuests = new Set();
      this.achievements = new Set();
      this.stats = this._defaultStats();
      this.activeContract = null;
      this.overclockCharge = 0;
      this.overclockActive = 0;
      this.overclockReady = false;
      this.comboMultiplier = 1.0;
      this.comboTimer = 0;
      this.pendingOffline = null;
      this.pendingLegacyMigration = null;
      this.drones = [];
      this.mapStates = this._createAllMapStates();
      this.player = this._createPlayer();
      this.camera = { x: this.player.x, y: this.player.y };
      this.visiblePads = getVisiblePads(this, 'terra');
      syncDrones(this);
      this.hasExistingSave = false;
    }

    this.started = true;
    this.sound.setBiome(this.currentMapId);
    this.sound.unlock();
    if (this.sound.bgmEnabled) {
      this.sound.setBgmEnabled(true);
    }

    this.uiCallbacks.onGameStarted?.();
    if (this.pendingLegacyMigration) {
      this.uiCallbacks.onLegacyMigration?.(this.pendingLegacyMigration);
    } else if (this.pendingOffline) {
      this.uiCallbacks.onOfflineEarnings?.(this.pendingOffline);
    }
    this.saveGame(true);
    this.emitHUD(true);
  }

  rebalanceLegacySave() {
    this.quantumChips = Math.min(25, Math.max(5, Math.floor(Math.log10(Math.max(10, this.quantumChips)) * 5)));
    this.credits = 500;
    this.lifetimeCredits = 0;
    this.level = Math.max(this.level, 3);
    this.talentPoints = Math.max(this.talentPoints, 2);
    this.unlockedPads.clear();
    this.padProgress = {};
    this.upgradeLevels = this._defaultUpgradeLevels();
    this.afkLevels = this._defaultAfkLevels();
    this.machineLevels = {};
    this.dropperLevels = {};
    this.techLevels = this._defaultTechLevels();
    this.materials = this._defaultMaterials();
    this.craftedRecipes.clear();
    this.ownedGear.clear();
    this.equippedGear = { weapon: null, armor: null, utility: null };
    this.unlockedMaps = new Set(['terra']);
    this.currentMapId = 'terra';
    this.drones = [];
    this.mapStates = this._createAllMapStates();
    this.player = this._createPlayer();
    this.camera = { x: this.player.x, y: this.player.y };
    this.pendingLegacyMigration = null;
    this.visiblePads = getVisiblePads(this, 'terra');
    this.saveGame(true);
    this.closeModal();
    this.toast(`Đã chuyển sang v4.0 cân bằng với ${this.quantumChips} Quantum Chips & 2 Điểm Tài Năng!`, 'purple', 'chip');
    this.emitHUD(true);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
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

    const mapCfg = this.getCurrentMapConfig();
    this.vfx.updateWeather(dt, mapCfg.theme.weather, this.renderer.width, this.renderer.height);

    // Hit-stop micro-freeze for crisp arcade combat feel
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this.vfx.update(dt * 0.25);
      return;
    }

    for (const k of Object.keys(this.skillCooldowns)) {
      if (this.skillCooldowns[k] > 0) this.skillCooldowns[k] = Math.max(0, this.skillCooldowns[k] - dt);
    }
    if (this.contractRerollCd > 0) this.contractRerollCd = Math.max(0, this.contractRerollCd - dt);

    updatePlayer(this, dt);
    updateCombatAndHazards(this, dt);
    updateWorldProps(this, dt);
    updateMapMechanics(this, dt);
    if (this.started) {
      updatePads(this, dt);
    }
    updateDrones(this, dt);
    updateConveyors(this, dt);
    this._updateAllMapNodes(dt);
    updateWorldEvents(this, dt);
    this.vfx.update(dt);

    if (this.started) {
      const camLerp = Math.min(1, dt * 8.5);
      this.camera.x += (this.player.x - this.camera.x) * camLerp;
      this.camera.y += (this.player.y - this.camera.y) * camLerp;
    } else {
      // Gentle scenic pan behind Title Screen
      this.camera.x = Math.cos(this.time * 0.25) * 140;
      this.camera.y = 70 + Math.sin(this.time * 0.22) * 80;
    }

    const cutoff = this.time - 8;
    while (this.incomeSamples.length > 0 && this.incomeSamples[0].t < cutoff) {
      this.incomeSamples.shift();
    }
    const sum = this.incomeSamples.reduce((acc, s) => acc + s.v, 0);
    const windowSpan = Math.min(8, Math.max(1, this.time));
    this.incomePerSec = sum / windowSpan;

    if (this.started) {
      this._checkQuestsAndAchievements();
      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 10) {
        this.autoSaveTimer = 0;
        this.saveGame(true);
      }
    }

    this.uiSyncTimer += dt;
    if (this.uiSyncTimer >= 0.08) {
      this.uiSyncTimer = 0;
      const curState = this.getCurrentMapState();
      this.sound.setAdaptiveState({
        boss: !!(curState.bossNode && curState.bossNode.alive),
        raid: curState.rogueBots.length > 0,
        overclock: this.overclockActive > 0,
        blizzard: this.currentMapId === 'cryo' && (curState.mech?.blizzardActive || 0) > 0,
        brownout: this.getPowerStats().brownout,
      });
      this.emitHUD(false);
    }
  }

  _updateAllMapNodes(dt) {
    const talent = this.getTalentBonuses();
    const goldenChance = 0.08 + (this.techLevels.goldenVein || 0) * 0.06 + talent.goldenChance;
    for (const mapId of this.unlockedMaps) {
      const state = this.mapStates[mapId];
      if (!state) continue;
      const isCurrent = mapId === this.currentMapId;
      for (let i = state.nodes.length - 1; i >= 0; i--) {
        const n = state.nodes[i];
        if (n.hitShake > 0) n.hitShake = Math.max(0, n.hitShake - dt);
        if (n.hitFlash > 0) n.hitFlash = Math.max(0, n.hitFlash - dt);

        if (!n.alive) {
          if (n.isEvent) {
            state.nodes.splice(i, 1);
            continue;
          }
          n.respawnTimer -= dt;
          if (n.respawnTimer <= 0) {
            const res = RESOURCES[n.type];
            n.alive = true;
            n.hp = res.hp;
            n.maxHp = res.hp;
            n.isGolden = Math.random() < goldenChance;
            if (isCurrent) {
              this.vfx.spawnRing(n.x, n.y, n.isGolden ? '#fde047' : res.color, n.radius + 12);
            }
          }
        }
      }
    }
  }

  // ---- Engineer Leveling & Talent Tree ----

  getXpNeeded() {
    return getXpForLevel(this.level);
  }

  getTalentBonuses() {
    const b = {
      laserMult: 1,
      bossMult: 1,
      shieldOnKill: 0,
      empMult: 1,
      cdReduction: 0,
      critChance: 0,
      critPower: 0,
      powerSave: 0,
      machineBonus: 0,
      cloneBonus: 0,
      droneSpeedBonus: 0,
      turretMult: 1,
      glitchResist: 0,
      matBonus: 0,
      goldenChance: 0,
      goldenValBonus: 0,
      speedMult: 1,
      magnetBonus: 0,
      shrineDurMult: 1,
      xpMult: 1,
    };

    for (const t of TALENTS) {
      const lv = this.talentLevels[t.id] || 0;
      if (lv <= 0 || !t.effect) continue;
      const e = t.effect(lv);
      if (e.laserMult) b.laserMult *= e.laserMult;
      if (e.bossMult) b.bossMult *= e.bossMult;
      if (e.shieldOnKill) b.shieldOnKill += e.shieldOnKill;
      if (e.empMult) b.empMult *= e.empMult;
      if (e.cdReduction) b.cdReduction += e.cdReduction;
      if (e.critChance) b.critChance += e.critChance;
      if (e.critPower) b.critPower += e.critPower;
      if (e.powerSave) b.powerSave += e.powerSave;
      if (e.machineBonus) b.machineBonus += e.machineBonus;
      if (e.cloneBonus) b.cloneBonus += e.cloneBonus;
      if (e.droneSpeedBonus) b.droneSpeedBonus += e.droneSpeedBonus;
      if (e.turretMult) b.turretMult *= e.turretMult;
      if (e.glitchResist) b.glitchResist = Math.min(0.85, b.glitchResist + e.glitchResist);
      if (e.matBonus) b.matBonus += e.matBonus;
      if (e.goldenChance) b.goldenChance += e.goldenChance;
      if (e.goldenValBonus) b.goldenValBonus += e.goldenValBonus;
      if (e.speedMult) b.speedMult *= e.speedMult;
      if (e.magnetBonus) b.magnetBonus += e.magnetBonus;
      if (e.shrineDurMult) b.shrineDurMult *= e.shrineDurMult;
      if (e.xpMult) b.xpMult *= e.xpMult;
    }
    return b;
  }

  addXp(baseAmount) {
    if (!this.started || baseAmount <= 0) return;
    const talent = this.getTalentBonuses();
    const gear = this.getGearBonuses();
    const gain = Math.max(1, Math.round(baseAmount * talent.xpMult * (1 + gear.xpBonus)));
    this.xp += gain;

    let leveled = false;
    while (this.xp >= getXpForLevel(this.level)) {
      this.xp -= getXpForLevel(this.level);
      this.level += 1;
      this.talentPoints += 1;
      leveled = true;
    }

    if (leveled) {
      this.player.shield = this.getPlayerMaxShield();
      this.sound.playLevelUp();
      this.screenShake = Math.max(this.screenShake, 7);
      this.vfx.spawnRing(this.player.x, this.player.y, '#fde047', 110);
      this.vfx.spawnBurst(this.player.x, this.player.y, '#38bdf8', 22);
      this.vfx.playFx('levelUp', this.player.x, this.player.y + 18, { text: 'LEVEL UP!', scale: 1.4, speed: 1.2 });
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 36, `LEVEL UP! Lv.${this.level}`, '#fde047', 16);
      this.toast(`Lên cấp Kỹ Sư Lv.${this.level}! Nhận +1 Điểm Tài Năng (nhấn [T] để cộng)!`, 'gold', 'talent');
      this.saveGame(true);
      this.emitHUD(true);
    }
  }

  buyTalent(talentId) {
    const t = TALENTS.find((x) => x.id === talentId);
    if (!t || this.talentPoints <= 0) return false;
    const lv = this.talentLevels[talentId] || 0;
    if (lv >= t.maxLevel) return false;

    this.talentPoints -= 1;
    this.talentLevels[talentId] = lv + 1;
    this.sound.playUnlock();
    this.vfx.spawnRing(this.player.x, this.player.y, '#fbbf24', 65);
    this.toast(`Nâng Tài Năng: ${t.name} (Lv.${lv + 1}/${t.maxLevel})!`, 'gold', t.icon);
    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  resetTalents() {
    let refunded = 0;
    for (const [id, lv] of Object.entries(this.talentLevels)) {
      if (lv > 0) {
        refunded += lv;
        this.talentLevels[id] = 0;
      }
    }
    if (refunded <= 0) return false;
    this.talentPoints += refunded;
    this.sound.playDeposit();
    this.toast(`Đã hoàn trả ${refunded} Điểm Tài Năng! Tự do xây lại nhánh mới.`, 'info', 'refresh');
    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  pinPad(padId) {
    if (this.pinnedPadId === padId) {
      this.pinnedPadId = null;
      this.toast('Đã bỏ ghim GPS Bản Thiết Kế.', 'info', 'compass');
    } else {
      this.pinnedPadId = padId;
      this.toast('Đã ghim GPS dẫn đường tới công trình đã chọn!', 'gold', 'compass');
    }
    this.sound.playDeposit();
    this.emitHUD(true);
  }

  toggleBgm() {
    this.sound.setBgmEnabled(!this.sound.bgmEnabled);
    this.saveGame(true);
    this.emitHUD(true);
  }

  setUiScale(val) {
    const clamped = Math.max(0.85, Math.min(1.35, Number(val) || 1.0));
    this.uiScale = Math.round(clamped * 100) / 100;
  }

  setTextScale(val) {
    const clamped = Math.max(0.85, Math.min(1.5, Number(val) || 1.0));
    this.textScale = Math.round(clamped * 100) / 100;
    this.renderer.setTextScale(this.textScale);
    this.vfx.setTextScale(this.textScale);
  }

  // ---- Multi-Map Warp ----

  warpToMap(mapId) {
    if (!MAPS[mapId] || !this.unlockedMaps.has(mapId)) return false;
    if (this.currentMapId === mapId) {
      this.closeModal();
      return true;
    }
    this.currentMapId = mapId;
    const cfg = MAPS[mapId];
    this.player.x = cfg.spawn.x;
    this.player.y = cfg.spawn.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.isChilled = false;
    this.player.onIce = false;
    this.player.inThermalVent = false;
    this.player.heat = 0;
    this.customGps = null;
    this.camera.x = cfg.spawn.x;
    this.camera.y = cfg.spawn.y;
    this.visiblePads = getVisiblePads(this, mapId);
    this.sound.setBiome(mapId);

    this.sound.playWarp();
    this.vfx.spawnRing(this.player.x, this.player.y, cfg.theme.accent, 110);
    this.vfx.spawnBurst(this.player.x, this.player.y, cfg.theme.accent, 22);
    this.vfx.playFx(mapId === 'cryo' ? 'frostNova' : 'manaBurst', this.player.x, this.player.y + 12, {
      palette: mapId === 'volcano' ? 'fire' : mapId === 'aether' ? 'gold' : mapId === 'cryo' ? 'ice' : 'cyber',
      scale: 1.45,
      speed: 1.4,
    });
    this.toast(`Đã dịch chuyển tới ${cfg.viName}!`, 'info', cfg.icon);
    this.closeModal();
    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  // ---- World Relics, Waypoint Fast Travel & Minimap GPS ----

  getMapRelicCount(mapId = this.currentMapId) {
    const relics = WORLD_FEATURES[mapId]?.relics || [];
    let count = 0;
    for (const r of relics) {
      if (this.collectedRelics.has(r.id)) count++;
    }
    return count;
  }

  hasMapRelicBonus(mapId = this.currentMapId) {
    return this.getMapRelicCount(mapId) >= 3;
  }

  teleportToWaypoint(wpId) {
    if (!this.started) return false;
    const feat = WORLD_FEATURES[this.currentMapId];
    const wp = feat?.waypoints?.find((w) => w.id === wpId);
    if (!wp) return false;
    if (wp.zone > 0 && !this.isZoneUnlocked(wp.zone, this.currentMapId)) {
      this.sound.playError();
      this.toast(`Cần mở khóa Khu ${wp.zone} trước khi dùng trạm dịch chuyển này!`, 'danger', 'lock');
      return false;
    }
    if (this.waypointCooldown > 0) {
      this.sound.playError();
      this.toast(`Trạm Dịch Chuyển đang hồi (${Math.ceil(this.waypointCooldown)}s)!`, 'info', 'compass');
      return false;
    }

    const prevX = this.player.x;
    const prevY = this.player.y;
    this.player.x = wp.x;
    this.player.y = wp.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.waypointCooldown = 5.0;
    this.sound.playWarp();
    this.vfx.playFx('manaBurst', prevX, prevY, { palette: 'cyber', scale: 1.1, speed: 1.5 });
    this.vfx.playFx('manaBurst', wp.x, wp.y, { palette: 'cyber', scale: 1.35, speed: 1.4 });
    this.vfx.spawnRing(wp.x, wp.y, '#38bdf8', 75);
    this.vfx.spawnFloatingText(wp.x, wp.y - 28, `DỊCH CHUYỂN: ${wp.label}`, '#38bdf8', 13);
    this.toast(`Đã dịch chuyển nhanh tới ${wp.label}!`, 'info', 'compass');
    if (this.activeModal === 'maps') this.closeModal();
    this.emitHUD(true);
    return true;
  }

  setCustomGps(wx, wy) {
    if (!this.started) return false;
    this.customGps = { mapId: this.currentMapId, x: Math.round(wx), y: Math.round(wy) };
    this.sound.playDeposit();
    this.vfx.spawnRing(wx, wy, '#38bdf8', 56);
    this.toast('Đã cắm cờ GPS trên bản đồ! Đi theo mũi tên chỉ đường.', 'info', 'compass');
    this.emitHUD(true);
    return true;
  }

  // ---- Power Grid (MW) ----

  getPowerStats() {
    const talent = this.getTalentBonuses();
    let capacity = 30 + (this.techLevels.fastBlueprint ? 40 : 0);
    let rawUsed = 0;

    for (const st of Object.values(SUPPORT_STRUCTURES)) {
      if (!this.unlockedPads.has(st.id)) continue;
      if (st.powerGen) capacity += st.powerGen;
      if (st.powerDraw) rawUsed += st.powerDraw;
    }
    for (const m of Object.values(MACHINES)) {
      if (this.unlockedPads.has(m.id) && m.powerDraw) rawUsed += m.powerDraw;
    }
    for (const d of Object.values(DROPPERS)) {
      if (this.unlockedPads.has(d.id) && d.powerDraw) rawUsed += d.powerDraw;
    }
    for (const dr of Object.values(DRONE_CONFIGS)) {
      if (this.unlockedPads.has(dr.id) && dr.powerDraw) rawUsed += dr.powerDraw;
    }

    const used = Math.max(0, Math.round(rawUsed * (1 - talent.powerSave)));
    const brownout = used > capacity;
    const efficiency = brownout ? Math.max(0.45, capacity / used) : 1.0;
    return { used, capacity, brownout, efficiency };
  }

  getPowerEfficiency() {
    return this.getPowerStats().efficiency;
  }

  // ---- Materials, Crafting & Equippable Gear ----

  addMaterial(matId, qty = 1) {
    if (!MATERIALS[matId] || qty <= 0) return;
    this.materials[matId] = (this.materials[matId] || 0) + qty;
  }

  getMaterialDropMultiplier() {
    const gear = this.getGearBonuses();
    const talent = this.getTalentBonuses();
    let m = 1 + (this.techLevels.quantumYield || 0) * 0.2 + gear.matBonus + talent.matBonus;
    if (this.unlockedPads.has('alloy_lab')) m *= 1.35;
    if (this.shrineBuff?.id === 'materials') m *= 2.0;
    return m;
  }

  getGearBonuses() {
    const b = {
      laserMult: 1,
      extraBeams: 0,
      bossMult: 1,
      critBonus: 0,
      shieldBonus: 0,
      regenMult: 1,
      flatRegen: 0,
      lavaImmune: false,
      frostImmune: false,
      laserResist: 0,
      speedMult: 1,
      dashCdMult: 1,
      matBonus: 0,
      magnetBonus: 0,
      ocChargeMult: 1,
      empMult: 1,
      incomeMult: 1,
      xpBonus: 0,
    };
    for (const gearId of Object.values(this.equippedGear)) {
      if (!gearId) continue;
      const g = GEAR_MODULES.find((x) => x.id === gearId);
      if (!g || !g.stats) continue;
      const s = g.stats;
      if (s.laserMult) b.laserMult *= s.laserMult;
      if (s.extraBeams) b.extraBeams += s.extraBeams;
      if (s.bossMult) b.bossMult *= s.bossMult;
      if (s.critBonus) b.critBonus += s.critBonus;
      if (s.shieldBonus) b.shieldBonus += s.shieldBonus;
      if (s.regenMult) b.regenMult *= s.regenMult;
      if (s.flatRegen) b.flatRegen += s.flatRegen;
      if (s.lavaImmune) b.lavaImmune = true;
      if (s.frostImmune) b.frostImmune = true;
      if (s.laserResist) b.laserResist = Math.min(0.8, b.laserResist + s.laserResist);
      if (s.speedMult) b.speedMult *= s.speedMult;
      if (s.dashCdMult) b.dashCdMult *= s.dashCdMult;
      if (s.matBonus) b.matBonus += s.matBonus;
      if (s.magnetBonus) b.magnetBonus += s.magnetBonus;
      if (s.ocChargeMult) b.ocChargeMult *= s.ocChargeMult;
      if (s.empMult) b.empMult *= s.empMult;
      if (s.incomeMult) b.incomeMult *= s.incomeMult;
      if (s.xpBonus) b.xpBonus += s.xpBonus;
    }
    return b;
  }

  canAffordRecipe(recipe) {
    if (recipe.oneTime && this.craftedRecipes.has(recipe.id)) return false;
    if (this.credits < (recipe.credits || 0)) return false;
    for (const [matId, qty] of Object.entries(recipe.materials || {})) {
      if ((this.materials[matId] || 0) < qty) return false;
    }
    return true;
  }

  craftKeyRecipe(recipeId) {
    const rec = KEY_RECIPES.find((r) => r.id === recipeId);
    if (!rec || !this.canAffordRecipe(rec)) return false;

    this.credits = Math.max(0, this.credits - (rec.credits || 0));
    for (const [matId, qty] of Object.entries(rec.materials || {})) {
      this.materials[matId] = Math.max(0, (this.materials[matId] || 0) - qty);
    }

    if (rec.oneTime) this.craftedRecipes.add(rec.id);

    if (rec.unlocksMap) {
      this.unlockedMaps.add(rec.unlocksMap);
      this.addXp(85);
      this.sound.playWarp();
      this.toast(`Đã mở khóa ${MAPS[rec.unlocksMap].viName}! Bấm [Tab] Bản Đồ để dịch chuyển!`, 'purple', rec.icon);
    } else if (rec.consumable === 'shield_oc') {
      this.player.shield = this.getPlayerMaxShield();
      this.addOverclockCharge(40);
      this.sound.playOverclock();
      this.toast('Đã sạc đầy 100% Khiên & +40% Overclock!', 'success', 'battery');
    } else {
      this.addXp(90);
      this.sound.playCraft();
      this.toast(`Chế tạo thành công ${rec.name}!`, 'gold', rec.icon);
    }

    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  canAffordGear(gear) {
    if (this.ownedGear.has(gear.id)) return false;
    if (this.credits < (gear.credits || 0)) return false;
    for (const [matId, qty] of Object.entries(gear.materials || {})) {
      if ((this.materials[matId] || 0) < qty) return false;
    }
    return true;
  }

  craftGearModule(gearId) {
    const g = GEAR_MODULES.find((x) => x.id === gearId);
    if (!g || !this.canAffordGear(g)) return false;

    this.credits = Math.max(0, this.credits - (g.credits || 0));
    for (const [matId, qty] of Object.entries(g.materials || {})) {
      this.materials[matId] = Math.max(0, (this.materials[matId] || 0) - qty);
    }

    this.ownedGear.add(g.id);
    this.equippedGear[g.slot] = g.id;
    this.player.shield = Math.min(this.getPlayerMaxShield(), this.player.shield + (g.stats?.shieldBonus || 0));
    this.addXp(55);

    this.sound.playCraft();
    this.vfx.spawnRing(this.player.x, this.player.y, '#fde047', 65);
    this.vfx.playFx('collectBurst', this.player.x, this.player.y, { palette: 'gold', scale: 1.35, speed: 1.35 });
    this.toast(`Đã chế tạo & trang bị: ${g.name} (+55 XP)!`, 'gold', g.icon);
    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  equipGearModule(gearId) {
    const g = GEAR_MODULES.find((x) => x.id === gearId);
    if (!g || !this.ownedGear.has(gearId)) return false;
    if (this.equippedGear[g.slot] === gearId) {
      this.equippedGear[g.slot] = null;
    } else {
      this.equippedGear[g.slot] = gearId;
    }
    this.player.shield = Math.min(this.getPlayerMaxShield(), this.player.shield);
    this.sound.playDeposit();
    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  canCraftAnything() {
    return (
      KEY_RECIPES.some((r) => r.oneTime && this.canAffordRecipe(r)) ||
      GEAR_MODULES.some((g) => this.canAffordGear(g))
    );
  }

  // ---- Active Robot Skills ----

  getSkillCooldownScale() {
    const talent = this.getTalentBonuses();
    return Math.max(0.38, 1 - (this.upgradeLevels.skillCore || 0) * 0.05 - talent.cdReduction);
  }

  getSkillMaxCooldown(skill) {
    const base = { dash: 4.5, emp: 10.0, hyperbeam: 18.0 }[skill] || 5;
    const gear = this.getGearBonuses();
    const extra = skill === 'dash' ? gear.dashCdMult : 1;
    return base * this.getSkillCooldownScale() * extra;
  }

  triggerDash() {
    if (!this.started || this.activeModal || this.skillCooldowns.dash > 0 || this.player.repairLockout > 0) return false;
    this.sound.unlock();
    this.skillCooldowns.dash = this.getSkillMaxCooldown('dash');
    this.player.dashTimer = 0.62;
    this.player.afterimageTimer = 0;
    this.sound.playDash();
    this.vfx.spawnRing(this.player.x, this.player.y, '#38bdf8', 58);
    this.vfx.spawnBurst(this.player.x, this.player.y, '#7dd3fc', 12);
    this.vfx.playFx('hitSpark', this.player.x, this.player.y, {
      palette: 'cyber',
      angle: this.player.angle + Math.PI,
      scale: 1.35,
      speed: 1.45,
    });
    return true;
  }

  triggerEmpNova() {
    if (!this.started || this.activeModal || this.skillCooldowns.emp > 0 || this.player.repairLockout > 0) return false;
    this.sound.unlock();
    this.skillCooldowns.emp = this.getSkillMaxCooldown('emp');

    const mapId = this.currentMapId;
    const state = this.getCurrentMapState();
    const gear = this.getGearBonuses();
    const talent = this.getTalentBonuses();
    const isCryoIceEmp = mapId === 'cryo' && !!this.player.onIce;
    const empRadius = (this.getPlayerMagnetRange() + 115) * (isCryoIceEmp ? 1.5 : 1.0);
    const skillMult = (1 + (this.upgradeLevels.skillCore || 0) * 0.14) * gear.empMult * talent.empMult;
    const empDamage = this.getPlayerLaserPower() * 2.8 * skillMult;
    const maxCargo = this.getPlayerCapacity();
    const armorBreakMult = (state.mech?.bossArmorBreakTimer || 0) > 0 ? 1.4 : 1.0;
    const aetherRelicBossMult = this.hasMapRelicBonus('aether') ? 1.15 : 1.0;

    let hits = 0;
    let clearedBullets = 0;
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      if (dist(this.player.x, this.player.y, p.x, p.y) <= empRadius + 25) {
        this.vfx.spawnSpark(p.x, p.y, '#38bdf8', 4, 80, 0.2);
        state.projectiles.splice(i, 1);
        clearedBullets++;
      }
    }

    for (const cr of state.crates || []) {
      if (!cr.alive) continue;
      if (dist(this.player.x, this.player.y, cr.x, cr.y) <= empRadius + cr.radius) {
        damageCrate(this, cr, empDamage * 1.4, mapId);
        hits++;
      }
    }

    for (const node of state.nodes) {
      if (!node.alive) continue;
      if (node.zone > 0 && !this.isZoneUnlocked(node.zone, mapId)) continue;
      if (dist(this.player.x, this.player.y, node.x, node.y) <= empRadius + node.radius) {
        const bossMult = node.isBoss
          ? (1 + (this.techLevels.singularityOverdrive || 0) * 0.15) *
            gear.bossMult *
            talent.bossMult *
            armorBreakMult *
            aetherRelicBossMult
          : 1;
        node.hp -= empDamage * bossMult;
        node.hitShake = 0.25;
        node.hitFlash = 0.16;
        hits++;
        this.vfx.spawnBurst(node.x, node.y, '#38bdf8', 8);
        if (node.hp <= 0) {
          harvestNode(this, node, this.player, maxCargo, false, mapId);
        }
      }
    }

    let frozenCount = 0;
    for (const bot of state.rogueBots) {
      if (bot.hp <= 0) continue;
      if (dist(this.player.x, this.player.y, bot.x, bot.y) <= empRadius + 30) {
        bot.hp -= empDamage * 2.2;
        bot.hitFlash = 0.2;
        if (isCryoIceEmp && bot.hp > 0) {
          bot.frozenTimer = Math.max(bot.frozenTimer || 0, 2.5);
          frozenCount++;
        }
        hits++;
        this.vfx.spawnBurst(bot.x, bot.y, isCryoIceEmp ? '#67e8f9' : '#fb7185', 10);
        if (bot.hp <= 0) {
          this.onRogueDefeated(bot, 'emp', mapId);
        }
      }
    }

    if (isCryoIceEmp) {
      this.sound.playIceEmp();
    } else {
      this.sound.playEmp();
    }
    this.screenShake = Math.max(this.screenShake, 8);
    this.vfx.spawnRing(this.player.x, this.player.y, isCryoIceEmp ? '#67e8f9' : '#38bdf8', empRadius);
    this.vfx.spawnRing(this.player.x, this.player.y, '#c084fc', empRadius * 0.65);
    if (isCryoIceEmp) {
      this.vfx.playFx('frostNova', this.player.x, this.player.y + 12, { palette: 'ice', scale: 1.8, speed: 1.3 });
    } else {
      this.vfx.playFx('plasmaExplosion', this.player.x, this.player.y, { palette: 'electric', scale: 1.85, speed: 1.4 });
    }
    this.vfx.playFx('empBlast', this.player.x, this.player.y + 12, { scale: isCryoIceEmp ? 1.7 : 1.45, speed: 1.55 });
    const msg =
      isCryoIceEmp
        ? frozenCount > 0
          ? `CRYO EMP ĐÓNG BĂNG ${frozenCount} BOT!`
          : 'CRYO EMP (+50% PHẠM VI)!'
        : clearedBullets > 0
          ? `EMP NOVA (phá ${clearedBullets} đạn)!`
          : hits > 0
            ? `EMP NOVA (${hits} mục tiêu)!`
            : 'EMP NOVA!';
    this.vfx.spawnFloatingText(this.player.x, this.player.y - 30, msg, isCryoIceEmp ? '#67e8f9' : '#38bdf8', 14);
    return true;
  }

  triggerHyperbeam() {
    if (!this.started || this.activeModal || this.skillCooldowns.hyperbeam > 0 || this.player.repairLockout > 0) return false;
    this.sound.unlock();
    this.skillCooldowns.hyperbeam = this.getSkillMaxCooldown('hyperbeam');
    this.player.hyperbeamTimer = 6.5 + (this.upgradeLevels.skillCore || 0) * 0.4;
    this.sound.playHyperbeam();
    this.screenShake = Math.max(this.screenShake, 5);
    this.vfx.spawnRing(this.player.x, this.player.y, '#fde047', 95);
    this.vfx.spawnBurst(this.player.x, this.player.y, '#fde047', 16);
    this.vfx.playFx('thunderclap', this.player.x, this.player.y + 16, { palette: 'gold', scale: 1.35, speed: 1.45 });
    this.vfx.spawnFloatingText(this.player.x, this.player.y - 32, 'HYPERBEAM OVERDRIVE!', '#fde047', 14);
    return true;
  }

  activateOverclock(fromAuto = false) {
    if (!this.started || this.overclockActive > 0 || this.overclockCharge < 100) return false;
    this.sound.unlock();
    const dur = this.getOverclockDuration();
    this.overclockActive = dur;
    this.overclockReady = false;
    this.stats.overclocksTriggered += 1;
    this.sound.playOverclock();
    this.screenShake = Math.max(this.screenShake, 8);
    this.vfx.spawnRing(this.player.x, this.player.y, '#fbbf24', 135);
    this.vfx.playFx('manaBurst', this.player.x, this.player.y + 10, { palette: 'gold', scale: 1.6, speed: 1.3 });
    this.vfx.playFx('thunderclap', this.player.x, this.player.y + 16, { palette: 'fire', scale: 1.4, speed: 1.35 });
    const mult = this.getOverclockMultiplier();
    this.toast(
      `${fromAuto ? 'AUTO ' : 'SUPER '}OVERCLOCK x${mult.toFixed(2)}! Tốc độ & Giá trị bùng nổ trong ${dur}s!`,
      'gold',
      'fire'
    );
    this.emitHUD(true);
    return true;
  }

  // ---- Event Callbacks ----

  clearSatelliteEvent(mapId = this.currentMapId) {
    const st = this.mapStates[mapId];
    if (!st) return;
    st.satelliteNode = null;
    st.satelliteTimeLeft = 0;
  }

  clearBossEvent(mapId = this.currentMapId) {
    const st = this.mapStates[mapId];
    if (!st) return;
    st.bossNode = null;
    st.bossTimeLeft = 0;
  }

  onBossDefeated(node, collected, mapId = this.currentMapId) {
    this.stats.bossesDefeated = (this.stats.bossesDefeated || 0) + 1;
    this.onContractProgress('golden', 1);

    const talent = this.getTalentBonuses();
    if (talent.shieldOnKill > 0) {
      this.player.shield = Math.min(this.getPlayerMaxShield(), this.player.shield + talent.shieldOnKill * 2);
    }

    const bossCoresDropped = mapId === 'aether' ? 3 : mapId === 'cryo' ? 2 : 1;
    this.addMaterial('bossCore', bossCoresDropped);

    const hiZone = this.getHighestUnlockedZone('terra');
    const baseBonus =
      mapId === 'aether'
        ? 380000000
        : mapId === 'cryo'
          ? 45000000
          : mapId === 'volcano'
            ? 650000
            : [400, 400, 9500, 220000, 16000000][hiZone] || 400;
    const reward = Math.floor(baseBonus * this.getGlobalCreditMultiplier(false));
    this.addCredits(reward, false);
    this.addOverclockCharge(45);
    this.addXp(mapId === 'aether' ? 240 : mapId === 'cryo' ? 190 : 150);

    let chipNote = '';
    if (mapId !== 'terra' || hiZone >= 3) {
      const gainedChips = mapId === 'aether' ? 2 : 1;
      this.quantumChips += gainedChips;
      chipNote = ` +${gainedChips} QC!`;
    }

    this.hitStopTimer = 0.06;
    this.sound.playReboot();
    this.screenShake = Math.max(this.screenShake, 12);
    if (mapId === this.currentMapId) {
      this.vfx.spawnBurst(node.x, node.y, node.color || '#f97316', 36);
      this.vfx.spawnRing(node.x, node.y, '#fde047', 140);
      this.vfx.playFx('plasmaExplosion', node.x, node.y, {
        palette: mapId === 'aether' ? 'gold' : mapId === 'cryo' ? 'ice' : 'fire',
        scale: 2.3,
        speed: 1.05,
      });
      this.vfx.playFx('coinDrop', node.x, node.y + 12, { scale: 1.5, speed: 1.2 });
      this.vfx.spawnFloatingText(
        node.x,
        node.y - 24,
        `BOSS HẠ GỤC! +${bossCoresDropped} Lõi Boss +${formatMoney(reward)}${chipNote}`,
        '#fde047',
        15
      );
    }
    this.toast(
      `Hạ gục ${node.bossName || 'Sector Boss'}! +${bossCoresDropped} Lõi Boss, +${formatMoney(reward)}${chipNote}`,
      'gold',
      'bossCore'
    );
    this.clearBossEvent(mapId);
    this.saveGame(true);
    this.emitHUD(true);
  }

  addOverclockCharge(amount) {
    if (this.overclockActive > 0) return;
    const gear = this.getGearBonuses();
    const capBoost = (this.unlockedPads.has('capacitor_1') ? 1.3 : 1.0) * gear.ocChargeMult;
    const wasReady = this.overclockCharge >= 100;
    this.overclockCharge = Math.min(100, this.overclockCharge + amount * capBoost);
    if (this.overclockCharge >= 100 && !wasReady) {
      this.overclockReady = true;
      if ((this.techLevels.autoOverclock || 0) > 0) {
        this.activateOverclock(true);
      } else {
        this.sound.playSatellite();
        this.toast(
          `OVERCLOCK SẴN SÀNG! Nhấn [F] hoặc bấm thanh Overclock để kích hoạt x${this.getOverclockMultiplier().toFixed(2)}!`,
          'gold',
          'fire'
        );
      }
    }
  }

  bumpCombo(amount) {
    this.comboMultiplier = Math.min(1.5, this.comboMultiplier + amount);
    this.comboTimer = 6.0;
    if (this.comboMultiplier > (this.stats.maxCombo || 1)) {
      this.stats.maxCombo = Number(this.comboMultiplier.toFixed(2));
    }
  }

  collectEnergyOrb(orb) {
    const mapId = this.currentMapId;
    const hiZone = this.getHighestUnlockedZone('terra');
    const zoneCash =
      mapId === 'aether'
        ? 28000000
        : mapId === 'cryo'
          ? 3500000
          : mapId === 'volcano'
            ? 65000
            : [48, 48, 950, 22000, 1500000][hiZone] || 48;
    const reward = Math.floor(zoneCash * this.getGlobalCreditMultiplier(false));
    this.addCredits(reward, false);
    this.addOverclockCharge(14);
    this.addXp(14);
    this.player.orbSpeedTimer = 4.0;
    this.player.shield = Math.min(this.getPlayerMaxShield(), this.player.shield + 20);
    this.bumpCombo(0.08);
    this.sound.playCollect();
    this.vfx.spawnBurst(orb.x, orb.y, '#38bdf8', 14);
    this.vfx.playFx('collectBurst', orb.x, orb.y, { palette: 'cyber', scale: 1.1, speed: 1.45 });
    this.vfx.spawnFloatingText(orb.x, orb.y - 16, `+${formatMoney(reward)} +20 HP`, '#7dd3fc', 13);
  }

  onRogueDefeated(bot, source, mapId = this.currentMapId) {
    if (bot.defeated) return;
    bot.defeated = true;
    this.stats.roguesDefeated = (this.stats.roguesDefeated || 0) + 1;
    this.onContractProgress('rogue', 1);

    const talent = this.getTalentBonuses();
    if (talent.shieldOnKill > 0) {
      this.player.shield = Math.min(this.getPlayerMaxShield(), this.player.shield + talent.shieldOnKill);
    }

    const hiZone = this.getHighestUnlockedZone('terra');
    const baseBounty =
      mapId === 'aether'
        ? 45000000
        : mapId === 'cryo'
          ? 6200000
          : mapId === 'volcano'
            ? 125000
            : [85, 85, 1900, 46000, 3200000][hiZone] || 85;
    const bounty = Math.floor(baseBounty * this.getGlobalCreditMultiplier(false));
    this.addCredits(bounty, false);
    this.addOverclockCharge(16);
    this.addXp(28);
    this.bumpCombo(0.1);

    const matId =
      mapId === 'aether'
        ? 'aetherEssence'
        : mapId === 'cryo'
          ? 'cryoShard'
          : mapId === 'volcano'
            ? 'magmaIngot'
            : hiZone >= 2
              ? 'circuit'
              : 'alloy';
    this.addMaterial(matId, 2);

    const line = getBestConveyorLine(this, mapId);
    if (
      (source === 'player' || source === 'emp') &&
      mapId === this.currentMapId &&
      this.player.cargo.length < this.getPlayerCapacity()
    ) {
      this.player.cargo.push({ type: 'glitch_core', golden: false });
      this.vfx.spawnArcOrb(bot.x, bot.y, this.player.x, this.player.y - 8, '#fb7185', 0.28);
    } else {
      this.spawnBeltItem(line.id, 'glitch_core', line.startX + 6, { mapId });
    }

    if (mapId === this.currentMapId) {
      this.sound.playRogueExplode();
      this.screenShake = Math.max(this.screenShake, 5);
      this.vfx.spawnBurst(bot.x, bot.y, '#fb7185', 22);
      this.vfx.spawnRing(bot.x, bot.y, '#fde047', 68);
      this.vfx.playFx('plasmaExplosion', bot.x, bot.y, {
        palette: mapId === 'aether' ? 'gold' : mapId === 'cryo' ? 'arcane' : 'fire',
        scale: 1.15,
        speed: 1.45,
      });
      this.vfx.spawnFloatingText(
        bot.x,
        bot.y - 18,
        `+${formatMoney(bounty)} +2 ${MATERIALS[matId].short}`,
        '#fb7185',
        14
      );
    }
  }

  onItemSold(item) {
    this.stats.itemsSold += 1;
    this.onContractProgress('sell_any', 1);
    if (item.tier >= 2) this.onContractProgress('sell_tier2', 1);
    if (this.overclockActive > 0) this.onContractProgress('overclock_sell', 1);
  }

  onContractProgress(kind, amount) {
    const c = this.activeContract;
    if (!c || c.kind !== kind) return;
    c.progress = Math.min(c.target, (c.progress || 0) + amount);
    if (c.progress >= c.target) {
      completeActiveContract(this);
    }
  }

  rerollContract() {
    if (this.contractRerollCd > 0) return false;
    this.contractRerollCd = 5;
    this.activeContract = generateContract(this);
    this.sound.playDeposit();
    this.toast('Đã đổi sang Hợp đồng Khẩn cấp mới!', 'info', 'contract');
    this.emitHUD(true);
    return true;
  }

  // ---- Stats & Formula Helpers ----

  isZoneUnlocked(zoneId, mapId = this.currentMapId) {
    const cfg = MAPS[mapId];
    if (!cfg) return false;
    const z = cfg.zones.find((item) => item.id === zoneId);
    if (!z) return false;
    return z.unlockedByDefault || (z.gatePadId && this.unlockedPads.has(z.gatePadId));
  }

  getHighestUnlockedZone(mapId = this.currentMapId) {
    const cfg = MAPS[mapId];
    if (!cfg) return 1;
    let highest = 1;
    for (const z of cfg.zones) {
      if (this.isZoneUnlocked(z.id, mapId)) highest = Math.max(highest, z.id);
    }
    return highest;
  }

  isLineUnlocked(lineId) {
    const line = CONVEYOR_LINES.find((l) => l.id === lineId);
    if (!line) return false;
    if (!this.unlockedMaps.has(line.mapId || 'terra')) return false;
    return line.unlockedByDefault || (line.unlockPadId && this.unlockedPads.has(line.unlockPadId));
  }

  getAGIStage() {
    if (this.unlockedPads.has('agi_stage_3')) return 3;
    if (this.unlockedPads.has('agi_stage_2')) return 2;
    if (this.unlockedPads.has('agi_stage_1')) return 1;
    return 0;
  }

  getRobotTier() {
    const total =
      (this.upgradeLevels.laser || 0) +
      (this.upgradeLevels.speed || 0) +
      (this.upgradeLevels.shield || 0) +
      (this.upgradeLevels.crit || 0);
    if (total >= 26) return 3;
    if (total >= 13) return 2;
    if (total >= 5) return 1;
    return 0;
  }

  getAscensionRank() {
    let rank = ASCENSION_RANKS[0];
    for (const r of ASCENSION_RANKS) {
      if (this.reboots >= r.minReboots) rank = r;
    }
    return rank;
  }

  getPlayerMaxShield() {
    const gear = this.getGearBonuses();
    return 100 + (this.upgradeLevels.shield || 0) * 35 + (this.techLevels.singularityOverdrive || 0) * 20 + gear.shieldBonus;
  }

  getPlayerSpeed() {
    const talent = this.getTalentBonuses();
    return 255 * (1 + (this.upgradeLevels.speed || 0) * 0.09) * talent.speedMult;
  }

  getPlayerLaserPower() {
    const gear = this.getGearBonuses();
    const talent = this.getTalentBonuses();
    const shrineMult = this.shrineBuff?.id === 'mining' ? 1.5 : 1.0;
    return 30 * Math.pow(1.3, this.upgradeLevels.laser || 0) * gear.laserMult * talent.laserMult * shrineMult;
  }

  getPlayerCapacity() {
    return 8 + (this.upgradeLevels.capacity || 0) * 3;
  }

  getPlayerMagnetRange() {
    const gear = this.getGearBonuses();
    const talent = this.getTalentBonuses();
    return 130 + (this.upgradeLevels.magnet || 0) * 16 + gear.magnetBonus + talent.magnetBonus;
  }

  getPlayerCritChance() {
    const gear = this.getGearBonuses();
    const talent = this.getTalentBonuses();
    return Math.min(0.85, 0.05 + (this.upgradeLevels.crit || 0) * 0.04 + gear.critBonus + talent.critChance);
  }

  getComboMultiplier() {
    return this.comboMultiplier || 1.0;
  }

  getDroneBoostMultiplier() {
    const talent = this.getTalentBonuses();
    let m = 1 + (this.upgradeLevels.droneBoost || 0) * 0.24 + talent.droneSpeedBonus;
    if (this.unlockedPads.has('agi_stage_2')) m *= 1.35;
    return m;
  }

  getMachineLevel(machineId) {
    return this.machineLevels[machineId] || 1;
  }

  getMachineEffectiveMult(machineId) {
    const m = MACHINES[machineId];
    if (!m) return 1;
    const talent = this.getTalentBonuses();
    const lv = this.getMachineLevel(machineId);
    let mult = (m.mult + (lv - 1) * (m.multPerLevel || 0)) * (1 + talent.machineBonus);
    if (this.boostedMachineId === machineId) mult *= 1.25;
    if (this.glitchedMachines.has(machineId)) {
      const penalty = 0.25 * (1 - talent.glitchResist);
      mult *= 1 - penalty;
    }
    return mult;
  }

  getDuplicatorChance(machineId) {
    const m = MACHINES[machineId];
    if (!m || !m.isDuplicator) return 0;
    const talent = this.getTalentBonuses();
    const lv = this.getMachineLevel(machineId);
    return Math.min(
      0.78,
      (m.cloneChance || 0) +
        (lv - 1) * (m.clonePerLevel || 0) +
        (this.techLevels.cloneMastery || 0) * 0.06 +
        talent.cloneBonus
    );
  }

  getDropperLevel(dropperId) {
    return this.dropperLevels[dropperId] || 1;
  }

  getBeltSpeed() {
    let spd = 92;
    if (this.unlockedPads.has('belt_speed_1')) spd *= 1.4;
    if (this.unlockedPads.has('belt_speed_2')) spd *= 1.5;
    if (this.hasMapRelicBonus('terra')) spd *= 1.2;
    spd *= 1 + (this.techLevels.hyperBelts || 0) * 0.25;
    if (this.overclockActive > 0) spd *= 1.55;
    return spd;
  }

  getDropperSpeedMultiplier(includeOverclock = true) {
    let m = 1 + (this.techLevels.hyperBelts || 0) * 0.25;
    if (this.unlockedPads.has('agi_stage_2')) m *= 1.35;
    if (includeOverclock && this.overclockActive > 0) m *= 1.35;
    return m;
  }

  getOverclockDuration() {
    return 18 + (this.unlockedPads.has('capacitor_1') ? 5 : 0);
  }

  getOverclockMultiplier() {
    return 1.75 + (this.techLevels.autoOverclock || 0) * 0.25;
  }

  getMarketSurgeMultiplier(resourceType) {
    if (!this.marketSurge) return 1.0;
    return this.marketSurge.types.includes(resourceType) ? this.marketSurge.mult : 1.0;
  }

  getAchievementMultiplier() {
    return 1 + this.achievements.size * 0.03;
  }

  getQuantumChipBonus() {
    if (this.quantumChips <= 0) return 0;
    return Math.pow(this.quantumChips, 0.78) * 0.18;
  }

  getGlobalCreditMultiplier(includeTemporary = true) {
    const gear = this.getGearBonuses();
    let m = 1 + this.getQuantumChipBonus();
    m *= 1 + (this.techLevels.quantumYield || 0) * 0.28;
    m *= 1 + (this.techLevels.singularityOverdrive || 0) * 0.22;
    m *= this.getAchievementMultiplier();
    m *= gear.incomeMult;
    if (this.unlockedPads.has('market_tower')) m *= 1.12;
    if (this.unlockedPads.has('alloy_lab')) m *= 1.2;
    if (this.unlockedPads.has('agi_stage_1')) m *= 1.25;
    if (this.unlockedPads.has('agi_stage_3')) m *= 1.5;
    if (includeTemporary) {
      if (this.overclockActive > 0) m *= this.getOverclockMultiplier();
      if (this.contractBuffTimer > 0) m *= 1.25;
      m *= this.getComboMultiplier();
    }
    return m;
  }

  estimateBaselinePassivePerSec() {
    return this.estimatePassiveIncomePerSec(false);
  }

  estimatePassiveIncomePerSec(includeTemporary = false) {
    let total = 0;
    const globalMult = this.getGlobalCreditMultiplier(includeTemporary) * this.getPowerEfficiency();
    const dropSpeed = this.getDropperSpeedMultiplier(includeTemporary);

    const lineMult = (lineId) => {
      let m = 1;
      for (const mac of Object.values(MACHINES)) {
        if (mac.lineId === lineId && this.unlockedPads.has(mac.id)) {
          m *= this.getMachineEffectiveMult(mac.id);
          if (mac.isDuplicator) m *= 1 + this.getDuplicatorChance(mac.id);
        }
      }
      return m;
    };

    for (const d of Object.values(DROPPERS)) {
      if (!this.unlockedMaps.has(d.mapId) || !this.unlockedPads.has(d.id) || !this.isLineUnlocked(d.lineId)) continue;
      const lv = this.getDropperLevel(d.id);
      const avgBase = d.resources.reduce((acc, r) => acc + (RESOURCES[r]?.baseValue || 10), 0) / d.resources.length;
      const itemsPerSec = (dropSpeed * (1 + (lv - 1) * 0.22)) / d.interval;
      total += itemsPerSec * avgBase * lineMult(d.lineId) * globalMult;
    }

    const droneBoost = this.getDroneBoostMultiplier();
    for (const cfg of Object.values(DRONE_CONFIGS)) {
      if (cfg.role === 'support' || !this.unlockedMaps.has(cfg.mapId) || !this.unlockedPads.has(cfg.id)) continue;
      const bestLine = getBestConveyorLine(this, cfg.mapId);
      const bestMult = lineMult(bestLine.id);
      const effectiveZone = Math.min(cfg.maxZone, this.getHighestUnlockedZone(cfg.mapId));
      const zoneAvgVal =
        cfg.mapId === 'aether'
          ? [95000, 95000, 260000, 620000][effectiveZone] || 95000
          : cfg.mapId === 'cryo'
            ? [14000, 14000, 35000, 85000][effectiveZone] || 14000
            : cfg.mapId === 'volcano'
              ? [700, 700, 2600, 9000][effectiveZone] || 700
              : [16, 16, 125, 1000, 9000][effectiveZone] || 16;
      total += 0.24 * droneBoost * zoneAvgVal * bestMult * globalMult;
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

  spawnBeltItem(lineId, resourceType, startX, opts = {}) {
    const mapId = opts.mapId || this.currentMapId;
    const state = this.mapStates[mapId];
    if (!state) return;
    if (state.beltItems.length > 220) {
      const oldest = state.beltItems.shift();
      this.addCredits(oldest.value * this.getGlobalCreditMultiplier(true), true);
    }
    state.beltItems.push(createBeltItem(this, lineId, resourceType, startX, opts));
  }

  onPadUnlocked(pad) {
    if (this.pinnedPadId === pad.id) {
      this.pinnedPadId = null;
    }
    const xpReward = pad.category === 'gate' || pad.category === 'agi' ? 65 : 30;
    this.addXp(xpReward);

    if (pad.category === 'drone') {
      syncDrones(this);
      this.toast(`${pad.title} đã cất cánh làm việc!`, 'success', 'drone');
    } else if (pad.category === 'gate') {
      this.toast(`Cổng năng lượng đã mở! Khám phá ${pad.sub}!`, 'purple', 'map');
    } else if (pad.category === 'line') {
      this.toast('Dây chuyền Robotics B đã đi vào hoạt động!', 'success', 'factory');
    } else if (pad.category === 'structure') {
      this.toast(`Đã kích hoạt công trình ${pad.title}!`, 'info', pad.icon || 'battery');
    } else if (pad.category === 'agi') {
      if (pad.stage === 3) {
        this.toast('AGI SINGULARITY CORE ĐÃ KÍCH HOẠT! Sẵn sàng System Reboot!', 'gold', 'aether');
      } else {
        this.toast(`Hoàn tất ${pad.title}!`, 'purple', 'aether');
      }
    } else {
      this.toast(`Đã xây dựng ${pad.title}! (Click vào máy để nâng cấp lên Lv.6)`, 'success', 'factory');
    }

    const pwr = this.getPowerStats();
    if (pwr.brownout) {
      this.toast(`SỤT ÁP ĐIỆN (${pwr.used}/${pwr.capacity} MW)! Hãy xây thêm Lò Điện / Pin Mặt Trời!`, 'danger', 'warn');
    }

    this.visiblePads = getVisiblePads(this, this.currentMapId);
    this.saveGame(true);
    this.emitHUD(true);
  }

  setBuyMode(mode) {
    if ([1, 5, 'max'].includes(mode)) {
      this.buyMode = mode;
      this.emitHUD(true);
    }
  }

  setDroneMode(mode) {
    if (['balanced', 'value', 'fast'].includes(mode)) {
      this.droneMode = mode;
      for (const d of this.drones) {
        if (d.role !== 'support' && d.state === 'SEEK') d.targetNode = null;
      }
      this.sound.playDeposit();
      this.saveGame(true);
      this.emitHUD(true);
    }
  }

  buyPlayerUpgrade(upgradeId, mode = this.buyMode) {
    const upg = PLAYER_UPGRADES.find((u) => u.id === upgradeId);
    if (!upg) return false;
    const lv = this.upgradeLevels[upgradeId] || 0;
    if (lv >= upg.maxLevel) return false;

    const info = getBulkUpgradeInfo(upg, lv, this.credits, mode);
    if (!info.affordable || info.count <= 0) return false;

    this.credits = Math.max(0, this.credits - info.totalCost);
    this.upgradeLevels[upgradeId] = lv + info.count;
    if (upgradeId === 'shield') {
      this.player.shield = this.getPlayerMaxShield();
    }
    this.sound.playUnlock();
    this.vfx.spawnRing(this.player.x, this.player.y, '#38bdf8', 56);
    this.toast(
      `Nâng cấp ${upg.name} ${info.count > 1 ? `(+${info.count}) ` : ''}lên Lv.${lv + info.count}!`,
      'success',
      upg.icon
    );
    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  upgradeMachine(machineId) {
    const m = MACHINES[machineId];
    if (!m || !this.unlockedPads.has(machineId)) return false;
    const lv = this.getMachineLevel(machineId);
    if (lv >= m.maxLevel) return false;
    const cost = getMachineLevelCost(m, lv);
    if (this.credits < cost) return false;

    this.credits = Math.max(0, this.credits - cost);
    this.machineLevels[machineId] = lv + 1;
    this.machineFlash[machineId] = 1;
    this.sound.playUnlock();
    if ((m.mapId || 'terra') === this.currentMapId) {
      this.vfx.spawnBurst(m.x, m.y, m.color, 18);
      this.vfx.spawnRing(m.x, m.y, '#fde047', 60);
      this.vfx.spawnFloatingText(m.x, m.y - 38, `${m.name} Lv.${lv + 1}!`, '#fde047', 13);
    }
    this.toast(`Nâng cấp máy ${m.name} lên Lv.${lv + 1}!`, 'success', 'factory');
    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  upgradeDropper(dropperId) {
    const d = DROPPERS[dropperId];
    if (!d || !this.unlockedPads.has(dropperId)) return false;
    const lv = this.getDropperLevel(dropperId);
    if (lv >= d.maxLevel) return false;
    const cost = getDropperLevelCost(d, lv);
    if (this.credits < cost) return false;

    this.credits = Math.max(0, this.credits - cost);
    this.dropperLevels[dropperId] = lv + 1;
    this.sound.playUnlock();
    this.toast(`Nâng cấp ${d.label} lên Lv.${lv + 1}!`, 'success', 'dropper');
    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  buyQuantumTech(techId) {
    const tech = QUANTUM_TECH.find((t) => t.id === techId);
    if (!tech) return false;
    const lv = this.techLevels[techId] || 0;
    if (tech.maxLevel < 999 && lv >= tech.maxLevel) return false;
    const cost = getTechCost(tech, lv);
    if (this.quantumChips < cost) return false;

    this.quantumChips -= cost;
    this.techLevels[techId] = lv + 1;
    if (techId === 'starterDrones') this._applyStarterDrones();
    this.sound.playUnlock();
    this.toast(`Mở khóa công nghệ lượng tử: ${tech.name} (Lv.${lv + 1})!`, 'purple', tech.icon);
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
    const agiBonus = this.unlockedPads.has('agi_stage_3') ? 4 : 0;
    if (this.lifetimeCredits < 4_000_000_000) return agiBonus;
    const base = Math.floor(Math.pow(this.lifetimeCredits / 4_000_000_000, 0.32));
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

    this.credits = this.techLevels.fastBlueprint ? 500 : 0;
    this.lifetimeCredits = 0;
    this.currentMapId = 'terra';
    this.unlockedMaps = new Set(['terra']);
    this.materials = this._defaultMaterials();
    this.craftedRecipes = new Set();
    this.ownedGear = new Set();
    this.equippedGear = { weapon: null, armor: null, utility: null };
    this.unlockedPads = new Set();
    this.padProgress = {};
    this.pinnedPadId = null;
    this.customGps = null;
    this.waypointCooldown = 0;
    this.shrineBuff = null;
    this.unlockAnims.clear();
    this.dropperTimers = {};
    this.machineFlash = {};
    this.upgradeLevels = this._defaultUpgradeLevels();
    this.afkLevels = this._defaultAfkLevels();
    this.machineLevels = {};
    this.dropperLevels = {};
    this.drones = [];
    this.glitchedMachines.clear();
    this.boostedMachineId = null;
    this.overclockCharge = 0;
    this.overclockActive = 0;
    this.overclockReady = false;
    this.comboMultiplier = 1.0;
    this.comboTimer = 0;
    this.contractBuffTimer = 0;
    this.activeContract = null;
    this.incomeSamples = [];
    this.mapStates = this._createAllMapStates();
    this.player = this._createPlayer();
    this.camera = { x: this.player.x, y: this.player.y };

    this._applyStarterDrones();
    this.visiblePads = getVisiblePads(this, 'terra');
    this.sound.setBiome('terra');

    const rank = this.getAscensionRank();
    this.sound.playReboot();
    this.screenShake = 12;
    this.vfx.spawnBurst(0, 10, '#c084fc', 36);
    this.vfx.spawnRing(0, 10, '#fde047', 160);
    this.vfx.playFx('smite', 0, 20, { palette: 'arcane', scale: 1.85, speed: 1.15 });
    this.vfx.playFx('manaBurst', 0, 10, { palette: 'gold', scale: 1.9, speed: 1.1 });
    this.toast(
      `SYSTEM REBOOT v${this.reboots + 1}.0 [${rank.title}]! Nhận +${gain} Quantum Chips!`,
      'purple',
      'reboot'
    );

    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  buyAfkUpgrade(afkId) {
    const upg = AFK_UPGRADES.find((u) => u.id === afkId);
    if (!upg) return false;
    const lv = this.afkLevels[afkId] || 0;
    if (lv >= upg.maxLevel) return false;
    if (upg.requires && (this.afkLevels[upg.requires.id] || 0) < upg.requires.level) {
      this.sound.playError();
      return false;
    }
    const cost = getAfkUpgradeCost(upg, lv);
    if (this.credits < cost) {
      this.sound.playError();
      return false;
    }

    this.credits = Math.max(0, this.credits - cost);
    this.afkLevels[afkId] = lv + 1;
    this.sound.playUnlock();
    this.vfx.spawnRing(this.player.x, this.player.y, '#38bdf8', 68);
    this.toast(`Đã nâng cấp ${upg.name} lên Lv.${lv + 1}/${upg.maxLevel}!`, 'success', upg.icon);
    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  toggleAfkSetting(key) {
    if (!['autoMachine', 'autoBlueprint', 'autoMap'].includes(key)) return false;
    this.afkSettings[key] = !this.afkSettings[key];
    this.sound.playUiClick();
    this.saveGame(true);
    this.emitHUD(true);
    return true;
  }

  claimOfflineEarnings() {
    if (!this.pendingOffline) return;
    const report = this.pendingOffline;
    this.pendingOffline = null;

    if (report.locked) {
      this.openUpgradeTab('afk');
      return;
    }

    applyOfflineReport(this, report);
    syncDrones(this);
    this.visiblePads = getVisiblePads(this, this.currentMapId);
    this.sound.playUnlock();

    const autoCount = report.logs ? report.logs.length : 0;
    const extraNote = autoCount > 0 ? ` • ${autoCount} bước tự động hóa` : '';
    this.toast(`Đã nhận báo cáo AFK: +${formatMoney(report.earned)}${extraNote}!`, 'success', 'factory');
    this.saveGame(true);
    this.emitHUD(true);
  }

  canAffordAnyUpgrade() {
    const canPlayer = PLAYER_UPGRADES.some((u) => {
      const lv = this.upgradeLevels[u.id] || 0;
      return lv < u.maxLevel && this.credits >= getUpgradeCost(u, lv);
    });
    if (canPlayer) return true;
    const canAfk = AFK_UPGRADES.some((u) => {
      const lv = this.afkLevels[u.id] || 0;
      if (lv >= u.maxLevel) return false;
      if (u.requires && (this.afkLevels[u.requires.id] || 0) < u.requires.level) return false;
      return this.credits >= getAfkUpgradeCost(u, lv);
    });
    if (canAfk) return true;
    const canMachine = Object.values(MACHINES).some((m) => {
      if (!this.unlockedPads.has(m.id)) return false;
      const lv = this.getMachineLevel(m.id);
      return lv < m.maxLevel && this.credits >= getMachineLevelCost(m, lv);
    });
    if (canMachine) return true;
    return Object.values(DROPPERS).some((d) => {
      if (!this.unlockedPads.has(d.id)) return false;
      const lv = this.getDropperLevel(d.id);
      return lv < d.maxLevel && this.credits >= getDropperLevelCost(d, lv);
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
      this.addXp(50);
      if (q.reward > 0) {
        this.addCredits(q.reward, false);
        this.toast(`Hoàn thành nhiệm vụ: ${q.title} (+${formatMoney(q.reward)}, +50 XP)`, 'success', 'check');
      } else {
        this.toast(`Hoàn thành nhiệm vụ cuối: ${q.title}!`, 'purple', 'star');
      }
      this.sound.playUnlock();
    }

    for (const ach of ACHIEVEMENTS) {
      if (!this.achievements.has(ach.id) && ach.check(this)) {
        this.achievements.add(ach.id);
        this.addXp(40);
        this.toast(`Thành tựu mới: ${ach.name} (+3% thu nhập vĩnh viễn)!`, 'gold', 'star');
        this.sound.playUnlock();
      }
    }
  }

  getObjectiveTarget() {
    const state = this.getCurrentMapState();
    const mapId = this.currentMapId;

    // User-placed Custom Minimap GPS pin takes top priority on current map!
    if (this.customGps && this.customGps.mapId === mapId) {
      return { x: this.customGps.x, y: this.customGps.y, color: '#38bdf8', isCustomGps: true };
    }

    // User-pinned Blueprint GPS always takes priority when available on current map!
    if (this.pinnedPadId) {
      const pinned = this.visiblePads.find((p) => p.id === this.pinnedPadId);
      if (pinned) {
        return { x: pinned.x, y: pinned.y, color: '#fbbf24', isPinned: true };
      }
    }

    if (state.rogueBots.length > 0) {
      let nearest = state.rogueBots[0];
      let bestD = Infinity;
      for (const b of state.rogueBots) {
        const d = dist(this.player.x, this.player.y, b.x, b.y);
        if (d < bestD) {
          bestD = d;
          nearest = b;
        }
      }
      return { x: nearest.x, y: nearest.y, color: '#fb7185' };
    }
    if (state.bossNode && state.bossNode.alive) {
      return { x: state.bossNode.x, y: state.bossNode.y, color: state.bossNode.color || '#f97316' };
    }
    if (state.satelliteNode && state.satelliteNode.alive && this.player.cargo.length < this.getPlayerCapacity()) {
      return { x: state.satelliteNode.x, y: state.satelliteNode.y, color: '#facc15' };
    }
    if (state.energyOrbs.length > 0) {
      let nearOrb = null;
      let bestD = 520;
      for (const o of state.energyOrbs) {
        const d = dist(this.player.x, this.player.y, o.x, o.y);
        if (d < bestD) {
          bestD = d;
          nearOrb = o;
        }
      }
      if (nearOrb) return { x: nearOrb.x, y: nearOrb.y, color: '#38bdf8' };
    }
    if (this.player.cargo.length >= this.getPlayerCapacity()) {
      const line = getBestConveyorLine(this, mapId);
      return { x: line.intake.x, y: line.intake.y, color: '#38bdf8' };
    }

    let bestAffordable = null;
    for (const pad of this.visiblePads) {
      if (!canPayPadRequirements(this, pad).ok) continue;
      const rem = pad.cost - (this.padProgress[pad.id] || 0);
      if (this.credits >= rem) {
        if (!bestAffordable || rem < bestAffordable.rem) bestAffordable = { pad, rem };
      }
    }
    if (bestAffordable) {
      return { x: bestAffordable.pad.x, y: bestAffordable.pad.y, color: '#4ade80' };
    }

    const hiZone = this.getHighestUnlockedZone(mapId);
    let bestNode = null;
    let bestScore = Infinity;
    for (const n of state.nodes) {
      if (!n.alive || n.zone !== hiZone) continue;
      const d = dist(this.player.x, this.player.y, n.x, n.y) - (n.isGolden ? 260 : 0);
      if (d < bestScore) {
        bestScore = d;
        bestNode = n;
      }
    }
    if (bestNode) {
      return { x: bestNode.x, y: bestNode.y, color: bestNode.isGolden ? '#fde047' : bestNode.color };
    }
    return null;
  }

  handleCanvasTap(sx, sy) {
    if (!this.started || this.activeModal) return;
    const mapCfg = this.getCurrentMapConfig();
    const world = this.renderer.screenToWorld(sx, sy, this.camera, this.input.zoom);
    if (
      mapCfg.upgradeTerminal &&
      dist(world.x, world.y, mapCfg.upgradeTerminal.x, mapCfg.upgradeTerminal.y) <= mapCfg.upgradeTerminal.r + 14
    ) {
      this.openUpgradeTab('robot');
      return;
    }
    if (
      mapCfg.workshopTerminal &&
      dist(world.x, world.y, mapCfg.workshopTerminal.x, mapCfg.workshopTerminal.y) <= mapCfg.workshopTerminal.r + 14
    ) {
      this.openModal('crafting');
      return;
    }
    if (mapCfg.agiCore && dist(world.x, world.y, mapCfg.agiCore.x, mapCfg.agiCore.y) <= mapCfg.agiCore.r + 10) {
      this.openModal('reboot');
      return;
    }
    for (const m of Object.values(MACHINES)) {
      if ((m.mapId || 'terra') !== this.currentMapId || !this.unlockedPads.has(m.id)) continue;
      if (Math.abs(world.x - m.x) <= 32 && Math.abs(world.y - m.y) <= 44) {
        this.focusedMachineId = m.id;
        this.openUpgradeTab('factory');
        return;
      }
    }
    for (const d of Object.values(DROPPERS)) {
      if ((d.mapId || 'terra') !== this.currentMapId || !this.unlockedPads.has(d.id)) continue;
      if (Math.abs(world.x - d.x) <= 32 && Math.abs(world.y - d.y) <= 30) {
        this.focusedMachineId = d.id;
        this.openUpgradeTab('factory');
        return;
      }
    }
  }

  openUpgradeTab(tab) {
    this.upgradeTab = tab;
    this.openModal('upgrades');
  }

  teleportHome() {
    if (!this.started) return;
    const sp = this.getCurrentMapConfig().spawn;
    this.player.x = sp.x;
    this.player.y = sp.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.vfx.spawnRing(this.player.x, this.player.y, '#38bdf8', 54);
    this.sound.playDeposit();
  }

  openModal(name) {
    const wasClosed = this.activeModal !== name;
    this.activeModal = name;
    if (wasClosed) this.sound.playModalOpen();
    this.uiCallbacks.onOpenModal?.(name);
    this.emitHUD(true);
  }

  toggleModal(name) {
    if (this.activeModal === name) this.closeModal();
    else this.openModal(name);
  }

  closeModal() {
    if (this.activeModal) this.sound.playModalClose();
    this.activeModal = null;
    this.focusedMachineId = null;
    this.uiCallbacks.onCloseModal?.();
  }

  saveGame(silent = false) {
    if (this._isResetting) return;
    const ok = SaveManager.save(this);
    if (ok) {
      this.lastSaveAt = Date.now();
      if (!silent) this.toast('Đã lưu tiến độ thành công!', 'success', 'check');
    }
  }

  hardReset() {
    this._isResetting = true;
    this.running = false;
    this.sound.setBgmEnabled(false);
    SaveManager.clear();
    window.location.reload();
  }

  toast(message, variant = 'info', icon = null) {
    this.uiCallbacks.onToast?.(message, variant, icon);
  }

  emitHUD(forceModals = false) {
    this.uiCallbacks.onHUDUpdate?.(this, forceModals);
  }
}

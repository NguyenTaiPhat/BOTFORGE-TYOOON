import { formatMoney, formatDuration } from '../data/format.js';
import { MAPS, MAP_ORDER } from '../data/maps.js';
import { WORLD_FEATURES, RELIC_BONUSES } from '../data/worldFeatures.js';
import { MATERIALS, KEY_RECIPES, GEAR_MODULES, GEAR_SLOTS } from '../data/crafting.js';
import { TALENTS, TALENT_BRANCHES } from '../data/talents.js';
import { AFK_UPGRADES, getAfkUpgradeCost } from '../data/afk.js';
import { getAfkForecast } from '../game/systems/OfflineAfkSystem.js';
import { pxIcon } from '../data/icons.js';
import {
  BUY_PADS,
  MACHINES,
  DROPPERS,
  DRONE_CONFIGS,
  getMachineLevelCost,
  getDropperLevelCost,
} from '../data/pads.js';
import {
  PLAYER_UPGRADES,
  DRONE_MODES,
  QUANTUM_TECH,
  ACHIEVEMENTS,
  getBulkUpgradeInfo,
  getTechCost,
} from '../data/upgrades.js';
import { SaveManager } from '../game/persistence/SaveManager.js';

export class HUDController {
  constructor() {
    this.engine = null;
    this.openModalName = null;

    // Persistent DOM caches (zero 80ms teardown!)
    this._builtUpgradeKey = null;
    this._upgradeRows = new Map();
    this._factoryRows = new Map();
    this._droneModeBtns = new Map();
    this._techBuilt = false;
    this._techRows = new Map();
    this._talentBuilt = false;
    this._talentRows = new Map();
    this._builtCraftingKey = null;
    this._craftRows = new Map();
    this._gearRows = new Map();
    this._gearSlotLabels = new Map();
    this._whCounts = new Map();
    this._builtMapsKey = null;
    this._lastMapIconId = null;
    this._mobileDrawerOpen = false;
    this._mobileRadarHidden = false;
    this._portraitDismissed = false;
    this._isMobileMode = false;

    this.el = {
      hudRoot: document.getElementById('hud'),
      titleScreen: document.getElementById('title-screen'),
      btnStartContinue: document.getElementById('btn-start-continue'),
      btnStartLabel: document.getElementById('btn-start-label'),
      btnStartNew: document.getElementById('btn-start-new'),

      credits: document.getElementById('hud-credits'),
      income: document.getElementById('hud-income'),
      chips: document.getElementById('hud-chips'),
      mult: document.getElementById('hud-mult'),
      powerPill: document.getElementById('hud-power-pill'),
      power: document.getElementById('hud-power'),
      powerState: document.getElementById('hud-power-state'),
      overclockBar: document.getElementById('overclock-bar'),
      overclockLabel: document.getElementById('overclock-label'),
      overclockPct: document.getElementById('overclock-pct'),
      overclockFill: document.getElementById('overclock-fill'),

      bossHudBar: document.getElementById('boss-hud-bar'),
      bossHudName: document.getElementById('boss-hud-name'),
      bossHudPhase: document.getElementById('boss-hud-phase'),
      bossHudTimer: document.getElementById('boss-hud-timer'),
      bossHudFill: document.getElementById('boss-hud-fill'),
      bossHudPct: document.getElementById('boss-hud-pct'),

      eventRogue: document.getElementById('event-rogue'),
      eventRogueText: document.getElementById('event-rogue-text'),
      eventBanner: document.getElementById('event-banner'),
      eventText: document.getElementById('event-text'),
      eventSurge: document.getElementById('event-surge'),
      eventSurgeText: document.getElementById('event-surge-text'),
      eventStorm: document.getElementById('event-storm'),
      eventStormText: document.getElementById('event-storm-text'),
      eventShrine: document.getElementById('event-shrine'),
      eventShrineText: document.getElementById('event-shrine-text'),
      eventContractBuff: document.getElementById('event-contract-buff'),
      eventBuffText: document.getElementById('event-buff-text'),
      eventBlizzard: document.getElementById('event-blizzard'),
      eventBlizzardText: document.getElementById('event-blizzard-text'),
      eventArmorBreak: document.getElementById('event-armor-break'),
      eventArmorBreakText: document.getElementById('event-armor-break-text'),
      eventHeat: document.getElementById('event-heat'),
      eventHeatText: document.getElementById('event-heat-text'),
      minimapCanvas: document.getElementById('minimap-canvas'),

      mapPill: document.getElementById('hud-map-pill'),
      mapIco: document.getElementById('hud-map-ico'),
      mapName: document.getElementById('hud-map-name'),
      questCard: document.getElementById('quest-card'),
      questTitle: document.getElementById('quest-title'),
      questDesc: document.getElementById('quest-desc'),
      questFill: document.getElementById('quest-fill'),
      questReward: document.getElementById('quest-reward'),
      contractCard: document.getElementById('contract-card'),
      contractTitle: document.getElementById('contract-title'),
      contractFill: document.getElementById('contract-fill'),
      contractProgress: document.getElementById('contract-progress'),
      contractReward: document.getElementById('contract-reward'),
      btnRerollContract: document.getElementById('btn-reroll-contract'),

      level: document.getElementById('hud-level'),
      xpText: document.getElementById('hud-xp-text'),
      xpFill: document.getElementById('hud-xp-fill'),
      shield: document.getElementById('hud-shield'),
      shieldFill: document.getElementById('hud-shield-fill'),
      cargo: document.getElementById('hud-cargo'),
      cargoFill: document.getElementById('hud-cargo-fill'),
      drones: document.getElementById('hud-drones'),
      pads: document.getElementById('hud-pads'),
      combo: document.getElementById('hud-combo'),
      crit: document.getElementById('hud-crit'),
      mats: {
        alloy: document.getElementById('mat-alloy'),
        circuit: document.getElementById('mat-circuit'),
        quantumCore: document.getElementById('mat-quantumCore'),
        magmaIngot: document.getElementById('mat-magmaIngot'),
        cryoShard: document.getElementById('mat-cryoShard'),
        aetherEssence: document.getElementById('mat-aetherEssence'),
        bossCore: document.getElementById('mat-bossCore'),
      },

      badgeCrafting: document.getElementById('badge-crafting'),
      badgeUpgrades: document.getElementById('badge-upgrades'),
      badgeTalents: document.getElementById('badge-talents'),
      badgeReboot: document.getElementById('badge-reboot'),
      btnMaps: document.getElementById('btn-maps'),
      btnCrafting: document.getElementById('btn-crafting'),
      btnUpgrades: document.getElementById('btn-upgrades'),
      btnTalents: document.getElementById('btn-talents'),
      btnReboot: document.getElementById('btn-reboot'),
      btnAchievements: document.getElementById('btn-achievements'),
      btnMobileFullscreen: document.getElementById('btn-mobile-fullscreen'),
      btnBgm: document.getElementById('btn-bgm'),
      btnSound: document.getElementById('btn-sound'),
      btnSettings: document.getElementById('btn-settings'),
      btnHome: document.getElementById('btn-home'),

      mobileStatusStrip: document.getElementById('mobile-status-strip'),
      mobileMapBtn: document.getElementById('mobile-map-btn'),
      mobileMapIco: document.getElementById('mobile-map-ico'),
      mobileMapName: document.getElementById('mobile-map-name'),
      mobileShieldFill: document.getElementById('mobile-shield-fill'),
      mobileShieldText: document.getElementById('mobile-shield-text'),
      mobileCargoText: document.getElementById('mobile-cargo-text'),
      btnMobileDrawer: document.getElementById('btn-mobile-drawer'),
      mobileDrawerLabel: document.getElementById('mobile-drawer-label'),
      btnMobileRadar: document.getElementById('btn-mobile-radar'),
      mobileJoystick: document.getElementById('mobile-joystick'),
      mobileJoystickKnob: document.getElementById('mobile-joystick-knob'),
      mobileRotateOverlay: document.getElementById('mobile-rotate-overlay'),
      btnEnterLandscape: document.getElementById('btn-enter-landscape'),
      btnContinuePortrait: document.getElementById('btn-continue-portrait'),

      skillDash: document.getElementById('skill-dash'),
      skillDashCd: document.getElementById('skill-dash-cd'),
      skillEmp: document.getElementById('skill-emp'),
      skillEmpCd: document.getElementById('skill-emp-cd'),
      skillHyper: document.getElementById('skill-hyper'),
      skillHyperCd: document.getElementById('skill-hyper-cd'),
      skillOc: document.getElementById('skill-oc'),
      skillOcCd: document.getElementById('skill-oc-cd'),

      toasts: document.getElementById('toast-container'),
      backdrop: document.getElementById('modal-backdrop'),
      modals: {
        maps: document.getElementById('modal-maps'),
        talents: document.getElementById('modal-talents'),
        crafting: document.getElementById('modal-crafting'),
        upgrades: document.getElementById('modal-upgrades'),
        reboot: document.getElementById('modal-reboot'),
        achievements: document.getElementById('modal-achievements'),
        settings: document.getElementById('modal-settings'),
        offline: document.getElementById('modal-offline'),
        migration: document.getElementById('modal-migration'),
      },
      mapsList: document.getElementById('maps-list'),
      talentPointsVal: document.getElementById('talent-points-val'),
      talentXpBanner: document.getElementById('talent-xp-banner'),
      talentsGrid: document.getElementById('talents-grid'),
      btnResetTalents: document.getElementById('btn-reset-talents'),

      craftCredits: document.getElementById('craft-credits'),
      craftWarehouseBar: document.getElementById('craft-warehouse-bar'),
      craftingTabs: document.getElementById('crafting-tabs'),
      craftingList: document.getElementById('crafting-list'),
      modalCredits: document.getElementById('modal-credits'),
      upgradeTabs: document.getElementById('upgrade-tabs'),
      buyModeGroup: document.getElementById('buy-mode-group'),
      upgradesList: document.getElementById('upgrades-list'),
      rebootLifetime: document.getElementById('reboot-lifetime'),
      rebootAgiStatus: document.getElementById('reboot-agi-status'),
      rebootCurrentChips: document.getElementById('reboot-current-chips'),
      rebootPendingChips: document.getElementById('reboot-pending-chips'),
      btnDoReboot: document.getElementById('btn-do-reboot'),
      rebootHint: document.getElementById('reboot-hint'),
      techTreeList: document.getElementById('tech-tree-list'),
      achBonusBanner: document.getElementById('ach-bonus-banner'),
      achievementsList: document.getElementById('achievements-list'),
      settingSoundToggle: document.getElementById('setting-sound-toggle'),
      settingBgmToggle: document.getElementById('setting-bgm-toggle'),
      settingSfxVol: document.getElementById('setting-sfx-vol'),
      settingSfxVolVal: document.getElementById('setting-sfx-vol-val'),
      settingBgmVol: document.getElementById('setting-bgm-vol'),
      settingBgmVolVal: document.getElementById('setting-bgm-vol-val'),
      settingUiScale: document.getElementById('setting-ui-scale'),
      settingUiScaleVal: document.getElementById('setting-ui-scale-val'),
      uiScalePresets: document.getElementById('ui-scale-presets'),
      settingTextScale: document.getElementById('setting-text-scale'),
      settingTextScaleVal: document.getElementById('setting-text-scale-val'),
      textScalePresets: document.getElementById('text-scale-presets'),
      settingLastSave: document.getElementById('setting-last-save'),
      btnManualSave: document.getElementById('btn-manual-save'),
      saveCodeBox: document.getElementById('save-code-box'),
      btnExportSave: document.getElementById('btn-export-save'),
      btnImportSave: document.getElementById('btn-import-save'),
      btnHardReset: document.getElementById('btn-hard-reset'),
      offlineDuration: document.getElementById('offline-duration'),
      offlineAmount: document.getElementById('offline-amount'),
      offlineLockedBox: document.getElementById('offline-locked-box'),
      offlineMainWrap: document.getElementById('offline-main-wrap'),
      offlineSummaryGrid: document.getElementById('offline-summary-grid'),
      offlineMapList: document.getElementById('offline-map-list'),
      offlineLogSection: document.getElementById('offline-log-section'),
      offlineLogList: document.getElementById('offline-log-list'),
      offlineNote: document.getElementById('offline-note'),
      btnClaimOffline: document.getElementById('btn-claim-offline'),
      migrationInfo: document.getElementById('migration-info'),
      btnMigrateFresh: document.getElementById('btn-migrate-fresh'),
      btnMigrateRebalance: document.getElementById('btn-migrate-rebalance'),
    };
  }

  attach(engine) {
    this.engine = engine;
    this._hydrateStaticIcons();
    this._syncTitleScreen();
    this._bindUI();
    this.engine.input.attachVirtualJoystick(this.el.mobileJoystick, this.el.mobileJoystickKnob);
    this._syncSoundButtons();
    this._applyDisplayScale();
    const onViewportChange = () => this._applyDisplayScale();
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('orientationchange', () => {
      onViewportChange();
      setTimeout(onViewportChange, 120);
      setTimeout(onViewportChange, 320);
    });
    window.visualViewport?.addEventListener('resize', onViewportChange);
  }

  _hydrateStaticIcons() {
    for (const slot of document.querySelectorAll('[data-ico]')) {
      const name = slot.dataset.ico;
      const cls = slot.dataset.icoCls || '';
      slot.innerHTML = pxIcon(name, cls);
    }
  }

  _syncTitleScreen() {
    if (this.engine.hasExistingSave) {
      this.el.btnStartLabel.textContent = 'TIẾP TỤC CHƠI';
      this.el.btnStartNew.classList.remove('hidden');
    } else {
      this.el.btnStartLabel.textContent = 'BẮT ĐẦU CHƠI';
      this.el.btnStartNew.classList.add('hidden');
    }
  }

  hideTitleScreen() {
    this.el.titleScreen.classList.add('hidden');
  }

  _bindUI() {
    const e = this.el;

    e.btnStartContinue.addEventListener('click', () => {
      this.engine.startGame(false);
    });
    e.btnStartNew.addEventListener('click', () => {
      if (window.confirm('Bạn muốn xóa Save cũ và bắt đầu lại từ đầu?')) {
        this.engine.startGame(true);
      }
    });

    e.btnMaps.addEventListener('click', () => {
      if (!this.engine.started) return;
      this.engine.sound.unlock();
      this.engine.toggleModal('maps');
    });
    e.mapPill.addEventListener('click', () => {
      if (!this.engine.started) return;
      this.engine.sound.unlock();
      this.engine.toggleModal('maps');
    });
    e.btnCrafting.addEventListener('click', () => {
      if (!this.engine.started) return;
      this.engine.sound.unlock();
      this.engine.toggleModal('crafting');
    });
    e.btnUpgrades.addEventListener('click', () => {
      if (!this.engine.started) return;
      this.engine.sound.unlock();
      this.engine.toggleModal('upgrades');
    });
    e.btnTalents.addEventListener('click', () => {
      if (!this.engine.started) return;
      this.engine.sound.unlock();
      this.engine.toggleModal('talents');
    });
    e.btnReboot.addEventListener('click', () => {
      if (!this.engine.started) return;
      this.engine.sound.unlock();
      this.engine.toggleModal('reboot');
    });
    e.btnAchievements.addEventListener('click', () => {
      if (!this.engine.started) return;
      this.engine.sound.unlock();
      this.engine.toggleModal('achievements');
    });
    e.btnSettings.addEventListener('click', () => {
      if (!this.engine.started) return;
      this.engine.sound.unlock();
      this.engine.toggleModal('settings');
    });
    e.btnHome.addEventListener('click', () => {
      if (!this.engine.started) return;
      this.engine.sound.unlock();
      this.engine.teleportHome();
    });

    // Mobile HUD Controls (Drawer, Radar, Quick Map, Fullscreen & Landscape Prompt)
    e.mobileMapBtn?.addEventListener('click', () => {
      if (!this.engine.started) return;
      this.engine.sound.unlock();
      this._setMobileDrawer(false);
      this.engine.toggleModal('maps');
    });
    e.btnMobileDrawer?.addEventListener('click', () => {
      if (!this.engine.started) return;
      this.engine.sound.unlock();
      this.engine.sound.playUiClick();
      this._setMobileDrawer(!this._mobileDrawerOpen);
    });
    e.btnMobileRadar?.addEventListener('click', () => {
      if (!this.engine.started) return;
      this.engine.sound.unlock();
      this.engine.sound.playUiClick();
      this._mobileRadarHidden = !this._mobileRadarHidden;
      this.el.hudRoot?.classList.toggle('mobile-radar-hidden', this._mobileRadarHidden);
      e.btnMobileRadar.classList.toggle('off', this._mobileRadarHidden);
    });
    e.btnMobileFullscreen?.addEventListener('click', () => {
      this._toggleFullscreenLandscape();
    });
    e.btnEnterLandscape?.addEventListener('click', () => {
      this._requestLandscapeFullscreen(true);
    });
    e.btnContinuePortrait?.addEventListener('click', () => {
      this.engine.sound.unlock();
      this.engine.sound.playUiClick();
      this._portraitDismissed = true;
      e.mobileRotateOverlay?.classList.add('hidden');
    });
    this.engine.renderer?.canvas?.addEventListener('pointerdown', () => {
      if (this._mobileDrawerOpen) this._setMobileDrawer(false);
    });

    // Interactive Minimap: click Waypoint to fast travel, or click anywhere to drop a Custom GPS Pin!
    if (e.minimapCanvas) {
      e.minimapCanvas.addEventListener('click', (ev) => {
        if (!this.engine.started || this.engine.activeModal) return;
        this.engine.sound.unlock();
        const rect = e.minimapCanvas.getBoundingClientRect();
        const mx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * e.minimapCanvas.width;
        const my = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * e.minimapCanvas.height;
        const mapId = this.engine.currentMapId;
        const mapCfg = this.engine.getCurrentMapConfig();
        const feat = WORLD_FEATURES[mapId];

        let clickedWp = null;
        let bestDist = 14;
        for (const wp of feat?.waypoints || []) {
          const pos = this.engine.renderer.worldToMinimap(wp.x, wp.y, mapCfg);
          const d = Math.hypot(mx - pos.x, my - pos.y);
          if (d <= bestDist) {
            bestDist = d;
            clickedWp = wp;
          }
        }
        if (clickedWp) {
          this.engine.teleportToWaypoint(clickedWp.id);
        } else {
          const world = this.engine.renderer.minimapToWorld(mx, my, mapCfg);
          this.engine.setCustomGps(world.x, world.y);
        }
      });
    }

    e.overclockBar.addEventListener('click', () => this.engine.activateOverclock(false));
    e.skillDash.addEventListener('click', () => this.engine.triggerDash());
    e.skillEmp.addEventListener('click', () => this.engine.triggerEmpNova());
    e.skillHyper.addEventListener('click', () => this.engine.triggerHyperbeam());
    e.skillOc.addEventListener('click', () => this.engine.activateOverclock(false));

    e.btnRerollContract.addEventListener('click', () => {
      this.engine.sound.unlock();
      this.engine.rerollContract();
    });

    // Maps & Blueprint GPS Modal click delegation
    e.mapsList.addEventListener('click', (ev) => {
      const warpBtn = ev.target.closest('button[data-warp]');
      if (warpBtn) {
        this.engine.sound.unlock();
        this.engine.warpToMap(warpBtn.dataset.warp);
        return;
      }
      const goCraft = ev.target.closest('button[data-open-craft]');
      if (goCraft) {
        this.engine.sound.unlock();
        this.engine.craftingTab = 'recipes';
        this.engine.openModal('crafting');
        return;
      }
      const pinBtn = ev.target.closest('button[data-pin-pad]');
      if (pinBtn) {
        this.engine.sound.unlock();
        this.engine.pinPad(pinBtn.dataset.pinPad);
        this._renderMapsModal(true);
        return;
      }
      const wpBtn = ev.target.closest('button[data-wp]');
      if (wpBtn && !wpBtn.disabled) {
        this.engine.sound.unlock();
        this.engine.teleportToWaypoint(wpBtn.dataset.wp);
      }
    });

    // Talents Modal delegated clicks
    e.talentsGrid.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button[data-talent]');
      if (!btn || btn.disabled) return;
      this.engine.sound.unlock();
      this.engine.buyTalent(btn.dataset.talent);
      this._patchTalentsModal();
    });

    e.btnResetTalents.addEventListener('click', () => {
      this.engine.sound.unlock();
      this.engine.resetTalents();
      this._patchTalentsModal();
    });

    // Crafting Tabs & Delegated Clicks
    e.craftingTabs.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-ctab]');
      if (!btn) return;
      this.engine.sound.unlock();
      this.engine.sound.playUiClick();
      this.engine.craftingTab = btn.dataset.ctab;
      this._syncCraftingTabs();
      this._ensureCraftingDOM(true);
      this._patchCraftingModal();
    });

    e.craftingList.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button[data-caction]');
      if (!btn || btn.disabled) return;
      this.engine.sound.unlock();
      const { caction, id } = btn.dataset;
      if (caction === 'recipe') this.engine.craftKeyRecipe(id);
      else if (caction === 'craftGear') this.engine.craftGearModule(id);
      else if (caction === 'equipGear') this.engine.equipGearModule(id);
      this._ensureCraftingDOM(true);
      this._patchCraftingModal();
    });

    // Upgrade Tabs & Buy Mode
    e.upgradeTabs.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-tab]');
      if (!btn) return;
      this.engine.sound.unlock();
      this.engine.sound.playUiClick();
      this.engine.upgradeTab = btn.dataset.tab;
      this.engine.focusedMachineId = null;
      this._syncUpgradeToolbar();
      this._ensureUpgradesListDOM(true);
      this._patchUpgradesModal();
    });

    e.buyModeGroup.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-buymode]');
      if (!btn) return;
      this.engine.sound.unlock();
      this.engine.sound.playUiClick();
      const raw = btn.dataset.buymode;
      this.engine.setBuyMode(raw === 'max' ? 'max' : Number(raw));
      this._syncUpgradeToolbar();
      this._patchUpgradesModal();
    });

    e.upgradesList.addEventListener('click', (ev) => {
      const modeBtn = ev.target.closest('[data-dronemode]');
      if (modeBtn) {
        this.engine.sound.unlock();
        this.engine.setDroneMode(modeBtn.dataset.dronemode);
        this._patchUpgradesModal();
        return;
      }
      const afkToggle = ev.target.closest('button[data-afktoggle]');
      if (afkToggle && !afkToggle.disabled) {
        this.engine.sound.unlock();
        this.engine.toggleAfkSetting(afkToggle.dataset.afktoggle);
        this._ensureUpgradesListDOM(true);
        this._patchUpgradesModal();
        return;
      }
      const buyBtn = ev.target.closest('button[data-action]');
      if (!buyBtn || buyBtn.disabled) return;
      this.engine.sound.unlock();
      const { action, id } = buyBtn.dataset;
      if (action === 'player') this.engine.buyPlayerUpgrade(id);
      else if (action === 'machine') this.engine.upgradeMachine(id);
      else if (action === 'dropper') this.engine.upgradeDropper(id);
      else if (action === 'afk') {
        this.engine.buyAfkUpgrade(id);
        this._ensureUpgradesListDOM(true);
      }
      this._patchUpgradesModal();
    });

    e.techTreeList.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button[data-tech]');
      if (!btn || btn.disabled) return;
      this.engine.sound.unlock();
      this.engine.buyQuantumTech(btn.dataset.tech);
      this._patchRebootModal();
    });

    const toggleSound = () => {
      this.engine.sound.setEnabled(!this.engine.sound.enabled);
      if (this.engine.sound.enabled) {
        this.engine.sound.unlock();
        this.engine.sound.playUiClick();
      }
      this._syncSoundButtons();
      this.engine.saveGame(true);
    };
    e.btnSound.addEventListener('click', toggleSound);
    e.settingSoundToggle.addEventListener('click', toggleSound);

    const toggleBgm = () => {
      this.engine.toggleBgm();
      this.engine.sound.playUiClick();
      this._syncSoundButtons();
    };
    e.btnBgm.addEventListener('click', toggleBgm);
    e.settingBgmToggle.addEventListener('click', toggleBgm);

    if (e.settingSfxVol) {
      e.settingSfxVol.addEventListener('input', () => {
        const pct = Number(e.settingSfxVol.value);
        this.engine.sound.unlock();
        this.engine.sound.setSfxVolume(pct / 100);
        e.settingSfxVolVal.textContent = `${pct}%`;
      });
      e.settingSfxVol.addEventListener('change', () => {
        this.engine.sound.playUiClick();
        this.engine.saveGame(true);
      });
    }

    if (e.settingBgmVol) {
      e.settingBgmVol.addEventListener('input', () => {
        const pct = Number(e.settingBgmVol.value);
        this.engine.sound.unlock();
        this.engine.sound.setBgmVolume(pct / 100);
        e.settingBgmVolVal.textContent = `${pct}%`;
      });
      e.settingBgmVol.addEventListener('change', () => {
        this.engine.saveGame(true);
      });
    }

    // GUI Scale & Map Text Scale live controls
    if (e.settingUiScale) {
      e.settingUiScale.addEventListener('input', () => {
        const pct = Number(e.settingUiScale.value);
        this.engine.setUiScale(pct / 100);
        this._applyDisplayScale();
      });
      e.settingUiScale.addEventListener('change', () => {
        this.engine.sound.unlock();
        this.engine.sound.playUiClick();
        this.engine.saveGame(true);
      });
    }
    if (e.uiScalePresets) {
      e.uiScalePresets.addEventListener('click', (ev) => {
        const btn = ev.target.closest('button[data-uiscale]');
        if (!btn) return;
        this.engine.sound.unlock();
        this.engine.sound.playUiClick();
        this.engine.setUiScale(Number(btn.dataset.uiscale));
        this._applyDisplayScale();
        this.engine.saveGame(true);
      });
    }

    if (e.settingTextScale) {
      e.settingTextScale.addEventListener('input', () => {
        const pct = Number(e.settingTextScale.value);
        this.engine.setTextScale(pct / 100);
        this._applyDisplayScale();
      });
      e.settingTextScale.addEventListener('change', () => {
        this.engine.sound.unlock();
        this.engine.sound.playUiClick();
        this.engine.saveGame(true);
      });
    }
    if (e.textScalePresets) {
      e.textScalePresets.addEventListener('click', (ev) => {
        const btn = ev.target.closest('button[data-textscale]');
        if (!btn) return;
        this.engine.sound.unlock();
        this.engine.sound.playUiClick();
        this.engine.setTextScale(Number(btn.dataset.textscale));
        this._applyDisplayScale();
        this.engine.saveGame(true);
      });
    }

    e.backdrop.addEventListener('click', (ev) => {
      const closeTarget = ev.target.closest('[data-close="true"]');
      if (ev.target === e.backdrop || closeTarget) {
        this.engine.closeModal();
      }
    });

    e.btnDoReboot.addEventListener('click', () => {
      if (this.engine.canReboot()) {
        this.engine.performReboot();
        this._builtUpgradeKey = null;
        this._builtCraftingKey = null;
        this._builtMapsKey = null;
        this._patchRebootModal();
      }
    });

    e.btnManualSave.addEventListener('click', () => {
      this.engine.saveGame(false);
      this._renderSettingsModal();
    });

    e.btnExportSave.addEventListener('click', () => {
      const code = SaveManager.exportCode(this.engine);
      e.saveCodeBox.value = code;
      e.saveCodeBox.select();
      navigator.clipboard?.writeText(code).catch(() => {});
      this.toast('Đã xuất & sao chép mã Save vào clipboard!', 'success', 'check');
    });

    e.btnImportSave.addEventListener('click', () => {
      const parsed = SaveManager.parseCode(e.saveCodeBox.value);
      if (!parsed) {
        this.toast('Mã Save không hợp lệ! Hãy kiểm tra lại.', 'gold', 'warn');
        return;
      }
      this.engine.applySaveData(parsed, false);
      this.engine.saveGame(true);
      this._builtUpgradeKey = null;
      this._builtCraftingKey = null;
      this._builtMapsKey = null;
      this._syncSoundButtons();
      this._applyDisplayScale();
      this.engine.emitHUD(true);
      this.engine.closeModal();
      this.toast('Đã nhập Save thành công!', 'success', 'check');
    });

    e.btnHardReset.addEventListener('click', () => {
      if (window.confirm('Bạn có chắc muốn xóa toàn bộ tiến độ (bao gồm cả Quantum Chips & Tài Năng) và chơi lại từ đầu?')) {
        this.engine.hardReset();
      }
    });

    e.btnClaimOffline.addEventListener('click', () => {
      const wasLocked = !!this.engine.pendingOffline?.locked;
      this.engine.claimOfflineEarnings();
      if (!wasLocked) {
        this.engine.closeModal();
      }
    });

    e.btnMigrateFresh.addEventListener('click', () => {
      this.engine.hardReset();
    });

    e.btnMigrateRebalance.addEventListener('click', () => {
      this.engine.rebalanceLegacySave();
    });
  }

  _syncSoundButtons() {
    const sfxOn = this.engine.sound.enabled;
    const bgmOn = this.engine.sound.bgmEnabled;
    const sfxPct = Math.round((this.engine.sound.sfxVolume ?? 0.75) * 100);
    const bgmPct = Math.round((this.engine.sound.bgmVolume ?? 0.55) * 100);
    this.el.btnSound.innerHTML = pxIcon(sfxOn ? 'soundOn' : 'soundOff');
    this.el.settingSoundToggle.textContent = sfxOn ? 'Đang BẬT' : 'Đang TẮT';
    this.el.btnBgm.innerHTML = pxIcon(bgmOn ? 'musicOn' : 'musicOff');
    this.el.btnBgm.classList.toggle('bgm-on', bgmOn);
    this.el.settingBgmToggle.textContent = bgmOn ? 'Đang BẬT' : 'Đang TẮT';
    if (this.el.settingSfxVol) {
      this.el.settingSfxVol.value = String(sfxPct);
      this.el.settingSfxVolVal.textContent = `${sfxPct}%`;
    }
    if (this.el.settingBgmVol) {
      this.el.settingBgmVol.value = String(bgmPct);
      this.el.settingBgmVolVal.textContent = `${bgmPct}%`;
    }
  }

  _setMobileDrawer(open) {
    this._mobileDrawerOpen = !!open;
    this.el.hudRoot?.classList.toggle('mobile-drawer-open', this._mobileDrawerOpen);
    this.el.btnMobileDrawer?.classList.toggle('active', this._mobileDrawerOpen);
    if (this.el.mobileDrawerLabel) {
      this.el.mobileDrawerLabel.textContent = this._mobileDrawerOpen ? 'Đóng' : 'Nhiệm vụ';
    }
  }

  async _requestLandscapeFullscreen(fromRotatePrompt = false) {
    this.engine?.sound?.unlock();
    this.engine?.sound?.playUiClick();
    let enteredFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    try {
      if (!enteredFs && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        enteredFs = true;
      } else if (!enteredFs && document.documentElement.webkitRequestFullscreen) {
        document.documentElement.webkitRequestFullscreen();
        enteredFs = true;
      }
    } catch {
      // iOS Safari or embedded webviews may restrict fullscreen
    }
    let locked = false;
    try {
      if (screen.orientation?.lock) {
        await screen.orientation.lock('landscape');
        locked = true;
      }
    } catch {
      // Orientation lock unavailable on desktop or iOS Safari
    }
    if (locked) {
      this.el.mobileRotateOverlay?.classList.add('hidden');
      this.toast('Đã bật Toàn Màn Hình & Khóa Xoay Ngang!', 'success', 'fullscreen');
    } else if (fromRotatePrompt) {
      this._portraitDismissed = true;
      this.el.mobileRotateOverlay?.classList.add('hidden');
      this.toast(
        enteredFs
          ? 'Đã bật Toàn Màn Hình! Hãy xoay ngang điện thoại để có tầm nhìn rộng nhất.'
          : 'Hãy bật Tự động xoay trên máy và xoay ngang điện thoại nhé!',
        'gold',
        'phoneRotate'
      );
    } else if (enteredFs) {
      this.toast('Đã bật Toàn Màn Hình! Xoay ngang điện thoại để tối ưu góc nhìn.', 'success', 'fullscreen');
    } else {
      this.toast('Hãy bật Tự động xoay và xoay ngang màn hình thủ công!', 'gold', 'phoneRotate');
    }
    this._applyDisplayScale();
  }

  async _toggleFullscreenLandscape() {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      try {
        screen.orientation?.unlock?.();
      } catch {}
      try {
        await (document.exitFullscreen?.() || document.webkitExitFullscreen?.());
      } catch {}
      this.toast('Đã thoát Toàn Màn Hình.', 'info', 'fullscreen');
      this._applyDisplayScale();
    } else {
      await this._requestLandscapeFullscreen(false);
    }
  }

  _syncHudResponsiveClasses() {
    if (!this.el.hudRoot || !this.engine) return;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const shortSide = Math.min(vw, vh);
    const isLandscape = vw >= vh;
    const isMobile = shortSide <= 540 || vw <= 640;
    const isMobileLandscape = isMobile && isLandscape;
    const isMobilePortrait = isMobile && !isLandscape;

    this._isMobileMode = isMobile;
    const userScale = this.engine.uiScale || 1.05;
    let appliedScale = userScale;
    if (isMobileLandscape) {
      const cap = Math.max(0.76, Math.min(0.95, vh / 415));
      appliedScale = Math.min(userScale, cap);
    } else if (isMobilePortrait) {
      const cap = Math.max(0.76, Math.min(0.92, vw / 425));
      appliedScale = Math.min(userScale, cap);
    }
    document.documentElement.style.setProperty('--ui-scale', String(Number(appliedScale.toFixed(3))));

    document.body.classList.toggle('is-mobile', isMobile);
    document.body.classList.toggle('is-mobile-landscape', isMobileLandscape);
    document.body.classList.toggle('is-mobile-portrait', isMobilePortrait);

    this.el.hudRoot.classList.toggle('ui-mobile', isMobile);
    this.el.hudRoot.classList.toggle('ui-mobile-landscape', isMobileLandscape);
    this.el.hudRoot.classList.toggle('ui-mobile-portrait', isMobilePortrait);

    if (isMobile) {
      this.el.hudRoot.classList.add('ui-compact', 'ui-tight');
      this.el.hudRoot.classList.toggle('ui-wrap', isMobilePortrait);
    } else {
      const effW = vw / Math.max(0.85, appliedScale);
      this.el.hudRoot.classList.toggle('ui-compact', effW < 1300);
      this.el.hudRoot.classList.toggle('ui-tight', effW < 1185);
      this.el.hudRoot.classList.toggle('ui-wrap', effW < 860);
      if (this._mobileDrawerOpen) this._setMobileDrawer(false);
    }

    if (this.el.mobileRotateOverlay) {
      const showRotate = isMobilePortrait && !this._portraitDismissed;
      this.el.mobileRotateOverlay.classList.toggle('hidden', !showRotate);
    }
  }

  _applyDisplayScale() {
    if (!this.engine) return;
    const uiScale = this.engine.uiScale || 1.05;
    const textScale = this.engine.textScale || 1.15;
    this._syncHudResponsiveClasses();

    const uiPct = Math.round(uiScale * 100);
    if (this.el.settingUiScale) {
      this.el.settingUiScale.value = String(uiPct);
      this.el.settingUiScaleVal.textContent = `${uiPct}%`;
    }
    if (this.el.uiScalePresets) {
      for (const btn of this.el.uiScalePresets.querySelectorAll('button[data-uiscale]')) {
        const v = Math.round(Number(btn.dataset.uiscale) * 100);
        btn.classList.toggle('active', Math.abs(v - uiPct) <= 2);
      }
    }

    const txtPct = Math.round(textScale * 100);
    if (this.el.settingTextScale) {
      this.el.settingTextScale.value = String(txtPct);
      this.el.settingTextScaleVal.textContent = `${txtPct}%`;
    }
    if (this.el.textScalePresets) {
      for (const btn of this.el.textScalePresets.querySelectorAll('button[data-textscale]')) {
        const v = Math.round(Number(btn.dataset.textscale) * 100);
        btn.classList.toggle('active', Math.abs(v - txtPct) <= 2);
      }
    }
  }

  openModal(name) {
    if (this._mobileDrawerOpen) this._setMobileDrawer(false);
    this.openModalName = name;
    this.el.backdrop.classList.remove('hidden');
    for (const [k, node] of Object.entries(this.el.modals)) {
      node.classList.toggle('hidden', k !== name);
    }
    if (name === 'maps') {
      this._renderMapsModal(true);
    } else if (name === 'talents') {
      this._ensureTalentsDOM();
      this._patchTalentsModal();
    } else if (name === 'crafting') {
      this._ensureWarehouseBarDOM();
      this._syncCraftingTabs();
      this._ensureCraftingDOM(true);
      this._patchCraftingModal();
    } else if (name === 'upgrades') {
      this._syncUpgradeToolbar();
      this._ensureUpgradesListDOM(true);
      this._patchUpgradesModal();
    } else if (name === 'reboot') {
      this._ensureTechTreeDOM();
      this._patchRebootModal();
    } else if (name === 'achievements') {
      this._renderAchievementsModal();
    } else if (name === 'settings') {
      this._renderSettingsModal();
    }
  }

  closeModal() {
    this.openModalName = null;
    this.el.backdrop.classList.add('hidden');
    for (const node of Object.values(this.el.modals)) {
      node.classList.add('hidden');
    }
  }

  showOfflineModal(report) {
    const e = this.el;
    if (report.locked) {
      e.offlineDuration.textContent = `Bạn đã vắng mặt ${formatDuration(report.rawDurationSec)} — Hệ thống AFK hiện đang TẮT`;
      e.offlineLockedBox.classList.remove('hidden');
      e.offlineMainWrap.classList.add('hidden');
      e.offlineNote.textContent =
        'Mua Bộ Điều Khiển AFK ($2,500) để nhà máy tự vận hành khi tắt game (hiệu suất 22%-45% và thấp hơn chơi trực tiếp).';
      e.btnClaimOffline.textContent = 'MỞ TAB TỰ ĐỘNG AFK [U]';
      this.engine.activeModal = 'offline';
      this.openModal('offline');
      return;
    }

    e.offlineLockedBox.classList.add('hidden');
    e.offlineMainWrap.classList.remove('hidden');

    const capTag = report.cappedByLimit
      ? ` (Giới hạn tối đa ${formatDuration(report.maxDurationSec)})`
      : ` / trần ${formatDuration(report.maxDurationSec)}`;
    e.offlineDuration.textContent = `Thời gian AFK được tính: ${formatDuration(report.durationSec)}${capTag}`;
    e.offlineAmount.textContent = `+${formatMoney(report.earned)}`;

    const totalMats = Object.values(report.materialsGained || {}).reduce((a, b) => a + b, 0);
    e.offlineSummaryGrid.innerHTML = `
      <div class="offline-stat-box"><span>Hiệu suất AFK</span><strong>${Math.round(report.efficiency * 100)}% công suất thụ động</strong></div>
      <div class="offline-stat-box"><span>Tổng thu nhập gộp</span><strong>${formatMoney(report.grossEarned)}</strong></div>
      <div class="offline-stat-box"><span>Đã chi tự động hóa</span><strong style="color:#fbbf24;">-${formatMoney(report.spentOnAuto)}</strong></div>
      <div class="offline-stat-box"><span>Vật liệu & XP</span><strong style="color:#7dd3fc;">+${totalMats} VL • +${report.xpEarned} XP</strong></div>
    `;

    e.offlineMapList.innerHTML = (report.perMap || [])
      .map((m) => {
        const matBadges = Object.entries(m.materials || {})
          .filter(([, q]) => q > 0)
          .map(([matId, q]) => `${pxIcon(MATERIALS[matId]?.icon || 'alloy', 'sm')} +${q} ${MATERIALS[matId]?.short || matId}`)
          .join(' • ');
        const statusStr = !m.active
          ? 'Tạm nghỉ (Chưa mở hoặc cần Mạng Liên Hành Tinh)'
          : m.weight >= 0.99
            ? 'Hành tinh chính (100% AFK)'
            : `Hành tinh phụ (${Math.round(m.weight * 100)}% AFK)`;
        return `
          <div class="offline-map-card ${m.active ? 'active' : 'inactive'}">
            <div class="offline-map-top">
              <span class="offline-map-name">${pxIcon(m.icon, 'sm')} ${m.name}</span>
              <span class="offline-map-earn">${m.active ? `+${formatMoney(m.earned)}` : '$0'}</span>
            </div>
            <div class="offline-map-sub">${statusStr}</div>
            ${matBadges ? `<div class="offline-map-sub" style="color:#fde68a;">${matBadges}</div>` : ''}
          </div>
        `;
      })
      .join('');

    const logs = report.logs || [];
    e.offlineLogSection.classList.remove('hidden');
    if (logs.length > 0) {
      e.offlineLogList.innerHTML = logs
        .map(
          (item) => `
          <div class="offline-log-row">
            <span class="offline-log-time">${item.time}</span>
            <span class="ico">${pxIcon(item.icon || 'factory', 'sm')}</span>
            <span>${item.text}</span>
          </div>
        `
        )
        .join('');
    } else {
      e.offlineLogList.innerHTML =
        '<div class="offline-log-row" style="color:#94a3b8;">Chưa có giao dịch tự động nâng cấp / xây mới nào trong phiên AFK này (cần mở Quản Đốc Máy / Kiến Trúc Sư trong tab AFK hoặc đủ ngân sách trích lập).</div>';
    }

    e.offlineNote.textContent =
      'Thu nhập AFK luôn được khống chế thấp hơn chơi trực tiếp (22%-45% công suất thụ động, không tính đào tay, Combo, Overclock hay Boss).';
    e.btnClaimOffline.textContent = 'NHẬN BÁO CÁO & ÁP DỤNG';
    this.engine.activeModal = 'offline';
    this.openModal('offline');
  }

  showLegacyMigrationModal(info) {
    this.el.migrationInfo.textContent = `Save cũ v2.0 của bạn có ${info.oldChips} Quantum Chips (bị lỗi lạm phát cũ khiến phá đảo quá nhanh).`;
    this.engine.activeModal = 'migration';
    this.openModal('migration');
  }

  toast(message, variant = 'info', iconKey = null) {
    const item = document.createElement('div');
    item.className = `toast ${variant}`;
    const chosenIcon =
      iconKey ||
      (variant === 'danger'
        ? 'warn'
        : variant === 'gold'
          ? 'star'
          : variant === 'purple'
            ? 'chip'
            : variant === 'success'
              ? 'check'
              : 'bolt');
    const icoSpan = document.createElement('span');
    icoSpan.className = 'ico';
    icoSpan.innerHTML = pxIcon(chosenIcon);
    const txtSpan = document.createElement('span');
    txtSpan.textContent = message;
    item.append(icoSpan, txtSpan);
    this.el.toasts.appendChild(item);
    setTimeout(() => {
      item.style.opacity = '0';
      item.style.transform = 'translateX(20px)';
      item.style.transition = 'opacity 0.2s, transform 0.2s';
      setTimeout(() => item.remove(), 220);
    }, 3600);
  }

  update(engine, forceModalRefresh = false) {
    const e = this.el;
    const mapCfg = engine.getCurrentMapConfig();
    const state = engine.getCurrentMapState();

    e.credits.textContent = formatMoney(engine.credits);
    e.income.textContent = `+${formatMoney(engine.incomePerSec)}/s`;
    e.chips.textContent = `${engine.quantumChips}`;
    e.mult.textContent = `x${engine.getGlobalCreditMultiplier(true).toFixed(2)}`;

    // Power Grid Telemetry
    const pwr = engine.getPowerStats();
    e.power.textContent = `${pwr.used}/${pwr.capacity}`;
    e.powerState.textContent = pwr.brownout
      ? `SỤT ÁP ${Math.round(pwr.efficiency * 100)}%`
      : 'MW 100%';
    e.powerPill.classList.toggle('brownout', pwr.brownout);

    // Current Planet Pill (SVG icon only updated when map changes)
    if (this._lastMapIconId !== mapCfg.icon) {
      this._lastMapIconId = mapCfg.icon;
      e.mapIco.innerHTML = pxIcon(mapCfg.icon);
      if (e.mobileMapIco) e.mobileMapIco.innerHTML = pxIcon(mapCfg.icon, 'sm');
    }
    e.mapName.textContent = mapCfg.name;
    if (e.mobileMapName) e.mobileMapName.textContent = (mapCfg.name || 'TERRA').split(' ')[0];

    // Overclock Bar
    const isOC = engine.overclockActive > 0;
    const isReady = !isOC && engine.overclockCharge >= 100;
    e.overclockBar.classList.toggle('active', isOC);
    e.overclockBar.classList.toggle('ready', isReady);
    e.overclockLabel.textContent = isOC
      ? `OC x${engine.getOverclockMultiplier().toFixed(2)} (${Math.ceil(engine.overclockActive)}s)`
      : isReady
        ? 'OVERCLOCK [F]'
        : 'OVERCLOCK';
    e.overclockPct.textContent = `${Math.round(engine.overclockCharge)}%`;
    e.overclockFill.style.width = `${Math.min(100, engine.overclockCharge)}%`;

    // RPG Boss Health Bar
    if (state.bossNode && state.bossNode.alive) {
      const boss = state.bossNode;
      const pct = Math.max(0, Math.min(100, Math.round((boss.hp / Math.max(1, boss.maxHp)) * 100)));
      const p2 = (boss.phase || 1) >= 2;
      e.bossHudBar.classList.remove('hidden');
      e.bossHudBar.classList.toggle('phase2', p2);
      e.bossHudName.textContent = boss.bossName || 'SECTOR BOSS';
      e.bossHudPhase.textContent = p2 ? 'PHA 2 CUỒNG NỘ' : 'PHA 1';
      e.bossHudTimer.textContent = `${Math.ceil(state.bossTimeLeft)}s`;
      e.bossHudFill.style.width = `${pct}%`;
      e.bossHudPct.textContent = `${pct}%`;
    } else {
      e.bossHudBar.classList.add('hidden');
    }

    // Live Event Pills
    if (state.rogueBots.length > 0) {
      e.eventRogue.classList.remove('hidden');
      e.eventRogueText.textContent = `ĐỘT KÍCH (${state.rogueBots.length})`;
    } else {
      e.eventRogue.classList.add('hidden');
    }

    if (state.satelliteNode && state.satelliteNode.alive) {
      e.eventBanner.classList.remove('hidden');
      e.eventText.textContent = `VỆ TINH RƠI (${Math.ceil(state.satelliteTimeLeft)}s)`;
    } else {
      e.eventBanner.classList.add('hidden');
    }

    if (engine.marketSurge) {
      e.eventSurge.classList.remove('hidden');
      e.eventSurgeText.textContent = `${engine.marketSurge.label} x${engine.marketSurge.mult} (${Math.ceil(engine.marketSurge.timeLeft)}s)`;
    } else {
      e.eventSurge.classList.add('hidden');
    }

    if (state.energyOrbs.length > 0) {
      e.eventStorm.classList.remove('hidden');
      e.eventStormText.textContent = `BÃO NĂNG LƯỢNG (${state.energyOrbs.length})`;
    } else {
      e.eventStorm.classList.add('hidden');
    }

    if (engine.shrineBuff) {
      e.eventShrine.classList.remove('hidden');
      e.eventShrineText.textContent = `${engine.shrineBuff.label} (${Math.ceil(engine.shrineBuff.timeLeft)}s)`;
    } else {
      e.eventShrine.classList.add('hidden');
    }

    if (engine.contractBuffTimer > 0) {
      e.eventContractBuff.classList.remove('hidden');
      e.eventBuffText.textContent = `BUFF HĐ x1.25 (${Math.ceil(engine.contractBuffTimer)}s)`;
    } else {
      e.eventContractBuff.classList.add('hidden');
    }

    // Per-Map Special Mechanic Live Pills (Blizzard, Obelisk Armor Break, Thermal Heat)
    const blizzLeft = engine.currentMapId === 'cryo' ? state.mech?.blizzardActive || 0 : 0;
    if (blizzLeft > 0) {
      e.eventBlizzard.classList.remove('hidden');
      e.eventBlizzardText.textContent = `BÃO TUYẾT +25% CRYO (${Math.ceil(blizzLeft)}s)`;
    } else {
      e.eventBlizzard.classList.add('hidden');
    }

    const armorBreakLeft = engine.currentMapId === 'aether' ? state.mech?.bossArmorBreakTimer || 0 : 0;
    if (armorBreakLeft > 0) {
      e.eventArmorBreak.classList.remove('hidden');
      e.eventArmorBreakText.textContent = `PHÁ GIÁP BOSS +40% DMG (${Math.ceil(armorBreakLeft)}s)`;
    } else {
      e.eventArmorBreak.classList.add('hidden');
    }

    if (engine.currentMapId === 'volcano' && (engine.player.heat || 0) > 5) {
      e.eventHeat.classList.remove('hidden');
      const pct = Math.round(engine.player.heat);
      e.eventHeatText.textContent =
        pct >= 100 ? 'QUÁ NHIỆT! RỜI LỖ LỬA!' : `LỖ NHIỆT +45% LASER (${pct}%)`;
    } else {
      e.eventHeat.classList.add('hidden');
    }

    // Quest
    const q = engine.getActiveQuest();
    if (q) {
      e.questCard.classList.remove('hidden');
      const pct = Math.min(1, q.check(engine)) * 100;
      e.questTitle.textContent = q.title;
      e.questDesc.textContent = q.desc;
      e.questFill.style.width = `${pct}%`;
      e.questReward.textContent = q.reward > 0 ? `+${formatMoney(q.reward)}` : 'ENDGAME';
    } else {
      e.questTitle.textContent = 'Chinh phục 4 Hành Tinh!';
      e.questDesc.textContent = 'Săn Boss 2 Pha, max 12 Tài Năng và leo Hạng Thăng Hoa!';
      e.questFill.style.width = '100%';
      e.questReward.textContent = `REBOOT #${engine.reboots}`;
    }

    // Contract
    if (engine.activeContract) {
      const c = engine.activeContract;
      e.contractCard.classList.remove('hidden');
      e.contractTitle.textContent = c.title;
      const pct = Math.min(100, ((c.progress || 0) / Math.max(1, c.target)) * 100);
      e.contractFill.style.width = `${pct}%`;
      e.contractProgress.textContent = `${c.progress || 0}/${c.target}`;
      e.contractReward.textContent = `+${formatMoney(c.reward)}`;
      e.btnRerollContract.disabled = engine.contractRerollCd > 0;
    } else {
      e.contractCard.classList.add('hidden');
    }

    // Engineer Level & XP
    const xpNeed = engine.getXpNeeded();
    e.level.textContent = `Lv.${engine.level} Kỹ Sư`;
    e.xpText.textContent = `${Math.floor(engine.xp)}/${xpNeed} XP`;
    e.xpFill.style.width = `${Math.min(100, (engine.xp / Math.max(1, xpNeed)) * 100)}%`;

    // Shield, Cargo & 7 Materials Telemetry
    const maxS = engine.getPlayerMaxShield();
    const shieldPct = Math.min(100, (engine.player.shield / Math.max(1, maxS)) * 100);
    e.shield.textContent = `${Math.round(engine.player.shield)} / ${maxS}`;
    e.shieldFill.style.width = `${shieldPct}%`;
    if (e.mobileShieldFill) e.mobileShieldFill.style.width = `${shieldPct}%`;
    if (e.mobileShieldText) e.mobileShieldText.textContent = `${Math.round(shieldPct)}%`;

    const cap = engine.getPlayerCapacity();
    e.cargo.textContent = `${engine.player.cargo.length} / ${cap}`;
    e.cargoFill.style.width = `${Math.min(100, (engine.player.cargo.length / cap) * 100)}%`;
    if (e.mobileCargoText) e.mobileCargoText.textContent = `${engine.player.cargo.length}/${cap}`;

    for (const [matId, node] of Object.entries(e.mats)) {
      if (node) node.textContent = `${engine.materials[matId] || 0}`;
    }

    e.drones.textContent = `${engine.drones.length} / ${Object.keys(DRONE_CONFIGS).length}`;
    e.pads.textContent = `${engine.unlockedPads.size} / ${BUY_PADS.length}`;
    e.combo.textContent = `x${engine.getComboMultiplier().toFixed(2)}`;
    e.crit.textContent = `${Math.round(engine.getPlayerCritChance() * 100)}%`;

    // Skill Cooldowns
    this._updateSkillButton(e.skillDash, e.skillDashCd, engine.skillCooldowns.dash, engine.player.dashTimer > 0);
    this._updateSkillButton(e.skillEmp, e.skillEmpCd, engine.skillCooldowns.emp, false);
    this._updateSkillButton(e.skillHyper, e.skillHyperCd, engine.skillCooldowns.hyperbeam, engine.player.hyperbeamTimer > 0);

    e.skillOc.classList.toggle('ready-oc', isReady);
    e.skillOc.classList.toggle('active-skill', isOC);
    e.skillOc.disabled = !isReady;
    if (isOC) {
      e.skillOcCd.textContent = `${Math.ceil(engine.overclockActive)}s`;
      e.skillOcCd.classList.add('show');
    } else if (!isReady) {
      e.skillOcCd.textContent = `${Math.floor(engine.overclockCharge)}%`;
      e.skillOcCd.classList.add('show');
    } else {
      e.skillOcCd.classList.remove('show');
    }

    // Action Badges
    e.badgeCrafting.classList.toggle('hidden', !engine.canCraftAnything());
    e.badgeUpgrades.classList.toggle('hidden', !engine.canAffordAnyUpgrade());
    e.badgeTalents.classList.toggle('hidden', engine.talentPoints <= 0);
    e.badgeTalents.textContent = `${engine.talentPoints}`;
    e.badgeReboot.classList.toggle('hidden', !engine.canReboot());

    // Live in-place modal patching
    if (this.openModalName === 'upgrades') {
      this._ensureUpgradesListDOM(false);
      this._patchUpgradesModal();
    } else if (this.openModalName === 'crafting') {
      this._ensureCraftingDOM(false);
      this._patchCraftingModal();
    } else if (this.openModalName === 'talents') {
      this._ensureTalentsDOM();
      this._patchTalentsModal();
    } else if (this.openModalName === 'maps') {
      this._renderMapsModal(false);
    } else if (this.openModalName === 'reboot') {
      this._ensureTechTreeDOM();
      this._patchRebootModal();
    } else if (this.openModalName === 'achievements' && forceModalRefresh) {
      this._renderAchievementsModal();
    } else if (this.openModalName === 'settings' && forceModalRefresh) {
      this._renderSettingsModal();
    }
  }

  _updateSkillButton(btn, cdEl, cdSec, isActive) {
    btn.classList.toggle('active-skill', isActive);
    if (cdSec > 0.05) {
      btn.disabled = true;
      cdEl.textContent = `${cdSec.toFixed(cdSec < 2 ? 1 : 0)}s`;
      cdEl.classList.add('show');
    } else {
      btn.disabled = false;
      cdEl.classList.remove('show');
    }
  }

  // ---- MAPS + BLUEPRINT GPS MODAL ----

  _renderMapsModal(force) {
    const engine = this.engine;
    const visSig = engine.visiblePads.map((p) => p.id).join(',');
    const wpCdSec = Math.ceil(engine.waypointCooldown || 0);
    const key = `${engine.currentMapId}|${Array.from(engine.unlockedMaps).join(',')}|${engine.pinnedPadId || ''}|${engine.collectedRelics.size}|${wpCdSec}|${visSig}|${MAP_ORDER.map((id) => (engine.mapStates[id]?.bossNode?.alive ? 1 : 0)).join('')}`;
    if (!force && this._builtMapsKey === key) return;
    this._builtMapsKey = key;

    const frag = document.createDocumentFragment();
    for (const id of MAP_ORDER) {
      const m = MAPS[id];
      const unlocked = engine.unlockedMaps.has(id);
      const isCurrent = engine.currentMapId === id;
      const hasBoss = !!engine.mapStates[id]?.bossNode?.alive;
      const relicCount = engine.getMapRelicCount(id);
      const relicDone = relicCount >= 3;
      const bonus = RELIC_BONUSES[id];

      const card = document.createElement('div');
      card.className = `map-card ${isCurrent ? 'current' : ''} ${!unlocked ? 'locked' : ''}`;
      card.innerHTML = `
        <div class="map-card-meta">
          <div class="map-card-title">
            ${pxIcon(m.icon)}
            <span>${m.viName}</span>
            ${hasBoss ? `<span style="color:#fb923c;font-size:12px;">${pxIcon('bossCore', 'sm')} BOSS ĐANG XUẤT HIỆN!</span>` : ''}
          </div>
          <div class="map-card-sub">${m.subtitle}</div>
          <div class="map-card-sub" style="color:#fca5a5;">${pxIcon('warn', 'sm')} Nguy hiểm: ${m.hazardDesc}</div>
          <div class="map-card-tags">
            <span class="map-tag" style="color:${m.dangerColor};">Độ khó: ${m.danger}</span>
            <span class="map-tag">Vật liệu: ${m.exclusiveMat}</span>
            <span class="map-tag ${relicDone ? 'relic-done' : 'relic-tag'}">${pxIcon('star', 'sm')} Cổ Vật: ${relicCount}/3</span>
          </div>
          <div class="map-relic-bonus ${relicDone ? 'unlocked' : ''}">
            ${relicDone ? '[ĐÃ KÍCH HOẠT VĨNH VIỄN]' : '[Thu thập 3/3 Cổ Vật]:'} ${bonus.desc}
          </div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      if (isCurrent) {
        btn.className = 'buy-btn equipped-btn';
        btn.disabled = true;
        btn.innerHTML = `${pxIcon('check', 'sm')} ĐANG Ở ĐÂY`;
      } else if (unlocked) {
        btn.className = 'buy-btn';
        btn.dataset.warp = id;
        btn.innerHTML = `${pxIcon('rocket', 'sm')} DỊCH CHUYỂN`;
      } else {
        btn.className = 'buy-btn purple-btn';
        btn.dataset.openCraft = id;
        btn.innerHTML = `${pxIcon('lock', 'sm')} MỞ TẠI XƯỞNG [C]`;
      }
      card.appendChild(btn);
      frag.appendChild(card);
    }

    // Fast-Travel Waypoints Strip for current planet
    const curFeat = WORLD_FEATURES[engine.currentMapId];
    if (curFeat?.waypoints?.length) {
      const wpHead = document.createElement('div');
      wpHead.className = 'gps-section-head';
      wpHead.innerHTML = `${pxIcon('rocket')} TRẠM DỊCH CHUYỂN NHANH TẠI ${MAPS[engine.currentMapId].name}${wpCdSec > 0 ? ` (Hồi ${wpCdSec}s)` : ' (Hoặc click trực tiếp lên Radar)'}`;
      frag.appendChild(wpHead);

      const wpStrip = document.createElement('div');
      wpStrip.className = 'waypoint-strip';
      for (const wp of curFeat.waypoints) {
        const unlocked = wp.zone === 0 || engine.isZoneUnlocked(wp.zone, engine.currentMapId);
        const wpBtn = document.createElement('button');
        wpBtn.type = 'button';
        wpBtn.className = 'wp-btn';
        wpBtn.dataset.wp = wp.id;
        wpBtn.disabled = !unlocked || wpCdSec > 0;
        wpBtn.innerHTML = `${pxIcon(unlocked ? 'compass' : 'lock', 'sm')} <span>${wp.label}</span>`;
        wpStrip.appendChild(wpBtn);
      }
      frag.appendChild(wpStrip);
    }

    // Blueprint GPS Section for current planet's visible Buy Pads
    const gpsHead = document.createElement('div');
    gpsHead.className = 'gps-section-head';
    gpsHead.innerHTML = `${pxIcon('compass')} ĐỊNH VỊ CÔNG TRÌNH ĐANG SẴN SÀNG TẠI ${MAPS[engine.currentMapId].name}`;
    frag.appendChild(gpsHead);

    if (engine.visiblePads.length === 0) {
      const none = document.createElement('div');
      none.className = 'empty-state';
      none.textContent = 'Tất cả công trình trên hành tinh này đã được xây dựng hoàn tất!';
      frag.appendChild(none);
    } else {
      const gpsGrid = document.createElement('div');
      gpsGrid.className = 'gps-grid';
      for (const pad of engine.visiblePads) {
        const isPinned = engine.pinnedPadId === pad.id;
        const item = document.createElement('div');
        item.className = `gps-card ${isPinned ? 'pinned' : ''}`;
        const info = document.createElement('div');
        info.className = 'gps-card-info';
        info.innerHTML = `<strong>${pad.title}</strong><span>${formatMoney(pad.cost)}</span>`;
        const pinBtn = document.createElement('button');
        pinBtn.type = 'button';
        pinBtn.className = `gps-btn ${isPinned ? 'active' : ''}`;
        pinBtn.dataset.pinPad = pad.id;
        pinBtn.textContent = isPinned ? 'BỎ GHIM' : 'GHIM GPS';
        item.append(info, pinBtn);
        gpsGrid.appendChild(item);
      }
      frag.appendChild(gpsGrid);
    }

    this.el.mapsList.replaceChildren(frag);
  }

  // ---- ENGINEER TALENT TREE MODAL (PERSISTENT DOM) ----

  _ensureTalentsDOM() {
    if (this._talentBuilt) return;
    this._talentBuilt = true;
    this._talentRows.clear();

    const frag = document.createDocumentFragment();
    for (const branch of TALENT_BRANCHES) {
      const col = document.createElement('div');
      col.className = 'talent-branch';
      col.style.borderColor = branch.color;

      const head = document.createElement('div');
      head.className = 'talent-branch-head';
      head.innerHTML = `
        <div class="talent-branch-title" style="color:${branch.color};">
          ${pxIcon(branch.icon)}
          <span>${branch.name}</span>
        </div>
        <div class="talent-branch-desc">${branch.desc}</div>
      `;
      col.appendChild(head);

      for (const t of TALENTS.filter((x) => x.branch === branch.id)) {
        const card = document.createElement('div');
        card.className = 'talent-card';

        const top = document.createElement('div');
        top.className = 'talent-card-top';
        const nameEl = document.createElement('div');
        nameEl.className = 'talent-card-name';
        nameEl.innerHTML = `${pxIcon(t.icon, 'sm')} <span>${t.name}</span>`;
        const lvEl = document.createElement('span');
        lvEl.className = 'talent-card-lv';
        top.append(nameEl, lvEl);

        const descEl = document.createElement('div');
        descEl.className = 'talent-card-desc';
        descEl.textContent = t.desc;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'talent-buy-btn';
        btn.dataset.talent = t.id;

        card.append(top, descEl, btn);
        col.appendChild(card);
        this._talentRows.set(t.id, { t, card, lvEl, btn });
      }
      frag.appendChild(col);
    }
    this.el.talentsGrid.replaceChildren(frag);
  }

  _patchTalentsModal() {
    const engine = this.engine;
    const xpNeed = engine.getXpNeeded();
    this.el.talentPointsVal.textContent = `${engine.talentPoints}`;
    this.el.talentXpBanner.textContent = `Kỹ Sư Lv.${engine.level} • Tiến độ XP: ${Math.floor(engine.xp)} / ${xpNeed} — Đào mỏ, phá Hòm Tiếp Tế, kích Đền Dữ Liệu & diệt Boss để lên cấp!`;

    let totalSpent = 0;
    for (const { t, card, lvEl, btn } of this._talentRows.values()) {
      const lv = engine.talentLevels[t.id] || 0;
      totalSpent += lv;
      const maxed = lv >= t.maxLevel;
      card.classList.toggle('learned', lv > 0);
      lvEl.textContent = `Lv.${lv}/${t.maxLevel}`;
      if (maxed) {
        btn.disabled = true;
        btn.textContent = 'ĐÃ MAX';
      } else {
        btn.disabled = engine.talentPoints <= 0;
        btn.textContent = engine.talentPoints > 0 ? '+1 ĐIỂM TÀI NĂNG' : 'CẦN LÊN CẤP';
      }
    }
    this.el.btnResetTalents.disabled = totalSpent <= 0;
  }

  // ---- CRAFTING & GEAR MODAL ----

  _ensureWarehouseBarDOM() {
    if (this._whCounts.size > 0) return;
    const frag = document.createDocumentFragment();
    for (const mat of Object.values(MATERIALS)) {
      const chip = document.createElement('div');
      chip.className = 'wh-chip';
      chip.title = mat.desc;
      const ico = document.createElement('span');
      ico.className = 'ico';
      ico.innerHTML = pxIcon(mat.icon, 'sm');
      const lbl = document.createTextNode(` ${mat.short}: `);
      const valEl = document.createElement('strong');
      valEl.textContent = '0';
      chip.append(ico, lbl, valEl);
      frag.appendChild(chip);
      this._whCounts.set(mat.id, valEl);
    }
    this.el.craftWarehouseBar.replaceChildren(frag);
  }

  _syncCraftingTabs() {
    const tab = this.engine.craftingTab || 'recipes';
    for (const btn of this.el.craftingTabs.querySelectorAll('[data-ctab]')) {
      btn.classList.toggle('active', btn.dataset.ctab === tab);
    }
  }

  _ensureCraftingDOM(force) {
    const engine = this.engine;
    const tab = engine.craftingTab || 'recipes';
    const sig = `${tab}|${Array.from(engine.craftedRecipes).join(',')}|${Array.from(engine.ownedGear).join(',')}|${Object.values(engine.equippedGear).join(',')}`;
    if (!force && this._builtCraftingKey === sig) return;
    this._builtCraftingKey = sig;
    this._craftRows.clear();
    this._gearRows.clear();
    this._gearSlotLabels.clear();

    const frag = document.createDocumentFragment();

    if (tab === 'recipes') {
      for (const rec of KEY_RECIPES) {
        const done = rec.oneTime && engine.craftedRecipes.has(rec.id);
        const row = document.createElement('div');
        row.className = 'upgrade-item';

        const left = document.createElement('div');
        left.className = 'upgrade-left';
        const icon = document.createElement('div');
        icon.className = 'upgrade-icon';
        icon.innerHTML = pxIcon(rec.icon, 'lg');

        const info = document.createElement('div');
        const nameEl = document.createElement('div');
        nameEl.className = 'upgrade-name';
        nameEl.textContent = rec.name;
        const descEl = document.createElement('div');
        descEl.className = 'upgrade-desc';
        descEl.textContent = rec.desc;
        const costsEl = document.createElement('div');
        costsEl.className = 'cost-pills';
        info.append(nameEl, descEl, costsEl);
        left.append(icon, info);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = done ? 'buy-btn equipped-btn' : 'buy-btn';
        btn.dataset.caction = 'recipe';
        btn.dataset.id = rec.id;

        row.append(left, btn);
        frag.appendChild(row);
        this._craftRows.set(rec.id, { rec, costsEl, btn });
      }
    } else {
      const bar = document.createElement('div');
      bar.className = 'gear-equipped-bar';
      for (const slot of GEAR_SLOTS) {
        const box = document.createElement('div');
        box.className = 'gear-slot-box';
        const lbl = document.createElement('span');
        lbl.innerHTML = `${pxIcon(slot.icon, 'sm')} ${slot.label}`;
        const val = document.createElement('strong');
        box.append(lbl, val);
        bar.appendChild(box);
        this._gearSlotLabels.set(slot.id, val);
      }
      frag.appendChild(bar);

      for (const g of GEAR_MODULES) {
        const slotMeta = GEAR_SLOTS.find((s) => s.id === g.slot);
        const row = document.createElement('div');
        row.className = 'upgrade-item';

        const left = document.createElement('div');
        left.className = 'upgrade-left';
        const icon = document.createElement('div');
        icon.className = 'upgrade-icon';
        icon.innerHTML = pxIcon(g.icon, 'lg');

        const info = document.createElement('div');
        const nameEl = document.createElement('div');
        nameEl.className = 'upgrade-name';
        nameEl.innerHTML = `<span>${g.name}</span> <span class="upgrade-lv">[${slotMeta?.label || g.slot}]</span>`;
        const descEl = document.createElement('div');
        descEl.className = 'upgrade-desc';
        descEl.textContent = g.desc;
        const costsEl = document.createElement('div');
        costsEl.className = 'cost-pills';
        info.append(nameEl, descEl, costsEl);
        left.append(icon, info);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'buy-btn';
        btn.dataset.id = g.id;

        row.append(left, btn);
        frag.appendChild(row);
        this._gearRows.set(g.id, { g, costsEl, btn });
      }
    }

    this.el.craftingList.replaceChildren(frag);
  }

  _patchCraftingModal() {
    const engine = this.engine;
    this.el.craftCredits.textContent = formatMoney(engine.credits);
    for (const [id, el] of this._whCounts.entries()) {
      el.textContent = `${engine.materials[id] || 0}`;
    }

    for (const { rec, costsEl, btn } of this._craftRows.values()) {
      const done = rec.oneTime && engine.craftedRecipes.has(rec.id);
      this._renderCostPills(costsEl, rec.credits, rec.materials, done);
      if (done) {
        btn.disabled = true;
        btn.className = 'buy-btn equipped-btn';
        btn.textContent = 'ĐÃ CHẾ TẠO';
      } else {
        btn.disabled = !engine.canAffordRecipe(rec);
        btn.className = 'buy-btn';
        btn.textContent = rec.consumable ? 'SỬ DỤNG' : 'CHẾ TẠO';
      }
    }

    for (const [slotId, lbl] of this._gearSlotLabels.entries()) {
      const eqId = engine.equippedGear[slotId];
      const eq = GEAR_MODULES.find((x) => x.id === eqId);
      const html = eq ? `${pxIcon(eq.icon, 'sm')} <span>${eq.name}</span>` : '<span>- Trống -</span>';
      if (lbl._lastHtml !== html) {
        lbl._lastHtml = html;
        lbl.innerHTML = html;
      }
    }

    for (const { g, costsEl, btn } of this._gearRows.values()) {
      const owned = engine.ownedGear.has(g.id);
      const equipped = engine.equippedGear[g.slot] === g.id;
      this._renderCostPills(costsEl, g.credits, g.materials, owned);
      if (owned) {
        btn.dataset.caction = 'equipGear';
        btn.disabled = false;
        btn.className = equipped ? 'buy-btn equipped-btn' : 'buy-btn purple-btn';
        btn.textContent = equipped ? 'ĐANG MẶC' : 'TRANG BỊ';
      } else {
        btn.dataset.caction = 'craftGear';
        btn.disabled = !engine.canAffordGear(g);
        btn.className = 'buy-btn';
        btn.textContent = 'CHẾ TẠO';
      }
    }
  }

  _renderCostPills(container, creditsCost, mats, hideIfDone) {
    const html = hideIfDone
      ? '<span class="cost-pill ok">Đã sở hữu</span>'
      : [
          creditsCost > 0
            ? `<span class="cost-pill ${this.engine.credits >= creditsCost ? 'ok' : 'miss'}">${formatMoney(creditsCost)}</span>`
            : '',
          ...Object.entries(mats || {}).map(([matId, qty]) => {
            const have = this.engine.materials[matId] || 0;
            const ok = have >= qty;
            const m = MATERIALS[matId];
            return `<span class="cost-pill ${ok ? 'ok' : 'miss'}">${pxIcon(m?.icon || 'alloy', 'sm')} ${have}/${qty} ${m?.short || matId}</span>`;
          }),
        ].join('');
    if (container._lastHtml !== html) {
      container._lastHtml = html;
      container.innerHTML = html;
    }
  }

  // ---- UPGRADES MODAL (STABLE DOM) ----

  _syncUpgradeToolbar() {
    const tab = this.engine.upgradeTab || 'robot';
    for (const btn of this.el.upgradeTabs.querySelectorAll('[data-tab]')) {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    }
    const showBulk = tab === 'robot' || tab === 'drones';
    this.el.buyModeGroup.classList.toggle('hidden', !showBulk);
    for (const btn of this.el.buyModeGroup.querySelectorAll('[data-buymode]')) {
      const m = btn.dataset.buymode === 'max' ? 'max' : Number(btn.dataset.buymode);
      btn.classList.toggle('active', m === this.engine.buyMode);
    }
  }

  _ensureUpgradesListDOM(force) {
    const engine = this.engine;
    const tab = engine.upgradeTab || 'robot';
    const unlockedFactorySig =
      tab === 'factory'
        ? `${Object.keys(MACHINES).filter((id) => engine.unlockedPads.has(id)).join(',')}|${Object.keys(DROPPERS).filter((id) => engine.unlockedPads.has(id)).join(',')}`
        : tab === 'afk'
          ? `${JSON.stringify(engine.afkLevels)}|${JSON.stringify(engine.afkSettings)}|${engine.currentMapId}|${engine.unlockedPads.size}`
          : '';
    const key = `${tab}::${unlockedFactorySig}::${engine.focusedMachineId || ''}`;
    if (!force && this._builtUpgradeKey === key) return;

    this._builtUpgradeKey = key;
    this._upgradeRows.clear();
    this._factoryRows.clear();
    this._afkRows = new Map();
    this._droneModeBtns.clear();

    const frag = document.createDocumentFragment();

    if (tab === 'robot' || tab === 'drones') {
      if (tab === 'drones') {
        const modeBar = document.createElement('div');
        modeBar.className = 'drone-mode-bar';
        for (const mode of DRONE_MODES) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'drone-mode-card';
          btn.dataset.dronemode = mode.id;
          btn.innerHTML = `<strong>${pxIcon(mode.icon, 'sm')} ${mode.name}</strong><span>${mode.desc}</span>`;
          modeBar.appendChild(btn);
          this._droneModeBtns.set(mode.id, btn);
        }
        frag.appendChild(modeBar);
      }

      const list = PLAYER_UPGRADES.filter((u) => u.tab === tab);
      for (const upg of list) {
        const row = document.createElement('div');
        row.className = 'upgrade-item';

        const left = document.createElement('div');
        left.className = 'upgrade-left';
        const icon = document.createElement('div');
        icon.className = 'upgrade-icon';
        icon.innerHTML = pxIcon(upg.icon, 'lg');

        const info = document.createElement('div');
        const nameLine = document.createElement('div');
        nameLine.className = 'upgrade-name';
        const lvSpan = document.createElement('span');
        lvSpan.className = 'upgrade-lv';
        nameLine.append(document.createTextNode(`${upg.name} `), lvSpan);

        const descLine = document.createElement('div');
        descLine.className = 'upgrade-desc';
        const valSpan = document.createElement('span');
        valSpan.className = 'upgrade-stat';
        descLine.append(document.createTextNode(`${upg.desc} • `), valSpan);

        info.append(nameLine, descLine);
        left.append(icon, info);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'buy-btn';
        btn.dataset.action = 'player';
        btn.dataset.id = upg.id;

        row.append(left, btn);
        frag.appendChild(row);
        this._upgradeRows.set(upg.id, { upg, lvSpan, valSpan, btn });
      }
    } else if (tab === 'factory') {
      const unlockedMachines = Object.values(MACHINES).filter((m) => engine.unlockedPads.has(m.id));
      const unlockedDroppers = Object.values(DROPPERS).filter((d) => engine.unlockedPads.has(d.id));

      if (unlockedMachines.length === 0 && unlockedDroppers.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.innerHTML =
          'Chưa có máy móc nào được xây dựng!<br/>Hãy bước lên ô <strong>Smelter x1.45</strong> màu cam trên sàn để xây máy đầu tiên, sau đó quay lại đây hoặc click thẳng vào máy để nâng cấp lên Lv.6!';
        frag.appendChild(empty);
      } else {
        for (const m of unlockedMachines) {
          const mapCfg = MAPS[m.mapId || 'terra'];
          const lineName = ['?', 'A', 'B', 'C', 'D', 'E'][m.lineId] || 'A';
          const row = this._createFactoryRow({
            kind: 'machine',
            id: m.id,
            iconKey: m.icon || 'factory',
            mapIconKey: mapCfg?.icon || 'terra',
            title: `${m.name} (Line ${lineName})`,
            focused: engine.focusedMachineId === m.id,
          });
          frag.appendChild(row.el);
          this._factoryRows.set(`machine:${m.id}`, { ...row, config: m, kind: 'machine' });
        }
        for (const d of unlockedDroppers) {
          const mapCfg = MAPS[d.mapId || 'terra'];
          const lineName = ['?', 'A', 'B', 'C', 'D', 'E'][d.lineId] || 'A';
          const row = this._createFactoryRow({
            kind: 'dropper',
            id: d.id,
            iconKey: d.icon || 'dropper',
            mapIconKey: mapCfg?.icon || 'terra',
            title: `${d.label} (Line ${lineName})`,
            focused: engine.focusedMachineId === d.id,
          });
          frag.appendChild(row.el);
          this._factoryRows.set(`dropper:${d.id}`, { ...row, config: d, kind: 'dropper' });
        }
      }
    } else if (tab === 'afk') {
      const forecast = getAfkForecast(engine);
      const caps = forecast.caps;

      const hero = document.createElement('div');
      hero.className = `afk-hero ${caps.unlocked ? '' : 'locked'}`;
      hero.innerHTML = `
        <div class="afk-hero-top">
          <div class="afk-hero-title">
            ${pxIcon(caps.unlocked ? 'battery' : 'lock', 'sm')}
            <span>${caps.unlocked ? `TỰ ĐỘNG HÓA AFK ĐANG HOẠT ĐỘNG (${Math.round(caps.efficiency * 100)}% • Trần ${caps.maxHours}h)` : 'CHƯA MỞ KHÓA AFK (Tắt game hiện nhận $0)'}</span>
          </div>
          <span class="afk-rate-pill">${caps.unlocked ? `~${formatMoney(forecast.totalPerHour)}/giờ` : '$0/giờ'}</span>
        </div>
        <div class="afk-map-strip">
          ${forecast.perMap
            .map(
              (m) => `
            <div class="afk-map-chip ${m.weight > 0 && caps.unlocked ? 'on' : ''}">
              <strong>${m.name.split(' ')[0]}</strong>
              <span>${!m.unlocked ? 'Chưa mở' : !caps.unlocked ? 'Tắt' : m.weight <= 0 ? 'Chờ Mạng Map' : `${formatMoney(m.afkPerHour)}/h (${Math.round(m.weight * 100)}%)`}</span>
            </div>
          `
            )
            .join('')}
        </div>
        <div class="afk-queue-strip">
          <strong>Hàng đợi tự động kế tiếp:</strong>
          ${
            !caps.unlocked
              ? 'Hãy mua Bộ Điều Khiển AFK ($2,500) bên dưới để bắt đầu.'
              : [
                  forecast.nextBp ? `Xây [${forecast.nextBp.title}] (${formatMoney(forecast.nextBp.cost)})` : null,
                  forecast.nextMac ? `Nâng [${forecast.nextMac.name} Lv.${forecast.nextMac.lv + 1}] (${formatMoney(forecast.nextMac.cost)})` : null,
                  forecast.nextMap ? `Mở Map [${forecast.nextMap.name}]` : null,
                ]
                  .filter(Boolean)
                  .join(' • ') || 'Chỉ thu tiền & gom vật liệu (mở thêm Quản Đốc / Kiến Trúc Sư để tự nâng cấp theo quy trình).'
          }
        </div>
      `;

      const toggleBar = document.createElement('div');
      toggleBar.className = 'afk-toggle-bar';
      const toggles = [
        { key: 'autoMachine', label: 'Tự nâng Máy & Dropper', unlocked: caps.coreLv >= 1 && caps.macLv >= 1 },
        { key: 'autoBlueprint', label: 'Tự xây Công Trình & Lò Điện', unlocked: caps.coreLv >= 1 && caps.bpLv >= 1 },
        { key: 'autoMap', label: 'Tự mở Hành Tinh mới', unlocked: caps.coreLv >= 2 && caps.multiLv >= 2 },
      ];
      for (const tg of toggles) {
        const on = tg.unlocked && engine.afkSettings[tg.key] !== false;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `afk-toggle-btn ${on ? 'on' : ''}`;
        btn.dataset.afktoggle = tg.key;
        btn.disabled = !tg.unlocked;
        btn.innerHTML = `${pxIcon(on ? 'check' : 'lock', 'sm')} <span>${tg.label}: ${!tg.unlocked ? 'Chưa mở' : on ? 'BẬT' : 'TẮT'}</span>`;
        toggleBar.appendChild(btn);
      }
      hero.appendChild(toggleBar);
      frag.appendChild(hero);

      for (const upg of AFK_UPGRADES) {
        const row = document.createElement('div');
        row.className = 'upgrade-item';

        const left = document.createElement('div');
        left.className = 'upgrade-left';
        const icon = document.createElement('div');
        icon.className = 'upgrade-icon';
        icon.innerHTML = pxIcon(upg.icon, 'lg');

        const info = document.createElement('div');
        const nameLine = document.createElement('div');
        nameLine.className = 'upgrade-name';
        const lvSpan = document.createElement('span');
        lvSpan.className = 'upgrade-lv';
        nameLine.append(document.createTextNode(`${upg.name} `), lvSpan);

        const descLine = document.createElement('div');
        descLine.className = 'upgrade-desc';
        const valSpan = document.createElement('span');
        valSpan.className = 'upgrade-stat';
        descLine.append(document.createTextNode(`${upg.desc} • `), valSpan);

        info.append(nameLine, descLine);
        left.append(icon, info);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'buy-btn';
        btn.dataset.action = 'afk';
        btn.dataset.id = upg.id;

        row.append(left, btn);
        frag.appendChild(row);
        this._afkRows.set(upg.id, { upg, lvSpan, valSpan, btn });
      }
    }

    this.el.upgradesList.replaceChildren(frag);

    if (tab === 'factory' && engine.focusedMachineId) {
      const targetEl = this.el.upgradesList.querySelector('.upgrade-item.focused');
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  _createFactoryRow({ kind, id, iconKey, mapIconKey, title, focused }) {
    const el = document.createElement('div');
    el.className = `upgrade-item${focused ? ' focused' : ''}`;

    const left = document.createElement('div');
    left.className = 'upgrade-left';
    const iconEl = document.createElement('div');
    iconEl.className = 'upgrade-icon';
    iconEl.innerHTML = pxIcon(iconKey, 'lg');

    const info = document.createElement('div');
    const nameLine = document.createElement('div');
    nameLine.className = 'upgrade-name';
    const mapBadge = document.createElement('span');
    mapBadge.className = 'ico';
    mapBadge.innerHTML = pxIcon(mapIconKey, 'sm');
    const lvSpan = document.createElement('span');
    lvSpan.className = 'upgrade-lv';
    const tierBadge = document.createElement('span');
    tierBadge.className = 'upgrade-stars';
    nameLine.append(mapBadge, document.createTextNode(` ${title} `), lvSpan, tierBadge);

    const descSpan = document.createElement('div');
    descSpan.className = 'upgrade-desc';

    info.append(nameLine, descSpan);
    left.append(iconEl, info);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'buy-btn';
    btn.dataset.action = kind;
    btn.dataset.id = id;

    el.append(left, btn);
    return { el, lvSpan, tierBadge, descSpan, btn };
  }

  _patchUpgradesModal() {
    const engine = this.engine;
    if (!engine) return;
    this.el.modalCredits.textContent = formatMoney(engine.credits);

    for (const [modeId, btn] of this._droneModeBtns.entries()) {
      btn.classList.toggle('active', engine.droneMode === modeId);
    }

    for (const { upg, lvSpan, valSpan, btn } of this._upgradeRows.values()) {
      const lv = engine.upgradeLevels[upg.id] || 0;
      const maxed = lv >= upg.maxLevel;
      lvSpan.textContent = `Lv.${lv}/${upg.maxLevel}`;

      if (maxed) {
        valSpan.textContent = `${upg.formatValue(lv)} (MAX)`;
        btn.disabled = true;
        btn.textContent = 'ĐÃ MAX';
      } else {
        const info = getBulkUpgradeInfo(upg, lv, engine.credits, engine.buyMode);
        const nextVal = upg.formatValue(lv + info.count);
        valSpan.textContent = `${upg.formatValue(lv)} -> ${nextVal}`;
        btn.disabled = !info.affordable;
        btn.textContent =
          info.count > 1 ? `+${info.count} (${formatMoney(info.totalCost)})` : formatMoney(info.totalCost);
      }
    }

    for (const row of this._factoryRows.values()) {
      const { config, kind, lvSpan, tierBadge, descSpan, btn } = row;
      if (kind === 'machine') {
        const lv = engine.getMachineLevel(config.id);
        const maxed = lv >= config.maxLevel;
        lvSpan.textContent = `Lv.${lv}/${config.maxLevel}`;
        tierBadge.textContent = lv > 1 ? `[+${lv - 1}]` : '';

        if (config.isDuplicator) {
          const curPct = Math.round(engine.getDuplicatorChance(config.id) * 100);
          const nextPct = Math.min(78, curPct + Math.round((config.clonePerLevel || 0) * 100));
          descSpan.textContent = maxed
            ? `Tỉ lệ nhân bản: ${curPct}% • Hệ số x${engine.getMachineEffectiveMult(config.id).toFixed(2)}`
            : `Nhân bản: ${curPct}% -> ${nextPct}% • +${Math.round((config.multPerLevel || 0) * 100)}% giá trị`;
        } else {
          const curM = (config.mult + (lv - 1) * config.multPerLevel).toFixed(2);
          const nextM = (config.mult + lv * config.multPerLevel).toFixed(2);
          const goldenBonus = lv >= 2 ? ` • SP Vàng +${(Math.max(0, lv - 2) * 2.5).toFixed(1)}%` : '';
          descSpan.textContent = maxed
            ? `Hệ số tối đa: x${curM}${goldenBonus}`
            : `Hệ số: x${curM} -> x${nextM} (từ Lv.3 mở SP Vàng x1.65!)`;
        }

        if (maxed) {
          btn.disabled = true;
          btn.textContent = 'ĐÃ MAX';
        } else {
          const cost = getMachineLevelCost(config, lv);
          btn.disabled = engine.credits < cost;
          btn.textContent = formatMoney(cost);
        }
      } else {
        const lv = engine.getDropperLevel(config.id);
        const maxed = lv >= config.maxLevel;
        lvSpan.textContent = `Lv.${lv}/${config.maxLevel}`;
        tierBadge.textContent = lv > 1 ? `[+${lv - 1}]` : '';
        const curRate = (1 + (lv - 1) * 0.22).toFixed(2);
        const nextRate = (1 + lv * 0.22).toFixed(2);
        const rarePct = Math.min(32, (lv - 1) * 6);
        descSpan.textContent = maxed
          ? `Tốc độ thả: x${curRate} • Quặng hiếm: ${rarePct}%`
          : `Tốc độ thả: x${curRate} -> x${nextRate} • Quặng hiếm: ${rarePct}% -> ${Math.min(32, lv * 6)}%`;

        if (maxed) {
          btn.disabled = true;
          btn.textContent = 'ĐÃ MAX';
        } else {
          const cost = getDropperLevelCost(config, lv);
          btn.disabled = engine.credits < cost;
          btn.textContent = formatMoney(cost);
        }
      }
    }

    if (this._afkRows) {
      for (const { upg, lvSpan, valSpan, btn } of this._afkRows.values()) {
        const lv = engine.afkLevels[upg.id] || 0;
        const maxed = lv >= upg.maxLevel;
        const reqMet = !upg.requires || (engine.afkLevels[upg.requires.id] || 0) >= upg.requires.level;
        lvSpan.textContent = `Lv.${lv}/${upg.maxLevel}`;
        valSpan.textContent = upg.formatLevel(lv);

        if (maxed) {
          btn.disabled = true;
          btn.textContent = 'ĐÃ MAX';
        } else if (!reqMet) {
          const reqLabel =
            upg.requires.id === 'afk_core'
              ? 'AFK Core'
              : upg.requires.id === 'afk_auto_machine'
                ? 'Quản Đốc'
                : 'AFK';
          btn.disabled = true;
          btn.textContent = `Cần ${reqLabel} Lv.${upg.requires.level}`;
        } else {
          const cost = getAfkUpgradeCost(upg, lv);
          btn.disabled = engine.credits < cost;
          btn.textContent = formatMoney(cost);
        }
      }
    }
  }

  // ---- REBOOT / TECH TREE MODAL ----

  _ensureTechTreeDOM() {
    if (this._techBuilt) return;
    this._techBuilt = true;
    this._techRows.clear();

    const frag = document.createDocumentFragment();
    for (const tech of QUANTUM_TECH) {
      const card = document.createElement('div');
      card.className = 'upgrade-item';

      const left = document.createElement('div');
      left.className = 'upgrade-left';
      const icon = document.createElement('div');
      icon.className = 'upgrade-icon';
      icon.innerHTML = pxIcon(tech.icon, 'lg');

      const info = document.createElement('div');
      const nameLine = document.createElement('div');
      nameLine.className = 'upgrade-name';
      const lvSpan = document.createElement('span');
      lvSpan.className = 'upgrade-lv';
      nameLine.append(document.createTextNode(`${tech.name} `), lvSpan);

      const desc = document.createElement('div');
      desc.className = 'upgrade-desc';
      desc.textContent = tech.desc;

      info.append(nameLine, desc);
      left.append(icon, info);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'buy-btn purple-btn';
      btn.dataset.tech = tech.id;

      card.append(left, btn);
      frag.appendChild(card);
      this._techRows.set(tech.id, { tech, lvSpan, btn });
    }
    this.el.techTreeList.replaceChildren(frag);
  }

  _patchRebootModal() {
    const engine = this.engine;
    const pending = engine.getPendingRebootChips();
    const agiStage = engine.getAGIStage();
    const chipPct = Math.round(engine.getQuantumChipBonus() * 100);
    const rank = engine.getAscensionRank();
    this.el.rebootLifetime.textContent = formatMoney(engine.lifetimeCredits);
    this.el.rebootAgiStatus.textContent =
      agiStage >= 3 ? `ĐÃ KÍCH HOẠT (+4 QC) • ${rank.title}` : `Đang lắp ráp (${agiStage} / 3) • ${rank.title}`;
    this.el.rebootCurrentChips.textContent = `${engine.quantumChips} QC (+${chipPct}% thu nhập)`;
    this.el.rebootPendingChips.textContent = `+${pending} QC`;
    this.el.btnDoReboot.disabled = pending < 1;
    this.el.rebootHint.textContent =
      pending >= 1
        ? `Reboot sẽ reset nhà máy, bản đồ & vật liệu (GIỮ NGUYÊN Cấp & Tài Năng) để nhận ngay +${pending} Quantum Chips!`
        : 'Đạt $4.00B tổng thu nhập hoặc hoàn thiện AGI Core (3/3) để mở khóa Reboot.';

    for (const { tech, lvSpan, btn } of this._techRows.values()) {
      const lv = engine.techLevels[tech.id] || 0;
      const isEndless = tech.maxLevel >= 999;
      const maxed = !isEndless && lv >= tech.maxLevel;
      const cost = getTechCost(tech, lv);
      lvSpan.textContent = isEndless ? `Lv.${lv} (Vô hạn)` : `Lv.${lv}/${tech.maxLevel}`;
      btn.disabled = maxed || engine.quantumChips < cost;
      btn.textContent = maxed ? 'ĐÃ MAX' : `${cost} QC`;
    }
  }

  _renderAchievementsModal() {
    const engine = this.engine;
    const count = engine.achievements.size;
    this.el.achBonusBanner.innerHTML = `Đã mở ${count}/${ACHIEVEMENTS.length} mốc • Bonus thu nhập vĩnh viễn: <strong>+${count * 3}%</strong> (+3% mỗi thành tựu)`;

    const frag = document.createDocumentFragment();
    for (const ach of ACHIEVEMENTS) {
      const done = engine.achievements.has(ach.id);
      const card = document.createElement('div');
      card.className = `ach-card ${done ? 'done' : ''}`;
      card.innerHTML = `
        <div>
          <div class="upgrade-name">${done ? pxIcon('star', 'sm') : pxIcon('lock', 'sm')} <span>${ach.name}</span></div>
          <div class="upgrade-desc">${ach.desc}</div>
        </div>
        <span class="ach-badge">${done ? '+3% ĐÃ NHẬN' : 'CHƯA MỞ'}</span>
      `;
      frag.appendChild(card);
    }
    this.el.achievementsList.replaceChildren(frag);
  }

  _renderSettingsModal() {
    this._syncSoundButtons();
    this._applyDisplayScale();
    const secsAgo = Math.max(0, Math.floor((Date.now() - this.engine.lastSaveAt) / 1000));
    this.el.settingLastSave.textContent = `Lần lưu gần nhất: ${secsAgo} giây trước (Tự lưu mỗi 10s).`;
  }
}

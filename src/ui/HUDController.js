import { formatMoney, formatDuration } from '../data/format.js';
import { BUY_PADS } from '../data/pads.js';
import {
  PLAYER_UPGRADES,
  QUANTUM_TECH,
  ACHIEVEMENTS,
  getUpgradeCost,
  getTechCost,
} from '../data/upgrades.js';
import { SaveManager } from '../game/persistence/SaveManager.js';

export class HUDController {
  constructor() {
    this.engine = null;
    this.openModalName = null;

    this.el = {
      credits: document.getElementById('hud-credits'),
      income: document.getElementById('hud-income'),
      chips: document.getElementById('hud-chips'),
      mult: document.getElementById('hud-mult'),
      overclockBar: document.getElementById('overclock-bar'),
      overclockLabel: document.getElementById('overclock-label'),
      overclockPct: document.getElementById('overclock-pct'),
      overclockFill: document.getElementById('overclock-fill'),
      eventBanner: document.getElementById('event-banner'),
      eventText: document.getElementById('event-text'),
      questCard: document.getElementById('quest-card'),
      questTitle: document.getElementById('quest-title'),
      questDesc: document.getElementById('quest-desc'),
      questFill: document.getElementById('quest-fill'),
      questReward: document.getElementById('quest-reward'),
      cargo: document.getElementById('hud-cargo'),
      cargoFill: document.getElementById('hud-cargo-fill'),
      drones: document.getElementById('hud-drones'),
      pads: document.getElementById('hud-pads'),
      badgeUpgrades: document.getElementById('badge-upgrades'),
      badgeReboot: document.getElementById('badge-reboot'),
      btnUpgrades: document.getElementById('btn-upgrades'),
      btnReboot: document.getElementById('btn-reboot'),
      btnAchievements: document.getElementById('btn-achievements'),
      btnSound: document.getElementById('btn-sound'),
      btnSettings: document.getElementById('btn-settings'),
      btnHome: document.getElementById('btn-home'),
      toasts: document.getElementById('toast-container'),
      backdrop: document.getElementById('modal-backdrop'),
      modals: {
        upgrades: document.getElementById('modal-upgrades'),
        reboot: document.getElementById('modal-reboot'),
        achievements: document.getElementById('modal-achievements'),
        settings: document.getElementById('modal-settings'),
        offline: document.getElementById('modal-offline'),
      },
      upgradesList: document.getElementById('upgrades-list'),
      rebootLifetime: document.getElementById('reboot-lifetime'),
      rebootAgiStatus: document.getElementById('reboot-agi-status'),
      rebootCurrentChips: document.getElementById('reboot-current-chips'),
      rebootPendingChips: document.getElementById('reboot-pending-chips'),
      btnDoReboot: document.getElementById('btn-do-reboot'),
      rebootHint: document.getElementById('reboot-hint'),
      techTreeList: document.getElementById('tech-tree-list'),
      achievementsList: document.getElementById('achievements-list'),
      settingSoundToggle: document.getElementById('setting-sound-toggle'),
      settingLastSave: document.getElementById('setting-last-save'),
      btnManualSave: document.getElementById('btn-manual-save'),
      saveCodeBox: document.getElementById('save-code-box'),
      btnExportSave: document.getElementById('btn-export-save'),
      btnImportSave: document.getElementById('btn-import-save'),
      btnHardReset: document.getElementById('btn-hard-reset'),
      offlineDuration: document.getElementById('offline-duration'),
      offlineAmount: document.getElementById('offline-amount'),
      btnClaimOffline: document.getElementById('btn-claim-offline'),
    };
  }

  attach(engine) {
    this.engine = engine;
    this._bindUI();
    this._syncSoundButtons();
  }

  _bindUI() {
    const e = this.el;
    e.btnUpgrades.addEventListener('click', () => {
      this.engine.sound.unlock();
      this.engine.toggleModal('upgrades');
    });
    e.btnReboot.addEventListener('click', () => {
      this.engine.sound.unlock();
      this.engine.toggleModal('reboot');
    });
    e.btnAchievements.addEventListener('click', () => {
      this.engine.sound.unlock();
      this.engine.toggleModal('achievements');
    });
    e.btnSettings.addEventListener('click', () => {
      this.engine.sound.unlock();
      this.engine.toggleModal('settings');
    });
    e.btnHome.addEventListener('click', () => {
      this.engine.sound.unlock();
      this.engine.teleportHome();
    });

    const toggleSound = () => {
      this.engine.sound.setEnabled(!this.engine.sound.enabled);
      if (this.engine.sound.enabled) this.engine.sound.unlock();
      this._syncSoundButtons();
      this.engine.saveGame(true);
    };
    e.btnSound.addEventListener('click', toggleSound);
    e.settingSoundToggle.addEventListener('click', toggleSound);

    e.backdrop.addEventListener('click', (ev) => {
      if (ev.target === e.backdrop || ev.target.dataset?.close === 'true') {
        this.engine.closeModal();
      }
    });

    e.btnDoReboot.addEventListener('click', () => {
      if (this.engine.canReboot()) {
        this.engine.performReboot();
        this.renderModalContent('reboot');
      }
    });

    e.btnManualSave.addEventListener('click', () => {
      this.engine.saveGame(false);
      this.renderModalContent('settings');
    });

    e.btnExportSave.addEventListener('click', () => {
      const code = SaveManager.exportCode(this.engine);
      e.saveCodeBox.value = code;
      e.saveCodeBox.select();
      navigator.clipboard?.writeText(code).catch(() => {});
      this.toast('Đã xuất & sao chép mã Save vào clipboard!', 'success');
    });

    e.btnImportSave.addEventListener('click', () => {
      const parsed = SaveManager.parseCode(e.saveCodeBox.value);
      if (!parsed) {
        this.toast('Mã Save không hợp lệ! Hãy kiểm tra lại.', 'gold');
        return;
      }
      this.engine.applySaveData(parsed, false);
      this.engine.saveGame(true);
      this.engine.emitHUD(true);
      this.engine.closeModal();
      this.toast('Đã nhập Save thành công!', 'success');
    });

    e.btnHardReset.addEventListener('click', () => {
      if (window.confirm('Bạn có chắc muốn xóa toàn bộ tiến độ (bao gồm cả Quantum Chips) và chơi lại từ đầu?')) {
        this.engine.hardReset();
      }
    });

    e.btnClaimOffline.addEventListener('click', () => {
      this.engine.claimOfflineEarnings();
      this.engine.closeModal();
    });
  }

  _syncSoundButtons() {
    const on = this.engine.sound.enabled;
    this.el.btnSound.textContent = on ? '🔊' : '🔇';
    this.el.settingSoundToggle.textContent = on ? 'Đang BẬT' : 'Đang TẮT';
  }

  openModal(name) {
    this.openModalName = name;
    this.el.backdrop.classList.remove('hidden');
    for (const [k, node] of Object.entries(this.el.modals)) {
      node.classList.toggle('hidden', k !== name);
    }
    this.renderModalContent(name);
  }

  closeModal() {
    this.openModalName = null;
    this.el.backdrop.classList.add('hidden');
    for (const node of Object.values(this.el.modals)) {
      node.classList.add('hidden');
    }
  }

  showOfflineModal(info) {
    this.el.offlineDuration.textContent = `Thời gian vắng mặt: ${formatDuration(info.durationSec)}`;
    this.el.offlineAmount.textContent = `+${formatMoney(info.earned)}`;
    this.engine.activeModal = 'offline';
    this.openModal('offline');
  }

  toast(message, variant = 'info') {
    const item = document.createElement('div');
    item.className = `toast ${variant}`;
    item.textContent = message;
    this.el.toasts.appendChild(item);
    setTimeout(() => {
      item.style.opacity = '0';
      item.style.transform = 'translateX(20px)';
      item.style.transition = 'opacity 0.25s, transform 0.25s';
      setTimeout(() => item.remove(), 260);
    }, 3400);
  }

  update(engine, forceModalRefresh = false) {
    const e = this.el;
    e.credits.textContent = formatMoney(engine.credits);
    e.income.textContent = `+${formatMoney(engine.incomePerSec)}/s`;
    e.chips.textContent = `${engine.quantumChips}`;
    e.mult.textContent = `x${engine.getGlobalCreditMultiplier().toFixed(2)}`;

    // Overclock Bar
    const isOC = engine.overclockActive > 0;
    e.overclockBar.classList.toggle('active', isOC);
    e.overclockLabel.textContent = isOC
      ? `OVERCLOCK x2 (${Math.ceil(engine.overclockActive)}s)`
      : 'OVERCLOCK CHARGE';
    e.overclockPct.textContent = `${Math.round(engine.overclockCharge)}%`;
    e.overclockFill.style.width = `${Math.min(100, engine.overclockCharge)}%`;

    // Satellite Drop Banner
    if (engine.satelliteNode && engine.satelliteNode.alive) {
      e.eventBanner.classList.remove('hidden');
      e.eventText.textContent = `VỆ TINH RƠI! (${Math.ceil(engine.satelliteTimeLeft)}s)`;
    } else {
      e.eventBanner.classList.add('hidden');
    }

    // Quest Card
    const q = engine.getActiveQuest();
    if (q) {
      e.questCard.classList.remove('hidden');
      const pct = Math.min(1, q.check(engine)) * 100;
      e.questTitle.textContent = q.title;
      e.questDesc.textContent = q.desc;
      e.questFill.style.width = `${pct}%`;
      e.questReward.textContent = q.reward > 0 ? `+${formatMoney(q.reward)}` : 'ENDGAME';
    } else {
      e.questTitle.textContent = 'Chinh phục kỷ nguyên AI!';
      e.questDesc.textContent = 'Tiếp tục tối ưu nhà máy và tích lũy thêm Quantum Chips qua mỗi lần Reboot.';
      e.questFill.style.width = '100%';
      e.questReward.textContent = `REBOOT #${engine.reboots}`;
    }

    // Cargo & Mini Stats
    const cap = engine.getPlayerCapacity();
    e.cargo.textContent = `${engine.player.cargo.length} / ${cap}`;
    e.cargoFill.style.width = `${Math.min(100, (engine.player.cargo.length / cap) * 100)}%`;
    e.drones.textContent = `${engine.drones.length} / 4`;
    e.pads.textContent = `${engine.unlockedPads.size} / ${BUY_PADS.length}`;

    // Notification Badges
    e.badgeUpgrades.classList.toggle('hidden', !engine.canAffordAnyUpgrade());
    e.badgeReboot.classList.toggle('hidden', !engine.canReboot());

    if (this.openModalName && (forceModalRefresh || this.openModalName === 'upgrades' || this.openModalName === 'reboot')) {
      this.renderModalContent(this.openModalName);
    }
  }

  renderModalContent(name) {
    const engine = this.engine;
    if (!engine) return;

    if (name === 'upgrades') {
      const frag = document.createDocumentFragment();
      for (const upg of PLAYER_UPGRADES) {
        const lv = engine.upgradeLevels[upg.id] || 0;
        const maxed = lv >= upg.maxLevel;
        const cost = getUpgradeCost(upg, lv);
        const canBuy = !maxed && engine.credits >= cost;

        const row = document.createElement('div');
        row.className = 'upgrade-item';
        row.innerHTML = `
          <div class="upgrade-left">
            <div class="upgrade-icon">${upg.icon}</div>
            <div>
              <div class="upgrade-name">${upg.name} <span class="upgrade-lv">Lv.${lv}/${upg.maxLevel}</span></div>
              <div class="upgrade-desc">${upg.desc} • Hiện tại: <strong>${upg.formatValue(lv)}</strong></div>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = 'buy-btn';
        btn.disabled = !canBuy;
        btn.textContent = maxed ? 'MAX' : formatMoney(cost);
        btn.addEventListener('click', () => engine.buyPlayerUpgrade(upg.id));
        row.appendChild(btn);
        frag.appendChild(row);
      }
      this.el.upgradesList.replaceChildren(frag);
    } else if (name === 'reboot') {
      const pending = engine.getPendingRebootChips();
      const agiStage = engine.getAGIStage();
      this.el.rebootLifetime.textContent = formatMoney(engine.lifetimeCredits);
      this.el.rebootAgiStatus.textContent =
        agiStage >= 3 ? 'ĐÃ KÍCH HOẠT (+2 ◆ Bonus!)' : `Đang lắp ráp (${agiStage} / 3)`;
      this.el.rebootCurrentChips.textContent = `${engine.quantumChips} ◆ (+${engine.quantumChips * 25}% thu nhập)`;
      this.el.rebootPendingChips.textContent = `+${pending} ◆`;
      this.el.btnDoReboot.disabled = pending < 1;
      this.el.rebootHint.textContent =
        pending >= 1
          ? `Reboot sẽ reset nhà máy & tiền để nhận ngay +${pending} Quantum Chips vĩnh viễn!`
          : 'Đạt $1.00M tổng thu nhập hoặc hoàn thiện AGI Core (3/3) để mở khóa Reboot.';

      const frag = document.createDocumentFragment();
      for (const tech of QUANTUM_TECH) {
        const lv = engine.techLevels[tech.id] || 0;
        const maxed = lv >= tech.maxLevel;
        const cost = getTechCost(tech, lv);
        const canBuy = !maxed && engine.quantumChips >= cost;

        const card = document.createElement('div');
        card.className = 'upgrade-item';
        card.innerHTML = `
          <div class="upgrade-left">
            <div class="upgrade-icon">${tech.icon}</div>
            <div>
              <div class="upgrade-name">${tech.name} <span class="upgrade-lv">Lv.${lv}/${tech.maxLevel}</span></div>
              <div class="upgrade-desc">${tech.desc}</div>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = 'buy-btn purple-btn';
        btn.disabled = !canBuy;
        btn.textContent = maxed ? 'MAX' : `${cost} ◆`;
        btn.addEventListener('click', () => engine.buyQuantumTech(tech.id));
        card.appendChild(btn);
        frag.appendChild(card);
      }
      this.el.techTreeList.replaceChildren(frag);
    } else if (name === 'achievements') {
      const frag = document.createDocumentFragment();
      for (const ach of ACHIEVEMENTS) {
        const done = engine.achievements.has(ach.id);
        const card = document.createElement('div');
        card.className = `ach-card ${done ? 'done' : ''}`;
        card.innerHTML = `
          <div>
            <div class="upgrade-name">${done ? '★ ' : ''}${ach.name}</div>
            <div class="upgrade-desc">${ach.desc}</div>
          </div>
          <span class="ach-badge">${done ? 'HOÀN THÀNH' : 'CHƯA MỞ'}</span>
        `;
        frag.appendChild(card);
      }
      this.el.achievementsList.replaceChildren(frag);
    } else if (name === 'settings') {
      const secsAgo = Math.max(0, Math.floor((Date.now() - engine.lastSaveAt) / 1000));
      this.el.settingLastSave.textContent = `Lần lưu gần nhất: ${secsAgo} giây trước (Tự lưu mỗi 10s).`;
    }
  }
}

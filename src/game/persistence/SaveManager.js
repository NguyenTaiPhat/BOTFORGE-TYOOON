const SAVE_KEY = 'botforge_tycoon_save_v1';

export class SaveManager {
  static serialize(engine) {
    return {
      version: 1,
      savedAt: Date.now(),
      credits: engine.credits,
      lifetimeCredits: engine.lifetimeCredits,
      quantumChips: engine.quantumChips,
      reboots: engine.reboots,
      unlockedPads: Array.from(engine.unlockedPads),
      padProgress: { ...engine.padProgress },
      upgradeLevels: { ...engine.upgradeLevels },
      techLevels: { ...engine.techLevels },
      completedQuests: Array.from(engine.completedQuests),
      achievements: Array.from(engine.achievements),
      stats: { ...engine.stats },
      soundEnabled: engine.sound.enabled,
      passiveRate: engine.estimatePassiveIncomePerSec(),
    };
  }

  static save(engine) {
    try {
      const payload = SaveManager.serialize(engine);
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  static loadRaw() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
    } catch {
      return null;
    }
  }

  static clear() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
  }

  static exportCode(engine) {
    const json = JSON.stringify(SaveManager.serialize(engine));
    return btoa(unescape(encodeURIComponent(json)));
  }

  static parseCode(code) {
    const clean = (code || '').trim();
    if (!clean) return null;
    try {
      const json = decodeURIComponent(escape(atob(clean)));
      const data = JSON.parse(json);
      if (!data || typeof data !== 'object' || typeof data.credits !== 'number') {
        return null;
      }
      return data;
    } catch {
      return null;
    }
  }
}

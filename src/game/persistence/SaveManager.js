const SAVE_KEY = 'botforge_tycoon_save_v1';

export class SaveManager {
  static serialize(engine) {
    return {
      version: 5,
      savedAt: Date.now(),
      credits: engine.credits,
      lifetimeCredits: engine.lifetimeCredits,
      quantumChips: engine.quantumChips,
      reboots: engine.reboots,
      level: engine.level,
      xp: engine.xp,
      talentPoints: engine.talentPoints,
      talentLevels: { ...engine.talentLevels },
      pinnedPadId: engine.pinnedPadId || null,
      collectedRelics: Array.from(engine.collectedRelics || []),
      currentMapId: engine.currentMapId,
      unlockedMaps: Array.from(engine.unlockedMaps),
      materials: { ...engine.materials },
      craftedRecipes: Array.from(engine.craftedRecipes),
      ownedGear: Array.from(engine.ownedGear),
      equippedGear: { ...engine.equippedGear },
      unlockedPads: Array.from(engine.unlockedPads),
      padProgress: { ...engine.padProgress },
      upgradeLevels: { ...engine.upgradeLevels },
      afkLevels: { ...engine.afkLevels },
      afkSettings: { ...engine.afkSettings },
      machineLevels: { ...engine.machineLevels },
      dropperLevels: { ...engine.dropperLevels },
      techLevels: { ...engine.techLevels },
      droneMode: engine.droneMode,
      buyMode: engine.buyMode,
      activeContract: engine.activeContract ? { ...engine.activeContract } : null,
      completedQuests: Array.from(engine.completedQuests),
      achievements: Array.from(engine.achievements),
      stats: { ...engine.stats },
      soundEnabled: engine.sound.enabled,
      bgmEnabled: engine.sound.bgmEnabled,
      sfxVolume: engine.sound.sfxVolume,
      bgmVolume: engine.sound.bgmVolume,
      uiScale: engine.uiScale,
      textScale: engine.textScale,
      passiveRate: engine.estimateBaselinePassivePerSec(),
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
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  static parseCode(code) {
    const clean = (code || '').trim();
    if (!clean) return null;
    try {
      const binary = atob(clean);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const json = new TextDecoder().decode(bytes);
      const data = JSON.parse(json);
      if (!data || typeof data !== 'object' || typeof data.credits !== 'number') return null;
      return data;
    } catch {
      try {
        const json = decodeURIComponent(escape(atob(clean)));
        const data = JSON.parse(json);
        if (!data || typeof data !== 'object' || typeof data.credits !== 'number') return null;
        return data;
      } catch {
        return null;
      }
    }
  }
}

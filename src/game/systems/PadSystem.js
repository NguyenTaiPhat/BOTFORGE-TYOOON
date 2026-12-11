import { BUY_PADS } from '../../data/pads.js';
import { MATERIALS } from '../../data/crafting.js';

export function getVisiblePads(engine, mapId = engine.currentMapId) {
  const list = [];
  for (const pad of BUY_PADS) {
    if ((pad.mapId || 'terra') !== mapId) continue;
    if (engine.unlockedPads.has(pad.id)) continue;
    const ready = pad.requires.every((req) => engine.unlockedPads.has(req));
    if (ready) list.push(pad);
  }
  return list;
}

export function canPayPadRequirements(engine, pad) {
  if (pad.requiresRecipe && !engine.craftedRecipes.has(pad.requiresRecipe)) {
    return { ok: false, reason: 'Cần chế tạo Ma Trận Singularity trong Xưởng [C]!' };
  }
  if (pad.materials) {
    for (const [matId, qty] of Object.entries(pad.materials)) {
      if ((engine.materials[matId] || 0) < qty) {
        const m = MATERIALS[matId];
        return {
          ok: false,
          reason: `Thiếu ${m?.short || matId} (${engine.materials[matId] || 0}/${qty})`,
        };
      }
    }
  }
  return { ok: true, reason: '' };
}

export function updatePads(engine, dt) {
  const { player } = engine;
  const visible = getVisiblePads(engine, engine.currentMapId);
  engine.visiblePads = visible;

  for (const [id, prog] of engine.unlockAnims.entries()) {
    const next = prog + dt * 2.6;
    if (next >= 1) engine.unlockAnims.delete(id);
    else engine.unlockAnims.set(id, next);
  }

  if (engine.activeModal) return;

  const speedMult = engine.techLevels.fastBlueprint ? 3.0 : 1.0;

  for (const pad of visible) {
    const inside = Math.abs(player.x - pad.x) <= 64 && Math.abs(player.y - pad.y) <= 44;
    if (!inside) continue;

    // Check material / recipe requirements first!
    const reqCheck = canPayPadRequirements(engine, pad);
    if (!reqCheck.ok) {
      engine.padWarnCd = Math.max(0, (engine.padWarnCd || 0) - dt);
      if (engine.padWarnCd <= 0) {
        engine.padWarnCd = 1.6;
        engine.vfx.spawnFloatingText(pad.x, pad.y - 36, reqCheck.reason, '#fbbf24', 11);
      }
      continue;
    }

    const paid = engine.padProgress[pad.id] || 0;
    const remaining = Math.max(0, pad.cost - paid);
    if (remaining <= 0) {
      completePad(engine, pad);
      continue;
    }

    if (engine.credits <= 0) continue;

    const drainDuration = 0.45 / speedMult;
    const drainRate = Math.max(25, pad.cost / drainDuration);
    const spend = Math.min(engine.credits, remaining, drainRate * dt);

    if (spend > 0) {
      engine.credits = Math.max(0, engine.credits - spend);
      engine.padProgress[pad.id] = paid + spend;

      engine.padTickTimer -= dt;
      if (engine.padTickTimer <= 0) {
        engine.padTickTimer = 0.065;
        const pct = Math.min(1, engine.padProgress[pad.id] / pad.cost);
        engine.sound.playPadTick(pct);
        engine.vfx.spawnArcOrb(player.x, player.y - 6, pad.x, pad.y, '#4ade80', 0.22);
      }

      if (engine.padProgress[pad.id] >= pad.cost - 0.01) {
        engine.padProgress[pad.id] = pad.cost;
        completePad(engine, pad);
      }
    }
  }
}

function completePad(engine, pad) {
  if (engine.unlockedPads.has(pad.id)) return;
  const reqCheck = canPayPadRequirements(engine, pad);
  if (!reqCheck.ok) return;

  // Consume required materials upon completion!
  if (pad.materials) {
    for (const [matId, qty] of Object.entries(pad.materials)) {
      engine.materials[matId] = Math.max(0, (engine.materials[matId] || 0) - qty);
    }
  }

  engine.unlockedPads.add(pad.id);
  delete engine.padProgress[pad.id];
  engine.unlockAnims.set(pad.id, 0);

  if (pad.category === 'gate') {
    engine.sound.playBarrierUnlock();
  } else {
    engine.sound.playUnlock();
  }
  engine.vfx.spawnBurst(pad.x, pad.y, pad.accent || '#22c55e', 24);
  engine.vfx.spawnRing(pad.x, pad.y, pad.accent || '#4ade80', 78);
  engine.vfx.playFx('collectBurst', pad.x, pad.y, { palette: 'gold', scale: 1.35, speed: 1.4 });
  engine.vfx.spawnFloatingText(pad.x, pad.y - 30, `MỞ KHÓA: ${pad.title}!`, '#4ade80', 15);
  engine.screenShake = Math.max(engine.screenShake, 6);

  engine.onPadUnlocked(pad);
}

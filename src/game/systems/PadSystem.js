import { BUY_PADS } from '../../data/pads.js';

export function getVisiblePads(engine) {
  const list = [];
  for (const pad of BUY_PADS) {
    if (engine.unlockedPads.has(pad.id)) continue;
    const ready = pad.requires.every((req) => engine.unlockedPads.has(req));
    if (ready) list.push(pad);
  }
  return list;
}

export function updatePads(engine, dt) {
  const { player } = engine;
  const visible = getVisiblePads(engine);
  engine.visiblePads = visible;

  // Update unlock pop-in animations
  for (const [id, prog] of engine.unlockAnims.entries()) {
    const next = prog + dt * 2.6;
    if (next >= 1) {
      engine.unlockAnims.delete(id);
    } else {
      engine.unlockAnims.set(id, next);
    }
  }

  const speedMult = engine.techLevels.fastBlueprint ? 3.0 : 1.0;

  for (const pad of visible) {
    const inside =
      Math.abs(player.x - pad.x) <= 62 && Math.abs(player.y - pad.y) <= 42;

    if (!inside) continue;

    const paid = engine.padProgress[pad.id] || 0;
    const remaining = Math.max(0, pad.cost - paid);
    if (remaining <= 0) {
      completePad(engine, pad);
      continue;
    }

    if (engine.credits <= 0) continue;

    // Drain smoothly in ~0.55s (or faster for cheap pads / Fast Blueprint tech)
    const drainDuration = Math.max(0.28, Math.min(0.75, 0.45)) / speedMult;
    const drainRate = Math.max(25, pad.cost / drainDuration);
    const spend = Math.min(engine.credits, remaining, drainRate * dt);

    if (spend > 0) {
      engine.credits -= spend;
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
  engine.unlockedPads.add(pad.id);
  delete engine.padProgress[pad.id];
  engine.unlockAnims.set(pad.id, 0);

  engine.sound.playUnlock();
  engine.vfx.spawnBurst(pad.x, pad.y, pad.accent || '#22c55e', 24);
  engine.vfx.spawnRing(pad.x, pad.y, pad.accent || '#4ade80', 78);
  engine.vfx.spawnFloatingText(pad.x, pad.y - 30, `MỞ KHÓA: ${pad.title}!`, '#4ade80', 15);
  engine.screenShake = Math.max(engine.screenShake, 6);

  engine.onPadUnlocked(pad);
}

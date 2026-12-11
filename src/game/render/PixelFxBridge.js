// Live bridge embedding patch-gg/pixelfx (2-buffer color + additive light pixel VFX)
// directly into BOTFORGE TYCOON's world-space Canvas 2D renderer at crisp nearest-neighbor scale.

import { createFrame, clearFrame, createFx, composite, PAL } from '../pixelfx/core/index.js';
import * as empBlast from '../pixelfx/fx/scifi/emp-blast.js';
import * as plasmaExplosion from '../pixelfx/fx/explosions/plasma-explosion.js';
import * as critHit from '../pixelfx/fx/impacts/crit-hit.js';
import * as hitSpark from '../pixelfx/fx/impacts/hit-spark.js';
import * as flamePillar from '../pixelfx/fx/fire/flame-pillar.js';
import * as holySmite from '../pixelfx/fx/holy/smite.js';
import * as thunderclap from '../pixelfx/fx/lightning/thunderclap.js';
import * as collectBurst from '../pixelfx/fx/pickups/collect-burst.js';
import * as levelUp from '../pixelfx/fx/ui/level-up.js';
import * as manaBurst from '../pixelfx/fx/arcane/mana-burst.js';
import * as frostNova from '../pixelfx/fx/ice/frost-nova.js';
import * as coinDrop from '../pixelfx/fx/spawn/coin-drop.js';
import * as energyCore from '../pixelfx/fx/scifi/energy-core.js';
import * as teleporterPad from '../pixelfx/fx/scifi/teleporter-pad.js';
import * as brazier from '../pixelfx/fx/fire/brazier.js';
import * as iceCrystal from '../pixelfx/fx/ice/ice-crystal.js';
import * as runeCircle from '../pixelfx/fx/arcane/rune-circle.js';
import * as powerStar from '../pixelfx/fx/pickups/power-star.js';

const FX_REGISTRY = {
  empBlast,
  plasmaExplosion,
  critHit,
  hitSpark,
  flamePillar,
  smite: holySmite,
  thunderclap,
  collectBurst,
  levelUp,
  manaBurst,
  frostNova,
  coinDrop,
  energyCore,
  teleporterPad,
  brazier,
  iceCrystal,
  runeCircle,
  powerStar,
};

// Transparent dummy actor so character-aware pixelfx effects render pure VFX over our custom Pixel Mecha-Bot
const EMPTY_ACTOR = {
  x: 0,
  y: 0,
  w: 1,
  h: 1,
  mask: { w: 1, h: 1, data: new Uint8Array(1) },
  pixels: new Uint32Array(1),
};

export const PIXELFX_NAMES = Object.keys(FX_REGISTRY);

export class PixelFxBridge {
  constructor() {
    this.instances = [];
    this.ambientLoops = new Map();
    this.surfaces = new Map();
    this.seedCounter = 1;
    this.frameCounter = 0;
    this.maxInstances = 14;
  }

  _getSurface(w, h) {
    const key = `${w}x${h}`;
    let s = this.surfaces.get(key);
    if (!s) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      s = {
        w,
        h,
        frame: createFrame(w, h, 0, 0),
        canvas,
        ctx,
        imgData: ctx.createImageData(w, h),
      };
      this.surfaces.set(key, s);
    }
    return s;
  }

  spawn(name, worldX, worldY, opts = {}) {
    const mod = FX_REGISTRY[name];
    if (!mod) return;

    if (this.instances.length >= this.maxInstances) {
      this.instances.shift();
    }

    const meta = mod.meta || {};
    const [w, h] = meta.size || [128, 128];
    const [ox, oy] = meta.origin || [Math.floor(w / 2), Math.floor(h / 2)];

    const fxOpts = {
      ...opts,
      x: ox,
      y: oy,
      seed: opts.seed ?? (this.seedCounter++ * 17 + 3),
    };

    if (typeof fxOpts.palette === 'string' && PAL[fxOpts.palette]) {
      fxOpts.palette = PAL[fxOpts.palette];
    }
    if (meta.actor && !fxOpts.actor) {
      fxOpts.actor = EMPTY_ACTOR;
    }

    // Remove bridge-only knobs before passing to pixelfx
    const scale = opts.scale ?? 1.4;
    const speed = opts.speed ?? 1.25;
    const light = opts.light ?? 0.95;
    delete fxOpts.scale;
    delete fxOpts.speed;

    const fx = createFx(mod, fxOpts);
    // Advance 1 tiny step so frame-0 flashes appear immediately on trigger
    fx.update(0.016);

    this.instances.push({
      name,
      fx,
      x: worldX,
      y: worldY,
      w,
      h,
      ox,
      oy,
      scale,
      speed,
      light,
    });
  }

  update(dt) {
    for (let i = this.instances.length - 1; i >= 0; i--) {
      const inst = this.instances[i];
      inst.fx.update(dt * inst.speed);
      if (inst.fx.done()) {
        this.instances.splice(i, 1);
      }
    }
  }

  render(ctx) {
    if (this.instances.length === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const inst of this.instances) {
      const surf = this._getSurface(inst.w, inst.h);
      clearFrame(surf.frame);
      inst.fx.draw(surf.frame);
      composite(surf.frame, surf.imgData.data, null, inst.light);
      surf.ctx.putImageData(surf.imgData, 0, 0);

      const dw = Math.round(inst.w * inst.scale);
      const dh = Math.round(inst.h * inst.scale);
      const dx = Math.round(inst.x - inst.ox * inst.scale);
      const dy = Math.round(inst.y - inst.oy * inst.scale);
      ctx.drawImage(surf.canvas, dx, dy, dw, dh);
    }
    ctx.restore();
  }

  renderAmbient(ctx, specs, dt, camera, viewW, viewH, zoom = 1) {
    if (!specs || specs.length === 0) return;
    this.frameCounter++;
    const safeZoom = Math.max(0.35, zoom || 1);
    const halfW = (viewW || 1280) / 2 / safeZoom + 180;
    const halfH = (viewH || 800) / 2 / safeZoom + 180;
    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (const spec of specs) {
      if (
        Math.abs(spec.x - camera.x) > halfW ||
        Math.abs(spec.y - camera.y) > halfH
      ) {
        continue;
      }

      const mod = FX_REGISTRY[spec.name];
      if (!mod) continue;

      const paletteKey = typeof spec.palette === 'string' ? spec.palette : 'default';
      let entry = this.ambientLoops.get(spec.id);
      if (!entry || entry.name !== spec.name || entry.paletteKey !== paletteKey) {
        const meta = mod.meta || {};
        const [w, h] = meta.size || [112, 112];
        const [ox, oy] = meta.origin || [Math.floor(w / 2), Math.floor(h / 2)];
        const fxOpts = {
          x: ox,
          y: oy,
          seed: spec.seed ?? (this.seedCounter++ * 23 + 7),
        };
        if (typeof spec.palette === 'string' && PAL[spec.palette]) {
          fxOpts.palette = PAL[spec.palette];
        }
        if (meta.actor) {
          fxOpts.actor = EMPTY_ACTOR;
        }
        const fx = createFx(mod, fxOpts);
        fx.update((this.seedCounter % 7) * 0.25);
        entry = {
          name: spec.name,
          paletteKey,
          fx,
          w,
          h,
          ox,
          oy,
          lastFrame: this.frameCounter,
        };
        this.ambientLoops.set(spec.id, entry);
      }

      entry.lastFrame = this.frameCounter;
      entry.fx.update(safeDt * (spec.speed ?? 1.0));

      const surf = this._getSurface(entry.w, entry.h);
      clearFrame(surf.frame);
      entry.fx.draw(surf.frame);
      composite(surf.frame, surf.imgData.data, null, spec.light ?? 0.9);
      surf.ctx.putImageData(surf.imgData, 0, 0);

      const scale = spec.scale ?? 1.0;
      const dw = Math.round(entry.w * scale);
      const dh = Math.round(entry.h * scale);
      const dx = Math.round(spec.x - entry.ox * scale);
      const dy = Math.round(spec.y - entry.oy * scale);
      ctx.drawImage(surf.canvas, dx, dy, dw, dh);
    }

    ctx.restore();

    if (this.frameCounter % 90 === 0 && this.ambientLoops.size > 0) {
      for (const [id, entry] of this.ambientLoops) {
        if (this.frameCounter - entry.lastFrame > 240) {
          this.ambientLoops.delete(id);
        }
      }
    }
  }
}

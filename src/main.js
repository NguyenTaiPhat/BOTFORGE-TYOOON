import { GameEngine } from './game/Engine.js';
import { HUDController } from './ui/HUDController.js';

const canvas = document.getElementById('game-canvas');
const minimapCanvas = document.getElementById('minimap-canvas');

const hud = new HUDController();

const engine = new GameEngine(canvas, minimapCanvas, {
  onHUDUpdate: (eng, force) => hud.update(eng, force),
  onOpenModal: (name) => hud.openModal(name),
  onCloseModal: () => hud.closeModal(),
  onToast: (msg, variant) => hud.toast(msg, variant),
  onOfflineEarnings: (info) => hud.showOfflineModal(info),
});

hud.attach(engine);
engine.start();

// Expose for live debugging in DevTools if desired
window.__BOTFORGE__ = engine;

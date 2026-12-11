import { GameEngine } from './game/Engine.js';
import { HUDController } from './ui/HUDController.js';

const canvas = document.getElementById('game-canvas');
const minimapCanvas = document.getElementById('minimap-canvas');

const hud = new HUDController();

const engine = new GameEngine(canvas, minimapCanvas, {
  onHUDUpdate: (eng, force) => hud.update(eng, force),
  onOpenModal: (name) => hud.openModal(name),
  onCloseModal: () => hud.closeModal(),
  onToast: (msg, variant, icon) => hud.toast(msg, variant, icon),
  onOfflineEarnings: (info) => hud.showOfflineModal(info),
  onLegacyMigration: (info) => hud.showLegacyMigrationModal(info),
  onGameStarted: () => hud.hideTitleScreen(),
});

hud.attach(engine);
engine.start();

window.__BOTFORGE__ = engine;

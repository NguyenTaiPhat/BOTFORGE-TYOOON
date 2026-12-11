// 16-Bit Pixel Art Tile Pattern Bakery (Forager / Starbound Crisp Style)
// Generates seamless 64x64 pixel-art repeating terrain & factory deck patterns once at startup.

function createTileCanvas(size = 64) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function bakeGroundPattern(mapId) {
  const { c, ctx } = createTileCanvas(64);
  const p = 2; // 2x2 crisp pixel texel scale -> 32x32 art grid

  if (mapId === 'terra') {
    // Crisp dark slate earth with industrial pebbles & tufts
    px(ctx, 0, 0, 64, 64, '#131c2e');
    // Subtle pixel stone blocks
    px(ctx, 0, 0, 64, p, '#19243a');
    px(ctx, 0, 32, 64, p, '#19243a');
    px(ctx, 0, 0, p, 32, '#19243a');
    px(ctx, 32, 32, p, 32, '#19243a');
    // Scattered bright pixel pebbles & moss/bolts
    px(ctx, 10, 12, 4, 2, '#1f2e4a');
    px(ctx, 12, 10, 2, 2, '#293d61');
    px(ctx, 44, 18, 4, 4, '#1b2840');
    px(ctx, 44, 18, 2, 2, '#2d4368');
    px(ctx, 20, 46, 6, 2, '#1e2c46');
    px(ctx, 50, 50, 2, 2, '#2c4166');
    px(ctx, 6, 52, 2, 2, '#1f363d');
  } else if (mapId === 'volcano') {
    // Charred basalt brick with glowing magma seams
    px(ctx, 0, 0, 64, 64, '#1f100e');
    px(ctx, 0, 30, 64, 2, '#2b1612');
    px(ctx, 30, 0, 2, 32, '#2b1612');
    px(ctx, 12, 32, 2, 32, '#2b1612');
    // Glowing lava cracks
    px(ctx, 8, 12, 6, 2, '#9a3412');
    px(ctx, 10, 12, 2, 2, '#f97316');
    px(ctx, 42, 44, 8, 2, '#7c2d12');
    px(ctx, 46, 44, 4, 2, '#ea580c');
    px(ctx, 48, 44, 2, 2, '#fde047');
    px(ctx, 22, 50, 4, 2, '#3b1d17');
  } else if (mapId === 'cryo') {
    // Frosted space ice with bright cyan glints & dark blue seams
    px(ctx, 0, 0, 64, 64, '#0d1b2e');
    px(ctx, 0, 0, 64, 2, '#142945');
    px(ctx, 0, 32, 64, 2, '#142945');
    px(ctx, 32, 0, 2, 64, '#142945');
    // Ice crystal glints
    px(ctx, 10, 10, 6, 2, '#1e3f66');
    px(ctx, 12, 8, 2, 2, '#38bdf8');
    px(ctx, 46, 20, 4, 2, '#234a78');
    px(ctx, 18, 48, 4, 2, '#234a78');
    px(ctx, 50, 48, 2, 2, '#67e8f9');
  } else {
    // Map 4: Aether Citadel — Golden-trimmed ancient marble pixel flagstones!
    px(ctx, 0, 0, 64, 64, '#1b1628');
    px(ctx, 0, 0, 64, 2, '#2a2240');
    px(ctx, 0, 32, 64, 2, '#2a2240');
    px(ctx, 0, 0, 2, 64, '#2a2240');
    px(ctx, 32, 0, 2, 64, '#2a2240');
    // Subtle golden pixel inlays
    px(ctx, 14, 14, 4, 4, '#2d2547');
    px(ctx, 15, 15, 2, 2, '#b45309');
    px(ctx, 46, 46, 4, 4, '#2d2547');
    px(ctx, 47, 47, 2, 2, '#f59e0b');
    px(ctx, 46, 14, 2, 2, '#3b305c');
  }
  return c;
}

function bakeFactoryDeckPattern(mapId) {
  const { c, ctx } = createTileCanvas(32);
  const bg =
    mapId === 'volcano'
      ? '#2d1a16'
      : mapId === 'cryo'
        ? '#142840'
        : mapId === 'aether'
          ? '#261e3a'
          : '#1a273e';
  const line =
    mapId === 'volcano'
      ? '#3e241e'
      : mapId === 'cryo'
        ? '#1d3959'
        : mapId === 'aether'
          ? '#392d57'
          : '#243554';
  const rivet =
    mapId === 'volcano'
      ? '#5c3329'
      : mapId === 'cryo'
        ? '#315882'
        : mapId === 'aether'
          ? '#a16207'
          : '#38507a';

  px(ctx, 0, 0, 32, 32, bg);
  px(ctx, 0, 0, 32, 2, line);
  px(ctx, 0, 0, 2, 32, line);
  // Corner pixel rivets
  px(ctx, 4, 4, 2, 2, rivet);
  px(ctx, 26, 4, 2, 2, rivet);
  px(ctx, 4, 26, 2, 2, rivet);
  px(ctx, 26, 26, 2, 2, rivet);
  // Subtle deck vent grating
  px(ctx, 12, 14, 8, 2, line);
  px(ctx, 12, 18, 8, 2, line);
  return c;
}

export class PixelTileBank {
  constructor() {
    this.ground = {};
    this.deck = {};
    for (const id of ['terra', 'volcano', 'cryo', 'aether']) {
      this.ground[id] = bakeGroundPattern(id);
      this.deck[id] = bakeFactoryDeckPattern(id);
    }
  }

  getGroundPattern(ctx, mapId) {
    return ctx.createPattern(this.ground[mapId] || this.ground.terra, 'repeat');
  }

  getDeckPattern(ctx, mapId) {
    return ctx.createPattern(this.deck[mapId] || this.deck.terra, 'repeat');
  }
}

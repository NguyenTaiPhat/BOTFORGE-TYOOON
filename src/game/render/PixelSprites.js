// 16-Bit Pixel Art Sprite Bakery (Forager / Starbound Crisp-Outline Style)
// Pre-bakes integer-grid sprites onto Offscreen Canvases once at startup for crisp 60 FPS rendering.

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function drawGrid(ctx, rows, palette, ox = 0, oy = 0) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

function bakeMatrix(rows, palette) {
  const h = rows.length;
  const w = rows[0].length;
  const { c, ctx } = makeCanvas(w, h);
  drawGrid(ctx, rows, palette);
  return c;
}

// Player Mecha-Bot (16x16 pixel matrix, crisp black outline + bright visor + wings by tier)
function bakePlayerFrame(tier, frame, hyper = false) {
  const accent = hyper ? '#fde047' : tier >= 3 ? '#c084fc' : tier >= 2 ? '#22d3ee' : '#38bdf8';
  const hi = hyper ? '#fef9c3' : tier >= 3 ? '#f5d0fe' : '#bae6fd';
  const body = tier >= 3 ? '#3b2458' : tier >= 2 ? '#1e3a5f' : '#28364d';
  const bodyHi = tier >= 3 ? '#5b3982' : tier >= 2 ? '#335985' : '#475c7a';
  const flame = frame === 0 ? '#f97316' : '#fde047';

  const pal = {
    k: '#0d111d',
    b: body,
    h: bodyHi,
    a: accent,
    i: hi,
    w: '#ffffff',
    f: flame,
    m: '#94a3b8',
    s: '#475569',
  };

  const rowsBase = [
    '....kkkkkkkk....',
    '...khhhhhhhhk...',
    '..khhbbbbbbhhk..',
    '.kskbbbbbbbaaak.',
    '.kskbbbaaaaiiwk.',
    'kffkbbbaaaaiiwkk',
    'kffkbbbbbbbaaaak',
    '.kskbbbbbbbbhhk.',
    '.kskbbbbbbbaaak.',
    'kffkbbbaaaaiiwkk',
    'kffkbbbaaaaiiwk.',
    '.kskbbbbbbbaaak.',
    '..khhbbbbbbhhk..',
    '...khhhhhhhhk...',
    '....kkkkkkkk....',
    '................',
  ];

  // Facing RIGHT pixel mecha-bot (rotates cleanly or snaps nicely)
  const rowsTier0 = [
    '................',
    '....kkkkkk......',
    '...kssssssk.....',
    '...khhhhhhkk....',
    '..kkhbbbbbbkk...',
    '.kfkbbbbbaaawk..',
    'kffkbbbbaaawwkk.',
    'kffkbbbbaaaiwmmk',
    'kffkbbbbaaaiwmmk',
    'kffkbbbbaaawwkk.',
    '.kfkbbbbbaaawk..',
    '..kkhbbbbbbkk...',
    '...khhhhhhkk....',
    '...kssssssk.....',
    '....kkkkkk......',
    '................',
  ];

  const rowsTier1 = [
    '..kkk...........',
    '.kaakkkkkk......',
    '.kaaksssssk.....',
    '..kkhhhhhhkk....',
    '..kkhbbbbbbkk...',
    '.kfkbbbbbaaawk..',
    'kffkbbbbaaawwkk.',
    'kffkbbbbaaaiwmmk',
    'kffkbbbbaaaiwmmk',
    'kffkbbbbaaawwkk.',
    '.kfkbbbbbaaawk..',
    '..kkhbbbbbbkk...',
    '..kkhhhhhhkk....',
    '.kaaksssssk.....',
    '.kaakkkkkk......',
    '..kkk...........',
  ];

  const rowsTier2 = [
    '.kkkk...........',
    'kiaiakkkkk......',
    'kaaaakssssk.....',
    '.kkkhhhhhhkkk...',
    '..kkhbbbbbbkmmk.',
    '.kfkbbbbbaaakkk.',
    'kffkbbbbaaawwkk.',
    'kffkbbbbaaaiiwk.',
    'kffkbbbbaaaiiwk.',
    'kffkbbbbaaawwkk.',
    '.kfkbbbbbaaakkk.',
    '..kkhbbbbbbkmmk.',
    '.kkkhhhhhhkkk...',
    'kaaaakssssk.....',
    'kiaiakkkkk......',
    '.kkkk...........',
  ];

  const chosen = tier >= 2 ? rowsTier2 : tier >= 1 ? rowsTier1 : rowsTier0;
  return bakeMatrix(chosen, pal);
}

// Ore Rock / Crystal Node (16x16 pixel art with crisp outline, facets, optional golden shine)
function bakeOreSprite(color, accent, isMega, isGolden, crackLevel = 0) {
  const pal = {
    k: '#0d111d',
    c: isGolden ? '#facc15' : color,
    a: isGolden ? '#fef9c3' : accent,
    d: '#1e293b',
    w: '#ffffff',
    x: '#090d16',
  };

  const shape = isMega
    ? [
        '......kkkk......',
        '....kkwaaakk....',
        '...kwaaaaccck...',
        '..kwaaaccccckk..',
        '.kwaacccccccack.',
        '.kaacccwwcccack.',
        'kaccccwaaccccack',
        'kacccccaccccccdk',
        'kacccccccccdddkk',
        'kacccccccdddddk.',
        '.kccccccdddddk..',
        '.kcccccdddddk...',
        '..kcccdddddk....',
        '...kddddddk.....',
        '....kkkkkk......',
        '................',
      ]
    : [
        '................',
        '.....kkkkkk.....',
        '...kkwaaaakk....',
        '..kwaaacccckk...',
        '.kwaacccccccck..',
        '.kacccwaacccck..',
        'kaccccaacccccdk.',
        'kacccccccccdddk.',
        'kacccccccdddddk.',
        '.kccccccdddddk..',
        '.kcccccdddddk...',
        '..kcccdddddk....',
        '...kddddddk.....',
        '....kkkkkk......',
        '................',
        '................',
      ];

  const canvas = bakeMatrix(shape, pal);
  if (crackLevel > 0) {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0d111d';
    if (crackLevel >= 1) {
      ctx.fillRect(6, 5, 1, 3);
      ctx.fillRect(7, 7, 2, 1);
      ctx.fillRect(8, 8, 1, 2);
    }
    if (crackLevel >= 2) {
      ctx.fillRect(4, 8, 3, 1);
      ctx.fillRect(9, 4, 1, 3);
      ctx.fillRect(10, 6, 2, 1);
      ctx.fillRect(6, 10, 2, 1);
    }
  }
  return canvas;
}

// Machine sprites (20x24 pixel art straddling conveyor!)
function bakeMachineSprite(color, accent, style, frame) {
  const { c, ctx } = makeCanvas(20, 28);
  const dark = '#0d111d';
  const steel = '#334155';
  const steelHi = '#64748b';
  const glow = frame === 0 ? color : accent;

  // Top arch housing
  ctx.fillStyle = dark;
  ctx.fillRect(1, 0, 18, 8);
  ctx.fillStyle = steel;
  ctx.fillRect(2, 1, 16, 6);
  ctx.fillStyle = steelHi;
  ctx.fillRect(3, 1, 14, 2);
  ctx.fillStyle = color;
  ctx.fillRect(4, 4, 12, 2);

  // Bottom arch housing
  ctx.fillStyle = dark;
  ctx.fillRect(1, 20, 18, 8);
  ctx.fillStyle = steel;
  ctx.fillRect(2, 21, 16, 6);
  ctx.fillStyle = steelHi;
  ctx.fillRect(3, 21, 14, 2);
  ctx.fillStyle = color;
  ctx.fillRect(4, 24, 12, 2);

  // Side support pillars
  ctx.fillStyle = dark;
  ctx.fillRect(2, 7, 3, 14);
  ctx.fillRect(15, 7, 3, 14);
  ctx.fillStyle = steel;
  ctx.fillRect(3, 8, 1, 12);
  ctx.fillRect(16, 8, 1, 12);

  // Center active pixel beam / effect
  ctx.fillStyle = glow;
  if (style === 'laser') {
    const sx = frame === 0 ? 7 : 11;
    ctx.fillRect(sx, 7, 2, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, 8, 1, 12);
  } else if (style === 'duplicator') {
    ctx.fillRect(6, 8, 2, 12);
    ctx.fillRect(12, 8, 2, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(frame === 0 ? 8 : 10, 11, 2, 6);
  } else if (style === 'quantum') {
    ctx.fillRect(7, 9, 6, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(frame === 0 ? 8 : 10, 12, 2, 4);
  } else {
    // furnace / arch twin bars
    ctx.fillRect(6, 7, 2, 14);
    ctx.fillRect(12, 7, 2, 14);
    if (frame === 1) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(9, 10, 2, 8);
    }
  }
  return c;
}

// Drone sprite (14x14 pixel art, 2 rotor frames)
function bakeDroneSprite(color, role, frame) {
  const pal = {
    k: '#0d111d',
    c: color,
    h: '#e0f2fe',
    s: '#1e293b',
    r: frame === 0 ? '#94a3b8' : '#e2e8f0',
    g: role === 'support' ? '#4ade80' : '#fde047',
  };
  const rows =
    frame === 0
      ? [
          'rrk........krr',
          '.rk..kkkk..kr.',
          '..k.kcccck.k..',
          '...kcssssck...',
          '..kcsggggsck..',
          '..kcsghhgsck..',
          '..kcsggggsck..',
          '...kcssssck...',
          '..k.kcccck.k..',
          '.rk..kkkk..kr.',
          'rrk........krr',
        ]
      : [
          '.r..........r.',
          'rrk..kkkk..krr',
          '..k.kcccck.k..',
          '...kcssssck...',
          '..kcsggggsck..',
          '..kcsghhgsck..',
          '..kcsggggsck..',
          '...kcssssck...',
          '..k.kcccck.k..',
          'rrk..kkkk..krr',
          '.r..........r.',
        ];
  return bakeMatrix(rows, pal);
}

// Enemy Sprite (Glitch Bot / Magma Golem / Void Sentinel / Aether Guardian)
function bakeEnemySprite(mapId, frame) {
  const paletteByMap = {
    terra: { main: '#e11d48', hi: '#fda4af', core: '#fde047', dark: '#4c0519' },
    volcano: { main: '#ea580c', hi: '#fdba74', core: '#fef08a', dark: '#431407' },
    cryo: { main: '#9333ea', hi: '#e9d5ff', core: '#67e8f9', dark: '#2e1065' },
    aether: { main: '#d97706', hi: '#fef08a', core: '#ffffff', dark: '#451a03' },
  }[mapId] || { main: '#e11d48', hi: '#fda4af', core: '#fde047', dark: '#4c0519' };

  const pal = {
    k: '#0d111d',
    m: paletteByMap.main,
    h: paletteByMap.hi,
    c: frame === 0 ? paletteByMap.core : '#ffffff',
    d: paletteByMap.dark,
  };
  const rows = [
    '....kk....kk....',
    '...khhk..khhk...',
    '..kmmmmkkmmmmk..',
    '.kmmddddddddmmk.',
    'kmmddmccccmddmmk',
    'kmddmcchhccmddmk',
    'kmddmcchhccmddmk',
    'kmmddmccccmddmmk',
    '.kmmddddddddmmk.',
    '..kmmmmmmmmmmk..',
    '...kmmk..kmmk...',
    '..khhk....khhk..',
    '..kkk......kkk..',
  ];
  return bakeMatrix(rows, pal);
}

// Giant Pixel Art Boss (24x24 pixel matrix -> drawn at 3x = 72x72 crisp!)
function bakeBossSprite(mapId, frame, phase2 = false) {
  const colors = {
    terra: { c: '#ea580c', h: '#fde047', d: '#7c2d12', eye: '#ffffff' },
    volcano: { c: '#dc2626', h: '#fb923c', d: '#450a0a', eye: '#fef08a' },
    cryo: { c: '#7e22ce', h: '#67e8f9', d: '#1e1b4b', eye: '#f0abfc' },
    aether: { c: '#f59e0b', h: '#fef08a', d: '#451a03', eye: '#38bdf8' },
  }[mapId] || { c: '#ea580c', h: '#fde047', d: '#7c2d12', eye: '#ffffff' };

  const pal = {
    k: '#0d111d',
    c: phase2 && frame === 1 ? '#ef4444' : colors.c,
    h: colors.h,
    d: colors.d,
    e: frame === 0 ? colors.eye : '#ffffff',
  };

  const rows = [
    '.......kkkkkkkkkk.......',
    '.....kkhhhhhhhhhhkk.....',
    '....khhccccccccccchk....',
    '...khccddddddddddcckk...',
    '..khcddddccccccddddchk..',
    '.khcdddccchhhhcccdddchk.',
    '.kccddccheeeeeehccddcck.',
    'kccddccheeehheeehccddcck',
    'kccddccheeheehheehcddcck',
    'kccddccheeeeeeeeccddcckk',
    'kccddccchheeeehhccddcckk',
    'kccdddcccchhhhccccdddcck',
    '.kccddddccccccccddddcck.',
    '.khcddddddddddddddddchk.',
    '..khccddhhddddhhddccchk.',
    '...khccddddddddddccchk..',
    '....khhccccccccccchhk...',
    '.....kkddddddddddkk.....',
    '.......kkkkkkkkkk.......',
  ];
  return bakeMatrix(rows, pal);
}

// Interactive Supply Crate (14x14) & Ancient Data Shrine (16x20)
function bakeCrateSprite() {
  return bakeMatrix(
    [
      'kkkkkkkkkkkkkk',
      'kddddddddddddk',
      'kdhhhhddhhhhdk',
      'kdhbbdkkdbbhdK'.toLowerCase(),
      'kdhbbdkkdbbhdk',
      'kddddgyygddddk',
      'kdddkgyygkdddk',
      'kdddkgyygkdddk',
      'kddddgyygddddk',
      'kdhbbdkkdbbhdk',
      'kdhbbdkkdbbhdk',
      'kdhhhhddhhhhdk',
      'kddddddddddddk',
      'kkkkkkkkkkkkkk',
    ],
    { k: '#0d111d', d: '#78350f', h: '#f59e0b', b: '#d97706', g: '#fde047', y: '#fef9c3' }
  );
}

function bakeShrineSprite(frame) {
  const glow = frame === 0 ? '#38bdf8' : '#67e8f9';
  return bakeMatrix(
    [
      '......kkkk......',
      '.....kggggk.....',
      '....kgwwwwgk....',
      '....kggggggk....',
      '....kssggssk....',
      '...kssgwwgssk...',
      '...kssgwwgssk...',
      '...kssggggssk...',
      '...kssssssssk...',
      '..kssshhhhsssk..',
      '..kssshhhhsssk..',
      '.kssssssssssssk.',
      '.kddddddddddddk.',
      'kkkkkkkkkkkkkkkk',
    ],
    { k: '#0d111d', g: glow, w: '#ffffff', s: '#475569', h: '#94a3b8', d: '#1e293b' }
  );
}

// Power Reactor (20x16) & Defense Turret (16x16) & Dropper (16x16)
function bakeReactorSprite(color, frame) {
  const pal = { k: '#0d111d', s: '#334155', h: '#64748b', c: color, g: frame === 0 ? '#fde047' : '#ffffff' };
  const rows = [
    '..kkkkkkkkkkkkkkkk..',
    '.khhhhhhhhhhhhhhhhk.',
    'khsssssssssssssssskk',
    'khssccccccccccccsskk',
    'khssccggggggggccsskk',
    'khssccgccccccgccsskk',
    'khssccgccccccgccsskk',
    'khssccggggggggccsskk',
    'khssccccccccccccsskk',
    'khsssssssssssssssskk',
    '.khhhhhhhhhhhhhhhhk.',
    '..kkkkkkkkkkkkkkkk..',
  ];
  return bakeMatrix(rows, pal);
}

function bakeTurretSprite(color, frame) {
  const pal = { k: '#0d111d', s: '#334155', h: '#94a3b8', c: color, w: frame === 0 ? '#ffffff' : '#fde047' };
  return bakeMatrix(
    [
      '.....kkkkkk.....',
      '....khhhhhhk....',
      '...khssccsskk...',
      '..khsscwwcsskk..',
      '..khsscwwcsskk..',
      '..khssccccsskk..',
      '...khsssssskk...',
      '....khhhhhhk....',
      '.....kkkkkk.....',
    ],
    pal
  );
}

function bakeBeltItemSprite(tier, color, accent, isGolden) {
  const pal = {
    k: '#0d111d',
    c: isGolden ? '#facc15' : color,
    a: isGolden ? '#fef9c3' : accent,
    w: '#ffffff',
  };
  if (tier === 0) {
    return bakeMatrix(['..kkkk..', '.kaacck.', 'kacccck.', 'kacccck.', '.kcccck.', '..kkkk..'], pal);
  }
  if (tier === 1) {
    return bakeMatrix(['.kkkkkkkk.', 'kwaaaaaack', 'kaccccccck', 'kcccccccck', '.kkkkkkkk.'], {
      k: '#0d111d',
      c: isGolden ? '#facc15' : '#f97316',
      a: isGolden ? '#fef08a' : '#fdba74',
      w: '#ffffff',
    });
  }
  if (tier === 2) {
    return bakeMatrix(['.kkkkkk.', 'kcccccck', 'kcwaawck', 'kcwaawck', 'kcccccck', '.kkkkkk.'], {
      k: '#0d111d',
      c: isGolden ? '#eab308' : '#06b6d4',
      a: '#67e8f9',
      w: '#ffffff',
    });
  }
  if (tier === 3) {
    return bakeMatrix(['...kk...', '..kaak..', '.kawwak.', 'kawwwwak', '.kawwak.', '..kaak..', '...kk...'], {
      k: '#0d111d',
      a: isGolden ? '#fde047' : '#c084fc',
      w: '#ffffff',
    });
  }
  return bakeMatrix(
    ['...kk...', '..kwwk..', 'kkwaawkk', 'kwawwwak', 'kkwaawkk', '..kwwk..', '...kk...'],
    { k: '#0d111d', a: '#facc15', w: '#ffffff' }
  );
}

export class PixelSpriteBank {
  constructor() {
    this.cache = new Map();
    this._bakeStatic();
  }

  _bakeStatic() {
    // Player frames (4 tiers x 2 frames x normal/hyper)
    for (let t = 0; t <= 3; t++) {
      for (let f = 0; f <= 1; f++) {
        this.cache.set(`player_${t}_${f}_0`, bakePlayerFrame(t, f, false));
        this.cache.set(`player_${t}_${f}_1`, bakePlayerFrame(t, f, true));
      }
    }
    this.cache.set('crate', bakeCrateSprite());
    this.cache.set('shrine_0', bakeShrineSprite(0));
    this.cache.set('shrine_1', bakeShrineSprite(1));
  }

  getPlayer(tier, frame, isHyper) {
    return this.cache.get(`player_${Math.min(3, tier)}_${frame & 1}_${isHyper ? 1 : 0}`);
  }

  getOre(type, color, accent, isMega, isGolden, crackLevel) {
    const key = `ore_${type}_${isGolden ? 1 : 0}_${crackLevel}`;
    if (!this.cache.has(key)) {
      this.cache.set(key, bakeOreSprite(color, accent, isMega, isGolden, crackLevel));
    }
    return this.cache.get(key);
  }

  getMachine(id, color, accent, style, frame) {
    const key = `mac_${id}_${frame & 1}`;
    if (!this.cache.has(key)) {
      this.cache.set(key, bakeMachineSprite(color, accent, style, frame & 1));
    }
    return this.cache.get(key);
  }

  getDrone(id, color, role, frame) {
    const key = `drone_${id}_${frame & 1}`;
    if (!this.cache.has(key)) {
      this.cache.set(key, bakeDroneSprite(color, role, frame & 1));
    }
    return this.cache.get(key);
  }

  getEnemy(mapId, frame) {
    const key = `enemy_${mapId}_${frame & 1}`;
    if (!this.cache.has(key)) {
      this.cache.set(key, bakeEnemySprite(mapId, frame & 1));
    }
    return this.cache.get(key);
  }

  getBoss(mapId, frame, phase2) {
    const key = `boss_${mapId}_${frame & 1}_${phase2 ? 1 : 0}`;
    if (!this.cache.has(key)) {
      this.cache.set(key, bakeBossSprite(mapId, frame & 1, phase2));
    }
    return this.cache.get(key);
  }

  getReactor(id, color, frame) {
    const key = `reactor_${id}_${frame & 1}`;
    if (!this.cache.has(key)) {
      this.cache.set(key, bakeReactorSprite(color, frame & 1));
    }
    return this.cache.get(key);
  }

  getTurret(id, color, frame) {
    const key = `turret_${id}_${frame & 1}`;
    if (!this.cache.has(key)) {
      this.cache.set(key, bakeTurretSprite(color, frame & 1));
    }
    return this.cache.get(key);
  }

  getBeltItem(tier, color, accent, isGolden) {
    const key = `item_${tier}_${color}_${isGolden ? 1 : 0}`;
    if (!this.cache.has(key)) {
      this.cache.set(key, bakeBeltItemSprite(tier, color, accent, isGolden));
    }
    return this.cache.get(key);
  }

  getCrate() {
    return this.cache.get('crate');
  }

  getShrine(frame) {
    return this.cache.get(`shrine_${frame & 1}`);
  }
}

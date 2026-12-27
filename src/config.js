/* ============================================================================
 * Creed of the Canopy: Babuino — Configuration, Moves & Visual Palettes
 * Exports onto window.BC (IIFE with _cf helper prefix)
 * ============================================================================ */
(function () {
  'use strict';

  var _cfRoot = typeof window !== 'undefined' ? window : globalThis;
  var BC = (_cfRoot.BC = _cfRoot.BC || {});

  function _cfFreezeShallow(obj) {
    return obj;
  }

  function _cfBuildMove(spec) {
    return {
      id: spec.id,
      name: spec.name,
      creedTitle: spec.creedTitle,
      key: spec.key,
      altKey: spec.altKey,
      category: spec.category,
      duration: spec.duration,
      vx: spec.vx,
      vy: spec.vy,
      vaultBonusVx: spec.vaultBonusVx,
      vaultBonusVy: spec.vaultBonusVy,
      score: spec.score,
      trailColor: spec.trailColor,
      trailColor2: spec.trailColor2,
      description: spec.description
    };
  }

  /* --------------------------------------------------------------------------
   * 1. Physics & World Constants
   * -------------------------------------------------------------------------- */
  BC.CFG = _cfFreezeShallow({
    // Core Contract Physics
    GRAVITY: 1950,
    RUN_SPEED: 370,
    SPRINT_SPEED: 470,
    JUMP_VEL: -670,
    WALL_SLIDE_MAX: 180,
    COYOTE_TIME: 0.13,
    JUMP_BUFFER: 0.14,
    MOVE_BUFFER: 0.16,
    PLAYER_W: 34,
    PLAYER_H: 60,
    VAULT_RANGE: 92,
    COMBO_WINDOW: 3.4,

    // Movement & Feel Polish Constants
    ACCEL: 2950,
    AIR_ACCEL: 1950,
    GROUND_FRICTION: 2700,
    AIR_DRAG: 110,
    MAX_FALL_SPEED: 1180,
    WALL_JUMP_VX: 410,
    WALL_JUMP_VY: -655,
    LEDGE_GRAB_RANGE: 28,
    MANTLE_DURATION: 0.24,
    ROLL_DURATION: 0.30,
    SYNC_DURATION: 1.4,
    HAY_BOUNCE_TIME: 0.65,

    // Scoring & Combo Multipliers
    PERFECT_VAULT_BONUS: 160,
    RELIC_SCORE: 250,
    VIEWPOINT_SCORE: 1000,
    MAX_COMBO_MULT: 8,
    INVULN_DURATION: 1.15,
    FIXED_DT: 1 / 60
  });

  /* --------------------------------------------------------------------------
   * 2. Parkour Move Roster (8 Signature Moves)
   * -------------------------------------------------------------------------- */
  BC.MOVE_ORDER = [
    'backflip',
    'frontflip',
    'sideflip',
    'kong',
    'reverse',
    'gainer',
    'cork',
    'thief'
  ];

  BC.MOVES = {
    backflip: _cfBuildMove({
      id: 'backflip',
      name: 'Backflip',
      creedTitle: 'Shadow Ascent',
      key: '1',
      altKey: 'Q',
      category: 'flip',
      duration: 0.56,
      vx: -170,
      vy: -760,
      vaultBonusVx: -210,
      vaultBonusVy: -820,
      score: 220,
      trailColor: '#f6ecd7',
      trailColor2: '#e8b959',
      description: 'Coiled vertical backward somersault with soaring upward boost for high ledges and evasive resets.'
    }),

    frontflip: _cfBuildMove({
      id: 'frontflip',
      name: 'Front Flip',
      creedTitle: 'Crimson Roll',
      key: '2',
      altKey: 'Z',
      category: 'flip',
      duration: 0.52,
      vx: 440,
      vy: -610,
      vaultBonusVx: 500,
      vaultBonusVy: -655,
      score: 200,
      trailColor: '#fbf3e4',
      trailColor2: '#d9383a',
      description: 'Forward speed-preserving somersault that clears low jungle thorns and exits into a fluid assassin roll.'
    }),

    sideflip: _cfBuildMove({
      id: 'sideflip',
      name: 'Side Flip',
      creedTitle: 'Canopy Barrel',
      key: '3',
      altKey: 'X',
      category: 'flip',
      duration: 0.54,
      vx: 400,
      vy: -650,
      vaultBonusVx: 455,
      vaultBonusVy: -695,
      score: 240,
      trailColor: '#e2f9ff',
      trailColor2: '#4cd8f0',
      description: 'Nimble 2.5D lateral aerial barrel-tuck with a compact hitbox built for tight spike gaps and narrow perches.'
    }),

    kong: _cfBuildMove({
      id: 'kong',
      name: 'Kong Vault',
      creedTitle: 'Primate Surge',
      key: '4',
      altKey: 'K',
      category: 'vault',
      duration: 0.46,
      vx: 540,
      vy: -480,
      vaultBonusVx: 660,
      vaultBonusVy: -540,
      score: 280,
      trailColor: '#4be39c',
      trailColor2: '#f2c96b',
      description: 'Explosive horizontal dive-and-push vault that drives both hands off barriers to catapult across wide chasms.'
    }),

    reverse: _cfBuildMove({
      id: 'reverse',
      name: 'Reverse Vault',
      creedTitle: 'Whirlwind Feint',
      key: '5',
      altKey: 'R',
      category: 'vault',
      duration: 0.54,
      vx: 260,
      vy: -720,
      vaultBonusVx: 320,
      vaultBonusVy: -790,
      score: 310,
      trailColor: '#e8433e',
      trailColor2: '#f7b749',
      description: '360-degree backward-spinning vault delivering immense upward pop and razor-sharp directional agility.'
    }),

    gainer: _cfBuildMove({
      id: 'gainer',
      name: 'Gainer',
      creedTitle: 'Moon-Kick Arc',
      key: '6',
      altKey: 'G',
      category: 'trick',
      duration: 0.62,
      vx: 490,
      vy: -700,
      vaultBonusVx: 555,
      vaultBonusVy: -745,
      score: 360,
      trailColor: '#f24b4b',
      trailColor2: '#ffd566',
      description: 'Forward-traveling moon-kick backflip carving a soaring crescent arc across sunlit jungle chasms.'
    }),

    cork: _cfBuildMove({
      id: 'cork',
      name: 'Cork',
      creedTitle: 'Animus Helix',
      key: '7',
      altKey: 'C',
      category: 'trick',
      duration: 0.68,
      vx: 460,
      vy: -750,
      vaultBonusVx: 525,
      vaultBonusVy: -795,
      score: 450,
      trailColor: '#3ef0ff',
      trailColor2: '#ffd86b',
      description: 'Master-tier off-axis twisting corkscrew with peak hangtime, twin Animus helix trails, and top combo score.'
    }),

    thief: _cfBuildMove({
      id: 'thief',
      name: 'Thief Vault',
      creedTitle: 'Phantom Stride',
      key: '8',
      altKey: 'T',
      category: 'vault',
      duration: 0.42,
      vx: 560,
      vy: -410,
      vaultBonusVx: 650,
      vaultBonusVy: -440,
      score: 260,
      trailColor: '#fffaf0',
      trailColor2: '#d6c29b',
      description: 'Sleek legs-first speed vault with a razor-low arc and effortless ground-flow preservation under low lintels.'
    })
  };

  /* Helper lookup maps for quick keybind resolution */
  BC.KEY_TO_MOVE = (function () {
    var map = {};
    for (var i = 0; i < BC.MOVE_ORDER.length; i++) {
      var id = BC.MOVE_ORDER[i];
      var mv = BC.MOVES[id];
      map[mv.key.toLowerCase()] = id;
      map[mv.altKey.toLowerCase()] = id;
    }
    return map;
  })();

  /* --------------------------------------------------------------------------
   * 3. Assassin's Creed x Jungle Visual Palettes
   * -------------------------------------------------------------------------- */
  BC.PALETTES = {
    dawn: {
      name: 'Dawn of the Canopy',
      // Sky & Atmospheric Lighting (Golden-hour sunlit Mayan canopy)
      skyTop: '#163547',
      skyMid: '#376c6e',
      skyHorizon: '#df9d52',
      skyBottom: '#f7d288',
      sunColor: '#fff4cf',
      sunGlow: 'rgba(255, 214, 122, 0.55)',
      godRay: 'rgba(255, 228, 158, 0.16)',
      mistFar: 'rgba(232, 198, 140, 0.34)',
      mistMid: 'rgba(92, 148, 126, 0.28)',
      mistNear: 'rgba(34, 72, 64, 0.22)',

      // 4 Parallax Depth Layers + Foreground Silhouette
      parallax0: '#2d575b',
      parallax1: '#234a4b',
      parallax2: '#1a3c36',
      parallax3: '#132d27',
      foreground: '#081814',

      // Interactive Temple Architecture
      stoneBase: '#b8aa8c',
      stoneLight: '#dfd3b5',
      stoneDark: '#5b584d',
      stoneMortar: '#47433a',
      stoneTrim: '#d8b467',
      mossLight: '#69ad57',
      mossMid: '#3d7d43',
      mossDark: '#1f4d2c',
      woodBase: '#7c5334',
      woodLight: '#a9744a',
      woodDark: '#472c1a',

      // Assassin Cloth & Banners
      clothWhite: '#f5efe2',
      clothShadow: '#b8ae9c',
      clothCrimson: '#b8252a',
      clothCrimsonDark: '#6f1419',
      clothGold: '#e5b954',

      // Gameplay Readability & Accents
      vaultHighlight: '#ffd770',
      ledgeHighlight: '#f5efe2',
      hazardPrimary: '#4d1b1f',
      hazardTip: '#e63c35',
      hazardGlow: 'rgba(230, 60, 53, 0.38)',
      relicCore: '#fff6c8',
      relicGlow: 'rgba(255, 212, 92, 0.65)',
      waterTop: '#a4ebe2',
      waterBody: 'rgba(72, 178, 168, 0.58)',
      waterFoam: 'rgba(242, 255, 252, 0.85)',
      fireCore: '#fff5c2',
      fireOuter: '#f26a21',
      fireGlow: 'rgba(255, 146, 54, 0.45)',
      animusCyan: '#49e6ff',
      animusGold: '#f2c763',
      vignette: 'rgba(10, 22, 20, 0.48)'
    },

    aqueduct: {
      name: 'Emerald Aqueduct',
      // Sky & Atmospheric Lighting (Emerald mist waterfalls & ancient arches)
      skyTop: '#0d2b3b',
      skyMid: '#1f5e66',
      skyHorizon: '#6bbba9',
      skyBottom: '#bce8d7',
      sunColor: '#e8fff7',
      sunGlow: 'rgba(164, 245, 220, 0.48)',
      godRay: 'rgba(176, 250, 230, 0.14)',
      mistFar: 'rgba(150, 224, 208, 0.38)',
      mistMid: 'rgba(54, 134, 126, 0.32)',
      mistNear: 'rgba(20, 66, 68, 0.26)',

      // 4 Parallax Depth Layers + Foreground Silhouette
      parallax0: '#1f5760',
      parallax1: '#174850',
      parallax2: '#113a3d',
      parallax3: '#0b292c',
      foreground: '#061618',

      // Interactive Temple Architecture
      stoneBase: '#8fa39b',
      stoneLight: '#c2d4cb',
      stoneDark: '#425552',
      stoneMortar: '#2f3f3d',
      stoneTrim: '#88c7b8',
      mossLight: '#58c47d',
      mossMid: '#2c8f59',
      mossDark: '#165235',
      woodBase: '#694e39',
      woodLight: '#947153',
      woodDark: '#3b291d',

      // Assassin Cloth & Banners
      clothWhite: '#eef7f4',
      clothShadow: '#9bb5ae',
      clothCrimson: '#c42b33',
      clothCrimsonDark: '#73161d',
      clothGold: '#e6c462',

      // Gameplay Readability & Accents
      vaultHighlight: '#6fffe0',
      ledgeHighlight: '#eef7f4',
      hazardPrimary: '#471822',
      hazardTip: '#f03e44',
      hazardGlow: 'rgba(240, 62, 68, 0.42)',
      relicCore: '#fff9d6',
      relicGlow: 'rgba(255, 222, 108, 0.68)',
      waterTop: '#c4fff8',
      waterBody: 'rgba(56, 198, 186, 0.64)',
      waterFoam: 'rgba(242, 255, 254, 0.90)',
      fireCore: '#fff6cc',
      fireOuter: '#ff7d29',
      fireGlow: 'rgba(255, 152, 64, 0.44)',
      animusCyan: '#3cf0ff',
      animusGold: '#f5d06c',
      vignette: 'rgba(6, 20, 24, 0.50)'
    },

    sanctum: {
      name: 'Crimson Eagle Sanctum',
      // Sky & Atmospheric Lighting (Amber torchlit crimson twilight citadel)
      skyTop: '#140c1f',
      skyMid: '#3d1930',
      skyHorizon: '#9e322e',
      skyBottom: '#e57b3c',
      sunColor: '#ffd499',
      sunGlow: 'rgba(240, 104, 56, 0.55)',
      godRay: 'rgba(255, 148, 86, 0.14)',
      mistFar: 'rgba(176, 68, 56, 0.34)',
      mistMid: 'rgba(92, 34, 46, 0.32)',
      mistNear: 'rgba(34, 16, 28, 0.28)',

      // 4 Parallax Depth Layers + Foreground Silhouette
      parallax0: '#3c1e2e',
      parallax1: '#2e1625',
      parallax2: '#21101d',
      parallax3: '#160b14',
      foreground: '#0a050b',

      // Interactive Temple Architecture
      stoneBase: '#78686d',
      stoneLight: '#ab9896',
      stoneDark: '#3b3038',
      stoneMortar: '#261e26',
      stoneTrim: '#d9984a',
      mossLight: '#4e8a5c',
      mossMid: '#2c5c3e',
      mossDark: '#163324',
      woodBase: '#5e3727',
      woodLight: '#8c553b',
      woodDark: '#331c14',

      // Assassin Cloth & Banners
      clothWhite: '#f5eae0',
      clothShadow: '#a6928c',
      clothCrimson: '#d9262e',
      clothCrimsonDark: '#7a1119',
      clothGold: '#f2be52',

      // Gameplay Readability & Accents
      vaultHighlight: '#ffbe55',
      ledgeHighlight: '#f5eae0',
      hazardPrimary: '#3d0f18',
      hazardTip: '#ff4238',
      hazardGlow: 'rgba(255, 66, 56, 0.50)',
      relicCore: '#fff8d4',
      relicGlow: 'rgba(255, 206, 86, 0.72)',
      waterTop: '#9ec4d9',
      waterBody: 'rgba(64, 96, 128, 0.55)',
      waterFoam: 'rgba(235, 240, 250, 0.76)',
      fireCore: '#fff8cc',
      fireOuter: '#ff5d1f',
      fireGlow: 'rgba(255, 118, 38, 0.56)',
      animusCyan: '#4cf0ff',
      animusGold: '#ffca5c',
      vignette: 'rgba(12, 4, 12, 0.58)'
    },

    eagleVision: {
      name: 'Eagle Vision',
      // Nocturnal cobalt-indigo Animus perception mode
      skyTop: '#03091a',
      skyMid: '#071738',
      skyHorizon: '#0e2a5c',
      skyBottom: '#153b73',
      sunColor: '#a8f6ff',
      sunGlow: 'rgba(72, 224, 255, 0.42)',
      godRay: 'rgba(66, 212, 255, 0.14)',
      mistFar: 'rgba(18, 52, 112, 0.45)',
      mistMid: 'rgba(12, 36, 84, 0.40)',
      mistNear: 'rgba(8, 24, 58, 0.36)',

      // Desaturated indigo silhouettes
      parallax0: '#0a1f47',
      parallax1: '#081838',
      parallax2: '#06122c',
      parallax3: '#040c20',
      foreground: '#020612',

      // Cool cobalt world surfaces
      stoneBase: '#182b4d',
      stoneLight: '#284675',
      stoneDark: '#0b162e',
      stoneMortar: '#070f21',
      stoneTrim: '#42e8ff',
      mossLight: '#1c4266',
      mossMid: '#122e4d',
      mossDark: '#0a1c33',
      woodBase: '#182f52',
      woodLight: '#2d5285',
      woodDark: '#0b1930',

      // High-contrast Animus semantic overlays
      clothWhite: '#8cf4ff',
      clothShadow: '#235a7a',
      clothCrimson: '#ff2b4a',
      clothCrimsonDark: '#8c0f24',
      clothGold: '#ffd84d',

      // Signature Eagle Vision Semantic Colors:
      // Gold vaults, Cyan ledges, Crimson hazards, Blinding White-Gold relics
      vaultHighlight: '#ffd84d',
      ledgeHighlight: '#3cf2ff',
      hazardPrimary: '#990b24',
      hazardTip: '#ff1f44',
      hazardGlow: 'rgba(255, 31, 68, 0.72)',
      relicCore: '#ffffff',
      relicGlow: 'rgba(255, 242, 156, 0.95)',
      waterTop: '#54e8ff',
      waterBody: 'rgba(26, 98, 168, 0.45)',
      waterFoam: 'rgba(168, 244, 255, 0.75)',
      fireCore: '#e8fbff',
      fireOuter: '#35d2ff',
      fireGlow: 'rgba(66, 224, 255, 0.55)',
      animusCyan: '#3cf2ff',
      animusGold: '#ffe26a',
      vignette: 'rgba(2, 6, 18, 0.68)'
    }
  };
})();

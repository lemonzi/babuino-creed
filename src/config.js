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
      // Sky & Atmospheric Lighting (Radiant Golden-Amber Sunrise Mayan Canopy)
      skyTop: '#243054',
      skyMid: '#945344',
      skyHorizon: '#f2a654',
      skyBottom: '#ffe099',
      sunColor: '#fff9e0',
      sunCore: '#fff9e0',
      sunHalo: '#ffca6b',
      sun: '#ffca6b',
      sunGlow: 'rgba(255, 206, 108, 0.62)',
      rayColor: '#ffd980',
      godRay: 'rgba(255, 218, 128, 0.20)',
      mist: 'rgba(255, 206, 130, 0.36)',
      mistFar: 'rgba(255, 206, 130, 0.38)',
      mistMid: 'rgba(222, 148, 86, 0.26)',
      mistNear: 'rgba(72, 62, 42, 0.22)',

      // 4 Parallax Depth Layers + Foreground Silhouette
      farMountains: '#6e5047',
      midRuins: '#4c463d',
      canopy: '#29422c',
      nearCanopy: '#1a2e1e',
      parallax0: '#6e5047',
      parallax1: '#4c463d',
      parallax2: '#29422c',
      parallax3: '#1a2e1e',
      foreground: '#0c170f',

      // Interactive Temple Architecture (Sunlit Warm Sandstone)
      stoneBase: '#c9b489',
      stoneLight: '#f2dfb8',
      stoneHighlight: '#f2dfb8',
      stoneDark: '#614d3d',
      stoneShadow: '#614d3d',
      stoneMortar: '#4d3d2f',
      stoneTrim: '#e5bc63',
      mossLight: '#84b84b',
      moss: '#4c8539',
      mossMid: '#4c8539',
      mossDark: '#234a24',
      woodBase: '#875632',
      woodLight: '#ba7c4a',
      woodDark: '#4a2b17',

      // Assassin Cloth & Banners
      clothWhite: '#faf2e1',
      clothShadow: '#bfa98e',
      clothCrimson: '#c4272c',
      clothCrimsonDark: '#731419',
      clothGold: '#f0c459',
      accent: '#c4272c',
      gold: '#f0c459',

      // Gameplay Readability & Accents
      vaultHighlight: '#ffd770',
      ledgeHighlight: '#faf2e1',
      hazardPrimary: '#4d1b1f',
      hazardTip: '#eb3d34',
      hazardGlow: 'rgba(235, 61, 52, 0.42)',
      relicCore: '#fff8cf',
      relicGlow: 'rgba(255, 214, 92, 0.72)',
      water: '#68c6b2',
      waterTop: '#b4f2e4',
      waterBody: 'rgba(104, 198, 178, 0.56)',
      waterFoam: 'rgba(255, 250, 236, 0.88)',
      fireCore: '#fff7c7',
      fireOuter: '#f56e1e',
      fireGlow: 'rgba(255, 152, 54, 0.48)',
      animusCyan: '#49e6ff',
      animusGold: '#f5cb62',
      vignette: 'rgba(18, 14, 10, 0.46)'
    },

    aqueduct: {
      name: 'Emerald Aqueduct',
      // Sky & Atmospheric Lighting (Luminous Jade-Turquoise Mist & Ancient Arches)
      skyTop: '#072a38',
      skyMid: '#146670',
      skyHorizon: '#5dd4bd',
      skyBottom: '#c2f7e8',
      sunColor: '#ebfffb',
      sunCore: '#ebfffb',
      sunHalo: '#8ef5e0',
      sun: '#8ef5e0',
      sunGlow: 'rgba(136, 245, 224, 0.54)',
      rayColor: '#a8fff0',
      godRay: 'rgba(168, 255, 240, 0.16)',
      mist: 'rgba(130, 238, 218, 0.42)',
      mistFar: 'rgba(130, 238, 218, 0.42)',
      mistMid: 'rgba(46, 152, 140, 0.34)',
      mistNear: 'rgba(14, 72, 74, 0.26)',

      // 4 Parallax Depth Layers + Foreground Silhouette
      farMountains: '#195e66',
      midRuins: '#144d56',
      canopy: '#0d3f3c',
      nearCanopy: '#082928',
      parallax0: '#195e66',
      parallax1: '#144d56',
      parallax2: '#0d3f3c',
      parallax3: '#082928',
      foreground: '#041416',

      // Interactive Temple Architecture (Pale Mossy Wet Limestone)
      stoneBase: '#95b0a8',
      stoneLight: '#d2e8e0',
      stoneHighlight: '#d2e8e0',
      stoneDark: '#375252',
      stoneShadow: '#375252',
      stoneMortar: '#263c3d',
      stoneTrim: '#78d9c4',
      mossLight: '#52e093',
      moss: '#249e62',
      mossMid: '#249e62',
      mossDark: '#105437',
      woodBase: '#634d3a',
      woodLight: '#8c6f54',
      woodDark: '#36271c',

      // Assassin Cloth & Banners
      clothWhite: '#eefaf7',
      clothShadow: '#93b8b0',
      clothCrimson: '#c42b38',
      clothCrimsonDark: '#731620',
      clothGold: '#ebd06a',
      accent: '#c42b38',
      gold: '#ebd06a',

      // Gameplay Readability & Accents
      vaultHighlight: '#6fffe0',
      ledgeHighlight: '#eefaf7',
      hazardPrimary: '#471822',
      hazardTip: '#f03e44',
      hazardGlow: 'rgba(240, 62, 68, 0.44)',
      relicCore: '#fff9d6',
      relicGlow: 'rgba(255, 224, 112, 0.72)',
      water: '#2ad6c6',
      waterTop: '#ccfffa',
      waterBody: 'rgba(42, 214, 198, 0.68)',
      waterFoam: 'rgba(242, 255, 254, 0.92)',
      fireCore: '#fff6cc',
      fireOuter: '#ff7d29',
      fireGlow: 'rgba(255, 152, 64, 0.44)',
      animusCyan: '#3cf0ff',
      animusGold: '#f5d06c',
      vignette: 'rgba(4, 22, 26, 0.48)'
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

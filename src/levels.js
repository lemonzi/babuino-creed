/* ============================================================================
 * Creed of the Canopy: Babuino — Handcrafted Parkour Levels & Validator
 * Exports BC.LEVELS, BC.cloneLevel, BC.validateLevels onto window.BC
 * (IIFE with _lv helper prefix)
 * ============================================================================ */
(function () {
  'use strict';

  var _lvRoot = typeof window !== 'undefined' ? window : globalThis;
  var BC = (_lvRoot.BC = _lvRoot.BC || {});

  /* --------------------------------------------------------------------------
   * Internal Level-Building Helpers (_lv prefix)
   * -------------------------------------------------------------------------- */
  function _lvSolid(x, y, w, h, kind, moss, banner, seed) {
    return {
      x: x,
      y: y,
      w: w,
      h: h,
      kind: kind || 'stone',
      moss: moss !== undefined ? moss : true,
      banner: banner || null,
      seed: seed !== undefined ? seed : ((x * 31 + y * 17) & 1023)
    };
  }

  function _lvVaultOn(solid, offsetX, w, h, kind, preferred, cloth, seed) {
    return {
      x: solid.x + offsetX,
      y: solid.y - h,
      w: w,
      h: h,
      kind: kind || 'altar',
      preferred: preferred || 'kong',
      cloth: cloth || 'crimson',
      seed: seed !== undefined ? seed : ((solid.x + offsetX) * 13 & 1023)
    };
  }

  function _lvHazardOn(solid, offsetX, w, h, kind) {
    var hh = h || 24;
    return {
      x: solid.x + offsetX,
      y: solid.y - hh,
      w: w,
      h: hh,
      kind: kind || 'thorns'
    };
  }

  function _lvBrazierOn(solid, offsetX) {
    return {
      x: solid.x + offsetX,
      y: solid.y
    };
  }

  function _lvCheckpointOn(solid, offsetX) {
    return {
      x: solid.x + offsetX,
      y: solid.y,
      reached: false
    };
  }

  function _lvBeam(x, y, w, h, kind) {
    return {
      x: x,
      y: y,
      w: w,
      h: h || 18,
      kind: kind || 'timber'
    };
  }

  function _lvWall(x, y, w, h, side) {
    return {
      x: x,
      y: y,
      w: w,
      h: h,
      side: side || 'left'
    };
  }

  function _lvRelic(id, x, y, kind) {
    return {
      id: id,
      x: x,
      y: y,
      collected: false,
      kind: kind || 'feather'
    };
  }

  function _lvWaterfall(x, y, w, h) {
    return { x: x, y: y, w: w, h: h };
  }

  function _lvCue(x, y, moveId, text) {
    return { x: x, y: y, moveId: moveId, text: text };
  }

  /* --------------------------------------------------------------------------
   * Level 0: Sequence I — Dawn of the Canopy (Golden-Hour Mayan Sanctuary)
   * Flows naturally through ALL 8 moves with diegetic cues & Eagle Perch finale
   * -------------------------------------------------------------------------- */
  function _lvBuildDawnCanopy() {
    var s0 = _lvSolid(40, 980, 860, 420, 'temple', true, 'crimson', 101);
    var s1 = _lvSolid(1170, 1000, 830, 400, 'stone', true, 'white', 202);
    var s1Roof = _lvSolid(1350, 745, 470, 95, 'temple', true, 'crimson', 215);
    var s2 = _lvSolid(2180, 960, 720, 440, 'stone', true, null, 303);
    var s3 = _lvSolid(3070, 940, 620, 460, 'temple', true, 'white', 404);
    var s4 = _lvSolid(3710, 790, 560, 610, 'temple', true, 'crimson', 505);
    var s5 = _lvSolid(4570, 830, 440, 570, 'stone', true, 'white', 606);
    var s6 = _lvSolid(5140, 735, 200, 665, 'temple', true, null, 707);
    var s7 = _lvSolid(5340, 420, 170, 980, 'spire', true, 'crimson', 808);
    var s8 = _lvSolid(5510, 1020, 440, 380, 'temple', true, 'white', 909);

    var solids = [s0, s1, s1Roof, s2, s3, s4, s5, s6, s7, s8];

    var vaults = [
      _lvVaultOn(s0, 740, 68, 48, 'altar', 'kong', 'crimson', 11),
      _lvVaultOn(s1, 300, 64, 46, 'rail', 'thief', 'white', 12),
      _lvVaultOn(s1, 540, 60, 46, 'crate', 'thief', 'white', 13),
      _lvVaultOn(s2, 550, 58, 48, 'altar', 'frontflip', 'crimson', 14),
      _lvVaultOn(s3, 460, 64, 50, 'altar', 'reverse', 'crimson', 15),
      _lvVaultOn(s5, 280, 66, 48, 'altar', 'cork', 'gold', 16)
    ];

    var beams = [
      // Optional climb onto Colonnade roof
      _lvBeam(1225, 905, 105, 18, 'timber'),
      _lvBeam(1240, 820, 95, 18, 'timber'),
      // Backflip upper stone balcony (one-way so players never head-bonk from below)
      _lvBeam(3180, 815, 220, 20, 'stone'),
      // Alternate step up to Backflip balcony & Reverse terrace
      _lvBeam(3075, 865, 92, 18, 'timber'),
      _lvBeam(3610, 860, 90, 18, 'timber'),
      // Mid-gorge recovery timber beam
      _lvBeam(4380, 850, 92, 18, 'timber'),
      // Cork Watchtower alternate step
      _lvBeam(5030, 785, 95, 18, 'timber'),
      // Open Spire ascent beams (left of spire tower s7)
      _lvBeam(5190, 645, 120, 18, 'timber'),
      _lvBeam(5155, 555, 120, 18, 'timber'),
      _lvBeam(5200, 465, 125, 18, 'timber')
    ];

    var walls = [
      _lvWall(5340, 430, 18, 295, 'left')
    ];

    var hazards = [
      _lvHazardOn(s2, 320, 108, 24, 'thorns'),
      _lvHazardOn(s4, 210, 84, 24, 'spikes'),
      _lvHazardOn(s4, 370, 84, 24, 'spikes')
    ];

    var relics = [
      _lvRelic('d_01', 420, 915, 'feather'),
      _lvRelic('d_02', 1035, 860, 'feather'),
      _lvRelic('d_03', 1585, 925, 'feather'),
      _lvRelic('d_04', 1585, 685, 'crest'),
      _lvRelic('d_05', 2554, 865, 'feather'),
      _lvRelic('d_06', 3290, 755, 'crest'),
      _lvRelic('d_07', 4042, 700, 'feather'),
      _lvRelic('d_08', 4425, 695, 'crest'),
      _lvRelic('d_09', 5425, 360, 'crest'),
      _lvRelic('d_10', 5710, 695, 'feather')
    ];

    var braziers = [
      _lvBrazierOn(s0, 230),
      _lvBrazierOn(s0, 620),
      _lvBrazierOn(s1, 110),
      _lvBrazierOn(s2, 160),
      _lvBrazierOn(s3, 210),
      _lvBrazierOn(s4, 130),
      _lvBrazierOn(s5, 140),
      _lvBrazierOn(s7, 45),
      _lvBrazierOn(s8, 360)
    ];

    var waterfalls = [
      _lvWaterfall(960, 320, 150, 1080),
      _lvWaterfall(4330, 280, 190, 1120)
    ];

    var cues = [
      _lvCue(680, 880, 'kong', 'KONG VAULT [4 / K] — Dive over altar & launch chasm'),
      _lvCue(1410, 910, 'thief', 'THIEF VAULT [8 / T] — Skim legs-first under lintel'),
      _lvCue(2420, 875, 'frontflip', 'FRONT FLIP [2 / Z] — Flip cleanly past jungle thorns'),
      _lvCue(3175, 865, 'backflip', 'BACKFLIP [1 / Q] — Coiled vertical leap to high ledge'),
      _lvCue(3500, 850, 'reverse', 'REVERSE VAULT [5 / R] — 360° high pop onto bridge'),
      _lvCue(3880, 710, 'sideflip', 'SIDE FLIP [3 / X] — Barrel-tuck over twin bronze spikes'),
      _lvCue(4200, 705, 'gainer', 'GAINER [6 / G] — Moon-kick arc across sunlit gorge'),
      _lvCue(4740, 745, 'cork', 'CORK [7 / C] — Twisting Animus leap onto Watchtower')
    ];

    var checkpoints = [
      _lvCheckpointOn(s2, 85),
      _lvCheckpointOn(s4, 70)
    ];

    return {
      id: 'dawn_canopy',
      index: 0,
      name: 'Sequence I: Dawn of the Canopy',
      subtitle: 'Sunlit Mayan Sanctuary — Master the Eight Creed Moves',
      theme: 'dawn',
      width: 5980,
      height: 1400,
      spawn: { x: 140, y: s0.y },
      solids: solids,
      vaults: vaults,
      beams: beams,
      walls: walls,
      hazards: hazards,
      relics: relics,
      braziers: braziers,
      waterfalls: waterfalls,
      cues: cues,
      checkpoints: checkpoints,
      viewpoint: {
        x: 5500,
        y: s7.y,
        beamDir: 1,
        hayX: 5610,
        hayY: s8.y - 50,
        hayW: 200,
        hayH: 50,
        synced: false
      }
    };
  }

  /* --------------------------------------------------------------------------
   * Level 1: Sequence II — Emerald Aqueduct (Waterfalls & Multi-Tier Arches)
   * -------------------------------------------------------------------------- */
  function _lvBuildEmeraldAqueduct() {
    var s0 = _lvSolid(40, 960, 780, 440, 'aqueduct', true, 'white', 111);
    var s1L = _lvSolid(1100, 980, 480, 420, 'aqueduct', true, null, 122);
    var s1U = _lvSolid(1320, 775, 290, 32, 'arch', true, 'crimson', 125);
    var s2L = _lvSolid(1760, 980, 450, 420, 'aqueduct', true, 'white', 133);
    var s2U = _lvSolid(1790, 745, 380, 32, 'arch', true, 'crimson', 136);
    var s3L = _lvSolid(2420, 960, 390, 440, 'aqueduct', true, null, 144);
    var s3U = _lvSolid(2350, 725, 350, 32, 'arch', true, 'white', 148);
    var s4 = _lvSolid(2890, 920, 500, 480, 'temple', true, 'crimson', 155);
    var s5 = _lvSolid(3710, 940, 780, 460, 'aqueduct', true, 'white', 166);
    var s5Arch = _lvSolid(3870, 690, 320, 90, 'arch', true, 'crimson', 169);
    var s6 = _lvSolid(4660, 865, 250, 535, 'stone', true, null, 177);
    var s7 = _lvSolid(5090, 780, 270, 620, 'temple', true, 'white', 188);
    var s8 = _lvSolid(5360, 380, 180, 1020, 'spire', true, 'crimson', 199);
    var s9 = _lvSolid(5540, 1010, 480, 390, 'aqueduct', true, 'white', 210);

    var solids = [s0, s1L, s1U, s2L, s2U, s3L, s3U, s4, s5, s5Arch, s6, s7, s8, s9];

    var vaults = [
      _lvVaultOn(s0, 380, 62, 46, 'rail', 'thief', 'white', 21),
      _lvVaultOn(s0, 660, 66, 50, 'altar', 'kong', 'crimson', 22),
      _lvVaultOn(s1L, 60, 64, 50, 'altar', 'reverse', 'crimson', 23),
      _lvVaultOn(s2L, 330, 64, 48, 'crate', 'kong', 'white', 24),
      _lvVaultOn(s2U, 165, 60, 46, 'rail', 'thief', 'white', 25),
      _lvVaultOn(s3U, 230, 62, 46, 'altar', 'gainer', 'gold', 26),
      _lvVaultOn(s4, 390, 66, 48, 'altar', 'kong', 'crimson', 27),
      _lvVaultOn(s5, 250, 60, 46, 'rail', 'thief', 'white', 28),
      _lvVaultOn(s6, 140, 64, 48, 'altar', 'cork', 'gold', 29)
    ];

    var beams = [
      // Alternate climb onto Upper Arch route (Reverse Vault/Backflip reaches 855 -> hop onto 775)
      _lvBeam(1185, 855, 115, 18, 'timber'),
      // Mid-cascade safety beam
      _lvBeam(3500, 945, 98, 18, 'timber'),
      // Cork Belltower alternate step
      _lvBeam(4950, 825, 96, 18, 'timber'),
      // Belltower open ascent beams
      _lvBeam(5200, 690, 120, 18, 'timber'),
      _lvBeam(5165, 595, 120, 18, 'timber'),
      _lvBeam(5205, 500, 120, 18, 'timber'),
      _lvBeam(5185, 415, 130, 18, 'timber')
    ];

    var walls = [
      _lvWall(5360, 390, 18, 380, 'left')
    ];

    var hazards = [
      _lvHazardOn(s1L, 250, 96, 24, 'thorns'),
      _lvHazardOn(s3L, 150, 90, 24, 'thorns'),
      _lvHazardOn(s5, 460, 86, 24, 'spikes')
    ];

    var relics = [
      _lvRelic('a_01', 550, 895, 'feather'),
      _lvRelic('a_02', 955, 845, 'feather'),
      _lvRelic('a_03', 1465, 710, 'crest'),
      _lvRelic('a_04', 1980, 675, 'feather'),
      _lvRelic('a_05', 2525, 655, 'crest'),
      _lvRelic('a_06', 2595, 895, 'feather'),
      _lvRelic('a_07', 3550, 785, 'crest'),
      _lvRelic('a_08', 4215, 845, 'feather'),
      _lvRelic('a_09', 5000, 710, 'feather'),
      _lvRelic('a_10', 5450, 320, 'crest'),
      _lvRelic('a_11', 5750, 665, 'feather')
    ];

    var braziers = [
      _lvBrazierOn(s0, 210),
      _lvBrazierOn(s2L, 120),
      _lvBrazierOn(s4, 175),
      _lvBrazierOn(s4, 315),
      _lvBrazierOn(s5, 110),
      _lvBrazierOn(s7, 90),
      _lvBrazierOn(s8, 45),
      _lvBrazierOn(s9, 395)
    ];

    var waterfalls = [
      _lvWaterfall(540, 240, 170, 1160),
      _lvWaterfall(2160, 250, 195, 1150),
      _lvWaterfall(3410, 210, 260, 1190),
      _lvWaterfall(5550, 340, 130, 1060)
    ];

    var cues = [
      _lvCue(1180, 880, 'reverse', 'REVERSE [5 / R] or BACKFLIP [1 / Q] — Take High Aqueduct!'),
      _lvCue(3300, 835, 'gainer', 'GAINER [6 / G] or KONG [4 / K] — Soar the Emerald Cascade'),
      _lvCue(3950, 855, 'thief', 'THIEF [8 / T] -> SIDE FLIP [3 / X] — Clear the Viaduct'),
      _lvCue(4785, 780, 'cork', 'CORK [7 / C] — Spiral up to the Sunken Belltower')
    ];

    var checkpoints = [
      _lvCheckpointOn(s4, 80),
      _lvCheckpointOn(s5, 660)
    ];

    return {
      id: 'emerald_aqueduct',
      index: 1,
      name: 'Sequence II: Emerald Aqueduct',
      subtitle: 'Cascading Arches — High-Road Shortcuts & Waterfall Chasms',
      theme: 'aqueduct',
      width: 6060,
      height: 1400,
      spawn: { x: 130, y: s0.y },
      solids: solids,
      vaults: vaults,
      beams: beams,
      walls: walls,
      hazards: hazards,
      relics: relics,
      braziers: braziers,
      waterfalls: waterfalls,
      cues: cues,
      checkpoints: checkpoints,
      viewpoint: {
        x: 5530,
        y: s8.y,
        beamDir: 1,
        hayX: 5645,
        hayY: s9.y - 50,
        hayW: 210,
        hayH: 50,
        synced: false
      }
    };
  }

  /* --------------------------------------------------------------------------
   * Level 2: Sequence III — Crimson Eagle Sanctum (Twilight Torchlit Citadel)
   * -------------------------------------------------------------------------- */
  function _lvBuildCrimsonSanctum() {
    var s0 = _lvSolid(40, 980, 820, 420, 'sanctum', false, 'crimson', 311);
    var s1 = _lvSolid(1040, 960, 1080, 440, 'sanctum', false, 'crimson', 322);
    var s1Roof = _lvSolid(1210, 710, 740, 90, 'temple', true, 'crimson', 325);
    var s2 = _lvSolid(2300, 920, 400, 480, 'sanctum', false, 'white', 333);
    var s3 = _lvSolid(3020, 960, 460, 440, 'sanctum', true, null, 344);
    var s4 = _lvSolid(3650, 890, 530, 510, 'sanctum', false, 'crimson', 355);
    var s5 = _lvSolid(4490, 910, 460, 490, 'sanctum', true, 'white', 366);
    var s6 = _lvSolid(5010, 765, 360, 635, 'temple', false, 'crimson', 377);
    var s7 = _lvSolid(5490, 635, 200, 765, 'sanctum', false, null, 388);
    var s8 = _lvSolid(5690, 340, 190, 1060, 'spire', false, 'crimson', 399);
    var s9 = _lvSolid(5880, 1020, 430, 380, 'sanctum', false, 'crimson', 410);

    var solids = [s0, s1, s1Roof, s2, s3, s4, s5, s6, s7, s8, s9];

    var vaults = [
      _lvVaultOn(s0, 430, 66, 50, 'altar', 'kong', 'crimson', 31),
      _lvVaultOn(s0, 720, 62, 46, 'rail', 'thief', 'white', 32),
      _lvVaultOn(s1, 250, 60, 46, 'rail', 'thief', 'white', 33),
      _lvVaultOn(s1, 625, 60, 46, 'rail', 'thief', 'white', 34),
      _lvVaultOn(s2, 110, 58, 46, 'altar', 'frontflip', 'crimson', 35),
      _lvVaultOn(s3, 55, 64, 50, 'altar', 'reverse', 'crimson', 36),
      _lvVaultOn(s4, 410, 66, 48, 'altar', 'kong', 'gold', 37),
      _lvVaultOn(s5, 335, 66, 50, 'altar', 'reverse', 'crimson', 38),
      _lvVaultOn(s6, 240, 64, 48, 'altar', 'cork', 'gold', 39)
    ];

    var beams = [
      // Secret Sanctum Corridor Roof ascent
      _lvBeam(1065, 870, 92, 18, 'timber'),
      _lvBeam(1095, 780, 92, 18, 'timber'),
      // Mid-abyss weathered safety beam
      _lvBeam(2815, 965, 90, 18, 'timber'),
      // Sanctum upper stone balcony (one-way for clean Reverse/Backflip ascent)
      _lvBeam(3160, 825, 270, 20, 'stone'),
      // Alternate climb to Balcony
      _lvBeam(3070, 885, 84, 18, 'timber'),
      // Torchlit gorge safety beam
      _lvBeam(4295, 920, 88, 18, 'timber'),
      // Gallery & Spire alternate steps
      _lvBeam(4915, 835, 85, 18, 'timber'),
      _lvBeam(5385, 700, 92, 18, 'timber'),
      // Grand Eagle Spire open ascent beams
      _lvBeam(5535, 545, 120, 18, 'timber'),
      _lvBeam(5505, 455, 120, 18, 'timber'),
      _lvBeam(5545, 370, 125, 18, 'timber')
    ];

    var walls = [
      _lvWall(5690, 350, 18, 275, 'left')
    ];

    var hazards = [
      _lvHazardOn(s0, 555, 84, 24, 'spikes'),
      _lvHazardOn(s1, 440, 84, 24, 'spikes'),
      _lvHazardOn(s1, 800, 84, 24, 'spikes'),
      _lvHazardOn(s2, 215, 80, 24, 'spikes'),
      _lvHazardOn(s4, 220, 86, 24, 'spikes'),
      _lvHazardOn(s5, 150, 80, 24, 'spikes')
    ];

    var relics = [
      _lvRelic('s_01', 635, 875, 'feather'),
      _lvRelic('s_02', 1522, 870, 'feather'),
      _lvRelic('s_03', 1420, 645, 'crest'),
      _lvRelic('s_04', 1760, 645, 'crest'),
      _lvRelic('s_05', 2555, 830, 'feather'),
      _lvRelic('s_06', 2860, 795, 'crest'),
      _lvRelic('s_07', 3295, 760, 'crest'),
      _lvRelic('s_08', 4340, 780, 'feather'),
      _lvRelic('s_09', 5150, 695, 'feather'),
      _lvRelic('s_10', 5785, 280, 'crest'),
      _lvRelic('s_11', 6090, 660, 'crest')
    ];

    var braziers = [
      _lvBrazierOn(s0, 210),
      _lvBrazierOn(s0, 360),
      _lvBrazierOn(s1, 130),
      _lvBrazierOn(s1Roof, 180),
      _lvBrazierOn(s1Roof, 560),
      _lvBrazierOn(s2, 60),
      _lvBrazierOn(s3, 390),
      _lvBrazierOn(s4, 150),
      _lvBrazierOn(s4, 345),
      _lvBrazierOn(s5, 80),
      _lvBrazierOn(s6, 110),
      _lvBrazierOn(s8, 36),
      _lvBrazierOn(s8, 125),
      _lvBrazierOn(s9, 365)
    ];

    var waterfalls = [
      _lvWaterfall(2760, 320, 180, 1080)
    ];

    var cues = [
      _lvCue(1240, 880, 'thief', 'THIEF [8 / T] -> SIDE FLIP [3 / X] — Flow the Sanctum'),
      _lvCue(2640, 835, 'gainer', 'GAINER [6 / G] or CORK [7 / C] — Vault the Crimson Abyss'),
      _lvCue(4800, 820, 'reverse', 'REVERSE VAULT [5 / R] — Ascend the High Gallery'),
      _lvCue(5230, 680, 'cork', 'CORK [7 / C] — Reach the Grand Eagle Spire')
    ];

    var checkpoints = [
      _lvCheckpointOn(s1, 980),
      _lvCheckpointOn(s4, 75)
    ];

    return {
      id: 'crimson_sanctum',
      index: 2,
      name: 'Sequence III: Crimson Eagle Sanctum',
      subtitle: 'Torchlit Citadel — Master Gauntlet & Grand Leap of Faith',
      theme: 'sanctum',
      width: 6340,
      height: 1400,
      spawn: { x: 130, y: s0.y },
      solids: solids,
      vaults: vaults,
      beams: beams,
      walls: walls,
      hazards: hazards,
      relics: relics,
      braziers: braziers,
      waterfalls: waterfalls,
      cues: cues,
      checkpoints: checkpoints,
      viewpoint: {
        x: 5870,
        y: s8.y,
        beamDir: 1,
        hayX: 5985,
        hayY: s9.y - 50,
        hayW: 220,
        hayH: 50,
        synced: false
      }
    };
  }

  /* --------------------------------------------------------------------------
   * Exported Levels Array
   * -------------------------------------------------------------------------- */
  BC.LEVELS = [
    _lvBuildDawnCanopy(),
    _lvBuildEmeraldAqueduct(),
    _lvBuildCrimsonSanctum()
  ];

  /* --------------------------------------------------------------------------
   * Deep Clone Helper for Safe Runtime Resets
   * -------------------------------------------------------------------------- */
  function _lvCloneObj(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) {
      var arr = new Array(obj.length);
      for (var i = 0; i < obj.length; i++) arr[i] = _lvCloneObj(obj[i]);
      return arr;
    }
    var out = {};
    var keys = Object.keys(obj);
    for (var k = 0; k < keys.length; k++) {
      out[keys[k]] = _lvCloneObj(obj[keys[k]]);
    }
    return out;
  }

  BC.cloneLevel = function (idx) {
    var safeIdx = typeof idx === 'number' ? idx : 0;
    if (safeIdx < 0 || safeIdx >= BC.LEVELS.length) safeIdx = 0;
    var lvl = _lvCloneObj(BC.LEVELS[safeIdx]);
    for (var i = 0; i < lvl.relics.length; i++) lvl.relics[i].collected = false;
    for (var c = 0; c < lvl.checkpoints.length; c++) lvl.checkpoints[c].reached = false;
    if (lvl.viewpoint) lvl.viewpoint.synced = false;
    return lvl;
  };

  /* --------------------------------------------------------------------------
   * Physics-Backed Level Validator
   * -------------------------------------------------------------------------- */
  function _lvSupportsSurface(solids, x, w, bottomY) {
    for (var i = 0; i < solids.length; i++) {
      var s = solids[i];
      if (s.y === bottomY && x >= s.x && x + w <= s.x + s.w) {
        return s;
      }
    }
    return null;
  }

  function _lvCanReachPlatform(from, to, hasVaultNearRight, cfg, moves) {
    var G = cfg.GRAVITY;
    var dy = to.y - from.y; // negative = jumping UP, positive = jumping DOWN
    // Horizontal gap between nearest edges
    var gap = 0;
    if (to.x > from.x + from.w) {
      gap = to.x - (from.x + from.w);
    } else if (from.x > to.x + to.w) {
      gap = from.x - (to.x + to.w);
    }

    // Check candidate launch profiles (standard jump, sprint jump, and parkour moves)
    var profiles = [
      { vx: cfg.RUN_SPEED, vy: cfg.JUMP_VEL },
      { vx: cfg.SPRINT_SPEED, vy: cfg.JUMP_VEL }
    ];

    if (moves) {
      var ids = ['backflip', 'frontflip', 'sideflip', 'gainer', 'cork', 'kong', 'reverse', 'thief'];
      for (var i = 0; i < ids.length; i++) {
        var mv = moves[ids[i]];
        if (!mv) continue;
        var baseVx = Math.abs(mv.vx);
        profiles.push({ vx: baseVx, vy: mv.vy });
        if (hasVaultNearRight && mv.category === 'vault') {
          profiles.push({ vx: Math.abs(mv.vaultBonusVx || baseVx), vy: mv.vaultBonusVy || mv.vy });
        }
      }
    }

    // Account for player width + coyote forgiveness (~26px)
    var effectiveGap = Math.max(0, gap - 26);

    for (var p = 0; p < profiles.length; p++) {
      var vx = profiles[p].vx;
      var vy = profiles[p].vy;
      var maxRise = (vy * vy) / (2 * G);
      if (-dy > maxRise - 6) continue; // Cannot clear vertical rise safely
      var disc = vy * vy + 2 * G * dy;
      if (disc < 0) continue;
      var tAir = (-vy + Math.sqrt(disc)) / G;
      var maxDist = vx * tAir;
      if (maxDist >= effectiveGap) {
        return true;
      }
    }
    return false;
  }

  function _lvRectOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  BC.validateLevels = function () {
    var issues = [];
    var cfg = BC.CFG || {
      GRAVITY: 1950,
      RUN_SPEED: 370,
      SPRINT_SPEED: 470,
      JUMP_VEL: -670,
      PLAYER_W: 34,
      PLAYER_H: 60
    };
    var moves = BC.MOVES || {};
    var palettes = BC.PALETTES || {};

    if (!Array.isArray(BC.LEVELS) || BC.LEVELS.length !== 3) {
      issues.push('Expected exactly 3 levels in BC.LEVELS.');
      return { ok: false, issues: issues };
    }

    for (var li = 0; li < BC.LEVELS.length; li++) {
      var lvl = BC.LEVELS[li];
      var tag = 'Level ' + li + ' (' + lvl.id + ')';

      if (lvl.index !== li) {
        issues.push(tag + ': index mismatch (' + lvl.index + ').');
      }
      if (!palettes[lvl.theme]) {
        issues.push(tag + ': unknown theme "' + lvl.theme + '".');
      }
      if (!lvl.solids || lvl.solids.length === 0) {
        issues.push(tag + ': no solids defined.');
        continue;
      }

      // 1. Spawn on first solid
      var firstSolid = lvl.solids[0];
      if (!lvl.spawn || lvl.spawn.y !== firstSolid.y) {
        issues.push(tag + ': spawn.y (' + (lvl.spawn && lvl.spawn.y) + ') !== firstSolid.y (' + firstSolid.y + ').');
      } else if (lvl.spawn.x < firstSolid.x + 20 || lvl.spawn.x > firstSolid.x + firstSolid.w - 20) {
        issues.push(tag + ': spawn.x (' + lvl.spawn.x + ') not safely inside firstSolid.');
      }

      // 2. Vault flush alignment & dimensions
      for (var vi = 0; vi < lvl.vaults.length; vi++) {
        var v = lvl.vaults[vi];
        if (v.h < 44 || v.h > 56) {
          issues.push(tag + ': vault[' + vi + '] height ' + v.h + ' outside 44..56.');
        }
        if (v.w < 52 || v.w > 76) {
          issues.push(tag + ': vault[' + vi + '] width ' + v.w + ' outside 52..76.');
        }
        if (!_lvSupportsSurface(lvl.solids, v.x, v.w, v.y + v.h)) {
          issues.push(tag + ': vault[' + vi + '] at (' + v.x + ',' + v.y + ') is not flush on top of a solid.');
        }
        if (Object.keys(moves).length > 0 && !moves[v.preferred]) {
          issues.push(tag + ': vault[' + vi + '] invalid preferred move "' + v.preferred + '".');
        }
      }

      // 3. Hazard alignment & non-overlap with spawn/vaults/checkpoints
      var spawnBox = { x: lvl.spawn.x - 24, y: lvl.spawn.y - cfg.PLAYER_H, w: 48, h: cfg.PLAYER_H };
      for (var hi = 0; hi < lvl.hazards.length; hi++) {
        var hz = lvl.hazards[hi];
        if (!_lvSupportsSurface(lvl.solids, hz.x, hz.w, hz.y + hz.h)) {
          issues.push(tag + ': hazard[' + hi + '] at (' + hz.x + ',' + hz.y + ') not flush on top of a solid.');
        }
        if (_lvRectOverlap(hz, spawnBox)) {
          issues.push(tag + ': hazard[' + hi + '] overlaps spawn.');
        }
        for (var vj = 0; vj < lvl.vaults.length; vj++) {
          if (_lvRectOverlap(hz, lvl.vaults[vj])) {
            issues.push(tag + ': hazard[' + hi + '] overlaps vault[' + vj + '].');
          }
        }
      }

      // 4. Braziers & checkpoints sit flush on solids
      for (var bi = 0; bi < lvl.braziers.length; bi++) {
        var br = lvl.braziers[bi];
        if (!_lvSupportsSurface(lvl.solids, br.x - 4, 8, br.y)) {
          issues.push(tag + ': brazier[' + bi + '] at (' + br.x + ',' + br.y + ') not on solid surface.');
        }
      }
      for (var ci = 0; ci < lvl.checkpoints.length; ci++) {
        var cp = lvl.checkpoints[ci];
        if (!_lvSupportsSurface(lvl.solids, cp.x - 4, 8, cp.y)) {
          issues.push(tag + ': checkpoint[' + ci + '] at (' + cp.x + ',' + cp.y + ') not on solid surface.');
        }
      }

      // 5. Cues reference valid moves, and Level 0 teaches all 8 moves
      var seenCueMoves = {};
      for (var qi = 0; qi < lvl.cues.length; qi++) {
        var cue = lvl.cues[qi];
        if (Object.keys(moves).length > 0 && !moves[cue.moveId]) {
          issues.push(tag + ': cue[' + qi + '] unknown moveId "' + cue.moveId + '".');
        }
        seenCueMoves[cue.moveId] = true;
      }
      if (li === 0 && Array.isArray(BC.MOVE_ORDER)) {
        for (var mi = 0; mi < BC.MOVE_ORDER.length; mi++) {
          if (!seenCueMoves[BC.MOVE_ORDER[mi]]) {
            issues.push(tag + ': Level 0 missing diegetic cue for move "' + BC.MOVE_ORDER[mi] + '".');
          }
        }
      }

      // 6. Relics unique IDs and within bounds
      var relicIds = {};
      for (var ri = 0; ri < lvl.relics.length; ri++) {
        var r = lvl.relics[ri];
        if (relicIds[r.id]) {
          issues.push(tag + ': duplicate relic id "' + r.id + '".');
        }
        relicIds[r.id] = true;
        if (r.x < 0 || r.x > lvl.width || r.y < 0 || r.y > lvl.height) {
          issues.push(tag + ': relic "' + r.id + '" out of level bounds.');
        }
      }

      // 6b. Solid overhang ceiling clearance (>= 140px) so players never head-bonk
      for (var oi = 0; oi < lvl.solids.length; oi++) {
        for (var oj = 0; oj < lvl.solids.length; oj++) {
          if (oi === oj) continue;
          var topS = lvl.solids[oi];
          var botS = lvl.solids[oj];
          var xOv = Math.min(topS.x + topS.w, botS.x + botS.w) - Math.max(topS.x, botS.x);
          if (xOv > 20 && topS.y + topS.h < botS.y) {
            var clr = botS.y - (topS.y + topS.h);
            if (clr < 140) {
              issues.push(tag + ': tight overhang clearance (' + clr + 'px) between solid[' + oi + '] and solid[' + oj + '].');
            }
          }
        }
      }

      // 7. Viewpoint perch & Leap of Faith hay bed alignment
      var vp = lvl.viewpoint;
      if (!vp) {
        issues.push(tag + ': missing viewpoint.');
      } else {
        var perchSolid = _lvSupportsSurface(lvl.solids, vp.x - 16, 16, vp.y);
        if (!perchSolid) {
          issues.push(tag + ': viewpoint perch (' + vp.x + ',' + vp.y + ') not supported by a solid.');
        }
        var haySolid = _lvSupportsSurface(lvl.solids, vp.hayX, vp.hayW, vp.hayY + vp.hayH);
        if (!haySolid) {
          issues.push(tag + ': viewpoint hay bed (' + vp.hayX + ',' + vp.hayY + ') not flush on a wide landing solid.');
        }
        if (vp.hayY <= vp.y + 300) {
          issues.push(tag + ': viewpoint Leap of Faith drop height too shallow.');
        }
        if (vp.hayX <= vp.x) {
          issues.push(tag + ': viewpoint hay bed must sit forward of the Eagle Perch.');
        }

        // 8. Physics BFS Reachability from spawn solid (index 0) to viewpoint perch solid
        var nodes = [];
        for (var si = 0; si < lvl.solids.length; si++) {
          nodes.push({ x: lvl.solids[si].x, y: lvl.solids[si].y, w: lvl.solids[si].w, solidRef: lvl.solids[si] });
        }
        for (var bmi = 0; bmi < lvl.beams.length; bmi++) {
          nodes.push({ x: lvl.beams[bmi].x, y: lvl.beams[bmi].y, w: lvl.beams[bmi].w, solidRef: null });
        }

        var targetNodeIdx = -1;
        for (var ni = 0; ni < nodes.length; ni++) {
          if (nodes[ni].solidRef === perchSolid) {
            targetNodeIdx = ni;
            break;
          }
        }

        if (targetNodeIdx >= 0) {
          var visited = {};
          visited[0] = true;
          var queue = [0];
          while (queue.length > 0) {
            var curIdx = queue.shift();
            var cur = nodes[curIdx];
            var hasVault = false;
            if (cur.solidRef) {
              for (var vk = 0; vk < lvl.vaults.length; vk++) {
                var vv = lvl.vaults[vk];
                if (vv.y + vv.h === cur.y && vv.x >= cur.x && vv.x + vv.w <= cur.x + cur.w) {
                  hasVault = true;
                  break;
                }
              }
            }
            for (var nxt = 0; nxt < nodes.length; nxt++) {
              if (visited[nxt]) continue;
              if (_lvCanReachPlatform(cur, nodes[nxt], hasVault, cfg, moves)) {
                visited[nxt] = true;
                queue.push(nxt);
              }
            }
          }
          if (!visited[targetNodeIdx]) {
            issues.push(tag + ': viewpoint perch is NOT reachable from spawn via physics check!');
          }
        }
      }
    }

    return {
      ok: issues.length === 0,
      issues: issues
    };
  };
})();

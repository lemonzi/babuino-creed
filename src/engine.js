/* ============================================================================
 * Creed of the Canopy: Babuino — Gameplay Physics & Parkour Engine
 * 60Hz Fixed-Timestep Platformer & Assassin's Creed Parkour State Machine
 * Exports BC.Engine onto window.BC (IIFE with _en helper prefix)
 * ============================================================================ */
(function () {
  'use strict';

  var _enRoot = typeof window !== 'undefined' ? window : globalThis;
  var BC = (_enRoot.BC = _enRoot.BC || {});

  /* --------------------------------------------------------------------------
   * Internal Helpers (_en prefix)
   * -------------------------------------------------------------------------- */
  var _enDefaultCfg = {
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
    ACCEL: 2950,
    AIR_ACCEL: 1950,
    GROUND_FRICTION: 2700,
    AIR_DRAG: 110,
    MAX_FALL_SPEED: 1180,
    WALL_JUMP_VX: 410,
    WALL_JUMP_VY: -655,
    LEDGE_GRAB_RANGE: 28,
    MANTLE_DURATION: 0.22,
    ROLL_DURATION: 0.28,
    SYNC_DURATION: 2.4,
    PERFECT_VAULT_BONUS: 160,
    RELIC_SCORE: 250,
    VIEWPOINT_SCORE: 1000,
    MAX_COMBO_MULT: 8,
    INVULN_DURATION: 1.15,
    FIXED_DT: 1 / 60
  };

  var _enDefaultMoves = {
    backflip:  { id: 'backflip',  name: 'Backflip',      creedTitle: 'Shadow Ascent',   category: 'flip',  duration: 0.56, vx: -105, vy: -840, vaultBonusVx: -135, vaultBonusVy: -895, score: 220, trailColor: '#fff8de', trailColor2: '#f0b840' },
    frontflip: { id: 'frontflip', name: 'Front Flip',    creedTitle: 'Crimson Roll',    category: 'flip',  duration: 0.50, vx:  475, vy: -670, vaultBonusVx:  535, vaultBonusVy: -715, score: 200, trailColor: '#6beeff', trailColor2: '#d8eeff' },
    sideflip:  { id: 'sideflip',  name: 'Side Flip',     creedTitle: 'Canopy Barrel',   category: 'flip',  duration: 0.48, vx:  530, vy: -515, vaultBonusVx:  590, vaultBonusVy: -560, score: 240, trailColor: '#3cf2d8', trailColor2: '#ffe070' },
    kong:      { id: 'kong',      name: 'Kong Vault',    creedTitle: 'Primate Surge',   category: 'vault', duration: 0.54, vx:  565, vy: -665, vaultBonusVx:  670, vaultBonusVy: -745, score: 280, trailColor: '#1ef08a', trailColor2: '#ffd84d' },
    reverse:   { id: 'reverse',   name: 'Reverse Vault', creedTitle: 'Whirlwind Feint', category: 'vault', duration: 0.56, vx:  175, vy: -845, vaultBonusVx:  220, vaultBonusVy: -910, score: 310, trailColor: '#e82948', trailColor2: '#ffaa33' },
    gainer:    { id: 'gainer',    name: 'Gainer',        creedTitle: 'Moon-Kick Arc',   category: 'trick', duration: 0.64, vx:  600, vy: -690, vaultBonusVx:  660, vaultBonusVy: -740, score: 360, trailColor: '#ff2a3c', trailColor2: '#ffd042' },
    cork:      { id: 'cork',      name: 'Cork',          creedTitle: 'Animus Helix',    category: 'trick', duration: 0.70, vx:  530, vy: -785, vaultBonusVx:  590, vaultBonusVy: -840, score: 450, trailColor: '#28f3ff', trailColor2: '#ffd447' },
    thief:     { id: 'thief',     name: 'Thief Vault',   creedTitle: 'Phantom Stride',  category: 'vault', duration: 0.42, vx:  650, vy: -330, vaultBonusVx:  760, vaultBonusVy: -360, score: 260, trailColor: '#ffffff', trailColor2: '#c4ecff' }
  };

  // Authoritative v2 kinematic profiles so every pair contrasts sharply in height, speed, and arc
  var _enMoveKinematics = {
    backflip:  { duration: 0.56, vx: -105, vy: -840, vaultBonusVx: -135, vaultBonusVy: -895, trailColor: '#fff8de', trailColor2: '#f0b840' },
    frontflip: { duration: 0.50, vx:  475, vy: -670, vaultBonusVx:  535, vaultBonusVy: -715, trailColor: '#6beeff', trailColor2: '#d8eeff' },
    sideflip:  { duration: 0.48, vx:  530, vy: -515, vaultBonusVx:  590, vaultBonusVy: -560, trailColor: '#3cf2d8', trailColor2: '#ffe070' },
    kong:      { duration: 0.54, vx:  565, vy: -665, vaultBonusVx:  670, vaultBonusVy: -745, trailColor: '#1ef08a', trailColor2: '#ffd84d' },
    reverse:   { duration: 0.56, vx:  175, vy: -845, vaultBonusVx:  220, vaultBonusVy: -910, trailColor: '#e82948', trailColor2: '#ffaa33' },
    gainer:    { duration: 0.64, vx:  600, vy: -690, vaultBonusVx:  660, vaultBonusVy: -740, trailColor: '#ff2a3c', trailColor2: '#ffd042' },
    cork:      { duration: 0.70, vx:  530, vy: -785, vaultBonusVx:  590, vaultBonusVy: -840, trailColor: '#28f3ff', trailColor2: '#ffd447' },
    thief:     { duration: 0.42, vx:  650, vy: -330, vaultBonusVx:  760, vaultBonusVy: -360, trailColor: '#ffffff', trailColor2: '#c4ecff' }
  };

  var _enVaultMoveSet = { kong: true, reverse: true, thief: true };

  function _enCfg(key) {
    if (BC.CFG && BC.CFG[key] !== undefined) return BC.CFG[key];
    return _enDefaultCfg[key];
  }

  function _enGetMove(moveId) {
    if (BC.MOVES && BC.MOVES[moveId]) return BC.MOVES[moveId];
    return _enDefaultMoves[moveId] || null;
  }

  function _enGetKinematics(moveId, move) {
    return _enMoveKinematics[moveId] || move || _enDefaultMoves[moveId];
  }

  function _enClamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function _enLerp(a, b, t) {
    return a + (b - a) * t;
  }

  function _enExpLerp(a, b, speed, dt) {
    return a + (b - a) * (1 - Math.exp(-speed * dt));
  }

  function _enApproach(cur, target, maxDelta) {
    if (cur < target) return Math.min(cur + maxDelta, target);
    if (cur > target) return Math.max(cur - maxDelta, target);
    return target;
  }

  function _enBoxesOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function _enCloneFallbackLevel(idx) {
    if (typeof BC.cloneLevel === 'function') {
      return BC.cloneLevel(idx);
    }
    var list = BC.LEVELS || [];
    var safeIdx = _enClamp(idx | 0, 0, Math.max(0, list.length - 1));
    var src = list[safeIdx];
    if (!src) {
      return {
        id: 'fallback',
        index: 0,
        name: 'Sequence I: Canopy',
        subtitle: 'Animus Test Chamber',
        theme: 'dawn',
        width: 3200,
        height: 1200,
        spawn: { x: 180, y: 900 },
        solids: [{ x: 0, y: 900, w: 3200, h: 300, kind: 'stone' }],
        vaults: [],
        beams: [],
        walls: [],
        hazards: [],
        relics: [],
        braziers: [],
        waterfalls: [],
        cues: [],
        checkpoints: [],
        viewpoint: { x: 2600, y: 600, beamDir: 1, hayX: 2740, hayY: 850, hayW: 160, hayH: 50, synced: false }
      };
    }
    return JSON.parse(JSON.stringify(src));
  }

  function _enComputeHitbox(player) {
    var baseW = _enCfg('PLAYER_W');
    var baseH = _enCfg('PLAYER_H');
    var w = baseW;
    var h = baseH;
    var bottomLift = 0;

    if (player.state === 'sideflip' && player.moveProgress >= 0.08 && player.moveProgress <= 0.90) {
      w = Math.round(baseW * 0.60);
      h = Math.round(baseH * 0.58);
      bottomLift = 12;
    } else if (player.state === 'frontflip' && player.moveProgress >= 0.10 && player.moveProgress <= 0.88) {
      h = Math.round(baseH * 0.68);
      bottomLift = 20;
    } else if (player.state === 'roll') {
      h = Math.round(baseH * 0.58);
    } else if (player.state === 'thief' && player.moveProgress >= 0.08 && player.moveProgress <= 0.84) {
      h = Math.round(baseH * 0.66);
      bottomLift = 10;
    }

    return {
      w: w,
      h: h,
      x: player.x - w * 0.5,
      y: player.y - h - bottomLift,
      hazardY: player.y - h - bottomLift,
      hazardH: Math.max(18, h - (bottomLift > 0 ? 4 : 0)),
      bodyW: baseW,
      bodyH: baseH
    };
  }

  function _enFindNearVault(player, level) {
    if (!level || !level.vaults || level.vaults.length === 0) return null;
    var range = _enCfg('VAULT_RANGE');
    var px = player.x;
    var py = player.y;
    var facing = player.facing || 1;
    var best = null;
    var bestScore = Infinity;

    for (var i = 0; i < level.vaults.length; i++) {
      var v = level.vaults[i];
      // Vertical alignment: feet roughly near vault base or top
      if (py < v.y - 34 || py > v.y + v.h + 52) continue;

      var vLeft = v.x;
      var vRight = v.x + v.w;
      var vCenter = v.x + v.w * 0.5;

      // Signed horizontal distance to vault's facing edge
      var horizDist;
      if (px >= vLeft && px <= vRight) {
        horizDist = 0;
      } else if (px < vLeft) {
        horizDist = vLeft - px;
      } else {
        horizDist = px - vRight;
      }

      if (horizDist > range) continue;

      // Prefer vaults in front of player; still allow close overlap/adjacent for reverse vaults
      var relX = vCenter - px;
      var inFront = relX * facing >= -v.w * 0.55 - 18;
      if (!inFront && horizDist > range * 0.62) continue;

      var dy = Math.abs(py - (v.y + v.h));
      var score = horizDist + dy * 0.45 + (inFront ? 0 : 42);
      if (score < bestScore) {
        bestScore = score;
        best = v;
      }
    }
    return best;
  }

  function _enCreatePlayer(spawn) {
    var sx = spawn ? spawn.x : 180;
    var sy = spawn ? spawn.y : 900;
    return {
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      w: _enCfg('PLAYER_W'),
      h: _enCfg('PLAYER_H'),
      facing: 1,
      grounded: true,
      state: 'idle',
      activeMove: null,
      moveProgress: 0,
      moveTimer: 0,
      moveElapsed: 0,
      moveDuration: 0,
      perfectVault: false,
      vaultAnchor: null,
      nearVault: null,
      nearViewpoint: false,
      viewpointSynced: false,
      runCycle: 0,
      stepPhase: 0,
      sprintTimer: 0,
      squashX: 1,
      squashY: 1,
      speedRatio: 0,
      invulnTimer: 0,
      desyncTimer: 0,
      health: 5,
      maxHealth: 5,
      eagleVision: 0,
      eagleVisionActive: false,
      coyoteTimer: 0,
      jumpBuffer: 0,
      moveBuffer: 0,
      bufferedMoveId: null,
      airMovesUsed: 0,
      wallSide: 0,
      wallCoyoteTimer: 0,
      wallKickLock: 0,
      ledgeTarget: null,
      ledgeStart: null,
      ledgeTimer: 0,
      ledgeCooldown: 0,
      mantleTimer: 0,
      mantleDuration: 0.22,
      rollTimer: 0,
      syncTimer: 0,
      syncDuration: 2.4,
      apexSlowTriggered: false,
      vaultIgnoreObj: null,
      vaultIgnoreTimer: 0,
      wasFrontflip: false
    };
  }

  function _enCreateStats(level) {
    var relicsTotal = level && level.relics ? level.relics.length : 0;
    return {
      score: 0,
      combo: 0,
      maxCombo: 0,
      comboTimer: 0,
      comboRatio: 0,
      multiplier: 1,
      flow: 0,
      relics: 0,
      totalRelics: relicsTotal,
      relicsCollected: 0,
      relicsTotal: relicsTotal,
      movesMastered: {},
      moveCounts: {},
      movesMasteredCount: 0,
      perfectVaults: 0,
      lastMoveId: null,
      elapsedTime: 0,
      grade: 'B'
    };
  }

  function _enComputeGrade(stats) {
    var mastered = stats.movesMasteredCount || 0;
    var relicRatio = stats.relicsTotal > 0 ? stats.relicsCollected / stats.relicsTotal : 1;
    var points = mastered * 12 + relicRatio * 24 + Math.min(25, stats.score / 250) + Math.min(15, stats.maxCombo * 2);
    if (mastered >= 6 || points >= 92) return 'S';
    if (mastered >= 4 || points >= 62) return 'A';
    return 'B';
  }

  /* --------------------------------------------------------------------------
   * BC.Engine Class
   * -------------------------------------------------------------------------- */
  function Engine(options) {
    options = options || {};
    this._onEvent = typeof options.onEvent === 'function' ? options.onEvent : null;

    this.levelIndex = 0;
    this.level = null;
    this.player = null;
    this.stats = null;
    this.time = 0;
    this.screenMode = 'playing';
    this.lastCallout = null;
    this.completed = false;

    this._respawnPoint = { x: 180, y: 900 };
    this._hitstopTimer = 0;
    this._slowMoTimer = 0;
    this._slowMoScale = 1;
    this._timeScale = 1;
    this._shakePhase = 0;
    this._titlePanPhase = 0;
    this._syncCamSweep = 0;

    this.input = {
      left: false,
      right: false,
      jump: false,
      vault: false,
      joyX: 0,
      joyY: 0
    };

    this.camera = {
      x: 400,
      y: 720,
      zoom: 1,
      targetZoom: 1,
      shakeX: 0,
      shakeY: 0,
      shakeMag: 0,
      viewW: options.viewW || 1280,
      viewH: options.viewH || 720
    };

    this.loadLevel(0);
  }

  Engine.prototype._emit = function (type, payload) {
    if (this._onEvent) {
      this._onEvent(type, payload || {});
    }
  };

  Engine.prototype._addShake = function (mag) {
    if (mag > this.camera.shakeMag) {
      this.camera.shakeMag = mag;
    } else {
      this.camera.shakeMag = Math.min(24, this.camera.shakeMag + mag * 0.35);
    }
  };

  Engine.prototype._setCallout = function (title, subtitle, accent, meta) {
    this.lastCallout = {
      title: title,
      subtitle: subtitle || '',
      accent: accent || '#e6b85c',
      time: this.time,
      moveId: meta && meta.moveId ? meta.moveId : null,
      perfect: Boolean(meta && meta.perfect)
    };
  };

  Engine.prototype.setViewport = function (w, h) {
    if (w > 0) this.camera.viewW = w;
    if (h > 0) this.camera.viewH = h;
  };

  Engine.prototype.setScreenMode = function (mode) {
    this.screenMode = mode;
    if (mode === 'playing') {
      // Clear stale held jump so entering gameplay doesn't auto-hop
      this.player.jumpBuffer = 0;
    }
  };

  Engine.prototype.setScreen = Engine.prototype.setScreenMode;

  Engine.prototype.loadLevel = function (idx) {
    var count = BC.LEVELS ? BC.LEVELS.length : 1;
    var safeIdx = _enClamp(idx | 0, 0, Math.max(0, count - 1));
    this.levelIndex = safeIdx;
    this.level = _enCloneFallbackLevel(safeIdx);

    var spawn = this.level.spawn || { x: 180, y: 900 };
    this._respawnPoint = { x: spawn.x, y: spawn.y };
    this.player = _enCreatePlayer(spawn);
    this.stats = _enCreateStats(this.level);
    this.lastCallout = null;
    this.completed = false;
    this._hitstopTimer = 0;
    this._slowMoTimer = 0;
    this._slowMoScale = 1;
    this._timeScale = 1;
    this._syncCamSweep = 0;

    this.input.left = false;
    this.input.right = false;
    this.input.jump = false;
    this.input.vault = false;
    this.input.joyX = 0;
    this.input.joyY = 0;

    // Snap camera cleanly onto spawn vista
    this.camera.zoom = 1;
    this.camera.targetZoom = 1;
    this.camera.shakeMag = 0;
    this.camera.shakeX = 0;
    this.camera.shakeY = 0;
    this.camera.x = spawn.x + 140;
    this.camera.y = spawn.y - 90;
    this._clampCamera();

    this.player.nearVault = _enFindNearVault(this.player, this.level);
    this._updateViewpointProximity();
    return this.getState();
  };

  Engine.prototype._getMoveAxis = function () {
    var digital = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    if (digital !== 0) return digital;
    var jx = this.input.joyX || 0;
    if (Math.abs(jx) < 0.14) return 0;
    return _enClamp(jx, -1, 1);
  };

  Engine.prototype._getInputDir = function () {
    var ax = this._getMoveAxis();
    if (ax > 0.14) return 1;
    if (ax < -0.14) return -1;
    return 0;
  };

  Engine.prototype.setJoystick = function (x, y) {
    var cx = typeof x === 'number' && !isNaN(x) ? _enClamp(x, -1, 1) : 0;
    var cy = typeof y === 'number' && !isNaN(y) ? _enClamp(y, -1, 1) : 0;
    this.input.joyX = cx;
    this.input.joyY = cy;

    var p = this.player;
    if (!p) return;
    if (Math.abs(cx) >= 0.14 && p.state !== 'synchronize' && p.state !== 'hay_land' && p.state !== 'mantle' && !p.activeMove) {
      p.facing = cx > 0 ? 1 : -1;
    }
  };

  Engine.prototype.setInput = function (action, pressed) {
    var down = Boolean(pressed);
    var p = this.player;
    if (!p) return;

    if (action === 'left') {
      this.input.left = down;
      if (down && !this.input.right && p.state !== 'synchronize' && p.state !== 'hay_land' && p.state !== 'mantle' && !p.activeMove) {
        p.facing = -1;
      }
    } else if (action === 'right') {
      this.input.right = down;
      if (down && !this.input.left && p.state !== 'synchronize' && p.state !== 'hay_land' && p.state !== 'mantle' && !p.activeMove) {
        p.facing = 1;
      }
    } else if (action === 'jump') {
      var wasDown = this.input.jump;
      this.input.jump = down;
      if (down && !wasDown) {
        p.jumpBuffer = _enCfg('JUMP_BUFFER');
        // Allow jumping off a synchronized viewpoint into Leap of Faith!
        if (this._canStartLeapOfFaith(true)) {
          this._startLeapOfFaith();
          p.jumpBuffer = 0;
        } else if (p.state === 'ledge_hang') {
          this._startMantle();
          p.jumpBuffer = 0;
        }
      } else if (!down && wasDown) {
        // Variable jump height only for normal jumps (preserve full heroic arc on parkour moves)
        if (p.state === 'jump' && !p.activeMove && p.vy < -240) {
          p.vy *= 0.56;
        }
      }
    } else if (action === 'vault') {
      this.input.vault = down;
    }
  };

  Engine.prototype.toggleEagleVision = function () {
    if (!this.player) return false;
    this.player.eagleVisionActive = !this.player.eagleVisionActive;
    this._emit('eagle_vision', {
      active: this.player.eagleVisionActive,
      x: this.player.x,
      y: this.player.y
    });
    return this.player.eagleVisionActive;
  };

  Engine.prototype.triggerSmartVault = function () {
    var p = this.player;
    if (!p) return false;
    p.nearVault = _enFindNearVault(p, this.level);
    var v = p.nearVault;
    var inputDir = this._getInputDir();
    var chosen = 'kong';

    if (v) {
      var holdingOpposite = inputDir !== 0 && inputDir !== p.facing;
      var wantsVertical = this.input.jump && v.preferred === 'reverse';
      if (holdingOpposite || wantsVertical || (v.preferred === 'reverse' && Math.abs(p.vx) < 420)) {
        chosen = 'reverse';
      } else if (
        v.preferred === 'thief' ||
        ((v.kind === 'rail' || v.kind === 'log') && v.preferred !== 'kong') ||
        (Math.abs(p.vx) > 395 && v.preferred !== 'kong' && v.preferred !== 'reverse')
      ) {
        chosen = 'thief';
      } else {
        chosen = 'kong';
      }
    } else {
      if (inputDir !== 0 && inputDir !== p.facing) {
        chosen = 'reverse';
      } else {
        chosen = 'kong';
      }
    }

    return this.triggerMove(chosen);
  };

  Engine.prototype.triggerMove = function (moveId) {
    var move = _enGetMove(moveId);
    var p = this.player;
    if (!move || !p) return false;

    // Cannot trigger parkour flips while locked in hay landing or early sync lock
    if (p.state === 'hay_land' || this.completed) return false;
    if (p.state === 'synchronize') {
      if (p.syncTimer < p.syncDuration - 0.65) {
        this._startLeapOfFaith();
        return true;
      }
      return false;
    }

    // Refresh vault proximity right at trigger moment
    p.nearVault = _enFindNearVault(p, this.level);

    if (this._canExecuteMove(moveId)) {
      return this._executeMove(moveId);
    }

    // Buffer move cleanly so pressing right before landing or reaching a vault fires seamlessly
    p.bufferedMoveId = moveId;
    p.moveBuffer = _enCfg('MOVE_BUFFER');
    return false;
  };

  Engine.prototype._canExecuteMove = function (moveId) {
    var p = this.player;
    var isVaultMove = Boolean(_enVaultMoveSet[moveId]);
    var onSupport = p.grounded || p.coyoteTimer > 0 || p.state === 'wallslide' || p.state === 'ledge_hang' || p.state === 'mantle';
    var hasVault = Boolean(p.nearVault);

    if (p.state === 'leap_of_faith') return false;

    // Vault moves right next to a vault always respond immediately (allows mid-air vault chains!)
    if (hasVault && (isVaultMove || !p.activeMove || p.moveProgress >= 0.25)) {
      return true;
    }

    if (onSupport) {
      // On ground/wall/ledge: allow immediate execution (even cancelling out of idle/run/sprint/roll/end of move)
      if (!p.activeMove || p.moveProgress >= 0.20 || p.activeMove !== moveId) {
        return true;
      }
      return false;
    }

    // Mid-air: allow once per air-chain so every move responds immediately without infinite flight
    if (p.airMovesUsed < 1) {
      if (!p.activeMove || p.moveProgress >= 0.30) {
        return true;
      }
    }

    return false;
  };

  Engine.prototype._executeMove = function (moveId) {
    var move = _enGetMove(moveId);
    var p = this.player;
    if (!move || !p) return false;

    var kin = _enGetKinematics(moveId, move);
    var inputDir = this._getInputDir();
    var isVaultMove = Boolean(_enVaultMoveSet[moveId]);
    var nearVault = p.nearVault;
    var onSupport = p.grounded || p.coyoteTimer > 0 || p.state === 'wallslide' || p.state === 'ledge_hang' || p.state === 'mantle';

    // Determine facing: if wallsliding, orient away from wall before move unless backflip
    if (p.state === 'wallslide' && p.wallSide !== 0) {
      p.facing = -p.wallSide;
    } else if (inputDir !== 0 && moveId !== 'reverse' && moveId !== 'backflip') {
      p.facing = inputDir;
    }

    // Count mid-air usage only if initiated without ground/coyote/vault/wall/ledge
    if (!onSupport && !nearVault) {
      p.airMovesUsed += 1;
    } else {
      p.airMovesUsed = 0;
    }

    var perfectVault = false;
    var vaultAnchor = null;

    if (nearVault && isVaultMove) {
      perfectVault = true;
      vaultAnchor = { x: nearVault.x + nearVault.w * 0.5, y: nearVault.y };
      p.vaultIgnoreObj = nearVault;
      p.vaultIgnoreTimer = 0.46;
      p.airMovesUsed = 0;

      // Ensure baboon faces toward/across the vault if approaching from the side
      var dxVault = vaultAnchor.x - p.x;
      if (Math.abs(dxVault) > 10 && moveId !== 'reverse') {
        p.facing = dxVault >= 0 ? 1 : -1;
      }
      // Subtle lift if feet are slightly below vault top so arc clears cleanly
      if (p.y > nearVault.y + 18) {
        p.y = Math.max(nearVault.y + 8, p.y - 14);
      }
    } else if (nearVault) {
      // Non-vault flip triggered right next to a vault still avoids snagging on it
      p.vaultIgnoreObj = nearVault;
      p.vaultIgnoreTimer = 0.34;
    } else if (moveId === 'kong') {
      // Ground/ledge Kong Superman hand-plant reference ahead of body
      vaultAnchor = { x: p.x + p.facing * 26, y: p.y };
    } else if (moveId === 'thief') {
      // Ground/ledge Thief trailing-hand tap reference behind hip
      vaultAnchor = { x: p.x - p.facing * 12, y: p.y };
    } else if (moveId === 'reverse') {
      // Ground/ledge Reverse pirouette hand-plant reference
      vaultAnchor = { x: p.x + p.facing * 14, y: p.y };
    }

    var f = p.facing || 1;
    var curAbsVx = Math.abs(p.vx);
    var sameDirMomentum = (p.vx * f > 0) ? curAbsVx : 0;

    // Apply unmistakable, sharply contrasting physics for all 4 move pairs
    if (moveId === 'backflip') {
      // Pure HIGH VERTICAL moon-arc tuck with slight backward drift
      p.vy = nearVault ? kin.vaultBonusVy : kin.vy;
      var backSpeed = Math.abs(nearVault ? kin.vaultBonusVx : kin.vx);
      p.vx = -f * backSpeed;
      p.wasFrontflip = false;
      p.squashX = 0.76;
      p.squashY = 1.30;
    } else if (moveId === 'frontflip') {
      // Tight forward +360 cannonball wheel + automatic shoulder-roll on landing
      var ffVx = nearVault ? kin.vaultBonusVx : kin.vx;
      p.vx = f * Math.max(sameDirMomentum, ffVx);
      p.vy = nearVault ? kin.vaultBonusVy : kin.vy;
      p.wasFrontflip = true;
      p.squashX = 0.84;
      p.squashY = 1.20;
    } else if (moveId === 'sideflip') {
      // Nimble low-profile zipping lateral arc (front-facing camera roll; no landing shoulder-roll)
      var sfVx = nearVault ? kin.vaultBonusVx : kin.vx;
      p.vx = f * Math.max(sameDirMomentum, sfVx);
      p.vy = nearVault ? kin.vaultBonusVy : kin.vy;
      p.wasFrontflip = false;
      p.squashX = 1.18;
      p.squashY = 0.86;
    } else if (moveId === 'kong') {
      // HEAD-FIRST flat Superman dive -> explosive HIGH catapult arc across wide chasms
      if (perfectVault) {
        p.vx = f * Math.max(sameDirMomentum, kin.vaultBonusVx);
        p.vy = kin.vaultBonusVy;
      } else {
        p.vx = f * Math.max(sameDirMomentum, kin.vx);
        p.vy = kin.vy;
      }
      p.wasFrontflip = false;
      p.squashX = 1.30;
      p.squashY = 0.74;
    } else if (moveId === 'reverse') {
      // Hand-planted 360 vertical-axis pirouette vault popping STEEPLY UPWARD
      var revDir = f;
      if (inputDir !== 0 && inputDir !== f) {
        revDir = inputDir;
        p.facing = revDir;
      }
      if (perfectVault) {
        p.vy = kin.vaultBonusVy;
        var revVx = kin.vaultBonusVx;
        p.vx = inputDir === 0 ? revDir * revVx * 0.68 : revDir * revVx;
      } else {
        p.vy = kin.vy;
        p.vx = revDir * kin.vx;
      }
      p.wasFrontflip = false;
      p.squashX = 0.74;
      p.squashY = 1.34;
    } else if (moveId === 'gainer') {
      // Zero-hand-plant WIDE FORWARD-FLYING laid-out moon-kick soaring across huge chasms
      var gVx = nearVault ? kin.vaultBonusVx : kin.vx;
      p.vx = f * Math.max(sameDirMomentum, gVx);
      p.vy = nearVault ? kin.vaultBonusVy : kin.vy;
      p.wasFrontflip = false;
      p.squashX = 0.82;
      p.squashY = 1.26;
    } else if (moveId === 'cork') {
      // DIAGONAL forward-upward extended twisting rocket (high forward vx + high vy)
      var cVx = nearVault ? kin.vaultBonusVx : kin.vx;
      p.vx = f * Math.max(sameDirMomentum, cVx);
      p.vy = nearVault ? kin.vaultBonusVy : kin.vy;
      p.wasFrontflip = false;
      p.squashX = 0.72;
      p.squashY = 1.34;
    } else if (moveId === 'thief') {
      // FEET-FIRST reclined hurdle slide: ULTRA-LOW razor-flat speed-skimming trajectory
      if (perfectVault) {
        p.vx = f * Math.max(sameDirMomentum, kin.vaultBonusVx);
        p.vy = kin.vaultBonusVy;
      } else {
        p.vx = f * Math.max(sameDirMomentum, kin.vx);
        p.vy = kin.vy;
      }
      p.wasFrontflip = false;
      p.squashX = 1.28;
      p.squashY = 0.78;
    }

    // State transition
    p.grounded = false;
    p.coyoteTimer = 0;
    p.wallSide = 0;
    p.wallCoyoteTimer = 0;
    p.ledgeTarget = null;
    p.rollTimer = 0;
    p.state = moveId;
    p.activeMove = moveId;
    p.moveDuration = kin.duration || move.duration || 0.54;
    p.moveElapsed = 0;
    p.moveTimer = p.moveDuration;
    p.moveProgress = 0;
    p.perfectVault = perfectVault;
    p.vaultAnchor = vaultAnchor;
    p.apexSlowTriggered = false;
    p.bufferedMoveId = null;
    p.moveBuffer = 0;
    p.jumpBuffer = 0;

    // Tactile juice: micro-hitstop & camera shake on Perfect Vaults and high-tier tricks
    if (perfectVault) {
      this._hitstopTimer = 0.04;
      this._addShake(5.5);
    } else if (moveId === 'cork' || moveId === 'gainer' || moveId === 'kong') {
      this._addShake(3.8);
    } else {
      this._addShake(2.0);
    }

    // Scoring, Combo, Flow & 8-Move Mastery
    var st = this.stats;
    st.combo += 1;
    if (st.combo > st.maxCombo) st.maxCombo = st.combo;
    st.comboTimer = _enCfg('COMBO_WINDOW');
    st.comboRatio = 1;

    var maxMult = _enCfg('MAX_COMBO_MULT') || 8;
    st.multiplier = Math.min(maxMult, Math.round((1 + (st.combo - 1) * 0.25) * 100) / 100);

    var varietyBonus = st.lastMoveId && st.lastMoveId !== moveId ? 1.25 : 1.0;
    var basePoints = (move.score || 200) + (perfectVault ? (_enCfg('PERFECT_VAULT_BONUS') || 160) : 0);
    var gained = Math.round(basePoints * varietyBonus * st.multiplier);
    st.score += gained;
    st.lastMoveId = moveId;

    if (perfectVault) {
      st.perfectVaults += 1;
    }

    if (!st.movesMastered[moveId]) {
      st.movesMastered[moveId] = true;
      st.movesMasteredCount = Object.keys(st.movesMastered).length;
    }
    st.moveCounts[moveId] = (st.moveCounts[moveId] || 0) + 1;

    var flowGain = moveId === 'cork' ? 0.34 : moveId === 'gainer' ? 0.28 : perfectVault ? 0.28 : 0.18;
    st.flow = _enClamp(st.flow + flowGain, 0, 1);

    // Callout banner metadata
    var titleText = (move.name || moveId).toUpperCase() + (perfectVault ? ' · PERFECT' : '');
    var subText = (move.creedTitle ? move.creedTitle + ' · ' : '') + '+' + gained;
    this._setCallout(titleText, subText, kin.trailColor || move.trailColor || '#e6b85c', {
      moveId: moveId,
      perfect: perfectVault
    });

    this._emit('move', {
      moveId: moveId,
      move: move,
      perfect: perfectVault,
      score: gained,
      totalScore: st.score,
      combo: st.combo,
      multiplier: st.multiplier,
      vault: perfectVault ? nearVault : null,
      x: p.x,
      y: p.y,
      player: p
    });

    return true;
  };

  Engine.prototype._updateViewpointProximity = function () {
    var p = this.player;
    var vp = this.level && this.level.viewpoint;
    if (!p || !vp || this.completed) {
      if (p) p.nearViewpoint = false;
      return;
    }
    var dx = p.x - vp.x;
    var dy = p.y - vp.y;
    var dist = Math.hypot(dx, dy);
    p.nearViewpoint = dist <= 135;
  };

  Engine.prototype.triggerSynchronize = function () {
    var p = this.player;
    var vp = this.level && this.level.viewpoint;
    if (!p || !vp || this.completed) return false;

    var dist = Math.hypot(p.x - vp.x, p.y - vp.y);
    if (dist > 180) return false;

    vp.synced = true;
    p.viewpointSynced = true;
    p.nearViewpoint = true;
    p.state = 'synchronize';
    p.activeMove = null;
    p.moveProgress = 0;
    p.moveTimer = 0;
    p.vx = 0;
    p.vy = 0;
    p.x = vp.x;
    p.y = vp.y;
    p.grounded = true;
    p.facing = vp.beamDir || 1;
    p.syncDuration = 2.4;
    p.syncTimer = p.syncDuration;
    p.airMovesUsed = 0;
    this._syncCamSweep = 0;

    var syncBonus = _enCfg('VIEWPOINT_SCORE') || 1000;
    this.stats.score += syncBonus;
    this.stats.flow = 1;
    this.stats.comboTimer = _enCfg('COMBO_WINDOW');

    this._addShake(4.0);
    this._setCallout('VIEWPOINT SYNCHRONIZED', 'Leap of Faith Ready · +' + syncBonus, '#4be3ff');

    this._emit('synchronize', {
      viewpoint: vp,
      x: vp.x,
      y: vp.y,
      levelIndex: this.levelIndex,
      score: syncBonus
    });
    this._emit('doves', {
      x: vp.x + (vp.beamDir || 1) * 16,
      y: vp.y - 34,
      count: 14
    });

    return true;
  };

  Engine.prototype._canStartLeapOfFaith = function (fromJump) {
    var p = this.player;
    var vp = this.level && this.level.viewpoint;
    if (!p || !vp || this.completed) return false;
    if (p.state === 'leap_of_faith' || p.state === 'hay_land') return false;

    var dist = Math.hypot(p.x - vp.x, p.y - vp.y);
    if (p.state === 'synchronize') {
      // Allow eager dive after 0.55s of sync camera sweep, or immediately once sweep finishes
      return fromJump && p.syncTimer <= p.syncDuration - 0.55;
    }

    if (vp.synced && dist <= 135) {
      var hayCenterX = vp.hayX + vp.hayW * 0.5;
      var towardHay = (hayCenterX - p.x) >= 0 ? 1 : -1;
      var inputDir = this._getInputDir();
      if (fromJump || inputDir === towardHay || (p.x - vp.x) * towardHay > 22) {
        return true;
      }
    }
    return false;
  };

  Engine.prototype._startLeapOfFaith = function () {
    var p = this.player;
    var vp = this.level && this.level.viewpoint;
    if (!p || !vp) return;

    var hayCenterX = vp.hayX + vp.hayW * 0.5;
    var dx = hayCenterX - p.x;
    var dy = Math.max(120, vp.hayY - p.y);
    var g = _enCfg('GRAVITY');
    var launchVy = -330;
    // Solve ballistic flight time t so dive lands cleanly inside the crimson-petal hay bed
    var disc = launchVy * launchVy + 2 * g * dy;
    var flightTime = (-launchVy + Math.sqrt(Math.max(1, disc))) / g;
    var idealVx = dx / Math.max(0.35, flightTime);

    p.facing = dx >= 0 ? 1 : -1;
    p.vx = _enClamp(idealVx, -520, 520);
    p.vy = launchVy;
    p.grounded = false;
    p.state = 'leap_of_faith';
    p.activeMove = null;
    p.moveElapsed = 0;
    p.moveDuration = Math.max(0.8, flightTime);
    p.moveTimer = p.moveDuration;
    p.moveProgress = 0;
    p.syncTimer = 0;
    p.squashX = 0.85;
    p.squashY = 1.22;

    // Iconic brief slow-mo crest on Leap of Faith launch
    this._slowMoScale = 0.42;
    this._slowMoTimer = 0.16;
    this._addShake(3.2);

    this._setCallout('LEAP OF FAITH', 'Nothing Is True · Everything Is Permitted', '#ffd86b');
    this._emit('leap_of_faith', {
      viewpoint: vp,
      x: p.x,
      y: p.y
    });
    this._emit('doves', {
      x: p.x,
      y: p.y - 24,
      count: 10
    });
  };

  Engine.prototype._completeInHay = function () {
    var p = this.player;
    var vp = this.level && this.level.viewpoint;
    if (!p || !vp || this.completed) return;

    this.completed = true;
    p.x = _enClamp(p.x, vp.hayX + 24, vp.hayX + vp.hayW - 24);
    p.y = vp.hayY + Math.min(20, vp.hayH * 0.35);
    p.vx = 0;
    p.vy = 0;
    p.grounded = true;
    p.state = 'hay_land';
    p.activeMove = null;
    p.squashX = 1.32;
    p.squashY = 0.68;

    this._slowMoTimer = 0;
    this._timeScale = 1;
    this._addShake(9.5);

    var leapBonus = 750;
    this.stats.score += leapBonus;
    this.stats.grade = _enComputeGrade(this.stats);
    this.screenMode = 'complete';

    this._setCallout('SYNCHRONIZATION COMPLETE', 'Sequence Grade ' + this.stats.grade + ' · +' + leapBonus, '#4be3ff');

    this._emit('hay_land', {
      x: p.x,
      y: vp.hayY,
      hayX: vp.hayX,
      hayY: vp.hayY,
      hayW: vp.hayW,
      hayH: vp.hayH
    });

    this._emit('level_complete', {
      levelIndex: this.levelIndex,
      level: this.level,
      stats: this.stats,
      grade: this.stats.grade
    });
  };

  Engine.prototype._startMantle = function () {
    var p = this.player;
    if (!p || !p.ledgeTarget) return;
    p.state = 'mantle';
    p.ledgeStart = { x: p.x, y: p.y };
    p.mantleDuration = _enCfg('MANTLE_DURATION') || 0.22;
    p.mantleTimer = 0;
    p.vx = 0;
    p.vy = 0;
    p.airMovesUsed = 0;
    this._emit('jump', { x: p.x, y: p.y, wallKick: false, fromLedge: true, player: p });
  };

  Engine.prototype._respawnPlayer = function (reason) {
    var p = this.player;
    p.x = this._respawnPoint.x;
    p.y = this._respawnPoint.y;
    p.vx = 0;
    p.vy = 0;
    p.grounded = true;
    p.state = 'idle';
    p.activeMove = null;
    p.moveProgress = 0;
    p.moveTimer = 0;
    p.perfectVault = false;
    p.vaultAnchor = null;
    p.vaultIgnoreObj = null;
    p.vaultIgnoreTimer = 0;
    p.ledgeTarget = null;
    p.wallSide = 0;
    p.airMovesUsed = 0;
    p.health = p.maxHealth;
    p.invulnTimer = 1.4;
    p.desyncTimer = 0.40;
    p.squashX = 1;
    p.squashY = 1;

    this.stats.combo = 0;
    this.stats.comboTimer = 0;
    this.stats.comboRatio = 0;
    this.stats.multiplier = 1;
    this.stats.flow = Math.max(0, this.stats.flow * 0.4);

    this._addShake(11);
    this._setCallout('ANIMUS DESYNC', 'Restoring Memory Checkpoint', '#e63c35');
    this._emit('desync', {
      x: p.x,
      y: p.y,
      reason: reason,
      health: p.health,
      respawned: true
    });
  };

  /* --------------------------------------------------------------------------
   * Main Update Loop (clamped dt, slow-mo, hitstop, 60Hz substeps)
   * -------------------------------------------------------------------------- */
  Engine.prototype.update = function (rawDt) {
    var dt = _enClamp(typeof rawDt === 'number' && !isNaN(rawDt) ? rawDt : 0, 0, 0.05);
    var p = this.player;
    if (!p || !this.level) return this.getState();

    // Always smoothly interpolate Eagle Vision (4.5/s) even on title screen
    var evTarget = p.eagleVisionActive ? 1 : 0;
    p.eagleVision = _enApproach(p.eagleVision, evTarget, 4.5 * dt);

    if (this.screenMode === 'pause') {
      return this.getState();
    }

    this.time += dt;

    // Title screen showcase: serene breathing baboon & subtle vista pan
    if (this.screenMode === 'title') {
      this._titlePanPhase += dt * 0.32;
      p.state = 'idle';
      p.squashX = _enExpLerp(p.squashX, 1, 10, dt);
      p.squashY = _enExpLerp(p.squashY, 1, 10, dt);
      var spawn = this.level.spawn || { x: p.x, y: p.y };
      var panX = spawn.x + 240 + Math.sin(this._titlePanPhase) * 180;
      var panY = spawn.y - 125 + Math.cos(this._titlePanPhase * 0.7) * 28;
      this.camera.targetZoom = 0.96;
      this.camera.zoom = _enExpLerp(this.camera.zoom, this.camera.targetZoom, 3, dt);
      this.camera.x = _enExpLerp(this.camera.x, panX, 2.2, dt);
      this.camera.y = _enExpLerp(this.camera.y, panY, 2.2, dt);
      this._clampCamera();
      return this.getState();
    }

    // Complete screen: calm hay landing framing & shake decay
    if (this.screenMode === 'complete') {
      p.squashX = _enExpLerp(p.squashX, 1, 12, dt);
      p.squashY = _enExpLerp(p.squashY, 1, 12, dt);
      this._updateCamera(dt);
      return this.getState();
    }

    // Micro-hitstop (0.04s on Perfect Vaults) freezes sim briefly for tactile punch
    if (this._hitstopTimer > 0) {
      this._hitstopTimer = Math.max(0, this._hitstopTimer - dt);
      this._updateCameraShake(dt);
      return this.getState();
    }

    // Dramatic slow-motion timescale (0.42x apex on Cork/Gainer/Leap of Faith)
    if (this._slowMoTimer > 0) {
      this._slowMoTimer = Math.max(0, this._slowMoTimer - dt);
      this._timeScale = _enExpLerp(this._timeScale, this._slowMoScale, 24, dt);
    } else {
      this._timeScale = _enExpLerp(this._timeScale, 1.0, 14, dt);
    }

    var simDt = dt * this._timeScale;
    var fixedDt = _enCfg('FIXED_DT') || (1 / 60);

    // Fixed-cap sub-stepping (max 1/60s per step; steps immediately even on 0.016s test ticks)
    var remaining = simDt;
    var guard = 0;
    while (remaining > 1e-6 && guard < 5) {
      var step = remaining > fixedDt ? fixedDt : remaining;
      this._stepPhysics(step);
      remaining -= step;
      guard++;
    }

    this._updateCamera(dt);
    return this.getState();
  };

  /* --------------------------------------------------------------------------
   * Fixed-Timestep Simulation Step
   * -------------------------------------------------------------------------- */
  Engine.prototype._stepPhysics = function (dt) {
    var p = this.player;
    var lvl = this.level;
    var st = this.stats;

    st.elapsedTime += dt;

    // Timers & decay
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.desyncTimer > 0) p.desyncTimer = Math.max(0, p.desyncTimer - dt);
    if (p.coyoteTimer > 0) p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    if (p.jumpBuffer > 0) p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    if (p.moveBuffer > 0) {
      p.moveBuffer = Math.max(0, p.moveBuffer - dt);
      if (p.moveBuffer <= 0) p.bufferedMoveId = null;
    }
    if (p.wallCoyoteTimer > 0) p.wallCoyoteTimer = Math.max(0, p.wallCoyoteTimer - dt);
    if (p.wallKickLock > 0) p.wallKickLock = Math.max(0, p.wallKickLock - dt);
    if (p.ledgeCooldown > 0) p.ledgeCooldown = Math.max(0, p.ledgeCooldown - dt);
    if (p.vaultIgnoreTimer > 0) {
      p.vaultIgnoreTimer = Math.max(0, p.vaultIgnoreTimer - dt);
      if (p.vaultIgnoreTimer <= 0) p.vaultIgnoreObj = null;
    }

    // Spring squash & stretch back to (1, 1)
    p.squashX = _enExpLerp(p.squashX, 1, 14, dt);
    p.squashY = _enExpLerp(p.squashY, 1, 14, dt);

    // Combo window & flow decay
    if (st.comboTimer > 0) {
      st.comboTimer = Math.max(0, st.comboTimer - dt);
      st.comboRatio = st.comboTimer / (_enCfg('COMBO_WINDOW') || 3.4);
      if (st.comboTimer <= 0) {
        st.combo = 0;
        st.multiplier = 1;
        st.lastMoveId = null;
      }
    }
    var movingFast = Math.abs(p.vx) > _enCfg('RUN_SPEED') * 0.85;
    st.flow = _enClamp(st.flow - (movingFast ? 0.03 : 0.11) * dt, 0, 1);

    // Refresh vault & viewpoint detection
    p.nearVault = _enFindNearVault(p, lvl);
    this._updateViewpointProximity();

    // Handle Viewpoint Synchronization lock & camera sweep
    if (p.state === 'synchronize') {
      this._syncCamSweep += dt;
      p.syncTimer = Math.max(0, p.syncTimer - dt);
      p.vx = 0;
      p.vy = 0;
      p.grounded = true;

      var inputDirSync = this._getInputDir();
      var vpSync = lvl.viewpoint;
      if (p.syncTimer <= 0) {
        p.state = 'idle';
      } else if (vpSync && p.syncTimer <= p.syncDuration - 0.7 && inputDirSync === (vpSync.beamDir || 1)) {
        this._startLeapOfFaith();
      }
      return;
    }

    // Handle Ledge Hang state
    if (p.state === 'ledge_hang') {
      p.vx = 0;
      p.vy = 0;
      p.ledgeTimer += dt;
      var inputDirLedge = this._getInputDir();
      if (p.jumpBuffer > 0 || (inputDirLedge === p.facing && p.ledgeTimer >= 0.14)) {
        p.jumpBuffer = 0;
        this._startMantle();
      } else if (inputDirLedge === -p.facing) {
        p.state = 'fall';
        p.ledgeTarget = null;
        p.ledgeCooldown = 0.28;
        p.vx = -p.facing * 120;
      }
      return;
    }

    // Handle Ledge Mantle interpolation
    if (p.state === 'mantle') {
      p.mantleTimer += dt;
      var mt = _enClamp(p.mantleTimer / Math.max(0.05, p.mantleDuration), 0, 1);
      var ease = 1 - Math.pow(1 - mt, 3);
      if (p.ledgeStart && p.ledgeTarget) {
        // Rise up first, then glide forward onto the top edge
        var riseT = _enClamp(mt * 1.45, 0, 1);
        var slideT = _enClamp((mt - 0.25) / 0.75, 0, 1);
        p.x = _enLerp(p.ledgeStart.x, p.ledgeTarget.x, slideT * slideT * (3 - 2 * slideT));
        p.y = _enLerp(p.ledgeStart.y, p.ledgeTarget.y, 1 - Math.pow(1 - riseT, 2));
      }
      p.moveProgress = ease;
      if (mt >= 1) {
        if (p.ledgeTarget) {
          p.x = p.ledgeTarget.x;
          p.y = p.ledgeTarget.y;
        }
        p.grounded = true;
        p.vx = p.facing * 190;
        p.vy = 0;
        p.state = 'run';
        p.ledgeTarget = null;
        p.ledgeStart = null;
        p.squashX = 1.14;
        p.squashY = 0.88;
      }
      return;
    }

    // Consume buffered move as soon as conditions allow
    if (p.bufferedMoveId && p.moveBuffer > 0 && this._canExecuteMove(p.bufferedMoveId)) {
      this._executeMove(p.bufferedMoveId);
    }

    // Advance active parkour move timer & apex accents
    if (p.activeMove) {
      p.moveElapsed += dt;
      p.moveTimer = Math.max(0, p.moveDuration - p.moveElapsed);
      p.moveProgress = _enClamp(p.moveElapsed / Math.max(0.05, p.moveDuration), 0, 1);

      // Dramatic slow-mo Animus apex on Cork (0.16s) and Gainer (0.09s)
      if (!p.apexSlowTriggered && p.vy > -155 && p.vy < 155 && p.moveProgress > 0.20 && p.moveProgress < 0.78) {
        if (p.activeMove === 'cork') {
          p.apexSlowTriggered = true;
          this._slowMoScale = 0.40;
          this._slowMoTimer = 0.16;
        } else if (p.activeMove === 'gainer') {
          p.apexSlowTriggered = true;
          this._slowMoScale = 0.56;
          this._slowMoTimer = 0.09;
        }
      }

      if (p.moveTimer <= 0) {
        p.activeMove = null;
        p.perfectVault = false;
        p.vaultAnchor = null;
        p.moveProgress = 0;
      }
    }

    // Advance Leap of Faith progress
    if (p.state === 'leap_of_faith') {
      p.moveElapsed += dt;
      p.moveProgress = _enClamp(p.moveElapsed / Math.max(0.4, p.moveDuration), 0, 1);
    }

    // Advance roll timer
    if (p.rollTimer > 0) {
      p.rollTimer = Math.max(0, p.rollTimer - dt);
    }

    // Horizontal Input & Momentum Physics (unified digital + analog joystick)
    var moveAxis = this._getMoveAxis();
    var inputDir = this._getInputDir();
    var axisMag = Math.abs(moveAxis);
    var runSpeed = _enCfg('RUN_SPEED');
    var sprintSpeed = _enCfg('SPRINT_SPEED');

    if (p.state === 'leap_of_faith') {
      // Gentle homing & player micro-adjustment toward hay bed during Leap of Faith
      var vpLof = lvl.viewpoint;
      if (vpLof) {
        var hayCx = vpLof.hayX + vpLof.hayW * 0.5;
        var diffX = hayCx - p.x;
        p.vx += _enClamp(diffX * 2.2, -260, 260) * dt;
      }
      if (inputDir !== 0) {
        p.vx += moveAxis * 240 * dt;
      }
    } else if (p.wallKickLock <= 0) {
      if (inputDir !== 0) {
        if (p.grounded || !p.activeMove) {
          p.facing = inputDir;
        }
        if (p.grounded) {
          var fullThrottle = axisMag >= 0.72;
          if (fullThrottle) {
            p.sprintTimer = Math.min(1, p.sprintTimer + dt * 1.85);
          } else {
            p.sprintTimer = Math.max(0, p.sprintTimer - dt * 1.5);
          }
          var maxTarget = fullThrottle
            ? _enLerp(runSpeed, sprintSpeed, _enClamp(p.sprintTimer + st.flow * 0.45, 0, 1))
            : runSpeed * _enClamp(axisMag / 0.72, 0.35, 1);
          var targetVx = inputDir * maxTarget;
          // Preserve extra momentum out of vaults/rolls without instant brake
          if (Math.sign(p.vx) === inputDir && Math.abs(p.vx) > maxTarget) {
            p.vx = _enApproach(p.vx, targetVx, 920 * dt);
          } else {
            var turnBoost = (p.vx !== 0 && Math.sign(p.vx) !== inputDir) ? 1.55 : 1.0;
            p.vx = _enApproach(p.vx, targetVx, _enCfg('ACCEL') * turnBoost * dt);
          }
        } else {
          // Responsive air control that preserves each move's signature trajectory even while holding movement!
          var airCap = Math.max(sprintSpeed, Math.abs(p.vx));
          if (p.activeMove === 'backflip' && p.moveProgress < 0.72) {
            // Preserve Backflip's crisp vertical moon-arc & slight backward drift even while holding forward
            p.vx = _enApproach(p.vx, moveAxis * 170, _enCfg('AIR_ACCEL') * 0.16 * dt);
          } else if (p.activeMove === 'reverse' && p.moveProgress < 0.70) {
            // Preserve Reverse Vault's steep vertical pirouette pop instead of flattening into a long forward jump
            p.vx = _enApproach(p.vx, moveAxis * 255, _enCfg('AIR_ACCEL') * 0.22 * dt);
          } else {
            var airAccel = p.activeMove ? _enCfg('AIR_ACCEL') * 0.48 : _enCfg('AIR_ACCEL');
            if (Math.sign(p.vx) === inputDir && Math.abs(p.vx) > sprintSpeed) {
              p.vx = _enApproach(p.vx, inputDir * airCap, 160 * dt);
            } else {
              p.vx = _enApproach(p.vx, moveAxis * Math.min(airCap, sprintSpeed), airAccel * dt);
            }
          }
        }
      } else {
        p.sprintTimer = Math.max(0, p.sprintTimer - dt * 3.0);
        if (p.grounded) {
          var friction = p.rollTimer > 0 ? 520 : _enCfg('GROUND_FRICTION');
          p.vx = _enApproach(p.vx, 0, friction * dt);
        } else {
          var drag = p.activeMove ? _enCfg('AIR_DRAG') * 0.35 : _enCfg('AIR_DRAG');
          p.vx = _enApproach(p.vx, 0, drag * dt);
        }
      }
    }

    // Jump & Wall-Kick execution via Jump Buffer
    if (p.jumpBuffer > 0 && p.state !== 'leap_of_faith') {
      if (this._canStartLeapOfFaith(true)) {
        this._startLeapOfFaith();
        p.jumpBuffer = 0;
      } else if (p.grounded || p.coyoteTimer > 0) {
        p.vy = _enCfg('JUMP_VEL');
        p.grounded = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        p.rollTimer = 0;
        p.activeMove = null;
        p.perfectVault = false;
        p.vaultAnchor = null;
        p.state = 'jump';
        p.squashX = 0.80;
        p.squashY = 1.24;
        this._emit('jump', { x: p.x, y: p.y, wallKick: false, fromLedge: false, player: p });
      } else if (p.state === 'wallslide' || p.wallCoyoteTimer > 0) {
        var kickSide = p.wallSide !== 0 ? p.wallSide : -p.facing;
        p.vx = -kickSide * (_enCfg('WALL_JUMP_VX') || 410);
        p.vy = _enCfg('WALL_JUMP_VY') || (_enCfg('JUMP_VEL') * 0.96);
        p.facing = -kickSide;
        p.wallSide = 0;
        p.wallCoyoteTimer = 0;
        p.wallKickLock = 0.14;
        p.jumpBuffer = 0;
        p.activeMove = null;
        p.airMovesUsed = 0;
        p.state = 'jump';
        p.squashX = 0.78;
        p.squashY = 1.25;
        st.flow = _enClamp(st.flow + 0.12, 0, 1);
        this._emit('jump', { x: p.x, y: p.y, wallKick: true, fromLedge: false, player: p });
      }
    }

    // Gravity (signature arc sculpting: Gainer/Cork apex hangtime & Thief ultra-low flat speed-skim)
    var gravity = _enCfg('GRAVITY');
    if (p.activeMove === 'gainer' && Math.abs(p.vy) < 170) {
      gravity *= 0.65;
    } else if (p.activeMove === 'cork' && Math.abs(p.vy) < 165) {
      gravity *= 0.70;
    } else if (p.activeMove === 'thief' && p.moveProgress >= 0.12 && p.moveProgress <= 0.58 && p.vy > -120) {
      gravity *= 0.76;
    } else if (p.state === 'leap_of_faith') {
      gravity *= 0.95;
    }

    p.vy += gravity * dt;

    var maxFall = _enCfg('MAX_FALL_SPEED') || 1180;
    if (p.state === 'wallslide') {
      maxFall = _enCfg('WALL_SLIDE_MAX') || 180;
    }
    if (p.vy > maxFall) p.vy = maxFall;

    // Axis-Separated Collision Resolution
    var wasGrounded = p.grounded;
    var prevY = p.y;
    var impactVy = p.vy;

    var touchWallSide = this._moveAndCollideX(p.vx * dt);
    var landed = this._moveAndCollideY(p.vy * dt, prevY);

    // Coyote timer when walking off an edge
    if (wasGrounded && !p.grounded && p.vy >= 0 && !p.activeMove && p.state !== 'leap_of_faith') {
      p.coyoteTimer = _enCfg('COYOTE_TIME');
    }

    // Check stepping off synced Viewpoint beam toward hay bed -> automatic Leap of Faith!
    if (wasGrounded && !p.grounded && lvl.viewpoint && lvl.viewpoint.synced && p.state !== 'leap_of_faith') {
      var vpOff = lvl.viewpoint;
      if (Math.hypot(p.x - vpOff.x, p.y - vpOff.y) <= 145) {
        var dirToHay = (vpOff.hayX + vpOff.hayW * 0.5 - p.x) >= 0 ? 1 : -1;
        if (Math.sign(p.vx) === dirToHay || inputDir === dirToHay) {
          this._startLeapOfFaith();
        }
      }
    }

    // Landing handling
    if (landed && !wasGrounded) {
      var hard = impactVy > 650;
      var shouldRoll = (p.wasFrontflip || (hard && Math.abs(p.vx) > 120)) && p.state !== 'leap_of_faith';
      p.wasFrontflip = false;
      p.airMovesUsed = 0;
      p.wallSide = 0;
      p.wallCoyoteTimer = 0;
      p.wallKickLock = 0;
      p.perfectVault = false;
      p.vaultAnchor = null;

      if (inputDir !== 0) {
        p.facing = inputDir;
      }

      if (p.activeMove && p.moveProgress > 0.25) {
        p.activeMove = null;
        p.moveTimer = 0;
        p.moveProgress = 0;
      }

      if (shouldRoll) {
        p.rollTimer = _enCfg('ROLL_DURATION') || 0.28;
        var rollDir = inputDir !== 0 ? inputDir : p.facing;
        p.vx = rollDir * Math.max(Math.abs(p.vx), 340);
        p.state = 'roll';
        p.squashX = 1.26;
        p.squashY = 0.72;
        this._addShake(2.8);
      } else {
        p.squashX = hard ? 1.28 : 1.18;
        p.squashY = hard ? 0.74 : 0.84;
        if (hard) this._addShake(4.2);
      }

      this._emit('land', {
        x: p.x,
        y: p.y,
        hard: hard,
        roll: shouldRoll,
        impactVy: impactVy,
        player: p
      });

      // Fire buffered move right on touchdown if waiting
      if (p.bufferedMoveId && p.moveBuffer > 0 && this._canExecuteMove(p.bufferedMoveId)) {
        this._executeMove(p.bufferedMoveId);
      }
    }

    // Automatic Ledge Grab detection (airborne, near top corner of a solid)
    if (!p.grounded && p.vy >= -65 && p.ledgeCooldown <= 0 && p.state !== 'leap_of_faith') {
      if (this._tryLedgeGrab(inputDir)) {
        return;
      }
    }

    // Wall-Slide detection
    if (!p.grounded && p.vy > 20 && touchWallSide !== 0 && p.state !== 'leap_of_faith' && !p.activeMove) {
      p.wallSide = touchWallSide;
      p.wallCoyoteTimer = 0.12;
      p.airMovesUsed = 0;
      p.state = 'wallslide';
      p.vy = Math.min(p.vy, _enCfg('WALL_SLIDE_MAX') || 180);
    } else if (p.state === 'wallslide' && (p.grounded || touchWallSide === 0)) {
      p.wallSide = 0;
    }

    // Derive locomotion state & run cycle when not in an active move/special state
    var speedAbs = Math.abs(p.vx);
    p.speedRatio = _enClamp(speedAbs / Math.max(1, sprintSpeed), 0, 1.5);

    if (p.state !== 'leap_of_faith' && p.state !== 'hay_land' && p.state !== 'synchronize') {
      if (p.activeMove) {
        p.state = p.activeMove;
      } else if (p.rollTimer > 0 && p.grounded) {
        p.state = 'roll';
      } else if (p.grounded) {
        if (speedAbs > runSpeed * 0.96) {
          p.state = 'sprint';
        } else if (speedAbs > 24) {
          p.state = 'run';
        } else {
          p.state = 'idle';
        }
      } else if (p.state !== 'wallslide') {
        p.state = p.vy < 0 ? 'jump' : 'fall';
      }
    }

    // Footstep cadence & run animation cycle
    if (p.grounded && (p.state === 'run' || p.state === 'sprint')) {
      var prevStep = Math.floor(p.stepPhase);
      var cadence = (speedAbs / 120) * dt * 2.5;
      p.runCycle += cadence * Math.PI;
      p.stepPhase += cadence;
      if (Math.floor(p.stepPhase) > prevStep) {
        this._emit('step', { x: p.x, y: p.y, speedRatio: p.speedRatio, player: p });
      }
    } else if (p.grounded) {
      p.runCycle += dt * 1.4;
    }

    // World Interactions: Relics, Checkpoints, Hay Bed, Hazards & Abyss
    this._checkRelics();
    this._checkCheckpoints();
    this._checkHayBed();
    if (!this.completed) {
      this._checkHazardsAndAbyss();
    }

    // Keep player inside horizontal world bounds
    var halfW = _enCfg('PLAYER_W') * 0.5;
    if (p.x < halfW) {
      p.x = halfW;
      if (p.vx < 0) p.vx = 0;
    } else if (p.x > lvl.width - halfW) {
      p.x = lvl.width - halfW;
      if (p.vx > 0) p.vx = 0;
    }
  };

  Engine.prototype._getSolidColliders = function () {
    var lvl = this.level;
    var p = this.player;
    var list = [];
    var i;
    if (lvl.solids) {
      for (i = 0; i < lvl.solids.length; i++) list.push(lvl.solids[i]);
    }
    if (lvl.walls) {
      for (i = 0; i < lvl.walls.length; i++) list.push(lvl.walls[i]);
    }
    if (lvl.vaults) {
      for (i = 0; i < lvl.vaults.length; i++) {
        if (lvl.vaults[i] !== p.vaultIgnoreObj) {
          list.push(lvl.vaults[i]);
        }
      }
    }
    return list;
  };

  Engine.prototype._moveAndCollideX = function (dx) {
    var p = this.player;
    var bw = _enCfg('PLAYER_W');
    var bh = _enCfg('PLAYER_H');
    var touchWall = 0;

    p.x += dx;

    var colliders = this._getSolidColliders();
    var left = p.x - bw * 0.5;
    var top = p.y - bh;

    for (var i = 0; i < colliders.length; i++) {
      var c = colliders[i];
      if (!_enBoxesOverlap(left, top + 2, bw, bh - 4, c.x, c.y, c.w, c.h)) continue;

      // Auto step-up over tiny <= 8px stone seams while grounded
      var stepUp = p.y - c.y;
      if (p.grounded && stepUp > 0 && stepUp <= 8) {
        p.y = c.y;
        top = p.y - bh;
        continue;
      }

      if (dx > 0) {
        p.x = c.x - bw * 0.5;
        p.vx = 0;
        touchWall = 1;
      } else if (dx < 0) {
        p.x = c.x + c.w + bw * 0.5;
        p.vx = 0;
        touchWall = -1;
      } else {
        // Overlap push-out fallback if standing inside
        var overlapL = (p.x + bw * 0.5) - c.x;
        var overlapR = (c.x + c.w) - (p.x - bw * 0.5);
        if (overlapL < overlapR) {
          p.x = c.x - bw * 0.5;
          touchWall = 1;
        } else {
          p.x = c.x + c.w + bw * 0.5;
          touchWall = -1;
        }
      }
      left = p.x - bw * 0.5;
    }

    // Also probe 2px laterally when airborne for smooth wall-slide sustain
    if (!p.grounded && touchWall === 0) {
      var probeDir = this._getInputDir();
      for (var j = 0; j < colliders.length; j++) {
        var cw = colliders[j];
        if (top + 8 < cw.y + cw.h && p.y - 8 > cw.y) {
          if (Math.abs((p.x + bw * 0.5) - cw.x) <= 3 && (probeDir > 0 || p.wallSide === 1)) {
            touchWall = 1;
            break;
          }
          if (Math.abs((p.x - bw * 0.5) - (cw.x + cw.w)) <= 3 && (probeDir < 0 || p.wallSide === -1)) {
            touchWall = -1;
            break;
          }
        }
      }
    }

    return touchWall;
  };

  Engine.prototype._moveAndCollideY = function (dy, prevY) {
    var p = this.player;
    var lvl = this.level;
    var bw = _enCfg('PLAYER_W');
    var bh = _enCfg('PLAYER_H');
    var landed = false;

    p.y += dy;
    p.grounded = false;

    var left = p.x - bw * 0.5;
    var top = p.y - bh;
    var colliders = this._getSolidColliders();

    for (var i = 0; i < colliders.length; i++) {
      var c = colliders[i];
      if (!_enBoxesOverlap(left + 1, top, bw - 2, bh, c.x, c.y, c.w, c.h)) continue;

      if (dy >= 0) {
        // Landing on top of solid or vault
        if (prevY <= c.y + 18 || p.y - c.y <= bh * 0.55) {
          p.y = c.y;
          p.vy = 0;
          p.grounded = true;
          landed = true;
          top = p.y - bh;
        }
      } else {
        // Head bonk against ceiling
        p.y = c.y + c.h + bh;
        p.vy = 0;
        top = p.y - bh;
      }
    }

    // One-way landing on beams
    if (dy >= 0 && lvl.beams && p.state !== 'leap_of_faith') {
      for (var b = 0; b < lvl.beams.length; b++) {
        var bm = lvl.beams[b];
        if (left + bw - 2 > bm.x && left + 2 < bm.x + bm.w) {
          if (prevY <= bm.y + 12 && p.y >= bm.y) {
            p.y = bm.y;
            p.vy = 0;
            p.grounded = true;
            landed = true;
          }
        }
      }
    }

    // One-way perch support for Viewpoint Eagle Beam (disabled during Leap of Faith dive)
    var vp = lvl.viewpoint;
    if (dy >= 0 && vp && p.state !== 'leap_of_faith') {
      var dir = vp.beamDir || 1;
      var bx1 = dir > 0 ? vp.x - 42 : vp.x - 68;
      var bx2 = dir > 0 ? vp.x + 68 : vp.x + 42;
      if (p.x + bw * 0.4 > bx1 && p.x - bw * 0.4 < bx2) {
        if (prevY <= vp.y + 12 && p.y >= vp.y) {
          p.y = vp.y;
          p.vy = 0;
          p.grounded = true;
          landed = true;
        }
      }
    }

    return landed;
  };

  Engine.prototype._tryLedgeGrab = function (inputDir) {
    var p = this.player;
    var lvl = this.level;
    if (!lvl.solids) return false;

    var bw = _enCfg('PLAYER_W');
    var bh = _enCfg('PLAYER_H');
    var grabRange = _enCfg('LEDGE_GRAB_RANGE') || 28;
    var headY = p.y - bh;
    var dir = inputDir !== 0 ? inputDir : p.facing;
    if (dir === 0) return false;

    for (var i = 0; i < lvl.solids.length; i++) {
      var s = lvl.solids[i];
      if (s.w < 28 || s.h < 24) continue;

      // Head/shoulders within vertical grab band of solid top edge
      if (headY < s.y - grabRange * 0.6 || headY > s.y + grabRange) continue;

      var cornerX = dir > 0 ? s.x : s.x + s.w;
      var frontEdgeX = dir > 0 ? p.x + bw * 0.5 : p.x - bw * 0.5;
      var horizGap = Math.abs(frontEdgeX - cornerX);
      if (horizGap > 16) continue;

      // Verify standing space above the ledge is clear
      var targetX = dir > 0 ? s.x + Math.min(24, s.w * 0.45) : s.x + s.w - Math.min(24, s.w * 0.45);
      var targetY = s.y;
      var blocked = false;
      for (var k = 0; k < lvl.solids.length; k++) {
        var other = lvl.solids[k];
        if (other === s) continue;
        if (_enBoxesOverlap(targetX - bw * 0.45, targetY - bh + 4, bw * 0.9, bh - 8, other.x, other.y, other.w, other.h)) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;

      // Snap cleanly into ledge hang
      p.facing = dir;
      p.x = dir > 0 ? s.x - bw * 0.5 - 2 : s.x + s.w + bw * 0.5 + 2;
      p.y = s.y + bh - 8;
      p.vx = 0;
      p.vy = 0;
      p.grounded = false;
      p.activeMove = null;
      p.perfectVault = false;
      p.vaultAnchor = null;
      p.airMovesUsed = 0;
      p.state = 'ledge_hang';
      p.ledgeTimer = 0;
      p.ledgeTarget = { x: targetX, y: targetY };

      // Immediate smooth mantle if player is already holding toward the ledge or pressed jump
      if (p.jumpBuffer > 0) {
        p.jumpBuffer = 0;
        this._startMantle();
      }
      return true;
    }

    return false;
  };

  Engine.prototype._checkRelics = function () {
    var p = this.player;
    var relics = this.level.relics;
    if (!relics) return;

    var px = p.x;
    var py = p.y - _enCfg('PLAYER_H') * 0.5;

    for (var i = 0; i < relics.length; i++) {
      var r = relics[i];
      if (r.collected) continue;
      if (Math.hypot(px - r.x, py - r.y) <= 40) {
        r.collected = true;
        this.stats.relicsCollected += 1;
        this.stats.relics = this.stats.relicsCollected;
        var base = _enCfg('RELIC_SCORE') || 250;
        var gained = Math.round(base * this.stats.multiplier);
        this.stats.score += gained;
        this.stats.comboTimer = _enCfg('COMBO_WINDOW');
        this.stats.flow = _enClamp(this.stats.flow + 0.20, 0, 1);

        this._emit('relic', {
          relic: r,
          collected: this.stats.relicsCollected,
          count: this.stats.relicsCollected,
          total: this.stats.relicsTotal,
          score: gained,
          x: r.x,
          y: r.y
        });
      }
    }
  };

  Engine.prototype._checkCheckpoints = function () {
    var p = this.player;
    var cps = this.level.checkpoints;
    if (!cps) return;

    for (var i = 0; i < cps.length; i++) {
      var cp = cps[i];
      if (cp.reached) continue;
      if (Math.abs(p.x - cp.x) <= 58 && Math.abs(p.y - cp.y) <= 96) {
        cp.reached = true;
        this._respawnPoint = { x: cp.x, y: cp.y };
        p.health = Math.min(p.maxHealth, p.health + 1);
        this._setCallout('MEMORY CHECKPOINT', 'Animus Synchronization Anchored', '#4be3ff');
        this._emit('checkpoint', {
          checkpoint: cp,
          index: i,
          x: cp.x,
          y: cp.y
        });
      }
    }
  };

  Engine.prototype._checkHayBed = function () {
    var p = this.player;
    var vp = this.level.viewpoint;
    if (!vp || this.completed) return;

    var inX = p.x >= vp.hayX - 24 && p.x <= vp.hayX + vp.hayW + 24;
    var inY = p.y >= vp.hayY - 14 && p.y <= vp.hayY + vp.hayH + 44;

    if (inX && inY && p.vy >= -20) {
      // Complete immediately on Leap of Faith landing, or after syncing Viewpoint
      if (p.state === 'leap_of_faith' || vp.synced) {
        this._completeInHay();
      }
    }
  };

  Engine.prototype._checkHazardsAndAbyss = function () {
    var p = this.player;
    var lvl = this.level;

    // Abyss fall check
    if (p.y > lvl.height + 160) {
      this._respawnPlayer('abyss');
      return;
    }

    if (p.invulnTimer > 0 || p.state === 'leap_of_faith' || !lvl.hazards) return;

    var hb = _enComputeHitbox(p);
    var pad = 5;

    for (var i = 0; i < lvl.hazards.length; i++) {
      var h = lvl.hazards[i];
      var hx = h.x + pad;
      var hy = h.y + pad;
      var hw = Math.max(4, h.w - pad * 2);
      var hh = Math.max(4, h.h - pad * 2);

      if (_enBoxesOverlap(hb.x, hb.hazardY, hb.w, hb.hazardH, hx, hy, hw, hh)) {
        p.health = Math.max(0, p.health - 1);
        if (p.health <= 0) {
          this._respawnPlayer('hazard');
        } else {
          p.invulnTimer = _enCfg('INVULN_DURATION') || 1.15;
          p.desyncTimer = 0.28;
          p.vy = -440;
          p.vx = -(p.facing || 1) * 230;
          p.grounded = false;
          p.activeMove = null;
          p.perfectVault = false;
          p.vaultAnchor = null;
          p.state = 'jump';
          this.stats.combo = 0;
          this.stats.multiplier = 1;
          this._addShake(9);
          this._emit('desync', {
            x: p.x,
            y: p.y,
            reason: 'hazard',
            health: p.health,
            respawned: false
          });
        }
        return;
      }
    }
  };

  /* --------------------------------------------------------------------------
   * Cinematic Camera (spring look-ahead, dynamic zoom, sync sweep, shake)
   * -------------------------------------------------------------------------- */
  Engine.prototype._updateCamera = function (dt) {
    var p = this.player;
    var cam = this.camera;
    var vp = this.level && this.level.viewpoint;

    var lookX = _enClamp(p.facing * 115 + p.vx * 0.22, -220, 220);
    var lookY = -66 + _enClamp(p.vy * 0.11, -72, 95);
    var desiredZoom = 1.02 - this.stats.flow * 0.10 - _enClamp(Math.abs(p.vx) / 2600, 0, 0.06);
    desiredZoom = _enClamp(desiredZoom, 0.88, 1.05);

    if (p.state === 'synchronize' && vp) {
      // Iconic sweeping Assassin's Creed Viewpoint Synchronization camera pull-out
      desiredZoom = 0.68;
      var sweep = Math.sin(this._syncCamSweep * 1.35) * 95;
      lookX = (vp.beamDir || 1) * 145 + sweep;
      lookY = -75 + Math.cos(this._syncCamSweep * 1.1) * 24;
    } else if (p.state === 'leap_of_faith' && vp) {
      desiredZoom = 0.80;
      lookX = (vp.hayX + vp.hayW * 0.5 - p.x) * 0.45;
      lookY = 115;
    } else if (p.state === 'hay_land') {
      desiredZoom = 0.94;
      lookX = 0;
      lookY = -60;
    }

    cam.targetZoom = desiredZoom;
    cam.zoom = _enExpLerp(cam.zoom, cam.targetZoom, p.state === 'synchronize' ? 2.4 : 3.8, dt);

    var targetX = p.x + lookX;
    var targetY = p.y + lookY;
    cam.x = _enExpLerp(cam.x, targetX, 6.4, dt);
    cam.y = _enExpLerp(cam.y, targetY, 5.4, dt);

    this._clampCamera();
    this._updateCameraShake(dt);
  };

  Engine.prototype._clampCamera = function () {
    var cam = this.camera;
    var lvl = this.level;
    if (!lvl) return;

    var z = Math.max(0.4, cam.zoom || 1);
    var halfW = (cam.viewW * 0.5) / z;
    var halfH = (cam.viewH * 0.5) / z;

    if (lvl.width <= halfW * 2) {
      cam.x = lvl.width * 0.5;
    } else {
      cam.x = _enClamp(cam.x, halfW, lvl.width - halfW);
    }

    if (lvl.height <= halfH * 2) {
      cam.y = lvl.height * 0.5;
    } else {
      cam.y = _enClamp(cam.y, halfH - 80, lvl.height - halfH + 40);
    }
  };

  Engine.prototype._updateCameraShake = function (dt) {
    var cam = this.camera;
    if (cam.shakeMag > 0.05) {
      this._shakePhase += dt * 62;
      cam.shakeX = Math.sin(this._shakePhase * 1.7) * cam.shakeMag;
      cam.shakeY = Math.cos(this._shakePhase * 2.3) * cam.shakeMag * 0.85;
      cam.shakeMag *= Math.exp(-14 * dt);
    } else {
      cam.shakeMag = 0;
      cam.shakeX = 0;
      cam.shakeY = 0;
    }
  };

  Engine.prototype.getState = function () {
    return {
      level: this.level,
      levelIndex: this.levelIndex,
      player: this.player,
      camera: this.camera,
      time: this.time,
      screenMode: this.screenMode,
      eagleVision: this.player ? this.player.eagleVision : 0,
      stats: this.stats,
      lastCallout: this.lastCallout
    };
  };

  BC.Engine = Engine;
})();

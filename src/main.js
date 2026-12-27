(function (global) {
  'use strict';

  var BC = (global.BC = global.BC || {});

  var _mnCanvas = null;
  var _mnCtx = null;
  var _mnHudRoot = null;
  var _mnViewW = 1280;
  var _mnViewH = 720;
  var _mnDpr = 1;

  var _mnWorld = null;
  var _mnBaboon = null;
  var _mnVfx = null;
  var _mnAudio = null;
  var _mnEngine = null;
  var _mnHud = null;

  var _mnScreenMode = 'title'; // 'title' | 'playing' | 'pause' | 'complete'
  var _mnSelectedLevel = 0;
  var _mnRafId = 0;
  var _mnLastTs = 0;
  var _mnAnimTime = 0;
  var _mnTrailAccum = 0;
  var _mnCompleteTimer = 0;
  var _mnPendingComplete = false;
  var _mnKeysDown = Object.create(null);

  // Move key mappings: exact contract
  var _mnMoveKeyMap = {
    Digit1: 'backflip',
    Numpad1: 'backflip',
    KeyQ: 'backflip',
    Digit2: 'frontflip',
    Numpad2: 'frontflip',
    KeyZ: 'frontflip',
    Digit3: 'sideflip',
    Numpad3: 'sideflip',
    KeyX: 'sideflip',
    Digit4: 'kong',
    Numpad4: 'kong',
    KeyK: 'kong',
    Digit5: 'reverse',
    Numpad5: 'reverse',
    KeyR: 'reverse',
    Digit6: 'gainer',
    Numpad6: 'gainer',
    KeyG: 'gainer',
    Digit7: 'cork',
    Numpad7: 'cork',
    KeyC: 'cork',
    Digit8: 'thief',
    Numpad8: 'thief',
    KeyT: 'thief'
  };

  var _mnScrollBlockCodes = {
    ArrowLeft: true,
    ArrowRight: true,
    ArrowUp: true,
    ArrowDown: true,
    Space: true,
    Backspace: true
  };

  function _mnResize() {
    if (!_mnCanvas) return;
    _mnViewW = Math.max(320, global.innerWidth || 1280);
    _mnViewH = Math.max(240, global.innerHeight || 720);
    _mnDpr = Math.min(global.devicePixelRatio || 1, 2);

    var targetW = Math.round(_mnViewW * _mnDpr);
    var targetH = Math.round(_mnViewH * _mnDpr);
    if (_mnCanvas.width !== targetW || _mnCanvas.height !== targetH) {
      _mnCanvas.width = targetW;
      _mnCanvas.height = targetH;
    }
    _mnCanvas.style.width = _mnViewW + 'px';
    _mnCanvas.style.height = _mnViewH + 'px';

    if (_mnEngine && typeof _mnEngine.setViewport === 'function') {
      _mnEngine.setViewport(_mnViewW, _mnViewH);
    }
  }

  function _mnUnlockAudio() {
    if (_mnAudio && typeof _mnAudio.unlock === 'function') {
      try {
        _mnAudio.unlock();
      } catch (_e) {
        // Ignore audio unlock errors in headless environments
      }
    }
  }

  function _mnClearInputs() {
    for (var k in _mnKeysDown) {
      if (Object.prototype.hasOwnProperty.call(_mnKeysDown, k)) {
        delete _mnKeysDown[k];
      }
    }
    if (_mnEngine && typeof _mnEngine.setInput === 'function') {
      _mnEngine.setInput('left', false);
      _mnEngine.setInput('right', false);
      _mnEngine.setInput('jump', false);
      _mnEngine.setInput('vault', false);
    }
    if (_mnEngine && typeof _mnEngine.setJoystick === 'function') {
      _mnEngine.setJoystick(0, 0);
    }
    if (_mnHud && typeof _mnHud.resetTouchControls === 'function') {
      _mnHud.resetTouchControls();
    }
  }

  function _mnGetCurrentState() {
    var st = _mnEngine && typeof _mnEngine.getState === 'function' ? _mnEngine.getState() : {};
    var cam = st.camera || { x: 0, y: 0, zoom: 1, shakeX: 0, shakeY: 0 };
    cam.viewW = _mnViewW;
    cam.viewH = _mnViewH;
    st.camera = cam;
    st.screenMode = _mnScreenMode;
    st.selectedLevel = _mnSelectedLevel;
    st.muted = _mnAudio && typeof _mnAudio.isMuted === 'function' ? _mnAudio.isMuted() : false;
    return st;
  }

  function _mnSetScreen(mode, data) {
    var valid = mode === 'title' || mode === 'playing' || mode === 'pause' || mode === 'complete';
    if (!valid) return;
    _mnScreenMode = mode;
    if (mode !== 'playing') {
      _mnClearInputs();
    }
    if (_mnEngine) {
      if (typeof _mnEngine.setScreenMode === 'function') {
        _mnEngine.setScreenMode(mode);
      } else {
        _mnEngine.screenMode = mode;
      }
    }
    if (_mnHud && typeof _mnHud.showScreen === 'function') {
      var payload = data || _mnGetCurrentState();
      _mnHud.showScreen(mode, payload);
    }
  }

  function _mnLoadLevel(idx, keepTitle) {
    var levels = BC.LEVELS || [];
    var safeIdx = levels.length > 0 ? Math.max(0, Math.min(levels.length - 1, idx | 0)) : 0;
    _mnSelectedLevel = safeIdx;
    _mnPendingComplete = false;
    _mnCompleteTimer = 0;

    if (_mnEngine && typeof _mnEngine.loadLevel === 'function') {
      _mnEngine.loadLevel(safeIdx);
    }
    var st = _mnGetCurrentState();
    var p = st.player;
    if (_mnBaboon && typeof _mnBaboon.reset === 'function' && p) {
      _mnBaboon.reset(p.x, p.y);
    }
    if (_mnVfx && typeof _mnVfx.reset === 'function') {
      _mnVfx.reset();
    }
    if (!keepTitle) {
      _mnUnlockAudio();
      if (_mnAudio && typeof _mnAudio.startAmbience === 'function' && st.level) {
        _mnAudio.startAmbience(st.level.theme || 'dawn');
      }
    }
    return st;
  }

  function _mnT(key, vars, fallback) {
    if (BC.I18N && typeof BC.I18N.t === 'function') {
      return BC.I18N.t(key, vars);
    }
    return fallback != null ? fallback : key;
  }

  function _mnLevelText(idx, levelObj) {
    if (BC.I18N && typeof BC.I18N.getLevelText === 'function') {
      return BC.I18N.getLevelText(idx);
    }
    return {
      name: (levelObj && levelObj.name) || 'SEQUENCE ' + (idx + 1),
      subtitle: (levelObj && levelObj.subtitle) || 'Master all 8 parkour moves & reach the Eagle Viewpoint'
    };
  }

  function _mnMoveText(moveId, moveDef) {
    if (BC.I18N && typeof BC.I18N.getMoveText === 'function') {
      return BC.I18N.getMoveText(moveId);
    }
    return {
      name: (moveDef && moveDef.name) || String(moveId || 'MOVE'),
      creedTitle: (moveDef && moveDef.creedTitle) || ''
    };
  }

  function _mnStartGame(levelIdx) {
    var targetIdx = typeof levelIdx === 'number' ? levelIdx : _mnSelectedLevel;
    var st = _mnLoadLevel(targetIdx, false);
    _mnSetScreen('playing', st);
    if (_mnHud && typeof _mnHud.showCallout === 'function' && st.level) {
      var lvText = _mnLevelText(targetIdx, st.level);
      _mnHud.showCallout(
        lvText.name || _mnT('callout.levelDefaultTitle', { num: targetIdx + 1 }, 'SEQUENCE ' + (targetIdx + 1)),
        lvText.subtitle || _mnT('callout.levelDefaultSub', null, 'Master all 8 parkour moves & reach the Eagle Viewpoint'),
        'gold'
      );
    }
  }

  function _mnHandleEvent(type, payload) {
    var p = payload || {};
    var st = _mnGetCurrentState();
    var player = p.player || st.player || { x: 0, y: 0, facing: 1 };
    var ex = typeof p.x === 'number' ? p.x : player.x;
    var ey = typeof p.y === 'number' ? p.y : player.y;

    switch (type) {
      case 'move': {
        var moveId = p.moveId || p.id || player.state;
        var moveDef = (BC.MOVES && BC.MOVES[moveId]) || p.move || null;
        var moveTxt = _mnMoveText(moveId, moveDef);
        var isPerfect = !!(p.perfect || p.perfectVault || player.perfectVault);

        if (_mnVfx && typeof _mnVfx.emitMoveBurst === 'function') {
          _mnVfx.emitMoveBurst(player, moveId, isPerfect);
        }
        if (_mnVfx && typeof _mnVfx.emitTrail === 'function') {
          _mnVfx.emitTrail(player, moveId);
        }
        if (_mnAudio && typeof _mnAudio.playMove === 'function') {
          _mnAudio.playMove(moveId, isPerfect);
        }
        if (_mnHud && typeof _mnHud.showCallout === 'function') {
          var moveName = (moveTxt && moveTxt.name) ? moveTxt.name.toUpperCase() : String(moveId || 'MOVE').toUpperCase();
          var title = isPerfect
            ? _mnT('callout.perfectVault', { move: moveName }, moveName + ' · PERFECT VAULT')
            : moveName;
          var pts = typeof p.score === 'number' ? '+' + Math.round(p.score) : (moveDef && moveDef.score ? '+' + moveDef.score : '');
          var creed = (moveTxt && moveTxt.creedTitle) ? moveTxt.creedTitle : '';
          var subtitle = [pts, creed].filter(Boolean).join(' · ');
          var accent = isPerfect ? 'gold' : (moveId === 'cork' ? 'cyan' : (moveId === 'gainer' || moveId === 'reverse' ? 'crimson' : 'gold'));
          _mnHud.showCallout(title, subtitle, accent);
        }
        break;
      }

      case 'jump': {
        if (_mnAudio && typeof _mnAudio.playJump === 'function') {
          _mnAudio.playJump();
        }
        if (_mnVfx && typeof _mnVfx.emitDust === 'function') {
          _mnVfx.emitDust(ex, ey, 6, -(player.facing || 1));
        }
        break;
      }

      case 'land': {
        var hard = !!p.hard;
        if (_mnAudio && typeof _mnAudio.playLand === 'function') {
          _mnAudio.playLand(hard);
        }
        if (_mnVfx && typeof _mnVfx.emitDust === 'function') {
          _mnVfx.emitDust(ex, ey, hard ? 12 : 5, 0);
        }
        if (hard && _mnVfx && typeof _mnVfx.emitLeaves === 'function') {
          _mnVfx.emitLeaves(ex, ey - 8, 5);
        }
        break;
      }

      case 'step': {
        if (_mnAudio && typeof _mnAudio.playStep === 'function') {
          _mnAudio.playStep();
        }
        if (_mnVfx && typeof _mnVfx.emitDust === 'function' && Math.random() < 0.45) {
          _mnVfx.emitDust(ex, ey, 2, -(player.facing || 1));
        }
        break;
      }

      case 'relic': {
        if (_mnAudio && typeof _mnAudio.playRelic === 'function') {
          _mnAudio.playRelic();
        }
        if (_mnVfx && typeof _mnVfx.emitRelicPickup === 'function') {
          _mnVfx.emitRelicPickup(ex, ey);
        }
        if (_mnHud && typeof _mnHud.showCallout === 'function') {
          var collected = p.collected != null ? p.collected : (st.stats ? st.stats.relicsCollected : null);
          var total = p.total != null ? p.total : (st.stats ? st.stats.relicsTotal : null);
          var sub = (collected != null && total != null)
            ? _mnT('callout.relicSubCount', { collected: collected, total: total }, 'Relic ' + collected + ' / ' + total + ' · +250 SYNC')
            : _mnT('callout.relicSubFallback', null, 'Golden Eagle Feather · +250 SYNC');
          _mnHud.showCallout(_mnT('callout.relicTitle', null, 'ANIMUS FEATHER COLLECTED'), sub, 'gold');
        }
        break;
      }

      case 'checkpoint': {
        if (_mnAudio && typeof _mnAudio.playRelic === 'function') {
          _mnAudio.playRelic();
        }
        if (_mnVfx && typeof _mnVfx.emitSyncWave === 'function') {
          _mnVfx.emitSyncWave(ex, ey - 28);
        }
        if (_mnHud && typeof _mnHud.showCallout === 'function') {
          _mnHud.showCallout(
            _mnT('callout.checkpointTitle', null, 'MEMORY CHECKPOINT'),
            _mnT('callout.checkpointSub', null, 'Animus synchronization anchored'),
            'cyan'
          );
        }
        break;
      }

      case 'eagle_vision': {
        var active = !!(p.active != null ? p.active : p.enabled);
        if (_mnAudio && typeof _mnAudio.playEagleVision === 'function') {
          _mnAudio.playEagleVision(active);
        }
        if (_mnHud && typeof _mnHud.showCallout === 'function') {
          _mnHud.showCallout(
            active
              ? _mnT('callout.eagleOnTitle', null, 'EAGLE VISION ACTIVE')
              : _mnT('callout.eagleOffTitle', null, 'EAGLE VISION DISENGAGED'),
            active
              ? _mnT('callout.eagleOnSub', null, 'Vaults in gold · Ledges in cyan · Threats in crimson')
              : _mnT('callout.eagleOffSub', null, 'Returning to canopy spectrum'),
            'cyan'
          );
        }
        break;
      }

      case 'synchronize': {
        if (_mnAudio && typeof _mnAudio.playSynchronize === 'function') {
          _mnAudio.playSynchronize();
        }
        if (_mnVfx && typeof _mnVfx.emitSyncWave === 'function') {
          _mnVfx.emitSyncWave(ex, ey - 32);
        }
        if (_mnHud && typeof _mnHud.showCallout === 'function') {
          _mnHud.showCallout(
            _mnT('callout.syncTitle', null, 'VIEWPOINT SYNCHRONIZED'),
            _mnT('callout.syncSub', null, 'Leap off the Eagle Perch into the hay bed below!'),
            'gold'
          );
        }
        break;
      }

      case 'doves': {
        if (_mnVfx && typeof _mnVfx.emitDoves === 'function') {
          _mnVfx.emitDoves(ex, ey, p.count || 8);
        }
        break;
      }

      case 'leap_of_faith': {
        if (_mnAudio && typeof _mnAudio.playLeapOfFaith === 'function') {
          _mnAudio.playLeapOfFaith();
        }
        if (_mnHud && typeof _mnHud.showCallout === 'function') {
          _mnHud.showCallout(
            _mnT('callout.leapTitle', null, 'LEAP OF FAITH'),
            _mnT('callout.leapSub', null, 'Nothing is true · Everything is permitted'),
            'gold'
          );
        }
        break;
      }

      case 'hay_land': {
        if (_mnAudio && typeof _mnAudio.playHayLand === 'function') {
          _mnAudio.playHayLand();
        }
        if (_mnVfx && typeof _mnVfx.emitLeaves === 'function') {
          _mnVfx.emitLeaves(ex, ey - 10, 30);
        }
        if (_mnVfx && typeof _mnVfx.emitDust === 'function') {
          _mnVfx.emitDust(ex, ey, 14, 0);
        }
        break;
      }

      case 'desync': {
        if (_mnAudio && typeof _mnAudio.playDesync === 'function') {
          _mnAudio.playDesync();
        }
        if (_mnVfx && typeof _mnVfx.emitDust === 'function') {
          _mnVfx.emitDust(ex, ey - 20, 14, 0);
        }
        if (_mnHud && typeof _mnHud.showCallout === 'function') {
          _mnHud.showCallout(
            _mnT('callout.desyncTitle', null, 'DESYNCHRONIZED'),
            _mnT('callout.desyncSub', null, 'Restoring last memory anchor...'),
            'crimson'
          );
        }
        break;
      }

      case 'level_complete': {
        if (_mnVfx && typeof _mnVfx.emitSyncWave === 'function') {
          _mnVfx.emitSyncWave(ex, ey - 24);
        }
        if (_mnHud && typeof _mnHud.showCallout === 'function') {
          var doneLvIdx = typeof st.levelIndex === 'number' ? st.levelIndex : _mnSelectedLevel;
          var doneLvText = _mnLevelText(doneLvIdx, st.level);
          _mnHud.showCallout(
            _mnT('callout.completeTitle', null, 'SEQUENCE SYNCHRONIZED'),
            (doneLvText && doneLvText.name) || _mnT('callout.completeSubFallback', null, 'Memory Complete'),
            'gold'
          );
        }
        _mnPendingComplete = true;
        _mnCompleteTimer = 0.9;
        break;
      }

      default:
        break;
    }
  }

  function _mnOnKeyDown(e) {
    var tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    var code = e.code || '';
    if (_mnScrollBlockCodes[code]) {
      e.preventDefault();
    }

    _mnUnlockAudio();

    var isRepeat = !!e.repeat;
    _mnKeysDown[code] = true;

    // Global mute toggle
    if (code === 'KeyM' && !isRepeat) {
      if (_mnAudio && typeof _mnAudio.toggleMute === 'function') {
        _mnAudio.toggleMute();
      }
      return;
    }

    // Enter starts from Title screen
    if (_mnScreenMode === 'title') {
      if ((code === 'Enter' || code === 'Space') && !isRepeat) {
        _mnStartGame(_mnSelectedLevel);
      }
      return;
    }

    // Pause / Codex toggle
    if ((code === 'KeyP' || code === 'Escape') && !isRepeat) {
      if (_mnScreenMode === 'playing') {
        _mnSetScreen('pause');
      } else if (_mnScreenMode === 'pause') {
        _mnSetScreen('playing');
      }
      return;
    }

    // Quick restart
    if (code === 'Backspace' && !isRepeat) {
      if (_mnScreenMode === 'playing' || _mnScreenMode === 'pause' || _mnScreenMode === 'complete') {
        _mnStartGame(_mnSelectedLevel);
      }
      return;
    }

    if (_mnScreenMode !== 'playing' || !_mnEngine) return;

    // Movement & jump
    if (code === 'KeyA' || code === 'ArrowLeft') {
      _mnEngine.setInput('left', true);
      return;
    }
    if (code === 'KeyD' || code === 'ArrowRight') {
      _mnEngine.setInput('right', true);
      return;
    }
    if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
      _mnEngine.setInput('jump', true);
      return;
    }

    // Smart Vault
    if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyV') {
      _mnEngine.setInput('vault', true);
      if (!isRepeat && typeof _mnEngine.triggerSmartVault === 'function') {
        _mnEngine.triggerSmartVault();
      }
      return;
    }

    // Eagle Vision
    if (code === 'KeyE' && !isRepeat) {
      if (typeof _mnEngine.toggleEagleVision === 'function') {
        _mnEngine.toggleEagleVision();
      }
      return;
    }

    // Synchronize at Viewpoint
    if (code === 'KeyF' && !isRepeat) {
      if (typeof _mnEngine.triggerSynchronize === 'function') {
        _mnEngine.triggerSynchronize();
      }
      return;
    }

    // 8 Parkour Moves
    var moveId = _mnMoveKeyMap[code];
    if (moveId && !isRepeat) {
      if (typeof _mnEngine.triggerMove === 'function') {
        _mnEngine.triggerMove(moveId);
      }
    }
  }

  function _mnOnKeyUp(e) {
    var code = e.code || '';
    delete _mnKeysDown[code];
    if (!_mnEngine) return;

    if (code === 'KeyA' || code === 'ArrowLeft') {
      if (!_mnKeysDown.KeyA && !_mnKeysDown.ArrowLeft) {
        _mnEngine.setInput('left', false);
      }
    } else if (code === 'KeyD' || code === 'ArrowRight') {
      if (!_mnKeysDown.KeyD && !_mnKeysDown.ArrowRight) {
        _mnEngine.setInput('right', false);
      }
    } else if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
      if (!_mnKeysDown.Space && !_mnKeysDown.KeyW && !_mnKeysDown.ArrowUp) {
        _mnEngine.setInput('jump', false);
      }
    } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyV') {
      if (!_mnKeysDown.ShiftLeft && !_mnKeysDown.ShiftRight && !_mnKeysDown.KeyV) {
        _mnEngine.setInput('vault', false);
      }
    }
  }

  function _mnBuildRenderCamera(state) {
    var baseCam = state.camera || { x: 400, y: 760, zoom: 1, shakeX: 0, shakeY: 0 };
    return {
      x: baseCam.x || 0,
      y: baseCam.y || 0,
      zoom: baseCam.zoom || 1,
      shakeX: baseCam.shakeX || 0,
      shakeY: baseCam.shakeY || 0,
      viewW: _mnViewW,
      viewH: _mnViewH
    };
  }

  function _mnRenderFrame(state, dt) {
    if (!_mnCtx || !state) return;

    var ctx = _mnCtx;
    var level = state.level;
    var player = state.player;
    var cam = _mnBuildRenderCamera(state);
    var ev = typeof state.eagleVision === 'number'
      ? state.eagleVision
      : (player && typeof player.eagleVision === 'number' ? player.eagleVision : 0);
    var time = _mnScreenMode === 'playing' ? (typeof state.time === 'number' ? state.time : _mnAnimTime) : _mnAnimTime;

    ctx.save();
    ctx.setTransform(_mnDpr, 0, 0, _mnDpr, 0, 0);
    ctx.clearRect(0, 0, _mnViewW, _mnViewH);

    // 1. Background in screen space (0..viewW, 0..viewH)
    if (_mnWorld && typeof _mnWorld.drawBackground === 'function' && level) {
      _mnWorld.drawBackground(ctx, level, cam, time, ev);
    }

    // 2. Camera world transform
    ctx.save();
    ctx.translate(_mnViewW * 0.5 + cam.shakeX, _mnViewH * 0.5 + cam.shakeY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    // 3. World, VFX behind, Baboon, VFX front
    if (_mnWorld && typeof _mnWorld.drawWorld === 'function' && level) {
      _mnWorld.drawWorld(ctx, level, cam, time, ev, player);
    }
    if (_mnVfx && typeof _mnVfx.drawBehind === 'function') {
      _mnVfx.drawBehind(ctx, time, ev);
    }
    if (_mnBaboon && typeof _mnBaboon.draw === 'function' && player) {
      _mnBaboon.draw(ctx, player, time, ev);
    }
    if (_mnVfx && typeof _mnVfx.drawFront === 'function') {
      _mnVfx.drawFront(ctx, time, ev);
    }

    // 4. Restore to screen space
    ctx.restore();

    // 5. Foreground silhouettes, Eagle Vision overlay & vignette in screen space
    if (_mnWorld && typeof _mnWorld.drawForeground === 'function' && level) {
      _mnWorld.drawForeground(ctx, level, cam, time, ev);
    }

    ctx.restore();
  }

  function _mnTick(ts) {
    _mnRafId = global.requestAnimationFrame(_mnTick);

    if (!_mnLastTs) _mnLastTs = ts;
    var rawDt = (ts - _mnLastTs) / 1000;
    _mnLastTs = ts;
    var dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    _mnAnimTime += dt;

    var wind = Math.sin(_mnAnimTime * 1.1) * 18 + Math.cos(_mnAnimTime * 2.3) * 8;

    if (_mnEngine && typeof _mnEngine.update === 'function') {
      if (_mnScreenMode === 'playing' || _mnScreenMode === 'title' || _mnScreenMode === 'complete') {
        _mnEngine.update(dt);
      }
    }

    if (_mnScreenMode === 'playing' && _mnPendingComplete) {
      _mnCompleteTimer -= dt;
      if (_mnCompleteTimer <= 0) {
        _mnPendingComplete = false;
        _mnSetScreen('complete', _mnGetCurrentState());
      }
    }

    var state = _mnGetCurrentState();
    var player = state.player;
    var cam = _mnBuildRenderCamera(state);

    // Emit continuous motion-trail ribbons during any of the 8 parkour moves or Leap of Faith
    if (_mnScreenMode === 'playing' && player && _mnVfx && typeof _mnVfx.emitTrail === 'function') {
      var isParkourMove = (BC.MOVES && !!BC.MOVES[player.state]) || player.state === 'leap_of_faith';
      if (isParkourMove) {
        _mnTrailAccum += dt;
        if (_mnTrailAccum >= 0.014) {
          _mnTrailAccum = 0;
          _mnVfx.emitTrail(player, player.state);
        }
      } else {
        _mnTrailAccum = 0;
      }
    }

    // Advance Baboon procedural cloth/tail & ambient VFX (even on Title & Complete screens!)
    if (_mnScreenMode !== 'pause') {
      if (_mnBaboon && typeof _mnBaboon.update === 'function' && player) {
        _mnBaboon.update(player, dt, wind);
      }
      if (_mnVfx && typeof _mnVfx.update === 'function') {
        _mnVfx.update(dt, cam, _mnAnimTime);
      }
    }

    // Adaptive audio intensity
    if (_mnAudio && typeof _mnAudio.setFlowIntensity === 'function' && state.stats) {
      var flow = typeof state.stats.flow === 'number'
        ? Math.max(0, Math.min(1, state.stats.flow))
        : Math.max(0, Math.min(1, ((state.stats.combo || 1) - 1) / 4));
      _mnAudio.setFlowIntensity(_mnScreenMode === 'playing' ? flow : 0.12);
    }

    _mnRenderFrame(state, dt);

    if (_mnHud && typeof _mnHud.update === 'function') {
      _mnHud.update(state);
    }
  }

  function _mnInit() {
    _mnCanvas = document.getElementById('game-canvas');
    _mnHudRoot = document.getElementById('hud-root');

    if (!_mnCanvas) {
      _mnCanvas = document.createElement('canvas');
      _mnCanvas.id = 'game-canvas';
      document.body.appendChild(_mnCanvas);
    }
    if (!_mnHudRoot) {
      _mnHudRoot = document.createElement('div');
      _mnHudRoot.id = 'hud-root';
      document.body.appendChild(_mnHudRoot);
    }

    _mnCtx = _mnCanvas.getContext('2d');

    _mnWorld = typeof BC.WorldRenderer === 'function' ? new BC.WorldRenderer() : null;
    if (_mnWorld && typeof _mnWorld.initTextures === 'function') {
      _mnWorld.initTextures();
    }
    _mnBaboon = typeof BC.BaboonRenderer === 'function' ? new BC.BaboonRenderer() : null;
    _mnVfx = typeof BC.VFX === 'function' ? new BC.VFX() : null;
    _mnAudio = typeof BC.Audio === 'function' ? new BC.Audio() : null;
    _mnEngine = typeof BC.Engine === 'function'
      ? new BC.Engine({ onEvent: _mnHandleEvent })
      : null;

    var _mnDeferredInstallPrompt = null;
    var _mnRegisterSW = function () {
      if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || typeof location === 'undefined') return;
      var ok = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
      if (!ok) return;
      try {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      } catch (_swErr) {}
    };
    _mnRegisterSW();

    var hudCallbacks = {
      onStart: function (levelIdx) {
        _mnStartGame(typeof levelIdx === 'number' ? levelIdx : _mnSelectedLevel);
      },
      onResume: function () {
        _mnUnlockAudio();
        _mnSetScreen('playing');
      },
      onRestart: function () {
        _mnStartGame(_mnSelectedLevel);
      },
      onSelectLevel: function (idx) {
        var keepTitle = _mnScreenMode === 'title';
        var st = _mnLoadLevel(idx, keepTitle);
        if (keepTitle) {
          _mnSetScreen('title', st);
        } else {
          _mnStartGame(idx);
        }
      },
      onMove: function (moveId) {
        _mnUnlockAudio();
        if (_mnScreenMode === 'playing' && _mnEngine && typeof _mnEngine.triggerMove === 'function') {
          _mnEngine.triggerMove(moveId);
        }
      },
      onToggleEagleVision: function () {
        _mnUnlockAudio();
        if (_mnEngine && typeof _mnEngine.toggleEagleVision === 'function') {
          _mnEngine.toggleEagleVision();
        }
      },
      onToggleMute: function () {
        _mnUnlockAudio();
        if (_mnAudio && typeof _mnAudio.toggleMute === 'function') {
          _mnAudio.toggleMute();
        }
      },
      onTogglePause: function () {
        if (_mnScreenMode === 'playing') {
          _mnSetScreen('pause');
        } else if (_mnScreenMode === 'pause') {
          _mnSetScreen('playing');
        }
      },
      onSynchronize: function () {
        _mnUnlockAudio();
        if (_mnEngine && typeof _mnEngine.triggerSynchronize === 'function') {
          _mnEngine.triggerSynchronize();
        }
      },
      onTouchInput: function (action, pressed) {
        _mnUnlockAudio();
        if (_mnScreenMode !== 'playing' || !_mnEngine) return;
        if (action === 'vault') {
          _mnEngine.setInput('vault', !!pressed);
          if (pressed && typeof _mnEngine.triggerSmartVault === 'function') {
            _mnEngine.triggerSmartVault();
          }
        } else if (action === 'sync') {
          if (pressed && typeof _mnEngine.triggerSynchronize === 'function') {
            _mnEngine.triggerSynchronize();
          }
        } else {
          _mnEngine.setInput(action, !!pressed);
        }
      },
      onJoystick: function (x, y) {
        _mnUnlockAudio();
        if (_mnScreenMode !== 'playing' || !_mnEngine) return;
        if (typeof _mnEngine.setJoystick === 'function') {
          _mnEngine.setJoystick(x, y);
        }
      },
      onInstallApp: function () {
        if (!_mnDeferredInstallPrompt) return;
        try {
          var pEv = _mnDeferredInstallPrompt;
          _mnDeferredInstallPrompt = null;
          if (_mnHud && typeof _mnHud.setInstallAvailable === 'function') {
            _mnHud.setInstallAvailable(false);
          }
          pEv.prompt();
          if (pEv.userChoice && typeof pEv.userChoice.catch === 'function') {
            pEv.userChoice.catch(function () {});
          }
        } catch (_iErr) {}
      }
    };

    _mnHud = typeof BC.HUD === 'function' ? new BC.HUD(_mnHudRoot, hudCallbacks) : null;

    global.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      _mnDeferredInstallPrompt = e;
      if (_mnHud && typeof _mnHud.setInstallAvailable === 'function') {
        _mnHud.setInstallAvailable(true);
      }
    });
    global.addEventListener('appinstalled', function () {
      _mnDeferredInstallPrompt = null;
      if (_mnHud && typeof _mnHud.setInstallAvailable === 'function') {
        _mnHud.setInstallAvailable(false);
      }
    });

    _mnResize();
    global.addEventListener('resize', _mnResize);
    global.addEventListener('orientationchange', function () {
      _mnResize();
      setTimeout(_mnResize, 120);
    });
    global.addEventListener('keydown', _mnOnKeyDown, { passive: false });
    global.addEventListener('keyup', _mnOnKeyUp);
    global.addEventListener('blur', _mnClearInputs);
    global.addEventListener('pointerdown', _mnUnlockAudio, { passive: true });

    if (BC.I18N && typeof BC.I18N.syncDocument === 'function') {
      BC.I18N.syncDocument();
    }

    // Load Sequence I live behind the Title Screen
    var initState = _mnLoadLevel(0, true);
    _mnSetScreen('title', initState);

    // Public game handle for clean verification & debugging
    BC.game = {
      start: function (levelIdx) {
        _mnStartGame(typeof levelIdx === 'number' ? levelIdx : _mnSelectedLevel);
      },
      engine: _mnEngine,
      baboon: _mnBaboon,
      world: _mnWorld,
      vfx: _mnVfx,
      hud: _mnHud,
      audio: _mnAudio,
      i18n: BC.I18N || null,
      getState: function () {
        return _mnGetCurrentState();
      },
      triggerMove: function (id) {
        if (_mnEngine && typeof _mnEngine.triggerMove === 'function') {
          return _mnEngine.triggerMove(id);
        }
        return false;
      },
      toggleEagleVision: function () {
        if (_mnEngine && typeof _mnEngine.toggleEagleVision === 'function') {
          return _mnEngine.toggleEagleVision();
        }
        return false;
      },
      setScreen: function (mode) {
        _mnSetScreen(mode);
      },
      triggerEvent: function (type, payload) {
        _mnHandleEvent(type, payload);
      }
    };

    _mnLastTs = 0;
    _mnRafId = global.requestAnimationFrame(_mnTick);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', _mnInit);
    } else {
      _mnInit();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

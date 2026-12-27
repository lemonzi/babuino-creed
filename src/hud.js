(function () {
  'use strict';
  var BC = (window.BC = window.BC || {});

  var _huDefaultOrder = [
    'backflip',
    'frontflip',
    'sideflip',
    'kong',
    'reverse',
    'gainer',
    'cork',
    'thief'
  ];

  var _huFallbackMoves = {
    backflip: { id: 'backflip', name: 'Backflip', creedTitle: 'Shadow Recoil', key: '1', altKey: 'Q', category: 'flip', description: 'High vertical backward somersault to scale ledges.' },
    frontflip: { id: 'frontflip', name: 'Front Flip', creedTitle: 'Forward Vault', key: '2', altKey: 'Z', category: 'flip', description: 'Speed-preserving forward somersault over low thorns.' },
    sideflip: { id: 'sideflip', name: 'Side Flip', creedTitle: 'Canopy Barrel', key: '3', altKey: 'X', category: 'flip', description: 'Compact sideways tuck to slip past tight hazards.' },
    kong: { id: 'kong', name: 'Kong', creedTitle: 'Primate Surge', key: '4', altKey: 'K', category: 'vault', description: 'Explosive hands-first dive vault across wide chasms.' },
    reverse: { id: 'reverse', name: 'Reverse', creedTitle: 'Crimson Turn', key: '5', altKey: 'R', category: 'vault', description: '360 backward-spin vault with high upward lift.' },
    gainer: { id: 'gainer', name: 'Gainer', creedTitle: 'Moon Arc', key: '6', altKey: 'G', category: 'trick', description: 'Forward-traveling backflip across grand temple gaps.' },
    cork: { id: 'cork', name: 'Cork', creedTitle: 'Eagle Helix', key: '7', altKey: 'C', category: 'trick', description: 'Twisting off-axis aerial with peak hangtime & sync.' },
    thief: { id: 'thief', name: 'Thief', creedTitle: 'Phantom Glide', key: '8', altKey: 'T', category: 'vault', description: 'Legs-first speed vault preserving maximum ground flow.' }
  };

  var _huShortNames = {
    backflip: 'Backflip',
    frontflip: 'Front Flip',
    sideflip: 'Side Flip',
    kong: 'Kong',
    reverse: 'Reverse',
    gainer: 'Gainer',
    cork: 'Cork',
    thief: 'Thief'
  };

  var _huVaultMoveIds = { kong: true, reverse: true, thief: true };

  var _huFallbackLevels = [
    { index: 0, name: 'Sequence I: Dawn of the Canopy', subtitle: 'Sunlit Mayan treetops & ancient stonework', theme: 'dawn' },
    { index: 1, name: 'Sequence II: Emerald Aqueduct', subtitle: 'Cascading waterfalls & soaring stone arches', theme: 'aqueduct' },
    { index: 2, name: 'Sequence III: Crimson Eagle Sanctum', subtitle: 'Torchlit twilight citadel & grand Eagle Spire', theme: 'sanctum' }
  ];

  var _huRomans = ['I', 'II', 'III', 'IV', 'V'];

  var _huThemeLabels = {
    dawn: 'Dawn Canopy',
    aqueduct: 'Emerald Aqueduct',
    sanctum: 'Crimson Sanctum'
  };

  // Crisp inline SVG fallbacks (ZERO emojis!)
  function _huFallbackCrestSvg() {
    return (
      '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
      '<path d="M32 4 L52 54 L41 54 L32 30 L23 54 L12 54 Z" stroke="currentColor" stroke-width="2.6" fill="rgba(230,184,92,0.16)"/>' +
      '<path d="M22 44 L32 36 L42 44 L32 58 Z" fill="#c92a2a" stroke="currentColor" stroke-width="1.6"/>' +
      '<circle cx="32" cy="20" r="3" fill="currentColor"/>' +
      '</svg>'
    );
  }

  function _huFallbackFeatherSvg() {
    return (
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M19 4 C13 4 8 8.5 6.5 15 L4 20 L6.5 18.5 C12.5 18 18.5 13 19 4 Z" stroke="currentColor" stroke-width="1.8" fill="rgba(230,184,92,0.28)"/>' +
      '<path d="M5 19 L16 8" stroke="currentColor" stroke-width="1.4"/>' +
      '</svg>'
    );
  }

  function _huFallbackEagleSvg() {
    return (
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M2 10 L9 12 L12 6 L15 12 L22 10 L16 15 L12 19 L8 15 Z" stroke="currentColor" stroke-width="1.7" fill="rgba(75,227,255,0.18)"/>' +
      '</svg>'
    );
  }

  function _huFallbackMoveSvg() {
    return (
      '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">' +
      '<polygon points="16,4 28,16 16,28 4,16" stroke="currentColor" stroke-width="1.8" fill="rgba(244,239,230,0.1)"/>' +
      '<circle cx="16" cy="16" r="3" fill="currentColor"/>' +
      '</svg>'
    );
  }

  function _huSoundOnSvg() {
    return (
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M4 9.5 H8 L13.5 5 V19 L8 14.5 H4 Z" stroke="currentColor" stroke-width="1.7" fill="currentColor" fill-opacity="0.18"/>' +
      '<path d="M16.5 8.5 C18.2 10.2 18.2 13.8 16.5 15.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
      '<path d="M19 6 C21.8 9.2 21.8 14.8 19 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
      '</svg>'
    );
  }

  function _huSoundOffSvg() {
    return (
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M4 9.5 H8 L13.5 5 V19 L8 14.5 H4 Z" stroke="currentColor" stroke-width="1.7" fill="currentColor" fill-opacity="0.14"/>' +
      '<path d="M16.5 9 L21.5 15 M21.5 9 L16.5 15" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>' +
      '</svg>'
    );
  }

  function _huPauseCodexSvg() {
    return (
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<rect x="6" y="5" width="4" height="14" stroke="currentColor" stroke-width="1.7" fill="currentColor" fill-opacity="0.22"/>' +
      '<rect x="14" y="5" width="4" height="14" stroke="currentColor" stroke-width="1.7" fill="currentColor" fill-opacity="0.22"/>' +
      '</svg>'
    );
  }

  function _huChevronSvg(dir) {
    var d = dir === 'left'
      ? 'M15 5 L8 12 L15 19'
      : dir === 'right'
        ? 'M9 5 L16 12 L9 19'
        : 'M5 15 L12 8 L19 15';
    return (
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="' + d + '" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/>' +
      '</svg>'
    );
  }

  function _huVaultIconSvg() {
    return (
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M4 17 H20" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" opacity="0.65"/>' +
      '<path d="M5 14 C8 7 14 7 18 11" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>' +
      '<path d="M15 7.5 L19 11.5 L14.5 13" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>' +
      '</svg>'
    );
  }

  function _huSyncIconSvg() {
    return (
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<polygon points="12,3 21,12 12,21 3,12" stroke="currentColor" stroke-width="1.7" fill="currentColor" fill-opacity="0.14"/>' +
      '<polygon points="12,7.5 16.5,12 12,16.5 7.5,12" fill="currentColor"/>' +
      '</svg>'
    );
  }

  function _huFullscreenSvg() {
    return (
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M4 9 V4 H9 M15 4 H20 V9 M20 15 V20 H15 M9 20 H4 V15" stroke="currentColor" stroke-width="1.9" stroke-linecap="square"/>' +
      '</svg>'
    );
  }

  function _huRotateDeviceSvg() {
    return (
      '<svg viewBox="0 0 88 88" fill="none" aria-hidden="true">' +
      '<rect x="14" y="20" width="28" height="48" rx="4" stroke="rgba(244,239,230,0.4)" stroke-width="2" stroke-dasharray="4 3"/>' +
      '<rect x="34" y="34" width="42" height="28" rx="4" fill="rgba(230,184,92,0.14)" stroke="currentColor" stroke-width="2.2"/>' +
      '<polygon points="55,42 61,48 55,54 49,48" fill="#4be3ff"/>' +
      '<path d="M46 17 C60 15 70 21 73 30" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M68 27 L73.5 31 L76 24.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="square"/>' +
      '</svg>'
    );
  }

  function _huGetMoveOrder() {
    return Array.isArray(BC.MOVE_ORDER) && BC.MOVE_ORDER.length ? BC.MOVE_ORDER : _huDefaultOrder;
  }

  function _huGetMoveDef(id) {
    if (BC.MOVES && BC.MOVES[id]) return BC.MOVES[id];
    return _huFallbackMoves[id] || { id: id, name: id, key: '', altKey: '', category: 'trick', description: '' };
  }

  function _huGetLevels() {
    return Array.isArray(BC.LEVELS) && BC.LEVELS.length ? BC.LEVELS : _huFallbackLevels;
  }

  function _huSpriteSvg(fnName, arg, fallbackFn) {
    try {
      var sp = BC.BaboonSprites;
      if (sp && typeof sp[fnName] === 'function') {
        var svg = arg !== undefined ? sp[fnName](arg) : sp[fnName]();
        if (typeof svg === 'string' && svg.indexOf('<svg') !== -1) {
          return svg;
        }
      }
    } catch (e) {}
    return fallbackFn();
  }

  function _huEscapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function _huFormatScore(n) {
    var val = Math.max(0, Math.round(Number(n) || 0));
    return val.toLocaleString('en-US');
  }

  function _huHasMastered(masteredSource, moveId) {
    if (!masteredSource) return false;
    if (typeof masteredSource.has === 'function') return masteredSource.has(moveId);
    if (Array.isArray(masteredSource)) return masteredSource.indexOf(moveId) !== -1;
    return !!masteredSource[moveId];
  }

  function _huCountMastered(masteredSource, order) {
    var count = 0;
    for (var i = 0; i < order.length; i++) {
      if (_huHasMastered(masteredSource, order[i])) count++;
    }
    return count;
  }

  function _huComputeGrade(stats, masteredCount) {
    if (stats && typeof stats.grade === 'string' && stats.grade) return stats.grade;
    var relicsTotal = (stats && stats.relicsTotal) || 0;
    var relicsCollected = (stats && stats.relicsCollected) || 0;
    var ratio = relicsTotal > 0 ? relicsCollected / relicsTotal : 1;
    var score = (stats && stats.score) || 0;
    var maxCombo = (stats && stats.maxCombo) || 0;
    var pts = masteredCount * 12 + ratio * 24 + Math.min(25, score / 250) + Math.min(15, maxCombo * 2);
    if (masteredCount >= 6 || pts >= 92) return 'S';
    if (masteredCount >= 4 || pts >= 62) return 'A';
    return 'B';
  }

  function _huNormalizeAccent(accent) {
    if (!accent) return 'gold';
    var s = String(accent).toLowerCase();
    if (s === 'cyan' || s === 'crimson' || s === 'gold' || s === 'ivory') return s;
    if (s.indexOf('4be3') !== -1 || s.indexOf('00e') !== -1 || s.indexOf('cyan') !== -1) return 'cyan';
    if (s.indexOf('c92a') !== -1 || s.indexOf('ef4') !== -1 || s.indexOf('red') !== -1) return 'crimson';
    return 'gold';
  }

  function _huT(key, vars, fallback) {
    if (BC.I18N && typeof BC.I18N.t === 'function') {
      return BC.I18N.t(key, vars);
    }
    return fallback != null ? fallback : key;
  }

  function _huGetLang() {
    if (BC.I18N && typeof BC.I18N.getLang === 'function') {
      return BC.I18N.getLang();
    }
    return 'en';
  }

  function _huGetMoveText(id) {
    if (BC.I18N && typeof BC.I18N.getMoveText === 'function') {
      return BC.I18N.getMoveText(id);
    }
    var def = _huGetMoveDef(id);
    return {
      id: id,
      name: def.name || id,
      shortName: _huShortNames[id] || def.name || id,
      creedTitle: def.creedTitle || '',
      description: def.description || def.creedTitle || ''
    };
  }

  function _huGetLevelText(idx, lv) {
    if (BC.I18N && typeof BC.I18N.getLevelText === 'function') {
      return BC.I18N.getLevelText(idx);
    }
    var roman = _huRomans[idx] || String(idx + 1);
    var themeTag = (lv && _huThemeLabels[lv.theme]) || 'Sequence';
    var shortTitle = roman + ' · ' + themeTag;
    var name = (lv && lv.name) || ('Sequence ' + roman);
    return {
      index: idx,
      roman: roman,
      name: name,
      shortTitle: shortTitle,
      themeTag: themeTag,
      subtitle: (lv && lv.subtitle) || '',
      hudLabel: name.replace(/^Sequence\s+/i, 'SEQ ')
    };
  }

  function _huBuildLangSwitchHtml(placement) {
    var activeLang = _huGetLang();
    var langs = ['en', 'ca', 'es'];
    var titles = { en: 'English', ca: 'Catal\u00e0', es: 'Espa\u00f1ol' };
    var btns = '';
    for (var i = 0; i < langs.length; i++) {
      var code = langs[i];
      var isAct = code === activeLang;
      btns +=
        '<button type="button" class="ac-lang-btn' + (isAct ? ' is-active' : '') + '" data-lang="' + code + '" aria-pressed="' + (isAct ? 'true' : 'false') + '" title="' + titles[code] + '">' +
          code.toUpperCase() +
        '</button>';
    }
    return (
      '<div class="ac-lang-switch ac-lang-switch--' + placement + '" role="group" data-i18n-aria="lang.ariaGroup" aria-label="' + _huEscapeHtml(_huT('lang.ariaGroup', null, 'Select language')) + '">' +
        '<div class="ac-lang-switch-inner">' +
          btns +
        '</div>' +
      '</div>'
    );
  }

  class AnimusHUD {
    constructor(rootEl, callbacks) {
      this._root = rootEl || (typeof document !== 'undefined' ? document.getElementById('hud-root') : null);
      this._cb = callbacks || {};
      this._screen = 'title';
      this._selectedLevel = 0;
      this._calloutHideTimer = null;
      this._calloutFadeTimer = null;
      this._lastState = null;

      // Diff cache so update(state) never thrashes the DOM at 60fps
      this._prev = {
        health: -1,
        maxHealth: -1,
        levelIndex: -1,
        seqTitle: '',
        relicsText: '',
        masteryCount: -1,
        score: -1,
        combo: -1,
        multText: '',
        comboPct: -1,
        eagleVision: null,
        muted: null,
        activeMove: '',
        nearVault: false,
        nearViewpoint: false,
        vpSynced: false,
        promptKey: '',
        masteredMask: -1
      };

      this._el = {};
      this._medallions = {};
      this._joyPointerId = null;
      this._joyCenter = { x: 0, y: 0, maxR: 34 };
      this._joyState = { left: false, right: false, up: false };
      this._jumpBtnDown = false;
      this._touchBtnReleaseFns = [];
      this._portraitAllowed = false;

      if (this._root && typeof document !== 'undefined') {
        this._buildDOM();
        this.applyTranslations();
        if (BC.I18N && typeof BC.I18N.onChange === 'function') {
          var self = this;
          this._unsubLang = BC.I18N.onChange(function () {
            self.applyTranslations();
          });
        }
        this.showScreen('title', { levelIndex: 0 });
      }
    }

    _buildDOM() {
      var order = _huGetMoveOrder();
      var levels = _huGetLevels();
      var titleCrestSvg = _huSpriteSvg('getCrestSvg', undefined, _huFallbackCrestSvg);
      var pauseCrestSvg = _huSpriteSvg('getCrestSvg', undefined, _huFallbackCrestSvg);
      var completeCrestSvg = _huSpriteSvg('getCrestSvg', undefined, _huFallbackCrestSvg);
      var featherSvg = _huSpriteSvg('getFeatherSvg', undefined, _huFallbackFeatherSvg);
      var eagleSvg = _huSpriteSvg('getEagleSvg', undefined, _huFallbackEagleSvg);

      // Build 8-move ribbon medallions markup
      var ribbonHtml = '';
      var showcaseHtml = '';
      var codexHtml = '';
      var victoryMasteryHtml = '';

      for (var i = 0; i < order.length; i++) {
        var id = order[i];
        var def = _huGetMoveDef(id);
        var mTxt = _huGetMoveText(id);
        var shortName = mTxt.shortName || _huShortNames[id] || def.name || id;
        var keyText = _huEscapeHtml(def.key || String(i + 1));
        var altText = def.altKey ? ' / ' + _huEscapeHtml(def.altKey) : '';

        ribbonHtml +=
          '<button type="button" class="ac-medallion" data-move-id="' + _huEscapeHtml(id) + '" aria-label="' + _huEscapeHtml(_huT('hud.moveKeyAria', { name: shortName, key: def.key || String(i + 1) }, shortName + ' (Key ' + (def.key || String(i + 1)) + ')')) + '">' +
            '<span class="ac-medallion-inner">' +
              '<span class="ac-medallion-key">' + keyText + '</span>' +
              '<span class="ac-medallion-pip" aria-hidden="true"></span>' +
              '<span class="ac-medallion-icon">' + _huSpriteSvg('getMoveIconSvg', id, _huFallbackMoveSvg) + '</span>' +
              '<span class="ac-medallion-name">' + _huEscapeHtml(shortName) + '</span>' +
            '</span>' +
          '</button>';

        showcaseHtml +=
          '<div class="ac-showcase-item" data-showcase-move="' + _huEscapeHtml(id) + '">' +
            '<span class="ac-showcase-icon">' + _huSpriteSvg('getMoveIconSvg', id, _huFallbackMoveSvg) + '</span>' +
            '<span class="ac-showcase-name">' + _huEscapeHtml(shortName) + '</span>' +
            '<span class="ac-showcase-key">' + keyText + altText + '</span>' +
          '</div>';

        codexHtml +=
          '<div class="ac-codex-item" data-codex-move="' + _huEscapeHtml(id) + '">' +
            '<span class="ac-codex-icon">' + _huSpriteSvg('getMoveIconSvg', id, _huFallbackMoveSvg) + '</span>' +
            '<div class="ac-codex-info">' +
              '<div class="ac-codex-row">' +
                '<span class="ac-codex-name">' + _huEscapeHtml(shortName) + '</span>' +
                '<span class="ac-codex-keys">[' + keyText + altText + ']</span>' +
              '</div>' +
              '<div class="ac-codex-desc">' + _huEscapeHtml(mTxt.description || def.description || def.creedTitle || '') + '</div>' +
            '</div>' +
          '</div>';

        victoryMasteryHtml +=
          '<div class="ac-mastery-tile" data-victory-move="' + _huEscapeHtml(id) + '">' +
            '<span class="ac-mastery-tile-icon">' + _huSpriteSvg('getMoveIconSvg', id, _huFallbackMoveSvg) + '</span>' +
            '<div class="ac-mastery-tile-meta">' +
              '<span class="ac-mastery-tile-name">' + _huEscapeHtml(shortName) + '</span>' +
              '<span class="ac-mastery-tile-state">' + _huEscapeHtml(_huT('victory.unperformed', null, 'UNPERFORMED')) + '</span>' +
            '</div>' +
          '</div>';
      }

      // Build 3 sequence selector cards + pause mini-switcher
      var seqCardsHtml = '';
      var seqSwitchHtml = '';
      for (var s = 0; s < levels.length; s++) {
        var lv = levels[s];
        var lvTxt = _huGetLevelText(s, lv);
        var roman = lvTxt.roman || _huRomans[s] || String(s + 1);
        var cardTitle = lvTxt.shortTitle;
        var themeTag = lvTxt.themeTag;
        var selectedCls = s === this._selectedLevel ? ' is-selected' : '';
        seqCardsHtml +=
          '<button type="button" class="ac-seq-card' + selectedCls + '" data-seq-idx="' + s + '" aria-pressed="' + (s === this._selectedLevel ? 'true' : 'false') + '">' +
            '<span class="ac-seq-card-inner">' +
              '<span class="ac-seq-head">' +
                '<span class="ac-seq-roman">' + _huEscapeHtml(_huT('title.seqPrefix', { roman: roman }, 'SEQUENCE ' + roman)) + '</span>' +
                '<span class="ac-seq-tag">' + _huEscapeHtml(themeTag) + '</span>' +
              '</span>' +
              '<span class="ac-seq-name">' + _huEscapeHtml(cardTitle) + '</span>' +
              '<span class="ac-seq-desc">' + _huEscapeHtml(lvTxt.subtitle || lv.subtitle || '') + '</span>' +
            '</span>' +
          '</button>';

        seqSwitchHtml +=
          '<button type="button" class="ac-mini-seq-btn" data-switch-seq="' + s + '">' +
            _huEscapeHtml(cardTitle) +
          '</button>';
      }

      // 5 Rhombic Sync Diamonds
      var syncPipsHtml = '';
      for (var d = 0; d < 5; d++) {
        syncPipsHtml += '<span class="ac-sync-pip is-filled" data-pip-idx="' + d + '" aria-hidden="true"></span>';
      }

      this._root.innerHTML =
        // ==================== IN-GAME HUD LAYER ====================
        '<div class="ac-hud-layer is-dimmed" data-layer="hud">' +
          '<header class="ac-hud-top">' +
            // Top-Left: Sync Diamonds + Sequence + Feathers + 8/8 Mastery
            '<div class="ac-bevel ac-status-panel">' +
              '<div class="ac-bevel-body ac-status-inner">' +
                '<div class="ac-status-top-row">' +
                  '<div class="ac-sync-wrap">' +
                    '<span class="ac-sync-label" data-i18n="hud.sync">SYNC</span>' +
                    '<div class="ac-sync-diamonds" data-ref="syncDiamonds" role="img" aria-label="Animus Sync 5 of 5">' +
                      syncPipsHtml +
                    '</div>' +
                  '</div>' +
                  '<span class="ac-seq-label" data-ref="seqLabel">SEQ I · DAWN CANOPY</span>' +
                '</div>' +
                '<div class="ac-status-bottom-row">' +
                  '<span class="ac-metric-chip" data-i18n-title="hud.feathersTitle" title="Golden Eagle Feathers">' +
                    '<span class="ac-chip-icon">' + featherSvg + '</span>' +
                    '<span data-ref="relicsCount">0 / 0</span>' +
                  '</span>' +
                  '<span class="ac-metric-chip ac-mastery-chip" data-ref="masteryChip">' +
                    '<span class="ac-mastery-diamond" aria-hidden="true"></span>' +
                    '<span data-ref="masteryCount">0/8 MOVES</span>' +
                  '</span>' +
                '</div>' +
              '</div>' +
            '</div>' +

            // Top-Right: Flow Score + Combo + Icon Buttons (E, M, P)
            '<div class="ac-right-cluster">' +
              '<div class="ac-bevel ac-score-panel">' +
                '<div class="ac-bevel-body ac-score-inner">' +
                  '<div class="ac-score-block">' +
                    '<span class="ac-score-kicker" data-i18n="hud.flowScore">FLOW SCORE</span>' +
                    '<span class="ac-score-val" data-ref="scoreVal">0</span>' +
                  '</div>' +
                  '<div class="ac-combo-badge" data-ref="comboBadge">' +
                    '<span class="ac-combo-mult" data-ref="comboMult">×1.0</span>' +
                    '<span class="ac-combo-sub" data-i18n="hud.comboSub">SYNC</span>' +
                  '</div>' +
                  '<div class="ac-combo-bar" aria-hidden="true"><div class="ac-combo-bar-fill" data-ref="comboBar"></div></div>' +
                '</div>' +
              '</div>' +

              '<div class="ac-tool-buttons">' +
                '<button type="button" class="ac-tool-btn ac-fullscreen-btn" data-action="fullscreen" data-i18n-aria="hud.fullscreenAria" aria-label="Toggle Fullscreen" aria-pressed="false">' +
                  '<span class="ac-tool-btn-inner">' + _huFullscreenSvg() + '</span>' +
                '</button>' +
                '<button type="button" class="ac-tool-btn" data-action="eagle" data-i18n-aria="hud.eagleAria" aria-label="Toggle Eagle Vision (E)" aria-pressed="false">' +
                  '<span class="ac-tool-btn-inner">' + eagleSvg + '<span class="ac-tool-key">E</span></span>' +
                '</button>' +
                '<button type="button" class="ac-tool-btn" data-action="mute" data-i18n-aria="hud.muteAria" aria-label="Toggle Audio Mute (M)" aria-pressed="false">' +
                  '<span class="ac-tool-btn-inner"><span data-ref="muteIcon">' + _huSoundOnSvg() + '</span><span class="ac-tool-key">M</span></span>' +
                '</button>' +
                '<button type="button" class="ac-tool-btn" data-action="pause" data-i18n-aria="hud.pauseAria" aria-label="Open Animus Codex and Pause (P)">' +
                  '<span class="ac-tool-btn-inner">' + _huPauseCodexSvg() + '<span class="ac-tool-key">P</span></span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</header>' +

          // Center-Top Ephemeral Callout Banner
          '<div class="ac-callout-slot" aria-live="polite" aria-atomic="true">' +
            '<div class="ac-callout" data-ref="callout" data-accent="gold">' +
              '<span class="ac-callout-title" data-ref="calloutTitle"></span>' +
              '<span class="ac-callout-sub" data-ref="calloutSub"></span>' +
            '</div>' +
          '</div>' +

          // Contextual Diegetic Prompt Pill (Viewpoint Sync or Vault Ready)
          '<div class="ac-prompt-wrap" data-ref="promptWrap" data-mode="vault">' +
            '<button type="button" class="ac-prompt-pill" data-action="prompt">' +
              '<span class="ac-prompt-pill-inner">' +
                '<span class="ac-prompt-diamond" aria-hidden="true"></span>' +
                '<span data-ref="promptText">Vault Ready: [4] Kong · [8] Thief · [5] Reverse</span>' +
                '<span class="ac-prompt-diamond" aria-hidden="true"></span>' +
              '</span>' +
            '</button>' +
          '</div>' +

          // LEFT THUMB ZONE: Independent Multi-Touch Virtual Analog Joystick (mobile / touch)
          '<div class="ac-joystick-zone" data-ref="joystickZone" role="group" data-i18n-aria="hud.joystickAria" aria-label="Movement Joystick">' +
            '<div class="ac-joystick-base" data-ref="joystickBase">' +
              '<span class="ac-joy-ring" aria-hidden="true"></span>' +
              '<span class="ac-joy-tick ac-joy-tick-n" aria-hidden="true"></span>' +
              '<span class="ac-joy-tick ac-joy-tick-s" aria-hidden="true"></span>' +
              '<span class="ac-joy-tick ac-joy-tick-w" aria-hidden="true"></span>' +
              '<span class="ac-joy-tick ac-joy-tick-e" aria-hidden="true"></span>' +
              '<span class="ac-joy-arrow ac-joy-arrow-l" aria-hidden="true"></span>' +
              '<span class="ac-joy-arrow ac-joy-arrow-r" aria-hidden="true"></span>' +
              '<span class="ac-joy-arrow ac-joy-arrow-u" aria-hidden="true"></span>' +
              '<span class="ac-joystick-nub" data-ref="joystickNub" aria-hidden="true">' +
                '<span class="ac-joystick-nub-core"></span>' +
              '</span>' +
            '</div>' +
          '</div>' +

          // RIGHT THUMB PRIMARY ACTION CLUSTER (Jump, Vault, Contextual Sync)
          '<div class="ac-touch-actions" data-ref="touchActions" role="group" data-i18n-aria="hud.actionsAria" aria-label="Primary Action Controls">' +
            '<button type="button" class="ac-action-btn ac-action-sync" data-touch="sync" data-ref="touchSync" data-i18n-aria="hud.btnSyncAria" aria-label="Synchronize Viewpoint">' +
              '<span class="ac-action-btn-inner">' +
                '<span class="ac-action-icon">' + _huSyncIconSvg() + '</span>' +
                '<span class="ac-action-label" data-i18n="hud.btnSync">SYNC</span>' +
              '</span>' +
            '</button>' +
            '<button type="button" class="ac-action-btn ac-action-vault" data-touch="vault" data-ref="touchVault" data-i18n-aria="hud.btnVaultAria" aria-label="Smart Vault">' +
              '<span class="ac-action-btn-inner">' +
                '<span class="ac-action-icon">' + _huVaultIconSvg() + '</span>' +
                '<span class="ac-action-label" data-i18n="hud.btnVault">VAULT</span>' +
              '</span>' +
            '</button>' +
            '<button type="button" class="ac-action-btn ac-action-jump" data-touch="jump" data-ref="touchJump" data-i18n-aria="hud.btnJumpAria" aria-label="Jump">' +
              '<span class="ac-action-btn-inner">' +
                '<span class="ac-action-icon">' + _huChevronSvg('up') + '</span>' +
                '<span class="ac-action-label" data-i18n="hud.btnJump">JUMP</span>' +
              '</span>' +
            '</button>' +
          '</div>' +

          // Bottom 8-Move Parkour Ribbon (Centered on desktop, Right-Thumb 4x2 Deck on mobile/touch)
          '<nav class="ac-dock-container" data-i18n-aria="hud.movesAria" aria-label="Parkour Moves">' +
            '<div class="ac-move-ribbon" data-ref="moveRibbon">' +
              ribbonHtml +
            '</div>' +
          '</nav>' +
        '</div>' +

        // ==================== TITLE SCREEN OVERLAY ====================
        '<section class="ac-overlay ac-title-overlay" data-screen="title" data-i18n-aria="title.screenAria" aria-label="Title Screen">' +
          '<div class="ac-bevel ac-title-card">' +
            '<div class="ac-bevel-body ac-title-body">' +
              _huBuildLangSwitchHtml('title') +
              '<div class="ac-title-hero">' +
                '<div class="ac-crest-emblem">' + titleCrestSvg + '</div>' +
                '<h1 class="ac-main-title" data-i18n="title.heading">CREED OF THE CANOPY</h1>' +
                '<div class="ac-subtitle-rule">' +
                  '<span class="ac-subtitle-line" aria-hidden="true"></span>' +
                  '<span class="ac-subtitle-text" data-i18n="title.subtitle">BABUINO · ANIMUS SEQUENCE</span>' +
                  '<span class="ac-subtitle-line is-right" aria-hidden="true"></span>' +
                '</div>' +
              '</div>' +

              '<div class="ac-seq-grid" role="group" data-i18n-aria="title.selectSeqAria" aria-label="Select Sequence">' +
                seqCardsHtml +
              '</div>' +

              '<div class="ac-showcase-wrap">' +
                '<div class="ac-showcase-kicker" data-i18n="title.showcaseKicker">8-MOVE ASSASSIN PARKOUR REPERTOIRE</div>' +
                '<div class="ac-showcase-strip">' +
                  showcaseHtml +
                '</div>' +
              '</div>' +

              '<div class="ac-cta-row">' +
                '<button type="button" class="ac-btn-primary" data-action="start">' +
                  '<span class="ac-btn-primary-inner" data-i18n="title.startBtn">ENTER THE ANIMUS</span>' +
                '</button>' +
                '<button type="button" class="ac-btn-secondary ac-install-btn ac-hidden" data-action="install" data-ref="installBtn">' +
                  '<span class="ac-btn-secondary-inner" data-i18n="title.installBtn">INSTALL APP</span>' +
                '</button>' +
              '</div>' +

              '<div class="ac-portrait-tip" aria-live="polite">' +
                '<span class="ac-portrait-tip-diamond" aria-hidden="true"></span>' +
                '<span data-i18n="title.portraitTip">Tip: Rotate to landscape for panoramic handheld view</span>' +
              '</div>' +

              '<div class="ac-controls-hint">' +
                '<span><kbd class="ac-kbd">A / D</kbd><span data-i18n="controls.run">Run</span></span>' +
                '<span><kbd class="ac-kbd">SPACE</kbd><span data-i18n="controls.jumpWallKick">Jump &amp; Wall-Kick</span></span>' +
                '<span><kbd class="ac-kbd">1–8</kbd><span data-i18n="controls.parkourMoves">Parkour Moves</span></span>' +
                '<span><kbd class="ac-kbd">SHIFT</kbd><span data-i18n="controls.smartVault">Smart Vault</span></span>' +
                '<span><kbd class="ac-kbd">E</kbd><span data-i18n="controls.eagleVision">Eagle Vision</span></span>' +
                '<span><kbd class="ac-kbd">F</kbd><span data-i18n="controls.synchronize">Synchronize</span></span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +

        // ==================== PAUSE / CODEX MODAL ====================
        '<div class="ac-overlay ac-modal-overlay ac-hidden" data-screen="pause" role="dialog" aria-modal="true" aria-labelledby="ac-codex-heading">' +
          '<div class="ac-bevel ac-modal-card">' +
            '<div class="ac-bevel-body ac-modal-body">' +
              '<div class="ac-modal-header">' +
                '<div class="ac-modal-title-group">' +
                  '<span class="ac-modal-crest">' + pauseCrestSvg + '</span>' +
                  '<div>' +
                    '<h2 class="ac-modal-title" id="ac-codex-heading" data-i18n="pause.heading">ANIMUS CODEX</h2>' +
                    '<div class="ac-modal-sub" data-ref="pauseSeqSub">MEMORY PAUSED · SEQUENCE I</div>' +
                  '</div>' +
                '</div>' +
                _huBuildLangSwitchHtml('modal') +
              '</div>' +

              '<div class="ac-codex-grid" data-ref="codexGrid">' +
                codexHtml +
              '</div>' +

              '<div class="ac-controls-hint">' +
                '<span><kbd class="ac-kbd">A / D</kbd><span data-i18n="controls.run">Run</span></span>' +
                '<span><kbd class="ac-kbd">SPACE / W</kbd><span data-i18n="controls.jump">Jump</span></span>' +
                '<span><kbd class="ac-kbd">SHIFT / V</kbd><span data-i18n="controls.smartVault">Smart Vault</span></span>' +
                '<span><kbd class="ac-kbd">E</kbd><span data-i18n="controls.eagleVision">Eagle Vision</span></span>' +
                '<span><kbd class="ac-kbd">F</kbd><span data-i18n="controls.synchronize">Synchronize</span></span>' +
                '<span><kbd class="ac-kbd">M</kbd><span data-i18n="controls.mute">Mute</span></span>' +
                '<span><kbd class="ac-kbd">BACKSPACE</kbd><span data-i18n="controls.restart">Restart</span></span>' +
              '</div>' +

              '<div class="ac-seq-switch-bar">' +
                '<span class="ac-seq-switch-label" data-i18n="pause.switchLabel">Switch Sequence:</span>' +
                seqSwitchHtml +
              '</div>' +

              '<div class="ac-cta-row">' +
                '<button type="button" class="ac-btn-primary" data-action="resume">' +
                  '<span class="ac-btn-primary-inner" data-i18n="pause.resumeBtn">RESUME MEMORY</span>' +
                '</button>' +
                '<button type="button" class="ac-btn-secondary" data-action="restart">' +
                  '<span class="ac-btn-secondary-inner" data-i18n="pause.restartBtn">RESTART SEQUENCE</span>' +
                '</button>' +
                '<button type="button" class="ac-btn-secondary" data-action="title">' +
                  '<span class="ac-btn-secondary-inner" data-i18n="pause.titleBtn">TITLE SCREEN</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // ==================== SEQUENCE SYNCHRONIZED (VICTORY) ====================
        '<div class="ac-overlay ac-modal-overlay ac-hidden" data-screen="complete" role="dialog" aria-modal="true" aria-labelledby="ac-complete-heading">' +
          '<div class="ac-bevel ac-modal-card">' +
            '<div class="ac-bevel-body ac-modal-body">' +
              '<div class="ac-victory-top">' +
                '<div class="ac-modal-title-group">' +
                  '<span class="ac-modal-crest">' + completeCrestSvg + '</span>' +
                  '<div>' +
                    '<h2 class="ac-modal-title" id="ac-complete-heading" data-i18n="victory.heading">SEQUENCE SYNCHRONIZED</h2>' +
                    '<div class="ac-modal-sub" data-ref="completeSeqName">SEQUENCE I · DAWN OF THE CANOPY</div>' +
                  '</div>' +
                '</div>' +
                '<div class="ac-grade-wrap">' +
                  '<div class="ac-score-block">' +
                    '<span class="ac-score-kicker" data-i18n="victory.syncGrade">SYNC GRADE</span>' +
                  '</div>' +
                  '<div class="ac-grade-diamond" data-i18n-aria="victory.syncGradeAria" aria-label="Sync Grade">' +
                    '<span class="ac-grade-letter" data-ref="completeGrade">S</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +

              '<div class="ac-victory-stats">' +
                '<div class="ac-stat-box">' +
                  '<span class="ac-stat-label" data-i18n="victory.flowScore">FLOW SCORE</span>' +
                  '<span class="ac-stat-value is-gold" data-ref="completeScore">0</span>' +
                '</div>' +
                '<div class="ac-stat-box">' +
                  '<span class="ac-stat-label" data-i18n="victory.maxCombo">MAX COMBO</span>' +
                  '<span class="ac-stat-value is-cyan" data-ref="completeMaxCombo">×1.0</span>' +
                '</div>' +
                '<div class="ac-stat-box">' +
                  '<span class="ac-stat-label" data-i18n="victory.feathers">FEATHERS</span>' +
                  '<span class="ac-stat-value" data-ref="completeFeathers">0 / 0</span>' +
                '</div>' +
                '<div class="ac-stat-box">' +
                  '<span class="ac-stat-label" data-i18n="victory.parkourMastery">PARKOUR MASTERY</span>' +
                  '<span class="ac-stat-value is-gold" data-ref="completeMastery">0 / 8</span>' +
                '</div>' +
              '</div>' +

              '<div class="ac-showcase-wrap">' +
                '<div class="ac-showcase-kicker" data-i18n="victory.masteryGridKicker">8-MOVE PARKOUR MASTERY GRID</div>' +
                '<div class="ac-mastery-grid" data-ref="victoryMasteryGrid">' +
                  victoryMasteryHtml +
                '</div>' +
              '</div>' +

              '<div class="ac-cta-row">' +
                '<button type="button" class="ac-btn-primary" data-action="next-seq">' +
                  '<span class="ac-btn-primary-inner" data-i18n="victory.nextSeqBtn">NEXT SEQUENCE</span>' +
                '</button>' +
                '<button type="button" class="ac-btn-secondary" data-action="restart">' +
                  '<span class="ac-btn-secondary-inner" data-i18n="victory.replayBtn">REPLAY SEQUENCE</span>' +
                '</button>' +
                '<button type="button" class="ac-btn-secondary" data-action="title">' +
                  '<span class="ac-btn-secondary-inner" data-i18n="victory.titleBtn">TITLE SCREEN</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // ==================== PORTRAIT ROTATE-TO-LANDSCAPE PROMPT ====================
        '<div class="ac-rotate-overlay" data-ref="rotateOverlay" data-active-play="false" role="dialog" aria-modal="false" data-i18n-aria="rotate.dialogAria" aria-label="Rotate Device to Landscape">' +
          '<div class="ac-bevel ac-rotate-card">' +
            '<div class="ac-bevel-body ac-rotate-body">' +
              '<div class="ac-rotate-icon" aria-hidden="true">' + _huRotateDeviceSvg() + '</div>' +
              '<div class="ac-rotate-kicker" data-i18n="rotate.kicker">ANIMUS HANDHELD VIEWPORT</div>' +
              '<h2 class="ac-rotate-title" data-i18n="rotate.title">ROTATE TO LANDSCAPE</h2>' +
              '<p class="ac-rotate-desc" data-i18n="rotate.desc">Turn your device sideways for panoramic canopy vision and dual-thumb parkour controls.</p>' +
              '<button type="button" class="ac-btn-secondary ac-rotate-dismiss" data-action="dismiss-rotate">' +
                '<span class="ac-btn-secondary-inner" data-i18n="rotate.dismissBtn">PLAY IN PORTRAIT ANYWAY</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      // Cache element references once for zero-query 60fps updates
      var q = function (sel) { return this._root.querySelector(sel); }.bind(this);
      this._el.hudLayer = q('[data-layer="hud"]');
      this._el.titleScreen = q('[data-screen="title"]');
      this._el.pauseScreen = q('[data-screen="pause"]');
      this._el.completeScreen = q('[data-screen="complete"]');
      this._el.rotateOverlay = q('[data-ref="rotateOverlay"]');
      this._el.installBtn = q('[data-ref="installBtn"]');

      this._el.syncDiamonds = q('[data-ref="syncDiamonds"]');
      this._el.syncPips = Array.prototype.slice.call(this._el.syncDiamonds.querySelectorAll('.ac-sync-pip'));
      this._el.seqLabel = q('[data-ref="seqLabel"]');
      this._el.relicsCount = q('[data-ref="relicsCount"]');
      this._el.masteryChip = q('[data-ref="masteryChip"]');
      this._el.masteryCount = q('[data-ref="masteryCount"]');

      this._el.scoreVal = q('[data-ref="scoreVal"]');
      this._el.comboBadge = q('[data-ref="comboBadge"]');
      this._el.comboMult = q('[data-ref="comboMult"]');
      this._el.comboBar = q('[data-ref="comboBar"]');

      this._el.fullscreenBtn = q('[data-action="fullscreen"]');
      this._el.eagleBtn = q('[data-action="eagle"]');
      this._el.muteBtn = q('[data-action="mute"]');
      this._el.muteIcon = q('[data-ref="muteIcon"]');
      this._el.pauseBtn = q('[data-action="pause"]');

      this._el.callout = q('[data-ref="callout"]');
      this._el.calloutTitle = q('[data-ref="calloutTitle"]');
      this._el.calloutSub = q('[data-ref="calloutSub"]');

      this._el.promptWrap = q('[data-ref="promptWrap"]');
      this._el.promptText = q('[data-ref="promptText"]');

      this._el.joystickZone = q('[data-ref="joystickZone"]');
      this._el.joystickBase = q('[data-ref="joystickBase"]');
      this._el.joystickNub = q('[data-ref="joystickNub"]');
      this._el.touchActions = q('[data-ref="touchActions"]');
      this._el.touchSync = q('[data-ref="touchSync"]');
      this._el.touchVault = q('[data-ref="touchVault"]');
      this._el.touchJump = q('[data-ref="touchJump"]');

      this._el.pauseSeqSub = q('[data-ref="pauseSeqSub"]');
      this._el.completeSeqName = q('[data-ref="completeSeqName"]');
      this._el.completeGrade = q('[data-ref="completeGrade"]');
      this._el.completeScore = q('[data-ref="completeScore"]');
      this._el.completeMaxCombo = q('[data-ref="completeMaxCombo"]');
      this._el.completeFeathers = q('[data-ref="completeFeathers"]');
      this._el.completeMastery = q('[data-ref="completeMastery"]');
      this._el.nextSeqBtn = q('[data-action="next-seq"]');

      this._el.seqCards = Array.prototype.slice.call(this._root.querySelectorAll('[data-seq-idx]'));
      this._el.switchSeqBtns = Array.prototype.slice.call(this._root.querySelectorAll('[data-switch-seq]'));
      this._el.langBtns = Array.prototype.slice.call(this._root.querySelectorAll('[data-lang]'));
      this._el.codexItems = {};
      this._el.victoryTiles = {};

      var medNodes = this._root.querySelectorAll('[data-move-id]');
      for (var m = 0; m < medNodes.length; m++) {
        var mid = medNodes[m].getAttribute('data-move-id');
        this._medallions[mid] = medNodes[m];
      }
      var codexNodes = this._root.querySelectorAll('[data-codex-move]');
      for (var c = 0; c < codexNodes.length; c++) {
        this._el.codexItems[codexNodes[c].getAttribute('data-codex-move')] = codexNodes[c];
      }
      var vicNodes = this._root.querySelectorAll('[data-victory-move]');
      for (var v = 0; v < vicNodes.length; v++) {
        this._el.victoryTiles[vicNodes[v].getAttribute('data-victory-move')] = vicNodes[v];
      }

      this._bindEvents();
    }

    applyTranslations() {
      if (!this._root) return;
      var activeLang = _huGetLang();

      // 1. Sync active state on all language selector buttons (Title & Pause/Codex)
      if (this._el.langBtns) {
        for (var lb = 0; lb < this._el.langBtns.length; lb++) {
          var lBtn = this._el.langBtns[lb];
          var isAct = lBtn.getAttribute('data-lang') === activeLang;
          lBtn.classList.toggle('is-active', isAct);
          lBtn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        }
      }

      // 2. Retranslate static text nodes, aria-labels, and title tooltips
      var textNodes = this._root.querySelectorAll('[data-i18n]');
      for (var i = 0; i < textNodes.length; i++) {
        var key = textNodes[i].getAttribute('data-i18n');
        if (key) textNodes[i].textContent = _huT(key);
      }
      var ariaNodes = this._root.querySelectorAll('[data-i18n-aria]');
      for (var a = 0; a < ariaNodes.length; a++) {
        var aKey = ariaNodes[a].getAttribute('data-i18n-aria');
        if (aKey) ariaNodes[a].setAttribute('aria-label', _huT(aKey));
      }
      var titleNodes = this._root.querySelectorAll('[data-i18n-title]');
      for (var t = 0; t < titleNodes.length; t++) {
        var tKey = titleNodes[t].getAttribute('data-i18n-title');
        if (tKey) titleNodes[t].setAttribute('title', _huT(tKey));
      }

      // 3. Retranslate 8 parkour moves (universal names + localized Codex descriptions & aria labels)
      var order = _huGetMoveOrder();
      for (var m = 0; m < order.length; m++) {
        var id = order[m];
        var def = _huGetMoveDef(id);
        var mTxt = _huGetMoveText(id);
        var shortName = mTxt.shortName || _huShortNames[id] || def.name || id;
        var med = this._medallions[id];
        if (med) {
          med.setAttribute('aria-label', _huT('hud.moveKeyAria', { name: shortName, key: def.key || String(m + 1) }, shortName));
          var medName = med.querySelector('.ac-medallion-name');
          if (medName) medName.textContent = shortName;
        }
        var cNode = this._el.codexItems && this._el.codexItems[id];
        if (cNode) {
          var cName = cNode.querySelector('.ac-codex-name');
          var cDesc = cNode.querySelector('.ac-codex-desc');
          if (cName) cName.textContent = shortName;
          if (cDesc) cDesc.textContent = mTxt.description || def.description || '';
        }
        var vNode = this._el.victoryTiles && this._el.victoryTiles[id];
        if (vNode) {
          var vName = vNode.querySelector('.ac-mastery-tile-name');
          if (vName) vName.textContent = shortName;
        }
      }

      // 4. Retranslate 3 Sequence selector cards & Pause sequence switcher buttons
      var levels = _huGetLevels();
      if (this._el.seqCards) {
        for (var s = 0; s < this._el.seqCards.length; s++) {
          var card = this._el.seqCards[s];
          var lv = levels[s] || {};
          var lvTxt = _huGetLevelText(s, lv);
          var roman = lvTxt.roman || _huRomans[s] || String(s + 1);
          var rEl = card.querySelector('.ac-seq-roman');
          var tagEl = card.querySelector('.ac-seq-tag');
          var nEl = card.querySelector('.ac-seq-name');
          var dEl = card.querySelector('.ac-seq-desc');
          if (rEl) rEl.textContent = _huT('title.seqPrefix', { roman: roman }, 'SEQUENCE ' + roman);
          if (tagEl) tagEl.textContent = lvTxt.themeTag;
          if (nEl) nEl.textContent = lvTxt.shortTitle;
          if (dEl) dEl.textContent = lvTxt.subtitle || lv.subtitle || '';
        }
      }
      if (this._el.switchSeqBtns) {
        for (var b = 0; b < this._el.switchSeqBtns.length; b++) {
          var swLv = levels[b] || {};
          var swTxt = _huGetLevelText(b, swLv);
          this._el.switchSeqBtns[b].textContent = swTxt.shortTitle;
        }
      }

      // 5. Refresh Pause / Victory dynamic labels & reset HUD diff cache so live HUD updates immediately
      this._syncCodexAndVictory(this._lastState);

      this._prev.health = -1;
      this._prev.seqTitle = '';
      this._prev.masteryCount = -1;
      this._prev.promptKey = '';
      if (this._lastState) {
        this.update(this._lastState);
      } else if (this._el.seqLabel) {
        var initLv = _huGetLevelText(this._selectedLevel, levels[this._selectedLevel]);
        this._el.seqLabel.textContent = initLv.hudLabel;
        if (this._el.masteryCount) {
          this._el.masteryCount.textContent = _huT('hud.movesCount', { count: 0, total: order.length }, '0/' + order.length + ' MOVES');
        }
      }
    }

    _bindEvents() {
      var self = this;

      this._root.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;

        // Avoid keeping keyboard focus trapped on HUD buttons during gameplay
        if (btn.closest('[data-layer="hud"]')) {
          btn.blur();
        }

        // Move medallion click fallback (pointerdown already fires on frame 0)
        var moveId = btn.getAttribute('data-move-id');
        if (moveId) {
          if (Date.now() - (btn._lastPtrDownTs || 0) < 450) {
            return;
          }
          if (typeof self._cb.onMove === 'function') self._cb.onMove(moveId);
          return;
        }

        // Language selector buttons (Title Screen & Pause/Codex Modal)
        var langCode = btn.getAttribute('data-lang');
        if (langCode) {
          if (BC.I18N && typeof BC.I18N.setLang === 'function') {
            BC.I18N.setLang(langCode);
          }
          return;
        }

        // Sequence selector on title screen
        var seqIdxStr = btn.getAttribute('data-seq-idx');
        if (seqIdxStr !== null) {
          var idx = parseInt(seqIdxStr, 10) || 0;
          self._setSelectedLevel(idx);
          if (typeof self._cb.onSelectLevel === 'function') self._cb.onSelectLevel(idx);
          return;
        }

        // Sequence switcher in pause modal
        var switchIdxStr = btn.getAttribute('data-switch-seq');
        if (switchIdxStr !== null) {
          var sIdx = parseInt(switchIdxStr, 10) || 0;
          self._setSelectedLevel(sIdx);
          if (typeof self._cb.onSelectLevel === 'function') self._cb.onSelectLevel(sIdx);
          return;
        }

        var action = btn.getAttribute('data-action');
        switch (action) {
          case 'start':
            if (self._isTouchDevice()) {
              self._tryLockLandscape();
            }
            if (typeof self._cb.onStart === 'function') self._cb.onStart(self._selectedLevel);
            break;
          case 'install':
            if (typeof self._cb.onInstallApp === 'function') self._cb.onInstallApp();
            break;
          case 'resume':
            if (typeof self._cb.onResume === 'function') self._cb.onResume();
            break;
          case 'restart':
            if (typeof self._cb.onRestart === 'function') self._cb.onRestart();
            break;
          case 'next-seq': {
            var levels = _huGetLevels();
            var nextIdx = (self._selectedLevel + 1) % levels.length;
            self._setSelectedLevel(nextIdx);
            if (typeof self._cb.onStart === 'function') {
              self._cb.onStart(nextIdx);
            } else if (typeof self._cb.onSelectLevel === 'function') {
              self._cb.onSelectLevel(nextIdx);
            }
            break;
          }
          case 'title':
            if (BC.game && typeof BC.game.setScreen === 'function') {
              BC.game.setScreen('title');
            } else {
              self.showScreen('title', self._lastState);
            }
            break;
          case 'fullscreen':
            self._toggleFullscreen();
            break;
          case 'dismiss-rotate':
            self._portraitAllowed = true;
            if (self._root) self._root.setAttribute('data-portrait-allowed', 'true');
            if (self._el.rotateOverlay) self._el.rotateOverlay.classList.add('is-dismissed');
            break;
          case 'eagle':
            if (typeof self._cb.onToggleEagleVision === 'function') self._cb.onToggleEagleVision();
            break;
          case 'mute':
            if (typeof self._cb.onToggleMute === 'function') self._cb.onToggleMute();
            break;
          case 'pause':
            if (typeof self._cb.onTogglePause === 'function') {
              self._cb.onTogglePause();
            } else if (typeof self._cb.onPause === 'function') {
              self._cb.onPause();
            } else if (BC.game && typeof BC.game.setScreen === 'function') {
              BC.game.setScreen('pause');
            } else {
              self.showScreen('pause', self._lastState);
            }
            break;
          case 'prompt':
            if (self._el.promptWrap && self._el.promptWrap.getAttribute('data-mode') === 'viewpoint') {
              if (typeof self._cb.onSynchronize === 'function') self._cb.onSynchronize();
            } else if (typeof self._cb.onMove === 'function') {
              self._cb.onMove('kong');
            }
            break;
          default:
            break;
        }
      });

      // Instant frame-0 pointerdown triggers for all 8 Parkour Move Medallions
      // Works simultaneously with Left-Thumb Virtual Joystick without ever dropping movement
      var medNodes = this._root.querySelectorAll('[data-move-id]');
      for (var m = 0; m < medNodes.length; m++) {
        (function (med) {
          var mId = med.getAttribute('data-move-id');
          var clearPress = function () {
            med.classList.remove('is-pressed');
          };
          med.addEventListener('pointerdown', function (ev) {
            if (ev.pointerType === 'mouse' && ev.button !== 0) return;
            ev.preventDefault();
            ev.stopPropagation();
            med._lastPtrDownTs = Date.now();
            med.classList.add('is-pressed');
            if (typeof med.blur === 'function') med.blur();
            if (typeof self._cb.onMove === 'function') self._cb.onMove(mId);
          });
          med.addEventListener('pointerup', clearPress);
          med.addEventListener('pointercancel', clearPress);
          med.addEventListener('pointerleave', clearPress);
          med.addEventListener('lostpointercapture', clearPress);
          self._touchBtnReleaseFns.push(clearPress);
        })(medNodes[m]);
      }

      // Independent Multi-Touch Virtual Analog Joystick (Left Thumb)
      this._bindJoystickEvents();

      // Right-Thumb Primary Action Buttons (Jump, Vault, Contextual Sync)
      var touchBtns = this._root.querySelectorAll('[data-touch]');
      for (var t = 0; t < touchBtns.length; t++) {
        (function (tb) {
          var act = tb.getAttribute('data-touch');
          var activePtrId = null;
          var setPressed = function (pressed) {
            tb.classList.toggle('is-pressed', pressed);
            if (act === 'jump') {
              self._jumpBtnDown = pressed;
              self._emitJumpState();
            } else if (typeof self._cb.onTouchInput === 'function') {
              self._cb.onTouchInput(act, pressed);
            }
          };
          var release = function (ev) {
            if (activePtrId === null) return;
            if (ev && typeof ev.pointerId === 'number' && ev.pointerId !== activePtrId) return;
            activePtrId = null;
            setPressed(false);
          };
          tb.addEventListener('pointerdown', function (ev) {
            if (ev.pointerType === 'mouse' && ev.button !== 0) return;
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof tb.blur === 'function') tb.blur();
            activePtrId = ev.pointerId;
            if (tb.setPointerCapture) {
              try { tb.setPointerCapture(ev.pointerId); } catch (e) {}
            }
            setPressed(true);
          });
          tb.addEventListener('pointerup', release);
          tb.addEventListener('pointercancel', release);
          tb.addEventListener('lostpointercapture', release);
          self._touchBtnReleaseFns.push(function () {
            if (activePtrId !== null || tb.classList.contains('is-pressed')) {
              activePtrId = null;
              setPressed(false);
            }
          });
        })(touchBtns[t]);
      }

      // Sync fullscreen button visual state
      if (typeof document !== 'undefined') {
        var onFsChange = function () { self._syncFullscreenBtn(); };
        document.addEventListener('fullscreenchange', onFsChange);
        document.addEventListener('webkitfullscreenchange', onFsChange);
      }
    }

    _isTouchDevice() {
      if (typeof window === 'undefined') return false;
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
      return 'ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
    }

    _tryLockLandscape() {
      try {
        var ori = typeof screen !== 'undefined' ? screen.orientation : null;
        if (ori && typeof ori.lock === 'function') {
          var p = ori.lock('landscape');
          if (p && typeof p.catch === 'function') {
            p.catch(function () {});
          }
        }
      } catch (e) {}
    }

    _toggleFullscreen() {
      if (typeof document === 'undefined') return;
      try {
        var docEl = document.documentElement;
        var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
        if (!isFs) {
          var req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
          if (typeof req === 'function') {
            var p = req.call(docEl);
            if (p && typeof p.catch === 'function') {
              p.catch(function () {});
            }
          }
          if (this._isTouchDevice()) {
            this._tryLockLandscape();
          }
        } else {
          var ex = document.exitFullscreen || document.webkitExitFullscreen;
          if (typeof ex === 'function') {
            var ep = ex.call(document);
            if (ep && typeof ep.catch === 'function') {
              ep.catch(function () {});
            }
          }
        }
      } catch (e) {}
    }

    _syncFullscreenBtn() {
      if (!this._el.fullscreenBtn || typeof document === 'undefined') return;
      var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      this._el.fullscreenBtn.classList.toggle('is-active', isFs);
      this._el.fullscreenBtn.setAttribute('aria-pressed', isFs ? 'true' : 'false');
    }

    _emitJumpState() {
      var wantJump = !!(this._jumpBtnDown || this._joyState.up);
      if (wantJump !== !!this._jumpEmitted) {
        this._jumpEmitted = wantJump;
        if (typeof this._cb.onTouchInput === 'function') {
          this._cb.onTouchInput('jump', wantJump);
        }
      }
    }

    _bindJoystickEvents() {
      var self = this;
      var zone = this._el.joystickZone;
      var base = this._el.joystickBase;
      if (!zone || !base) return;

      var lastMoveEvent = null;

      var onMove = function (ev) {
        if (self._joyPointerId === null || ev.pointerId !== self._joyPointerId) return;
        if (ev === lastMoveEvent) return;
        lastMoveEvent = ev;
        if (ev.cancelable) ev.preventDefault();
        self._updateJoystickFromPoint(ev.clientX, ev.clientY);
      };

      var onEnd = function (ev) {
        if (self._joyPointerId === null || ev.pointerId !== self._joyPointerId) return;
        self._resetJoystick();
      };

      zone.addEventListener('pointerdown', function (ev) {
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        if (self._joyPointerId !== null && self._joyPointerId !== ev.pointerId) return;
        ev.preventDefault();
        ev.stopPropagation();

        self._joyPointerId = ev.pointerId;
        if (zone.setPointerCapture) {
          try { zone.setPointerCapture(ev.pointerId); } catch (e) {}
        }

        var rect = base.getBoundingClientRect();
        var radius = rect.width > 0 ? rect.width * 0.5 : 54;
        self._joyCenter = {
          x: rect.left + radius,
          y: rect.top + (rect.height > 0 ? rect.height * 0.5 : radius),
          maxR: Math.max(24, radius * 0.66)
        };

        zone.classList.add('is-active');
        base.classList.add('is-active');
        self._updateJoystickFromPoint(ev.clientX, ev.clientY);
      });

      zone.addEventListener('pointermove', onMove);
      zone.addEventListener('pointerup', onEnd);
      zone.addEventListener('pointercancel', onEnd);
      zone.addEventListener('lostpointercapture', onEnd);

      if (typeof window !== 'undefined') {
        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', onEnd);
        window.addEventListener('pointercancel', onEnd);
      }
    }

    _updateJoystickFromPoint(clientX, clientY) {
      var base = this._el.joystickBase;
      var nub = this._el.joystickNub;
      var dx = clientX - this._joyCenter.x;
      var dy = clientY - this._joyCenter.y;
      var maxR = this._joyCenter.maxR || 34;
      var dist = Math.hypot(dx, dy);

      var cx = dx;
      var cy = dy;
      if (dist > maxR && dist > 0) {
        var scale = maxR / dist;
        cx = dx * scale;
        cy = dy * scale;
      }

      var nx = maxR > 0 ? cx / maxR : 0;
      var ny = maxR > 0 ? cy / maxR : 0;

      if (nub) {
        nub.style.transform = 'translate3d(' + cx.toFixed(1) + 'px, ' + cy.toFixed(1) + 'px, 0)';
      }

      var deadX = Math.max(10, maxR * 0.30);
      var wantLeft = dx < -deadX;
      var wantRight = dx > deadX;
      var wantUp = dy < -Math.max(30, maxR * 0.88) && Math.abs(dy) > Math.abs(dx) * 1.15;

      if (base) {
        base.classList.toggle('is-left', wantLeft);
        base.classList.toggle('is-right', wantRight);
        base.classList.toggle('is-up', wantUp);
      }

      if (wantLeft !== this._joyState.left) {
        this._joyState.left = wantLeft;
        if (typeof this._cb.onTouchInput === 'function') {
          this._cb.onTouchInput('left', wantLeft);
        }
      }
      if (wantRight !== this._joyState.right) {
        this._joyState.right = wantRight;
        if (typeof this._cb.onTouchInput === 'function') {
          this._cb.onTouchInput('right', wantRight);
        }
      }
      if (wantUp !== this._joyState.up) {
        this._joyState.up = wantUp;
        this._emitJumpState();
      }
      if (typeof this._cb.onJoystick === 'function') {
        this._cb.onJoystick(nx, ny);
      }
    }

    _resetJoystick() {
      var hadAny = this._joyPointerId !== null || this._joyState.left || this._joyState.right || this._joyState.up;
      this._joyPointerId = null;

      if (this._el.joystickZone) {
        this._el.joystickZone.classList.remove('is-active');
      }
      if (this._el.joystickBase) {
        this._el.joystickBase.classList.remove('is-active', 'is-left', 'is-right', 'is-up');
      }
      if (this._el.joystickNub) {
        this._el.joystickNub.style.transform = 'translate3d(0px, 0px, 0)';
      }

      if (this._joyState.left) {
        this._joyState.left = false;
        if (typeof this._cb.onTouchInput === 'function') this._cb.onTouchInput('left', false);
      }
      if (this._joyState.right) {
        this._joyState.right = false;
        if (typeof this._cb.onTouchInput === 'function') this._cb.onTouchInput('right', false);
      }
      if (this._joyState.up) {
        this._joyState.up = false;
        this._emitJumpState();
      }
      if (hadAny && typeof this._cb.onJoystick === 'function') {
        this._cb.onJoystick(0, 0);
      }
    }

    resetTouchControls() {
      this._resetJoystick();
      if (this._touchBtnReleaseFns) {
        for (var i = 0; i < this._touchBtnReleaseFns.length; i++) {
          this._touchBtnReleaseFns[i]();
        }
      }
    }

    _setSelectedLevel(idx) {
      this._selectedLevel = idx;
      if (!this._el.seqCards) return;
      for (var i = 0; i < this._el.seqCards.length; i++) {
        var isSel = i === idx;
        this._el.seqCards[i].classList.toggle('is-selected', isSel);
        this._el.seqCards[i].setAttribute('aria-pressed', isSel ? 'true' : 'false');
      }
      if (this._el.switchSeqBtns) {
        for (var j = 0; j < this._el.switchSeqBtns.length; j++) {
          this._el.switchSeqBtns[j].classList.toggle('is-current', j === idx);
        }
      }
    }

    _syncCodexAndVictory(data) {
      var st = data || this._lastState || {};
      var stats = st.stats || {};
      var level = st.level || null;
      var levels = _huGetLevels();
      var lvlIdx = typeof st.levelIndex === 'number'
        ? st.levelIndex
        : (level && typeof level.index === 'number' ? level.index : this._selectedLevel);
      this._setSelectedLevel(lvlIdx);

      var activeLevel = level || levels[lvlIdx] || levels[0];
      var lvTxt = _huGetLevelText(lvlIdx, activeLevel);
      var seqName = lvTxt.name || (activeLevel && activeLevel.name) || ('Sequence ' + (_huRomans[lvlIdx] || (lvlIdx + 1)));

      if (this._el.pauseSeqSub) {
        this._el.pauseSeqSub.textContent = _huT('pause.sub', { sequence: seqName.toUpperCase() }, 'MEMORY PAUSED · ' + seqName.toUpperCase());
      }

      var order = _huGetMoveOrder();
      var masteredSrc = stats.movesMastered || stats.masteredMoves || null;
      var masteredCount = typeof stats.movesMasteredCount === 'number'
        ? stats.movesMasteredCount
        : _huCountMastered(masteredSrc, order);

      var masteredLabel = _huT('victory.mastered', null, 'MASTERED');
      var unperformedLabel = _huT('victory.unperformed', null, 'UNPERFORMED');

      // Update Codex mastered markers
      for (var i = 0; i < order.length; i++) {
        var id = order[i];
        var done = _huHasMastered(masteredSrc, id);
        var cNode = this._el.codexItems[id];
        if (cNode) cNode.classList.toggle('is-mastered', done);
        var vNode = this._el.victoryTiles[id];
        if (vNode) {
          vNode.classList.toggle('is-mastered', done);
          var stateEl = vNode.querySelector('.ac-mastery-tile-state');
          if (stateEl) stateEl.textContent = done ? masteredLabel : unperformedLabel;
        }
      }

      // Populate Victory screen stats
      if (this._el.completeSeqName) {
        this._el.completeSeqName.textContent = seqName.toUpperCase();
      }
      if (this._el.completeGrade) {
        this._el.completeGrade.textContent = _huComputeGrade(stats, masteredCount);
      }
      if (this._el.completeScore) {
        this._el.completeScore.textContent = _huFormatScore(stats.score || 0);
      }
      if (this._el.completeMaxCombo) {
        var maxCombo = stats.maxCombo || 0;
        var maxMult = Math.max(1, 1 + Math.min(4, maxCombo * 0.5));
        this._el.completeMaxCombo.textContent = '×' + maxMult.toFixed(1);
      }
      if (this._el.completeFeathers) {
        var relCol = stats.relicsCollected != null ? stats.relicsCollected : 0;
        var relTot = stats.relicsTotal != null ? stats.relicsTotal : (activeLevel && activeLevel.relics ? activeLevel.relics.length : 0);
        this._el.completeFeathers.textContent = relCol + ' / ' + relTot;
      }
      if (this._el.completeMastery) {
        this._el.completeMastery.textContent = masteredCount + ' / ' + order.length;
      }
      if (this._el.nextSeqBtn) {
        var hasNext = lvlIdx + 1 < levels.length;
        this._el.nextSeqBtn.classList.toggle('ac-hidden', !hasNext);
      }
    }

    setInstallAvailable(available) {
      if (this._el.installBtn) {
        this._el.installBtn.classList.toggle('ac-hidden', !available);
      }
    }

    showScreen(name, data) {
      this._screen = name || 'title';
      if (data) this._lastState = data;
      if (!this._root) return;

      var isTitle = this._screen === 'title';
      var isPlaying = this._screen === 'playing';
      var isPause = this._screen === 'pause';
      var isComplete = this._screen === 'complete';

      this._root.setAttribute('data-screen-mode', this._screen);

      if (this._el.titleScreen) {
        this._el.titleScreen.classList.toggle('ac-hidden', !isTitle);
        this._el.titleScreen.inert = !isTitle;
      }
      if (this._el.pauseScreen) {
        this._el.pauseScreen.classList.toggle('ac-hidden', !isPause);
        this._el.pauseScreen.inert = !isPause;
      }
      if (this._el.completeScreen) {
        this._el.completeScreen.classList.toggle('ac-hidden', !isComplete);
        this._el.completeScreen.inert = !isComplete;
      }
      if (this._el.hudLayer) {
        this._el.hudLayer.classList.toggle('is-dimmed', isTitle);
        this._el.hudLayer.inert = !isPlaying;
      }
      if (this._el.rotateOverlay) {
        this._el.rotateOverlay.setAttribute('data-active-play', isPlaying ? 'true' : 'false');
      }
      if (!isPlaying) {
        this.resetTouchControls();
      }

      if (data && typeof data.selectedLevel === 'number') {
        this._setSelectedLevel(data.selectedLevel);
      } else if (data && typeof data.levelIndex === 'number') {
        this._setSelectedLevel(data.levelIndex);
      }

      if (isPause || isComplete) {
        this._syncCodexAndVictory(data || this._lastState);
      }
      if (data) {
        this.update(data);
      }
    }

    showCallout(title, subtitle, accent) {
      if (!this._el.callout) return;
      if (this._calloutFadeTimer) {
        clearTimeout(this._calloutFadeTimer);
        this._calloutFadeTimer = null;
      }
      if (this._calloutHideTimer) {
        clearTimeout(this._calloutHideTimer);
        this._calloutHideTimer = null;
      }

      var box = this._el.callout;
      box.setAttribute('data-accent', _huNormalizeAccent(accent));
      this._el.calloutTitle.textContent = title ? String(title) : '';
      this._el.calloutSub.textContent = subtitle ? String(subtitle) : '';
      this._el.calloutSub.classList.toggle('ac-hidden', !subtitle);

      box.classList.remove('is-visible', 'is-fading');
      // Force lightweight animation restart on the isolated callout node only on discrete events
      void box.offsetWidth;
      box.classList.add('is-visible');

      var self = this;
      this._calloutFadeTimer = setTimeout(function () {
        if (self._el.callout) {
          self._el.callout.classList.add('is-fading');
        }
      }, 1750);

      this._calloutHideTimer = setTimeout(function () {
        if (self._el.callout) {
          self._el.callout.classList.remove('is-visible', 'is-fading');
        }
      }, 2150);
    }

    update(state) {
      if (!state || !this._root) return;
      this._lastState = state;

      var p = state.player || {};
      var stats = state.stats || {};
      var level = state.level || null;
      var prev = this._prev;

      // 1. Animus Sync Diamonds (health / sync)
      var maxHealth = typeof p.maxHealth === 'number' ? p.maxHealth : (typeof p.maxSync === 'number' ? p.maxSync : 5);
      var health = typeof p.health === 'number' ? p.health : (typeof p.sync === 'number' ? p.sync : maxHealth);
      if (health !== prev.health || maxHealth !== prev.maxHealth) {
        prev.health = health;
        prev.maxHealth = maxHealth;
        var pips = this._el.syncPips;
        for (var i = 0; i < pips.length; i++) {
          pips[i].classList.toggle('is-filled', i < health);
        }
        this._el.syncDiamonds.classList.toggle('is-low', health <= 2);
        this._el.syncDiamonds.setAttribute(
          'aria-label',
          _huT('hud.syncAria', { health: health, max: maxHealth }, 'Animus Sync ' + health + ' of ' + maxHealth)
        );
      }

      // 2. Sequence Title Label
      var lvlIdx = typeof state.levelIndex === 'number' ? state.levelIndex : (level && typeof level.index === 'number' ? level.index : 0);
      var lvTxt = _huGetLevelText(lvlIdx, level);
      var seqTitle = lvTxt.hudLabel || ('SEQ ' + (_huRomans[lvlIdx] || (lvlIdx + 1)));
      if (seqTitle !== prev.seqTitle) {
        prev.seqTitle = seqTitle;
        this._el.seqLabel.textContent = seqTitle;
      }

      // 3. Relics / Golden Feathers Counter
      var relCol = stats.relicsCollected != null ? stats.relicsCollected : 0;
      var relTot = stats.relicsTotal != null ? stats.relicsTotal : (level && level.relics ? level.relics.length : 0);
      var relicsText = relCol + ' / ' + relTot;
      if (relicsText !== prev.relicsText) {
        prev.relicsText = relicsText;
        this._el.relicsCount.textContent = relicsText;
      }

      // 4. Score & Combo Multiplier + Combo Decay Bar
      var score = Math.round(stats.score || 0);
      if (score !== prev.score) {
        prev.score = score;
        this._el.scoreVal.textContent = _huFormatScore(score);
      }

      var combo = stats.combo || 0;
      var mult = typeof stats.multiplier === 'number' ? stats.multiplier : (1 + Math.min(4, combo * 0.5));
      var multText = '×' + mult.toFixed(1);
      if (multText !== prev.multText || combo !== prev.combo) {
        var grew = combo > prev.combo && combo > 0;
        prev.multText = multText;
        prev.combo = combo;
        this._el.comboMult.textContent = multText;
        this._el.comboBadge.classList.toggle('is-hot', combo > 0);
        this._el.comboBadge.classList.toggle('is-max', mult >= 3.0);
        if (grew) {
          this._el.comboBadge.classList.remove('is-pop');
          void this._el.comboBadge.offsetWidth;
          this._el.comboBadge.classList.add('is-pop');
        }
      }

      var comboRatio = typeof stats.comboRatio === 'number'
        ? stats.comboRatio
        : (stats.comboTimer && BC.CFG && BC.CFG.COMBO_WINDOW ? stats.comboTimer / BC.CFG.COMBO_WINDOW : 0);
      var pctQuant = Math.round(Math.max(0, Math.min(1, comboRatio)) * 50) / 50;
      if (pctQuant !== prev.comboPct) {
        prev.comboPct = pctQuant;
        this._el.comboBar.style.setProperty('--combo-pct', String(pctQuant));
      }

      // 5. Eagle Vision & Mute Icon Button States
      var evActive = !!(p.eagleVisionActive || (typeof p.eagleVision === 'number' && p.eagleVision > 0.25));
      if (evActive !== prev.eagleVision) {
        prev.eagleVision = evActive;
        this._root.setAttribute('data-eagle-vision', evActive ? 'true' : 'false');
        this._el.eagleBtn.classList.toggle('is-active', evActive);
        this._el.eagleBtn.setAttribute('aria-pressed', evActive ? 'true' : 'false');
      }

      var isMuted = !!state.muted;
      if (isMuted !== prev.muted) {
        prev.muted = isMuted;
        this._el.muteBtn.classList.toggle('is-muted', isMuted);
        this._el.muteBtn.setAttribute('aria-pressed', isMuted ? 'true' : 'false');
        this._el.muteIcon.innerHTML = isMuted ? _huSoundOffSvg() : _huSoundOnSvg();
      }

      // 6. 8-Move Mastery Bitmask & Active / Vault-Ready Medallion Highlights
      var order = _huGetMoveOrder();
      var masteredSrc = stats.movesMastered || stats.masteredMoves || null;
      var mask = 0;
      var masteredCount = 0;
      for (var k = 0; k < order.length; k++) {
        if (_huHasMastered(masteredSrc, order[k])) {
          mask |= (1 << k);
          masteredCount++;
        }
      }

      if (mask !== prev.masteredMask) {
        prev.masteredMask = mask;
        for (var j = 0; j < order.length; j++) {
          var med = this._medallions[order[j]];
          if (med) med.classList.toggle('is-mastered', !!(mask & (1 << j)));
        }
      }

      if (masteredCount !== prev.masteryCount) {
        prev.masteryCount = masteredCount;
        this._el.masteryCount.textContent = _huT(
          'hud.movesCount',
          { count: masteredCount, total: order.length },
          masteredCount + '/' + order.length + ' MOVES'
        );
        this._el.masteryChip.classList.toggle('is-complete', masteredCount >= order.length);
      }

      var activeMove = (p.activeMove && this._medallions[p.activeMove])
        ? p.activeMove
        : (p.state && this._medallions[p.state] ? p.state : '');
      if (activeMove !== prev.activeMove) {
        if (prev.activeMove && this._medallions[prev.activeMove]) {
          this._medallions[prev.activeMove].classList.remove('is-active');
        }
        prev.activeMove = activeMove;
        if (activeMove && this._medallions[activeMove]) {
          this._medallions[activeMove].classList.add('is-active');
        }
      }

      var hasNearVault = !!p.nearVault;
      if (hasNearVault !== prev.nearVault) {
        prev.nearVault = hasNearVault;
        for (var vid in _huVaultMoveIds) {
          if (Object.prototype.hasOwnProperty.call(_huVaultMoveIds, vid) && this._medallions[vid]) {
            this._medallions[vid].classList.toggle('is-vault-ready', hasNearVault);
          }
        }
        if (this._el.touchVault) {
          this._el.touchVault.classList.toggle('is-ready', hasNearVault);
        }
      }

      // 7. Contextual Diegetic Prompt Pill & Right-Thumb SYNC highlight
      var hidePrompt = p.state === 'leap_of_faith' || p.state === 'hay_land' || p.state === 'synchronize';
      var nearViewpoint = !hidePrompt && !!p.nearViewpoint;
      var vpSynced = !!(p.viewpointSynced || (level && level.viewpoint && level.viewpoint.synced));

      if (nearViewpoint !== prev.nearViewpoint || vpSynced !== prev.vpSynced) {
        prev.nearViewpoint = nearViewpoint;
        prev.vpSynced = vpSynced;
        if (this._el.touchSync) {
          this._el.touchSync.classList.toggle('is-ready', nearViewpoint && !vpSynced);
          this._el.touchSync.classList.toggle('is-synced', nearViewpoint && vpSynced);
        }
      }

      var promptKey = '';
      var promptMode = 'vault';
      var promptText = '';

      if (nearViewpoint) {
        promptMode = 'viewpoint';
        if (vpSynced) {
          promptKey = 'vp-leap';
          promptText = _huT('prompt.leapReady', null, 'Synchronized · Dive Forward for Leap of Faith');
        } else {
          promptKey = 'vp-sync';
          promptText = _huT('prompt.syncViewpoint', null, 'Press [F] to Synchronize · Leap of Faith');
        }
      } else if (!hidePrompt && hasNearVault) {
        var pref = p.nearVault && p.nearVault.preferred ? String(p.nearVault.preferred).toLowerCase() : '';
        promptMode = 'vault';
        promptKey = 'vault-' + pref;
        promptText = _huT('prompt.vaultReady', null, 'Vault Ready: [4] Kong · [8] Thief · [5] Reverse');
      }

      if (promptKey !== prev.promptKey) {
        prev.promptKey = promptKey;
        if (promptKey) {
          this._el.promptWrap.setAttribute('data-mode', promptMode);
          this._el.promptText.textContent = promptText;
          this._el.promptWrap.classList.add('is-visible');
        } else {
          this._el.promptWrap.classList.remove('is-visible');
        }
      }
    }
  }

  BC.HUD = AnimusHUD;
})();

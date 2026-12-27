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

  function _huShortLevelCardTitle(lvl, idx) {
    var roman = _huRomans[idx] || String(idx + 1);
    var themeLabel = _huThemeLabels[lvl.theme] || '';
    if (themeLabel) return roman + ' · ' + themeLabel;
    var raw = String(lvl.name || ('Sequence ' + roman));
    return raw.replace(/^Sequence\s+[IVX]+:\s*/i, roman + ' · ');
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
        promptKey: '',
        masteredMask: -1
      };

      this._el = {};
      this._medallions = {};

      if (this._root && typeof document !== 'undefined') {
        this._buildDOM();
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
        var shortName = _huShortNames[id] || def.name || id;
        var keyText = _huEscapeHtml(def.key || String(i + 1));
        var altText = def.altKey ? ' / ' + _huEscapeHtml(def.altKey) : '';

        ribbonHtml +=
          '<button type="button" class="ac-medallion" data-move-id="' + _huEscapeHtml(id) + '" aria-label="' + _huEscapeHtml(shortName) + ' (Key ' + keyText + ')">' +
            '<span class="ac-medallion-inner">' +
              '<span class="ac-medallion-key">' + keyText + '</span>' +
              '<span class="ac-medallion-pip" aria-hidden="true"></span>' +
              '<span class="ac-medallion-icon">' + _huSpriteSvg('getMoveIconSvg', id, _huFallbackMoveSvg) + '</span>' +
              '<span class="ac-medallion-name">' + _huEscapeHtml(shortName) + '</span>' +
            '</span>' +
          '</button>';

        showcaseHtml +=
          '<div class="ac-showcase-item">' +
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
              '<div class="ac-codex-desc">' + _huEscapeHtml(def.description || def.creedTitle || '') + '</div>' +
            '</div>' +
          '</div>';

        victoryMasteryHtml +=
          '<div class="ac-mastery-tile" data-victory-move="' + _huEscapeHtml(id) + '">' +
            '<span class="ac-mastery-tile-icon">' + _huSpriteSvg('getMoveIconSvg', id, _huFallbackMoveSvg) + '</span>' +
            '<div class="ac-mastery-tile-meta">' +
              '<span class="ac-mastery-tile-name">' + _huEscapeHtml(shortName) + '</span>' +
              '<span class="ac-mastery-tile-state">Unperformed</span>' +
            '</div>' +
          '</div>';
      }

      // Build 3 sequence selector cards + pause mini-switcher
      var seqCardsHtml = '';
      var seqSwitchHtml = '';
      for (var s = 0; s < levels.length; s++) {
        var lv = levels[s];
        var roman = _huRomans[s] || String(s + 1);
        var cardTitle = _huShortLevelCardTitle(lv, s);
        var themeTag = _huThemeLabels[lv.theme] || 'Sequence';
        var selectedCls = s === this._selectedLevel ? ' is-selected' : '';
        seqCardsHtml +=
          '<button type="button" class="ac-seq-card' + selectedCls + '" data-seq-idx="' + s + '" aria-pressed="' + (s === this._selectedLevel ? 'true' : 'false') + '">' +
            '<span class="ac-seq-card-inner">' +
              '<span class="ac-seq-head">' +
                '<span class="ac-seq-roman">SEQUENCE ' + _huEscapeHtml(roman) + '</span>' +
                '<span class="ac-seq-tag">' + _huEscapeHtml(themeTag) + '</span>' +
              '</span>' +
              '<span class="ac-seq-name">' + _huEscapeHtml(cardTitle) + '</span>' +
              '<span class="ac-seq-desc">' + _huEscapeHtml(lv.subtitle || '') + '</span>' +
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
                    '<span class="ac-sync-label">SYNC</span>' +
                    '<div class="ac-sync-diamonds" data-ref="syncDiamonds" role="img" aria-label="Animus Sync 5 of 5">' +
                      syncPipsHtml +
                    '</div>' +
                  '</div>' +
                  '<span class="ac-seq-label" data-ref="seqLabel">SEQ I · DAWN CANOPY</span>' +
                '</div>' +
                '<div class="ac-status-bottom-row">' +
                  '<span class="ac-metric-chip" title="Golden Eagle Feathers">' +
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
                    '<span class="ac-score-kicker">FLOW SCORE</span>' +
                    '<span class="ac-score-val" data-ref="scoreVal">0</span>' +
                  '</div>' +
                  '<div class="ac-combo-badge" data-ref="comboBadge">' +
                    '<span class="ac-combo-mult" data-ref="comboMult">×1.0</span>' +
                    '<span class="ac-combo-sub">SYNC</span>' +
                  '</div>' +
                  '<div class="ac-combo-bar" aria-hidden="true"><div class="ac-combo-bar-fill" data-ref="comboBar"></div></div>' +
                '</div>' +
              '</div>' +

              '<div class="ac-tool-buttons">' +
                '<button type="button" class="ac-tool-btn" data-action="eagle" aria-label="Toggle Eagle Vision (E)" aria-pressed="false">' +
                  '<span class="ac-tool-btn-inner">' + eagleSvg + '<span class="ac-tool-key">E</span></span>' +
                '</button>' +
                '<button type="button" class="ac-tool-btn" data-action="mute" aria-label="Toggle Audio Mute (M)" aria-pressed="false">' +
                  '<span class="ac-tool-btn-inner"><span data-ref="muteIcon">' + _huSoundOnSvg() + '</span><span class="ac-tool-key">M</span></span>' +
                '</button>' +
                '<button type="button" class="ac-tool-btn" data-action="pause" aria-label="Open Animus Codex and Pause (P)">' +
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

          // Compact Mobile Touch Controls (shown only on touch / <720px)
          '<div class="ac-touch-controls" aria-label="Touch Controls">' +
            '<div class="ac-touch-group">' +
              '<button type="button" class="ac-touch-btn" data-touch="left" aria-label="Move Left">' + _huChevronSvg('left') + '</button>' +
              '<button type="button" class="ac-touch-btn" data-touch="right" aria-label="Move Right">' + _huChevronSvg('right') + '</button>' +
            '</div>' +
            '<div class="ac-touch-group">' +
              '<button type="button" class="ac-touch-btn" data-touch="vault" aria-label="Smart Vault">VLT</button>' +
              '<button type="button" class="ac-touch-btn" data-touch="sync" aria-label="Synchronize">SYNC</button>' +
              '<button type="button" class="ac-touch-btn" data-touch="jump" aria-label="Jump">' + _huChevronSvg('up') + '</button>' +
            '</div>' +
          '</div>' +

          // Bottom 8-Move Parkour Ribbon
          '<nav class="ac-dock-container" aria-label="Parkour Moves">' +
            '<div class="ac-move-ribbon" data-ref="moveRibbon">' +
              ribbonHtml +
            '</div>' +
          '</nav>' +
        '</div>' +

        // ==================== TITLE SCREEN OVERLAY ====================
        '<section class="ac-overlay ac-title-overlay" data-screen="title" aria-label="Title Screen">' +
          '<div class="ac-bevel ac-title-card">' +
            '<div class="ac-bevel-body ac-title-body">' +
              '<div class="ac-title-hero">' +
                '<div class="ac-crest-emblem">' + titleCrestSvg + '</div>' +
                '<h1 class="ac-main-title">CREED OF THE CANOPY</h1>' +
                '<div class="ac-subtitle-rule">' +
                  '<span class="ac-subtitle-line" aria-hidden="true"></span>' +
                  '<span class="ac-subtitle-text">BABUINO · ANIMUS SEQUENCE</span>' +
                  '<span class="ac-subtitle-line is-right" aria-hidden="true"></span>' +
                '</div>' +
              '</div>' +

              '<div class="ac-seq-grid" role="group" aria-label="Select Sequence">' +
                seqCardsHtml +
              '</div>' +

              '<div class="ac-showcase-wrap">' +
                '<div class="ac-showcase-kicker">8-MOVE ASSASSIN PARKOUR REPERTOIRE</div>' +
                '<div class="ac-showcase-strip">' +
                  showcaseHtml +
                '</div>' +
              '</div>' +

              '<div class="ac-cta-row">' +
                '<button type="button" class="ac-btn-primary" data-action="start">' +
                  '<span class="ac-btn-primary-inner">ENTER THE ANIMUS</span>' +
                '</button>' +
              '</div>' +

              '<div class="ac-controls-hint">' +
                '<span><kbd class="ac-kbd">A / D</kbd>Run</span>' +
                '<span><kbd class="ac-kbd">SPACE</kbd>Jump &amp; Wall-Kick</span>' +
                '<span><kbd class="ac-kbd">1–8</kbd>Parkour Moves</span>' +
                '<span><kbd class="ac-kbd">SHIFT</kbd>Smart Vault</span>' +
                '<span><kbd class="ac-kbd">E</kbd>Eagle Vision</span>' +
                '<span><kbd class="ac-kbd">F</kbd>Synchronize</span>' +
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
                    '<h2 class="ac-modal-title" id="ac-codex-heading">ANIMUS CODEX</h2>' +
                    '<div class="ac-modal-sub" data-ref="pauseSeqSub">MEMORY PAUSED · SEQUENCE I</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +

              '<div class="ac-codex-grid" data-ref="codexGrid">' +
                codexHtml +
              '</div>' +

              '<div class="ac-controls-hint">' +
                '<span><kbd class="ac-kbd">A / D</kbd>Run</span>' +
                '<span><kbd class="ac-kbd">SPACE / W</kbd>Jump</span>' +
                '<span><kbd class="ac-kbd">SHIFT / V</kbd>Smart Vault</span>' +
                '<span><kbd class="ac-kbd">E</kbd>Eagle Vision</span>' +
                '<span><kbd class="ac-kbd">F</kbd>Synchronize</span>' +
                '<span><kbd class="ac-kbd">M</kbd>Mute</span>' +
                '<span><kbd class="ac-kbd">BACKSPACE</kbd>Restart</span>' +
              '</div>' +

              '<div class="ac-seq-switch-bar">' +
                '<span class="ac-seq-switch-label">Switch Sequence:</span>' +
                seqSwitchHtml +
              '</div>' +

              '<div class="ac-cta-row">' +
                '<button type="button" class="ac-btn-primary" data-action="resume">' +
                  '<span class="ac-btn-primary-inner">RESUME MEMORY</span>' +
                '</button>' +
                '<button type="button" class="ac-btn-secondary" data-action="restart">' +
                  '<span class="ac-btn-secondary-inner">RESTART SEQUENCE</span>' +
                '</button>' +
                '<button type="button" class="ac-btn-secondary" data-action="title">' +
                  '<span class="ac-btn-secondary-inner">TITLE SCREEN</span>' +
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
                    '<h2 class="ac-modal-title" id="ac-complete-heading">SEQUENCE SYNCHRONIZED</h2>' +
                    '<div class="ac-modal-sub" data-ref="completeSeqName">SEQUENCE I · DAWN OF THE CANOPY</div>' +
                  '</div>' +
                '</div>' +
                '<div class="ac-grade-wrap">' +
                  '<div class="ac-score-block">' +
                    '<span class="ac-score-kicker">SYNC GRADE</span>' +
                  '</div>' +
                  '<div class="ac-grade-diamond" aria-label="Sync Grade">' +
                    '<span class="ac-grade-letter" data-ref="completeGrade">S</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +

              '<div class="ac-victory-stats">' +
                '<div class="ac-stat-box">' +
                  '<span class="ac-stat-label">FLOW SCORE</span>' +
                  '<span class="ac-stat-value is-gold" data-ref="completeScore">0</span>' +
                '</div>' +
                '<div class="ac-stat-box">' +
                  '<span class="ac-stat-label">MAX COMBO</span>' +
                  '<span class="ac-stat-value is-cyan" data-ref="completeMaxCombo">×1.0</span>' +
                '</div>' +
                '<div class="ac-stat-box">' +
                  '<span class="ac-stat-label">FEATHERS</span>' +
                  '<span class="ac-stat-value" data-ref="completeFeathers">0 / 0</span>' +
                '</div>' +
                '<div class="ac-stat-box">' +
                  '<span class="ac-stat-label">PARKOUR MASTERY</span>' +
                  '<span class="ac-stat-value is-gold" data-ref="completeMastery">0 / 8</span>' +
                '</div>' +
              '</div>' +

              '<div class="ac-showcase-wrap">' +
                '<div class="ac-showcase-kicker">8-MOVE PARKOUR MASTERY GRID</div>' +
                '<div class="ac-mastery-grid" data-ref="victoryMasteryGrid">' +
                  victoryMasteryHtml +
                '</div>' +
              '</div>' +

              '<div class="ac-cta-row">' +
                '<button type="button" class="ac-btn-primary" data-action="next-seq">' +
                  '<span class="ac-btn-primary-inner">NEXT SEQUENCE</span>' +
                '</button>' +
                '<button type="button" class="ac-btn-secondary" data-action="restart">' +
                  '<span class="ac-btn-secondary-inner">REPLAY SEQUENCE</span>' +
                '</button>' +
                '<button type="button" class="ac-btn-secondary" data-action="title">' +
                  '<span class="ac-btn-secondary-inner">TITLE SCREEN</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      // Cache element references once for zero-query 60fps updates
      var q = function (sel) { return this._root.querySelector(sel); }.bind(this);
      this._el.hudLayer = q('[data-layer="hud"]');
      this._el.titleScreen = q('[data-screen="title"]');
      this._el.pauseScreen = q('[data-screen="pause"]');
      this._el.completeScreen = q('[data-screen="complete"]');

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

      this._el.eagleBtn = q('[data-action="eagle"]');
      this._el.muteBtn = q('[data-action="mute"]');
      this._el.muteIcon = q('[data-ref="muteIcon"]');
      this._el.pauseBtn = q('[data-action="pause"]');

      this._el.callout = q('[data-ref="callout"]');
      this._el.calloutTitle = q('[data-ref="calloutTitle"]');
      this._el.calloutSub = q('[data-ref="calloutSub"]');

      this._el.promptWrap = q('[data-ref="promptWrap"]');
      this._el.promptText = q('[data-ref="promptText"]');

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

    _bindEvents() {
      var self = this;

      this._root.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;

        // Avoid keeping keyboard focus trapped on HUD buttons during gameplay
        if (btn.closest('[data-layer="hud"]')) {
          btn.blur();
        }

        // Move medallion click
        var moveId = btn.getAttribute('data-move-id');
        if (moveId) {
          if (typeof self._cb.onMove === 'function') self._cb.onMove(moveId);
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
            if (typeof self._cb.onStart === 'function') self._cb.onStart(self._selectedLevel);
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

      // Touch pad pointer handling (hold-to-press directional & action buttons)
      var touchBtns = this._root.querySelectorAll('[data-touch]');
      for (var t = 0; t < touchBtns.length; t++) {
        (function (tb) {
          var act = tb.getAttribute('data-touch');
          var setPressed = function (pressed) {
            tb.classList.toggle('is-pressed', pressed);
            if (typeof self._cb.onTouchInput === 'function') {
              self._cb.onTouchInput(act, pressed);
            }
          };
          tb.addEventListener('pointerdown', function (ev) {
            ev.preventDefault();
            if (tb.setPointerCapture) {
              try { tb.setPointerCapture(ev.pointerId); } catch (e) {}
            }
            setPressed(true);
          });
          tb.addEventListener('pointerup', function () { setPressed(false); });
          tb.addEventListener('pointercancel', function () { setPressed(false); });
          tb.addEventListener('lostpointercapture', function () { setPressed(false); });
        })(touchBtns[t]);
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
      var seqName = (activeLevel && activeLevel.name) || ('Sequence ' + (_huRomans[lvlIdx] || (lvlIdx + 1)));

      if (this._el.pauseSeqSub) {
        this._el.pauseSeqSub.textContent = 'MEMORY PAUSED · ' + seqName.toUpperCase();
      }

      var order = _huGetMoveOrder();
      var masteredSrc = stats.movesMastered || stats.masteredMoves || null;
      var masteredCount = typeof stats.movesMasteredCount === 'number'
        ? stats.movesMasteredCount
        : _huCountMastered(masteredSrc, order);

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
          if (stateEl) stateEl.textContent = done ? 'MASTERED' : 'UNPERFORMED';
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

    showScreen(name, data) {
      this._screen = name || 'title';
      if (data) this._lastState = data;
      if (!this._root) return;

      var isTitle = this._screen === 'title';
      var isPlaying = this._screen === 'playing';
      var isPause = this._screen === 'pause';
      var isComplete = this._screen === 'complete';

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
        this._el.syncDiamonds.setAttribute('aria-label', 'Animus Sync ' + health + ' of ' + maxHealth);
      }

      // 2. Sequence Title Label
      var lvlIdx = typeof state.levelIndex === 'number' ? state.levelIndex : (level && typeof level.index === 'number' ? level.index : 0);
      var seqTitle = level && level.name
        ? level.name.replace(/^Sequence\s+/i, 'SEQ ')
        : ('SEQ ' + (_huRomans[lvlIdx] || (lvlIdx + 1)));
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
        this._el.masteryCount.textContent = masteredCount + '/' + order.length + ' MOVES';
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
      }

      // 7. Contextual Diegetic Prompt Pill (Viewpoint Sync or Vault Ready)
      var hidePrompt = p.state === 'leap_of_faith' || p.state === 'hay_land' || p.state === 'synchronize';
      var nearViewpoint = !hidePrompt && !!p.nearViewpoint;
      var vpSynced = !!(p.viewpointSynced || (level && level.viewpoint && level.viewpoint.synced));
      var promptKey = '';
      var promptMode = 'vault';
      var promptText = '';

      if (nearViewpoint) {
        promptMode = 'viewpoint';
        if (vpSynced) {
          promptKey = 'vp-leap';
          promptText = 'Synchronized · Dive Forward for Leap of Faith';
        } else {
          promptKey = 'vp-sync';
          promptText = 'Press [F] to Synchronize · Leap of Faith';
        }
      } else if (!hidePrompt && hasNearVault) {
        var pref = p.nearVault && p.nearVault.preferred ? String(p.nearVault.preferred).toLowerCase() : '';
        promptMode = 'vault';
        promptKey = 'vault-' + pref;
        promptText = 'Vault Ready: [4] Kong · [8] Thief · [5] Reverse';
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

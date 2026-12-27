(function () {
  'use strict';

  var BC = (window.BC = window.BC || {});

  // ---------------------------------------------------------------------------
  // Internal deterministic & math helpers (_wa prefix)
  // ---------------------------------------------------------------------------
  function _waClamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function _waLerp(a, b, t) {
    return a + (b - a) * t;
  }

  function _waWrap(v, mod) {
    if (!mod) return 0;
    return ((v % mod) + mod) % mod;
  }

  function _waHash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function _waHexToRgb(hex) {
    if (!hex || typeof hex !== 'string') return [128, 128, 128];
    var h = hex.replace('#', '');
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    var num = parseInt(h, 16);
    if (isNaN(num)) return [128, 128, 128];
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function _waMixColor(hexA, hexB, t, alpha) {
    var a = _waHexToRgb(hexA);
    var b = _waHexToRgb(hexB);
    var k = _waClamp(t, 0, 1);
    var r = Math.round(_waLerp(a[0], b[0], k));
    var g = Math.round(_waLerp(a[1], b[1], k));
    var bl = Math.round(_waLerp(a[2], b[2], k));
    if (alpha !== undefined && alpha < 1) {
      return 'rgba(' + r + ',' + g + ',' + bl + ',' + _waClamp(alpha, 0, 1).toFixed(3) + ')';
    }
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function _waRgba(hex, alpha) {
    var c = _waHexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + _waClamp(alpha, 0, 1).toFixed(3) + ')';
  }

  function _waSafeArc(ctx, x, y, r, s, e, ccw) {
    ctx.arc(x, y, Math.max(0.1, r), s, e, !!ccw);
  }

  function _waRoundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  // ---------------------------------------------------------------------------
  // Built-in rich Assassin's Creed x Ancient Temple Jungle palettes
  // ---------------------------------------------------------------------------
  var _waThemes = {
    dawn: {
      skyTop: '#1d4d68',
      skyMid: '#c47c48',
      skyHorizon: '#fae1a5',
      sunCore: '#fff9e2',
      sunHalo: '#ffbe55',
      sunXRatio: 0.74,
      sunYRatio: 0.24,
      sunRadius: 54,
      rayColor: '#ffe7a6',
      rayAlpha: 0.14,
      layer1: '#555b66',
      layer1Mist: '#eab984',
      layer2: '#35484f',
      layer2Rim: '#f4bd76',
      layer3: '#1e3936',
      layer3Rim: '#628e64',
      layer4: '#122724',
      layer4Vine: '#19352f',
      valleyMist: '#f1c78c',
      stoneTint: 'rgba(218, 184, 134, 0.20)',
      stoneLight: '#f6d8a2',
      stoneShadow: '#23323c',
      mossLight: '#6cc45b',
      mossMid: '#2d7a45',
      mossDark: '#16422b',
      waterBase: '#7ed8e0',
      waterFoam: '#f5fffd',
      fgFoliage: '#0b1917',
      fgRim: '#4a6b48',
      bannerMain: '#b8252d',
      bannerTrim: '#f3e5c8',
      gold: '#f4c553'
    },
    aqueduct: {
      skyTop: '#123e4d',
      skyMid: '#3c8588',
      skyHorizon: '#c6eae0',
      sunCore: '#f6fffb',
      sunHalo: '#9debd6',
      sunXRatio: 0.68,
      sunYRatio: 0.21,
      sunRadius: 48,
      rayColor: '#ccf7ec',
      rayAlpha: 0.13,
      layer1: '#355c63',
      layer1Mist: '#9fd7ce',
      layer2: '#234950',
      layer2Rim: '#9be2d5',
      layer3: '#14383b',
      layer3Rim: '#4ca68a',
      layer4: '#0b2427',
      layer4Vine: '#133634',
      valleyMist: '#a7dfd4',
      stoneTint: 'rgba(130, 178, 170, 0.20)',
      stoneLight: '#d5f1e6',
      stoneShadow: '#152c36',
      mossLight: '#58d68d',
      mossMid: '#1f8a5b',
      mossDark: '#0f4733',
      waterBase: '#6de5f0',
      waterFoam: '#f2ffff',
      fgFoliage: '#07181a',
      fgRim: '#32786a',
      bannerMain: '#a82230',
      bannerTrim: '#ebf2ec',
      gold: '#f0cc62'
    },
    sanctum: {
      skyTop: '#111026',
      skyMid: '#5c233a',
      skyHorizon: '#dc6f3b',
      sunCore: '#fff0cc',
      sunHalo: '#ff7038',
      sunXRatio: 0.78,
      sunYRatio: 0.27,
      sunRadius: 68,
      rayColor: '#ffaa66',
      rayAlpha: 0.12,
      layer1: '#3d2438',
      layer1Mist: '#bd5b44',
      layer2: '#2b1b2d',
      layer2Rim: '#e67d4c',
      layer3: '#1c1522',
      layer3Rim: '#8f443b',
      layer4: '#120d17',
      layer4Vine: '#231624',
      valleyMist: '#c2573d',
      stoneTint: 'rgba(130, 74, 68, 0.24)',
      stoneLight: '#f3b178',
      stoneShadow: '#191324',
      mossLight: '#5c9c59',
      mossMid: '#26593d',
      mossDark: '#122c23',
      waterBase: '#5d9db8',
      waterFoam: '#f2dccb',
      fgFoliage: '#0a070f',
      fgRim: '#6e3633',
      bannerMain: '#c91f2f',
      bannerTrim: '#f2d9b1',
      gold: '#ffbe44'
    }
  };

  function _waGetTheme(level) {
    var key = (level && level.theme) || 'dawn';
    var base = _waThemes[key] || _waThemes.dawn;
    var ext = BC.PALETTES && BC.PALETTES[key];
    if (!ext) return base;
    return {
      skyTop: ext.skyTop || base.skyTop,
      skyMid: ext.skyMid || base.skyMid,
      skyHorizon: ext.skyHorizon || ext.skyBottom || base.skyHorizon,
      sunCore: ext.sunCore || base.sunCore,
      sunHalo: ext.sunHalo || ext.sun || base.sunHalo,
      sunXRatio: base.sunXRatio,
      sunYRatio: base.sunYRatio,
      sunRadius: base.sunRadius,
      rayColor: ext.rayColor || ext.sun || base.rayColor,
      rayAlpha: base.rayAlpha,
      layer1: ext.farMountains || base.layer1,
      layer1Mist: ext.mist || base.layer1Mist,
      layer2: ext.midRuins || base.layer2,
      layer2Rim: base.layer2Rim,
      layer3: ext.canopy || base.layer3,
      layer3Rim: base.layer3Rim,
      layer4: ext.nearCanopy || base.layer4,
      layer4Vine: base.layer4Vine,
      valleyMist: ext.mist || base.valleyMist,
      stoneTint: base.stoneTint,
      stoneLight: ext.stoneHighlight || base.stoneLight,
      stoneShadow: ext.stoneShadow || base.stoneShadow,
      mossLight: ext.mossLight || base.mossLight,
      mossMid: ext.moss || base.mossMid,
      mossDark: ext.mossDark || base.mossDark,
      waterBase: ext.water || base.waterBase,
      waterFoam: base.waterFoam,
      fgFoliage: base.fgFoliage,
      fgRim: base.fgRim,
      bannerMain: ext.accent || base.bannerMain,
      bannerTrim: base.bannerTrim,
      gold: ext.gold || base.gold
    };
  }

  // ---------------------------------------------------------------------------
  // Offscreen Procedural Texture Generators (pre-rendered once at init!)
  // ---------------------------------------------------------------------------
  function _waMakeCanvas(w, h) {
    if (typeof document === 'undefined') return null;
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function _waBuildStoneTexture(dark) {
    var size = 128;
    var c = _waMakeCanvas(size, size);
    if (!c) return null;
    var ctx = c.getContext('2d');

    // Mortar base
    ctx.fillStyle = dark ? '#20262b' : '#3a352f';
    ctx.fillRect(0, 0, size, size);

    var rows = [
      { y: 0, h: 32, cols: [0, 44, 96, 128] },
      { y: 32, h: 32, cols: [0, 26, 78, 128] },
      { y: 64, h: 32, cols: [0, 56, 102, 128] },
      { y: 96, h: 32, cols: [0, 34, 88, 128] }
    ];

    var baseR = dark ? 72 : 122;
    var baseG = dark ? 74 : 114;
    var baseB = dark ? 72 : 98;

    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var i = 0; i < row.cols.length - 1; i++) {
        var bx = row.cols[i] + 1;
        var bw = row.cols[i + 1] - row.cols[i] - 2;
        var by = row.y + 1;
        var bh = row.h - 2;
        var h1 = _waHash(r * 17 + i * 31 + (dark ? 99 : 3));
        var h2 = _waHash(r * 41 + i * 13 + (dark ? 55 : 7));
        var delta = Math.round((h1 - 0.5) * 24);
        var warm = Math.round((h2 - 0.5) * 12);

        var cr = _waClamp(baseR + delta + warm, 30, 210);
        var cg = _waClamp(baseG + delta + Math.round(warm * 0.6), 30, 200);
        var cb = _waClamp(baseB + delta - Math.round(warm * 0.4), 28, 185);

        ctx.fillStyle = 'rgb(' + cr + ',' + cg + ',' + cb + ')';
        ctx.fillRect(bx, by, bw, bh);

        // Soft diagonal light gradient across each ashlar stone
        var g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
        g.addColorStop(0, dark ? 'rgba(255,235,205,0.11)' : 'rgba(255,244,214,0.17)');
        g.addColorStop(0.55, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(14,24,34,0.22)');
        ctx.fillStyle = g;
        ctx.fillRect(bx, by, bw, bh);

        // Chiseled top-left bevel & bottom-right shadow
        ctx.fillStyle = dark ? 'rgba(220,210,190,0.15)' : 'rgba(255,242,210,0.26)';
        ctx.fillRect(bx, by, bw, 2);
        ctx.fillRect(bx, by, 2, bh);
        ctx.fillStyle = 'rgba(15,24,32,0.34)';
        ctx.fillRect(bx, by + bh - 2, bw, 2);
        ctx.fillRect(bx + bw - 2, by, 2, bh);

        // Occasional hairline weathered crack
        if (h1 > 0.55) {
          ctx.strokeStyle = 'rgba(22, 26, 28, 0.38)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          var cx = bx + bw * (0.25 + h2 * 0.5);
          ctx.moveTo(cx, by + 2);
          ctx.lineTo(cx + (h1 - 0.7) * 14, by + bh * 0.45);
          ctx.lineTo(cx + (h2 - 0.5) * 12, by + bh * 0.85);
          ctx.stroke();
        }
      }
    }

    // Sandstone pitting & lichen speckles
    for (var s = 0; s < 170; s++) {
      var sx = _waHash(s * 19.3 + 1) * size;
      var sy = _waHash(s * 29.7 + 2) * size;
      var sr = 0.7 + _waHash(s * 7.1) * 1.4;
      var isMoss = s % 11 === 0;
      ctx.fillStyle = isMoss
        ? 'rgba(54, 112, 66, 0.22)'
        : s % 2 === 0
          ? 'rgba(255, 240, 205, 0.08)'
          : 'rgba(18, 22, 26, 0.14)';
      ctx.fillRect(sx, sy, sr, sr);
    }

    return c;
  }

  function _waBuildReliefTexture() {
    var w = 128;
    var h = 64;
    var c = _waMakeCanvas(w, h);
    if (!c) return null;
    var ctx = c.getContext('2d');

    ctx.fillStyle = '#5a5347';
    ctx.fillRect(0, 0, w, h);

    // Top & bottom carved borders
    ctx.fillStyle = 'rgba(255, 236, 195, 0.25)';
    ctx.fillRect(0, 2, w, 2);
    ctx.fillRect(0, h - 6, w, 2);
    ctx.fillStyle = 'rgba(18, 22, 28, 0.45)';
    ctx.fillRect(0, 5, w, 2);
    ctx.fillRect(0, h - 3, w, 2);

    // Repeating Mayan-Assassin triangular relief motif (2 per tile)
    for (var i = 0; i < 2; i++) {
      var ox = i * 64 + 32;
      var oy = 32;

      // Recessed stepped Mayan diamond frame
      ctx.strokeStyle = 'rgba(18, 20, 24, 0.52)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 20);
      ctx.lineTo(ox + 24, oy);
      ctx.lineTo(ox, oy + 20);
      ctx.lineTo(ox - 24, oy);
      ctx.closePath();
      ctx.stroke();

      // Sunlit chisel edge on frame
      ctx.strokeStyle = 'rgba(255, 234, 184, 0.30)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ox - 23, oy);
      ctx.lineTo(ox, oy - 19);
      ctx.lineTo(ox + 23, oy);
      ctx.stroke();

      // Iconic Assassin A-crest chevron carved inside
      ctx.strokeStyle = 'rgba(24, 24, 28, 0.62)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ox - 11, oy + 11);
      ctx.lineTo(ox, oy - 13);
      ctx.lineTo(ox + 11, oy + 11);
      ctx.moveTo(ox - 7, oy + 4);
      ctx.lineTo(ox, oy - 2);
      ctx.lineTo(ox + 7, oy + 4);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 226, 160, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ox - 10, oy + 10);
      ctx.lineTo(ox, oy - 12);
      ctx.lineTo(ox + 10, oy + 10);
      ctx.stroke();

      // Side stepped frets
      ctx.fillStyle = 'rgba(24, 24, 28, 0.42)';
      ctx.fillRect(ox - 30, oy - 9, 4, 18);
      ctx.fillRect(ox + 26, oy - 9, 4, 18);
    }

    return c;
  }

  function _waBuildTimberTexture() {
    var w = 128;
    var h = 32;
    var c = _waMakeCanvas(w, h);
    if (!c) return null;
    var ctx = c.getContext('2d');

    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#8d5d38');
    g.addColorStop(0.28, '#6e4527');
    g.addColorStop(0.75, '#4f2f1a');
    g.addColorStop(1, '#311b0e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Longitudinal grain lines
    for (var y = 2; y < h - 2; y += 2.5) {
      var h1 = _waHash(y * 13.7);
      ctx.strokeStyle = h1 > 0.5 ? 'rgba(255, 215, 160, 0.11)' : 'rgba(20, 10, 5, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.33, y + (h1 - 0.5) * 3, w * 0.66, y - (h1 - 0.5) * 3, w, y);
      ctx.stroke();
    }

    // Wood knot
    ctx.strokeStyle = 'rgba(30, 14, 6, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(42, 16, 8, 3.2, 0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(104, 13, 6, 2.5, -0.05, 0, Math.PI * 2);
    ctx.stroke();

    // Sunlit top edge highlight
    ctx.fillStyle = 'rgba(255, 224, 174, 0.28)';
    ctx.fillRect(0, 0, w, 2);

    return c;
  }

  function _waBuildMossCapTexture() {
    var w = 128;
    var h = 28;
    var c = _waMakeCanvas(w, h);
    if (!c) return null;
    var ctx = c.getContext('2d');

    // Deep damp moss cushion base
    ctx.fillStyle = '#184a2d';
    ctx.fillRect(0, 0, w, 10);

    // Organic scalloped overhanging moss fringe
    for (var x = 0; x < w; x += 6) {
      var h1 = _waHash(x * 7.3 + 5);
      var drop = 8 + h1 * 12;
      ctx.fillStyle = h1 > 0.5 ? '#266b3c' : '#1b5431';
      ctx.beginPath();
      _waSafeArc(ctx, x + 3, 7, 4 + h1 * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + 1, 7, 4, drop * 0.55);
      ctx.beginPath();
      _waSafeArc(ctx, x + 3, 7 + drop * 0.55, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sunlit top grass & moss blades
    for (var gx = 1; gx < w; gx += 4) {
      var gh = _waHash(gx * 11.1);
      ctx.fillStyle = gh > 0.45 ? '#66c257' : '#409948';
      ctx.fillRect(gx, 0, 2.5, 4 + gh * 4);
    }
    ctx.fillStyle = 'rgba(218, 255, 150, 0.36)';
    ctx.fillRect(0, 0, w, 2);

    return c;
  }

  function _waBuildGrainTexture() {
    var size = 96;
    var c = _waMakeCanvas(size, size);
    if (!c) return null;
    var ctx = c.getContext('2d');

    for (var i = 0; i < 900; i++) {
      var x = Math.floor(_waHash(i * 12.9898) * size);
      var y = Math.floor(_waHash(i * 78.233 + 11) * size);
      var bright = _waHash(i * 45.164 + 7) > 0.5;
      ctx.fillStyle = bright ? 'rgba(255, 245, 224, 0.20)' : 'rgba(22, 18, 14, 0.22)';
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    // Fine parchment diagonal weave fibers
    ctx.strokeStyle = 'rgba(255, 240, 210, 0.08)';
    ctx.lineWidth = 1;
    for (var k = 0; k < 18; k++) {
      var fx = _waHash(k * 31.1) * size;
      var fy = _waHash(k * 17.7) * size;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 10, fy + 4);
      ctx.stroke();
    }

    return c;
  }

  // ---------------------------------------------------------------------------
  // BC.WorldRenderer
  // ---------------------------------------------------------------------------
  function WorldRenderer() {
    this.textures = {};
    this.patterns = {};
    this.initialized = false;
    this.initTextures();
  }

  WorldRenderer.prototype.initTextures = function () {
    if (this.initialized) return;
    if (typeof document === 'undefined') return;

    this.textures.stone = _waBuildStoneTexture(false);
    this.textures.stoneDark = _waBuildStoneTexture(true);
    this.textures.relief = _waBuildReliefTexture();
    this.textures.timber = _waBuildTimberTexture();
    this.textures.mossCap = _waBuildMossCapTexture();
    this.textures.grain = _waBuildGrainTexture();

    var probe = _waMakeCanvas(8, 8);
    if (probe) {
      var pctx = probe.getContext('2d');
      if (this.textures.stone) this.patterns.stone = pctx.createPattern(this.textures.stone, 'repeat');
      if (this.textures.stoneDark) this.patterns.stoneDark = pctx.createPattern(this.textures.stoneDark, 'repeat');
      if (this.textures.relief) this.patterns.relief = pctx.createPattern(this.textures.relief, 'repeat');
      if (this.textures.timber) this.patterns.timber = pctx.createPattern(this.textures.timber, 'repeat');
      if (this.textures.mossCap) this.patterns.mossCap = pctx.createPattern(this.textures.mossCap, 'repeat-x');
      if (this.textures.grain) this.patterns.grain = pctx.createPattern(this.textures.grain, 'repeat');
    }

    this.initialized = true;
  };

  // ---------------------------------------------------------------------------
  // 1. BACKGROUND PASS (Screen Coordinates: 0..viewW, 0..viewH)
  // ---------------------------------------------------------------------------
  WorldRenderer.prototype.drawBackground = function (ctx, level, camera, time, eagleVision) {
    if (!this.initialized) this.initTextures();
    var w = (camera && camera.viewW) || ctx.canvas.width || 1280;
    var h = (camera && camera.viewH) || ctx.canvas.height || 720;
    var camX = (camera && camera.x) || 0;
    var camY = (camera && camera.y) || 600;
    var t = time || 0;
    var ev = _waClamp(eagleVision || 0, 0, 1);
    var theme = _waGetTheme(level);

    // 1. Sky gradient (smoothly cooled toward Animus midnight indigo in Eagle Vision)
    var skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, _waMixColor(theme.skyTop, '#061124', ev * 0.85));
    skyGrad.addColorStop(0.56, _waMixColor(theme.skyMid, '#0b223f', ev * 0.85));
    skyGrad.addColorStop(1, _waMixColor(theme.skyHorizon, '#12385c', ev * 0.82));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle Animus geometric triangles etched in upper sky
    this._drawAnimusSkyGeometry(ctx, w, h, camX, t, ev);

    // 3. Glowing Sun / Moon disc & concentric atmospheric halo
    var sunX = w * theme.sunXRatio - _waWrap(camX * 0.015, w * 0.35) + w * 0.12;
    var sunY = h * theme.sunYRatio - (camY - 700) * 0.025;
    var sunR = theme.sunRadius;

    var haloGrad = ctx.createRadialGradient(sunX, sunY, Math.max(1, sunR * 0.3), sunX, sunY, Math.max(2, sunR * 5.2));
    haloGrad.addColorStop(0, _waMixColor(theme.sunCore, '#80f5ff', ev * 0.7, 0.92));
    haloGrad.addColorStop(0.22, _waMixColor(theme.sunHalo, '#2898cc', ev * 0.75, 0.45));
    haloGrad.addColorStop(0.58, _waMixColor(theme.sunHalo, '#104470', ev * 0.8, 0.14));
    haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    _waSafeArc(ctx, sunX, sunY, sunR * 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Crisp luminous solar/lunar disc
    ctx.fillStyle = _waMixColor(theme.sunCore, '#d8fbff', ev * 0.7, 0.95);
    ctx.beginPath();
    _waSafeArc(ctx, sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle soft clouds / mist streaks near horizon
    this._drawSkyClouds(ctx, w, h, camX, t, theme, ev);

    // 4. Parallax Layer 1 (0.08x): Distant Misty Peaks & Stepped Mayan Pyramids
    this._drawParallaxLayer1(ctx, w, h, camX, camY, t, theme, ev);

    // 5. Soaring Golden Eagle circling high over the temple skyline
    this._drawSoaringEagle(ctx, w, h, camX, t, theme, ev);

    // 6. Parallax Layer 2 (0.20x): Ruined Aqueduct Arches & Ancient Watchtowers
    this._drawParallaxLayer2(ctx, w, h, camX, camY, theme, ev);

    // 7. Volumetric Angled God Rays piercing through canopy
    this._drawGodRays(ctx, w, h, sunX, sunY, camX, t, theme, ev);

    // 8. Parallax Layer 3 (0.38x): Towering Ceiba / Banyan Canopy Trees & Aerial Roots
    this._drawParallaxLayer3(ctx, w, h, camX, camY, t, theme, ev);

    // 9. Parallax Layer 4 (0.62x): Mossy Temple Pillars, Swaying Vines & Jungle Silhouettes
    this._drawParallaxLayer4(ctx, w, h, camX, camY, t, theme, ev);

    // Soft valley mist along bottom of viewport for atmospheric depth
    var mistGrad = ctx.createLinearGradient(0, h * 0.68, 0, h);
    mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
    mistGrad.addColorStop(1, _waMixColor(theme.valleyMist, '#09243d', ev * 0.85, 0.34));
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
  };

  WorldRenderer.prototype._drawAnimusSkyGeometry = function (ctx, w, h, camX, t, ev) {
    var baseAlpha = 0.045 + ev * 0.16;
    ctx.save();
    ctx.strokeStyle = ev > 0.15
      ? 'rgba(86, 240, 255, ' + baseAlpha.toFixed(3) + ')'
      : 'rgba(255, 245, 215, ' + baseAlpha.toFixed(3) + ')';
    ctx.lineWidth = 1;

    var cell = 130;
    var ox = -_waWrap(camX * 0.04, cell);
    for (var x = ox - cell; x < w + cell; x += cell) {
      for (var y = -20; y < h * 0.56; y += cell * 0.86) {
        var idx = Math.floor((x - ox) / cell) * 7 + Math.floor(y / 110) * 13;
        var pulse = 0.5 + 0.5 * Math.sin(t * 1.1 + idx * 0.9);
        if (_waHash(idx) > 0.58 || ev > 0.25) {
          ctx.globalAlpha = (0.35 + pulse * 0.65) * (ev > 0.2 ? 0.9 : 0.65);
          var triSize = 44 + _waHash(idx + 3) * 32;
          ctx.beginPath();
          ctx.moveTo(x, y - triSize * 0.5);
          ctx.lineTo(x + triSize * 0.58, y + triSize * 0.5);
          ctx.lineTo(x - triSize * 0.58, y + triSize * 0.5);
          ctx.closePath();
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  };

  WorldRenderer.prototype._drawSkyClouds = function (ctx, w, h, camX, t, theme, ev) {
    ctx.save();
    var period = 720;
    var scroll = camX * 0.03 + t * 5;
    for (var i = -1; i < Math.ceil(w / period) + 2; i++) {
      var bx = i * period - _waWrap(scroll, period);
      for (var k = 0; k < 3; k++) {
        var cx = bx + k * 230 + _waHash(k * 17 + 1) * 90;
        var cy = h * (0.14 + k * 0.09) + Math.sin(t * 0.25 + k) * 4;
        var cw = 140 + _waHash(k * 23) * 110;
        var ch = 16 + _waHash(k * 31) * 14;
        ctx.fillStyle = _waMixColor(theme.skyHorizon, '#1e5078', ev * 0.8, 0.14);
        ctx.beginPath();
        ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  WorldRenderer.prototype._drawParallaxLayer1 = function (ctx, w, h, camX, camY, t, theme, ev) {
    var period = 960;
    var scroll = camX * 0.08;
    var offset = _waWrap(scroll, period);
    var baseY = h * 0.72 - (camY - 750) * 0.04;
    var col = _waMixColor(theme.layer1, '#0c233d', ev * 0.85);
    var rim = _waMixColor(theme.layer1Mist, '#26658c', ev * 0.8, 0.32);

    ctx.save();
    for (var tile = -1; tile <= Math.ceil(w / period) + 1; tile++) {
      var tx = tile * period - offset;

      // Distant volcanic/jungle mountain range
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(tx, h + 20);
      ctx.lineTo(tx, baseY - 40);
      ctx.lineTo(tx + 120, baseY - 125);
      ctx.lineTo(tx + 240, baseY - 70);
      ctx.lineTo(tx + 380, baseY - 165);
      ctx.lineTo(tx + 510, baseY - 82);
      ctx.lineTo(tx + 680, baseY - 140);
      ctx.lineTo(tx + 820, baseY - 90);
      ctx.lineTo(tx + period, baseY - 40);
      ctx.lineTo(tx + period, h + 20);
      ctx.closePath();
      ctx.fill();

      // Stepped Mayan Jungle Pyramid silhouette (Tikal / Tulum silhouette)
      var px = tx + 520;
      var py = baseY - 52;
      ctx.fillStyle = _waMixColor(theme.layer1, '#091b30', ev * 0.85);
      for (var step = 0; step < 5; step++) {
        var sw = 128 - step * 20;
        var sh = 17;
        ctx.fillRect(px - sw * 0.5, py - step * sh, sw, sh + 2);
      }
      // Crown sanctuary atop pyramid
      ctx.fillRect(px - 18, py - 5 * 17 - 16, 36, 18);
      ctx.fillRect(px - 12, py - 5 * 17 - 24, 24, 9);

      // Subtle golden rim highlight on pyramid steps
      ctx.fillStyle = rim;
      for (var s2 = 0; s2 < 5; s2++) {
        var sw2 = 128 - s2 * 20;
        ctx.fillRect(px - sw2 * 0.5, py - s2 * 17, sw2, 2);
      }

      // Faint ceremonial incense wisp rising from distant pyramid temple
      var wispAlpha = (0.14 - ev * 0.08);
      if (wispAlpha > 0.01) {
        ctx.strokeStyle = _waRgba(theme.skyHorizon, wispAlpha);
        ctx.lineWidth = 3;
        ctx.beginPath();
        var wy0 = py - 5 * 17 - 26;
        ctx.moveTo(px, wy0);
        ctx.bezierCurveTo(
          px + Math.sin(t * 0.8) * 14, wy0 - 24,
          px - Math.cos(t * 0.6) * 18, wy0 - 48,
          px + 12 + Math.sin(t * 0.5) * 16, wy0 - 76
        );
        ctx.stroke();
      }
    }

    // Atmospheric mist veil between layer 1 and layer 2
    var veil = ctx.createLinearGradient(0, baseY - 120, 0, baseY + 110);
    veil.addColorStop(0, 'rgba(0,0,0,0)');
    veil.addColorStop(0.65, _waMixColor(theme.layer1Mist, '#0f3252', ev * 0.85, 0.28));
    veil.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, baseY - 120, w, 230);
    ctx.restore();
  };

  WorldRenderer.prototype._drawSoaringEagle = function (ctx, w, h, camX, t, theme, ev) {
    // Graceful high-altitude circling eagle with rhythmic wingbeat + gliding phases
    var ex = _waWrap(w * 0.65 - camX * 0.06 + t * 34 + Math.sin(t * 0.45) * 90, w + 160) - 80;
    var ey = h * 0.19 + Math.sin(t * 0.72) * 28 + Math.cos(t * 0.31) * 12;
    var glideCycle = (t * 0.45) % 1;
    var flap = glideCycle < 0.35
      ? Math.sin((glideCycle / 0.35) * Math.PI * 4) * 11
      : Math.sin(t * 1.4) * 2.5 - 2;
    var tilt = Math.cos(t * 0.72) * 0.12;

    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(tilt);

    // Eagle silhouette + golden sunlit rim (cyan-white in Eagle Vision!)
    ctx.strokeStyle = ev > 0.2 ? '#9af7ff' : _waMixColor('#241c1a', theme.sunHalo, 0.15);
    ctx.fillStyle = ev > 0.2 ? '#e6fcff' : '#2a201b';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Wings
    ctx.beginPath();
    ctx.moveTo(-22, -flap * 0.85);
    ctx.quadraticCurveTo(-11, -7 - flap * 0.45, 0, 0);
    ctx.quadraticCurveTo(11, -7 - flap * 0.45, 22, -flap * 0.85);
    ctx.stroke();

    // Sunlit gold upper wing edge
    ctx.strokeStyle = ev > 0.2 ? 'rgba(130, 248, 255, 0.85)' : _waRgba(theme.sunCore, 0.65);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-21, -flap * 0.85 - 1.2);
    ctx.quadraticCurveTo(-10, -8.2 - flap * 0.45, 0, -1.2);
    ctx.quadraticCurveTo(10, -8.2 - flap * 0.45, 21, -flap * 0.85 - 1.2);
    ctx.stroke();

    // Body & fanned tail
    ctx.fillStyle = ev > 0.2 ? '#ffffff' : '#2a201b';
    ctx.beginPath();
    ctx.ellipse(0, 1, 5.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tiny subtle Eagle Vision targeting ring around the eagle
    if (ev > 0.15) {
      ctx.strokeStyle = 'rgba(120, 248, 255, ' + (ev * 0.55).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      _waSafeArc(ctx, 0, 0, 28 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  };

  WorldRenderer.prototype._drawParallaxLayer2 = function (ctx, w, h, camX, camY, theme, ev) {
    var period = 840;
    var scroll = camX * 0.20;
    var offset = _waWrap(scroll, period);
    var baseY = h * 0.78 - (camY - 750) * 0.08;
    var col = _waMixColor(theme.layer2, '#0a1f36', ev * 0.85);
    var rim = _waMixColor(theme.layer2Rim, '#38a2cc', ev * 0.8, 0.35);

    ctx.save();
    for (var tile = -1; tile <= Math.ceil(w / period) + 1; tile++) {
      var tx = tile * period - offset;

      ctx.fillStyle = col;

      // Ruined monumental aqueduct span (4 arches, one crumbled)
      var aqY = baseY - 110;
      ctx.fillRect(tx + 30, aqY, 390, 18);
      // Sunlit aqueduct deck lip
      ctx.fillStyle = rim;
      ctx.fillRect(tx + 30, aqY, 390, 2.5);
      ctx.fillStyle = col;

      for (var a = 0; a < 4; a++) {
        var px = tx + 42 + a * 96;
        // Pier
        ctx.fillRect(px, aqY + 14, 24, h - aqY + 30);
        // Arch spandrel between piers (leave gap at a===2 for ancient ruin silhouette)
        if (a < 3) {
          ctx.beginPath();
          ctx.moveTo(px + 24, aqY + 14);
          ctx.lineTo(px + 96, aqY + 14);
          ctx.lineTo(px + 96, aqY + 62);
          ctx.arc(px + 60, aqY + 62, 36, 0, Math.PI, true);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Crumbled ancient watchtower & temple monolith on right half
      var twX = tx + 560;
      var twY = baseY - 178;
      ctx.fillRect(twX, twY, 72, h - twY + 30);
      // Stepped crenellations
      ctx.fillRect(twX - 8, twY - 12, 88, 14);
      ctx.fillRect(twX + 8, twY - 30, 56, 20);
      // Tall narrow arch window cutout showing sky glow
      ctx.fillStyle = _waMixColor(theme.skyHorizon, '#184e73', ev * 0.8, 0.45);
      ctx.fillRect(twX + 29, twY + 26, 14, 34);
      ctx.beginPath();
      _waSafeArc(ctx, twX + 36, twY + 26, 7, Math.PI, 0);
      ctx.fill();

      // Sunlit edge on tower
      ctx.fillStyle = rim;
      ctx.fillRect(twX - 8, twY - 12, 88, 2);
      ctx.fillRect(twX, twY, 2.5, 160);

      // Rolling distant jungle ridge behind arches
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(tx, h + 20);
      ctx.lineTo(tx, baseY + 15);
      for (var rx = 0; rx <= period; rx += 70) {
        var bump = Math.sin(rx * 0.015 + 1.2) * 24 + Math.cos(rx * 0.032) * 14;
        ctx.lineTo(tx + rx, baseY + bump);
      }
      ctx.lineTo(tx + period, h + 20);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  WorldRenderer.prototype._drawGodRays = function (ctx, w, h, sunX, sunY, camX, t, theme, ev) {
    if (ev > 0.92) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var rayCount = 7;
    var fade = 1 - ev * 0.85;

    for (var i = 0; i < rayCount; i++) {
      var seed = i * 19.7 + 3.1;
      var basePos = _waWrap(i * (w / rayCount) * 1.15 - camX * 0.14 + 120, w + 320) - 160;
      var shimmer = 0.65 + 0.35 * Math.sin(t * (0.55 + _waHash(seed) * 0.5) + i * 1.7);
      var rayW = 55 + _waHash(seed + 1) * 85;
      var slant = -190 - _waHash(seed + 2) * 80;
      var alpha = theme.rayAlpha * shimmer * fade;

      var grad = ctx.createLinearGradient(basePos, 0, basePos + slant * 0.5, h * 0.92);
      grad.addColorStop(0, _waRgba(theme.rayColor, alpha * 1.15));
      grad.addColorStop(0.55, _waRgba(theme.rayColor, alpha * 0.52));
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(basePos - rayW * 0.35, -10);
      ctx.lineTo(basePos + rayW * 0.35, -10);
      ctx.lineTo(basePos + slant + rayW * 0.95, h + 10);
      ctx.lineTo(basePos + slant - rayW * 0.55, h + 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  WorldRenderer.prototype._drawParallaxLayer3 = function (ctx, w, h, camX, camY, t, theme, ev) {
    var period = 700;
    var scroll = camX * 0.38;
    var offset = _waWrap(scroll, period);
    var baseY = h * 0.86 - (camY - 750) * 0.14;
    var trunkCol = _waMixColor(theme.layer3, '#07182b', ev * 0.85);
    var rimCol = _waMixColor(theme.layer3Rim, '#23759c', ev * 0.8, 0.35);

    ctx.save();
    for (var tile = -1; tile <= Math.ceil(w / period) + 1; tile++) {
      var tx = tile * period - offset;

      // Two towering Ceiba / Banyan trees per tile
      var trees = [
        { x: tx + 130, tw: 52, topY: baseY - 390, spread: 175 },
        { x: tx + 480, tw: 64, topY: baseY - 430, spread: 205 }
      ];

      for (var j = 0; j < trees.length; j++) {
        var tr = trees[j];
        ctx.fillStyle = trunkCol;

        // Gnarled buttressed trunk
        ctx.beginPath();
        ctx.moveTo(tr.x - tr.tw * 1.15, h + 40);
        ctx.quadraticCurveTo(tr.x - tr.tw * 0.45, baseY - 80, tr.x - tr.tw * 0.36, tr.topY + 45);
        ctx.lineTo(tr.x + tr.tw * 0.36, tr.topY + 45);
        ctx.quadraticCurveTo(tr.x + tr.tw * 0.48, baseY - 80, tr.x + tr.tw * 1.25, h + 40);
        ctx.closePath();
        ctx.fill();

        // Sunlit trunk edge
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(tr.x + tr.tw * 0.34, tr.topY + 55);
        ctx.quadraticCurveTo(tr.x + tr.tw * 0.45, baseY - 90, tr.x + tr.tw * 0.9, baseY + 50);
        ctx.stroke();

        // Broad layered canopy crown silhouettes
        var clusters = [
          { dx: -tr.spread * 0.55, dy: 28, rx: tr.spread * 0.48, ry: 46 },
          { dx: tr.spread * 0.52, dy: 24, rx: tr.spread * 0.50, ry: 48 },
          { dx: 0, dy: -6, rx: tr.spread * 0.62, ry: 56 }
        ];
        ctx.fillStyle = trunkCol;
        for (var c = 0; c < clusters.length; c++) {
          var cl = clusters[c];
          ctx.beginPath();
          ctx.ellipse(tr.x + cl.dx, tr.topY + cl.dy, cl.rx, cl.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          // Soft top canopy rim light
          ctx.fillStyle = rimCol;
          ctx.beginPath();
          ctx.ellipse(tr.x + cl.dx, tr.topY + cl.dy - cl.ry * 0.55, cl.rx * 0.72, cl.ry * 0.28, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = trunkCol;
        }

        // Hanging aerial banyan roots swaying gently
        ctx.strokeStyle = trunkCol;
        ctx.lineWidth = 2;
        for (var r = 0; r < 5; r++) {
          var rx = tr.x - tr.spread * 0.55 + r * (tr.spread * 0.27);
          var rLen = 110 + _waHash(j * 17 + r * 23) * 140;
          var sway = Math.sin(t * 0.9 + r * 1.4 + j) * 9;
          ctx.beginPath();
          ctx.moveTo(rx, tr.topY + 54);
          ctx.quadraticCurveTo(rx + sway * 0.5, tr.topY + 54 + rLen * 0.55, rx + sway, tr.topY + 54 + rLen);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  };

  WorldRenderer.prototype._drawParallaxLayer4 = function (ctx, w, h, camX, camY, t, theme, ev) {
    var period = 620;
    var scroll = camX * 0.62;
    var offset = _waWrap(scroll, period);
    var baseY = h * 0.92 - (camY - 750) * 0.20;
    var col = _waMixColor(theme.layer4, '#051221', ev * 0.85);
    var vineCol = _waMixColor(theme.layer4Vine, '#0b243b', ev * 0.85);

    ctx.save();
    for (var tile = -1; tile <= Math.ceil(w / period) + 1; tile++) {
      var tx = tile * period - offset;

      // Ruined fluted temple pillar silhouette
      var px = tx + 240;
      var py = baseY - 290;
      ctx.fillStyle = col;
      ctx.fillRect(px, py, 36, h - py + 40);
      // Crumbled capital
      ctx.fillRect(px - 8, py - 10, 52, 12);
      ctx.fillRect(px - 4, py - 18, 28, 9);

      // Hanging jungle lianas from upper canopy
      ctx.strokeStyle = vineCol;
      ctx.lineWidth = 2.6;
      for (var v = 0; v < 4; v++) {
        var vx = tx + 65 + v * 155;
        var vLen = 160 + _waHash(v * 29 + 4) * 180;
        var vSway = Math.sin(t * 1.15 + v * 1.8) * 14;
        ctx.beginPath();
        ctx.moveTo(vx, -10);
        ctx.quadraticCurveTo(vx + vSway * 0.6, vLen * 0.5, vx + vSway, vLen);
        ctx.stroke();

        // Small leaves along vine
        ctx.fillStyle = vineCol;
        for (var lv = 1; lv <= 4; lv++) {
          var frac = lv / 5;
          var lx = vx + vSway * frac * frac;
          var ly = vLen * frac;
          var side = lv % 2 === 0 ? 1 : -1;
          ctx.beginPath();
          ctx.ellipse(lx + side * 6, ly, 7, 3, side * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Layered tropical fern & palm silhouettes along lower horizon
      ctx.fillStyle = col;
      var bushPositions = [tx + 40, tx + 190, tx + 380, tx + 530];
      for (var b = 0; b < bushPositions.length; b++) {
        var bx = bushPositions[b];
        var by = baseY + 18;
        for (var f = -2; f <= 2; f++) {
          var ang = -Math.PI * 0.5 + f * 0.38 + Math.sin(t * 1.1 + b + f) * 0.04;
          var len = 58 + (2 - Math.abs(f)) * 18;
          ctx.beginPath();
          ctx.ellipse(
            bx + Math.cos(ang) * len * 0.55,
            by + Math.sin(ang) * len * 0.55,
            len * 0.5,
            11,
            ang,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
    }
    ctx.restore();
  };

  // ---------------------------------------------------------------------------
  // 2. WORLD PASS (Called inside world-transformed camera context!)
  // ---------------------------------------------------------------------------
  WorldRenderer.prototype.drawWorld = function (ctx, level, camera, time, eagleVision, player) {
    if (!level) return;
    if (!this.initialized) this.initTextures();

    var t = time || 0;
    var ev = _waClamp(eagleVision || 0, 0, 1);
    var theme = _waGetTheme(level);

    // Compute visible world frustum for fast culling
    var zoom = (camera && camera.zoom) || 1;
    var vw = ((camera && camera.viewW) || 1280) / Math.max(0.25, zoom);
    var vh = ((camera && camera.viewH) || 720) / Math.max(0.25, zoom);
    var cx = (camera && camera.x) || 0;
    var cy = (camera && camera.y) || 0;
    var pad = 280;
    var bounds = {
      l: cx - vw * 0.5 - pad,
      r: cx + vw * 0.5 + pad,
      t: cy - vh * 0.5 - pad,
      b: cy + vh * 0.5 + pad
    };

    // 1. Waterfalls (behind architecture)
    if (level.waterfalls) {
      for (var wi = 0; wi < level.waterfalls.length; wi++) {
        var wf = level.waterfalls[wi];
        if (this._inBounds(wf.x, wf.y, wf.w, wf.h, bounds)) {
          this._drawWaterfall(ctx, wf, t, theme, ev);
        }
      }
    }

    // 2. Diegetic World Cues (subtle carved Animus signposts behind player)
    if (level.cues) {
      for (var ci = 0; ci < level.cues.length; ci++) {
        var cue = level.cues[ci];
        if (this._inBounds(cue.x - 100, cue.y - 100, 200, 200, bounds)) {
          this._drawCue(ctx, cue, t, theme, ev, player);
        }
      }
    }

    // 3. Climbable Walls
    if (level.walls) {
      for (var wli = 0; wli < level.walls.length; wli++) {
        var wl = level.walls[wli];
        if (this._inBounds(wl.x, wl.y, wl.w, wl.h, bounds)) {
          this._drawWall(ctx, wl, t, theme, ev);
        }
      }
    }

    // 4. Interactive Temple Solids
    if (level.solids) {
      for (var si = 0; si < level.solids.length; si++) {
        var sol = level.solids[si];
        if (this._inBounds(sol.x, sol.y, sol.w, sol.h, bounds)) {
          this._drawSolid(ctx, sol, t, theme, ev);
        }
      }
    }

    // 5. Parkour Beams
    if (level.beams) {
      for (var bi = 0; bi < level.beams.length; bi++) {
        var bm = level.beams[bi];
        if (this._inBounds(bm.x, bm.y - 20, bm.w, bm.h + 50, bounds)) {
          this._drawBeam(ctx, bm, t, theme, ev);
        }
      }
    }

    // 6. Checkpoints (Animus Sync Obelisks)
    if (level.checkpoints) {
      for (var cpi = 0; cpi < level.checkpoints.length; cpi++) {
        var cp = level.checkpoints[cpi];
        if (this._inBounds(cp.x - 60, cp.y - 140, 120, 160, bounds)) {
          this._drawCheckpoint(ctx, cp, t, theme, ev);
        }
      }
    }

    // 7. Braziers (flaming carved stone bowls + additive glow)
    if (level.braziers) {
      for (var bri = 0; bri < level.braziers.length; bri++) {
        var br = level.braziers[bri];
        if (this._inBounds(br.x - 120, br.y - 140, 240, 220, bounds)) {
          this._drawBrazier(ctx, br, t, theme, ev);
        }
      }
    }

    // 8. Vault Obstacles
    if (level.vaults) {
      for (var vi = 0; vi < level.vaults.length; vi++) {
        var vt = level.vaults[vi];
        if (this._inBounds(vt.x - 40, vt.y - 80, vt.w + 80, vt.h + 90, bounds)) {
          var isNear = !!(player && player.nearVault === vt);
          this._drawVault(ctx, vt, t, theme, ev, isNear);
        }
      }
    }

    // 9. Hazards (thorns & bronze temple spikes)
    if (level.hazards) {
      for (var hi = 0; hi < level.hazards.length; hi++) {
        var hz = level.hazards[hi];
        if (this._inBounds(hz.x - 20, hz.y - 30, hz.w + 40, hz.h + 40, bounds)) {
          this._drawHazard(ctx, hz, t, theme, ev);
        }
      }
    }

    // 10. Relics (Levitating golden Animus Eagle Feathers / Crests)
    if (level.relics) {
      for (var ri = 0; ri < level.relics.length; ri++) {
        var rel = level.relics[ri];
        if (!rel.collected && this._inBounds(rel.x - 50, rel.y - 50, 100, 100, bounds)) {
          this._drawRelic(ctx, rel, t, theme, ev);
        }
      }
    }

    // 11. Viewpoint Eagle Perch & Leap of Faith Hay/Petal Bed
    if (level.viewpoint) {
      this._drawViewpoint(ctx, level.viewpoint, t, theme, ev, player, bounds);
    }

    // 12. World-Space Eagle Vision Semantic Illumination Pass
    if (ev > 0.02) {
      this._drawEagleVisionWorldHighlights(ctx, level, t, ev, bounds);
    }
  };

  WorldRenderer.prototype._inBounds = function (x, y, w, h, b) {
    return x + w >= b.l && x <= b.r && y + h >= b.t && y <= b.b;
  };

  WorldRenderer.prototype._drawWaterfall = function (ctx, wf, t, theme, ev) {
    var x = wf.x;
    var y = wf.y;
    var w = wf.w;
    var h = wf.h;

    ctx.save();

    // Base translucent vertical sheet
    var grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, _waMixColor(theme.waterFoam, '#7cf4ff', ev * 0.5, 0.72));
    grad.addColorStop(0.18, _waMixColor(theme.waterBase, '#2694b8', ev * 0.6, 0.56));
    grad.addColorStop(0.85, _waMixColor(theme.waterBase, '#1c6c94', ev * 0.65, 0.44));
    grad.addColorStop(1, _waMixColor(theme.waterFoam, '#7cf4ff', ev * 0.5, 0.76));
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Animated falling water ribbons & specular streaks
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    var stripeCount = Math.max(4, Math.floor(w / 14));
    for (var i = 0; i < stripeCount; i++) {
      var sx = x + (i + 0.5) * (w / stripeCount) + Math.sin(t * 2 + i) * 2.5;
      var sw = 3 + _waHash(i * 11 + x) * 5;
      var speed = 260 + _waHash(i * 17) * 140;
      var dashLen = 64 + _waHash(i * 23) * 70;
      var gap = 55;
      var cycle = dashLen + gap;
      var yOff = _waWrap(t * speed + i * 47, cycle);

      ctx.fillStyle = i % 2 === 0
        ? _waRgba(theme.waterFoam, 0.44)
        : _waRgba('#ffffff', 0.25);

      for (var sy = y - cycle + yOff; sy < y + h; sy += cycle) {
        ctx.fillRect(sx - sw * 0.5, sy, sw, dashLen);
      }
    }
    ctx.restore();

    // Foamy crest at top
    ctx.save();
    ctx.fillStyle = _waRgba(theme.waterFoam, 0.82);
    for (var cx = x; cx <= x + w; cx += 12) {
      var r = 6 + Math.sin(t * 5 + cx * 0.2) * 2.5;
      ctx.beginPath();
      _waSafeArc(ctx, cx, y + 3, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Billowing bottom mist clouds
    var mistCount = Math.max(4, Math.floor(w / 18));
    for (var m = 0; m <= mistCount; m++) {
      var mx = x + (m / mistCount) * w + Math.sin(t * 2.4 + m * 1.3) * 10;
      var my = y + h - 4 + Math.cos(t * 3.1 + m * 2.1) * 5;
      var mr = 18 + (m % 3) * 7 + Math.sin(t * 3.8 + m) * 4;
      var mg = ctx.createRadialGradient(mx, my, 1, mx, my, Math.max(2, mr));
      mg.addColorStop(0, _waRgba(theme.waterFoam, 0.65));
      mg.addColorStop(0.6, _waRgba(theme.waterBase, 0.24));
      mg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      _waSafeArc(ctx, mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  WorldRenderer.prototype._drawSolid = function (ctx, s, t, theme, ev) {
    var x = s.x;
    var y = s.y;
    var w = s.w;
    var h = s.h;
    var seed = s.seed || (x * 0.13 + y * 0.07);
    var isDark = s.kind === 'pillar' || s.kind === 'sanctum' || s.kind === 'arch';

    ctx.save();

    // Main weathered limestone masonry body
    var pat = isDark ? this.patterns.stoneDark : this.patterns.stone;
    ctx.fillStyle = pat || (isDark ? '#424748' : '#736b5c');
    ctx.fillRect(x, y, w, h);

    // Theme-harmonized lighting glaze
    ctx.fillStyle = theme.stoneTint;
    ctx.fillRect(x, y, w, h);

    // Carved Mayan-Assassin frieze band on taller structures
    if (h >= 92 && this.patterns.relief) {
      ctx.save();
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = this.patterns.relief;
      ctx.fillRect(x + 4, y + 22, Math.max(0, w - 8), Math.min(44, h - 36));
      ctx.restore();
    }

    // Subtle vertical ambient shading (depth darkening downward)
    var shade = ctx.createLinearGradient(x, y, x, y + h);
    shade.addColorStop(0, 'rgba(255, 240, 200, 0.08)');
    shade.addColorStop(0.35, 'rgba(0, 0, 0, 0)');
    shade.addColorStop(1, 'rgba(10, 18, 28, 0.42)');
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, w, h);

    // Directional top-left warm sunlight bevel & cool teal-indigo bottom-right shadow edge
    ctx.fillStyle = _waRgba(theme.stoneLight, 0.58);
    ctx.fillRect(x, y, w, 4);
    ctx.fillRect(x, y, 3.5, h);

    ctx.fillStyle = _waRgba(theme.stoneShadow, 0.72);
    ctx.fillRect(x, y + h - 5, w, 5);
    ctx.fillRect(x + w - 4, y, 4, h);

    // Architectural stone capstone overhang lip
    ctx.fillStyle = 'rgba(20, 26, 32, 0.35)';
    ctx.fillRect(x, y + 14, w, 3);

    // Crisp outer rim definition
    ctx.strokeStyle = 'rgba(16, 22, 26, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    // Trailing ivy vines creeping down stone face
    if (w >= 90 && h >= 70) {
      var vineCount = Math.min(5, Math.max(1, Math.floor(w / 170)));
      for (var v = 0; v < vineCount; v++) {
        var vx = x + 28 + _waHash(seed + v * 17.3) * Math.max(10, w - 56);
        var vLen = Math.min(h - 14, 42 + _waHash(seed + v * 31.1) * 95);
        var sway = Math.sin(t * 1.4 + seed + v) * 3;
        ctx.strokeStyle = theme.mossDark;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(vx, y + 6);
        ctx.quadraticCurveTo(vx + sway, y + vLen * 0.5, vx + sway * 1.4, y + vLen);
        ctx.stroke();

        for (var lf = 1; lf <= 4; lf++) {
          var frac = lf / 4.5;
          var lx = vx + sway * frac;
          var ly = y + 8 + vLen * frac;
          var side = lf % 2 === 0 ? 1 : -1;
          ctx.fillStyle = lf % 2 === 0 ? theme.mossMid : theme.mossLight;
          ctx.beginPath();
          ctx.ellipse(lx + side * 4.5, ly, 5.2, 2.5, side * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Lush mossy capstone & organic hanging moss curtains
    if (s.moss !== false) {
      if (this.textures.mossCap) {
        ctx.save();
        ctx.translate(x, y - 3);
        ctx.fillStyle = this.patterns.mossCap;
        ctx.fillRect(0, 0, w, 24);
        ctx.restore();
      } else {
        ctx.fillStyle = theme.mossMid;
        ctx.fillRect(x, y - 2, w, 8);
      }

      // Tufted jungle ferns on sunlit corners
      this._drawCornerFern(ctx, x + 10, y, -1, t, seed, theme);
      if (w > 130) {
        this._drawCornerFern(ctx, x + w - 10, y, 1, t, seed + 5.7, theme);
      }
    }

    // Iconic Assassin's Creed White Cloth Drapes along climbable top ledges!
    if (w >= 72) {
      this._drawLedgeClothDrape(ctx, x + 8, y, 1, t, seed, theme);
      if (w >= 160) {
        this._drawLedgeClothDrape(ctx, x + w - 8, y, -1, t, seed + 3.3, theme);
      }
    }

    // Fluttering Crimson & Ivory AC Banner / Pennant when flagged (or on grand temple ledges)
    if (s.banner || (w >= 260 && _waHash(seed * 2.1) > 0.62)) {
      var bx = x + Math.min(w - 26, Math.max(26, w * (0.2 + _waHash(seed + 9) * 0.6)));
      this._drawClothBanner(ctx, bx, y, t, seed, theme);
    }

    ctx.restore();
  };

  WorldRenderer.prototype._drawCornerFern = function (ctx, x, y, dir, t, seed, theme) {
    ctx.save();
    ctx.translate(x, y);
    var fronds = 3;
    for (var i = 0; i < fronds; i++) {
      var angle = -Math.PI * 0.5 + dir * (0.25 + i * 0.36) + Math.sin(t * 1.8 + seed + i) * 0.05;
      var len = 14 + (i === 1 ? 6 : 0);
      ctx.fillStyle = i === 0 ? theme.mossLight : theme.mossMid;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(angle) * len * 0.5,
        Math.sin(angle) * len * 0.5,
        len * 0.5,
        3.2,
        angle,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  };

  WorldRenderer.prototype._drawLedgeClothDrape = function (ctx, x, y, dir, t, seed, theme) {
    // Classic AC white cloth indicator marking climbable ledges
    var flutter = Math.sin(t * 3.1 + seed) * 3;
    ctx.save();
    ctx.fillStyle = '#efe9dc';
    ctx.beginPath();
    ctx.moveTo(x - dir * 5, y);
    ctx.lineTo(x + dir * 13, y);
    ctx.quadraticCurveTo(x + dir * 12 + flutter * 0.5, y + 11, x + dir * 10 + flutter, y + 21);
    ctx.lineTo(x + dir * 2 + flutter * 0.7, y + 16);
    ctx.lineTo(x - dir * 4 + flutter * 0.4, y + 23);
    ctx.closePath();
    ctx.fill();

    // Crimson AC stripe trim
    ctx.fillStyle = theme.bannerMain;
    ctx.fillRect(x - dir * 3, y + 1, dir * 13, 2.5);
    ctx.restore();
  };

  WorldRenderer.prototype._drawClothBanner = function (ctx, x, y, t, seed, theme) {
    var wave1 = Math.sin(t * 2.8 + seed) * 5;
    var wave2 = Math.sin(t * 2.8 + seed - 1.2) * 9;

    ctx.save();
    // Bronze finial pole
    ctx.fillStyle = '#5c462e';
    ctx.fillRect(x - 2, y - 62, 4, 62);
    ctx.fillStyle = theme.gold;
    ctx.beginPath();
    _waSafeArc(ctx, x, y - 64, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Horizontal crossbar
    ctx.fillStyle = '#735838';
    ctx.fillRect(x - 14, y - 55, 28, 3);

    // Flowing Crimson Assassin Pennant
    ctx.fillStyle = theme.bannerMain;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 52);
    ctx.lineTo(x + 11, y - 52);
    ctx.quadraticCurveTo(x + 11 + wave1, y - 32, x + 9 + wave2, y - 10);
    ctx.lineTo(x + wave2 * 0.9, y - 18);
    ctx.lineTo(x - 9 + wave2, y - 10);
    ctx.quadraticCurveTo(x - 11 + wave1, y - 32, x - 11, y - 52);
    ctx.closePath();
    ctx.fill();

    // Ivory edge trim & Assassin chevron emblem
    ctx.strokeStyle = theme.bannerTrim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 6 + wave1 * 0.3, y - 30);
    ctx.lineTo(x + wave1 * 0.2, y - 43);
    ctx.lineTo(x + 6 + wave1 * 0.3, y - 30);
    ctx.stroke();

    ctx.restore();
  };

  WorldRenderer.prototype._drawWall = function (ctx, wl, t, theme, ev) {
    var x = wl.x;
    var y = wl.y;
    var w = wl.w;
    var h = wl.h;

    ctx.save();
    ctx.fillStyle = this.patterns.stoneDark || '#494e52';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = theme.stoneTint;
    ctx.fillRect(x, y, w, h);

    // Sunlit & shadow edges
    ctx.fillStyle = _waRgba(theme.stoneLight, 0.45);
    ctx.fillRect(x, y, 3, h);
    ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = _waRgba(theme.stoneShadow, 0.72);
    ctx.fillRect(x + w - 3, y, 3, h);
    ctx.fillRect(x, y + h - 3, w, 3);

    // Carved handhold ledges + AC white chalk climb markers along wall face
    var faceLeft = wl.side === 'left' || wl.side === 'both' || !wl.side;
    var faceRight = wl.side === 'right' || wl.side === 'both' || !wl.side;

    for (var hy = y + 18; hy < y + h - 14; hy += 28) {
      if (faceLeft) {
        ctx.fillStyle = 'rgba(245, 240, 228, 0.72)';
        ctx.fillRect(x - 1, hy, 5, 4);
        ctx.fillStyle = 'rgba(20, 24, 30, 0.45)';
        ctx.fillRect(x, hy + 4, 6, 2);
      }
      if (faceRight) {
        ctx.fillStyle = 'rgba(245, 240, 228, 0.72)';
        ctx.fillRect(x + w - 4, hy, 5, 4);
        ctx.fillStyle = 'rgba(20, 24, 30, 0.45)';
        ctx.fillRect(x + w - 6, hy + 4, 6, 2);
      }
    }

    ctx.strokeStyle = 'rgba(14, 18, 22, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.restore();
  };

  WorldRenderer.prototype._drawBeam = function (ctx, bm, t, theme, ev) {
    var x = bm.x;
    var y = bm.y;
    var w = bm.w;
    var h = Math.max(12, bm.h || 16);

    ctx.save();
    // Drop shadow underneath beam
    ctx.fillStyle = 'rgba(12, 18, 24, 0.34)';
    ctx.fillRect(x + 3, y + h, w - 2, 5);

    // Timber body
    if (this.patterns.timber) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = this.patterns.timber;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else {
      ctx.fillStyle = '#6f4627';
      ctx.fillRect(x, y, w, h);
    }

    // Iron bracket caps at both ends
    ctx.fillStyle = '#2d2d30';
    ctx.fillRect(x, y - 1, 9, h + 2);
    ctx.fillRect(x + w - 9, y - 1, 9, h + 2);
    ctx.fillStyle = '#a8926a';
    ctx.fillRect(x + 3, y + h * 0.5 - 1.5, 3, 3);
    ctx.fillRect(x + w - 6, y + h * 0.5 - 1.5, 3, 3);

    // Sunlit top edge highlight
    ctx.fillStyle = _waRgba(theme.stoneLight, 0.65);
    ctx.fillRect(x + 2, y, w - 4, 2.5);

    // Iconic AC white free-run indicator cloth ribbon fluttering from beam
    var rx = x + w * 0.25;
    var sway = Math.sin(t * 3.6 + x * 0.03) * 6;
    ctx.fillStyle = '#f4efe2';
    ctx.beginPath();
    ctx.moveTo(rx - 5, y);
    ctx.lineTo(rx + 5, y);
    ctx.lineTo(rx + 4 + sway, y + h + 16);
    ctx.lineTo(rx + sway * 0.8, y + h + 11);
    ctx.lineTo(rx - 4 + sway, y + h + 17);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = theme.bannerMain;
    ctx.fillRect(rx - 5, y, 10, 3);

    ctx.restore();
  };

  WorldRenderer.prototype._drawVault = function (ctx, vt, t, theme, ev, isNear) {
    var x = vt.x;
    var y = vt.y;
    var w = vt.w;
    var h = vt.h;
    var kind = vt.kind || 'altar';

    ctx.save();

    // Soft contact ground shadow
    ctx.fillStyle = 'rgba(10, 16, 22, 0.36)';
    ctx.fillRect(x - 4, y + h - 4, w + 8, 6);

    if (kind === 'rail' || kind === 'log') {
      // Wooden parkour rail / fallen temple log
      ctx.fillStyle = '#472a16';
      ctx.fillRect(x + 6, y + 12, 8, h - 12);
      ctx.fillRect(x + w - 14, y + 12, 8, h - 12);

      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = this.patterns.timber || '#7a4d2b';
      _waRoundRect(ctx, 0, 0, w, 18, 5);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = _waRgba(theme.stoneLight, 0.55);
      ctx.fillRect(x + 4, y + 1, w - 8, 2.5);
    } else if (kind === 'crate') {
      // Reinforced Assassin supply crate
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = this.patterns.timber || '#774c2c';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      ctx.strokeStyle = '#382112';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
      ctx.beginPath();
      ctx.moveTo(x + 3, y + 3);
      ctx.lineTo(x + w - 3, y + h - 3);
      ctx.moveTo(x + w - 3, y + 3);
      ctx.lineTo(x + 3, y + h - 3);
      ctx.stroke();
    } else {
      // Carved Mayan Stone Vault Altar (default)
      ctx.fillStyle = this.patterns.stone || '#877d6b';
      ctx.fillRect(x + 2, y + 6, w - 4, h - 6);
      // Stepped capstone slab
      ctx.fillStyle = '#9e927c';
      ctx.fillRect(x - 2, y, w + 4, 11);
      ctx.fillStyle = _waRgba(theme.stoneLight, 0.72);
      ctx.fillRect(x - 2, y, w + 4, 3);
      ctx.fillStyle = _waRgba(theme.stoneShadow, 0.65);
      ctx.fillRect(x - 2, y + 9, w + 4, 2.5);

      // Subtle carved gold Assassin triangle inlay on stone face
      ctx.strokeStyle = _waRgba(theme.gold, 0.55);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.5 - 9, y + h - 10);
      ctx.lineTo(x + w * 0.5, y + 18);
      ctx.lineTo(x + w * 0.5 + 9, y + h - 10);
      ctx.stroke();
    }

    // Iconic Assassin's Creed White & Crimson Vault Runner Cloth draped cleanly over top!
    var clothW = Math.min(w * 0.56, 38);
    var clothX = x + (w - clothW) * 0.5;
    var flutter = Math.sin(t * 3.4 + x * 0.05) * 2.5;
    var clothDrop = Math.min(h * 0.72, 32);

    ctx.fillStyle = '#f7f3e8';
    ctx.beginPath();
    ctx.moveTo(clothX, y - 1);
    ctx.lineTo(clothX + clothW, y - 1);
    ctx.lineTo(clothX + clothW + flutter * 0.5, y + clothDrop);
    ctx.lineTo(clothX + clothW * 0.5 + flutter * 0.4, y + clothDrop - 6);
    ctx.lineTo(clothX + flutter * 0.5, y + clothDrop);
    ctx.closePath();
    ctx.fill();

    // Crimson AC trim borders on runner cloth
    ctx.fillStyle = theme.bannerMain;
    ctx.fillRect(clothX + 3, y - 1, 3, clothDrop - 5);
    ctx.fillRect(clothX + clothW - 6, y - 1, 3, clothDrop - 5);
    ctx.fillRect(clothX, y - 1, clothW, 3);

    // Active Vault Proximity Animus Highlight + Diegetic Prompt Pill!
    if (isNear) {
      var pulse = 0.65 + 0.35 * Math.sin(t * 9);
      ctx.strokeStyle = 'rgba(255, 224, 118, ' + (0.65 + pulse * 0.35).toFixed(3) + ')';
      ctx.lineWidth = 2.6;
      ctx.shadowColor = '#ffd55a';
      ctx.shadowBlur = 14;
      _waRoundRect(ctx, x - 4, y - 4, w + 8, h + 8, 5);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Floating diegetic prompt glyph above vault
      var bob = Math.sin(t * 6) * 3;
      var py = y - 26 + bob;
      var label = vt.preferred
        ? vt.preferred.toUpperCase() + '  •  SHIFT'
        : 'KONG / THIEF / REV';
      ctx.font = '700 10px "Cinzel", "Trebuchet MS", sans-serif';
      var tw = ctx.measureText(label).width;
      var pw = tw + 18;
      var ph = 20;
      var px = x + w * 0.5 - pw * 0.5;

      ctx.fillStyle = 'rgba(10, 18, 28, 0.84)';
      _waRoundRect(ctx, px, py - ph * 0.5, pw, ph, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 218, 108, 0.92)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Downward pointer triangle
      ctx.fillStyle = 'rgba(255, 218, 108, 0.95)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.5 - 4, py + ph * 0.5);
      ctx.lineTo(x + w * 0.5 + 4, py + ph * 0.5);
      ctx.lineTo(x + w * 0.5, py + ph * 0.5 + 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fff5d1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w * 0.5, py + 0.5);
    }

    ctx.restore();
  };

  WorldRenderer.prototype._drawHazard = function (ctx, hz, t, theme, ev) {
    var x = hz.x;
    var y = hz.y;
    var w = hz.w;
    var h = hz.h;
    var isThorns = hz.kind === 'thorns' || hz.kind === 'briar';

    ctx.save();
    // Subtle crimson danger warning glow behind spikes/briars for 100% instant readability
    var glow = ctx.createLinearGradient(x, y + h, x, y - 6);
    glow.addColorStop(0, 'rgba(255, 36, 62, 0.32)');
    glow.addColorStop(1, 'rgba(255, 36, 62, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 4, y - 6, w + 8, h + 6);

    if (isThorns) {
      // Wicked gnarled jungle briar thorns with crimson-amber barbed tips
      ctx.fillStyle = '#241317';
      ctx.fillRect(x, y + h - 7, w, 7);

      var count = Math.max(3, Math.floor(w / 14));
      var step = w / count;
      for (var i = 0; i < count; i++) {
        var bx = x + i * step + step * 0.5;
        var curve = (i % 2 === 0 ? 1 : -1) * 4;
        var tipY = y + (i % 3 === 1 ? 3 : 0);

        ctx.fillStyle = '#3d1c24';
        ctx.beginPath();
        ctx.moveTo(bx - step * 0.48, y + h);
        ctx.quadraticCurveTo(bx + curve * 0.4, y + h * 0.45, bx + curve, tipY);
        ctx.quadraticCurveTo(bx + step * 0.2, y + h * 0.55, bx + step * 0.48, y + h);
        ctx.closePath();
        ctx.fill();

        // High-contrast crimson-amber razor tip
        ctx.fillStyle = '#ff384e';
        ctx.beginPath();
        ctx.moveTo(bx + curve * 0.5 - 3, tipY + 9);
        ctx.lineTo(bx + curve, tipY);
        ctx.lineTo(bx + curve * 0.5 + 3, tipY + 9);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffbb55';
        ctx.beginPath();
        _waSafeArc(ctx, bx + curve, tipY + 1.5, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Ancient bronze & obsidian temple spikes with crimson-amber tips
      ctx.fillStyle = '#3a2c24';
      ctx.fillRect(x, y + h - 6, w, 6);
      ctx.fillStyle = '#806444';
      ctx.fillRect(x, y + h - 6, w, 2);

      var sc = Math.max(3, Math.floor(w / 15));
      var sp = w / sc;
      for (var j = 0; j < sc; j++) {
        var sx = x + j * sp;
        var mx = sx + sp * 0.5;

        // Left bronze lit bevel
        ctx.fillStyle = '#8c6946';
        ctx.beginPath();
        ctx.moveTo(sx + 1, y + h - 5);
        ctx.lineTo(mx, y);
        ctx.lineTo(mx, y + h - 5);
        ctx.closePath();
        ctx.fill();

        // Right shadowed bronze face
        ctx.fillStyle = '#3d2820';
        ctx.beginPath();
        ctx.moveTo(mx, y);
        ctx.lineTo(sx + sp - 1, y + h - 5);
        ctx.lineTo(mx, y + h - 5);
        ctx.closePath();
        ctx.fill();

        // Blazing crimson-amber poisoned/heated tip for instant danger readability
        ctx.fillStyle = '#ff364c';
        ctx.beginPath();
        ctx.moveTo(mx - sp * 0.24, y + h * 0.36);
        ctx.lineTo(mx, y);
        ctx.lineTo(mx + sp * 0.24, y + h * 0.36);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.moveTo(mx - 1.2, y + 5);
        ctx.lineTo(mx, y);
        ctx.lineTo(mx + 1.2, y + 5);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.restore();
  };

  WorldRenderer.prototype._drawBrazier = function (ctx, br, t, theme, ev) {
    var x = br.x;
    var y = br.y;
    var flick = Math.sin(t * 14 + x * 0.1) * 0.5 + Math.cos(t * 23 + y * 0.1) * 0.5;
    var flameH = 26 + flick * 6;

    ctx.save();

    // Warm additive firelight pool illuminating temple stone
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var glowR = 96 + flick * 12;
    var g = ctx.createRadialGradient(x, y - 34, 3, x, y - 34, Math.max(4, glowR));
    g.addColorStop(0, 'rgba(255, 210, 110, ' + (0.34 * (1 - ev * 0.5)).toFixed(3) + ')');
    g.addColorStop(0.45, 'rgba(255, 115, 38, ' + (0.16 * (1 - ev * 0.5)).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255, 60, 10, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    _waSafeArc(ctx, x, y - 34, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Ornate carved stone pedestal & fire bowl
    ctx.fillStyle = '#5c5348';
    ctx.fillRect(x - 10, y - 14, 20, 14);
    ctx.fillStyle = '#7c7161';
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 26);
    ctx.lineTo(x + 18, y - 26);
    ctx.lineTo(x + 11, y - 13);
    ctx.lineTo(x - 11, y - 13);
    ctx.closePath();
    ctx.fill();
    // Gold rim band
    ctx.fillStyle = theme.gold;
    ctx.fillRect(x - 19, y - 28, 38, 3);

    // Glowing coal bed
    ctx.fillStyle = '#ff5a1f';
    ctx.beginPath();
    ctx.ellipse(x, y - 28, 13, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated layered flame tongues (outer crimson -> orange -> incandescent yellow core)
    var sway = Math.sin(t * 9 + x) * 4;
    ctx.fillStyle = 'rgba(235, 58, 28, 0.9)';
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 28);
    ctx.quadraticCurveTo(x - 10 + sway * 0.5, y - 28 - flameH * 0.6, x + sway, y - 28 - flameH);
    ctx.quadraticCurveTo(x + 10 + sway * 0.5, y - 28 - flameH * 0.6, x + 12, y - 28);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 162, 42, 0.92)';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 28);
    ctx.quadraticCurveTo(x - 5 + sway * 0.4, y - 28 - flameH * 0.45, x + sway * 0.7, y - 28 - flameH * 0.78);
    ctx.quadraticCurveTo(x + 6 + sway * 0.4, y - 28 - flameH * 0.45, x + 8, y - 28);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff5b8';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 28);
    ctx.quadraticCurveTo(x + sway * 0.2, y - 28 - flameH * 0.35, x + sway * 0.35, y - 28 - flameH * 0.48);
    ctx.quadraticCurveTo(x + 4, y - 28 - flameH * 0.25, x + 4, y - 28);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  WorldRenderer.prototype._drawRelic = function (ctx, rel, t, theme, ev) {
    var x = rel.x;
    var bob = Math.sin(t * 3.2 + x * 0.02) * 6;
    var y = rel.y + bob;
    var isCrest = rel.kind === 'crest';

    ctx.save();
    ctx.translate(x, y);

    // Radiant golden Animus halo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var haloR = 30 + Math.sin(t * 5 + x) * 4 + ev * 12;
    var hg = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(3, haloR));
    hg.addColorStop(0, ev > 0.2 ? 'rgba(255, 255, 230, 0.85)' : 'rgba(255, 235, 145, 0.62)');
    hg.addColorStop(0.5, 'rgba(255, 192, 64, 0.24)');
    hg.addColorStop(1, 'rgba(255, 180, 40, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    _waSafeArc(ctx, 0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rotating Animus diamond reticle
    ctx.save();
    ctx.rotate(t * 1.15);
    ctx.strokeStyle = ev > 0.2 ? 'rgba(255, 250, 210, 0.92)' : 'rgba(255, 224, 128, 0.62)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(19, 0);
    ctx.lineTo(0, 19);
    ctx.lineTo(-19, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    if (isCrest) {
      // Golden Assassin Crest Relic
      ctx.fillStyle = '#ffe066';
      ctx.strokeStyle = '#7a4b0b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(11, 10);
      ctx.lineTo(6, 10);
      ctx.lineTo(0, -3);
      ctx.lineTo(-6, 10);
      ctx.lineTo(-11, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.lineTo(5, 8);
      ctx.lineTo(0, 12);
      ctx.lineTo(-5, 8);
      ctx.closePath();
      ctx.fill();
    } else {
      // Levitating Golden Animus Eagle Feather
      ctx.save();
      ctx.rotate(0.32 + Math.sin(t * 2.4 + x) * 0.14);

      // Feather vane
      var fg = ctx.createLinearGradient(0, -15, 0, 14);
      fg.addColorStop(0, '#fffbe0');
      fg.addColorStop(0.45, '#ffd75e');
      fg.addColorStop(1, '#d98a1c');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(9, -6, 6, 6);
      ctx.lineTo(2, 2);
      ctx.lineTo(4, 9);
      ctx.quadraticCurveTo(0, 14, -4, 9);
      ctx.lineTo(-2, 4);
      ctx.lineTo(-7, 5);
      ctx.quadraticCurveTo(-8, -7, 0, -16);
      ctx.closePath();
      ctx.fill();

      // Central quill rachis
      ctx.strokeStyle = '#fffdf0';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 15);
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();
  };

  WorldRenderer.prototype._drawCheckpoint = function (ctx, cp, t, theme, ev) {
    var x = cp.x;
    var y = cp.y;
    var active = !!cp.reached;

    ctx.save();

    // Vertical Animus light spire when activated
    if (active) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var beamGrad = ctx.createLinearGradient(x, y - 160, x, y);
      beamGrad.addColorStop(0, 'rgba(62, 240, 255, 0)');
      beamGrad.addColorStop(0.65, 'rgba(62, 240, 255, 0.22)');
      beamGrad.addColorStop(1, 'rgba(255, 224, 120, 0.36)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(x - 16, y - 160, 32, 160);
      ctx.restore();
    }

    // Stepped stone plinth
    ctx.fillStyle = '#5c554c';
    ctx.fillRect(x - 20, y - 8, 40, 8);
    ctx.fillStyle = '#736a5d';
    ctx.fillRect(x - 14, y - 14, 28, 6);

    // Tapered carved Animus Obelisk shaft
    ctx.fillStyle = '#4e4c49';
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 14);
    ctx.lineTo(x - 6, y - 72);
    ctx.lineTo(x, y - 84);
    ctx.lineTo(x + 6, y - 72);
    ctx.lineTo(x + 10, y - 14);
    ctx.closePath();
    ctx.fill();

    // Sunlit left bevel
    ctx.fillStyle = 'rgba(255, 240, 204, 0.26)';
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 14);
    ctx.lineTo(x - 6, y - 72);
    ctx.lineTo(x, y - 84);
    ctx.lineTo(x, y - 14);
    ctx.closePath();
    ctx.fill();

    // Glowing etched Assassin rune channel
    ctx.strokeStyle = active ? '#5ef6ff' : 'rgba(180, 168, 145, 0.45)';
    ctx.lineWidth = active ? 2.2 : 1.4;
    if (active) {
      ctx.shadowColor = '#46f0ff';
      ctx.shadowBlur = 10;
    }
    ctx.beginPath();
    ctx.moveTo(x, y - 66);
    ctx.lineTo(x, y - 22);
    ctx.moveTo(x - 4, y - 42);
    ctx.lineTo(x, y - 54);
    ctx.lineTo(x + 4, y - 42);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Floating apex crystal diamond
    var cy = y - 98 + Math.sin(t * 3 + x) * 4;
    ctx.fillStyle = active ? '#9efaff' : '#9c8f78';
    ctx.beginPath();
    ctx.moveTo(x, cy - 9);
    ctx.lineTo(x + 6, cy);
    ctx.lineTo(x, cy + 9);
    ctx.lineTo(x - 6, cy);
    ctx.closePath();
    ctx.fill();

    if (active) {
      ctx.strokeStyle = 'rgba(255, 224, 118, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      _waSafeArc(ctx, x, cy, 13 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  };

  WorldRenderer.prototype._drawCue = function (ctx, cue, t, theme, ev, player) {
    var x = cue.x;
    var y = cue.y;
    var move = cue.moveId && BC.MOVES && BC.MOVES[cue.moveId];
    var dist = player ? Math.hypot(player.x - x, player.y - y) : 200;
    var proximity = _waClamp(1 - (dist - 160) / 480, 0.32, 1);

    ctx.save();
    ctx.globalAlpha = proximity;

    var bob = Math.sin(t * 2.2 + x * 0.02) * 3;
    var cy = y - 46 + bob;

    // Subtle carved stone stele post beneath hologram
    ctx.fillStyle = 'rgba(64, 58, 48, 0.65)';
    ctx.fillRect(x - 3, y - 24, 6, 24);
    ctx.fillStyle = 'rgba(255, 224, 140, 0.55)';
    ctx.beginPath();
    ctx.moveTo(x, y - 30);
    ctx.lineTo(x + 5, y - 24);
    ctx.lineTo(x, y - 18);
    ctx.lineTo(x - 5, y - 24);
    ctx.closePath();
    ctx.fill();

    // Compact holographic Animus plaque
    var keyText = move ? (move.key + '/' + move.altKey) : '';
    var titleText = cue.text || (move ? move.name.toUpperCase() : 'PARKOUR');
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    var tw = Math.max(ctx.measureText(titleText).width, 48);
    var pw = tw + (keyText ? 44 : 20);
    var ph = 24;

    ctx.fillStyle = 'rgba(10, 20, 30, 0.66)';
    _waRoundRect(ctx, x - pw * 0.5, cy - ph * 0.5, pw, ph, 5);
    ctx.fill();

    ctx.strokeStyle = move && move.trailColor
      ? _waRgba(move.trailColor, 0.72)
      : 'rgba(245, 212, 128, 0.68)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    var textX = x;
    if (keyText) {
      // Key badge on left
      var bx = x - pw * 0.5 + 5;
      ctx.fillStyle = 'rgba(244, 197, 83, 0.22)';
      _waRoundRect(ctx, bx, cy - 8, 28, 16, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 197, 83, 0.85)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#ffe79e';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 9px monospace';
      ctx.fillText(keyText, bx + 14, cy + 0.5);
      textX = x + 15;
    }

    ctx.fillStyle = '#f4efe1';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.fillText(titleText, textX, cy + 0.5);

    ctx.restore();
  };

  WorldRenderer.prototype._drawViewpoint = function (ctx, vp, t, theme, ev, player, bounds) {
    var dir = vp.beamDir || 1;
    var px = vp.x;
    var py = vp.y;

    // 1. Extending Eagle Perch Beam
    if (this._inBounds(px - 140, py - 240, 280, 320, bounds)) {
      ctx.save();
      var beamLen = 78;
      var bx0 = dir > 0 ? px - beamLen + 14 : px - 14;
      var tipX = px + dir * 14;

      // Golden Sync Beacon column
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var bCol = vp.synced ? 'rgba(92, 244, 255, ' : 'rgba(255, 214, 96, ';
      var bg = ctx.createLinearGradient(px, py - 220, px, py + 10);
      bg.addColorStop(0, bCol + '0)');
      bg.addColorStop(0.55, bCol + '0.16)');
      bg.addColorStop(1, bCol + '0.40)');
      ctx.fillStyle = bg;
      ctx.fillRect(px - 22, py - 220, 44, 230);
      ctx.restore();

      // Heavy angled support brace beneath beam
      ctx.strokeStyle = '#472a16';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(dir > 0 ? bx0 + 8 : bx0 + beamLen - 8, py + 38);
      ctx.lineTo(px - dir * 10, py + 6);
      ctx.stroke();

      // Main weathered timber Eagle Beam
      ctx.save();
      ctx.translate(bx0, py);
      ctx.fillStyle = this.patterns.timber || '#6e4526';
      ctx.fillRect(0, 0, beamLen, 14);
      ctx.restore();

      ctx.fillStyle = _waRgba(theme.stoneLight, 0.72);
      ctx.fillRect(bx0, py, beamLen, 2.5);

      // Iconic AC White & Crimson Cloth Wrap at the Eagle Perch tip
      var sway = Math.sin(t * 3.8) * 7;
      ctx.fillStyle = '#f9f5ea';
      ctx.fillRect(tipX - dir * 24, py - 1, dir * 22, 16);
      ctx.beginPath();
      ctx.moveTo(tipX - dir * 18, py + 14);
      ctx.lineTo(tipX - dir * 6, py + 14);
      ctx.quadraticCurveTo(tipX - dir * 4 + sway * 0.6, py + 34, tipX - dir * 10 + sway, py + 52);
      ctx.lineTo(tipX - dir * 16 + sway * 0.8, py + 43);
      ctx.lineTo(tipX - dir * 22 + sway, py + 54);
      ctx.closePath();
      ctx.fill();

      // Crimson embroidered AC stripe
      ctx.fillStyle = theme.bannerMain;
      ctx.fillRect(tipX - dir * 22, py + 2, dir * 18, 3);

      // Rotating Animus Sync Diamond Halo above Perch
      var hy = py - 56 + Math.sin(t * 2.6) * 5;
      ctx.save();
      ctx.translate(px, hy);
      ctx.rotate(t * 0.9);
      ctx.strokeStyle = vp.synced ? '#6cf7ff' : '#ffd866';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var k = 0; k < 6; k++) {
        var ang = (k / 6) * Math.PI * 2;
        var r = 18;
        if (k === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // Mini golden eagle silhouette inside beacon
      ctx.strokeStyle = vp.synced ? '#d4fdff' : '#fff4c2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - 10, hy - 2);
      ctx.quadraticCurveTo(px - 4, hy - 8, px, hy);
      ctx.quadraticCurveTo(px + 4, hy - 8, px + 10, hy - 2);
      ctx.stroke();

      // Diegetic Viewpoint Prompt when player is nearby
      var pDist = player ? Math.hypot(player.x - px, player.y - py) : 999;
      if (pDist < 220) {
        var promptTxt = vp.synced ? 'LEAP OF FAITH  →  [SPACE]' : '[F] SYNCHRONIZE VIEWPOINT';
        ctx.font = '700 11px "Cinzel", "Trebuchet MS", sans-serif';
        var tw = ctx.measureText(promptTxt).width + 22;
        var prY = py - 94 + Math.sin(t * 4.5) * 3;
        ctx.fillStyle = 'rgba(8, 16, 26, 0.86)';
        _waRoundRect(ctx, px - tw * 0.5, prY - 12, tw, 24, 5);
        ctx.fill();
        ctx.strokeStyle = vp.synced ? '#6cf7ff' : '#ffd866';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = vp.synced ? '#d6fdff' : '#fff4cc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(promptTxt, px, prY + 0.5);
      }

      ctx.restore();
    }

    // 2. Lush Crimson-Petal & Golden-Leaf Leap of Faith Hay Bed far below!
    if (vp.hayX !== undefined && vp.hayY !== undefined) {
      var hx = vp.hayX;
      var hy2 = vp.hayY;
      var hw = vp.hayW || 150;
      var hh = vp.hayH || 42;

      if (this._inBounds(hx - 40, hy2 - 80, hw + 80, hh + 100, bounds)) {
        ctx.save();

        // Guiding vertical shimmer softly linking perch to hay bed once synced
        if (vp.synced) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          var lg = ctx.createLinearGradient(hx + hw * 0.5, hy2 - 140, hx + hw * 0.5, hy2 + hh);
          lg.addColorStop(0, 'rgba(255, 224, 130, 0)');
          lg.addColorStop(1, 'rgba(255, 196, 92, 0.28)');
          ctx.fillStyle = lg;
          ctx.fillRect(hx + 10, hy2 - 140, hw - 20, 140 + hh);
          ctx.restore();
        }

        // Lush billowing mound of golden jungle palm straw & foliage
        var moundGrad = ctx.createLinearGradient(hx, hy2 - 12, hx, hy2 + hh);
        moundGrad.addColorStop(0, '#f0c558');
        moundGrad.addColorStop(0.55, '#c48d33');
        moundGrad.addColorStop(1, '#7a4f1b');
        ctx.fillStyle = moundGrad;
        ctx.beginPath();
        ctx.moveTo(hx - 6, hy2 + hh);
        ctx.quadraticCurveTo(hx + hw * 0.15, hy2 - 14, hx + hw * 0.5, hy2 - 16);
        ctx.quadraticCurveTo(hx + hw * 0.85, hy2 - 14, hx + hw + 6, hy2 + hh);
        ctx.closePath();
        ctx.fill();

        // Golden straw tufts & emerald fern fronds peeking out
        for (var st = 0; st < 16; st++) {
          var sx = hx + 8 + (st / 15) * (hw - 16);
          var sy = hy2 + hh * 0.25 - Math.sin((st / 15) * Math.PI) * 14;
          ctx.strokeStyle = st % 3 === 0 ? '#3f8c46' : '#ffe285';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy + 12);
          ctx.lineTo(sx + (_waHash(st * 13) - 0.5) * 14, sy - 6);
          ctx.stroke();
        }

        // Vibrant crimson flower petals scattered atop the landing bed
        for (var pt = 0; pt < 14; pt++) {
          var ptx = hx + 12 + _waHash(pt * 29 + 1) * (hw - 24);
          var pty = hy2 + 4 + _waHash(pt * 41 + 2) * (hh * 0.55) - Math.sin(((ptx - hx) / hw) * Math.PI) * 10;
          ctx.fillStyle = pt % 2 === 0 ? '#d92638' : '#ff5268';
          ctx.beginPath();
          ctx.ellipse(ptx, pty, 5.5, 2.8, _waHash(pt * 7) * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }

        // Gently rising petals drifting above hay bed
        for (var fp = 0; fp < 5; fp++) {
          var cycle = (t * 0.45 + fp * 0.21) % 1;
          var fx = hx + hw * (0.15 + fp * 0.17) + Math.sin(t * 2 + fp * 2) * 10;
          var fy = hy2 - cycle * 44;
          ctx.fillStyle = 'rgba(235, 58, 76, ' + ((1 - cycle) * 0.78).toFixed(3) + ')';
          ctx.beginPath();
          ctx.ellipse(fx, fy, 4, 2, t * 2 + fp, 0, Math.PI * 2);
          ctx.fill();
        }

        // Rustic dark timber cart / sanctuary trough border
        ctx.fillStyle = '#472a16';
        ctx.fillRect(hx - 4, hy2 + hh - 14, hw + 8, 14);
        ctx.fillStyle = '#6b4223';
        ctx.fillRect(hx - 4, hy2 + hh - 14, hw + 8, 3);
        ctx.fillStyle = '#2d1a0d';
        ctx.fillRect(hx + 10, hy2 + hh - 14, 5, 14);
        ctx.fillRect(hx + hw - 15, hy2 + hh - 14, 5, 14);

        ctx.restore();
      }
    }
  };

  // ---------------------------------------------------------------------------
  // World-Space Eagle Vision Semantic Highlights
  // ---------------------------------------------------------------------------
  WorldRenderer.prototype._drawEagleVisionWorldHighlights = function (ctx, level, t, ev, bounds) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var pulse = 0.72 + 0.28 * Math.sin(t * 5.5);

    // 1. Climbable Ledges & Beams -> Icy Animus Cyan
    ctx.strokeStyle = 'rgba(72, 242, 255, ' + (ev * 0.78 * pulse).toFixed(3) + ')';
    ctx.lineWidth = 3;
    if (level.beams) {
      for (var bi = 0; bi < level.beams.length; bi++) {
        var bm = level.beams[bi];
        if (this._inBounds(bm.x, bm.y, bm.w, bm.h, bounds)) {
          ctx.strokeRect(bm.x - 1, bm.y - 1, bm.w + 2, (bm.h || 16) + 2);
        }
      }
    }
    if (level.walls) {
      for (var wli = 0; wli < level.walls.length; wli++) {
        var wl = level.walls[wli];
        if (this._inBounds(wl.x, wl.y, wl.w, wl.h, bounds)) {
          ctx.strokeRect(wl.x - 1, wl.y - 1, wl.w + 2, wl.h + 2);
        }
      }
    }
    if (level.solids) {
      ctx.beginPath();
      for (var si = 0; si < level.solids.length; si++) {
        var sol = level.solids[si];
        if (this._inBounds(sol.x, sol.y, sol.w, sol.h, bounds)) {
          ctx.moveTo(sol.x, sol.y + 1);
          ctx.lineTo(sol.x + sol.w, sol.y + 1);
        }
      }
      ctx.stroke();
    }

    // 2. Vault Obstacles -> Radiant Assassin Gold!
    if (level.vaults) {
      ctx.strokeStyle = 'rgba(255, 218, 86, ' + (ev * 0.92).toFixed(3) + ')';
      ctx.fillStyle = 'rgba(255, 206, 64, ' + (ev * 0.24 * pulse).toFixed(3) + ')';
      ctx.lineWidth = 3;
      for (var vi = 0; vi < level.vaults.length; vi++) {
        var vt = level.vaults[vi];
        if (this._inBounds(vt.x, vt.y, vt.w, vt.h, bounds)) {
          ctx.fillRect(vt.x, vt.y, vt.w, vt.h);
          ctx.strokeRect(vt.x - 2, vt.y - 2, vt.w + 4, vt.h + 4);
        }
      }
    }

    // 3. Hazards -> Vivid Crimson Danger Aura!
    if (level.hazards) {
      ctx.strokeStyle = 'rgba(255, 42, 74, ' + (ev * 0.95).toFixed(3) + ')';
      ctx.fillStyle = 'rgba(255, 32, 64, ' + (ev * 0.34 * pulse).toFixed(3) + ')';
      ctx.lineWidth = 2.8;
      for (var hi = 0; hi < level.hazards.length; hi++) {
        var hz = level.hazards[hi];
        if (this._inBounds(hz.x, hz.y, hz.w, hz.h, bounds)) {
          ctx.fillRect(hz.x, hz.y, hz.w, hz.h);
          ctx.strokeRect(hz.x - 2, hz.y - 2, hz.w + 4, hz.h + 4);
        }
      }
    }

    // 4. Relics & Viewpoint -> Blazing White-Gold Beacons!
    if (level.relics) {
      for (var ri = 0; ri < level.relics.length; ri++) {
        var rel = level.relics[ri];
        if (!rel.collected && this._inBounds(rel.x - 40, rel.y - 40, 80, 80, bounds)) {
          ctx.strokeStyle = 'rgba(255, 250, 210, ' + (ev * 0.95).toFixed(3) + ')';
          ctx.lineWidth = 2;
          ctx.beginPath();
          _waSafeArc(ctx, rel.x, rel.y, 24 + Math.sin(t * 7) * 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    if (level.viewpoint) {
      var vp = level.viewpoint;
      if (this._inBounds(vp.x - 100, vp.y - 100, 200, 200, bounds)) {
        ctx.strokeStyle = 'rgba(255, 252, 216, ' + (ev * 0.95).toFixed(3) + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        _waSafeArc(ctx, vp.x, vp.y - 20, 36 + Math.sin(t * 6) * 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  };

  // ---------------------------------------------------------------------------
  // 3. FOREGROUND PASS (Screen Coordinates: 0..viewW, 0..viewH)
  // ---------------------------------------------------------------------------
  WorldRenderer.prototype.drawForeground = function (ctx, level, camera, time, eagleVision) {
    if (!this.initialized) this.initTextures();
    var w = (camera && camera.viewW) || ctx.canvas.width || 1280;
    var h = (camera && camera.viewH) || ctx.canvas.height || 720;
    var camX = (camera && camera.x) || 0;
    var t = time || 0;
    var ev = _waClamp(eagleVision || 0, 0, 1);
    var theme = _waGetTheme(level);

    // 1. Eagle Vision Screen-Space Desaturation + Midnight Cobalt Wash + Animus Wireframe Grid
    if (ev > 0.01) {
      this._drawEagleVisionScreenPass(ctx, w, h, camX, t, ev);
    }

    // 2. Fast-Scrolling (1.28x parallax) Foreground Jungle Silhouettes (Palm Fronds & Monstera)
    this._drawForegroundFoliage(ctx, w, h, camX, t, theme, ev);

    // 3. Cinematic Vignette
    var vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.48,
      Math.max(10, Math.min(w, h) * 0.36),
      w * 0.5,
      h * 0.5,
      Math.max(20, Math.hypot(w, h) * 0.62)
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.75, ev > 0.2 ? 'rgba(6, 20, 42, 0.24)' : 'rgba(12, 14, 18, 0.14)');
    vig.addColorStop(1, ev > 0.2 ? 'rgba(4, 14, 34, 0.62)' : 'rgba(8, 10, 14, 0.46)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // 4. Micro Painterly Parchment / Stone Grain Overlay (subtle handcrafted feel)
    if (this.patterns.grain) {
      ctx.save();
      ctx.globalAlpha = 0.055;
      ctx.fillStyle = this.patterns.grain;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  };

  WorldRenderer.prototype._drawEagleVisionScreenPass = function (ctx, w, h, camX, t, ev) {
    ctx.save();

    // Midnight cobalt-indigo wash (stronger at edges, slightly clearer at center for character readability)
    var wash = ctx.createRadialGradient(
      w * 0.5, h * 0.5, Math.max(10, Math.min(w, h) * 0.15),
      w * 0.5, h * 0.5, Math.max(20, Math.hypot(w, h) * 0.58)
    );
    wash.addColorStop(0, 'rgba(8, 26, 56, ' + (ev * 0.22).toFixed(3) + ')');
    wash.addColorStop(0.65, 'rgba(7, 22, 52, ' + (ev * 0.44).toFixed(3) + ')');
    wash.addColorStop(1, 'rgba(4, 14, 38, ' + (ev * 0.66).toFixed(3) + ')');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);

    // Subtle Animus triangular wireframe grid overlay
    ctx.strokeStyle = 'rgba(72, 236, 255, ' + (ev * 0.11).toFixed(3) + ')';
    ctx.lineWidth = 1;
    var step = 96;
    var ox = -_waWrap(camX * 0.18, step);
    ctx.beginPath();
    for (var x = ox - step; x < w + step; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.58, h);
      ctx.moveTo(x + step, 0);
      ctx.lineTo(x + step - h * 0.58, h);
    }
    for (var y = 0; y < h; y += step * 0.86) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Gentle scrolling Animus horizontal pulse scanline
    var scanY = _waWrap(t * 150, h + 120) - 60;
    var sg = ctx.createLinearGradient(0, scanY - 35, 0, scanY + 35);
    sg.addColorStop(0, 'rgba(72, 240, 255, 0)');
    sg.addColorStop(0.5, 'rgba(92, 245, 255, ' + (ev * 0.14).toFixed(3) + ')');
    sg.addColorStop(1, 'rgba(72, 240, 255, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, scanY - 35, w, 70);

    ctx.restore();
  };

  WorldRenderer.prototype._drawForegroundFoliage = function (ctx, w, h, camX, t, theme, ev) {
    var period = 1040;
    var scroll = camX * 1.28;
    var offset = _waWrap(scroll, period);
    var col = _waMixColor(theme.fgFoliage, '#030c18', ev * 0.75);
    var rim = _waMixColor(theme.fgRim, '#1b6485', ev * 0.75, 0.35);

    ctx.save();
    for (var tile = -1; tile <= Math.ceil(w / period) + 1; tile++) {
      var tx = tile * period - offset;

      // Sweeping bottom palm frond silhouette (kept low at screen edge for zero obstruction)
      this._drawPalmFrond(ctx, tx + 110, h + 18, -0.58 + Math.sin(t * 1.3 + tile) * 0.03, 145, 1, col, rim);
      this._drawPalmFrond(ctx, tx + 680, h + 22, -2.52 + Math.cos(t * 1.1 + tile) * 0.03, 155, -1, col, rim);

      // Bold split monstera leaf cluster near bottom edge
      this._drawMonsteraSilhouette(ctx, tx + 430, h + 10, t, col, rim);

      // Delicate overhanging canopy tip along top edge
      this._drawPalmFrond(ctx, tx + 870, -14, 1.15 + Math.sin(t * 1.2 + 2) * 0.025, 110, 1, col, rim);
    }
    ctx.restore();
  };

  WorldRenderer.prototype._drawPalmFrond = function (ctx, x, y, angle, len, flip, col, rim) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Central spine
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -14 * flip, len, 6 * flip);
    ctx.stroke();

    // Sweeping leaflets along spine
    ctx.fillStyle = col;
    for (var i = 1; i <= 9; i++) {
      var frac = i / 10;
      var lx = len * frac;
      var ly = Math.sin(frac * Math.PI) * -10 * flip;
      var leafLen = (1 - Math.abs(frac - 0.45)) * 46;

      ctx.beginPath();
      ctx.ellipse(lx, ly - leafLen * 0.42, leafLen * 0.5, 4.5, -1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(lx, ly + leafLen * 0.42, leafLen * 0.5, 4.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle rim light along spine
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(12, -2);
    ctx.quadraticCurveTo(len * 0.5, -15 * flip, len * 0.85, 0);
    ctx.stroke();

    ctx.restore();
  };

  WorldRenderer.prototype._drawMonsteraSilhouette = function (ctx, x, y, t, col, rim) {
    var sway = Math.sin(t * 1.4 + x * 0.01) * 0.04;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);

    ctx.fillStyle = col;
    for (var i = -2; i <= 2; i++) {
      var a = -Math.PI * 0.5 + i * 0.28;
      var l = 52 - Math.abs(i) * 8;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * l * 0.55, Math.sin(a) * l * 0.55, l * 0.55, 11, a, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -48);
    ctx.stroke();

    ctx.restore();
  };

  BC.WorldRenderer = WorldRenderer;
})();

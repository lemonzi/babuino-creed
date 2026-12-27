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

  // Fast multi-pass glow stroke (replaces expensive ctx.shadowBlur!)
  function _waGlowRect(ctx, x, y, w, h, outerCol, midCol, coreCol, r) {
    var rad = r || 0;
    ctx.lineJoin = 'round';
    var widths = [11, 5, 2.2];
    var cols = [outerCol, midCol, coreCol];
    for (var i = 0; i < 3; i++) {
      ctx.strokeStyle = cols[i];
      ctx.lineWidth = widths[i];
      if (rad > 0) {
        _waRoundRect(ctx, x, y, w, h, rad);
        ctx.stroke();
      } else {
        ctx.strokeRect(x, y, w, h);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Art-Directed Assassin's Creed x Ancient Temple Jungle Palettes
  // Distinct visual identities:
  //   - dawn:     Golden-Amber Tulum Sunrise (warm amber sky, honey sandstone, golden rays)
  //   - aqueduct: Luminous Emerald-Jade Mist (jade-turquoise sky, pale mossy limestone, misty arches)
  //   - sanctum:  Torchlit Crimson Twilight  (indigo-plum twilight, ember horizon, obsidian-ochre stone)
  // ---------------------------------------------------------------------------
  var _waThemes = {
    dawn: {
      skyTop: '#294863',
      skyUpper: '#9e5d3e',
      skyMid: '#e69b49',
      skyHorizon: '#fce49f',
      sunCore: '#fffbeb',
      sunHalo: '#ffbe4d',
      sunXRatio: 0.74,
      sunYRatio: 0.25,
      sunRadius: 56,
      rayColor: '#ffe08a',
      rayAlpha: 0.16,
      cloudLit: '#ffe7b3',
      cloudShade: '#c47b4e',
      layer1: '#6e524e',
      layer1Mist: '#f2b872',
      layer2: '#4b4540',
      layer2Rim: '#ffca78',
      layer3: '#263a2c',
      layer3Dark: '#16261d',
      layer3Rim: '#99b854',
      layer4: '#17261c',
      layer4Vine: '#223824',
      valleyMist: '#f2be74',
      abyssMist: '#2d261f',
      stoneTint: 'rgba(232, 178, 102, 0.28)',
      stoneLight: '#ffe09e',
      stoneShadow: '#2b2a2e',
      mossLight: '#7cc752',
      mossMid: '#367d3f',
      mossDark: '#194526',
      waterBase: '#7bd4d4',
      waterDeep: '#358c96',
      waterFoam: '#fffdf2',
      fgFoliage: '#0f1b13',
      fgRim: '#788542',
      bannerMain: '#be242c',
      bannerTrim: '#f7ebd0',
      gold: '#f7c952'
    },
    aqueduct: {
      skyTop: '#0d3b4c',
      skyUpper: '#1c6d75',
      skyMid: '#5ab8ac',
      skyHorizon: '#d2f5ea',
      sunCore: '#f4fffc',
      sunHalo: '#8ef0da',
      sunXRatio: 0.67,
      sunYRatio: 0.21,
      sunRadius: 48,
      rayColor: '#c2faed',
      rayAlpha: 0.14,
      cloudLit: '#e0fcf4',
      cloudShade: '#4a9e9a',
      layer1: '#2d6169',
      layer1Mist: '#9de3d6',
      layer2: '#1d4d54',
      layer2Rim: '#9ef2e0',
      layer3: '#103b3b',
      layer3Dark: '#082426',
      layer3Rim: '#48c298',
      layer4: '#082426',
      layer4Vine: '#113b36',
      valleyMist: '#9ce6d8',
      abyssMist: '#0c2c33',
      stoneTint: 'rgba(116, 188, 178, 0.27)',
      stoneLight: '#daf7ed',
      stoneShadow: '#122b36',
      mossLight: '#56de8e',
      mossMid: '#1d8f5c',
      mossDark: '#0d4a33',
      waterBase: '#63e8f2',
      waterDeep: '#1a8ca8',
      waterFoam: '#f2ffff',
      fgFoliage: '#06181a',
      fgRim: '#329682',
      bannerMain: '#ad2032',
      bannerTrim: '#ebf7f2',
      gold: '#f0cf65'
    },
    sanctum: {
      skyTop: '#120f24',
      skyUpper: '#4a1c36',
      skyMid: '#9c3438',
      skyHorizon: '#ed8945',
      sunCore: '#fff2cc',
      sunHalo: '#ff6e36',
      sunXRatio: 0.78,
      sunYRatio: 0.27,
      sunRadius: 68,
      rayColor: '#ffa860',
      rayAlpha: 0.13,
      cloudLit: '#ffbd80',
      cloudShade: '#692438',
      layer1: '#3f2238',
      layer1Mist: '#c95e42',
      layer2: '#2d1a2c',
      layer2Rim: '#f0854e',
      layer3: '#1d1421',
      layer3Dark: '#100a14',
      layer3Rim: '#a3483b',
      layer4: '#120c17',
      layer4Vine: '#261726',
      valleyMist: '#c95c3e',
      abyssMist: '#1a0e1b',
      stoneTint: 'rgba(138, 72, 66, 0.28)',
      stoneLight: '#f7b67c',
      stoneShadow: '#181124',
      mossLight: '#619e56',
      mossMid: '#28593c',
      mossDark: '#122c23',
      waterBase: '#629ab8',
      waterDeep: '#2e5170',
      waterFoam: '#f5dec9',
      fgFoliage: '#0a070f',
      fgRim: '#783834',
      bannerMain: '#cf1f30',
      bannerTrim: '#f5dcba',
      gold: '#ffbe44'
    }
  };

  function _waGetTheme(level) {
    var key = (level && level.theme) || 'dawn';
    var base = _waThemes[key] || _waThemes.dawn;
    var ext = BC.PALETTES && BC.PALETTES[key];
    if (!ext) return base;
    // Blend selectively while preserving distinct art-directed biome skies & warmth
    return {
      skyTop: base.skyTop,
      skyUpper: base.skyUpper,
      skyMid: base.skyMid,
      skyHorizon: base.skyHorizon,
      sunCore: ext.sunColor || base.sunCore,
      sunHalo: base.sunHalo,
      sunXRatio: base.sunXRatio,
      sunYRatio: base.sunYRatio,
      sunRadius: base.sunRadius,
      rayColor: base.rayColor,
      rayAlpha: base.rayAlpha,
      cloudLit: base.cloudLit,
      cloudShade: base.cloudShade,
      layer1: base.layer1,
      layer1Mist: base.layer1Mist,
      layer2: base.layer2,
      layer2Rim: base.layer2Rim,
      layer3: base.layer3,
      layer3Dark: base.layer3Dark,
      layer3Rim: base.layer3Rim,
      layer4: base.layer4,
      layer4Vine: base.layer4Vine,
      valleyMist: base.valleyMist,
      abyssMist: base.abyssMist,
      stoneTint: base.stoneTint,
      stoneLight: base.stoneLight,
      stoneShadow: base.stoneShadow,
      mossLight: ext.mossLight || base.mossLight,
      mossMid: ext.mossMid || base.mossMid,
      mossDark: ext.mossDark || base.mossDark,
      waterBase: base.waterBase,
      waterDeep: base.waterDeep,
      waterFoam: base.waterFoam,
      fgFoliage: base.fgFoliage,
      fgRim: base.fgRim,
      bannerMain: ext.clothCrimson || base.bannerMain,
      bannerTrim: ext.clothWhite || base.bannerTrim,
      gold: ext.clothGold || base.gold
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

    ctx.fillStyle = dark ? '#1f252b' : '#3a342c';
    ctx.fillRect(0, 0, size, size);

    var rows = [
      { y: 0, h: 32, cols: [0, 44, 96, 128] },
      { y: 32, h: 32, cols: [0, 26, 78, 128] },
      { y: 64, h: 32, cols: [0, 56, 102, 128] },
      { y: 96, h: 32, cols: [0, 34, 88, 128] }
    ];

    var baseR = dark ? 70 : 126;
    var baseG = dark ? 73 : 118;
    var baseB = dark ? 72 : 102;

    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var i = 0; i < row.cols.length - 1; i++) {
        var bx = row.cols[i] + 1;
        var bw = row.cols[i + 1] - row.cols[i] - 2;
        var by = row.y + 1;
        var bh = row.h - 2;
        var h1 = _waHash(r * 17 + i * 31 + (dark ? 99 : 3));
        var h2 = _waHash(r * 41 + i * 13 + (dark ? 55 : 7));
        var delta = Math.round((h1 - 0.5) * 26);
        var warm = Math.round((h2 - 0.5) * 14);

        var cr = _waClamp(baseR + delta + warm, 28, 215);
        var cg = _waClamp(baseG + delta + Math.round(warm * 0.65), 28, 205);
        var cb = _waClamp(baseB + delta - Math.round(warm * 0.35), 26, 190);

        ctx.fillStyle = 'rgb(' + cr + ',' + cg + ',' + cb + ')';
        ctx.fillRect(bx, by, bw, bh);

        var g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
        g.addColorStop(0, dark ? 'rgba(255,238,208,0.12)' : 'rgba(255,244,214,0.18)');
        g.addColorStop(0.55, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(14,24,34,0.24)');
        ctx.fillStyle = g;
        ctx.fillRect(bx, by, bw, bh);

        // Chiseled top-left warm bevel & bottom-right cool shadow
        ctx.fillStyle = dark ? 'rgba(220,210,190,0.15)' : 'rgba(255,244,212,0.28)';
        ctx.fillRect(bx, by, bw, 2);
        ctx.fillRect(bx, by, 2, bh);
        ctx.fillStyle = 'rgba(15,24,32,0.36)';
        ctx.fillRect(bx, by + bh - 2, bw, 2);
        ctx.fillRect(bx + bw - 2, by, 2, bh);

        // Hairline weathered stone crack
        if (h1 > 0.52) {
          ctx.strokeStyle = 'rgba(20, 24, 28, 0.40)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          var cx = bx + bw * (0.22 + h2 * 0.55);
          ctx.moveTo(cx, by + 2);
          ctx.lineTo(cx + (h1 - 0.7) * 15, by + bh * 0.48);
          ctx.lineTo(cx + (h2 - 0.5) * 13, by + bh * 0.88);
          ctx.stroke();
        }
      }
    }

    // Sandstone pitting & lichen speckles
    for (var s = 0; s < 180; s++) {
      var sx = _waHash(s * 19.3 + 1) * size;
      var sy = _waHash(s * 29.7 + 2) * size;
      var sr = 0.7 + _waHash(s * 7.1) * 1.5;
      var isMoss = s % 10 === 0;
      ctx.fillStyle = isMoss
        ? 'rgba(54, 118, 68, 0.24)'
        : s % 2 === 0
          ? 'rgba(255, 240, 205, 0.09)'
          : 'rgba(18, 22, 26, 0.15)';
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

    ctx.fillStyle = 'rgba(255, 236, 195, 0.28)';
    ctx.fillRect(0, 2, w, 2);
    ctx.fillRect(0, h - 6, w, 2);
    ctx.fillStyle = 'rgba(18, 22, 28, 0.46)';
    ctx.fillRect(0, 5, w, 2);
    ctx.fillRect(0, h - 3, w, 2);

    for (var i = 0; i < 2; i++) {
      var ox = i * 64 + 32;
      var oy = 32;

      ctx.strokeStyle = 'rgba(18, 20, 24, 0.52)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 20);
      ctx.lineTo(ox + 24, oy);
      ctx.lineTo(ox, oy + 20);
      ctx.lineTo(ox - 24, oy);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 234, 184, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ox - 23, oy);
      ctx.lineTo(ox, oy - 19);
      ctx.lineTo(ox + 23, oy);
      ctx.stroke();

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

      ctx.strokeStyle = 'rgba(255, 226, 160, 0.36)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ox - 10, oy + 10);
      ctx.lineTo(ox, oy - 12);
      ctx.lineTo(ox + 10, oy + 10);
      ctx.stroke();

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
    g.addColorStop(0, '#916039');
    g.addColorStop(0.28, '#6e4527');
    g.addColorStop(0.75, '#4f2f1a');
    g.addColorStop(1, '#311b0e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (var y = 2; y < h - 2; y += 2.5) {
      var h1 = _waHash(y * 13.7);
      ctx.strokeStyle = h1 > 0.5 ? 'rgba(255, 215, 160, 0.12)' : 'rgba(20, 10, 5, 0.26)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.33, y + (h1 - 0.5) * 3, w * 0.66, y - (h1 - 0.5) * 3, w, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(30, 14, 6, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(42, 16, 8, 3.2, 0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(104, 13, 6, 2.5, -0.05, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 224, 174, 0.30)';
    ctx.fillRect(0, 0, w, 2);

    return c;
  }

  function _waBuildMossCapTexture() {
    var w = 128;
    var h = 28;
    var c = _waMakeCanvas(w, h);
    if (!c) return null;
    var ctx = c.getContext('2d');

    ctx.fillStyle = '#184a2d';
    ctx.fillRect(0, 0, w, 10);

    for (var x = 0; x < w; x += 6) {
      var h1 = _waHash(x * 7.3 + 5);
      var drop = 8 + h1 * 12;
      ctx.fillStyle = h1 > 0.5 ? '#28703e' : '#1b5431';
      ctx.beginPath();
      _waSafeArc(ctx, x + 3, 7, 4 + h1 * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + 1, 7, 4, drop * 0.55);
      ctx.beginPath();
      _waSafeArc(ctx, x + 3, 7 + drop * 0.55, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    for (var gx = 1; gx < w; gx += 4) {
      var gh = _waHash(gx * 11.1);
      ctx.fillStyle = gh > 0.45 ? '#6cc758' : '#429e4a';
      ctx.fillRect(gx, 0, 2.5, 4 + gh * 4);
    }
    ctx.fillStyle = 'rgba(222, 255, 156, 0.38)';
    ctx.fillRect(0, 0, w, 2);

    return c;
  }

  function _waBuildGrainTexture() {
    var size = 96;
    var c = _waMakeCanvas(size, size);
    if (!c) return null;
    var ctx = c.getContext('2d');

    for (var i = 0; i < 850; i++) {
      var x = Math.floor(_waHash(i * 12.9898) * size);
      var y = Math.floor(_waHash(i * 78.233 + 11) * size);
      var bright = _waHash(i * 45.164 + 7) > 0.5;
      ctx.fillStyle = bright ? 'rgba(255, 245, 224, 0.19)' : 'rgba(22, 18, 14, 0.21)';
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    ctx.strokeStyle = 'rgba(255, 240, 210, 0.08)';
    ctx.lineWidth = 1;
    for (var k = 0; k < 16; k++) {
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

    // 1. Rich 4-stop Painterly Sky Gradient
    var skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, _waMixColor(theme.skyTop, '#051021', ev * 0.88));
    skyGrad.addColorStop(0.28, _waMixColor(theme.skyUpper, '#091b36', ev * 0.88));
    skyGrad.addColorStop(0.62, _waMixColor(theme.skyMid, '#0e2b4d', ev * 0.86));
    skyGrad.addColorStop(1, _waMixColor(theme.skyHorizon, '#153d63', ev * 0.84));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle Animus geometric triangles etched in upper sky
    this._drawAnimusSkyGeometry(ctx, w, h, camX, t, ev);

    // 3. Glowing Sun / Moon disc & concentric atmospheric solar bloom
    var sunX = w * theme.sunXRatio - _waWrap(camX * 0.015, w * 0.35) + w * 0.12;
    var sunY = h * theme.sunYRatio - (camY - 700) * 0.025;
    var sunR = theme.sunRadius;

    var haloGrad = ctx.createRadialGradient(sunX, sunY, Math.max(1, sunR * 0.25), sunX, sunY, Math.max(2, sunR * 6.0));
    haloGrad.addColorStop(0, _waMixColor(theme.sunCore, '#90f7ff', ev * 0.72, 0.94));
    haloGrad.addColorStop(0.18, _waMixColor(theme.sunHalo, '#2898cc', ev * 0.76, 0.50));
    haloGrad.addColorStop(0.50, _waMixColor(theme.sunHalo, '#104470', ev * 0.80, 0.18));
    haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    _waSafeArc(ctx, sunX, sunY, sunR * 6.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = _waMixColor(theme.sunCore, '#dffcff', ev * 0.72, 0.96);
    ctx.beginPath();
    _waSafeArc(ctx, sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // 4. Painterly Atmospheric Mist Ribbons & Scalloped Sunlit Cloud Banks (NO flat ovals!)
    this._drawPainterlySkyMist(ctx, w, h, camX, t, theme, ev);

    // 5. Parallax Layer 1 (0.08x): Distant Misty Peaks & Stepped Mayan Pyramids
    this._drawParallaxLayer1(ctx, w, h, camX, camY, t, theme, ev);

    // 6. Soaring Golden Eagle circling high over the temple skyline
    this._drawSoaringEagle(ctx, w, h, camX, t, theme, ev);

    // 7. Parallax Layer 2 (0.20x): Ruined Aqueduct Arches & Ancient Watchtowers
    this._drawParallaxLayer2(ctx, w, h, camX, camY, theme, ev);

    // 8. Volumetric Angled God Rays piercing through canopy
    this._drawGodRays(ctx, w, h, sunX, sunY, camX, t, theme, ev);

    // 9. Parallax Layer 3 (0.38x): Organic Gnarled Rainforest Ceiba / Banyan Canopy
    this._drawParallaxLayer3(ctx, w, h, camX, camY, t, theme, ev);

    // 10. Parallax Layer 4 (0.62x): Mossy Temple Pillars, Swaying Lianas & Tropical Silhouettes
    this._drawParallaxLayer4(ctx, w, h, camX, camY, t, theme, ev);

    // Soft valley mist along bottom of viewport for atmospheric depth
    var mistGrad = ctx.createLinearGradient(0, h * 0.64, 0, h);
    mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
    mistGrad.addColorStop(1, _waMixColor(theme.valleyMist, '#09243d', ev * 0.85, 0.36));
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, h * 0.64, w, h * 0.36);
  };

  WorldRenderer.prototype._drawAnimusSkyGeometry = function (ctx, w, h, camX, t, ev) {
    var baseAlpha = 0.04 + ev * 0.16;
    ctx.save();
    ctx.strokeStyle = ev > 0.15
      ? 'rgba(86, 240, 255, ' + baseAlpha.toFixed(3) + ')'
      : 'rgba(255, 245, 215, ' + baseAlpha.toFixed(3) + ')';
    ctx.lineWidth = 1;

    var cell = 136;
    var ox = -_waWrap(camX * 0.04, cell);
    for (var x = ox - cell; x < w + cell; x += cell) {
      for (var y = -20; y < h * 0.54; y += cell * 0.86) {
        var idx = Math.floor((x - ox) / cell) * 7 + Math.floor(y / 115) * 13;
        var pulse = 0.5 + 0.5 * Math.sin(t * 1.1 + idx * 0.9);
        if (_waHash(idx) > 0.60 || ev > 0.25) {
          ctx.globalAlpha = (0.32 + pulse * 0.68) * (ev > 0.2 ? 0.9 : 0.6);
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

  WorldRenderer.prototype._drawPainterlySkyMist = function (ctx, w, h, camX, t, theme, ev) {
    ctx.save();

    // 1. Soft feathered atmospheric horizon haze bands
    var bands = [
      { y: h * 0.22, thick: 84, a: 0.12 },
      { y: h * 0.42, thick: 115, a: 0.16 }
    ];
    for (var b = 0; b < bands.length; b++) {
      var bd = bands[b];
      var bg = ctx.createLinearGradient(0, bd.y - bd.thick * 0.5, 0, bd.y + bd.thick * 0.5);
      bg.addColorStop(0, 'rgba(0,0,0,0)');
      bg.addColorStop(0.5, _waMixColor(theme.cloudLit, '#1f5a85', ev * 0.82, bd.a));
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, bd.y - bd.thick * 0.5, w, bd.thick);
    }

    // 2. Painterly scalloped cloud banks (soft radial puffs, zero hard oval outlines!)
    var period = 920;
    var scroll = camX * 0.028 + t * 4.5;
    var offset = _waWrap(scroll, period);

    for (var tile = -1; tile <= Math.ceil(w / period) + 1; tile++) {
      var tx = tile * period - offset;
      var banks = [
        { x: tx + 160, y: h * 0.26, scale: 1.0 },
        { x: tx + 520, y: h * 0.18, scale: 0.85 },
        { x: tx + 780, y: h * 0.34, scale: 1.15 }
      ];
      for (var k = 0; k < banks.length; k++) {
        var bk = banks[k];
        var puffs = [
          { dx: -72, dy: 8, r: 44 },
          { dx: -26, dy: -8, r: 58 },
          { dx: 28, dy: -4, r: 52 },
          { dx: 76, dy: 10, r: 40 }
        ];
        for (var p = 0; p < puffs.length; p++) {
          var pf = puffs[p];
          var px = bk.x + pf.dx * bk.scale;
          var py = bk.y + pf.dy * bk.scale + Math.sin(t * 0.25 + k + p) * 2.5;
          var pr = pf.r * bk.scale;
          var cg = ctx.createRadialGradient(px, py - pr * 0.25, 2, px, py, Math.max(4, pr));
          cg.addColorStop(0, _waMixColor(theme.cloudLit, '#3a8ab5', ev * 0.8, 0.20));
          cg.addColorStop(0.55, _waMixColor(theme.cloudShade, '#173f63', ev * 0.8, 0.08));
          cg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          _waSafeArc(ctx, px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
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
    var rim = _waMixColor(theme.layer1Mist, '#26658c', ev * 0.8, 0.40);

    ctx.save();
    for (var tile = -1; tile <= Math.ceil(w / period) + 1; tile++) {
      var tx = tile * period - offset;

      // Distant volcanic/jungle mountain ridges
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(tx, h + 20);
      ctx.lineTo(tx, baseY - 38);
      ctx.lineTo(tx + 120, baseY - 128);
      ctx.lineTo(tx + 240, baseY - 68);
      ctx.lineTo(tx + 380, baseY - 170);
      ctx.lineTo(tx + 510, baseY - 82);
      ctx.lineTo(tx + 680, baseY - 144);
      ctx.lineTo(tx + 820, baseY - 92);
      ctx.lineTo(tx + period, baseY - 38);
      ctx.lineTo(tx + period, h + 20);
      ctx.closePath();
      ctx.fill();

      // Sunlit mountain ridge rim highlight
      ctx.strokeStyle = rim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx + 120, baseY - 128);
      ctx.lineTo(tx + 240, baseY - 68);
      ctx.lineTo(tx + 380, baseY - 170);
      ctx.lineTo(tx + 510, baseY - 82);
      ctx.stroke();

      // Stepped Mayan Jungle Pyramid silhouette (Tikal / El Castillo)
      var px = tx + 520;
      var py = baseY - 52;
      ctx.fillStyle = _waMixColor(theme.layer1, '#091b30', ev * 0.85);
      for (var step = 0; step < 5; step++) {
        var sw = 132 - step * 21;
        var sh = 17;
        ctx.fillRect(px - sw * 0.5, py - step * sh, sw, sh + 2);
      }
      ctx.fillRect(px - 18, py - 5 * 17 - 16, 36, 18);
      ctx.fillRect(px - 12, py - 5 * 17 - 24, 24, 9);

      // Sunlit golden/jade step rims
      ctx.fillStyle = rim;
      for (var s2 = 0; s2 < 5; s2++) {
        var sw2 = 132 - s2 * 21;
        ctx.fillRect(px - sw2 * 0.5, py - s2 * 17, sw2, 2);
      }

      // Faint ceremonial incense wisp rising from distant pyramid sanctuary
      var wispAlpha = (0.16 - ev * 0.08);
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

    // Luminous atmospheric mist veil separating mountain peaks from aqueduct ruins
    var veil = ctx.createLinearGradient(0, baseY - 125, 0, baseY + 120);
    veil.addColorStop(0, 'rgba(0,0,0,0)');
    veil.addColorStop(0.62, _waMixColor(theme.layer1Mist, '#0f3252', ev * 0.85, 0.34));
    veil.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, baseY - 125, w, 245);
    ctx.restore();
  };

  WorldRenderer.prototype._drawSoaringEagle = function (ctx, w, h, camX, t, theme, ev) {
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

    ctx.strokeStyle = ev > 0.2 ? '#9af7ff' : _waMixColor('#241c1a', theme.sunHalo, 0.18);
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(-22, -flap * 0.85);
    ctx.quadraticCurveTo(-11, -7 - flap * 0.45, 0, 0);
    ctx.quadraticCurveTo(11, -7 - flap * 0.45, 22, -flap * 0.85);
    ctx.stroke();

    ctx.strokeStyle = ev > 0.2 ? 'rgba(130, 248, 255, 0.88)' : _waRgba(theme.sunCore, 0.72);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-21, -flap * 0.85 - 1.2);
    ctx.quadraticCurveTo(-10, -8.2 - flap * 0.45, 0, -1.2);
    ctx.quadraticCurveTo(10, -8.2 - flap * 0.45, 21, -flap * 0.85 - 1.2);
    ctx.stroke();

    ctx.fillStyle = ev > 0.2 ? '#ffffff' : '#2a201b';
    ctx.beginPath();
    ctx.ellipse(0, 1, 5.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    if (ev > 0.15) {
      ctx.strokeStyle = 'rgba(120, 248, 255, ' + (ev * 0.62).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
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
    var rim = _waMixColor(theme.layer2Rim, '#38a2cc', ev * 0.8, 0.42);

    ctx.save();
    for (var tile = -1; tile <= Math.ceil(w / period) + 1; tile++) {
      var tx = tile * period - offset;

      ctx.fillStyle = col;

      // Monumental ruined stone aqueduct span with double-tier arches
      var aqY = baseY - 118;
      ctx.fillRect(tx + 24, aqY, 404, 18);
      ctx.fillStyle = rim;
      ctx.fillRect(tx + 24, aqY, 404, 2.5);
      // Recessed stone water channel notch along top of aqueduct
      ctx.fillStyle = _waMixColor(theme.waterBase, '#1e7ba6', ev * 0.8, 0.25);
      ctx.fillRect(tx + 34, aqY - 3, 384, 3);
      ctx.fillStyle = col;

      for (var a = 0; a < 4; a++) {
        var px = tx + 38 + a * 98;
        ctx.fillRect(px, aqY + 14, 24, h - aqY + 30);
        // Sunlit stone pier edge
        ctx.fillStyle = rim;
        ctx.fillRect(px, aqY + 14, 2, 130);
        ctx.fillStyle = col;

        if (a < 3) {
          ctx.beginPath();
          ctx.moveTo(px + 24, aqY + 14);
          ctx.lineTo(px + 98, aqY + 14);
          ctx.lineTo(px + 98, aqY + 64);
          ctx.arc(px + 61, aqY + 64, 37, 0, Math.PI, true);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Crumbled ancient watchtower & stepped spire on right half
      var twX = tx + 560;
      var twY = baseY - 182;
      ctx.fillRect(twX, twY, 74, h - twY + 30);
      ctx.fillRect(twX - 8, twY - 12, 90, 14);
      ctx.fillRect(twX + 8, twY - 30, 58, 20);
      ctx.fillStyle = _waMixColor(theme.skyHorizon, '#184e73', ev * 0.8, 0.48);
      ctx.fillRect(twX + 30, twY + 26, 14, 34);
      ctx.beginPath();
      _waSafeArc(ctx, twX + 37, twY + 26, 7, Math.PI, 0);
      ctx.fill();

      ctx.fillStyle = rim;
      ctx.fillRect(twX - 8, twY - 12, 90, 2.2);
      ctx.fillRect(twX, twY, 2.5, 165);

      // Soft forested ridge silhouette behind arches
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(tx, h + 20);
      ctx.lineTo(tx, baseY + 15);
      for (var rx = 0; rx <= period; rx += 56) {
        var bump = Math.sin(rx * 0.017 + 1.2) * 24 + Math.cos(rx * 0.039) * 14;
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
      var rayW = 58 + _waHash(seed + 1) * 90;
      var slant = -195 - _waHash(seed + 2) * 85;
      var alpha = theme.rayAlpha * shimmer * fade;

      var grad = ctx.createLinearGradient(basePos, 0, basePos + slant * 0.5, h * 0.94);
      grad.addColorStop(0, _waRgba(theme.rayColor, alpha * 1.2));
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

  // ---------------------------------------------------------------------------
  // Organic Botanical Rainforest Canopy (Layer 3 — NO cartoon mushroom ovals!)
  // Gnarled flared trunks, branching crooked boughs, irregular multi-lobe
  // leafy foliage clusters with sunlit top-left leaf highlights & cool underside
  // ---------------------------------------------------------------------------
  WorldRenderer.prototype._drawOrganicCanopyCluster = function (ctx, cx, cy, rx, ry, seed, darkCol, bodyCol, rimCol) {
    // 1. Deep shadowed canopy underside
    ctx.fillStyle = darkCol;
    var underLobes = 7;
    for (var u = 0; u < underLobes; u++) {
      var uf = (u / (underLobes - 1)) * 2 - 1;
      var ux = cx + uf * rx * 0.84;
      var uy = cy + ry * 0.24 + Math.abs(uf) * ry * 0.22 + (_waHash(seed + u * 7.1) - 0.5) * 10;
      var ur = ry * (0.42 + (1 - Math.abs(uf) * 0.45) * 0.28 + _waHash(seed + u * 11.3) * 0.14);
      ctx.beginPath();
      _waSafeArc(ctx, ux, uy, ur, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Irregular scalloped main leafy silhouette
    ctx.fillStyle = bodyCol;
    var lobes = 11;
    for (var i = 0; i < lobes; i++) {
      var frac = (i / (lobes - 1)) * 2 - 1;
      var h1 = _waHash(seed + i * 19.3);
      var h2 = _waHash(seed + i * 31.7);
      var lx = cx + frac * rx * (0.86 + h1 * 0.12);
      var arch = (1 - frac * frac) * ry * 0.62;
      var ly = cy - arch + (h2 - 0.5) * ry * 0.34;
      var lr = ry * (0.34 + (1 - Math.abs(frac) * 0.42) * 0.34 + h1 * 0.15);
      ctx.beginPath();
      _waSafeArc(ctx, lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Sunlit top-left botanical leaf-tuft highlights
    ctx.fillStyle = rimCol;
    for (var k = 0; k < 6; k++) {
      var kf = -0.78 + k * 0.28;
      var kh = _waHash(seed + k * 43.1 + 5);
      var hx = cx + kf * rx * 0.85;
      var hy = cy - (1 - kf * kf) * ry * 0.72 - 6 + kh * 10;
      var hr = ry * (0.20 + (1 - Math.abs(kf) * 0.5) * 0.18);
      ctx.beginPath();
      ctx.ellipse(hx, hy, hr * 1.25, hr * 0.65, kf * 0.35 - 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Organic jagged palm/branch frond wisps poking out of crown edges
    ctx.fillStyle = bodyCol;
    for (var f = 0; f < 5; f++) {
      var side = f % 2 === 0 ? -1 : 1;
      var fx = cx + side * rx * (0.72 + _waHash(seed + f * 9.7) * 0.28);
      var fy = cy - ry * 0.15 + (f - 2) * 9;
      var fang = side * (0.25 + _waHash(seed + f * 13.3) * 0.45);
      ctx.beginPath();
      ctx.ellipse(fx, fy, 26, 6.5, fang, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  WorldRenderer.prototype._drawParallaxLayer3 = function (ctx, w, h, camX, camY, t, theme, ev) {
    var period = 780;
    var scroll = camX * 0.38;
    var offset = _waWrap(scroll, period);
    var baseY = h * 0.87 - (camY - 750) * 0.14;
    var bodyCol = _waMixColor(theme.layer3, '#07182b', ev * 0.85);
    var darkCol = _waMixColor(theme.layer3Dark, '#040f1d', ev * 0.85);
    var rimCol = _waMixColor(theme.layer3Rim, '#237ca6', ev * 0.8, 0.44);

    ctx.save();
    for (var tile = -1; tile <= Math.ceil(w / period) + 1; tile++) {
      var tx = tile * period - offset;

      var trees = [
        { x: tx + 150, tw: 46, topY: baseY - 385, spread: 185, lean: -14, seed: 11.3 },
        { x: tx + 535, tw: 56, topY: baseY - 435, spread: 215, lean: 18, seed: 29.7 }
      ];

      for (var j = 0; j < trees.length; j++) {
        var tr = trees[j];
        var forkY = tr.topY + 115;

        // 1. Gnarled sinuous trunk with flared rainforest buttress roots
        ctx.fillStyle = darkCol;
        ctx.beginPath();
        ctx.moveTo(tr.x - tr.tw * 1.65, h + 40);
        ctx.quadraticCurveTo(tr.x - tr.tw * 0.72, baseY - 45, tr.x - tr.tw * 0.42 + tr.lean * 0.3, forkY + 45);
        ctx.quadraticCurveTo(tr.x - tr.tw * 0.32 + tr.lean * 0.7, forkY - 10, tr.x - tr.tw * 0.24 + tr.lean, tr.topY + 35);
        ctx.lineTo(tr.x + tr.tw * 0.24 + tr.lean, tr.topY + 35);
        ctx.quadraticCurveTo(tr.x + tr.tw * 0.36 + tr.lean * 0.7, forkY - 10, tr.x + tr.tw * 0.45 + tr.lean * 0.3, forkY + 45);
        ctx.quadraticCurveTo(tr.x + tr.tw * 0.78, baseY - 45, tr.x + tr.tw * 1.75, h + 40);
        ctx.closePath();
        ctx.fill();

        // Subtle sunlit bark edge along trunk
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(tr.x + tr.tw * 0.22 + tr.lean, tr.topY + 48);
        ctx.quadraticCurveTo(tr.x + tr.tw * 0.42 + tr.lean * 0.3, forkY + 45, tr.x + tr.tw * 1.15, baseY + 60);
        ctx.stroke();

        // 2. Crooked branching boughs reaching out into canopy
        ctx.strokeStyle = darkCol;
        ctx.lineCap = 'round';
        var boughs = [
          { dx: -tr.spread * 0.62, dy: -22, w: 18 },
          { dx: tr.spread * 0.58, dy: -30, w: 17 },
          { dx: -tr.spread * 0.26, dy: -75, w: 14 },
          { dx: tr.spread * 0.28, dy: -82, w: 14 }
        ];
        for (var b = 0; b < boughs.length; b++) {
          var bg = boughs[b];
          ctx.lineWidth = bg.w;
          ctx.beginPath();
          ctx.moveTo(tr.x + tr.lean * 0.6, forkY);
          ctx.quadraticCurveTo(
            tr.x + bg.dx * 0.45 + tr.lean,
            forkY + bg.dy * 0.25 - 12,
            tr.x + bg.dx + tr.lean,
            forkY + bg.dy
          );
          ctx.stroke();
        }

        // 3. Hanging aerial banyan roots & leafy jungle tendrils swaying softly
        ctx.strokeStyle = darkCol;
        ctx.lineWidth = 2;
        for (var r = 0; r < 6; r++) {
          var rx = tr.x + tr.lean - tr.spread * 0.62 + r * (tr.spread * 0.25);
          var rLen = 105 + _waHash(tr.seed + r * 23) * 145;
          var sway = Math.sin(t * 0.85 + r * 1.4 + j) * 9;
          ctx.beginPath();
          ctx.moveTo(rx, tr.topY + 64);
          ctx.quadraticCurveTo(rx + sway * 0.5, tr.topY + 64 + rLen * 0.55, rx + sway, tr.topY + 64 + rLen);
          ctx.stroke();
        }

        // 4. Multi-cluster organic scalloped rainforest leafy crowns
        this._drawOrganicCanopyCluster(
          ctx,
          tr.x + tr.lean - tr.spread * 0.54,
          tr.topY + 46,
          tr.spread * 0.46,
          52,
          tr.seed + 1.1,
          darkCol,
          bodyCol,
          rimCol
        );
        this._drawOrganicCanopyCluster(
          ctx,
          tr.x + tr.lean + tr.spread * 0.52,
          tr.topY + 40,
          tr.spread * 0.48,
          54,
          tr.seed + 4.7,
          darkCol,
          bodyCol,
          rimCol
        );
        this._drawOrganicCanopyCluster(
          ctx,
          tr.x + tr.lean,
          tr.topY - 8,
          tr.spread * 0.58,
          64,
          tr.seed + 9.3,
          darkCol,
          bodyCol,
          rimCol
        );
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
      ctx.fillRect(px - 8, py - 10, 52, 12);
      ctx.fillRect(px - 4, py - 18, 28, 9);

      // Hanging jungle lianas from upper canopy
      ctx.strokeStyle = vineCol;
      ctx.lineWidth = 2.5;
      for (var v = 0; v < 4; v++) {
        var vx = tx + 65 + v * 155;
        var vLen = 155 + _waHash(v * 29 + 4) * 175;
        var vSway = Math.sin(t * 1.15 + v * 1.8) * 14;
        ctx.beginPath();
        ctx.moveTo(vx, -10);
        ctx.quadraticCurveTo(vx + vSway * 0.6, vLen * 0.5, vx + vSway, vLen);
        ctx.stroke();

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

    // 1. Waterfalls (anchored into mossy carved aqueduct sluices!)
    if (level.waterfalls) {
      for (var wi = 0; wi < level.waterfalls.length; wi++) {
        var wf = level.waterfalls[wi];
        if (this._inBounds(wf.x - 40, wf.y - 60, wf.w + 80, wf.h + 100, bounds)) {
          this._drawWaterfall(ctx, wf, t, theme, ev);
        }
      }
    }

    // 2. Diegetic World Cues
    if (level.cues) {
      for (var ci = 0; ci < level.cues.length; ci++) {
        var cue = level.cues[ci];
        if (this._inBounds(cue.x - 140, cue.y - 100, 280, 200, bounds)) {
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

    // 4. Interactive Temple Solids (with Mayan recessed arches, roots & abyss fade!)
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

    // 7. Braziers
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

    // 9. Hazards
    if (level.hazards) {
      for (var hi = 0; hi < level.hazards.length; hi++) {
        var hz = level.hazards[hi];
        if (this._inBounds(hz.x - 20, hz.y - 30, hz.w + 40, hz.h + 40, bounds)) {
          this._drawHazard(ctx, hz, t, theme, ev);
        }
      }
    }

    // 10. Relics
    if (level.relics) {
      for (var ri = 0; ri < level.relics.length; ri++) {
        var rel = level.relics[ri];
        if (!rel.collected && this._inBounds(rel.x - 50, rel.y - 50, 100, 100, bounds)) {
          this._drawRelic(ctx, rel, t, theme, ev);
        }
      }
    }

    // 11. Viewpoint Eagle Perch & Leap of Faith Hay Bed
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

  // ---------------------------------------------------------------------------
  // Anchored Mayan Aqueduct Sluice Waterfalls (Zero Floating Tops!)
  // ---------------------------------------------------------------------------
  WorldRenderer.prototype._drawWaterfall = function (ctx, wf, t, theme, ev) {
    var x = wf.x;
    var y = wf.y;
    var w = wf.w;
    var h = wf.h;

    ctx.save();

    // 1. Silky multi-layered falling cascade sheet (tapers softly at edges)
    var horizGrad = ctx.createLinearGradient(x, y, x + w, y);
    horizGrad.addColorStop(0, _waMixColor(theme.waterDeep, '#145878', ev * 0.65, 0.26));
    horizGrad.addColorStop(0.14, _waMixColor(theme.waterBase, '#2698bc', ev * 0.6, 0.58));
    horizGrad.addColorStop(0.5, _waMixColor(theme.waterFoam, '#7ef4ff', ev * 0.5, 0.64));
    horizGrad.addColorStop(0.86, _waMixColor(theme.waterBase, '#2698bc', ev * 0.6, 0.58));
    horizGrad.addColorStop(1, _waMixColor(theme.waterDeep, '#145878', ev * 0.65, 0.26));
    ctx.fillStyle = horizGrad;
    ctx.fillRect(x, y + 6, w, h - 6);

    // Subtle vertical mist sheen
    var vertGrad = ctx.createLinearGradient(x, y, x, y + h);
    vertGrad.addColorStop(0, _waMixColor(theme.waterFoam, '#9af8ff', ev * 0.5, 0.55));
    vertGrad.addColorStop(0.16, 'rgba(255,255,255,0)');
    vertGrad.addColorStop(0.82, 'rgba(255,255,255,0)');
    vertGrad.addColorStop(1, _waMixColor(theme.waterFoam, '#9af8ff', ev * 0.5, 0.72));
    ctx.fillStyle = vertGrad;
    ctx.fillRect(x, y + 6, w, h - 6);

    // Silky animated vertical water ribbons (soft feathered gradients, not chunky blocks)
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y + 6, w, h - 6);
    ctx.clip();

    var stripeCount = Math.max(5, Math.floor(w / 12));
    for (var i = 0; i < stripeCount; i++) {
      var frac = (i + 0.5) / stripeCount;
      var sx = x + frac * w + Math.sin(t * 2.2 + i * 1.3) * 2.2;
      var sw = 2.0 + _waHash(i * 11 + x) * 4.2;
      var speed = 280 + _waHash(i * 17) * 160;
      var dashLen = 75 + _waHash(i * 23) * 90;
      var gap = 58;
      var cycle = dashLen + gap;
      var yOff = _waWrap(t * speed + i * 47, cycle);
      var edgeFade = Math.sin(frac * Math.PI);

      ctx.fillStyle = i % 2 === 0
        ? _waRgba(theme.waterFoam, 0.34 * edgeFade)
        : _waRgba('#ffffff', 0.22 * edgeFade);

      for (var sy = y - cycle + yOff; sy < y + h; sy += cycle) {
        _waRoundRect(ctx, sx - sw * 0.5, sy, sw, dashLen, sw * 0.5);
        ctx.fill();
      }
    }
    ctx.restore();

    // 2. Mossy Carved Mayan Aqueduct Sluice / Spillway Head anchoring the top!
    var capPad = 24;
    var capX = x - capPad;
    var capW = w + capPad * 2;
    var capH = 32;
    var capY = y - 16;

    // Shadow cast beneath overhanging stone spillway
    ctx.fillStyle = 'rgba(10, 18, 26, 0.44)';
    ctx.fillRect(x - 6, y + 10, w + 12, 12);

    // Stone aqueduct head masonry & flanking sluice cheeks
    ctx.fillStyle = this.patterns.stoneDark || '#4b504e';
    ctx.fillRect(capX, capY, capW, capH);
    ctx.fillStyle = theme.stoneTint;
    ctx.fillRect(capX, capY, capW, capH);

    // Stepped stone side pillars framing the waterfall mouth
    ctx.fillStyle = this.patterns.stone || '#6c6659';
    ctx.fillRect(capX - 6, capY - 6, 26, capH + 14);
    ctx.fillRect(capX + capW - 20, capY - 6, 26, capH + 14);

    // Recessed dark spillway arch opening from which the water pours
    ctx.fillStyle = 'rgba(12, 24, 34, 0.65)';
    ctx.fillRect(x - 2, y - 4, w + 4, 16);

    // Sunlit carved capstone rim & lush mossy crown over the sluice
    ctx.fillStyle = _waRgba(theme.stoneLight, 0.62);
    ctx.fillRect(capX - 6, capY - 6, capW + 12, 3);
    if (this.patterns.mossCap) {
      ctx.save();
      ctx.translate(capX - 6, capY - 9);
      ctx.fillStyle = this.patterns.mossCap;
      ctx.fillRect(0, 0, capW + 12, 22);
      ctx.restore();
    } else {
      ctx.fillStyle = theme.mossMid;
      ctx.fillRect(capX - 6, capY - 8, capW + 12, 8);
    }

    // Soft frothy crest spilling out of the sluice mouth (feathered radial puffs, not hard dots!)
    var crestCount = Math.max(5, Math.floor(w / 14));
    for (var c = 0; c <= crestCount; c++) {
      var cx2 = x + (c / crestCount) * w;
      var cr = 9 + Math.sin(t * 5.2 + c * 1.4) * 3;
      var cg = ctx.createRadialGradient(cx2, y + 8, 1, cx2, y + 8, Math.max(2, cr));
      cg.addColorStop(0, _waRgba(theme.waterFoam, 0.85));
      cg.addColorStop(0.6, _waRgba(theme.waterBase, 0.30));
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      _waSafeArc(ctx, cx2, y + 8, cr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Rich Billowing Multi-Layered Bottom Mist Plume
    var mistCount = Math.max(5, Math.floor(w / 16));
    for (var m = 0; m <= mistCount; m++) {
      var mf = m / mistCount;
      var mx = x - 14 + mf * (w + 28) + Math.sin(t * 2.1 + m * 1.3) * 12;
      var my = y + h - 8 + Math.cos(t * 2.8 + m * 2.1) * 7;
      var mr = 24 + (m % 3) * 11 + Math.sin(t * 3.2 + m) * 5;
      var mg = ctx.createRadialGradient(mx, my, 2, mx, my, Math.max(3, mr));
      mg.addColorStop(0, _waRgba(theme.waterFoam, 0.62));
      mg.addColorStop(0.55, _waRgba(theme.waterBase, 0.24));
      mg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      _waSafeArc(ctx, mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  // ---------------------------------------------------------------------------
  // Interactive Temple Architecture (with Recessed Mayan Arches, Moss Veins,
  // Hanging Roots & Abyss Atmospheric Mist Fade!)
  // ---------------------------------------------------------------------------
  WorldRenderer.prototype._drawSolid = function (ctx, s, t, theme, ev) {
    var x = s.x;
    var y = s.y;
    var w = s.w;
    var h = s.h;
    var seed = s.seed || (x * 0.13 + y * 0.07);
    var isDark = s.kind === 'pillar' || s.kind === 'sanctum' || s.kind === 'arch';

    ctx.save();

    // 1. Weathered limestone masonry base
    var pat = isDark ? this.patterns.stoneDark : this.patterns.stone;
    ctx.fillStyle = pat || (isDark ? '#424748' : '#736b5c');
    ctx.fillRect(x, y, w, h);

    // Theme-harmonized stone glaze
    ctx.fillStyle = theme.stoneTint;
    ctx.fillRect(x, y, w, h);

    // 2. Carved Mayan-Assassin frieze band below the capstone
    if (h >= 84 && this.patterns.relief) {
      ctx.save();
      ctx.globalAlpha = 0.66;
      ctx.fillStyle = this.patterns.relief;
      ctx.fillRect(x + 4, y + 20, Math.max(0, w - 8), Math.min(44, h - 34));
      ctx.restore();
      // Shadowed stone cornice molding below frieze
      ctx.fillStyle = 'rgba(14, 20, 26, 0.36)';
      ctx.fillRect(x, y + 64, w, 4);
      ctx.fillStyle = _waRgba(theme.stoneLight, 0.22);
      ctx.fillRect(x, y + 68, w, 2);
    }

    // 3. Architectural Variation on Tall Walls: Recessed Mayan Arched Niches & Pilasters!
    if (w >= 165 && h >= 140) {
      var nicheTop = y + 84;
      var nicheAvailH = Math.min(220, h - 102);
      if (nicheAvailH >= 48) {
        var spacing = 148;
        var count = Math.max(1, Math.floor((w - 48) / spacing));
        var totalSpan = count * spacing;
        var startX = x + (w - totalSpan) * 0.5 + 24;

        for (var ni = 0; ni < count; ni++) {
          var nx = startX + ni * spacing;
          var nw = 92;
          var nh = nicheAvailH;
          var archR = nw * 0.48;

          // Deep recessed shadow niche with Mayan stepped arch top
          var ng = ctx.createLinearGradient(nx, nicheTop, nx, nicheTop + nh);
          ng.addColorStop(0, 'rgba(10, 16, 24, 0.56)');
          ng.addColorStop(0.65, 'rgba(10, 16, 24, 0.34)');
          ng.addColorStop(1, 'rgba(10, 16, 24, 0.16)');
          ctx.fillStyle = ng;
          ctx.beginPath();
          ctx.moveTo(nx, nicheTop + nh);
          ctx.lineTo(nx, nicheTop + archR * 0.72);
          ctx.lineTo(nx + 14, nicheTop + 14);
          ctx.lineTo(nx + nw - 14, nicheTop + 14);
          ctx.lineTo(nx + nw, nicheTop + archR * 0.72);
          ctx.lineTo(nx + nw, nicheTop + nh);
          ctx.closePath();
          ctx.fill();

          // Carved Assassin chevron inlay subtly etched inside recessed niche
          ctx.strokeStyle = _waRgba(theme.stoneLight, 0.14);
          ctx.lineWidth = 2;
          var midX = nx + nw * 0.5;
          var midY = nicheTop + Math.min(nh * 0.45, 72);
          ctx.beginPath();
          ctx.moveTo(midX - 18, midY + 22);
          ctx.lineTo(midX, midY - 18);
          ctx.lineTo(midX + 18, midY + 22);
          ctx.stroke();

          // Framing stone pilasters with directional bevel
          ctx.fillStyle = _waRgba(theme.stoneLight, 0.24);
          ctx.fillRect(nx - 10, nicheTop + 4, 3, nh - 4);
          ctx.fillStyle = _waRgba(theme.stoneShadow, 0.48);
          ctx.fillRect(nx - 3, nicheTop + 4, 3, nh - 4);
          ctx.fillStyle = _waRgba(theme.stoneLight, 0.22);
          ctx.fillRect(nx + nw, nicheTop + 4, 3, nh - 4);
          ctx.fillStyle = _waRgba(theme.stoneShadow, 0.48);
          ctx.fillRect(nx + nw + 7, nicheTop + 4, 3, nh - 4);

          // Sunlit stone lintel cap above niche
          ctx.fillStyle = _waRgba(theme.stoneLight, 0.32);
          ctx.fillRect(nx - 12, nicheTop, nw + 24, 3);
        }
      }
    }

    // 4. Organic Weathered Stone Cracks & Vertical Damp Moss Veins
    if (w >= 80 && h >= 90) {
      var crackCount = Math.min(6, Math.max(1, Math.floor(w / 140)));
      for (var c = 0; c < crackCount; c++) {
        var cx = x + 30 + _waHash(seed + c * 23.7) * Math.max(10, w - 60);
        var cy0 = y + 36 + _waHash(seed + c * 11.3) * Math.min(90, h * 0.4);
        var cLen = Math.min(h - (cy0 - y) - 18, 55 + _waHash(seed + c * 41.1) * 110);
        if (cLen > 24) {
          ctx.strokeStyle = 'rgba(14, 18, 22, 0.42)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx, cy0);
          ctx.lineTo(cx + 8, cy0 + cLen * 0.35);
          ctx.lineTo(cx - 5, cy0 + cLen * 0.72);
          ctx.lineTo(cx + 4, cy0 + cLen);
          ctx.stroke();

          // Damp moss streak tucked beside crack
          ctx.strokeStyle = _waRgba(theme.mossDark, 0.45);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx - 2, cy0);
          ctx.lineTo(cx + 6, cy0 + cLen * 0.35);
          ctx.lineTo(cx - 6, cy0 + cLen * 0.65);
          ctx.stroke();
        }
      }
    }

    // 5. Deep Vertical Ambient Shadow & Bottom Abyss Atmospheric Mist Fade!
    var shade = ctx.createLinearGradient(x, y, x, y + h);
    shade.addColorStop(0, 'rgba(255, 240, 200, 0.08)');
    shade.addColorStop(0.24, 'rgba(0, 0, 0, 0)');
    shade.addColorStop(0.68, 'rgba(10, 18, 28, 0.44)');
    shade.addColorStop(1, _waMixColor(theme.abyssMist, '#061224', ev * 0.85, 0.86));
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, w, h);

    // 6. Directional top-left warm sunlight bevel & cool bottom-right shadow edge
    ctx.fillStyle = _waRgba(theme.stoneLight, 0.62);
    ctx.fillRect(x, y, w, 4);
    ctx.fillRect(x, y, 3.5, h);

    ctx.fillStyle = _waRgba(theme.stoneShadow, 0.75);
    ctx.fillRect(x, y + h - 5, w, 5);
    ctx.fillRect(x + w - 4, y, 4, h);

    ctx.fillStyle = 'rgba(20, 26, 32, 0.35)';
    ctx.fillRect(x, y + 14, w, 3);

    ctx.strokeStyle = 'rgba(16, 22, 26, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    // 7. Trailing ivy vines & gnarled hanging root tendrils creeping down stone face
    if (w >= 90 && h >= 70) {
      var vineCount = Math.min(6, Math.max(1, Math.floor(w / 145)));
      for (var v = 0; v < vineCount; v++) {
        var vx = x + 26 + _waHash(seed + v * 17.3) * Math.max(10, w - 52);
        var vLen = Math.min(h - 14, 54 + _waHash(seed + v * 31.1) * 140);
        var sway = Math.sin(t * 1.3 + seed + v) * 3.5;
        var isRoot = v % 3 === 1 && h >= 140;

        ctx.strokeStyle = isRoot ? '#3b2b20' : theme.mossDark;
        ctx.lineWidth = isRoot ? 3.2 : 2;
        ctx.beginPath();
        ctx.moveTo(vx, y + 5);
        ctx.bezierCurveTo(
          vx + sway + (isRoot ? 10 : 0), y + vLen * 0.35,
          vx - sway - (isRoot ? 8 : 0), y + vLen * 0.7,
          vx + sway * 1.4, y + vLen
        );
        ctx.stroke();

        if (!isRoot) {
          for (var lf = 1; lf <= 5; lf++) {
            var frac = lf / 5.5;
            var lx = vx + sway * frac;
            var ly = y + 8 + vLen * frac;
            var side = lf % 2 === 0 ? 1 : -1;
            ctx.fillStyle = lf % 2 === 0 ? theme.mossMid : theme.mossLight;
            ctx.beginPath();
            ctx.ellipse(lx + side * 4.8, ly, 5.4, 2.6, side * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // 8. Lush mossy capstone & corner ferns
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

      this._drawCornerFern(ctx, x + 10, y, -1, t, seed, theme);
      if (w > 130) {
        this._drawCornerFern(ctx, x + w - 10, y, 1, t, seed + 5.7, theme);
      }
    }

    // 9. Iconic Assassin's Creed White Cloth Drapes along climbable top ledges
    if (w >= 72) {
      this._drawLedgeClothDrape(ctx, x + 8, y, 1, t, seed, theme);
      if (w >= 160) {
        this._drawLedgeClothDrape(ctx, x + w - 8, y, -1, t, seed + 3.3, theme);
      }
    }

    // 10. Fluttering Crimson & Ivory AC Banner
    if (s.banner || (w >= 260 && _waHash(seed * 2.1) > 0.62)) {
      var bx = x + Math.min(w - 26, Math.max(26, w * (0.2 + _waHash(seed + 9) * 0.6)));
      this._drawClothBanner(ctx, bx, y, t, seed, theme);
    }

    ctx.restore();
  };

  WorldRenderer.prototype._drawCornerFern = function (ctx, x, y, dir, t, seed, theme) {
    ctx.save();
    ctx.translate(x, y);
    for (var i = 0; i < 3; i++) {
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
    var flutter = Math.sin(t * 3.1 + seed) * 3;
    ctx.save();
    ctx.fillStyle = '#f2ece0';
    ctx.beginPath();
    ctx.moveTo(x - dir * 5, y);
    ctx.lineTo(x + dir * 13, y);
    ctx.quadraticCurveTo(x + dir * 12 + flutter * 0.5, y + 11, x + dir * 10 + flutter, y + 21);
    ctx.lineTo(x + dir * 2 + flutter * 0.7, y + 16);
    ctx.lineTo(x - dir * 4 + flutter * 0.4, y + 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = theme.bannerMain;
    ctx.fillRect(x - dir * 3, y + 1, dir * 13, 2.5);
    ctx.restore();
  };

  WorldRenderer.prototype._drawClothBanner = function (ctx, x, y, t, seed, theme) {
    var wave1 = Math.sin(t * 2.8 + seed) * 5;
    var wave2 = Math.sin(t * 2.8 + seed - 1.2) * 9;

    ctx.save();
    ctx.fillStyle = '#5c462e';
    ctx.fillRect(x - 2, y - 62, 4, 62);
    ctx.fillStyle = theme.gold;
    ctx.beginPath();
    _waSafeArc(ctx, x, y - 64, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#735838';
    ctx.fillRect(x - 14, y - 55, 28, 3);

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

    ctx.fillStyle = _waRgba(theme.stoneLight, 0.45);
    ctx.fillRect(x, y, 3, h);
    ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = _waRgba(theme.stoneShadow, 0.72);
    ctx.fillRect(x + w - 3, y, 3, h);
    ctx.fillRect(x, y + h - 3, w, 3);

    var faceLeft = wl.side === 'left' || wl.side === 'both' || !wl.side;
    var faceRight = wl.side === 'right' || wl.side === 'both' || !wl.side;

    for (var hy = y + 18; hy < y + h - 14; hy += 28) {
      if (faceLeft) {
        ctx.fillStyle = 'rgba(245, 240, 228, 0.76)';
        ctx.fillRect(x - 1, hy, 5, 4);
        ctx.fillStyle = 'rgba(20, 24, 30, 0.45)';
        ctx.fillRect(x, hy + 4, 6, 2);
      }
      if (faceRight) {
        ctx.fillStyle = 'rgba(245, 240, 228, 0.76)';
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
    ctx.fillStyle = 'rgba(12, 18, 24, 0.34)';
    ctx.fillRect(x + 3, y + h, w - 2, 5);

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

    ctx.fillStyle = '#2d2d30';
    ctx.fillRect(x, y - 1, 9, h + 2);
    ctx.fillRect(x + w - 9, y - 1, 9, h + 2);
    ctx.fillStyle = '#a8926a';
    ctx.fillRect(x + 3, y + h * 0.5 - 1.5, 3, 3);
    ctx.fillRect(x + w - 6, y + h * 0.5 - 1.5, 3, 3);

    ctx.fillStyle = _waRgba(theme.stoneLight, 0.68);
    ctx.fillRect(x + 2, y, w - 4, 2.5);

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
    ctx.fillStyle = 'rgba(10, 16, 22, 0.36)';
    ctx.fillRect(x - 4, y + h - 4, w + 8, 6);

    if (kind === 'rail' || kind === 'log') {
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
      ctx.fillStyle = this.patterns.stone || '#877d6b';
      ctx.fillRect(x + 2, y + 6, w - 4, h - 6);
      ctx.fillStyle = '#a3957c';
      ctx.fillRect(x - 2, y, w + 4, 11);
      ctx.fillStyle = _waRgba(theme.stoneLight, 0.72);
      ctx.fillRect(x - 2, y, w + 4, 3);
      ctx.fillStyle = _waRgba(theme.stoneShadow, 0.65);
      ctx.fillRect(x - 2, y + 9, w + 4, 2.5);

      ctx.strokeStyle = _waRgba(theme.gold, 0.58);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.5 - 9, y + h - 10);
      ctx.lineTo(x + w * 0.5, y + 18);
      ctx.lineTo(x + w * 0.5 + 9, y + h - 10);
      ctx.stroke();
    }

    // Iconic AC White & Crimson Vault Runner Cloth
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

    ctx.fillStyle = theme.bannerMain;
    ctx.fillRect(clothX + 3, y - 1, 3, clothDrop - 5);
    ctx.fillRect(clothX + clothW - 6, y - 1, 3, clothDrop - 5);
    ctx.fillRect(clothX, y - 1, clothW, 3);

    // Active Vault Proximity Animus Highlight (fast multi-pass stroke, zero shadowBlur!)
    if (isNear) {
      var pulse = 0.68 + 0.32 * Math.sin(t * 9);
      _waGlowRect(
        ctx,
        x - 4,
        y - 4,
        w + 8,
        h + 8,
        'rgba(255, 208, 66, ' + (0.24 * pulse).toFixed(3) + ')',
        'rgba(255, 224, 108, ' + (0.58 * pulse).toFixed(3) + ')',
        'rgba(255, 248, 210, ' + (0.95 * pulse).toFixed(3) + ')',
        5
      );

      var bob = Math.sin(t * 6) * 3;
      var py = y - 26 + bob;
      var label = vt.preferred
        ? (BC.I18N && typeof BC.I18N.t === 'function'
            ? BC.I18N.t('world.vaultPreferred', { move: vt.preferred.toUpperCase() })
            : vt.preferred.toUpperCase() + '  •  SHIFT')
        : (BC.I18N && typeof BC.I18N.t === 'function'
            ? BC.I18N.t('world.vaultDefault')
            : 'KONG / THIEF / REV');
      ctx.font = '700 10px "Cinzel", "Trebuchet MS", sans-serif';
      var tw = ctx.measureText(label).width;
      var pw = tw + 18;
      var ph = 20;
      var px = x + w * 0.5 - pw * 0.5;

      ctx.fillStyle = 'rgba(10, 18, 28, 0.86)';
      _waRoundRect(ctx, px, py - ph * 0.5, pw, ph, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 218, 108, 0.94)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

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
    var glow = ctx.createLinearGradient(x, y + h, x, y - 6);
    glow.addColorStop(0, 'rgba(255, 36, 62, 0.34)');
    glow.addColorStop(1, 'rgba(255, 36, 62, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 4, y - 6, w + 8, h + 6);

    if (isThorns) {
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
      ctx.fillStyle = '#3a2c24';
      ctx.fillRect(x, y + h - 6, w, 6);
      ctx.fillStyle = '#806444';
      ctx.fillRect(x, y + h - 6, w, 2);

      var sc = Math.max(3, Math.floor(w / 15));
      var sp = w / sc;
      for (var j = 0; j < sc; j++) {
        var sx = x + j * sp;
        var mx = sx + sp * 0.5;

        ctx.fillStyle = '#8c6946';
        ctx.beginPath();
        ctx.moveTo(sx + 1, y + h - 5);
        ctx.lineTo(mx, y);
        ctx.lineTo(mx, y + h - 5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#3d2820';
        ctx.beginPath();
        ctx.moveTo(mx, y);
        ctx.lineTo(sx + sp - 1, y + h - 5);
        ctx.lineTo(mx, y + h - 5);
        ctx.closePath();
        ctx.fill();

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
    ctx.fillStyle = theme.gold;
    ctx.fillRect(x - 19, y - 28, 38, 3);

    ctx.fillStyle = '#ff5a1f';
    ctx.beginPath();
    ctx.ellipse(x, y - 28, 13, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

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

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var haloR = 30 + Math.sin(t * 5 + x) * 4 + ev * 16;
    var hg = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(3, haloR));
    hg.addColorStop(0, ev > 0.2 ? 'rgba(255, 255, 236, 0.92)' : 'rgba(255, 235, 145, 0.65)');
    hg.addColorStop(0.5, 'rgba(255, 192, 64, 0.26)');
    hg.addColorStop(1, 'rgba(255, 180, 40, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    _waSafeArc(ctx, 0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.rotate(t * 1.15);
    ctx.strokeStyle = ev > 0.2 ? 'rgba(255, 252, 220, 0.95)' : 'rgba(255, 224, 128, 0.65)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(19, 0);
    ctx.lineTo(0, 19);
    ctx.lineTo(-19, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    if (isCrest) {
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
      ctx.save();
      ctx.rotate(0.32 + Math.sin(t * 2.4 + x) * 0.14);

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

    if (active) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var beamGrad = ctx.createLinearGradient(x, y - 160, x, y);
      beamGrad.addColorStop(0, 'rgba(62, 240, 255, 0)');
      beamGrad.addColorStop(0.65, 'rgba(62, 240, 255, 0.24)');
      beamGrad.addColorStop(1, 'rgba(255, 224, 120, 0.38)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(x - 16, y - 160, 32, 160);
      ctx.restore();
    }

    ctx.fillStyle = '#5c554c';
    ctx.fillRect(x - 20, y - 8, 40, 8);
    ctx.fillStyle = '#736a5d';
    ctx.fillRect(x - 14, y - 14, 28, 6);

    ctx.fillStyle = '#4e4c49';
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 14);
    ctx.lineTo(x - 6, y - 72);
    ctx.lineTo(x, y - 84);
    ctx.lineTo(x + 6, y - 72);
    ctx.lineTo(x + 10, y - 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 240, 204, 0.26)';
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 14);
    ctx.lineTo(x - 6, y - 72);
    ctx.lineTo(x, y - 84);
    ctx.lineTo(x, y - 14);
    ctx.closePath();
    ctx.fill();

    // Fast multi-pass glow for active Assassin rune (zero shadowBlur!)
    if (active) {
      ctx.strokeStyle = 'rgba(70, 240, 255, 0.34)';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(x, y - 66);
      ctx.lineTo(x, y - 22);
      ctx.moveTo(x - 4, y - 42);
      ctx.lineTo(x, y - 54);
      ctx.lineTo(x + 4, y - 42);
      ctx.stroke();
    }
    ctx.strokeStyle = active ? '#6cf7ff' : 'rgba(180, 168, 145, 0.45)';
    ctx.lineWidth = active ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y - 66);
    ctx.lineTo(x, y - 22);
    ctx.moveTo(x - 4, y - 42);
    ctx.lineTo(x, y - 54);
    ctx.lineTo(x + 4, y - 42);
    ctx.stroke();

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
    var dist = player ? Math.hypot(player.x - x, player.y - y) : 240;
    // Fade gracefully when far away OR softly duck when player / vault prompt overlaps!
    var farFade = _waClamp(1 - (dist - 180) / 420, 0.24, 0.92);
    var overlapDuck = dist < 95 ? _waLerp(0.28, 1, _waClamp((dist - 24) / 70, 0, 1)) : 1;
    var vaultDuck = (player && player.nearVault && dist < 210) ? 0.55 : 1;
    var alpha = farFade * overlapDuck * vaultDuck;

    ctx.save();
    ctx.globalAlpha = alpha;

    var bob = Math.sin(t * 2.2 + x * 0.02) * 3;
    var cy = y - 46 + bob;

    ctx.fillStyle = 'rgba(64, 58, 48, 0.55)';
    ctx.fillRect(x - 2.5, y - 22, 5, 22);
    ctx.fillStyle = 'rgba(255, 224, 140, 0.50)';
    ctx.beginPath();
    ctx.moveTo(x, y - 28);
    ctx.lineTo(x + 4.5, y - 22);
    ctx.lineTo(x, y - 16);
    ctx.lineTo(x - 4.5, y - 22);
    ctx.closePath();
    ctx.fill();

    var keyText = move ? (move.key + '/' + move.altKey) : '';
    var baseTitle = cue.text || (move ? move.name.toUpperCase() : 'PARKOUR');
    var rawTitle = (BC.I18N && typeof BC.I18N.getCueText === 'function')
      ? BC.I18N.getCueText(baseTitle)
      : baseTitle;
    // Defensively strip redundant inline [4 / K] key brackets when left key badge is already shown
    var titleText = keyText ? rawTitle.replace(/\s*\[[0-9A-Za-z\s/]+\]/g, '').replace(/\s{2,}/g, ' ').trim() : rawTitle;
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    var tw = Math.max(ctx.measureText(titleText).width, 48);
    var pw = tw + (keyText ? 46 : 20);
    var ph = 24;

    ctx.fillStyle = 'rgba(10, 20, 30, 0.64)';
    _waRoundRect(ctx, x - pw * 0.5, cy - ph * 0.5, pw, ph, 5);
    ctx.fill();

    ctx.strokeStyle = move && move.trailColor
      ? _waRgba(move.trailColor, 0.68)
      : 'rgba(245, 212, 128, 0.62)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    var textX = x;
    if (keyText) {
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
      textX = x + 16;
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

    if (this._inBounds(px - 140, py - 240, 280, 320, bounds)) {
      ctx.save();
      var beamLen = 78;
      var bx0 = dir > 0 ? px - beamLen + 14 : px - 14;
      var tipX = px + dir * 14;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var bCol = vp.synced ? 'rgba(92, 244, 255, ' : 'rgba(255, 214, 96, ';
      var bg = ctx.createLinearGradient(px, py - 220, px, py + 10);
      bg.addColorStop(0, bCol + '0)');
      bg.addColorStop(0.55, bCol + '0.16)');
      bg.addColorStop(1, bCol + '0.42)');
      ctx.fillStyle = bg;
      ctx.fillRect(px - 22, py - 220, 44, 230);
      ctx.restore();

      ctx.strokeStyle = '#472a16';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(dir > 0 ? bx0 + 8 : bx0 + beamLen - 8, py + 38);
      ctx.lineTo(px - dir * 10, py + 6);
      ctx.stroke();

      ctx.save();
      ctx.translate(bx0, py);
      ctx.fillStyle = this.patterns.timber || '#6e4526';
      ctx.fillRect(0, 0, beamLen, 14);
      ctx.restore();

      ctx.fillStyle = _waRgba(theme.stoneLight, 0.72);
      ctx.fillRect(bx0, py, beamLen, 2.5);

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

      ctx.fillStyle = theme.bannerMain;
      ctx.fillRect(tipX - dir * 22, py + 2, dir * 18, 3);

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

      ctx.strokeStyle = vp.synced ? '#d4fdff' : '#fff4c2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - 10, hy - 2);
      ctx.quadraticCurveTo(px - 4, hy - 8, px, hy);
      ctx.quadraticCurveTo(px + 4, hy - 8, px + 10, hy - 2);
      ctx.stroke();

      // Hide floating Viewpoint / Leap of Faith prompt once diving or landing in hay!
      var isLeaping = !!(player && (player.state === 'leap_of_faith' || player.state === 'hay_land'));
      var pDist = player ? Math.hypot(player.x - px, player.y - py) : 999;
      if (pDist < 220 && !isLeaping) {
        var promptTxt = vp.synced
          ? (BC.I18N && typeof BC.I18N.t === 'function' ? BC.I18N.t('world.leapPrompt') : 'LEAP OF FAITH  →  [SPACE]')
          : (BC.I18N && typeof BC.I18N.t === 'function' ? BC.I18N.t('world.syncPrompt') : '[F] SYNCHRONIZE VIEWPOINT');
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

    if (vp.hayX !== undefined && vp.hayY !== undefined) {
      var hx = vp.hayX;
      var hy2 = vp.hayY;
      var hw = vp.hayW || 150;
      var hh = vp.hayH || 42;

      if (this._inBounds(hx - 40, hy2 - 80, hw + 80, hh + 100, bounds)) {
        ctx.save();

        if (vp.synced) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          var lg = ctx.createLinearGradient(hx + hw * 0.5, hy2 - 140, hx + hw * 0.5, hy2 + hh);
          lg.addColorStop(0, 'rgba(255, 224, 130, 0)');
          lg.addColorStop(1, 'rgba(255, 196, 92, 0.30)');
          ctx.fillStyle = lg;
          ctx.fillRect(hx + 10, hy2 - 140, hw - 20, 140 + hh);
          ctx.restore();
        }

        var moundGrad = ctx.createLinearGradient(hx, hy2 - 12, hx, hy2 + hh);
        moundGrad.addColorStop(0, '#f2c85a');
        moundGrad.addColorStop(0.55, '#c48d33');
        moundGrad.addColorStop(1, '#7a4f1b');
        ctx.fillStyle = moundGrad;
        ctx.beginPath();
        ctx.moveTo(hx - 6, hy2 + hh);
        ctx.quadraticCurveTo(hx + hw * 0.15, hy2 - 14, hx + hw * 0.5, hy2 - 16);
        ctx.quadraticCurveTo(hx + hw * 0.85, hy2 - 14, hx + hw + 6, hy2 + hh);
        ctx.closePath();
        ctx.fill();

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

        for (var pt = 0; pt < 14; pt++) {
          var ptx = hx + 12 + _waHash(pt * 29 + 1) * (hw - 24);
          var pty = hy2 + 4 + _waHash(pt * 41 + 2) * (hh * 0.55) - Math.sin(((ptx - hx) / hw) * Math.PI) * 10;
          ctx.fillStyle = pt % 2 === 0 ? '#d92638' : '#ff5268';
          ctx.beginPath();
          ctx.ellipse(ptx, pty, 5.5, 2.8, _waHash(pt * 7) * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }

        for (var fp = 0; fp < 5; fp++) {
          var cycle = (t * 0.45 + fp * 0.21) % 1;
          var fx = hx + hw * (0.15 + fp * 0.17) + Math.sin(t * 2 + fp * 2) * 10;
          var fy = hy2 - cycle * 44;
          ctx.fillStyle = 'rgba(235, 58, 76, ' + ((1 - cycle) * 0.78).toFixed(3) + ')';
          ctx.beginPath();
          ctx.ellipse(fx, fy, 4, 2, t * 2 + fp, 0, Math.PI * 2);
          ctx.fill();
        }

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
  // World-Space Eagle Vision Semantic Illumination Pass (High-Impact AAA Pop!)
  //   VAULTS IN RADIANT GOLD · LEDGES/BEAMS IN ELECTRIC CYAN · THREATS IN CRIMSON
  // ---------------------------------------------------------------------------
  WorldRenderer.prototype._drawEagleVisionWorldHighlights = function (ctx, level, t, ev, bounds) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var pulse = 0.78 + 0.22 * Math.sin(t * 5.8);

    // 1. Climbable Ledges, Beams & Walls -> Blazing Electric Animus Cyan!
    if (level.solids) {
      for (var si = 0; si < level.solids.length; si++) {
        var sol = level.solids[si];
        if (!this._inBounds(sol.x, sol.y, sol.w, sol.h, bounds)) continue;

        // Soft vertical cyan glow aura along climbable top surface
        var lg = ctx.createLinearGradient(sol.x, sol.y - 6, sol.x, sol.y + 16);
        lg.addColorStop(0, 'rgba(62, 244, 255, 0)');
        lg.addColorStop(0.35, 'rgba(62, 244, 255, ' + (ev * 0.52 * pulse).toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(32, 180, 255, 0)');
        ctx.fillStyle = lg;
        ctx.fillRect(sol.x - 2, sol.y - 6, sol.w + 4, 22);

        // Multi-pass electric cyan ledge core
        ctx.strokeStyle = 'rgba(62, 242, 255, ' + (ev * 0.42).toFixed(3) + ')';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(sol.x, sol.y + 1);
        ctx.lineTo(sol.x + sol.w, sol.y + 1);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(180, 252, 255, ' + (ev * 0.96).toFixed(3) + ')';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(sol.x, sol.y + 1);
        ctx.lineTo(sol.x + sol.w, sol.y + 1);
        ctx.stroke();

        // Corner mantle grab diamond pips
        ctx.fillStyle = 'rgba(190, 253, 255, ' + (ev * 0.95).toFixed(3) + ')';
        ctx.fillRect(sol.x - 2, sol.y - 2, 6, 6);
        ctx.fillRect(sol.x + sol.w - 4, sol.y - 2, 6, 6);
      }
    }

    if (level.beams) {
      for (var bi = 0; bi < level.beams.length; bi++) {
        var bm = level.beams[bi];
        if (!this._inBounds(bm.x, bm.y, bm.w, bm.h, bounds)) continue;
        var bh = bm.h || 16;
        ctx.fillStyle = 'rgba(56, 236, 255, ' + (ev * 0.34 * pulse).toFixed(3) + ')';
        ctx.fillRect(bm.x, bm.y, bm.w, bh);
        _waGlowRect(
          ctx,
          bm.x - 1,
          bm.y - 1,
          bm.w + 2,
          bh + 2,
          'rgba(48, 226, 255, ' + (ev * 0.32).toFixed(3) + ')',
          'rgba(92, 245, 255, ' + (ev * 0.72).toFixed(3) + ')',
          'rgba(220, 254, 255, ' + (ev * 0.96).toFixed(3) + ')',
          3
        );
      }
    }

    if (level.walls) {
      for (var wli = 0; wli < level.walls.length; wli++) {
        var wl = level.walls[wli];
        if (!this._inBounds(wl.x, wl.y, wl.w, wl.h, bounds)) continue;
        ctx.fillStyle = 'rgba(48, 222, 255, ' + (ev * 0.18).toFixed(3) + ')';
        ctx.fillRect(wl.x, wl.y, wl.w, wl.h);
        _waGlowRect(
          ctx,
          wl.x - 1,
          wl.y - 1,
          wl.w + 2,
          wl.h + 2,
          'rgba(48, 226, 255, ' + (ev * 0.28).toFixed(3) + ')',
          'rgba(92, 245, 255, ' + (ev * 0.68).toFixed(3) + ')',
          'rgba(210, 253, 255, ' + (ev * 0.92).toFixed(3) + ')',
          2
        );
      }
    }

    // 2. ALL Vault Obstacles -> Radiant Molten Assassin Gold!
    if (level.vaults) {
      for (var vi = 0; vi < level.vaults.length; vi++) {
        var vt = level.vaults[vi];
        if (!this._inBounds(vt.x, vt.y, vt.w, vt.h, bounds)) continue;

        // Radiant golden aura bloom behind & over vault
        var vcx = vt.x + vt.w * 0.5;
        var vcy = vt.y + vt.h * 0.5;
        var vr = Math.max(vt.w, vt.h) * 1.15;
        var vg = ctx.createRadialGradient(vcx, vcy, 4, vcx, vcy, Math.max(8, vr));
        vg.addColorStop(0, 'rgba(255, 218, 72, ' + (ev * 0.45 * pulse).toFixed(3) + ')');
        vg.addColorStop(0.65, 'rgba(255, 178, 32, ' + (ev * 0.18 * pulse).toFixed(3) + ')');
        vg.addColorStop(1, 'rgba(255, 160, 20, 0)');
        ctx.fillStyle = vg;
        ctx.beginPath();
        _waSafeArc(ctx, vcx, vcy, vr, 0, Math.PI * 2);
        ctx.fill();

        // Warm golden inner wash
        ctx.fillStyle = 'rgba(255, 208, 56, ' + (ev * 0.46 * pulse).toFixed(3) + ')';
        ctx.fillRect(vt.x, vt.y, vt.w, vt.h);

        // 3-pass molten gold glow border (no shadowBlur!)
        _waGlowRect(
          ctx,
          vt.x - 2,
          vt.y - 2,
          vt.w + 4,
          vt.h + 4,
          'rgba(255, 186, 28, ' + (ev * 0.42 * pulse).toFixed(3) + ')',
          'rgba(255, 224, 88, ' + (ev * 0.85).toFixed(3) + ')',
          'rgba(255, 252, 216, ' + (ev * 0.98).toFixed(3) + ')',
          4
        );

        // Floating golden Animus vault diamond marker
        var dy = vt.y - 14 + Math.sin(t * 6 + vi) * 2.5;
        ctx.fillStyle = 'rgba(255, 240, 150, ' + (ev * 0.92).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(vcx, dy - 6);
        ctx.lineTo(vcx + 5, dy);
        ctx.lineTo(vcx, dy + 6);
        ctx.lineTo(vcx - 5, dy);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 3. ALL Hazards -> Vivid Crimson Danger Glow!
    if (level.hazards) {
      for (var hi = 0; hi < level.hazards.length; hi++) {
        var hz = level.hazards[hi];
        if (!this._inBounds(hz.x, hz.y, hz.w, hz.h, bounds)) continue;
        ctx.fillStyle = 'rgba(255, 28, 62, ' + (ev * 0.48 * pulse).toFixed(3) + ')';
        ctx.fillRect(hz.x, hz.y, hz.w, hz.h);
        _waGlowRect(
          ctx,
          hz.x - 2,
          hz.y - 2,
          hz.w + 4,
          hz.h + 4,
          'rgba(255, 20, 56, ' + (ev * 0.42 * pulse).toFixed(3) + ')',
          'rgba(255, 58, 86, ' + (ev * 0.86).toFixed(3) + ')',
          'rgba(255, 196, 206, ' + (ev * 0.96).toFixed(3) + ')',
          3
        );
      }
    }

    // 4. Relics & Viewpoint -> Blazing White-Gold Beacons!
    if (level.relics) {
      for (var ri = 0; ri < level.relics.length; ri++) {
        var rel = level.relics[ri];
        if (!rel.collected && this._inBounds(rel.x - 45, rel.y - 45, 90, 90, bounds)) {
          ctx.strokeStyle = 'rgba(255, 252, 218, ' + (ev * 0.96).toFixed(3) + ')';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          _waSafeArc(ctx, rel.x, rel.y, 24 + Math.sin(t * 7) * 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    if (level.viewpoint) {
      var vp = level.viewpoint;
      if (this._inBounds(vp.x - 100, vp.y - 100, 200, 200, bounds)) {
        ctx.strokeStyle = 'rgba(120, 248, 255, ' + (ev * 0.95).toFixed(3) + ')';
        ctx.lineWidth = 3;
        ctx.beginPath();
        _waSafeArc(ctx, vp.x, vp.y - 20, 38 + Math.sin(t * 6) * 5, 0, Math.PI * 2);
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

    // 1. Eagle Vision Screen-Space Midnight Cobalt Framing + Animus Wireframe Grid
    if (ev > 0.01) {
      this._drawEagleVisionScreenPass(ctx, w, h, camX, t, ev);
    }

    // 2. Fast-Scrolling (1.28x parallax) Foreground Jungle Silhouettes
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
    vig.addColorStop(0.75, ev > 0.2 ? 'rgba(6, 20, 42, 0.22)' : 'rgba(12, 14, 18, 0.13)');
    vig.addColorStop(1, ev > 0.2 ? 'rgba(4, 14, 34, 0.58)' : 'rgba(8, 10, 14, 0.44)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // 4. Micro Painterly Parchment / Stone Grain Overlay
    if (this.patterns.grain) {
      ctx.save();
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = this.patterns.grain;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  };

  WorldRenderer.prototype._drawEagleVisionScreenPass = function (ctx, w, h, camX, t, ev) {
    ctx.save();

    // Lighter at center so golden vaults / cyan ledges / crimson threats pop vividly!
    var wash = ctx.createRadialGradient(
      w * 0.5, h * 0.5, Math.max(10, Math.min(w, h) * 0.18),
      w * 0.5, h * 0.5, Math.max(20, Math.hypot(w, h) * 0.60)
    );
    wash.addColorStop(0, 'rgba(6, 20, 48, ' + (ev * 0.12).toFixed(3) + ')');
    wash.addColorStop(0.62, 'rgba(6, 20, 48, ' + (ev * 0.34).toFixed(3) + ')');
    wash.addColorStop(1, 'rgba(4, 14, 36, ' + (ev * 0.58).toFixed(3) + ')');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);

    // Subtle Animus triangular wireframe grid overlay
    ctx.strokeStyle = 'rgba(72, 236, 255, ' + (ev * 0.10).toFixed(3) + ')';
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

    // Gentle scrolling Animus horizontal scanline
    var scanY = _waWrap(t * 150, h + 120) - 60;
    var sg = ctx.createLinearGradient(0, scanY - 35, 0, scanY + 35);
    sg.addColorStop(0, 'rgba(72, 240, 255, 0)');
    sg.addColorStop(0.5, 'rgba(92, 245, 255, ' + (ev * 0.13).toFixed(3) + ')');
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

      this._drawPalmFrond(ctx, tx + 110, h + 18, -0.58 + Math.sin(t * 1.3 + tile) * 0.03, 145, 1, col, rim);
      this._drawPalmFrond(ctx, tx + 680, h + 22, -2.52 + Math.cos(t * 1.1 + tile) * 0.03, 155, -1, col, rim);
      this._drawMonsteraSilhouette(ctx, tx + 430, h + 10, t, col, rim);
      this._drawPalmFrond(ctx, tx + 870, -14, 1.15 + Math.sin(t * 1.2 + 2) * 0.025, 110, 1, col, rim);
    }
    ctx.restore();
  };

  WorldRenderer.prototype._drawPalmFrond = function (ctx, x, y, angle, len, flip, col, rim) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -14 * flip, len, 6 * flip);
    ctx.stroke();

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

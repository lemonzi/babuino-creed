(function () {
  'use strict';

  var BC = (window.BC = window.BC || {});

  // ---------------------------------------------------------------------------
  // Internal helpers (_vx prefix)
  // ---------------------------------------------------------------------------
  function _vxClamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function _vxLerp(a, b, t) {
    return a + (b - a) * t;
  }

  function _vxWrap(v, mod) {
    if (!mod) return 0;
    return ((v % mod) + mod) % mod;
  }

  function _vxRand(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  function _vxSafeArc(ctx, x, y, r, s, e, ccw) {
    ctx.arc(x, y, Math.max(0.1, r), s, e, !!ccw);
  }

  function _vxHexToRgb(hex) {
    if (!hex || typeof hex !== 'string') return [255, 224, 128];
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return [255, 224, 128];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function _vxRgba(hex, alpha) {
    var c = _vxHexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + _vxClamp(alpha, 0, 1).toFixed(3) + ')';
  }

  // Distinct visual styling per parkour move
  var _vxMoveStyles = {
    cork: {
      c1: '#3bf0ff',
      c2: '#ffd452',
      core: '#ffffff',
      width: 14,
      life: 0.48,
      kind: 'helix'
    },
    gainer: {
      c1: '#ff3452',
      c2: '#ffbe42',
      core: '#fff2cc',
      width: 16,
      life: 0.44,
      kind: 'crescent'
    },
    kong: {
      c1: '#2ae88a',
      c2: '#ffe066',
      core: '#f4fff4',
      width: 15,
      life: 0.38,
      kind: 'chevron'
    },
    thief: {
      c1: '#ffffff',
      c2: '#bfefff',
      core: '#ffffff',
      width: 11,
      life: 0.34,
      kind: 'wind'
    },
    reverse: {
      c1: '#e6334c',
      c2: '#ff9c38',
      core: '#ffe9cc',
      width: 14,
      life: 0.42,
      kind: 'whip'
    },
    backflip: {
      c1: '#fff7db',
      c2: '#f4c149',
      core: '#ffffff',
      width: 12,
      life: 0.36,
      kind: 'ribbon'
    },
    frontflip: {
      c1: '#fff0c2',
      c2: '#ffaa44',
      core: '#ffffff',
      width: 12,
      life: 0.36,
      kind: 'ribbon'
    },
    sideflip: {
      c1: '#7cf2ff',
      c2: '#edf9ff',
      core: '#ffffff',
      width: 12,
      life: 0.38,
      kind: 'ribbon'
    },
    leap_of_faith: {
      c1: '#fff6d6',
      c2: '#6bf5ff',
      core: '#ffffff',
      width: 16,
      life: 0.52,
      kind: 'wind'
    }
  };

  function _vxGetMoveStyle(moveId) {
    var base = _vxMoveStyles[moveId] || _vxMoveStyles.backflip;
    var cfg = BC.MOVES && BC.MOVES[moveId];
    if (!cfg) return base;
    return {
      c1: base.c1 || cfg.trailColor || '#ffe082',
      c2: base.c2 || cfg.trailColor2 || '#ffffff',
      core: base.core,
      width: base.width,
      life: base.life,
      kind: base.kind
    };
  }

  // ---------------------------------------------------------------------------
  // BC.VFX
  // ---------------------------------------------------------------------------
  function VFX() {
    this.ribbons = [];
    this.particles = [];
    this.rings = [];
    this.doves = [];
    this.ambient = [];
    this._activeRibbon = null;
    this._ambientSeeded = false;
    this._lastEmitTime = 0;
  }

  VFX.prototype.reset = function () {
    this.ribbons.length = 0;
    this.particles.length = 0;
    this.rings.length = 0;
    this.doves.length = 0;
    this.ambient.length = 0;
    this._activeRibbon = null;
    this._ambientSeeded = false;
  };

  // ---------------------------------------------------------------------------
  // Ambient Jungle Life Seeding & Wrapping
  // ---------------------------------------------------------------------------
  VFX.prototype._seedAmbient = function (camX, camY, spanW, spanH) {
    this.ambient.length = 0;
    var left = camX - spanW * 0.5;
    var top = camY - spanH * 0.5;

    // 1. Drifting golden sun-motes / pollen (36 particles)
    for (var i = 0; i < 36; i++) {
      this.ambient.push({
        kind: 'mote',
        x: left + Math.random() * spanW,
        y: top + Math.random() * spanH,
        vx: _vxRand(-12, 16),
        vy: _vxRand(-14, 8),
        r: _vxRand(1.3, 3.2),
        phase: _vxRand(0, Math.PI * 2),
        speed: _vxRand(1.2, 2.8),
        front: i % 3 === 0,
        alpha: _vxRand(0.32, 0.78)
      });
    }

    // 2. Fluttering turquoise morpho butterflies (7 butterflies)
    for (var b = 0; b < 7; b++) {
      this.ambient.push({
        kind: 'butterfly',
        x: left + Math.random() * spanW,
        y: top + Math.random() * spanH,
        vx: _vxRand(22, 48) * (b % 2 === 0 ? 1 : -1),
        vy: _vxRand(-12, 12),
        size: _vxRand(5.5, 8.2),
        phase: _vxRand(0, Math.PI * 2),
        flapSpeed: _vxRand(11, 16),
        front: true,
        alpha: 0.92
      });
    }

    // 3. Gentle drifting jungle leaves (16 leaves)
    for (var l = 0; l < 16; l++) {
      this.ambient.push({
        kind: 'leaf',
        x: left + Math.random() * spanW,
        y: top + Math.random() * spanH,
        vx: _vxRand(-28, -8),
        vy: _vxRand(14, 30),
        size: _vxRand(4.5, 8.0),
        rot: _vxRand(0, Math.PI * 2),
        phase: _vxRand(0, Math.PI * 2),
        color: l % 4 === 0 ? '#d8b44c' : l % 2 === 0 ? '#4ca854' : '#2f7a44',
        front: l % 3 === 0,
        alpha: _vxRand(0.45, 0.78)
      });
    }

    this._ambientSeeded = true;
  };

  // ---------------------------------------------------------------------------
  // Tapered Motion-Trail Ribbon Emitter
  // ---------------------------------------------------------------------------
  VFX.prototype.emitTrail = function (player, moveId) {
    if (!player || !moveId) return;
    var style = _vxGetMoveStyle(moveId);
    var px = player.x;
    var py = player.y - 30;

    // Detach previous ribbon if move changed, timed out, or teleported
    var active = this._activeRibbon;
    if (active) {
      var last = active.points[active.points.length - 1];
      var dist = last ? Math.hypot(px - last.x, py - last.y) : 999;
      if (active.moveId !== moveId || active.closed || dist > 140) {
        active.closed = true;
        active = null;
      }
    }

    if (!active) {
      active = {
        moveId: moveId,
        style: style,
        points: [],
        closed: false,
        idleTime: 0,
        phase: Math.random() * Math.PI * 2
      };
      this.ribbons.push(active);
      this._activeRibbon = active;
      if (this.ribbons.length > 18) {
        this.ribbons.shift();
      }
    }

    active.idleTime = 0;
    var pts = active.points;
    var prev = pts.length > 0 ? pts[pts.length - 1] : null;
    if (!prev || Math.hypot(px - prev.x, py - prev.y) >= 4) {
      pts.push({
        x: px,
        y: py,
        age: 0,
        maxAge: style.life,
        dist: prev ? prev.dist + Math.hypot(px - prev.x, py - prev.y) : 0
      });
      if (pts.length > 36) pts.shift();

      // Emit occasional sparkling trail embers for Cork & Gainer
      if ((moveId === 'cork' || moveId === 'gainer') && Math.random() < 0.45) {
        this._pushParticle({
          kind: 'diamond',
          x: px + _vxRand(-10, 10),
          y: py + _vxRand(-10, 10),
          vx: -(player.vx || 0) * 0.12 + _vxRand(-35, 35),
          vy: -(player.vy || 0) * 0.12 + _vxRand(-35, 35),
          size: _vxRand(2.5, 5.0),
          age: 0,
          maxAge: _vxRand(0.24, 0.42),
          color: Math.random() < 0.5 ? style.c1 : style.c2,
          drag: 2.5,
          gravity: 0,
          front: true
        });
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Burst Emitters
  // ---------------------------------------------------------------------------
  VFX.prototype._pushParticle = function (p) {
    if (this.particles.length >= 340) {
      this.particles.shift();
    }
    this.particles.push(p);
  };

  VFX.prototype.emitMoveBurst = function (player, moveId, perfect) {
    if (!player) return;
    var style = _vxGetMoveStyle(moveId);
    var bx = (player.vaultAnchor && perfect) ? player.vaultAnchor.x : player.x;
    var by = (player.vaultAnchor && perfect) ? player.vaultAnchor.y : player.y - 24;

    // 1. Expanding shockwave ring
    this.rings.push({
      x: bx,
      y: by,
      r: 8,
      maxR: perfect ? 88 : 56,
      age: 0,
      maxAge: perfect ? 0.42 : 0.30,
      color: perfect ? '#ffd85c' : style.c1,
      lineWidth: perfect ? 4.2 : 2.8,
      hex: !!perfect
    });

    if (perfect) {
      // Secondary radiant white-gold ring on Perfect Vault!
      this.rings.push({
        x: bx,
        y: by,
        r: 4,
        maxR: 118,
        age: 0,
        maxAge: 0.54,
        color: '#fff9d6',
        lineWidth: 2.2,
        hex: false
      });
    }

    // 2. Animus geometric diamond sparks & directional velocity streaks
    var sparkCount = perfect ? 22 : 12;
    for (var i = 0; i < sparkCount; i++) {
      var ang = (i / sparkCount) * Math.PI * 2 + _vxRand(-0.22, 0.22);
      var spd = perfect ? _vxRand(110, 320) : _vxRand(70, 220);
      this._pushParticle({
        kind: i % 3 === 0 ? 'streak' : 'diamond',
        x: bx + _vxRand(-6, 6),
        y: by + _vxRand(-6, 6),
        vx: Math.cos(ang) * spd + (player.vx || 0) * 0.15,
        vy: Math.sin(ang) * spd - (perfect ? 45 : 20),
        size: perfect ? _vxRand(3.5, 7.2) : _vxRand(2.5, 5.2),
        age: 0,
        maxAge: perfect ? _vxRand(0.32, 0.62) : _vxRand(0.22, 0.44),
        color: perfect ? (i % 2 === 0 ? '#ffe066' : '#ffffff') : (i % 2 === 0 ? style.c1 : style.c2),
        drag: 3.2,
        gravity: 120,
        front: true
      });
    }

    // 3. Dust & leaf puff at launch/anchor point
    this.emitDust(bx, player.y, perfect ? 9 : 5, -(player.facing || 1));
    this.emitLeaves(bx, by, perfect ? 7 : 3);
  };

  VFX.prototype.emitDust = function (x, y, count, dir) {
    var n = count || 8;
    var d = dir || 0;
    for (var i = 0; i < n; i++) {
      var spread = d !== 0 ? d * _vxRand(35, 130) + _vxRand(-35, 35) : _vxRand(-95, 95);
      this._pushParticle({
        kind: 'dust',
        x: x + _vxRand(-12, 12),
        y: y - _vxRand(1, 8),
        vx: spread,
        vy: _vxRand(-75, -18),
        size: _vxRand(5, 12),
        age: 0,
        maxAge: _vxRand(0.32, 0.58),
        color: i % 2 === 0 ? '#dfd2b5' : '#b8a88a',
        drag: 3.4,
        gravity: -18,
        front: false
      });
    }
  };

  VFX.prototype.emitLeaves = function (x, y, count) {
    var n = count || 12;
    var palette = ['#56c45a', '#2e8a48', '#f0c558', '#d92638', '#ff5c72'];
    for (var i = 0; i < n; i++) {
      var ang = _vxRand(-Math.PI, 0);
      var spd = _vxRand(55, 220);
      this._pushParticle({
        kind: 'leaf',
        x: x + _vxRand(-18, 18),
        y: y + _vxRand(-10, 6),
        vx: Math.cos(ang) * spd + _vxRand(-35, 35),
        vy: Math.sin(ang) * spd - _vxRand(15, 65),
        size: _vxRand(4.5, 8.5),
        rot: _vxRand(0, Math.PI * 2),
        vRot: _vxRand(-5.5, 5.5),
        phase: _vxRand(0, Math.PI * 2),
        age: 0,
        maxAge: _vxRand(0.75, 1.55),
        color: palette[i % palette.length],
        drag: 1.6,
        gravity: 165,
        front: i % 2 === 0
      });
    }
  };

  VFX.prototype.emitDoves = function (x, y, count) {
    var n = count || 9;
    for (var i = 0; i < n; i++) {
      var ang = _vxRand(-Math.PI * 0.92, -Math.PI * 0.08);
      var spd = _vxRand(135, 275);
      this.doves.push({
        x: x + _vxRand(-28, 28),
        y: y + _vxRand(-22, 10),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - _vxRand(45, 95),
        size: _vxRand(8.5, 13.5),
        age: 0,
        maxAge: _vxRand(2.0, 3.2),
        phase: _vxRand(0, Math.PI * 2),
        flapSpeed: _vxRand(15, 21),
        curve: _vxRand(-42, 42)
      });
      if (this.doves.length > 36) this.doves.shift();
    }
  };

  VFX.prototype.emitSyncWave = function (x, y) {
    // Staggered Animus golden-cyan hexagonal + circular horizon sync waves!
    var specs = [
      { maxR: 260, maxAge: 0.72, color: '#ffd866', lw: 4.0, hex: true },
      { maxR: 380, maxAge: 0.95, color: '#58f2ff', lw: 2.8, hex: true },
      { maxR: 480, maxAge: 1.15, color: '#fff8d6', lw: 1.8, hex: false }
    ];
    for (var i = 0; i < specs.length; i++) {
      var sp = specs[i];
      this.rings.push({
        x: x,
        y: y,
        r: 12 + i * 8,
        maxR: sp.maxR,
        age: 0,
        maxAge: sp.maxAge,
        color: sp.color,
        lineWidth: sp.lw,
        hex: sp.hex,
        rot: i * 0.5
      });
    }

    // Rising Animus geometric shards
    for (var k = 0; k < 28; k++) {
      var ang = (k / 28) * Math.PI * 2;
      var spd = _vxRand(95, 280);
      this._pushParticle({
        kind: 'diamond',
        x: x + Math.cos(ang) * 18,
        y: y + Math.sin(ang) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: _vxRand(4, 7.5),
        age: 0,
        maxAge: _vxRand(0.55, 1.05),
        color: k % 2 === 0 ? '#5ef6ff' : '#ffe066',
        drag: 2.2,
        gravity: -25,
        front: true
      });
    }
  };

  VFX.prototype.emitRelicPickup = function (x, y) {
    this.rings.push({
      x: x,
      y: y,
      r: 6,
      maxR: 92,
      age: 0,
      maxAge: 0.48,
      color: '#ffe066',
      lineWidth: 3.4,
      hex: true
    });
    this.rings.push({
      x: x,
      y: y,
      r: 4,
      maxR: 62,
      age: 0,
      maxAge: 0.34,
      color: '#ffffff',
      lineWidth: 2.0,
      hex: false
    });

    for (var i = 0; i < 20; i++) {
      var ang = (i / 20) * Math.PI * 2 + _vxRand(-0.15, 0.15);
      var spd = _vxRand(75, 225);
      this._pushParticle({
        kind: i % 4 === 0 ? 'feather' : 'diamond',
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: _vxRand(4, 8),
        rot: _vxRand(0, Math.PI * 2),
        vRot: _vxRand(-4, 4),
        age: 0,
        maxAge: _vxRand(0.45, 0.92),
        color: i % 3 === 0 ? '#fff9d6' : i % 3 === 1 ? '#ffd452' : '#6cf5ff',
        drag: 2.4,
        gravity: i % 4 === 0 ? 75 : -15,
        front: true
      });
    }
  };

  // ---------------------------------------------------------------------------
  // Update Loop
  // ---------------------------------------------------------------------------
  VFX.prototype.update = function (dt, camera, time) {
    var d = _vxClamp(dt || 0, 0, 0.05);
    var t = time || 0;

    // 1. Update Motion-Trail Ribbons
    for (var ri = this.ribbons.length - 1; ri >= 0; ri--) {
      var rb = this.ribbons[ri];
      rb.idleTime += d;
      if (rb.idleTime > 0.09) rb.closed = true;

      for (var pi = rb.points.length - 1; pi >= 0; pi--) {
        rb.points[pi].age += d;
        if (rb.points[pi].age >= rb.points[pi].maxAge) {
          rb.points.splice(pi, 1);
        }
      }
      if (rb.points.length < 2 && rb.closed) {
        if (this._activeRibbon === rb) this._activeRibbon = null;
        this.ribbons.splice(ri, 1);
      }
    }

    // 2. Update Burst Particles
    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.age += d;
      if (p.age >= p.maxAge) {
        this.particles.splice(i, 1);
        continue;
      }
      var dragMul = Math.max(0, 1 - (p.drag || 0) * d);
      p.vx *= dragMul;
      p.vy = p.vy * dragMul + (p.gravity || 0) * d;
      if (p.kind === 'leaf') {
        p.vx += Math.sin(t * 4.5 + p.phase) * 95 * d;
        p.rot += (p.vRot || 0) * d;
      } else if (p.kind === 'feather') {
        p.vx += Math.cos(t * 3.5 + i) * 55 * d;
        p.rot += (p.vRot || 0) * d;
      }
      p.x += p.vx * d;
      p.y += p.vy * d;
    }

    // 3. Update Shockwave & Sync Rings
    for (var rgi = this.rings.length - 1; rgi >= 0; rgi--) {
      var rg = this.rings[rgi];
      rg.age += d;
      if (rg.age >= rg.maxAge) {
        this.rings.splice(rgi, 1);
        continue;
      }
      var k = rg.age / rg.maxAge;
      var ease = 1 - Math.pow(1 - k, 3);
      rg.r = _vxLerp(8, rg.maxR, ease);
    }

    // 4. Update Flapping White Assassin Doves
    for (var di = this.doves.length - 1; di >= 0; di--) {
      var dv = this.doves[di];
      dv.age += d;
      if (dv.age >= dv.maxAge) {
        this.doves.splice(di, 1);
        continue;
      }
      dv.vx += dv.curve * d;
      dv.vy -= 52 * d; // buoyant climb skyward
      dv.x += dv.vx * d;
      dv.y += dv.vy * d;

      // Occasional drifting white dove feather
      if (Math.random() < 0.04) {
        this._pushParticle({
          kind: 'feather',
          x: dv.x,
          y: dv.y,
          vx: _vxRand(-22, 22),
          vy: _vxRand(8, 28),
          size: _vxRand(3.2, 5.2),
          rot: _vxRand(0, Math.PI * 2),
          vRot: _vxRand(-2.5, 2.5),
          age: 0,
          maxAge: 1.1,
          color: '#fffcf2',
          drag: 1.4,
          gravity: 22,
          front: true
        });
      }
    }

    // 5. Update Ambient Jungle Life seamlessly wrapped around camera
    var camX = (camera && camera.x) || 640;
    var camY = (camera && camera.y) || 600;
    var zoom = Math.max(0.45, (camera && camera.zoom) || 1);
    var spanW = (((camera && camera.viewW) || 1280) / zoom) + 320;
    var spanH = (((camera && camera.viewH) || 720) / zoom) + 260;

    if (!this._ambientSeeded) {
      this._seedAmbient(camX, camY, spanW, spanH);
    }

    var minX = camX - spanW * 0.5;
    var minY = camY - spanH * 0.5;

    for (var ai = 0; ai < this.ambient.length; ai++) {
      var a = this.ambient[ai];
      if (a.kind === 'mote') {
        a.x += (a.vx + Math.sin(t * a.speed + a.phase) * 14) * d;
        a.y += (a.vy + Math.cos(t * a.speed * 0.8 + a.phase) * 10) * d;
      } else if (a.kind === 'butterfly') {
        a.x += (a.vx + Math.sin(t * 2.1 + a.phase) * 28) * d;
        a.y += (Math.sin(t * 3.8 + a.phase) * 34 + a.vy) * d;
      } else {
        a.x += (a.vx + Math.sin(t * 1.9 + a.phase) * 22) * d;
        a.y += a.vy * d;
        a.rot += Math.sin(t * 2.2 + a.phase) * 1.8 * d;
      }

      // Safe positive modulo wrapping around camera box
      a.x = minX + _vxWrap(a.x - minX, spanW);
      a.y = minY + _vxWrap(a.y - minY, spanH);
    }
  };

  // ---------------------------------------------------------------------------
  // Draw Behind Baboon (World-Space Context)
  // ---------------------------------------------------------------------------
  VFX.prototype.drawBehind = function (ctx, time, eagleVision) {
    var t = time || 0;
    var ev = _vxClamp(eagleVision || 0, 0, 1);

    // 1. Back-layer ambient motes & drifting leaves
    this._drawAmbientLayer(ctx, t, ev, false);

    // 2. Back-layer dust puffs & leaves
    this._drawParticlesLayer(ctx, t, ev, false);

    // 3. Expanding shockwaves & Animus hexagonal sync horizon waves
    this._drawRings(ctx, t);

    // 4. Tapered Motion-Trail Ribbons (behind baboon so silhouette pops cleanly!)
    this._drawRibbons(ctx, t);
  };

  // ---------------------------------------------------------------------------
  // Draw In Front of Baboon (World-Space Context)
  // ---------------------------------------------------------------------------
  VFX.prototype.drawFront = function (ctx, time, eagleVision) {
    var t = time || 0;
    var ev = _vxClamp(eagleVision || 0, 0, 1);

    // 1. Foreground burst sparks, Animus diamonds, petals & feathers
    this._drawParticlesLayer(ctx, t, ev, true);

    // 2. Animated flapping white Assassin Doves
    this._drawDoves(ctx, t, ev);

    // 3. Foreground turquoise morpho butterflies, sunlit pollen & drifting leaves
    this._drawAmbientLayer(ctx, t, ev, true);
  };

  // ---------------------------------------------------------------------------
  // Tapered Polygon Ribbon Renderer (including Cork Twin DNA Double-Helix!)
  // ---------------------------------------------------------------------------
  VFX.prototype._drawRibbons = function (ctx, t) {
    if (this.ribbons.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (var i = 0; i < this.ribbons.length; i++) {
      var rb = this.ribbons[i];
      var pts = rb.points;
      if (pts.length < 2) continue;
      var style = rb.style;

      if (style.kind === 'helix') {
        // CORK: TWIN HELICAL CYAN + GOLD DNA DOUBLE-HELIX RIBBON!
        this._drawDoubleHelixRibbon(ctx, pts, style, rb.phase, t);
      } else if (style.kind === 'wind') {
        // THIEF / LEAP: Razor-white speed wind-streak + twin slipstream lines
        this._drawTaperedStrip(ctx, pts, style.c2, style.width * 1.15, 0.35);
        this._drawTaperedStrip(ctx, pts, style.c1, style.width * 0.52, 0.85);
        this._drawParallelSlipstreams(ctx, pts, style.c1, 11);
      } else {
        // Standard rich layered tapered ribbon (glow outer + vibrant body + bright core)
        this._drawTaperedStrip(ctx, pts, style.c2, style.width * 1.45, 0.32);
        this._drawTaperedStrip(ctx, pts, style.c1, style.width * 0.88, 0.72);
        this._drawTaperedStrip(ctx, pts, style.core, style.width * 0.32, 0.88);

        if (style.kind === 'chevron') {
          this._drawKongChevrons(ctx, pts, style.c2);
        } else if (style.kind === 'whip') {
          this._drawReverseWhipCurl(ctx, pts, style.c2);
        }
      }
    }

    ctx.restore();
  };

  VFX.prototype._drawTaperedStrip = function (ctx, pts, hexColor, maxWidth, alphaMul) {
    var n = pts.length;
    if (n < 2) return;
    var leftPts = [];
    var rightPts = [];
    var avgAlpha = 0;

    for (var i = 0; i < n; i++) {
      var p = pts[i];
      var pPrev = pts[Math.max(0, i - 1)];
      var pNext = pts[Math.min(n - 1, i + 1)];
      var dx = pNext.x - pPrev.x;
      var dy = pNext.y - pPrev.y;
      var len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len;
      var ny = dx / len;

      var lifeFrac = _vxClamp(1 - p.age / p.maxAge, 0, 1);
      var posFrac = i / (n - 1);
      // Taper cleanly at both ends: sharp tail -> lush mid -> crisp leading tip
      var taper = Math.sin(Math.pow(posFrac, 0.75) * Math.PI * 0.92) * lifeFrac;
      var halfW = maxWidth * 0.5 * taper;

      leftPts.push({ x: p.x + nx * halfW, y: p.y + ny * halfW });
      rightPts.push({ x: p.x - nx * halfW, y: p.y - ny * halfW });
      avgAlpha += lifeFrac;
    }

    avgAlpha = (avgAlpha / n) * alphaMul;
    if (avgAlpha <= 0.01) return;

    var tail = pts[0];
    var head = pts[n - 1];
    var grad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
    grad.addColorStop(0, _vxRgba(hexColor, 0));
    grad.addColorStop(0.35, _vxRgba(hexColor, avgAlpha * 0.65));
    grad.addColorStop(0.85, _vxRgba(hexColor, avgAlpha));
    grad.addColorStop(1, _vxRgba(hexColor, avgAlpha * 0.4));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (var a = 1; a < n; a++) {
      ctx.lineTo(leftPts[a].x, leftPts[a].y);
    }
    for (var b = n - 1; b >= 0; b--) {
      ctx.lineTo(rightPts[b].x, rightPts[b].y);
    }
    ctx.closePath();
    ctx.fill();
  };

  VFX.prototype._drawDoubleHelixRibbon = function (ctx, pts, style, phase, t) {
    var n = pts.length;
    if (n < 2) return;

    var strandA = [];
    var strandB = [];

    for (var i = 0; i < n; i++) {
      var p = pts[i];
      var pPrev = pts[Math.max(0, i - 1)];
      var pNext = pts[Math.min(n - 1, i + 1)];
      var dx = pNext.x - pPrev.x;
      var dy = pNext.y - pPrev.y;
      var len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len;
      var ny = dx / len;

      var lifeFrac = _vxClamp(1 - p.age / p.maxAge, 0, 1);
      var posFrac = i / (n - 1);
      var envelope = Math.sin(posFrac * Math.PI) * lifeFrac;
      var amp = (9 + 11 * envelope);
      var wave = Math.sin(p.dist * 0.085 - t * 14 + phase);

      strandA.push({
        x: p.x + nx * wave * amp,
        y: p.y + ny * wave * amp,
        age: p.age,
        maxAge: p.maxAge,
        dist: p.dist
      });
      strandB.push({
        x: p.x - nx * wave * amp,
        y: p.y - ny * wave * amp,
        age: p.age,
        maxAge: p.maxAge,
        dist: p.dist
      });
    }

    // Glowing Animus DNA cross-rungs connecting Cyan & Gold strands
    ctx.lineWidth = 1.4;
    for (var r = 1; r < n - 1; r += 2) {
      var lf = _vxClamp(1 - pts[r].age / pts[r].maxAge, 0, 1);
      ctx.strokeStyle = 'rgba(220, 252, 255, ' + (lf * 0.55).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(strandA[r].x, strandA[r].y);
      ctx.lineTo(strandB[r].x, strandB[r].y);
      ctx.stroke();
    }

    // Strand A: Radiant Animus Cyan
    this._drawTaperedStrip(ctx, strandA, style.c1, 11, 0.42);
    this._drawTaperedStrip(ctx, strandA, '#ccfaff', 4.6, 0.92);

    // Strand B: Blazing Assassin Gold
    this._drawTaperedStrip(ctx, strandB, style.c2, 11, 0.42);
    this._drawTaperedStrip(ctx, strandB, '#fff6cc', 4.6, 0.92);
  };

  VFX.prototype._drawParallelSlipstreams = function (ctx, pts, hexColor, offset) {
    var n = pts.length;
    if (n < 3) return;
    for (var side = -1; side <= 1; side += 2) {
      ctx.strokeStyle = _vxRgba(hexColor, 0.52);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (var i = 0; i < n; i++) {
        var p = pts[i];
        var pPrev = pts[Math.max(0, i - 1)];
        var pNext = pts[Math.min(n - 1, i + 1)];
        var dx = pNext.x - pPrev.x;
        var dy = pNext.y - pPrev.y;
        var len = Math.hypot(dx, dy) || 1;
        var nx = -dy / len;
        var ny = dx / len;
        var sx = p.x + nx * offset * side;
        var sy = p.y + ny * offset * side;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
  };

  VFX.prototype._drawKongChevrons = function (ctx, pts, hexColor) {
    var n = pts.length;
    if (n < 4) return;
    ctx.strokeStyle = _vxRgba(hexColor, 0.78);
    ctx.lineWidth = 2;
    for (var i = 2; i < n - 1; i += 4) {
      var p = pts[i];
      var prev = pts[i - 1];
      var ang = Math.atan2(p.y - prev.y, p.x - prev.x);
      var life = _vxClamp(1 - p.age / p.maxAge, 0, 1);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      ctx.globalAlpha = life * 0.85;
      ctx.beginPath();
      ctx.moveTo(-7, -8);
      ctx.lineTo(4, 0);
      ctx.lineTo(-7, 8);
      ctx.stroke();
      ctx.restore();
    }
  };

  VFX.prototype._drawReverseWhipCurl = function (ctx, pts, hexColor) {
    var n = pts.length;
    if (n < 3) return;
    var tail = pts[0];
    var life = _vxClamp(1 - tail.age / tail.maxAge, 0, 1);
    ctx.strokeStyle = _vxRgba(hexColor, life * 0.7);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    _vxSafeArc(ctx, tail.x, tail.y, 9 + (1 - life) * 14, 0, Math.PI * 1.4);
    ctx.stroke();
  };

  // ---------------------------------------------------------------------------
  // Rings, Particles, Doves, Ambient Drawers
  // ---------------------------------------------------------------------------
  VFX.prototype._drawRings = function (ctx, t) {
    if (this.rings.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (var i = 0; i < this.rings.length; i++) {
      var rg = this.rings[i];
      var alpha = _vxClamp(1 - rg.age / rg.maxAge, 0, 1);
      ctx.strokeStyle = _vxRgba(rg.color, alpha * 0.85);
      ctx.lineWidth = Math.max(0.6, rg.lineWidth * alpha);

      if (rg.hex) {
        ctx.save();
        ctx.translate(rg.x, rg.y);
        ctx.rotate((rg.rot || 0) + rg.age * 0.8);
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
          var a = (k / 6) * Math.PI * 2;
          var rx = Math.cos(a) * Math.max(0.5, rg.r);
          var ry = Math.sin(a) * Math.max(0.5, rg.r);
          if (k === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath();
        _vxSafeArc(ctx, rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  VFX.prototype._drawParticlesLayer = function (ctx, t, ev, front) {
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      if (!!p.front !== front) continue;
      var k = _vxClamp(1 - p.age / p.maxAge, 0, 1);

      if (p.kind === 'dust') {
        var r = p.size * (0.65 + (1 - k) * 0.9);
        ctx.fillStyle = _vxRgba(p.color, k * 0.48);
        ctx.beginPath();
        _vxSafeArc(ctx, p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'diamond') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(p.x, p.y);
        ctx.fillStyle = _vxRgba(p.color, k * 0.92);
        var s = p.size * (0.4 + k * 0.6);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.72, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.72, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'streak') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = _vxRgba(p.color, k * 0.9);
        ctx.lineWidth = Math.max(1, p.size * 0.4 * k);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'leaf') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = _vxRgba(p.color, k * 0.9);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'feather') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = _vxRgba(p.color, k * 0.92);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.15, p.size * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  };

  VFX.prototype._drawDoves = function (ctx, t, ev) {
    if (this.doves.length === 0) return;
    ctx.save();
    for (var i = 0; i < this.doves.length; i++) {
      var dv = this.doves[i];
      var life = _vxClamp(1 - dv.age / dv.maxAge, 0, 1);
      var alpha = life < 0.25 ? life / 0.25 : 1;
      var flap = Math.sin(dv.age * dv.flapSpeed + dv.phase);
      var bank = _vxClamp(dv.vx * 0.0018, -0.45, 0.45);
      var s = dv.size;

      ctx.save();
      ctx.translate(dv.x, dv.y);
      ctx.rotate(bank);
      ctx.globalAlpha = alpha;

      // Fast lightweight translucent halo in Eagle Vision (zero shadowBlur!)
      if (ev > 0.2) {
        ctx.fillStyle = 'rgba(166, 249, 255, ' + (ev * 0.24).toFixed(3) + ')';
        ctx.beginPath();
        _vxSafeArc(ctx, 0, 0, s * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Beating Assassin Dove wings
      var wy = -flap * s * 0.95;
      ctx.fillStyle = '#fffdf7';
      ctx.strokeStyle = '#d9ccb2';
      ctx.lineWidth = 0.9;

      // Left wing
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-s * 0.55, wy - s * 0.4, -s * 1.35, wy);
      ctx.quadraticCurveTo(-s * 0.65, wy * 0.35 + s * 0.25, 0, s * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right wing
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 0.55, wy - s * 0.4, s * 1.35, wy);
      ctx.quadraticCurveTo(s * 0.65, wy * 0.35 + s * 0.25, 0, s * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sleek body & fanned tail
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 1, s * 0.24, s * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  };

  VFX.prototype._drawAmbientLayer = function (ctx, t, ev, front) {
    for (var i = 0; i < this.ambient.length; i++) {
      var a = this.ambient[i];
      if (!!a.front !== front) continue;

      if (a.kind === 'mote') {
        var twinkle = 0.55 + 0.45 * Math.sin(t * a.speed * 1.8 + a.phase);
        var col = ev > 0.25 ? '#7cf6ff' : '#ffe89c';
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = _vxRgba(col, a.alpha * twinkle);
        ctx.beginPath();
        _vxSafeArc(ctx, a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (a.kind === 'butterfly') {
        var wingOpen = Math.abs(Math.sin(t * a.flapSpeed + a.phase));
        var dir = a.vx >= 0 ? 1 : -1;
        var sz = a.size;
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.scale(dir, 1);

        // Iridescent Turquoise Morpho dual wings
        var wX = sz * (0.3 + wingOpen * 0.85);
        ctx.fillStyle = ev > 0.25 ? '#b6fbff' : '#26e8dc';
        ctx.beginPath();
        ctx.ellipse(-wX * 0.45, -sz * 0.35, wX * 0.55, sz * 0.48, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ev > 0.25 ? '#5ae8ff' : '#1298c4';
        ctx.beginPath();
        ctx.ellipse(-wX * 0.32, sz * 0.25, wX * 0.42, sz * 0.36, 0.3, 0, Math.PI * 2);
        ctx.fill();

        // Dark morpho wing rim & slender body
        ctx.fillStyle = '#0e1d26';
        ctx.fillRect(-1, -sz * 0.45, 2, sz * 0.9);
        ctx.restore();
      } else if (a.kind === 'leaf') {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.rot);
        ctx.fillStyle = _vxRgba(a.color, a.alpha * (1 - ev * 0.4));
        ctx.beginPath();
        ctx.ellipse(0, 0, a.size, a.size * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  };

  BC.VFX = VFX;
})();

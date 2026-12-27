/**
 * Creed of the Canopy: Babuino — Procedural Baboon Assassin Renderer & SVG Asset Suite
 *
 * Exports on window.BC:
 *   - BC.BaboonRenderer: Articulated 2-bone IK baboon assassin with Verlet/spring
 *     hood cape, crimson waist sashes, 6-segment curved baboon tail, golden-hour
 *     directional shading, Eagle Vision shader pass, and unmistakable biomechanical
 *     animations for all 12 core states + all 8 parkour moves.
 *   - BC.BaboonSprites: Crisp custom inline SVG generators (zero emojis) for all 8
 *     parkour moves, the Assassin × Baboon Eagle Crest, Eagle Feather, and Soaring Eagle.
 */
(function (global) {
  'use strict';

  var BC = (global.BC = global.BC || {});

  // ---------------------------------------------------------------------------
  // Internal Math & Canvas Safety Helpers (_bb prefix)
  // ---------------------------------------------------------------------------

  var _bbPI = Math.PI;
  var _bbTAU = Math.PI * 2;

  function _bbClamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function _bbLerp(a, b, t) {
    return a + (b - a) * t;
  }

  function _bbSmooth(t) {
    var c = _bbClamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  }

  function _bbSmoother(t) {
    var c = _bbClamp(t, 0, 1);
    return c * c * c * (c * (c * 6 - 15) + 10);
  }

  function _bbMod1(v) {
    return (((v % 1) + 1) % 1);
  }

  function _bbArc(ctx, x, y, r, s, e, ccw) {
    var safeR = r > 0.1 ? r : 0.1;
    ctx.arc(x, y, safeR, s, e, !!ccw);
  }

  function _bbEaseOutQuad(t) {
    var c = _bbClamp(t, 0, 1);
    return 1 - (1 - c) * (1 - c);
  }

  function _bbEaseInOutQuad(t) {
    var c = _bbClamp(t, 0, 1);
    return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
  }

  function _bbLerpHex(hexA, hexB, t) {
    var k = _bbClamp(t, 0, 1);
    if (k <= 0.001) return hexA;
    if (k >= 0.999) return hexB;
    var a = parseInt(hexA.slice(1), 16);
    var b = parseInt(hexB.slice(1), 16);
    var ar = (a >> 16) & 255;
    var ag = (a >> 8) & 255;
    var ab = a & 255;
    var br = (b >> 16) & 255;
    var bg = (b >> 8) & 255;
    var bb = b & 255;
    var r = Math.round(ar + (br - ar) * k);
    var g = Math.round(ag + (bg - ag) * k);
    var bl = Math.round(ab + (bb - ab) * k);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  /**
   * Analytical 2-bone IK solver.
   * Returns { jx, jy, ex, ey } for joint (elbow/knee) and clamped end effector.
   * bendDir: +1 bends clockwise/forward relative to start->target, -1 bends opposite.
   */
  function _bbSolveIK(sx, sy, tx, ty, L1, L2, bendDir, out) {
    var dx = tx - sx;
    var dy = ty - sy;
    var rawDist = Math.hypot(dx, dy);
    var minDist = Math.max(0.5, Math.abs(L1 - L2) + 0.15);
    var maxDist = Math.max(minDist + 0.1, L1 + L2 - 0.15);
    var dist = _bbClamp(rawDist, minDist, maxDist);

    var baseAngle = rawDist > 0.0001 ? Math.atan2(dy, dx) : 0;
    var cosA = _bbClamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
    var angleA = Math.acos(cosA);
    var jointAngle = baseAngle + (bendDir >= 0 ? -angleA : angleA);

    var jx = sx + Math.cos(jointAngle) * L1;
    var jy = sy + Math.sin(jointAngle) * L1;
    var ex = sx + Math.cos(baseAngle) * dist;
    var ey = sy + Math.sin(baseAngle) * dist;

    if (out) {
      out.jx = jx;
      out.jy = jy;
      out.ex = ex;
      out.ey = ey;
      return out;
    }
    return { jx: jx, jy: jy, ex: ex, ey: ey };
  }

  // Visual hero draw scale anchored at feet (0, 0) — boosts hero presence while preserving exact physics hitbox
  var _bbVISUAL_SCALE = 1.22;

  /**
   * Transform a point from character-local space (facing-right, origin at feet)
   * into world space, matching draw() transforms (including _bbVISUAL_SCALE).
   */
  function _bbLocalToWorld(lx, ly, px, py, facing, sqX, sqY, bodyPivotX, bodyPivotY, bodyRot) {
    var rx = lx - bodyPivotX;
    var ry = ly - bodyPivotY;
    var c = Math.cos(bodyRot);
    var s = Math.sin(bodyRot);
    var tx = bodyPivotX + rx * c - ry * s;
    var ty = bodyPivotY + rx * s + ry * c;
    return {
      x: px + tx * facing * sqX * _bbVISUAL_SCALE,
      y: py + ty * sqY * _bbVISUAL_SCALE
    };
  }

  /**
   * Transform a world-space point (such as vaultAnchor) into character-local
   * unrotated-torso space so IK targets lock seamlessly onto world geometry.
   */
  function _bbWorldToLocal(wx, wy, px, py, facing, sqX, sqY, bodyPivotX, bodyPivotY, bodyRot) {
    var safeSqX = Math.abs(sqX) > 0.05 ? sqX : 1;
    var safeSqY = Math.abs(sqY) > 0.05 ? sqY : 1;
    var fx = (wx - px) / (facing * safeSqX * _bbVISUAL_SCALE);
    var fy = (wy - py) / (safeSqY * _bbVISUAL_SCALE);
    var rx = fx - bodyPivotX;
    var ry = fy - bodyPivotY;
    var c = Math.cos(-bodyRot);
    var s = Math.sin(-bodyRot);
    return {
      x: bodyPivotX + rx * c - ry * s,
      y: bodyPivotY + rx * s + ry * c
    };
  }

  // ---------------------------------------------------------------------------
  // Palette System (Golden-Hour Assassin × Eagle Vision Blending)
  // ---------------------------------------------------------------------------

  var _bbPAL = {
    // True Papio / Hamadryas-Olive Baboon fur & skin palette
    furDark: '#3c2a1b',
    furMid: '#6b5134',
    furLight: '#9e7d50',
    furRim: '#f3d796',
    furFar: '#2f2116',
    maneDark: '#332518',
    maneMid: '#5a442a',
    maneLight: '#9d8252',
    maneSilver: '#baa372',
    muzzleBase: '#4c382f',
    muzzleLight: '#7a5c4b',
    muzzleDark: '#271b17',
    noseBridge: '#18100d',
    handSkin: '#433128',
    handFar: '#2b1e18',
    earInner: '#6b473a',
    rumpRusset: '#965645',

    // Iconic Assassin's Creed costume
    ivoryBright: '#fcf7ec',
    ivoryMid: '#ebe2cc',
    ivoryShadow: '#beb29d',
    ivoryCool: '#8e939e',
    crimsonBright: '#d92638',
    crimsonMid: '#a31727',
    crimsonDark: '#5e0c18',
    leatherDark: '#332018',
    leatherMid: '#59392a',
    leatherLight: '#85583f',
    goldBright: '#ffe8a3',
    goldMid: '#dea942',
    goldDark: '#8f6118',
    eyeAmber: '#ffc43d',
    eyePupil: '#1a0e07',

    // Eagle Vision cool cobalt-indigo + crisp silver-white & Animus cyan highlights
    evIvoryBright: '#e8f6ff',
    evIvoryMid: '#92b9de',
    evIvoryShadow: '#3f5a85',
    evCrimsonBright: '#f03e65',
    evCrimsonMid: '#9c1d42',
    evCrimsonDark: '#470d24',
    evFurMid: '#374c73',
    evFurDark: '#1b2745',
    evCyan: '#58f8ff',
    evSilverRim: '#e2fdff',
    evGold: '#ffe68c'
  };

  function _bbComputePalette(ev) {
    var e = _bbClamp(ev || 0, 0, 1);
    return {
      ev: e,
      furDark: _bbLerpHex(_bbPAL.furDark, _bbPAL.evFurDark, e * 0.85),
      furMid: _bbLerpHex(_bbPAL.furMid, _bbPAL.evFurMid, e * 0.78),
      furLight: _bbLerpHex(_bbPAL.furLight, '#6a8cb8', e * 0.75),
      furRim: _bbLerpHex(_bbPAL.furRim, _bbPAL.evSilverRim, e * 0.9),
      furFar: _bbLerpHex(_bbPAL.furFar, '#162038', e * 0.85),
      maneDark: _bbLerpHex(_bbPAL.maneDark, '#1c2845', e * 0.84),
      maneMid: _bbLerpHex(_bbPAL.maneMid, '#354b75', e * 0.80),
      maneLight: _bbLerpHex(_bbPAL.maneLight, '#6c92c2', e * 0.78),
      maneSilver: _bbLerpHex(_bbPAL.maneSilver, '#9dc2e8', e * 0.78),
      muzzleBase: _bbLerpHex(_bbPAL.muzzleBase, '#384c70', e * 0.74),
      muzzleLight: _bbLerpHex(_bbPAL.muzzleLight, '#6a8cb8', e * 0.74),
      muzzleDark: _bbLerpHex(_bbPAL.muzzleDark, '#19243d', e * 0.82),
      noseBridge: _bbLerpHex(_bbPAL.noseBridge, '#10182b', e * 0.82),
      handSkin: _bbLerpHex(_bbPAL.handSkin, '#344769', e * 0.78),
      handFar: _bbLerpHex(_bbPAL.handFar, '#1d2a45', e * 0.82),
      earInner: _bbLerpHex(_bbPAL.earInner, '#485d85', e * 0.76),
      rumpRusset: _bbLerpHex(_bbPAL.rumpRusset, '#4f5e8a', e * 0.78),

      ivoryBright: _bbLerpHex(_bbPAL.ivoryBright, _bbPAL.evIvoryBright, e * 0.85),
      ivoryMid: _bbLerpHex(_bbPAL.ivoryMid, _bbPAL.evIvoryMid, e * 0.82),
      ivoryShadow: _bbLerpHex(_bbPAL.ivoryShadow, _bbPAL.evIvoryShadow, e * 0.84),
      ivoryCool: _bbLerpHex(_bbPAL.ivoryCool, '#293d61', e * 0.84),

      crimsonBright: _bbLerpHex(_bbPAL.crimsonBright, _bbPAL.evCrimsonBright, e * 0.75),
      crimsonMid: _bbLerpHex(_bbPAL.crimsonMid, _bbPAL.evCrimsonMid, e * 0.78),
      crimsonDark: _bbLerpHex(_bbPAL.crimsonDark, _bbPAL.evCrimsonDark, e * 0.82),

      leatherDark: _bbLerpHex(_bbPAL.leatherDark, '#172038', e * 0.82),
      leatherMid: _bbLerpHex(_bbPAL.leatherMid, '#2b3c61', e * 0.78),
      leatherLight: _bbLerpHex(_bbPAL.leatherLight, '#4c6796', e * 0.76),

      goldBright: _bbLerpHex(_bbPAL.goldBright, _bbPAL.evGold, e * 0.6),
      goldMid: _bbLerpHex(_bbPAL.goldMid, '#6beeff', e * 0.48),
      goldDark: _bbLerpHex(_bbPAL.goldDark, '#307c9c', e * 0.55),

      eyeColor: _bbLerpHex(_bbPAL.eyeAmber, _bbPAL.evCyan, e),
      rimColor: _bbLerpHex('#fff1c7', _bbPAL.evSilverRim, e)
    };
  }

  // ---------------------------------------------------------------------------
  // Verlet / Spring Chain Physics (Cape, Crimson Sashes, 6-Segment Baboon Tail)
  // ---------------------------------------------------------------------------

  function _bbCreateChain(count, segLen, x, y, dirX, dirY) {
    var pts = [];
    for (var i = 0; i < count; i++) {
      var px = x + dirX * segLen * i;
      var py = y + dirY * segLen * i;
      pts.push({ x: px, y: py, ox: px, oy: py });
    }
    return {
      pts: pts,
      segLen: segLen,
      count: count
    };
  }

  function _bbSnapChain(chain, x, y, dirX, dirY) {
    for (var i = 0; i < chain.count; i++) {
      var px = x + dirX * chain.segLen * i;
      var py = y + dirY * chain.segLen * i;
      chain.pts[i].x = px;
      chain.pts[i].y = py;
      chain.pts[i].ox = px;
      chain.pts[i].oy = py;
    }
  }

  function _bbStepClothChain(chain, ax, ay, dt, opts) {
    var pts = chain.pts;
    var n = chain.count;
    var seg = chain.segLen;
    var damp = opts.damping;
    var grav = opts.gravity;
    var windX = opts.windX;
    var windY = opts.windY;
    var waveAmp = opts.waveAmp;
    var waveFreq = opts.waveFreq;
    var time = opts.time;
    var phase = opts.phase || 0;
    var flareX = opts.flareX || 0;
    var flareY = opts.flareY || 0;
    var swirl = opts.swirl || 0;
    var dt2 = dt * dt;

    // Teleport guard
    var jumpDist = Math.hypot(ax - pts[0].x, ay - pts[0].y);
    if (!isFinite(jumpDist) || jumpDist > 130) {
      _bbSnapChain(chain, ax, ay, opts.snapDirX || -1, opts.snapDirY || 0.25);
      return;
    }

    pts[0].x = ax;
    pts[0].y = ay;
    pts[0].ox = ax;
    pts[0].oy = ay;

    // Dominant flow perpendicular so traveling cloth waves ripple naturally across the fabric
    var flowX = windX;
    var flowY = grav + windY;
    var flowLen = Math.hypot(flowX, flowY) || 1;
    var perpX = -flowY / flowLen;
    var perpY = flowX / flowLen;

    for (var i = 1; i < n; i++) {
      var p = pts[i];
      var frac = i / (n - 1);
      var vx = (p.x - p.ox) * damp;
      var vy = (p.y - p.oy) * damp;
      // Clamp per-step velocity for total numerical stability
      var spd = Math.hypot(vx, vy);
      if (spd > 28) {
        vx = (vx / spd) * 28;
        vy = (vy / spd) * 28;
      }
      p.ox = p.x;
      p.oy = p.y;

      var waveMain = Math.sin(time * waveFreq - i * 1.18 + phase);
      var waveOver = 0.36 * Math.sin(time * waveFreq * 1.65 - i * 2.05 + phase * 1.4);
      var wave = (waveMain + waveOver) * waveAmp * (0.28 + frac * frac * 1.35);

      var fx = windX * (0.55 + frac * 0.72) + flareX * frac + perpX * wave;
      var fy = grav * (0.85 + frac * 0.25) + windY * (0.5 + frac * 0.65) + flareY * frac + perpY * wave;

      if (swirl !== 0) {
        var rx = p.x - ax;
        var ry = p.y - ay;
        fx += -ry * swirl * frac;
        fy += rx * swirl * frac;
      }

      p.x += vx + fx * dt2;
      p.y += vy + fy * dt2;
    }

    // Distance constraint solver (4 iterations for crisp non-stretchy silk/linen)
    for (var iter = 0; iter < 4; iter++) {
      pts[0].x = ax;
      pts[0].y = ay;
      for (var j = 1; j < n; j++) {
        var prev = pts[j - 1];
        var curr = pts[j];
        var dx = curr.x - prev.x;
        var dy = curr.y - prev.y;
        var d = Math.hypot(dx, dy);
        if (d < 0.0001) {
          curr.x = prev.x + (opts.snapDirX || -1) * seg;
          curr.y = prev.y + 0.1;
          continue;
        }
        var diff = (d - seg) / d;
        if (j === 1) {
          curr.x -= dx * diff;
          curr.y -= dy * diff;
        } else {
          var w1 = 0.35;
          var w2 = 0.65;
          prev.x += dx * diff * w1;
          prev.y += dy * diff * w1;
          curr.x -= dx * diff * w2;
          curr.y -= dy * diff * w2;
        }
      }
    }
  }

  /**
   * 6-segment Baboon Tail solver: combines springy organic follow-through with
   * authentic baboon muscular curl (characteristic upward arch + drooping/whipping tip,
   * dynamically sculpted per parkour move!).
   */
  function _bbStepTailChain(chain, ax, ay, dt, opts) {
    var pts = chain.pts;
    var n = chain.count; // 7 points = 6 segments
    var seg = chain.segLen;
    var facing = opts.facing;
    var state = opts.state;
    var time = opts.time;
    var p = opts.moveProgress;
    var speedRatio = opts.speedRatio;
    var bodyRot = opts.bodyRot;

    var jumpDist = Math.hypot(ax - pts[0].x, ay - pts[0].y);
    if (!isFinite(jumpDist) || jumpDist > 130) {
      _bbSnapChain(chain, ax, ay, -facing * 0.7, -0.5);
      return;
    }

    pts[0].x = ax;
    pts[0].y = ay;
    pts[0].ox = ax;
    pts[0].oy = ay;

    // Determine target muscular tail posture in world space per state/move
    var stiff = 0.24;
    var damp = 0.82;
    var dtScale = _bbClamp(dt * 60, 0.25, 2.2);

    // Iconic Papio baboon "BROKEN-ARCH" (Inverted-J) tail angles (facing-right local coords, -y is UP!):
    // Seg 0..1 shoot SHARPLY UP (+68° -> +52°), Seg 2 crests over the kink, Seg 3..5 hook dramatically DOWN!
    var baseAngles = [-1.92, -2.24, -2.92, 2.42, 1.98, 1.72];
    var waveAmp = 0.14;
    var waveSpd = 4.2;

    if (state === 'run' || state === 'sprint') {
      // Keep the iconic baboon broken-arch unmistakably raised-then-hooked even at full quadrupedal gallop!
      var sMix = state === 'sprint' ? 1.0 : 0.65;
      baseAngles = [
        _bbLerp(-1.98, -2.14, sMix),
        _bbLerp(-2.32, -2.52, sMix),
        _bbLerp(-2.96, -3.05, sMix),
        _bbLerp(2.52, 2.66, sMix),
        _bbLerp(2.12, 2.34, sMix),
        _bbLerp(1.86, 2.08, sMix)
      ];
      waveAmp = 0.24 + speedRatio * 0.12;
      waveSpd = 9.8;
      stiff = 0.30;
    } else if (state === 'backflip' || state === 'frontflip' || state === 'roll') {
      // Curls snugly along the somersault spin arc
      var curlDir = state === 'backflip' ? -1 : 1;
      baseAngles = [
        -2.0 + curlDir * 0.28,
        -2.3 + curlDir * 0.58,
        -2.8 + curlDir * 0.92,
        2.6 + curlDir * 1.25,
        2.1 + curlDir * 1.55,
        1.8 + curlDir * 1.85
      ];
      stiff = 0.34;
      waveAmp = 0.08;
    } else if (state === 'sideflip' || state === 'cork') {
      // Whips radially in an energetic S-spiral
      var spin = p * _bbTAU * 1.5;
      baseAngles = [
        -2.0 + Math.sin(spin) * 0.6,
        -2.3 + Math.sin(spin - 0.5) * 0.8,
        -2.9 + Math.cos(spin) * 0.9,
        2.5 + Math.cos(spin - 0.6) * 0.9,
        2.0 + Math.sin(spin) * 0.85,
        1.7 + Math.cos(spin) * 0.8
      ];
      stiff = 0.30;
      waveAmp = 0.20;
    } else if (state === 'kong') {
      // Streams back with arched tip during dive, then whips sharply upward on catapult push!
      var whip = _bbSmooth((p - 0.35) / 0.45);
      baseAngles = [
        _bbLerp(-2.65, -1.85, whip),
        _bbLerp(-2.95, -2.15, whip),
        _bbLerp(2.95, -2.65, whip),
        _bbLerp(2.75, 2.55, whip),
        _bbLerp(2.45, 2.15, whip),
        _bbLerp(2.15, 1.85, whip)
      ];
      stiff = 0.32;
    } else if (state === 'reverse') {
      // High sweeping crescent tail tracing the 360 backward vault
      var sweep = Math.sin(p * _bbPI);
      baseAngles = [
        -1.85 - sweep * 0.4,
        -2.10 - sweep * 0.5,
        -2.55 - sweep * 0.4,
        2.55 - sweep * 0.2,
        2.05,
        1.75
      ];
      stiff = 0.30;
    } else if (state === 'gainer') {
      // Dramatic sweeping crescent counterweight
      baseAngles = [-1.85, -2.15, -2.65, 2.55, 2.15, 1.85];
      stiff = 0.30;
      waveAmp = 0.18;
    } else if (state === 'thief') {
      // Aerodynamic arched balancing tail trailing behind hip
      baseAngles = [-2.35, -2.75, 2.85, 2.45, 2.12, 1.88];
      stiff = 0.30;
    } else if (state === 'synchronize') {
      // Iconic dramatic perched broken-arch curve with brisk temple breeze ripple
      baseAngles = [-1.82, -2.14, -2.85, 2.38, 1.92, 1.66];
      waveAmp = 0.22;
      waveSpd = 5.4;
      stiff = 0.26;
    } else if (state === 'leap_of_faith') {
      // Streams dramatically skyward in the eagle dive
      baseAngles = [-1.7, -1.8, -1.9, -2.0, -2.15, -2.3];
      waveAmp = 0.25;
      waveSpd = 12.0;
      stiff = 0.28;
    } else if (state === 'fall' || state === 'jump') {
      baseAngles = [-1.95, -2.28, -2.92, 2.48, 2.02, 1.75];
      waveAmp = 0.18;
      waveSpd = 7.5;
    }

    // Build ideal target positions along the 6 segments, then blend via spring-Verlet
    var tx = ax;
    var ty = ay;
    var rotOffset = bodyRot * facing;
    for (var i = 1; i < n; i++) {
      var segIdx = i - 1;
      var w = Math.sin(time * waveSpd - i * 0.72) * waveAmp * (0.35 + (i / n) * 0.85);
      var localAng = baseAngles[segIdx] + w + rotOffset;
      var dxT = Math.cos(localAng) * seg * facing;
      var dyT = Math.sin(localAng) * seg;
      tx += dxT;
      ty += dyT;

      var pt = pts[i];
      var vx = (pt.x - pt.ox) * damp;
      var vy = (pt.y - pt.oy) * damp;
      var spd = Math.hypot(vx, vy);
      if (spd > 24) {
        vx = (vx / spd) * 24;
        vy = (vy / spd) * 24;
      }
      pt.ox = pt.x;
      pt.oy = pt.y;

      var pull = _bbClamp(stiff * dtScale, 0.08, 0.65);
      pt.x += vx + (tx - pt.x) * pull;
      pt.y += vy + (ty - pt.y) * pull;
    }

    // Exact segment length preservation
    for (var iter = 0; iter < 3; iter++) {
      pts[0].x = ax;
      pts[0].y = ay;
      for (var j = 1; j < n; j++) {
        var pr = pts[j - 1];
        var cu = pts[j];
        var dx = cu.x - pr.x;
        var dy = cu.y - pr.y;
        var d = Math.hypot(dx, dy);
        if (d < 0.0001) {
          cu.x = pr.x - facing * seg;
          cu.y = pr.y;
          continue;
        }
        var diff = (d - seg) / d;
        if (j === 1) {
          cu.x -= dx * diff;
          cu.y -= dy * diff;
        } else {
          pr.x += dx * diff * 0.3;
          pr.y += dy * diff * 0.3;
          cu.x -= dx * diff * 0.7;
          cu.y -= dy * diff * 0.7;
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Biomechanical Pose Synthesizer (12 Core States + 8 Distinct Parkour Moves)
  // ---------------------------------------------------------------------------

  // True Primate / Papio Baboon anatomical proportions:
  // SHORTER, deeply crouched hind legs + LONGER, powerful muscular furry arms reaching past knees to stone!
  var _bbTORSO_LEN = 19.0;
  var _bbTHIGH = 11.8;
  var _bbSHIN = 11.5;
  var _bbUARM = 15.2;
  var _bbFARM = 17.0;

  function _bbCreatePose() {
    return {
      // Hip position in character-local space (y=0 is ground, -y is up)
      hipX: -2.0,
      hipY: -18.5,
      // Forward-hunched primate spine (~38 deg default!)
      torsoLean: 0.66,
      // Whole-body rotation around pivot (for flips, rolls, dives, vaults)
      bodyRot: 0,
      pivotX: 0,
      pivotY: -27,
      // 2.5D longitudinal twist/yaw (radians, 0=profile right, PI/2=facing camera, PI=back/left)
      yaw: 0,
      // Dedicated 2.5D view mode: 'profile' | 'front_sideflip' | 'cork_twist' | 'back_reverse'
      viewMode: 'profile',
      twistScaleX: 1,
      twistGlint: 0,
      backView: false,
      wingFlare: 0,
      moveProgress: 0,
      // Scale foreshortening for 2.5D turns (sideflip, reverse, cork)
      torsoWidthScale: 1,
      headPitch: -0.48,
      headLookCamera: 0, // 0 = profile, 1 = facing camera (for sideflip/cork/reverse)
      // End-effector targets in torso-local space (before bodyRot)
      footNearX: 7.0,
      footNearY: 0,
      footFarX: -7.5,
      footFarY: 0,
      handNearX: 17.5,
      handNearY: -1.0,
      handFarX: 6.0,
      handFarY: -14.0,
      // Natural IK bend directions (+1 forward knee / -1 backward elbow)
      kneeNearBend: 1,
      kneeFarBend: 1,
      elbowNearBend: -1,
      elbowFarBend: -1,
      // Visual accents
      bracerGlintNear: 0,
      bracerGlintFar: 0,
      auraType: null, // 'cork' | 'sync' | 'vault' | 'sideflip' | 'kong' | 'reverse' | 'gainer' | null
      auraIntensity: 0,
      coattailFlare: 0,
      hoodFlutter: 0,
      // Computed anchors (torso-local, before bodyRot)
      shX: 9.5,
      shY: -33.5,
      headX: 13.5,
      headY: -40.0,
      tailAnchorX: -6.5,
      tailAnchorY: -20.0
    };
  }

  function _bbComputePose(player, time, pose) {
    var state = player.state || 'idle';
    var p = _bbClamp(player.moveProgress || 0, 0, 1);
    var runCycle = player.runCycle || 0;
    var speedRatio = _bbClamp(player.speedRatio || 0, 0, 1.4);
    var vx = player.vx || 0;
    var vy = player.vy || 0;
    var facing = player.facing < 0 ? -1 : 1;
    var sqX = player.squashX || 1;
    var sqY = player.squashY || 1;

    // Defaults (Low Coiled Forward-Hunched Primate Crouch!)
    var breath = Math.sin(time * 2.5);
    pose.hipX = -2.0;
    pose.hipY = -18.5 + breath * 0.7;
    pose.torsoLean = 0.66 + breath * 0.03; // ~38° forward-hunched baboon spine!
    pose.bodyRot = 0;
    pose.pivotX = 0;
    pose.pivotY = -27;
    pose.yaw = 0;
    pose.viewMode = 'profile';
    pose.twistScaleX = 1;
    pose.twistGlint = 0;
    pose.backView = false;
    pose.wingFlare = 0;
    pose.moveProgress = p;
    pose.torsoWidthScale = 1;
    pose.headPitch = -0.46 + breath * 0.02; // Snout & glowing eyes locked straight ahead!
    pose.headLookCamera = 0;
    pose.footNearX = 7.0;
    pose.footNearY = 0;
    pose.footFarX = -7.5;
    pose.footFarY = -0.5;
    pose.handNearX = 17.5;
    pose.handNearY = -1.2 + breath * 0.4;
    pose.handFarX = 6.5;
    pose.handFarY = -14.5 + breath * 0.6;
    pose.kneeNearBend = 1;
    pose.kneeFarBend = 1;
    pose.elbowNearBend = -1;
    pose.elbowFarBend = -1;
    pose.bracerGlintNear = 0;
    pose.bracerGlintFar = 0;
    pose.auraType = null;
    pose.auraIntensity = 0;
    pose.coattailFlare = 0.15;
    pose.hoodFlutter = 0.1;

    // -----------------------------------------------------------------------
    // 12 CORE STATES
    // -----------------------------------------------------------------------

    if (state === 'idle') {
      // Low, coiled baboon predator crouch: near long furry arm knuckle resting right on/near the stone,
      // far arm poised ready to bound, head peering alertly forward!
      pose.hipX = -2.5;
      pose.hipY = -18.2 + breath * 0.7;
      pose.torsoLean = 0.68 + breath * 0.03; // ~39° forward-hunched primate spine!
      pose.headPitch = -0.48 + Math.sin(time * 1.2) * 0.04;
      pose.footNearX = 7.5;
      pose.footNearY = 0;
      pose.footFarX = -8.0;
      pose.footFarY = 0;
      // Near knuckle braced right at stone level; far arm coiled ready!
      pose.handNearX = 18.0 + Math.sin(time * 1.4) * 0.6;
      pose.handNearY = -1.0;
      pose.handFarX = 5.5;
      pose.handFarY = -13.5 + breath * 0.6;
    } else if (state === 'run' || state === 'sprint') {
      // QUADRUPEDAL / KNUCKLE-BOUNDING BABOON GALLOP!
      // Deeply hunched primate spine (~37°–46°), hind legs coiling & springing explosively,
      // and LONG muscular front arms swinging DOWN LOW to touch/push off the stone ground on alternating strides!
      var isSprint = state === 'sprint';
      var ph = _bbMod1(runCycle) * _bbTAU;
      var sAmp = isSprint ? 1.0 : _bbClamp(0.72 + speedRatio * 0.28, 0.65, 1.0);
      var strideX = (isSprint ? 16.5 : 13.8) * sAmp;
      var liftY = (isSprint ? 10.2 : 7.8) * sAmp;

      // Explosive bounding arc (rises when springing off hind legs, drops low as long front knuckles strike stone!)
      var boundLift = Math.max(0, Math.sin(ph)) * (isSprint ? 6.2 : 3.8);
      pose.hipX = isSprint ? -2.0 : -1.5;
      pose.hipY = (isSprint ? -17.8 : -19.0) - boundLift;
      pose.torsoLean = (isSprint ? 0.80 : 0.66) + Math.sin(ph) * (isSprint ? 0.14 : 0.09); // ~38°–46°!
      pose.headPitch = -pose.torsoLean * 0.72;

      // Coiling & springing baboon hind legs (rotary gallop stagger in sprint, alternating bound in run!)
      var hindLPh = ph;
      var hindRPh = ph + (isSprint ? 0.85 : _bbPI);
      pose.footNearX = pose.hipX + Math.cos(hindLPh) * strideX;
      pose.footNearY = Math.min(0, -Math.max(0, Math.sin(hindLPh)) * liftY);

      pose.footFarX = pose.hipX + Math.cos(hindRPh) * strideX;
      pose.footFarY = Math.min(0, -Math.max(0, Math.sin(hindRPh)) * liftY);

      // LONG MUSCULAR FRONT ARMS swinging DOWN LOW to plant knuckles & push off the stone ground (y ≈ 0)!
      var armSpan = (isSprint ? 18.5 : 15.5) * sAmp;
      var shEstX = pose.hipX + Math.sin(pose.torsoLean) * _bbTORSO_LEN;
      var shEstY = pose.hipY - Math.cos(pose.torsoLean) * _bbTORSO_LEN;
      var armLPh = ph + _bbPI;
      var armRPh = ph + (isSprint ? _bbPI + 0.90 : 0);

      // When sin(armPh) <= 0, arm is sweeping DOWN & BACK pushing along the stone (y ≈ -0.5);
      // When sin(armPh) > 0, arm lifts forward to reach for the next knuckle-plant!
      var nArmLift = Math.max(0, Math.sin(armLPh)) * (isSprint ? 11.0 : 8.5);
      var fArmLift = Math.max(0, Math.sin(armRPh)) * (isSprint ? 11.0 : 8.5);
      pose.handNearX = shEstX + Math.cos(armLPh) * armSpan + 5.5;
      pose.handNearY = Math.min(-0.5, -nArmLift - (shEstY < -36 ? 2.5 : 0.5));

      pose.handFarX = shEstX + Math.cos(armRPh) * armSpan + 4.5;
      pose.handFarY = Math.min(-0.5, -fArmLift - (shEstY < -36 ? 2.5 : 0.5));

      pose.coattailFlare = isSprint ? 0.85 : 0.5;
      pose.hoodFlutter = isSprint ? 0.7 : 0.35;
    } else if (state === 'jump') {
      var rise = _bbClamp(-vy / 700, 0, 1);
      pose.hipX = 0;
      pose.hipY = -27.5;
      pose.torsoLean = 0.16 + rise * 0.14;
      pose.headPitch = -0.22;
      // Lead knee driven high, trail leg extended
      pose.footNearX = 10.5;
      pose.footNearY = -12.5 - rise * 4;
      pose.footFarX = -9.5;
      pose.footFarY = 2.0 - rise * 2;
      // Lead arm driving up & forward, trail arm swept back
      pose.handNearX = 16.5;
      pose.handNearY = -52.0 - rise * 5;
      pose.handFarX = -14.5;
      pose.handFarY = -30.0;
      pose.coattailFlare = 0.55;
    } else if (state === 'fall') {
      var drop = _bbClamp(vy / 720, 0, 1);
      pose.hipX = 0;
      pose.hipY = -27.0;
      pose.torsoLean = 0.32;
      pose.headPitch = 0.18;
      // Legs braced downward ready to catch landing
      pose.footNearX = 8.5;
      pose.footNearY = -5.5;
      pose.footFarX = -7.5;
      pose.footFarY = -1.0;
      // Arms lifted & flared for aerial balance
      pose.handNearX = 16.5;
      pose.handNearY = -47.0 - drop * 6;
      pose.handFarX = -15.5;
      pose.handFarY = -48.0 - drop * 6;
      pose.coattailFlare = 0.9;
      pose.hoodFlutter = 0.8;
    } else if (state === 'wallslide') {
      // Pressed sleekly against vertical stone wall, looking alertly outward
      pose.hipX = -2;
      pose.hipY = -26;
      pose.torsoLean = 0.12;
      pose.headPitch = -0.08;
      // One foot braced high, one lower against wall
      pose.footNearX = 8.5;
      pose.footNearY = -12.0;
      pose.footFarX = 9.0;
      pose.footFarY = -2.0;
      // Hands gripping/sliding along wall surface
      pose.handNearX = 13.5;
      pose.handNearY = -52.0;
      pose.handFarX = 12.0;
      pose.handFarY = -37.0;
      pose.bracerGlintNear = 0.45;
      pose.coattailFlare = 0.45;
    } else if (state === 'ledge_hang') {
      // Iconic Assassin ledge hang: hands gripped high overhead, body suspended
      var sway = Math.sin(time * 2.8) * 1.2;
      pose.hipX = -4 + sway;
      pose.hipY = -24;
      pose.torsoLean = 0.08;
      pose.headPitch = -0.35;
      pose.footNearX = 5.5;
      pose.footNearY = -5.5;
      pose.footFarX = 2.0;
      pose.footFarY = -1.0;
      // Both hands reaching straight up to grip ledge edge
      pose.handNearX = 7.5;
      pose.handNearY = -61.0;
      pose.handFarX = 11.5;
      pose.handFarY = -60.5;
      pose.elbowNearBend = 1;
      pose.elbowFarBend = 1;
      pose.bracerGlintNear = 0.35;
    } else if (state === 'mantle') {
      // Crisp pull-up & top-out vault over ledge
      var m = _bbSmooth(p);
      pose.hipX = _bbLerp(-5, 3, m);
      pose.hipY = _bbLerp(-26, -24, m);
      pose.torsoLean = _bbLerp(0.18, 0.58, Math.sin(m * _bbPI)) + 0.15;
      pose.headPitch = -0.15;
      // Lead knee pulls right onto top surface
      pose.footNearX = _bbLerp(4, 12, m);
      pose.footNearY = _bbLerp(-8, -1, m);
      pose.footFarX = _bbLerp(-2, -7, m);
      pose.footFarY = _bbLerp(-1, -4, m);
      // Hands press down from high ledge to waist height
      pose.handNearX = _bbLerp(10, 7, m);
      pose.handNearY = _bbLerp(-54, -22, m);
      pose.handFarX = _bbLerp(13, 2, m);
      pose.handFarY = _bbLerp(-53, -24, m);
      pose.bracerGlintNear = Math.sin(m * _bbPI) * 0.85;
    } else if (state === 'roll') {
      // Tight tucked Assassin shoulder-roll
      var r = _bbEaseInOutQuad(p);
      pose.pivotX = 0;
      pose.pivotY = -17.5;
      pose.hipX = -2;
      pose.hipY = -16.5;
      pose.torsoLean = 0.72;
      pose.bodyRot = r * _bbTAU;
      pose.headPitch = 0.55;
      pose.footNearX = 6.5;
      pose.footNearY = -7.5;
      pose.footFarX = 3.5;
      pose.footFarY = -9.5;
      pose.handNearX = 9.0;
      pose.handNearY = -14.0;
      pose.handFarX = 5.5;
      pose.handFarY = -17.0;
      pose.coattailFlare = 0.7;
    } else if (state === 'synchronize') {
      // ICONIC Assassin's Creed Eagle-Beam Perched Crouch!
      var windBreath = Math.sin(time * 2.2);
      pose.hipX = -2.5;
      pose.hipY = -16.0 + windBreath * 0.5;
      pose.torsoLean = 0.54 + windBreath * 0.02;
      pose.headPitch = -0.42; // Head lifted scanning the horizon!
      // Deep heroic perched crouch: front foot tucked under knee, back foot braced low
      pose.footNearX = 7.5;
      pose.footNearY = 0;
      pose.footFarX = -8.0;
      pose.footFarY = 0.5;
      // Near arm resting with poised wrist over front knee; far hand steadying beam
      pose.handNearX = 14.5;
      pose.handNearY = -16.5;
      pose.handFarX = 9.5;
      pose.handFarY = -2.0;
      pose.bracerGlintNear = 0.35 + 0.25 * Math.sin(time * 4);
      pose.auraType = 'sync';
      pose.auraIntensity = 0.7 + 0.3 * Math.sin(time * 3.5);
      pose.coattailFlare = 1.0;
      pose.hoodFlutter = 1.0;
    } else if (state === 'leap_of_faith') {
      // ICONIC EAGLE DIVE transitioning into mid-air tucked roll!
      var divePhase = p > 0.01 ? p : _bbClamp((vy + 150) / 950, 0, 1);
      if (divePhase < 0.62) {
        var dT = _bbSmooth(divePhase / 0.62);
        pose.pivotX = 0;
        pose.pivotY = -30;
        pose.hipX = 0;
        pose.hipY = -28;
        // Arched eagle swan-dive!
        pose.torsoLean = -0.18;
        pose.bodyRot = _bbLerp(0.45, 1.38, dT);
        pose.headPitch = -0.58; // Chin proud looking forward/down
        pose.headLookCamera = 0.35;
        pose.torsoWidthScale = 1.12;
        // Legs gracefully swept back together
        pose.footNearX = -8.5;
        pose.footNearY = -5.5;
        pose.footFarX = -11.5;
        pose.footFarY = -8.5;
        // BOTH ARMS SPREAD WIDE LIKE SOARING EAGLE WINGS!
        pose.handNearX = -16.0;
        pose.handNearY = -52.5;
        pose.handFarX = 18.5;
        pose.handFarY = -53.5;
        pose.elbowNearBend = 1;
        pose.elbowFarBend = -1;
        pose.auraType = 'sync';
        pose.auraIntensity = 0.55;
        pose.coattailFlare = 1.15;
        pose.hoodFlutter = 1.1;
      } else {
        // Classic Assassin mid-air tucked backward flip into the hay!
        var tuckT = _bbSmooth((divePhase - 0.62) / 0.38);
        pose.pivotX = 0;
        pose.pivotY = -28;
        pose.hipX = 0;
        pose.hipY = -26;
        pose.torsoLean = 0.55;
        pose.bodyRot = _bbLerp(1.38, 3.65, tuckT);
        pose.headPitch = 0.45;
        pose.footNearX = 9.0;
        pose.footNearY = -17.0;
        pose.footFarX = 6.0;
        pose.footFarY = -19.5;
        pose.handNearX = 11.5;
        pose.handNearY = -24.0;
        pose.handFarX = 7.5;
        pose.handFarY = -26.0;
        pose.coattailFlare = 1.0;
      }
    } else if (state === 'hay_land') {
      // Cushioned triumphant landing rising smoothly from the crimson-petal hay bed
      var riseT = _bbSmooth(p);
      pose.hipX = 0;
      pose.hipY = _bbLerp(-14.5, -24.5, riseT);
      pose.torsoLean = _bbLerp(0.62, 0.16, riseT);
      pose.headPitch = _bbLerp(0.15, -0.18, riseT);
      pose.footNearX = _bbLerp(10.5, 7.0, riseT);
      pose.footNearY = 0;
      pose.footFarX = _bbLerp(-9.5, -6.5, riseT);
      pose.footFarY = 0;
      pose.handNearX = _bbLerp(16.0, 12.0, riseT);
      pose.handNearY = _bbLerp(-6.0, -28.0, riseT);
      pose.handFarX = _bbLerp(-13.5, -10.5, riseT);
      pose.handFarY = _bbLerp(-9.0, -28.0, riseT);
      pose.auraType = 'sync';
      pose.auraIntensity = (1 - riseT) * 0.85;
    }

    // -----------------------------------------------------------------------
    // ALL 8 DISTINCT BIOMECHANICAL PARKOUR MOVES
    // -----------------------------------------------------------------------

    else if (state === 'backflip') {
      // 1. BACKFLIP: Pure HIGH VERTICAL moon-arc tuck (-360 deg tight tucked side-profile ball)
      pose.viewMode = 'profile';
      pose.pivotX = 0;
      pose.pivotY = -30;
      if (p < 0.13) {
        var t0 = _bbSmooth(p / 0.13);
        pose.hipY = _bbLerp(-17.0, -28.5, t0);
        pose.torsoLean = _bbLerp(0.42, -0.38, t0);
        pose.bodyRot = _bbLerp(0, -0.38, t0);
        pose.headPitch = -0.46 * t0;
        pose.footNearX = _bbLerp(7, 2, t0);
        pose.footNearY = _bbLerp(0, -5, t0);
        pose.footFarX = _bbLerp(-6, -3, t0);
        pose.footFarY = _bbLerp(0, -4, t0);
        pose.handNearX = _bbLerp(-10, 9, t0);
        pose.handNearY = _bbLerp(-18, -56, t0);
        pose.handFarX = _bbLerp(-12, 4, t0);
        pose.handFarY = _bbLerp(-19, -55, t0);
      } else if (p < 0.80) {
        var t1 = (p - 0.13) / 0.67;
        var tuck = Math.sin(t1 * _bbPI);
        pose.hipY = -28.0;
        pose.torsoLean = 0.56 * tuck;
        pose.bodyRot = -0.38 - _bbEaseInOutQuad(t1) * (_bbTAU - 0.56);
        pose.headPitch = 0.34 * tuck;
        // Tight compact tucked somersault knees hugged to chest (contrasts starkly with extended Cork!)
        pose.footNearX = _bbLerp(6, 10.5, tuck);
        pose.footNearY = _bbLerp(-10, -23.5, tuck);
        pose.footFarX = _bbLerp(2, 7.5, tuck);
        pose.footFarY = _bbLerp(-9, -25.0, tuck);
        pose.handNearX = _bbLerp(12, 13.0, tuck);
        pose.handNearY = _bbLerp(-36, -24.5, tuck);
        pose.handFarX = _bbLerp(8, 10.0, tuck);
        pose.handFarY = _bbLerp(-35, -26.5, tuck);
        pose.coattailFlare = 0.85;
      } else {
        var t2 = _bbSmooth((p - 0.80) / 0.20);
        pose.hipY = _bbLerp(-28.0, -24.0, t2);
        pose.torsoLean = _bbLerp(0.16, 0.28, t2);
        pose.bodyRot = _bbLerp(-_bbTAU + 0.18, -_bbTAU, t2);
        pose.headPitch = 0.08 * (1 - t2);
        pose.footNearX = _bbLerp(8, 9.5, t2);
        pose.footNearY = _bbLerp(-10, -1, t2);
        pose.footFarX = _bbLerp(-3, -7.5, t2);
        pose.footFarY = _bbLerp(-8, 0, t2);
        pose.handNearX = _bbLerp(13, 15.5, t2);
        pose.handNearY = _bbLerp(-32, -36, t2);
        pose.handFarX = _bbLerp(-8, -14.0, t2);
        pose.handFarY = _bbLerp(-32, -34, t2);
      }
    } else if (state === 'frontflip') {
      // 2. FRONTFLIP: Tight forward +360 deg cannonball wheel -> landing shoulder-roll ready!
      pose.viewMode = 'profile';
      pose.pivotX = 1;
      pose.pivotY = -28.5;
      if (p < 0.12) {
        var f0 = _bbSmooth(p / 0.12);
        pose.hipY = _bbLerp(-20.5, -28.0, f0);
        pose.torsoLean = _bbLerp(0.42, 0.92, f0);
        pose.bodyRot = _bbLerp(0, 0.48, f0);
        pose.headPitch = 0.62 * f0;
        pose.footNearX = _bbLerp(5, -7, f0);
        pose.footNearY = _bbLerp(0, -7, f0);
        pose.footFarX = _bbLerp(-5, -10, f0);
        pose.footFarY = _bbLerp(0, -5, f0);
        pose.handNearX = _bbLerp(14, 17, f0);
        pose.handNearY = _bbLerp(-46, -22, f0);
        pose.handFarX = _bbLerp(10, 14, f0);
        pose.handFarY = _bbLerp(-44, -24, f0);
      } else if (p < 0.80) {
        var f1 = (p - 0.12) / 0.68;
        var fTuck = Math.sin(f1 * _bbPI);
        pose.hipY = -27.5;
        pose.torsoLean = 0.86;
        pose.bodyRot = 0.48 + _bbEaseInOutQuad(f1) * (_bbTAU - 0.62);
        pose.headPitch = 0.78; // Chin buried tight to knees for unmistakable cannonball wheel!
        pose.footNearX = _bbLerp(5, 10.0, fTuck);
        pose.footNearY = _bbLerp(-12, -24.0, fTuck);
        pose.footFarX = _bbLerp(2, 7.0, fTuck);
        pose.footFarY = _bbLerp(-11, -25.5, fTuck);
        pose.handNearX = _bbLerp(11, 11.5, fTuck);
        pose.handNearY = _bbLerp(-24, -22.5, fTuck);
        pose.handFarX = _bbLerp(8, 8.5, fTuck);
        pose.handFarY = _bbLerp(-26, -24.5, fTuck);
        pose.coattailFlare = 0.85;
      } else {
        var f2 = _bbSmooth((p - 0.80) / 0.20);
        pose.hipY = _bbLerp(-26.5, -21.5, f2);
        pose.torsoLean = _bbLerp(0.76, 0.56, f2);
        pose.bodyRot = _bbLerp(_bbTAU - 0.14, _bbTAU, f2);
        pose.headPitch = _bbLerp(0.55, 0.10, f2);
        // Clean forward shoulder-roll entry posture
        pose.footNearX = _bbLerp(7, 12.5, f2);
        pose.footNearY = _bbLerp(-11, -1.5, f2);
        pose.footFarX = _bbLerp(-2, -9.0, f2);
        pose.footFarY = _bbLerp(-9, -2.5, f2);
        pose.handNearX = _bbLerp(12, 16.5, f2);
        pose.handNearY = _bbLerp(-24, -18.0, f2);
        pose.handFarX = _bbLerp(4, -10.0, f2);
        pose.handFarY = _bbLerp(-26, -26.0, f2);
      }
    } else if (state === 'sideflip') {
      // 3. SIDEFLIP: 100% UNMISTAKABLY FRONT-FACING TOWARD CAMERA!
      // Symmetrical pointed hood + BOTH glowing eyes + flaring left/right cape wings rolling cleanly sideways!
      var sfEnv = Math.sin(_bbClamp(p, 0, 1) * _bbPI);
      pose.viewMode = (p >= 0.05 && p <= 0.95) ? 'front_sideflip' : 'profile';
      pose.pivotX = 0;
      pose.pivotY = -29.0;
      pose.hipX = 0;
      pose.hipY = -27.5;
      pose.yaw = _bbPI * 0.5;
      pose.bodyRot = _bbEaseInOutQuad(p) * _bbTAU;
      pose.torsoLean = 0.04;
      pose.torsoWidthScale = 1.32;
      pose.headLookCamera = 1.0;
      pose.headPitch = 0.08 * sfEnv;
      pose.wingFlare = sfEnv;

      // Symmetrical sideways-pulled knees & arms for anchor coherence
      var spread = 11.5 * sfEnv;
      pose.footNearX = _bbLerp(5, spread, sfEnv);
      pose.footNearY = _bbLerp(-3, -21.0, sfEnv);
      pose.footFarX = _bbLerp(-5, -spread, sfEnv);
      pose.footFarY = _bbLerp(-2, -21.0, sfEnv);
      pose.kneeNearBend = 1;
      pose.kneeFarBend = -1;

      pose.handNearX = _bbLerp(12, spread + 2.5, sfEnv);
      pose.handNearY = _bbLerp(-36, -23.0, sfEnv);
      pose.handFarX = _bbLerp(-10, -spread - 2.5, sfEnv);
      pose.handFarY = _bbLerp(-36, -23.0, sfEnv);
      pose.elbowNearBend = -1;
      pose.elbowFarBend = 1;

      pose.auraType = 'sideflip';
      pose.auraIntensity = 0.85 * sfEnv;
      pose.coattailFlare = 1.45 * sfEnv;
      pose.hoodFlutter = 1.25 * sfEnv;
    } else if (state === 'kong') {
      // 4. KONG VAULT: HEAD-FIRST FLAT HORIZONTAL SUPERMAN DIVE (+88 deg)!
      // Both arms plant forward onto altar -> explosive push whipping arms backward -> HIGH catapult arc!
      pose.viewMode = 'profile';
      pose.pivotX = 0;
      pose.pivotY = -31;
      var hasAnchor = !!player.vaultAnchor;

      if (p < 0.34) {
        // FULL FLAT HORIZONTAL HEAD-FIRST SUPERMAN DIVE!
        var k0 = _bbSmooth(p / 0.34);
        pose.hipX = _bbLerp(-3, -12, k0);
        pose.hipY = _bbLerp(-27, -36, k0);
        pose.torsoLean = _bbLerp(0.88, 1.54, k0); // +88 deg completely flat horizontal!
        pose.bodyRot = _bbLerp(0.06, 0.10, k0);
        pose.headPitch = -1.04 * k0; // Head craned proudly forward!
        // BOTH legs kicked STRAIGHT BACK horizontally behind hips!
        pose.footNearX = _bbLerp(-10, -39, k0);
        pose.footNearY = _bbLerp(-14, -37, k0);
        pose.footFarX = _bbLerp(-13, -41, k0);
        pose.footFarY = _bbLerp(-10, -33, k0);
        // BOTH arms reach straight down-forward planting firmly onto vault altar!
        pose.handNearX = _bbLerp(18, 26, k0);
        pose.handNearY = _bbLerp(-30, -11, k0);
        pose.handFarX = _bbLerp(14, 22, k0);
        pose.handFarY = _bbLerp(-29, -12, k0);
        pose.bracerGlintNear = 0.45 + k0 * 0.55;
        pose.bracerGlintFar = 0.35 + k0 * 0.65;
      } else if (p < 0.66) {
        // EXPLOSIVE DOUBLE-ARM CATAPULT PUSH-OFF: arms whip far back as legs shoot powerfully forward!
        var k1 = _bbSmooth((p - 0.34) / 0.32);
        pose.hipX = _bbLerp(-12, 2, k1);
        pose.hipY = _bbLerp(-36, -38, k1);
        pose.torsoLean = _bbLerp(1.54, 1.06, k1);
        pose.bodyRot = _bbLerp(0.10, -0.04, k1);
        pose.headPitch = _bbLerp(-1.04, -0.62, k1);
        // Knees drive explosively through arms!
        pose.footNearX = _bbLerp(-39, 14, k1);
        pose.footNearY = _bbLerp(-37, -23, k1);
        pose.footFarX = _bbLerp(-41, 8, k1);
        pose.footFarY = _bbLerp(-33, -25, k1);
        // Both arms punch off altar and whip explosively backward!
        pose.handNearX = _bbLerp(26, -18, k1);
        pose.handNearY = _bbLerp(-11, -28, k1);
        pose.handFarX = _bbLerp(22, -21, k1);
        pose.handFarY = _bbLerp(-12, -26, k1);
        pose.bracerGlintNear = Math.max(0, 1 - k1 * 1.4);
        pose.bracerGlintFar = Math.max(0, 1 - k1 * 1.4);
      } else {
        // HIGH SUPERMAN CATAPULT FLIGHT -> athletic landing
        var k2 = _bbSmooth((p - 0.66) / 0.34);
        pose.hipX = _bbLerp(2, 2, k2);
        pose.hipY = _bbLerp(-38, -25, k2);
        pose.torsoLean = _bbLerp(1.06, 0.38, k2);
        pose.bodyRot = _bbLerp(-0.04, 0, k2);
        pose.headPitch = _bbLerp(-0.62, -0.10, k2);
        pose.footNearX = _bbLerp(14, 16.0, k2);
        pose.footNearY = _bbLerp(-23, -2, k2);
        pose.footFarX = _bbLerp(8, -6.0, k2);
        pose.footFarY = _bbLerp(-25, -2, k2);
        pose.handNearX = _bbLerp(-18, -14.0, k2);
        pose.handNearY = _bbLerp(-28, -34, k2);
        pose.handFarX = _bbLerp(-21, -11.0, k2);
        pose.handFarY = _bbLerp(-26, -32, k2);
      }

      // World-space vaultAnchor hand-plant IK lock during plant window [0.05..0.46]
      if (hasAnchor && p >= 0.05 && p <= 0.46) {
        var plantW = p < 0.16 ? _bbSmooth((p - 0.05) / 0.11) : p > 0.36 ? 1 - _bbSmooth((p - 0.36) / 0.10) : 1;
        var aLoc = _bbWorldToLocal(
          player.vaultAnchor.x,
          player.vaultAnchor.y,
          player.x || 0,
          player.y || 0,
          facing,
          sqX,
          sqY,
          pose.pivotX,
          pose.pivotY,
          pose.bodyRot
        );
        var aX = _bbClamp(aLoc.x, -12, 28);
        var aY = _bbClamp(aLoc.y, -26, 4);
        pose.handNearX = _bbLerp(pose.handNearX, aX + 3.0, plantW * 0.88);
        pose.handNearY = _bbLerp(pose.handNearY, aY, plantW * 0.88);
        pose.handFarX = _bbLerp(pose.handFarX, aX - 3.0, plantW * 0.88);
        pose.handFarY = _bbLerp(pose.handFarY, aY - 1, plantW * 0.88);
      }
      pose.auraType = 'kong';
      pose.auraIntensity = (player.perfectVault ? 1.0 : 0.72) * Math.sin(p * _bbPI);
      pose.coattailFlare = 1.2;
    } else if (state === 'reverse') {
      // 5. REVERSE VAULT: HAND-PLANTED 360 VERTICAL-AXIS PIROUETTE TWISTING 180 BACK-TO-CAMERA!
      // Shows full flowing white-and-crimson back cape & hood back while legs sweep wide in a helicopter flair!
      pose.pivotX = 0;
      pose.pivotY = -31;
      var revEnv = Math.sin(_bbClamp(p, 0, 1) * _bbPI);
      var revSpin = _bbSmooth((p - 0.06) / 0.86) * _bbTAU;
      var isBackPhase = p >= 0.14 && p <= 0.84;
      pose.viewMode = isBackPhase ? 'back_reverse' : 'profile';
      pose.backView = isBackPhase;
      pose.yaw = revSpin;
      pose.torsoWidthScale = isBackPhase ? 1.28 : 0.92;
      pose.headLookCamera = 0;

      // Upright/slightly-inverted vertical pirouette pop off planted hands!
      pose.hipX = _bbLerp(-3, 3, _bbSmooth(p));
      pose.hipY = -27 - revEnv * 11;
      pose.torsoLean = isBackPhase ? -0.18 * revEnv : _bbLerp(0.32, 0.18, p);
      pose.bodyRot = -revEnv * 0.42;
      pose.headPitch = -0.15 * revEnv;

      // DRAMATIC HELICOPTER / FLAIR LEG SWEEP wide left & right overhead!
      var heliAng = (p - 0.12) * _bbTAU * 1.15;
      var heliSpan = 22.0 * revEnv;
      pose.footNearX = Math.cos(heliAng) * heliSpan + 6 * revEnv;
      pose.footNearY = _bbLerp(-4, -46, revEnv) + Math.sin(heliAng) * 10 * revEnv;
      pose.footFarX = -Math.cos(heliAng) * heliSpan - 6 * revEnv;
      pose.footFarY = _bbLerp(-2, -38, revEnv) - Math.sin(heliAng) * 10 * revEnv;
      pose.kneeNearBend = 1;
      pose.kneeFarBend = -1;

      // Hands plant firmly down onto obstacle during first half, then flair out cleanly!
      var revPlant = p < 0.48 ? Math.sin(_bbClamp(p / 0.48, 0, 1) * _bbPI) : 0;
      pose.handNearX = _bbLerp(16, 4, revPlant);
      pose.handNearY = _bbLerp(-36, -6, revPlant);
      pose.handFarX = _bbLerp(-16, -4, revPlant);
      pose.handFarY = _bbLerp(-36, -7, revPlant);
      pose.bracerGlintNear = revPlant;
      pose.bracerGlintFar = revPlant * 0.85;

      if (player.vaultAnchor && p >= 0.04 && p <= 0.46) {
        var rAnchor = _bbWorldToLocal(
          player.vaultAnchor.x,
          player.vaultAnchor.y,
          player.x || 0,
          player.y || 0,
          facing,
          sqX,
          sqY,
          pose.pivotX,
          pose.pivotY,
          pose.bodyRot
        );
        var rX = _bbClamp(rAnchor.x, -16, 20);
        var rY = _bbClamp(rAnchor.y, -24, 6);
        pose.handNearX = _bbLerp(pose.handNearX, rX + 2.5, revPlant * 0.85);
        pose.handNearY = _bbLerp(pose.handNearY, rY, revPlant * 0.85);
        pose.handFarX = _bbLerp(pose.handFarX, rX - 2.5, revPlant * 0.85);
        pose.handFarY = _bbLerp(pose.handFarY, rY - 1, revPlant * 0.85);
      }
      pose.auraType = 'reverse';
      pose.auraIntensity = (player.perfectVault ? 1.0 : 0.78) * revEnv;
      pose.coattailFlare = 1.4;
      pose.hoodFlutter = 1.2;
    } else if (state === 'gainer') {
      // 6. GAINER: ZERO-HAND-PLANT WIDE FORWARD-FLYING LAID-OUT MOON-KICK!
      // Lead leg kicks straight SKYWARD, open chest-up arched backbend layout soaring far forward across chasms!
      pose.viewMode = 'profile';
      pose.pivotX = 0;
      pose.pivotY = -31;
      if (p < 0.28) {
        // Explosive Skyward Moon-Kick! Lead leg rockets straight UP toward the sky!
        var g0 = _bbSmooth(p / 0.28);
        pose.hipY = _bbLerp(-23, -31, g0);
        pose.torsoLean = _bbLerp(0.10, -0.74, g0); // Dramatic open chest-up backbend arch!
        pose.bodyRot = _bbLerp(0, -0.62, g0);
        pose.headPitch = -0.66 * g0;
        // Lead leg kicks STRAIGHT SKYWARD overhead!
        pose.footNearX = _bbLerp(10, 16.5, g0);
        pose.footNearY = _bbLerp(-4, -56.0, g0);
        // Trail leg extends straight back-down in massive wide scissor!
        pose.footFarX = _bbLerp(-8, -16.0, g0);
        pose.footFarY = _bbLerp(0, 2.0, g0);
        // BOTH arms throw wide like soaring eagle wings!
        pose.handNearX = _bbLerp(12, 22.0, g0);
        pose.handNearY = _bbLerp(-32, -58.0, g0);
        pose.handFarX = _bbLerp(-10, -22.5, g0);
        pose.handFarY = _bbLerp(-30, -44.0, g0);
        pose.wingFlare = g0;
      } else if (p < 0.84) {
        // WIDE LAID-OUT ARCHED BACKBEND LAYOUT (-360 deg backward while soaring far forward!)
        var g1 = (p - 0.28) / 0.56;
        var arch = Math.sin(g1 * _bbPI);
        pose.hipY = -31.0;
        pose.torsoLean = -0.62 * (0.45 + 0.55 * arch); // Wide open backbend arch — NEVER tucked!
        pose.bodyRot = -0.62 - _bbEaseInOutQuad(g1) * (_bbTAU - 0.78);
        pose.headPitch = -0.60 * arch;
        // Huge wide scissored moon-kick legs soaring open!
        pose.footNearX = _bbLerp(16.5, 14.0, g1);
        pose.footNearY = _bbLerp(-56.0, -18.0, g1) - arch * 10;
        pose.footFarX = _bbLerp(-16.0, -16.5, g1);
        pose.footFarY = _bbLerp(2.0, -14.0, g1);
        // Arms wide like soaring eagle wings!
        pose.handNearX = 22.5;
        pose.handNearY = -54.0 + g1 * 8;
        pose.handFarX = -22.5;
        pose.handFarY = -44.0 - arch * 8;
        pose.wingFlare = 0.75 + 0.25 * arch;
        pose.coattailFlare = 1.6;
      } else {
        var g2 = _bbSmooth((p - 0.84) / 0.16);
        pose.hipY = _bbLerp(-30, -24.5, g2);
        pose.torsoLean = _bbLerp(-0.18, 0.24, g2);
        pose.bodyRot = _bbLerp(-_bbTAU + 0.16, -_bbTAU, g2);
        pose.headPitch = -0.12;
        pose.footNearX = _bbLerp(14, 11.0, g2);
        pose.footNearY = _bbLerp(-12, -1, g2);
        pose.footFarX = _bbLerp(-12, -8.5, g2);
        pose.footFarY = _bbLerp(-10, 0, g2);
        pose.handNearX = _bbLerp(19, 14, g2);
        pose.handNearY = _bbLerp(-46, -34, g2);
        pose.handFarX = _bbLerp(-19, -12, g2);
        pose.handFarY = _bbLerp(-40, -32, g2);
        pose.wingFlare = 1 - g2;
      }
      pose.auraType = 'gainer';
      pose.auraIntensity = 0.90 * Math.sin(p * _bbPI);
      pose.hoodFlutter = 1.25;
    } else if (state === 'cork') {
      // 7. CORK: DIAGONAL FORWARD-UPWARD LONG FULLY-EXTENDED TWISTING LAYOUT!
      // NOT a tuck — arms crossed tightly over chest, rapid 2.5D front-to-back scaleX body-twist shimmer
      // alternating bright ivory front tunic & swirling crimson back cape + golden glint on every 180° twist!
      pose.pivotX = 0;
      pose.pivotY = -31;
      if (p < 0.12) {
        // Diagonal forward-upward whip launch into straight extended body!
        var c0 = _bbSmooth(p / 0.12);
        pose.viewMode = 'profile';
        pose.hipY = _bbLerp(-20, -30, c0);
        pose.torsoLean = _bbLerp(0.32, -0.18, c0);
        pose.bodyRot = -0.35 * c0;
        pose.yaw = 0.45 * c0;
        pose.footNearX = _bbLerp(8, 12, c0);
        pose.footNearY = _bbLerp(-2, -10, c0);
        pose.footFarX = _bbLerp(-7, -6, c0);
        pose.footFarY = _bbLerp(0, 1, c0);
        pose.handNearX = _bbLerp(-8, 4, c0);
        pose.handNearY = _bbLerp(-24, -40, c0);
        pose.handFarX = _bbLerp(8, -4, c0);
        pose.handFarY = _bbLerp(-28, -38, c0);
        pose.auraType = 'cork';
        pose.auraIntensity = 0.55 + c0 * 0.4;
      } else if (p < 0.88) {
        // LONG FULLY-EXTENDED CORKSCREW LAYOUT with rapid 2 full longitudinal 360° twists!
        var c1 = (p - 0.12) / 0.76;
        var wrap = Math.sin(c1 * _bbPI);
        var twist = _bbSmoother(c1) * _bbTAU * 2.0; // Two rapid crisp 360 twists (4 shimmering 180 flips!)
        var cosT = Math.cos(twist);
        var sinT = Math.sin(twist);

        pose.viewMode = 'cork_twist';
        pose.hipY = -31.0;
        pose.torsoLean = -0.04; // Straight locked aerodynamic torpedo body!
        // Off-axis diagonal backward layout flip
        pose.bodyRot = -0.35 - _bbEaseInOutQuad(c1) * (_bbTAU - 0.55);
        pose.yaw = twist;
        pose.backView = cosT < 0;
        // Dramatic 2.5D front-to-back scaleX body-twist shimmer!
        pose.twistScaleX = (cosT >= 0 ? 1 : -1) * (0.26 + 0.74 * Math.abs(cosT));
        // Blazing golden-cyan glint flash on every 180° edge-on half-twist!
        pose.twistGlint = _bbClamp(1 - Math.abs(cosT) / 0.30, 0, 1);
        pose.torsoWidthScale = 1.05;
        pose.headLookCamera = cosT >= 0 ? 1 : 0;
        pose.headPitch = -0.06;

        // Long extended ankles crossed slightly for anchor math
        pose.footNearX = sinT * 3.5 + 1.5;
        pose.footNearY = 3.0;
        pose.footFarX = -sinT * 3.5 - 1.5;
        pose.footFarY = 1.5;
        pose.handNearX = -2.5;
        pose.handNearY = -36.5;
        pose.handFarX = 2.5;
        pose.handFarY = -39.0;

        pose.auraType = 'cork';
        pose.auraIntensity = 0.78 + 0.22 * wrap;
        pose.coattailFlare = 1.35;
        pose.hoodFlutter = 1.2;
      } else {
        // Crisp untwist into dominant wide-stance landing!
        var c2 = _bbSmooth((p - 0.88) / 0.12);
        pose.viewMode = 'profile';
        pose.hipY = _bbLerp(-29, -24, c2);
        pose.torsoLean = _bbLerp(-0.04, 0.26, c2);
        pose.bodyRot = _bbLerp(-_bbTAU + 0.20, -_bbTAU, c2);
        pose.yaw = 0;
        pose.footNearX = _bbLerp(4, 11.5, c2);
        pose.footNearY = _bbLerp(-4, 0, c2);
        pose.footFarX = _bbLerp(-4, -10.5, c2);
        pose.footFarY = _bbLerp(-3, 0, c2);
        pose.handNearX = _bbLerp(8, 17, c2);
        pose.handNearY = _bbLerp(-36, -34, c2);
        pose.handFarX = _bbLerp(-8, -16, c2);
        pose.handFarY = _bbLerp(-36, -32, c2);
        pose.auraType = 'cork';
        pose.auraIntensity = (1 - c2) * 0.65;
      }
    } else if (state === 'thief') {
      // 8. THIEF VAULT: FEET-FIRST RECLINED -40° HURDLE SLIDE (literally the exact opposite of Kong!)
      // Torso leans sharply BACKWARD (-40°), BOTH legs extended STRAIGHT FORWARD ahead of hips,
      // ONE trailing arm reaching behind hip to tap the obstacle & switching hands cleanly!
      pose.viewMode = 'profile';
      pose.pivotX = 0;
      pose.pivotY = -27;
      var glide = Math.sin(_bbClamp(p, 0, 1) * _bbPI);

      // Sharp -41 deg reclined seated hurdle posture!
      pose.hipX = _bbLerp(-2, 4, _bbSmooth(p));
      pose.hipY = -23.5 - glide * 5.0; // Stays razor-low skimming flat over the stone!
      pose.torsoLean = _bbLerp(0.16, -0.72, glide); // -41 deg reclined backward!
      pose.bodyRot = -0.10 * glide;
      pose.headPitch = 0.48 * glide; // Chin tucked forward eyes locked down the track!

      // BOTH LEGS EXTENDED STRAIGHT FORWARD AHEAD OF BODY!
      var leadExt = Math.sin(_bbClamp(p / 0.88, 0, 1) * _bbPI);
      pose.footNearX = _bbLerp(10, 30.0, leadExt);
      pose.footNearY = _bbLerp(-2, -18.5, leadExt);
      pose.footFarX = _bbLerp(2, 25.0, glide);
      pose.footFarY = _bbLerp(-1, -14.0, glide);

      // ONE TRAILING ARM TAPPING BEHIND HIP & CLEANLY SWITCHING HANDS!
      // Phase A (0.04..0.46): Far hand taps behind hip while near arm lifts high ahead for balance
      // Phase B (0.38..0.84): Near hand drops behind hip to push off while far arm sweeps forward!
      var hand1 = p < 0.48 ? Math.sin(_bbClamp((p - 0.04) / 0.44, 0, 1) * _bbPI) : 0;
      var hand2 = p > 0.36 && p < 0.86 ? Math.sin(_bbClamp((p - 0.36) / 0.50, 0, 1) * _bbPI) : 0;

      pose.handFarX = _bbLerp(-10, -17.5, hand1) + (p > 0.46 ? Math.min(1, (p - 0.46) / 0.35) * 32 : 0);
      pose.handFarY = _bbLerp(-32, -4.5, hand1) - (p > 0.46 ? Math.min(1, (p - 0.46) / 0.35) * 10 : 0);
      pose.handNearX = _bbLerp(17, -16.5, hand2);
      pose.handNearY = _bbLerp(-44, -4.5, hand2);

      pose.bracerGlintFar = hand1 * 1.0;
      pose.bracerGlintNear = hand2 * 1.0;

      // Lock active trailing hand onto world vaultAnchor behind hip!
      if (player.vaultAnchor && p >= 0.05 && p <= 0.76) {
        var tAnchor = _bbWorldToLocal(
          player.vaultAnchor.x,
          player.vaultAnchor.y,
          player.x || 0,
          player.y || 0,
          facing,
          sqX,
          sqY,
          pose.pivotX,
          pose.pivotY,
          pose.bodyRot
        );
        var tx = _bbClamp(tAnchor.x, -24, 4);
        var ty = _bbClamp(tAnchor.y, -22, 6);
        if (hand1 > 0.05) {
          pose.handFarX = _bbLerp(pose.handFarX, tx, hand1 * 0.85);
          pose.handFarY = _bbLerp(pose.handFarY, ty, hand1 * 0.85);
        }
        if (hand2 > 0.05) {
          pose.handNearX = _bbLerp(pose.handNearX, tx, hand2 * 0.85);
          pose.handNearY = _bbLerp(pose.handNearY, ty, hand2 * 0.85);
        }
      }
      pose.auraType = player.perfectVault ? 'vault' : null;
      pose.auraIntensity = player.perfectVault ? 0.85 * glide : 0;
      pose.coattailFlare = 1.0;
    }

    // Compute shoulder, head & tail root from hip + torsoLean
    pose.shX = pose.hipX + Math.sin(pose.torsoLean) * _bbTORSO_LEN;
    pose.shY = pose.hipY - Math.cos(pose.torsoLean) * _bbTORSO_LEN;
    pose.headX = pose.shX + Math.sin(pose.torsoLean * 0.65) * 7.8;
    pose.headY = pose.shY - Math.cos(pose.torsoLean * 0.65) * 7.8;
    pose.tailAnchorX = pose.hipX - Math.cos(pose.torsoLean) * 4.5;
    pose.tailAnchorY = pose.hipY - Math.sin(pose.torsoLean) * 2.5 - 1.5;

    return pose;
  }

  // ---------------------------------------------------------------------------
  // Museum-Grade Anatomical & Costume Drawing Helpers (_bb prefix)
  // ---------------------------------------------------------------------------

  /**
   * Draws a tapered muscular limb segment with golden-hour top-left highlight
   * and cool bottom-right shadow.
   */
  function _bbDrawTaperedSegment(ctx, x1, y1, x2, y2, r1, r2, fillMain, fillHighlight, fillShadow) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.hypot(dx, dy);
    if (len < 0.05) return;
    var nx = -dy / len;
    var ny = dx / len;

    // Main muscular tapered silhouette
    ctx.beginPath();
    ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
    ctx.quadraticCurveTo(
      (x1 + x2) * 0.5 + nx * (r1 + r2) * 0.58,
      (y1 + y2) * 0.5 + ny * (r1 + r2) * 0.58,
      x2 + nx * r2,
      y2 + ny * r2
    );
    ctx.lineTo(x2 - nx * r2, y2 - ny * r2);
    ctx.quadraticCurveTo(
      (x1 + x2) * 0.5 - nx * (r1 + r2) * 0.52,
      (y1 + y2) * 0.5 - ny * (r1 + r2) * 0.52,
      x1 - nx * r1,
      y1 - ny * r1
    );
    ctx.closePath();
    ctx.fillStyle = fillMain;
    ctx.fill();

    // Subtle directional golden-hour highlight on top/front edge
    if (fillHighlight) {
      ctx.beginPath();
      ctx.moveTo(x1 + nx * (r1 * 0.72), y1 + ny * (r1 * 0.72));
      ctx.quadraticCurveTo(
        (x1 + x2) * 0.5 + nx * ((r1 + r2) * 0.44),
        (y1 + y2) * 0.5 + ny * ((r1 + r2) * 0.44),
        x2 + nx * (r2 * 0.65),
        y2 + ny * (r2 * 0.65)
      );
      ctx.strokeStyle = fillHighlight;
      ctx.lineWidth = Math.max(0.8, r2 * 0.36);
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Subtle cool shadow on underside edge
    if (fillShadow) {
      ctx.beginPath();
      ctx.moveTo(x1 - nx * (r1 * 0.72), y1 - ny * (r1 * 0.72));
      ctx.lineTo(x2 - nx * (r2 * 0.68), y2 - ny * (r2 * 0.68));
      ctx.strokeStyle = fillShadow;
      ctx.lineWidth = Math.max(0.7, r2 * 0.32);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  /**
   * Draws a 2-bone deeply crouched Baboon Assassin hind leg:
   * muscular furry thigh & calf with shaggy fur tufts, compact leather shin wrap,
   * and wide grasping primate foot with prominent opposable big toe (hallux)!
   */
  function _bbDrawLeg(ctx, hx, hy, ik, pal, isFar) {
    var kx = ik.jx;
    var ky = ik.jy;
    var fx = ik.ex;
    var fy = ik.ey;

    var thighCol = isFar ? pal.furFar : pal.furMid;
    var thighHi = isFar ? null : pal.furLight;
    var thighSh = isFar ? null : pal.furDark;

    // Thick muscular baboon thigh (shorter, crouched primate haunch!)
    _bbDrawTaperedSegment(ctx, hx, hy, kx, ky, 5.2, 3.8, thighCol, thighHi, thighSh);

    // Shaggy thigh/haunch fur tuft sticking behind upper leg
    if (!isFar) {
      var tx = _bbLerp(hx, kx, 0.42);
      var ty = _bbLerp(hy, ky, 0.42);
      ctx.fillStyle = pal.maneMid;
      ctx.beginPath();
      ctx.moveTo(tx - 2.0, ty - 2.2);
      ctx.lineTo(tx - 6.6, ty + 1.4);
      ctx.lineTo(tx - 1.4, ty + 3.2);
      ctx.closePath();
      ctx.fill();
    }

    // Knee leather guard cap
    ctx.beginPath();
    _bbArc(ctx, kx, ky, 3.1, 0, _bbTAU);
    ctx.fillStyle = isFar ? pal.leatherDark : pal.leatherMid;
    ctx.fill();

    // Muscular furry baboon calf
    _bbDrawTaperedSegment(ctx, kx, ky, fx, fy, 3.5, 2.2, thighCol, thighHi, thighSh);

    // Distinct furry calf tuft peeking behind knee/upper shin
    if (!isFar) {
      var cx = _bbLerp(kx, fx, 0.30);
      var cy = _bbLerp(ky, fy, 0.30);
      ctx.fillStyle = pal.maneLight;
      ctx.beginPath();
      ctx.moveTo(cx - 1.2, cy - 1.8);
      ctx.lineTo(cx - 5.4, cy + 1.0);
      ctx.lineTo(cx - 0.8, cy + 2.6);
      ctx.closePath();
      ctx.fill();
    }

    // Compact wrapped leather shin greave on mid-lower calf (leaves furry knee & ankle visible!)
    var wx1 = _bbLerp(kx, fx, 0.34);
    var wy1 = _bbLerp(ky, fy, 0.34);
    var wx2 = _bbLerp(kx, fx, 0.84);
    var wy2 = _bbLerp(ky, fy, 0.84);
    _bbDrawTaperedSegment(
      ctx,
      wx1,
      wy1,
      wx2,
      wy2,
      2.9,
      2.2,
      isFar ? pal.leatherDark : pal.leatherMid,
      isFar ? null : pal.leatherLight,
      pal.leatherDark
    );

    // Gold greave clasp band
    if (!isFar) {
      var bx = _bbLerp(kx, fx, 0.42);
      var by = _bbLerp(ky, fy, 0.42);
      var dx = fx - kx;
      var dy = fy - ky;
      var d = Math.hypot(dx, dy) || 1;
      var nx = -dy / d;
      var ny = dx / d;
      ctx.beginPath();
      ctx.moveTo(bx - nx * 2.8, by - ny * 2.8);
      ctx.lineTo(bx + nx * 2.8, by + ny * 2.8);
      ctx.strokeStyle = pal.goldMid;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // WIDE GRASPING PRIMATE FOOT (elongated monkey foot + distinct toes + prominent opposable hallux!)
    var footAng = Math.atan2(fy - ky, fx - kx) - _bbPI * 0.42;
    if (fy > -4) {
      footAng = _bbLerp(footAng, 0.04, 0.72);
    }
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(footAng);
    ctx.fillStyle = isFar ? pal.handFar : pal.handSkin;
    // Main arched primate foot sole
    ctx.beginPath();
    ctx.moveTo(-3.2, -1.8);
    ctx.lineTo(6.4, -0.7);
    ctx.quadraticCurveTo(8.8, 0.4, 7.2, 2.0);
    ctx.lineTo(-2.6, 2.0);
    ctx.quadraticCurveTo(-4.4, 0.6, -3.2, -1.8);
    ctx.closePath();
    ctx.fill();
    // Distinct splayed primate toes + bold opposable BIG TOE (hallux)!
    ctx.strokeStyle = isFar ? pal.handFar : pal.handSkin;
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5.8, -0.4);
    ctx.quadraticCurveTo(8.4, -0.8, 9.2, 0.6);
    ctx.moveTo(5.6, 0.8);
    ctx.quadraticCurveTo(8.0, 1.2, 8.6, 2.2);
    ctx.stroke();
    // Opposable primate hallux (big toe) splayed clearly forward-down!
    ctx.beginPath();
    ctx.moveTo(2.4, 0.6);
    ctx.quadraticCurveTo(5.2, 3.8, 7.2, 2.6);
    ctx.lineWidth = 1.65;
    ctx.strokeStyle = isFar ? pal.handFar : pal.furDark;
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws a LONGER, thicker furry Baboon Assassin arm:
   * compact ivory shoulder band, shaggy olive-brown upper arm & elbow/wrist fur tufts,
   * dark leather gold-plated Assassin bracer (with vault glint!), and wide 5-fingered
   * grasping dark monkey hand capable of quadrupedal knuckle-bounding!
   */
  function _bbDrawArm(ctx, sx, sy, ik, pal, isFar, glintIntensity) {
    var ex = ik.jx;
    var ey = ik.jy;
    var hx = ik.ex;
    var hy = ik.ey;

    var furCol = isFar ? pal.furFar : pal.furMid;
    var furHi = isFar ? null : pal.furLight;
    var furSh = isFar ? null : pal.furDark;

    // Compact ivory assassin shoulder band (leaves furry upper arm prominent!)
    var slX = _bbLerp(sx, ex, 0.28);
    var slY = _bbLerp(sy, ey, 0.28);
    _bbDrawTaperedSegment(
      ctx,
      sx,
      sy,
      slX,
      slY,
      4.6,
      3.8,
      isFar ? pal.ivoryShadow : pal.ivoryMid,
      isFar ? null : pal.ivoryBright,
      pal.ivoryShadow
    );

    // Thick muscular furry baboon upper arm
    _bbDrawTaperedSegment(ctx, slX, slY, ex, ey, 4.1, 3.4, furCol, furHi, furSh);

    // Longer, thick muscular furry baboon forearm!
    _bbDrawTaperedSegment(ctx, ex, ey, hx, hy, 3.5, 2.4, furCol, furHi, furSh);

    // Distinct olive-brown shaggy ELBOW FUR TUFTS sticking out behind elbow!
    var dx = hx - ex;
    var dy = hy - ey;
    var d = Math.hypot(dx, dy) || 1;
    var ux = dx / d;
    var uy = dy / d;
    var nx = -uy;
    var ny = ux;

    if (!isFar) {
      ctx.fillStyle = pal.maneMid;
      ctx.beginPath();
      ctx.moveTo(ex - ux * 1.0 - nx * 2.2, ey - uy * 1.0 - ny * 2.2);
      ctx.lineTo(ex - ux * 3.8 - nx * 6.4, ey - uy * 3.8 - ny * 6.4);
      ctx.lineTo(ex + ux * 2.6 - nx * 4.6, ey + uy * 2.6 - ny * 4.6);
      ctx.lineTo(ex + ux * 1.5 - nx * 7.2, ey + uy * 1.5 - ny * 7.2);
      ctx.lineTo(ex + ux * 5.8 - nx * 2.6, ey + uy * 5.8 - ny * 2.6);
      ctx.closePath();
      ctx.fill();

      // Sunlit fur tip highlight on elbow tuft
      ctx.strokeStyle = pal.maneSilver;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(ex - ux * 3.0 - nx * 5.6, ey - uy * 3.0 - ny * 5.6);
      ctx.lineTo(ex + ux * 1.2 - nx * 6.4, ey + uy * 1.2 - ny * 6.4);
      ctx.stroke();
    }

    // Compact Iconic Assassin Dark Leather Forearm Bracer (leaves furry upper forearm & wrist fur visible!)
    var br1X = _bbLerp(ex, hx, 0.34);
    var br1Y = _bbLerp(ey, hy, 0.34);
    var br2X = _bbLerp(ex, hx, 0.88);
    var br2Y = _bbLerp(ey, hy, 0.88);
    _bbDrawTaperedSegment(
      ctx,
      br1X,
      br1Y,
      br2X,
      br2Y,
      3.1,
      2.5,
      isFar ? pal.leatherDark : pal.leatherMid,
      isFar ? null : pal.leatherLight,
      pal.leatherDark
    );

    // Subtle furry wrist ruff peeking out right between bracer & monkey hand
    if (!isFar) {
      var wrX = _bbLerp(ex, hx, 0.92);
      var wrY = _bbLerp(ey, hy, 0.92);
      ctx.strokeStyle = pal.maneLight;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(wrX - nx * 2.8, wrY - ny * 2.8);
      ctx.lineTo(wrX + nx * 2.8, wrY + ny * 2.8);
      ctx.stroke();
    }

    // Gleaming Gold-Brass Bracer Plate & Hidden-Blade Ridge
    if (!isFar) {
      ctx.beginPath();
      ctx.moveTo(br1X + nx * 1.7, br1Y + ny * 1.7);
      ctx.lineTo(br2X + nx * 1.5, br2Y + ny * 1.5);
      ctx.strokeStyle = pal.goldMid;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(br2X - nx * 2.6, br2Y - ny * 2.6);
      ctx.lineTo(br2X + nx * 2.6, br2Y + ny * 2.6);
      ctx.strokeStyle = pal.goldBright;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(br2X - nx * 2.2, br2Y - ny * 2.2);
      ctx.lineTo(br2X + nx * 2.2, br2Y + ny * 2.2);
      ctx.strokeStyle = pal.goldDark;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // WIDE 5-FINGERED GRASPING DARK MONKEY HAND (broad primate palm + 4 curled fingers + opposable thumb!)
    var handAng = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(handAng);
    ctx.fillStyle = isFar ? pal.handFar : pal.handSkin;
    // Broad grasping primate palm
    ctx.beginPath();
    ctx.ellipse(2.0, 0, 3.1, 2.5, 0, 0, _bbTAU);
    ctx.fill();
    // 4 long agile dark primate fingers + opposable thumb!
    ctx.strokeStyle = isFar ? pal.handFar : pal.handSkin;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(3.2, -1.8);
    ctx.quadraticCurveTo(6.6, -2.2, 7.6, -0.4);
    ctx.moveTo(3.6, -0.6);
    ctx.quadraticCurveTo(7.2, -0.7, 7.6, 1.0);
    ctx.moveTo(3.4, 0.6);
    ctx.quadraticCurveTo(6.6, 0.9, 6.8, 2.3);
    ctx.moveTo(2.6, 1.5);
    ctx.quadraticCurveTo(5.4, 2.2, 5.8, 3.0);
    // Opposable primate thumb splayed wide
    ctx.moveTo(1.2, 1.8);
    ctx.quadraticCurveTo(2.8, 4.4, 4.4, 3.6);
    ctx.stroke();
    ctx.restore();

    // Metallic Bracer Glint Starburst on hand-plant vaults (Kong / Reverse / Thief / Mantle)!
    if (glintIntensity > 0.08) {
      var gx = _bbLerp(br1X, br2X, 0.62) + nx * 1.5;
      var gy = _bbLerp(br1Y, br2Y, 0.62) + ny * 1.5;
      var gR = 5.5 + glintIntensity * 6.5;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.globalAlpha = _bbClamp(glintIntensity * 0.92, 0, 1);
      ctx.fillStyle = '#fff9df';
      ctx.beginPath();
      ctx.moveTo(0, -gR);
      ctx.quadraticCurveTo(0.8, -0.8, gR * 0.72, 0);
      ctx.quadraticCurveTo(0.8, 0.8, 0, gR);
      ctx.quadraticCurveTo(-0.8, 0.8, -gR * 0.72, 0);
      ctx.quadraticCurveTo(-0.8, -0.8, 0, -gR);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Draws the TRUE BABOON forward-hunched furry primate torso, subtle warm russet rump cue,
   * cropped agile Ivory Assassin front tabard/vest, diagonal leather bandolier, metallic brass
   * Assassin buckle, crimson waist sash wrap, and MASSIVE 3-tier shaggy Hamadryas-Olive shoulder mane!
   */
  function _bbDrawTorsoAndTunic(ctx, pose, pal, time, drawBackCoattailOnly) {
    var hx = pose.hipX;
    var hy = pose.hipY;
    var sx = pose.shX;
    var sy = pose.shY;
    var lean = pose.torsoLean;
    var wScale = pose.torsoWidthScale || 1;
    var flare = pose.coattailFlare || 0.2;

    var dx = sx - hx;
    var dy = sy - hy;
    var len = Math.hypot(dx, dy) || 1;
    var ux = dx / len;
    var uy = dy / len;
    var nx = -uy; // points backward (-X when upright)
    var ny = ux;

    var chestW = 7.4 * wScale;
    var waistW = 4.4 * wScale;

    if (drawBackCoattailOnly) {
      // Shortened, agile back split coattail (keeps baboon rump & broken-arch tail clearly visible!)
      var tailWave = Math.sin(time * 9.5) * (1.2 + flare * 2.2);
      var coatLen = 9.5 + flare * 2.5;
      var cbx = hx - ux * coatLen + nx * (3.8 + flare * 5.0) + tailWave * 0.32;
      var cby = hy - uy * coatLen + ny * (3.8 + flare * 5.0) + tailWave * 0.42;
      ctx.beginPath();
      ctx.moveTo(hx + nx * (waistW * 0.80), hy + ny * (waistW * 0.80));
      ctx.quadraticCurveTo(
        hx - ux * (coatLen * 0.52) + nx * (waistW + flare * 4.2),
        hy - uy * (coatLen * 0.52) + ny * (waistW + flare * 4.2),
        cbx,
        cby
      );
      ctx.lineTo(cbx - nx * 4.8, cby - ny * 4.8);
      ctx.quadraticCurveTo(
        hx - ux * (coatLen * 0.45) - nx * 1.0,
        hy - uy * (coatLen * 0.45) - ny * 1.0,
        hx - nx * 1.2,
        hy - ny * 1.2
      );
      ctx.closePath();
      ctx.fillStyle = pal.ivoryShadow;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cbx, cby);
      ctx.lineTo(cbx - nx * 4.8, cby - ny * 4.8);
      ctx.strokeStyle = pal.crimsonMid;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      return;
    }

    // 1. EXPOSED MUSCULAR FORWARD-HUNCHED FURRY PRIMATE BACK & NARROW TAPERED WAIST!
    ctx.beginPath();
    ctx.moveTo(sx - nx * (chestW * 0.92), sy - ny * (chestW * 0.92)); // Broad primate chest
    ctx.quadraticCurveTo(
      _bbLerp(sx, hx, 0.50) - nx * (chestW * 0.86),
      _bbLerp(sy, hy, 0.50) - ny * (chestW * 0.86),
      hx - nx * waistW,
      hy - ny * waistW
    );
    ctx.lineTo(hx + nx * (waistW * 1.18), hy + ny * (waistW * 1.18)); // Furry primate rump
    // Pronounced arched/hunched baboon dorsal back hump!
    ctx.quadraticCurveTo(
      _bbLerp(sx, hx, 0.38) + nx * (chestW * 1.26),
      _bbLerp(sy, hy, 0.38) + ny * (chestW * 1.26),
      sx + nx * (chestW * 1.18),
      sy + ny * (chestW * 1.18)
    );
    ctx.closePath();

    var furGrad = ctx.createLinearGradient(
      sx + nx * chestW,
      sy + ny * chestW,
      hx - nx * waistW,
      hy - ny * waistW
    );
    furGrad.addColorStop(0, pal.maneMid);
    furGrad.addColorStop(0.55, pal.furMid);
    furGrad.addColorStop(1, pal.furDark);
    ctx.fillStyle = furGrad;
    ctx.fill();

    // Subtle authentic stylized warm russet-umber baboon rump / callosity cue right under tail base!
    var rumpX = hx + nx * (waistW * 1.05) - ux * 1.6;
    var rumpY = hy + ny * (waistW * 1.05) - uy * 1.6;
    ctx.fillStyle = pal.rumpRusset;
    ctx.beginPath();
    ctx.ellipse(rumpX, rumpY, 2.8, 2.2, lean, 0, _bbTAU);
    ctx.fill();

    // 2. CROPPED AGILE IVORY ASSASSIN FRONT VEST / TABARD (leaves hunched furry back clearly exposed!)
    ctx.beginPath();
    ctx.moveTo(sx - nx * (chestW * 0.96), sy - ny * (chestW * 0.96));
    ctx.quadraticCurveTo(
      _bbLerp(sx, hx, 0.45) - nx * (chestW * 0.92),
      _bbLerp(sy, hy, 0.45) - ny * (chestW * 0.92),
      hx - nx * (waistW * 1.04),
      hy - ny * (waistW * 1.04)
    );
    ctx.lineTo(hx + nx * (waistW * 0.38), hy + ny * (waistW * 0.38));
    ctx.quadraticCurveTo(
      _bbLerp(sx, hx, 0.46) + nx * (chestW * 0.32),
      _bbLerp(sy, hy, 0.46) + ny * (chestW * 0.32),
      sx + nx * (chestW * 0.25),
      sy + ny * (chestW * 0.25)
    );
    ctx.closePath();

    var grad = ctx.createLinearGradient(
      sx - nx * chestW,
      sy - ny * chestW,
      hx + nx * waistW,
      hy + ny * waistW
    );
    grad.addColorStop(0, pal.ivoryBright);
    grad.addColorStop(0.62, pal.ivoryMid);
    grad.addColorStop(1, pal.ivoryShadow);
    ctx.fillStyle = grad;
    ctx.fill();

    // Fine crimson-gold V-lapel trim down the front chest tabard
    ctx.beginPath();
    ctx.moveTo(sx - nx * (chestW * 0.65), sy - ny * (chestW * 0.65));
    ctx.lineTo(hx - nx * (waistW * 0.32), hy - ny * (waistW * 0.32));
    ctx.strokeStyle = pal.crimsonMid;
    ctx.lineWidth = 1.7;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(sx - nx * (chestW * 0.85), sy - ny * (chestW * 0.85));
    ctx.lineTo(hx - nx * (waistW * 0.55), hy - ny * (waistW * 0.55));
    ctx.strokeStyle = pal.goldMid;
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // 3. Diagonal Dark-Leather Chest Bandolier with brass studs
    var bTopX = sx + nx * (chestW * 0.62);
    var bTopY = sy + ny * (chestW * 0.62);
    var bBotX = hx - nx * (waistW * 0.72) + ux * 2.5;
    var bBotY = hy - ny * (waistW * 0.72) + uy * 2.5;
    ctx.beginPath();
    ctx.moveTo(bTopX, bTopY);
    ctx.lineTo(bBotX, bBotY);
    ctx.strokeStyle = pal.leatherDark;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'butt';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(bTopX, bTopY);
    ctx.lineTo(bBotX, bBotY);
    ctx.strokeStyle = pal.leatherLight;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    for (var s = 0.25; s <= 0.75; s += 0.25) {
      var stX = _bbLerp(bTopX, bBotX, s);
      var stY = _bbLerp(bTopY, bBotY, s);
      ctx.beginPath();
      _bbArc(ctx, stX, stY, 0.95, 0, _bbTAU);
      ctx.fillStyle = pal.goldBright;
      ctx.fill();
    }

    // 4. Crimson Waist Sash Wrap + Metallic Brass Assassin A-Crest Buckle!
    var waistX = _bbLerp(hx, sx, 0.14);
    var waistY = _bbLerp(hy, sy, 0.14);
    ctx.beginPath();
    ctx.moveTo(waistX - nx * (waistW + 1.1), waistY - ny * (waistW + 1.1));
    ctx.lineTo(waistX + nx * (waistW + 1.1), waistY + ny * (waistW + 1.1));
    ctx.strokeStyle = pal.crimsonBright;
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(hx - nx * (waistW + 0.6), hy - ny * (waistW + 0.6));
    ctx.lineTo(hx + nx * (waistW + 0.6), hy + ny * (waistW + 0.6));
    ctx.strokeStyle = pal.crimsonDark;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    var buckX = waistX - nx * (waistW * 0.34);
    var buckY = waistY - ny * (waistW * 0.34);
    ctx.save();
    ctx.translate(buckX, buckY);
    ctx.rotate(lean);
    ctx.fillStyle = pal.goldMid;
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.lineTo(3.2, 0.8);
    ctx.lineTo(0, 3.0);
    ctx.lineTo(-3.2, 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-1.8, 1.4);
    ctx.lineTo(0, -2.2);
    ctx.lineTo(1.8, 1.4);
    ctx.stroke();
    ctx.restore();

    // 5. Sleek Cropped Front Split Ivory Assassin Coattail
    var fCoatLen = 10.5 + flare * 2.0;
    var fWave = Math.sin(time * 8.5 + 1.2) * (1.0 + flare * 1.8);
    var ftX = hx - ux * fCoatLen - nx * (2.8 - flare * 2.0) + fWave * 0.3;
    var ftY = hy - uy * fCoatLen - ny * (2.8 - flare * 2.0) + fWave * 0.3;
    ctx.beginPath();
    ctx.moveTo(hx - nx * (waistW * 0.9), hy - ny * (waistW * 0.9));
    ctx.lineTo(ftX - nx * 1.8, ftY - ny * 1.8);
    ctx.lineTo(ftX + nx * 3.2, ftY + ny * 3.2);
    ctx.lineTo(hx + nx * 1.0, hy + ny * 1.0);
    ctx.closePath();
    ctx.fillStyle = pal.ivoryBright;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ftX - nx * 1.8, ftY - ny * 1.8);
    ctx.lineTo(ftX + nx * 3.2, ftY + ny * 3.2);
    ctx.strokeStyle = pal.crimsonBright;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 6. MASSIVE 3-TIER SHAGGY HAMADRYAS-OLIVE BABOON SHOULDER MANE & HUMP RUFF!
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(lean * 0.65);

    // Tier 1: Huge dark olive-charcoal outer cape-mane cascading over upper back & shoulders!
    ctx.fillStyle = pal.maneDark;
    ctx.beginPath();
    ctx.moveTo(-13.8 * wScale, 6.2);
    ctx.lineTo(-16.2 * wScale, 0.8);
    ctx.lineTo(-12.5 * wScale, -2.5);
    ctx.lineTo(-14.2 * wScale, -6.4);
    ctx.lineTo(-8.5 * wScale, -6.2);
    ctx.lineTo(-6.2 * wScale, -9.8);
    ctx.lineTo(-0.8 * wScale, -7.2);
    ctx.lineTo(3.8 * wScale, -9.2);
    ctx.lineTo(8.2 * wScale, -5.0);
    ctx.quadraticCurveTo(11.4 * wScale, 0.2, 8.2 * wScale, 4.8);
    ctx.lineTo(2.0 * wScale, 7.6);
    ctx.lineTo(-5.2 * wScale, 8.8);
    ctx.lineTo(-10.5 * wScale, 6.4);
    ctx.closePath();
    ctx.fill();

    // Tier 2: Lush shaggy olive-ochre mid-mane spikes bursting wildly around neck & back!
    ctx.fillStyle = pal.maneMid;
    ctx.beginPath();
    ctx.moveTo(-11.2 * wScale, 4.8);
    ctx.lineTo(-13.8 * wScale, -0.4);
    ctx.lineTo(-9.6 * wScale, -3.2);
    ctx.lineTo(-11.0 * wScale, -6.8);
    ctx.lineTo(-5.2 * wScale, -5.2);
    ctx.lineTo(-3.2 * wScale, -8.4);
    ctx.lineTo(1.8 * wScale, -5.8);
    ctx.lineTo(6.2 * wScale, -6.2);
    ctx.lineTo(8.2 * wScale, -1.2);
    ctx.lineTo(5.0 * wScale, 4.2);
    ctx.lineTo(-0.5 * wScale, 6.4);
    ctx.lineTo(-6.4 * wScale, 5.2);
    ctx.closePath();
    ctx.fill();

    // Tier 3: Silvery olive-ochre Hamadryas outer ruff locks & sunlit golden rim!
    ctx.fillStyle = pal.maneSilver;
    ctx.beginPath();
    ctx.moveTo(-9.0 * wScale, 2.6);
    ctx.lineTo(-11.2 * wScale, -1.6);
    ctx.lineTo(-7.2 * wScale, -3.2);
    ctx.lineTo(-7.8 * wScale, -6.2);
    ctx.lineTo(-2.6 * wScale, -4.4);
    ctx.lineTo(1.2 * wScale, -6.4);
    ctx.lineTo(4.8 * wScale, -2.8);
    ctx.lineTo(2.4 * wScale, 2.2);
    ctx.lineTo(-3.4 * wScale, 3.6);
    ctx.closePath();
    ctx.fill();

    // Crisp shaggy fur-lock highlight strokes across the huge mane
    ctx.strokeStyle = pal.furRim;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13.2 * wScale, 0.2);
    ctx.quadraticCurveTo(-11.6 * wScale, -6.6, -5.4 * wScale, -8.4);
    ctx.quadraticCurveTo(1.6 * wScale, -8.2, 6.8 * wScale, -3.6);
    ctx.moveTo(-8.4 * wScale, -1.5);
    ctx.lineTo(-4.8 * wScale, 2.4);
    ctx.moveTo(-3.2 * wScale, -3.4);
    ctx.lineTo(-0.4 * wScale, 1.8);
    ctx.moveTo(2.2 * wScale, -3.0);
    ctx.lineTo(4.2 * wScale, 1.2);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws the UNMISTAKABLE TRUE PAPIO BABOON HEAD:
   * - MUCH longer, broader dog-like dark charcoal-umber baboon muzzle/snout projecting BOLDLY
   *   FAR OUT past the pointed Eagle-Beak hood!
   * - Sculpted snout bridge & maxillary cheek ridge, squared dark nose pad & visible nostril,
   *   strong lower jaw + shaggy chin beard, heavy overhanging primate brow ridge,
   *   close-set glowing amber-gold eyes (Animus cyan in Eagle Vision), huge olive-ochre cheek-ruffs,
   *   AND rounded furry baboon ear peeking clearly out at the side of the hood!
   */
  function _bbDrawBaboonHeadAndHood(ctx, pose, pal, time, eagleVision) {
    var hx = pose.headX;
    var hy = pose.headY;
    var pitch = pose.headPitch || 0;
    var lookCam = _bbClamp(pose.headLookCamera || 0, 0, 1);
    var flutter = pose.hoodFlutter || 0.15;

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(pose.torsoLean * 0.46 + pitch);

    var blinkCycle = _bbMod1(time * 0.27);
    var isBlinking = blinkCycle > 0.965 && pose.auraType === null;

    // 1. Back Assassin Hood Shell + Deep CRIMSON Inner Hood Lining
    var hoodTailWave = Math.sin(time * 10.5) * (0.9 + flutter * 2.2);
    ctx.beginPath();
    ctx.moveTo(-8.6, 3.6);
    ctx.quadraticCurveTo(-12.2, -2.4, -9.0, -8.8);
    ctx.quadraticCurveTo(-3.0, -13.2, 4.4, -10.2);
    ctx.quadraticCurveTo(10.0, -7.8, 11.4, -4.8);
    ctx.lineTo(3.8, 5.0);
    ctx.closePath();
    ctx.fillStyle = pal.ivoryShadow;
    ctx.fill();

    // Deep Crimson Inner Hood Cavity
    ctx.beginPath();
    ctx.moveTo(-2.5, -7.4);
    ctx.quadraticCurveTo(5.8, -7.5, 8.2, -2.8);
    ctx.quadraticCurveTo(7.4, 3.4, 1.5, 5.4);
    ctx.quadraticCurveTo(-4.8, 4.5, -5.2, -1.8);
    ctx.closePath();
    ctx.fillStyle = pal.crimsonDark;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-3.2, -6.5);
    ctx.quadraticCurveTo(4.8, -7.4, 8.4, -3.5);
    ctx.strokeStyle = pal.crimsonBright;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 2. TRUE PAPIO BABOON ANATOMY: Skull, Huge Shaggy Cheek Ruffs & BOLD LONG DOG-LIKE SNOUT!
    var snoutLen = _bbLerp(18.2, 8.5, lookCam * 0.72);

    // Baboon cranium base
    ctx.beginPath();
    _bbArc(ctx, 0.2, -1.2, 6.0, 0, _bbTAU);
    ctx.fillStyle = pal.furMid;
    ctx.fill();

    // Huge Shaggy Olive-Ochre Baboon Cheek Hair Ruffs / Jowl Whiskers!
    ctx.fillStyle = pal.maneSilver;
    ctx.beginPath();
    ctx.moveTo(-2.4, -0.4);
    ctx.lineTo(-7.2, 1.8);
    ctx.lineTo(-4.6, 4.2);
    ctx.lineTo(-7.0, 6.2);
    ctx.lineTo(-1.2, 6.6);
    ctx.lineTo(3.4, 5.6);
    ctx.lineTo(2.4, 1.0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.furRim;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-6.2, 5.9);
    ctx.lineTo(3.0, 5.3);
    ctx.stroke();

    // BOLD, LONG, BROAD DOG-LIKE DARK BABOON SNOUT / MUZZLE projecting far past the hood!
    ctx.beginPath();
    ctx.moveTo(2.2, -3.4);
    // Elongated sloping upper bridge of true Papio dog-snout
    ctx.quadraticCurveTo(snoutLen * 0.64, -3.6, snoutLen - 0.6, -1.4);
    // Broad squared baboon nose tip!
    ctx.lineTo(snoutLen + 1.2, 0.2);
    ctx.quadraticCurveTo(snoutLen + 1.0, 2.6, snoutLen - 1.2, 3.6);
    // Strong lower baboon jaw & chin line!
    ctx.lineTo(snoutLen * 0.62, 4.4);
    ctx.quadraticCurveTo(snoutLen * 0.34, 4.8, 1.4, 4.0);
    ctx.closePath();

    var mGrad = ctx.createLinearGradient(2, -3.6, snoutLen + 1, 4.4);
    mGrad.addColorStop(0, pal.muzzleLight);
    mGrad.addColorStop(0.52, pal.muzzleBase);
    mGrad.addColorStop(1, pal.muzzleDark);
    ctx.fillStyle = mGrad;
    ctx.fill();

    // Sculpted parallel baboon maxillary cheek-ridge highlight along snout side!
    ctx.beginPath();
    ctx.moveTo(3.8, -1.2);
    ctx.quadraticCurveTo(snoutLen * 0.56, -1.0, snoutLen - 1.8, 0.6);
    ctx.strokeStyle = pal.muzzleLight;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Crisp golden-hour sunlit rim highlight tracing the long snout silhouette so it POPS!
    ctx.beginPath();
    ctx.moveTo(4.0, -3.0);
    ctx.quadraticCurveTo(snoutLen * 0.64, -3.2, snoutLen + 0.4, -0.4);
    ctx.strokeStyle = pal.furRim;
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Iconic Dark Baboon Nasal Bridge Ridge, Squared Nose Pad & Expressive Nostril!
    ctx.beginPath();
    ctx.moveTo(3.0, -3.0);
    ctx.quadraticCurveTo(snoutLen * 0.64, -3.1, snoutLen, -1.1);
    ctx.strokeStyle = pal.noseBridge;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Dark squared nose tip & visible nostril
    ctx.fillStyle = pal.noseBridge;
    ctx.beginPath();
    ctx.ellipse(snoutLen - 0.1, -0.3, 1.8, 1.35, 0.15, 0, _bbTAU);
    ctx.fill();

    // Pronounced fierce jaw/mouth line & subtle chin beard tuft
    ctx.beginPath();
    ctx.moveTo(snoutLen - 1.4, 2.3);
    ctx.quadraticCurveTo(snoutLen * 0.52, 2.7, 3.8, 2.3);
    ctx.strokeStyle = pal.noseBridge;
    ctx.lineWidth = 1.05;
    ctx.stroke();

    ctx.fillStyle = pal.maneLight;
    ctx.beginPath();
    ctx.moveTo(snoutLen * 0.36, 4.1);
    ctx.lineTo(snoutLen * 0.52, 6.2);
    ctx.lineTo(snoutLen * 0.20, 5.2);
    ctx.closePath();
    ctx.fill();

    // HEAVY Overhanging Primate Supraorbital Brow Ridge!
    ctx.beginPath();
    ctx.moveTo(-2.4, -5.2);
    ctx.lineTo(8.2, -3.8);
    ctx.lineTo(7.2, -1.8);
    ctx.lineTo(-2.2, -2.4);
    ctx.closePath();
    ctx.fillStyle = pal.furDark;
    ctx.fill();

    // 3. INTENSE CLOSE-SET AMBER-GOLD EYES (or Electric Animus Cyan in Eagle Vision!)
    var eyeX = _bbLerp(4.6, 2.8, lookCam * 0.5);
    var eyeY = -2.4;
    if (!isBlinking) {
      if (eagleVision > 0.15) {
        ctx.save();
        ctx.globalAlpha = _bbClamp(eagleVision * 0.88, 0, 1);
        ctx.fillStyle = _bbPAL.evCyan;
        ctx.beginPath();
        _bbArc(ctx, eyeX, eyeY, 3.8, 0, _bbTAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = pal.eyeColor;
      ctx.beginPath();
      ctx.moveTo(eyeX - 2.0, eyeY - 0.5);
      ctx.quadraticCurveTo(eyeX, eyeY - 1.7, eyeX + 2.1, eyeY - 0.2);
      ctx.quadraticCurveTo(eyeX, eyeY + 1.2, eyeX - 2.0, eyeY - 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = eagleVision > 0.5 ? '#ffffff' : _bbPAL.eyePupil;
      ctx.beginPath();
      _bbArc(ctx, eyeX + 0.45, eyeY - 0.15, 0.75, 0, _bbTAU);
      ctx.fill();

      if (lookCam > 0.35) {
        ctx.fillStyle = pal.eyeColor;
        ctx.beginPath();
        _bbArc(ctx, -2.0, eyeY - 0.1, 1.15 * lookCam, 0, _bbTAU);
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(eyeX - 1.7, eyeY);
      ctx.lineTo(eyeX + 1.7, eyeY);
      ctx.strokeStyle = pal.noseBridge;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }

    // 4. ICONIC POINTED EAGLE-BEAK WHITE/IVORY ASSASSIN HOOD (tailored so snout & ear pop!)
    ctx.beginPath();
    ctx.moveTo(-9.2, 3.0);
    ctx.quadraticCurveTo(-12.6, -3.4 + hoodTailWave * 0.3, -10.2, -8.6 + hoodTailWave * 0.45);
    ctx.quadraticCurveTo(-3.6, -13.6, 5.0, -10.2);
    ctx.quadraticCurveTo(9.8, -8.0, 12.0, -4.3); // Razor Eagle-Beak right over heavy brow (snout extends far ahead!)
    ctx.quadraticCurveTo(6.8, -4.5, 2.0, -5.8);
    ctx.quadraticCurveTo(-3.4, -6.5, -4.8, 0.2);
    ctx.quadraticCurveTo(-5.0, 3.8, -2.4, 5.6);
    ctx.lineTo(-9.2, 3.0);
    ctx.closePath();

    var hoodGrad = ctx.createLinearGradient(-8, -12, 8, 5);
    hoodGrad.addColorStop(0, pal.ivoryBright);
    hoodGrad.addColorStop(0.55, pal.ivoryMid);
    hoodGrad.addColorStop(1, pal.ivoryShadow);
    ctx.fillStyle = hoodGrad;
    ctx.fill();

    // Crisp Sunlit Rim Highlight around Hood Crown
    ctx.beginPath();
    ctx.moveTo(-9.8, 1.2);
    ctx.quadraticCurveTo(-12.5, -3.6 + hoodTailWave * 0.3, -10.0, -8.4 + hoodTailWave * 0.45);
    ctx.quadraticCurveTo(-3.6, -13.4, 5.0, -10.0);
    ctx.quadraticCurveTo(9.4, -7.8, 11.6, -4.4);
    ctx.strokeStyle = pal.rimColor;
    ctx.lineWidth = eagleVision > 0.25 ? 2.0 : 1.65;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Fine GOLD-FILIGREE TRIM along the Eagle-Beak hood edge!
    ctx.beginPath();
    ctx.moveTo(11.6, -4.4);
    ctx.quadraticCurveTo(6.6, -4.6, 1.8, -5.8);
    ctx.quadraticCurveTo(-3.5, -6.4, -4.8, 0.2);
    ctx.quadraticCurveTo(-5.0, 3.6, -2.4, 5.4);
    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10.2, -4.2);
    ctx.quadraticCurveTo(5.8, -4.2, 1.8, -5.1);
    ctx.strokeStyle = pal.crimsonBright;
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // 5. ROUNDED FURRY BABOON EAR peeking clearly out at the side of the hood!
    ctx.save();
    ctx.translate(-3.4, -2.2);
    ctx.fillStyle = pal.furDark;
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.8, 3.4, -0.25, 0, _bbTAU);
    ctx.fill();
    ctx.fillStyle = pal.earInner;
    ctx.beginPath();
    ctx.ellipse(0.4, 0.1, 1.7, 2.2, -0.25, 0, _bbTAU);
    ctx.fill();
    // Tiny fur tuft crowning the rounded baboon ear
    ctx.strokeStyle = pal.maneSilver;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-1.2, -2.6);
    ctx.lineTo(-2.6, -4.2);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  /**
   * Traces a smooth quadratic spline polyline through arrays (xs, ys) of length n.
   */
  function _bbTraceSplineForward(ctx, xs, ys, n) {
    ctx.moveTo(xs[0], ys[0]);
    if (n === 2) {
      ctx.lineTo(xs[1], ys[1]);
      return;
    }
    for (var i = 1; i < n - 1; i++) {
      var mx = (xs[i] + xs[i + 1]) * 0.5;
      var my = (ys[i] + ys[i + 1]) * 0.5;
      ctx.quadraticCurveTo(xs[i], ys[i], mx, my);
    }
    ctx.lineTo(xs[n - 1], ys[n - 1]);
  }

  function _bbTraceSplineReverse(ctx, xs, ys, n) {
    if (n === 2) {
      ctx.lineTo(xs[0], ys[0]);
      return;
    }
    for (var i = n - 2; i >= 1; i--) {
      var mx = (xs[i] + xs[i - 1]) * 0.5;
      var my = (ys[i] + ys[i - 1]) * 0.5;
      ctx.quadraticCurveTo(xs[i], ys[i], mx, my);
    }
    ctx.lineTo(xs[0], ys[0]);
  }

  /**
   * Draws a fluid, smoothly curved Verlet silk/linen ribbon (Assassin Hood Cape or
   * Crimson Waist Sash) in world space with quadratic spline edges, organic S-wave
   * micro-flutter, inner lining, and fine gold-filigree trim!
   */
  var _bbRibLX = [];
  var _bbRibLY = [];
  var _bbRibRX = [];
  var _bbRibRY = [];

  function _bbDrawClothRibbon(ctx, chain, wStart, wEnd, colOuter, colInner, colTrim, isForkedSash, time, wavePhase) {
    var pts = chain.pts;
    var n = chain.count;
    if (n < 2) return;

    var leftX = _bbRibLX;
    var leftY = _bbRibLY;
    var rightX = _bbRibRX;
    var rightY = _bbRibRY;
    var tNow = isFinite(time) ? time : 0;
    var ph = wavePhase || 0;

    for (var i = 0; i < n; i++) {
      var prev = pts[i > 0 ? i - 1 : 0];
      var next = pts[i < n - 1 ? i + 1 : n - 1];
      var dx = next.x - prev.x;
      var dy = next.y - prev.y;
      var d = Math.hypot(dx, dy) || 1;
      var nx = -dy / d;
      var ny = dx / d;

      var t = i / (n - 1);
      // Graceful fabric taper: gentle billow in mid-span, sleek taper toward tail
      var bell = Math.sin(t * _bbPI) * (wStart * 0.22);
      var w = (_bbLerp(wStart, wEnd, t) + bell) * _bbVISUAL_SCALE;
      // Subtle silk S-wave flutter offset perpendicular to ribbon spine (0 at pinned root)
      var flutterOff = Math.sin(tNow * 8.4 - t * 5.2 + ph) * (t * t * 3.8);
      var cx = pts[i].x + nx * flutterOff;
      var cy = pts[i].y + ny * flutterOff;

      leftX[i] = cx + nx * w;
      leftY[i] = cy + ny * w;
      rightX[i] = cx - nx * w;
      rightY[i] = cy - ny * w;
    }

    // Main curved silk polygon (quadratic spline edges)
    ctx.beginPath();
    _bbTraceSplineForward(ctx, leftX, leftY, n);
    if (isForkedSash) {
      // Iconic notched Assassin swallowtail sash tip
      var tipX = _bbLerp((leftX[n - 2] + rightX[n - 2]) * 0.5, (leftX[n - 1] + rightX[n - 1]) * 0.5, 0.55);
      var tipY = _bbLerp((leftY[n - 2] + rightY[n - 2]) * 0.5, (leftY[n - 1] + rightY[n - 1]) * 0.5, 0.55);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(rightX[n - 1], rightY[n - 1]);
    } else {
      ctx.lineTo(rightX[n - 1], rightY[n - 1]);
    }
    _bbTraceSplineReverse(ctx, rightX, rightY, n);
    ctx.closePath();

    var g = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[n - 1].x, pts[n - 1].y);
    g.addColorStop(0, colOuter);
    g.addColorStop(0.68, colOuter);
    g.addColorStop(1, colInner);
    ctx.fillStyle = g;
    ctx.fill();

    // Inner lining / shadow edge along curved underside
    ctx.beginPath();
    _bbTraceSplineForward(ctx, rightX, rightY, n);
    ctx.strokeStyle = colInner;
    ctx.lineWidth = Math.max(1.2, wEnd * 0.45 * _bbVISUAL_SCALE);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Fine gold-filigree trim along curved upper edge
    if (colTrim) {
      ctx.beginPath();
      _bbTraceSplineForward(ctx, leftX, leftY, n);
      ctx.strokeStyle = colTrim;
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  /**
   * Draws the thicker, furrier 6-segment Broken-Arch Baboon Tail in world space, complete
   * with arch-kink fur tuft, crisp sunlit rim-light edge, and bold multi-lobe dark fur tassel!
   */
  function _bbDrawBaboonTail(ctx, chain, pal) {
    var pts = chain.pts;
    var n = chain.count;
    if (n < 2) return;

    // Draw thicker furry tapered segments (scaled to match _bbVISUAL_SCALE)
    for (var i = 0; i < n - 1; i++) {
      var t0 = i / (n - 1);
      var t1 = (i + 1) / (n - 1);
      var w0 = _bbLerp(4.2, 2.0, t0) * _bbVISUAL_SCALE;
      var w1 = _bbLerp(4.2, 2.0, t1) * _bbVISUAL_SCALE;
      _bbDrawTaperedSegment(
        ctx,
        pts[i].x,
        pts[i].y,
        pts[i + 1].x,
        pts[i + 1].y,
        w0,
        w1,
        i >= 4 ? pal.maneDark : pal.furMid,
        pal.furRim,
        pal.furDark
      );
    }

    // Subtle shaggy fur tuft cresting the iconic baboon broken-arch peak!
    if (n >= 4) {
      var archPt = pts[2];
      ctx.fillStyle = pal.maneSilver;
      ctx.beginPath();
      ctx.moveTo(archPt.x - 3.0, archPt.y - 1.5);
      ctx.lineTo(archPt.x - 0.5, archPt.y - 6.8);
      ctx.lineTo(archPt.x + 3.2, archPt.y - 1.5);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp sunlit rim highlight tracing the smooth curved tail arch
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y - 2.0);
    for (var m = 1; m < n - 1; m++) {
      var mx = (pts[m].x + pts[m + 1].x) * 0.5;
      var my = (pts[m].y + pts[m + 1].y) * 0.5 - 1.6;
      ctx.quadraticCurveTo(pts[m].x, pts[m].y - 2.0, mx, my);
    }
    ctx.lineTo(pts[n - 1].x, pts[n - 1].y - 1.2);
    ctx.strokeStyle = pal.furRim;
    ctx.lineWidth = pal.ev > 0.25 ? 1.6 : 1.25;
    ctx.lineCap = 'round';
    ctx.stroke();

    // BIG Fluffy Multi-Lobe Dark Fur Tassel at Baboon Tail Tip!
    var tip = pts[n - 1];
    var prev = pts[n - 2];
    var ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(ang);
    ctx.scale(_bbVISUAL_SCALE, _bbVISUAL_SCALE);
    ctx.fillStyle = pal.maneDark;
    ctx.beginPath();
    ctx.moveTo(-2.2, -2.4);
    ctx.quadraticCurveTo(3.8, -5.2, 9.5, -1.2);
    ctx.lineTo(6.4, 0.2);
    ctx.lineTo(9.0, 2.5);
    ctx.quadraticCurveTo(3.0, 4.6, -2.2, 2.4);
    ctx.closePath();
    ctx.fill();
    // Silvery ochre highlight plume inside the dark tassel
    ctx.strokeStyle = pal.furRim;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-0.5, -1.6);
    ctx.quadraticCurveTo(3.8, -3.5, 8.0, -1.1);
    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Dedicated 2.5D Camera-Facing & Back-Facing Pose Renderers (Sideflip, Cork, Reverse)
  // ---------------------------------------------------------------------------

  /**
   * Symmetrical FRONT-FACING pointed Assassin hood with rounded furry baboon ears peeking
   * out both sides, BOTH glowing eyes, bold dark dog-like baboon muzzle & huge cheek ruffs!
   */
  function _bbDrawFrontFacingHead(ctx, hx, hy, pal, time, eagleVision) {
    ctx.save();
    ctx.translate(hx, hy);

    // 0. Symmetrical ROUNDED FURRY BABOON EARS peeking unmistakably out BOTH sides of the hood!
    for (var es = -1; es <= 1; es += 2) {
      ctx.fillStyle = pal.furDark;
      ctx.beginPath();
      ctx.ellipse(es * 11.4, -2.4, 3.0, 3.8, es * 0.25, 0, _bbTAU);
      ctx.fill();
      ctx.fillStyle = pal.earInner;
      ctx.beginPath();
      ctx.ellipse(es * 11.1, -2.2, 1.8, 2.4, es * 0.25, 0, _bbTAU);
      ctx.fill();
    }

    // 1. Symmetrical Pointed Ivory Hood Outer Shell
    ctx.beginPath();
    ctx.moveTo(0, -14.2);
    ctx.quadraticCurveTo(9.8, -10.2, 11.0, 2.2);
    ctx.quadraticCurveTo(9.0, 6.2, 5.4, 6.4);
    ctx.lineTo(-5.4, 6.4);
    ctx.quadraticCurveTo(-9.0, 6.2, -11.0, 2.2);
    ctx.quadraticCurveTo(-9.8, -10.2, 0, -14.2);
    ctx.closePath();
    var hGrad = ctx.createLinearGradient(-10, -14, 10, 6);
    hGrad.addColorStop(0, pal.ivoryBright);
    hGrad.addColorStop(0.55, pal.ivoryMid);
    hGrad.addColorStop(1, pal.ivoryShadow);
    ctx.fillStyle = hGrad;
    ctx.fill();

    // 2. Deep Crimson Inner Hood Cavity (symmetrical V-frame!)
    ctx.beginPath();
    ctx.moveTo(0, -7.8);
    ctx.quadraticCurveTo(7.4, -5.8, 7.6, 2.2);
    ctx.quadraticCurveTo(4.2, 6.2, 0, 6.4);
    ctx.quadraticCurveTo(-4.2, 6.2, -7.6, 2.2);
    ctx.quadraticCurveTo(-7.4, -5.8, 0, -7.8);
    ctx.closePath();
    ctx.fillStyle = pal.crimsonDark;
    ctx.fill();

    // 3. HUGE Symmetrical Olive-Ochre Baboon Cheek Hair Ruffs flaring wide left & right!
    ctx.fillStyle = pal.maneSilver;
    ctx.beginPath();
    ctx.moveTo(-5.2, -1.2);
    ctx.lineTo(-10.4, 2.4);
    ctx.lineTo(-7.2, 5.4);
    ctx.lineTo(0, 6.6);
    ctx.lineTo(7.2, 5.4);
    ctx.lineTo(10.4, 2.4);
    ctx.lineTo(5.2, -1.2);
    ctx.closePath();
    ctx.fill();

    // 4. Bold Broader Dark Dog-Like Baboon Snout / Muzzle
    ctx.fillStyle = pal.muzzleBase;
    ctx.beginPath();
    ctx.moveTo(-4.2, -0.6);
    ctx.lineTo(4.2, -0.6);
    ctx.quadraticCurveTo(5.6, 3.6, 3.0, 6.4);
    ctx.lineTo(-3.0, 6.4);
    ctx.quadraticCurveTo(-5.6, 3.6, -4.2, -0.6);
    ctx.closePath();
    ctx.fill();

    // Sculpted maxillary muzzle cheek ridges + dark nose bridge & twin symmetrical nostrils
    ctx.strokeStyle = pal.muzzleLight;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-2.8, 0.2);
    ctx.lineTo(-3.2, 4.2);
    ctx.moveTo(2.8, 0.2);
    ctx.lineTo(3.2, 4.2);
    ctx.stroke();

    ctx.fillStyle = pal.noseBridge;
    ctx.beginPath();
    ctx.moveTo(-2.1, -0.5);
    ctx.lineTo(2.1, -0.5);
    ctx.lineTo(1.6, 3.4);
    ctx.lineTo(-1.6, 3.4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    _bbArc(ctx, -1.5, 3.6, 0.85, 0, _bbTAU);
    _bbArc(ctx, 1.5, 3.6, 0.85, 0, _bbTAU);
    ctx.fill();

    // 5. BOTH CLOSE-SET GLOWING EYES STARING STRAIGHT AT CAMERA!
    var eyeGlowCol = eagleVision > 0.25 ? _bbPAL.evCyan : '#ffcf48';
    for (var side = -1; side <= 1; side += 2) {
      var ex = side * 3.2;
      var ey = -2.1;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = eagleVision > 0.25 ? 'rgba(88, 248, 255, 0.55)' : 'rgba(255, 212, 82, 0.45)';
      ctx.beginPath();
      _bbArc(ctx, ex, ey, 3.0, 0, _bbTAU);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = eyeGlowCol;
      ctx.beginPath();
      ctx.moveTo(ex - side * 2.1, ey - 0.5);
      ctx.quadraticCurveTo(ex, ey - 1.8, ex + side * 1.9, ey + 0.1);
      ctx.quadraticCurveTo(ex, ey + 1.3, ex - side * 2.1, ey - 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = eagleVision > 0.5 ? '#ffffff' : _bbPAL.eyePupil;
      ctx.beginPath();
      _bbArc(ctx, ex, ey - 0.1, 0.72, 0, _bbTAU);
      ctx.fill();
    }

    // 6. Iconic Symmetrical Pointed EAGLE-BEAK Hood Brow dipping between the two eyes!
    ctx.beginPath();
    ctx.moveTo(-10.4, 1.8);
    ctx.quadraticCurveTo(-9.0, -9.8, 0, -14.0);
    ctx.quadraticCurveTo(9.0, -9.8, 10.4, 1.8);
    ctx.quadraticCurveTo(6.2, -5.0, 0, -2.6);
    ctx.quadraticCurveTo(-6.2, -5.0, -10.4, 1.8);
    ctx.closePath();
    ctx.fillStyle = pal.ivoryBright;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-10.4, 1.4);
    ctx.quadraticCurveTo(-9.0, -9.8, 0, -14.0);
    ctx.quadraticCurveTo(9.0, -9.8, 10.4, 1.4);
    ctx.strokeStyle = pal.rimColor;
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-9.2, 1.8);
    ctx.quadraticCurveTo(-5.4, -4.8, 0, -2.6);
    ctx.quadraticCurveTo(5.4, -4.8, 9.2, 1.8);
    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-7.4, 1.2);
    ctx.quadraticCurveTo(-4.4, -4.0, 0, -1.9);
    ctx.quadraticCurveTo(4.4, -4.0, 7.4, 1.2);
    ctx.strokeStyle = pal.crimsonBright;
    ctx.lineWidth = 0.85;
    ctx.stroke();

    ctx.restore();
  }

  /**
   * 180° BACK-TO-CAMERA Pointed Assassin Hood with ROUNDED FURRY BABOON EARS peeking
   * clearly out both sides & voluminous shaggy Hamadryas mane collar framing the neck!
   */
  function _bbDrawBackFacingHead(ctx, hx, hy, pal, time, eagleVision) {
    ctx.save();
    ctx.translate(hx, hy);
    var wave = Math.sin(time * 11) * 1.4;

    // Symmetrical ROUNDED FURRY BABOON EARS peeking unmistakably out past both hood sides!
    for (var es = -1; es <= 1; es += 2) {
      ctx.fillStyle = pal.furDark;
      ctx.beginPath();
      ctx.ellipse(es * 11.4, -2.2, 3.0, 3.8, es * 0.25, 0, _bbTAU);
      ctx.fill();
      ctx.strokeStyle = pal.maneSilver;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(es * 11.2, -5.2);
      ctx.lineTo(es * 13.0, -6.4);
      ctx.stroke();
    }

    // Crimson inner collar rim peeking at neck base
    ctx.beginPath();
    ctx.moveTo(-9.5, 4.8);
    ctx.quadraticCurveTo(0, 8.2, 9.5, 4.8);
    ctx.lineTo(7.5, 1.2);
    ctx.lineTo(-7.5, 1.2);
    ctx.closePath();
    ctx.fillStyle = pal.crimsonBright;
    ctx.fill();

    // Full Back of Pointed Ivory Assassin Hood
    ctx.beginPath();
    ctx.moveTo(0 + wave * 0.4, -14.4);
    ctx.quadraticCurveTo(10.2, -9.5, 10.8, 3.8);
    ctx.quadraticCurveTo(0, 7.2, -10.8, 3.8);
    ctx.quadraticCurveTo(-10.2, -9.5, 0 + wave * 0.4, -14.4);
    ctx.closePath();
    var bGrad = ctx.createLinearGradient(-10, -14, 10, 6);
    bGrad.addColorStop(0, pal.ivoryBright);
    bGrad.addColorStop(0.5, pal.ivoryMid);
    bGrad.addColorStop(1, pal.ivoryShadow);
    ctx.fillStyle = bGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0 + wave * 0.4, -14.0);
    ctx.quadraticCurveTo(4.5, -4.0, 3.2, 5.8);
    ctx.quadraticCurveTo(8.5, 5.2, 10.4, 3.6);
    ctx.quadraticCurveTo(9.8, -9.0, 0 + wave * 0.4, -14.0);
    ctx.closePath();
    ctx.fillStyle = pal.ivoryShadow;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0 + wave * 0.4, -13.8);
    ctx.quadraticCurveTo(wave * 0.2, -4.0, 0, 6.0);
    ctx.strokeStyle = pal.goldMid;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-10.4, 3.4);
    ctx.quadraticCurveTo(-9.8, -9.2, 0 + wave * 0.4, -14.2);
    ctx.quadraticCurveTo(9.8, -9.2, 10.4, 3.4);
    ctx.strokeStyle = pal.rimColor;
    ctx.lineWidth = 1.65;
    ctx.stroke();

    ctx.restore();
  }

  /**
   * SIDEFLIP: 100% FRONT-FACING TOWARD CAMERA!
   * Symmetrical pointed hood + BOTH glowing eyes + WIDE FLARING CAPE WINGS left & right +
   * sideways-tucked knees rolling cleanly in the screen plane!
   */
  function _bbDrawSideflipFrontFacing(ctx, pose, pal, time, eagleVision) {
    var wf = _bbClamp(pose.wingFlare || 1, 0.25, 1);
    var flutter = Math.sin(time * 16) * 2.4;
    var wingW = 14 + wf * 14.5;

    // 1. WIDE FLARING SYMMETRICAL CAPE WINGS (billowing out LEFT & RIGHT!)
    for (var s = -1; s <= 1; s += 2) {
      // Deep crimson inner lining wing
      ctx.beginPath();
      ctx.moveTo(s * 6.5, -43);
      ctx.quadraticCurveTo(s * (wingW + 3), -41 + flutter * s, s * (wingW + 1), -21 + flutter * 0.6);
      ctx.quadraticCurveTo(s * (wingW * 0.55), -17, s * 6.0, -22);
      ctx.closePath();
      ctx.fillStyle = pal.crimsonMid;
      ctx.fill();

      // Bright ivory outer cape wing sweeping symmetrically outward
      ctx.beginPath();
      ctx.moveTo(s * 6.0, -44);
      ctx.quadraticCurveTo(s * (wingW + 4.5), -45 - flutter * 0.5, s * (wingW + 2.5), -26 + flutter * 0.4);
      ctx.quadraticCurveTo(s * (wingW * 0.68), -22, s * 6.2, -25);
      ctx.closePath();
      ctx.fillStyle = s < 0 ? pal.ivoryBright : pal.ivoryMid;
      ctx.fill();

      // Gold filigree edge along each flaring wing
      ctx.beginPath();
      ctx.moveTo(s * 6.2, -44);
      ctx.quadraticCurveTo(s * (wingW + 4.5), -45 - flutter * 0.5, s * (wingW + 2.5), -26 + flutter * 0.4);
      ctx.strokeStyle = pal.goldBright;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    // 2. Symmetrical Broad Front Assassin Chest Tunic
    ctx.beginPath();
    ctx.moveTo(-9.5, -43.5);
    ctx.lineTo(9.5, -43.5);
    ctx.lineTo(7.2, -23.5);
    ctx.lineTo(-7.2, -23.5);
    ctx.closePath();
    var cGrad = ctx.createLinearGradient(-9, -43, 9, -23);
    cGrad.addColorStop(0, pal.ivoryBright);
    cGrad.addColorStop(0.55, pal.ivoryMid);
    cGrad.addColorStop(1, pal.ivoryShadow);
    ctx.fillStyle = cGrad;
    ctx.fill();

    // Centered Crimson V-Lapel & X-crossed Leather Bandoliers
    ctx.strokeStyle = pal.crimsonBright;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-5.8, -43.0);
    ctx.lineTo(0, -27.0);
    ctx.lineTo(5.8, -43.0);
    ctx.stroke();

    ctx.strokeStyle = pal.leatherDark;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-7.8, -42.5);
    ctx.lineTo(6.2, -25.0);
    ctx.moveTo(7.8, -42.5);
    ctx.lineTo(-6.2, -25.0);
    ctx.stroke();

    // Symmetrical Crimson Waist Sash + Centered Brass Assassin A-Crest Buckle
    ctx.fillStyle = pal.crimsonBright;
    ctx.fillRect(-7.8, -26.8, 15.6, 4.4);
    ctx.fillStyle = pal.goldBright;
    ctx.beginPath();
    ctx.moveTo(0, -28.0);
    ctx.lineTo(3.6, -24.5);
    ctx.lineTo(0, -21.8);
    ctx.lineTo(-3.6, -24.5);
    ctx.closePath();
    ctx.fill();

    // 3. Fluffy Symmetrical Baboon Shoulder Mane Ruff
    ctx.fillStyle = pal.maneDark;
    ctx.beginPath();
    ctx.ellipse(0, -43.5, 12.2, 4.6, 0, 0, _bbTAU);
    ctx.fill();
    ctx.fillStyle = pal.maneMid;
    ctx.beginPath();
    ctx.ellipse(0, -43.8, 9.6, 3.4, 0, 0, _bbTAU);
    ctx.fill();

    // 4. BOTH KNEES PULLED SYMMETRICALLY SIDEWAYS (flanking left & right of belly!)
    for (var ls = -1; ls <= 1; ls += 2) {
      var hx = ls * 4.2;
      var hy = -23.0;
      var kx = ls * (12.8 + wf * 2.2);
      var ky = -20.5;
      var fx = ls * 4.8;
      var fy = -14.2;
      // Muscular thigh out to side
      _bbDrawTaperedSegment(ctx, hx, hy, kx, ky, 4.4, 3.4, pal.furMid, pal.furLight, pal.furDark);
      // Leather knee cap
      ctx.beginPath();
      _bbArc(ctx, kx, ky, 3.2, 0, _bbTAU);
      ctx.fillStyle = pal.leatherMid;
      ctx.fill();
      // Wrapped leather shin folding inward across belly
      _bbDrawTaperedSegment(ctx, kx, ky, fx, fy, 3.2, 2.3, pal.leatherMid, pal.leatherLight, pal.leatherDark);
      // Grasping monkey foot
      ctx.fillStyle = pal.handSkin;
      ctx.beginPath();
      _bbArc(ctx, fx, fy, 2.5, 0, _bbTAU);
      ctx.fill();
    }

    // 5. BOTH ARMS WRAPPED SYMMETRICALLY AROUND THE SIDEWAYS KNEES!
    for (var as = -1; as <= 1; as += 2) {
      var sx = as * 9.2;
      var sy = -41.5;
      var ex = as * (14.5 + wf * 2.5);
      var ey = -31.5;
      var hnx = as * 10.2;
      var hny = -21.5;
      _bbDrawTaperedSegment(ctx, sx, sy, ex, ey, 3.7, 2.9, pal.ivoryMid, pal.ivoryBright, pal.ivoryShadow);
      _bbDrawTaperedSegment(ctx, ex, ey, hnx, hny, 3.0, 2.4, pal.leatherMid, pal.leatherLight, pal.leatherDark);
      // Gold bracer cuff
      ctx.strokeStyle = pal.goldBright;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hnx - as * 1.5, hny - 2.2);
      ctx.lineTo(hnx + as * 1.5, hny + 0.8);
      ctx.stroke();
      // Monkey hand gripping knee
      ctx.fillStyle = pal.handSkin;
      ctx.beginPath();
      _bbArc(ctx, hnx, hny, 2.4, 0, _bbTAU);
      ctx.fill();
    }

    // 6. FRONT-FACING SYMMETRICAL HOOD & BOTH GLOWING EYES!
    _bbDrawFrontFacingHead(ctx, 0, -49.5, pal, time, eagleVision);
  }

  /**
   * CORK: DIAGONAL LONG FULLY-EXTENDED TWISTING LAYOUT!
   * Arms crossed tightly over chest, long straight locked legs, rapid 2.5D scaleX twist
   * shimmer alternating bright ivory front chest & swirling crimson back cape + 180° glint!
   */
  function _bbDrawCorkTwistingLayout(ctx, pose, pal, time, eagleVision) {
    var scaleX = pose.twistScaleX || 1;
    var isBack = !!pose.backView;
    var glint = _bbClamp(pose.twistGlint || 0, 0, 1);

    ctx.save();
    ctx.translate(0, -31);
    ctx.scale(scaleX, 1);

    // 1. LONG FULLY-EXTENDED STRAIGHT LEGS (aerodynamic torpedo — ZERO tuck!)
    for (var ls = -1; ls <= 1; ls += 2) {
      var hipX = ls * 3.4;
      var kneeX = ls * 2.6;
      var footX = ls * 1.8;
      // Long straight muscular thigh
      _bbDrawTaperedSegment(ctx, hipX, 3.5, kneeX, 17.5, 4.3, 3.2, isBack ? pal.furDark : pal.furMid, pal.furLight, pal.furDark);
      // Leather knee guard
      ctx.beginPath();
      _bbArc(ctx, kneeX, 17.5, 2.9, 0, _bbTAU);
      ctx.fillStyle = pal.leatherMid;
      ctx.fill();
      // Long straight wrapped shin all the way to pointed foot!
      _bbDrawTaperedSegment(ctx, kneeX, 17.5, footX, 31.5, 3.1, 2.1, pal.leatherMid, pal.leatherLight, pal.leatherDark);
      // Pointed outstretched primate foot
      ctx.fillStyle = pal.handSkin;
      ctx.beginPath();
      ctx.ellipse(footX, 33.8, 2.4, 4.0, 0, 0, _bbTAU);
      ctx.fill();
    }

    if (isBack) {
      // BACK HALF OF 180° TWIST: DEEP CRIMSON-LINED SWIRLING BACK CAPE + HOOD BACK!
      var swirl = Math.sin(time * 22) * 3.5;
      // Swirling bright crimson cape interior
      ctx.beginPath();
      ctx.moveTo(-9.5, -13);
      ctx.quadraticCurveTo(-15.5 + swirl, 4, -10.5 + swirl, 20);
      ctx.lineTo(10.5 + swirl, 18);
      ctx.quadraticCurveTo(15.5 + swirl, 2, 9.5, -13);
      ctx.closePath();
      ctx.fillStyle = pal.crimsonBright;
      ctx.fill();

      // Flowing ivory cape back panel with gold trim
      ctx.beginPath();
      ctx.moveTo(-8.5, -13.5);
      ctx.quadraticCurveTo(-11.0 + swirl * 0.6, 2, -7.2 + swirl * 0.7, 16.5);
      ctx.lineTo(7.2 + swirl * 0.7, 15.5);
      ctx.quadraticCurveTo(11.0 + swirl * 0.6, 1, 8.5, -13.5);
      ctx.closePath();
      var bkGrad = ctx.createLinearGradient(-8, -13, 8, 16);
      bkGrad.addColorStop(0, pal.ivoryBright);
      bkGrad.addColorStop(0.55, pal.ivoryMid);
      bkGrad.addColorStop(1, pal.crimsonMid);
      ctx.fillStyle = bkGrad;
      ctx.fill();

      ctx.strokeStyle = pal.goldBright;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Shoulder mane across upper back
      ctx.fillStyle = pal.maneDark;
      ctx.beginPath();
      ctx.ellipse(0, -13.5, 10.5, 4.2, 0, 0, _bbTAU);
      ctx.fill();

      // Back-facing pointed hood
      _bbDrawBackFacingHead(ctx, 0, -21.0, pal, time, eagleVision);
    } else {
      // FRONT HALF OF 180° TWIST: BRIGHT IVORY CHEST + ARMS CROSSED TIGHTLY OVER CHEST!
      ctx.beginPath();
      ctx.moveTo(-9.0, -13.5);
      ctx.lineTo(9.0, -13.5);
      ctx.lineTo(6.5, 5.5);
      ctx.lineTo(-6.5, 5.5);
      ctx.closePath();
      var frGrad = ctx.createLinearGradient(-9, -13, 9, 5);
      frGrad.addColorStop(0, pal.ivoryBright);
      frGrad.addColorStop(0.6, pal.ivoryMid);
      frGrad.addColorStop(1, pal.ivoryShadow);
      ctx.fillStyle = frGrad;
      ctx.fill();

      // Crimson waist sash + gleaming brass A-Crest buckle
      ctx.fillStyle = pal.crimsonBright;
      ctx.fillRect(-7.2, 1.5, 14.4, 4.2);
      ctx.fillStyle = pal.goldBright;
      ctx.beginPath();
      ctx.moveTo(0, 0.2);
      ctx.lineTo(3.4, 3.6);
      ctx.lineTo(0, 6.4);
      ctx.lineTo(-3.4, 3.6);
      ctx.closePath();
      ctx.fill();

      // Shoulder mane collar
      ctx.fillStyle = pal.maneMid;
      ctx.beginPath();
      ctx.ellipse(0, -13.5, 10.2, 3.8, 0, 0, _bbTAU);
      ctx.fill();

      // ARMS CROSSED TIGHTLY IN AN X OVER CHEST (aerodynamic trickster wrap!)
      // Arm 1: left shoulder -> right chest rib
      _bbDrawTaperedSegment(ctx, -8.8, -11.5, -10.2, -3.5, 3.4, 2.7, pal.ivoryMid, pal.ivoryBright, pal.ivoryShadow);
      _bbDrawTaperedSegment(ctx, -10.2, -3.5, 6.2, -7.2, 2.9, 2.3, pal.leatherMid, pal.leatherLight, pal.leatherDark);
      // Arm 2: right shoulder -> left chest rib
      _bbDrawTaperedSegment(ctx, 8.8, -11.5, 10.2, -3.0, 3.4, 2.7, pal.ivoryBright, pal.ivoryBright, pal.ivoryShadow);
      _bbDrawTaperedSegment(ctx, 10.2, -3.0, -6.2, -6.5, 2.9, 2.3, pal.leatherMid, pal.goldMid, pal.leatherDark);

      // Gleaming crossed gold bracer bands right on chest X
      ctx.strokeStyle = pal.goldBright;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-4.5, -6.8);
      ctx.lineTo(4.5, -6.8);
      ctx.stroke();

      // Front-facing pointed hood with BOTH glowing eyes!
      _bbDrawFrontFacingHead(ctx, 0, -21.0, pal, time, eagleVision);
    }

    ctx.restore();

    // BLAZING 180° HALF-TWIST GOLDEN-CYAN SHIMMER GLINT FLASH!
    if (glint > 0.08) {
      ctx.save();
      ctx.translate(0, -31);
      ctx.globalCompositeOperation = 'lighter';
      var gH = 34 + glint * 14;
      var gW = 4.5 + glint * 7.0;
      var shGrad = ctx.createLinearGradient(0, -gH, 0, gH);
      shGrad.addColorStop(0, 'rgba(62, 244, 255, 0)');
      shGrad.addColorStop(0.35, 'rgba(62, 244, 255, ' + (glint * 0.72).toFixed(3) + ')');
      shGrad.addColorStop(0.5, 'rgba(255, 242, 168, ' + (glint * 0.95).toFixed(3) + ')');
      shGrad.addColorStop(0.65, 'rgba(255, 212, 71, ' + (glint * 0.72).toFixed(3) + ')');
      shGrad.addColorStop(1, 'rgba(255, 212, 71, 0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.moveTo(0, -gH);
      ctx.quadraticCurveTo(gW, 0, 0, gH);
      ctx.quadraticCurveTo(-gW, 0, 0, -gH);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * REVERSE VAULT: 180° BACK-TO-CAMERA TORSO, FLOWING BACK CAPE & HOOD BACK!
   * Drawn cleanly over the planted hands and sweeping overhead helicopter legs.
   */
  function _bbDrawBackReverseTorsoAndHead(ctx, pose, pal, time, eagleVision) {
    var hx = pose.hipX;
    var hy = pose.hipY;
    var sx = pose.shX;
    var sy = pose.shY;
    var swirl = Math.sin(time * 15) * 4.2;

    // 1. Wide Flowing BACK CAPE billowing off shoulders (iconic white outer + vibrant crimson inner!)
    ctx.save();
    // Crimson inner cape flare peeking wide along edges
    ctx.beginPath();
    ctx.moveTo(sx - 11.5, sy + 1);
    ctx.quadraticCurveTo(hx - 18.5 + swirl, hy + 8, hx - 12.5 + swirl, hy + 20);
    ctx.lineTo(hx + 12.5 + swirl, hy + 18);
    ctx.quadraticCurveTo(hx + 18.5 + swirl, hy + 6, sx + 11.5, sy + 1);
    ctx.closePath();
    ctx.fillStyle = pal.crimsonBright;
    ctx.fill();

    // Flowing ivory Assassin back cape draping full torso
    ctx.beginPath();
    ctx.moveTo(sx - 10.5, sy - 1);
    ctx.quadraticCurveTo(hx - 14.5 + swirl * 0.7, hy + 5, hx - 9.5 + swirl * 0.8, hy + 16);
    ctx.lineTo(hx + 0.5 + swirl * 0.7, hy + 11); // Iconic Assassin split-V cape tail!
    ctx.lineTo(hx + 10.5 + swirl * 0.8, hy + 16);
    ctx.quadraticCurveTo(hx + 14.5 + swirl * 0.7, hy + 4, sx + 10.5, sy - 1);
    ctx.closePath();
    var cGrad = ctx.createLinearGradient(sx - 10, sy, hx + 10, hy + 16);
    cGrad.addColorStop(0, pal.ivoryBright);
    cGrad.addColorStop(0.6, pal.ivoryMid);
    cGrad.addColorStop(1, pal.ivoryShadow);
    ctx.fillStyle = cGrad;
    ctx.fill();

    // Gold-filigree hem along the flowing back cape!
    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(hx - 9.5 + swirl * 0.8, hy + 16);
    ctx.lineTo(hx + 0.5 + swirl * 0.7, hy + 11);
    ctx.lineTo(hx + 10.5 + swirl * 0.8, hy + 16);
    ctx.stroke();

    // Crimson waist sash knot across the back
    ctx.strokeStyle = pal.crimsonDark;
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - 7.5, hy + 1);
    ctx.lineTo(hx + 7.5, hy + 1);
    ctx.stroke();

    // Fluffy dark olive-russet baboon shoulder mane across upper back
    ctx.fillStyle = pal.maneDark;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 12.0, 4.8, 0, 0, _bbTAU);
    ctx.fill();
    ctx.fillStyle = pal.maneMid;
    ctx.beginPath();
    ctx.ellipse(sx, sy - 0.5, 9.2, 3.4, 0, 0, _bbTAU);
    ctx.fill();
    ctx.restore();

    // 2. Full 180° BACK-TO-CAMERA Pointed Assassin Hood!
    _bbDrawBackFacingHead(ctx, pose.headX, pose.headY, pal, time, eagleVision);
  }

  /**
   * Draws signature on-character Animus energy auras for Cork, Sideflip, Kong,
   * Reverse, Gainer, Viewpoint Sync, and Perfect Vaults!
   */
  function _bbDrawAura(ctx, px, py, pose, time, eagleVision, pass) {
    if (!pose.auraType || pose.auraIntensity <= 0.04) return;
    var intensity = _bbClamp(pose.auraIntensity, 0, 1);

    ctx.save();
    ctx.translate(px, py - 30 * _bbVISUAL_SCALE);

    if (pose.auraType === 'cork') {
      var twist = pose.yaw || time * 12;

      if (pass === 'behind') {
        // Subtle dark obsidian backing halo so white Assassin hood & body pop razor-sharp against bright VFX helix!
        var bgR = 30 * _bbVISUAL_SCALE;
        var bgGrad = ctx.createRadialGradient(0, 0, bgR * 0.15, 0, 0, bgR);
        bgGrad.addColorStop(0, 'rgba(8, 12, 22, ' + (0.50 * intensity) + ')');
        bgGrad.addColorStop(0.65, 'rgba(8, 14, 28, ' + (0.24 * intensity) + ')');
        bgGrad.addColorStop(1, 'rgba(8, 14, 28, 0)');
        ctx.fillStyle = bgGrad;
        ctx.beginPath();
        _bbArc(ctx, 0, 0, bgR, 0, _bbTAU);
        ctx.fill();

        // HUGE twin helical cyan + gold DNA rings framing BEHIND the corkscrewing baboon
        ctx.globalCompositeOperation = 'lighter';
        for (var ring = 0; ring < 2; ring++) {
          var rPhase = twist + ring * _bbPI;
          ctx.save();
          ctx.rotate(pose.bodyRot * 0.5 + (ring === 0 ? 0.35 : -0.35));
          ctx.beginPath();
          for (var s = 0; s <= 20; s++) {
            var frac = s / 20;
            var ang = rPhase + frac * _bbTAU * 1.2;
            var hx = Math.cos(ang) * (26 + ring * 5.5) * _bbVISUAL_SCALE;
            var hy = ((frac - 0.5) * 56 + Math.sin(ang) * 6) * _bbVISUAL_SCALE;
            if (s === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.strokeStyle = ring === 0
            ? 'rgba(40, 243, 255, ' + (0.72 * intensity) + ')'
            : 'rgba(255, 212, 71, ' + (0.68 * intensity) + ')';
          ctx.lineWidth = ring === 0 ? 3.0 : 2.5;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // Crisp outer-perimeter Animus Geometric Diamonds framing the twisting rocket!
        ctx.globalCompositeOperation = 'lighter';
        for (var d = 0; d < 6; d++) {
          var da = twist * 1.5 + d * (_bbTAU / 6);
          var dr = (31 + Math.sin(time * 16 + d) * 4.5) * _bbVISUAL_SCALE;
          var dx = Math.cos(da) * dr;
          var dy = Math.sin(da) * dr * 0.72;
          ctx.fillStyle = d % 2 === 0
            ? 'rgba(40, 243, 255, ' + (0.90 * intensity) + ')'
            : 'rgba(255, 224, 96, ' + (0.90 * intensity) + ')';
          ctx.beginPath();
          ctx.moveTo(dx, dy - 4.2);
          ctx.lineTo(dx + 3.0, dy);
          ctx.lineTo(dx, dy + 4.2);
          ctx.lineTo(dx - 3.0, dy);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (pose.auraType === 'sideflip') {
      // TWIN OPPOSING CROSS-VORTEX WIND RINGS around the front-facing rolling Sideflip!
      ctx.globalCompositeOperation = 'lighter';
      var spinA = pose.bodyRot * 1.4;
      var rx = 28 * _bbVISUAL_SCALE;
      var ry = 11 * _bbVISUAL_SCALE;
      if (pass === 'behind') {
        ctx.save();
        ctx.rotate(0.55 + spinA * 0.25);
        ctx.strokeStyle = 'rgba(60, 242, 216, ' + (0.68 * intensity) + ')';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, _bbTAU);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.rotate(-0.55 - spinA * 0.25);
        ctx.strokeStyle = 'rgba(255, 224, 112, ' + (0.66 * intensity) + ')';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 0.94, ry * 0.9, 0, 0.2, _bbPI * 1.35);
        ctx.stroke();
        ctx.restore();
      }
    } else if (pose.auraType === 'kong' && pass === 'behind') {
      // Emerald-Gold Superman catapult launch halo!
      ctx.globalCompositeOperation = 'lighter';
      var kr = (24 + intensity * 8) * _bbVISUAL_SCALE;
      ctx.strokeStyle = 'rgba(30, 240, 138, ' + (0.58 * intensity) + ')';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      _bbArc(ctx, 0, -2, kr, -_bbPI * 0.78, _bbPI * 0.12);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 216, 77, ' + (0.52 * intensity) + ')';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      _bbArc(ctx, 0, -2, kr * 0.78, -_bbPI * 0.65, _bbPI * 0.2);
      ctx.stroke();
    } else if (pose.auraType === 'reverse' && pass === 'behind') {
      // Swirling Crimson-Amber Vertical Pirouette Ribbon Halo!
      ctx.globalCompositeOperation = 'lighter';
      var rvR = 26 * _bbVISUAL_SCALE;
      ctx.save();
      ctx.rotate(time * 8);
      ctx.strokeStyle = 'rgba(232, 41, 72, ' + (0.68 * intensity) + ')';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, rvR, rvR * 0.42, 0.25, 0, _bbPI * 1.55);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 170, 51, ' + (0.62 * intensity) + ')';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, -8, rvR * 0.85, rvR * 0.36, -0.35, _bbPI * 0.3, _bbPI * 1.8);
      ctx.stroke();
      ctx.restore();
    } else if (pose.auraType === 'gainer' && pass === 'behind') {
      // Wide Fiery Crimson-Gold Crescent Plume behind the arched Moon-Kick!
      ctx.globalCompositeOperation = 'lighter';
      var gr = (30 + intensity * 7) * _bbVISUAL_SCALE;
      ctx.save();
      ctx.rotate(pose.bodyRot * 0.65);
      ctx.strokeStyle = 'rgba(255, 42, 60, ' + (0.64 * intensity) + ')';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      _bbArc(ctx, 0, 0, gr, -_bbPI * 0.85, _bbPI * 0.35);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 208, 66, ' + (0.72 * intensity) + ')';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      _bbArc(ctx, 0, 0, gr * 0.86, -_bbPI * 0.78, _bbPI * 0.28);
      ctx.stroke();
      ctx.restore();
    } else if (pose.auraType === 'sync' && pass === 'behind') {
      // Subtle Animus Synchronization / Leap of Faith golden-cyan halo
      ctx.globalCompositeOperation = 'lighter';
      var r = (25 + Math.sin(time * 4.5) * 3.5) * _bbVISUAL_SCALE;
      ctx.strokeStyle = eagleVision > 0.3
        ? 'rgba(76, 247, 255, ' + (0.40 * intensity) + ')'
        : 'rgba(252, 226, 149, ' + (0.38 * intensity) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      _bbArc(ctx, 0, -4, r, 0, _bbTAU);
      ctx.stroke();

      // Subtle Animus triangle pulse
      ctx.beginPath();
      ctx.moveTo(0, -4 - r * 0.92);
      ctx.lineTo(r * 0.82, -4 + r * 0.56);
      ctx.lineTo(-r * 0.82, -4 + r * 0.56);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(76, 247, 255, ' + (0.26 * intensity) + ')';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    } else if (pose.auraType === 'vault' && pass === 'behind') {
      // Crisp Golden Perfect-Vault rim spark
      ctx.globalCompositeOperation = 'lighter';
      var vr = (21 + intensity * 6) * _bbVISUAL_SCALE;
      ctx.strokeStyle = 'rgba(255, 228, 132, ' + (0.48 * intensity) + ')';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      _bbArc(ctx, 0, 2, vr, -_bbPI * 0.85, -_bbPI * 0.15);
      ctx.stroke();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // BC.BaboonRenderer Class
  // ---------------------------------------------------------------------------

  function BaboonRenderer() {
    this._initialized = false;
    this._time = 0;
    this._pose = _bbCreatePose();
    this._ikLegNear = { jx: 0, jy: 0, ex: 0, ey: 0 };
    this._ikLegFar = { jx: 0, jy: 0, ex: 0, ey: 0 };
    this._ikArmNear = { jx: 0, jy: 0, ex: 0, ey: 0 };
    this._ikArmFar = { jx: 0, jy: 0, ex: 0, ey: 0 };

    // Verlet / spring chains scaled to match 1.22x visual hero scale:
    // - 6-segment bold broken-arch baboon tail (7 points)
    // - Cropped agile Assassin shoulder mantle cape (6 points — never hides hunched back or arched tail!)
    // - Primary & secondary flowing crimson waist sashes
    this.tail = _bbCreateChain(7, 7.2 * _bbVISUAL_SCALE, 0, -20 * _bbVISUAL_SCALE, -0.5, -0.85);
    this.cape = _bbCreateChain(6, 5.4 * _bbVISUAL_SCALE, 0, -36 * _bbVISUAL_SCALE, -1, 0.22);
    this.sashA = _bbCreateChain(7, 6.7 * _bbVISUAL_SCALE, 0, -20 * _bbVISUAL_SCALE, -1, 0.35);
    this.sashB = _bbCreateChain(5, 5.8 * _bbVISUAL_SCALE, 0, -20 * _bbVISUAL_SCALE, -0.8, 0.55);
  }

  BaboonRenderer.prototype.reset = function (x, y) {
    var rx = isFinite(x) ? x : 0;
    var ry = isFinite(y) ? y : 0;
    _bbSnapChain(this.tail, rx - 5, ry - 20 * _bbVISUAL_SCALE, -0.5, -0.85);
    _bbSnapChain(this.cape, rx - 3, ry - 36 * _bbVISUAL_SCALE, -0.9, 0.30);
    _bbSnapChain(this.sashA, rx - 3, ry - 20 * _bbVISUAL_SCALE, -0.85, 0.45);
    _bbSnapChain(this.sashB, rx + 1, ry - 19 * _bbVISUAL_SCALE, -0.7, 0.6);
    this._initialized = true;
  };

  BaboonRenderer.prototype._getAnchorsWorld = function (player, pose) {
    var px = isFinite(player.x) ? player.x : 0;
    var py = isFinite(player.y) ? player.y : 0;
    var facing = player.facing < 0 ? -1 : 1;
    var sqX = player.squashX || 1;
    var sqY = player.squashY || 1;

    return {
      tail: _bbLocalToWorld(
        pose.tailAnchorX,
        pose.tailAnchorY,
        px,
        py,
        facing,
        sqX,
        sqY,
        pose.pivotX,
        pose.pivotY,
        pose.bodyRot
      ),
      cape: _bbLocalToWorld(
        pose.shX - 3.5,
        pose.shY - 1.5,
        px,
        py,
        facing,
        sqX,
        sqY,
        pose.pivotX,
        pose.pivotY,
        pose.bodyRot
      ),
      sashA: _bbLocalToWorld(
        pose.hipX - 2.5,
        pose.hipY - 1.5,
        px,
        py,
        facing,
        sqX,
        sqY,
        pose.pivotX,
        pose.pivotY,
        pose.bodyRot
      ),
      sashB: _bbLocalToWorld(
        pose.hipX + 1.2,
        pose.hipY - 1.2,
        px,
        py,
        facing,
        sqX,
        sqY,
        pose.pivotX,
        pose.pivotY,
        pose.bodyRot
      )
    };
  };

  BaboonRenderer.prototype.update = function (player, dt, wind) {
    if (!player) return;
    var safeDt = _bbClamp(isFinite(dt) ? dt : 0.016, 0.001, 0.05);
    this._time += safeDt;

    var px = isFinite(player.x) ? player.x : 0;
    var py = isFinite(player.y) ? player.y : 0;
    var vx = isFinite(player.vx) ? player.vx : 0;
    var vy = isFinite(player.vy) ? player.vy : 0;
    var facing = player.facing < 0 ? -1 : 1;
    var state = player.state || 'idle';
    var p = _bbClamp(player.moveProgress || 0, 0, 1);

    if (!this._initialized) {
      this.reset(px, py);
    }

    var pose = _bbComputePose(player, this._time, this._pose);
    var anchors = this._getAnchorsWorld(player, pose);

    // Dynamic wind anchored gracefully behind the Assassin + rich perpendicular S-wave ripple!
    var baseWind = isFinite(wind) ? _bbClamp(wind, -65, 65) : 25;
    var airWindX = -facing * 78 + baseWind * 0.28 - vx * 0.46;
    var airWindY = -vy * 0.18;
    var flareX = 0;
    var flareY = 0;
    var swirl = 0;
    var waveAmp = 145;
    var waveFreq = 7.8;
    var clothGrav = 265;

    if (state === 'synchronize') {
      // Dramatic high-altitude temple wind billowing the Assassin cape & crimson sash in wide S-waves!
      airWindX = -facing * (240 + Math.sin(this._time * 2.1) * 75);
      airWindY = -50 + Math.cos(this._time * 3.4) * 35;
      waveAmp = 240;
      waveFreq = 10.0;
      clothGrav = 135;
    } else if (state === 'leap_of_faith') {
      // Cape & sash streaming skyward in the Eagle Dive with dramatic silk whip!
      airWindX = -facing * 95 - vx * 0.35;
      airWindY = -430;
      waveAmp = 260;
      waveFreq = 14.0;
      clothGrav = 95;
    } else if (state === 'sideflip' || state === 'cork') {
      // Radial centrifugal S-flare during barrel-tuck & corkscrew!
      swirl = state === 'cork' ? 40 * facing : 34 * facing;
      flareX = Math.cos(p * _bbTAU) * 185 * facing;
      flareY = Math.sin(p * _bbTAU) * 160 - 65;
      waveAmp = 215;
      waveFreq = 11.5;
      clothGrav = 155;
    } else if (state === 'reverse') {
      // Bold S-ribbon crimson sash sweep during 360 backward vault!
      swirl = -40 * facing;
      flareX = Math.sin(p * _bbTAU) * 230 * facing;
      flareY = -125 * Math.sin(p * _bbPI);
      waveAmp = 245;
      waveFreq = 12.0;
      clothGrav = 165;
    } else if (state === 'gainer') {
      // Unfurls like flowing crescent wings!
      swirl = -28 * facing;
      flareX = -facing * 165;
      flareY = -140 * Math.sin(p * _bbPI);
      waveAmp = 230;
      waveFreq = 11.0;
      clothGrav = 155;
    } else if (state === 'kong' || state === 'thief') {
      // Fluid sinuous speed-whip trailing cleanly behind the horizontal dive!
      airWindX = -facing * 225 - vx * 0.52;
      airWindY = -38;
      waveAmp = 235;
      waveFreq = 12.8;
      clothGrav = 175;
    } else if (state === 'backflip' || state === 'frontflip') {
      swirl = (state === 'backflip' ? -28 : 28) * facing;
      waveAmp = 205;
      waveFreq = 11.0;
      clothGrav = 180;
    } else if (state === 'run' || state === 'sprint') {
      waveAmp = state === 'sprint' ? 210 : 175;
      waveFreq = state === 'sprint' ? 11.5 : 9.2;
      clothGrav = 210;
    }

    // Step Assassin Hood Cape
    _bbStepClothChain(this.cape, anchors.cape.x, anchors.cape.y, safeDt, {
      damping: 0.90,
      gravity: clothGrav,
      windX: airWindX * 1.12,
      windY: airWindY,
      waveAmp: waveAmp,
      waveFreq: waveFreq,
      time: this._time,
      phase: 0.0,
      flareX: flareX,
      flareY: flareY,
      swirl: swirl,
      snapDirX: -facing,
      snapDirY: 0.3
    });

    // Step Primary Crimson Waist Sash (carves fluid S-ribbons!)
    _bbStepClothChain(this.sashA, anchors.sashA.x, anchors.sashA.y, safeDt, {
      damping: 0.91,
      gravity: clothGrav * 0.9,
      windX: airWindX * 1.22,
      windY: airWindY + 12,
      waveAmp: waveAmp * 1.18,
      waveFreq: waveFreq * 1.12,
      time: this._time,
      phase: 1.7,
      flareX: flareX * 1.22,
      flareY: flareY * 1.1,
      swirl: swirl * 1.25,
      snapDirX: -facing,
      snapDirY: 0.38
    });

    // Step Secondary Crimson Sash Tail
    _bbStepClothChain(this.sashB, anchors.sashB.x, anchors.sashB.y, safeDt, {
      damping: 0.89,
      gravity: clothGrav * 1.04,
      windX: airWindX * 0.92,
      windY: airWindY + 22,
      waveAmp: waveAmp * 0.95,
      waveFreq: waveFreq * 1.25,
      time: this._time,
      phase: 3.1,
      flareX: flareX * 0.8,
      flareY: flareY * 0.8,
      swirl: swirl * 0.9,
      snapDirX: -facing * 0.8,
      snapDirY: 0.52
    });

    // Step 6-Segment Muscular Curved Baboon Tail
    _bbStepTailChain(this.tail, anchors.tail.x, anchors.tail.y, safeDt, {
      facing: facing,
      state: state,
      time: this._time,
      moveProgress: p,
      speedRatio: _bbClamp(player.speedRatio || 0, 0, 1.4),
      bodyRot: pose.bodyRot
    });
  };

  BaboonRenderer.prototype.draw = function (ctx, player, time, eagleVision) {
    if (!ctx || !player) return;

    var px = isFinite(player.x) ? player.x : 0;
    var py = isFinite(player.y) ? player.y : 0;
    var facing = player.facing < 0 ? -1 : 1;
    var sqX = isFinite(player.squashX) && player.squashX > 0.1 ? player.squashX : 1;
    var sqY = isFinite(player.squashY) && player.squashY > 0.1 ? player.squashY : 1;
    var t = isFinite(time) ? time : this._time;
    var ev = _bbClamp(isFinite(eagleVision) ? eagleVision : 0, 0, 1);

    if (!this._initialized) {
      this.reset(px, py);
    }

    var pal = _bbComputePalette(ev);
    var pose = _bbComputePose(player, t, this._pose);

    // Invulnerability / Desync Animus holographic flicker
    var invuln = player.invulnTimer || 0;
    var invulnAlpha = 1;
    if (invuln > 0) {
      invulnAlpha = 0.52 + 0.48 * Math.sin(t * 36);
    }

    ctx.save();
    if (invulnAlpha < 0.99) {
      ctx.globalAlpha *= invulnAlpha;
    }

    // 1. Subtle Grounded Contact Shadow (anchored at feet py, scaled with _bbVISUAL_SCALE)
    if (player.grounded) {
      ctx.save();
      ctx.fillStyle = ev > 0.35 ? 'rgba(6, 14, 34, 0.48)' : 'rgba(18, 13, 8, 0.38)';
      ctx.beginPath();
      ctx.ellipse(px, py + 1.0, 15.5 * sqX * _bbVISUAL_SCALE, 3.8 * _bbVISUAL_SCALE, 0, 0, _bbTAU);
      ctx.fill();
      ctx.restore();
    }

    // 1b. Behind-body Animus Energy Aura (keeps Cork baboon hood & silhouette razor-sharp in foreground!)
    _bbDrawAura(ctx, px, py, pose, t, ev, 'behind');

    // 2. WORLD-SPACE CROPPED ASSASSIN SHOULDER MANTLE & BACK CRIMSON SASH (behind body, leaves mane & arched tail clear!)
    _bbDrawClothRibbon(
      ctx,
      this.cape,
      3.5,
      1.2,
      pal.ivoryMid,
      pal.crimsonMid, // Iconic crimson inner cape lining!
      pal.goldMid,
      false,
      t,
      0.0
    );

    _bbDrawClothRibbon(
      ctx,
      this.sashB,
      2.3,
      1.1,
      pal.crimsonMid,
      pal.crimsonDark,
      null,
      true,
      t,
      2.2
    );

    // 3. WORLD-SPACE 6-SEGMENT CURVED BABOON TAIL
    // During back-facing Reverse or back-half of Cork twist, layer tail in front of back cape!
    var yawCos = Math.cos(pose.yaw || 0);
    var swapDepth = (yawCos < 0) || !!pose.backView;
    if (!swapDepth) {
      _bbDrawBaboonTail(ctx, this.tail, pal);
    }

    // 4. ARTICULATED BABOON ASSASSIN BODY (1.22x visual hero scale anchored at feet (px, py)!)
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(facing * sqX * _bbVISUAL_SCALE, sqY * _bbVISUAL_SCALE);
    ctx.translate(pose.pivotX, pose.pivotY);
    ctx.rotate(pose.bodyRot);
    ctx.translate(-pose.pivotX, -pose.pivotY);

    if (pose.viewMode === 'front_sideflip') {
      // SIDEFLIP: 100% FRONT-FACING TOWARD CAMERA with symmetrical pointed hood, BOTH glowing eyes & flaring cape wings!
      _bbDrawSideflipFrontFacing(ctx, pose, pal, t, ev);
    } else if (pose.viewMode === 'cork_twist') {
      // CORK: LONG FULLY-EXTENDED TWISTING LAYOUT with arms crossed over chest & rapid 2.5D scaleX front/back shimmer!
      _bbDrawCorkTwistingLayout(ctx, pose, pal, t, ev);
    } else {
      // Compute analytical 2-bone IK for all 4 limbs (profile & back_reverse modes)
      var hipSep = pose.viewMode === 'back_reverse' ? 8.5 : Math.sin(pose.yaw || 0) * 3.8;
      var shSep = pose.viewMode === 'back_reverse' ? 11.5 : Math.sin(pose.yaw || 0) * 5.2;

      var hipNearX = pose.hipX + hipSep * 0.5;
      var hipFarX = pose.hipX - hipSep * 0.5;
      var shNearX = pose.shX + shSep * 0.6;
      var shFarX = pose.shX - shSep * 0.6;

      _bbSolveIK(
        hipNearX,
        pose.hipY,
        pose.footNearX,
        pose.footNearY,
        _bbTHIGH,
        _bbSHIN,
        pose.kneeNearBend,
        this._ikLegNear
      );
      _bbSolveIK(
        hipFarX,
        pose.hipY,
        pose.footFarX,
        pose.footFarY,
        _bbTHIGH,
        _bbSHIN,
        pose.kneeFarBend,
        this._ikLegFar
      );
      _bbSolveIK(
        shNearX,
        pose.shY,
        pose.handNearX,
        pose.handNearY,
        _bbUARM,
        _bbFARM,
        pose.elbowNearBend,
        this._ikArmNear
      );
      _bbSolveIK(
        shFarX,
        pose.shY,
        pose.handFarX,
        pose.handFarY,
        _bbUARM,
        _bbFARM,
        pose.elbowFarBend,
        this._ikArmFar
      );

      if (pose.viewMode === 'back_reverse') {
        // REVERSE VAULT: 180° BACK-TO-CAMERA pirouette showing full flowing back cape & hood back + helicopter leg sweep!
        _bbDrawArm(ctx, shFarX, pose.shY, this._ikArmFar, pal, true, pose.bracerGlintFar);
        _bbDrawArm(ctx, shNearX, pose.shY, this._ikArmNear, pal, false, pose.bracerGlintNear);
        _bbDrawLeg(ctx, hipFarX, pose.hipY, this._ikLegFar, pal, true);
        _bbDrawLeg(ctx, hipNearX, pose.hipY, this._ikLegNear, pal, false);
        _bbDrawBackReverseTorsoAndHead(ctx, pose, pal, t, ev);
      } else {
        // Standard profile mode (with billowing eagle-wing cape flare for Gainer!)
        if (player.state === 'gainer' && pose.wingFlare > 0.1) {
          var gw = pose.wingFlare;
          var gWave = Math.sin(t * 14) * 3.0;
          ctx.save();
          // Dramatic crimson-lined soaring cape billowing beneath the arched Moon-Kick backbend!
          ctx.beginPath();
          ctx.moveTo(pose.shX - 2, pose.shY + 2);
          ctx.quadraticCurveTo(pose.hipX - 24 * gw, pose.hipY + 18 * gw + gWave, pose.hipX - 30 * gw, pose.hipY - 4 + gWave);
          ctx.quadraticCurveTo(pose.hipX - 10, pose.hipY + 12 * gw, pose.hipX + 8 * gw, pose.hipY + 14 * gw);
          ctx.closePath();
          ctx.fillStyle = pal.crimsonBright;
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(pose.shX - 1, pose.shY + 1);
          ctx.quadraticCurveTo(pose.hipX - 21 * gw, pose.hipY + 13 * gw + gWave * 0.7, pose.hipX - 26 * gw, pose.hipY - 7 + gWave * 0.7);
          ctx.quadraticCurveTo(pose.hipX - 8, pose.hipY + 8 * gw, pose.hipX + 5 * gw, pose.hipY + 9 * gw);
          ctx.closePath();
          ctx.fillStyle = pal.ivoryBright;
          ctx.fill();
          ctx.strokeStyle = pal.goldBright;
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.restore();
        }

        // 2.5D Depth-Swapping Layer Order
        var backLegIK = swapDepth ? this._ikLegNear : this._ikLegFar;
        var frontLegIK = swapDepth ? this._ikLegFar : this._ikLegNear;
        var backHipX = swapDepth ? hipNearX : hipFarX;
        var frontHipX = swapDepth ? hipFarX : hipNearX;

        var backArmIK = swapDepth ? this._ikArmNear : this._ikArmFar;
        var frontArmIK = swapDepth ? this._ikArmFar : this._ikArmNear;
        var backShX = swapDepth ? shNearX : shFarX;
        var frontShX = swapDepth ? shFarX : shNearX;
        var backGlint = swapDepth ? pose.bracerGlintNear : pose.bracerGlintFar;
        var frontGlint = swapDepth ? pose.bracerGlintFar : pose.bracerGlintNear;

        // Layer A: Back Split Coattail
        _bbDrawTorsoAndTunic(ctx, pose, pal, t, true);

        // Layer B: Far-side Arm & Leg (depth-darkened)
        _bbDrawArm(ctx, backShX, pose.shY, backArmIK, pal, true, backGlint);
        _bbDrawLeg(ctx, backHipX, pose.hipY, backLegIK, pal, true);

        // Layer C: Torso, Layered Ivory Tunic, Leather Bandolier, Brass Buckle, Shoulder Mane
        _bbDrawTorsoAndTunic(ctx, pose, pal, t, false);

        // Layer D: Expressive Baboon Head & Pointed Eagle-Beak Ivory Hood
        _bbDrawBaboonHeadAndHood(ctx, pose, pal, t, ev);

        // Layer E: Near-side Leg (full lighting, wrapped greave, opposable toe)
        _bbDrawLeg(ctx, frontHipX, pose.hipY, frontLegIK, pal, false);

        // Layer F: Near-side Arm (full lighting, leather bracer + gold plates + vault glint!)
        _bbDrawArm(ctx, frontShX, pose.shY, frontArmIK, pal, false, frontGlint);
      }
    }

    ctx.restore();

    // If twisted backward in 2.5D, draw tail on top for authentic helical wrap!
    if (swapDepth) {
      _bbDrawBaboonTail(ctx, this.tail, pal);
    }

    // 5. WORLD-SPACE PRIMARY FLOWING CRIMSON WAIST SASH (carves fluid S-ribbons!)
    _bbDrawClothRibbon(
      ctx,
      this.sashA,
      3.0,
      1.5,
      pal.crimsonBright,
      pal.crimsonDark,
      pal.goldBright,
      true,
      t,
      1.1
    );

    // 6. Outer-perimeter Foreground Animus Diamond Sparks (frames Cork without obscuring face/hood!)
    _bbDrawAura(ctx, px, py, pose, t, ev, 'front');

    ctx.restore();
  };

  BC.BaboonRenderer = BaboonRenderer;

  // ---------------------------------------------------------------------------
  // BC.BaboonSprites — Custom Crisp Inline SVG Generator (ZERO EMOJIS!)
  // ---------------------------------------------------------------------------

  var _bbMOVE_SVGS = {
    // 1. Backflip: Coiled backward tucked somersault + sweeping counterclockwise arrow
    backflip:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
      '<path d="M23.5 9.5A9.5 9.5 0 0 0 8 9.2" stroke="#f6d687" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M7.2 5.4L6.8 10.6L11.8 9.8" stroke="#f6d687" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      // Tucked Assassin baboon silhouette rotating backward
      '<path d="M18.8 12.2L22.5 14.3L19.4 16.3C18.2 14.8 17.5 13.5 18.8 12.2Z" fill="#f8f2e4"/>' +
      '<path d="M13.5 15.2C15.8 13.2 18.5 14.4 18.6 17.3C18.7 20.2 15.5 22.8 12.5 21.8C10.5 21.1 10.2 18.4 12.1 17.2L14.8 18.8L13.5 15.2Z" fill="#f8f2e4"/>' +
      '<path d="M12.2 21.5C9.4 22.5 7.4 20.6 8.2 17.8" stroke="#c92334" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M18.6 20.5C21.2 21.6 23.2 23.6 24.4 26.2" stroke="#e6dcc5" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>' +
      '</svg>',

    // 2. Frontflip: Tight forward tucked somersault + crisp clockwise forward arrow
    frontflip:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
      '<path d="M8.5 10.2A9.5 9.5 0 0 1 24.2 10.8" stroke="#7de8ff" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M24.8 6.8L25.2 12.0L20.2 11.2" stroke="#7de8ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      // Forward tucked hooded silhouette
      '<path d="M19.8 18.8L23.2 20.6L19.2 22.0Z" fill="#f8f2e4"/>' +
      '<path d="M11.6 16.5C13.6 13.6 17.8 13.6 19.6 16.4C21.0 18.6 19.4 22.4 16.2 22.6C13.2 22.8 11.8 20.4 13.5 18.5L16.2 19.2L11.6 16.5Z" fill="#f8f2e4"/>' +
      '<path d="M11.8 16.6C9.2 15.2 7.6 17.4 8.5 20.6" stroke="#c92334" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M9.5 25.5H23.5" stroke="#f6d687" stroke-width="1.4" stroke-linecap="round" opacity="0.5"/>' +
      '</svg>',

    // 3. Sideflip: Frontal 2.5D sideways barrel-tuck with radial spin arrows!
    sideflip:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
      '<path d="M6.8 19.5A10 10 0 0 1 11.5 7.4" stroke="#8ff0e4" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M8.2 6.2L12.6 6.8L10.6 10.8" stroke="#8ff0e4" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M25.2 12.5A10 10 0 0 1 20.5 24.6" stroke="#f6d687" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M23.8 25.8L19.4 25.2L21.4 21.2" stroke="#f6d687" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
      // Frontal sideways barrel-tucked assassin hood & symmetrical hugged knees
      '<path d="M16 9.5L19.2 13.5L16 15.4L12.8 13.5Z" fill="#f8f2e4"/>' +
      '<path d="M11.4 16.2C11.4 14.4 20.6 14.4 20.6 16.2C21.4 19.8 19.2 22.6 16 22.6C12.8 22.6 10.6 19.8 11.4 16.2Z" fill="#f8f2e4"/>' +
      '<path d="M13 18.8H19" stroke="#c92334" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M16 14.2V21.5" stroke="#5b0c17" stroke-width="1.1" opacity="0.6"/>' +
      '</svg>',

    // 4. Kong Vault: Horizontal stretched dive + hands planted on stone block + explosive forward arrow!
    kong:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
      // Vault obstacle block
      '<rect x="10.5" y="19.5" width="10.5" height="8" rx="1.5" fill="#7a6852" stroke="#d6a23e" stroke-width="1.2"/>' +
      // Horizontal stretched baboon body diving across top
      '<path d="M6.2 13.4C9.5 11.8 14.2 11.6 19.6 12.8L23.5 11.2L21.6 14.8C17.5 14.8 12.2 15.4 6.8 16.4Z" fill="#f8f2e4"/>' +
      // Both arms planted straight down onto vault top!
      '<path d="M17.2 13.8L16.8 19.6M14.6 14.2L14.2 19.6" stroke="#f8f2e4" stroke-width="2.1" stroke-linecap="round"/>' +
      // Curved tail & crimson sash trailing behind
      '<path d="M6.4 14.4C4.2 13.2 3.8 10.6 5.6 9.4" stroke="#c92334" stroke-width="1.8" stroke-linecap="round"/>' +
      // Explosive forward launch arrow
      '<path d="M22.5 8.2H27.8M25.4 5.6L28.2 8.2L25.4 10.8" stroke="#75f0a8" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',

    // 5. Reverse Vault: Hand planted on block, legs sweeping high overhead + 360 backward-spin arrow!
    reverse:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
      // Vault obstacle
      '<rect x="11" y="21.5" width="10" height="6.5" rx="1.4" fill="#7a6852" stroke="#d6a23e" stroke-width="1.2"/>' +
      // Planted hand + torso twisting backward while legs sweep high overhead
      '<path d="M16.2 21.4L15.4 15.2L19.2 11.4L14.4 7.6" stroke="#f8f2e4" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M15.4 15.2L10.6 10.2" stroke="#f8f2e4" stroke-width="2.1" stroke-linecap="round"/>' +
      '<path d="M17.5 15.6L21.4 14.6L19.0 17.8Z" fill="#f8f2e4"/>' +
      // Bold crimson S-ribbon + 360 reverse arrow
      '<path d="M8.5 17.5C6.5 12.2 10.5 6.8 17.2 6.2C22.4 5.8 25.8 9.2 25.2 14.2" stroke="#e0395b" stroke-width="1.9" stroke-linecap="round"/>' +
      '<path d="M22.6 12.4L25.2 15.2L27.6 12.0" stroke="#f6d687" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',

    // 6. Gainer: Dramatic moon-kick skyward + laid-out crescent back-arc advancing forward!
    gainer:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
      // Sweeping crimson-gold crescent back-arc
      '<path d="M23.2 23.2A10.5 10.5 0 0 1 9.5 8.5" stroke="#f6a84c" stroke-width="1.9" stroke-linecap="round"/>' +
      '<path d="M6.4 9.6L9.6 7.4L11.2 11.0" stroke="#f6a84c" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
      // Forward momentum vector arrow
      '<path d="M17.5 7.4H26.5M23.8 5.0L26.8 7.4L23.8 9.8" stroke="#f6d687" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      // Open arched Moon-Kick Baboon silhouette (lead leg kicked high!)
      '<path d="M13.5 17.8C15.5 15.6 18.6 14.8 21.8 11.2" stroke="#f8f2e4" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M13.5 17.8C11.2 19.6 9.4 22.6 10.4 25.2" stroke="#f8f2e4" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M13.5 17.8L17.4 20.6L21.5 18.6" stroke="#c92334" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M12.2 14.8L9.5 12.6L13.4 13.0Z" fill="#f8f2e4"/>' +
      '</svg>',

    // 7. Cork: Off-axis twisting body wrapped in shimmering Cyan + Gold DNA Double-Helix Arrow!
    cork:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
      // Diagonal corkscrew assassin silhouette
      '<path d="M19.8 7.6L23.4 9.6L19.4 11.4Z" fill="#f8f2e4"/>' +
      '<path d="M19.2 10.6L12.6 23.4" stroke="#f8f2e4" stroke-width="3.2" stroke-linecap="round"/>' +
      // Twin helical Animus cyan + gold ribbons wrapping around spine!
      '<path d="M9.0 24.5C7.2 19.2 22.8 18.4 21.6 12.8C20.8 9.4 14.4 8.2 11.4 6.8" stroke="#4cf7ff" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M22.4 24.6C24.2 19.2 9.4 17.8 11.2 12.4C12.2 9.2 18.8 7.8 22.5 5.8" stroke="#fce295" stroke-width="1.9" stroke-linecap="round"/>' +
      '<path d="M19.6 4.8L23.4 5.4L21.8 9.0" stroke="#fce295" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',

    // 8. Thief Vault: Sleek legs-first hurdle ahead of hips, trailing hand pushing behind, speed arrow!
    thief:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
      // Low vault rail
      '<rect x="9.5" y="21.5" width="12.5" height="6" rx="1.4" fill="#7a6852" stroke="#d6a23e" stroke-width="1.2"/>' +
      // Upright-reclined torso + BOTH legs shooting cleanly FORWARD ahead of hips!
      '<path d="M11.6 10.4L15.0 11.2L12.6 13.0Z" fill="#f8f2e4"/>' +
      '<path d="M12.4 12.8L14.2 17.6L25.4 16.0" stroke="#f8f2e4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M14.2 17.6L21.8 18.8" stroke="#e6dcc5" stroke-width="2.0" stroke-linecap="round"/>' +
      // Trailing arm reaching behind hip to plant on rail!
      '<path d="M12.6 14.2L10.6 21.4" stroke="#f8f2e4" stroke-width="2.0" stroke-linecap="round"/>' +
      // Crimson sash streaming behind + razor speed arrow
      '<path d="M13.2 17.4C9.5 18.2 6.8 17.2 4.6 15.2" stroke="#c92334" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M18.2 9.2H27.2M24.6 6.8L27.5 9.2L24.6 11.6" stroke="#f8f2e4" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>'
  };

  function _bbGetMoveIconSvg(moveId) {
    if (moveId && _bbMOVE_SVGS[moveId]) {
      return _bbMOVE_SVGS[moveId];
    }
    return _bbMOVE_SVGS.kong;
  }

  var _bbSvgUid = 0;

  /**
   * Intricate Assassin's Creed × Baboon Eagle Crest SVG for the Title Screen & HUD!
   */
  function _bbGetCrestSvg() {
    var uid = ++_bbSvgUid;
    var gGold = 'bcGold_' + uid;
    var gCrim = 'bcCrim_' + uid;
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none">' +
      '<defs>' +
      '<linearGradient id="' + gGold + '" x1="18" y1="8" x2="102" y2="112" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0%" stop-color="#fff0bc"/>' +
      '<stop offset="45%" stop-color="#e0a93f"/>' +
      '<stop offset="100%" stop-color="#7c4e12"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + gCrim + '" x1="60" y1="22" x2="60" y2="96" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0%" stop-color="#d62839"/>' +
      '<stop offset="100%" stop-color="#610c19"/>' +
      '</linearGradient>' +
      '</defs>' +
      // Subtle Mayan-jungle radial canopy laurel ring
      '<path d="M22 86C10 66 13 38 30 22M98 86C110 66 107 38 90 22" stroke="url(#' + gGold + ')" stroke-width="2" stroke-linecap="round" opacity="0.55"/>' +
      '<path d="M16 58L22 52M17 44L25 40M104 58L98 52M103 44L95 40" stroke="url(#' + gGold + ')" stroke-width="1.8" stroke-linecap="round" opacity="0.6"/>' +
      // Crimson inner Assassin diamond shield
      '<path d="M60 22L88 84L60 98L32 84Z" fill="url(#' + gCrim + ')" opacity="0.88"/>' +
      // Iconic Assassin A-Frame Eagle Crest outer blades
      '<path d="M60 8L99 93L84 99L60 44L36 99L21 93Z" fill="url(#' + gGold + ')"/>' +
      // Inner bevel highlight on Assassin crest
      '<path d="M60 15L92 89L86 92L60 34L34 92L28 89Z" fill="#fff3c9" opacity="0.28"/>' +
      // Crossed curved eagle-wing crescent base
      '<path d="M27 83C42 74 78 74 93 83L87 91C73 83 47 83 33 91Z" fill="url(#' + gGold + ')"/>' +
      // Stylized Hooded Baboon Assassin Emblem nestled inside the crest!
      '<path d="M60 46L70 59L66 66L60 62L54 66L50 59Z" fill="#f8f2e4"/>' +
      // Baboon elongated muzzle & fierce amber eyes inside hood
      '<path d="M55 60H65L63 72L60 75L57 72Z" fill="#d6a23e"/>' +
      '<path d="M56 61L59 62.5L56.5 63.5Z M64 61L61 62.5L63.5 63.5Z" fill="#4cf7ff"/>' +
      // Curved Baboon Tail flourish curling beneath the crest apex!
      '<path d="M60 98C60 107 71 109 73 103C74.5 98.5 69 96 66 99" stroke="url(#' + gGold + ')" stroke-width="2.6" stroke-linecap="round"/>' +
      // Crown Animus diamond
      '<path d="M60 2L63.5 6.5L60 11L56.5 6.5Z" fill="#4cf7ff"/>' +
      '</svg>'
    );
  }

  /**
   * Golden Animus Eagle Feather SVG (for relics / collectibles HUD).
   */
  function _bbGetFeatherSvg() {
    var gId = 'bcFeath_' + (++_bbSvgUid);
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
      '<defs>' +
      '<linearGradient id="' + gId + '" x1="5" y1="27" x2="27" y2="4" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0%" stop-color="#b4791b"/>' +
      '<stop offset="52%" stop-color="#f7d57c"/>' +
      '<stop offset="100%" stop-color="#fff8dc"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<path d="M26.5 4.5C19.5 5.2 13.4 9.5 10.2 16.2L13.0 16.5L9.0 19.2C8.3 21.0 7.9 22.8 7.8 24.6C12.2 24.0 16.4 22.2 19.6 19.2L17.2 17.8L21.4 16.8C24.4 13.4 26.2 9.2 26.5 4.5Z" fill="url(#' + gId + ')"/>' +
      '<path d="M5.2 27.6C10.5 21.2 17.2 14.5 24.4 7.4" stroke="#855110" stroke-width="1.5" stroke-linecap="round"/>' +
      '<path d="M25.8 5.2L27.5 3.6" stroke="#4cf7ff" stroke-width="1.4" stroke-linecap="round"/>' +
      '</svg>'
    );
  }

  /**
   * Soaring Eagle Icon SVG (for Eagle Vision & Viewpoints).
   */
  function _bbGetEagleSvg() {
    var gId = 'bcEagle_' + (++_bbSvgUid);
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 32" fill="none">' +
      '<defs>' +
      '<linearGradient id="' + gId + '" x1="20" y1="4" x2="20" y2="28" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0%" stop-color="#fff3c4"/>' +
      '<stop offset="55%" stop-color="#e3ad42"/>' +
      '<stop offset="100%" stop-color="#8b5a14"/>' +
      '</linearGradient>' +
      '</defs>' +
      // Outstretched primary eagle wings with feather tips
      '<path d="M20 13.5C16.2 10.0 9.8 6.4 2.6 5.2L6.8 10.2L3.5 11.4L8.6 14.6L6.0 16.2C10.8 17.2 15.2 17.6 18.2 18.6L20 13.5Z" fill="url(#' + gId + ')"/>' +
      '<path d="M20 13.5C23.8 10.0 30.2 6.4 37.4 5.2L33.2 10.2L36.5 11.4L31.4 14.6L34.0 16.2C29.2 17.2 24.8 17.6 21.8 18.6L20 13.5Z" fill="url(#' + gId + ')"/>' +
      // Keen hooked eagle head & fanned tail feathers
      '<path d="M20 9.0C21.6 9.0 22.8 10.6 22.0 12.6L21.8 19.2L25.4 26.8L20 24.6L14.6 26.8L18.2 19.2L18.0 12.6C17.2 10.6 18.4 9.0 20 9.0Z" fill="#f8f2e4"/>' +
      '<circle cx="20" cy="11.2" r="1.05" fill="#4cf7ff"/>' +
      '</svg>'
    );
  }

  BC.BaboonSprites = {
    getMoveIconSvg: _bbGetMoveIconSvg,
    getCrestSvg: _bbGetCrestSvg,
    getFeatherSvg: _bbGetFeatherSvg,
    getEagleSvg: _bbGetEagleSvg
  };
})(typeof window !== 'undefined' ? window : globalThis);

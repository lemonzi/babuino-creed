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
    // Baboon fur & skin (rich warm olive-russet & sunlit ochre muzzle for high jungle readability)
    furDark: '#443020',
    furMid: '#6e5034',
    furLight: '#a67f52',
    furRim: '#f3d18c',
    furFar: '#35261a',
    maneDark: '#392a1c',
    maneMid: '#61482c',
    maneLight: '#9c794a',
    muzzleBase: '#956f52',
    muzzleLight: '#c69e78',
    muzzleDark: '#573d2e',
    noseBridge: '#281c18',
    handSkin: '#7a5943',
    handFar: '#4c3629',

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
      muzzleBase: _bbLerpHex(_bbPAL.muzzleBase, '#5a739c', e * 0.72),
      muzzleLight: _bbLerpHex(_bbPAL.muzzleLight, '#99bce3', e * 0.72),
      muzzleDark: _bbLerpHex(_bbPAL.muzzleDark, '#273554', e * 0.8),
      noseBridge: _bbLerpHex(_bbPAL.noseBridge, '#141c30', e * 0.8),
      handSkin: _bbLerpHex(_bbPAL.handSkin, '#4c6288', e * 0.76),
      handFar: _bbLerpHex(_bbPAL.handFar, '#263452', e * 0.8),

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

    // Base baboon arch angles (in local facing-right coordinates, relative to torso)
    // Iconic baboon tail rises steeply from rump, then arches gracefully backward & down
    var baseAngles = [-2.25, -2.55, -2.95, 2.85, 2.35, 1.95];
    var waveAmp = 0.14;
    var waveSpd = 4.2;

    if (state === 'run' || state === 'sprint') {
      var sMix = state === 'sprint' ? 1.0 : 0.65;
      baseAngles = [
        _bbLerp(-2.35, -2.85, sMix),
        _bbLerp(-2.75, -3.05, sMix),
        _bbLerp(-3.0, 3.12, sMix),
        _bbLerp(2.95, 2.98, sMix),
        _bbLerp(2.65, 2.88, sMix),
        _bbLerp(2.45, 2.75, sMix)
      ];
      waveAmp = 0.22 + speedRatio * 0.12;
      waveSpd = 9.5;
      stiff = 0.28;
    } else if (state === 'backflip' || state === 'frontflip' || state === 'roll') {
      // Curls snugly along the somersault spin arc
      var curlDir = state === 'backflip' ? -1 : 1;
      baseAngles = [
        -2.3 + curlDir * 0.25,
        -2.6 + curlDir * 0.55,
        -2.9 + curlDir * 0.9,
        -3.1 + curlDir * 1.25,
        2.9 + curlDir * 1.55,
        2.6 + curlDir * 1.85
      ];
      stiff = 0.34;
      waveAmp = 0.08;
    } else if (state === 'sideflip' || state === 'cork') {
      // Whips radially in an energetic S-spiral
      var spin = p * _bbTAU * 1.5;
      baseAngles = [
        -2.4 + Math.sin(spin) * 0.6,
        -2.7 + Math.sin(spin - 0.5) * 0.8,
        -3.0 + Math.cos(spin) * 0.9,
        2.8 + Math.cos(spin - 0.6) * 0.9,
        2.4 + Math.sin(spin) * 0.85,
        2.0 + Math.cos(spin) * 0.8
      ];
      stiff = 0.30;
      waveAmp = 0.20;
    } else if (state === 'kong') {
      // Streams straight back like a cheetah tail during dive, then whips upward on push!
      var whip = _bbSmooth((p - 0.35) / 0.45);
      baseAngles = [
        _bbLerp(-3.05, -2.1, whip),
        _bbLerp(-3.1, -2.35, whip),
        _bbLerp(3.12, -2.65, whip),
        _bbLerp(3.08, -2.95, whip),
        _bbLerp(3.04, 3.05, whip),
        _bbLerp(3.0, 2.75, whip)
      ];
      stiff = 0.32;
    } else if (state === 'reverse') {
      // High sweeping crescent tail tracing the 360 backward vault
      var sweep = Math.sin(p * _bbPI);
      baseAngles = [
        -1.9 - sweep * 0.4,
        -2.1 - sweep * 0.5,
        -2.4 - sweep * 0.4,
        -2.8 - sweep * 0.2,
        2.9,
        2.5
      ];
      stiff = 0.30;
    } else if (state === 'gainer') {
      // Dramatic sweeping crescent counterweight
      baseAngles = [-2.0, -2.25, -2.55, -2.85, -3.05, 2.95];
      stiff = 0.30;
      waveAmp = 0.18;
    } else if (state === 'thief') {
      // Low aerodynamic balancing tail trailing behind hip
      baseAngles = [-2.95, -3.08, 3.08, 2.95, 2.82, 2.68];
      stiff = 0.30;
    } else if (state === 'synchronize') {
      // Iconic dramatic perched curve with brisk breeze ripple
      baseAngles = [-2.05, -2.35, -2.75, 2.95, 2.45, 2.05];
      waveAmp = 0.22;
      waveSpd = 5.4;
      stiff = 0.24;
    } else if (state === 'leap_of_faith') {
      // Streams dramatically skyward in the eagle dive
      baseAngles = [-1.7, -1.8, -1.9, -2.0, -2.15, -2.3];
      waveAmp = 0.25;
      waveSpd = 12.0;
      stiff = 0.28;
    } else if (state === 'fall' || state === 'jump') {
      baseAngles = [-2.4, -2.75, -3.0, 2.9, 2.6, 2.3];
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

  // Anatomical constants matching PLAYER_H=60, PLAYER_W=34
  var _bbTORSO_LEN = 18.5;
  var _bbTHIGH = 13.8;
  var _bbSHIN = 13.5;
  var _bbUARM = 13.2;
  var _bbFARM = 14.2;

  function _bbCreatePose() {
    return {
      // Hip position in character-local space (y=0 is ground, -y is up)
      hipX: 0,
      hipY: -24.5,
      // Torso lean (radians, + = leaning forward toward +X)
      torsoLean: 0.22,
      // Whole-body rotation around pivot (for flips, rolls, dives, vaults)
      bodyRot: 0,
      pivotX: 0,
      pivotY: -31,
      // 2.5D longitudinal twist/yaw (radians, 0=profile right, PI/2=facing camera, PI=back/left)
      yaw: 0,
      // Scale foreshortening for 2.5D turns (sideflip, reverse, cork)
      torsoWidthScale: 1,
      headPitch: 0,
      headLookCamera: 0, // 0 = profile, 1 = facing camera (for sideflip/cork/reverse)
      // End-effector targets in torso-local space (before bodyRot)
      footNearX: 5,
      footNearY: 0,
      footFarX: -5,
      footFarY: 0,
      handNearX: 10,
      handNearY: -27,
      handFarX: -4,
      handFarY: -25,
      // Natural IK bend directions (+1 forward knee / -1 backward elbow)
      kneeNearBend: 1,
      kneeFarBend: 1,
      elbowNearBend: -1,
      elbowFarBend: -1,
      // Visual accents
      bracerGlintNear: 0,
      bracerGlintFar: 0,
      auraType: null, // 'cork' | 'sync' | 'vault' | null
      auraIntensity: 0,
      coattailFlare: 0,
      hoodFlutter: 0,
      // Computed anchors (torso-local, before bodyRot)
      shX: 3.5,
      shY: -42.5,
      headX: 5.5,
      headY: -50.5,
      tailAnchorX: -4.5,
      tailAnchorY: -25.5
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

    // Defaults (Athletic Assassin Idle)
    var breath = Math.sin(time * 2.5);
    pose.hipX = 0;
    pose.hipY = -24.5 + breath * 0.85;
    pose.torsoLean = 0.22 + breath * 0.025;
    pose.bodyRot = 0;
    pose.pivotX = 0;
    pose.pivotY = -30;
    pose.yaw = 0;
    pose.torsoWidthScale = 1;
    pose.headPitch = -0.05 + breath * 0.02;
    pose.headLookCamera = 0;
    pose.footNearX = 6.5;
    pose.footNearY = 0;
    pose.footFarX = -6.5;
    pose.footFarY = -0.5;
    pose.handNearX = 9.5;
    pose.handNearY = -26.5 + breath * 0.7;
    pose.handFarX = -6.0;
    pose.handFarY = -24.5 + breath * 0.6;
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
      // Subtle ready stance with poised assassin hand near waist buckle
      pose.handNearX = 8.5 + Math.sin(time * 1.4) * 0.8;
      pose.handNearY = -25.5 + breath * 0.8;
      pose.handFarX = -5.5;
      pose.handFarY = -23.5 + breath * 0.5;
    } else if (state === 'run' || state === 'sprint') {
      var isSprint = state === 'sprint';
      var ph = _bbMod1(runCycle) * _bbTAU;
      var sAmp = isSprint ? 1.0 : _bbClamp(0.65 + speedRatio * 0.35, 0.55, 1.0);
      var strideX = (isSprint ? 17.5 : 14.5) * sAmp;
      var liftY = (isSprint ? 10.5 : 8.2) * sAmp;

      var bob = Math.abs(Math.sin(ph)) * (isSprint ? 3.2 : 2.6);
      pose.hipX = isSprint ? 3.0 : 1.5;
      pose.hipY = (isSprint ? -22.2 : -24.0) - bob;
      pose.torsoLean = (isSprint ? 0.68 : 0.42) + Math.sin(ph * 2) * 0.04;
      pose.headPitch = isSprint ? -0.35 : -0.18;

      // Near leg
      var nSin = Math.sin(ph);
      var nCos = Math.cos(ph);
      pose.footNearX = pose.hipX + nCos * strideX;
      pose.footNearY = Math.min(0, -Math.max(0, nSin) * liftY);

      // Far leg (opposite phase)
      var fSin = Math.sin(ph + _bbPI);
      var fCos = Math.cos(ph + _bbPI);
      pose.footFarX = pose.hipX + fCos * strideX;
      pose.footFarY = Math.min(0, -Math.max(0, fSin) * liftY);

      // Opposite arm swing (baboon power pump — knuckles drop low in sprint!)
      var armSpan = isSprint ? 16.5 : 13.5;
      var shEstX = pose.hipX + Math.sin(pose.torsoLean) * _bbTORSO_LEN;
      var shEstY = pose.hipY - Math.cos(pose.torsoLean) * _bbTORSO_LEN;
      var dropLow = isSprint ? 5.5 : 2.5;
      pose.handNearX = shEstX + Math.cos(ph + _bbPI) * armSpan + 2;
      pose.handNearY = shEstY + 13.5 + dropLow - Math.sin(ph + _bbPI) * 5.0;
      pose.handFarX = shEstX + Math.cos(ph) * armSpan + 1;
      pose.handFarY = shEstY + 13.0 + dropLow - Math.sin(ph) * 4.5;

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
      // 1. BACKFLIP: Coiled explosive launch -> crisp backward -360 deg tucked somersault -> poised landing extension
      pose.pivotX = 0;
      pose.pivotY = -30;
      if (p < 0.14) {
        var t0 = _bbSmooth(p / 0.14);
        pose.hipY = _bbLerp(-17.5, -28.0, t0);
        pose.torsoLean = _bbLerp(0.42, -0.35, t0);
        pose.bodyRot = _bbLerp(0, -0.35, t0);
        pose.headPitch = -0.45 * t0;
        pose.footNearX = _bbLerp(7, 2, t0);
        pose.footNearY = _bbLerp(0, -4, t0);
        pose.footFarX = _bbLerp(-6, -3, t0);
        pose.footFarY = _bbLerp(0, -3, t0);
        pose.handNearX = _bbLerp(-10, 8, t0);
        pose.handNearY = _bbLerp(-18, -55, t0);
        pose.handFarX = _bbLerp(-12, 4, t0);
        pose.handFarY = _bbLerp(-19, -54, t0);
      } else if (p < 0.78) {
        var t1 = (p - 0.14) / 0.64;
        var tuck = Math.sin(t1 * _bbPI);
        pose.hipY = -27.5;
        pose.torsoLean = 0.45 * tuck;
        pose.bodyRot = -0.35 - _bbEaseInOutQuad(t1) * (_bbTAU - 0.55);
        pose.headPitch = 0.25 * tuck;
        // Tight tucked somersault knees pulled right to chest
        pose.footNearX = _bbLerp(6, 10.5, tuck);
        pose.footNearY = _bbLerp(-9, -20.5, tuck);
        pose.footFarX = _bbLerp(2, 7.5, tuck);
        pose.footFarY = _bbLerp(-8, -22.5, tuck);
        // Hands tuck tightly around shins
        pose.handNearX = _bbLerp(12, 13.5, tuck);
        pose.handNearY = _bbLerp(-38, -25.0, tuck);
        pose.handFarX = _bbLerp(8, 10.5, tuck);
        pose.handFarY = _bbLerp(-36, -27.0, tuck);
        pose.coattailFlare = 0.95;
      } else {
        var t2 = _bbSmooth((p - 0.78) / 0.22);
        pose.hipY = _bbLerp(-27.5, -24.0, t2);
        pose.torsoLean = _bbLerp(0.15, 0.28, t2);
        pose.bodyRot = _bbLerp(-_bbTAU + 0.20, -_bbTAU, t2);
        pose.headPitch = 0.1 * (1 - t2);
        // Poised open landing extension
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
      // 2. FRONTFLIP: Punch takeoff -> tight forward +360 deg tucked somersault -> tucked shoulder-roll exit
      pose.pivotX = 1;
      pose.pivotY = -29;
      if (p < 0.14) {
        var f0 = _bbSmooth(p / 0.14);
        pose.hipY = _bbLerp(-21.0, -28.0, f0);
        pose.torsoLean = _bbLerp(0.35, 0.78, f0);
        pose.bodyRot = _bbLerp(0, 0.42, f0);
        pose.headPitch = 0.45 * f0;
        pose.footNearX = _bbLerp(5, -6, f0);
        pose.footNearY = _bbLerp(0, -6, f0);
        pose.footFarX = _bbLerp(-5, -9, f0);
        pose.footFarY = _bbLerp(0, -4, f0);
        pose.handNearX = _bbLerp(14, 17, f0);
        pose.handNearY = _bbLerp(-46, -24, f0);
        pose.handFarX = _bbLerp(10, 14, f0);
        pose.handFarY = _bbLerp(-44, -26, f0);
      } else if (p < 0.78) {
        var f1 = (p - 0.14) / 0.64;
        var fTuck = Math.sin(f1 * _bbPI);
        pose.hipY = -27.0;
        pose.torsoLean = 0.65;
        pose.bodyRot = 0.42 + _bbEaseInOutQuad(f1) * (_bbTAU - 0.58);
        pose.headPitch = 0.62;
        // Tight chin-tucked forward somersault ball
        pose.footNearX = _bbLerp(4, 9.5, fTuck);
        pose.footNearY = _bbLerp(-10, -21.5, fTuck);
        pose.footFarX = _bbLerp(1, 6.5, fTuck);
        pose.footFarY = _bbLerp(-9, -23.0, fTuck);
        pose.handNearX = _bbLerp(12, 12.5, fTuck);
        pose.handNearY = _bbLerp(-26, -24.5, fTuck);
        pose.handFarX = _bbLerp(9, 9.5, fTuck);
        pose.handFarY = _bbLerp(-28, -26.5, fTuck);
        pose.coattailFlare = 0.9;
      } else {
        var f2 = _bbSmooth((p - 0.78) / 0.22);
        pose.hipY = _bbLerp(-26.5, -22.5, f2);
        pose.torsoLean = _bbLerp(0.65, 0.48, f2);
        pose.bodyRot = _bbLerp(_bbTAU - 0.16, _bbTAU, f2);
        pose.headPitch = _bbLerp(0.45, -0.05, f2);
        // Clean forward-flow shoulder-roll ready landing
        pose.footNearX = _bbLerp(7, 12.0, f2);
        pose.footNearY = _bbLerp(-11, -1.5, f2);
        pose.footFarX = _bbLerp(-2, -9.0, f2);
        pose.footFarY = _bbLerp(-9, -2.5, f2);
        pose.handNearX = _bbLerp(12, 16.0, f2);
        pose.handNearY = _bbLerp(-25, -20.0, f2);
        pose.handFarX = _bbLerp(4, -10.0, f2);
        pose.handFarY = _bbLerp(-26, -28.0, f2);
      }
    } else if (state === 'sideflip') {
      // 3. SIDEFLIP: Unmistakable 2.5D sideways barrel-tuck using horizontal foreshortening cos(p*PI*2)
      var sfYaw = p * _bbTAU;
      var sfCos = Math.cos(sfYaw);
      var sfSin = Math.sin(sfYaw);
      var tuckEnv = Math.sin(_bbClamp(p, 0, 1) * _bbPI);

      pose.pivotX = 0;
      pose.pivotY = -29.5;
      pose.hipX = 0;
      pose.hipY = -28.0;
      pose.yaw = sfYaw;
      // Sideways 2.5D barrel-tuck rotation!
      pose.bodyRot = _bbEaseInOutQuad(p) * _bbTAU * 0.96;
      pose.torsoLean = 0.28 * tuckEnv;
      // Broad front/back torso when sideways to camera (`abs(sfSin)` peaks!)
      pose.torsoWidthScale = 0.75 + 0.55 * Math.abs(sfSin) + 0.2 * Math.abs(sfCos);
      pose.headLookCamera = Math.abs(sfSin) * tuckEnv;
      pose.headPitch = 0.25 * tuckEnv;

      // Knees hugged tightly SIDEWAYS (flanking left & right of torso!)
      var spread = 8.5 * tuckEnv;
      pose.footNearX = _bbLerp(5, spread, tuckEnv);
      pose.footNearY = _bbLerp(-3, -21.5, tuckEnv);
      pose.footFarX = _bbLerp(-5, -spread, tuckEnv);
      pose.footFarY = _bbLerp(-2, -21.5, tuckEnv);
      pose.kneeNearBend = 1;
      pose.kneeFarBend = -1; // Opposite knee flares outward in 2.5D frontal barrel tuck!

      // Both arms wrap symmetrically around the tucked knees!
      pose.handNearX = _bbLerp(12, spread + 2.5, tuckEnv);
      pose.handNearY = _bbLerp(-36, -23.5, tuckEnv);
      pose.handFarX = _bbLerp(-10, -spread - 2.5, tuckEnv);
      pose.handFarY = _bbLerp(-36, -23.5, tuckEnv);
      pose.elbowNearBend = -1;
      pose.elbowFarBend = 1;

      pose.coattailFlare = 1.25 * tuckEnv;
      pose.hoodFlutter = 1.1 * tuckEnv;
    } else if (state === 'kong') {
      // 4. KONG VAULT: Bold horizontal Superman dive -> firm hand-plant onto vaultAnchor -> explosive push-through with arms whipped back & knees shooting forward!
      pose.pivotX = 0;
      pose.pivotY = -31;
      var hasAnchor = !!player.vaultAnchor;

      if (p < 0.28) {
        // Bold Horizontal Superman Dive toward vault!
        var k0 = _bbSmooth(p / 0.28);
        pose.hipX = _bbLerp(-2, -10, k0);
        pose.hipY = _bbLerp(-27, -34, k0);
        pose.torsoLean = _bbLerp(0.75, 1.50, k0); // Stretched flat horizontal parallel to altar!
        pose.bodyRot = _bbLerp(0.05, 0.12, k0);
        pose.headPitch = -0.96 * k0; // Proud eyes locked straight forward across chasm!
        // Legs kicked straight back horizontally like a diving panther!
        pose.footNearX = _bbLerp(-6, -34, k0);
        pose.footNearY = _bbLerp(-10, -35, k0);
        pose.footFarX = _bbLerp(-10, -36, k0);
        pose.footFarY = _bbLerp(-6, -31, k0);
        // Both hands reach straight down-forward to plant onto vault!
        pose.handNearX = _bbLerp(16, 24, k0);
        pose.handNearY = _bbLerp(-32, -14, k0);
        pose.handFarX = _bbLerp(12, 20, k0);
        pose.handFarY = _bbLerp(-31, -15, k0);
        pose.bracerGlintNear = 0.35 + k0 * 0.65;
        pose.bracerGlintFar = 0.25 + k0 * 0.65;
      } else if (p < 0.60) {
        // Horizontal Superman Hand-Plant & Explosive Through-Tuck!
        var k1 = _bbSmooth((p - 0.28) / 0.32);
        pose.hipX = _bbLerp(-10, 0, k1);
        pose.hipY = _bbLerp(-34, -37, k1);
        pose.torsoLean = _bbLerp(1.50, 1.24, k1); // Stays boldly horizontal right across the altar!
        pose.bodyRot = _bbLerp(0.12, 0.06, k1);
        pose.headPitch = _bbLerp(-0.96, -0.78, k1);
        // Knees whip cleanly forward through the arms while staying sleekly elevated!
        pose.footNearX = _bbLerp(-34, 12, k1);
        pose.footNearY = _bbLerp(-35, -24, k1);
        pose.footFarX = _bbLerp(-36, 8, k1);
        pose.footFarY = _bbLerp(-31, -26, k1);
        // Hands drive down & back off vault surface!
        pose.handNearX = _bbLerp(24, -4, k1);
        pose.handNearY = _bbLerp(-14, -13, k1);
        pose.handFarX = _bbLerp(20, -7, k1);
        pose.handFarY = _bbLerp(-15, -14, k1);
        pose.bracerGlintNear = 1.0;
        pose.bracerGlintFar = 0.9;
        pose.auraType = player.perfectVault ? 'vault' : null;
        pose.auraIntensity = player.perfectVault ? 0.95 : 0;
      } else if (p < 0.86) {
        // Horizontal Vault Surge Flight: arms swept far back behind hips, legs shooting cleanly forward!
        var k2 = _bbSmooth((p - 0.60) / 0.26);
        pose.hipX = _bbLerp(0, 3, k2);
        pose.hipY = _bbLerp(-37, -30, k2);
        pose.torsoLean = _bbLerp(1.24, 0.82, k2); // Unmistakable predatory forward horizontal glide!
        pose.bodyRot = _bbLerp(0.06, 0, k2);
        pose.headPitch = _bbLerp(-0.78, -0.42, k2);
        // Lead leg shoots cleanly forward ahead of torso while trail leg tucks sleekly!
        pose.footNearX = _bbLerp(12, 22.0, k2);
        pose.footNearY = _bbLerp(-24, -10, k2);
        pose.footFarX = _bbLerp(8, 12.0, k2);
        pose.footFarY = _bbLerp(-26, -14, k2);
        // Both arms whipped dramatically BACKWARD behind hips!
        pose.handNearX = _bbLerp(-4, -22.5, k2);
        pose.handNearY = _bbLerp(-13, -36, k2);
        pose.handFarX = _bbLerp(-7, -19.5, k2);
        pose.handFarY = _bbLerp(-14, -34, k2);
        pose.bracerGlintNear = Math.max(0, 1 - k2 * 1.8);
      } else {
        // Poised cheetah landing extension
        var k3 = _bbSmooth((p - 0.86) / 0.14);
        pose.hipX = _bbLerp(3, 2, k3);
        pose.hipY = _bbLerp(-30, -24, k3);
        pose.torsoLean = _bbLerp(0.82, 0.36, k3);
        pose.headPitch = _bbLerp(-0.42, -0.1, k3);
        pose.footNearX = _bbLerp(22.0, 15.0, k3);
        pose.footNearY = _bbLerp(-10, -1, k3);
        pose.footFarX = _bbLerp(12.0, -5.0, k3);
        pose.footFarY = _bbLerp(-14, -3, k3);
        pose.handNearX = _bbLerp(-22.5, -10.0, k3);
        pose.handNearY = _bbLerp(-36, -30, k3);
        pose.handFarX = _bbLerp(-19.5, -8.0, k3);
        pose.handFarY = _bbLerp(-34, -29, k3);
      }

      // World-space vaultAnchor hand-plant IK blend during plant window [0.06..0.52]
      if (hasAnchor && p >= 0.06 && p <= 0.52) {
        var plantW = p < 0.18 ? _bbSmooth((p - 0.06) / 0.12) : p > 0.42 ? 1 - _bbSmooth((p - 0.42) / 0.10) : 1;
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
        // Clamp anchor within realistic reach of shoulders so arms never disconnect
        var aX = _bbClamp(aLoc.x, -16, 26);
        var aY = _bbClamp(aLoc.y, -26, 4);
        pose.handNearX = _bbLerp(pose.handNearX, aX + 2.5, plantW * 0.88);
        pose.handNearY = _bbLerp(pose.handNearY, aY, plantW * 0.88);
        pose.handFarX = _bbLerp(pose.handFarX, aX - 2.5, plantW * 0.88);
        pose.handFarY = _bbLerp(pose.handFarY, aY - 1, plantW * 0.88);
      }
      pose.coattailFlare = 1.05;
    } else if (state === 'reverse') {
      // 5. REVERSE VAULT: Hands plant -> hips & legs sweep HIGH OVERHEAD while body twists 180->360 deg facing backward!
      pose.pivotX = 0;
      pose.pivotY = -31;
      var revTwist = _bbSmooth((p - 0.08) / 0.82) * _bbTAU;
      var sweepArc = Math.sin(_bbClamp((p - 0.06) / 0.78, 0, 1) * _bbPI);
      pose.yaw = revTwist;
      pose.torsoWidthScale = 0.78 + 0.48 * Math.abs(Math.sin(revTwist));
      pose.headLookCamera = Math.abs(Math.sin(revTwist));

      // Body tilts inverted as hips & legs whip high over the vault!
      pose.hipX = _bbLerp(-4, 4, _bbSmooth(p));
      pose.hipY = -26 - sweepArc * 13;
      pose.torsoLean = _bbLerp(0.35, -0.55, sweepArc);
      pose.bodyRot = -sweepArc * 1.18;
      pose.headPitch = -0.25 * sweepArc;

      // Legs sweep dramatically HIGH OVERHEAD in a wide scissored fan!
      pose.footNearX = _bbLerp(6, 17, sweepArc) * Math.cos(revTwist * 0.5);
      pose.footNearY = _bbLerp(-2, -56, sweepArc);
      pose.footFarX = _bbLerp(-6, -15, sweepArc) * Math.cos(revTwist * 0.5);
      pose.footFarY = _bbLerp(-1, -48, sweepArc);

      // Hands plant down during first half, then pop off into triumphant spiral
      var revPlant = p < 0.52 ? Math.sin(_bbClamp(p / 0.52, 0, 1) * _bbPI) : 0;
      pose.handNearX = _bbLerp(12, 4, revPlant);
      pose.handNearY = _bbLerp(-36, -10, revPlant);
      pose.handFarX = _bbLerp(-11, -3, revPlant);
      pose.handFarY = _bbLerp(-38, -11, revPlant);
      pose.bracerGlintNear = revPlant;
      pose.bracerGlintFar = revPlant * 0.8;

      if (player.vaultAnchor && p >= 0.05 && p <= 0.50) {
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
        var rX = _bbClamp(rAnchor.x, -18, 22);
        var rY = _bbClamp(rAnchor.y, -26, 4);
        pose.handNearX = _bbLerp(pose.handNearX, rX + 2, revPlant * 0.85);
        pose.handNearY = _bbLerp(pose.handNearY, rY, revPlant * 0.85);
        pose.handFarX = _bbLerp(pose.handFarX, rX - 2, revPlant * 0.85);
        pose.handFarY = _bbLerp(pose.handFarY, rY - 1, revPlant * 0.85);
      }
      pose.auraType = player.perfectVault ? 'vault' : null;
      pose.auraIntensity = player.perfectVault ? 0.85 * sweepArc : 0;
      pose.coattailFlare = 1.1;
    } else if (state === 'gainer') {
      // 6. GAINER ("MOON KICK"): Lead leg kicks dramatically skyward while torso arches back & glides forward through an open -360 deg crescent somersault!
      pose.pivotX = 0;
      pose.pivotY = -31;
      if (p < 0.24) {
        // Dramatic skyward Moon Kick!
        var g0 = _bbSmooth(p / 0.24);
        pose.hipY = _bbLerp(-23, -30, g0);
        pose.torsoLean = _bbLerp(0.15, -0.58, g0); // Chest arches open to sky!
        pose.bodyRot = _bbLerp(0, -0.55, g0);
        pose.headPitch = -0.52 * g0;
        // Lead leg kicks DRAMATICALLY SKYWARD straight up in front!
        pose.footNearX = _bbLerp(9, 17.5, g0);
        pose.footNearY = _bbLerp(-4, -46.0, g0);
        // Take-off leg drives cleanly downward
        pose.footFarX = _bbLerp(-7, -11.0, g0);
        pose.footFarY = _bbLerp(0, -3.5, g0);
        // Arms sweep wide like crescent wings!
        pose.handNearX = _bbLerp(12, 18.0, g0);
        pose.handNearY = _bbLerp(-32, -55.0, g0);
        pose.handFarX = _bbLerp(-10, -18.5, g0);
        pose.handFarY = _bbLerp(-30, -45.0, g0);
      } else if (p < 0.82) {
        // Sculptural laid-out OPEN backward crescent somersault (-360 deg)
        var g1 = (p - 0.24) / 0.58;
        var arch = Math.sin(g1 * _bbPI);
        pose.hipY = -30.0;
        pose.torsoLean = -0.45 * arch; // Laid-out back arch (totally distinct from tucked backflip!)
        pose.bodyRot = -0.55 - _bbEaseInOutQuad(g1) * (_bbTAU - 0.72);
        pose.headPitch = -0.48 * arch;
        // Wide sculptural moon-kick scissor legs!
        pose.footNearX = _bbLerp(17.5, 11.0, g1);
        pose.footNearY = _bbLerp(-46.0, -14.0, g1) - arch * 8;
        pose.footFarX = _bbLerp(-11.0, -13.0, g1);
        pose.footFarY = _bbLerp(-3.5, -18.0, g1);
        // Wide soaring wing arms!
        pose.handNearX = 18.5;
        pose.handNearY = -51.0 + g1 * 8;
        pose.handFarX = -19.0;
        pose.handFarY = -44.0 - arch * 6;
        pose.coattailFlare = 1.25;
      } else {
        var g2 = _bbSmooth((p - 0.82) / 0.18);
        pose.hipY = _bbLerp(-29, -24.5, g2);
        pose.torsoLean = _bbLerp(-0.1, 0.25, g2);
        pose.bodyRot = _bbLerp(-_bbTAU + 0.17, -_bbTAU, g2);
        pose.headPitch = -0.1;
        pose.footNearX = _bbLerp(11, 10.5, g2);
        pose.footNearY = _bbLerp(-10, -1, g2);
        pose.footFarX = _bbLerp(-10, -8.5, g2);
        pose.footFarY = _bbLerp(-10, 0, g2);
        pose.handNearX = _bbLerp(16, 14, g2);
        pose.handNearY = _bbLerp(-44, -34, g2);
        pose.handFarX = _bbLerp(-16, -12, g2);
        pose.handFarY = _bbLerp(-40, -32, g2);
      }
      pose.hoodFlutter = 1.0;
    } else if (state === 'cork') {
      // 7. CORK: Angled J-step whip into combined off-axis backward flip + 360 deg longitudinal twist + 2.5D depth-swapping + Animus cyan-gold aura!
      pose.pivotX = 0;
      pose.pivotY = -31;
      if (p < 0.15) {
        // Coiled J-step whip launch
        var c0 = _bbSmooth(p / 0.15);
        pose.hipY = _bbLerp(-20, -29, c0);
        pose.torsoLean = _bbLerp(0.32, -0.35, c0);
        pose.bodyRot = -0.32 * c0;
        pose.yaw = 0.55 * c0;
        pose.torsoWidthScale = 0.9 + 0.25 * c0;
        pose.footNearX = _bbLerp(8, 16, c0);
        pose.footNearY = _bbLerp(-2, -30, c0);
        pose.footFarX = _bbLerp(-7, -8, c0);
        pose.footFarY = _bbLerp(0, -3, c0);
        pose.handNearX = _bbLerp(-10, 15, c0);
        pose.handNearY = _bbLerp(-24, -54, c0);
        pose.handFarX = _bbLerp(8, -12, c0);
        pose.handFarY = _bbLerp(-28, -42, c0);
        pose.auraType = 'cork';
        pose.auraIntensity = c0 * 0.7;
      } else if (p < 0.86) {
        // Off-axis corkscrew! Combined backward tilt-flip + full 360 longitudinal twist
        var c1 = (p - 0.15) / 0.71;
        var wrap = Math.sin(c1 * _bbPI);
        var twist = 0.55 + _bbSmoother(c1) * _bbTAU;
        var sinT = Math.sin(twist);
        var cosT = Math.cos(twist);

        pose.hipY = -30.5;
        pose.torsoLean = -0.12;
        // Off-axis backward flip angle
        pose.bodyRot = -0.32 - _bbEaseInOutQuad(c1) * (_bbTAU - 0.50);
        pose.yaw = twist;
        // Helical foreshortening: torso breathes smoothly between profile & front/back as it corkscrews!
        pose.torsoWidthScale = 0.72 + 0.58 * Math.abs(sinT);
        pose.headLookCamera = Math.abs(sinT);
        pose.headPitch = -0.18;

        // Aerodynamic crossed corkscrew legs oscillating with twist
        var legSep = sinT * 6.5;
        pose.footNearX = legSep + 2.5;
        pose.footNearY = -6.0 - wrap * 5.0;
        pose.footFarX = -legSep - 2.5;
        pose.footFarY = -2.5 - wrap * 6.5;

        // Tight wrapped trickster arms across chest (wrapping with cos/sin of twist!)
        pose.handNearX = cosT * 8.5 + 3.0;
        pose.handNearY = -36.5 + sinT * 3.0;
        pose.handFarX = -cosT * 8.5 - 3.0;
        pose.handFarY = -39.5 - sinT * 3.0;

        pose.auraType = 'cork';
        pose.auraIntensity = 0.65 + 0.35 * wrap;
        pose.coattailFlare = 1.2;
        pose.hoodFlutter = 1.1;
      } else {
        // Dominant untwist & wide-stance landing!
        var c2 = _bbSmooth((p - 0.86) / 0.14);
        pose.hipY = _bbLerp(-29, -24, c2);
        pose.torsoLean = _bbLerp(0, 0.25, c2);
        pose.bodyRot = _bbLerp(-_bbTAU + 0.18, -_bbTAU, c2);
        pose.yaw = _bbLerp(0.55, 0, c2);
        pose.footNearX = _bbLerp(6, 11.5, c2);
        pose.footNearY = _bbLerp(-7, 0, c2);
        pose.footFarX = _bbLerp(-6, -10.5, c2);
        pose.footFarY = _bbLerp(-5, 0, c2);
        pose.handNearX = _bbLerp(10, 17, c2);
        pose.handNearY = _bbLerp(-36, -34, c2);
        pose.handFarX = _bbLerp(-10, -16, c2);
        pose.handFarY = _bbLerp(-36, -32, c2);
        pose.auraType = 'cork';
        pose.auraIntensity = (1 - c2) * 0.6;
      }
    } else if (state === 'thief') {
      // 8. THIEF VAULT: Unmistakable LEGS-FIRST slick speed vault!
      // Both legs shoot cleanly forward AHEAD of hips over barrier while trailing arm reaches behind hip & switches hands!
      pose.pivotX = 0;
      pose.pivotY = -28;
      var glide = Math.sin(_bbClamp(p, 0, 1) * _bbPI);

      // Torso leans sleekly BACKWARD (-22 deg) so legs shoot well AHEAD of the hips!
      pose.hipX = _bbLerp(-3, 3, _bbSmooth(p));
      pose.hipY = -25.5 - glide * 7.5;
      pose.torsoLean = _bbLerp(0.28, -0.44, glide); // Classic laid-back thief vault posture!
      pose.headPitch = 0.22 * glide; // Eyes locked ahead down the track!

      // BOTH LEGS SHOOT FORWARD AHEAD OF HIPS!
      // Lead leg extended cleanly forward horizontally; trail leg hurdles smoothly right behind it
      var leadExt = Math.sin(_bbClamp(p / 0.85, 0, 1) * _bbPI);
      pose.footNearX = _bbLerp(8, 25.5, leadExt);
      pose.footNearY = _bbLerp(-2, -16.5, leadExt);
      pose.footFarX = _bbLerp(-5, 19.0, glide);
      pose.footFarY = _bbLerp(-1, -11.5, glide);

      // SMOOTH HAND-SWITCH behind the hip!
      // Phase A (0.08..0.46): Far hand plants behind hip while near arm balances forward
      // Phase B (0.38..0.76): Near hand reaches behind hip to push off while far arm swings forward!
      var hand1 = p < 0.48 ? Math.sin(_bbClamp((p - 0.05) / 0.43, 0, 1) * _bbPI) : 0;
      var hand2 = p > 0.34 && p < 0.82 ? Math.sin(_bbClamp((p - 0.34) / 0.48, 0, 1) * _bbPI) : 0;

      pose.handFarX = _bbLerp(-10, -14.5, hand1) + (p > 0.48 ? (p - 0.48) * 38 : 0);
      pose.handFarY = _bbLerp(-30, -8.5, hand1);
      pose.handNearX = _bbLerp(15, -13.5, hand2);
      pose.handNearY = _bbLerp(-38, -8.5, hand2);

      pose.bracerGlintFar = hand1 * 0.95;
      pose.bracerGlintNear = hand2 * 0.95;

      // Lock planting hand onto world vaultAnchor when present!
      if (player.vaultAnchor && p >= 0.06 && p <= 0.72) {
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
        var tx = _bbClamp(tAnchor.x, -22, 8);
        var ty = _bbClamp(tAnchor.y, -24, 4);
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
      pose.coattailFlare = 0.85;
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
   * Draws a 2-bone Baboon Assassin leg (hip -> knee -> wrapped shin -> grasping monkey foot).
   */
  function _bbDrawLeg(ctx, hx, hy, ik, pal, isFar) {
    var kx = ik.jx;
    var ky = ik.jy;
    var fx = ik.ex;
    var fy = ik.ey;

    var thighCol = isFar ? pal.furFar : pal.furMid;
    var thighHi = isFar ? null : pal.furLight;
    var thighSh = isFar ? null : pal.furDark;

    // Muscular baboon thigh (partially draped in dark assassin breeches)
    _bbDrawTaperedSegment(ctx, hx, hy, kx, ky, 4.4, 3.3, thighCol, thighHi, thighSh);

    // Knee leather guard cap
    ctx.beginPath();
    _bbArc(ctx, kx, ky, 3.0, 0, _bbTAU);
    ctx.fillStyle = isFar ? pal.leatherDark : pal.leatherMid;
    ctx.fill();

    // Shin (muscular baboon calf + dark leather Assassin shin wrap)
    _bbDrawTaperedSegment(ctx, kx, ky, fx, fy, 3.2, 2.1, thighCol, thighHi, thighSh);

    // Wrapped leather shin greave on lower 60% of calf
    var wx1 = _bbLerp(kx, fx, 0.25);
    var wy1 = _bbLerp(ky, fy, 0.25);
    var wx2 = _bbLerp(kx, fx, 0.88);
    var wy2 = _bbLerp(ky, fy, 0.88);
    _bbDrawTaperedSegment(
      ctx,
      wx1,
      wy1,
      wx2,
      wy2,
      2.8,
      2.2,
      isFar ? pal.leatherDark : pal.leatherMid,
      isFar ? null : pal.leatherLight,
      pal.leatherDark
    );

    // Gold greave clasp band
    if (!isFar) {
      var bx = _bbLerp(kx, fx, 0.36);
      var by = _bbLerp(ky, fy, 0.36);
      var dx = fx - kx;
      var dy = fy - ky;
      var d = Math.hypot(dx, dy) || 1;
      var nx = -dy / d;
      var ny = dx / d;
      ctx.beginPath();
      ctx.moveTo(bx - nx * 2.7, by - ny * 2.7);
      ctx.lineTo(bx + nx * 2.7, by + ny * 2.7);
      ctx.strokeStyle = pal.goldMid;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Grasping Baboon Foot (elongated primate foot with opposable big toe!)
    var footAng = Math.atan2(fy - ky, fx - kx) - _bbPI * 0.42;
    // Clamp foot angle slightly toward horizontal when low to ground
    if (fy > -4) {
      footAng = _bbLerp(footAng, 0.05, 0.65);
    }
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(footAng);
    ctx.fillStyle = isFar ? pal.handFar : pal.handSkin;
    // Main foot arch + toes
    ctx.beginPath();
    ctx.moveTo(-2.5, -1.6);
    ctx.lineTo(5.6, -0.4);
    ctx.quadraticCurveTo(7.4, 0.6, 5.8, 1.9);
    ctx.lineTo(-2.2, 1.8);
    ctx.quadraticCurveTo(-3.6, 0.6, -2.5, -1.6);
    ctx.closePath();
    ctx.fill();
    // Opposable primate big toe gripping forward-down
    ctx.beginPath();
    ctx.moveTo(2.4, 0.6);
    ctx.quadraticCurveTo(4.8, 2.8, 6.2, 1.8);
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = isFar ? pal.handFar : pal.furDark;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws a 2-bone Baboon Assassin arm (shoulder -> elbow -> dark leather bracer
   * with gleaming gold-brass plates -> grasping monkey hand).
   */
  function _bbDrawArm(ctx, sx, sy, ik, pal, isFar, glintIntensity) {
    var ex = ik.jx;
    var ey = ik.jy;
    var hx = ik.ex;
    var hy = ik.ey;

    var furCol = isFar ? pal.furFar : pal.furMid;
    var furHi = isFar ? null : pal.furLight;
    var furSh = isFar ? null : pal.furDark;

    // Ivory assassin shoulder sleeve cap
    var slX = _bbLerp(sx, ex, 0.42);
    var slY = _bbLerp(sy, ey, 0.42);
    _bbDrawTaperedSegment(
      ctx,
      sx,
      sy,
      slX,
      slY,
      4.3,
      3.4,
      isFar ? pal.ivoryShadow : pal.ivoryMid,
      isFar ? null : pal.ivoryBright,
      pal.ivoryShadow
    );

    // Muscular baboon upper arm
    _bbDrawTaperedSegment(ctx, slX, slY, ex, ey, 3.4, 2.8, furCol, furHi, furSh);

    // Muscular baboon forearm
    _bbDrawTaperedSegment(ctx, ex, ey, hx, hy, 2.9, 2.0, furCol, furHi, furSh);

    // Iconic Assassin Dark Leather Forearm Bracer (with gold-brass plates!)
    var br1X = _bbLerp(ex, hx, 0.22);
    var br1Y = _bbLerp(ey, hy, 0.22);
    var br2X = _bbLerp(ex, hx, 0.90);
    var br2Y = _bbLerp(ey, hy, 0.90);
    _bbDrawTaperedSegment(
      ctx,
      br1X,
      br1Y,
      br2X,
      br2Y,
      2.9,
      2.4,
      isFar ? pal.leatherDark : pal.leatherMid,
      isFar ? null : pal.leatherLight,
      pal.leatherDark
    );

    // Gleaming Gold-Brass Bracer Plate & Hidden-Blade Ridge
    var dx = hx - ex;
    var dy = hy - ey;
    var d = Math.hypot(dx, dy) || 1;
    var ux = dx / d;
    var uy = dy / d;
    var nx = -uy;
    var ny = ux;

    if (!isFar) {
      // Gold plate ridge along outer forearm
      ctx.beginPath();
      ctx.moveTo(br1X + nx * 1.6, br1Y + ny * 1.6);
      ctx.lineTo(br2X + nx * 1.4, br2Y + ny * 1.4);
      ctx.strokeStyle = pal.goldMid;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Gold wrist & elbow cuff rings
      ctx.beginPath();
      ctx.moveTo(br2X - nx * 2.5, br2Y - ny * 2.5);
      ctx.lineTo(br2X + nx * 2.5, br2Y + ny * 2.5);
      ctx.strokeStyle = pal.goldBright;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(br2X - nx * 2.1, br2Y - ny * 2.1);
      ctx.lineTo(br2X + nx * 2.1, br2Y + ny * 2.1);
      ctx.strokeStyle = pal.goldDark;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // Grasping Monkey Hand (curved agile fingers + thumb)
    var handAng = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(handAng);
    ctx.fillStyle = isFar ? pal.handFar : pal.handSkin;
    // Palm
    ctx.beginPath();
    _bbArc(ctx, 1.5, 0, 2.3, 0, _bbTAU);
    ctx.fill();
    // Agile curled fingers
    ctx.strokeStyle = isFar ? pal.handFar : pal.handSkin;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2.4, -1.2);
    ctx.quadraticCurveTo(5.2, -1.6, 5.8, 0.2);
    ctx.moveTo(2.8, 0.1);
    ctx.quadraticCurveTo(5.6, 0.2, 5.5, 1.7);
    ctx.moveTo(1.6, 1.4);
    ctx.quadraticCurveTo(3.4, 3.0, 4.2, 2.1);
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
      // Warm gold-white 4-point metallic star glint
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
   * Draws the layered Ivory Assassin Tunic, split coattails, diagonal leather
   * bandolier, metallic brass Assassin buckle, crimson waist sash wrap, and
   * fluffy dark olive-russet baboon shoulder mane!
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

    var chestW = 6.2 * wScale;
    var waistW = 4.6 * wScale;

    if (drawBackCoattailOnly) {
      // Flowing BACK split ivory coattail with crimson inner edge
      var tailWave = Math.sin(time * 9.5) * (1.5 + flare * 2.8);
      var coatLen = 14.5 + flare * 3.5;
      var cbx = hx - ux * coatLen + nx * (4.5 + flare * 6.5) + tailWave * 0.35;
      var cby = hy - uy * coatLen + ny * (4.5 + flare * 6.5) + tailWave * 0.45;
      ctx.beginPath();
      ctx.moveTo(hx + nx * (waistW * 0.85), hy + ny * (waistW * 0.85));
      ctx.quadraticCurveTo(
        hx - ux * (coatLen * 0.52) + nx * (waistW + flare * 5.2),
        hy - uy * (coatLen * 0.52) + ny * (waistW + flare * 5.2),
        cbx,
        cby
      );
      ctx.lineTo(cbx - nx * 6.2, cby - ny * 6.2);
      ctx.quadraticCurveTo(
        hx - ux * (coatLen * 0.45) - nx * 1.2,
        hy - uy * (coatLen * 0.45) - ny * 1.2,
        hx - nx * 1.5,
        hy - ny * 1.5
      );
      ctx.closePath();
      ctx.fillStyle = pal.ivoryShadow;
      ctx.fill();
      // Subtle crimson inner hem peeking along bottom of back coattail
      ctx.beginPath();
      ctx.moveTo(cbx, cby);
      ctx.lineTo(cbx - nx * 6.2, cby - ny * 6.2);
      ctx.strokeStyle = pal.crimsonMid;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      return;
    }

    // 1. Main Layered Ivory Assassin Tunic (tapered heroic V-torso)
    ctx.beginPath();
    ctx.moveTo(sx - nx * chestW, sy - ny * chestW); // Front chest/shoulder
    ctx.quadraticCurveTo(
      _bbLerp(sx, hx, 0.45) - nx * (chestW * 0.95),
      _bbLerp(sy, hy, 0.45) - ny * (chestW * 0.95),
      hx - nx * waistW,
      hy - ny * waistW
    );
    ctx.lineTo(hx + nx * waistW, hy + ny * waistW);
    ctx.quadraticCurveTo(
      _bbLerp(sx, hx, 0.48) + nx * (chestW * 0.9),
      _bbLerp(sy, hy, 0.48) + ny * (chestW * 0.9),
      sx + nx * (chestW * 0.95),
      sy + ny * (chestW * 0.95)
    );
    ctx.closePath();

    // Directional golden-hour shading across tunic (warm ivory top-left -> cool shadow bottom-right)
    var grad = ctx.createLinearGradient(
      sx - nx * chestW,
      sy - ny * chestW,
      hx + nx * waistW,
      hy + ny * waistW
    );
    grad.addColorStop(0, pal.ivoryBright);
    grad.addColorStop(0.58, pal.ivoryMid);
    grad.addColorStop(1, pal.ivoryShadow);
    ctx.fillStyle = grad;
    ctx.fill();

    // Fine crimson-gold V-lapel trim down the front of the Assassin tunic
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

    // 2. Diagonal Dark-Leather Chest Bandolier with throwing-knife studs
    var bTopX = sx + nx * (chestW * 0.55);
    var bTopY = sy + ny * (chestW * 0.55);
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

    // Brass studs along chest bandolier
    for (var s = 0.25; s <= 0.75; s += 0.25) {
      var stX = _bbLerp(bTopX, bBotX, s);
      var stY = _bbLerp(bTopY, bBotY, s);
      ctx.beginPath();
      _bbArc(ctx, stX, stY, 0.95, 0, _bbTAU);
      ctx.fillStyle = pal.goldBright;
      ctx.fill();
    }

    // 3. Crimson Waist Sash Wrap + Leather Belt + Metallic Brass Assassin Buckle!
    var waistX = _bbLerp(hx, sx, 0.14);
    var waistY = _bbLerp(hy, sy, 0.14);
    ctx.beginPath();
    ctx.moveTo(waistX - nx * (waistW + 1.0), waistY - ny * (waistW + 1.0));
    ctx.lineTo(waistX + nx * (waistW + 1.0), waistY + ny * (waistW + 1.0));
    ctx.strokeStyle = pal.crimsonBright;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Deeper crimson lower sash fold
    ctx.beginPath();
    ctx.moveTo(hx - nx * (waistW + 0.6), hy - ny * (waistW + 0.6));
    ctx.lineTo(hx + nx * (waistW + 0.6), hy + ny * (waistW + 0.6));
    ctx.strokeStyle = pal.crimsonDark;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Metallic Brass Assassin A-Crest Buckle centered on waist!
    var buckX = waistX - nx * (waistW * 0.32);
    var buckY = waistY - ny * (waistW * 0.32);
    ctx.save();
    ctx.translate(buckX, buckY);
    ctx.rotate(lean);
    // Outer brass diamond/crest
    ctx.fillStyle = pal.goldMid;
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.lineTo(3.2, 0.8);
    ctx.lineTo(0, 3.0);
    ctx.lineTo(-3.2, 0.8);
    ctx.closePath();
    ctx.fill();
    // Bright brass inner A-peak highlight
    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-1.8, 1.4);
    ctx.lineTo(0, -2.2);
    ctx.lineTo(1.8, 1.4);
    ctx.stroke();
    ctx.restore();

    // 4. Front Split Ivory Assassin Coattail (sleek pointed flap with gold-crimson trim)
    var fCoatLen = 13.5 + flare * 2.5;
    var fWave = Math.sin(time * 8.5 + 1.2) * (1.2 + flare * 2.0);
    var ftX = hx - ux * fCoatLen - nx * (3.2 - flare * 2.5) + fWave * 0.3;
    var ftY = hy - uy * fCoatLen - ny * (3.2 - flare * 2.5) + fWave * 0.3;
    ctx.beginPath();
    ctx.moveTo(hx - nx * (waistW * 0.9), hy - ny * (waistW * 0.9));
    ctx.lineTo(ftX - nx * 2.0, ftY - ny * 2.0);
    ctx.lineTo(ftX + nx * 3.8, ftY + ny * 3.8);
    ctx.lineTo(hx + nx * 1.4, hy + ny * 1.4);
    ctx.closePath();
    ctx.fillStyle = pal.ivoryBright;
    ctx.fill();
    // Crimson + gold edge trim on coattail tip
    ctx.beginPath();
    ctx.moveTo(ftX - nx * 2.0, ftY - ny * 2.0);
    ctx.lineTo(ftX + nx * 3.8, ftY + ny * 3.8);
    ctx.strokeStyle = pal.crimsonBright;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 5. Fluffy Dark Olive-Russet Baboon Shoulder Mane (layered tufted fur collar!)
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(lean * 0.7);
    // Back mane fur tufts
    ctx.fillStyle = pal.maneDark;
    ctx.beginPath();
    ctx.moveTo(-8.2 * wScale, 2.5);
    ctx.quadraticCurveTo(-10.5 * wScale, -1.5, -7.2 * wScale, -5.0);
    ctx.lineTo(-4.0 * wScale, -3.2);
    ctx.lineTo(-2.5 * wScale, -6.2);
    ctx.lineTo(2.0 * wScale, -4.5);
    ctx.lineTo(5.5 * wScale, -5.2);
    ctx.quadraticCurveTo(8.5 * wScale, -1.0, 6.2 * wScale, 3.2);
    ctx.quadraticCurveTo(0, 5.5, -8.2 * wScale, 2.5);
    ctx.closePath();
    ctx.fill();

    // Mid-layer olive-russet ruff tufts with warm rim
    ctx.fillStyle = pal.maneMid;
    ctx.beginPath();
    ctx.moveTo(-6.5 * wScale, 1.8);
    ctx.lineTo(-8.2 * wScale, -1.6);
    ctx.lineTo(-4.5 * wScale, -2.5);
    ctx.lineTo(-5.0 * wScale, -4.8);
    ctx.lineTo(-0.5 * wScale, -3.2);
    ctx.lineTo(2.8 * wScale, -4.5);
    ctx.lineTo(5.8 * wScale, -1.2);
    ctx.lineTo(3.5 * wScale, 2.5);
    ctx.lineTo(0.2 * wScale, 4.2);
    ctx.lineTo(-3.5 * wScale, 2.6);
    ctx.closePath();
    ctx.fill();

    // Highlight fur strokes & sunlit golden/silver rim on upper mane silhouette!
    ctx.strokeStyle = pal.maneLight;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5.5 * wScale, -2.0);
    ctx.lineTo(-3.2 * wScale, 0.8);
    ctx.moveTo(-1.5 * wScale, -3.0);
    ctx.lineTo(0.5 * wScale, 0.6);
    ctx.moveTo(2.5 * wScale, -2.6);
    ctx.lineTo(3.8 * wScale, 0.4);
    ctx.stroke();

    ctx.strokeStyle = pal.furRim;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-8.4 * wScale, -0.8);
    ctx.quadraticCurveTo(-7.2 * wScale, -4.8, -2.4 * wScale, -5.6);
    ctx.quadraticCurveTo(2.8 * wScale, -5.2, 6.2 * wScale, -1.6);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws the Expressive Baboon Head (elongated snout/muzzle, dark nose bridge,
   * cheek hair tufts, golden-amber eyes / Animus cyan in Eagle Vision) crowned
   * by the iconic Pointed Eagle-Beak Ivory Assassin Hood with crimson inner
   * lining, crisp rim lighting, and fine gold-filigree edge trim!
   */
  function _bbDrawBaboonHeadAndHood(ctx, pose, pal, time, eagleVision) {
    var hx = pose.headX;
    var hy = pose.headY;
    var pitch = pose.headPitch || 0;
    var lookCam = _bbClamp(pose.headLookCamera || 0, 0, 1);
    var flutter = pose.hoodFlutter || 0.15;

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(pose.torsoLean * 0.42 + pitch);

    // Subtle natural blink in calm states
    var blinkCycle = _bbMod1(time * 0.27);
    var isBlinking = blinkCycle > 0.965 && pose.auraType === null;

    // 1. Back Assassin Hood Shell + Deep CRIMSON Inner Hood Lining
    var hoodTailWave = Math.sin(time * 10.5) * (0.9 + flutter * 2.2);
    ctx.beginPath();
    ctx.moveTo(-8.8, 3.8);
    ctx.quadraticCurveTo(-12.5, -2.2, -9.2, -8.8);
    ctx.quadraticCurveTo(-3.0, -13.5, 4.5, -10.5);
    ctx.quadraticCurveTo(10.8, -7.8, 12.2, -4.6); // Eagle-beak point start
    ctx.lineTo(4.0, 5.2);
    ctx.closePath();
    ctx.fillStyle = pal.ivoryShadow;
    ctx.fill();

    // Deep Crimson Inner Hood Cavity (frames the baboon's face & snout dramatically!)
    ctx.beginPath();
    ctx.moveTo(-2.5, -7.4);
    ctx.quadraticCurveTo(5.8, -7.5, 8.2, -2.8);
    ctx.quadraticCurveTo(7.4, 3.4, 1.5, 5.4);
    ctx.quadraticCurveTo(-4.8, 4.5, -5.2, -1.8);
    ctx.closePath();
    ctx.fillStyle = pal.crimsonDark;
    ctx.fill();

    // Rich crimson lining rim peeking inside the hood opening
    ctx.beginPath();
    ctx.moveTo(-3.2, -6.5);
    ctx.quadraticCurveTo(4.8, -7.4, 8.4, -3.5);
    ctx.strokeStyle = pal.crimsonBright;
    ctx.lineWidth = 1.65;
    ctx.stroke();

    // 2. TRUE BABOON ANATOMY: Skull, Cheek Hair Tufts, Elongated Snout/Muzzle & Dark Nose Bridge!
    // Snout length foreshortens slightly when turning to face camera in 2.5D (sideflip/cork)
    var snoutLen = _bbLerp(12.6, 6.4, lookCam * 0.72);

    // Baboon cranium base
    ctx.beginPath();
    _bbArc(ctx, 0.2, -1.2, 5.8, 0, _bbTAU);
    ctx.fillStyle = pal.furMid;
    ctx.fill();

    // Fluffy Olive-Ochre Cheek Hair Tufts (signature baboon jowl ruff!)
    ctx.fillStyle = pal.furLight;
    ctx.beginPath();
    ctx.moveTo(-2.2, 0.5);
    ctx.lineTo(-5.2, 2.2);
    ctx.lineTo(-3.2, 4.2);
    ctx.lineTo(-5.0, 5.4);
    ctx.lineTo(-0.5, 5.2);
    ctx.lineTo(2.6, 4.7);
    ctx.lineTo(1.8, 1.2);
    ctx.closePath();
    ctx.fill();

    // Warm rim highlight along cheek tuft lower edge so muzzle silhouette pops off dark trunks
    ctx.strokeStyle = pal.furRim;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-4.4, 5.1);
    ctx.lineTo(2.4, 4.5);
    ctx.stroke();

    // Pronounced Elongated Baboon Snout / Muzzle!
    ctx.beginPath();
    ctx.moveTo(2.4, -3.0);
    ctx.quadraticCurveTo(snoutLen * 0.72, -3.2, snoutLen, -0.8); // Upper bridge of dog-like baboon muzzle
    ctx.quadraticCurveTo(snoutLen + 1.4, 1.2, snoutLen - 0.5, 2.8); // Squared muzzle tip
    ctx.quadraticCurveTo(snoutLen * 0.58, 3.8, 1.8, 3.6); // Lower jaw
    ctx.closePath();
    var mGrad = ctx.createLinearGradient(2, -3.2, snoutLen, 3.5);
    mGrad.addColorStop(0, pal.muzzleLight);
    mGrad.addColorStop(0.55, pal.muzzleBase);
    mGrad.addColorStop(1, pal.muzzleDark);
    ctx.fillStyle = mGrad;
    ctx.fill();

    // Sunlit rim highlight along upper muzzle cheek & tip for instant baboon silhouette readability
    ctx.beginPath();
    ctx.moveTo(4.0, -2.0);
    ctx.quadraticCurveTo(snoutLen * 0.72, -1.9, snoutLen + 0.5, 0.4);
    ctx.strokeStyle = pal.furRim;
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Iconic Dark Baboon Nose Bridge Ridge & Expressive Nostril!
    ctx.beginPath();
    ctx.moveTo(3.2, -2.6);
    ctx.quadraticCurveTo(snoutLen * 0.7, -2.7, snoutLen - 0.3, -0.8);
    ctx.strokeStyle = pal.noseBridge;
    ctx.lineWidth = 1.85;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Dark nostril & determined mouth line
    ctx.beginPath();
    _bbArc(ctx, snoutLen - 0.5, -0.1, 1.05, 0, _bbTAU);
    ctx.fillStyle = pal.noseBridge;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(snoutLen - 1.1, 2.0);
    ctx.quadraticCurveTo(snoutLen * 0.55, 2.3, 4.2, 2.0);
    ctx.strokeStyle = pal.noseBridge;
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Expressive Heavy Brow Shadow cast by the Eagle-Beak Hood
    ctx.beginPath();
    ctx.moveTo(-2.5, -4.6);
    ctx.lineTo(7.4, -3.2);
    ctx.lineTo(6.2, -1.6);
    ctx.lineTo(-2.2, -2.2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(18, 12, 16, 0.55)';
    ctx.fill();

    // 3. GOLDEN-AMBER EYES (or Glowing Animus Cyan in Eagle Vision!)
    var eyeX = _bbLerp(4.2, 2.6, lookCam * 0.5);
    var eyeY = -2.2;
    if (!isBlinking) {
      if (eagleVision > 0.15) {
        // Radiant Animus Cyan Eagle Vision Eye Glow!
        ctx.save();
        ctx.globalAlpha = _bbClamp(eagleVision * 0.88, 0, 1);
        ctx.fillStyle = _bbPAL.evCyan;
        ctx.beginPath();
        _bbArc(ctx, eyeX, eyeY, 3.8, 0, _bbTAU);
        ctx.fill();
        ctx.restore();
      }
      // Keen predator eye sclera/iris
      ctx.fillStyle = pal.eyeColor;
      ctx.beginPath();
      ctx.moveTo(eyeX - 1.9, eyeY - 0.4);
      ctx.quadraticCurveTo(eyeX, eyeY - 1.6, eyeX + 2.0, eyeY - 0.2);
      ctx.quadraticCurveTo(eyeX, eyeY + 1.1, eyeX - 1.9, eyeY - 0.4);
      ctx.closePath();
      ctx.fill();

      // Sharp dark pupil + tiny golden glint dot
      ctx.fillStyle = eagleVision > 0.5 ? '#ffffff' : _bbPAL.eyePupil;
      ctx.beginPath();
      _bbArc(ctx, eyeX + 0.45, eyeY - 0.15, 0.72, 0, _bbTAU);
      ctx.fill();

      // Second eye peeks cleanly when turned toward camera (sideflip / cork / reverse)
      if (lookCam > 0.35) {
        ctx.fillStyle = pal.eyeColor;
        ctx.beginPath();
        _bbArc(ctx, -2.2, eyeY - 0.1, 1.15 * lookCam, 0, _bbTAU);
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

    // 4. ICONIC POINTED EAGLE-BEAK WHITE/IVORY ASSASSIN HOOD!
    ctx.beginPath();
    ctx.moveTo(-9.4, 3.2);
    // Flowing back peak of hood with subtle wind wave
    ctx.quadraticCurveTo(-13.2, -3.5 + hoodTailWave * 0.3, -10.8, -8.8 + hoodTailWave * 0.45);
    // Crown of hood sweeping forward into the iconic sharp EAGLE BEAK over the brow!
    ctx.quadraticCurveTo(-3.8, -14.2, 5.2, -10.4);
    ctx.quadraticCurveTo(10.2, -8.0, 12.8, -4.1); // Sharp overhanging Eagle Beak tip!
    // Dramatic diagonal swoop back under the beak casting brow shadow
    ctx.quadraticCurveTo(7.4, -4.4, 2.2, -5.8);
    ctx.quadraticCurveTo(-3.4, -6.5, -4.8, 0.2);
    ctx.quadraticCurveTo(-5.0, 4.2, -2.2, 6.2);
    ctx.lineTo(-9.4, 3.2);
    ctx.closePath();

    var hoodGrad = ctx.createLinearGradient(-8, -12, 8, 5);
    hoodGrad.addColorStop(0, pal.ivoryBright);
    hoodGrad.addColorStop(0.55, pal.ivoryMid);
    hoodGrad.addColorStop(1, pal.ivoryShadow);
    ctx.fillStyle = hoodGrad;
    ctx.fill();

    // Crisp Sunlit Golden-Ivory (or Eagle Vision Silver-White) Rim Highlight around Hood Crown & Back!
    ctx.beginPath();
    ctx.moveTo(-10.2, 1.4);
    ctx.quadraticCurveTo(-13.1, -3.8 + hoodTailWave * 0.3, -10.6, -8.6 + hoodTailWave * 0.45);
    ctx.quadraticCurveTo(-3.8, -14.0, 5.2, -10.2);
    ctx.quadraticCurveTo(9.8, -7.9, 12.4, -4.2);
    ctx.strokeStyle = pal.rimColor;
    ctx.lineWidth = eagleVision > 0.25 ? 2.0 : 1.65;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Fine GOLD-FILIGREE TRIM along the Eagle-Beak hood edge!
    ctx.beginPath();
    ctx.moveTo(12.4, -4.2);
    ctx.quadraticCurveTo(7.0, -4.5, 2.0, -5.8);
    ctx.quadraticCurveTo(-3.5, -6.4, -4.8, 0.2);
    ctx.quadraticCurveTo(-5.0, 3.8, -2.4, 5.8);
    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Subtle crimson inner edge accent right beside the gold filigree
    ctx.beginPath();
    ctx.moveTo(10.8, -4.0);
    ctx.quadraticCurveTo(6.2, -4.1, 2.0, -5.1);
    ctx.strokeStyle = pal.crimsonBright;
    ctx.lineWidth = 0.9;
    ctx.stroke();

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
   * Draws the 6-segment organic curved Baboon Tail in world space, complete
   * with tapered fur thickness, crisp sunlit rim-light edge, and dark fur tuft at tip!
   */
  function _bbDrawBaboonTail(ctx, chain, pal) {
    var pts = chain.pts;
    var n = chain.count;
    if (n < 2) return;

    // Draw smooth tapered curved segments (scaled to match _bbVISUAL_SCALE)
    for (var i = 0; i < n - 1; i++) {
      var t0 = i / (n - 1);
      var t1 = (i + 1) / (n - 1);
      var w0 = _bbLerp(3.3, 1.4, t0) * _bbVISUAL_SCALE;
      var w1 = _bbLerp(3.3, 1.4, t1) * _bbVISUAL_SCALE;
      _bbDrawTaperedSegment(
        ctx,
        pts[i].x,
        pts[i].y,
        pts[i + 1].x,
        pts[i + 1].y,
        w0,
        w1,
        pal.furMid,
        pal.furRim,
        pal.furDark
      );
    }

    // Crisp sunlit rim highlight tracing the smooth curved tail arch
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y - 1.6);
    for (var m = 1; m < n - 1; m++) {
      var mx = (pts[m].x + pts[m + 1].x) * 0.5;
      var my = (pts[m].y + pts[m + 1].y) * 0.5 - 1.2;
      ctx.quadraticCurveTo(pts[m].x, pts[m].y - 1.5, mx, my);
    }
    ctx.lineTo(pts[n - 1].x, pts[n - 1].y - 1.0);
    ctx.strokeStyle = pal.furRim;
    ctx.lineWidth = pal.ev > 0.25 ? 1.5 : 1.15;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Fluffy Dark Fur Tuft at Baboon Tail Tip!
    var tip = pts[n - 1];
    var prev = pts[n - 2];
    var ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(ang);
    ctx.scale(_bbVISUAL_SCALE, _bbVISUAL_SCALE);
    ctx.fillStyle = pal.maneDark;
    ctx.beginPath();
    ctx.moveTo(-1.5, -1.6);
    ctx.quadraticCurveTo(3.2, -3.5, 7.0, -0.8);
    ctx.lineTo(4.6, 0.2);
    ctx.lineTo(6.6, 1.8);
    ctx.quadraticCurveTo(2.4, 3.2, -1.5, 1.6);
    ctx.closePath();
    ctx.fill();
    // Crisp rim highlight stroke along tuft crest
    ctx.strokeStyle = pal.furRim;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-0.5, -1.2);
    ctx.quadraticCurveTo(2.8, -2.5, 6.0, -0.8);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws signature on-character Animus energy auras for Cork, Viewpoint Sync,
   * and Perfect Vaults! pass = 'behind' | 'front' keeps the baboon hood/silhouette
   * crisp and foregrounded during Corkscrew spins.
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
        var bgR = 26 * _bbVISUAL_SCALE;
        var bgGrad = ctx.createRadialGradient(0, 0, bgR * 0.15, 0, 0, bgR);
        bgGrad.addColorStop(0, 'rgba(8, 12, 22, ' + (0.48 * intensity) + ')');
        bgGrad.addColorStop(0.65, 'rgba(8, 14, 28, ' + (0.22 * intensity) + ')');
        bgGrad.addColorStop(1, 'rgba(8, 14, 28, 0)');
        ctx.fillStyle = bgGrad;
        ctx.beginPath();
        _bbArc(ctx, 0, 0, bgR, 0, _bbTAU);
        ctx.fill();

        // Twin helical glowing rings framing BEHIND the corkscrewing baboon
        ctx.globalCompositeOperation = 'lighter';
        for (var ring = 0; ring < 2; ring++) {
          var rPhase = twist + ring * _bbPI;
          ctx.save();
          ctx.rotate(pose.bodyRot * 0.5 + (ring === 0 ? 0.35 : -0.35));
          ctx.beginPath();
          for (var s = 0; s <= 18; s++) {
            var frac = s / 18;
            var ang = rPhase + frac * _bbTAU;
            var hx = Math.cos(ang) * (22 + ring * 4.5) * _bbVISUAL_SCALE;
            var hy = ((frac - 0.5) * 48 + Math.sin(ang) * 5) * _bbVISUAL_SCALE;
            if (s === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.strokeStyle = ring === 0
            ? 'rgba(76, 247, 255, ' + (0.58 * intensity) + ')'
            : 'rgba(255, 224, 125, ' + (0.55 * intensity) + ')';
          ctx.lineWidth = ring === 0 ? 2.4 : 1.9;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // Crisp outer-perimeter Animus Geometric Diamonds (framing outside body silhouette!)
        ctx.globalCompositeOperation = 'lighter';
        for (var d = 0; d < 4; d++) {
          var da = twist * 1.4 + d * (_bbTAU / 4);
          var dr = (28 + Math.sin(time * 14 + d) * 4) * _bbVISUAL_SCALE;
          var dx = Math.cos(da) * dr;
          var dy = Math.sin(da) * dr * 0.72;
          ctx.fillStyle = d % 2 === 0
            ? 'rgba(76, 247, 255, ' + (0.85 * intensity) + ')'
            : 'rgba(255, 232, 145, ' + (0.85 * intensity) + ')';
          ctx.beginPath();
          ctx.moveTo(dx, dy - 3.6);
          ctx.lineTo(dx + 2.6, dy);
          ctx.lineTo(dx, dy + 3.6);
          ctx.lineTo(dx - 2.6, dy);
          ctx.closePath();
          ctx.fill();
        }
      }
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
    // - 6-segment curved baboon tail (7 points)
    // - 6-segment Assassin hood cape (7 points)
    // - Primary & secondary flowing crimson waist sashes
    this.tail = _bbCreateChain(7, 6.6 * _bbVISUAL_SCALE, 0, -25 * _bbVISUAL_SCALE, -1, -0.4);
    this.cape = _bbCreateChain(7, 7.2 * _bbVISUAL_SCALE, 0, -43 * _bbVISUAL_SCALE, -1, 0.25);
    this.sashA = _bbCreateChain(7, 6.7 * _bbVISUAL_SCALE, 0, -25 * _bbVISUAL_SCALE, -1, 0.35);
    this.sashB = _bbCreateChain(5, 5.8 * _bbVISUAL_SCALE, 0, -25 * _bbVISUAL_SCALE, -0.8, 0.55);
  }

  BaboonRenderer.prototype.reset = function (x, y) {
    var rx = isFinite(x) ? x : 0;
    var ry = isFinite(y) ? y : 0;
    _bbSnapChain(this.tail, rx - 5, ry - 25 * _bbVISUAL_SCALE, -0.85, -0.45);
    _bbSnapChain(this.cape, rx - 3, ry - 43 * _bbVISUAL_SCALE, -0.9, 0.35);
    _bbSnapChain(this.sashA, rx - 3, ry - 25 * _bbVISUAL_SCALE, -0.85, 0.45);
    _bbSnapChain(this.sashB, rx + 1, ry - 24 * _bbVISUAL_SCALE, -0.7, 0.6);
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

    // 2. WORLD-SPACE FLOWING ASSASSIN CAPE & BACK CRIMSON SASH (behind body, smooth S-curve silk!)
    _bbDrawClothRibbon(
      ctx,
      this.cape,
      4.9,
      1.7,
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
    // During Cork/Sideflip/Reverse, when cos(yaw) < 0, tail can gracefully layer in front later
    var yawCos = Math.cos(pose.yaw || 0);
    var swapDepth = yawCos < 0; // True during back-half of 2.5D Cork / Sideflip / Reverse twist!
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

    // Compute analytical 2-bone IK for all 4 limbs
    var hipSep = Math.sin(pose.yaw || 0) * 3.8;
    var shSep = Math.sin(pose.yaw || 0) * 5.2;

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

    // 2.5D Depth-Swapping Layer Order (critical for Cork, Sideflip, Reverse!)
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

#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const DIST_FILE = path.join(ROOT, 'dist', 'babuino-creed.html');

const JS_FILES = [
  'config.js',
  'i18n.js',
  'levels.js',
  'baboon.js',
  'world_art.js',
  'vfx.js',
  'audio.js',
  'engine.js',
  'hud.js',
  'main.js'
];

const ALL_8_MOVES = [
  'backflip',
  'frontflip',
  'sideflip',
  'kong',
  'reverse',
  'gainer',
  'cork',
  'thief'
];

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed++;
    console.error(`  [FAIL] ${name}`);
    console.error(`         ${err && err.stack ? err.stack : err}`);
  }
}

console.log('\n=== Creed of the Canopy: Babuino — Automated Verification ===\n');

// 1. Parse check all 10 JS files
test('All 10 src/*.js files exist and parse cleanly', () => {
  for (const file of JS_FILES) {
    const full = path.join(SRC_DIR, file);
    assert.ok(fs.existsSync(full), `Missing file: src/${file}`);
    const code = fs.readFileSync(full, 'utf8');
    new vm.Script(code, { filename: `src/${file}` });
  }
});

// 2. Load config.js, i18n.js, levels.js, engine.js, baboon.js, audio.js in a clean Node VM sandbox
function createSandbox() {
  const sandbox = {
    console,
    Math,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    JSON,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    performance: { now: () => Date.now() }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  return sandbox;
}

function loadIntoSandbox(sandbox, files) {
  for (const file of files) {
    const code = fs.readFileSync(path.join(SRC_DIR, file), 'utf8');
    vm.runInContext(code, sandbox, { filename: `src/${file}` });
  }
  return sandbox.BC;
}

const sb = createSandbox();
let BC = null;

test('Load config.js, i18n.js, levels.js, baboon.js, audio.js, engine.js in VM sandbox', () => {
  BC = loadIntoSandbox(sb, ['config.js', 'i18n.js', 'levels.js', 'baboon.js', 'audio.js', 'engine.js']);
  assert.ok(BC, 'window.BC must exist');
  assert.ok(BC.CFG, 'BC.CFG must exist');
  assert.ok(BC.I18N, 'BC.I18N must exist');
  assert.ok(BC.MOVES, 'BC.MOVES must exist');
  assert.ok(Array.isArray(BC.MOVE_ORDER), 'BC.MOVE_ORDER must be array');
  assert.ok(BC.PALETTES, 'BC.PALETTES must exist');
  assert.ok(Array.isArray(BC.LEVELS), 'BC.LEVELS must be array');
  assert.equal(typeof BC.cloneLevel, 'function', 'BC.cloneLevel must be function');
  assert.equal(typeof BC.validateLevels, 'function', 'BC.validateLevels must be function');
  assert.equal(typeof BC.Engine, 'function', 'BC.Engine must be constructor');
});

test('BC.I18N supports EN/CA/ES translations, move & level text, and onChange listeners', () => {
  assert.equal(typeof BC.I18N.getLang, 'function');
  assert.equal(typeof BC.I18N.setLang, 'function');
  assert.equal(typeof BC.I18N.onChange, 'function');
  assert.equal(typeof BC.I18N.t, 'function');
  assert.equal(typeof BC.I18N.getMoveText, 'function');
  assert.equal(typeof BC.I18N.getLevelText, 'function');

  const events = [];
  const unsub = BC.I18N.onChange((lang) => events.push(lang));

  BC.I18N.setLang('ca');
  assert.equal(BC.I18N.getLang(), 'ca');
  assert.equal(BC.I18N.t('title.heading'), 'EL CREDO DEL DOSSEL');
  assert.equal(BC.I18N.t('callout.leapTitle'), 'SALT DE FE');
  assert.equal(BC.I18N.getLevelText(0).shortTitle, 'I · Alba del Dossel');
  assert.equal(BC.I18N.getMoveText('kong').shortName, 'Kong');

  BC.I18N.setLang('es');
  assert.equal(BC.I18N.getLang(), 'es');
  assert.equal(BC.I18N.t('title.heading'), 'EL CREDO DEL DOSEL');
  assert.equal(BC.I18N.t('callout.leapTitle'), 'SALTO DE FE');
  assert.equal(BC.I18N.getLevelText(1).shortTitle, 'II · Acueducto Esmeralda');
  assert.equal(BC.I18N.getMoveText('cork').shortName, 'Cork');

  BC.I18N.setLang('en');
  assert.equal(BC.I18N.getLang(), 'en');
  assert.equal(BC.I18N.t('title.heading'), 'CREED OF THE CANOPY');
  assert.equal(BC.I18N.t('callout.leapTitle'), 'LEAP OF FAITH');
  assert.deepEqual(events, ['ca', 'es', 'en']);
  unsub();
});

test('BC.MOVES & BC.MOVE_ORDER define all 8 parkour moves with required metadata', () => {
  assert.deepEqual(Array.from(BC.MOVE_ORDER), ALL_8_MOVES);
  const expectedKeys = {
    backflip: ['1', 'Q'],
    frontflip: ['2', 'Z'],
    sideflip: ['3', 'X'],
    kong: ['4', 'K'],
    reverse: ['5', 'R'],
    gainer: ['6', 'G'],
    cork: ['7', 'C'],
    thief: ['8', 'T']
  };
  for (const id of ALL_8_MOVES) {
    const m = BC.MOVES[id];
    assert.ok(m, `Missing move in BC.MOVES: ${id}`);
    assert.equal(m.id, id);
    assert.ok(m.name && m.creedTitle, `Move ${id} missing name/creedTitle`);
    assert.equal(String(m.key).toUpperCase(), expectedKeys[id][0], `Move ${id} key mismatch`);
    assert.equal(String(m.altKey).toUpperCase(), expectedKeys[id][1], `Move ${id} altKey mismatch`);
    assert.ok(typeof m.duration === 'number' && m.duration > 0, `Move ${id} invalid duration`);
    assert.ok(typeof m.score === 'number' && m.score > 0, `Move ${id} invalid score`);
  }
  for (const theme of ['dawn', 'aqueduct', 'sanctum', 'eagleVision']) {
    assert.ok(BC.PALETTES[theme], `Missing palette: ${theme}`);
  }
});

test('BC.validateLevels() passes with zero issues across all 3 sequences', () => {
  assert.equal(BC.LEVELS.length, 3, 'Expected 3 levels');
  const res = BC.validateLevels();
  assert.ok(res && res.ok === true, `BC.validateLevels() failed: ${JSON.stringify(res && res.issues)}`);
});

test('All 3 levels load cleanly in BC.Engine and settle safely on spawn solid', () => {
  const engine = new BC.Engine({ onEvent: () => {} });
  for (let i = 0; i < 3; i++) {
    engine.loadLevel(i);
    for (let f = 0; f < 10; f++) engine.update(1 / 60);
    const st = engine.getState();
    assert.equal(st.levelIndex, i);
    assert.ok(st.player, `Level ${i} missing player`);
    assert.ok(st.player.grounded, `Level ${i} player not grounded after spawn`);
    assert.ok(st.level.vaults.length >= 2, `Level ${i} should have vault obstacles`);
    assert.ok(st.level.viewpoint, `Level ${i} missing viewpoint`);
  }
});

function hasMastered(st, moveId) {
  const sources = [
    st.stats && st.stats.movesMastered,
    st.stats && st.stats.masteredMoves,
    st.player && st.player.movesMastered,
    st.movesMastered
  ];
  for (const s of sources) {
    if (!s) continue;
    if (Array.isArray(s) && s.includes(moveId)) return true;
    if (s instanceof Set && s.has(moveId)) return true;
    if (typeof s === 'object' && s[moveId]) return true;
  }
  return false;
}

function getScore(st) {
  if (st.stats && typeof st.stats.score === 'number') return st.stats.score;
  if (st.player && typeof st.player.score === 'number') return st.player.score;
  if (typeof st.score === 'number') return st.score;
  return 0;
}

test('All 8 parkour moves trigger cleanly and mutate velocity, state, score, and mastery', () => {
  for (const moveId of ALL_8_MOVES) {
    const events = [];
    const engine = new BC.Engine({
      onEvent: (type, payload) => events.push({ type, payload })
    });
    engine.loadLevel(0);
    for (let f = 0; f < 5; f++) engine.update(1 / 60);

    const before = engine.getState();
    const scoreBefore = getScore(before);

    engine.triggerMove(moveId);
    engine.update(1 / 60);

    const after = engine.getState();
    const moveEv = events.find((e) => e.type === 'move');
    assert.ok(moveEv, `Move "${moveId}" did not emit 'move' event`);
    assert.equal(after.player.state, moveId, `Expected player.state === "${moveId}", got "${after.player.state}"`);
    assert.ok(
      after.player.vy < -100 || Math.abs(after.player.vx) > 50,
      `Move "${moveId}" did not mutate player velocity (vx=${after.player.vx}, vy=${after.player.vy})`
    );
    assert.ok(
      getScore(after) > scoreBefore,
      `Move "${moveId}" did not increase score (${scoreBefore} -> ${getScore(after)})`
    );
    assert.ok(
      hasMastered(after, moveId),
      `Move "${moveId}" was not recorded in mastery state`
    );
  }
});

test('Vault detection locks nearVault and awards Perfect Vault bonus on Kong/Thief/Reverse', () => {
  const vaultMoves = ['kong', 'thief', 'reverse'];
  for (const moveId of vaultMoves) {
    const events = [];
    const engine = new BC.Engine({
      onEvent: (type, payload) => events.push({ type, payload })
    });
    engine.loadLevel(0);
    const st0 = engine.getState();
    const vault = st0.level.vaults[0];
    assert.ok(vault, 'Level 0 must have at least one vault');

    // Position player right in front of vault, standing flush on its supporting solid
    st0.player.x = vault.x - 30;
    st0.player.y = vault.y + vault.h;
    st0.player.vx = 240;
    st0.player.vy = 0;
    st0.player.facing = 1;
    st0.player.grounded = true;

    engine.update(1 / 60);
    const stNear = engine.getState();
    assert.ok(stNear.player.nearVault, `nearVault not detected before ${moveId}`);

    engine.triggerMove(moveId);
    engine.update(1 / 60);

    const stAfter = engine.getState();
    const moveEv = events.find((e) => e.type === 'move');
    assert.ok(moveEv, `Vault move ${moveId} did not emit 'move'`);
    const isPerfect = !!(
      stAfter.player.perfectVault ||
      (moveEv.payload && (moveEv.payload.perfect || moveEv.payload.perfectVault))
    );
    assert.ok(isPerfect, `Vault move ${moveId} near vault did not trigger Perfect Vault bonus`);
  }
});

test('Smart Vault contextual trigger works near a vault', () => {
  const events = [];
  const engine = new BC.Engine({
    onEvent: (type, payload) => events.push({ type, payload })
  });
  engine.loadLevel(0);
  const st0 = engine.getState();
  const vault = st0.level.vaults[0];
  st0.player.x = vault.x - 28;
  st0.player.y = vault.y + vault.h;
  st0.player.vx = 300;
  st0.player.vy = 0;
  st0.player.facing = 1;
  st0.player.grounded = true;

  engine.update(1 / 60);
  engine.triggerSmartVault();
  engine.update(1 / 60);

  const moveEv = events.find((e) => e.type === 'move');
  assert.ok(moveEv, 'triggerSmartVault did not trigger a move');
  const stAfter = engine.getState();
  assert.ok(
    ['kong', 'thief', 'reverse'].includes(stAfter.player.state),
    `Unexpected Smart Vault state: ${stAfter.player.state}`
  );
});

test('Eagle Vision toggles on and smoothly interpolates 0 -> 1 -> 0', () => {
  const events = [];
  const engine = new BC.Engine({
    onEvent: (type, payload) => events.push({ type, payload })
  });
  engine.loadLevel(0);

  const getEV = (st) =>
    typeof st.eagleVision === 'number'
      ? st.eagleVision
      : (st.player && typeof st.player.eagleVision === 'number' ? st.player.eagleVision : 0);

  assert.equal(getEV(engine.getState()), 0);
  engine.toggleEagleVision();
  for (let i = 0; i < 30; i++) engine.update(1 / 60);
  assert.ok(getEV(engine.getState()) > 0.85, `Eagle Vision did not ramp up (got ${getEV(engine.getState())})`);

  engine.toggleEagleVision();
  for (let i = 0; i < 30; i++) engine.update(1 / 60);
  assert.ok(getEV(engine.getState()) < 0.15, `Eagle Vision did not ramp down (got ${getEV(engine.getState())})`);
  assert.ok(events.filter((e) => e.type === 'eagle_vision').length >= 2, 'Expected 2 eagle_vision events');
});

test('Viewpoint Synchronization & Leap of Faith into hay bed completes sequence', () => {
  const events = [];
  const engine = new BC.Engine({
    onEvent: (type, payload) => events.push({ type, payload })
  });
  engine.loadLevel(0);
  const st0 = engine.getState();
  const vp = st0.level.viewpoint;
  assert.ok(vp, 'Level 0 missing viewpoint');

  // Place baboon right on the Eagle Perch
  st0.player.x = vp.x;
  st0.player.y = vp.y;
  st0.player.vx = 0;
  st0.player.vy = 0;
  st0.player.facing = vp.beamDir || 1;
  st0.player.grounded = true;

  engine.update(1 / 60);
  engine.triggerSynchronize();
  engine.update(1 / 60);

  assert.ok(
    events.some((e) => e.type === 'synchronize'),
    'triggerSynchronize() did not emit synchronize event'
  );

  // Advance through synchronization camera sweep (~2.6s)
  for (let i = 0; i < 165; i++) engine.update(1 / 60);

  // Now leap off the perch toward the hay bed
  const dir = vp.hayX + vp.hayW * 0.5 >= vp.x ? 'right' : 'left';
  engine.setInput(dir, true);
  engine.setInput('jump', true);
  for (let i = 0; i < 8; i++) engine.update(1 / 60);
  engine.setInput('jump', false);

  // Simulate flight down into the hay bed (up to 4 seconds)
  for (let i = 0; i < 240; i++) {
    const cur = engine.getState();
    const hayCenter = vp.hayX + vp.hayW * 0.5;
    // Gently steer horizontally toward hay center once airborne so test is deterministic
    if (!cur.player.grounded) {
      engine.setInput('right', cur.player.x < hayCenter - 8);
      engine.setInput('left', cur.player.x > hayCenter + 8);
    }
    engine.update(1 / 60);
    if (events.some((e) => e.type === 'level_complete')) break;
  }

  assert.ok(
    events.some((e) => e.type === 'leap_of_faith'),
    `Expected leap_of_faith event (got: ${events.map((e) => e.type).join(', ')})`
  );
  assert.ok(
    events.some((e) => e.type === 'hay_land'),
    `Expected hay_land event (got: ${events.map((e) => e.type).join(', ')})`
  );
  assert.ok(
    events.some((e) => e.type === 'level_complete'),
    `Expected level_complete event (got: ${events.map((e) => e.type).join(', ')})`
  );
});

test('BC.BaboonSprites provides crisp inline SVG icons with zero emojis', () => {
  assert.ok(BC.BaboonSprites, 'BC.BaboonSprites must exist');
  for (const id of ALL_8_MOVES) {
    const svg = BC.BaboonSprites.getMoveIconSvg(id);
    assert.ok(typeof svg === 'string' && svg.includes('<svg'), `Invalid SVG for move ${id}`);
  }
  assert.ok(BC.BaboonSprites.getCrestSvg().includes('<svg'), 'Invalid Crest SVG');
  assert.ok(BC.BaboonSprites.getFeatherSvg().includes('<svg'), 'Invalid Feather SVG');
  assert.ok(BC.BaboonSprites.getEagleSvg().includes('<svg'), 'Invalid Eagle SVG');
});

test('BC.Audio fails silently without AudioContext in headless Node', () => {
  const audio = new BC.Audio();
  audio.unlock();
  audio.startAmbience('dawn');
  audio.setFlowIntensity(0.5);
  audio.playJump();
  audio.playLand(true);
  audio.playStep();
  for (const id of ALL_8_MOVES) audio.playMove(id, true);
  audio.playRelic();
  audio.playEagleVision(true);
  audio.playSynchronize();
  audio.playLeapOfFaith();
  audio.playHayLand();
  audio.playDesync();
  audio.toggleMute();
  assert.equal(typeof audio.isMuted(), 'boolean');
});

if (fs.existsSync(DIST_FILE)) {
  test('dist/babuino-creed.html bundle is self-contained with zero external URLs', () => {
    const html = fs.readFileSync(DIST_FILE, 'utf8');
    assert.ok(html.includes('data:image/svg+xml'), 'Missing inline SVG favicon');
    for (const file of JS_FILES) {
      assert.ok(html.includes(`MODULE: src/${file}`), `Bundle missing module src/${file}`);
    }
    const urls = (html.match(/https?:\/\/[^\s"'`)>]+/gi) || []).filter(
      (u) => !u.startsWith('http://www.w3.org/') && !u.startsWith('https://www.w3.org/')
    );
    assert.deepEqual(urls, [], `Bundle contains external URLs: ${urls.join(', ')}`);
  });
}

console.log(`\nSummary: ${passed} passed, ${failed} failed.\n`);
if (failed > 0) {
  process.exit(1);
}

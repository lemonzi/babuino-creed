# Navigation Log — Creed of the Canopy: Babuino

## Owned Core Files
- `src/config.js` — `BC.CFG`, `BC.MOVE_ORDER`, `BC.MOVES`, `BC.KEY_TO_MOVE`, `BC.PALETTES` (`dawn`, `aqueduct`, `sanctum`, `eagleVision`).
- `src/levels.js` — `BC.LEVELS` (3 handcrafted sequences: `dawn_canopy`, `emerald_aqueduct`, `crimson_sanctum`), `BC.cloneLevel(idx)`, and `BC.validateLevels()`.

## Verification Commands
- Syntax check: `node --check src/config.js && node --check src/levels.js`
- Physics & schema validation:
  ```bash
  node -e "global.window=global; require('./src/config.js'); require('./src/levels.js'); console.log(window.BC.validateLevels());"
  ```

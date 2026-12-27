# Creed of the Canopy: Babuino — Project Story

## Mission
Build **Creed of the Canopy: Babuino**, a visually rich 2D Assassin's Creed jungle parkour platformer starring a babuino assassin traversing ancient sunlit Mayan temples, emerald aqueducts, and a twilight crimson sanctum using 8 signature parkour moves.

## Session Log
- **2026-12-27 — Architecture & Level Design Foundations**:
  - Defined the shared `window.BC` namespace contract across `src/config.js` and `src/levels.js`.
  - Tuned physics constants (`GRAVITY: 1950`, `RUN_SPEED: 370`, `SPRINT_SPEED: 470`, `JUMP_VEL: -670`) and all 8 signature parkour moves (`backflip`, `frontflip`, `sideflip`, `kong`, `reverse`, `gainer`, `cork`, `thief`) with distinct arcs, vault bonuses, scores, and trail color pairs.
  - Authored 4 Assassin's Creed × Jungle color palettes (`dawn`, `aqueduct`, `sanctum`, `eagleVision`).
  - Handcrafted 3 generous, multi-tier parkour sequences (`dawn_canopy`, `emerald_aqueduct`, `crimson_sanctum`) with diegetic move cues, waterfalls, braziers, checkpoints, relics, open spire ascents, and soaring Viewpoint Leap-of-Faith finales.
  - Built a physics-backed `BC.validateLevels()` suite enforcing flush vault/hazard/brazier/checkpoint placement, overhang clearances (`>= 140px`), Viewpoint hay-bed landing alignment, and BFS jump-physics reachability from spawn to every Viewpoint perch.
- **2026-12-27 — AAA Visual Polish Wave (Post-Chromium Audit)**:
  - Separated `BC.PALETTES.dawn` (radiant golden-amber sunrise sky, sunlit sandstone, warm amber god rays) from `BC.PALETTES.aqueduct` (luminous jade-turquoise mist, pale wet limestone, emerald canopy) with full `world_art.js` theme-key compatibility.
  - Cleaned duplicate `[key]` brackets out of all 16 diegetic world `cues[].text` across all 3 sequences.
  - Anchored every waterfall top cleanly to either canopy top (`y: 0`) or carved stone aqueduct arch undersides (`s2U`, `s5Arch`) so zero waterfalls start mid-sky.
- **2026-12-27 — Integration, Wave 2 Chromium QA & GitHub Pages Release**:
  - Wired all 9 modules (`config`, `levels`, `baboon`, `world_art`, `vfx`, `audio`, `engine`, `hud`, `main`) with HiDPI canvas, full keyboard/touch routing, live animated Title Screen, offline bundler (`scripts/build.js` -> `dist/babuino-creed.html`, 510.6 KB), and 13-test automated verification suite (`tests/verify.mjs`, 13/13 passed).
  - Completed Wave 1 & Wave 2 live headless Chromium visual audits across 14 desktop (`1440×900`) and mobile (`390×844`) screenshots: 0 console/page/network errors, 100% offline, 8/8 keyboard parkour moves + Perfect Vaults + Viewpoint Sync + Leap of Faith + `SYNC GRADE S` Victory verified, 0 mobile offscreen/overlapping buttons, organic canopy/sky mist, distinct Dawn/Aqueduct/Sanctum palettes, `1.22x` rim-lit Baboon, molten-gold/electric-cyan Eagle Vision, and zero `shadowBlur` hot-loop calls.
  - Published public GitHub repository `lemonzi/babuino-creed` and deployed live to GitHub Pages (`https://lemonzi.github.io/babuino-creed/`).


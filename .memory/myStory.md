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

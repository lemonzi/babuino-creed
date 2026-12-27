# Decisions Made — Creed of the Canopy: Babuino

## 1. Namespace & Script Loading (`window.BC`)
- All modules attach cleanly to `window.BC = window.BC || {}` (with `globalThis` fallback so Node.js validation runs directly without a bundler).
- IIFE modules use distinct helper prefixes (`_cf` in `src/config.js`, `_lv` in `src/levels.js`) to avoid global scope pollution.

## 2. Physics & Move Differentiation
- Gravity set to `1950 px/s²`, standard jump `-670 px/s` (`~115px` peak rise, `~254px` run reach, `~323px` sprint reach).
- Each of the 8 parkour moves serves a distinct spatial role:
  - `backflip` (`1/Q`): vertical boost (`vy: -760`, `148px` rise) for upper ledges.
  - `frontflip` (`2/Z`): forward momentum somersault (`vx: 440, vy: -610`) over thorns.
  - `sideflip` (`3/X`): compact lateral barrel-tuck (`vx: 400, vy: -650`) over narrow twin spikes.
  - `kong` (`4/K`): explosive horizontal dive-vault (`vaultBonusVx: 660, vaultBonusVy: -540`) across chasms.
  - `reverse` (`5/R`): 360° high upward-pop vault (`vaultBonusVy: -790`, `160px` rise) onto high tiers.
  - `gainer` (`6/G`): forward-traveling moon-kick backflip (`vx: 490, vy: -700`) for scenic chasm crossings.
  - `cork` (`7/C`): master off-axis twisting flip (`vx: 460, vy: -750`, `450` pts) with top hangtime.
  - `thief` (`8/T`): razor-low speed vault (`vaultBonusVx: 650, vaultBonusVy: -440`, `50px` arc) under low colonnades.

## 3. Level Architecture & Playability Invariants
- Used structural builders (`_lvVaultOn`, `_lvHazardOn`, `_lvBrazierOn`, `_lvCheckpointOn`) so every surface-mounted object is mathematically guaranteed flush on its parent solid.
- Converted low intermediate balconies (`Level 0 s3Upper`, `Level 2 s3Upper`) into one-way `stone` beams and elevated `Emerald Aqueduct` upper arches to `173–203px` clearance so lower-route players never head-bonk when jumping over hazards.
- All Eagle Spire ascents place staggered one-way timber beams on the open left face beside a climbable masonry wall so players can either wall-jump or beam-hop smoothly to the summit with zero ceiling obstruction.
- Every Leap of Faith hay bed (`200–220px` wide) rests flush on a wide landing courtyard (`430–480px` wide) directly below (`550–630px` drop) and slightly forward (`110–115px` ahead) of the Eagle Perch.

## 4. Visual Craft, Performance & Distribution
- **Zero-Dependency Offline Architecture**: No external fonts, audio, or image assets; inline SVG data-URI favicon and procedural `BC.BaboonSprites` SVG icons (unique gradient IDs per instance, zero emojis) plus pure Web Audio synthesis allow `scripts/build.js` to produce a single-file offline HTML bundle (`dist/babuino-creed.html`, 510.6 KB) alongside direct GitHub Pages hosting of `index.html`.
- **Canvas Performance**: Pre-rendered offscreen tile patterns in `WorldRenderer.initTextures()` and multi-pass translucent strokes/halos instead of `ctx.shadowBlur` keep headless and live rendering smooth with HiDPI capped at `devicePixelRatio <= 2`.
- **Visual Readability**: Baboon visual draw scale set to `1.22x` anchored at feet `(0, 0)` (preserving exact physics collision bounds), with golden-ivory / Eagle Vision cyan rim highlights, fluid Bezier silk cape & sash, and distinct biome palettes (`dawn` golden-amber sunrise, `aqueduct` jade-turquoise mist, `sanctum` crimson twilight).
- **Responsive Mobile HUD (`<= 720px`)**: Stacked right utility cluster (`E`/`M`/`P`), bounded wrapping callout/prompt pills, lifted touch controls, and a `4×2` 8-move medallion grid ensure zero offscreen or overlapping elements at `390×844`.

## 5. v1.1 Playtest-Feedback Upgrades
- **4-Pair Visual & Kinematic Contrast**: Separated every similar move pair across silhouette, flight curve, and trail geometry — `frontflip` (`vy: -670`) vs `sideflip` (front-facing symmetrical cape-wings + cross-vortex rings, nimble low `vy: -515, vx: 530`); `kong` (head-first Superman dive, high `vy: -665/-745` emerald-gold catapult) vs `thief` (feet-first reclined hurdle, ultra-low flat `vy: -330/-360, vx: 650/760` + razor-white speed lines); `backflip` (pure vertical `vx: -105, vy: -840` moon-arc) vs `cork` (diagonal long torpedo twisting layout `vx: 530, vy: -785`, `0.16s` Animus slow-mo apex, twin cyan+gold DNA double-helix); `reverse` (back-to-camera vertical pirouette `vx: 175, vy: -845` + crimson-amber S-ribbon) vs `gainer` (open arched sky-kick `vx: 600, vy: -690` + fiery crimson-gold parabolic crescent).
- **Simultaneous Multi-Touch Landscape-First Controls**: Added `engine.setJoystick(x, y)` with unified `_getMoveAxis()` so continuous movement input never blocks or drops `triggerMove()` or `jump`. Dedicated bottom-left Animus virtual joystick tracks its own `_joyPointerId` via `setPointerCapture` + `touch-action: none`, while right-thumb `JUMP`/`VAULT`/`SYNC` + `4×2` 8-move pad fire immediately on `pointerdown` with zero overlap (`844×390` landscape top bar compressed to `30px`). Added `viewport-fit=cover` in both `index.html` and `scripts/build.js`, progressive `screen.orientation.lock('landscape')`, and a dismissible `"ROTATE TO LANDSCAPE"` overlay on narrow mobile portrait.

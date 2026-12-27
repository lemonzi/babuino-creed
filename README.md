# Creed of the Canopy: Babuino

An **Assassin's Creed × Jungle Parkour** 2D platformer starring a hooded **Babuino Assassin** traversing ancient sunlit Mayan temples, emerald misty aqueducts, and a twilight crimson sanctum using **8 signature parkour moves** — built with pure HTML5 Canvas, procedural 2-bone IK animation, procedural Web Audio, and zero external dependencies.

**Play Live:** [https://lemonzi.github.io/babuino-creed/](https://lemonzi.github.io/babuino-creed/)

---

## Features

- **Articulated Babuino Assassin**: Procedural 2-bone analytical IK character with elongated baboon snout, cheek tufts, shoulder mane, 6-segment curved tail, pointed Eagle-Beak ivory Assassin hood with crimson lining & gold trim, Verlet silk hood cape & crimson waist sash, and distinct animations for all 12 core states + all 8 parkour moves.
- **3 Handcrafted Jungle Temple Sequences**:
  - **Sequence I — Dawn of the Canopy**: Golden-amber sunrise Mayan temple terraces with diegetic cues introducing all 8 moves.
  - **Sequence II — Emerald Aqueduct**: Luminous jade-turquoise mist, ancient stone aqueduct arches, cascading waterfalls, and multi-tier shortcuts.
  - **Sequence III — Crimson Eagle Sanctum**: Torchlit twilight temple citadel with flickering braziers, tight Thief corridors, and a soaring spire ascent.
- **Eagle Vision (`E`)**: Smoothly shifts the canopy into nocturnal Animus cobalt-indigo, illuminating vaults in molten gold, climbable ledges & beams in electric cyan, hazards in crimson, and relics/viewpoints in white-gold.
- **Viewpoint Synchronization & Leap of Faith (`F`)**: Perch atop each sequence's Eagle Beam, trigger the iconic sweeping synchronization camera & scattering white doves, and dive into the crimson-petal hay bed below.
- **Procedural Web Audio**: Zero audio files — synthesized canopy wind, distant jungle birds, flow-adaptive plucked lute/oud motif, move-specific parkour SFX, Eagle Vision resonance, and synthesized Eagle Screech.
- **Responsive Animus HUD & Mobile Support**: Unobstructed desktop HUD with 8-move mastery dock & Codex modal, plus a compact mobile layout (`4×2` 8-move dock + touch pads).
- **100% Offline Single-File Build**: Bundles into a self-contained [`dist/babuino-creed.html`](dist/babuino-creed.html) (~511 KB) with inline SVG favicon and zero external network requests.

---

## Controls & 8 Signature Parkour Moves

### Core Controls
| Action | Keys |
| :--- | :--- |
| Move Left / Right | `A` / `D` or `←` / `→` |
| Jump / Wall-Kick / Ledge Mantle | `Space` / `W` / `↑` |
| Smart Contextual Vault | `Shift` or `V` |
| Eagle Vision | `E` |
| Synchronize at Viewpoint | `F` |
| Pause / 8-Move Codex | `P` or `Esc` |
| Mute Audio | `M` |
| Quick Restart | `Backspace` |

### The 8 Parkour Moves
| # | Move | Keys | Category | Signature Role |
| :-: | :--- | :---: | :---: | :--- |
| 1 | **Backflip** (*Shadow Ascent*) | `1` / `Q` | Flip | High vertical leap + slight backward hop to reach overhanging ledges |
| 2 | **Front Flip** (*Crimson Roll*) | `2` / `Z` | Flip | Speed-preserving forward somersault that clears low thorns & auto-rolls |
| 3 | **Side Flip** (*Canopy Barrel*) | `3` / `X` | Flip | Nimble 2.5D sideways barrel-tuck with compact hitbox for tight gaps |
| 4 | **Kong Vault** (*Primate Surge*) | `4` / `K` | Vault | Horizontal hand-plant dive-vault launching explosively across wide chasms |
| 5 | **Reverse Vault** (*Whirlwind Feint*) | `5` / `R` | Vault | 360° backward-spin vault with high upward pop onto elevated temple tiers |
| 6 | **Gainer** (*Moon-Kick Arc*) | `6` / `G` | Trick | Forward-traveling moon-kick backflip with sweeping crimson-gold arc |
| 7 | **Cork** (*Animus Helix*) | `7` / `C` | Trick | Off-axis twisting corkscrew with twin cyan-gold DNA helix ribbon & top score |
| 8 | **Thief Vault** (*Phantom Stride*) | `8` / `T` | Vault | Sleek legs-first low-arc speed vault preserving maximum ground flow |

> **Perfect Vault Bonus**: Trigger **Kong**, **Reverse**, or **Thief** (or press `Shift`/`V` Smart Vault) when approaching any carved vault altar or parkour rail to anchor hands cleanly onto the obstacle for boosted launch velocity, micro-hitstop, and bonus Sync points.

---

## Build & Verify

```bash
# Bundle src/styles.css + all 9 src/*.js modules into dist/babuino-creed.html
node scripts/build.js

# Run automated Node verification (syntax, level validation, all 8 moves, vault bonuses, Eagle Vision, Leap of Faith, offline bundle)
node tests/verify.mjs
```

Play locally by opening `index.html` (dev) or `dist/babuino-creed.html` (standalone offline build) in any modern browser.

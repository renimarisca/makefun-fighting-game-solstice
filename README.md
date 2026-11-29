# Solstice Rumble: Sky Totems

[![Bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/renimarisca/makefun-fighting-game-solstice/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/renimarisca/makefun-fighting-game-solstice/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

[Bounty: Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A bright cel-shaded multi-platform ring-out arena brawler for two players on one keyboard. TERRA the earth golem vs ZEPHYR the sky tengu (plus PYRA the solar fox and KORU the tidal turtle on the roster) fight on floating islands above the Sun-Dial Sanctum. There is no health bar to drain — every hit raises your knockback %, and the further it climbs, the further you fly. Get launched past the blast zones and you lose a stock. Three stocks each; last totem standing wins.

## How to play

Serve the game locally (no build step, no network — everything is a file under `game/`):

```sh
node serve.ts
# open http://localhost:8080
```

The game boots straight into a mid-air clash — no title screen. For the first seconds both fighters are driven by attract-mode AI; press any control key to take over that side.

### Controls — P1 (TERRA)

| Key | Action |
| --- | --- |
| A / D | Run |
| W | Jump / double-jump (press twice in the air) |
| S | Fast-fall in the air, drop through platforms, Stone Shield on the ground |
| F | Boulder Jab |
| G | Heavy Smash (S+G in mid-air = Meteor Spike) |
| H | Magma Grapple Tether (recovery) |

### Controls — P2 (ZEPHYR)

| Key | Action |
| --- | --- |
| ← / → | Run |
| ↑ | Jump / double-jump |
| ↓ | Fast-fall, Wind Bubble Shield on the ground |
| K | Gale Slash |
| L | Tornado Smash (↓+L in mid-air = Diving Cyclone Spike) |
| ; | Wind Hook Recovery (tether) |

### Extras

- **V** — toggle knockback trajectory-vector preview
- **B** — toggle P2 between a human and an AI bot
- **N** — cycle stage hazards: off → Lava Geyser → Monsoon Gust
- **1 / 2** — swap P1 / P2 fighter (or click a fighter's name card)
- **M** — mute procedural sound
- **Space** — play again after a victory

The canyon updraft in the middle of the stage lifts fighters upward. All sound is synthesised live with the Web Audio API (marimba jumps, noise-burst smashes, updraft arpeggios) — zero audio assets.

## Screenshots

Deterministic scenes for capture: `?shot=1` (t=0 clash), `?shot=2` (ring-out blast & tether save), `?shot=3` (PYRA vs KORU, hazards, split platform), `?shot=4` (victory totem ceremony & analytics).

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` + `screenshots/` to the output dir and writes `dossier.json`.

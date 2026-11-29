# Solstice Rumble: Sky Totems

[![Bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/renimarisca/makefun-fighting-game-solstice/rank.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/renimarisca/makefun-fighting-game-solstice/reward.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)

A two-player ring-out arena brawler for the make.fun
[best-two-player-fighting-game-20261129-1200](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
competition. No health bar to drain — every hit raises your knockback % (0–300%),
and the further you fly, the closer you are to being rung out of the Sun-Dial
Sanctum. Lose all 3 stocks and the other totem takes the ceremony.

## How to play

Two fighters share one screen in the Sun-Dial Sanctum, a floating ruin above a
canyon. A canyon updraft lifts anyone caught in its shaft, floating rune slabs
can be cracked and broken, and the sun-dial vent erupts with hazards. Launch
vectors preview where a hit will send a fighter, so every smash is a readable
gamble: chase the ring-out, or save yourself with a tether-grapple back to the
island.

**Roster (4 totems):**

| Fighter | Style | Weight |
| --- | --- | --- |
| TERRA — Earth Golem | Boulder Jab, Magma Grapple Tether, Meteor Slam | Heavy (118% power) |
| ZEPHYR — Sky Tengu | Gale Slash, Wind Hook Recovery, Cyclone Spike | Light (84% power) |
| PYRA — Solar Fox | Sunflare Dash, Ember Spin | Balanced |
| KORU — Tidal Turtle | Tide Shell, Wave Crash | Super-heavy |

**Controls:**

| | P1 — TERRA | P2 — ZEPHYR |
| --- | --- | --- |
| Move & double-jump | W A S D | Arrow keys |
| Jab | F | K |
| Heavy smash | G | L |
| Grapple tether (recovery) | H | ; |
| Shield / fast-fall | S | ↓ |
| Mid-air meteor / cyclone spike | S+G | ↓+L |

Shared: **V** toggle launch vectors · **B** toggle the P2 AI bot · **N** cycle
hazards (off → Lava Geyser → Monsoon Gust) · **1** / **2** swap P1/P2 fighter
(or click a name card) · **M** mute · **Space** play again after victory ·
**P** pause.

All sound is procedural Web Audio (marimba plucks, filtered noise, rising
arpeggios) — no audio assets, no network requests, everything inline.

## Screenshots

1. `1-clash.png` — the opening clash: TERRA's Magma Uppercut meets ZEPHYR's
   Whirlwind Kick under the launch vector.
2. `2-ring-out.png` — ring-out blast and tether save: TERRA at 186% flies out
   left while ZEPHYR hooks back to the island.
3. `3-roster-hazards.png` — PYRA vs KORU as the sun-dial erupts and the main
   island splits in two.
4. `4-victory.png` — the Victory Totem Ceremony: ZEPHYR on the Golden Totem
   Pillar with the match analytics scoreboard.

## Play locally

```sh
node serve.ts
# open http://localhost:8080
```

Deterministic scenes: `http://localhost:8080/?shot=1` … `?shot=4`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page (fixed 1024×576 canvas, CSS-scaled)
- `game/src/config.js` — palette, stage geometry, roster
- `game/src/world.js` — physics, knockback %, stocks, ring-outs, hazards, bot
- `game/src/fighters.js` — the four hand-drawn totem sprites
- `game/src/render.js` — sky, stage, vectors, impact bursts, HUD cards
- `game/src/audio.js` — procedural Web Audio sounds
- `game/src/input.js` — keyboard + mouse input
- `game/src/shots.js` — the four deterministic screenshot scenes
- `game/src/main.js` — boot, fixed-step loop, attract-mode AI
- `main.ts` — the hand-in program (writes `dossier.json` via `vendor/makefun-game.ts`)
- `serve.ts` — local static server for `game/`

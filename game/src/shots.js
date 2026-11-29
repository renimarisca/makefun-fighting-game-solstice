// Solstice Rumble: Sky Totems — deterministic screenshot scenes (?shot=1..4).
// Each scene sets up an exact, frozen game state straight from the spec, so a
// playtest agent can capture the four screenshots deterministically. The game
// is paused while a shot scene is staged (no physics stepping), so the frame
// never drifts between loads. Shot 1 is the default t=0 clash.
import { freshState, stageClash, burst, FIGHTERS } from './game.js';

function setFighter(f, key, x, y, facing, damage, stocks) {
  f.key = key; f.def = FIGHTERS[key];
  f.x = x; f.y = y; f.vx = 0; f.vy = 0; f.facing = facing;
  f.damage = damage; f.stocks = stocks; f.dead = false; f.state = 'idle';
  f.stateT = 0; f.attackT = 0; f.hitT = 0; f.tether = null; f.jumps = 2;
}

// Shot 2 — Ring-Out Blast & Tether Save: TERRA 186% blasted off the left edge,
// ZEPHYR mid-recovery on a green wind tether back to the side platform.
export function stageShot2(state) {
  stageClash(state);
  setFighter(state.p1, 'TERRA', 12, 300, 1, 186, 2);
  state.p1.vx = -14; state.p1.vy = -4; state.p1.state = 'hit'; state.p1.hitT = 20;
  setFighter(state.p2, 'ZEPHYR', 700, 330, -1, 84, 3);
  state.p2.tether = { x: 784, y: 255, t: 10 };
  state.p2.vy = -3; state.p2.state = 'idle';
  state.vector = { x1: 12, y1: 300, cx: -40, cy: 180, x2: -80, y2: 120, speed: 212 };
  state.impact = { x: 60, y: 300, t: 0 };
  state.callout = { text: 'RING-OUT! LAVA PILLAR', sub: 'STOCK LOST! 2 REMAINING — ZEPHYR tethers home', t: 0 };
  burst(state, 40, 300, 30, '#E63946');
  burst(state, 40, 300, 14, '#FFBE0B');
  state.p1.peakSpeed = 212;
  state.paused = true;
}

// Shot 3 — 4-Element Roster & Hazards: PYRA vs KORU, solar beam erupting from
// the sun-dial, main island split into two tilted halves with debris.
export function stageShot3(state) {
  stageClash(state);
  setFighter(state.p1, 'PYRA', 400, 300, 1, 96, 3);
  state.p1.state = 'attack'; state.p1.attackKind = 'smash'; state.p1.attackT = 10;
  setFighter(state.p2, 'KORU', 640, 310, -1, 132, 2);
  state.p2.state = 'hit'; state.p2.hitT = 12;
  state.splitMain = true;
  state.solarBeam = { t: 0 };
  state.hazard = 'geyser';
  state.geyser = { x: 512, top: 200, t: 30 };
  state.vector = { x1: 640, y1: 310, cx: 780, cy: 200, x2: 900, y2: 130, speed: 168 };
  state.impact = { x: 520, y: 280, t: 0 };
  state.callout = { text: 'SOLAR ERUPTION! +19%', sub: 'PYRA vs KORU — the Sanctum splits apart', t: 0 };
  burst(state, 520, 280, 22, '#FFE066');
  state.paused = true;
}

// Shot 4 — Victory Totem Ceremony & Analytics: ZEPHYR crowned on the golden
// totem pillar with confetti runes and the scoreboard.
export function stageShot4(state) {
  stageClash(state);
  setFighter(state.p1, 'TERRA', 380, 333, 1, 210, 0);
  state.p1.dead = true;
  setFighter(state.p2, 'ZEPHYR', 512, 268, 1, 84, 2);
  state.winner = state.p2;
  state.p2.ringOuts = 3; state.p2.peakSpeed = 210; state.p2.spikes = 2;
  state.p2.stocks = 2;
  state.callout = null; state.vector = null; state.impact = null;
  burst(state, 512, 240, 24, '#FFBE0B');
  state.paused = true;
}

/** Stage shot "1".."4" (anything else is shot 1) and return its label. */
export function stageShot(name, state) {
  const s = freshState();
  Object.assign(state, s);
  if (name === '2') { stageShot2(state); return 'shot-2-ring-out'; }
  if (name === '3') { stageShot3(state); return 'shot-3-roster-hazards'; }
  if (name === '4') { stageShot4(state); return 'shot-4-victory'; }
  stageClash(state);
  state.paused = true; // shot 1 is the frozen t=0 keyframe, never drifts
  return 'shot-1-clash';
}

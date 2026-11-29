// Deterministic screenshot scenes behind ?shot=1..4. Each one sets the world to the
// exact keyframe the brief pins down, then the renderer paints it twice and main.js
// sets window.__shotReady. No randomness survives: every number here is fixed.
import { STAGE, rosterById } from './config.js';
import { PHASE_VICTORY, createWorld, makeFighter } from './world.js';

/** Shot 1 — the t=0 mid-clash keyframe, exactly as the brief pins it. */
function stageClash(state) {
  state.p1 = makeFighter(rosterById('terra'), 455, 235, 1);
  state.p1.vy = -6;
  state.p1.damagePct = 118;
  state.p1.pose = 'smash';
  state.p2 = makeFighter(rosterById('zephyr'), 545, 175, -1);
  state.p2.vy = 5;
  state.p2.damagePct = 84;
  state.p2.pose = 'hurt';
  state.p1.stocks = 3;
  state.p2.stocks = 3;
  state.timeLeft = 102;
  state.vector = { x1: 545, y1: 175, cx: 720, cy: 80, x2: 920, y2: 95, speed: 145 };
  state.impact = { x: 500, y: 205, t: 6, text: 'SMASH COUNTER! +24%' };
  state.hazard = 'off';
  state.showVectors = true;
  state.botP2 = true;
}

/** Shot 2 — ring-out blast and a tether save. */
function stageRingOut(state) {
  state.p1 = makeFighter(rosterById('terra'), 60, 300, 1);
  state.p1.vx = -13;
  state.p1.vy = -4;
  state.p1.damagePct = 186;
  state.p1.pose = 'hurt';
  state.p1.stocks = 2;
  state.p2 = makeFighter(rosterById('zephyr'), 300, 330, 1);
  state.p2.damagePct = 84;
  state.p2.stocks = 3;
  state.p2.tether = { x: 172, y: 361, t: 12 };
  state.timeLeft = 88;
  state.ringOutBanner = {
    text: 'RING-OUT! TERRA LOSES A STOCK — 2 REMAINING',
    sub: 'LAVA PILLAR ERUPTS FROM THE CANYON',
    t: 20,
  };
  state.impact = { x: 96, y: 290, t: 10, text: 'RING-OUT! LAVA PILLAR' };
  state.vector = { x1: 120, y1: 280, cx: 60, cy: 180, x2: 18, y2: 120, speed: 210 };
  state.hazard = 'lava';
  state.geyser = { x: 300, t: 12, dur: 45 };
  for (let i = 0; i < 22; i += 1) {
    const a = (i / 22) * Math.PI * 2;
    state.particles.push({
      x: 96 + Math.cos(a) * 30, y: 290 + Math.sin(a) * 24,
      vx: Math.cos(a) * 3, vy: Math.sin(a) * 3 - 1,
      life: 40, max: 40, color: i % 2 ? '#E76F51' : '#FFBE0B', size: 4,
    });
  }
}

/** Shot 3 — the 4-element roster and hazards: PYRA vs KORU, sun-dial erupting. */
function stageRosterHazards(state) {
  state.p1 = makeFighter(rosterById('pyra'), 400, 320, 1);
  state.p1.damagePct = 96;
  state.p1.pose = 'smash';
  state.p2 = makeFighter(rosterById('koru'), 620, 320, -1);
  state.p2.damagePct = 132;
  state.p2.pose = 'shield';
  state.p2.shield = true;
  state.timeLeft = 64;
  state.hazard = 'monsoon';
  state.gust = 0.3;
  state.geyser = { x: 512, t: 8, dur: 45 };
  // The main island splits: draw two tilted halves via the split flag the renderer reads.
  state.islandSplit = true;
  state.vector = { x1: 620, y1: 300, cx: 700, cy: 200, x2: 800, y2: 150, speed: 178 };
  state.impact = { x: 512, y: 300, t: 8, text: 'SOLAR BEAM ERUPTS!' };
  for (let i = 0; i < 14; i += 1) {
    state.particles.push({
      x: 380 + i * 20, y: 380 + (i % 3) * 12,
      vx: (i % 2 ? 1 : -1) * 2, vy: -2 - (i % 4),
      life: 44, max: 44, color: '#8D6E63', size: 5,
    });
  }
}

/** Shot 4 — victory totem ceremony and analytics. */
function stageVictory(state) {
  state.p1 = makeFighter(rosterById('terra'), 380, 365, 1);
  state.p1.damagePct = 210;
  state.p1.stocks = 0;
  state.p2 = makeFighter(rosterById('zephyr'), 644, 365, -1);
  state.p2.damagePct = 84;
  state.p2.stocks = 2;
  state.phase = PHASE_VICTORY;
  state.winner = state.p2;
  state.loser = state.p1;
  state.timeLeft = 41;
  state.ringOuts = { p1: 2, p2: 1 };
  state.peakKnockback = 210;
  state.meteorSpikes = 2;
  for (let i = 0; i < 26; i += 1) {
    state.particles.push({
      x: 180 + ((i * 37) % 700), y: 60 + ((i * 53) % 200),
      vx: 0.4, vy: 1.2, life: 160, max: 160,
      color: ['#FFBE0B', '#2A9D8F', '#E76F51', '#7FE3E0'][i % 4], size: 4,
    });
  }
}

export function stageShot(name, state) {
  const fresh = createWorld();
  Object.keys(fresh).forEach((k) => { state[k] = fresh[k]; });
  if (name === '2') stageRingOut(state);
  else if (name === '3') stageRosterHazards(state);
  else if (name === '4') stageVictory(state);
  else stageClash(state);
}

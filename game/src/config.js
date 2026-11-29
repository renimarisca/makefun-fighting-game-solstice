// Solstice Rumble: Sky Totems — shared constants, palette, stage geometry and roster.
// Everything the renderer, the world and the shot stager agree on lives here.
export const W = 1024;
export const H = 576;
export const STEP = 1 / 60;
export const GRAVITY = 0.55;
export const BLAST = { left: -70, right: 1094, top: -90, bottom: 640 };

export const INK = '#1D1E2C';
export const CREAM = '#FFF8E7';
export const PARCHMENT = '#FFFDF9';
export const TERRA_COTTA = '#E07A5F';
export const RUIN_RED = '#E76F51';
export const JADE = '#2A9D8F';
export const SUNSET = '#F4A261';
export const GOLD = '#FFBE0B';
export const LAUNCH_RED = '#E63946';
export const CYAN = '#7FE3E0';

export const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

/** The stage: Sun-Dial Sanctum, a floating ruin above a canyon. */
export const STAGE = {
  name: 'SUN-DIAL SANCTUM',
  island: { x: 172, y: 365, w: 680, h: 65 },
  platforms: [
    { x: 130, y: 255, w: 220, h: 24, hp: 3 },
    { x: 674, y: 255, w: 220, h: 24, hp: 3 },
  ],
  canyon: { x0: 462, x1: 562, y0: 120, y1: 365, lift: 18 },
  sunDial: { x: 512, y: 365, r: 46 },
};

export const MATCH = {
  stocks: 3,
  timeSeconds: 102,
  maxDamage: 300,
};

/**
 * The four Sky Totems. `weight` scales how far knockback throws them (lower = flies
 * farther), `power` scales the damage their hits deal, `speed` their run speed.
 */
export const ROSTER = [
  {
    id: 'terra', name: 'TERRA', title: 'EARTH GOLEM', body: '#8D6E63', belly: '#A1887F',
    accent: '#E76F51', glow: '#FF8A5C', weight: 1.25, power: 1.18, speed: 2.9,
    blurb: 'Jab • Grapple',
  },
  {
    id: 'zephyr', name: 'ZEPHYR', title: 'SKY TENGU', body: '#2A9D8F', belly: '#7FE3E0',
    accent: '#F4A261', glow: '#FFD166', weight: 0.84, power: 0.84, speed: 3.8,
    blurb: 'Slash • Wind Hook',
  },
  {
    id: 'pyra', name: 'PYRA', title: 'SOLAR FOX', body: '#E76F51', belly: '#FFD166',
    accent: '#FFBE0B', glow: '#FFE066', weight: 0.95, power: 1.05, speed: 3.6,
    blurb: 'Dash • Ember Spin',
  },
  {
    id: 'koru', name: 'KORU', title: 'TIDAL TURTLE', body: '#118AB2', belly: '#7FE3E0',
    accent: '#06D6A0', glow: '#90E0EF', weight: 1.4, power: 0.95, speed: 2.6,
    blurb: 'Shell • Wave Crash',
  },
];

export function rosterById(id) {
  return ROSTER.find((f) => f.id === id) ?? ROSTER[0];
}

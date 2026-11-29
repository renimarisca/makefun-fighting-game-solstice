// Solstice Rumble: Sky Totems — engine + renderer (account 2, @reni).
// A bright cel-shaded multi-platform ring-out brawler on a 1024x576 canvas.
// TERRA vs ZEPHYR (plus PYRA and KORU on the roster), knockback % instead of
// HP, ring-out blast zones, tether-grapple recovery, canyon updrafts,
// destructible platforms and stage hazards. Plain canvas 2D, no assets.
import { SoundFX } from './audio.js';

export const W = 1024;
export const H = 576;
export const INK = '#1D1E2C';
export const SKY = '#FFF8E7';
export const TERRA_C = '#E07A5F';
export const JADE = '#2A9D8F';
export const SUN = '#FFBE0B';
export const CORAL = '#E63946';

export const FIGHTERS = {
  TERRA: { name: 'TERRA', title: 'EARTH', color: '#E07A5F', dark: '#B85C42', accent: '#FFBE0B', weight: 1.25, speed: 3.1, jump: 11.5, desc: 'Earth Golem' },
  ZEPHYR: { name: 'ZEPHYR', title: 'SKY', color: '#2A9D8F', dark: '#1F7A70', accent: '#FFD166', weight: 0.9, speed: 3.9, jump: 12.5, desc: 'Sky Tengu' },
  PYRA: { name: 'PYRA', title: 'SOLAR', color: '#F4845F', dark: '#C75B39', accent: '#FFE066', weight: 1.0, speed: 3.6, jump: 12.0, desc: 'Solar Fox' },
  KORU: { name: 'KORU', title: 'TIDAL', color: '#457B9D', dark: '#2F5A76', accent: '#A8DADC', weight: 1.35, speed: 2.8, jump: 11.0, desc: 'Tidal Turtle' },
};
export const ROSTER = ['TERRA', 'ZEPHYR', 'PYRA', 'KORU'];

const GRAVITY = 0.55;
const BLAST = { left: -90, right: W + 90, top: -140, bottom: 640 };

function makeFighter(key, x, y, facing) {
  const def = FIGHTERS[key];
  return {
    key, def, x, y, vx: 0, vy: 0, w: 56, h: 64, facing,
    damage: 0, stocks: 3, jumps: 2, onGround: false,
    state: 'idle', stateT: 0, attackKind: null, attackT: 0, attackHit: false,
    hitT: 0, shield: false, tether: null, dead: false, respawnT: 0,
    wins: 0, ringOuts: 0, spikes: 0, peakSpeed: 0,
  };
}

export function freshState() {
  return {
    time: 102, // 01:42 on the clock, per spec
    p1: makeFighter('TERRA', 455, 235, 1),
    p2: makeFighter('ZEPHYR', 545, 175, -1),
    showVectors: true,
    vsAI: false, // false = 2P local; true = P2 is a bot
    humanP1: false, // attract-mode AI drives both until a keydown
    humanP2: false,
    hazard: 'none', // none | geyser | monsoon
    hazardT: 0,
    geyser: null, // {x, t} active eruption
    gust: 0, // current monsoon push
    platforms: [
      { x: 172, y: 365, w: 680, h: 65, kind: 'main', hp: 3, broken: false, tilt: 0 },
      { x: 130, y: 255, w: 220, h: 24, kind: 'side', hp: 99, broken: false, tilt: 0 },
      { x: 674, y: 255, w: 220, h: 24, kind: 'side', hp: 99, broken: false, tilt: 0 },
    ],
    splitMain: false, // shot 3: main island cracked into two tilted halves
    particles: [],
    floats: [], // floating combat text
    vector: null, // live launch-vector preview {x1,y1,cx,cy,x2,y2,speed}
    impact: null, // comic impact star {x,y,t}
    callout: null, // {text, sub, t}
    winner: null,
    paused: false,
    shake: 0,
    frame: 0,
    solarBeam: null, // shot 3: {t}
    log: [],
  };
}

// ---- t=0 keyframe: synchronous pre-simulated mid-air clash (spec section b) ----
export function stageClash(state) {
  const s = state;
  s.p1 = makeFighter('TERRA', 455, 235, 1);
  s.p2 = makeFighter('ZEPHYR', 545, 175, -1);
  s.p1.vy = -6; s.p1.state = 'attack'; s.p1.attackKind = 'uppercut'; s.p1.attackT = 6;
  s.p2.vy = 5; s.p2.state = 'attack'; s.p2.attackKind = 'divekick'; s.p2.attackT = 6;
  s.p1.damage = 118; s.p2.damage = 84;
  s.p1.stocks = 3; s.p2.stocks = 3;
  s.time = 102;
  s.vector = { x1: 545, y1: 175, cx: 720, cy: 80, x2: 920, y2: 95, speed: 145 };
  s.impact = { x: 500, y: 205, t: 0 };
  s.callout = { text: 'SMASH COUNTER! +24%', sub: 'TERRA uppercut meets ZEPHYR dive-kick', t: 0 };
  s.winner = null; s.splitMain = false; s.solarBeam = null;
  s.platforms = freshState().platforms;
  burst(s, 500, 205, 26, SUN);
  burst(s, 500, 205, 10, '#FFFFFF');
  s.p1.peakSpeed = 145; s.p2.peakSpeed = 145;
}

export function burst(state, x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const sp = 2 + Math.random() * 5;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 26 + Math.random() * 14, max: 40, color, r: 3 + Math.random() * 4, kind: 'spark' });
  }
}

function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || INK, t: 0 });
}

// ---- input ----
export function emptyInput() {
  return { left: false, right: false, up: false, down: false, jab: false, smash: false, tether: false, upPressed: false, jabPressed: false, smashPressed: false, tetherPressed: false };
}

const keysDown = new Set();
export function attachInput(state, sfx, onFirstHuman) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    sfx.ensure();
    if (!e.repeat) {
      if (e.key === 'w' || e.key === 'W' || e.key === 'a' || e.key === 'A' || e.key === 's' || e.key === 'S' || e.key === 'd' || e.key === 'D' || e.key === 'f' || e.key === 'F' || e.key === 'g' || e.key === 'G' || e.key === 'h' || e.key === 'H') {
        if (!state.humanP1) { state.humanP1 = true; if (onFirstHuman) onFirstHuman('P1'); }
      }
      if (e.key.startsWith('Arrow') || e.key === 'k' || e.key === 'K' || e.key === 'l' || e.key === 'L' || e.key === ';' || e.key === ':') {
        if (!state.humanP2) { state.humanP2 = true; if (onFirstHuman) onFirstHuman('P2'); }
      }
      if (e.key === ' ') {
        if (state.winner) { resetMatch(state); return; }
      }
      if (e.key === 'v' || e.key === 'V') state.showVectors = !state.showVectors;
      if (e.key === 'b' || e.key === 'B') { state.vsAI = !state.vsAI; addFloat(state, 512, 120, state.vsAI ? 'P2 = AI BOT' : '2P LOCAL', JADE); }
      if (e.key === 'n' || e.key === 'N') cycleHazard(state, sfx);
      if (e.key === '1') cycleFighter(state, state.p1, 1);
      if (e.key === '2') cycleFighter(state, state.p2, 1);
      if (e.key === 'm' || e.key === 'M') sfx.muted = !sfx.muted;
    }
    keysDown.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  window.addEventListener('keyup', (e) => keysDown.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  window.addEventListener('pointerdown', () => sfx.ensure(), { once: true });
}

export function cycleHazard(state, sfx) {
  const order = ['none', 'geyser', 'monsoon'];
  state.hazard = order[(order.indexOf(state.hazard) + 1) % order.length];
  addFloat(state, 512, 120, state.hazard === 'none' ? 'HAZARDS: OFF' : state.hazard === 'geyser' ? 'HAZARD: LAVA GEYSER' : 'HAZARD: MONSOON GUST', CORAL);
  if (sfx) sfx.hazard();
}

export function cycleFighter(state, fighter, dir) {
  const i = ROSTER.indexOf(fighter.key);
  const next = ROSTER[(i + dir + ROSTER.length) % ROSTER.length];
  fighter.key = next;
  fighter.def = FIGHTERS[next];
  addFloat(state, fighter.x, fighter.y - 60, fighter.def.name + '!', fighter.def.color);
}

function readKeys() {
  const k = keysDown;
  const p1 = emptyInput();
  p1.left = k.has('a'); p1.right = k.has('d'); p1.up = k.has('w'); p1.down = k.has('s');
  p1.jab = k.has('f'); p1.smash = k.has('g'); p1.tether = k.has('h');
  const p2 = emptyInput();
  // P2 primary scheme: arrows + K (Gale Slash) + L (Tornado Smash) + ; (Wind Hook).
  // Alternates: I = jump, U = jab, O = smash, P = tether. (J/L are NOT movement
  // alternates: L is the smash key, so reusing it to move right would clash.)
  p2.left = k.has('ArrowLeft');
  p2.right = k.has('ArrowRight');
  p2.up = k.has('ArrowUp') || k.has('i');
  p2.down = k.has('ArrowDown');
  p2.jab = k.has('k') || k.has('u');
  p2.smash = k.has('l') || k.has('o');
  p2.tether = k.has(';') || k.has('p');
  // Edge detection for jumps / attacks is handled in step() via prev snapshot.
  return { p1, p2 };
}

// ---- simple attract / bot AI ----
function botInput(state, me, foe) {
  const inp = emptyInput();
  const dx = foe.x - me.x;
  const dy = foe.y - me.y;
  const offstage = me.x < 150 || me.x > W - 150 || me.y > 400;
  if (me.y > 430 && !me.onGround) {
    // recovery: drift back toward stage, double-jump, then tether
    inp.left = me.x > 512; inp.right = me.x < 512;
    if (me.jumps > 0 && me.y > 380) inp.up = true;
    if (me.y > 460) inp.tether = true;
    return inp;
  }
  if (Math.abs(dx) > 70) { inp.left = dx < 0; inp.right = dx > 0; }
  else if (Math.abs(dy) < 40 && me.stateT <= 0) {
    inp.jab = (state.frame % 47) < 6;
    inp.smash = (state.frame % 113) < 5;
  }
  if (dy < -90 && me.onGround && (state.frame % 90) < 4) inp.up = true;
  if (foe.y > me.y + 120 && !me.onGround) inp.down = true; // fast-fall onto foe
  if (offstage && me.onGround) inp.up = true;
  return inp;
}

// ---- combat / physics step ----
function knockback(dmg, base, weight) {
  return base * (1 + dmg / 90) / weight;
}

function doAttack(state, me, foe, kind, sfx) {
  if (me.stateT > 0 || me.hitT > 0) return;
  me.state = 'attack'; me.attackKind = kind; me.attackT = kind === 'smash' ? 22 : 12; me.stateT = me.attackT; me.attackHit = false;
  if (kind === 'jab') sfx.jab();
  else if (kind === 'smash' || kind === 'meteor') sfx.smash();
  else if (kind === 'uppercut') { sfx.smash(); burst(state, me.x, me.y - 30, 12, me.def.accent); }
}

function applyHit(state, atk, def, kind, sfx) {
  const base = kind === 'smash' ? 13 : kind === 'meteor' ? 16 : kind === 'uppercut' ? 12 : kind === 'divekick' ? 11 : 7;
  const gain = kind === 'smash' ? 16 : kind === 'meteor' ? 19 : 12;
  def.damage = Math.min(300, def.damage + gain);
  const kb = knockback(def.damage, base, def.def.weight);
  const dir = atk.facing >= 0 ? 1 : -1;
  const ang = kind === 'meteor' || kind === 'divekick' ? 1.15 : kind === 'uppercut' ? -1.25 : -0.35;
  def.vx = Math.cos(ang) * kb * dir;
  def.vy = Math.sin(ang) * kb;
  if (kind === 'meteor') { def.vy = Math.abs(def.vy) + 4; def.spikes++; }
  def.state = 'hit'; def.hitT = 16; def.stateT = 16;
  const spd = Math.round(Math.hypot(def.vx, def.vy) * 11);
  def.peakSpeed = Math.max(def.peakSpeed, spd);
  atk.ringOuts += 0;
  state.vector = { x1: def.x, y1: def.y, cx: def.x + def.vx * 14, cy: def.y + def.vy * 14 - 40, x2: def.x + def.vx * 26, y2: def.y + def.vy * 26 - 30, speed: spd };
  state.impact = { x: (atk.x + def.x) / 2, y: (atk.y + def.y) / 2 - 20, t: 0 };
  state.callout = { text: kind === 'smash' ? 'HEAVY SMASH! +' + gain + '%' : kind === 'meteor' ? 'METEOR SPIKE! +' + gain + '%' : 'HIT! +' + gain + '%', sub: atk.def.name + ' → ' + def.def.name, t: 0 };
  burst(state, def.x, def.y - 20, kind === 'jab' ? 8 : 18, SUN);
  addFloat(state, def.x, def.y - 70, '+' + gain + '%', CORAL);
  state.shake = kind === 'jab' ? 3 : 7;
  if (spd > 130) sfx.clash(); else sfx.jab();
}

function tryTether(state, me, sfx) {
  if (me.tether || me.onGround || me.stateT > 0) return;
  // find nearest platform edge above/near
  let best = null;
  for (const p of state.platforms) {
    if (p.broken) continue;
    const cx = Math.max(p.x, Math.min(me.x, p.x + p.w));
    const d = Math.hypot(cx - me.x, p.y - me.y);
    if (me.y > p.y - 10 && d < 320 && (!best || d < best.d)) best = { p, d, cx };
  }
  if (!best) return;
  me.tether = { x: best.cx, y: best.p.y, t: 0 };
  me.vx = (best.cx - me.x) * 0.06;
  me.vy = -7;
  sfx.grapple();
  addFloat(state, me.x, me.y - 60, 'TETHER!', JADE);
}

function stepFighter(state, me, foe, inp, prev, sfx, dt) {
  if (me.dead) {
    me.respawnT -= dt;
    if (me.respawnT <= 0 && me.stocks > 0) {
      me.dead = false; me.x = 512; me.y = 140; me.vx = 0; me.vy = 0; me.damage = 0; me.state = 'idle';
      burst(state, 512, 140, 16, me.def.accent);
    }
    return;
  }
  if (me.hitT > 0) me.hitT -= dt;
  if (me.stateT > 0) me.stateT -= dt;
  if (me.attackT > 0) me.attackT -= dt;

  const onGroundPrev = me.onGround;
  // horizontal
  const accel = me.onGround ? 0.7 : 0.45;
  if (inp.left) { me.vx = Math.max(me.vx - accel, -me.def.speed); me.facing = -1; }
  if (inp.right) { me.vx = Math.min(me.vx + accel, me.def.speed); me.facing = 1; }
  if (!inp.left && !inp.right) me.vx *= me.onGround ? 0.7 : 0.94;
  // jump / double jump (edge)
  if (inp.up && !prev.up) {
    if (me.onGround) { me.vy = -me.def.jump; me.jumps = 1; me.onGround = false; sfx.jump(); burst(state, me.x, me.y + 26, 6, '#FFFFFF'); }
    else if (me.jumps > 0) { me.vy = -me.def.jump * 0.92; me.jumps--; sfx.doubleJump(); burst(state, me.x, me.y + 26, 8, me.def.accent); }
  }
  // fast-fall
  if (inp.down && !me.onGround) me.vy = Math.min(me.vy + 0.9, 14);
  // shield
  me.shield = inp.down && me.onGround;
  // attacks (edge)
  if (inp.jab && !prev.jab) doAttack(state, me, foe, 'jab', sfx);
  if (inp.smash && !prev.smash) {
    if (!me.onGround && inp.down) doAttack(state, me, foe, 'meteor', sfx);
    else if (!me.onGround && inp.up) doAttack(state, me, foe, 'uppercut', sfx);
    else doAttack(state, me, foe, 'smash', sfx);
  }
  if (inp.tether && !prev.tether) tryTether(state, me, sfx);

  // updraft: canyon vent x 462..562 lifts fighters below y 365
  if (me.x > 462 && me.x < 562 && me.y > 120 && me.y < 365 && me.vy > -2) {
    me.vy -= 0.35;
    if (state.frame % 20 === 0) state.particles.push({ x: me.x + (Math.random() - 0.5) * 40, y: me.y + 30, vx: 0, vy: -2.4, life: 30, max: 30, color: '#BFE8E2', r: 3, kind: 'wisp' });
  }
  // monsoon gust pushes everyone horizontally
  if (state.gust !== 0) me.vx += state.gust * 0.02;

  // tether pull
  if (me.tether) {
    me.tether.t += dt;
    const dx = me.tether.x - me.x, dy = me.tether.y - me.y;
    const d = Math.hypot(dx, dy) || 1;
    me.vx += (dx / d) * 0.55; me.vy += (dy / d) * 0.55 - 0.12;
    if (d < 46 || me.tether.t > 50) { me.tether = null; me.jumps = 1; me.vy = -6; }
  }

  me.vy = Math.min(me.vy + GRAVITY, 15);
  me.x += me.vx; me.y += me.vy;

  // platform collision (land on top only, unless dropping through with down)
  me.onGround = false;
  for (const p of state.platforms) {
    if (p.broken) continue;
    const top = p.y + (p.tilt ? Math.sin(p.tilt) * ((me.x - (p.x + p.w / 2)) / p.w) * 30 : 0);
    if (me.vy >= 0 && me.x + me.w / 2 > p.x + 6 && me.x - me.w / 2 < p.x + p.w - 6) {
      const prevBottom = me.y - me.vy + me.h / 2;
      const bottom = me.y + me.h / 2;
      if (prevBottom <= top + 8 && bottom >= top) {
        me.y = top - me.h / 2; me.vy = 0; me.onGround = true; me.jumps = 2;
        if (!onGroundPrev && me.state !== 'attack') { sfx.land(); }
        if (p.kind === 'main' && Math.abs(me.vx) > 2) { /* dust */ }
      }
    }
  }
  if (me.onGround && me.state !== 'attack') me.state = (inp.left || inp.right) ? 'run' : 'idle';

  // attack hit check (mid-swing)
  if (me.state === 'attack' && me.attackT > 4 && !me.attackHit) {
    const range = me.attackKind === 'smash' || me.attackKind === 'meteor' ? 78 : 64;
    const ax = me.x + me.facing * 40, ay = me.y - 6;
    const d = Math.hypot(foe.x - ax, foe.y - ay);
    if (!foe.dead && d < range && foe.hitT <= 0) {
      me.attackHit = true;
      let kind = me.attackKind;
      if (kind === 'smash' && !me.onGround && inp.down) kind = 'meteor';
      if (kind === 'jab' && !me.onGround && inp.up) kind = 'uppercut';
      applyHit(state, me, foe, kind, sfx);
    }
  }

  // lava geyser damage
  if (state.geyser && !me.dead) {
    const g = state.geyser;
    if (Math.abs(me.x - g.x) < 34 && me.y > g.top && me.y < 430 && me.hitT <= 0) {
      me.damage = Math.min(300, me.damage + 8);
      me.vy = -9; me.vx = (me.x < g.x ? -1 : 1) * 4; me.hitT = 20;
      addFloat(state, me.x, me.y - 70, 'LAVA! +8%', CORAL);
    }
  }

  // ring-out
  if (!me.dead && (me.x < BLAST.left || me.x > BLAST.right || me.y < BLAST.top || me.y > BLAST.bottom)) {
    me.stocks--;
    me.dead = true; me.respawnT = 70; me.tether = null;
    foe.ringOuts++;
    burst(state, Math.max(40, Math.min(W - 40, me.x)), Math.max(60, Math.min(500, me.y)), 30, CORAL);
    state.callout = { text: 'RING-OUT! ' + me.def.name + ' LOSES A STOCK', sub: (foe.def.name + ' scores • ' + me.stocks + ' stocks left'), t: 0 };
    sfx.ringOut();
    state.shake = 10;
    if (me.stocks <= 0) {
      state.winner = foe;
      sfx.victory();
    } else {
      addFloat(state, 512, 200, 'STOCK LOST! ' + me.stocks + ' REMAINING', CORAL);
    }
  }
}

export function resetMatch(state) {
  const p1key = state.p1.key, p2key = state.p2.key;
  const s = freshState();
  s.showVectors = state.showVectors; s.vsAI = state.vsAI;
  s.humanP1 = state.humanP1; s.humanP2 = state.humanP2;
  s.p1 = makeFighter(p1key, 380, 300, 1);
  s.p2 = makeFighter(p2key, 644, 300, -1);
  s.p1.onGround = true; s.p2.onGround = true;
  s.p1.y = 365 - 32; s.p2.y = 365 - 32;
  Object.assign(state, s);
}

export function step(state, sfx, prevInputs) {
  if (state.paused || state.winner) {
    // still age particles / callouts so victory frames stay alive
    ageFx(state);
    return;
  }
  state.frame++;
  if (state.frame % 60 === 0 && state.time > 0) state.time--;

  // hazards
  state.hazardT++;
  if (state.hazard === 'geyser') {
    if (state.hazardT % 240 === 0) {
      state.geyser = { x: 300 + Math.random() * 424, top: 180, t: 0 };
      sfx.hazard();
    }
    if (state.geyser) { state.geyser.t++; if (state.geyser.t > 70) state.geyser = null; }
  } else state.geyser = null;
  if (state.hazard === 'monsoon') {
    state.gust = Math.sin(state.hazardT / 90) * 1.6;
    if (state.frame % 12 === 0) state.particles.push({ x: state.gust > 0 ? -10 : W + 10, y: 80 + Math.random() * 300, vx: state.gust * 4, vy: 0, life: 60, max: 60, color: '#D8F3EE', r: 4, kind: 'wisp' });
  } else state.gust = 0;

  const keys = readKeys();
  const p1in = state.humanP1 ? keys.p1 : botInput(state, state.p1, state.p2);
  const p2in = (state.vsAI || !state.humanP2) ? botInput(state, state.p2, state.p1) : keys.p2;
  stepFighter(state, state.p1, state.p2, p1in, prevInputs.p1, sfx, 1);
  stepFighter(state, state.p2, state.p1, p2in, prevInputs.p2, sfx, 1);
  prevInputs.p1 = { ...keys.p1, up: p1in.up, jab: p1in.jab, smash: p1in.smash, tether: p1in.tether };
  prevInputs.p2 = { ...keys.p2, up: p2in.up, jab: p2in.jab, smash: p2in.smash, tether: p2in.tether };
  // bot edge inputs are level-based; force a fresh "pressed" each frame is fine
  // because botInput only sets up/jab for a few frames at a time.
  if (state.impact) { state.impact.t++; if (state.impact.t > 26) state.impact = null; }
  if (state.callout) { state.callout.t++; if (state.callout.t > 150) state.callout = null; }
  if (state.vector && state.frame % 240 === 0) state.vector = null;
  if (state.shake > 0) state.shake--;
  ageFx(state);
}

function ageFx(state) {
  for (const p of state.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life--; }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) { f.y -= 0.7; f.t++; }
  state.floats = state.floats.filter((f) => f.t < 90);
  if (state.solarBeam) { state.solarBeam.t++; if (state.solarBeam.t > 240) state.solarBeam = null; }
}

// ---- rendering ----
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pill(ctx, x, y, w, h, fill, stroke) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function text(ctx, s, x, y, size, color, weight, align, font) {
  ctx.font = (weight || 'bold') + ' ' + size + 'px ' + (font || "'Trebuchet MS', sans-serif");
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function outlinedText(ctx, s, x, y, size, color, align) {
  ctx.font = 'bold ' + size + 'px Trebuchet MS, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4; ctx.strokeStyle = INK;
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function star(ctx, x, y, rOuter, rInner, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawFighter(ctx, f, t) {
  if (f.dead) return;
  const bob = f.state === 'run' ? Math.sin(t * 0.4) * 2 : Math.sin(t * 0.08) * 1.5;
  const squash = f.state === 'attack' ? 1.08 : 1;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  if (f.hitT > 0 && Math.floor(t / 3) % 2 === 0) ctx.globalAlpha = 0.55;
  // shadow on ground plane when near stage
  ctx.restore();
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(f.facing, squash);
  const d = f.def;
  ctx.lineWidth = 4; ctx.strokeStyle = INK;
  // tether line (drawn in world space before transform — handled by caller)
  // legs
  ctx.fillStyle = d.dark;
  rr(ctx, -16, 14, 13, 16, 5); ctx.fill(); ctx.stroke();
  rr(ctx, 3, 14, 13, 16, 5); ctx.fill(); ctx.stroke();
  // body
  ctx.fillStyle = d.color;
  rr(ctx, -24, -14, 48, 32, 12); ctx.fill(); ctx.stroke();
  // belly / shell details per fighter
  if (f.key === 'TERRA') {
    ctx.fillStyle = '#8A4B32';
    ctx.beginPath(); ctx.moveTo(-14, -12); ctx.lineTo(-4, 2); ctx.lineTo(-14, 12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -12); ctx.lineTo(16, 0); ctx.lineTo(6, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = SUN; // magma cracks
    ctx.fillRect(-18, -6, 8, 3); ctx.fillRect(8, 2, 10, 3); ctx.fillRect(-6, 8, 8, 3);
    // mossy shoulders
    ctx.fillStyle = JADE;
    ctx.beginPath(); ctx.arc(-20, -12, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(20, -12, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (f.key === 'ZEPHYR') {
    ctx.fillStyle = '#FFF8E7';
    ctx.beginPath(); ctx.moveTo(-22, 4); ctx.quadraticCurveTo(-34, -6, -22, -12); ctx.lineTo(-14, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.moveTo(22, 2); ctx.quadraticCurveTo(36, -10, 24, -14); ctx.lineTo(16, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (f.key === 'PYRA') {
    ctx.fillStyle = '#FFE066';
    ctx.beginPath(); ctx.moveTo(-20, 6); ctx.quadraticCurveTo(-34, 14, -26, 20); ctx.lineTo(-12, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath(); ctx.ellipse(0, 8, 14, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (f.key === 'KORU') {
    ctx.fillStyle = '#2F5A76';
    ctx.beginPath(); ctx.ellipse(0, 2, 26, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#A8DADC'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 2, 16, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
  }
  // head
  ctx.fillStyle = d.color;
  ctx.beginPath(); ctx.arc(0, -26, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (f.key === 'TERRA') {
    ctx.fillStyle = '#6B3A26';
    ctx.fillRect(-14, -44, 28, 8); // stone brow
    ctx.fillStyle = SUN;
    ctx.beginPath(); ctx.arc(-7, -26, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7, -26, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; ctx.fillRect(-6, -16, 12, 3); // mouth slit
  } else if (f.key === 'ZEPHYR') {
    // tengu mask: white face, long nose
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath(); ctx.ellipse(0, -26, 13, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#C0392B';
    ctx.beginPath(); ctx.moveTo(10, -28); ctx.lineTo(26, -24); ctx.lineTo(10, -20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-5, -30, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -30, 2.5, 0, Math.PI * 2); ctx.fill();
    // golden scarf flowing behind
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.moveTo(-14, -14); ctx.quadraticCurveTo(-34, -20, -40, -8); ctx.lineTo(-30, -2); ctx.quadraticCurveTo(-20, -8, -12, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (f.key === 'PYRA') {
    // fox ears
    ctx.fillStyle = d.color;
    ctx.beginPath(); ctx.moveTo(-14, -38); ctx.lineTo(-18, -54); ctx.lineTo(-4, -42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -38); ctx.lineTo(18, -54); ctx.lineTo(4, -42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE066';
    ctx.beginPath(); ctx.moveTo(-13, -41); ctx.lineTo(-15, -49); ctx.lineTo(-8, -42); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(13, -41); ctx.lineTo(15, -49); ctx.lineTo(8, -42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-7, -26, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7, -26, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -18, 3, 0, Math.PI); ctx.stroke();
  } else if (f.key === 'KORU') {
    ctx.fillStyle = '#A8DADC';
    ctx.beginPath(); ctx.arc(-7, -26, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7, -26, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -18, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.lineWidth = 4;
  }
  // attack pose: extended limb / weapon
  if (f.state === 'attack') {
    const swing = Math.sin((f.attackT / 22) * Math.PI);
    ctx.fillStyle = f.attackKind === 'uppercut' ? SUN : d.accent;
    if (f.attackKind === 'uppercut' || f.attackKind === 'meteor') {
      ctx.beginPath(); ctx.arc(14, -52 - swing * 8, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      rr(ctx, 18, -34, 34 + swing * 10, 12, 6); ctx.fill(); ctx.stroke();
      // wind fan / boulder fist
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath(); ctx.arc(52 + swing * 10, -28, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  // shield bubble
  if (f.shield) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#BFE8E2';
    ctx.beginPath(); ctx.arc(0, -12, 42, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3; ctx.strokeStyle = JADE; ctx.stroke();
  }
  ctx.restore();

  // tether chain (world space)
  if (f.tether) {
    ctx.save();
    ctx.strokeStyle = JADE; ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(f.x, f.y - 10); ctx.lineTo(f.tether.x, f.tether.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = JADE;
    ctx.beginPath(); ctx.arc(f.tether.x, f.tether.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  // damage % floating over head while airborne / after hits
  if (f.damage >= 100) {
    ctx.save();
    pill(ctx, f.x - 26, f.y - 78, 52, 22, 'rgba(255,253,249,0.92)', INK);
    text(ctx, Math.round(f.damage) + '%', f.x, f.y - 66, 15, f.damage >= 150 ? CORAL : INK, 'bold', 'center');
    ctx.restore();
  }
}

function drawPlatform(ctx, p, t) {
  ctx.save();
  if (p.tilt) { ctx.translate(p.x + p.w / 2, p.y + p.h / 2); ctx.rotate(p.tilt); ctx.translate(-(p.x + p.w / 2), -(p.y + p.h / 2)); }
  ctx.lineWidth = 4; ctx.strokeStyle = INK;
  if (p.kind === 'main') {
    ctx.fillStyle = TERRA_C;
    rr(ctx, p.x, p.y, p.w, p.h, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = JADE; // grass top
    rr(ctx, p.x - 4, p.y - 8, p.w + 8, 18, 9); ctx.fill(); ctx.stroke();
    // brick seams
    ctx.strokeStyle = 'rgba(29,30,44,0.35)'; ctx.lineWidth = 2;
    for (let bx = p.x + 60; bx < p.x + p.w - 20; bx += 85) {
      ctx.beginPath(); ctx.moveTo(bx, p.y + 14); ctx.lineTo(bx, p.y + p.h - 6); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(p.x + 10, p.y + 34); ctx.lineTo(p.x + p.w - 10, p.y + 34); ctx.stroke();
  } else {
    // rune slab + levitation crystal
    ctx.fillStyle = '#F4A261';
    rr(ctx, p.x, p.y, p.w, p.h, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF8E7';
    ctx.font = 'bold 15px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    ctx.fillText('◆ RUNE ◆', p.x + p.w / 2, p.y + 13);
    const cy = p.y + 34 + Math.sin(t * 0.06 + p.x) * 3;
    ctx.fillStyle = '#7FE3D0';
    ctx.beginPath(); ctx.moveTo(p.x + p.w / 2, cy - 10); ctx.lineTo(p.x + p.w / 2 + 8, cy); ctx.lineTo(p.x + p.w / 2, cy + 10); ctx.lineTo(p.x + p.w / 2 - 8, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawVector(ctx, v) {
  if (!v) return;
  ctx.save();
  ctx.strokeStyle = CORAL; ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath(); ctx.moveTo(v.x1, v.y1); ctx.quadraticCurveTo(v.cx, v.cy, v.x2, v.y2); ctx.stroke();
  ctx.setLineDash([]);
  // arrowhead at end
  const ang = Math.atan2(v.y2 - v.cy, v.x2 - v.cx);
  ctx.fillStyle = CORAL;
  ctx.beginPath(); ctx.moveTo(v.x2, v.y2);
  ctx.lineTo(v.x2 - 18 * Math.cos(ang - 0.4), v.y2 - 18 * Math.sin(ang - 0.4));
  ctx.lineTo(v.x2 - 18 * Math.cos(ang + 0.4), v.y2 - 18 * Math.sin(ang + 0.4));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  // reticle
  ctx.strokeStyle = CORAL; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(v.x2, v.y2, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(v.x2, v.y2, 4, 0, Math.PI * 2); ctx.fillStyle = CORAL; ctx.fill();
  // badge
  const label = 'LAUNCH VECTOR: ' + v.speed + ' km/h (RING-OUT RISK!)';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  const w = ctx.measureText(label).width + 24;
  const bx = Math.max(12, Math.min(W - w - 12, v.x2 - w / 2));
  const by = Math.max(52, v.y2 - 44);
  pill(ctx, bx, by, w, 28, 'rgba(255,253,249,0.92)', INK);
  text(ctx, label, bx + w / 2, by + 15, 15, INK, 'bold', 'center');
  ctx.restore();
}

function drawPlayerCard(ctx, f, x, y, side) {
  ctx.save();
  // card
  ctx.fillStyle = SKY;
  ctx.shadowColor = 'rgba(29,30,44,0.9)'; ctx.shadowOffsetX = 6; ctx.shadowOffsetY = 6; ctx.shadowBlur = 0;
  rr(ctx, x, y, 476, 124, 12); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  // accent stripe
  ctx.fillStyle = side === 1 ? TERRA_C : JADE;
  rr(ctx, x, y, 10, 124, 5); ctx.fill();
  // portrait badge
  ctx.fillStyle = f.def.color;
  ctx.beginPath(); ctx.arc(x + 44, y + 34, 24, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  text(ctx, f.def.name[0], x + 44, y + 35, 26, '#FFFDF9', 'bold', 'center');
  text(ctx, (side === 1 ? 'P1 • ' : 'P2 • ') + f.def.name + ' (' + f.def.title + ')', x + 78, y + 22, 16, INK, 'bold');
  text(ctx, f.def.desc + '  •  click name to swap fighter (keys 1 / 2)', x + 78, y + 42, 13, '#5A5B6B', 'normal');
  // damage %
  const dmgColor = f.damage >= 150 ? CORAL : f.damage >= 100 ? '#E76F51' : side === 1 ? '#E76F51' : '#F4A261';
  outlinedText(ctx, Math.round(f.damage) + '%', x + 78, y + 76, 44, dmgColor);
  // stock totems
  for (let i = 0; i < 3; i++) {
    const tx = x + 210 + i * 34, ty = y + 76;
    ctx.beginPath(); ctx.arc(tx, ty, 12, 0, Math.PI * 2);
    ctx.fillStyle = i < f.stocks ? f.def.accent : '#D8D3C3';
    ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    if (i < f.stocks) { text(ctx, '▲', tx, ty + 1, 13, INK, 'bold', 'center'); }
  }
  text(ctx, 'STOCKS', x + 196, y + 52, 13, '#5A5B6B', 'bold');
  // control strips (two lines, inside the card)
  if (side === 1) {
    text(ctx, '[W][A][S][D] Move & Double-Jump | [F] Boulder Jab | [G] Heavy Smash', x + 14, y + 100, 14, INK, 'normal');
  } else {
    text(ctx, '[↑][←][↓][→] Move & Double-Jump | [K] Gale Slash | [L] Tornado Smash', x + 14, y + 100, 14, INK, 'normal');
  }
  ctx.restore();
}

export function render(ctx, state) {
  const t = state.frame;
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#FFF3D6');
  sky.addColorStop(0.55, SKY);
  sky.addColorStop(1, '#FFE3B3');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, W + 40, H + 40);
  // sun + clouds
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.arc(880, 90, 44, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = 'rgba(255,253,249,0.9)';
  for (const [cx, cy, s] of [[180, 90, 1], [330, 70, 0.7], [700, 120, 0.8], [120, 170, 0.6]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34 * s, cy + 6, 36 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // distant floating islands
  ctx.fillStyle = '#F4D8A0';
  for (const [ix, iy, iw] of [[60, 300, 90], [880, 300, 100], [760, 180, 70]]) {
    ctx.beginPath(); ctx.ellipse(ix, iy, iw / 2, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  }
  // sun-dial in the middle background
  ctx.fillStyle = '#E9C46A';
  ctx.beginPath(); ctx.arc(512, 330, 52, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(512 + Math.cos(a) * 40, 330 + Math.sin(a) * 40);
    ctx.lineTo(512 + Math.cos(a) * 48, 330 + Math.sin(a) * 48);
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.moveTo(512, 330); ctx.lineTo(512 + 26, 330 - 30); ctx.lineTo(512 + 8, 330 + 6); ctx.closePath(); ctx.fill();

  // canyon updraft ribbons
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#7FE3D0'; ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    const rx = 478 + i * 34;
    ctx.beginPath();
    ctx.moveTo(rx, 365);
    ctx.bezierCurveTo(rx - 12 + Math.sin(t * 0.05 + i) * 8, 280, rx + 12, 200, rx + Math.sin(t * 0.04 + i * 2) * 10, 120);
    ctx.stroke();
  }
  ctx.restore();
  // solar beam (shot 3)
  if (state.solarBeam) {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 0.2);
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.moveTo(492, 330); ctx.lineTo(532, 330); ctx.lineTo(560, 60); ctx.lineTo(464, 60); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // lava geyser
  if (state.geyser) {
    const g = state.geyser;
    const hgt = 430 - g.top;
    const grad = ctx.createLinearGradient(0, 430, 0, g.top);
    grad.addColorStop(0, '#E76F51'); grad.addColorStop(1, '#FFBE0B');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(g.x - 26, 430);
    ctx.quadraticCurveTo(g.x - 34, 300, g.x - 12, g.top);
    ctx.lineTo(g.x + 12, g.top);
    ctx.quadraticCurveTo(g.x + 34, 300, g.x + 26, 430);
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, 'LAVA GEYSER!', g.x, g.top - 16, 16, CORAL, 'bold', 'center');
  }
  // monsoon gust arrows
  if (state.gust !== 0) {
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = JADE;
    const dir = state.gust > 0 ? 1 : -1;
    for (let i = 0; i < 4; i++) {
      const gy = 90 + i * 70;
      const gx = ((t * 3 * dir + i * 260) % (W + 120) + W + 120) % (W + 120) - 60;
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx + 34 * dir, gy);
      ctx.lineTo(gx + 22 * dir, gy - 8); ctx.lineTo(gx + 22 * dir, gy + 8);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // platforms
  if (state.splitMain) {
    // main island cracked into two tilted halves + debris
    const halves = [
      { x: 172, y: 365, w: 330, h: 65, tilt: -0.1 },
      { x: 522, y: 378, w: 330, h: 65, tilt: 0.12 },
    ];
    for (const hp of halves) drawPlatform(ctx, { ...hp, kind: 'main' }, t);
    ctx.fillStyle = '#8A4B32';
    for (const [dx, dy, s] of [[500, 330, 10], [520, 300, 7], [480, 290, 8]]) {
      ctx.beginPath(); ctx.arc(dx + Math.sin(t * 0.05) * 4, dy, s, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    }
  } else {
    for (const p of state.platforms) drawPlatform(ctx, p, t);
  }

  // launch vector (under fighters, over stage)
  if (state.showVectors && state.vector) drawVector(ctx, state.vector);

  // fighters
  drawFighter(ctx, state.p1, t);
  drawFighter(ctx, state.p2, t);

  // particles
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
  }
  // comic impact star
  if (state.impact) {
    const im = state.impact;
    const grow = 1 + Math.min(im.t, 10) * 0.03;
    ctx.save();
    ctx.translate(im.x, im.y);
    ctx.scale(grow, grow);
    star(ctx, 0, 0, 52, 24, 12);
    ctx.fillStyle = SUN; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    // halftone dots
    ctx.fillStyle = INK;
    for (const [dx, dy] of [[-26, -8], [26, 10], [-8, 22], [14, -22], [0, 0]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // floating texts
  for (const f of state.floats) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.t / 90);
    outlinedText(ctx, f.text, f.x, f.y, 18, f.color, 'center');
    ctx.restore();
  }
  // callout banner under the impact — the sub-line rides INSIDE the pill so
  // the sun-dial behind it can never strike through the text (2026-11-29 fix).
  if (state.callout && state.callout.t < 150) {
    const c = state.callout;
    ctx.font = 'bold 18px Trebuchet MS, sans-serif';
    let w = ctx.measureText(c.text).width + 32;
    if (c.sub) {
      ctx.font = '14px Trebuchet MS, sans-serif';
      w = Math.max(w, ctx.measureText(c.sub).width + 32);
    }
    pill(ctx, 500 - w / 2, 252, w, c.sub ? 58 : 34, 'rgba(255,253,249,0.95)', INK);
    text(ctx, c.text, 500, 270, 18, INK, 'bold', 'center');
    if (c.sub) text(ctx, c.sub, 500, 292, 14, '#5A5B6B', 'normal', 'center');
  }

  ctx.restore(); // shake

  // ---- top banner (y 0..44) ----
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, W, 44);
  ctx.fillStyle = INK; ctx.fillRect(0, 44, W, 3);
  text(ctx, 'STAGE: SUN-DIAL SANCTUM', 20, 23, 15, INK, 'bold');
  pill(ctx, 372, 8, 300, 28, JADE);
  text(ctx, '▲ UPDRAFT ACTIVE (+18m/s LIFT)', 522, 23, 15, '#FFFFFF', 'bold', 'center');
  const mm = String(Math.floor(state.time / 60)).padStart(2, '0');
  const ss = String(state.time % 60).padStart(2, '0');
  pill(ctx, 780, 8, 224, 28, '#E76F51');
  text(ctx, 'TIME: ' + mm + ':' + ss + ' • 3 STOCKS', 892, 23, 16, '#FFFFFF', 'bold', 'center');
  // mode / hazard line, small, left-aligned so it never runs under a vector badge
  text(ctx, (state.vsAI ? 'P1 vs AI BOT' : '2P LOCAL') + '  •  HAZARD: ' + state.hazard.toUpperCase() + '  •  VECTORS: ' + (state.showVectors ? 'ON' : 'OFF') + '  •  [V] vectors [B] bot [N] hazard [1]/[2] swap fighter', 20, 58, 13, '#5A5B6B', 'normal', 'left');

  // ---- bottom player cards (y 452..576, 124 tall) ----
  drawPlayerCard(ctx, state.p1, 24, 452, 1);
  drawPlayerCard(ctx, state.p2, 524, 452, 2);
  // second control lines, inside the cards' bottom strip
  text(ctx, '[H] Magma Grapple Tether | [S]+[G] Mid-Air Meteor Slam', 38, 568, 13, '#5A5B6B', 'normal');
  text(ctx, '[;] Wind Hook Recovery | [↓]+[L] Diving Cyclone Spike', 538, 568, 13, '#5A5B6B', 'normal');

  // ---- victory ceremony overlay ----
  if (state.winner) {
    const w = state.winner;
    ctx.save();
    ctx.fillStyle = 'rgba(29,30,44,0.45)';
    ctx.fillRect(0, 0, W, H);
    // golden totem pillar
    ctx.fillStyle = '#FFD166';
    rr(ctx, 452, 300, 120, 150, 10); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#E9C46A';
    ctx.fillRect(452, 330, 120, 12);
    ctx.fillRect(452, 390, 120, 12);
    // winner standing on the pillar
    const ghost = { ...w, x: 512, y: 268, facing: 1, state: 'idle', hitT: 0, shield: false, tether: null, dead: false };
    drawFighter(ctx, ghost, t);
    // confetti runes
    for (let i = 0; i < 40; i++) {
      const cx = (i * 173 + t * 2) % W;
      const cy = (i * 97 + t * 3) % 240 + 20;
      ctx.fillStyle = ['#E76F51', JADE, SUN, '#F4A261'][i % 4];
      ctx.fillRect(cx, cy, 8, 8);
    }
    // scoreboard
    ctx.fillStyle = SKY;
    ctx.shadowColor = 'rgba(29,30,44,0.9)'; ctx.shadowOffsetX = 6; ctx.shadowOffsetY = 6; ctx.shadowBlur = 0;
    rr(ctx, 262, 84, 500, 150, 14); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    outlinedText(ctx, 'WINNER: ' + w.def.name, 512, 118, 34, w.def.color, 'center');
    text(ctx, w.stocks + ' STOCKS LEFT  •  Ring-Outs: ' + w.ringOuts + '  •  Peak: ' + w.peakSpeed + ' km/h  •  Spikes: ' + w.spikes, 512, 158, 15, INK, 'bold', 'center');
    text(ctx, 'TOTEM CEREMONY — the sky crowns its champion', 512, 186, 15, '#5A5B6B', 'normal', 'center');
    pill(ctx, 412, 200, 200, 30, JADE);
    text(ctx, 'PLAY AGAIN (SPACE)', 512, 216, 15, '#FFFFFF', 'bold', 'center');
    ctx.restore();
  }
}

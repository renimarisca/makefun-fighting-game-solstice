// The fight itself: physics, knockback %, stocks, ring-outs, attacks, tethers,
// hazards, the canyon updraft, breakable platforms and the attract-mode AI bot.
import { BLAST, GRAVITY, MATCH, STAGE, STEP, rosterById } from './config.js';
import { ACTION } from './input.js';

export const PHASE_FIGHT = 'fight';
export const PHASE_VICTORY = 'victory';

const SPAWN = { p1: { x: 380, y: 300 }, p2: { x: 644, y: 300 } };

export function makeFighter(def, x, y, facing) {
  return {
    def, x, y, vx: 0, vy: 0, facing, damagePct: 0, jumps: 0, onGround: false,
    pose: 'idle', attack: null, attackCd: 0, shield: false, shieldHp: 100,
    tether: null, invuln: 0, stocks: MATCH.stocks, charging: 0, runT: 0,
  };
}

export function createWorld() {
  const state = {
    phase: PHASE_FIGHT,
    timeLeft: MATCH.timeSeconds,
    timeAcc: 0,
    p1: makeFighter(rosterById('terra'), SPAWN.p1.x, SPAWN.p1.y, 1),
    p2: makeFighter(rosterById('zephyr'), SPAWN.p2.x, SPAWN.p2.y, -1),
    projectiles: [],
    particles: [],
    floaters: [],
    platforms: STAGE.platforms.map((p) => ({ ...p })),
    vector: null,
    impact: null,
    ringOutBanner: null,
    hazard: 'off',
    hazardTimer: 0,
    showVectors: true,
    botP1: true,
    botP2: true,
    islandSplit: false,
    winner: null,
    loser: null,
    ringOuts: { p1: 0, p2: 0 },
    peakKnockback: 0,
    meteorSpikes: 0,
    geyser: null,
    gust: 0,
    t: 0,
  };
  return state;
}

export function swapFighter(state, which) {
  const f = which === 'p1' ? state.p1 : state.p2;
  const roster = ['terra', 'zephyr', 'pyra', 'koru'];
  const cur = roster.indexOf(f.def.id);
  const next = rosterById(roster[(cur + 1) % roster.length]);
  const fresh = makeFighter(next, f.x, f.y, f.facing);
  fresh.stocks = f.stocks;
  fresh.damagePct = f.damagePct;
  if (which === 'p1') state.p1 = fresh;
  else state.p2 = fresh;
  return next;
}

function addParticles(state, x, y, n, color, speed = 4) {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.4 + Math.random() * 0.6) * speed;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5,
      life: 26 + Math.random() * 18, max: 44, color, size: 2.5 + Math.random() * 3.5,
    });
  }
}

function floater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 70 });
}

/** Launch the victim away from the attacker: damage% grows the knockback. */
function applyHit(state, attacker, victim, base, kb, dirX, dirY) {
  const dmg = Math.round(base * attacker.def.power);
  victim.damagePct = Math.min(MATCH.maxDamage, victim.damagePct + dmg);
  const scale = (1 + victim.damagePct / 110) / victim.def.weight;
  victim.vx = dirX * kb * scale;
  victim.vy = dirY * kb * scale - 2.5;
  victim.pose = 'hurt';
  victim.attack = null;
  const speedKmh = Math.round(Math.hypot(victim.vx, victim.vy) * 9.4);
  state.peakKnockback = Math.max(state.peakKnockback, speedKmh);
  state.vector = {
    x1: victim.x, y1: victim.y - 20,
    cx: victim.x + victim.vx * 22, cy: victim.y - 20 + victim.vy * 22 - 60,
    x2: victim.x + victim.vx * 46, y2: victim.y - 20 + victim.vy * 46 - 40,
    speed: speedKmh,
  };
  addParticles(state, victim.x, victim.y - 16, 14, '#FFBE0B', 5);
  addParticles(state, victim.x, victim.y - 16, 8, '#E63946', 6);
  floater(state, victim.x, victim.y - 52, `+${dmg}%`, '#E63946');
  return speedKmh;
}

function startAttack(f, kind) {
  if (f.attack || f.attackCd > 0) return false;
  const dur = kind === 'jab' ? 14 : kind === 'smash' ? 26 : 20;
  f.attack = { kind, t: 0, dur, hitDone: false };
  f.pose = kind;
  return true;
}

function attackHitbox(f) {
  const reach = f.attack.kind === 'jab' ? 62 : f.attack.kind === 'smash' ? 84 : 70;
  const x0 = f.facing > 0 ? f.x : f.x - reach;
  return { x0, x1: x0 + reach, y0: f.y - 52, y1: f.y + 8 };
}

function hitTest(a, b) {
  return a.x1 > b.x - 26 && a.x0 < b.x + 26 && a.y1 > b.y - 58 && a.y0 < b.y + 10;
}

function resolveAttack(state, attacker, victim, audio) {
  const atk = attacker.attack;
  if (!atk || atk.hitDone) return;
  // Jab lands early, smash lands mid-swing, spike lands on the way down.
  const hitFrame = atk.kind === 'jab' ? 5 : atk.kind === 'smash' ? 12 : 8;
  if (atk.t < hitFrame) return;
  const box = attackHitbox(attacker);
  if (!hitTest(box, victim)) return;
  atk.hitDone = true;
  if (victim.shield && victim.shieldHp > 0) {
    victim.shieldHp -= atk.kind === 'smash' ? 45 : 20;
    victim.vx = attacker.facing * 3;
    addParticles(state, victim.x, victim.y - 16, 8, '#7FE3E0', 3);
    audio.shield();
    return;
  }
  if (victim.invuln > 0) return;
  const dirX = attacker.facing;
  if (atk.kind === 'jab') {
    applyHit(state, attacker, victim, 8, 4.2, dirX, -0.35);
    audio.hit(false);
    if (attacker.def.id === 'terra') {
      state.projectiles.push({ x: attacker.x + dirX * 30, y: attacker.y - 24, vx: dirX * 9, vy: -1, r: 9, owner: attacker, life: 50, kind: 'boulder' });
    }
  } else if (atk.kind === 'smash') {
    const strong = true;
    applyHit(state, attacker, victim, 24, 9.5, dirX, -0.7);
    state.impact = { x: victim.x, y: victim.y - 24, t: 0, text: 'SMASH COUNTER! +24%' };
    audio.smash();
    audio.hit(strong);
  } else if (atk.kind === 'spike') {
    applyHit(state, attacker, victim, 18, 7.5, dirX * 0.4, 1.1);
    state.meteorSpikes += 1;
    audio.hit(true);
  }
}

function groundTopAt(state, x, y) {
  // Returns the top y of the surface the fighter stands on, or null.
  const isl = STAGE.island;
  if (x > isl.x - 18 && x < isl.x + isl.w + 18) return isl.y;
  for (const p of state.platforms) {
    if (p.hp > 0 && x > p.x - 10 && x < p.x + p.w + 10) return p.y;
  }
  return null;
}

function stepFighter(state, f, foe, input, audio, isBot, dt) {
  const def = f.def;
  if (f.invuln > 0) f.invuln -= 1;
  if (f.attackCd > 0) f.attackCd -= 1;
  if (f.shieldHp < 100) f.shieldHp = Math.min(100, f.shieldHp + 0.08);

  // Steering.
  let move = 0;
  if (input.held & ACTION.LEFT) move -= 1;
  if (input.held & ACTION.RIGHT) move += 1;
  if (move !== 0) {
    f.vx += move * 0.55;
    f.facing = move;
    f.runT += 1;
  }
  f.vx = Math.max(-def.speed - 1.6, Math.min(def.speed + 1.6, f.vx));
  if (move === 0) f.vx *= 0.82;

  // Jump / double jump.
  if (input.pressed & ACTION.JUMP) {
    if (f.onGround) {
      f.vy = -11.5;
      f.onGround = false;
      f.jumps = 1;
      audio.jump();
      addParticles(state, f.x, f.y + 6, 6, '#FFFDF9', 2);
    } else if (f.jumps < 2) {
      f.vy = -10;
      f.jumps += 1;
      audio.doubleJump();
      addParticles(state, f.x, f.y + 6, 8, '#7FE3E0', 3);
    }
  }
  // Fast-fall / drop through a floating platform.
  if (input.held & ACTION.DOWN) {
    f.vy += 0.5;
    if (f.onGround && groundTopAt(state, f.x, f.y) !== STAGE.island.y) {
      f.y += 4;
      f.onGround = false;
    }
  }

  // Shield.
  f.shield = Boolean(input.held & ACTION.DOWN) && f.onGround && f.shieldHp > 0 && !f.attack;

  // Attacks.
  if (input.pressed & ACTION.JAB) {
    if (startAttack(f, 'jab')) audio.jab();
  }
  if (input.pressed & ACTION.SMASH) {
    const airborne = !f.onGround;
    const down = Boolean(input.held & ACTION.DOWN);
    if (airborne && down) {
      if (startAttack(f, 'spike')) { f.vy = 9; audio.smash(); }
    } else if (startAttack(f, 'smash')) {
      audio.smash();
    }
  }
  // Tether-grapple recovery: pull toward the nearest platform edge when offstage.
  if (input.pressed & ACTION.TETHER && !f.onGround) {
    const offLeft = f.x < STAGE.island.x;
    const offRight = f.x > STAGE.island.x + STAGE.island.w;
    const below = f.y > STAGE.island.y;
    if (offLeft || offRight || below) {
      const tx = offLeft ? STAGE.island.x + 8 : offRight ? STAGE.island.x + STAGE.island.w - 8 : 512;
      const ty = STAGE.island.y - 4;
      f.tether = { x: tx, y: ty, t: 0 };
      audio.tether();
    }
  }
  if (f.tether) {
    f.tether.t += 1;
    const dx = f.tether.x - f.x;
    const dy = f.tether.y - f.y;
    const d = Math.hypot(dx, dy) || 1;
    f.vx += (dx / d) * 0.9;
    f.vy += (dy / d) * 0.9 - 0.25;
    if (d < 46 || f.tether.t > 40) {
      f.vy = -9;
      f.jumps = 1;
      f.tether = null;
      addParticles(state, f.x, f.y - 16, 10, '#06D6A0', 4);
    }
  }

  // Canyon updraft: lift inside the canyon shaft.
  const c = STAGE.canyon;
  if (f.x > c.x0 && f.x < c.x1 && f.y > c.y0 && f.y < c.y1) {
    f.vy -= 0.34;
    if (f.vy < -7) f.vy = -7;
    if (state.t % 30 === 0) addParticles(state, f.x + (Math.random() * 40 - 20), f.y + 20, 1, '#7FE3E0', 1.5);
  }

  // Gravity + integrate.
  f.vy += GRAVITY;
  if (f.vy > 16) f.vy = 16;
  f.x += f.vx;
  f.y += f.vy;

  // Land on the island or a floating platform.
  f.onGround = false;
  const top = groundTopAt(state, f.x, f.y - f.vy);
  if (top !== null && f.vy >= 0 && f.y >= top && f.y - f.vy <= top + 14) {
    if (!f.wasGround) audio.land();
    f.y = top;
    f.vy = 0;
    f.onGround = true;
    f.jumps = 0;
  }
  f.wasGround = f.onGround;

  // Pose.
  if (f.attack) {
    f.attack.t += 1;
    if (f.attack.t >= f.attack.dur) {
      f.attack = null;
      f.attackCd = 10;
      f.pose = 'idle';
    }
  } else if (!f.onGround) f.pose = f.vy < 0 ? 'jump' : 'fall';
  else if (move !== 0) f.pose = 'run';
  else if (f.shield) f.pose = 'shield';
  else f.pose = 'idle';

  // Resolve this fighter's attack against the foe.
  if (f.attack) resolveAttack(state, f, foe, audio);
}

/** Simple bot: chase, strike in range, jump back on stage, tether when far out. */
function botInput(state, me, foe) {
  let held = 0;
  let pressed = 0;
  const dx = foe.x - me.x;
  const dy = foe.y - me.y;
  const dist = Math.hypot(dx, dy);
  const offStage = me.x < STAGE.island.x - 20 || me.x > STAGE.island.x + STAGE.island.w + 20 || me.y > STAGE.island.y + 40;
  if (offStage) {
    if (me.x < 512) held |= ACTION.RIGHT;
    else held |= ACTION.LEFT;
    if (me.y > 330 && me.jumps < 2) pressed |= ACTION.JUMP;
    if (Math.abs(me.x - 512) > 260 && me.y > 300) pressed |= ACTION.TETHER;
    return { held, pressed };
  }
  if (Math.abs(dx) > 70) held |= dx > 0 ? ACTION.RIGHT : ACTION.LEFT;
  if (Math.abs(dx) < 78 && Math.abs(dy) < 60 && me.attackCd <= 0) {
    pressed |= Math.random() < 0.6 ? ACTION.JAB : ACTION.SMASH;
  }
  if (me.y > foe.y + 90 && me.onGround) pressed |= ACTION.JUMP;
  if (Math.random() < 0.02 && me.onGround) pressed |= ACTION.JUMP;
  if (me.damagePct > 120 && Math.random() < 0.01) held |= ACTION.DOWN; // occasional shield
  return { held, pressed };
}

function ringOut(state, f, foe, audio) {
  const who = f === state.p1 ? 'p1' : 'p2';
  f.stocks -= 1;
  state.ringOuts[who] += 1;
  state.impact = null;
  state.vector = null;
  audio.ringOut();
  addParticles(state, Math.max(40, Math.min(984, f.x)), Math.max(60, Math.min(500, f.y)), 26, '#E76F51', 7);
  addParticles(state, Math.max(40, Math.min(984, f.x)), Math.max(60, Math.min(500, f.y)), 18, '#FFBE0B', 6);
  if (f.stocks <= 0) {
    state.phase = PHASE_VICTORY;
    state.winner = foe;
    state.loser = f;
    audio.victory();
    return;
  }
  state.ringOutBanner = {
    text: `RING-OUT! ${f.def.name} LOSES A STOCK — ${f.stocks} REMAINING`,
    sub: 'LAVA PILLAR ERUPTS FROM THE CANYON',
    t: 0,
  };
  // Respawn on the island, damage reset, brief invulnerability.
  const spawn = who === 'p1' ? SPAWN.p1 : SPAWN.p2;
  f.x = spawn.x;
  f.y = spawn.y;
  f.vx = 0;
  f.vy = -4;
  f.damagePct = 0;
  f.invuln = 90;
  f.tether = null;
  f.attack = null;
}

function stepHazards(state, audio) {
  state.hazardTimer += 1;
  if (state.hazard === 'lava' && state.hazardTimer % 150 === 0) {
    const gx = 260 + Math.random() * 500;
    state.geyser = { x: gx, t: 0, dur: 45 };
    audio.hazard();
    addParticles(state, gx, 360, 16, '#E76F51', 6);
  }
  if (state.geyser) {
    state.geyser.t += 1;
    if (state.geyser.t > state.geyser.dur) state.geyser = null;
    else {
      for (const f of [state.p1, state.p2]) {
        if (Math.abs(f.x - state.geyser.x) < 42 && f.y > 300 && f.invuln <= 0) {
          applyHit(state, state.p1 === f ? state.p2 : state.p1, f, 12, 8, f.x < state.geyser.x ? -1 : 1, -1);
        }
      }
    }
  }
  if (state.hazard === 'monsoon') {
    state.gust = Math.sin(state.t * 0.02) * 0.35;
    for (const f of [state.p1, state.p2]) f.vx += state.gust * 0.12;
    if (state.t % 90 === 0) addParticles(state, Math.random() * 1024, 120, 3, '#7FE3E0', 5);
  } else state.gust = 0;
}

function stepProjectiles(state, audio) {
  for (const p of state.projectiles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.12;
    p.life -= 1;
    const foe = p.owner === state.p1 ? state.p2 : state.p1;
    if (p.life > 0 && Math.hypot(foe.x - p.x, (foe.y - 24) - p.y) < 34 && foe.invuln <= 0) {
      p.life = 0;
      applyHit(state, p.owner, foe, 6, 3.4, Math.sign(p.vx), -0.4);
      audio.hit(false);
    }
  }
  state.projectiles = state.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < 1064);
}

export function stepWorld(state, input, audio) {
  state.t += 1;
  if (state.phase === PHASE_VICTORY) {
    // Confetti runes keep falling over the ceremony.
    if (state.t % 8 === 0) {
      state.particles.push({
        x: 120 + Math.random() * 784, y: -10, vx: (Math.random() - 0.5) * 1.5, vy: 1 + Math.random() * 2,
        life: 160, max: 160, color: ['#FFBE0B', '#2A9D8F', '#E76F51', '#7FE3E0'][state.t % 4], size: 4,
      });
    }
  }
  if (state.impact) {
    state.impact.t += 1;
    if (state.impact.t > 46) state.impact = null;
  }
  if (state.vector && state.t % 90 === 0) state.vector = null;
  if (state.ringOutBanner) {
    state.ringOutBanner.t += 1;
    if (state.ringOutBanner.t > 110) state.ringOutBanner = null;
  }

  // Match clock.
  if (state.phase === PHASE_FIGHT) {
    state.timeAcc += STEP;
    if (state.timeAcc >= 1) {
      state.timeAcc -= 1;
      state.timeLeft = Math.max(0, state.timeLeft - 1);
      if (state.timeLeft === 0) {
        const p1Score = state.p1.stocks * 100 - state.p1.damagePct;
        const p2Score = state.p2.stocks * 100 - state.p2.damagePct;
        state.phase = PHASE_VICTORY;
        state.winner = p1Score >= p2Score ? state.p1 : state.p2;
        state.loser = p1Score >= p2Score ? state.p2 : state.p1;
        audio.victory();
      }
    }
  }

  // Toggles.
  if (input.toggleVectors) state.showVectors = !state.showVectors;
  if (input.toggleBot) state.botP2 = !state.botP2;
  if (input.cycleHazard) {
    state.hazard = state.hazard === 'off' ? 'lava' : state.hazard === 'lava' ? 'monsoon' : 'off';
    state.hazardTimer = 0;
    state.geyser = null;
    audio.hazard();
  }
  if (input.swapP1) swapFighter(state, 'p1');
  if (input.swapP2) swapFighter(state, 'p2');
  if (input.toggleMute) audio.toggleMute();

  if (state.phase === PHASE_FIGHT) {
    const p1In = state.botP1 ? botInput(state, state.p1, state.p2) : { held: input.p1.held, pressed: input.p1.pressed };
    const p2In = state.botP2 ? botInput(state, state.p2, state.p1) : { held: input.p2.held, pressed: input.p2.pressed };
    stepFighter(state, state.p1, state.p2, p1In, audio, state.botP1, STEP);
    stepFighter(state, state.p2, state.p1, p2In, audio, state.botP2, STEP);
    stepProjectiles(state, audio);
    stepHazards(state, audio);

    // Ring-out checks.
    for (const [f, foe] of [[state.p1, state.p2], [state.p2, state.p1]]) {
      if (f.x < BLAST.left || f.x > BLAST.right || f.y < BLAST.top || f.y > BLAST.bottom) {
        ringOut(state, f, foe, audio);
        if (state.phase === PHASE_VICTORY) break;
      }
    }
  }

  // Particles + floaters always animate.
  for (const p of state.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.06;
    p.life -= 1;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const fl of state.floaters) {
    fl.y -= 0.8;
    fl.life -= 1;
  }
  state.floaters = state.floaters.filter((fl) => fl.life > 0);
}

export function resetMatch(state) {
  const fresh = createWorld();
  fresh.showVectors = state.showVectors;
  fresh.botP2 = state.botP2;
  fresh.hazard = state.hazard;
  Object.assign(state, fresh);
}

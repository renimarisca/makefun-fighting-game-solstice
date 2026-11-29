// The painter: sky, sun-dial ruins, canyon updraft, platforms, fighters, launch
// vectors, impact bursts, HUD cards and overlays — one fixed 1024x576 frame.
import {
  CREAM, CYAN, FONT, GOLD, INK, JADE, LAUNCH_RED, MATCH, PARCHMENT, RUIN_RED, STAGE,
  SUNSET, TERRA_COTTA, W,
} from './config.js';
import { drawFighter } from './fighters.js';
import { PHASE_VICTORY } from './world.js';

function text(ctx, s, x, y, size, color, weight = 'bold', align = 'left', font = FONT) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function pill(ctx, x, y, w, h, fill, label, size, color = '#FFFDF9') {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + size * 0.36, size, color, 'bold', 'center');
}

/** A pill sized to its label: returns the x where the next pill can start. */
function autoPill(ctx, x, y, label, size, fill, color = '#FFFDF9') {
  ctx.font = `bold ${size}px ${FONT}`;
  const w = ctx.measureText(label).width + 22;
  pill(ctx, x, y, w, 28, fill, label, size, color);
  return x + w;
}

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = 'rgba(29,30,44,0.25)';
  ctx.fillRect(x + 6, y + 6, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.strokeRect(x, y, w, h);
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 448);
  g.addColorStop(0, '#FFE9B8');
  g.addColorStop(0.55, '#FFF8E7');
  g.addColorStop(1, '#FFD9A0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 44, W, 404);
  // Sun.
  ctx.beginPath();
  ctx.arc(512, 150, 58, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(512, 150, 44, 0, Math.PI * 2);
  ctx.fillStyle = '#FFD166';
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,253,249,0.9)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 260 + t * 0.12) % 1150) - 60;
    const cy = 78 + (i % 3) * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant ruins on the horizon.
  ctx.fillStyle = '#E8B48C';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (const [rx, rw, rh] of [[60, 46, 120], [880, 60, 150], [950, 40, 100]]) {
    ctx.fillRect(rx, 448 - rh, rw, rh);
    ctx.strokeRect(rx, 448 - rh, rw, rh);
  }
}

function drawUpdraft(ctx, t, gust) {
  const c = STAGE.canyon;
  const sway = Math.sin(t * 0.05) * 6 + gust * 30;
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 3; i += 1) {
    const x = c.x0 + 14 + i * 32 + sway * (i - 1) * 0.4;
    ctx.strokeStyle = i === 1 ? '#2A9D8F' : '#FFFFFF';
    ctx.lineWidth = 10 - i * 2;
    ctx.beginPath();
    ctx.moveTo(x, c.y1);
    ctx.bezierCurveTo(x - 18, 300, x + 18, 200, x, c.y0 + 18);
    ctx.stroke();
  }
  ctx.restore();
  // Vent glow at the sun-dial.
  const pulse = 0.5 + Math.sin(t * 0.08) * 0.2;
  ctx.beginPath();
  ctx.ellipse(512, 368, 52, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255,190,11,${pulse})`;
  ctx.fill();
}

function drawStage(ctx, state, t) {
  const isl = STAGE.island;
  if (state.islandSplit) {
    // Shot 3: the sun-dial blast splits the island into two tilted halves.
    drawIslandHalf(ctx, isl.x, isl.y, 330, -0.1);
    drawIslandHalf(ctx, isl.x + 350, isl.y + 12, 330, 0.12);
  } else {
    drawIslandHalf(ctx, isl.x, isl.y, isl.w, 0);
  }
  // Sun-dial at the canyon mouth.
  ctx.beginPath();
  ctx.arc(STAGE.sunDial.x, STAGE.sunDial.y - 14, STAGE.sunDial.r, 0, Math.PI * 2);
  ctx.fillStyle = '#F4A261';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(STAGE.sunDial.x, STAGE.sunDial.y - 14, 30, 0, Math.PI * 2);
  ctx.fillStyle = PARCHMENT;
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(512, 351);
  ctx.lineTo(512 + Math.cos(-0.9) * 26, 351 + Math.sin(-0.9) * 26);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(512, 351, 4, 0, Math.PI * 2);
  ctx.fillStyle = RUIN_RED;
  ctx.fill();
  drawPlatformsAndHazards(ctx, state);
}

/** One island slab (or half of a split island): terracotta + jade grass, 4px outline. */
function drawIslandHalf(ctx, x, y, w, tilt) {
  ctx.save();
  ctx.translate(x + w / 2, y + 32);
  ctx.rotate(tilt);
  ctx.translate(-w / 2, -32);
  ctx.fillStyle = 'rgba(29,30,44,0.25)';
  ctx.fillRect(6, 8, w, 65);
  ctx.fillStyle = TERRA_COTTA;
  ctx.fillRect(0, 0, w, 65);
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.strokeRect(0, 0, w, 65);
  ctx.fillStyle = JADE;
  ctx.fillRect(0, 0, w, 16);
  ctx.strokeRect(0, 0, w, 16);
  // Grass tufts.
  ctx.strokeStyle = JADE;
  ctx.lineWidth = 3;
  const tufts = Math.floor(w / 46);
  for (let i = 0; i < tufts; i += 1) {
    const gx = 24 + i * 46;
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx + 5, -10);
    ctx.moveTo(gx + 8, 0);
    ctx.lineTo(gx + 12, -8);
    ctx.stroke();
  }
  ctx.restore();
}

/** Floating rune slabs (breakable) and the lava geyser hazard. */
function drawPlatformsAndHazards(ctx, state) {
  // Floating rune slabs (breakable: cracked slabs sink a little and grey out).
  for (const p of state.platforms) {
    const broken = p.hp <= 0;
    const sink = broken ? 26 : (3 - p.hp) * 4;
    ctx.fillStyle = broken ? '#B8B2A6' : '#FFFDF9';
    ctx.fillRect(p.x, p.y + sink, p.w, p.h);
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.strokeRect(p.x, p.y + sink, p.w, p.h);
    ctx.fillStyle = CYAN;
    ctx.beginPath();
    ctx.ellipse(p.x + p.w / 2, p.y + p.h + sink + 8, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (p.hp < 3) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + 60, p.y + sink);
      ctx.lineTo(p.x + 90, p.y + sink + p.h);
      ctx.moveTo(p.x + 150, p.y + sink);
      ctx.lineTo(p.x + 120, p.y + sink + p.h);
      ctx.stroke();
    }
  }
  // Lava geyser hazard.
  if (state.geyser) {
    const g = state.geyser;
    const hgt = 120 + Math.sin(g.t * 0.4) * 18;
    ctx.fillStyle = '#FF6B35';
    ctx.beginPath();
    ctx.moveTo(g.x - 26, 365);
    ctx.quadraticCurveTo(g.x - 34, 365 - hgt, g.x, 365 - hgt - 26);
    ctx.quadraticCurveTo(g.x + 34, 365 - hgt, g.x + 26, 365);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(g.x, 365 - hgt - 18, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVector(ctx, v) {
  ctx.save();
  ctx.strokeStyle = LAUNCH_RED;
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(v.x1, v.y1);
  ctx.quadraticCurveTo(v.cx, v.cy, v.x2, v.y2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Reticle at the landing point.
  ctx.beginPath();
  ctx.arc(v.x2, v.y2, 13, 0, Math.PI * 2);
  ctx.strokeStyle = LAUNCH_RED;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(v.x2, v.y2, 4, 0, Math.PI * 2);
  ctx.fillStyle = LAUNCH_RED;
  ctx.fill();
  // Speed badge.
  const label = `LAUNCH VECTOR: ${v.speed} km/h (RING-OUT RISK!)`;
  ctx.font = `bold 15px ${FONT}`;
  const w = ctx.measureText(label).width + 22;
  const bx = Math.max(8, Math.min(W - w - 8, v.x2 - w / 2));
  const by = Math.max(52, v.y2 - 44);
  pill(ctx, bx, by, w, 28, LAUNCH_RED, label, 15);
  ctx.restore();
}

function drawImpact(ctx, impact) {
  const grow = 1 + Math.sin(Math.min(impact.t, 12) / 12 * Math.PI) * 0.25;
  const alpha = impact.t > 34 ? 1 - (impact.t - 34) / 12 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(impact.x, impact.y);
  ctx.scale(grow, grow);
  // 12-point comic star.
  ctx.beginPath();
  for (let i = 0; i < 24; i += 1) {
    const a = (i * Math.PI) / 12;
    const r = i % 2 === 0 ? 46 : 22;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Halftone dots.
  ctx.fillStyle = INK;
  for (const [dx, dy] of [[-26, -12], [26, -14], [-30, 14], [28, 12], [0, 26]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Callout under the burst, clamped inside the frame.
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  const label = impact.text;
  ctx.font = `bold 18px ${FONT}`;
  const w = ctx.measureText(label).width + 24;
  const cx = Math.max(8, Math.min(W - w - 8, impact.x - w / 2));
  pill(ctx, cx, impact.y + 52, w, 30, '#FFFDF9', label, 18, INK);
  ctx.restore();
}

function drawProjectiles(ctx, state) {
  for (const p of state.projectiles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = '#9C8B7A';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.x - 2, p.y - 2, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#FF8A5C';
    ctx.fill();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  for (const fl of state.floaters) {
    ctx.globalAlpha = Math.max(0, fl.life / 70);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
}

function stockTotems(ctx, x, y, stocks) {
  for (let i = 0; i < 3; i += 1) {
    const cx = x + i * 26;
    ctx.beginPath();
    ctx.moveTo(cx, y - 8);
    ctx.lineTo(cx + 8, y + 8);
    ctx.lineTo(cx - 8, y + 8);
    ctx.closePath();
    ctx.fillStyle = i < stocks ? GOLD : '#D8D2C4';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    if (i < stocks) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(cx, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlayerCard(ctx, f, x, side, state) {
  const accent = side === 'p1' ? RUIN_RED : JADE;
  panel(ctx, x, 456, 476, 110, CREAM);
  // Accent stripe.
  ctx.fillStyle = accent;
  ctx.fillRect(x, 456, 10, 110);
  // Portrait disc.
  ctx.beginPath();
  ctx.arc(x + 46, 500, 30, 0, Math.PI * 2);
  ctx.fillStyle = f.def.body;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 46, 500, 20, 0, Math.PI * 2);
  ctx.fillStyle = f.def.belly;
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x + 40, 497, 3.5, 0, Math.PI * 2);
  ctx.arc(x + 52, 497, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Name + damage.
  const label = `${side.toUpperCase()} • ${f.def.name} (${f.def.title})`;
  text(ctx, label, x + 88, 484, 16, INK);
  text(ctx, `${f.damagePct}%`, x + 88, 528, 44, side === 'p1' ? RUIN_RED : SUNSET);
  stockTotems(ctx, x + 240, 500, f.stocks);
  text(ctx, `${f.stocks} STOCK${f.stocks === 1 ? '' : 'S'}`, x + 240, 528, 14, INK);
  text(ctx, f.def.blurb, x + 330, 484, 12, '#5A5468');
  if (side === 'p2') {
    text(ctx, state.botP2 ? 'BOT: ON [B]' : 'BOT: OFF [B]', x + 330, 506, 13, JADE);
  }
  // Control strips, split so each line fits inside the 476px card.
  if (side === 'p1') {
    text(ctx, '[W][A][S][D] Move & Double-Jump | [F] Boulder Jab', x + 16, 544, 14, INK);
    text(ctx, '[G] Heavy Smash | [H] Magma Grapple | [S]+[G] Meteor Slam', x + 16, 560, 13, '#5A5468');
  } else {
    text(ctx, '[↑][←][↓][→] Move & Double-Jump | [K] Gale Slash', x + 16, 544, 14, INK);
    text(ctx, '[L] Tornado Smash | [;] Wind Hook | [↓]+[L] Cyclone Spike', x + 16, 560, 13, '#5A5468');
  }
}

function drawBanner(ctx, state) {
  ctx.fillStyle = PARCHMENT;
  ctx.fillRect(0, 0, W, 44);
  ctx.fillStyle = INK;
  ctx.fillRect(0, 44, W, 3);
  text(ctx, `STAGE: ${STAGE.name} (2P BRAWLER)`, 12, 28, 13, INK);
  let x = 320;
  x = autoPill(ctx, x, 8, '▲ CANYON UPDRAFT ACTIVE (+18m/s LIFT)', 13, JADE) + 10;
  const hazardLabel = state.hazard === 'off' ? 'HAZARD: OFF [N]' : state.hazard === 'lava' ? 'HAZARD: LAVA GEYSER [N]' : 'HAZARD: MONSOON GUST [N]';
  x = autoPill(ctx, x, 8, hazardLabel, 12, SUNSET) + 10;
  autoPill(ctx, x, 8, `TIME: ${formatTime(state.timeLeft)} • ${MATCH.stocks} STOCKS`, 15, RUIN_RED);
}

function drawRingOutBanner(ctx, banner) {
  const alpha = banner.t > 90 ? 1 - (banner.t - 90) / 20 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.font = `bold 26px ${FONT}`;
  const w = ctx.measureText(banner.text).width + 40;
  pill(ctx, (W - w) / 2, 120, w, 44, RUIN_RED, banner.text, 26);
  ctx.font = `bold 16px ${FONT}`;
  const sw = ctx.measureText(banner.sub).width + 32;
  pill(ctx, (W - sw) / 2, 172, sw, 32, '#FFFDF9', banner.sub, 16, INK);
  ctx.restore();
}

function drawVictory(ctx, state, t) {
  // Golden Totem Pillar.
  ctx.fillStyle = 'rgba(29,30,44,0.45)';
  ctx.fillRect(0, 44, W, 404);
  const w = state.winner;
  const px = 512;
  ctx.fillStyle = '#C89B3C';
  ctx.fillRect(px - 70, 330, 140, 100);
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.strokeRect(px - 70, 330, 140, 100);
  ctx.fillStyle = GOLD;
  ctx.fillRect(px - 58, 330, 116, 18);
  ctx.strokeRect(px - 58, 330, 116, 18);
  // Rune carvings on the pillar.
  ctx.fillStyle = INK;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(px - 30 + i * 30, 380, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Winner stands on the pillar.
  const ghost = { ...w, x: px, y: 330, pose: 'idle', shield: false, tether: null, invuln: 0 };
  drawFighter(ctx, ghost, t);
  // Crown.
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(px - 18, 268);
  ctx.lineTo(px - 12, 250);
  ctx.lineTo(px - 4, 264);
  ctx.lineTo(px + 4, 248);
  ctx.lineTo(px + 12, 264);
  ctx.lineTo(px + 18, 250);
  ctx.lineTo(px + 14, 270);
  ctx.lineTo(px - 14, 270);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Scoreboard.
  const line = `WINNER: ${w.def.name} • ${w.stocks} STOCKS LEFT | Ring-Outs: ${state.ringOuts.p1 + state.ringOuts.p2} | Peak Knockback: ${state.peakKnockback} km/h | Meteor Spikes: ${state.meteorSpikes}`;
  ctx.font = `bold 20px ${FONT}`;
  const lw = ctx.measureText(line).width + 36;
  panel(ctx, (W - lw) / 2, 96, lw, 96, PARCHMENT);
  text(ctx, line, W / 2, 132, 20, INK, 'bold', 'center');
  text(ctx, '[PLAY AGAIN (SPACE)]', W / 2, 168, 20, RUIN_RED, 'bold', 'center');
  text(ctx, 'SOLSTICE RUMBLE — SKY TOTEMS', W / 2, 78, 24, GOLD, 'bold', 'center');
}

export function drawFrame(ctx, state) {
  const t = state.t;
  ctx.clearRect(0, 0, W, 576);
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, W, 576);
  drawSky(ctx, t);
  drawUpdraft(ctx, t, state.gust);
  drawStage(ctx, state, t);
  drawProjectiles(ctx, state);
  // Fighters. In the victory ceremony the winner is drawn on the totem pillar
  // instead (see drawVictory), so skip both real sprites there.
  if (state.phase !== PHASE_VICTORY) {
    for (const f of [state.p1, state.p2]) drawFighter(ctx, f, t);
  }
  drawParticles(ctx, state);
  if (state.showVectors && state.vector) drawVector(ctx, state.vector);
  if (state.impact) drawImpact(ctx, state.impact);
  drawBanner(ctx, state);
  drawPlayerCard(ctx, state.p1, 24, 'p1', state);
  drawPlayerCard(ctx, state.p2, 524, 'p2', state);
  if (state.ringOutBanner) drawRingOutBanner(ctx, state.ringOutBanner);
  if (state.phase === PHASE_VICTORY) drawVictory(ctx, state, t);
}

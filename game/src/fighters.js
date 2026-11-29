// Fighter sprites for Solstice Rumble: every totem drawn fresh in canvas 2D, cel-shaded
// with a 4px ink outline, so each silhouette reads at a glance. Fighters face `facing`
// (+1 right, -1 left) and strike a pose per `pose`: idle, run, jump, jab, smash, shield,
// tether, hurt, spike.
import { INK } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function blob(ctx, x, y, rx, ry, fill, stroke = INK, lw = 4) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function circle(ctx, x, y, r, fill, stroke = INK, lw = 4) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

/** TERRA — chibi stone golem: cracked magma body, moss shoulders, four boulder fists. */
function drawTerra(ctx, f, t) {
  const bob = Math.sin(t * 0.09) * (f.pose === 'idle' ? 2 : 0);
  const s = f.facing;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(s, 1);
  // Boulder fists orbiting the body.
  for (let i = 0; i < 4; i += 1) {
    const a = t * 0.03 + (i * Math.PI) / 2;
    const fx = Math.cos(a) * 34;
    const fy = -18 + Math.sin(a) * 14;
    circle(ctx, fx, fy, 9, '#9C8B7A');
    ctx.beginPath();
    ctx.arc(fx - 2, fy - 2, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#FF8A5C';
    ctx.fill();
  }
  // Legs.
  rr(ctx, -16, 8, 13, 16, 5); ctx.fillStyle = '#6D5A4E'; ctx.fill(); ctx.stroke();
  rr(ctx, 3, 8, 13, 16, 5); ctx.fillStyle = '#6D5A4E'; ctx.fill(); ctx.stroke();
  // Body: cracked stone.
  rr(ctx, -22, -22, 44, 34, 12); ctx.fillStyle = '#8D6E63'; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#FF8A5C'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-12, -20); ctx.lineTo(-4, -8); ctx.lineTo(-12, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -18); ctx.lineTo(4, -6); ctx.lineTo(12, 4); ctx.stroke();
  // Moss shoulders.
  circle(ctx, -20, -18, 8, '#2A9D8F', INK, 3);
  circle(ctx, 20, -18, 8, '#2A9D8F', INK, 3);
  // Head.
  circle(ctx, 0, -34, 17, '#A1887F');
  ctx.fillStyle = '#1D1E2C';
  ctx.beginPath(); ctx.arc(6, -36, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(13, -36, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#FF8A5C'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(4, -26); ctx.lineTo(15, -26); ctx.stroke();
  // Smash pose: one fist raised high.
  if (f.pose === 'smash' || f.pose === 'spike') {
    circle(ctx, 26, -46, 12, '#9C8B7A');
    ctx.beginPath(); ctx.arc(24, -48, 4, 0, Math.PI * 2); ctx.fillStyle = '#FFD166'; ctx.fill();
  }
  ctx.restore();
}

/** ZEPHYR — sky tengu: white mask, gold scarf, dual crescent wind-fans. */
function drawZephyr(ctx, f, t) {
  const bob = Math.sin(t * 0.11 + 1) * 3;
  const s = f.facing;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(s, 1);
  // Scarf flowing behind.
  ctx.strokeStyle = '#F4A261'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -26); ctx.quadraticCurveTo(-26, -30 + Math.sin(t * 0.15) * 5, -38, -22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, -20); ctx.quadraticCurveTo(-24, -14, -34, -8); ctx.stroke();
  // Legs tucked in a dive.
  rr(ctx, -12, 6, 11, 14, 5); ctx.fillStyle = '#1D3557'; ctx.fill(); ctx.stroke();
  rr(ctx, 2, 6, 11, 14, 5); ctx.fillStyle = '#1D3557'; ctx.fill(); ctx.stroke();
  // Robe body.
  ctx.beginPath();
  ctx.moveTo(-20, 10); ctx.quadraticCurveTo(-24, -18, 0, -22); ctx.quadraticCurveTo(24, -18, 20, 10);
  ctx.closePath();
  ctx.fillStyle = '#2A9D8F'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14, 8); ctx.lineTo(0, -14); ctx.lineTo(14, 8); ctx.closePath();
  ctx.fillStyle = '#7FE3E0'; ctx.fill();
  // Crescent wind-fans (attack pose swings them wide).
  const spread = f.pose === 'jab' || f.pose === 'smash' ? 1.5 : 1;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 24 * spread, -14);
    ctx.rotate(side * 0.5 * spread);
    ctx.beginPath(); ctx.arc(0, 0, 13, -0.9, 0.9); ctx.lineTo(0, 0); ctx.closePath();
    ctx.fillStyle = '#FFD166'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
  }
  // Tengu mask.
  circle(ctx, 0, -34, 16, '#FFFDF9');
  ctx.fillStyle = '#E63946';
  ctx.beginPath(); ctx.moveTo(4, -38); ctx.lineTo(20, -34); ctx.lineTo(4, -30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(5, -38, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(12, -38, 3, 0, Math.PI * 2); ctx.fill();
  // Feather crest.
  ctx.strokeStyle = '#E63946'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-4, -48); ctx.lineTo(-10, -60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -49); ctx.lineTo(2, -62); ctx.stroke();
  ctx.restore();
}

/** PYRA — solar fox: ember-orange body, golden sun mane, flame tail. */
function drawPyra(ctx, f, t) {
  const bob = Math.sin(t * 0.13 + 2) * 2;
  const s = f.facing;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(s, 1);
  // Flame tail.
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.quadraticCurveTo(-34, -22 + Math.sin(t * 0.2) * 4, -30, -38);
  ctx.quadraticCurveTo(-20, -26, -12, -18);
  ctx.closePath();
  ctx.fillStyle = '#FFBE0B'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
  // Legs.
  rr(ctx, -13, 8, 10, 14, 4); ctx.fillStyle = '#B3402A'; ctx.fill(); ctx.stroke();
  rr(ctx, 4, 8, 10, 14, 4); ctx.fillStyle = '#B3402A'; ctx.fill(); ctx.stroke();
  // Body.
  blob(ctx, 0, -8, 21, 17, '#E76F51');
  blob(ctx, 8, -2, 11, 9, '#FFD166', INK, 3);
  // Sun mane spikes.
  ctx.fillStyle = '#FFBE0B';
  for (let i = 0; i < 6; i += 1) {
    const a = -Math.PI * 0.15 - i * 0.28;
    const x = Math.cos(a) * 20;
    const y = -30 + Math.sin(a) * 14;
    ctx.beginPath();
    ctx.moveTo(x - 5, y + 6); ctx.lineTo(x, y - 8); ctx.lineTo(x + 5, y + 6); ctx.closePath(); ctx.fill();
  }
  // Head + ears.
  circle(ctx, 4, -30, 15, '#E76F51');
  ctx.beginPath(); ctx.moveTo(-6, -40); ctx.lineTo(-10, -56); ctx.lineTo(0, -44); ctx.closePath();
  ctx.fillStyle = '#E76F51'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -42); ctx.lineTo(16, -56); ctx.lineTo(20, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(9, -32, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, -32, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.moveTo(16, -24); ctx.lineTo(22, -22); ctx.lineTo(16, -20); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** KORU — tidal turtle: deep-blue shell with a wave spiral, jade fins. */
function drawKoru(ctx, f, t) {
  const bob = Math.sin(t * 0.07 + 3) * 1.5;
  const s = f.facing;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(s, 1);
  // Fins.
  rr(ctx, -24, -8, 14, 8, 4); ctx.fillStyle = '#06D6A0'; ctx.fill(); ctx.stroke();
  rr(ctx, 12, -8, 14, 8, 4); ctx.fillStyle = '#06D6A0'; ctx.fill(); ctx.stroke();
  // Feet.
  rr(ctx, -13, 10, 11, 12, 4); ctx.fillStyle = '#118AB2'; ctx.fill(); ctx.stroke();
  rr(ctx, 3, 10, 11, 12, 4); ctx.fillStyle = '#118AB2'; ctx.fill(); ctx.stroke();
  // Shell dome with wave spiral.
  ctx.beginPath(); ctx.arc(0, -6, 24, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = '#118AB2'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  ctx.strokeStyle = '#7FE3E0'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-2, -8, 13, 0.6, Math.PI * 1.4); ctx.stroke();
  ctx.beginPath(); ctx.arc(-2, -8, 7, 1.2, Math.PI * 1.5); ctx.stroke();
  // Head poking out front.
  circle(ctx, 22, -12, 11, '#7FE3E0');
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(25, -14, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(27, -8, 4, 0.2, Math.PI - 0.4); ctx.stroke();
  ctx.restore();
}

const DRAWERS = { terra: drawTerra, zephyr: drawZephyr, pyra: drawPyra, koru: drawKoru };

/** Draw one fighter, plus its shield bubble and tether line when active. */
export function drawFighter(ctx, fighter, t) {
  // Sprites are drawn around the feet: shift up so f.y is the ground contact.
  const f = { ...fighter, y: fighter.y - 24 };
  const draw = DRAWERS[f.def.id] ?? drawTerra;
  if (f.invuln > 0 && Math.floor(t / 4) % 2 === 0) ctx.globalAlpha = 0.45;
  draw(ctx, f, t);
  ctx.globalAlpha = 1;
  if (f.shield) {
    ctx.beginPath();
    ctx.arc(f.x, f.y - 14, 40, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(127,227,224,0.28)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#7FE3E0';
    ctx.stroke();
  }
  if (f.tether) {
    ctx.strokeStyle = f.def.id === 'terra' ? '#FF8A5C' : '#06D6A0';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(f.x, f.y - 20);
    ctx.lineTo(f.tether.x, f.tether.y);
    ctx.stroke();
    ctx.setLineDash([]);
    circle(ctx, f.tether.x, f.tether.y, 6, '#FFD166', INK, 3);
  }
}

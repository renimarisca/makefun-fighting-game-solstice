// Solstice Rumble: Sky Totems — boot (account 2, @reni).
// Boots straight into the pre-simulated mid-air clash: no title screen, no
// empty scene. Attract-mode AI drives both fighters until the first keydown
// hands control to a human. ?shot=1..4 stages a deterministic screenshot
// scene instead (see shots.js). Canvas is fixed 1024x576, scaled by CSS.
import { W, H, freshState, stageClash, render, step, attachInput, emptyInput, cycleFighter } from './game.js';
import { stageShot } from './shots.js';
import { SoundFX } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const sfx = new SoundFX();
const state = freshState();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

if (shot) {
  stageShot(shot, state);
  document.title = 'Solstice Rumble — ' + shot;
} else {
  // t=0: synchronous pre-simulated mid-clash keyframe BEFORE the first render.
  stageClash(state);
}

attachInput(state, sfx, (who) => {
  // First human keydown: that side leaves attract mode.
  const el = document.getElementById('status');
  if (el) el.textContent = who + ' took control — Solstice Rumble live.';
});

const prevInputs = { p1: emptyInput(), p2: emptyInput() };
let last = performance.now();

function frame(now) {
  const dt = Math.min(3, Math.max(1, Math.round((now - last) / (1000 / 60))));
  last = now;
  for (let i = 0; i < dt; i++) step(state, sfx, prevInputs);
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Clickable fighter names on the bottom cards: click P1's card to cycle P1's
// fighter, P2's card to cycle P2's. (Keyboard: 1 cycles P1, 2 cycles P2.)
canvas.addEventListener('click', (e) => {
  sfx.ensure();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (W / rect.width);
  const y = (e.clientY - rect.top) * (H / rect.height);
  if (y > 456 && y < 566) {
    if (x > 24 && x < 500) cycleFighter(state, state.p1, 1);
    else if (x > 524 && x < 1000) cycleFighter(state, state.p2, 1);
  }
});

// Expose the live state for debugging / playtest automation.
window.__solstice = { state, sfx, cycleFighter };

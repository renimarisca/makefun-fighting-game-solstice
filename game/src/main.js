// Boot and the one loop for Solstice Rumble. Live play runs the world in fixed 1/60 s
// steps with attract-mode AI on both fighters until the first key or click hands a
// fighter to a human; ?shot=1..4 stages a deterministic scene instead, paints it
// twice and sets window.__shotReady for the screenshot.
import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld, resetMatch, stepWorld, swapFighter } from './world.js';
import { drawFrame } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const state = createWorld();
// Attract mode: both fighters are AI-driven until a human takes over.
state.botP1 = true;
state.botP2 = true;

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  stageShot(name, state);
  let painted = 0;
  function paint() {
    drawFrame(ctx, state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();
  let paused = false;

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.poll();
    if (actions.humanP1) state.botP1 = false;
    if (actions.humanP2) state.botP2 = false;
    if (actions.toggleMute) audio.toggleMute();
    if (actions.pause) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Playing.');
    }
    if (actions.playAgain && state.phase === 'victory') {
      resetMatch(state);
      state.botP1 = !actions.humanP1;
      announce('New match. TERRA versus ZEPHYR.');
    }
    if (!paused) {
      while (accumulator >= STEP) {
        stepWorld(state, actions, audio);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // Click a name card to swap that player's fighter.
    if (actions.click) {
      const c = actions.click;
      if (c.y >= 456 && c.y <= 566) {
        if (c.x >= 24 && c.x <= 500) swapFighter(state, 'p1');
        else if (c.x >= 524 && c.x <= 1000) swapFighter(state, 'p2');
      }
    }
    drawFrame(ctx, state);
  }

  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  window.addEventListener('mousedown', () => audio.unlock(), { once: true });
  announce('Solstice Rumble: Sky Totems. TERRA versus ZEPHYR. Press a key to take control.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

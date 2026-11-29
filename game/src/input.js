// Keyboard + mouse input for Solstice Rumble, and the per-frame action flags the
// world reads. P1: WASD + F/G/H. P2: arrows + K/L/;. Shared: V vectors, B bot,
// N hazards, 1/2 swap fighters, M mute, Space play again, P pause.
export const ACTION = {
  LEFT: 1, RIGHT: 2, JUMP: 4, DOWN: 8, JAB: 16, SMASH: 32, TETHER: 64, SHIELD: 128,
};

const P1_KEYS = {
  KeyA: ACTION.LEFT, KeyD: ACTION.RIGHT, KeyW: ACTION.JUMP, KeyS: ACTION.DOWN,
  KeyF: ACTION.JAB, KeyG: ACTION.SMASH, KeyH: ACTION.TETHER,
};
const P2_KEYS = {
  ArrowLeft: ACTION.LEFT, ArrowRight: ACTION.RIGHT, ArrowUp: ACTION.JUMP, ArrowDown: ACTION.DOWN,
  KeyK: ACTION.JAB, KeyL: ACTION.SMASH, Semicolon: ACTION.TETHER,
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let humanP1 = false;
  let humanP2 = false;
  let toggleVectors = false;
  let toggleBot = false;
  let cycleHazard = false;
  let swapP1 = false;
  let swapP2 = false;
  let toggleMute = false;
  let playAgain = false;
  let pause = false;
  let click = null;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (event.code === 'KeyA' || event.code === 'KeyD' || event.code === 'KeyW' ||
        event.code === 'KeyS' || event.code === 'KeyF' || event.code === 'KeyG' || event.code === 'KeyH') humanP1 = true;
    if (event.code.startsWith('Arrow') || event.code === 'KeyK' || event.code === 'KeyL' || event.code === 'Semicolon') humanP2 = true;
    if (event.code === 'KeyV') toggleVectors = true;
    if (event.code === 'KeyB') toggleBot = true;
    if (event.code === 'KeyN') cycleHazard = true;
    if (event.code === 'Digit1') swapP1 = true;
    if (event.code === 'Digit2') swapP2 = true;
    if (event.code === 'KeyM') toggleMute = true;
    if (event.code === 'Space') { playAgain = true; event.preventDefault(); }
    if (event.code === 'KeyP') pause = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  }
  function onKeyUp(event) { held.delete(event.code); }
  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    click = { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) };
    humanP1 = true;
    humanP2 = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  function heldActions(map) {
    let flags = 0;
    for (const [code, bit] of Object.entries(map)) if (held.has(code)) flags |= bit;
    return flags;
  }
  function pressedActions(map) {
    let flags = 0;
    for (const [code, bit] of Object.entries(map)) if (pressed.has(code)) flags |= bit;
    return flags;
  }

  return {
    get humanP1() { return humanP1; },
    get humanP2() { return humanP2; },
    /** Held + newly-pressed flags for each player, then clears the pressed edge. */
    poll() {
      const out = {
        p1: { held: heldActions(P1_KEYS), pressed: pressedActions(P1_KEYS) },
        p2: { held: heldActions(P2_KEYS), pressed: pressedActions(P2_KEYS) },
        humanP1, humanP2,
        toggleVectors, toggleBot, cycleHazard, swapP1, swapP2, toggleMute, playAgain, pause,
        click,
      };
      pressed.clear();
      toggleVectors = toggleBot = cycleHazard = swapP1 = swapP2 = toggleMute = playAgain = pause = false;
      click = null;
      return out;
    },
  };
}

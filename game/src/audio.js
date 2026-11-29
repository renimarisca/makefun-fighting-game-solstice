// Procedural sound for Solstice Rumble: 100% Web Audio API, zero audio assets.
// Marimba/woodblock plucks (sine + triangle, pitch-bent), filtered noise bursts for
// smashes, and a rising arpeggio for updrafts, tethers and ring-out KOs.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        if (AC) ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, bendTo) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (bendTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, bendTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, cutoff) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  /** Marimba pluck: a sine body plus a triangle overtone, bent down a touch. */
  function pluck(freq, vol = 0.22) {
    tone(freq, 0.22, 'sine', vol, freq * 0.82);
    tone(freq * 2, 0.12, 'triangle', vol * 0.4, freq * 1.7);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    jump() { pluck(520); },
    doubleJump() { pluck(660); pluck(880, 0.12); },
    land() { noise(0.08, 0.12, 500); },
    jab() { pluck(340, 0.18); noise(0.06, 0.1, 1800); },
    smash() { noise(0.28, 0.5, 900); tone(140, 0.3, 'sine', 0.4, 55); },
    hit(strong) {
      if (strong) { noise(0.22, 0.45, 1200); tone(180, 0.22, 'square', 0.16, 70); }
      else { noise(0.1, 0.25, 2200); pluck(420, 0.16); }
    },
    shield() { tone(300, 0.12, 'triangle', 0.14, 240); },
    tether() { [523, 659, 784].forEach((f, i) => setTimeout(() => pluck(f, 0.16), i * 55)); },
    updraft() { [392, 523, 659, 784].forEach((f, i) => setTimeout(() => pluck(f, 0.13), i * 45)); },
    ringOut() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => pluck(f, 0.24), i * 70));
      noise(0.5, 0.3, 700);
    },
    victory() {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => setTimeout(() => pluck(f, 0.22), i * 110));
    },
    hazard() { noise(0.35, 0.35, 500); tone(90, 0.35, 'sawtooth', 0.12, 45); },
  };
}

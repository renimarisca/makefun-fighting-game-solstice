// Solstice Rumble: Sky Totems — procedural Web Audio SFX (account 2, @reni).
// 100% offline, zero audio assets. Every sound is synthesised live with the
// Web Audio API: marimba/woodblock tones for jumps and landings, a low-passed
// noise burst for boulder smashes, and a rising arpeggio for updrafts and KOs.
// The AudioContext is created lazily on the first user gesture (keydown /
// pointerdown), so browsers never block it as autoplay.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  // Short pitched tone: sine body + triangle overtone, exponential decay.
  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    osc2.frequency.setValueAtTime(freq * 2, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      osc2.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo * 2), t0 + dur);
    }
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.35;
    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc2.start(t0);
    osc.stop(t0 + dur + 0.02);
    osc2.stop(t0 + dur + 0.02);
  }

  // Filtered white-noise burst, e.g. a boulder smash or a ring-out blast.
  noise(dur, vol, cutoff) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff || 900;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  jump() { this.tone(520, 0.14, 'sine', 0.25, 780); }
  doubleJump() { this.tone(660, 0.14, 'sine', 0.25, 990); }
  land() { this.tone(180, 0.1, 'sine', 0.2, 120); }
  jab() { this.tone(300, 0.08, 'triangle', 0.3, 220); this.noise(0.06, 0.12, 2400); }
  smash() { this.noise(0.28, 0.5, 800); this.tone(140, 0.3, 'sine', 0.5, 55); }
  clash() {
    this.tone(880, 0.18, 'triangle', 0.35, 1320);
    this.tone(587, 0.22, 'sine', 0.3, 880);
    this.noise(0.12, 0.25, 4000);
  }
  grapple() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.16, 'sine', 0.28), i * 55)); }
  updraft() { [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'triangle', 0.22), i * 60)); }
  ringOut() {
    this.noise(0.5, 0.6, 600);
    this.tone(220, 0.5, 'sine', 0.45, 40);
    [1047, 1319, 1568].forEach((f, i) => setTimeout(() => this.tone(f, 0.2, 'sine', 0.25), 120 + i * 70));
  }
  hazard() { this.noise(0.35, 0.4, 1400); this.tone(98, 0.3, 'sine', 0.4, 60); }
  victory() { [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.3), i * 110)); }
}

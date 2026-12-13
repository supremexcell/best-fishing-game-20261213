// Dawnwater Angler — hand-rolled WebAudio: watery blips, splashes, a reel
// click and a little catch arpeggio. No audio files, no network.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, gain = 0.15, freq = 900, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(t0);
  }

  cast() { this.noise(0.25, 0.06, 2400); this.tone(320, 0.18, 'sine', 0.05, 640); }
  splash() { this.noise(0.3, 0.16, 1100); this.tone(180, 0.2, 'sine', 0.06, 90); }
  nibble() { this.tone(520, 0.07, 'triangle', 0.07, 420); }
  strike() { this.tone(880, 0.12, 'square', 0.06, 660); this.noise(0.12, 0.1, 1600); }
  hook() { this.tone(240, 0.15, 'triangle', 0.12, 480); this.splash(); }
  surge() { this.tone(140, 0.3, 'sawtooth', 0.05, 90); }
  reelTick() { this.tone(1200, 0.03, 'square', 0.03); }
  snap() { this.noise(0.08, 0.2, 3000); this.tone(900, 0.25, 'sawtooth', 0.08, 120); }
  escape() { this.tone(400, 0.3, 'sine', 0.08, 160); this.noise(0.2, 0.08, 800); }
  caught(rarity = 0) {
    const base = [523, 587, 659, 784, 880][Math.min(4, rarity)];
    this.tone(base, 0.14, 'triangle', 0.11);
    this.tone(base * 1.25, 0.14, 'triangle', 0.11, null, 0.09);
    this.tone(base * 1.5, 0.22, 'triangle', 0.12, null, 0.18);
    this.noise(0.25, 0.1, 1300);
  }
  coin() { this.tone(1320, 0.08, 'square', 0.05); this.tone(1760, 0.12, 'square', 0.05, null, 0.06); }
  buy() { this.coin(); this.tone(660, 0.15, 'triangle', 0.09, null, 0.12); }
  quest() { this.tone(784, 0.12, 'triangle', 0.1); this.tone(1046, 0.2, 'triangle', 0.1, null, 0.1); }
  dayEnd() { this.tone(392, 0.3, 'sine', 0.09); this.tone(330, 0.4, 'sine', 0.09, null, 0.2); }
}

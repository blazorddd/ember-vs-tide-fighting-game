// Synthesized sound effects with WebAudio: no sound files, no network.
// Every effect is a short oscillator or noise burst built at play time. The audio
// context is created lazily on the first user gesture and every call is guarded, so
// a headless screenshot run never throws.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this._noise = null;
  }

  /** Call from a user gesture (keydown / click) so the context is allowed to start. */
  unlock() {
    try {
      if (!this.context) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.context = new AC();
      }
      if (this.context.state === 'suspended') void this.context.resume();
    } catch {
      // No audio in this browser: the game plays silently.
    }
  }

  get ready() {
    return !!this.context && this.context.state === 'running';
  }

  _noiseBuffer() {
    if (!this._noise) {
      const length = Math.floor(this.context.sampleRate * 0.25);
      this._noise = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = this._noise.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    return this._noise;
  }

  _tone({ type, from, to, seconds, gain, when = 0 }) {
    if (!this.ready || this.muted) return;
    const t0 = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const amp = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(amp).connect(this.context.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  _burst({ seconds, gain, filterFreq, when = 0 }) {
    if (!this.ready || this.muted) return;
    const t0 = this.context.currentTime + when;
    const src = this.context.createBufferSource();
    src.buffer = this._noiseBuffer();
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = this.context.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    src.connect(filter).connect(amp).connect(this.context.destination);
    src.start(t0);
    src.stop(t0 + seconds + 0.02);
  }

  lightHit() {
    this._burst({ seconds: 0.08, gain: 0.5, filterFreq: 1800 });
    this._tone({ type: 'sine', from: 180, to: 70, seconds: 0.09, gain: 0.5 });
  }

  heavyHit() {
    this._burst({ seconds: 0.16, gain: 0.7, filterFreq: 900 });
    this._tone({ type: 'sine', from: 120, to: 40, seconds: 0.18, gain: 0.8 });
    this._tone({ type: 'square', from: 90, to: 45, seconds: 0.1, gain: 0.15 });
  }

  block() {
    this._tone({ type: 'triangle', from: 620, to: 420, seconds: 0.06, gain: 0.3 });
    this._burst({ seconds: 0.05, gain: 0.25, filterFreq: 3200 });
  }

  special() {
    this._tone({ type: 'sawtooth', from: 220, to: 880, seconds: 0.22, gain: 0.18 });
    this._burst({ seconds: 0.2, gain: 0.2, filterFreq: 2400 });
  }

  projectileHit() {
    this._burst({ seconds: 0.12, gain: 0.5, filterFreq: 1400 });
    this._tone({ type: 'sine', from: 240, to: 90, seconds: 0.12, gain: 0.4 });
  }

  /** Fire meeting water: a steam hiss, a long high noise burst with no tone. */
  clash() {
    this._burst({ seconds: 0.35, gain: 0.45, filterFreq: 4200 });
    this._burst({ seconds: 0.2, gain: 0.25, filterFreq: 900, when: 0.05 });
  }

  jump() {
    this._tone({ type: 'sine', from: 280, to: 520, seconds: 0.1, gain: 0.12 });
  }

  ko() {
    this._tone({ type: 'sine', from: 320, to: 50, seconds: 0.7, gain: 0.6 });
    this._burst({ seconds: 0.5, gain: 0.5, filterFreq: 700 });
    this._tone({ type: 'square', from: 660, to: 660, seconds: 0.12, gain: 0.2, when: 0.55 });
    this._tone({ type: 'square', from: 660, to: 660, seconds: 0.12, gain: 0.2, when: 0.75 });
  }

  roundStart() {
    this._tone({ type: 'triangle', from: 880, to: 880, seconds: 0.15, gain: 0.3 });
    this._tone({ type: 'triangle', from: 1320, to: 1320, seconds: 0.25, gain: 0.3, when: 0.15 });
  }
}

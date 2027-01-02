// Procedural Web Audio API sound engine for CS 3D Mobile
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.masterGain = null;
    this.volume = 0.75;
    this.muted = false;
  }

  get out() {
    return this.masterGain || (this.ctx ? this.ctx.destination : null);
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  _noise(duration, freq, q, gainVal, type = "bandpass") {
    if (!this.ctx || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.setValueAtTime(q, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter).connect(gain).connect(this.out);
    src.start(t);
    src.stop(t + duration);
  }

  playShot(volume = 0.35, pitch = 1.0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // Punchy low thump
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(145 * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(38 * pitch, t + 0.09);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g).connect(this.out);
    osc.start(t);
    osc.stop(t + 0.12);
    // Crisp crack
    this._noise(0.11, 1400 * pitch, 0.8, volume * 0.9, "bandpass");
    this._noise(0.06, 3200 * pitch, 1.2, volume * 0.4, "highpass");
  }

  playEnemyShot(distance = 12, weaponId = "ak47") {
    const cfg = {
      awp:     { pitch: 0.48, boost: 1.45 },
      shotgun: { pitch: 0.56, boost: 1.32 },
      deagle:  { pitch: 0.72, boost: 1.15 },
      ak47:    { pitch: 0.86, boost: 1.05 },
      m4a1:    { pitch: 1.08, boost: 0.85 },
      mp5:     { pitch: 1.28, boost: 0.78 },
    }[weaponId] || { pitch: 0.86, boost: 1.0 };
    const vol = Math.max(0.03, Math.min(0.28, (2.4 * cfg.boost) / (distance + 4)));
    this.playShot(vol, cfg.pitch);
  }

  playEnemyStep(distance = 10) {
    if (distance > 19) return;
    const vol = Math.max(0.01, Math.min(0.06, 0.45 / (distance + 3)));
    this._noise(0.048, 340 + Math.random() * 110, 1.4, vol, "lowpass");
  }

  playShellClink() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.14 + Math.random() * 0.08;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(3400 + Math.random() * 600, t);
    g.gain.setValueAtTime(0.025, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.045);
    osc.connect(g).connect(this.out);
    osc.start(t); osc.stop(t + 0.05);
  }

  playHit(isHeadshot = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isHeadshot ? "sine" : "square";
    osc.frequency.setValueAtTime(isHeadshot ? 1680 : 920, t);
    osc.frequency.exponentialRampToValueAtTime(isHeadshot ? 620 : 320, t + (isHeadshot ? 0.09 : 0.04));
    g.gain.setValueAtTime(isHeadshot ? 0.28 : 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (isHeadshot ? 0.11 : 0.05));
    osc.connect(g).connect(this.out);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  playFootstep() {
    this._noise(0.045, 420 + Math.random() * 140, 1.5, 0.06, "lowpass");
  }

  playReload() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const clicks = [0, 0.35, 0.85, 1.0];
    clicks.forEach((off, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(i === 3 ? 620 : 340 + i * 70, t + off);
      g.gain.setValueAtTime(0.11, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.05);
      osc.connect(g).connect(this.out);
      osc.start(t + off);
      osc.stop(t + off + 0.06);
    });
  }

  playEmpty() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(520, t);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    osc.connect(g).connect(this.out);
    osc.start(t);
    osc.stop(t + 0.035);
  }

  playBounce() {
    this._noise(0.05, 900, 2.0, 0.09, "bandpass");
  }

  playExplosion() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(95, t);
    osc.frequency.exponentialRampToValueAtTime(22, t + 0.55);
    g.gain.setValueAtTime(0.45, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    osc.connect(g).connect(this.out);
    osc.start(t);
    osc.stop(t + 0.62);
    this._noise(0.6, 480, 0.5, 0.42, "lowpass");
  }

  playRoundWin(won) {
    if (!this.ctx) return;
    const notes = won ? [523.25, 659.25, 783.99] : [330, 277.18, 220];
    notes.forEach((f, idx) => {
      const t = this.ctx.currentTime + idx * 0.14;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(g).connect(this.out);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  playIntroSting() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // Deep cinematic sub bass drop + tactical brass chord
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(110, t);
    sub.frequency.exponentialRampToValueAtTime(42, t + 0.55);
    sg.gain.setValueAtTime(0.32, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    sub.connect(sg).connect(this.out);
    sub.start(t); sub.stop(t + 0.68);
    [220, 261.6, 329.6, 440].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      const filt = this.ctx.createBiquadFilter();
      filt.type = "lowpass"; filt.frequency.setValueAtTime(1200, t);
      osc.frequency.setValueAtTime(freq, t + i * 0.045);
      g.gain.setValueAtTime(0.06, t + i * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.6 + i * 0.08);
      osc.connect(filt).connect(g).connect(this.out);
      osc.start(t + i * 0.045); osc.stop(t + 0.72 + i * 0.08);
    });
    this._noise(0.18, 2200, 1.0, 0.09, "highpass");
  }

  playBuy() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [784, 1046.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t + i * 0.065);
      g.gain.setValueAtTime(0.16, t + i * 0.065);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16 + i * 0.065);
      osc.connect(g).connect(this.out);
      osc.start(t + i * 0.065); osc.stop(t + 0.18 + i * 0.065);
    });
  }
}

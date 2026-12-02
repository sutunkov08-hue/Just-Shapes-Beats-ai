'use strict';
// Music: real-time synthesized tracks + beat clock. All hazards sync to Music.beat().
const Music = {
  ctx: null,
  master: null,
  noise: null,
  track: null,
  startTime: 0,
  schedBeat: 0,
  init: function () {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.45;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  },
  start: function (track, atBeat) {
    this.init();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.track = track;
    const spb = 60 / track.bpm;
    this.schedBeat = Math.max(0, Math.ceil(atBeat || 0));
    this.startTime = this.ctx.currentTime + 0.15 - (atBeat || 0) * spb;
  },
  stop: function () { this.track = null; },
  suspend: function () { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); },
  resume: function () { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  spb: function () { return this.track ? 60 / this.track.bpm : 0.5; },
  beat: function () {
    if (!this.track || !this.ctx) return 0;
    return (this.ctx.currentTime - this.startTime) / this.spb();
  },
  update: function () {
    if (!this.track || !this.ctx) return;
    const spb = this.spb();
    const ahead = this.ctx.currentTime + 0.3;
    const limit = this.track.lengthBeats + 8;
    while (this.startTime + this.schedBeat * spb < ahead && this.schedBeat < limit) {
      this.scheduleBeat(this.schedBeat, this.startTime + this.schedBeat * spb);
      this.schedBeat++;
    }
  },
  freq: function (s) { return 220 * Math.pow(2, s / 12); },
  env: function (t, dur, peak) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.master);
    return g;
  },
  kick: function (t) {
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    const g = this.env(t, 0.22, 0.9);
    o.connect(g);
    o.start(t); o.stop(t + 0.26);
  },
  hat: function (t, dur, peak) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 7000;
    const g = this.env(t, dur, peak);
    s.connect(f); f.connect(g);
    s.start(t); s.stop(t + dur + 0.05);
  },
  snare: function (t) {
    this.hat(t, 0.12, 0.32);
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(190, t);
    const g = this.env(t, 0.1, 0.2);
    o.connect(g);
    o.start(t); o.stop(t + 0.12);
  },
  bass: function (t, semi, dur) {
    const o = this.ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = this.freq(semi);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 520;
    const g = this.env(t, dur, 0.24);
    o.connect(f); f.connect(g);
    o.start(t); o.stop(t + dur + 0.05);
  },
  lead: function (t, semi, dur) {
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = this.freq(semi);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 2600;
    const g = this.env(t, dur, 0.08);
    o.connect(f); f.connect(g);
    o.start(t); o.stop(t + dur + 0.05);
  },
  crash: function (t) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 5000;
    const g = this.env(t, 0.8, 0.2);
    s.connect(f); f.connect(g);
    s.start(t); s.stop(t + 0.9);
  },
  scheduleBeat: function (b, t) {
    const tr = this.track;
    const spb = this.spb();
    const inten = tr.intensity ? tr.intensity(b) : 1;
    const bar = Math.floor(b / 8);
    const pos = b % 8;
    if (pos % 2 === 0 || inten > 0.6) this.kick(t);
    if (pos === 4) this.snare(t);
    this.hat(t + spb / 2, 0.04, 0.07 + inten * 0.08);
    if (inten > 0.7) {
      this.hat(t + spb * 0.25, 0.03, 0.1);
      this.hat(t + spb * 0.75, 0.03, 0.1);
    }
    const roots = [0, 0, -4, -2];
    const root = roots[bar % 4] - 12;
    this.bass(t, root, spb * 0.8);
    if (inten > 0.5) this.bass(t + spb / 2, root + 3, spb * 0.35);
    if (inten > 0.35) {
      const sc = [0, 3, 5, 7, 10];
      for (let i = 0; i < 2; i++) {
        const n = sc[(b * 3 + i) % sc.length] + root + 24;
        this.lead(t + i * spb / 2, n, spb * 0.3);
      }
    }
    if (b % 32 === 0) this.crash(t);
  }
};

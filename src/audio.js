/* Procedurális hang – semmilyen hangfájl nincs a projektben */
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.music = null; this.step = 0; this.nextT = 0; this.timer = null; this.zone = 'lobby'; }
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.master = C.createGain(); this.master.gain.value = 0.8;
    const comp = C.createDynamicsCompressor(); this.master.connect(comp); comp.connect(C.destination);
    // közös zaj
    const len = C.sampleRate * 2, buf = C.createBuffer(1, len, C.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    // reverb
    const rl = Math.floor(C.sampleRate * 2.6), ir = C.createBuffer(2, rl, C.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const data = ir.getChannelData(ch); for (let i = 0; i < rl; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 2.6); }
    this.verb = C.createConvolver(); this.verb.buffer = ir;
    this.verbGain = C.createGain(); this.verbGain.gain.value = 0.5; this.verb.connect(this.verbGain); this.verbGain.connect(this.master);
    // zene busz (lobbiban a falon át tompul)
    this.musicBus = C.createGain(); this.musicBus.gain.value = 0.5;
    this.musicLP = C.createBiquadFilter(); this.musicLP.type = 'lowpass'; this.musicLP.frequency.value = 5000;
    this.musicBus.connect(this.musicLP); this.musicLP.connect(this.master); this.musicLP.connect(this.verb);
    // lobbi alapzaj
    const n = C.createBufferSource(); n.buffer = buf; n.loop = true;
    const nf = C.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 380;
    this.ambGain = C.createGain(); this.ambGain.gain.value = 0.035; n.connect(nf); nf.connect(this.ambGain); this.ambGain.connect(this.master); n.start();
    this.timer = setInterval(() => this._tick(), 60);
    this.setMusic('lobby');
  }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.8; return this.muted; }
  /* zóna: 'lobby' | 'hall' | 'seat' */
  setZone(z) {
    if (!this.ctx || z === this.zone) return; this.zone = z; const t = this.ctx.currentTime;
    if (this.film) return;
    this.musicLP.frequency.setTargetAtTime(z === 'lobby' ? 5000 : 500, t, 0.4);
    this.musicBus.gain.setTargetAtTime(z === 'lobby' ? 0.5 : 0.18, t, 0.4);
    this.ambGain.gain.setTargetAtTime(z === 'lobby' ? 0.035 : 0.01, t, 0.4);
  }
  setMusic(kind) {
    if (!this.ctx) return; this.music = kind; this.step = 0; this.nextT = this.ctx.currentTime + 0.1; this.film = kind !== 'lobby' && kind !== null;
    const t = this.ctx.currentTime;
    if (this.film) { this.musicLP.frequency.setTargetAtTime(7000, t, 0.5); this.musicBus.gain.setTargetAtTime(0.9, t, 1.5); this.ambGain.gain.setTargetAtTime(0.004, t, 1); }
    else { this.film = false; const l = this.zone === 'lobby'; this.musicLP.frequency.setTargetAtTime(l ? 5000 : 500, t, 0.5); this.musicBus.gain.setTargetAtTime(l ? 0.5 : 0.18, t, 1); this.ambGain.gain.setTargetAtTime(l ? 0.035 : 0.01, t, 1); }
  }
  /* ---- hangszerek ---- */
  _note(f, t, dur, { type = 'sine', g = 0.2, a = 0.01, lp = 0, to = null } = {}) {
    const C = this.ctx, o = C.createOscillator(), v = C.createGain();
    o.type = type; o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let n = o; if (lp) { const fl = C.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
    n.connect(v); v.connect(to || this.musicBus); o.start(t); o.stop(t + dur + 0.05);
  }
  _noise(t, dur, { f = 1000, q = 1, type = 'bandpass', g = 0.2, to = null, a = 0.002 } = {}) {
    const C = this.ctx, s = C.createBufferSource(); s.buffer = this.noiseBuf; s.loopStart = 0; s.loop = true;
    const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const v = C.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(v); v.connect(to || this.master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  _tick() {
    if (!this.ctx || !this.music) return;
    while (this.nextT < this.ctx.currentTime + 0.25) { this._seq(this.music, this.step, this.nextT); const sp = { lobby: 60 / 96 / 2, drama: 60 / 56 / 2, scifi: 60 / 80 / 2, comedy: 60 / 132 / 2 }[this.music]; this.nextT += sp; this.step++; }
  }
  _seq(kind, s, t) {
    if (kind === 'lobby') {
      const ch = [[48, 52, 55, 59], [45, 48, 52, 55], [50, 53, 57, 60], [43, 47, 50, 53]], c = ch[Math.floor(s / 8) % 4], k = s % 8;
      if (k === 0) this._note(mtof(c[0] - 12), t, 1.6, { type: 'triangle', g: 0.3, a: 0.02, lp: 400 });
      if (k === 4) this._note(mtof(c[0] - 5), t, 1.0, { type: 'triangle', g: 0.2, lp: 400 });
      const pat = [0, 2, 1, 3, 2, 3, 1, 2][k];
      if (k % 2 === 0 || k === 3) { const f = mtof(c[pat] + 12); this._note(f, t, 0.9, { g: 0.11 }); this._note(f * 2, t, 0.25, { g: 0.03 }); }
    } else if (kind === 'drama') {
      const ch = [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]], c = ch[Math.floor(s / 16) % 4], k = s % 16;
      if (k === 0) { c.forEach((m, i) => this._note(mtof(m), t, 7.5, { type: 'triangle', g: 0.07, a: 1.2, lp: 900 })); this._note(mtof(c[0] - 24), t, 8, { type: 'sawtooth', g: 0.08, a: 1.5, lp: 160 }); }
      const mel = [69, 72, 76, 74, 72, 69, 67, 69, 64, 67, 69, 72]; if ([2, 6, 8, 12, 14].includes(k) && Math.random() > 0.15) this._note(mtof(mel[(s * 5 + k) % mel.length]), t, 2.2, { g: 0.15 });
      if (k === 0 && Math.random() > 0.55) this._noise(t, 3, { f: 90, type: 'lowpass', q: 0.5, g: 0.5, a: 0.25 });
    } else if (kind === 'scifi') {
      const k = s % 32, root = [38, 38, 41, 36][Math.floor(s / 32) % 4];
      if (k === 0) { this._note(mtof(root - 12), t, 7, { type: 'sawtooth', g: 0.1, a: 1.2, lp: 200 }); this._note(mtof(root), t, 7, { type: 'triangle', g: 0.06, a: 1.5, lp: 500 }); this._note(mtof(root + 7), t, 7, { type: 'triangle', g: 0.05, a: 2, lp: 700 }); }
      const arp = [0, 7, 12, 15, 19, 15, 12, 7]; if (s % 2 === 0) this._note(mtof(root + 24 + arp[(s / 2) % 8 | 0]), t, 0.45, { g: 0.07, to: this.musicBus });
      if (k % 16 === 8) this._note(mtof(root + 31), t, 2.5, { type: 'sine', g: 0.07, a: 0.2 });
    } else if (kind === 'comedy') {
      const k = s % 16, bass = [48, 48, 55, 55, 53, 53, 55, 55];
      if (k % 2 === 0) this._note(mtof(bass[(k / 2) | 0]), t, 0.22, { type: 'triangle', g: 0.28, lp: 500 });
      const mel = [72, 0, 76, 79, 0, 76, 72, 0, 74, 77, 0, 81, 79, 0, 76, 0]; const m = mel[k];
      if (m) this._note(mtof(m), t, 0.16, { type: 'square', g: 0.05, lp: 2200 });
      if (k % 4 === 2) this._noise(t, 0.05, { f: 7000, type: 'highpass', g: 0.05, to: this.musicBus });
    }
  }
  /* ---- effektek ---- */
  step_(surface = 'tile') {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    if (surface === 'carpet') this._noise(t, 0.12, { f: 300, q: 0.7, g: 0.12, type: 'lowpass' });
    else { this._noise(t, 0.07, { f: 1800 + Math.random() * 600, q: 1.5, g: 0.1 }); this._note(95, t, 0.06, { g: 0.08, type: 'sine' }); }
  }
  beep(f = 880, d = 0.1, g = 0.12) { if (!this.ctx) return; this._note(f, this.ctx.currentTime, d, { type: 'square', g, lp: 3000, to: this.master }); }
  ui() { if (!this.ctx) return; const t = this.ctx.currentTime; this._note(660, t, 0.08, { g: 0.1, to: this.master }); this._note(990, t + 0.05, 0.1, { g: 0.08, to: this.master }); }
  good() { if (!this.ctx) return; const t = this.ctx.currentTime; [660, 830, 990].forEach((f, i) => this._note(f, t + i * 0.08, 0.3, { g: 0.12, to: this.master })); }
  bad() { if (!this.ctx) return; const t = this.ctx.currentTime; [220, 165].forEach((f, i) => this._note(f, t + i * 0.12, 0.3, { type: 'sawtooth', g: 0.1, lp: 600, to: this.master })); }
  printer() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    for (let i = 0; i < 14; i++) this._noise(t + i * 0.06, 0.04, { f: 2400, q: 4, g: 0.09 });
    this._note(1200, t + 1, 0.15, { type: 'square', g: 0.08, to: this.master });
  }
  coin() { if (!this.ctx) return; const t = this.ctx.currentTime; this._note(1320, t, 0.1, { type: 'triangle', g: 0.14, to: this.master }); this._note(1760, t + 0.07, 0.3, { type: 'triangle', g: 0.12, to: this.master }); }
  door() { if (!this.ctx) return; const t = this.ctx.currentTime; this._noise(t, 1.4, { f: 300, q: 0.6, g: 0.28, a: 0.3, type: 'lowpass' }); this._note(70, t, 1.4, { type: 'sawtooth', g: 0.12, lp: 150, to: this.master }); }
  crunch() { if (!this.ctx) return; const t = this.ctx.currentTime; for (let i = 0; i < 4; i++) this._noise(t + i * 0.05, 0.05, { f: 3500, q: 1, g: 0.14 }); }
  seat() { if (!this.ctx) return; const t = this.ctx.currentTime; this._noise(t, 0.4, { f: 350, q: 0.6, g: 0.25, type: 'lowpass', a: 0.1 }); this._note(60, t, 0.3, { g: 0.2, to: this.master }); }
  thunder() { if (!this.ctx) return; const t = this.ctx.currentTime; this._noise(t, 3.5, { f: 120, type: 'lowpass', q: 0.4, g: 0.6, a: 0.3 }); }
}

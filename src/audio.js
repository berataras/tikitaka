// Ses motoru: Web Audio API ile önden zamanlama (lookahead scheduler).
// setInterval sadece "uyandırıcı"; sesler AudioContext saatine göre kesin zamanda çalınır.
class MetronomeEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.bpm = 120;
    this.beatsPerBar = 4;
    this.subdivision = 1;
    this.beatStates = [0, 1, 1, 1]; // 0 vurgulu, 1 normal, 2 hafif, 3 sessiz
    this.sound = 'click';
    this.volume = 0.8;
    this.running = false;
    this.lookahead = 25;        // ms
    this.scheduleAhead = 0.12;  // s
    this.onTick = null;         // (info) => void, görsel kuyruk için
    this.onBar = null;          // (barIndex) => void, ölçü başında (zamanlama döngüsünde)
    this.isBarMuted = () => false;
    this.groove = null;          // GROOVES içinden bir desen ya da null
    this.groovePending = false;  // bir sonraki ölçü başında başlat
  }

  setGroove(g) {
    this.groove = g;
    if (g && this.running) this.groovePending = true;
  }

  ensureCtx() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);
    this.noiseBuf = this.makeNoise();
  }

  makeNoise() {
    const len = this.ctx.sampleRate * 0.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  setVolume(v) {
    this.volume = v;
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.01);
  }

  start() {
    this.ensureCtx();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.running = true;
    this.beat = 0;
    this.sub = 0;
    this.bar = 0;
    this.nextTime = this.ctx.currentTime + 0.06;
    this.gNext = this.nextTime; this.gStep = 0; this.groovePending = false;
    if (this.onBar) this.onBar(0);
    this.timer = setInterval(() => this.scheduler(), this.lookahead);
    this.scheduler();
  }

  stop() {
    this.running = false;
    clearInterval(this.timer);
  }

  scheduler() {
    while (this.nextTime < this.ctx.currentTime + this.scheduleAhead) {
      this.scheduleStep(this.nextTime);
      this.advance();
    }
    const g = this.groove;
    if (g && !this.groovePending) {
      while (this.gNext < this.ctx.currentTime + this.scheduleAhead) {
        const i = this.gStep % g.k.length;
        if (!this.isBarMuted(this.bar)) this.grooveHit(this.gNext, g, i);
        this.gNext += 60 / this.bpm / g.spb;
        this.gStep++;
      }
    }
  }

  advance() {
    const secPerBeat = 60 / this.bpm;
    this.nextTime += secPerBeat / this.subdivision;
    this.sub++;
    if (this.sub >= this.subdivision) {
      this.sub = 0;
      this.beat++;
      if (this.beat >= this.beatsPerBar) {
        this.beat = 0;
        this.bar++;
        if (this.onBar) this.onBar(this.bar);
        if (this.groovePending) { this.groovePending = false; this.gNext = this.nextTime; this.gStep = 0; }
      }
    }
  }

  scheduleStep(t) {
    const beat = this.beat, sub = this.sub;
    const state = this.beatStates[beat] ?? 1;
    const muted = this.isBarMuted(this.bar);
    if (this.onTick) this.onTick({ time: t, beat, sub, bar: this.bar, muted });
    if (muted) return;
    if (sub === 0) {
      if (state !== 3) this.play(t, state === 0 ? 'accent' : state === 1 ? 'normal' : 'ghost', beat);
    } else if (state !== 3) {
      this.play(t, 'sub', beat);
    }
  }

  play(t, kind, beat) {
    if (this.sound === 'click') {
      const g = { accent: 1, normal: 1, ghost: 0.4, sub: 0.45 }[kind];
      this.click(t, kind === 'accent' ? 1200 : 900, g);
    } else if (this.sound === 'wood') {
      const lvl = { accent: 1, normal: 0.7, ghost: 0.3, sub: 0.35 }[kind];
      this.wood(t, kind === 'accent' ? 1100 : kind === 'sub' ? 650 : 800, lvl);
    } else this.drums(t, kind);
  }

  env(t, peak, decay) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    g.connect(this.master);
    return g;
  }

  // Atak rampası olmadan tam seviyeden başlayan zarf
  hitEnv(t, peak, decay) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + decay);
    g.connect(this.master);
    return g;
  }

  click(t, freq, lvl) {
    const o = this.ctx.createOscillator();
    o.type = 'sine'; o.frequency.value = freq;
    o.connect(this.hitEnv(t, lvl, 0.05));
    o.start(t); o.stop(t + 0.05);
  }

  tone(t, freq, lvl, decay, type) {
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.value = freq;
    o.connect(this.env(t, lvl, decay));
    o.start(t); o.stop(t + decay + 0.02);
  }

  wood(t, freq, lvl) {
    const o = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 8;
    o.type = 'triangle'; o.frequency.setValueAtTime(freq * 1.5, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.01);
    o.connect(bp); bp.connect(this.hitEnv(t, lvl * 1.25, 0.06));
    o.start(t); o.stop(t + 0.1);
  }

  noise(t, lvl, decay, filterType, freq) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType; f.frequency.value = freq;
    s.connect(f); f.connect(this.env(t, lvl, decay));
    s.start(t); s.stop(t + decay + 0.02);
  }

  kick(t, lvl) {
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.1);
    o.connect(this.hitEnv(t, lvl, 0.15));
    o.start(t); o.stop(t + 0.15);
  }

  snare(t, lvl) {
    this.noise(t, lvl * 0.7, 0.15, 'highpass', 1500);
    this.tone(t, 190, lvl * 0.5, 0.08, 'triangle');
  }

  hat(t, lvl) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 10000; bp.Q.value = 1.5;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 7000; hp.Q.value = 1;
    s.connect(bp); bp.connect(hp); hp.connect(this.hitEnv(t, lvl, 0.05));
    s.start(t); s.stop(t + 0.05);
  }

  grooveHit(t, g, i) {
    const lv = (c) => (c === 'x' ? 0.9 : c === 'g' ? 0.35 : 0);
    if (lv(g.h[i])) this.hat(t, lv(g.h[i]) * 0.9);
    if (lv(g.k[i])) this.kick(t, lv(g.k[i]));
    if (lv(g.s[i])) this.snare(t, lv(g.s[i]) * 0.9);
  }

  // Davul seti: her vuruşta hi-hat, vurgulu vuruşta ek olarak kick
  drums(t, kind) {
    this.hat(t, { accent: 1, normal: 1, ghost: 0.4, sub: 0.6 }[kind]);
    if (kind === 'accent') this.kick(t, 1);
  }
}
window.MetronomeEngine = MetronomeEngine;

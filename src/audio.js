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
    this.grooveDone = false;     // tek seferlik desen bitti
    this.metronomeSilent = false; // desen editöründe metronom tıkı susar
    this.onGrooveStep = null;    // ({time, step}) => void, editördeki oynatma çizgisi için
    this.onPatternEnd = null;    // (time) => void, tek seferlik desen bitince
    this.samples = {};           // 'kick' -> AudioBuffer (enstrüman başına tek dosya)
    this.sampleData = {};        // çözülmeyi bekleyen ham dosyalar
    this.loadSamples();
  }

  // Davul örneklerini uygulama açılırken oku; AudioContext oluşunca çözülür.
  // fetch file:// adreslerinde çalışmadığı için XMLHttpRequest kullanılır.
  // Her enstrümanda tek dosya var (sounds/tk-<anahtar>.ogg); ghost / normal / accent farkı gain ile yapılır.
  // Yüklenemeyen enstrüman sentez sesine düşer (hit() içinde).
  loadSamples() {
    MetronomeEngine.KIT.forEach((key) => {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', `sounds/tk-${key}.ogg`);
      xhr.responseType = 'arraybuffer';
      xhr.onload = () => {
        if (!xhr.response || !xhr.response.byteLength) return;
        this.sampleData[key] = xhr.response;
        if (this.ctx) this.decodeSamples();
      };
      xhr.onerror = () => console.warn('sample', key, 'could not be loaded; using synth');
      xhr.send();
    });
  }

  decodeSamples() {
    for (const name of Object.keys(this.sampleData)) {
      const data = this.sampleData[name];
      delete this.sampleData[name];
      this.ctx.decodeAudioData(data).then((buf) => { this.samples[name] = buf; })
        .catch((err) => console.warn('sample', name, err));
    }
  }

  // Seviyeye göre katman: vurgu (X), normal (x), hafif (g). Aynı dosya çalınır, fark yalnızca gain'dedir;
  // katman içinde seviyeyle hafif ölçekleme (ör. alt bölüm vuruşları) korunur.
  playSample(key, t, lv) {
    const buf = this.samples[key];
    if (!buf) return false;
    const layer = lv >= 0.95 ? 'accent' : lv >= 0.5 ? 'normal' : 'ghost';
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = MetronomeEngine.LAYER_GAIN[layer] * Math.min(1.1, lv / MetronomeEngine.LAYER_LEVEL[layer]);
    src.connect(g); g.connect(this.master);
    src.start(t);
    return true;
  }

  // Eski {k, s, h} desenlerini {tracks} biçimine çevirir
  static normGroove(g) {
    if (!g || g.tracks) return g;
    return { ...g, len: g.k.length, tracks: { hihat: g.h, kick: g.k, snare: g.s } };
  }

  setGroove(g) {
    g = MetronomeEngine.normGroove(g);
    this.groove = g;
    if (g && this.running) this.groovePending = true;
  }

  ensureCtx() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    // Aynı anda çalan birçok vuruş toplanıp kırpılmasın diye çıkışta yumuşak bir sınırlayıcı
    this.limiter = this.ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -3; this.limiter.knee.value = 3; this.limiter.ratio.value = 12;
    this.limiter.attack.value = 0.002; this.limiter.release.value = 0.1;
    this.master.connect(this.limiter); this.limiter.connect(this.ctx.destination);
    this.noiseBuf = this.makeNoise();
    this.decodeSamples();
  }

  // 3 sn: zil kuyrukları (crash/ride) tampon bitmeden sönsün, ortada kesilip çıtırdamasın
  makeNoise() {
    const len = this.ctx.sampleRate * 3;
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
    this.gNext = this.nextTime; this.gStep = 0; this.groovePending = false; this.grooveDone = false;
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
    if (g && !this.groovePending && !this.grooveDone) {
      while (this.gNext < this.ctx.currentTime + this.scheduleAhead) {
        if (g.loop === false && this.gStep >= g.len) {
          this.grooveDone = true;
          if (this.onPatternEnd) this.onPatternEnd(this.gNext);
          break;
        }
        const i = this.gStep % g.len;
        if (!this.isBarMuted(this.bar)) this.grooveHit(this.gNext, g, i);
        if (this.onGrooveStep) this.onGrooveStep({ time: this.gNext, step: i });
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
    if (muted || this.metronomeSilent) return;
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

  // x = normal, X = vurgulu, g = hafif (ghost)
  grooveHit(t, g, i) {
    for (const key in g.tracks) {
      const lv = MetronomeEngine.LEVELS[g.tracks[key][i]];
      if (lv) this.hit(key, t, lv);
    }
    if (g.click && i % g.spb === 0) this.click(t, (i / g.spb) % g.beats === 0 ? 1500 : 1000, 0.55);
  }

  hit(key, t, lv) {
    if (this.playSample(key, t, lv)) return;
    // Örnek yüklenemediyse sentez sese geri dön
    switch (key) {
      case 'kick': return this.kick(t, lv);
      case 'snare': return this.snare(t, lv * 0.9);
      case 'hihat': return this.hat(t, lv * 0.9);
      case 'openhat': return this.openHat(t, lv);
      case 'pedal': return this.pedal(t, lv);
      case 'crash': return this.crash(t, lv);
      case 'ride': return this.ride(t, lv);
      case 'tom1': return this.tom(t, lv, 260);
      case 'tom2': return this.tom(t, lv, 190);
      case 'tom3': return this.tom(t, lv, 120);
      case 'cross': return this.cross(t, lv);
    }
  }

  // Tek seferlik ön dinleme (editörde nota koyunca)
  preview(key, lv) {
    this.ensureCtx();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.hit(key, this.ctx.currentTime + 0.005, lv);
  }

  metalNoise(t, lvl, decay, bpFreq, hpFreq, q = 1.5) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = bpFreq; bp.Q.value = q;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = hpFreq;
    s.connect(bp); bp.connect(hp); hp.connect(this.hitEnv(t, lvl, decay));
    s.start(t); s.stop(t + decay + 0.02);
  }

  openHat(t, lvl) { this.metalNoise(t, lvl * 0.8, 0.38, 9000, 6500); }
  pedal(t, lvl) { this.metalNoise(t, lvl * 0.6, 0.035, 7500, 5000, 2); }

  // Crash: inharmonik kare dalgalardan metalik gövde + zamanla kararan gürültü.
  // Gerçek zil parlak başlar, sönerken tizleri önce kaybeder; sabit tiz gürültü cızırtı gibi duyulur.
  crash(t, lvl) {
    const ctx = this.ctx, dur = 2.4;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(lvl * 0.65, t + 0.004);          // tık sesini önleyen kısa atak
    out.gain.setTargetAtTime(lvl * 0.26, t + 0.004, 0.05);            // ilk 150 ms'de hızlı düşüş
    out.gain.setTargetAtTime(0.0001, t + 0.15, 0.45);                // ~2 sn'lik doğal kuyruk
    // Kararma: alçak geçiren filtre 12 kHz'den 4 kHz'e iner
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 0.4;
    lp.frequency.setValueAtTime(12000, t);
    lp.frequency.exponentialRampToValueAtTime(4000, t + dur);
    lp.connect(out); out.connect(this.master);

    // Metalik gövde: oranları tam sayı olmayan 6 kare dalga, yalnızca üst harmonikleri duyulur
    const body = ctx.createGain(); body.gain.value = 0.16;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 8500; bp.Q.value = 0.7;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 5000;
    body.connect(bp); bp.connect(hp); hp.connect(lp);
    [2, 3, 4.16, 5.43, 6.79, 8.21].forEach((r) => {
      const o = ctx.createOscillator();
      o.type = 'square'; o.frequency.value = 340 * r;
      o.connect(body); o.start(t); o.stop(t + dur);
    });
    // Yıkama (wash): gürültü, geniş bir bant geçirenden
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    n.playbackRate.value = 0.9 + Math.random() * 0.2; // her vuruş birebir aynı olmasın
    const nbp = ctx.createBiquadFilter();
    nbp.type = 'bandpass'; nbp.frequency.value = 6500; nbp.Q.value = 0.5;
    const ng = ctx.createGain(); ng.gain.value = 0.7;
    n.connect(nbp); nbp.connect(ng); ng.connect(lp);
    n.start(t, Math.random() * 0.4); n.stop(t + dur);
  }

  ride(t, lvl) {
    this.metalNoise(t, lvl * 0.35, 0.6, 7000, 4000, 2);
    [3150, 4730].forEach((f) => {
      const o = this.ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = f;
      o.connect(this.hitEnv(t, lvl * 0.08, 0.5));
      o.start(t); o.stop(t + 0.52);
    });
  }

  tom(t, lvl, freq) {
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * 1.5, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
    o.connect(this.hitEnv(t, lvl * 0.95, 0.4));
    o.start(t); o.stop(t + 0.42);
    this.noise(t, lvl * 0.15, 0.04, 'lowpass', 2500);
  }

  cross(t, lvl) {
    const o = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 5;
    o.type = 'triangle'; o.frequency.value = 1700;
    o.connect(bp); bp.connect(this.hitEnv(t, lvl * 1.4, 0.04));
    o.start(t); o.stop(t + 0.06);
    this.noise(t, lvl * 0.3, 0.02, 'highpass', 3000);
  }

  // Davul seti: her vuruşta hi-hat, vurgulu vuruşta ek olarak kick
  drums(t, kind) {
    this.hit('hihat', t, { accent: 1, normal: 0.9, ghost: 0.35, sub: 0.6 }[kind]);
    if (kind === 'accent') this.hit('kick', t, 1);
  }
}
MetronomeEngine.LEVELS = { x: 0.9, X: 1, g: 0.35 };
// Örnek katmanları: gain (ghost / normal / accent) ve her katmanın beklenen seviyesi (LEVELS ile uyumlu)
MetronomeEngine.LAYER_GAIN = { ghost: 0.35, normal: 0.8, accent: 1 };
MetronomeEngine.LAYER_LEVEL = { ghost: 0.35, normal: 0.9, accent: 1 };
MetronomeEngine.KIT = ['kick', 'snare', 'cross', 'tom1', 'tom2', 'tom3', 'hihat', 'openhat', 'pedal', 'crash', 'ride'];
window.MetronomeEngine = MetronomeEngine;

import { INSTRUMENT_KEYS } from '../../shared/pattern-core';
import { VOICE_TONES, clickWave, voiceHold, woodWave } from '../../shared/voices';
import { ACCENT_BEAT, NORMAL_BEAT, beatKind } from './beat-states';
import type { TInstrumentKey } from '../../shared/pattern.types';
import type { TVoiceTone } from '../../shared/voices.types';
import type { IAudioGraph, IGroove, IGrooveStep, ISoundVoice, IStartOptions, ITick, TBeatKind, TBeatState, TLayer, TSound } from './audio.types';

export const LEVELS: Record<string, number> = { x: 0.9, X: 1, g: 0.35 };
const LAYER_GAIN: Record<TLayer, number> = { ghost: 0.35, normal: 0.8, accent: 1 };
const LAYER_LEVEL: Record<TLayer, number> = { ghost: 0.35, normal: 0.9, accent: 1 };
const SOUND_VOICES: Record<Exclude<TSound, 'drums'>, ISoundVoice> = {
  click: { kind: 'click', tone: 'normal' },
  'click-loud': { kind: 'click', tone: 'loud' },
  wood: { kind: 'wood', tone: 'normal' },
  'wood-loud': { kind: 'wood', tone: 'loud' },
};
const CUE_INTERVAL = 1;

export class MetronomeEngine {
  running = false;
  metronomeSilent = false;
  onTick: ((tick: ITick) => void) | null = null;
  onBar: ((bar: number) => void) | null = null;
  isBarMuted: (bar: number) => boolean = () => false;
  onGrooveStep: ((step: IGrooveStep) => void) | null = null;
  onPatternEnd: ((time: number) => void) | null = null;

  private bpm = 120;
  private beatsPerBar = 4;
  private subdivision = 1;
  private beatStates: TBeatState[] = [ACCENT_BEAT, NORMAL_BEAT, NORMAL_BEAT, NORMAL_BEAT];
  private sound: TSound = 'click';
  private volume = 0.8;
  private readonly lookahead = 25;
  private readonly scheduleAhead = 0.12;
  private beat = 0;
  private sub = 0;
  private bar = 0;
  private groove: IGroove | null = null;
  private groovePending = false;
  private grooveDone = false;
  private audio: IAudioGraph | null = null;
  private samples: Partial<Record<TInstrumentKey, AudioBuffer>> = {};
  private voices = new Map<string, AudioBuffer>();
  private sampleData: Partial<Record<TInstrumentKey, ArrayBuffer>> = {};
  private nextTime = 0;
  private grooveTime = 0;
  private grooveStep = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  private listeners = new Set<() => void>();

  constructor() {
    this.loadSamples();
  }

  get ctx() {
    return this.audio ? this.audio.ctx : null;
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  private get graph() {
    if (!this.audio) throw new Error('Audio is not started');
    return this.audio;
  }

  private loadSamples() {
    INSTRUMENT_KEYS.forEach((key) => {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', `sounds/tk-${key}.ogg`);
      xhr.responseType = 'arraybuffer';
      xhr.onload = () => {
        const data: unknown = xhr.response;
        if (!(data instanceof ArrayBuffer) || !data.byteLength) return;
        this.sampleData[key] = data;
        if (this.audio) this.decodeSamples();
      };
      xhr.onerror = () => console.warn('sample', key, 'could not be loaded; using synth');
      xhr.send();
    });
  }

  private decodeSamples() {
    const { ctx } = this.graph;
    for (const key of INSTRUMENT_KEYS) {
      const data = this.sampleData[key];
      if (!data) continue;
      delete this.sampleData[key];
      ctx.decodeAudioData(data).then((buf) => { this.samples[key] = buf; })
        .catch((err: unknown) => console.warn('sample', key, err));
    }
  }

  private playSample(key: TInstrumentKey, t: number, level: number) {
    const buf = this.samples[key];
    if (!buf) return false;
    const { ctx, master } = this.graph;
    const layer: TLayer = level >= 0.95 ? 'accent' : level >= 0.5 ? 'normal' : 'ghost';
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = LAYER_GAIN[layer] * Math.min(1.1, level / LAYER_LEVEL[layer]);
    src.connect(g); g.connect(master);
    src.start(t);
    return true;
  }

  setGroove(g: IGroove | null) {
    this.groove = g;
    if (g && this.running) this.groovePending = true;
  }

  replaceGroove(g: IGroove) {
    this.groove = g;
  }

  setBpm(bpm: number) {
    this.bpm = bpm;
  }

  setMeter(beatsPerBar: number, beatStates: TBeatState[]) {
    this.beatsPerBar = beatsPerBar;
    this.beatStates = beatStates;
    if (this.beat >= beatsPerBar) this.beat = beatsPerBar - 1;
  }

  setSubdivision(subdivision: number) {
    this.subdivision = subdivision;
    if (this.sub >= subdivision) this.sub = 0;
  }

  setSound(sound: TSound) {
    this.sound = sound;
  }

  private ensureCtx() {
    if (this.audio) return this.audio;
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    const master = ctx.createGain();
    master.gain.value = this.volume;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3; limiter.knee.value = 3; limiter.ratio.value = 12;
    limiter.attack.value = 0.002; limiter.release.value = 0.1;
    master.connect(limiter); limiter.connect(ctx.destination);
    this.audio = { ctx, master, noise: this.makeNoise(ctx) };
    this.decodeSamples();
    return this.audio;
  }

  private makeNoise(ctx: AudioContext) {
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  cue(accent: boolean) {
    const { ctx } = this.ensureCtx();
    if (ctx.state === 'suspended') ctx.resume();
    this.click(ctx.currentTime + 0.01, accent ? 1500 : 1000, 0.6, 'normal', CUE_INTERVAL);
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.audio) this.audio.master.gain.setTargetAtTime(v, this.audio.ctx.currentTime, 0.01);
  }

  start(opts: IStartOptions = {}) {
    const { ctx } = this.ensureCtx();
    if (ctx.state === 'suspended') ctx.resume();
    this.running = true;
    this.beat = 0;
    this.sub = 0;
    this.bar = 0;
    this.nextTime = ctx.currentTime + 0.06;
    this.grooveTime = this.nextTime; this.grooveStep = opts.grooveStep || 0; this.groovePending = false; this.grooveDone = false;
    if (this.onBar) this.onBar(0);
    this.timer = setInterval(() => this.scheduler(), this.lookahead);
    this.scheduler();
    this.listeners.forEach((fn) => fn());
  }

  stop() {
    this.running = false;
    clearInterval(this.timer);
    this.listeners.forEach((fn) => fn());
  }

  private scheduler() {
    const { ctx } = this.graph;
    while (this.nextTime < ctx.currentTime + this.scheduleAhead) {
      this.scheduleStep(this.nextTime);
      this.advance();
    }
    const g = this.groove;
    if (g && !this.groovePending && !this.grooveDone) {
      while (this.grooveTime < ctx.currentTime + this.scheduleAhead) {
        if (g.loop === false && this.grooveStep >= g.len) {
          this.grooveDone = true;
          if (this.onPatternEnd) this.onPatternEnd(this.grooveTime);
          break;
        }
        const i = this.grooveStep % g.len;
        if (!this.isBarMuted(this.bar)) this.grooveHit(this.grooveTime, g, i);
        if (this.onGrooveStep) this.onGrooveStep({ time: this.grooveTime, step: i });
        this.grooveTime += 60 / this.bpm / g.spb;
        this.grooveStep++;
      }
    }
  }

  private advance() {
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
        if (this.groovePending) { this.groovePending = false; this.grooveTime = this.nextTime; this.grooveStep = 0; }
      }
    }
  }

  private scheduleStep(t: number) {
    const beat = this.beat, sub = this.sub;
    const kind = beatKind(this.beatStates[beat] ?? NORMAL_BEAT);
    const muted = this.isBarMuted(this.bar);
    if (this.onTick) this.onTick({ time: t, beat, sub, bar: this.bar, muted });
    if (muted || this.metronomeSilent || !kind) return;
    this.play(t, sub === 0 ? kind : 'sub');
  }

  private play(t: number, kind: TBeatKind) {
    if (this.sound === 'drums') return this.drums(t, kind);
    const voice = SOUND_VOICES[this.sound];
    const interval = 60 / this.bpm / this.subdivision;
    if (voice.kind === 'click') {
      const g = { accent: 1, normal: 1, ghost: 0.4, sub: 0.45 }[kind];
      this.click(t, kind === 'accent' ? 1200 : 900, g, voice.tone, interval);
    } else {
      const lvl = { accent: 1, normal: 0.7, ghost: 0.3, sub: 0.35 }[kind];
      this.wood(t, kind === 'accent' ? 1100 : kind === 'sub' ? 650 : 800, lvl, voice.tone, interval);
    }
  }

  private env(t: number, peak: number, decay: number) {
    const { ctx, master } = this.graph;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    g.connect(master);
    return g;
  }

  private hitEnv(t: number, peak: number, decay: number) {
    const { ctx, master } = this.graph;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + decay);
    g.connect(master);
    return g;
  }

  private voice(key: string, t: number, make: (sampleRate: number) => Float32Array<ArrayBuffer>) {
    const { ctx, master } = this.graph;
    let buf = this.voices.get(key);
    if (!buf) {
      const data = make(ctx.sampleRate);
      buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
      buf.copyToChannel(data, 0);
      this.voices.set(key, buf);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(master);
    src.start(t);
  }

  private click(t: number, freq: number, lvl: number, toneKey: TVoiceTone, interval: number) {
    const tone = VOICE_TONES[toneKey];
    const hold = voiceHold(tone, interval);
    this.voice(`click ${toneKey} ${freq} ${lvl} ${hold}`, t, (rate) => clickWave(rate, freq, lvl, tone, hold));
  }

  private tone(t: number, freq: number, lvl: number, decay: number, type: OscillatorType) {
    const o = this.graph.ctx.createOscillator();
    o.type = type; o.frequency.value = freq;
    o.connect(this.env(t, lvl, decay));
    o.start(t); o.stop(t + decay + 0.02);
  }

  private wood(t: number, freq: number, lvl: number, toneKey: TVoiceTone, interval: number) {
    const tone = VOICE_TONES[toneKey];
    const hold = voiceHold(tone, interval);
    this.voice(`wood ${toneKey} ${freq} ${lvl} ${hold}`, t, (rate) => woodWave(rate, freq, lvl, tone, hold));
  }

  private noise(t: number, lvl: number, decay: number, filterType: BiquadFilterType, freq: number) {
    const { ctx, noise } = this.graph;
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = filterType; f.frequency.value = freq;
    s.connect(f); f.connect(this.env(t, lvl, decay));
    s.start(t); s.stop(t + decay + 0.02);
  }

  private kick(t: number, lvl: number) {
    const o = this.graph.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.1);
    o.connect(this.hitEnv(t, lvl, 0.15));
    o.start(t); o.stop(t + 0.15);
  }

  private snare(t: number, lvl: number) {
    this.noise(t, lvl * 0.7, 0.15, 'highpass', 1500);
    this.tone(t, 190, lvl * 0.5, 0.08, 'triangle');
  }

  private hat(t: number, lvl: number) {
    const { ctx, noise } = this.graph;
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 10000; bp.Q.value = 1.5;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 7000; hp.Q.value = 1;
    s.connect(bp); bp.connect(hp); hp.connect(this.hitEnv(t, lvl, 0.05));
    s.start(t); s.stop(t + 0.05);
  }

  private grooveHit(t: number, g: IGroove, i: number) {
    for (const key of INSTRUMENT_KEYS) {
      const track = g.tracks[key];
      const level = track ? LEVELS[track[i]] : undefined;
      if (level) this.hit(key, t, level);
    }
    const at = i + g.offset;
    if (g.click && at % g.spb === 0) this.click(t, (at / g.spb) % g.beats === 0 ? 1500 : 1000, 0.55, 'normal', 60 / this.bpm);
  }

  private hit(key: TInstrumentKey, t: number, level: number) {
    if (this.playSample(key, t, level)) return;
    switch (key) {
      case 'kick': return this.kick(t, level);
      case 'snare': return this.snare(t, level * 0.9);
      case 'hihat': return this.hat(t, level * 0.9);
      case 'openhat': return this.openHat(t, level);
      case 'pedal': return this.pedal(t, level);
      case 'crash': return this.crash(t, level);
      case 'ride': return this.ride(t, level);
      case 'tom1': return this.tom(t, level, 260);
      case 'tom2': return this.tom(t, level, 190);
      case 'tom3': return this.tom(t, level, 120);
      case 'cross': return this.cross(t, level);
    }
  }

  preview(key: TInstrumentKey, level: number) {
    const { ctx } = this.ensureCtx();
    if (ctx.state === 'suspended') ctx.resume();
    this.hit(key, ctx.currentTime + 0.005, level);
  }

  private metalNoise(t: number, lvl: number, decay: number, bpFreq: number, hpFreq: number, q = 1.5) {
    const { ctx, noise } = this.graph;
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = bpFreq; bp.Q.value = q;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = hpFreq;
    s.connect(bp); bp.connect(hp); hp.connect(this.hitEnv(t, lvl, decay));
    s.start(t); s.stop(t + decay + 0.02);
  }

  private openHat(t: number, lvl: number) { this.metalNoise(t, lvl * 0.8, 0.38, 9000, 6500); }

  private pedal(t: number, lvl: number) { this.metalNoise(t, lvl * 0.6, 0.035, 7500, 5000, 2); }

  private crash(t: number, lvl: number) {
    const { ctx, master, noise } = this.graph;
    const dur = 2.4;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(lvl * 0.65, t + 0.004);
    out.gain.setTargetAtTime(lvl * 0.26, t + 0.004, 0.05);
    out.gain.setTargetAtTime(0.0001, t + 0.15, 0.45);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 0.4;
    lp.frequency.setValueAtTime(12000, t);
    lp.frequency.exponentialRampToValueAtTime(4000, t + dur);
    lp.connect(out); out.connect(master);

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
    const n = ctx.createBufferSource();
    n.buffer = noise;
    n.playbackRate.value = 0.9 + Math.random() * 0.2;
    const nbp = ctx.createBiquadFilter();
    nbp.type = 'bandpass'; nbp.frequency.value = 6500; nbp.Q.value = 0.5;
    const ng = ctx.createGain(); ng.gain.value = 0.7;
    n.connect(nbp); nbp.connect(ng); ng.connect(lp);
    n.start(t, Math.random() * 0.4); n.stop(t + dur);
  }

  private ride(t: number, lvl: number) {
    const { ctx } = this.graph;
    this.metalNoise(t, lvl * 0.35, 0.6, 7000, 4000, 2);
    [3150, 4730].forEach((f) => {
      const o = ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = f;
      o.connect(this.hitEnv(t, lvl * 0.08, 0.5));
      o.start(t); o.stop(t + 0.52);
    });
  }

  private tom(t: number, lvl: number, freq: number) {
    const o = this.graph.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * 1.5, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
    o.connect(this.hitEnv(t, lvl * 0.95, 0.4));
    o.start(t); o.stop(t + 0.42);
    this.noise(t, lvl * 0.15, 0.04, 'lowpass', 2500);
  }

  private cross(t: number, lvl: number) {
    const { ctx } = this.graph;
    const o = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 5;
    o.type = 'triangle'; o.frequency.value = 1700;
    o.connect(bp); bp.connect(this.hitEnv(t, lvl * 1.4, 0.04));
    o.start(t); o.stop(t + 0.06);
    this.noise(t, lvl * 0.3, 0.02, 'highpass', 3000);
  }

  private drums(t: number, kind: TBeatKind) {
    this.hit('hihat', t, { accent: 1, normal: 0.9, ghost: 0.35, sub: 0.6 }[kind]);
    if (kind === 'accent') this.hit('kick', t, 1);
  }
}

export const engine = new MetronomeEngine();

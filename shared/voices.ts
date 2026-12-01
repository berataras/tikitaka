import type { IVoiceTone, TVoiceTone } from './voices.types';

const FLOOR = 0.001;
const WOOD_TAIL = 0.04;
const WOOD_SWEEP = 0.01;
const WOOD_Q = 8;
const TRIANGLE_FUNDAMENTAL = 8 / (Math.PI * Math.PI);

export const VOICE_TONES: Record<TVoiceTone, IVoiceTone> = {
  normal: { drive: 1, hold: 0.018, clickDecay: 0.03, woodDecay: 0.04 },
  loud: { drive: 2.5, hold: 0.05, clickDecay: 0.05, woodDecay: 0.06 },
};

export const voiceHold = (tone: IVoiceTone, interval: number) => Math.round(Math.min(tone.hold, interval / 2) * 1000) / 1000;

const saturate = (x: number, drive: number) => Math.tanh(drive * x) / Math.tanh(drive);

function envelope(time: number, peak: number, hold: number, decay: number) {
  if (time <= hold) return peak;
  return peak * (FLOOR / peak) ** (Math.min(time - hold, decay) / decay);
}

function triangle(phase: number, partials: number) {
  let sum = 0;
  for (let n = 1; n <= partials; n += 2) sum += (n % 4 === 1 ? 1 : -1) * Math.sin(n * phase) / (n * n);
  return TRIANGLE_FUNDAMENTAL * sum;
}

export function clickWave(sampleRate: number, freq: number, lvl: number, tone: IVoiceTone, hold: number) {
  const data = new Float32Array(Math.round((hold + tone.clickDecay) * sampleRate));
  for (let i = 0; i < data.length; i++) {
    const time = i / sampleRate;
    data[i] = saturate(Math.sin(2 * Math.PI * freq * time), tone.drive) * envelope(time, lvl, hold, tone.clickDecay);
  }
  return data;
}

export function woodWave(sampleRate: number, freq: number, lvl: number, tone: IVoiceTone, hold: number) {
  const data = new Float32Array(Math.round((hold + tone.woodDecay + WOOD_TAIL) * sampleRate));
  const top = freq * 1.5;
  const partials = Math.floor(sampleRate / 2 / top);
  const w0 = (2 * Math.PI * freq) / sampleRate;
  const alpha = Math.sin(w0) / (2 * WOOD_Q);
  const b0 = alpha / (1 + alpha);
  const a1 = (-2 * Math.cos(w0)) / (1 + alpha);
  const a2 = (1 - alpha) / (1 + alpha);
  let phase = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < data.length; i++) {
    const time = i / sampleRate;
    const x = triangle(phase, partials);
    const y = b0 * (x - x2) - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    data[i] = saturate(y / TRIANGLE_FUNDAMENTAL, tone.drive) * envelope(time, lvl, hold, tone.woodDecay);
    const f = time < WOOD_SWEEP ? top * (freq / top) ** (time / WOOD_SWEEP) : freq;
    phase += (2 * Math.PI * f) / sampleRate;
  }
  let peak = 0;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  return peak ? data.map((v) => (v * lvl) / peak) : data;
}

import type { IBar, IDivision, IInstrument, IPattern, IPatternDraft, TInstrumentKey, TRange, TTracks } from './pattern.types';

export const INSTRUMENTS = [
  { key: 'crash', name: 'Crash' },
  { key: 'ride', name: 'Ride' },
  { key: 'hihat', name: 'Hi-Hat' },
  { key: 'openhat', name: 'Open Hi-Hat' },
  { key: 'tom1', name: 'High Tom' },
  { key: 'tom2', name: 'Mid Tom' },
  { key: 'tom3', name: 'Floor Tom' },
  { key: 'snare', name: 'Snare' },
  { key: 'cross', name: 'Cross Stick' },
  { key: 'kick', name: 'Kick' },
  { key: 'pedal', name: 'Hi-Hat Pedal' },
] as const satisfies readonly IInstrument[];

export const DIVISIONS = [
  { spb: 2, name: '8th' },
  { spb: 3, name: 'Triplet' },
  { spb: 4, name: '16th' },
  { spb: 6, name: 'Sextuplet' },
] as const satisfies readonly IDivision[];

export const LIMITS = { beats: [1, 16], bpm: [30, 300] } as const satisfies Record<string, TRange>;
export const MAX_BARS = 64;
export const DEFAULT_NAME = 'Untitled pattern';

export const INSTRUMENT_KEYS: readonly TInstrumentKey[] = INSTRUMENTS.map((i) => i.key);

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export const isArray = (v: unknown): v is unknown[] => Array.isArray(v);
export const isInstrumentKey = (key: string): key is TInstrumentKey => INSTRUMENT_KEYS.some((k) => k === key);
export const isDivision = (spb: unknown): spb is number => DIVISIONS.some((d) => d.spb === spb);

export const clamp = (v: number, [min, max]: TRange) => Math.max(min, Math.min(max, v));
const num = (v: unknown) => (typeof v === 'number' && !Number.isNaN(v) ? v : 0);

export const dots = (n: number) => '.'.repeat(n);
export const fit = (str: unknown, n: number) => (typeof str === 'string' ? str : '').slice(0, n).padEnd(n, '.');
export const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function mapTracks(fn: (key: TInstrumentKey) => string): TTracks {
  return {
    crash: fn('crash'), ride: fn('ride'), hihat: fn('hihat'), openhat: fn('openhat'),
    tom1: fn('tom1'), tom2: fn('tom2'), tom3: fn('tom3'), snare: fn('snare'),
    cross: fn('cross'), kick: fn('kick'), pedal: fn('pedal'),
  };
}

export function fixBar(bar: unknown, n: number): IBar {
  const src = isRecord(bar) ? bar : {};
  const tracks = isRecord(src.tracks) ? src.tracks : {};
  return { tracks: mapTracks((key) => fit(tracks[key], n)), sticking: fit(src.sticking, n) };
}

export function fixPattern(raw: unknown): IPattern {
  const src = isRecord(raw) ? raw : {};
  const beats = clamp(num(src.beats) || 4, LIMITS.beats);
  const spb = isDivision(src.spb) ? src.spb : 4;
  const revision = num(src.revision);
  const bars = isArray(src.bars) && src.bars.length ? src.bars : [{}];
  return {
    id: typeof src.id === 'string' && src.id ? src.id : newId(),
    name: typeof src.name === 'string' && src.name ? src.name : DEFAULT_NAME,
    bpm: clamp(num(src.bpm) || 100, LIMITS.bpm),
    beats,
    spb,
    revision: Number.isInteger(revision) && revision > 0 ? revision : 1,
    bars: bars.map((b) => fixBar(b, beats * spb)),
  };
}

export const emptyBar = (p: Pick<IPattern, 'beats' | 'spb'>) => fixBar(null, p.beats * p.spb);

export function starterPattern(bpm: number): IPattern {
  return fixPattern({
    id: newId(), name: DEFAULT_NAME, bpm, beats: 4, spb: 4,
    bars: [{ tracks: { hihat: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', kick: 'x.......x.......' } }],
  });
}

const HIT_CHARS = /^[.xXg]*$/;
const STICK_CHARS = /^[.RL]*$/;

export function validatePattern(p: IPatternDraft): string[] {
  const errors: string[] = [];
  const inRange = (v: unknown, [min, max]: TRange) => Number.isInteger(v) && typeof v === 'number' && v >= min && v <= max;
  if (typeof p.name !== 'string' || !p.name.trim()) errors.push('name: must be a non-empty string');
  if (!inRange(p.bpm, LIMITS.bpm)) errors.push(`bpm: must be an integer from ${LIMITS.bpm[0]} to ${LIMITS.bpm[1]}`);
  if (!inRange(p.beats, LIMITS.beats)) errors.push(`beats: must be an integer from ${LIMITS.beats[0]} to ${LIMITS.beats[1]}`);
  if (!isDivision(p.spb)) errors.push(`spb: must be one of ${DIVISIONS.map((d) => d.spb).join(', ')}`);
  if (!isArray(p.bars) || !p.bars.length || p.bars.length > MAX_BARS) {
    errors.push(`bars: must be an array of 1 to ${MAX_BARS} bars`);
    return errors;
  }
  if (errors.length) return errors;
  const n = p.beats * p.spb;
  p.bars.forEach((bar, i) => {
    const at = `bar ${i + 1}`;
    const tracks = (bar && bar.tracks) || {};
    Object.entries(tracks).forEach(([key, str]) => {
      if (!isInstrumentKey(key)) errors.push(`${at}: unknown instrument "${key}" (use ${INSTRUMENT_KEYS.join(', ')})`);
      else if (typeof str !== 'string' || !HIT_CHARS.test(str)) errors.push(`${at}, ${key}: only . x X g are allowed`);
      else if (str.length !== n) errors.push(`${at}, ${key}: expected ${n} steps, got ${str.length}`);
    });
    if (bar && bar.sticking !== undefined && bar.sticking !== '') {
      if (typeof bar.sticking !== 'string' || !STICK_CHARS.test(bar.sticking)) errors.push(`${at}, sticking: only . R L are allowed`);
      else if (bar.sticking.length !== n) errors.push(`${at}, sticking: expected ${n} steps, got ${bar.sticking.length}`);
    }
  });
  return errors;
}

import { emptyBar, fit, mapTracks } from '../../../shared/pattern-core';
import type { IBar, IPattern, TInstrumentKey } from '../../../shared/pattern.types';
import type { TBarAction } from './editor.types';

const setChar = (str: string, i: number, c: string) => str.slice(0, i) + c + str.slice(i + 1);

const mapBarStrings = (bar: IBar, fn: (str: string) => string): IBar => ({
  tracks: mapTracks((key) => fn(bar.tracks[key])),
  sticking: fn(bar.sticking),
});

export function withBeats(p: IPattern, beats: number): IPattern {
  const len = beats * p.spb;
  return { ...p, beats, bars: p.bars.map((bar) => mapBarStrings(bar, (str) => fit(str, len))) };
}

export function withDivision(p: IPattern, spb: number): IPattern {
  const old = p.spb, len = p.beats * spb;
  const remap = (str: string) => {
    const out = Array<string>(len).fill('.');
    [...str].forEach((c, i) => {
      const pos = (i * spb) / old;
      if (c !== '.' && Number.isInteger(pos) && pos < len) out[pos] = c;
    });
    return out.join('');
  };
  return { ...p, spb, bars: p.bars.map((bar) => mapBarStrings(bar, remap)) };
}

export function withTrackStep(p: IPattern, b: number, key: TInstrumentKey, s: number, value: string): IPattern {
  const bars = p.bars.map((bar, i) => (i === b ? { ...bar, tracks: { ...bar.tracks, [key]: setChar(bar.tracks[key], s, value) } } : bar));
  return { ...p, bars };
}

export function withSticking(p: IPattern, b: number, s: number, value: string): IPattern {
  const bars = p.bars.map((bar, i) => (i === b ? { ...bar, sticking: setChar(bar.sticking, s, value) } : bar));
  return { ...p, bars };
}

export function withBarAction(p: IPattern, b: number, act: TBarAction): IPattern {
  const bars = [...p.bars];
  if (act === 'dup') bars.splice(b + 1, 0, structuredClone(bars[b]));
  else if (act === 'del') bars.splice(b, 1);
  else bars[b] = emptyBar(p);
  return { ...p, bars };
}

export function withMovedBar(p: IPattern, from: number, to: number): IPattern {
  const bars = [...p.bars];
  const [bar] = bars.splice(from, 1);
  bars.splice(to, 0, bar);
  return { ...p, bars };
}

export const withAddedBar = (p: IPattern): IPattern => ({ ...p, bars: [...p.bars, emptyBar(p)] });

export const withClearedBars = (p: IPattern): IPattern => ({ ...p, bars: p.bars.map(() => emptyBar(p)) });

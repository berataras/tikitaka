export type TInstrumentKey = 'crash' | 'ride' | 'hihat' | 'openhat' | 'tom1' | 'tom2' | 'tom3' | 'snare' | 'cross' | 'kick' | 'pedal';

export type TTracks = Record<TInstrumentKey, string>;

export type TRange = readonly [number, number];

export interface IInstrument {
  key: TInstrumentKey;
  name: string;
}

export interface IDivision {
  spb: number;
  name: string;
}

export interface IBar {
  tracks: TTracks;
  sticking: string;
}

export interface IPattern {
  id: string;
  name: string;
  bpm: number;
  beats: number;
  spb: number;
  revision: number;
  bars: IBar[];
}

export interface IBarDraft {
  tracks?: Record<string, string>;
  sticking?: string;
}

export interface IPatternDraft {
  name: string;
  bpm: number;
  beats: number;
  spb: number;
  bars: IBarDraft[];
}

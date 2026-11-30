import type { Beam, StaveNote, Tuplet, Voice } from 'vexflow/bravura';
import type { IBar, TInstrumentKey } from '../../shared/pattern.types';

export interface INotationInput {
  beats: number;
  spb: number;
  bars: IBar[];
}

export interface INotationOptions {
  firstMeasure?: number;
  noEnd?: boolean;
  fit?: boolean;
}

export interface INotationStep {
  x: number;
  top: number;
  bottom: number;
  line: number;
}

export interface INotationBox {
  x: number;
  w: number;
  top: number;
  bottom: number;
  line: number;
}

export interface INotationLayout {
  steps: INotationStep[];
  bars: INotationBox[];
}

export interface ISegment {
  start: number;
  len: number;
  rest: boolean;
  whole?: boolean;
}

export interface INoteAt {
  note: StaveNote;
  step: number;
}

export interface IVoiceParts {
  voice: Voice;
  beams: Beam[];
  tuplets: Tuplet[];
  stick: { note: StaveNote; text: string }[];
  marks: INoteAt[];
  anchors: INoteAt[];
}

export interface ILayoutBar {
  i: number;
  x: number;
  w: number;
  first: boolean;
}

export interface IVoiceInput {
  bar: IBar;
  keys: TInstrumentKey[];
  spb: number;
  beats: number;
  barIdx: number;
  up: boolean;
  sticking: string | null;
  emptyBar: boolean;
}

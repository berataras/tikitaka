import type { TTracks } from '../../shared/pattern.types';
import type { TVoiceTone } from '../../shared/voices.types';

export type TSound = 'click' | 'click-loud' | 'wood' | 'wood-loud' | 'drums';

export type TVoiceKind = 'click' | 'wood';

export interface ISoundVoice {
  kind: TVoiceKind;
  tone: TVoiceTone;
}

export type TBeatKind = 'accent' | 'normal' | 'ghost' | 'sub';

export type TBeatState = 0 | 1 | 2 | 3;

export type TLayer = 'accent' | 'normal' | 'ghost';

export interface ITick {
  time: number;
  beat: number;
  sub: number;
  bar: number;
  muted: boolean;
}

export interface IGrooveStep {
  time: number;
  step: number;
}

export interface IStartOptions {
  grooveStep?: number;
}

export interface IAudioGraph {
  ctx: AudioContext;
  master: GainNode;
  noise: AudioBuffer;
}

export interface IGroove {
  genre: string;
  name: string;
  id?: string;
  spb: number;
  beats: number;
  len: number;
  tracks: Partial<TTracks>;
  click: boolean;
  loop: boolean;
  offset: number;
}

export interface IStepRange {
  from: number;
  to: number;
}

export interface IGrooveOptions {
  click?: boolean;
  loop?: boolean;
  steps?: IStepRange | null;
}

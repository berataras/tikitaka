export type TVoiceTone = 'normal' | 'loud';

export interface IVoiceTone {
  drive: number;
  hold: number;
  clickDecay: number;
  woodDecay: number;
}

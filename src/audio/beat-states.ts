import type { TBeatKind, TBeatState } from './audio.types';

export const ACCENT_BEAT: TBeatState = 0;
export const NORMAL_BEAT: TBeatState = 1;

const KINDS: Record<TBeatState, Exclude<TBeatKind, 'sub'> | null> = { 0: 'accent', 1: 'normal', 2: 'ghost', 3: null };
const NEXT: Record<TBeatState, TBeatState> = { 0: 1, 1: 2, 2: 3, 3: 0 };

export const isBeatState = (v: unknown): v is TBeatState => v === 0 || v === 1 || v === 2 || v === 3;
export const beatKind = (state: TBeatState) => KINDS[state];
export const nextBeatState = (state: TBeatState) => NEXT[state];

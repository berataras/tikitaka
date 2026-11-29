import type { IPattern } from '../../shared/pattern.types';

export type TPatternContent = Pick<IPattern, 'beats' | 'spb' | 'bars'>;

export interface IPatternState {
  items: IPattern[];
  activeId: string | null;
}

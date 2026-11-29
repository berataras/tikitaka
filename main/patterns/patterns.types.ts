import type { IPattern, IPatternDraft } from '../../shared/pattern.types';

export type TPatternSource = 'ui' | 'mcp' | 'migration';

export interface IStoredPatterns {
  exists: boolean;
  items: unknown[];
}

export interface IPatternRepository {
  load: () => Promise<IStoredPatterns>;
  saveAll: (items: IPattern[]) => Promise<void>;
}

export interface IPatternChange {
  source: TPatternSource;
  items: IPattern[];
}

export interface ISaveOptions {
  source: TPatternSource;
  expectedRevision?: number;
}

export interface IPatternService {
  readonly hasStoredData: boolean;
  init: () => Promise<void>;
  list: () => IPattern[];
  get: (id: string) => IPattern | null;
  importLegacy: (legacyItems: unknown) => Promise<IPattern[]>;
  save: (input: unknown, opts: ISaveOptions) => Promise<IPattern>;
  createPattern: (input: IPatternDraft, opts: ISaveOptions) => Promise<IPattern>;
  updatePattern: (id: string, changes: Partial<IPatternDraft>, opts: ISaveOptions) => Promise<IPattern>;
  remove: (id: string, opts: ISaveOptions) => Promise<void>;
  onChange: (fn: (change: IPatternChange) => void) => () => void;
}

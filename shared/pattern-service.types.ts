import type { IPattern, IPatternDraft } from './pattern.types';

export type TPatternSource = 'ui' | 'mcp' | 'migration' | 'sync';

export interface IStoredPatterns {
  exists: boolean;
  items: unknown[];
}

export type TPatternWrite =
  | { kind: 'upsert'; pattern: IPattern }
  | { kind: 'remove'; id: string }
  | { kind: 'all' };

export interface IPatternRepository {
  load: () => Promise<IStoredPatterns>;
  write: (items: IPattern[], change: TPatternWrite) => Promise<void>;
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
  replaceAll: (items: unknown[]) => void;
  onChange: (fn: (change: IPatternChange) => void) => () => void;
}

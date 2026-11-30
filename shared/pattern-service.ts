import { fixPattern, isArray, isRecord, newId, validatePattern } from './pattern-core';
import { CodedError } from './errors';
import type { IPattern, IPatternDraft } from './pattern.types';
import type { IPatternChange, IPatternRepository, IPatternService, ISaveOptions, TPatternSource, TPatternWrite } from './pattern-service.types';

const clone = <T>(v: T): T => structuredClone(v);

export function createPatternService(repository: IPatternRepository): IPatternService {
  let items: IPattern[] = [];
  let hasStoredData = false;
  const listeners = new Set<(change: IPatternChange) => void>();

  const indexOf = (id: string) => items.findIndex((p) => p.id === id);

  const notify = (source: TPatternSource) => {
    const snapshot = clone(items);
    listeners.forEach((fn) => fn({ source, items: snapshot }));
  };

  function commit(source: TPatternSource, change: TPatternWrite) {
    const done = repository.write(clone(items), change);
    hasStoredData = true;
    notify(source);
    return done;
  }

  function replaceAll(next: unknown[]) {
    items = next.map(fixPattern);
    hasStoredData = true;
    notify('sync');
  }

  async function init() {
    const data = await repository.load();
    hasStoredData = data.exists;
    items = data.items.map(fixPattern);
  }

  const list = () => clone(items);

  function get(id: string) {
    const i = indexOf(id);
    return i < 0 ? null : clone(items[i]);
  }

  async function importLegacy(legacyItems: unknown) {
    if (hasStoredData) return list();
    items = (isArray(legacyItems) ? legacyItems : []).map((p) => fixPattern(clone(p)));
    await commit('migration', { kind: 'all' });
    return list();
  }

  async function save(input: unknown, { source, expectedRevision }: ISaveOptions) {
    if (!isRecord(input) || typeof input.id !== 'string' || !input.id) throw new CodedError('invalid_pattern', 'Pattern id is required.');
    const id = input.id;
    const i = indexOf(id);
    const prev = i < 0 ? null : items[i];
    if (expectedRevision !== undefined && (prev ? prev.revision : 0) !== expectedRevision) {
      throw new CodedError('revision_conflict', `Pattern ${id} changed (revision ${prev ? prev.revision : 0}, expected ${expectedRevision}).`);
    }
    const next = fixPattern(clone(input));
    next.revision = prev ? prev.revision + 1 : 1;
    if (i < 0) items.push(next); else items[i] = next;
    await commit(source, { kind: 'upsert', pattern: clone(next) });
    return clone(next);
  }

  function assertValid(p: IPatternDraft) {
    const errors = validatePattern(p);
    if (errors.length) throw new CodedError('invalid_pattern', `Invalid pattern:\n- ${errors.join('\n- ')}`);
  }

  async function createPattern(input: IPatternDraft, { source }: ISaveOptions) {
    const p = { id: newId(), name: input.name, bpm: input.bpm, beats: input.beats, spb: input.spb, bars: input.bars };
    assertValid(p);
    return save(p, { source, expectedRevision: 0 });
  }

  async function updatePattern(id: string, changes: Partial<IPatternDraft>, { source, expectedRevision }: ISaveOptions) {
    const i = indexOf(id);
    if (i < 0) throw new CodedError('not_found', `Pattern ${id} not found.`);
    const prev = items[i];
    const gridChanged = (changes.beats !== undefined && changes.beats !== prev.beats) || (changes.spb !== undefined && changes.spb !== prev.spb);
    if (gridChanged && changes.bars === undefined) throw new CodedError('invalid_pattern', 'bars are required when beats or spb change.');
    const next = {
      id: prev.id,
      name: changes.name ?? prev.name,
      bpm: changes.bpm ?? prev.bpm,
      beats: changes.beats ?? prev.beats,
      spb: changes.spb ?? prev.spb,
      bars: clone(changes.bars ?? prev.bars),
    };
    assertValid(next);
    return save(next, { source, expectedRevision });
  }

  async function remove(id: string, { source }: ISaveOptions) {
    const i = indexOf(id);
    if (i < 0) throw new CodedError('not_found', `Pattern ${id} not found.`);
    items.splice(i, 1);
    await commit(source, { kind: 'remove', id });
  }

  function onChange(fn: (change: IPatternChange) => void) {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }

  return {
    init,
    list,
    get,
    importLegacy,
    save,
    createPattern,
    updatePattern,
    remove,
    replaceAll,
    onChange,
    get hasStoredData() { return hasStoredData; },
  };
}

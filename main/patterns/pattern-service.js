const PatternCore = require('../../src/pattern-core');

function patternError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function createPatternService(repository) {
  let items = [];
  let hasStoredData = false;
  const listeners = new Set();

  const clone = (v) => JSON.parse(JSON.stringify(v));
  const indexOf = (id) => items.findIndex((p) => p.id === id);

  function commit(source) {
    const done = repository.saveAll(items);
    hasStoredData = true;
    const snapshot = clone(items);
    listeners.forEach((fn) => fn({ source, items: snapshot }));
    return done;
  }

  async function init() {
    const data = await repository.load();
    hasStoredData = data.exists;
    items = data.items.map((p) => PatternCore.fixPattern(p));
  }

  function list() { return clone(items); }

  function get(id) {
    const i = indexOf(id);
    return i < 0 ? null : clone(items[i]);
  }

  async function importLegacy(legacyItems) {
    if (hasStoredData) return list();
    items = (Array.isArray(legacyItems) ? legacyItems : []).map((p) => PatternCore.fixPattern(clone(p)));
    await commit('migration');
    return list();
  }

  async function save(input, { source, expectedRevision } = {}) {
    if (!input || typeof input.id !== 'string' || !input.id) throw patternError('invalid_pattern', 'Pattern id is required.');
    const i = indexOf(input.id);
    const prev = i < 0 ? null : items[i];
    if (expectedRevision !== undefined && (prev ? prev.revision : 0) !== expectedRevision) {
      throw patternError('revision_conflict', `Pattern ${input.id} changed (revision ${prev ? prev.revision : 0}, expected ${expectedRevision}).`);
    }
    const next = PatternCore.fixPattern(clone(input));
    next.revision = prev ? prev.revision + 1 : 1;
    if (i < 0) items.push(next); else items[i] = next;
    await commit(source);
    return clone(next);
  }

  function assertValid(p) {
    const errors = PatternCore.validatePattern(p);
    if (errors.length) throw patternError('invalid_pattern', `Invalid pattern:\n- ${errors.join('\n- ')}`);
  }

  async function createPattern(input, { source } = {}) {
    const p = { id: PatternCore.newId(), name: input.name, bpm: input.bpm, beats: input.beats, spb: input.spb, bars: input.bars };
    assertValid(p);
    return save(p, { source, expectedRevision: 0 });
  }

  async function updatePattern(id, changes, { source, expectedRevision } = {}) {
    const i = indexOf(id);
    if (i < 0) throw patternError('not_found', `Pattern ${id} not found.`);
    const prev = items[i];
    const gridChanged = (changes.beats !== undefined && changes.beats !== prev.beats) || (changes.spb !== undefined && changes.spb !== prev.spb);
    if (gridChanged && changes.bars === undefined) throw patternError('invalid_pattern', 'bars are required when beats or spb change.');
    const next = clone(prev);
    ['name', 'bpm', 'beats', 'spb', 'bars'].forEach((k) => { if (changes[k] !== undefined) next[k] = clone(changes[k]); });
    assertValid(next);
    return save(next, { source, expectedRevision });
  }

  async function remove(id, { source } = {}) {
    const i = indexOf(id);
    if (i < 0) throw patternError('not_found', `Pattern ${id} not found.`);
    items.splice(i, 1);
    await commit(source);
  }

  function onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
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
    onChange,
    get hasStoredData() { return hasStoredData; },
  };
}

module.exports = { createPatternService };

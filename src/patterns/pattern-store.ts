import { useSyncExternalStore } from 'react';
import { fixPattern, isArray, isRecord, starterPattern } from '../../shared/pattern-core';
import type { IPattern } from '../../shared/pattern.types';
import type { IPatternState, TPatternContent } from './patterns.types';

const LEGACY_KEY = 'tikitaka-patterns';
const ACTIVE_KEY = 'tikitaka-active-pattern';
const api = window.tikitaka.patterns;

const listeners = new Set<() => void>();
const externalListeners = new Set<() => void>();

function readJson(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
}
const writeActive = (id: string | null) => { try { localStorage.setItem(ACTIVE_KEY, JSON.stringify(id)); } catch {} };
const toPatterns = (v: unknown) => (isArray(v) ? v.map(fixPattern) : []);

function loadInitial(): IPatternState {
  const saved = readJson(ACTIVE_KEY);
  let activeId = typeof saved === 'string' ? saved : null;
  const loaded = api.load();
  if (isRecord(loaded) && loaded.exists) return { items: toPatterns(loaded.items), activeId };
  const legacy = readJson(LEGACY_KEY);
  const old = isRecord(legacy) ? legacy : {};
  const result = api.importLegacy(isArray(old.items) ? old.items : []);
  const res = isRecord(result) ? result : {};
  if (res.error) console.error('pattern migration', res.error);
  if (!activeId && typeof old.active === 'string') { activeId = old.active; writeActive(activeId); }
  return { items: toPatterns(res.items), activeId };
}

let state = loadInitial();

function set(next: Partial<IPatternState>) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}

const replace = (p: IPattern) => state.items.map((x) => (x.id === p.id ? p : x));

function update(p: IPattern) {
  set({ items: replace(p) });
}

function save(p: IPattern) {
  api.save(p)
    .then((saved) => {
      if (!isRecord(saved) || typeof saved.revision !== 'number') return;
      const revision = saved.revision;
      set({ items: state.items.map((x) => (x.id === saved.id ? { ...x, revision } : x)) });
    })
    .catch((err: unknown) => console.error('pattern save', err));
}

function persist(p: IPattern) {
  update(p);
  save(p);
}

function create(bpm: number, name: string, content?: TPatternContent) {
  const p = { ...starterPattern(bpm), ...content, name };
  set({ items: [...state.items, p], activeId: p.id });
  writeActive(p.id);
  save(p);
  return p;
}

function remove(id: string) {
  const items = state.items.filter((p) => p.id !== id);
  const activeId = state.activeId === id ? (items[0] ? items[0].id : null) : state.activeId;
  set({ items, activeId });
  writeActive(activeId);
  api.remove(id).catch((err: unknown) => console.error('pattern remove', err));
}

function setActive(id: string) {
  writeActive(id);
  set({ activeId: id });
}

api.onChange((next) => {
  set({ items: toPatterns(next) });
  externalListeners.forEach((fn) => fn());
});

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

export const patternStore = {
  get: () => state,
  find: (id: string | null) => state.items.find((p) => p.id === id),
  update,
  persist,
  create,
  remove,
  setActive,
  onExternalChange: (fn: () => void) => {
    externalListeners.add(fn);
    return () => { externalListeners.delete(fn); };
  },
};

export const usePatterns = () => useSyncExternalStore(subscribe, patternStore.get);

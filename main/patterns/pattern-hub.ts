import type { IPatternChange, IPatternService } from '../../shared/pattern-service.types';

export function createPatternHub(initial: IPatternService) {
  let current = initial;
  const listeners = new Set<(change: IPatternChange) => void>();
  const relay = (change: IPatternChange) => listeners.forEach((fn) => fn(change));
  let detach = current.onChange(relay);

  function swap(next: IPatternService) {
    detach();
    current = next;
    detach = current.onChange(relay);
    relay({ source: 'sync', items: current.list() });
  }

  const service: IPatternService = {
    get hasStoredData() { return current.hasStoredData; },
    init: () => current.init(),
    list: () => current.list(),
    get: (id) => current.get(id),
    importLegacy: (items) => current.importLegacy(items),
    save: (input, opts) => current.save(input, opts),
    createPattern: (input, opts) => current.createPattern(input, opts),
    updatePattern: (id, changes, opts) => current.updatePattern(id, changes, opts),
    remove: (id, opts) => current.remove(id, opts),
    replaceAll: (items) => current.replaceAll(items),
    onChange: (fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
  };

  return { service, swap };
}

window.INSTRUMENTS = PatternCore.INSTRUMENTS;
window.DIVISIONS = PatternCore.DIVISIONS;

window.PatternStore = (() => {
  const LEGACY_KEY = 'tikitaka-patterns';
  const ACTIVE_KEY = 'tikitaka-active-pattern';
  const api = window.tikitaka.patterns;
  const listeners = new Set();

  const readJson = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const writeActive = (id) => { try { localStorage.setItem(ACTIVE_KEY, JSON.stringify(id || null)); } catch {} };

  let items;
  let active = readJson(ACTIVE_KEY);
  const loaded = api.load();
  if (loaded.exists) {
    items = loaded.items;
  } else {
    const legacy = readJson(LEGACY_KEY) || {};
    const result = api.importLegacy(legacy.items || []);
    if (result.error) console.error('pattern migration', result.error);
    items = result.items;
    if (!active && legacy.active) { active = legacy.active; writeActive(active); }
  }

  function persist(p) {
    api.save(p)
      .then((saved) => {
        const local = items.find((x) => x.id === saved.id);
        if (local) local.revision = saved.revision;
      })
      .catch((err) => console.error('pattern save', err));
  }

  function create(bpm) {
    const p = PatternCore.starterPattern(bpm);
    p.name = I18n.t('editor.untitled');
    items.push(p);
    active = p.id; writeActive(active);
    persist(p);
    return p;
  }

  function remove(id) {
    items = items.filter((p) => p.id !== id);
    if (active === id) { active = items[0] && items[0].id; writeActive(active); }
    api.remove(id).catch((err) => console.error('pattern remove', err));
  }

  api.onChange((next) => {
    items = next;
    listeners.forEach((fn) => fn());
  });

  return {
    list: () => items,
    get: (id) => items.find((p) => p.id === id),
    get activeId() { return active; },
    set activeId(id) { active = id; writeActive(id); },
    onChange: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    create,
    persist,
    remove,
    fixPattern: PatternCore.fixPattern,
    emptyBar: PatternCore.emptyBar,
    toGroove: PatternCore.toGroove,
    dots: PatternCore.dots,
    fit: PatternCore.fit,
  };
})();

// Kullanıcının yazdığı davul desenleri: tanımlar, saklama ve motor biçimine çevirme.
// Bir desen: { id, name, bpm, beats, spb, bars: [{ tracks: { key: '.x.X.g..' }, sticking: '.R.L' }] }
// Karakterler: . boş, x normal, X vurgulu, g hafif (ghost). Sticking: . boş, R sağ, L sol.
window.INSTRUMENTS = [
  { key: 'crash', name: 'Crash' },
  { key: 'ride', name: 'Ride' },
  { key: 'hihat', name: 'Hi-Hat' },
  { key: 'openhat', name: 'Open Hi-Hat' },
  { key: 'tom1', name: 'High Tom' },
  { key: 'tom2', name: 'Mid Tom' },
  { key: 'tom3', name: 'Floor Tom' },
  { key: 'snare', name: 'Snare' },
  { key: 'cross', name: 'Cross Stick' },
  { key: 'kick', name: 'Kick' },
  { key: 'pedal', name: 'Hi-Hat Pedal' },
];
window.DIVISIONS = [
  { spb: 2, name: '8th' },
  { spb: 3, name: 'Triplet' },
  { spb: 4, name: '16th' },
  { spb: 6, name: 'Sextuplet' },
];

window.PatternStore = (() => {
  const KEY = 'tikitaka-patterns';
  const dots = (n) => '.'.repeat(n);
  const fit = (str, n) => (str || '').slice(0, n).padEnd(n, '.');

  function fixBar(bar, n) {
    const tracks = {};
    INSTRUMENTS.forEach(({ key }) => { tracks[key] = fit(bar && bar.tracks && bar.tracks[key], n); });
    return { tracks, sticking: fit(bar && bar.sticking, n) };
  }
  function fixPattern(p) {
    p.beats = Math.max(1, Math.min(16, p.beats || 4));
    p.spb = DIVISIONS.some((d) => d.spb === p.spb) ? p.spb : 4;
    p.bpm = Math.max(30, Math.min(300, p.bpm || 100));
    p.name = p.name || 'Untitled pattern';
    const n = p.beats * p.spb;
    p.bars = (p.bars && p.bars.length ? p.bars : [{}]).map((b) => fixBar(b, n));
    return p;
  }

  let data = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  data.items = (data.items || []).map(fixPattern);

  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} };

  function emptyBar(p) { return fixBar(null, p.beats * p.spb); }

  function create(bpm) {
    const p = fixPattern({ id: 'p' + Date.now().toString(36), name: 'Untitled pattern', bpm, beats: 4, spb: 4, bars: [{
      tracks: { hihat: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', kick: 'x.......x.......' },
    }] });
    data.items.push(p); data.active = p.id; persist();
    return p;
  }

  // Motorun çalabileceği tek uzun desen (bütün ölçüler art arda)
  function toGroove(p, opts = {}) {
    const tracks = {};
    INSTRUMENTS.forEach(({ key }) => { tracks[key] = p.bars.map((b) => b.tracks[key]).join(''); });
    return { genre: 'My Patterns', name: p.name, id: p.id, spb: p.spb, beats: p.beats,
      len: p.bars.length * p.beats * p.spb, tracks, click: !!opts.click, loop: opts.loop !== false };
  }

  return {
    list: () => data.items,
    get: (id) => data.items.find((p) => p.id === id),
    get activeId() { return data.active; },
    set activeId(id) { data.active = id; persist(); },
    create, persist, fixPattern, emptyBar, toGroove, dots, fit,
    remove(id) {
      data.items = data.items.filter((p) => p.id !== id);
      if (data.active === id) data.active = data.items[0] && data.items[0].id;
      persist();
    },
  };
})();

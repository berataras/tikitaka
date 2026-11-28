(function (root, factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  else root.PatternCore = core;
})(typeof self !== 'undefined' ? self : this, () => {
  const INSTRUMENTS = [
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
  const DIVISIONS = [
    { spb: 2, name: '8th' },
    { spb: 3, name: 'Triplet' },
    { spb: 4, name: '16th' },
    { spb: 6, name: 'Sextuplet' },
  ];
  const LIMITS = { beats: [1, 16], bpm: [30, 300] };
  const DEFAULT_NAME = 'Untitled pattern';

  const clamp = (v, [min, max]) => Math.max(min, Math.min(max, v));
  const dots = (n) => '.'.repeat(n);
  const fit = (str, n) => (str || '').slice(0, n).padEnd(n, '.');
  const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function fixBar(bar, n) {
    const tracks = {};
    INSTRUMENTS.forEach(({ key }) => { tracks[key] = fit(bar && bar.tracks && bar.tracks[key], n); });
    return { tracks, sticking: fit(bar && bar.sticking, n) };
  }

  function fixPattern(p) {
    p.beats = clamp(p.beats || 4, LIMITS.beats);
    p.spb = DIVISIONS.some((d) => d.spb === p.spb) ? p.spb : 4;
    p.bpm = clamp(p.bpm || 100, LIMITS.bpm);
    p.name = p.name || DEFAULT_NAME;
    p.revision = Number.isInteger(p.revision) && p.revision > 0 ? p.revision : 1;
    const n = p.beats * p.spb;
    p.bars = (p.bars && p.bars.length ? p.bars : [{}]).map((b) => fixBar(b, n));
    return p;
  }

  function emptyBar(p) { return fixBar(null, p.beats * p.spb); }

  function starterPattern(bpm) {
    return fixPattern({ id: newId(), name: DEFAULT_NAME, bpm, beats: 4, spb: 4, bars: [{
      tracks: { hihat: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', kick: 'x.......x.......' },
    }] });
  }

  function toGroove(p, opts = {}) {
    const tracks = {};
    INSTRUMENTS.forEach(({ key }) => { tracks[key] = p.bars.map((b) => b.tracks[key]).join(''); });
    return { genre: 'My Patterns', name: p.name, id: p.id, spb: p.spb, beats: p.beats,
      len: p.bars.length * p.beats * p.spb, tracks, click: !!opts.click, loop: opts.loop !== false };
  }

  const HIT_CHARS = /^[.xXg]*$/;
  const STICK_CHARS = /^[.RL]*$/;
  const MAX_BARS = 64;

  function validatePattern(p) {
    const errors = [];
    const inRange = (v, [min, max]) => Number.isInteger(v) && v >= min && v <= max;
    if (typeof p.name !== 'string' || !p.name.trim()) errors.push('name: must be a non-empty string');
    if (!inRange(p.bpm, LIMITS.bpm)) errors.push(`bpm: must be an integer from ${LIMITS.bpm[0]} to ${LIMITS.bpm[1]}`);
    if (!inRange(p.beats, LIMITS.beats)) errors.push(`beats: must be an integer from ${LIMITS.beats[0]} to ${LIMITS.beats[1]}`);
    if (!DIVISIONS.some((d) => d.spb === p.spb)) errors.push(`spb: must be one of ${DIVISIONS.map((d) => d.spb).join(', ')}`);
    if (!Array.isArray(p.bars) || !p.bars.length || p.bars.length > MAX_BARS) {
      errors.push(`bars: must be an array of 1 to ${MAX_BARS} bars`);
      return errors;
    }
    if (errors.length) return errors;
    const n = p.beats * p.spb;
    const keys = INSTRUMENTS.map((i) => i.key);
    p.bars.forEach((bar, i) => {
      const at = `bar ${i + 1}`;
      const tracks = (bar && bar.tracks) || {};
      Object.keys(tracks).forEach((key) => {
        const str = tracks[key];
        if (!keys.includes(key)) errors.push(`${at}: unknown instrument "${key}" (use ${keys.join(', ')})`);
        else if (typeof str !== 'string' || !HIT_CHARS.test(str)) errors.push(`${at}, ${key}: only . x X g are allowed`);
        else if (str.length !== n) errors.push(`${at}, ${key}: expected ${n} steps, got ${str.length}`);
      });
      if (bar && bar.sticking !== undefined && bar.sticking !== '') {
        if (typeof bar.sticking !== 'string' || !STICK_CHARS.test(bar.sticking)) errors.push(`${at}, sticking: only . R L are allowed`);
        else if (bar.sticking.length !== n) errors.push(`${at}, sticking: expected ${n} steps, got ${bar.sticking.length}`);
      }
    });
    return errors;
  }

  return { INSTRUMENTS, DIVISIONS, LIMITS, MAX_BARS, DEFAULT_NAME, dots, fit, newId, fixBar, fixPattern, emptyBar, starterPattern, toGroove, validatePattern };
});

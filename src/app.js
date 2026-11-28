const $ = (s) => document.querySelector(s);
const engine = new MetronomeEngine();

const saved = (() => { try { return JSON.parse(localStorage.getItem('tikitaka-settings') || localStorage.getItem('tempo-settings')) || {}; } catch { return {}; } })();
const state = {
  bpm: saved.bpm || 120,
  beats: saved.beats || 4,
  sub: saved.sub || 1,
  sound: saved.sound || 'click',
  volume: saved.volume ?? 100,
  beatStates: saved.beatStates || [0, 1, 1, 1],
  view: saved.view || 'bars',
  genre: (saved.genre === 'Hepsi' ? 'All' : saved.genre) || 'All',
  grooveIdx: saved.grooveIdx || 0,
  timerMin: 0,
};
function save() {
  const { bpm, beats, sub, sound, volume, beatStates, view, genre, grooveIdx } = state;
  try { localStorage.setItem('tikitaka-settings', JSON.stringify({ bpm, beats, sub, sound, volume, beatStates, view, genre, grooveIdx })); } catch {}
}

const TEMPO_NAMES = [
  [40, 'Grave'], [60, 'Largo'], [66, 'Larghetto'], [76, 'Adagio'], [108, 'Andante'],
  [120, 'Moderato'], [156, 'Allegro'], [176, 'Vivace'], [200, 'Presto'], [Infinity, 'Prestissimo'],
];
const tempoName = (b) => TEMPO_NAMES.find(([max]) => b < max)[1];

function setBpm(v, fromInput) {
  v = Math.max(30, Math.min(300, Math.round(v)));
  state.bpm = v; engine.bpm = v;
  if (!fromInput) $('#bpmValue').textContent = v;
  $('#bpmSlider').value = v;
  $('#tempoName').textContent = tempoName(v);
  save();
}
$('#bpmSlider').addEventListener('input', (e) => setBpm(+e.target.value));
document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => setBpm(state.bpm + +b.dataset.step)));
const bpmEl = $('#bpmValue');
bpmEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); bpmEl.blur(); }
  e.stopPropagation();
});
bpmEl.addEventListener('blur', () => {
  const n = parseInt(bpmEl.textContent, 10);
  setBpm(isNaN(n) ? state.bpm : n);
});

let taps = [];
function tap() {
  const now = performance.now();
  if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
  taps.push(now);
  if (taps.length > 6) taps.shift();
  if (taps.length >= 2) {
    const diffs = taps.slice(1).map((t, i) => t - taps[i]);
    const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
    setBpm(60000 / avg);
  }
  const b = $('#tapBtn'); b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 90);
}
$('#tapBtn').addEventListener('click', tap);

function renderBeats() {
  const wrap = $('#beats');
  wrap.innerHTML = '';
  for (let i = 0; i < state.beats; i++) {
    const d = document.createElement('div');
    d.className = 'beat';
    d.dataset.s = state.beatStates[i];
    d.innerHTML = (state.view === 'numbers' ? i + 1 : '') + '<div class="subs">' + (state.sub > 1 ? '<i></i>'.repeat(state.sub) : '') + '</div>';
    d.addEventListener('click', () => {
      state.beatStates[i] = (state.beatStates[i] + 1) % 4;
      d.dataset.s = state.beatStates[i];
      engine.beatStates = state.beatStates; save();
    });
    wrap.appendChild(d);
  }
}
function setBeats(n) {
  state.beats = n;
  const bs = state.beatStates.slice(0, n);
  while (bs.length < n) bs.push(1);
  state.beatStates = bs;
  engine.beatsPerBar = n; engine.beatStates = bs;
  if (engine.beat >= n) engine.beat = n - 1;
  markSeg('#beatsSeg', n); renderBeats(); save();
}

function setView(v) {
  state.view = v;
  $('#beatPanel').classList.toggle('numbers', v === 'numbers');
  document.querySelectorAll('#viewToggle button').forEach((b) => b.classList.toggle('active', b.dataset.v === v));
  renderBeats(); save();
}
document.querySelectorAll('#viewToggle button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.v)));

const allGrooves = () => [...GROOVES, ...PatternStore.list().map((p) => PatternStore.toGroove(p))];
const genreList = () => allGrooves().filter((g) => state.genre === 'All' || g.genre === state.genre);
function updateGroove() {
  const list = genreList();
  if (state.grooveIdx >= list.length) state.grooveIdx = 0;
  const g = list[state.grooveIdx];
  renderGrooveName();
  const on = $('#grooveOn').checked;
  $('#grooveBox').classList.toggle('off', !on);
  engine.setGroove(on ? g : null);
  save();
}
function renderGrooveName() {
  const g = genreList()[state.grooveIdx];
  $('#gName').textContent = g ? `${g.name} · ${genreLabel(g.genre)}` : state.genre === 'My Patterns' ? I18n.t('groove.none') : '–';
}
const chips = $('#genreChips');
const genreLabel = (name) => (name === 'All' ? I18n.t('groove.all') : name === 'My Patterns' ? I18n.t('groove.mine') : name);
[...GENRES, 'My Patterns'].forEach((name) => {
  const b = document.createElement('button'); b.dataset.v = name; b.textContent = genreLabel(name);
  b.addEventListener('click', () => {
    state.genre = name; state.grooveIdx = 0; markSeg('#genreChips', name);
    $('#grooveOn').checked = true; updateGroove();
  });
  chips.appendChild(b);
});
function translateMetronome() {
  document.querySelectorAll('#timerSeg button').forEach((b) => { b.textContent = I18n.t('metro.minutes', { n: b.dataset.v }); });
  document.querySelectorAll('#genreChips button').forEach((b) => { b.textContent = genreLabel(b.dataset.v); });
  renderGrooveName();
}
translateMetronome();
I18n.onChange(translateMetronome);
$('#grooveOn').addEventListener('change', updateGroove);
$('#gPrev').addEventListener('click', () => { const n = genreList().length; if (!n) return; state.grooveIdx = (state.grooveIdx - 1 + n) % n; updateGroove(); });
$('#gNext').addEventListener('click', () => { const n = genreList().length; if (!n) return; state.grooveIdx = (state.grooveIdx + 1) % n; updateGroove(); });

function markSeg(sel, v) {
  document.querySelectorAll(sel + ' button').forEach((b) => b.classList.toggle('active', b.dataset.v == v));
}
const beatsSeg = $('#beatsSeg');
for (let i = 1; i <= 8; i++) {
  const b = document.createElement('button'); b.dataset.v = i; b.textContent = i;
  b.addEventListener('click', () => setBeats(i)); beatsSeg.appendChild(b);
}
document.querySelectorAll('#subSeg button').forEach((b) => b.addEventListener('click', () => {
  state.sub = +b.dataset.v; engine.subdivision = state.sub;
  if (engine.sub >= state.sub) engine.sub = 0;
  markSeg('#subSeg', state.sub); renderBeats(); save();
}));
document.querySelectorAll('#soundSeg button').forEach((b) => b.addEventListener('click', () => {
  state.sound = b.dataset.v; engine.sound = state.sound; markSeg('#soundSeg', state.sound); save();
}));
$('#volume').addEventListener('input', (e) => { state.volume = +e.target.value; engine.setVolume(state.volume / 100); save(); });

let timerEnd = 0, timerInt = null;
let timerPick = 5;
function setTimerMin(min) {
  state.timerMin = min; markSeg('#timerSeg', min);
  if (engine.running) armTimer(); else $('#timerReadout').textContent = min ? fmt(min * 60) : '';
}
document.querySelectorAll('#timerSeg button').forEach((b) => b.addEventListener('click', () => {
  timerPick = +b.dataset.v; setTimerMin(timerPick);
}));
$('#timerOn').addEventListener('change', (e) => setTimerMin(e.target.checked ? timerPick : 0));
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function armTimer() {
  clearInterval(timerInt);
  if (!state.timerMin) { $('#timerReadout').textContent = ''; return; }
  timerEnd = performance.now() + state.timerMin * 60000;
  const tick = () => {
    const left = (timerEnd - performance.now()) / 1000;
    if (left <= 0) { $('#timerReadout').textContent = I18n.t('metro.timerDone'); stop(); return; }
    $('#timerReadout').textContent = fmt(left);
  };
  tick(); timerInt = setInterval(tick, 250);
}

const num = (id) => +$(id).value || 0;
const editorOpen = () => window.PatternEditor && PatternEditor.isOpen();
engine.onBar = (bar) => {
  if ($('#ttOn').checked && !editorOpen()) {
    const start = num('#ttStart'), end = num('#ttEnd'), step = Math.max(1, num('#ttStep')), every = Math.max(1, num('#ttBars'));
    const dir = end >= start ? 1 : -1;
    let v = start + dir * step * Math.floor(bar / every);
    v = dir > 0 ? Math.min(v, end) : Math.max(v, end);
    if (v !== state.bpm) setBpm(v);
  }
};
engine.isBarMuted = (bar) => {
  if (!$('#gapOn').checked || editorOpen()) return false;
  const p = Math.max(1, num('#gapPlay')), m = Math.max(1, num('#gapMute'));
  return bar % (p + m) >= p;
};

const queue = [];
engine.onTick = (info) => queue.push(info);
function draw() {
  if (engine.running && engine.ctx) {
    const now = engine.ctx.currentTime;
    let cur = null;
    while (queue.length && queue[0].time <= now) cur = queue.shift();
    if (cur) {
      const els = $('#beats').children;
      [...els].forEach((el, i) => {
        el.classList.toggle('on', i === cur.beat && !cur.muted);
        el.querySelectorAll('.subs i').forEach((d, j) => d.classList.toggle('on', i === cur.beat && j === cur.sub));
      });
      $('#barNum').textContent = I18n.t('metro.barNum', { n: cur.bar + 1 }) + (cur.muted ? I18n.t('metro.muted') : '');
    }
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

function start() {
  if ($('#ttOn').checked) setBpm(num('#ttStart'));
  queue.length = 0;
  engine.start();
  $('#playIcon').toggleAttribute('hidden', true); $('#stopIcon').toggleAttribute('hidden', false);
  armTimer();
}
function stop() {
  engine.stop(); queue.length = 0; clearInterval(timerInt);
  $('#playIcon').toggleAttribute('hidden', false); $('#stopIcon').toggleAttribute('hidden', true);
  [...$('#beats').children].forEach((el) => { el.classList.remove('on'); el.querySelectorAll('.subs i').forEach((d) => d.classList.remove('on')); });
}
const toggle = () => (engine.running ? stop() : start());
$('#playBtn').addEventListener('click', toggle);

document.addEventListener('keydown', (e) => {
  if (Views.current() !== 'metronome') return;
  if (e.target.tagName === 'INPUT' && e.target.type === 'number') return;
  if (e.code === 'Space') { e.preventDefault(); toggle(); }
  else if (e.key === 'ArrowRight') setBpm(state.bpm + 1);
  else if (e.key === 'ArrowLeft') setBpm(state.bpm - 1);
  else if (e.key === 'ArrowUp') { e.preventDefault(); setBpm(state.bpm + 5); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); setBpm(state.bpm - 5); }
  else if (e.key.toLowerCase() === 't') tap();
  else if (e.key.toLowerCase() === 'e' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); Views.show('editor'); }
});
document.querySelectorAll('button').forEach((b) => b.addEventListener('keydown', (e) => { if (e.code === 'Space') e.preventDefault(); }));

engine.sound = state.sound; engine.subdivision = state.sub; engine.setVolume(state.volume / 100);
$('#volume').value = state.volume;
markSeg('#subSeg', state.sub); markSeg('#soundSeg', state.sound); markSeg('#timerSeg', timerPick);
markSeg('#genreChips', state.genre);
$('#beatPanel').classList.toggle('numbers', state.view === 'numbers');
document.querySelectorAll('#viewToggle button').forEach((b) => b.classList.toggle('active', b.dataset.v === state.view));
setBeats(state.beats); setBpm(state.bpm); updateGroove();

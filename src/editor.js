window.PatternEditor = (() => {
  const q = (s) => document.querySelector(s);
  const root = q('#editor');
  const gridEl = q('#peGrid');
  let isOpen = false, cur = null, playing = false;
  let loop = true, clickOn = false;
  let undoStack = [], redoStack = [];
  let colCells = [];
  let phStep = -1, phBar = -1;
  const phQueue = [];

  const stepsPerBar = () => cur.beats * cur.spb;
  const COUNT = { 2: ['', '&'], 3: ['', '&', 'a'], 4: ['', 'e', '&', 'a'], 6: ['', '·', '·', '&', '·', '·'] };

  const notationEl = q('#peNotation');
  const notationWrap = q('#peNotationWrap');
  const cursorEl = q('#peCursor');
  const mainEl = q('.pe-main');
  let showNotation = true, notationQueued = false;
  let noteSteps = [], cursorLine = -1, startStep = 0;
  function scheduleNotation() {
    if (notationQueued) return;
    notationQueued = true;
    requestAnimationFrame(() => {
      notationQueued = false;
      if (!isOpen || !showNotation || !cur) return;
      const scrollEl = q('#peScroll');
      const top = scrollEl.scrollTop;
      notationEl.style.minHeight = notationEl.offsetHeight + 'px';
      try { noteSteps = DrumNotation.render(notationEl, cur) || []; } catch (err) { noteSteps = []; console.error('notation', err); }
      notationEl.style.minHeight = '';
      scrollEl.scrollTop = top;
      if (phStep >= 0) notationEl.querySelectorAll('.s' + phStep).forEach((e) => e.classList.add('cur'));
      cursorLine = -1;
      moveCursor(phStep);
    });
  }
  function setShowNotation(show) {
    showNotation = show;
    notationWrap.hidden = !show;
    if (!show) setExpanded(false);
    renderControls(); scheduleNotation();
  }
  q('#peNotationBtn').addEventListener('click', () => setShowNotation(!showNotation));
  window.addEventListener('resize', scheduleNotation);

  const UI_KEY = 'tikitaka-editor-ui';
  const ui = (() => {
    const defaults = { sideHidden: false, cursor: true };
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(UI_KEY)) }; } catch { return defaults; }
  })();
  const saveUi = () => { try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch {} };
  function setSideHidden(hidden) {
    ui.sideHidden = hidden; saveUi();
    root.classList.toggle('side-hidden', hidden);
    scheduleNotation();
  }
  q('#peSideHide').addEventListener('click', () => setSideHidden(true));
  q('#peSideShow').addEventListener('click', () => setSideHidden(false));
  root.classList.toggle('side-hidden', ui.sideHidden);

  function moveCursor(step) {
    const pos = ui.cursor && showNotation && step >= 0 ? noteSteps[step] : null;
    const svg = notationEl.querySelector('svg');
    if (!pos || !svg) { cursorEl.hidden = true; return; }
    const sr = svg.getBoundingClientRect(), wr = notationWrap.getBoundingClientRect();
    if (pos.line !== cursorLine) {
      cursorEl.style.transition = 'none';
      requestAnimationFrame(() => { cursorEl.style.transition = ''; });
      cursorLine = pos.line;
    }
    cursorEl.style.left = sr.left - wr.left + pos.x + 'px';
    cursorEl.style.top = sr.top - wr.top + pos.top + 'px';
    cursorEl.style.height = pos.bottom - pos.top + 'px';
    cursorEl.hidden = false;
  }
  q('#peCursorBtn').addEventListener('click', () => {
    ui.cursor = !ui.cursor; saveUi();
    renderControls(); moveCursor(phStep);
  });

  function stepAt(clientX, clientY) {
    const svg = notationEl.querySelector('svg');
    if (!svg || !noteSteps.length) return -1;
    const r = svg.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    const dist = (p) => (y < p.top ? p.top - y : y > p.bottom ? y - p.bottom : 0);
    let best = -1, bestY = Infinity, bestX = Infinity;
    noteSteps.forEach((p, i) => {
      const dy = dist(p), dx = Math.abs(p.x - x);
      if (dy < bestY || (dy === bestY && dx < bestX)) { best = i; bestY = dy; bestX = dx; }
    });
    return best;
  }
  function seek(step) {
    if (step < 0) return;
    startStep = step;
    if (playing) stopPlay();
    setPlayhead(step);
    revealBar(Math.floor(step / stepsPerBar()));
  }
  notationEl.addEventListener('click', (e) => seek(stepAt(e.clientX, e.clientY)));

  let expanded = false;
  function setExpanded(on) {
    expanded = on;
    mainEl.classList.toggle('notation-only', on);
    q('#peExpand').title = I18n.t(on ? 'editor.collapse' : 'editor.expand');
    scheduleNotation();
  }
  q('#peExpand').addEventListener('click', () => setExpanded(!expanded));

  function changed() {
    scheduleNotation();
    PatternStore.persist(cur);
    if (playing) engine.groove = PatternStore.toGroove(cur, { loop, click: clickOn });
  }

  const snap = () => JSON.stringify({ beats: cur.beats, spb: cur.spb, bars: cur.bars });
  function pushUndo() {
    undoStack.push(snap());
    if (undoStack.length > 200) undoStack.shift();
    redoStack = [];
    updateUndoBtns();
  }
  function restore(json) {
    const o = JSON.parse(json);
    cur.beats = o.beats; cur.spb = o.spb; cur.bars = o.bars;
    renderControls(); renderGrid(); changed();
    if (arrOpen) renderArrange();
  }
  function undo() { if (!undoStack.length) return; redoStack.push(snap()); restore(undoStack.pop()); updateUndoBtns(); }
  function redo() { if (!redoStack.length) return; undoStack.push(snap()); restore(redoStack.pop()); updateUndoBtns(); }
  function updateUndoBtns() {
    q('#peUndo').disabled = !undoStack.length;
    q('#peRedo').disabled = !redoStack.length;
  }

  function renderList() {
    const ul = q('#peList');
    ul.innerHTML = '';
    PatternStore.list().forEach((p) => {
      const b = document.createElement('button');
      b.className = 'pe-item' + (p === cur ? ' active' : '');
      b.innerHTML = '<span></span><small></small>';
      b.firstChild.textContent = p.name;
      const bars = p.bars.length > 1 ? I18n.t('editor.barsMany', { n: p.bars.length }) : I18n.t('editor.barsOne');
      b.lastChild.textContent = I18n.t('editor.listInfo', { beats: p.beats, bars, bpm: p.bpm });
      b.addEventListener('click', () => select(p));
      ul.appendChild(b);
    });
  }
  function select(p) {
    startStep = 0;
    stopPlay();
    cur = p; PatternStore.activeId = p.id;
    undoStack = []; redoStack = []; updateUndoBtns();
    setBpm(p.bpm);
    renderList(); renderControls(); renderGrid();
  }

  const beatsSel = q('#peBeats');
  for (let i = 1; i <= 16; i++) beatsSel.add(new Option(i, i));
  const divSeg = q('#peDiv');
  DIVISIONS.forEach((d) => {
    const b = document.createElement('button'); b.dataset.v = d.spb; b.textContent = I18n.t('division.' + d.spb);
    b.addEventListener('click', () => setDivision(d.spb));
    divSeg.appendChild(b);
  });
  function renderControls() {
    q('#peName').value = cur.name;
    beatsSel.value = cur.beats;
    divSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('active', +b.dataset.v === cur.spb));
    q('#peBpm').value = state.bpm;
    q('#peLoop').classList.toggle('active', loop);
    q('#peClick').classList.toggle('active', clickOn);
    q('#peNotationBtn').classList.toggle('active', showNotation);
    q('#peCursorBtn').classList.toggle('active', ui.cursor);
  }

  function setBeats(n) {
    if (n === cur.beats) return;
    pushUndo();
    cur.beats = n;
    const len = stepsPerBar();
    cur.bars.forEach((bar) => {
      for (const k in bar.tracks) bar.tracks[k] = PatternStore.fit(bar.tracks[k], len);
      bar.sticking = PatternStore.fit(bar.sticking, len);
    });
    renderGrid(); renderList(); changed();
  }
  function setDivision(spb) {
    if (spb === cur.spb) return;
    pushUndo();
    const old = cur.spb, len = cur.beats * spb;
    const remap = (str) => {
      const out = Array(len).fill('.');
      [...str].forEach((c, i) => {
        const pos = (i * spb) / old;
        if (c !== '.' && Number.isInteger(pos) && pos < len) out[pos] = c;
      });
      return out.join('');
    };
    cur.bars.forEach((bar) => {
      for (const k in bar.tracks) bar.tracks[k] = remap(bar.tracks[k]);
      bar.sticking = remap(bar.sticking);
    });
    cur.spb = spb;
    renderControls(); renderGrid(); changed();
  }

  beatsSel.addEventListener('change', () => setBeats(+beatsSel.value));
  q('#peName').addEventListener('input', (e) => { cur.name = e.target.value || I18n.t('editor.untitled'); PatternStore.persist(cur); renderList(); });
  q('#peName').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
  const bpmIn = q('#peBpm');
  function setPatternBpm(v) {
    setBpm(v); cur.bpm = state.bpm; bpmIn.value = state.bpm;
    PatternStore.persist(cur); renderList();
  }
  bpmIn.addEventListener('change', () => setPatternBpm(parseInt(bpmIn.value, 10) || cur.bpm));
  bpmIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') bpmIn.blur(); });
  q('#peBpmDown').addEventListener('click', () => setPatternBpm(state.bpm - 1));
  q('#peBpmUp').addEventListener('click', () => setPatternBpm(state.bpm + 1));
  q('#peLoop').addEventListener('click', () => { loop = !loop; renderControls(); if (playing) changed(); });
  q('#peClick').addEventListener('click', () => { clickOn = !clickOn; renderControls(); if (playing) changed(); });

  function cellClass(c) { return c === 'x' ? ' lv-x' : c === 'X' ? ' lv-X' : c === 'g' ? ' lv-g' : ''; }

  function renderGrid() {
    phStep = -1; phBar = -1;
    const spb = cur.spb, n = stepsPerBar();
    colCells = [];
    const frag = document.createDocumentFragment();

    const labels = document.createElement('div');
    labels.className = 'pe-labels';
    labels.innerHTML = `<div class="pe-corner"></div><div class="pe-label stick">${I18n.t('editor.sticking')}</div>` +
      INSTRUMENTS.map((ins) => `<div class="pe-label" data-k="${ins.key}">${I18n.t('instrument.' + ins.key)}</div>`).join('');
    frag.appendChild(labels);

    cur.bars.forEach((bar, b) => {
      const el = document.createElement('div');
      el.className = 'pe-bar'; el.dataset.b = b;
      let html = `<div class="pe-bar-head"><span>${I18n.t('editor.bar', { n: b + 1 })}</span>
        <button class="pe-mini" data-act="dup" title="${I18n.t('editor.duplicateBar')}">${I18n.t('editor.duplicate')}</button>
        <button class="pe-mini" data-act="clear" title="${I18n.t('editor.clearBar')}">${I18n.t('editor.clear')}</button>
        ${cur.bars.length > 1 ? `<button class="pe-mini" data-act="del" title="${I18n.t('editor.deleteBar')}">✕</button>` : ''}</div>`;
      const stepCls = (s) => 'c' + (s % spb === 0 ? ' down' : '') + (s % spb === 0 && s ? ' bs' : '');
      html += '<div class="pe-row pe-count">';
      for (let s = 0; s < n; s++) html += `<span class="${stepCls(s)}" data-s="${s}">${s % spb === 0 ? s / spb + 1 : COUNT[spb][s % spb]}</span>`;
      html += '</div><div class="pe-row" data-k="sticking">';
      for (let s = 0; s < n; s++) {
        const c = bar.sticking[s];
        html += `<div class="${stepCls(s)} st" data-s="${s}">${c === '.' ? '' : c}</div>`;
      }
      html += '</div>';
      INSTRUMENTS.forEach(({ key }) => {
        html += `<div class="pe-row" data-k="${key}">`;
        const str = bar.tracks[key];
        for (let s = 0; s < n; s++) html += `<div class="${stepCls(s)}${cellClass(str[s])}" data-s="${s}"></div>`;
        html += '</div>';
      });
      el.innerHTML = html;
      el.querySelectorAll('[data-s]').forEach((c) => {
        const g = b * n + +c.dataset.s;
        (colCells[g] = colCells[g] || []).push(c);
      });
      frag.appendChild(el);
    });

    const add = document.createElement('button');
    add.className = 'pe-add'; add.innerHTML = `<span>+</span>${I18n.t('editor.addBar')}`;
    add.addEventListener('click', addBar);
    frag.appendChild(add);

    gridEl.innerHTML = '';
    gridEl.appendChild(frag);
    if (!playing && startStep > 0 && startStep < cur.bars.length * n) setPlayhead(startStep);
    scheduleNotation();
  }

  const arrModal = q('#peArrModal'), arrList = q('#peArrList');
  let arrOpen = false, dragFrom = -1;
  function openArrange() { arrOpen = true; arrModal.hidden = false; renderArrange(); }
  function closeArrange() { arrOpen = false; arrModal.hidden = true; arrList.innerHTML = ''; }
  function barsChanged() { renderGrid(); renderList(); changed(); if (arrOpen) renderArrange(); }
  function moveBar(from, to) {
    if (to < 0 || to >= cur.bars.length || from === to) return;
    pushUndo();
    const [bar] = cur.bars.splice(from, 1);
    cur.bars.splice(to, 0, bar);
    barsChanged();
  }
  function renderArrange() {
    const scrollTop = arrList.scrollTop;
    arrList.innerHTML = '';
    const last = cur.bars.length - 1;
    cur.bars.forEach((bar, i) => {
      const card = document.createElement('div');
      card.className = 'pe-arr-card'; card.draggable = true; card.dataset.b = i;
      card.innerHTML = `<div class="pe-arr-head"><span class="grip">⠿</span><b>${I18n.t('editor.bar', { n: i + 1 })}</b>
        <button class="pe-mini" data-act="left" title="${I18n.t('editor.moveEarlier')}" ${i === 0 ? 'disabled' : ''}>◀</button>
        <button class="pe-mini" data-act="right" title="${I18n.t('editor.moveLater')}" ${i === last ? 'disabled' : ''}>▶</button>
        <button class="pe-mini" data-act="dup" title="${I18n.t('editor.duplicateBar')}">${I18n.t('editor.duplicate')}</button>
        ${last > 0 ? `<button class="pe-mini" data-act="del" title="${I18n.t('editor.deleteBar')}">✕</button>` : ''}</div>
        <div class="pe-arr-staff"></div>`;
      arrList.appendChild(card);
      try {
        DrumNotation.render(card.querySelector('.pe-arr-staff'), { beats: cur.beats, spb: cur.spb, bars: [bar] }, { firstMeasure: i + 1, noEnd: true });
      } catch (err) { console.error('notation', err); }
    });
    arrList.scrollTop = scrollTop;
  }
  q('#peArrange').addEventListener('click', openArrange);
  q('#peArrDone').addEventListener('click', closeArrange);
  arrModal.addEventListener('pointerdown', (e) => { if (e.target === arrModal) closeArrange(); });
  arrList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const i = +btn.closest('.pe-arr-card').dataset.b;
    const act = btn.dataset.act;
    if (act === 'left') moveBar(i, i - 1);
    else if (act === 'right') moveBar(i, i + 1);
    else {
      pushUndo();
      if (act === 'dup') cur.bars.splice(i + 1, 0, JSON.parse(JSON.stringify(cur.bars[i])));
      else if (act === 'del') cur.bars.splice(i, 1);
      barsChanged();
    }
  });
  const clearDrop = () => arrList.querySelectorAll('.drop-before, .drop-after').forEach((c) => c.classList.remove('drop-before', 'drop-after'));
  arrList.addEventListener('dragstart', (e) => {
    const card = e.target.closest('.pe-arr-card');
    if (!card) return;
    dragFrom = +card.dataset.b;
    card.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(dragFrom));
  });
  arrList.addEventListener('dragover', (e) => {
    if (dragFrom < 0) return;
    e.preventDefault();
    const card = e.target.closest('.pe-arr-card');
    clearDrop();
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.classList.add(e.clientX < r.left + r.width / 2 ? 'drop-before' : 'drop-after');
  });
  arrList.addEventListener('drop', (e) => {
    if (dragFrom < 0) return;
    e.preventDefault();
    const card = arrList.querySelector('.drop-before, .drop-after');
    let to = cur.bars.length - 1;
    if (card) {
      const i = +card.dataset.b;
      const pos = card.classList.contains('drop-before') ? i : i + 1;
      to = pos > dragFrom ? pos - 1 : pos;
    }
    const from = dragFrom;
    dragFrom = -1; clearDrop();
    moveBar(from, to);
  });
  arrList.addEventListener('dragend', () => {
    dragFrom = -1; clearDrop();
    arrList.querySelectorAll('.dragging').forEach((c) => c.classList.remove('dragging'));
  });

  function addBar() {
    pushUndo();
    cur.bars.push(PatternStore.emptyBar(cur));
    renderGrid(); renderList(); changed();
    q('#peGridWrap').scrollTo({ left: 1e6, behavior: 'smooth' });
  }

  gridEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const b = +btn.closest('.pe-bar').dataset.b;
    pushUndo();
    if (btn.dataset.act === 'dup') cur.bars.splice(b + 1, 0, JSON.parse(JSON.stringify(cur.bars[b])));
    else if (btn.dataset.act === 'del') cur.bars.splice(b, 1);
    else if (btn.dataset.act === 'clear') cur.bars[b] = PatternStore.emptyBar(cur);
    renderGrid(); renderList(); changed();
  });

  let paint = null;
  const setChar = (str, i, c) => str.slice(0, i) + c + str.slice(i + 1);
  function cellInfo(el) {
    if (!el || !el.matches('.pe-row:not(.pe-count) > .c')) return null;
    return { el, key: el.parentElement.dataset.k, b: +el.closest('.pe-bar').dataset.b, s: +el.dataset.s };
  }
  function apply(info, value) {
    const bar = cur.bars[info.b];
    if (info.key === 'sticking') {
      bar.sticking = setChar(bar.sticking, info.s, value);
      info.el.textContent = value === '.' ? '' : value;
      return;
    }
    if (bar.tracks[info.key][info.s] === value) return;
    bar.tracks[info.key] = setChar(bar.tracks[info.key], info.s, value);
    info.el.classList.remove('lv-x', 'lv-X', 'lv-g');
    if (value !== '.') {
      info.el.classList.add('lv-' + value);
      if (!playing) engine.preview(info.key, MetronomeEngine.LEVELS[value]);
    }
  }
  gridEl.addEventListener('pointerdown', (e) => {
    const info = cellInfo(e.target);
    if (!info || e.button !== 0) return;
    e.preventDefault();
    pushUndo();
    const bar = cur.bars[info.b];
    if (info.key === 'sticking') {
      const c = bar.sticking[info.s];
      apply(info, c === '.' ? 'R' : c === 'R' ? 'L' : '.');
      changed();
      return;
    }
    const want = e.shiftKey ? 'X' : e.altKey ? 'g' : 'x';
    const value = bar.tracks[info.key][info.s] === want ? '.' : want;
    paint = { key: info.key, value };
    apply(info, value);
  });
  gridEl.addEventListener('pointerover', (e) => {
    if (!paint) return;
    const info = cellInfo(e.target);
    if (info && info.key === paint.key) apply(info, paint.value);
  });
  window.addEventListener('pointerup', () => { if (paint) { paint = null; changed(); renderList(); } });

  const playBtn = q('#pePlay');
  function startPlay() {
    if (engine.running) stop();
    playing = true;
    phQueue.length = 0;
    engine.metronomeSilent = true;
    engine.groove = PatternStore.toGroove(cur, { loop, click: clickOn });
    engine.onGrooveStep = (info) => phQueue.push(info);
    engine.onPatternEnd = (t) => setTimeout(() => { startStep = 0; stopPlay(); }, Math.max(0, (t - engine.ctx.currentTime) * 1000));
    if (startStep >= cur.bars.length * stepsPerBar()) startStep = 0;
    engine.start({ grooveStep: startStep });
    playBtn.classList.add('on');
  }
  function stopPlay() {
    if (!playing) return;
    playing = false;
    stop();
    engine.metronomeSilent = false;
    engine.onGrooveStep = null; engine.onPatternEnd = null;
    phQueue.length = 0;
    setPlayhead(startStep > 0 ? startStep : -1);
    playBtn.classList.remove('on');
  }
  const togglePlay = () => (playing ? stopPlay() : startPlay());
  playBtn.addEventListener('click', togglePlay);

  function revealBar(bar) {
    const wrap = q('#peGridWrap');
    const el = gridEl.querySelector(`.pe-bar[data-b="${bar}"]`);
    if (!el) return;
    const labels = gridEl.querySelector('.pe-labels');
    const left = el.getBoundingClientRect().left - wrap.getBoundingClientRect().left + wrap.scrollLeft - (labels ? labels.offsetWidth : 0);
    const right = left + el.offsetWidth + (labels ? labels.offsetWidth : 0);
    if (left < wrap.scrollLeft || right > wrap.scrollLeft + wrap.clientWidth) wrap.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }

  function setPlayhead(step) {
    if (step === phStep) return;
    (colCells[phStep] || []).forEach((c) => c.classList.remove('ph'));
    (colCells[step] || []).forEach((c) => c.classList.add('ph'));
    notationEl.querySelectorAll('.cur').forEach((e) => e.classList.remove('cur'));
    if (step >= 0) notationEl.querySelectorAll('.s' + step).forEach((e) => e.classList.add('cur'));
    phStep = step;
    moveCursor(step);
    const bar = step < 0 ? -1 : Math.floor(step / stepsPerBar());
    if (bar !== phBar) {
      phBar = bar;
      if (playing) revealBar(bar);
    }
  }
  function draw() {
    if (!isOpen) return;
    if (playing && engine.ctx) {
      const now = engine.ctx.currentTime;
      let curStep = null;
      while (phQueue.length && phQueue[0].time <= now) curStep = phQueue.shift().step;
      if (curStep !== null) setPlayhead(curStep);
    }
    requestAnimationFrame(draw);
  }

  q('#peUndo').addEventListener('click', undo);
  q('#peRedo').addEventListener('click', redo);
  q('#peClearAll').addEventListener('click', () => {
    pushUndo();
    cur.bars = cur.bars.map(() => PatternStore.emptyBar(cur));
    renderGrid(); changed();
  });
  q('#peNew').addEventListener('click', () => select(PatternStore.create(state.bpm)));
  q('#peDup').addEventListener('click', () => {
    const p = PatternStore.create(cur.bpm);
    Object.assign(p, JSON.parse(JSON.stringify({ name: cur.name + I18n.t('editor.copySuffix'), beats: cur.beats, spb: cur.spb, bars: cur.bars })));
    PatternStore.persist(p);
    select(p);
  });
  const delBtn = q('#peDelete');
  let delTimer = null;
  delBtn.addEventListener('click', () => {
    if (!delBtn.classList.contains('confirm')) {
      delBtn.classList.add('confirm'); delBtn.textContent = I18n.t('editor.deleteConfirm');
      clearTimeout(delTimer);
      delTimer = setTimeout(() => { delBtn.classList.remove('confirm'); delBtn.textContent = I18n.t('editor.delete'); }, 2500);
      return;
    }
    clearTimeout(delTimer);
    delBtn.classList.remove('confirm'); delBtn.textContent = I18n.t('editor.delete');
    PatternStore.remove(cur.id);
    select(PatternStore.get(PatternStore.activeId) || PatternStore.create(state.bpm));
  });

  function open() {
    if (isOpen) return;
    if (engine.running) stop();
    isOpen = true;
    root.hidden = false;
    const p = PatternStore.get(PatternStore.activeId) || PatternStore.list()[0] || PatternStore.create(state.bpm);
    select(p);
    requestAnimationFrame(draw);
  }
  function close() {
    if (!isOpen) return;
    stopPlay();
    closeArrange();
    setExpanded(false);
    isOpen = false;
    root.hidden = true;
    updateGroove();
  }


  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    const typing = e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT';
    if (e.key === 'Escape') { if (typing) e.target.blur(); else if (arrOpen) closeArrange(); else if (expanded) setExpanded(false); return; }
    if (typing) return;
    const mod = e.metaKey || e.ctrlKey;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  });

  PatternStore.onChange(() => {
    if (!isOpen) return;
    const next = cur && PatternStore.get(cur.id);
    if (!next) { select(PatternStore.get(PatternStore.activeId) || PatternStore.list()[0] || PatternStore.create(state.bpm)); return; }
    cur = next;
    renderList(); renderControls(); renderGrid(); scheduleNotation();
    if (arrOpen) renderArrange();
    if (playing) engine.groove = PatternStore.toGroove(cur, { loop, click: clickOn });
  });

  function playRemote({ id, bpm, loop: loopOpt }) {
    const p = PatternStore.get(id);
    if (!p) throw new Error(`Pattern ${id} not found.`);
    Views.show('editor');
    if (p !== cur) select(p);
    if (bpm !== undefined) setPatternBpm(bpm);
    if (loopOpt !== undefined) { loop = loopOpt; renderControls(); }
    if (playing) stopPlay();
    startPlay();
    return { playing: true, pattern: cur.name, bpm: cur.bpm, loop };
  }
  function stopRemote() {
    if (playing) stopPlay();
    if (engine.running) stop();
    return { playing: false };
  }
  I18n.onChange(() => {
    divSeg.querySelectorAll('button').forEach((b) => { b.textContent = I18n.t('division.' + b.dataset.v); });
    delBtn.classList.remove('confirm');
    q('#peExpand').title = I18n.t(expanded ? 'editor.collapse' : 'editor.expand');
    if (!cur) return;
    renderList(); renderGrid();
    if (arrOpen) renderArrange();
  });
  window.tikitaka.player.onCommand((cmd) => (cmd.action === 'play' ? playRemote(cmd) : stopRemote()));

  return { open, close, isOpen: () => isOpen };
})();

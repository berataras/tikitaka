import { clsx } from 'clsx';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { engine } from '../../audio/metronome-engine';
import { useI18n } from '../../i18n/I18nProvider';
import { patternStore, usePatterns } from '../../patterns/pattern-store';
import { metronomeSettings, useMetronomeSettings } from '../metronome/metronome-settings';
import { usePatternHistory } from './usePatternHistory';
import { usePatternPlayback } from './usePatternPlayback';
import { useEditorUi } from './useEditorUi';
import { useEditorShortcuts } from './useEditorShortcuts';
import { withAddedBar, withBarAction, withBeats, withClearedBars, withDivision, withMovedBar } from './pattern-edits';
import { PatternList } from './PatternList';
import { EditorHeader } from './EditorHeader';
import { EditorActions } from './EditorActions';
import { Transport } from './Transport';
import { Notation } from './Notation';
import { StepGrid } from './StepGrid';
import { ArrangeModal } from './ArrangeModal';
import { scrollBehavior } from './scroll';
import { useLatest } from '../../hooks/useLatest';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { IPattern } from '../../../shared/pattern.types';
import type { IStepRange } from '../../audio/audio.types';
import type { ILoopState, IRamp, IRampPlan, IStepGridHandle, TBarAction } from './editor.types';

const current = () => patternStore.find(patternStore.get().activeId);
const FOLLOW_GAP = 8;

export function EditorView({ open }: { open: boolean }) {
  const { t } = useI18n();
  const { items, activeId } = usePatterns();
  const { bpm } = useMetronomeSettings();
  const cur = items.find((p) => p.id === activeId) ?? null;
  const [showNotation, setShowNotation] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [loop, setLoop] = useState(true);
  const [clickOn, setClickOn] = useState(false);
  const [arrangeOpen, setArrangeOpen] = useState(false);
  const narrow = useMediaQuery('(max-width: 900px)');
  const [drawer, setDrawer] = useState(false);
  const drawerOpen = narrow && drawer && open;
  const [options, setOptions] = useState(false);
  const optionsOpen = narrow && options && open;
  const [range, setRange] = useState<ILoopState | null>(null);
  const [notationVersion, refreshNotation] = useReducer((n: number) => n + 1, 0);
  const { ui, updateUi } = useEditorUi(refreshNotation);
  const history = usePatternHistory();
  const stepsPerBar = cur ? cur.beats * cur.spb : 0;
  const totalSteps = cur ? cur.bars.length * stepsPerBar : 0;
  const loopRange = useMemo<IStepRange | null>(
    () => (range && range.n === stepsPerBar && range.from < totalSteps ? { from: range.from, to: Math.min(range.to, totalSteps - 1) } : null),
    [range, stepsPerBar, totalSteps],
  );
  const loopBar = (bar: number) => setRange({ from: bar * stepsPerBar, to: bar * stepsPerBar + stepsPerBar - 1, n: stepsPerBar });
  const patternBpm = cur ? cur.bpm : bpm;
  const rampPlan = useMemo<IRampPlan>(() => ({
    start: ui.ramp.start ?? Math.round(patternBpm * 0.8),
    target: ui.ramp.target ?? patternBpm,
    step: ui.ramp.step,
    every: ui.ramp.every,
  }), [ui.ramp, patternBpm]);
  const playback = usePatternPlayback({ cur, loop, clickOn, countIn: ui.countIn, range: loopRange, ramp: ui.ramp.on ? rampPlan : null, open });
  const gridRef = useRef<IStepGridHandle>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const tRef = useLatest(t);
  const openRef = useLatest(open);
  const { rewind, stopPlay, toggle: togglePlay, seek } = playback;
  const { push: pushHistory, reset: resetHistory, undo: undoSnap, redo: redoSnap } = history;

  const select = useCallback((p: IPattern) => {
    rewind();
    setRange(null);
    patternStore.setActive(p.id);
    resetHistory();
    metronomeSettings.setBpm(p.bpm);
    refreshNotation();
  }, [rewind, resetHistory]);

  const fallback = useCallback(() => {
    const { activeId: id, items: list } = patternStore.get();
    return patternStore.find(id) ?? list[0] ?? patternStore.create(metronomeSettings.get().bpm, tRef.current('editor.untitled'));
  }, [tRef]);

  const changed = useCallback((next: IPattern) => {
    patternStore.persist(next);
    refreshNotation();
  }, []);

  const edit = useCallback((fn: (p: IPattern) => IPattern | null) => {
    const p = current();
    if (!p) return;
    const next = fn(p);
    if (!next) return;
    pushHistory(p);
    changed(next);
  }, [pushHistory, changed]);

  useEffect(() => {
    if (open) {
      if (engine.running) engine.stop();
      select(fallback());
      return;
    }
    stopPlay();
    setArrangeOpen(false);
    setExpanded(false);
  }, [open, select, fallback, stopPlay]);

  useEffect(() => patternStore.onExternalChange(() => {
    if (!openRef.current) return;
    if (!current()) select(fallback());
    else refreshNotation();
  }), [select, fallback, openRef]);

  const undo = useCallback(() => {
    const p = current();
    const snap = p ? undoSnap(p) : null;
    if (p && snap) changed({ ...p, ...snap });
  }, [undoSnap, changed]);

  const redo = useCallback(() => {
    const p = current();
    const snap = p ? redoSnap(p) : null;
    if (p && snap) changed({ ...p, ...snap });
  }, [redoSnap, changed]);

  const onBarAction = useCallback((b: number, act: TBarAction) => edit((p) => withBarAction(p, b, act)), [edit]);
  const moveBar = useCallback((from: number, to: number) => edit((p) => (to < 0 || to >= p.bars.length || from === to ? null : withMovedBar(p, from, to))), [edit]);
  const dupBar = useCallback((i: number) => onBarAction(i, 'dup'), [onBarAction]);
  const delBar = useCallback((i: number) => onBarAction(i, 'del'), [onBarAction]);
  const onEditStart = useCallback(() => { const p = current(); if (p) pushHistory(p); }, [pushHistory]);
  const onPaint = useCallback((next: IPattern) => patternStore.update(next), []);
  const onCommit = useCallback(() => { const p = current(); if (p) changed(p); }, [changed]);

  const addBar = () => {
    edit(withAddedBar);
    requestAnimationFrame(() => gridRef.current?.scrollToEnd());
  };

  const setPatternBpm = (v: number) => {
    const applied = metronomeSettings.setBpm(v);
    const p = current();
    if (p) patternStore.persist({ ...p, bpm: applied });
    return applied;
  };

  const duplicate = () => {
    const p = current();
    if (!p) return;
    select(patternStore.create(p.bpm, p.name + t('editor.copySuffix'), { beats: p.beats, spb: p.spb, bars: structuredClone(p.bars) }));
  };

  const remove = () => {
    const p = current();
    if (!p) return;
    patternStore.remove(p.id);
    select(fallback());
  };

  const toggleBarLoop = () => {
    if (loopRange) { setRange(null); return; }
    loopBar(playback.playhead >= 0 && stepsPerBar ? Math.floor(playback.playhead / stepsPerBar) : 0);
  };

  const pickBar = (bar: number) => {
    loopBar(bar);
    seek(bar * stepsPerBar);
  };

  const changeRamp = (patch: Partial<IRamp>) => updateUi({ ramp: { ...ui.ramp, ...patch } });

  const onSeek = (step: number) => {
    const p = current();
    if (p && seek(step)) gridRef.current?.revealBar(Math.floor(step / (p.beats * p.spb)));
  };

  const n = cur ? cur.beats * cur.spb : 1;
  const total = cur ? cur.bars.length * n : 0;
  const playhead = playback.playhead < total ? playback.playhead : -1;
  const playheadBar = playhead < 0 ? -1 : Math.floor(playhead / n);

  const following = ui.follow && playback.playing;

  const reveal = useCallback((top: number, bottom: number, whole: boolean) => {
    const main = mainRef.current;
    const scroller = main && (narrow ? main : main.querySelector<HTMLElement>('.pe-scroll'));
    if (!main || !scroller) return;
    const head = narrow ? main.querySelector<HTMLElement>('.pe-transport') : null;
    const box = scroller.getBoundingClientRect();
    const viewTop = box.top + (head ? head.offsetHeight : 0);
    const inView = whole ? top >= viewTop && bottom <= box.bottom : bottom > viewTop && top < box.bottom;
    if (!inView) scroller.scrollTo({ top: scroller.scrollTop + top - viewTop - FOLLOW_GAP, behavior: scrollBehavior() });
  }, [narrow]);

  const followLine = useCallback((top: number, bottom: number) => reveal(top, bottom, true), [reveal]);

  useEffect(() => {
    if (!following || playheadBar < 0) return;
    gridRef.current?.revealBar(playheadBar);
    const wrap = showNotation ? null : mainRef.current?.querySelector('.pe-grid-wrap');
    if (wrap) { const r = wrap.getBoundingClientRect(); reveal(r.top, r.bottom, false); }
  }, [playheadBar, following, showNotation, reveal]);

  const closeArrange = useCallback(() => setArrangeOpen(false), []);
  const collapse = useCallback(() => setExpanded(false), []);

  useEditorShortcuts({ open, arrangeOpen: arrangeOpen || drawerOpen || optionsOpen, expanded, onTogglePlay: togglePlay, onUndo: undo, onRedo: redo, onCollapse: collapse });

  const actions = cur && (
    <EditorActions
      name={cur.name}
      canUndo={history.canUndo}
      canRedo={history.canRedo}
      onArrange={() => setArrangeOpen(true)}
      onUndo={undo}
      onRedo={redo}
      onClear={() => edit(withClearedBars)}
      onDelete={remove}
    />
  );

  return (
    <section className={clsx('editor', { 'side-hidden': ui.sideHidden })} hidden={!open}>
      {cur && (
        <>
          {narrow ? (
            <Dialog.Root open={drawerOpen} onOpenChange={setDrawer}>
              <Dialog.Portal>
                <Dialog.Backdrop className="overlay-backdrop" />
                <Dialog.Popup className="pe-drawer" aria-label={t('editor.patterns')}>
                  <PatternList
                    items={items}
                    activeId={cur.id}
                    onSelect={(p) => { setDrawer(false); select(p); }}
                    onNew={() => { setDrawer(false); select(patternStore.create(bpm, t('editor.untitled'))); }}
                    onDuplicate={() => { setDrawer(false); duplicate(); }}
                    onHide={() => setDrawer(false)}
                  />
                </Dialog.Popup>
              </Dialog.Portal>
            </Dialog.Root>
          ) : (
            <PatternList
              items={items}
              activeId={cur.id}
              onSelect={select}
              onNew={() => select(patternStore.create(bpm, t('editor.untitled')))}
              onDuplicate={duplicate}
              onHide={() => updateUi({ sideHidden: true })}
            />
          )}

          <div className={clsx('pe-main', { 'notation-only': expanded })} ref={mainRef}>
            <EditorHeader
              key={cur.id}
              name={cur.name}
              actions={narrow ? null : actions}
              onShowSide={() => (narrow ? setDrawer(true) : updateUi({ sideHidden: false }))}
              onRename={(name) => { const p = current(); if (p) patternStore.persist({ ...p, name }); }}
            />

            <Transport
              playing={playback.playing}
              countdown={playback.countdown}
              countIn={ui.countIn}
              barLoop={!!loopRange}
              barLoopDisabled={!showNotation}
              ramp={ui.ramp}
              rampPlan={rampPlan}
              tempoLocked={playback.ramping}
              bpm={bpm}
              beats={cur.beats}
              spb={cur.spb}
              loop={loop}
              clickOn={clickOn}
              showNotation={showNotation}
              cursorOn={ui.cursor}
              follow={ui.follow}
              onTogglePlay={togglePlay}
              onCountIn={() => updateUi({ countIn: !ui.countIn })}
              onBarLoop={toggleBarLoop}
              onRamp={changeRamp}
              onBpm={setPatternBpm}
              onBeats={(beats) => edit((p) => (beats === p.beats ? null : withBeats(p, beats)))}
              onDivision={(spb) => edit((p) => (spb === p.spb ? null : withDivision(p, spb)))}
              onLoop={() => setLoop(!loop)}
              onClick={() => setClickOn(!clickOn)}
              onNotation={() => { setShowNotation(!showNotation); if (showNotation) setExpanded(false); refreshNotation(); }}
              onCursor={() => updateUi({ cursor: !ui.cursor })}
              onFollow={() => updateUi({ follow: !ui.follow })}
              compact={narrow}
              actions={actions}
              optionsOpen={optionsOpen}
              onOptions={setOptions}
            />

            <div className="pe-scroll">
              <Notation
                pattern={cur}
                version={notationVersion}
                visible={open && showNotation}
                expanded={expanded}
                cursorOn={ui.cursor}
                follow={following}
                playhead={playhead}
                range={loopRange}
                onFollow={followLine}
                onSeek={onSeek}
                onPickBar={pickBar}
                onRange={(r) => setRange({ ...r, n: stepsPerBar })}
                onToggleExpand={() => setExpanded(!expanded)}
              />

              <StepGrid
                ref={gridRef}
                pattern={cur}
                playhead={playhead}
                playing={playback.playing}
                range={loopRange}
                onEditStart={onEditStart}
                onPaint={onPaint}
                onCommit={onCommit}
                onBarAction={onBarAction}
                onAddBar={addBar}
              />

              <p className="pe-legend">
                <span><i className="lv-x" /><span>{t('editor.legendAdd')}</span></span>
                <span><i className="lv-X" /><span>{t('editor.legendAccent')}</span></span>
                <span><i className="lv-g" /><span>{t('editor.legendGhost')}</span></span>
                <span>{t('editor.legendKeys')}</span>
              </p>
            </div>
          </div>

          <ArrangeModal open={arrangeOpen} pattern={cur} onMove={moveBar} onDup={dupBar} onDel={delBar} onClose={closeArrange} />
        </>
      )}
    </section>
  );
}

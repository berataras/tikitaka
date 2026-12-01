import { clsx } from 'clsx';
import { memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { INSTRUMENTS, isInstrumentKey } from '../../../shared/pattern-core';
import { LEVELS, engine } from '../../audio/metronome-engine';
import { useI18n } from '../../i18n/I18nProvider';
import { withSticking, withTrackStep } from './pattern-edits';
import { scrollBehavior } from './scroll';
import { X } from 'lucide-react';
import type { ICell, IGridBarProps, IPaint, IStepGridProps } from './editor.types';

const COUNT: Record<number, string[]> = { 2: ['', '&'], 3: ['', '&', 'a'], 4: ['', 'e', '&', 'a'], 6: ['', '·', '·', '&', '·', '·'] };
const cellClass = (c: string) => (c === 'x' || c === 'X' || c === 'g' ? `lv-${c}` : '');

const GridBar = memo(function GridBar({ bar, index, stepCount, spb, playhead, inFrom, inTo, canDelete, t, onAction }: IGridBarProps) {
  const stepCls = (step: number) => clsx('c', { down: step % spb === 0, bs: step % spb === 0 && step > 0, ph: step === playhead, out: step < inFrom || step > inTo });
  const steps = [...Array(stepCount).keys()];

  return (
    <div className={clsx('pe-bar', { out: inFrom > inTo })} data-b={index}>
      <div className="pe-bar-head">
        <span>{t('editor.bar', { n: index + 1 })}</span>
        <button className="pe-mini" title={t('editor.duplicateBar')} onClick={() => onAction(index, 'dup')}>{t('editor.duplicate')}</button>
        <button className="pe-mini" title={t('editor.clearBar')} onClick={() => onAction(index, 'clear')}>{t('editor.clear')}</button>
        {canDelete && <button className="pe-mini" title={t('editor.deleteBar')} onClick={() => onAction(index, 'del')}><X size={13} strokeWidth={2.5} /></button>}
      </div>
      <div className="pe-row pe-count">
        {steps.map((step) => <span key={step} className={stepCls(step)}>{step % spb === 0 ? step / spb + 1 : COUNT[spb][step % spb]}</span>)}
      </div>
      <div className="pe-row" data-k="sticking">
        {steps.map((step) => (
          <div key={step} className={clsx(stepCls(step), 'st')} data-b={index} data-s={step}>{bar.sticking[step] === '.' ? '' : bar.sticking[step]}</div>
        ))}
      </div>
      {INSTRUMENTS.map(({ key }) => (
        <div key={key} className="pe-row" data-k={key}>
          {steps.map((step) => <div key={step} className={clsx(stepCls(step), cellClass(bar.tracks[key][step]))} data-b={index} data-s={step} />)}
        </div>
      ))}
    </div>
  );
});

function cellInfo(target: EventTarget | null): ICell | null {
  if (!(target instanceof HTMLElement) || !target.matches('.pe-row:not(.pe-count) > .c')) return null;
  const key = target.parentElement ? target.parentElement.dataset.k : undefined;
  if (key !== 'sticking' && (key === undefined || !isInstrumentKey(key))) return null;
  return { key, bar: Number(target.dataset.b), step: Number(target.dataset.s) };
}

export function StepGrid({ pattern, playhead, playing, range, onEditStart, onPaint, onCommit, onBarAction, onAddBar, ref }: IStepGridProps) {
  const { t } = useI18n();
  const wrapRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const latest = useRef(pattern);
  const paint = useRef<IPaint | null>(null);
  const n = pattern.beats * pattern.spb;

  useLayoutEffect(() => { latest.current = pattern; }, [pattern]);

  useImperativeHandle(ref, () => ({
    revealBar(bar) {
      const wrap = wrapRef.current, grid = gridRef.current;
      const el = grid ? grid.querySelector<HTMLElement>(`.pe-bar[data-b="${bar}"]`) : null;
      if (!wrap || !grid || !el) return;
      const labels = grid.querySelector<HTMLElement>('.pe-labels');
      const lw = labels ? labels.offsetWidth : 0;
      const left = el.getBoundingClientRect().left - wrap.getBoundingClientRect().left + wrap.scrollLeft - lw;
      const right = left + el.offsetWidth + lw;
      if (left < wrap.scrollLeft || right > wrap.scrollLeft + wrap.clientWidth) wrap.scrollTo({ left: Math.max(0, left), behavior: scrollBehavior() });
    },
    scrollToEnd() {
      if (wrapRef.current) wrapRef.current.scrollTo({ left: 1e6, behavior: scrollBehavior() });
    },
  }), []);

  const apply = useCallback((cell: ICell, value: string) => {
    const p = latest.current;
    if (cell.key === 'sticking') return;
    if (p.bars[cell.bar].tracks[cell.key][cell.step] === value) return;
    const next = withTrackStep(p, cell.bar, cell.key, cell.step, value);
    latest.current = next;
    onPaint(next);
    if (value !== '.' && !playing) engine.preview(cell.key, LEVELS[value]);
  }, [onPaint, playing]);

  useEffect(() => {
    const onUp = () => {
      if (!paint.current) return;
      paint.current = null;
      onCommit();
    };
    window.addEventListener('pointerup', onUp);
    return () => window.removeEventListener('pointerup', onUp);
  }, [onCommit]);

  return (
    <div className="pe-grid-wrap" ref={wrapRef}>
      <div
        className="pe-grid"
        ref={gridRef}
        onPointerDown={(e) => {
          const cell = cellInfo(e.target);
          if (!cell || e.button !== 0) return;
          e.preventDefault();
          onEditStart();
          const p = latest.current;
          if (cell.key === 'sticking') {
            const c = p.bars[cell.bar].sticking[cell.step];
            const next = withSticking(p, cell.bar, cell.step, c === '.' ? 'R' : c === 'R' ? 'L' : '.');
            latest.current = next;
            onPaint(next);
            onCommit();
            return;
          }
          const want = e.shiftKey ? 'X' : e.altKey ? 'g' : 'x';
          const value = p.bars[cell.bar].tracks[cell.key][cell.step] === want ? '.' : want;
          paint.current = { key: cell.key, value };
          apply(cell, value);
        }}
        onPointerOver={(e) => {
          const cur = paint.current;
          if (!cur) return;
          const cell = cellInfo(e.target);
          if (cell && cell.key === cur.key) apply(cell, cur.value);
        }}
      >
        <div className="pe-labels">
          <div className="pe-corner" />
          <div className="pe-label stick">{t('editor.sticking')}</div>
          {INSTRUMENTS.map((ins) => <div key={ins.key} className="pe-label" data-k={ins.key}>{t(`instrument.${ins.key}`)}</div>)}
        </div>
        {pattern.bars.map((bar, b) => (
          <GridBar
            key={b}
            bar={bar}
            index={b}
            stepCount={n}
            spb={pattern.spb}
            playhead={Math.floor(playhead / n) === b ? playhead % n : -1}
            inFrom={range ? Math.max(0, range.from - b * n) : 0}
            inTo={range ? Math.min(n - 1, range.to - b * n) : n - 1}
            canDelete={pattern.bars.length > 1}
            t={t}
            onAction={onBarAction}
          />
        ))}
        <button className="pe-add" onClick={onAddBar}><span>+</span>{t('editor.addBar')}</button>
      </div>
    </div>
  );
}

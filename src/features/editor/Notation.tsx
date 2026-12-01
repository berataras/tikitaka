import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { renderNotation } from '../../notation/drum-notation';
import { NotationLoop } from './NotationLoop';
import { useLatest } from '../../hooks/useLatest';
import { Maximize2, Minimize2 } from 'lucide-react';
import type { INotationLayout, INotationStep } from '../../notation/notation.types';
import type { ILoopGeo, INotationProps, IRect, TLoopEdge } from './editor.types';

const EMPTY: INotationLayout = { steps: [], bars: [] };

export function Notation({ pattern, version, visible, expanded, cursorOn, follow, playhead, range, onFollow, onSeek, onPickBar, onRange, onToggleExpand }: INotationProps) {
  const { t } = useI18n();
  const wrapRef = useRef<HTMLDivElement>(null);
  const notationRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const layout = useRef<INotationLayout>(EMPTY);
  const cursorLine = useRef(-1);
  const followLine = useRef(-1);
  const latest = useLatest({ pattern, playhead, cursorOn, visible, range });
  const [resized, setResized] = useState(0);
  const [drawn, setDrawn] = useState(0);
  const [geo, setGeo] = useState<ILoopGeo | null>(null);

  const moveCursor = useCallback((step: number) => {
    const cursor = cursorRef.current, wrap = wrapRef.current, el = notationRef.current;
    if (!cursor || !wrap || !el) return;
    const { cursorOn: on, visible: shown } = latest.current;
    const pos = on && shown && step >= 0 ? layout.current.steps[step] : undefined;
    const svg = el.querySelector('svg');
    if (!pos || !svg) { cursor.hidden = true; return; }
    const sr = svg.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    if (pos.line !== cursorLine.current) {
      cursor.style.transition = 'none';
      requestAnimationFrame(() => { cursor.style.transition = ''; });
      cursorLine.current = pos.line;
    }
    cursor.style.transform = `translate(${sr.left - wr.left + pos.x}px, ${sr.top - wr.top + pos.top}px)`;
    cursor.style.height = pos.bottom - pos.top + 'px';
    cursor.hidden = false;
  }, [latest]);

  const highlight = useCallback((step: number) => {
    const el = notationRef.current;
    if (!el) return;
    el.querySelectorAll('.cur').forEach((e) => e.classList.remove('cur'));
    if (step >= 0) el.querySelectorAll('.s' + step).forEach((e) => e.classList.add('cur'));
  }, []);

  useEffect(() => {
    const el = notationRef.current;
    if (!el) return;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      setResized((n) => n + 1);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const raf = requestAnimationFrame(() => {
      const el = notationRef.current;
      if (!el) return;
      const scrollEl = el.closest('.pe-scroll');
      const top = scrollEl ? scrollEl.scrollTop : 0;
      el.style.minHeight = el.offsetHeight + 'px';
      try { layout.current = renderNotation(el, latest.current.pattern); } catch (err) { layout.current = EMPTY; console.error('notation', err); }
      el.style.minHeight = '';
      if (scrollEl) scrollEl.scrollTop = top;
      highlight(latest.current.playhead);
      cursorLine.current = -1;
      moveCursor(latest.current.playhead);
      setDrawn((n) => n + 1);
    });
    return () => cancelAnimationFrame(raf);
  }, [version, visible, expanded, resized, highlight, moveCursor, latest]);

  useEffect(() => {
    highlight(playhead);
    moveCursor(playhead);
  }, [playhead, cursorOn, highlight, moveCursor]);

  useEffect(() => {
    const pos = follow && visible && playhead >= 0 ? layout.current.steps[playhead] : undefined;
    const svg = notationRef.current ? notationRef.current.querySelector('svg') : null;
    if (!pos || !svg) { followLine.current = -1; return; }
    if (pos.line === followLine.current) return;
    followLine.current = pos.line;
    const top = svg.getBoundingClientRect().top;
    onFollow(top + pos.top, top + pos.bottom);
  }, [playhead, follow, visible, onFollow]);

  useLayoutEffect(() => {
    const wrap = wrapRef.current, svg = notationRef.current?.querySelector('svg');
    const { steps, bars } = layout.current;
    const p = latest.current.pattern, n = p.beats * p.spb;
    if (!range || !visible || !wrap || !svg || !steps[range.from] || !steps[range.to]) { setGeo(null); return; }
    const sr = svg.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    const ox = sr.left - wr.left, oy = sr.top - wr.top;
    const leftEdge = (k: number) => (k % n === 0 ? bars[Math.floor(k / n)].x : (steps[k - 1].x + steps[k].x) / 2);
    const barRight = (bar: number) => Math.max(bars[bar].x + bars[bar].w, steps[bar * n + n - 1].x + 14);
    const rightEdge = (k: number) => (k % n === n - 1 ? barRight(Math.floor(k / n)) : (steps[k].x + steps[k + 1].x) / 2);
    const barA = Math.floor(range.from / n), barB = Math.floor(range.to / n);
    const lines = new Map<number, IRect>();
    for (let k = barA; k <= barB; k++) {
      const b = bars[k];
      if (!b) continue;
      const x0 = ox + (k === barA ? leftEdge(range.from) : b.x), x1 = ox + (k === barB ? rightEdge(range.to) : barRight(k));
      const cur = lines.get(b.line);
      const left = cur ? Math.min(cur.left, x0) : x0, right = Math.max(cur ? cur.left + cur.width : x1, x1);
      lines.set(b.line, { left, top: oy + b.top, width: right - left, height: b.bottom - b.top });
    }
    const handle = (x: number, bar: number) => ({ left: ox + x - 9, top: oy + bars[bar].top, width: 18, height: bars[bar].bottom - bars[bar].top });
    setGeo({ boxes: [...lines.values()], start: handle(leftEdge(range.from), barA), end: handle(rightEdge(range.to), barB) });
  }, [range, visible, drawn, latest]);

  const barAt = (clientX: number, clientY: number) => {
    const step = stepAt(clientX, clientY);
    const p = latest.current.pattern;
    return step < 0 ? -1 : Math.floor(step / (p.beats * p.spb));
  };

  const boundaryAt = (clientX: number, clientY: number) => {
    const step = stepAt(clientX, clientY);
    const svg = notationRef.current?.querySelector('svg');
    const pos = layout.current.steps[step];
    if (step < 0 || !svg || !pos) return -1;
    return clientX - svg.getBoundingClientRect().left < pos.x ? step : step + 1;
  };

  const onDrag = (edge: TLoopEdge, x: number, y: number) => {
    const r = latest.current.range, k = boundaryAt(x, y);
    if (!r || k < 0) return;
    const total = layout.current.steps.length;
    const next = edge === 'from' ? { from: Math.min(k, r.to, total - 1), to: r.to } : { from: r.from, to: Math.max(k - 1, r.from) };
    if (next.from !== r.from || next.to !== r.to) onRange(next);
  };

  const onNudge = (edge: TLoopEdge, delta: number) => {
    const r = latest.current.range, last = layout.current.steps.length - 1;
    if (!r) return;
    const next = edge === 'from'
      ? { from: Math.max(0, Math.min(r.to, r.from + delta)), to: r.to }
      : { from: r.from, to: Math.min(last, Math.max(r.from, r.to + delta)) };
    onRange(next);
  };

  const onClick = (clientX: number, clientY: number) => {
    if (latest.current.range) {
      const bar = barAt(clientX, clientY);
      if (bar >= 0) onPickBar(bar);
      return;
    }
    onSeek(stepAt(clientX, clientY));
  };

  function stepAt(clientX: number, clientY: number) {
    const svg = notationRef.current ? notationRef.current.querySelector('svg') : null;
    const steps = layout.current.steps;
    if (!svg || !steps.length) return -1;
    const r = svg.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    const dist = (p: INotationStep) => (y < p.top ? p.top - y : y > p.bottom ? y - p.bottom : 0);
    let best = -1, bestY = Infinity, bestX = Infinity;
    steps.forEach((p, i) => {
      const dy = dist(p), dx = Math.abs(p.x - x);
      if (dy < bestY || (dy === bestY && dx < bestX)) { best = i; bestY = dy; bestX = dx; }
    });
    return best;
  }

  return (
    <div className="pe-notation-wrap" ref={wrapRef} hidden={!visible}>
      <div className="pe-notation" ref={notationRef} onClick={(e) => onClick(e.clientX, e.clientY)} />
      {geo && <NotationLoop geo={geo} onDrag={onDrag} onNudge={onNudge} />}
      <div className="pe-cursor" ref={cursorRef} hidden />
      <button className="icon-btn pe-expand" title={t(expanded ? 'editor.collapse' : 'editor.expand')} onClick={onToggleExpand}>
        <Maximize2 className="ico i-max" strokeWidth={1.75} />
        <Minimize2 className="ico i-min" strokeWidth={1.75} />
      </button>
    </div>
  );
}

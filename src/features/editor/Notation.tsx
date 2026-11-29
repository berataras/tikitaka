import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { renderNotation } from '../../notation/drum-notation';
import { MaximizeIcon, MinimizeIcon } from './icons';
import { useLatest } from '../../hooks/useLatest';
import type { INotationStep } from '../../notation/notation.types';
import type { INotationProps } from './editor.types';

export function Notation({ pattern, version, visible, expanded, cursorOn, playhead, onSeek, onToggleExpand }: INotationProps) {
  const { t } = useI18n();
  const wrapRef = useRef<HTMLDivElement>(null);
  const notationRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const steps = useRef<INotationStep[]>([]);
  const cursorLine = useRef(-1);
  const latest = useLatest({ pattern, playhead, cursorOn, visible });
  const [resized, setResized] = useState(0);

  const moveCursor = useCallback((step: number) => {
    const cursor = cursorRef.current, wrap = wrapRef.current, el = notationRef.current;
    if (!cursor || !wrap || !el) return;
    const { cursorOn: on, visible: shown } = latest.current;
    const pos = on && shown && step >= 0 ? steps.current[step] : undefined;
    const svg = el.querySelector('svg');
    if (!pos || !svg) { cursor.hidden = true; return; }
    const sr = svg.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    if (pos.line !== cursorLine.current) {
      cursor.style.transition = 'none';
      requestAnimationFrame(() => { cursor.style.transition = ''; });
      cursorLine.current = pos.line;
    }
    cursor.style.left = sr.left - wr.left + pos.x + 'px';
    cursor.style.top = sr.top - wr.top + pos.top + 'px';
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
    const onResize = () => setResized((n) => n + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const raf = requestAnimationFrame(() => {
      const el = notationRef.current;
      if (!el) return;
      const scrollEl = el.closest('.pe-scroll');
      const top = scrollEl ? scrollEl.scrollTop : 0;
      el.style.minHeight = el.offsetHeight + 'px';
      try { steps.current = renderNotation(el, latest.current.pattern); } catch (err) { steps.current = []; console.error('notation', err); }
      el.style.minHeight = '';
      if (scrollEl) scrollEl.scrollTop = top;
      highlight(latest.current.playhead);
      cursorLine.current = -1;
      moveCursor(latest.current.playhead);
    });
    return () => cancelAnimationFrame(raf);
  }, [version, visible, expanded, resized, highlight, moveCursor, latest]);

  useEffect(() => {
    highlight(playhead);
    moveCursor(playhead);
  }, [playhead, cursorOn, highlight, moveCursor]);

  function stepAt(clientX: number, clientY: number) {
    const svg = notationRef.current ? notationRef.current.querySelector('svg') : null;
    if (!svg || !steps.current.length) return -1;
    const r = svg.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    const dist = (p: INotationStep) => (y < p.top ? p.top - y : y > p.bottom ? y - p.bottom : 0);
    let best = -1, bestY = Infinity, bestX = Infinity;
    steps.current.forEach((p, i) => {
      const dy = dist(p), dx = Math.abs(p.x - x);
      if (dy < bestY || (dy === bestY && dx < bestX)) { best = i; bestY = dy; bestX = dx; }
    });
    return best;
  }

  return (
    <div className="pe-notation-wrap" ref={wrapRef} hidden={!visible}>
      <div className="pe-notation" ref={notationRef} onClick={(e) => onSeek(stepAt(e.clientX, e.clientY))} />
      <div className="pe-cursor" ref={cursorRef} hidden />
      <button className="icon-btn pe-expand" title={t(expanded ? 'editor.collapse' : 'editor.expand')} onClick={onToggleExpand}>
        <MaximizeIcon />
        <MinimizeIcon />
      </button>
    </div>
  );
}

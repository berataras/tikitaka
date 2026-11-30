import { useRef } from 'react';
import { clsx } from 'clsx';
import { useI18n } from '../../i18n/I18nProvider';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { INotationLoopProps, IRect, TLoopEdge } from './editor.types';

const place = (r: IRect) => ({ left: r.left, top: r.top, width: r.width, height: r.height });

export function NotationLoop({ geo, onDrag, onNudge }: INotationLoopProps) {
  const { t } = useI18n();
  const dragging = useRef<TLoopEdge | null>(null);

  const handle = (edge: TLoopEdge, rect: IRect) => (
    <button
      className={clsx('pe-loop-handle', edge)}
      style={place(rect)}
      aria-label={t(edge === 'from' ? 'editor.loopStart' : 'editor.loopEnd')}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); dragging.current = edge; }}
      onPointerMove={(e) => { if (dragging.current === edge) onDrag(edge, e.clientX, e.clientY); }}
      onPointerUp={(e) => { e.currentTarget.releasePointerCapture(e.pointerId); dragging.current = null; }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); onNudge(edge, -1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); onNudge(edge, 1); }
      }}
    >
      <span className="pe-loop-tab">{edge === 'from' ? <ChevronRight size={14} strokeWidth={3} /> : <ChevronLeft size={14} strokeWidth={3} />}</span>
    </button>
  );

  return (
    <>
      {geo.boxes.map((box, i) => <div key={i} className="pe-loop-box" style={place(box)} />)}
      {handle('from', geo.start)}
      {handle('to', geo.end)}
    </>
  );
}

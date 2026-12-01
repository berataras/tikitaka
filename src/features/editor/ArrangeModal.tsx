import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import type { Announcements, DragEndEvent, UniqueIdentifier } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { clsx } from 'clsx';
import { useI18n } from '../../i18n/I18nProvider';
import { firstBarWidth, renderNotation } from '../../notation/drum-notation';
import { easeOut, prefersReducedMotion } from '../../ui/motion';
import { ChevronLeft, ChevronRight, GripVertical, X } from 'lucide-react';
import type { IArrangeCardProps, IArrangeModalProps, IPendingMove } from './editor.types';

const WIDE_BAR = 560;

const barId = (i: number) => `bar-${i}`;
const barIndex = (id: UniqueIdentifier) => Number(String(id).slice(4));

const ArrangeCard = memo(function ArrangeCard({ bar, i, last, beats, spb, onMove, onDup, onDel }: IArrangeCardProps) {
  const { t } = useI18n();
  const staffRef = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const reduced = prefersReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: barId(i),
    transition: reduced ? null : { duration: 200, easing: easeOut() },
  });

  useEffect(() => {
    const el = staffRef.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setSeen(true);
      io.disconnect();
    }, { rootMargin: '300px' });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);

  useEffect(() => {
    if (!seen || !staffRef.current) return;
    try {
      renderNotation(staffRef.current, { beats, spb, bars: [bar] }, { firstMeasure: i + 1, noEnd: true, fit: true });
    } catch (err) { console.error('notation', err); }
  }, [seen, bar, i, beats, spb]);

  return (
    <div
      ref={setNodeRef}
      className={clsx('pe-arr-card', { wide: firstBarWidth(beats, spb) > WIDE_BAR, dragging: isDragging })}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onKeyDown={(e) => { if (e.target === e.currentTarget) listeners?.onKeyDown?.(e); }}
      aria-label={t('editor.bar', { n: i + 1 })}
    >
      <div className="pe-arr-head">
        <GripVertical className="grip" size={16} />
        <b>{t('editor.bar', { n: i + 1 })}</b>
        <button className="pe-mini" title={t('editor.moveEarlier')} disabled={i === 0} onClick={() => onMove(i, i - 1)}><ChevronLeft size={14} strokeWidth={2.5} /></button>
        <button className="pe-mini" title={t('editor.moveLater')} disabled={i === last} onClick={() => onMove(i, i + 1)}><ChevronRight size={14} strokeWidth={2.5} /></button>
        <button className="pe-mini" title={t('editor.duplicateBar')} onClick={() => onDup(i)}>{t('editor.duplicate')}</button>
        {last > 0 && <button className="pe-mini" title={t('editor.deleteBar')} onClick={() => onDel(i)}><X size={13} strokeWidth={2.5} /></button>}
      </div>
      <div className="pe-arr-staff" ref={staffRef} />
    </div>
  );
});

const sourceIndex = (j: number, { from, to }: IPendingMove) => {
  if (j === to) return from;
  if (from < to && j >= from && j < to) return j + 1;
  if (from > to && j > to && j <= from) return j - 1;
  return j;
};

const cardsOf = (list: HTMLDivElement | null) => (list ? [...list.querySelectorAll<HTMLElement>('.pe-arr-card')] : []);

export function ArrangeModal({ open, pattern, onMove, onDup, onDel, onClose }: IArrangeModalProps) {
  const { t } = useI18n();
  const listRef = useRef<HTMLDivElement>(null);
  const pending = useRef<IPendingMove | null>(null);
  const dragging = useRef(false);
  const dragDone = () => { setTimeout(() => { dragging.current = false; }); };
  const last = pattern.bars.length - 1;
  const ids = useMemo(() => pattern.bars.map((_, i) => barId(i)), [pattern.bars]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const announcements: Announcements = {
    onDragStart: ({ active }) => t('editor.dragStart', { n: barIndex(active.id) + 1 }),
    onDragOver: ({ active, over }) => (over ? t('editor.dragOver', { n: barIndex(active.id) + 1, to: barIndex(over.id) + 1 }) : undefined),
    onDragEnd: ({ active, over }) => (over ? t('editor.dragEnd', { n: barIndex(active.id) + 1, to: barIndex(over.id) + 1 }) : undefined),
    onDragCancel: ({ active }) => t('editor.dragCancel', { n: barIndex(active.id) + 1 }),
  };

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to > last) return;
    pending.current = { from, to, rects: cardsOf(listRef.current).map((card) => card.getBoundingClientRect()) };
    onMove(from, to);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    dragDone();
    if (!over || active.id === over.id) return;
    onMove(barIndex(active.id), barIndex(over.id));
  };

  useLayoutEffect(() => {
    const pend = pending.current;
    pending.current = null;
    if (!pend || prefersReducedMotion()) return;
    const easing = easeOut();
    cardsOf(listRef.current).forEach((card, j) => {
      const old = pend.rects[sourceIndex(j, pend)];
      if (!old) return;
      const now = card.getBoundingClientRect();
      const dx = old.left - now.left, dy = old.top - now.top;
      if (!dx && !dy) return;
      card.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 250, easing });
    });
  }, [pattern.bars]);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next, details) => {
        if (next) return;
        if (dragging.current && details.reason === 'escape-key') { details.cancel(); details.allowPropagation(); return; }
        onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="overlay-backdrop" />
        <Dialog.Popup className="pe-arrange-sheet" onKeyDown={(e) => { if (e.key.startsWith('Arrow')) e.preventBaseUIHandler(); }}>
          <header className="pe-modal-head">
            <div>
              <Dialog.Title render={<h2 />}>{t('editor.arrange')}</Dialog.Title>
              <Dialog.Description className="hint">{t('editor.arrangeHint')}</Dialog.Description>
            </div>
            <Dialog.Close className="open-btn">{t('editor.done')}</Dialog.Close>
          </header>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={() => { dragging.current = true; }}
            onDragEnd={onDragEnd}
            onDragCancel={dragDone}
            accessibility={{ announcements, screenReaderInstructions: { draggable: t('editor.dragHelp') } }}
          >
            <SortableContext items={ids} strategy={rectSortingStrategy}>
              <div className="pe-arr-list" ref={listRef}>
                {pattern.bars.map((bar, i) => (
                  <ArrangeCard
                    key={i}
                    bar={bar}
                    i={i}
                    last={last}
                    beats={pattern.beats}
                    spb={pattern.spb}
                    onMove={move}
                    onDup={onDup}
                    onDel={onDel}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

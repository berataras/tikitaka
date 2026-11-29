import { memo, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { renderNotation } from '../../notation/drum-notation';
import type { IArrangeCardProps, IArrangeModalProps, IDropTarget } from './editor.types';

const ArrangeCard = memo(function ArrangeCard({ bar, i, last, beats, spb, drop, dragging, onMove, onDup, onDel }: IArrangeCardProps) {
  const { t } = useI18n();
  const staffRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!staffRef.current) return;
    try {
      renderNotation(staffRef.current, { beats, spb, bars: [bar] }, { firstMeasure: i + 1, noEnd: true });
    } catch (err) { console.error('notation', err); }
  }, [bar, i, beats, spb]);

  const cls = 'pe-arr-card' + (dragging ? ' dragging' : '') + (drop ? ` drop-${drop}` : '');

  return (
    <div className={cls} draggable data-b={i}>
      <div className="pe-arr-head">
        <span className="grip">⠿</span>
        <b>{t('editor.bar', { n: i + 1 })}</b>
        <button className="pe-mini" title={t('editor.moveEarlier')} disabled={i === 0} onClick={() => onMove(i, i - 1)}>◀</button>
        <button className="pe-mini" title={t('editor.moveLater')} disabled={i === last} onClick={() => onMove(i, i + 1)}>▶</button>
        <button className="pe-mini" title={t('editor.duplicateBar')} onClick={() => onDup(i)}>{t('editor.duplicate')}</button>
        {last > 0 && <button className="pe-mini" title={t('editor.deleteBar')} onClick={() => onDel(i)}>✕</button>}
      </div>
      <div className="pe-arr-staff" ref={staffRef} />
    </div>
  );
});

const cardIndex = (target: EventTarget | null) => {
  const card = target instanceof Element ? target.closest<HTMLElement>('.pe-arr-card') : null;
  return card ? { card, i: Number(card.dataset.b) } : null;
};

export function ArrangeModal({ pattern, onMove, onDup, onDel, onClose }: IArrangeModalProps) {
  const { t } = useI18n();
  const [dragFrom, setDragFrom] = useState(-1);
  const [drop, setDrop] = useState<IDropTarget | null>(null);
  const last = pattern.bars.length - 1;

  const endDrag = () => { setDragFrom(-1); setDrop(null); };

  return (
    <div className="pe-modal" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="pe-modal-box" role="dialog" aria-label={t('editor.arrange')}>
        <header className="pe-modal-head">
          <div>
            <h2>{t('editor.arrange')}</h2>
            <p className="hint">{t('editor.arrangeHint')}</p>
          </div>
          <button className="open-btn" onClick={onClose}>{t('editor.done')}</button>
        </header>
        <div
          className="pe-arr-list"
          onDragStart={(e) => {
            const hit = cardIndex(e.target);
            if (!hit) return;
            setDragFrom(hit.i);
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', String(hit.i));
          }}
          onDragOver={(e) => {
            if (dragFrom < 0) return;
            e.preventDefault();
            const hit = cardIndex(e.target);
            if (!hit) { setDrop(null); return; }
            const r = hit.card.getBoundingClientRect();
            setDrop({ i: hit.i, before: e.clientX < r.left + r.width / 2 });
          }}
          onDrop={(e) => {
            if (dragFrom < 0) return;
            e.preventDefault();
            let to = last;
            if (drop) {
              const pos = drop.before ? drop.i : drop.i + 1;
              to = pos > dragFrom ? pos - 1 : pos;
            }
            const from = dragFrom;
            endDrag();
            onMove(from, to);
          }}
          onDragEnd={endDrag}
        >
          {pattern.bars.map((bar, i) => (
            <ArrangeCard
              key={i}
              bar={bar}
              i={i}
              last={last}
              beats={pattern.beats}
              spb={pattern.spb}
              drop={drop && drop.i === i ? (drop.before ? 'before' : 'after') : null}
              dragging={dragFrom === i}
              onMove={onMove}
              onDup={onDup}
              onDel={onDel}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

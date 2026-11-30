import { clsx } from 'clsx';
import { useI18n } from '../../i18n/I18nProvider';
import { PanelLeftClose } from 'lucide-react';
import type { IPatternListProps } from './editor.types';

export function PatternList({ items, activeId, onSelect, onNew, onDuplicate, onHide }: IPatternListProps) {
  const { t } = useI18n();

  return (
    <aside className="pe-side">
      <div className="pe-side-head">
        <h2>{t('editor.patterns')}</h2>
        <button className="icon-btn" title={t('editor.hideSidebar')} onClick={onHide}><PanelLeftClose className="ico" strokeWidth={1.75} /></button>
      </div>
      <div className="pe-list">
        {items.map((p) => {
          const bars = p.bars.length > 1 ? t('editor.barsMany', { n: p.bars.length }) : t('editor.barsOne');
          return (
            <button key={p.id} className={clsx('pe-item', { active: p.id === activeId })} onClick={() => onSelect(p)}>
              <span>{p.name}</span>
              <small>{t('editor.listInfo', { beats: p.beats, bars, bpm: p.bpm })}</small>
            </button>
          );
        })}
      </div>
      <div className="pe-side-actions">
        <button onClick={onNew}>{t('editor.new')}</button>
        <button onClick={onDuplicate}>{t('editor.duplicate')}</button>
      </div>
    </aside>
  );
}

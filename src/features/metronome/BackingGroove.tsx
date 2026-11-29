import { useEffect, useMemo, useState } from 'react';
import { engine } from '../../audio/metronome-engine';
import { useI18n } from '../../i18n/I18nProvider';
import { MY_PATTERNS, toGroove } from '../../patterns/pattern-groove';
import { usePatterns } from '../../patterns/pattern-store';
import { GENRES, GROOVES } from './grooves';
import { metronomeSettings } from './metronome-settings';
import { activeClass } from '../../ui/active-class';
import type { IBackingGrooveProps } from './metronome.types';

const CHIPS = [...GENRES, MY_PATTERNS];

export function BackingGroove({ settings, editorOpen }: IBackingGrooveProps) {
  const { t } = useI18n();
  const { items } = usePatterns();
  const [on, setOn] = useState(false);
  const { genre, grooveIdx } = settings;

  const list = useMemo(() => {
    const all = [...GROOVES, ...items.map((p) => toGroove(p))];
    return all.filter((g) => genre === 'All' || g.genre === genre);
  }, [items, genre]);
  const idx = grooveIdx < list.length ? grooveIdx : 0;
  const current = list[idx];

  useEffect(() => {
    if (!editorOpen) engine.setGroove(on && current ? current : null);
  }, [on, current, editorOpen]);

  const label = (name: string) => (name === 'All' ? t('groove.all') : name === MY_PATTERNS ? t('groove.mine') : name);
  const step = (dir: number) => {
    const n = list.length;
    if (n) metronomeSettings.setGrooveIdx((idx + dir + n) % n);
  };

  return (
    <div className="tool">
      <div className="toggle-row">
        <h3>{t('metro.backingGroove')}</h3>
        <label className="switch"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} /><span /></label>
      </div>
      <div className={'groove-box' + (on ? '' : ' off')}>
        <div className="chips">
          {CHIPS.map((name) => (
            <button key={name} className={activeClass(genre === name)} onClick={() => { metronomeSettings.setGenre(name); setOn(true); }}>{label(name)}</button>
          ))}
        </div>
        <div className="player">
          <button aria-label={t('metro.previous')} onClick={() => step(-1)}>⏮</button>
          <span>{current ? `${current.name} · ${label(current.genre)}` : genre === MY_PATTERNS ? t('groove.none') : '–'}</span>
          <button aria-label={t('metro.next')} onClick={() => step(1)}>⏭</button>
        </div>
      </div>
    </div>
  );
}

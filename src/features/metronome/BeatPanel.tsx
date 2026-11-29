import { useEffect, useRef } from 'react';
import { engine } from '../../audio/metronome-engine';
import { useI18n } from '../../i18n/I18nProvider';
import { metronomeSettings } from './metronome-settings';
import { activeClass } from '../../ui/active-class';
import { useLatest } from '../../hooks/useLatest';
import type { ITick } from '../../audio/audio.types';
import type { IMetronomeSettings } from './metronome.types';

export function BeatPanel({ settings }: { settings: IMetronomeSettings }) {
  const { t } = useI18n();
  const beatsRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const tRef = useLatest(t);

  useEffect(() => {
    const queue: ITick[] = [];
    const beatEls = () => (beatsRef.current ? [...beatsRef.current.children] : []);
    engine.onTick = (tick) => queue.push(tick);
    const unsubscribe = engine.subscribe(() => {
      if (engine.running) return;
      queue.length = 0;
      beatEls().forEach((el) => { el.classList.remove('on'); el.querySelectorAll('.subs i').forEach((d) => d.classList.remove('on')); });
    });
    let raf = 0;
    const draw = () => {
      const ctx = engine.ctx;
      if (engine.running && ctx) {
        const now = ctx.currentTime;
        let cur: ITick | null = null;
        while (queue.length && queue[0].time <= now) cur = queue.shift() ?? null;
        if (cur) {
          const tick = cur;
          beatEls().forEach((el, i) => {
            el.classList.toggle('on', i === tick.beat && !tick.muted);
            el.querySelectorAll('.subs i').forEach((d, j) => d.classList.toggle('on', i === tick.beat && j === tick.sub));
          });
          if (barRef.current) barRef.current.textContent = tRef.current('metro.barNum', { n: tick.bar + 1 }) + (tick.muted ? tRef.current('metro.muted') : '');
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      engine.onTick = null;
      unsubscribe();
      cancelAnimationFrame(raf);
    };
  }, [tRef]);

  const { view, beats, sub, beatStates } = settings;

  return (
    <>
      <div className="view-toggle">
        <button className={activeClass(view === 'bars')} onClick={() => metronomeSettings.setView('bars')}>{t('metro.bars')}</button>
        <button className={activeClass(view === 'numbers')} onClick={() => metronomeSettings.setView('numbers')}>{t('metro.numbers')}</button>
      </div>

      <div className={'beat-panel' + (view === 'numbers' ? ' numbers' : '')}>
        <div className="beats" ref={beatsRef}>
          {Array.from({ length: beats }, (_, i) => (
            <div key={i} className="beat" data-s={beatStates[i]} onClick={() => metronomeSettings.cycleBeat(i)}>
              {view === 'numbers' ? i + 1 : ''}
              <div className="subs">{sub > 1 && Array.from({ length: sub }, (_, j) => <i key={j} />)}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="bar-info"><span ref={barRef} /></div>
    </>
  );
}

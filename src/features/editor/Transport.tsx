import { useEffect, useRef, useState } from 'react';
import { DIVISIONS, LIMITS } from '../../../shared/pattern-core';
import { useI18n } from '../../i18n/I18nProvider';
import { PlayIcon, StopIcon } from './icons';
import { activeClass } from '../../ui/active-class';
import { useLatest } from '../../hooks/useLatest';
import type { ITransportProps } from './editor.types';

const [MIN_BEATS, MAX_BEATS] = LIMITS.beats;
const BEATS = Array.from({ length: MAX_BEATS - MIN_BEATS + 1 }, (_, i) => MIN_BEATS + i);


export function Transport(props: ITransportProps) {
  const { playing, bpm, beats, spb, loop, clickOn, showNotation, cursorOn, onTogglePlay, onBpm, onBeats, onDivision, onLoop, onClick, onNotation, onCursor } = props;
  const { t } = useI18n();
  const bpmRef = useRef<HTMLInputElement>(null);
  const [bpmText, setBpmText] = useState(String(bpm));
  const [shownBpm, setShownBpm] = useState(bpm);
  const latest = useLatest({ bpm, onBpm });

  if (shownBpm !== bpm) {
    setShownBpm(bpm);
    setBpmText(String(bpm));
  }

  useEffect(() => {
    const el = bpmRef.current;
    if (!el) return;
    const onChange = () => {
      const { bpm: current, onBpm: commit } = latest.current;
      const next = parseInt(el.value, 10) || current;
      setBpmText(String(commit(next)));
    };
    el.addEventListener('change', onChange);
    return () => el.removeEventListener('change', onChange);
  }, [latest]);

  return (
    <div className="pe-transport">
      <button className={'pe-play' + (playing ? ' on' : '')} aria-label={t('editor.playStop')} onClick={onTogglePlay}>
        <PlayIcon className="i-play" />
        <StopIcon className="i-stop" />
      </button>
      <div className="pe-field">
        <label>{t('editor.tempo')}</label>
        <div className="pe-bpm">
          <button onClick={() => onBpm(bpm - 1)}>−</button>
          <input
            ref={bpmRef}
            type="number"
            min={LIMITS.bpm[0]}
            max={LIMITS.bpm[1]}
            value={bpmText}
            onChange={(e) => setBpmText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          />
          <button onClick={() => onBpm(bpm + 1)}>+</button>
        </div>
      </div>
      <div className="pe-field">
        <label>{t('editor.beatsPerBar')}</label>
        <select value={beats} onChange={(e) => onBeats(+e.target.value)}>
          {BEATS.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>
      <div className="pe-field">
        <label>{t('editor.division')}</label>
        <div className="pills small">
          {DIVISIONS.map((d) => <button key={d.spb} className={activeClass(d.spb === spb)} onClick={() => onDivision(d.spb)}>{t(`division.${d.spb}`)}</button>)}
        </div>
      </div>
      <div className="pe-field">
        <label>{t('editor.playback')}</label>
        <div className="pills small">
          <button className={activeClass(loop)} onClick={onLoop}>{t('editor.loop')}</button>
          <button className={activeClass(clickOn)} onClick={onClick}>{t('editor.click')}</button>
        </div>
      </div>
      <div className="pe-field">
        <label>{t('editor.view')}</label>
        <div className="pills small">
          <button className={activeClass(showNotation)} onClick={onNotation}>{t('editor.notation')}</button>
          <button className={activeClass(cursorOn)} onClick={onCursor}>{t('editor.cursor')}</button>
        </div>
      </div>
    </div>
  );
}

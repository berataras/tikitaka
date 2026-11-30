import { useEffect, useRef, useState } from 'react';
import { DIVISIONS, LIMITS } from '../../../shared/pattern-core';
import { useI18n } from '../../i18n/I18nProvider';
import { CountInIcon } from './icons';
import { RampPopover } from './RampPopover';
import { clsx } from 'clsx';
import { useLatest } from '../../hooks/useLatest';
import { Minus, Play, Plus, Repeat, Square } from 'lucide-react';
import type { ITransportProps } from './editor.types';

const [MIN_BEATS, MAX_BEATS] = LIMITS.beats;
const BEATS = Array.from({ length: MAX_BEATS - MIN_BEATS + 1 }, (_, i) => MIN_BEATS + i);


export function Transport(props: ITransportProps) {
  const { playing, countdown, countIn, barLoop, barLoopDisabled, ramp, rampPlan, tempoLocked, bpm, beats, spb, loop, clickOn, showNotation, cursorOn, onTogglePlay, onCountIn, onBarLoop, onRamp, onBpm, onBeats, onDivision, onLoop, onClick, onNotation, onCursor } = props;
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
      <button className={clsx('pe-play', { on: playing, counting: countdown > 0 })} aria-label={t('editor.playStop')} onClick={onTogglePlay}>
        {countdown > 0 ? <span className="pe-count-num" aria-live="assertive">{countdown}</span> : <><Play className="i-play" fill="currentColor" strokeWidth={1.5} /><Square className="i-stop" fill="currentColor" strokeWidth={1.5} /></>}
      </button>
      <div className="pe-field">
        <label>{t('editor.tempo')}</label>
        <div className="pe-bpm">
          <button disabled={tempoLocked} onClick={() => onBpm(bpm - 1)}><Minus size={16} strokeWidth={2.5} /></button>
          <input
            ref={bpmRef}
            type="number"
            min={LIMITS.bpm[0]}
            max={LIMITS.bpm[1]}
            value={bpmText}
            readOnly={tempoLocked}
            onChange={(e) => setBpmText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          />
          <button disabled={tempoLocked} onClick={() => onBpm(bpm + 1)}><Plus size={16} strokeWidth={2.5} /></button>
        </div>
      </div>
      <div className="pe-field">
        <label>{t('editor.beatsPerBar')}</label>
        <span className="pe-select">
          <select value={beats} onChange={(e) => onBeats(+e.target.value)}>
            {BEATS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </span>
      </div>
      <div className="pe-field">
        <label>{t('editor.division')}</label>
        <span className="pe-select">
          <select
            value={spb}
            onChange={(e) => {
              const d = DIVISIONS.find((x) => String(x.spb) === e.target.value);
              if (d) onDivision(d.spb);
            }}
          >
            {DIVISIONS.map((d) => <option key={d.spb} value={d.spb}>{t(`division.${d.spb}`)}</option>)}
          </select>
        </span>
      </div>
      <div className="pe-field">
        <label>{t('editor.playback')}</label>
        <div className="pills small">
          <button className={clsx({ active: loop })} onClick={onLoop}>{t('editor.loop')}</button>
          <button className={clsx({ active: clickOn })} onClick={onClick}>{t('editor.click')}</button>
          <button className={clsx('pe-icon-pill', { active: countIn })} title={t('editor.countIn')} aria-label={t('editor.countIn')} aria-pressed={countIn} onClick={onCountIn}>
            <CountInIcon />
          </button>
          <button
            className={clsx('pe-icon-pill', { active: barLoop })}
            title={t(barLoopDisabled ? 'editor.barLoopNeedsNotation' : 'editor.barLoop')}
            aria-label={t('editor.barLoop')}
            aria-pressed={barLoop}
            disabled={barLoopDisabled}
            onClick={onBarLoop}
          >
            <Repeat className="ico" strokeWidth={1.75} />
          </button>
          <RampPopover ramp={ramp} plan={rampPlan} disabled={!loop} onChange={onRamp} />
        </div>
      </div>
      <div className="pe-field">
        <label>{t('editor.view')}</label>
        <div className="pills small">
          <button className={clsx({ active: showNotation })} onClick={onNotation}>{t('editor.notation')}</button>
          <button className={clsx({ active: cursorOn })} onClick={onCursor}>{t('editor.cursor')}</button>
        </div>
      </div>
    </div>
  );
}

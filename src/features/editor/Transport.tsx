import { useCallback, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { DIVISIONS, LIMITS } from '../../../shared/pattern-core';
import { useI18n } from '../../i18n/I18nProvider';
import { CountInIcon, MetronomeIcon } from './icons';
import { RampPopover } from './RampPopover';
import { clsx } from 'clsx';
import { useLatest } from '../../hooks/useLatest';
import { LocateFixed, Minus, Music, Play, Plus, Repeat, Settings, Square, TextCursor, X } from 'lucide-react';
import type { ITransportProps } from './editor.types';

const [MIN_BEATS, MAX_BEATS] = LIMITS.beats;
const BEATS = Array.from({ length: MAX_BEATS - MIN_BEATS + 1 }, (_, i) => MIN_BEATS + i);

export function Transport(props: ITransportProps) {
  const { playing, countdown, countIn, barLoop, barLoopDisabled, ramp, rampPlan, tempoLocked, bpm, beats, spb, loop, clickOn, showNotation, cursorOn, follow, compact, actions, optionsOpen, onTogglePlay, onCountIn, onBarLoop, onRamp, onBpm, onBeats, onDivision, onLoop, onClick, onNotation, onCursor, onFollow, onOptions } = props;
  const { t } = useI18n();
  const [bpmText, setBpmText] = useState(String(bpm));
  const [shownBpm, setShownBpm] = useState(bpm);
  const latest = useLatest({ bpm, onBpm });

  if (shownBpm !== bpm) {
    setShownBpm(bpm);
    setBpmText(String(bpm));
  }

  const bpmRef = useCallback((el: HTMLInputElement | null) => {
    if (!el) return;
    const onChange = () => {
      const { bpm: current, onBpm: commit } = latest.current;
      const next = parseInt(el.value, 10) || current;
      setBpmText(String(commit(next)));
    };
    el.addEventListener('change', onChange);
    return () => el.removeEventListener('change', onChange);
  }, [latest]);

  const play = (
    <button className={clsx('pe-play', { on: playing, counting: countdown > 0 })} aria-label={t('editor.playStop')} onClick={onTogglePlay}>
      {countdown > 0 ? <span className="pe-count-num" aria-live="assertive">{countdown}</span> : <><Play className="i-play" fill="currentColor" strokeWidth={1.5} /><Square className="i-stop" fill="currentColor" strokeWidth={1.5} /></>}
    </button>
  );

  const tempo = (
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
  );

  const meter = (
    <>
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
    </>
  );

  const playback = (
    <div className="pe-field">
      <label>{t('editor.playback')}</label>
      <div className="pills small">
        <button className={clsx({ active: loop })} onClick={onLoop}>{t('editor.loop')}</button>
        <button className={clsx('pe-icon-pill', { active: clickOn })} title={t('editor.click')} aria-label={t('editor.click')} aria-pressed={clickOn} onClick={onClick}>
          <MetronomeIcon />
        </button>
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
        <button className={clsx('pe-icon-pill', { active: follow })} title={t('editor.followTitle')} aria-label={t('editor.follow')} aria-pressed={follow} onClick={onFollow}>
          <LocateFixed className="ico" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );

  const view = (
    <div className="pe-field">
      <label>{t('editor.view')}</label>
      <div className="pills small">
        <button className={clsx('pe-icon-pill', { active: showNotation })} title={t('editor.notation')} aria-label={t('editor.notation')} aria-pressed={showNotation} onClick={onNotation}>
          <Music className="ico" strokeWidth={1.75} />
        </button>
        <button className={clsx('pe-icon-pill', { active: cursorOn })} title={t('editor.cursor')} aria-label={t('editor.cursor')} aria-pressed={cursorOn} onClick={onCursor}>
          <TextCursor className="ico" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );

  if (compact) {
    return (
      <div className="pe-transport compact">
        {play}
        {actions}
        <button className="pe-icon-pill pe-more" title={t('editor.moreOptions')} aria-label={t('editor.moreOptions')} onClick={() => onOptions(true)}>
          <Settings className="ico" strokeWidth={1.75} />
        </button>
        <Dialog.Root open={optionsOpen} onOpenChange={onOptions}>
          <Dialog.Portal>
            <Dialog.Backdrop className="overlay-backdrop" />
            <Dialog.Popup className="settings settings-sheet pe-sheet">
              <div className="settings-head">
                <Dialog.Title render={<h2 />}>{t('editor.options')}</Dialog.Title>
                <button className="icon-btn" aria-label={t('editor.closeOptions')} title={t('editor.closeOptions')} onClick={() => onOptions(false)}><X className="ico" strokeWidth={1.75} /></button>
              </div>
              {tempo}
              <div className="pe-sheet-row">{meter}</div>
              {playback}
              {view}
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    );
  }

  return (
    <div className="pe-transport">
      {play}
      {tempo}
      {meter}
      {playback}
      {view}
    </div>
  );
}

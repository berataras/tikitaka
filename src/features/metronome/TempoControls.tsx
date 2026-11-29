import { useEffect, useRef } from 'react';
import { LIMITS } from '../../../shared/pattern-core';
import { useI18n } from '../../i18n/I18nProvider';
import { metronomeSettings } from './metronome-settings';
import type { ITempoControlsProps } from './metronome.types';

const TEMPO_NAMES: [number, string][] = [
  [40, 'Grave'], [60, 'Largo'], [66, 'Larghetto'], [76, 'Adagio'], [108, 'Andante'],
  [120, 'Moderato'], [156, 'Allegro'], [176, 'Vivace'], [200, 'Presto'], [Infinity, 'Prestissimo'],
];
const tempoName = (b: number) => (TEMPO_NAMES.find(([max]) => b < max) ?? TEMPO_NAMES[TEMPO_NAMES.length - 1])[1];
const STEPS = [-10, -5, -1, 1, 5, 10];

export function TempoControls({ bpm, onTap, tapRef }: ITempoControlsProps) {
  const { t } = useI18n();
  const valueRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (valueRef.current) valueRef.current.textContent = String(bpm);
  }, [bpm]);

  function commit() {
    const el = valueRef.current;
    if (!el) return;
    const n = parseInt(el.textContent ?? '', 10);
    el.textContent = String(metronomeSettings.setBpm(isNaN(n) ? bpm : n));
  }

  const stepButton = (step: number) => (
    <button key={step} onClick={() => metronomeSettings.setBpm(bpm + step)}>{step > 0 ? `+${step}` : step}</button>
  );

  return (
    <>
      <div
        className="bpm-value"
        ref={valueRef}
        contentEditable
        suppressContentEditableWarning
        spellCheck={false}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
          e.stopPropagation();
        }}
        onBlur={commit}
      />
      <div className="tempo-name">{tempoName(bpm)}</div>

      <input type="range" id="bpmSlider" min={LIMITS.bpm[0]} max={LIMITS.bpm[1]} value={bpm} onChange={(e) => metronomeSettings.setBpm(+e.target.value)} />

      <div className="steps">
        {STEPS.slice(0, 3).map(stepButton)}
        <button ref={tapRef} className="tap" onClick={onTap}>{t('metro.tap')}</button>
        {STEPS.slice(3).map(stepButton)}
      </div>
    </>
  );
}

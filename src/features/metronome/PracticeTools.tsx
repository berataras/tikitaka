import { LIMITS } from '../../../shared/pattern-core';
import { useI18n } from '../../i18n/I18nProvider';
import type { IPracticeToolsProps, ITrainerField } from './metronome.types';

const TEMPO_FIELDS: ITrainerField[] = [
  { field: 'ttStart', label: 'metro.start', min: LIMITS.bpm[0], max: LIMITS.bpm[1] },
  { field: 'ttEnd', label: 'metro.target', min: LIMITS.bpm[0], max: LIMITS.bpm[1] },
  { field: 'ttStep', label: 'metro.step', min: 1, max: 50 },
  { field: 'ttBars', label: 'metro.everyBars', min: 1, max: 64 },
];
const GAP_FIELDS: ITrainerField[] = [
  { field: 'gapPlay', label: 'metro.playBars', min: 1, max: 32 },
  { field: 'gapMute', label: 'metro.muteBars', min: 1, max: 32 },
];

export function PracticeTools({ trainer, onChange }: IPracticeToolsProps) {
  const { t } = useI18n();

  const fields = (list: ITrainerField[]) => (
    <div className="fields">
      {list.map(({ field, label, min, max }) => (
        <label key={field}>
          <span>{t(label)}</span>
          <input type="number" value={trainer[field]} min={min} max={max} onChange={(e) => onChange({ [field]: e.target.value })} />
        </label>
      ))}
    </div>
  );

  return (
    <>
      <div className="tool">
        <div className="toggle-row">
          <h3>{t('metro.tempoTrainer')}</h3>
          <label className="switch"><input type="checkbox" checked={trainer.ttOn} onChange={(e) => onChange({ ttOn: e.target.checked })} /><span /></label>
        </div>
        {fields(TEMPO_FIELDS)}
      </div>

      <div className="tool">
        <div className="toggle-row">
          <h3>{t('metro.gapTrainer')}</h3>
          <label className="switch"><input type="checkbox" checked={trainer.gapOn} onChange={(e) => onChange({ gapOn: e.target.checked })} /><span /></label>
        </div>
        {fields(GAP_FIELDS)}
      </div>
    </>
  );
}

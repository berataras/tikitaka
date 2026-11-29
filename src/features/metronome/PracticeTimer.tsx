import { useI18n } from '../../i18n/I18nProvider';
import { activeClass } from '../../ui/active-class';
import type { usePracticeTimer } from './usePracticeTimer';

const MINUTES = [1, 3, 5, 10];

export function PracticeTimer({ timer }: { timer: ReturnType<typeof usePracticeTimer> }) {
  const { t } = useI18n();

  return (
    <div className="tool">
      <div className="toggle-row">
        <h3><span>{t('metro.practiceTimer')}</span> <span className="timer-readout">{timer.readout}</span></h3>
        <label className="switch"><input type="checkbox" checked={timer.on} onChange={(e) => timer.toggle(e.target.checked)} /><span /></label>
      </div>
      <div className="pills">
        {MINUTES.map((m) => (
          <button key={m} className={activeClass(timer.pick === m)} onClick={() => timer.choose(m)}>{t('metro.minutes', { n: m })}</button>
        ))}
      </div>
    </div>
  );
}

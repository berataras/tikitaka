import { useI18n } from '../../i18n/I18nProvider';
import { metronomeSettings } from './metronome-settings';
import { activeClass } from '../../ui/active-class';
import type { TKey } from '../../i18n/i18n.types';
import type { TSound } from '../../audio/audio.types';
import type { IMetronomeSettings } from './metronome.types';

const BEATS = [1, 2, 3, 4, 5, 6, 7, 8];
const SUBS = [1, 2, 3, 4];
const SOUNDS: { value: TSound; label: TKey }[] = [
  { value: 'click', label: 'metro.classicClick' },
  { value: 'wood', label: 'metro.woodblock' },
  { value: 'drums', label: 'metro.drumKit' },
];


export function MetronomeSettings({ settings }: { settings: IMetronomeSettings }) {
  const { t } = useI18n();

  return (
    <>
      <h2>{t('metro.settings')}</h2>

      <h3>{t('metro.beats')}</h3>
      <div className="squares">
        {BEATS.map((n) => <button key={n} className={activeClass(settings.beats === n)} onClick={() => metronomeSettings.setBeats(n)}>{n}</button>)}
      </div>

      <h3>{t('metro.subdivision')}</h3>
      <div className="squares">
        {SUBS.map((n) => <button key={n} className={activeClass(settings.sub === n)} onClick={() => metronomeSettings.setSub(n)}>{n}</button>)}
      </div>

      <h3>{t('metro.soundStyle')}</h3>
      <div className="pills">
        {SOUNDS.map((s) => <button key={s.value} className={activeClass(settings.sound === s.value)} onClick={() => metronomeSettings.setSound(s.value)}>{t(s.label)}</button>)}
      </div>

      <h3>{t('metro.volume')}</h3>
      <input type="range" min="0" max="100" value={settings.volume} onChange={(e) => metronomeSettings.setVolume(+e.target.value)} />
    </>
  );
}

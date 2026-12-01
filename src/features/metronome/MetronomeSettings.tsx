import { useI18n } from '../../i18n/I18nProvider';
import { metronomeSettings } from './metronome-settings';
import { X } from 'lucide-react';
import type { TKey } from '../../i18n/i18n.types';
import type { TSound } from '../../audio/audio.types';
import type { IMetronomeSettingsProps, TBeatView } from './metronome.types';

const BEATS = [1, 2, 3, 4, 5, 6, 7, 8];
const SUBS = [1, 2, 3, 4];
const SOUNDS: { value: TSound; label: TKey }[] = [
  { value: 'click', label: 'metro.classicClick' },
  { value: 'click-loud', label: 'metro.clickLoud' },
  { value: 'wood', label: 'metro.woodblock' },
  { value: 'wood-loud', label: 'metro.woodLoud' },
  { value: 'drums', label: 'metro.drumKit' },
];
const VIEWS: { value: TBeatView; label: TKey }[] = [
  { value: 'bars', label: 'metro.bars' },
  { value: 'numbers', label: 'metro.numbers' },
];

export function MetronomeSettings({ settings, onClose }: IMetronomeSettingsProps) {
  const { t } = useI18n();

  return (
    <>
      <div className="settings-head">
        <h2>{t('metro.settings')}</h2>
        {onClose && <button className="icon-btn" aria-label={t('metro.closeSettings')} title={t('metro.closeSettings')} onClick={onClose}><X className="ico" strokeWidth={1.75} /></button>}
      </div>

      <div className="select-row">
        <label className="select-field">
          {t('metro.beats')}
          <span className="pe-select">
            <select value={settings.beats} onChange={(e) => metronomeSettings.setBeats(+e.target.value)}>
              {BEATS.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </span>
        </label>
        <label className="select-field">
          {t('metro.subdivision')}
          <span className="pe-select">
            <select value={settings.sub} onChange={(e) => metronomeSettings.setSub(+e.target.value)}>
              {SUBS.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </span>
        </label>
      </div>

      <div className="select-row">
        <label className="select-field">
          {t('metro.soundStyle')}
          <span className="pe-select">
            <select
              value={settings.sound}
              onChange={(e) => {
                const sound = SOUNDS.find((s) => s.value === e.target.value);
                if (sound) metronomeSettings.setSound(sound.value);
              }}
            >
              {SOUNDS.map((s) => <option key={s.value} value={s.value}>{t(s.label)}</option>)}
            </select>
          </span>
        </label>
        <label className="select-field">
          {t('metro.beatView')}
          <span className="pe-select">
            <select
              value={settings.view}
              onChange={(e) => {
                const view = VIEWS.find((v) => v.value === e.target.value);
                if (view) metronomeSettings.setView(view.value);
              }}
            >
              {VIEWS.map((v) => <option key={v.value} value={v.value}>{t(v.label)}</option>)}
            </select>
          </span>
        </label>
      </div>

      <h3>{t('metro.volume')}</h3>
      <input type="range" min="0" max="100" value={settings.volume} onChange={(e) => metronomeSettings.setVolume(+e.target.value)} />
    </>
  );
}

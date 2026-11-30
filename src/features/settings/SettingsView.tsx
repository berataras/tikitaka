import { useI18n } from '../../i18n/I18nProvider';
import { AgentsPanel } from './AgentsPanel';
import { AccountPanel } from './AccountPanel';
import { WebAgentsPanel } from './WebAgentsPanel';
import { clsx } from 'clsx';
import type { TLang } from '../../i18n/i18n.types';

const platform = window.tikitaka;

const LANGS: { value: TLang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'tr', label: 'Türkçe' },
];

export function SettingsView({ open }: { open: boolean }) {
  const { t, lang, setLang } = useI18n();

  return (
    <section className="settings-view" hidden={!open}>
      <div className="settings-inner">
        <h1 className="settings-title">{t('settings.title')}</h1>

        <AccountPanel />

        <div className="settings-card">
          <h2>{t('settings.language')}</h2>
          <p className="hint">{t('settings.languageHint')}</p>
          <div className="pills">
            {LANGS.map((l) => (
              <button key={l.value} className={clsx({ active: l.value === lang })} onClick={() => setLang(l.value)}>{l.label}</button>
            ))}
          </div>
        </div>

        {platform.platform === 'desktop'
          ? <AgentsPanel api={platform.agents} open={open} />
          : <WebAgentsPanel api={platform.tokens} open={open} />}
      </div>
    </section>
  );
}

import { useEffect, useState } from 'react';
import { useI18n } from './i18n/I18nProvider';
import { MetronomeView } from './features/metronome/MetronomeView';
import { EditorView } from './features/editor/EditorView';
import { SettingsView } from './features/settings/SettingsView';
import { SyncBar } from './features/settings/SyncBar';
import { AccountView } from './features/account/AccountView';
import { Avatar } from './features/account/Avatar';
import { useAccount, useAccountLoaded } from './account/account-store';
import { clsx } from 'clsx';
import type { TView } from './app.types';

const ORDER: TView[] = ['metronome', 'editor', 'settings', 'account'];
const VIEW_KEY = 'tikitaka-view';

const isView = (v: unknown): v is TView => ORDER.some((o) => o === v);

function readView(): TView {
  try {
    const saved = sessionStorage.getItem(VIEW_KEY);
    return isView(saved) ? saved : 'metronome';
  } catch {
    return 'metronome';
  }
}

export function App() {
  const { t } = useI18n();
  const [view, setView] = useState(readView);
  const { user } = useAccount();
  const loaded = useAccountLoaded();

  useEffect(() => {
    try { sessionStorage.setItem(VIEW_KEY, view); } catch {}
  }, [view]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target instanceof HTMLButtonElement) e.preventDefault();
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      const next = ORDER[Number(e.key) - 1];
      if (!next) return;
      e.preventDefault();
      setView(next);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <div className="drag-bar" />
      <SyncBar />
      <nav className="app-tabs">
        {ORDER.map((v) => {
          if (v !== 'account') return <button key={v} className={clsx({ active: v === view })} onClick={() => setView(v)}>{t(`tabs.${v}`)}</button>;
          if (!loaded) return null;
          if (!user) return <button key={v} className={clsx({ active: v === view })} onClick={() => setView(v)}>{t('tabs.signIn')}</button>;
          return (
            <button key={v} className={clsx('avatar-tab', { active: v === view })} aria-label={t('tabs.account')} title={user.username} onClick={() => setView(v)}>
              <Avatar user={user} />
            </button>
          );
        })}
      </nav>
      <MetronomeView view={view} onOpenEditor={() => setView('editor')} />
      <EditorView open={view === 'editor'} />
      <SettingsView open={view === 'settings'} />
      <AccountView open={view === 'account'} />
    </>
  );
}

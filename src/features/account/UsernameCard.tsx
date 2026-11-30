import { useState } from 'react';
import type { FormEvent } from 'react';
import { accountStore } from '../../account/account-store';
import { useI18n } from '../../i18n/I18nProvider';
import type { TUsernameError } from '../../../shared/account.types';
import type { TKey } from '../../i18n/i18n.types';

const USERNAME = /^[a-z0-9][a-z0-9_-]{2,19}$/;

const ERROR_KEYS: Record<TUsernameError, TKey> = {
  invalid: 'username.invalid',
  taken: 'username.taken',
  offline: 'username.offline',
  failed: 'username.failed',
};

export function UsernameCard({ username }: { username: string }) {
  const { t } = useI18n();
  const [value, setValue] = useState(username);
  const [base, setBase] = useState(username);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TUsernameError | null>(null);
  const [saved, setSaved] = useState(false);

  if (username !== base) {
    setBase(username);
    if (value === base) setValue(username);
  }

  const valid = USERNAME.test(value);
  const changed = value !== username;

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!changed) return;
    if (!valid) { setError('invalid'); return; }
    setBusy(true);
    const result = await accountStore.updateUsername(value).catch((): TUsernameError => 'failed');
    setBusy(false);
    setError(result);
    setSaved(result === null);
  }

  function edit(next: string) {
    setValue(next.toLowerCase().replace(/\s/g, ''));
    setError(null);
    setSaved(false);
  }

  return (
    <div className="settings-card">
      <h2>{t('username.title')}</h2>
      <p className="hint">{t('username.hint')}</p>
      <form className="username-form" onSubmit={save}>
        <label className="username-field">
          <span>@</span>
          <input
            value={value}
            maxLength={20}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            aria-label={t('username.title')}
            aria-invalid={error !== null}
            onChange={(e) => edit(e.target.value)}
          />
        </label>
        <button className="open-btn" type="submit" disabled={busy || !changed}>{t('username.save')}</button>
      </form>
      {error && <p className="username-msg bad" role="alert">{t(ERROR_KEYS[error])}</p>}
      {saved && <p className="username-msg">{t('username.saved')}</p>}
    </div>
  );
}

import { useState } from 'react';
import { accountStore, useAccount } from '../../account/account-store';
import { useI18n } from '../../i18n/I18nProvider';
import type { TSyncState } from '../../../shared/account.types';
import type { TKey } from '../../i18n/i18n.types';

const SYNC_KEYS: Record<TSyncState, TKey> = {
  online: 'account.sync.online',
  syncing: 'account.sync.syncing',
  offline: 'account.sync.offline',
};

export function AccountPanel() {
  const { t } = useI18n();
  const { user, sync, pending } = useAccount();
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try { await fn(); } catch (err) {
      console.error('account', err);
      alert(t('account.error'));
    }
    setBusy(false);
  }

  function signOut() {
    if (pending > 0 && !confirm(t('account.unsentWarning', { n: pending }))) return;
    run(accountStore.signOut);
  }

  function deleteAccount() {
    if (!confirm(t('account.deleteConfirm'))) return;
    run(accountStore.deleteAccount);
  }

  if (!user) {
    return (
      <div className="settings-card">
        <h2>{t('account.title')}</h2>
        <p className="hint">{t('account.signInHint')}</p>
        <div className="account-actions">
          <button className="open-btn" disabled={busy} onClick={() => run(accountStore.signIn)}>{t('account.signIn')}</button>
          {busy && <span className="account-wait">{t('account.waiting')}</span>}
        </div>
      </div>
    );
  }

  return (
    <div className="settings-card">
      <h2>{t('account.title')}</h2>
      <div className="account-row">
        <div className="account-who">
          <b>{user.name || user.email}</b>
          {user.name && <span>{user.email}</span>}
        </div>
        <span className={sync === 'offline' ? 'account-sync bad' : 'account-sync'}>{t(SYNC_KEYS[sync], { n: pending })}</span>
      </div>
      <div className="account-actions">
        <button disabled={busy} onClick={signOut}>{t('account.signOut')}</button>
        <button className="danger-btn" disabled={busy} onClick={deleteAccount}>{t('account.delete')}</button>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { accountStore, useAccount } from '../../account/account-store';
import { useI18n } from '../../i18n/I18nProvider';
import { Avatar } from './Avatar';
import { SignInCard } from './SignInCard';
import { UsernameCard } from './UsernameCard';
import type { TSyncState } from '../../../shared/account.types';
import type { TKey } from '../../i18n/i18n.types';

const SYNC_KEYS: Record<TSyncState, TKey> = {
  online: 'account.sync.online',
  syncing: 'account.sync.syncing',
  offline: 'account.sync.offline',
};

export function AccountView({ open }: { open: boolean }) {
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
      <section className="settings-view account-view" hidden={!open}>
        <div className="auth-wrap"><SignInCard /></div>
      </section>
    );
  }

  return (
    <section className="settings-view account-view" hidden={!open}>
      <div className="settings-inner">
        <h1 className="settings-title">{t('account.title')}</h1>

        <div className="settings-card account-profile">
          <Avatar user={user} className="avatar-lg" />
          <div className="account-who">
            <b>{user.name || user.email}</b>
            {user.name && <span>{user.email}</span>}
          </div>
          <span className={sync === 'offline' ? 'account-sync bad' : 'account-sync'}>{t(SYNC_KEYS[sync], { n: pending })}</span>
        </div>

        <UsernameCard username={user.username} />

        <div className="settings-card">
          <div className="account-actions">
            <button disabled={busy} onClick={signOut}>{t('account.signOut')}</button>
            <button className="danger-btn" disabled={busy} onClick={deleteAccount}>{t('account.delete')}</button>
          </div>
        </div>
      </div>
    </section>
  );
}

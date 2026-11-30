import { useAccount } from '../../account/account-store';
import { useI18n } from '../../i18n/I18nProvider';

export function SyncBar() {
  const { t } = useI18n();
  const { user, sync, pending } = useAccount();
  if (!user || sync !== 'offline') return null;
  return <div className="sync-bar" role="status">{t('account.offlineBar', { n: pending })}</div>;
}

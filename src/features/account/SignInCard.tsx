import { useState } from 'react';
import { accountStore } from '../../account/account-store';
import { useI18n } from '../../i18n/I18nProvider';
import { AppleIcon, GoogleIcon } from '../editor/icons';
import logo from '../../logo.svg';
import type { TKey } from '../../i18n/i18n.types';
import type { TSignInProvider } from '../../../shared/account.types';

const SITE = 'https://usetikitaka.com';
const MARK = '\u0001';
const LINKS: Record<string, { href: string; label: TKey }> = {
  terms: { href: `${SITE}/terms`, label: 'signIn.terms' },
  privacy: { href: `${SITE}/privacy`, label: 'signIn.privacy' },
};

export function SignInCard() {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signIn(provider: TSignInProvider) {
    setBusy(true);
    setFailed(false);
    try {
      await accountStore.signIn(provider);
    } catch (err) {
      console.error('account', err);
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <div className="auth-card">
      <img className="auth-logo" src={logo} alt="" />
      <h1>{t('signIn.title')}</h1>
      <p>{t('signIn.text')}</p>
      <div className="auth-buttons">
        <button className="auth-google" disabled={busy} onClick={() => signIn('google')}>
          <GoogleIcon />
          {t('signIn.google')}
        </button>
        <button className="auth-apple" disabled={busy} onClick={() => signIn('apple')}>
          <AppleIcon />
          {t('signIn.apple')}
        </button>
      </div>
      {busy && <p className="auth-wait">{t('account.waiting')}</p>}
      {failed && <p className="auth-error" role="alert">{t('signIn.failed')}</p>}
      <p className="auth-legal">
        {t('signIn.legal', { terms: `${MARK}terms${MARK}`, privacy: `${MARK}privacy${MARK}` }).split(MARK).map((part, i) => {
          const link = i % 2 === 1 ? LINKS[part] : undefined;
          return link
            ? <a key={i} href={link.href} target="_blank" rel="noopener noreferrer">{t(link.label)}</a>
            : part;
        })}
      </p>
    </div>
  );
}

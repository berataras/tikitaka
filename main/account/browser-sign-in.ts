import crypto from 'node:crypto';
import http from 'node:http';
import { shell } from 'electron';
import { CodedError } from '../../shared/errors';
import type { TSignInProvider } from '../../shared/account.types';

const TIMEOUT_MS = 5 * 60 * 1000;

export function waitForBrowserSignIn(apiUrl: string, provider: TSignInProvider) {
  const state = crypto.randomBytes(16).toString('hex');

  return new Promise<string>((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      if (url.pathname !== '/callback') {
        res.writeHead(404).end();
        return;
      }
      const code = url.searchParams.get('code');
      const ok = url.searchParams.get('state') === state && Boolean(code);
      res.writeHead(302, { location: `${apiUrl}/desktop/done${ok ? '' : '?error=1'}` }).end();
      finish(ok && code ? null : new CodedError('sign_in_failed', 'Sign-in did not complete.'), code);
    });

    const timer = setTimeout(() => finish(new CodedError('sign_in_timeout', 'Sign-in timed out.'), null), TIMEOUT_MS);

    function finish(err: Error | null, code: string | null) {
      clearTimeout(timer);
      server.close();
      if (err || !code) reject(err ?? new CodedError('sign_in_failed', 'Sign-in did not complete.'));
      else resolve(code);
    }

    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        finish(new CodedError('sign_in_failed', 'Could not open a local port.'), null);
        return;
      }
      shell.openExternal(`${apiUrl}/desktop/sign-in?port=${address.port}&state=${state}&provider=${provider}`).catch((err: unknown) => {
        finish(err instanceof Error ? err : new CodedError('sign_in_failed', 'Could not open the browser.'), null);
      });
    });
  });
}

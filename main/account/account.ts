import { createAccountRepository } from '../../shared/account-repository';
import { createApiClient } from '../../shared/api-client';
import { createPatternService } from '../../shared/pattern-service';
import { createLocalRepository } from '../patterns/local-repository';
import { createFileCacheStore } from './cache-store';
import { createTokenStore } from './token-store';
import { waitForBrowserSignIn } from './browser-sign-in';
import type { IAccountState, TSignInProvider } from '../../shared/account.types';
import type { IAccountDeps } from './account.types';

const SIGNED_OUT: IAccountState = { user: null, sync: 'online', pending: 0 };

export function createAccount({ dir, apiUrl, current, swap }: IAccountDeps) {
  const tokens = createTokenStore(dir);
  const cache = createFileCacheStore(dir);
  const localRepository = createLocalRepository(dir);
  let token: string | null = null;
  let session: ReturnType<typeof createAccountRepository> | null = null;
  let signingIn: Promise<IAccountState> | null = null;
  const client = createApiClient({ baseUrl: apiUrl, token: () => token });
  const listeners = new Set<(state: IAccountState) => void>();

  const state = () => (session ? session.state() : SIGNED_OUT);
  const emit = () => { const s = state(); listeners.forEach((fn) => fn(s)); };

  async function openSession() {
    const repo = createAccountRepository({
      client,
      store: cache.store,
      onUnauthorized: () => { closeSession().catch((err: unknown) => console.error('account sign-out', err)); },
    });
    const service = createPatternService(repo.repository);
    await service.init();
    repo.onRemote((items) => service.replaceAll(items));
    repo.onState(emit);
    session = repo;
    swap(service);
    emit();
    repo.start().catch(() => {});
    return repo;
  }

  async function closeSession() {
    if (session) session.stop();
    session = null;
    token = null;
    await tokens.clear();
    await cache.clear();
    const local = createPatternService(localRepository);
    await local.init();
    swap(local);
    emit();
  }

  async function restore() {
    token = await tokens.read();
    if (!token) return;
    const repo = await openSession();
    repo.refreshUser().catch(() => {});
  }

  async function runSignIn(provider: TSignInProvider) {
    const code = await waitForBrowserSignIn(apiUrl, provider);
    token = await client.exchangeCode(code);
    try {
      const user = await client.me();
      const local = current().list();
      if (local.length) await client.importPatterns(local);
      await tokens.write(token);
      await cache.clear();
      await localRepository.write([], { kind: 'all' });
      const repo = await openSession();
      await repo.setUser(user);
      return state();
    } catch (err) {
      token = null;
      throw err;
    }
  }

  function signIn(provider: TSignInProvider) {
    if (session) return Promise.resolve(state());
    if (!signingIn) signingIn = runSignIn(provider).finally(() => { signingIn = null; });
    return signingIn;
  }

  async function signOut() {
    if (!session) return state();
    session.stop();
    await client.signOut().catch((err: unknown) => console.error('account revoke', err));
    await closeSession();
    return state();
  }

  async function deleteAccount() {
    if (!session) return state();
    await client.deleteAccount();
    await closeSession();
    return state();
  }

  return {
    state,
    restore,
    signIn,
    signOut,
    deleteAccount,
    updateUsername: async (username: string) => (session ? session.updateUsername(username) : 'failed'),
    refresh: () => {
      if (!session) return;
      session.pull().catch(() => {});
      session.refreshUser().catch(() => {});
    },
    stop: () => { if (session) session.stop(); },
    onChange: (fn: (s: IAccountState) => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
  };
}

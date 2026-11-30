import { createAccountRepository } from '../../shared/account-repository';
import { createApiClient } from '../../shared/api-client';
import { errorCode } from '../../shared/errors';
import { createPatternService } from '../../shared/pattern-service';
import { createBrowserCacheStore } from './web-cache';
import type { IWebApi } from '../../shared/ipc.types';

const SIGN_IN = '/sign-in';
const API_URL = import.meta.env.VITE_API_URL;

const goSignIn = () => { location.replace(SIGN_IN); };

function showError() {
  const root = document.getElementById('root');
  if (!root) return;
  const box = document.createElement('div');
  box.className = 'boot-error';
  box.textContent = 'Tikitaka could not reach the server. Check your connection and reload the page.';
  root.replaceChildren(box);
}

async function boot() {
  document.documentElement.classList.add('platform-web');
  const client = createApiClient({ baseUrl: API_URL });
  let user;
  try {
    user = await client.me();
  } catch (err) {
    if (errorCode(err) === 'unauthorized') { goSignIn(); return; }
    showError();
    return;
  }

  const repo = createAccountRepository({ client, store: createBrowserCacheStore(user.id), onUnauthorized: goSignIn });
  const service = createPatternService(repo.repository);
  await service.init();
  repo.onRemote((items) => service.replaceAll(items));
  await repo.setUser(user);
  await repo.start();
  window.addEventListener('focus', () => { repo.pull().catch(() => {}); });

  const api: IWebApi = {
    platform: 'web',
    patterns: {
      load: () => ({ exists: true, items: service.list() }),
      importLegacy: () => ({ items: service.list() }),
      save: (pattern) => service.save(pattern, { source: 'ui' }),
      remove: (id) => service.remove(id, { source: 'ui' }),
      onChange: (fn) => service.onChange(({ source, items }) => { if (source !== 'ui') fn(items); }),
    },
    account: {
      get: async () => repo.state(),
      signIn: async () => repo.state(),
      signOut: async () => {
        repo.stop();
        await client.signOut();
        goSignIn();
        return repo.state();
      },
      deleteAccount: async () => {
        repo.stop();
        await client.deleteAccount();
        localStorage.clear();
        location.replace('/');
        return repo.state();
      },
      updateUsername: (username) => repo.updateUsername(username),
      onChange: (fn) => repo.onState(fn),
    },
    tokens: {
      mcpUrl: `${API_URL}/mcp`,
      list: () => client.listTokens(),
      create: (name) => client.createToken(name),
      revoke: (id) => client.revokeToken(id),
    },
  };
  window.tikitaka = api;

  const { mount } = await import('../mount');
  mount();
}

boot().catch((err: unknown) => {
  console.error('boot', err);
  showError();
});

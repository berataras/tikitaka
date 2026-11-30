import type { IAccountCache, ICacheStore } from '../../shared/account.types';

const KEY = 'tikitaka-account-cache';

export function createBrowserCacheStore(userId: string): ICacheStore {
  return {
    async read() {
      try {
        const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
        const owner = typeof data === 'object' && data !== null && 'user' in data ? data.user : null;
        const ownerId = typeof owner === 'object' && owner !== null && 'id' in owner ? owner.id : null;
        return ownerId === userId ? data : null;
      } catch {
        return null;
      }
    },
    async write(cache: IAccountCache) {
      try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch {}
    },
  };
}

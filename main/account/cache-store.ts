import fs from 'node:fs/promises';
import path from 'node:path';
import { errorCode } from '../../shared/errors';
import type { IAccountCache, ICacheStore } from '../../shared/account.types';

export function createFileCacheStore(dir: string) {
  const file = path.join(dir, 'account-cache.json');

  const store: ICacheStore = {
    async read() {
      try {
        const data: unknown = JSON.parse(await fs.readFile(file, 'utf8'));
        return data;
      } catch (err) {
        if (errorCode(err) !== 'ENOENT') console.error('account cache', err);
        return null;
      }
    },
    async write(cache: IAccountCache) {
      await fs.mkdir(dir, { recursive: true });
      const tmp = file + '.tmp';
      await fs.writeFile(tmp, JSON.stringify(cache), { encoding: 'utf8', mode: 0o600 });
      await fs.rename(tmp, file);
    },
  };

  return { store, clear: () => fs.rm(file, { force: true }) };
}

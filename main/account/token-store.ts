import fs from 'node:fs/promises';
import path from 'node:path';
import { safeStorage } from 'electron';
import { errorCode } from '../../shared/errors';

export function createTokenStore(dir: string) {
  const file = path.join(dir, 'account-token');

  async function read() {
    try {
      const data = await fs.readFile(file);
      return safeStorage.decryptString(data);
    } catch (err) {
      if (errorCode(err) !== 'ENOENT') console.error('account token', err);
      return null;
    }
  }

  async function write(token: string) {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(file, safeStorage.encryptString(token), { mode: 0o600 });
  }

  const clear = () => fs.rm(file, { force: true });

  return { read, write, clear };
}

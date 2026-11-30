import fs from 'node:fs/promises';
import path from 'node:path';
import { isArray, isRecord } from '../../shared/pattern-core';
import { errorCode } from '../../shared/errors';
import type { IPattern } from '../../shared/pattern.types';
import type { IPatternRepository, IStoredPatterns } from '../../shared/pattern-service.types';

const FILE_VERSION = 1;

export function createLocalRepository(dir: string): IPatternRepository {
  const file = path.join(dir, 'patterns.json');
  let writing: Promise<void> = Promise.resolve();

  async function load(): Promise<IStoredPatterns> {
    try {
      const data: unknown = JSON.parse(await fs.readFile(file, 'utf8'));
      return { exists: true, items: isRecord(data) && isArray(data.items) ? data.items : [] };
    } catch (err) {
      if (errorCode(err) === 'ENOENT') return { exists: false, items: [] };
      throw err;
    }
  }

  function write(items: IPattern[]) {
    const body = JSON.stringify({ version: FILE_VERSION, items }, null, 2);
    writing = writing.catch(() => {}).then(async () => {
      await fs.mkdir(dir, { recursive: true });
      const tmp = file + '.tmp';
      await fs.writeFile(tmp, body, 'utf8');
      await fs.rename(tmp, file);
    });
    return writing;
  }

  return { load, write };
}

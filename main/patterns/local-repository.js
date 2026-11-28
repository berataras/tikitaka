const fs = require('fs/promises');
const path = require('path');

const FILE_VERSION = 1;

function createLocalRepository(dir) {
  const file = path.join(dir, 'patterns.json');
  let writing = Promise.resolve();

  async function load() {
    try {
      const data = JSON.parse(await fs.readFile(file, 'utf8'));
      return { exists: true, items: Array.isArray(data.items) ? data.items : [] };
    } catch (err) {
      if (err.code === 'ENOENT') return { exists: false, items: [] };
      throw err;
    }
  }

  function saveAll(items) {
    const body = JSON.stringify({ version: FILE_VERSION, items }, null, 2);
    writing = writing.catch(() => {}).then(async () => {
      await fs.mkdir(dir, { recursive: true });
      const tmp = file + '.tmp';
      await fs.writeFile(tmp, body, 'utf8');
      await fs.rename(tmp, file);
    });
    return writing;
  }

  return { load, saveAll };
}

module.exports = { createLocalRepository };

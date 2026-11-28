const { ipcMain } = require('electron');

const TIMEOUT_MS = 8000;

function createPlayer(getWindow) {
  let nextId = 1;
  const pending = new Map();

  ipcMain.on('player:result', (_event, { requestId, ok, result, error }) => {
    const req = pending.get(requestId);
    if (!req) return;
    pending.delete(requestId);
    clearTimeout(req.timer);
    if (ok) req.resolve(result); else req.reject(new Error(error));
  });

  async function send(cmd) {
    const win = await getWindow();
    const requestId = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(requestId);
        reject(new Error('Tikitaka did not answer in time.'));
      }, TIMEOUT_MS);
      pending.set(requestId, { resolve, reject, timer });
      win.webContents.send('player:command', { requestId, ...cmd });
    });
  }

  return {
    play: ({ id, bpm, loop }) => send({ action: 'play', id, bpm, loop }),
    stop: () => send({ action: 'stop' }),
  };
}

module.exports = { createPlayer };

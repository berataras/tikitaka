const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tikitaka', {
  patterns: {
    load: () => ipcRenderer.sendSync('patterns:load'),
    importLegacy: (items) => ipcRenderer.sendSync('patterns:import-legacy', items),
    save: (pattern) => ipcRenderer.invoke('patterns:save', pattern),
    remove: (id) => ipcRenderer.invoke('patterns:remove', id),
    onChange: (fn) => {
      const listener = (_event, items) => fn(items);
      ipcRenderer.on('patterns:changed', listener);
      return () => ipcRenderer.removeListener('patterns:changed', listener);
    },
  },
  agents: {
    list: () => ipcRenderer.invoke('agents:list'),
    connect: (id) => ipcRenderer.invoke('agents:connect', id),
    disconnect: (id) => ipcRenderer.invoke('agents:disconnect', id),
    copyConfig: () => ipcRenderer.invoke('agents:copy-config'),
  },
  player: {
    onCommand: (handler) => {
      ipcRenderer.on('player:command', async (_event, { requestId, ...cmd }) => {
        try {
          ipcRenderer.send('player:result', { requestId, ok: true, result: await handler(cmd) });
        } catch (err) {
          ipcRenderer.send('player:result', { requestId, ok: false, error: err.message });
        }
      });
    },
  },
});

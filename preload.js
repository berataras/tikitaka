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
});

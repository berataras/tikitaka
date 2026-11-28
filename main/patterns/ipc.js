const { ipcMain, BrowserWindow } = require('electron');

const UI_SOURCE = 'ui';

function registerPatternIpc(service) {
  ipcMain.on('patterns:load', (event) => {
    event.returnValue = { exists: service.hasStoredData, items: service.list() };
  });

  ipcMain.on('patterns:import-legacy', async (event, legacyItems) => {
    try {
      event.returnValue = { items: await service.importLegacy(legacyItems) };
    } catch (err) {
      console.error('patterns:import-legacy', err);
      event.returnValue = { items: service.list(), error: err.message };
    }
  });

  ipcMain.handle('patterns:save', (_event, pattern) => service.save(pattern, { source: UI_SOURCE }));
  ipcMain.handle('patterns:remove', (_event, id) => service.remove(id, { source: UI_SOURCE }));

  service.onChange(({ source, items }) => {
    if (source === UI_SOURCE) return;
    BrowserWindow.getAllWindows().forEach((win) => win.webContents.send('patterns:changed', items));
  });
}

module.exports = { registerPatternIpc };

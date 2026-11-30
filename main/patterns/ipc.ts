import { BrowserWindow, ipcMain } from 'electron';
import { errorMessage } from '../../shared/errors';
import type { IPatternService } from '../../shared/pattern-service.types';

const UI_SOURCE = 'ui';

export function registerPatternIpc(service: IPatternService) {
  ipcMain.on('patterns:load', (event) => {
    event.returnValue = { exists: service.hasStoredData, items: service.list() };
  });

  ipcMain.on('patterns:import-legacy', async (event, legacyItems: unknown) => {
    try {
      event.returnValue = { items: await service.importLegacy(legacyItems) };
    } catch (err) {
      console.error('patterns:import-legacy', err);
      event.returnValue = { items: service.list(), error: errorMessage(err) };
    }
  });

  ipcMain.handle('patterns:save', (_event, pattern: unknown) => service.save(pattern, { source: UI_SOURCE }));
  ipcMain.handle('patterns:remove', (_event, id: unknown) => service.remove(String(id), { source: UI_SOURCE }));

  service.onChange(({ source, items }) => {
    if (source === UI_SOURCE) return;
    BrowserWindow.getAllWindows().forEach((win) => win.webContents.send('patterns:changed', items));
  });
}

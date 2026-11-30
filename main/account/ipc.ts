import { app, BrowserWindow, ipcMain } from 'electron';
import type { createAccount } from './account';

export function registerAccountIpc(account: ReturnType<typeof createAccount>) {
  ipcMain.handle('account:get', () => account.state());
  ipcMain.handle('account:sign-in', () => account.signIn());
  ipcMain.handle('account:sign-out', () => account.signOut());
  ipcMain.handle('account:delete', () => account.deleteAccount());

  account.onChange((state) => {
    BrowserWindow.getAllWindows().forEach((win) => win.webContents.send('account:changed', state));
  });

  app.on('browser-window-focus', () => account.refresh());
}

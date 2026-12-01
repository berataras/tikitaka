import { app, BrowserWindow, ipcMain } from 'electron';
import type { createAccount } from './account';

export function registerAccountIpc(account: ReturnType<typeof createAccount>) {
  ipcMain.handle('account:get', () => account.state());
  ipcMain.handle('account:sign-in', (_event, provider: unknown) => account.signIn(provider === 'apple' ? 'apple' : 'google'));
  ipcMain.handle('account:sign-out', () => account.signOut());
  ipcMain.handle('account:delete', () => account.deleteAccount());
  ipcMain.handle('account:username', (_event, username: unknown) => account.updateUsername(typeof username === 'string' ? username : ''));

  account.onChange((state) => {
    BrowserWindow.getAllWindows().forEach((win) => win.webContents.send('account:changed', state));
  });

  app.on('browser-window-focus', () => account.refresh());
}

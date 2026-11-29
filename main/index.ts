import path from 'node:path';
import { app, BrowserWindow } from 'electron';
import { createLocalRepository } from './patterns/local-repository';
import { createPatternService } from './patterns/pattern-service';
import { registerPatternIpc } from './patterns/ipc';
import { startMcpSocket } from './mcp/socket-server';
import { registerAgentIpc } from './agents/ipc';
import type { IMainWindow, IMcpSocket } from './main.types';

const DEV_URL = process.env.TIKITAKA_DEV_URL;
const icon = () => path.join(app.getAppPath(), 'build', 'icon.png');

let mainWindow: IMainWindow | null = null;
let mcpSocket: IMcpSocket | null = null;

function loadRenderer(win: BrowserWindow) {
  if (!DEV_URL) {
    win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
    return;
  }
  const url = DEV_URL;
  win.webContents.on('did-fail-load', () => setTimeout(() => win.loadURL(url), 300));
  win.loadURL(url);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 420,
    minHeight: 640,
    backgroundColor: '#000000',
    icon: icon(),
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  const loaded = new Promise<void>((resolve) => win.webContents.once('did-finish-load', () => resolve()));
  loadRenderer(win);
  win.on('closed', () => { if (mainWindow && mainWindow.win === win) mainWindow = null; });
  mainWindow = { win, loaded };
  return mainWindow;
}

async function getWindow() {
  const current = mainWindow || createWindow();
  await current.loaded;
  if (current.win.isMinimized()) current.win.restore();
  current.win.show();
  return current.win;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { getWindow(); });

  app.whenReady().then(async () => {
    const patterns = createPatternService(createLocalRepository(app.getPath('userData')));
    await patterns.init();
    registerPatternIpc(patterns);
    registerAgentIpc();
    if (process.platform === 'darwin' && app.dock) app.dock.setIcon(icon());
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
    try {
      mcpSocket = await startMcpSocket({ service: patterns, version: app.getVersion() });
    } catch (err) {
      console.error('mcp socket', err);
    }
  });

  app.on('will-quit', () => { if (mcpSocket) mcpSocket.close(); });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}

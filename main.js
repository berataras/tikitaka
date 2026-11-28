const { app, BrowserWindow } = require('electron');
const path = require('path');
const { createLocalRepository } = require('./main/patterns/local-repository');
const { createPatternService } = require('./main/patterns/pattern-service');
const { registerPatternIpc } = require('./main/patterns/ipc');
const { createPlayer } = require('./main/player');
const { startMcpSocket } = require('./main/mcp/socket-server');
const { registerAgentIpc } = require('./main/agents/ipc');

let mainWindow = null;
let mcpSocket = null;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 420,
    minHeight: 640,
    backgroundColor: "#000000",
    icon: path.join(__dirname, 'build', 'icon.png'),
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });
  const loaded = new Promise((resolve) => win.webContents.once('did-finish-load', resolve));
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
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
    if (process.platform === 'darwin' && app.dock) app.dock.setIcon(path.join(__dirname, 'build', 'icon.png'));
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
    try {
      mcpSocket = await startMcpSocket({ service: patterns, player: createPlayer(getWindow) });
    } catch (err) {
      console.error('mcp socket', err);
    }
  });

  app.on('will-quit', () => { if (mcpSocket) mcpSocket.close(); });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}

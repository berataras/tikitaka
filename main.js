const { app, BrowserWindow } = require('electron');
const path = require('path');
const { createLocalRepository } = require('./main/patterns/local-repository');
const { createPatternService } = require('./main/patterns/pattern-service');
const { registerPatternIpc } = require('./main/patterns/ipc');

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
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

app.whenReady().then(async () => {
  const patterns = createPatternService(createLocalRepository(app.getPath('userData')));
  await patterns.init();
  registerPatternIpc(patterns);
  if (process.platform === 'darwin' && app.dock) app.dock.setIcon(path.join(__dirname, 'build', 'icon.png'));
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

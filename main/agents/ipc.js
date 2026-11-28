const os = require('os');
const path = require('path');
const { app, clipboard, ipcMain } = require('electron');
const { SERVER_NAME, bridgeEntry, createClients } = require('./clients');

function currentEntry() {
  const bridgePath = app.isPackaged
    ? path.join(process.resourcesPath, 'app.asar', 'main', 'mcp', 'bridge.js')
    : path.join(app.getAppPath(), 'main', 'mcp', 'bridge.js');
  return bridgeEntry({ execPath: process.execPath, bridgePath });
}

const displayPath = (file) => (file.startsWith(os.homedir()) ? '~' + file.slice(os.homedir().length) : file);

function registerAgentIpc() {
  const clients = createClients();
  const find = (id) => {
    const client = clients.find((c) => c.id === id);
    if (!client) throw new Error(`Unknown agent ${id}.`);
    return client;
  };

  async function describe(client) {
    try {
      return { id: client.id, name: client.name, file: displayPath(client.file), applyHint: client.applyHint, status: await client.status(currentEntry()) };
    } catch (err) {
      return { id: client.id, name: client.name, file: displayPath(client.file), status: 'error', error: err.message };
    }
  }

  ipcMain.handle('agents:list', () => Promise.all(clients.map(describe)));

  ipcMain.handle('agents:connect', async (_event, id) => {
    const client = find(id);
    await client.connect(currentEntry());
    return describe(client);
  });

  ipcMain.handle('agents:disconnect', async (_event, id) => {
    const client = find(id);
    await client.disconnect();
    return describe(client);
  });

  ipcMain.handle('agents:copy-config', () => {
    clipboard.writeText(JSON.stringify({ mcpServers: { [SERVER_NAME]: currentEntry() } }, null, 2));
  });
}

module.exports = { registerAgentIpc };

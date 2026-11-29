import os from 'node:os';
import path from 'node:path';
import { app, clipboard, ipcMain } from 'electron';
import { SERVER_NAME, bridgeEntry, createClients } from './clients';
import { errorMessage } from '../../shared/errors';
import { errorCode } from '../errors';
import type { IAgentInfo } from '../../shared/ipc.types';
import type { IAgentClient } from './agents.types';

function currentEntry() {
  const bridgePath = app.isPackaged
    ? path.join(process.resourcesPath, 'app.asar', 'main', 'mcp', 'bridge.js')
    : path.join(__dirname, '..', 'mcp', 'bridge.js');
  return bridgeEntry({ execPath: process.execPath, bridgePath });
}

const FAILED = 'failed';

const displayPath = (file: string) => (file.startsWith(os.homedir()) ? '~' + file.slice(os.homedir().length) : file);

export function registerAgentIpc() {
  const clients = createClients();
  const find = (id: unknown) => {
    const client = clients.find((c) => c.id === id);
    if (!client) throw new Error('unknown_agent');
    return client;
  };

  async function describe(client: IAgentClient): Promise<IAgentInfo> {
    const base = { id: client.id, name: client.name, file: displayPath(client.file) };
    try {
      return { ...base, status: await client.status(currentEntry()) };
    } catch (err) {
      console.error('agent status', client.id, errorMessage(err));
      return { ...base, status: 'error', error: errorCode(err) ?? FAILED };
    }
  }

  ipcMain.handle('agents:list', () => Promise.all(clients.map(describe)));

  async function change(id: unknown, fn: (client: IAgentClient) => Promise<void>) {
    const client = find(id);
    try {
      await fn(client);
    } catch (err) {
      console.error('agent config', client.id, errorMessage(err));
      throw new Error(errorCode(err) ?? FAILED);
    }
    return describe(client);
  }

  ipcMain.handle('agents:connect', (_event, id: unknown) => change(id, (client) => client.connect(currentEntry())));
  ipcMain.handle('agents:disconnect', (_event, id: unknown) => change(id, (client) => client.disconnect()));

  ipcMain.handle('agents:copy-config', () => {
    clipboard.writeText(JSON.stringify({ mcpServers: { [SERVER_NAME]: currentEntry() } }, null, 2));
  });
}

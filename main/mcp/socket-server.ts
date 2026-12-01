import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createMcpServer } from '../../shared/mcp-server';
import { socketPath } from './socket-path';
import type { IMcpDeps } from '../../shared/mcp-server.types';

function isListening(file: string) {
  return new Promise<boolean>((resolve) => {
    const probe = net.createConnection(file);
    probe.once('connect', () => { probe.destroy(); resolve(true); });
    probe.once('error', () => resolve(false));
  });
}

export async function startMcpSocket(deps: IMcpDeps) {
  const file = socketPath();
  await fs.mkdir(path.dirname(file), { recursive: true });
  if (await isListening(file)) throw new Error(`Another tikitaka is already serving ${file}.`);
  await fs.rm(file, { force: true });

  const server = net.createServer((conn) => {
    const mcp = createMcpServer(deps);
    conn.on('error', (err) => console.error('mcp connection', err.message));
    conn.on('close', () => { mcp.close().catch(() => {}); });
    mcp.connect(new StdioServerTransport(conn, conn)).catch((err: unknown) => {
      console.error('mcp connect', err);
      conn.destroy();
    });
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(file, () => { server.off('error', reject); resolve(); });
  });
  await fs.chmod(file, 0o600);

  return {
    close() {
      server.close();
    },
  };
}

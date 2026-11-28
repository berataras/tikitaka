const fs = require('fs');
const net = require('net');
const path = require('path');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { createMcpServer } = require('./server');
const { socketPath } = require('./socket-path');

function isListening(file) {
  return new Promise((resolve) => {
    const probe = net.createConnection(file);
    probe.once('connect', () => { probe.destroy(); resolve(true); });
    probe.once('error', () => resolve(false));
  });
}

async function startMcpSocket(deps) {
  const file = socketPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file)) {
    if (await isListening(file)) throw new Error(`Another Tikitaka is already serving ${file}.`);
    fs.unlinkSync(file);
  }

  const server = net.createServer((conn) => {
    const mcp = createMcpServer(deps);
    conn.on('error', (err) => console.error('mcp connection', err.message));
    conn.on('close', () => { mcp.close().catch(() => {}); });
    mcp.connect(new StdioServerTransport(conn, conn)).catch((err) => {
      console.error('mcp connect', err);
      conn.destroy();
    });
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(file, () => { server.off('error', reject); resolve(); });
  });
  fs.chmodSync(file, 0o600);

  return {
    close() {
      server.close();
      try { fs.unlinkSync(file); } catch {}
    },
  };
}

module.exports = { startMcpSocket };

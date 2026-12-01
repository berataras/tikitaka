import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { errorMessage } from '../../shared/errors';
import { socketPath } from './socket-path';

const LAUNCH_WAIT_MS = 15000;
const RETRY_MS = 300;

const file = socketPath();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function connect() {
  return new Promise<net.Socket>((resolve, reject) => {
    const conn = net.createConnection(file);
    conn.once('connect', () => { conn.off('error', reject); resolve(conn); });
    conn.once('error', reject);
  });
}

function appBundle() {
  const match = process.execPath.match(/^(.*?\.app)\//);
  return match && path.basename(match[1]).toLowerCase() === 'tikitaka.app' ? match[1] : null;
}

async function connectOrLaunch() {
  try { return await connect(); } catch {}
  const bundle = appBundle();
  if (!bundle) throw new Error('tikitaka is not running. Open tikitaka and try again.');
  const { ELECTRON_RUN_AS_NODE: _nodeMode, ...env } = process.env;
  spawn('open', [bundle], { detached: true, stdio: 'ignore', env }).unref();
  for (let waited = 0; waited < LAUNCH_WAIT_MS; waited += RETRY_MS) {
    await wait(RETRY_MS);
    try { return await connect(); } catch {}
  }
  throw new Error('tikitaka did not start in time. Open tikitaka and try again.');
}

connectOrLaunch()
  .then((conn) => {
    process.stdin.pipe(conn);
    conn.pipe(process.stdout);
    process.stdin.on('end', () => conn.end());
    conn.on('close', () => process.exit(0));
    conn.on('error', (err) => { process.stderr.write(`tikitaka: ${err.message}\n`); process.exit(1); });
  })
  .catch((err: unknown) => {
    process.stderr.write(`tikitaka: ${errorMessage(err)}\n`);
    process.exit(1);
  });

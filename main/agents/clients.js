const fs = require('fs/promises');
const os = require('os');
const path = require('path');

const SERVER_NAME = 'tikitaka';
const BACKUP_SUFFIX = '.tikitaka-backup';

const STATUS = {
  connected: 'connected',
  outdated: 'outdated',
  notConnected: 'not_connected',
  notInstalled: 'not_installed',
};

const testHome = process.env.TIKITAKA_AGENT_HOME;
const home = testHome || os.homedir();
const inHome = (...parts) => path.join(home, ...parts);
const apps = (...names) => (testHome ? [] : names.flatMap((n) => [path.join('/Applications', n), path.join(os.homedir(), 'Applications', n)]));
const exists = (file) => fs.access(file).then(() => true, () => false);

function bridgeEntry({ execPath, bridgePath }) {
  return { command: execPath, args: [bridgePath], env: { ELECTRON_RUN_AS_NODE: '1' } };
}

const sameEntry = (a, b) => !!a && a.command === b.command && JSON.stringify(a.args) === JSON.stringify(b.args);

async function readText(file) {
  try {
    return await fs.readFile(file, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

async function writeText(file, text) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  let mode = 0o600;
  if (await exists(file)) {
    mode = (await fs.stat(file)).mode & 0o777;
    await fs.copyFile(file, file + BACKUP_SUFFIX);
  }
  const tmp = file + '.tikitaka-tmp';
  await fs.writeFile(tmp, text, { mode });
  await fs.rename(tmp, file);
}

function parseJson(text) {
  if (text === null || !text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('This config file is not plain JSON (it may contain comments). Use Copy config and add Tikitaka by hand.');
  }
}

function baseClient({ id, name, file, detect, applyHint, read, write }) {
  async function installed() {
    for (const p of [file, ...detect]) if (await exists(p)) return true;
    return false;
  }

  async function status(entry) {
    if (!(await installed())) return STATUS.notInstalled;
    const current = read(await readText(file));
    if (!current) return STATUS.notConnected;
    return sameEntry(current, entry) ? STATUS.connected : STATUS.outdated;
  }

  async function connect(entry) {
    await writeText(file, write(await readText(file), entry));
  }

  async function disconnect() {
    const text = await readText(file);
    if (text === null || !read(text)) return;
    await writeText(file, write(text, null));
  }

  return { id, name, file, applyHint, status, connect, disconnect };
}

function jsonClient({ key = 'mcpServers', toConfig = (entry) => entry, ...opts }) {
  return baseClient({
    ...opts,
    read: (text) => {
      const servers = parseJson(text)[key];
      return servers && servers[SERVER_NAME];
    },
    write: (text, entry) => {
      const data = parseJson(text);
      const { [SERVER_NAME]: _old, ...servers } = data[key] && typeof data[key] === 'object' ? data[key] : {};
      const next = entry ? { ...servers, [SERVER_NAME]: toConfig(entry) } : servers;
      return JSON.stringify({ ...data, [key]: next }, null, 2) + '\n';
    },
  });
}

const TOML_TABLE = `mcp_servers.${SERVER_NAME}`;
const tomlHeader = (line) => {
  const m = line.match(/^\s*\[\[?\s*([^\]]+?)\s*\]\]?\s*(#.*)?$/);
  return m ? m[1] : null;
};
const isOurTable = (name) => name === TOML_TABLE || name.startsWith(TOML_TABLE + '.');

function splitToml(text) {
  const ours = [];
  const rest = [];
  let inOurs = false;
  (text || '').split('\n').forEach((line) => {
    const header = tomlHeader(line);
    if (header !== null) inOurs = isOurTable(header);
    (inOurs ? ours : rest).push(line);
  });
  return { ours, rest };
}

function tomlValue(lines, key) {
  const line = lines.find((l) => l.trim().startsWith(key + ' ') || l.trim().startsWith(key + '='));
  if (!line) return undefined;
  try { return JSON.parse(line.slice(line.indexOf('=') + 1).trim()); } catch { return undefined; }
}

function tomlClient(opts) {
  return baseClient({
    ...opts,
    read: (text) => {
      const { ours } = splitToml(text);
      if (!ours.length) return null;
      return { command: tomlValue(ours, 'command'), args: tomlValue(ours, 'args') };
    },
    write: (text, entry) => {
      const body = splitToml(text).rest.join('\n').replace(/\s+$/, '');
      if (!entry) return body ? body + '\n' : '';
      const env = Object.entries(entry.env || {}).map(([k, v]) => `${k} = ${JSON.stringify(v)}`);
      const block = [`[${TOML_TABLE}]`, `command = ${JSON.stringify(entry.command)}`, `args = ${JSON.stringify(entry.args)}`];
      if (env.length) block.push('', `[${TOML_TABLE}.env]`, ...env);
      return (body ? body + '\n\n' : '') + block.join('\n') + '\n';
    },
  });
}

function createClients() {
  return [
    jsonClient({
      id: 'claude-desktop',
      name: 'Claude Desktop',
      file: inHome('Library', 'Application Support', 'Claude', 'claude_desktop_config.json'),
      detect: apps('Claude.app'),
      applyHint: 'Quit and reopen Claude Desktop to load Tikitaka.',
    }),
    jsonClient({
      id: 'claude-code',
      name: 'Claude Code',
      file: inHome('.claude.json'),
      detect: [],
      applyHint: 'Start a new Claude Code session to load Tikitaka.',
    }),
    tomlClient({
      id: 'codex',
      name: 'Codex',
      file: inHome('.codex', 'config.toml'),
      detect: [inHome('.codex')],
      applyHint: 'Start a new Codex session to load Tikitaka.',
    }),
    jsonClient({
      id: 'cursor',
      name: 'Cursor',
      file: inHome('.cursor', 'mcp.json'),
      detect: [inHome('.cursor'), ...apps('Cursor.app')],
      applyHint: 'Tikitaka shows up in Cursor Settings → MCP.',
    }),
    jsonClient({
      id: 'vscode',
      name: 'VS Code',
      file: inHome('Library', 'Application Support', 'Code', 'User', 'mcp.json'),
      detect: [inHome('Library', 'Application Support', 'Code', 'User'), ...apps('Visual Studio Code.app')],
      key: 'servers',
      toConfig: (entry) => ({ type: 'stdio', ...entry }),
      applyHint: 'Start Tikitaka from the MCP: List Servers command in VS Code if it does not start by itself.',
    }),
    jsonClient({
      id: 'gemini-cli',
      name: 'Gemini CLI',
      file: inHome('.gemini', 'settings.json'),
      detect: testHome ? [] : ['/opt/homebrew/bin/gemini', '/usr/local/bin/gemini'],
      applyHint: 'Start a new Gemini CLI session to load Tikitaka.',
    }),
  ];
}

module.exports = { SERVER_NAME, STATUS, bridgeEntry, createClients };

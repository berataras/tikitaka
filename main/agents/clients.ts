import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { isRecord } from '../../shared/pattern-core';
import { CodedError, errorCode } from '../../shared/errors';
import type { IAgentClient, IClientFormat, IClientSpec, IJsonClientSpec, IMcpEntry, TClientStatus } from './agents.types';

export const SERVER_NAME = 'tikitaka';
const BACKUP_SUFFIX = '.tikitaka-backup';

const testHome = process.env.TIKITAKA_AGENT_HOME;
const home = testHome || os.homedir();
const inHome = (...parts: string[]) => path.join(home, ...parts);
const apps = (...names: string[]) => (testHome ? [] : names.flatMap((n) => [path.join('/Applications', n), path.join(os.homedir(), 'Applications', n)]));
const exists = (file: string) => fs.access(file).then(() => true, () => false);

export function bridgeEntry({ execPath, bridgePath }: { execPath: string; bridgePath: string }): IMcpEntry {
  return { command: execPath, args: [bridgePath], env: { ELECTRON_RUN_AS_NODE: '1' } };
}

const sameEntry = (a: unknown, b: IMcpEntry) => isRecord(a) && a.command === b.command && JSON.stringify(a.args) === JSON.stringify(b.args);

async function readText(file: string) {
  try {
    return await fs.readFile(file, 'utf8');
  } catch (err) {
    if (errorCode(err) === 'ENOENT') return null;
    throw err;
  }
}

async function writeText(file: string, text: string) {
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

function parseJson(text: string | null): Record<string, unknown> {
  if (text === null || !text.trim()) return {};
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new CodedError('invalid_json', 'This config file is not plain JSON (it may contain comments). Use Copy config and add Tikitaka by hand.');
  }
  return isRecord(data) ? data : {};
}

function baseClient({ id, name, file, detect }: IClientSpec, { read, write }: IClientFormat): IAgentClient {
  async function installed() {
    for (const p of [file, ...detect]) if (await exists(p)) return true;
    return false;
  }

  async function status(entry: IMcpEntry): Promise<TClientStatus> {
    if (!(await installed())) return 'not_installed';
    const current = read(await readText(file));
    if (!current) return 'not_connected';
    return sameEntry(current, entry) ? 'connected' : 'outdated';
  }

  async function connect(entry: IMcpEntry) {
    await writeText(file, write(await readText(file), entry));
  }

  async function disconnect() {
    const text = await readText(file);
    if (text === null || !read(text)) return;
    await writeText(file, write(text, null));
  }

  return { id, name, file, status, connect, disconnect };
}

function jsonClient({ key = 'mcpServers', toConfig = (entry) => entry, ...spec }: IJsonClientSpec) {
  return baseClient(spec, {
    read: (text) => {
      const servers = parseJson(text)[key];
      return isRecord(servers) ? servers[SERVER_NAME] : undefined;
    },
    write: (text, entry) => {
      const data = parseJson(text);
      const current = data[key];
      const { [SERVER_NAME]: _old, ...servers } = isRecord(current) ? current : {};
      const next = entry ? { ...servers, [SERVER_NAME]: toConfig(entry) } : servers;
      return JSON.stringify({ ...data, [key]: next }, null, 2) + '\n';
    },
  });
}

const TOML_TABLE = `mcp_servers.${SERVER_NAME}`;
const tomlHeader = (line: string) => {
  const m = line.match(/^\s*\[\[?\s*([^\]]+?)\s*\]\]?\s*(#.*)?$/);
  return m ? m[1] : null;
};
const isOurTable = (name: string) => name === TOML_TABLE || name.startsWith(TOML_TABLE + '.');

function splitToml(text: string | null) {
  const ours: string[] = [];
  const rest: string[] = [];
  let inOurs = false;
  (text || '').split('\n').forEach((line) => {
    const header = tomlHeader(line);
    if (header !== null) inOurs = isOurTable(header);
    (inOurs ? ours : rest).push(line);
  });
  return { ours, rest };
}

function tomlValue(lines: string[], key: string): unknown {
  const line = lines.find((l) => l.trim().startsWith(key + ' ') || l.trim().startsWith(key + '='));
  if (!line) return undefined;
  try { return JSON.parse(line.slice(line.indexOf('=') + 1).trim()); } catch { return undefined; }
}

function tomlClient(spec: IClientSpec) {
  return baseClient(spec, {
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

export function createClients() {
  return [
    jsonClient({
      id: 'claude-desktop',
      name: 'Claude Desktop',
      file: inHome('Library', 'Application Support', 'Claude', 'claude_desktop_config.json'),
      detect: apps('Claude.app'),
    }),
    jsonClient({
      id: 'claude-code',
      name: 'Claude Code',
      file: inHome('.claude.json'),
      detect: [],
    }),
    tomlClient({
      id: 'codex',
      name: 'Codex',
      file: inHome('.codex', 'config.toml'),
      detect: [inHome('.codex')],
    }),
    jsonClient({
      id: 'cursor',
      name: 'Cursor',
      file: inHome('.cursor', 'mcp.json'),
      detect: [inHome('.cursor'), ...apps('Cursor.app')],
    }),
    jsonClient({
      id: 'vscode',
      name: 'VS Code',
      file: inHome('Library', 'Application Support', 'Code', 'User', 'mcp.json'),
      detect: [inHome('Library', 'Application Support', 'Code', 'User'), ...apps('Visual Studio Code.app')],
      key: 'servers',
      toConfig: (entry) => ({ type: 'stdio', ...entry }),
    }),
    jsonClient({
      id: 'gemini-cli',
      name: 'Gemini CLI',
      file: inHome('.gemini', 'settings.json'),
      detect: testHome ? [] : ['/opt/homebrew/bin/gemini', '/usr/local/bin/gemini'],
    }),
  ];
}

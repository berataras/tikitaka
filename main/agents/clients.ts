import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { isRecord } from '../../shared/pattern-core';
import { CodedError, errorCode } from '../../shared/errors';
import type { IAgentClient, IClientFormat, IClientSpec, IMcpEntry, TClientStatus } from './agents.types';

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

  return { id, name, files: [file], status, connect, disconnect };
}

const JSON_KEY = 'mcpServers';

function jsonClient(spec: IClientSpec) {
  return baseClient(spec, {
    read: (text) => {
      const servers = parseJson(text)[JSON_KEY];
      return isRecord(servers) ? servers[SERVER_NAME] : undefined;
    },
    write: (text, entry) => {
      const data = parseJson(text);
      const current = data[JSON_KEY];
      const { [SERVER_NAME]: _old, ...servers } = isRecord(current) ? current : {};
      const next = entry ? { ...servers, [SERVER_NAME]: entry } : servers;
      return JSON.stringify({ ...data, [JSON_KEY]: next }, null, 2) + '\n';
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

function groupClient({ id, name, parts }: { id: string; name: string; parts: IAgentClient[] }): IAgentClient {
  async function installedParts(entry: IMcpEntry) {
    const list: { part: IAgentClient; status: TClientStatus }[] = [];
    for (const part of parts) {
      const status = await part.status(entry);
      if (status !== 'not_installed') list.push({ part, status });
    }
    return list;
  }

  async function status(entry: IMcpEntry): Promise<TClientStatus> {
    const list = await installedParts(entry);
    if (!list.length) return 'not_installed';
    if (list.some((p) => p.status === 'not_connected')) return 'not_connected';
    return list.some((p) => p.status === 'outdated') ? 'outdated' : 'connected';
  }

  async function connect(entry: IMcpEntry) {
    for (const { part } of await installedParts(entry)) await part.connect(entry);
  }

  async function disconnect() {
    for (const part of parts) await part.disconnect();
  }

  return { id, name, files: parts.flatMap((p) => p.files), status, connect, disconnect };
}

export function createClients() {
  return [
    groupClient({
      id: 'claude',
      name: 'Claude',
      parts: [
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
      ],
    }),
    tomlClient({
      id: 'codex',
      name: 'Codex',
      file: inHome('.codex', 'config.toml'),
      detect: [inHome('.codex')],
    }),
    jsonClient({
      id: 'gemini-cli',
      name: 'Gemini CLI',
      file: inHome('.gemini', 'settings.json'),
      detect: testHome ? [] : ['/opt/homebrew/bin/gemini', '/usr/local/bin/gemini'],
    }),
  ];
}

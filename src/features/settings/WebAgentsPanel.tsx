import { clsx } from 'clsx';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isArray, isRecord } from '../../../shared/pattern-core';
import { useI18n } from '../../i18n/I18nProvider';
import type { IAgentToken } from '../../../shared/account.types';
import type { ITokensApi } from '../../../shared/ipc.types';
import type { IAgentGuide, TAgentId } from './settings.types';

const TOKEN_HINT = '<your-token>';

const json = (value: unknown) => JSON.stringify(value, null, 2);

const GUIDES: IAgentGuide[] = [
  {
    id: 'claude-code', name: 'Claude Code', where: 'webAgents.where.terminal',
    snippet: (url, token) => `claude mcp add --transport http tikitaka ${url} --header "Authorization: Bearer ${token}"`,
  },
  {
    id: 'codex', name: 'Codex', where: 'webAgents.where.codex',
    snippet: (url, token) => `[mcp_servers.tikitaka]\nurl = "${url}"\nhttp_headers = { Authorization = "Bearer ${token}" }`,
  },
  {
    id: 'cursor', name: 'Cursor', where: 'webAgents.where.cursor',
    snippet: (url, token) => json({ mcpServers: { tikitaka: { url, headers: { Authorization: `Bearer ${token}` } } } }),
  },
  {
    id: 'vscode', name: 'VS Code', where: 'webAgents.where.vscode',
    snippet: (url, token) => json({ servers: { tikitaka: { type: 'http', url, headers: { Authorization: `Bearer ${token}` } } } }),
  },
  {
    id: 'gemini-cli', name: 'Gemini CLI', where: 'webAgents.where.gemini',
    snippet: (url, token) => json({ mcpServers: { tikitaka: { httpUrl: url, headers: { Authorization: `Bearer ${token}` } } } }),
  },
  {
    id: 'claude-desktop', name: 'Claude Desktop', where: 'webAgents.where.claudeDesktop',
    snippet: (url, token) => json({ mcpServers: { tikitaka: { command: 'npx', args: ['-y', 'mcp-remote', url, '--header', `Authorization: Bearer ${token}`] } } }),
  },
];

function toToken(v: unknown): IAgentToken | null {
  if (!isRecord(v) || typeof v.id !== 'string') return null;
  return {
    id: v.id,
    name: typeof v.name === 'string' ? v.name : '',
    createdAt: typeof v.createdAt === 'string' ? v.createdAt : '',
    lastUsedAt: typeof v.lastUsedAt === 'string' ? v.lastUsedAt : null,
  };
}

const formatDate = (iso: string, lang: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(lang, { year: 'numeric', month: 'short', day: 'numeric' });
};

export function WebAgentsPanel({ api, open }: { api: ITokensApi; open: boolean }) {
  const { t, lang } = useI18n();
  const [tokens, setTokens] = useState<IAgentToken[]>([]);
  const [secret, setSecret] = useState<string | null>(null);
  const [agent, setAgent] = useState<TAgentId>('claude-code');
  const [copied, setCopied] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const refresh = useCallback(async () => {
    const list = await api.list();
    setTokens((isArray(list) ? list : []).map(toToken).filter((x) => x !== null));
  }, [api]);

  useEffect(() => { if (open) refresh().catch((err: unknown) => console.error('tokens', err)); }, [open, refresh]);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  async function copy(id: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(id);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(null), 1500);
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try { await fn(); } catch (err) {
      console.error('tokens', err);
      alert(t('account.error'));
    }
    setBusy(false);
  }

  const create = () => run(async () => {
    const created = await api.create(t('webAgents.tokenName', { n: tokens.length + 1 }));
    if (isRecord(created) && typeof created.secret === 'string') setSecret(created.secret);
    await refresh();
  });

  const revoke = (id: string) => run(async () => {
    if (!confirm(t('webAgents.revokeConfirm'))) return;
    await api.revoke(id);
    await refresh();
  });

  const guide = GUIDES.find((g) => g.id === agent) ?? GUIDES[0];
  const snippet = guide.snippet(api.mcpUrl, secret ?? TOKEN_HINT);

  return (
    <div className="settings-card">
      <h2>{t('settings.agents')}</h2>
      <p className="hint">{t('webAgents.hint')}</p>

      <div className="web-agents-step">
        <b>{t('webAgents.step1')}</b>
        {secret ? (
          <div className="token-secret">
            <code>{secret}</code>
            <button onClick={() => copy('secret', secret)}>{t(copied === 'secret' ? 'settings.copied' : 'webAgents.copy')}</button>
            <p className="hint">{t('webAgents.secretOnce')}</p>
          </div>
        ) : (
          <button className="open-btn" disabled={busy} onClick={create}>{t('webAgents.create')}</button>
        )}
        {tokens.length > 0 && (
          <div className="agents-list">
            {tokens.map((token) => (
              <div key={token.id} className="agent-row">
                <b>{token.name}</b>
                <div className="agent-actions">
                  <button disabled={busy} onClick={() => revoke(token.id)}>{t('webAgents.revoke')}</button>
                </div>
                <span className="agent-state">
                  {t('webAgents.created', { date: formatDate(token.createdAt, lang) })}
                  {token.lastUsedAt ? ` · ${t('webAgents.lastUsed', { date: formatDate(token.lastUsedAt, lang) })}` : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="web-agents-step">
        <b>{t('webAgents.step2')}</b>
        <div className="pills small">
          {GUIDES.map((g) => (
            <button key={g.id} className={clsx({ active: g.id === agent })} onClick={() => setAgent(g.id)}>{g.name}</button>
          ))}
        </div>
        <p className="hint">{t(guide.where)}</p>
        <pre className="snippet">{snippet}</pre>
        <div className="agents-foot">
          <span>{t('webAgents.url', { url: api.mcpUrl })}</span>
          <button onClick={() => copy('snippet', snippet)}>{t(copied === 'snippet' ? 'settings.copied' : 'webAgents.copy')}</button>
        </div>
      </div>
    </div>
  );
}

import { clsx } from 'clsx';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isArray, isRecord } from '../../../shared/pattern-core';
import { errorMessage } from '../../../shared/errors';
import { useI18n } from '../../i18n/I18nProvider';
import { isKey } from '../../i18n/dictionary';
import type { IAgentInfo, IAgentsApi, TAgentStatus } from '../../../shared/ipc.types';

const STATUSES: TAgentStatus[] = ['connected', 'outdated', 'not_connected', 'not_installed', 'error'];

function toAgent(v: unknown): IAgentInfo | null {
  if (!isRecord(v) || typeof v.id !== 'string' || typeof v.name !== 'string' || typeof v.file !== 'string') return null;
  const status = STATUSES.find((s) => s === v.status);
  if (!status) return null;
  return { id: v.id, name: v.name, file: v.file, status, error: typeof v.error === 'string' ? v.error : undefined };
}

const missing = (a: IAgentInfo) => (a.status === 'not_installed' ? 1 : 0);
const errorCodeOf = (err: unknown) => errorMessage(err).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

export function AgentsPanel({ api, open }: { api: IAgentsApi; open: boolean }) {
  const { t } = useI18n();
  const [agents, setAgents] = useState<IAgentInfo[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [justConnected, setJustConnected] = useState<ReadonlySet<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const refresh = useCallback(async () => {
    const list = await api.list();
    const next = (isArray(list) ? list : []).map(toAgent).filter((a) => a !== null).sort((a, b) => missing(a) - missing(b));
    setAgents(next);
    setJustConnected((prev) => new Set([...prev].filter((id) => next.some((a) => a.id === id && a.status === 'connected'))));
  }, [api]);

  useEffect(() => { if (open) refresh(); }, [open, refresh]);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  function errorText(code: string | undefined) {
    const key = `agents.error.${code}`;
    return t(isKey(key) ? key : 'agents.error.failed');
  }

  async function run(id: string, fn: () => Promise<unknown>) {
    setBusy(id);
    try { await fn(); } catch (err) { alert(errorText(errorCodeOf(err))); }
    setBusy(null);
    refresh();
  }

  const connect = (id: string) => run(id, async () => {
    await api.connect(id);
    setJustConnected((prev) => new Set([...prev, id]));
  });

  async function copyConfig() {
    await api.copyConfig();
    setCopied(true);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1500);
  }

  function stateText(agent: IAgentInfo) {
    if (agent.status === 'error') return errorText(agent.error);
    if (agent.status === 'connected' && justConnected.has(agent.id)) {
      const hint = 'agents.hint.' + agent.id;
      return t('agents.connectedHint', { hint: isKey(hint) ? t(hint) : '' });
    }
    return t(`agents.status.${agent.status}`);
  }

  return (
    <div className="settings-card">
      <h2>{t('settings.agents')}</h2>
      <p className="hint">{t('settings.agentsHint')}</p>
      <div className="agents-list">
        {agents.map((agent) => (
          <div key={agent.id} className="agent-row">
            <b>{agent.name}</b>
            <div className="agent-actions">
              {agent.status === 'not_installed' && <button disabled>{t('agents.connect')}</button>}
              {agent.status === 'connected' && (
                <button disabled={busy === agent.id} onClick={() => run(agent.id, () => api.disconnect(agent.id))}>{t('agents.disconnect')}</button>
              )}
              {(agent.status === 'not_connected' || agent.status === 'outdated') && (
                <button className="open-btn" disabled={busy === agent.id} onClick={() => connect(agent.id)}>
                  {t(agent.status === 'outdated' ? 'agents.reconnect' : 'agents.connect')}
                </button>
              )}
            </div>
            <span className={clsx('agent-state', { ok: agent.status === 'connected', bad: agent.status === 'error' || agent.status === 'outdated' })}>
              {stateText(agent)}
            </span>
            <span className="agent-file">{agent.file}</span>
          </div>
        ))}
      </div>
      <footer className="agents-foot">
        <span>{t('settings.otherAgents')}</span>
        <button onClick={copyConfig}>{t(copied ? 'settings.copied' : 'settings.copyConfig')}</button>
      </footer>
    </div>
  );
}

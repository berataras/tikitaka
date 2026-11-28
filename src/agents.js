window.AgentsPanel = (() => {
  const q = (s) => document.querySelector(s);
  const { t } = I18n;
  const api = window.tikitaka.agents;
  const listEl = q('#agentsList');
  const justConnected = new Set();

  function stateText(agent) {
    if (agent.status === 'error') return I18n.has('agents.error.' + agent.error) ? t('agents.error.' + agent.error) : agent.error;
    if (agent.status === 'connected' && justConnected.has(agent.id)) return t('agents.connectedHint', { hint: t('agents.hint.' + agent.id) });
    return t('agents.status.' + agent.status);
  }

  function row(agent) {
    const el = document.createElement('div');
    el.className = 'agent-row';
    el.innerHTML = '<b></b><div class="agent-actions"></div><span class="agent-state"></span><span class="agent-file"></span>';
    el.querySelector('b').textContent = agent.name;
    if (agent.status !== 'connected') justConnected.delete(agent.id);
    const state = el.querySelector('.agent-state');
    state.textContent = stateText(agent);
    state.classList.toggle('ok', agent.status === 'connected');
    state.classList.toggle('bad', agent.status === 'error' || agent.status === 'outdated');
    el.querySelector('.agent-file').textContent = agent.file;

    const actions = el.querySelector('.agent-actions');
    const button = (label, cls, fn) => {
      const b = document.createElement('button');
      b.textContent = label;
      if (cls) b.className = cls;
      b.addEventListener('click', () => run(b, fn));
      actions.appendChild(b);
      return b;
    };
    if (agent.status === 'not_installed') {
      button(t('agents.connect'), '', null).disabled = true;
    } else if (agent.status === 'connected') {
      button(t('agents.disconnect'), '', () => api.disconnect(agent.id));
    } else if (agent.status !== 'error') {
      button(t(agent.status === 'outdated' ? 'agents.reconnect' : 'agents.connect'), 'open-btn', () =>
        api.connect(agent.id).then(() => { justConnected.add(agent.id); }));
    }
    return el;
  }

  async function run(btn, fn) {
    if (!fn) return;
    btn.disabled = true;
    try { await fn(); } catch (err) { alert(err.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')); }
    refresh();
  }

  async function refresh() {
    const missing = (a) => (a.status === 'not_installed' ? 1 : 0);
    const agents = (await api.list()).sort((a, b) => missing(a) - missing(b));
    listEl.replaceChildren(...agents.map(row));
  }

  const copyBtn = q('#agentsCopy');
  copyBtn.addEventListener('click', async () => {
    await api.copyConfig();
    copyBtn.textContent = t('settings.copied');
    setTimeout(() => { copyBtn.textContent = t('settings.copyConfig'); }, 1500);
  });

  I18n.onChange(() => { if (!q('#settings').hidden) refresh(); });

  return { refresh };
})();

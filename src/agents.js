window.AgentsPanel = (() => {
  const q = (s) => document.querySelector(s);
  const api = window.tikitaka.agents;
  const modal = q('#agentsModal');
  const listEl = q('#agentsList');
  const hints = {};

  const STATE_TEXT = {
    connected: 'Connected',
    outdated: 'Points to an old Tikitaka location',
    not_connected: 'Not connected',
    not_installed: 'Not found on this Mac',
  };

  function row(agent) {
    const el = document.createElement('div');
    el.className = 'agent-row';
    el.innerHTML = '<b></b><div class="agent-actions"></div><span class="agent-state"></span><span class="agent-file"></span>';
    el.querySelector('b').textContent = agent.name;
    const state = el.querySelector('.agent-state');
    if (agent.status !== 'connected') delete hints[agent.id];
    state.textContent = agent.status === 'error' ? agent.error : hints[agent.id] || STATE_TEXT[agent.status];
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
      button('Connect', '', null).disabled = true;
    } else if (agent.status === 'connected') {
      button('Disconnect', '', () => api.disconnect(agent.id).then(() => { delete hints[agent.id]; }));
    } else if (agent.status !== 'error') {
      button(agent.status === 'outdated' ? 'Reconnect' : 'Connect', 'open-btn', () =>
        api.connect(agent.id).then((res) => { hints[agent.id] = `Connected. ${res.applyHint}`; }));
    }
    return el;
  }

  async function run(btn, fn) {
    if (!fn) return;
    btn.disabled = true;
    try { await fn(); } catch (err) { alert(err.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')); }
    render();
  }

  async function render() {
    const missing = (a) => (a.status === 'not_installed' ? 1 : 0);
    const agents = (await api.list()).sort((a, b) => missing(a) - missing(b));
    listEl.replaceChildren(...agents.map(row));
  }

  function open() { modal.hidden = false; render(); }
  function close() { modal.hidden = true; }

  q('#agentsBtn').addEventListener('click', open);
  q('#agentsDone').addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.addEventListener('keydown', (e) => { if (!modal.hidden && e.key === 'Escape') close(); });

  const copyBtn = q('#agentsCopy');
  copyBtn.addEventListener('click', async () => {
    await api.copyConfig();
    copyBtn.textContent = 'Copied';
    setTimeout(() => { copyBtn.textContent = 'Copy config'; }, 1500);
  });

  return { open, close };
})();

window.Views = (() => {
  const tabs = [...document.querySelectorAll('#appTabs button')];
  const settingsEl = document.querySelector('#settings');
  const ORDER = ['metronome', 'editor', 'settings'];
  const VIEW_KEY = 'tikitaka-view';
  let current = 'metronome';

  function show(name) {
    if (!ORDER.includes(name) || name === current) return;
    if (current === 'editor') PatternEditor.close();
    if (current === 'settings') settingsEl.hidden = true;
    current = name;
    if (name === 'editor') PatternEditor.open();
    if (name === 'settings') { settingsEl.hidden = false; AgentsPanel.refresh(); }
    tabs.forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    try { sessionStorage.setItem(VIEW_KEY, name); } catch {}
  }

  tabs.forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)));
  document.addEventListener('keydown', (e) => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
    const view = ORDER[Number(e.key) - 1];
    if (!view) return;
    e.preventDefault();
    show(view);
  });

  try { show(sessionStorage.getItem(VIEW_KEY)); } catch {}

  return { show, current: () => current };
})();

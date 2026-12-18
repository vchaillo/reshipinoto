(() => {
  const key = 'reshipinoto.theme';
  const system = matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  const modes = ['light', 'dark', 'system'];
  const labels = ['Clair', 'Sombre', 'Système'];
  const paths = [
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    '<path d="M20.9 14A9 9 0 0 1 10 3.1 9 9 0 1 0 20.9 14Z"/>',
    '<rect x="2" y="4" width="20" height="13" rx="3"/><path d="M12 17v3m-4 0h8"/>'
  ];
  const icon = i => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[i]+'</svg>';
  let mode, picker, trigger, timer;
  function apply(value) {
    mode = modes.includes(value) ? value : 'system';
    const dark = mode === 'system' ? system.matches : mode === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#191715' : '#fcf7ef';
    const index = modes.indexOf(mode);
    if (trigger) {
      trigger.innerHTML = icon(index);
      trigger.setAttribute('aria-label', 'Apparence · '+labels[index]);
    }
    if (!picker) return;
    picker.style.setProperty('--choice', index);
    [...picker.children].forEach((button,i) => button.setAttribute('aria-pressed', i === index));
  }
  function restore() {
    try { apply(localStorage.getItem(key)); } catch { apply(mode); }
  }
  restore();
  system.addEventListener('change', () => apply(mode));
  window.addEventListener('storage', e => { if (!e.key || e.key === key) restore(); });
  window.addEventListener('pageshow', restore);
  window.installThemePicker = header => {
    const sheet = document.getElementById('dock-sheet');
    picker = document.createElement('div');
    picker.className = 'theme-picker';
    picker.setAttribute('role','group');
    picker.setAttribute('aria-label','Apparence');
    modes.forEach((value,i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.title = labels[i];
      button.setAttribute('aria-label', labels[i]);
      button.innerHTML = icon(i);
      button.onclick = () => {
        if (value === mode) return;
        root.classList.add('theme-changing');
        clearTimeout(timer);
        timer = setTimeout(() => root.classList.remove('theme-changing'), 350);
        apply(value);
        try { localStorage.setItem(key,value); } catch { /* Session only */ }
      };
      picker.append(button);
    });
    if (sheet) {
      picker.onclick = event => event.stopPropagation();
      sheet.append(picker);
    }
    else {
      const host = document.createElement('div');
      host.className = 'theme-menu';
      trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.title = 'Apparence';
      function show(open) {
        picker.hidden = !open;
        trigger.setAttribute('aria-expanded',open);
      }
      show(false);
      trigger.onclick = () => show(picker.hidden);
      document.addEventListener('pointerdown', e => { if (!host.contains(e.target)) show(false); });
      host.onfocusout = e => { if (e.relatedTarget && !host.contains(e.relatedTarget)) show(false); };
      host.onkeydown = e => { if (e.key === 'Escape') { show(false); trigger.focus(); } };
      host.append(trigger,picker);
      header.append(host);
    }
    apply(mode);
  };
})();

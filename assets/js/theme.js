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
  let mode, picker;
  function apply(value) {
    mode = modes.includes(value) ? value : 'system';
    const dark = mode === 'system' ? system.matches : mode === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#191715' : '#fcf7ef';
    const index = modes.indexOf(mode);
    if (!picker) return;
    const button=picker.firstElementChild;
    button.title='Apparence · '+labels[index];
    button.setAttribute('aria-label',button.title);
    button.innerHTML=icon(index);
  }
  function restore() {
    try { apply(localStorage.getItem(key)); } catch { apply(mode); }
  }
  restore();
  window.getAccountTheme=()=>mode;
  window.setAccountTheme=value=>{
    if(!modes.includes(value))return;
    apply(value);
    try{localStorage.setItem(key,value);}catch{/* Session only */}
  };
  if(system.addEventListener)system.addEventListener('change', () => apply(mode));
  else system.addListener(() => apply(mode));
  window.addEventListener('storage', e => { if (!e.key || e.key === key) restore(); });
  window.addEventListener('pageshow', restore);
  window.installThemePicker = () => {
    const sheet = document.getElementById('dock-sheet');
    picker = document.createElement('div');
    picker.className = 'theme-picker';
    picker.setAttribute('role','group');
    picker.setAttribute('aria-label','Apparence');
    const button=document.createElement('button');
    button.type='button';
    picker.append(button);
    button.onclick=()=>{
      const next={dark:'light',light:'system',system:'dark'}[mode];
      apply(next);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        button.firstElementChild.animate([{transform:'rotate(-65deg) scale(.5)',opacity:0},{transform:'rotate(8deg) scale(1.1)',opacity:1},{transform:'none'}],{duration:320,easing:'ease-out'});
      try{localStorage.setItem(key,next);}catch{/* Session only */}
      window.dispatchEvent(new CustomEvent('theme-change',{detail:next}));
    };
    const footer = document.querySelector('.footer-inner');
    const compact = matchMedia('(max-width: 1024px)');
    function placePicker() {
      (sheet && compact.matches ? sheet.querySelector('.dock-tools') : footer).prepend(picker);
    }
    picker.onclick = event => event.stopPropagation();
    if(compact.addEventListener)compact.addEventListener('change', placePicker);
    else compact.addListener(placePicker);
    placePicker();
    apply(mode);
  };
})();

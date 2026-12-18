export function installDock(header,link,account){
  const dock=document.createElement('nav');
  dock.id='app-dock';
  dock.setAttribute('aria-label','Navigation principale');
  const sheet=document.createElement('dialog');
  sheet.id='dock-sheet';
  sheet.setAttribute('aria-labelledby','dock-title');
  sheet.innerHTML=`
    <div class="dock-caption">
      <h2 id="dock-title">Plus</h2>
      <button type="button" aria-label="Fermer" autofocus>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg>
      </button>
    </div>
    <nav aria-label="Autres rubriques"></nav>`;
  const more=document.createElement('button');
  more.type='button';
  more.setAttribute('aria-controls',sheet.id);
  more.setAttribute('aria-haspopup','dialog');
  more.setAttribute('aria-expanded','false');
  more.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="4.5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19.5" cy="12" r="2"/></svg><span>Plus</span>';
  const items=sheet.querySelector('nav');
  const copy=path=>{
    const a=header.querySelector('[href="'+path+'"]').cloneNode(true);
    a.removeAttribute('class');
    return a;
  };
  dock.append(link('./','Recettes','M4 20V4m-2 0v5q0 3 2 3t2-3V4m14 16V4q-4 3-4 10h4M10 19a7 7 0 0 0 4 0M9 5a7 7 0 0 1 6 0'));
  if(account.user){
    const book=copy('carnet/');
    book.querySelector('span').textContent='Carnet';
    const cart=copy('panier/');
    function updateBadge(){
      const count=header.querySelector('.basket b');
      cart.querySelector('b').textContent=count.textContent;
      cart.setAttribute('aria-label',count.parentElement.getAttribute('aria-label'));
    }
    for(const event of ['pageshow','cartchange','plan-update'])window.addEventListener(event,updateBadge);
    updateBadge();
    dock.append(book,copy('menu/'),cart);
    items.append(copy('profil/'));
    if(account.owner)items.append(copy('importer/'));
  }else{
    dock.append(link('saisons/','Saisons','M12 8C1 2 1 19 9 21q3-1 6 0C23 19 23 2 12 8Zm0 0q0-5 6-6-1 5-6 6Zm0 0L9 3'),copy('profil/'));
  }
  for(const guide of document.querySelectorAll('.footer nav a')){
    if(account.user||guide.getAttribute('href')!=='saisons/')items.append(guide.cloneNode(true));
  }
  dock.append(more);
  document.body.append(dock,sheet);
  const links=[...dock.children];
  dock.style.setProperty('--tabs',links.length);
  function highlight(){
    const chapter=['assiette/','etiquettes/','nutriments/'].some(path=>new URL(path,document.baseURI).pathname===location.pathname);
    let selected=more;
    for(const a of [...dock.querySelectorAll('a'),...items.children]){
      const current=a.pathname===location.pathname||(chapter&&a.getAttribute('href')==='nutrition/');
      if(current){
        a.setAttribute('aria-current','page');
        if(a.parentElement===dock)selected=a;
      }else a.removeAttribute('aria-current');
    }
    if(sheet.open)selected=more;
    for(const button of links)button.classList.toggle('selected',button===selected);
    dock.style.setProperty('--index',links.indexOf(selected));
  }
  more.onclick=()=>{
    sheet.showModal();
    more.setAttribute('aria-expanded','true');
    highlight();
  };
  sheet.onclick=event=>{
    if(event.target.closest('button,a'))sheet.close();
  };
  sheet.onclose=()=>{
    more.setAttribute('aria-expanded','false');
    highlight();
  };
  const compact=matchMedia('(max-width: 1024px)');
  function layout(){
    if(!compact.matches&&sheet.open)sheet.close();
    document.documentElement.classList.toggle('app-compact',compact.matches);
    document.querySelector('meta[name=viewport]').content='width=device-width, initial-scale=1'+(compact.matches?', viewport-fit=cover':'');
  }
  compact.addEventListener('change',layout);
  window.addEventListener('routechange',highlight);
  layout();
  highlight();
}

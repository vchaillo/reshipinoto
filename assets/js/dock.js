import { icon } from './ink.js';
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
        ${icon('close')}
      </button>
    </div>
    <nav aria-label="Autres rubriques"></nav>`;
  const more=document.createElement('button');
  more.type='button';
  more.setAttribute('aria-controls',sheet.id);
  more.setAttribute('aria-haspopup','dialog');
  more.setAttribute('aria-expanded','false');
  more.innerHTML=icon('more')+'<span>Plus</span>';
  const items=sheet.querySelector('nav');
  const copy=path=>{
    const a=header.querySelector('[href="'+path+'"]').cloneNode(true);
    a.removeAttribute('class');
    return a;
  };
  dock.append(link('./','Recettes'));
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
    for(const guide of document.querySelectorAll('.footer nav a'))items.append(guide.cloneNode(true));
  }else{
    dock.append(link('saisons/','Saisons'),link('nutrition/','Nutrition'));
    items.append(link('techniques/', 'Techniques culinaires'),link('dictionnaire/','Dictionnaire culinaire'),copy('connexion/'));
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

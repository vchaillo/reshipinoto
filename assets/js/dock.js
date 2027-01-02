import { icon } from './ink.js?v=compat1';
import {prepareSheet,dismissSheet} from './dialogs.js?v=compat1';
export function installDock(header,link,account,openSearch){
  const dock=document.createElement('nav');
  dock.id='app-dock';
  dock.setAttribute('aria-label','Navigation principale');
  const sheet=document.createElement('dialog');
  sheet.id='dock-sheet';
  prepareSheet(sheet);
  sheet.setAttribute('aria-labelledby','dock-title');
  sheet.innerHTML=`
    <div class="dock-caption">
      <h2 id="dock-title" aria-label="Reshipinoto"><span class="brand-icon" aria-hidden="true"></span>
        <span><span lang="ja">${document.querySelector('.masthead .kana').outerHTML}</span></span></h2>
      <button type="button" aria-label="Fermer" autofocus>
        ${icon('close')}
      </button>
    </div>
    <nav aria-label="Autres rubriques"></nav>
    <div class="dock-tools">
      <label><svg class="language-flag" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 22V3"/><path d="M5 4h15l-3 5 3 5H5z" fill="currentColor" stroke="none"/><path d="M5 4h15l-3 5 3 5H5z"/></svg><select aria-label="Langue" title="Langue">
        <option value="fr">Français</option><option value="en">English</option>
        <option value="it">Italiano</option><option value="es">Español</option>
      </select></label>
      <button data-report aria-label="Signaler un bug">${icon('bug')}</button>
      <button data-send aria-label="Partager l’application">${icon('share')}</button>
      ${account.user?'<button data-exit aria-label="Se déconnecter">'+icon('logout')+'</button>':'<a href="connexion/" aria-label="Connexion" title="Connexion">'+icon('login')+'</a>'}
    </div><output role="status"></output>`;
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
  dock.append(link('./','Accueil'));
  if(account.user){
    const book=copy('carnet/');
    book.querySelector('span').textContent='Carnet';
    const cart=copy('panier/');
    cart.querySelector('span').textContent='Liste';
    function updateBadge(){
      const count=header.querySelector('.basket b');
      cart.querySelector('b').textContent=count.textContent;
      cart.setAttribute('aria-label',count.parentElement.getAttribute('aria-label'));
    }
    for(const event of ['pageshow','cartchange','plan-update'])window.addEventListener(event,updateBadge);
    updateBadge();
    dock.append(book,copy('menu/'),cart);
    items.append(copy('profil/'));
    for(const guide of document.querySelectorAll('.footer nav a'))items.append(guide.cloneNode(true));
  }else{
    dock.append(link('saisons/','Saisons'),link('nutrition/','Nutrition'));
    items.append(link('apprendre/','Apprendre à cuisiner'),link('monde/','Cuisines du monde'),link('techniques/', 'Techniques culinaires'),link('dictionnaire/','Dictionnaire culinaire'));
  }
  const search=document.createElement('button');
  search.type='button';
  search.className='dock-search';
  search.id='dock-search';
  search.setAttribute('aria-label','Rechercher une recette');
  search.setAttribute('aria-haspopup','dialog');
  search.setAttribute('aria-controls','global-search');
  search.innerHTML=icon('search');
  search.onclick=openSearch;
  dock.append(more);
  const dockbar=document.createElement('div');
  dockbar.className='dockbar';
  dockbar.append(dock,search);
  document.body.append(dockbar,sheet);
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
    if(!sheet.open)return;
    if(event.target.closest('.dock-caption button'))dismissSheet(sheet);
    const anchor=event.target.closest('a[href]');
    if(anchor&&!event.defaultPrevented&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){
      event.preventDefault();
      dismissSheet(sheet,()=>anchor.click());
    }
  };
  const status=sheet.querySelector('output');
  sheet.querySelector('[data-report]').onclick=()=>{
    const report=document.createElement('dialog');
    report.className='book-dialog bug-report';
    prepareSheet(report);
    report.setAttribute('aria-labelledby','report-title');
    report.innerHTML=`<header><h2 id="report-title">Signaler un bug</h2><button aria-label="Fermer">${icon('close')}</button></header>
      <form><label>Que s’est-il passé ?<textarea required maxlength="1200" rows="5" placeholder="Indique la page et les étapes pour reproduire le problème."></textarea></label>
      <p class="fine">Le message, ton nom et la page seront transmis à l’administrateur. N’indique aucun mot de passe.</p>
      <button class="primary-button">Envoyer</button></form>`;
    if(!account.user)report.querySelector('form').innerHTML='<p>Connecte-toi pour envoyer un message à l’administrateur.</p><a class="primary-button" href="connexion/">Connexion</a>';
    document.body.append(report);
    report.querySelector('header button').onclick=()=>dismissSheet(report);
    report.querySelector('form').onsubmit=async e=>{
      e.preventDefault();
      const field=report.querySelector('textarea');
      if(!field.value.trim()){field.value='';field.reportValidity();return;}
      const submit=report.querySelector('form button');
      submit.disabled=true;
      try{
        const {sendReport}=await import('./account.js?v=variants55');
        await sendReport(field.value);
        status.textContent='Signalement envoyé.';
        report.querySelector('form').innerHTML='<p role="status">Signalement envoyé. Merci !</p>';
      }catch{
        report.querySelector('.fine').textContent='Envoi non confirmé. Vérifie ta connexion ou réessaie plus tard.';
        submit.disabled=false;
      }
    };
    report.onclose=()=>report.remove();
    status.textContent='';
    report.showModal();
  };
  const locale=sheet.querySelector('select');
  locale.value=localStorage.getItem('reshipinoto.language')||'fr';
  locale.onchange=()=>{
    localStorage.setItem('reshipinoto.language',locale.value);
    location.reload();
  };
  const desktop=locale.cloneNode(true);
  desktop.className='footer-language';
  desktop.value=locale.value;
  desktop.onchange=()=>{locale.value=desktop.value;locale.onchange();};
  document.querySelector('.footer-inner').append(desktop);
  sheet.querySelector('[data-send]').onclick=async()=>{
    const url=new URL('./',document.baseURI).href;
    status.textContent='';
    try{
      if(navigator.share)await navigator.share({title:'Reshipinoto',url});
      else{await navigator.clipboard.writeText(url);status.textContent='Lien copié';}
    }catch(error){if(error.name!=='AbortError')status.textContent=url;}
  };
  const exit=sheet.querySelector('[data-exit]');
  if(exit)exit.onclick=async()=>{
    exit.disabled=true;
    try{await (await import('./account.js?v=variants55')).disconnect();}
    catch{status.textContent='Déconnexion impossible';exit.disabled=false;}
  };
  sheet.onclose=()=>{
    status.textContent='';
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


import { icon } from './ink.js?v=compat1';
import './dialogs.js?v=compat1';
import {installGlobalSearch} from './global-search.js?v=variants55';
import { installDock } from './dock.js?v=variants55';
import { readCart } from './basket-store.js?v=variants55';

const header=document.querySelector('.masthead-inner');
const basket=header.querySelector('.basket');
function refreshBasket(){
  const n=readCart().entries.length;
  const badge=basket.querySelector('b');
  badge.textContent=n>99?'99+':n||'';
  badge.classList.toggle('many',n>99);
  basket.setAttribute('aria-label','Ma liste de courses · '+n);
}
for(const event of ['cartchange','plan-update','pageshow'])window.addEventListener(event,refreshBasket);
refreshBasket();
header.querySelector('nav').append(basket);
header.classList.add('app-header');

import {account,ready} from './account.js?v=variants55';
const nav=header.querySelector('nav');
function navLink(file,title,iconOnly=false){
  const a=document.createElement('a');
  a.href=file;
  a.title=title;
  a.dataset.short=title.split(' ').includes('carnet')?'Carnet':title.split(' ')[0];
  a.setAttribute('aria-label',title);

  a.innerHTML=icon(file==='connexion/'?'profil/':file)+(iconOnly?'':'<span>'+title+'</span>');
  return a;
}
for(const link of document.querySelectorAll('.footer nav a')){
  link.insertAdjacentHTML('afterbegin',icon(link.getAttribute('href')==='connexion/'?'profil/':link.getAttribute('href')));
}
await ready;
const accountLink=navLink(account.user?'profil/':'connexion/',account.user?'Profil':'Connexion');
accountLink.className='account-link';
nav.append(accountLink);
if(!account.user){
  header.querySelector('[href="menu/"]').remove();
  basket.remove();
}else{
  refreshBasket();
  header.querySelector('[href="menu/"]').hidden=false;
  basket.hidden=false;
  nav.prepend(navLink('carnet/','Mon carnet'));
}


for(const link of document.querySelectorAll('.masthead nav a')){
  const svg=link.querySelector('svg');
  if(svg)svg.outerHTML=icon(link.getAttribute('href')==='connexion/'?'profil/':link.getAttribute('href'));
}

const openSearch=installGlobalSearch();
const searchButton=document.createElement('button');
searchButton.type='button';
searchButton.className='global-search-trigger';
searchButton.setAttribute('aria-label','Rechercher une recette');
searchButton.setAttribute('aria-haspopup','dialog');
searchButton.setAttribute('aria-controls','global-search');
searchButton.title='Rechercher une recette (Ctrl ou ⌘ K)';
searchButton.innerHTML=icon('search')+'<span>Rechercher</span>';
searchButton.onclick=openSearch;
nav.prepend(searchButton);
installDock(nav,navLink,account,openSearch);
const guides=document.createElement('div');
guides.className='desktop-guides';
guides.innerHTML=`<button type="button" class="guides-toggle" aria-label="Guides de cuisine" aria-expanded="false" aria-controls="desktop-guides-panel">${icon('more')}</button><div id="desktop-guides-panel" class="guides-panel" inert hidden></div>`;
const toggle=guides.querySelector('button'),guidePanel=guides.querySelector('.guides-panel');
document.querySelectorAll('.footer nav a').forEach(link=>guidePanel.append(link.cloneNode(true)));
nav.append(guides);
function setGuides(open,focus=false){
  toggle.setAttribute('aria-expanded',String(open));
  guidePanel.hidden=!open;
  guidePanel.inert=!open;
  if(focus)toggle.focus();
}
toggle.onclick=()=>setGuides(toggle.getAttribute('aria-expanded')!=='true');
document.addEventListener('pointerdown',e=>{if(!guides.contains(e.target))setGuides(false);});
document.addEventListener('focusin',e=>{if(!guides.contains(e.target))setGuides(false);});
guides.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();setGuides(false,true);}});
guidePanel.addEventListener('click',e=>{if(e.target.closest('a'))setGuides(false);});
window.addEventListener('routechange',()=>setGuides(false));
matchMedia('(max-width: 1024px)').addEventListener('change',()=>setGuides(false));
if(account.user)import('./account.js?v=variants55').then(m=>m.trackActivity?.());
document.querySelector('.footer-inner').append(document.getElementById('dock-sheet').querySelector('[data-report]').cloneNode(true));
const feedback=document.querySelector('.footer-inner [data-report]');
feedback.className='filter';
feedback.onclick=()=>document.querySelector('#dock-sheet [data-report]').click();
window.installThemePicker?.();
if(['en','es','it'].includes(localStorage.getItem('reshipinoto.language'))){
  const {localize}=await import('./languages.js?v=home50');
  localize(localStorage.getItem('reshipinoto.language'));
}

const standalone=matchMedia('(display-mode: standalone)');
function showInstall(){
  const target=document.querySelector('#member .profile-summary');
  if(!target||document.querySelector('.install-app')||standalone.matches||navigator.standalone)return;
  const panel=document.createElement('details');
  panel.className='install-app';
  panel.innerHTML=`<summary><span class="install-app-icon">${icon('download')}</span><span><strong>Installer Reshipinoto</strong><small>Accès direct depuis ton écran d’accueil</small></span><span class="install-chevron">${icon('next')}</span></summary>
    <p><strong>iPhone ou iPad</strong> · Dans Safari, touche Partager puis « Sur l’écran d’accueil ». Active « Ouvrir comme app web » si proposé et confirme avec Ajouter.</p>
    <p><strong>Android</strong> · Dans Chrome, ouvre ⋮ puis « Ajouter à l’écran d’accueil » et « Installer ».</p>`;
  target.after(panel);
  const offer=()=>{
    if(!window.installOffer||panel.querySelector('button'))return;
    const button=document.createElement('button');
    button.className='primary-button';button.textContent='Installer maintenant';
    button.onclick=async()=>{
      const offer=window.installOffer;
      if(!offer)return;
      window.installOffer=null;button.remove();
      try{await offer.prompt();await offer.userChoice;}catch{/* Manual instructions remain visible. */}
    };
    panel.querySelector('summary').after(button);
  };
  panel.ontoggle=offer;
  window.addEventListener('beforeinstallprompt',()=>queueMicrotask(offer),{once:true});
  offer();
}
window.addEventListener('route-rendered',showInstall);
window.addEventListener('appinstalled',()=>document.querySelector('.install-app')?.remove());
showInstall();


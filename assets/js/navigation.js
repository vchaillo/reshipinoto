import { icon } from './ink.js?v=atelier1';
import './dialogs.js';
import { installDock } from './dock.js?v=author1';
import { readCart } from './basket-store.js?v=flow1';

const header=document.querySelector('.masthead-inner');
const basket=header.querySelector('.basket');
function refreshBasket(){
  const n=readCart().entries.length;
  const badge=basket.querySelector('b');
  badge.textContent=n>99?'99+':n||'';
  badge.classList.toggle('many',n>99);
  basket.setAttribute('aria-label','Panier · '+n);
}
for(const event of ['cartchange','plan-update','pageshow'])window.addEventListener(event,refreshBasket);
refreshBasket();
header.querySelector('nav').append(basket);
header.classList.add('app-header');

import {account,ready} from './account.js?v=flow1';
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

nav.prepend(navLink('monde/','Cuisines du monde'));
for(const link of document.querySelectorAll('.masthead nav a')){
  const svg=link.querySelector('svg');
  if(svg)svg.outerHTML=icon(link.getAttribute('href')==='connexion/'?'profil/':link.getAttribute('href'));
}

installDock(nav,navLink,account);
if(account.user)import('./account.js?v=flow1').then(m=>m.trackActivity?.());
document.querySelector('.footer-inner').append(document.getElementById('dock-sheet').querySelector('[data-report]').cloneNode(true));
const feedback=document.querySelector('.footer-inner [data-report]');
feedback.className='filter';
feedback.onclick=()=>document.querySelector('#dock-sheet [data-report]').click();
window.installThemePicker?.();
if(['en','es','it'].includes(localStorage.getItem('reshipinoto.language'))){
  const {localize}=await import('./languages.js');
  localize(localStorage.getItem('reshipinoto.language'));
}

const standalone=matchMedia('(display-mode: standalone)');
function showInstall(){
  const target=document.querySelector('#member .profile-summary');
  if(!target||target.querySelector('.install-app')||standalone.matches||navigator.standalone)return;
  const panel=document.createElement('details');
  panel.className='install-app';
  panel.innerHTML=`<summary>Installer l’application</summary>
    <p><strong>iPhone ou iPad</strong> · Dans Safari, touche Partager puis « Sur l’écran d’accueil ». Active « Ouvrir comme app web » si proposé et confirme avec Ajouter.</p>
    <p><strong>Android</strong> · Dans Chrome, ouvre ⋮ puis « Ajouter à l’écran d’accueil » et « Installer ».</p>`;
  target.append(panel);
  const offer=()=>{
    if(!window.installOffer||panel.querySelector('button'))return;
    const button=document.createElement('button');
    button.className='filter';button.textContent='Installer maintenant';
    button.onclick=async()=>{
      const offer=window.installOffer;
      if(!offer)return;
      window.installOffer=null;button.remove();
      try{await offer.prompt();await offer.userChoice;}catch{/* Manual instructions remain visible. */}
    };
    panel.querySelector('summary').after(button);
  };
  panel.ontoggle=offer;
  offer();
}
window.addEventListener('route-rendered',showInstall);
window.addEventListener('appinstalled',()=>document.querySelector('.install-app')?.remove());
showInstall();

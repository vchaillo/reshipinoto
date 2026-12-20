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
window.installThemePicker?.();
if(['en','es','it'].includes(localStorage.getItem('reshipinoto.language'))){
  const {localize}=await import('./languages.js');
  localize(localStorage.getItem('reshipinoto.language'));
}

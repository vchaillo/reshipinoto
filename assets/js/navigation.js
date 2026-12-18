import { icon } from './ink.js';
import './dialogs.js';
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

  a.innerHTML=icon(file)+(iconOnly?'':'<span>'+title+'</span>');
  return a;
}
await ready;
const accountLink=navLink('profil/',account.user?'Profil':'Connexion');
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
  if(account.owner)nav.insertBefore(navLink('importer/','Importer une recette'),basket);
}

for(const link of document.querySelectorAll('.masthead nav a, .footer nav a')){
  const svg=link.querySelector('svg');
  if(svg)svg.outerHTML=icon(link.getAttribute('href'));
}

// Keep the normal website navigation when the app is opened in a browser tab.
if(navigator.standalone || matchMedia('(display-mode: standalone)').matches){
  const {installDock}=await import('./dock.js?v=toque1');
  installDock(nav,navLink,account);
}
window.installThemePicker?.(header);

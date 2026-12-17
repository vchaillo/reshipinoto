import './dialogs.js';
import { readCart } from './basket-store.js';

const header=document.querySelector('.masthead-inner');
const basket=header.querySelector('.basket');
function refreshBasket(){
  const n=readCart().entries.length;
  basket.querySelector('b').textContent=n||'';
  basket.setAttribute('aria-label','Panier · '+n);
}
for(const event of ['cartchange','storage','pageshow'])window.addEventListener(event,refreshBasket);
refreshBasket();
header.querySelector('nav').append(basket);
header.classList.add('app-header');

import {account,ready} from './account.js?v=book2';
const nav=header.querySelector('nav');
function navLink(file,title,path,iconOnly=false){
  const a=document.createElement('a');
  a.href=file;
  a.title=title;
  a.setAttribute('aria-label',title);
  if(location.pathname.endsWith('/'+file))a.setAttribute('aria-current','page');
  a.innerHTML='<svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'+(iconOnly?'':'<span>'+title+'</span>');
  return a;
}
await ready;
if(account.user){
  nav.prepend(navLink('carnet.html','Mon carnet','M6 3h14v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM3 18a3 3 0 0 1 3-3h14M8 3v12'));
  if(account.owner)nav.insertBefore(navLink('idees.html','Importer une recette','M12 3v13m-5-5 5 5 5-5M4 15v6h16v-6'),basket);
}
const accountLink=navLink('profil.html',account.user?'Mon profil':'Connexion','M4 21a8 7 0 0 1 16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',true);
accountLink.className='account-link';
nav.append(accountLink);

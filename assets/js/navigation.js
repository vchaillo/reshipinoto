import './dialogs.js';
import { readCart } from './basket-store.js';
import { ready,account } from './account.js';
const header=document.querySelector('.masthead-inner');
const basket=header.querySelector('.basket');
function refreshBasket(){
  const n=readCart().entries.length;
  basket.querySelector('b').textContent=n||'';
  basket.setAttribute('aria-label','Panier · '+n);
}
for(const event of ['cartchange','storage','pageshow'])window.addEventListener(event,refreshBasket);
refreshBasket();
const link=document.createElement('a');
link.href='profil.html';
link.className='account-link';
if(location.pathname.endsWith('/profil.html'))link.setAttribute('aria-current','page');
header.querySelector('nav').append(basket,link);
header.classList.add('app-header');
function draw(user){
  const label=user?'Profil':'Connexion';
  const path=user?'M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0':'M14 4h6v16h-6M3 12h12m-5-5 5 5-5 5';
  link.setAttribute('aria-label',label);
  link.innerHTML='<svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg><span>'+label+'</span>';
}
draw(null);
ready.then(()=>draw(account.user));

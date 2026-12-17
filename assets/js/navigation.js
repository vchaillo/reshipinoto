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

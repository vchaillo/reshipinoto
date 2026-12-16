import { readCart } from './cart.js';
const header = document.querySelector('.masthead-inner');
const links = header.querySelector('nav');
const menu = document.createElement('dialog');
menu.id = 'mobile-menu';
menu.setAttribute('aria-label','Navigation');
menu.innerHTML = `<form method="dialog"><strong>Reshipinoto</strong><button aria-label="Fermer le menu">×</button></form>
  <nav><a href="index.html">Mon carnet</a>${links.innerHTML}</nav>
  <a class="menu-import" href="idees.html#import">＋ Importer une recette</a>`;
document.body.append(menu);
const toggle = document.createElement('button');
toggle.className='mobile-toggle';
toggle.setAttribute('aria-controls',menu.id);
toggle.setAttribute('aria-label','Ouvrir le menu');
toggle.setAttribute('aria-expanded','false');
toggle.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 8h18M3 16h18"/></svg>';
toggle.onclick=()=>{ menu.showModal(); toggle.setAttribute('aria-expanded','true'); };
menu.onclose=()=>toggle.setAttribute('aria-expanded','false');
menu.onclick=event=>{ if(event.target===menu || event.target.closest('a')) menu.close(); };
const add=document.createElement('a');
add.href='idees.html#import';
add.className='mobile-add';
add.setAttribute('aria-label','Importer une recette');
add.textContent='＋';
const basket=document.createElement('a');
basket.href='panier.html';
basket.className='basket';
basket.innerHTML='<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9h20l-3 11H5zM6 9l4-6m8 6-4-6M9 13v3m6-3v3"/></svg><b></b>';
function refreshBasket(){
  const n=readCart().entries.length;
  basket.querySelector('b').textContent=n||'';
  basket.setAttribute('aria-label','Panier · '+n);
}
for(const event of ['cartchange','storage','pageshow']) window.addEventListener(event,refreshBasket);
refreshBasket();
header.append(add,basket,toggle);
header.classList.add('app-header');
matchMedia('(min-width: 891px)').addEventListener('change',e=>{if(e.matches)menu.close();});

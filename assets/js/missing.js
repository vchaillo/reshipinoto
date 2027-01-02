import {catalog} from './account.js?v=variants55';
import {cover,escape} from './recipe-view.js?v=variants55';

export function suggest(container,recipes){
  const cards=container.querySelector('.lost-recipes');
  const pool=recipes.filter(r=>!r.incomplete&&!r.review&&!r.noPhoto&&!r.local);
  const picks=[];
  for(const category of ['Entrées','Plats','Desserts']){
    const group=pool.filter(r=>r.category===category&&!picks.includes(r));
    if(group.length)picks.push(group[Math.floor(Math.random()*group.length)]);
  }
  for(const r of pool){
    if(picks.length===3)break;
    if(!picks.includes(r))picks.push(r);
  }
  if(!picks.length)return;
  cards.innerHTML=picks.map(r=>`<a href="./#recette/${encodeURIComponent(r.id)}">
    ${cover(r,true)}<span>${escape(r.category)}</span><strong>${escape(r.name)}</strong></a>`).join('');
  cards.parentElement.hidden=false;
}
export async function mount(signal){
  const main=document.getElementById('main');
  main.append(document.getElementById('missing-content').content.cloneNode(true));
  try{
    const rows=await catalog();
    if(!signal.aborted)suggest(main,rows);
  }catch{
    // Keep the illustrated recovery links available when the catalogue is offline.
  }
}


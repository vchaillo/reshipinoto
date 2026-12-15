import { produce, icons } from '../../data/produce.js';
const months = 'Janvier Février Mars Avril Mai Juin Juillet Août Septembre Octobre Novembre Décembre'.split(' ');
const current = new Date().getMonth()+1;
const get = id => document.getElementById(id);
const art = name => {
  const [sheet, x, y] = icons[name];
  return `<i aria-hidden="true" style="background-image:url(assets/produce/${sheet}.webp);background-position:${x*50}% ${y*100/3}%"></i>`;
};
const button = name => `<button data-food="${name}">${art(name)}<span>${name}</span></button>`;
const norm = s => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
const calendar = Object.assign({},...produce);
const recipes = fetch('data/recipes.json').then(r=>r.json()).catch(()=>null);
function draw(){
  const annual = location.hash === '#annee';
  const m = months[Number(location.hash.slice(1))-1] ? Number(location.hash.slice(1)) : current;
  get('title').textContent = annual ? 'Toute l’année' : months[m-1];
  get('season').textContent = annual ? Object.keys(calendar).length+' produits' : ['Hiver','Printemps','Été','Automne'][Math.floor(m%12/3)];
  get('month').innerHTML = months.map((label,i)=>'<a aria-label="'+label+'" href="#'+(i+1)+'" '+(!annual && m===i+1?'aria-current="date"':'')+'>'+(i===5?'Juin':i===6?'Juil':label.slice(0,3))+'</a>').join('');
  get('annual').setAttribute('aria-current',annual?'page':'false');
  get('query').hidden = !annual;
  get('lists').innerHTML = produce.map((group,i)=>{
    const names = Object.keys(group).sort((a,b)=>a.localeCompare(b,'fr')).filter(n=>annual ? norm(n).includes(norm(get('query').value.trim())) : group[n].includes(m));
    if(!names.length)return '';
    const title = '<h2>'+(i?'Légumes':'Fruits')+' <small>'+names.length+'</small></h2>';
    if(!annual)return '<section>'+title+'<div class="foods">'+names.map(button).join('')+'</div></section>';
    return '<section>'+title+'<table><thead><tr><th>Produit</th>'+months.map(n=>'<th scope="col"><abbr title="'+n+'">'+n[0]+'</abbr></th>').join('')+'</tr></thead><tbody>'+names.map(n=>'<tr><th scope="row">'+button(n)+'</th>'+months.map((label,j)=>group[n].includes(j+1)?'<td aria-label="'+label+'">●</td>':'<td></td>').join('')+'</tr>').join('')+'</tbody></table></section>';
  }).join('') || '<p>Aucun produit trouvé.</p>';
  get('lists').classList.toggle('year',annual);
}
document.addEventListener('click',async e=>{
  const name = e.target.closest('[data-food]')?.dataset.food;
  if(!name)return;
  get('food').innerHTML=art(name)+'<h2>'+name+'</h2><p>'+calendar[name].map(m=>months[m-1]).join(' · ')+'</p>';
  const links=get('matches');
  links.textContent='Recherche dans le carnet…';
  get('sheet').showModal();
  const explore=document.createElement('a');
  explore.href='idees.html?ingredient='+encodeURIComponent(name);
  explore.textContent='Chercher sur le Web ↗';
  const data=await recipes;
  if(!data){links.replaceChildren(explore);return;}
  const word=norm(name).replace(' de paris','').replace('petit pois','petits? pois').replace(' de bruxelles','x? de bruxelles');
  const pattern=new RegExp('(^|[^a-z])'+word+'[sx]?(?![a-z])'+(name==='Pomme'?'(?! de terre)':''));
  const found=data.filter(r=>r.sections['Ingrédients'].some(line=>pattern.test(norm(line.text))));
  links.replaceChildren();
  if(!found.length)links.textContent='Pas encore de recette associée dans le carnet.';
  for(const recipe of found){
    const a=document.createElement('a');
    a.href='index.html#recette/'+recipe.id;
    a.textContent=recipe.name+' ↗';
    links.append(a);
  }
  links.append(explore);
});
get('query').oninput=draw;
window.addEventListener('hashchange',draw);
draw();

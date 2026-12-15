const produce = [
 {
  "Citron": [1,2,11,12],
  "Clémentine": [1,2,11,12],
  "Kaki": [1,10,11,12],
  "Kiwi": [1,2,3,11,12],
  "Mandarine": [1,2,11,12],
  "Orange": [1,2,3,12],
  "Poire": [1,2,3,8,9,10,11,12],
  "Pomme": [1,2,3,4,8,9,10,11,12],
  "Pamplemousse": [2,3,4,5,6],
  "Rhubarbe": [4,5,6],
  "Fraise": [5,6,7],
  "Abricot": [6,7,8],
  "Cassis": [6,7,8],
  "Cerise": [6,7],
  "Framboise": [6,7,8],
  "Groseille": [6,7,8],
  "Melon": [6,7,8,9],
  "Pastèque": [6,7,8,9],
  "Pêche": [6,7,8,9],
  "Figue": [7,8,9,10],
  "Myrtille": [7,8,9],
  "Nectarine": [7,8],
  "Prune": [7,8,9],
  "Mirabelle": [8,9],
  "Mûre": [8,9],
  "Noisette": [9,10,11],
  "Noix": [9,10],
  "Raisin": [9,10],
  "Châtaigne": [10,11],
  "Coing": [10]
 },
 {
  "Betterave": [1,2,3,4,10,11,12],
  "Carotte": [1,2,3,9,10,11,12],
  "Céleri": [1,2,3,10,11,12],
  "Champignon de Paris": [1,2,3,4,5,6,7,8,9,10,11,12],
  "Chou": [1,2,3,10,11,12],
  "Chou de Bruxelles": [1,2,3,10,11,12],
  "Chou-fleur": [1,2,3,9,10,11,12],
  "Courge": [1,9,10,11,12],
  "Cresson": [1,2,3,4,5,9,10,11,12],
  "Endive": [1,2,3,4,10,11,12],
  "Épinard": [1,2,3,4,5,9,10,11,12],
  "Mâche": [1,2,10,11,12],
  "Navet": [1,2,3,4,5,10,11,12],
  "Oignon": [1,2,3,4,9,10,11,12],
  "Panais": [1,2,3,10,11,12],
  "Poireau": [1,2,3,4,9,10,11,12],
  "Potiron": [1,9,10,11,12],
  "Salsifis": [1,2,11,12],
  "Topinambour": [1,2,11,12],
  "Radis": [3,4,5,6,7],
  "Asperge": [4,5,6],
  "Fenouil": [4,6,7,8,9,10,11],
  "Salade": [4,5,6,7,8,9,10],
  "Artichaut": [5,6,7,8,9],
  "Concombre": [5,6,7,8,9,10],
  "Courgette": [5,6,7,8,9,10],
  "Petit pois": [5,6,7],
  "Aubergine": [6,7,8,9],
  "Blette": [6,7,8,9,10],
  "Haricot vert": [6,7,8,9,10],
  "Poivron": [6,7,8,9],
  "Tomate": [6,7,8,9],
  "Ail": [7,8,9,10,11,12],
  "Maïs": [7,8,9],
  "Brocoli": [9,10,11],
  "Échalote": [10,11,12]
 }
];
const pictures = 'Pomme Poire Clémentine Kiwi Fraise Cerise Abricot Raisin Carotte Poireau Potiron Chou-fleur Tomate Courgette Aubergine Artichaut'.split(' ');
const months = 'Janvier Février Mars Avril Mai Juin Juillet Août Septembre Octobre Novembre Décembre'.split(' ');
const current = new Date().getMonth()+1;
const get = id => document.getElementById(id);
const art = name => {
  const i = pictures.indexOf(name);
  return i < 0 ? '' : '<i aria-hidden="true" style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></i>';
};
const button = name => '<button data-food="'+name+'">'+name+'</button>';
const norm = s => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
const calendar = Object.assign({},...produce);
const recipes = fetch('recipes.json?v=2').then(r=>r.json()).catch(()=>null);
function draw(){
  const annual = location.hash === '#annee';
  const m = months[Number(location.hash.slice(1))-1] ? Number(location.hash.slice(1)) : current;
  get('title').textContent = annual ? 'Toute l’année' : months[m-1];
  get('season').textContent = annual ? '66 produits' : ['Hiver','Printemps','Été','Automne'][Math.floor(m%12/3)];
  get('month').innerHTML = months.map((label,i)=>'<a aria-label="'+label+'" href="#'+(i+1)+'" '+(!annual && m===i+1?'aria-current="date"':'')+'>'+(i===5?'Juin':i===6?'Juil':label.slice(0,3))+'</a>').join('');
  get('annual').setAttribute('aria-current',annual?'page':'false');
  get('basket').hidden = annual;
  get('query').hidden = !annual;
  if(!annual){
    const featured = pictures.filter(n=>calendar[n].includes(m));
    get('basket').innerHTML = featured.map(n=>'<button data-food="'+n+'">'+art(n)+n+'</button>').join('');
  }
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
  const data=await recipes;
  if(!data){links.textContent='Recettes indisponibles.';return;}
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
});
get('query').oninput=draw;
window.addEventListener('hashchange',draw);
draw();

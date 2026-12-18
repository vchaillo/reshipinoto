import { minutes, duration } from './prep.js';
import { setupPrinting } from './printing.js?v=flow1';
import { renderRecipe,escape } from './recipe-view.js?v=rice1';
import { attachAllergens } from './allergens.js';
import { ingredientLinks } from './catalog.js?v=month2';
import { produce, icons } from '../../data/produce.js';
import { seasonalRecipes } from './catalog.js?v=month2';

export async function mount(signal,navigate) {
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
let admin=false;
const recipes = import('./account.js?v=flow1').then(async m=>{await m.ready;admin=m.account.owner;return m.catalog();}).then(rows=>{
  attachAllergens(rows,ingredientLinks(rows,escape));
  return rows;
}).catch(()=>null);
const monthly=[];
let previousMonth, motion, titleMotion;
const compact = () => document.documentElement.classList.contains('app-compact');
const date = get('title').parentElement;
const heading = document.createElement('div');
heading.style.cssText='display:flex;align-items:center;gap:6px;min-width:0;justify-content:center;flex-wrap:wrap';
const title=get('title'), season=get('season');
const arrow = (direction,label) => {
  const button=document.createElement('button');
  button.type='button';
  button.setAttribute('aria-label',label);
  button.style.cssText='display:grid;place-items:center;width:46px;height:46px;flex:none;padding:0;border:0;border-radius:50%;background:var(--cream);color:var(--accent)';
  button.innerHTML='<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+(direction<0?'M20 12H4m7-7-7 7 7 7':'M4 12h16m-7-7 7 7-7 7')+'"/></svg>';
  button.onclick=()=>{const month=previousMonth===13?current:previousMonth||current;location.hash=String((month-1+direction+12)%12+1);};
  return button;
};
const back=arrow(-1,'Mois précédent'), forward=arrow(1,'Mois suivant');
function syncNavigation(){
  const annual=location.hash==='#annee', mobile=compact();
  get('month').hidden=mobile;
  get('month').style.display=mobile?'none':'';
  if(mobile&&!annual){
    if(heading.parentElement!==date){date.append(back,heading,forward);heading.append(title,season);}
    date.style.cssText='display:grid;grid-template-columns:46px minmax(0,1fr) 46px;gap:6px;align-items:center';
    title.style.cssText='margin:0;text-align:center;font-size:clamp(1.6rem,7.7vw,2.7rem)';
  }else{
    if(heading.parentElement===date){date.append(title,season);back.remove();heading.remove();forward.remove();}
    date.style.cssText='';title.style.cssText='';
  }
}
const observer=new MutationObserver(syncNavigation);
observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
signal.addEventListener('abort',()=>{observer.disconnect();titleMotion?.cancel();},{once:true});
function slide(direction){
  motion?.cancel();
  if(!window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches)return;
  const panel=get('spread').dataset.view==='recipes'?'monthly':'lists';
  const target=get('spread').classList.contains('annual')||window.matchMedia('(min-width:821px)').matches
    ? get('spread') : get(panel);
  motion=target.animate([
    {transform:'translateX('+direction*(target===get('spread')?5:28)+'%)',opacity:.25},
    {transform:'translateX(0)',opacity:1}
  ],{duration:320,easing:'cubic-bezier(.22,.75,.22,1)'});
}
signal.addEventListener('abort',()=>motion?.cancel(),{once:true});
function selectView(view,animate=true){
  if(get('spread').dataset.view===view)return;
  get('season-switch').dataset.view=view;
  get('spread').dataset.view=view;
  get('see-recipes').setAttribute('aria-pressed',String(view==='recipes'));
  get('see-produce').setAttribute('aria-pressed',String(view==='produce'));
  if(animate)slide(view==='recipes'?1:-1);
}
get('see-recipes').onclick=()=>selectView('recipes');
get('see-produce').onclick=()=>selectView('produce');

function importButton(name){
  const a=document.createElement('a');
  a.href=admin?'importer/'+(name?'?ingredient='+encodeURIComponent(name):''):'https://www.google.com/search?q='+encodeURIComponent('recette '+(name||'de saison'));
  a.className='action import-recipe';
  a.textContent=admin?'Importer une recette':'Rechercher sur le Web';
  return a;
}
let revision=0;
async function showRecipes(month,annual){
  const version=++revision;
  get('monthly').hidden=annual;
  get('season-switch').hidden=annual;
  get('spread').classList.toggle('annual',annual);
  get('print-picker').disabled=true;
  monthly.length=0;
  if(annual)return;
  get('month-count').textContent='';
  const cards=get('month-cards'),empty=get('month-empty');
  cards.innerHTML='';
  empty.hidden=false;
  empty.textContent='Chargement des recettes…';
  const data=await recipes;
  if(signal.aborted||version!==revision)return;
  if(!data){empty.textContent='Le carnet est momentanément indisponible.';return;}
  const matches=seasonalRecipes(data,month,{includeUnpictured:true});
  get('month-count').textContent=matches.length;
  if(!matches.length){
    empty.textContent='Pas encore de recette pour ce mois.';
    empty.append(importButton());
    return;
  }
  empty.hidden=true;
  monthly.push(...matches.map(({recipe})=>({recipe,text:norm([recipe.name,recipe.chef,...recipe.sections.Ingrédients.map(line=>line.text)].join(' '))})));
  cards.replaceChildren(...matches.map(({recipe,inSeason})=>{
    const a=document.createElement('a'),label=document.createElement('span');
    a.href='./#recette/'+encodeURIComponent(recipe.id);
    if(recipe.noPhoto || (recipe.local&&!recipe.photo)){
      const placeholder=document.createElement('img');
      placeholder.src='assets/images/recipe-notebook.webp';placeholder.alt='';placeholder.setAttribute('aria-hidden','true');a.append(placeholder);
    }else{
      const img=document.createElement('img');
      img.src=recipe.photo||'assets/images/'+recipe.id+'.webp';
      img.alt='';img.loading='lazy';a.append(img);
    }
    label.textContent='Prépa ≈ '+duration(minutes(recipe))+' · '+inSeason.join(' · ');
    a.append(label,recipe.name);
    return a;
  }));
  get('print-picker').disabled=false;
}
function draw(){
  const annual = location.hash === '#annee';
  const m = months[Number(location.hash.slice(1))-1] ? Number(location.hash.slice(1)) : current;
  if(location.hash==='#recettes')selectView('recipes',false);
  showRecipes(m,annual);
  get('title').textContent = annual ? 'Toute l’année' : months[m-1];
  get('season').textContent = annual ? Object.keys(calendar).length+' produits' : ['Hiver','Printemps','Été','Automne'][Math.floor(m%12/3)];
  get('month').innerHTML = months.map((label,i)=>'<a aria-label="'+label+'" href="saisons/#'+(i+1)+'" '+(!annual && m===i+1?'aria-current="date"':'')+'>'+(i===5?'Juin':i===6?'Juil':label.slice(0,3))+'</a>').join('');
  syncNavigation();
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
  const position=annual?13:m;
  if(previousMonth && position!==previousMonth){
    const step=position-previousMonth;
    const direction=Math.abs(step)===11&&!annual&&previousMonth!==13?-Math.sign(step):Math.sign(step);
    slide(direction);
    titleMotion?.cancel();
    if(compact() && window.matchMedia('(prefers-reduced-motion: no-preference)').matches){
      titleMotion=get('title').animate([{transform:'translateX('+direction*24+'px)',opacity:.25},{transform:'translateX(0)',opacity:1}],{duration:320,easing:'cubic-bezier(.22,.75,.22,1)'});
      get('season').animate([{transform:'translateX('+direction*24+'px)',opacity:.25},{transform:'translateX(0)',opacity:1}],{duration:320,easing:'cubic-bezier(.22,.75,.22,1)'});
    }
  }
  previousMonth=position;
}
document.addEventListener('click',async e=>{
  const name = e.target.closest('[data-food]')?.dataset.food;
  if(!name)return;
  get('food').innerHTML=art(name)+'<h2>'+name+'</h2><p>'+calendar[name].map(m=>months[m-1]).join(' · ')+'</p>';
  const links=get('matches');
  links.textContent='Recherche dans le carnet…';
  get('sheet').showModal();
  const explore=importButton(name);

  const data=await recipes;
  if(!data){links.replaceChildren('Carnet indisponible.',explore);return;}
  const word=norm(name).replace(' de paris','').replace('petit pois','petits? pois').replace(' de bruxelles','x? de bruxelles');
  const pattern=new RegExp('(^|[^a-z])'+word+'[sx]?(?![a-z])'+(name==='Pomme'?'(?! de terre)':''));
  const found=data.filter(r=>r.sections['Ingrédients'].some(line=>pattern.test(norm(line.text))));
  links.replaceChildren();
  if(!found.length)links.textContent='Pas encore de recette associée dans le carnet.';
  for(const recipe of found){
    const a=document.createElement('a');
    a.href='./#recette/'+recipe.id;
    a.textContent=recipe.name+' ↗';
    links.append(a);
  }
  if(!found.length)links.append(explore);
},{signal});
setupPrinting({signal,
  selectedYield:new Map(),searchable:monthly,normalize:norm,escape,current:()=>null,results:()=>monthly,
  render:(recipe,options)=>renderRecipe(recipe,{...options,printing:true}),
  batchTitle:()=>'Recettes · '+get('title').textContent
});
get('query').oninput=draw;
window.addEventListener('hashchange',draw,{signal});
draw();
}

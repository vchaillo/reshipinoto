import {icon} from './ink.js?v=tiles1';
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
  const annual=location.hash==='#annee';
  const m=months[Number(location.hash.slice(1))-1]?Number(location.hash.slice(1)):current;
  get('month').hidden=true;
  get('month').style.display='none';
  if(heading.parentElement!==date){date.append(back,heading,forward);heading.append(title,season);}
  date.classList.add('season-date');
  heading.className='season-date-heading';
  heading.removeAttribute('style');
  back.hidden=forward.hidden=annual;
  back.style.display=forward.style.display=annual?'none':'grid';
  get('period-month').setAttribute('aria-current',annual?'false':'page');
  get('return-month').hidden=annual||m===current;
  get('period-month').parentElement.dataset.view=annual?'recipes':'produce';
}
signal.addEventListener('abort',()=>titleMotion?.cancel(),{once:true});
function slide(direction){
  motion?.cancel();
  if(!window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches)return;
  const panel=get('spread').dataset.view==='recipes'?'monthly':'lists';
  const target=get('spread').classList.contains('annual')||false
    ? get('spread') : get(panel);
  motion=target.animate([
    {transform:'translateX('+direction*(target===get('spread')?5:28)+'%)',opacity:.25},
    {transform:'translateX(0)',opacity:1}
  ],{duration:320,easing:'cubic-bezier(.22,.75,.22,1)'});
}
signal.addEventListener('abort',()=>motion?.cancel(),{once:true});
function importButton(name){
  const a=document.createElement('a');
  a.href=admin?'carnet/?new=1'+(name?'&ingredient='+encodeURIComponent(name):''):'https://www.google.com/search?q='+encodeURIComponent('recette '+(name||'de saison'));
  a.className='action import-recipe';
  a.textContent=admin?'Nouvelle recette':'Rechercher sur le Web';
  return a;
}
let revision=0;
async function showRecipes(month,annual){
  const version=++revision;
  get('monthly').hidden=annual;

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

  get('spread').classList.toggle('annual',annual);
  get('monthly').hidden=true;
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
    if(window.matchMedia('(prefers-reduced-motion: no-preference)').matches){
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
const share=get('season-share');
share.className='filter';
share.setAttribute('aria-label','Partager');
share.innerHTML=icon('share')+'<span>Partager</span>';
async function poster(month){
  const groups=produce.map(group=>Object.keys(group).filter(n=>!month||group[n].includes(month)).sort((a,b)=>a.localeCompare(b,'fr')));
  const canvas=document.createElement('canvas');
  canvas.width=1200;
  canvas.height=250+groups.reduce((sum,names)=>sum+116+(month?Math.ceil(names.length/5)*178:names.length*46),0);
  const c=canvas.getContext('2d');
  c.fillStyle='#fffbf3';c.fillRect(0,0,1200,canvas.height);
  function label(value,x,y,size,color='#382f26',max=1090,serif=false){
    c.fillStyle=color;c.font='600 '+size+'px '+(serif?'Georgia,serif':'system-ui');
    c.fillText(value,x,y,max);
  }
  const clay='#ad432b',green='#436949';
  label('RESHIPINOTO    /    FRANCE',55,62,24,clay);
  label(month?months[month-1]+' · Fruits et légumes':'Calendrier des saisons',52,147,69,'#382f26',1090,true);
  const sheets=new Map();
  if(month)await Promise.all([...new Set(groups.flat().map(n=>icons[n][0]))].map(async id=>{
    const img=new Image();img.src='assets/produce/'+id+'.webp';
    try{await img.decode();sheets.set(id,img);}catch{/* Keep labels readable offline. */}
  }));
  let top=166;
  groups.forEach((names,k)=>{
    const tone=k?green:clay;
    label(k?'Légumes':'Fruits',55,top+71,46,tone,280,true);
    if(!month)months.forEach((m,j)=>label(m.slice(0,3),355+j*67,top+68,22,tone,59));
    top+=98;
    names.forEach((name,i)=>{
      if(month){
        const x=55+(i%5)*220,y=top+Math.floor(i/5)*178;
        const [id,col,row]=icons[name],img=sheets.get(id);
        c.textAlign='center';
        if(img){
          const w=img.width/3,h=img.height/4;
          c.drawImage(img,col*w,row*h,w,h,x+40,y,120,120);
        }else label(name[0],x+100,y+88,66,tone);
        label(name,x+100,y+151,25,'#382f26',206);
        c.textAlign='left';
      }else{
        const y=top+i*46;
        if(i%2===0){c.fillStyle='#f4eee3';c.fillRect(44,y,1112,46);}
        label(name,55,y+32,24,'#382f26',284);
        for(const m of calendar[name]){
          c.fillStyle=tone;c.beginPath();c.arc(377+(m-1)*67,y+23,12,0,Math.PI*2);c.fill();
        }
      }
    });
    top+=18+(month?Math.ceil(names.length/5)*178:names.length*46);
  });
  label('Fruits et légumes de saison   ·   Reshipinoto',55,top+50,23,green);
  return new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
}
share.onclick=async()=>{
  const month=location.hash==='#annee'?0:Number(location.hash.slice(1))||current;
  const title=month?'Fruits et légumes · '+months[month-1]:'Calendrier des saisons';
  const dialog=document.createElement('dialog');
  dialog.className='book-dialog season-export';
  dialog.setAttribute('aria-label',title);
  dialog.innerHTML=`<header><h2>${title}</h2><button aria-label="Fermer">${icon('close')}</button></header>
    <p role="status">Création de l’image…</p><img hidden alt="${title}">
    <footer><a class="filter" hidden>Télécharger</a><button class="book-cta" hidden>${icon('share')} Partager</button></footer>`;
  document.body.append(dialog);
  let url;
  const close=()=>dialog.close();
  signal.addEventListener('abort',close,{once:true});
  dialog.onclose=()=>{signal.removeEventListener('abort',close);if(url)URL.revokeObjectURL(url);dialog.remove();};
  dialog.querySelector('header button').onclick=close;
  dialog.onclick=e=>{if(e.target===dialog&&e.clientX!==undefined){
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();
  }};
  dialog.showModal();
  const status=dialog.querySelector('p');
  try{
    const blob=await poster(month);
    if(!dialog.open)return;
    const image=dialog.querySelector('img'),link=dialog.querySelector('a'),send=dialog.querySelector('footer button');
    image.src=link.href=url=URL.createObjectURL(blob);
    link.download='reshipinoto-'+(month?months[month-1].toLowerCase():'calendrier')+'.png';
    image.hidden=link.hidden=false;status.textContent='';
    const files=[new File([blob],link.download,{type:'image/png'})];
    if(navigator.canShare?.({files})){
      send.hidden=false;
      send.onclick=async()=>{
        try{await navigator.share({files,title});}
        catch(error){if(error.name!=='AbortError')status.textContent='Télécharge l’image pour la partager.';}
      };
    }
  }catch{status.textContent='Création impossible. Réessaie dans un instant.';}
};
get('query').oninput=draw;
window.addEventListener('hashchange',draw,{signal});
draw();
}


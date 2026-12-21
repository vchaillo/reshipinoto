import {shareText} from './notebook.js?v=booknext1';
import {prepareSheet,dismissSheet} from './dialogs.js';
import { minutes, duration } from './prep.js';
import { icon } from './ink.js';
import { suggestMeal, sequence, alternatives } from './single-meal.js?v=prep1';
import { seasonalRecipes } from './catalog.js?v=season2';
import { warning } from './preferences.js';
import { budget, euros } from './budget.js';
import { escape, cover } from './recipe-view.js?v=rice1';

export function setupMealPicker(recipes,accepts,preferred,profile){
  const dialog=document.querySelector('#meal-picker');
  if(!dialog?.showModal)return;
  prepareSheet(dialog).classList.add('always-sheet');
  dialog.querySelector('form').onsubmit=event=>{event.preventDefault();dismissSheet(dialog);};
  const get=id=>dialog.querySelector('#meal-'+id);
  const veg=get('veg'),season=get('season'),cheap=get('cheap');
  const courses=get('courses'),again=get('again'),feedback=get('feedback');
  dialog.querySelector('form button').innerHTML=icon('close');
  again.innerHTML=icon('refresh')+'<span>Un autre repas</span>';
  const eligible=recipes.filter(r=>!r.incomplete&&!r.review&&!warning(r,profile)&&accepts(r.id,preferred));
  const prices=new Map(eligible.map(r=>[r.id,budget(r)]));
  const vegetarian=['vegetarian','vegan'].includes(preferred)||(preferred==='custom'&&profile.diet==='vegetarian');
  veg.checked=veg.disabled=vegetarian;
  const time=get('time');
  const choicesFor=i=>alternatives(groups[i],selection,i,Number(time.value));
  const enabled=[false,true,false];
  let groups,selection;
  const sum=items=>items.reduce((total,r)=>total+(r?minutes(r):0),0);

  const send=get('send');
  send.innerHTML=icon('share')+'<span>Partager</span>';
  send.onclick=async()=>{
    const text=selection.map((recipe,i)=>recipe&&enabled[i] ?
      sequence[i]+' · '+recipe.name+'\n'+new URL('#recette/'+encodeURIComponent(recipe.id),location.href).href:''
    ).filter(Boolean).join('\n\n');
    try{
      const message=await shareText('On mange quoi ?',text);
      if(message)get('total').textContent=message;
    }catch{get('total').textContent='Partage indisponible sur ce navigateur.';}
  };
  function render(){
    send.disabled=!selection.some(Boolean);
    const total=sum(selection);
    const missing=sequence.filter((_,i)=>enabled[i]&&!selection[i]);
    get('total').textContent=!enabled.some(Boolean)?'Choisis au moins un service.':missing.length?'Augmente la durée ou retire un filtre.':'≈ '+duration(total)+' hors cuisson et repos';
    courses.innerHTML=groups.map((group,i)=>{
      const label=sequence[i];
      const service=['une entrée','un plat','un dessert'][i];
      if(!enabled[i])return `<button type="button" class="add-course" data-toggle="${i}"><span aria-hidden="true">＋</span> Ajouter ${service}</button>`;
      const remove=`<button type="button" data-toggle="${i}" aria-label="Retirer ${service}">${icon('close')}</button>`;
      const r=selection[i];
      if(!r)return `<div class="course"><span class="no-choice">${label} · Aucun choix compatible</span>${remove}</div>`;
      const cost=prices.get(r.id);
      return `<div class="course">
        <a href="#recette/${encodeURIComponent(r.id)}">
          ${cover(r)}
          <span><small>${label} · ${duration(minutes(r))}</small><strong>${escape(r.name)}</strong>
          ${cost?'<small>≈ '+euros(cost.amount)+' / '+escape(cost.unit)+'</small>':''}</span>
        </a>
        <button data-change="${i}" aria-label="Changer · ${label}" ${choicesFor(i).length<2?'disabled':''}>${icon('refresh')}</button>
        ${remove}
      </div>`;
    }).join('');
    again.disabled=!!missing.length||groups.every((group,i)=>!enabled[i]||choicesFor(i).length<2);
    feedback.textContent=missing.length?'Aucun choix pour '+missing.join(', '):selection.filter(Boolean).map(r=>r.name).join(', ');
  }

  function propose(repeat=false){
    const month=new Date().getMonth()+1;
    const pool=season.checked?seasonalRecipes(eligible,month,{includeUnpictured:true}).map(item=>item.recipe):eligible;
    const previous=selection||[];
    const limit=Number(time.value)||Infinity;
    const allowed=id=>(!veg.checked||accepts(id,'vegetarian'))&&(!cheap.checked||prices.get(id)?.level===1);
    const available=pool.filter(r=>allowed(r.id));
    groups=['Entrées','Plats','Desserts'].map(type=>available.filter(r=>r.category===type));
    // Reserve enough time for each remaining course before choosing a main.
    const order=[1,0,2].filter(i=>enabled[i]);
    const shortest=groups.map(group=>group.reduce((n,r)=>Math.min(n,minutes(r)),Infinity));
    const feasible=order.reduce((n,i)=>n+shortest[i],0)<=limit;
    const full=feasible&&enabled.every(Boolean)&&(repeat||!previous[1])?
      suggestMeal(available,{month,used:new Set(),allowed:()=>true,limit,previous:previous.map(r=>r?.id)}):null;
    selection=[null,null,null];
    for(const [pos,i] of order.entries()){
      const reserve=feasible?order.slice(pos+1).reduce((n,j)=>n+shortest[j],0):0;
      const candidates=groups[i].filter(r=>sum(selection)+minutes(r)+reserve<=limit);
      if(!candidates.length)continue;
      const preferred=candidates.find(r=>r.id===full?.ids?.[i]);
      const others=candidates.filter(r=>r.id!==previous[i]?.id);
      const pool=repeat&&others.length?others:candidates;
      selection[i]=(!repeat&&candidates.includes(previous[i])&&previous[i])||
        (pool.includes(preferred)&&preferred)||pool[Math.floor(Math.random()*pool.length)];
    }
    get('hint').textContent=[
      season.checked?'Au moins un fruit ou légume du mois par recette.':'',
      cheap.checked?'Moins de 2 € par personne ou par pièce pour chaque recette.':''
    ].join(' ').trim();
    render();
  }

  const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
  function spin(button){
    if(motion())button.querySelector('svg')?.animate?.(
      [{transform:'rotate(0)'},{transform:'rotate(360deg)'}],
      {duration:480,easing:'ease-in-out'}
    );
  }
  function reveal(node){
    if(motion())node?.animate?.(
      [{opacity:0,transform:'translateY(7px) scale(.97)'},{opacity:1,transform:'none'}],
      {duration:280,easing:'ease-out'}
    );
  }
  courses.onclick=event=>{
    if(event.target.closest('a')){dialog.close();return;}
    const toggle=event.target.closest('[data-toggle]');
    if(toggle){
      const i=Number(toggle.dataset.toggle);
      enabled[i]=!enabled[i];
      propose();
      const row=courses.children[i];
      reveal(row);
      courses.querySelector('[data-toggle="'+i+'"]').focus({preventScroll:true});
      return;
    }
    const button=event.target.closest('[data-change]');
    if(!button)return;
    const i=Number(button.dataset.change);
    const choices=choicesFor(i);
    selection[i]=choices[(choices.indexOf(selection[i])+1)%choices.length];
    render();
    const replacement=courses.querySelector('[data-change="'+i+'"]');
    spin(replacement);
    reveal(courses.children[i].querySelector('a'));
    replacement.focus({preventScroll:true});
  };
  document.querySelector('#meal-idea').onclick=()=>{
    if(!selection)propose();
    dialog.showModal();
  };
  for(const input of [veg,season,cheap,time])input.onchange=()=>propose();
  again.onclick=()=>{
    spin(again);
    propose(true);
  };
}


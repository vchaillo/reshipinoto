import { minutes, duration } from './prep.js';
import { icon } from './ink.js';
import { suggestMeal, sequence, alternatives } from './single-meal.js?v=prep1';
import { seasonalRecipes } from './catalog.js?v=season2';
import { warning } from './preferences.js';
import { budget, euros } from './budget.js';
import { escape, cover } from './recipe-view.js?v=ink1';

export function setupMealPicker(recipes,accepts,preferred,profile){
  const dialog=document.querySelector('#meal-picker');
  if(!dialog?.showModal)return;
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
  let groups,selection;

  function render(){
    const total=selection.reduce((sum,r)=>sum+minutes(r),0);
    get('total').textContent='≈ '+duration(total)+' hors cuisson et repos';
    courses.innerHTML=groups.map((group,i)=>{
      const choices=choicesFor(i);
      const r=selection[i];
      const label=sequence[i];
      if(!r)return '<div class="course-missing">'+label+' · Aucun résultat</div>';
      const cost=prices.get(r.id);
      return `<div class="course">
        <a href="#recette/${encodeURIComponent(r.id)}">
          ${cover(r)}
          <span><small>${label} · ${duration(minutes(r))}</small><strong>${escape(r.name)}</strong>
          ${cost?'<small>≈ '+euros(cost.amount)+' / '+escape(cost.unit)+'</small>':''}</span>
        </a>
        <button data-change="${i}" aria-label="Changer · ${label}" ${choices.length<2?'disabled':''}>${icon('refresh')}</button>
      </div>`;
    }).join('');
    again.disabled=groups.every((group,i)=>choicesFor(i).length<2);
    feedback.textContent=selection.some(r=>!r)?'Retire un filtre pour compléter le repas.':again.disabled?'Une seule combinaison correspond à tes critères.':'';
  }

  function propose(repeat=false){
    const month=new Date().getMonth()+1;
    const pool=season.checked?seasonalRecipes(eligible,month,{includeUnpictured:true}).map(item=>item.recipe):eligible;
    const previous=repeat?selection.map(r=>r?.id):[];
    const result=suggestMeal(pool,{
      month,previous,limit:Number(time.value)||Infinity,used:new Set(),
      allowed:id=>(!veg.checked||accepts(id,'vegetarian'))&&(!cheap.checked||prices.get(id)?.level===1)
    });
    groups=result.groups;
    if(result.missing){
      selection=[];
      courses.innerHTML='<div class="course-missing">'+(result.tooLong?
        'Aucun repas complet dans ce délai. Augmente la durée ou retire un filtre.':
        'Aucun choix pour '+result.missing.join(', ')+'. Retire un filtre.')+'</div>';
      get('total').textContent='Hors cuisson et repos';
      feedback.textContent=courses.textContent;
      again.disabled=true;
      return;
    }
    selection=groups.map((group,i)=>group.find(r=>r.id===result.ids[i]));
    if(repeat)selection.forEach((r,i)=>{
      if(r.id===previous[i])selection[i]=choicesFor(i).find(item=>item.id!==r.id)||r;
    });
    get('hint').textContent=[
      season.checked?'Au moins un fruit ou légume du mois par recette.':'',
      cheap.checked?'Moins de 2 € par personne ou par pièce pour chaque recette.':''
    ].join(' ').trim();
    render();
  }

  courses.onclick=event=>{
    if(event.target.closest('a')){dialog.close();return;}
    const button=event.target.closest('[data-change]');
    if(!button)return;
    const i=Number(button.dataset.change);
    const choices=choicesFor(i);
    selection[i]=choices[(choices.indexOf(selection[i])+1)%choices.length];
    render();
    courses.querySelector('[data-change="'+i+'"]').focus({preventScroll:true});
  };
  document.querySelector('#meal-idea').onclick=()=>{
    if(!selection)propose();
    dialog.showModal();
  };
  for(const input of [veg,season,cheap,time])input.onchange=()=>propose();
  again.onclick=()=>propose(true);
}

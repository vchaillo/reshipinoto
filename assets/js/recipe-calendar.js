import { prepareSheet,dismissSheet } from './dialogs.js?v=compat1';
import { icon } from './ink.js?v=compat1';
import * as planner from './account.js?v=variants55';

const format=(date,options)=>date.toLocaleDateString('fr-FR',options);
const dayKey=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const offset=date=>(date.getDay()+6)%7;
const dayIn=(date,n)=>new Date(date.getFullYear(),date.getMonth(),n,12);
const label=date=>format(date,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const meals=['Déjeuner','Dîner'];

export function slotFor(date,period){
  const day=offset(date);
  return {week:'week-'+dayKey(dayIn(date,date.getDate()-day)),index:day*2+period};
}

export function openCalendar(trigger,recipe,signal,onAdded){
  const recipes=Array.isArray(recipe)?recipe:[recipe], recipeIds=recipes.map(r=>r.id);
  const dialog=document.createElement('dialog');
  dialog.id='recipe-calendar';
  prepareSheet(dialog).classList.add('always-sheet');
  dialog.setAttribute('aria-labelledby','calendar-title');
  dialog.innerHTML=`
    <div class="calendar-heading"><h2 id="calendar-title">Ajouter au menu</h2>
      <button data-close aria-label="Fermer" autofocus>${icon('close')}</button></div>
    <p class="calendar-recipe"></p>
    <div class="calendar-month">
      <button data-shift="-1" aria-label="Mois précédent">${icon('back')}</button>
      <strong aria-live="polite"></strong>
      <button data-shift="1" aria-label="Mois suivant">${icon('next')}</button>
    </div>
    <div class="calendar-days" role="group" aria-label="Choisir la date"></div>
    <div class="calendar-key"><button data-today>Aujourd’hui</button><span>Repas prévu</span></div>
    <div class="calendar-periods" role="group" aria-label="Choisir le repas">
      ${meals.map((name,i)=>`<button data-period="${i}">${icon(i?'moon':'sun')}${name}<small></small></button>`).join('')}
    </div>
    <p class="calendar-status" role="status"></p>
    <button class="primary-button" data-confirm></button>`;
  const find=s=>dialog.querySelector(s);
  find('.calendar-recipe').textContent=recipes.map(r=>r.name).join(" · ");
  const confirm=find('[data-confirm]'),status=find('.calendar-status');
  const today=new Date();
  let selected=today,month=dayIn(today,1),period=null,busy=false;
  function entries(date,i){
    const {week,index}=slotFor(date,i);
    try{return planner.readPlan(week)?.slots?.[index]||[];}catch{return [];}
  }
  function draw(){
    const first=offset(month);
    const days=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
    find('.calendar-month strong').textContent=format(month,{month:'long',year:'numeric'});
    const headings=['Lu','Ma','Me','Je','Ve','Sa','Di'].map(day=>'<span>'+day+'</span>').join('');
    find('.calendar-days').innerHTML=headings+Array.from({length:days},(_,i)=>{
      const date=dayIn(month,i+1);
      const planned=entries(date,0).length||entries(date,1).length;
      return `<button data-day="${i+1}" ${i===0?'style="grid-column:'+(first+1)+'"':''}
        aria-label="${label(date)}${planned?', repas prévu':''}" aria-pressed="${dayKey(date)===dayKey(selected)}"
        ${planned?'class="planned"':''} ${dayKey(date)===dayKey(today)?'aria-current="date"':''}>${i+1}</button>`;
    }).join('');
    dialog.querySelectorAll('[data-period]').forEach((button,i)=>{
      const ids=entries(selected,i);
      button.setAttribute('aria-pressed',String(period===i));
      button.querySelector('small').textContent=recipeIds.every(id=>ids.includes(id))?'Déjà ajouté':ids.length+' élément'+(ids.length>1?'s':'');
    });
    const duplicate=period!==null&&recipeIds.every(id=>entries(selected,period).includes(id));
    confirm.disabled=busy||duplicate||period===null;
    confirm.textContent=busy?'Ajout en cours…':duplicate?'Déjà au menu':period===null?'Choisis un repas':'Ajouter · '+format(selected,{day:'numeric',month:'short'})+' · '+meals[period].toLowerCase();
  }
  dialog.onclick=async event=>{
    const button=event.target.closest('button');
    if(!button||busy)return;
    const data=button.dataset;
    status.textContent='';
    if('close' in data)return dismissSheet(dialog);
    if(data.shift){
      month=new Date(month.getFullYear(),month.getMonth()+Number(data.shift),1,12);
      selected=month;
      period=null;
    }else if('today' in data){
      selected=today;
      month=dayIn(today,1);
      period=null;
    }else if(data.day){
      selected=dayIn(month,Number(data.day));
      period=null;
    }else if(data.period!==undefined){
      period=Number(data.period);
    }else if('confirm' in data&&period!==null){
      const {week,index}=slotFor(selected,period);
      busy=true;
      draw();
      try{
        await planner.appendToWeek(week,index,recipeIds);
        if(trigger.isConnected&&!onAdded){
          trigger.querySelector('span').textContent=meals[period]+' du '+format(selected,{day:'numeric',month:'short',year:'numeric'});
          trigger.classList.add('scheduled');
          const link=trigger.nextElementSibling;
          link.href='menu/?date='+dayKey(selected);
          link.hidden=false;
        }
        onAdded?.();
        dismissSheet(dialog);
        return;
      }catch{
        status.textContent='Enregistrement impossible. Vérifie ta connexion et réessaie.';
      }finally{busy=false;}
    }
    draw();
    if(data.day)find('[data-day="'+data.day+'"]').focus({preventScroll:true});
  };
  const refresh=()=>{if(!busy)draw();};
  const close=()=>dialog.close();
  signal.addEventListener('abort',close,{once:true});
  window.addEventListener('plan-update',refresh);
  dialog.oncancel=event=>{event.preventDefault();if(!busy)dismissSheet(dialog);};
  dialog.onclose=()=>{
    signal.removeEventListener('abort',close);
    window.removeEventListener('plan-update',refresh);
    dialog.remove();
  };
  document.body.append(dialog);
  draw();
  dialog.showModal();
}


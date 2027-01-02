import { setupMealPicker,mealCategories } from './meal-picker.js?v=variants55';
import { prepareSheet,dismissSheet } from './dialogs.js?v=compat1';
import { slotFor } from './recipe-calendar.js?v=variants55';
import { icon } from './ink.js?v=compat1';
import { prepTag } from './prep.js?v=compat1';
import { dietFilter,preferredDiet } from './diet.js?v=compat1';
import { catalog,profile,account,readPlan,savePlan } from './account.js?v=variants55';
import { conflicts,warning } from './preferences.js?v=compat1';
import { courses, courseFor, sections, openMenu } from './meal-menu.js?v=variants55';
import { planPrice } from './estimates.js?v=gorg53';
import { extras, shoppingItems, sideAmounts } from './plan.js?v=gorg53';
import { addItems, readCart } from './cart.js?v=variants55';
import { families, sides, meal, week, hint } from './balance.js?v=gorg53';
import { priceTag } from './budget.js?v=gorg53';

export async function mount(signal,navigate) {
const el = id => document.getElementById(id);
const shift = (date,days) => new Date(date.getFullYear(),date.getMonth(),date.getDate()+days,12);
const monday = date => shift(date,-((date.getDay()+6)%7));
const format = (date,options) => date.toLocaleDateString('fr-FR',options);
const dayName = date => format(date,{weekday:'long',day:'numeric',month:'short'});
const clean = str => str.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replaceAll('œ','oe');
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const periods = ['Déjeuner','Dîner'];

const requestedDate=new URLSearchParams(location.search).get('date');
const initialDate=/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)?new Date(requestedDate+'T12:00:00'):new Date();
let selected=Number.isNaN(initialDate.getTime())?new Date():initialDate;
let start=monday(Number.isNaN(initialDate.getTime())?new Date():initialDate), slots, active, draft, pending;
const key = () => 'reshipinoto.week.'+format(start,{year:'numeric',month:'2-digit',day:'2-digit'});
const storageError = () => el('storage').textContent = 'Stockage indisponible. Les changements seront perdus en fermant cette page.';

async function init() {
  const recipes=(await catalog()).filter(r=>!r.incomplete);
  if(signal.aborted)return;
  const preferred=preferredDiet(account,profile);
  const lookup = new Map(recipes.map(r => [r.id,r]));
  const titleOf = id => lookup.get(id)?.name ?? sides[id]?.[0] ?? id;
  const accepts=dietFilter(recipes,id=>extras[id]?.[1]||sideAmounts[id]||[],{...account.food,base:profile.diet});
  const conflict=id=>lookup.has(id)?warning(lookup.get(id),profile):conflicts(extras[id]?.[1]||sideAmounts[id]||[],profile);
  const flag=id=>conflict(id)?'<small class="food-warning">⚠ '+escape(conflict(id))+'</small>':'';
  const name = id => escape(titleOf(id));
  const pickerDialog=document.getElementById('view-home').content.querySelector('#meal-picker').cloneNode(true);
  el('main').after(pickerDialog);
  const picker=setupMealPicker(recipes,accepts,preferred,profile,signal);
  for(const id of ['serving-dialog']){
    const sheet=prepareSheet(el(id));sheet.classList.add('always-sheet');
    const form=sheet.querySelector('form[method=dialog]');
    if(form)form.onsubmit=event=>{event.preventDefault();dismissSheet(sheet);};
  }
  let assignments, orderSlot=null, orderCallback;
  const weekId=()=> 'week-'+format(start,{year:'numeric',month:'2-digit',day:'2-digit'}).split('/').reverse().join('-');
  function persistWeek(){
    try{savePlan(weekId(),{slots,assignments,people});}catch{storageError();}
  }
  const dateOf=index=>format(shift(start,Math.floor(index/2)),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const labelOf=index=>periods[index%2]+' · '+dateOf(index);
  const groupsAt=index=>sections(slots[index],lookup,assignments[index]);
  const valid = id => lookup.has(id) || Object.hasOwn(sides,id);
  const requested = new URLSearchParams(location.search).get('recipe');
  pending = lookup.has(requested) ? requested : null;

  const modes = ['compact-view','detail-view'];
  try {
    if(localStorage.getItem('reshipinoto.weekView')==='detail-view') el('detail-view').checked=true;
  } catch { /* Keep the default view. */ }
  for(const id of modes) el(id).onchange=()=>{
    try { localStorage.setItem('reshipinoto.weekView',id); } catch { /* Session only */ }
  };
  for(const key of ['score','budget']){
    const toggle=el(key+'-toggle');
    toggle.innerHTML='<i>'+icon(key==='score'?'leaf':'coin')+'</i><span>'+toggle.firstChild.textContent+'</span>'+toggle.querySelector('strong').outerHTML;
    el(key+'-toggle').onclick=()=>{
      const open=el(key+'-panel').hidden;
      for(const section of ['score','budget']){
        const selected=open && section===key;
        el(section+'-panel').hidden=!selected;
        el(section+'-toggle').setAttribute('aria-expanded',String(selected));
      }
    };
  }
  let people = 2;
  const price = (menu, size = people) => planPrice(menu, lookup, size);
  function setPeople(size) {
    people = size;
    persistWeek();
    el('guests').value = size;
    draw();
  }
  el('guests').oninput = e => {
    if (e.target.validity.valid) setPeople(Number(e.target.value));
  };
  el('guests').onchange = () => { el('guests').value = people; };
  function load() {
    let state;
    try{state=readPlan(weekId());}catch{storageError();}
    const size=state?.people;
    people=Number.isInteger(size)&&size>=1&&size<=100?size:2;
    el('guests').value=people;
    const saved=state?.slots,custom=state?.assignments;
    assignments=Array.from({length:14},(_,i)=>({...custom?.[i]}));
    slots = Array.from({length:14},(_,i) => Array.isArray(saved?.[i]) ? saved[i].filter(valid) : []);
    draw();
  }
  function draw() {
    const end = shift(start,6);
    el('dates').textContent = format(selected,{month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase());
    const w = week(slots);
    const budget = w.count ? price(slots) : '';
    el('week-budget').textContent = budget || 'Budget à estimer';
    el('total-price').textContent = budget ? budget.split(' · ')[0]+(budget.includes('partiel')?' (partiel)':'') : '—';
    el('pending-recipe').textContent = pending ? 'Choisis un repas pour ajouter '+titleOf(pending)+'.' : '';
    const average = w.count ? w.mean.toFixed(1).replace('.',',')+' / 3' : '— / 3';
    el('week-score').textContent=average;
    el('summary').innerHTML = `<div><strong>${average}</strong><br>Indice de la semaine · ${w.count}/14 repas</div>
      <div>${Object.entries(families).map(([k,label]) => `<div class="meter">${label}<progress value="${w.totals[k]}" max="${w.count||1}"></progress>${w.totals[k]}/${w.count||'–'}</div>`).join('')}</div>
      <div class="full">${pending ? 'Choisis un repas pour ajouter '+name(pending)+'.' : w.count ? `Repas avec légumes secs · ${w.legumes} &nbsp; / &nbsp; Poisson · ${w.fish} &nbsp; / &nbsp; Charcuterie · ${w.processed}` : 'Choisis un créneau pour composer ton premier repas.'}</div>`;
    const month=new Date(selected.getFullYear(),selected.getMonth(),1,12);
    const count=new Date(selected.getFullYear(),selected.getMonth()+1,0).getDate();
    const first=(month.getDay()+6)%7;
    const dateKey=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
    const dateButtons=Array.from({length:count},(_,i)=>{
      const date=shift(month,i);
      const {week,index}=slotFor(date,0);
      const state=week===weekId()?{slots}:readPlan(week);
      const planned=state?.slots?.[index]?.length||state?.slots?.[index+1]?.length;
      return `<button data-date="${i+1}" ${i===0?'style="grid-column:'+(first+1)+'"':''} aria-label="${dayName(date)}" aria-pressed="${dateKey(date)===dateKey(selected)}" ${date.toDateString()===new Date().toDateString()?'aria-current="date"':''} class="${planned?'planned':''}">${i+1}</button>`;
    }).join('');
    const dayIndex=(selected.getDay()+6)%7;
    el('days').innerHTML=`<div class="calendar-days menu-calendar" aria-label="Calendrier du menu">${['Lu','Ma','Me','Je','Ve','Sa','Di'].map(x=>'<span>'+x+'</span>').join('')}${dateButtons}</div>
      <div class="day-stage"><section class="selected-day"><h2>${format(selected,{weekday:'long',day:'numeric',month:'long'})}</h2><div class="calendar-periods menu-periods" role="group" aria-label="Choisir le repas">${periods.map((title,j)=>{
        const index=dayIndex*2+j,count=slots[index].length;
        return `<button type="button" class="menu-period" data-slot="${index}" aria-label="${title} · ${dayName(selected)} · ${count} élément${count>1?'s':''}">${icon(j?'moon':'sun')}<span>${title}</span><small>${count} élément${count>1?'s':''}</small></button>`;
      }).join('')}</div></section></div>`;

  }

  el('days').onclick=e=>{
    const button=e.target.closest('[data-date],[data-slot],[data-share],[data-buy]');
    if(!button)return;
    if(button.dataset.date){changeDay(new Date(selected.getFullYear(),selected.getMonth(),Number(button.dataset.date),12));return;}
    if(button.dataset.share!==undefined){
      const i=Number(button.dataset.share);
      openMenu(periods[i%2],dateOf(i),groupsAt(i).map(({title,ids})=>({title,names:ids.map(titleOf)})));return;
    }
    if(button.dataset.buy!==undefined)return order(Number(button.dataset.buy));
    const i=Number(button.dataset.slot);
    if(pending){if(!slots[i].includes(pending))slots[i].push(pending);pending=null;history.replaceState(null,'',location.pathname);storeWeek();}
    picker.open({title:periods[i%2]+' · '+dayName(selected),date:dateOf(i),month:selected.getMonth()+1,initial:slots[i],
      cartStatus:()=>{
        const expected=new Set(shoppingItems([slots[i]],lookup,people).map(item=>item.recipe.id));
        const actual=new Set(readCart().entries.filter(e=>e.source===key()&&e.slot===i).map(e=>e.id));
        return expected.size>0&&expected.size===actual.size&&[...expected].every(id=>actual.has(id));
      },
      onOrder:callback=>order(i,callback),
      onSave:ids=>{slots[i]=ids;assignments[i]=Object.fromEntries(Object.entries(assignments[i]||{}).filter(([id])=>ids.includes(id)));storeWeek();}});
  };
  function storeWeek() {
    persistWeek();
    draw();
  }
  function order(index,callback){
    orderCallback=callback;orderSlot=index;
    const single=index!==null;
    el('order-title').textContent=single?labelOf(index):'Courses de la semaine';
    el('serving-dialog').querySelector('#party-label').textContent=single?'Nombre de personnes':'Personnes par repas';
    const legacy=single && readCart().entries.some(e=>e.source===key() && e.slot==null);
    el('order-scope').textContent=!single?'Cet ajout remplace les courses de cette semaine.':
      legacy?'Ta liste de courses contient déjà cette semaine sans détail par repas. Cet ajout peut faire doublon.':
      'Seules les courses de ce repas seront ajoutées ou remplacées.';
    el('basket-error').textContent='';
    el('people').value = people;
    el('people').oninput();
    el('serving-dialog').showModal();
  };
  el('people').oninput = () => {
    const input = el('people');
    el('order-budget').textContent = input.validity.valid ? price(orderSlot===null?slots:[slots[orderSlot]], Number(input.value)) : '';
  };
  el('week-order').onsubmit=event=>{
    event.preventDefault();
    const size=Number(el('people').value);
    if(orderSlot===null)setPeople(size);
    const items=slots.flatMap((ids,i)=>orderSlot===null||orderSlot===i
      ?shoppingItems([ids],lookup,size).map(item=>({...item,slot:i,mealLabel:labelOf(i)})):[]);
    if(addItems(items,key(),size,orderSlot)){if(orderCallback)dismissSheet(el('serving-dialog'),orderCallback);else navigate('panier/');}
    else el('basket-error').textContent='Stockage de la liste de courses indisponible.';
  };
  window.addEventListener('plan-update',event=>{if(event.detail===weekId())load();else draw();},{signal});
  // Keep the calendar anchored while the complete day panel slides in both directions.
  let dayMotion=[];
  function changeDay(target){
    const direction=Math.sign(target.getTime()-selected.getTime());
    if(!direction||target.toDateString()===selected.toDateString())return;
    dayMotion.forEach(animation=>animation.cancel());
    dayMotion=[];
    const old=el('days').querySelector('.selected-day:not(.departing)')?.cloneNode(true);
    selected=target;
    start=monday(selected);
    load();
    const chosen=el('days').querySelector('[data-date="'+selected.getDate()+'"]');
    chosen?.focus({preventScroll:true});
    const stage=el('days').querySelector('.day-stage');
    const next=stage?.querySelector('.selected-day');
    if(!old||!next||!matchMedia('(prefers-reduced-motion: no-preference)').matches)return;
    old.classList.add('departing');
    old.inert=true;
    old.setAttribute('aria-hidden','true');
    stage.prepend(old);
    const timing={duration:330,easing:'cubic-bezier(.22,.75,.22,1)'};
    const outgoing=old.animate([{transform:'translateX(0)'},{transform:'translateX('+(-direction*100)+'%)'}],timing);
    const incoming=next.animate([{transform:'translateX('+(direction*100)+'%)'},{transform:'translateX(0)'}],timing);
    dayMotion=[outgoing,incoming];
    outgoing.finished.catch(()=>{}).finally(()=>old.remove());
  }
  // Animate only explicit week navigation, not background plan updates.
  let weekMotion = [];
  function changeWeek(target, arrow) {
    const direction = Math.sign(target.getTime() - selected.getTime());
    if (!direction) return;
    weekMotion.forEach(animation => animation.cancel());
    weekMotion = [];
    selected = target;
    start = monday(selected);
    load();
    if (!window.matchMedia?.('(prefers-reduced-motion: no-preference)')?.matches) return;
    const timing = {duration:320,easing:'cubic-bezier(.22,.75,.22,1)'};
    for (const [id, distance] of [['dates',24],['days',28],['total-price',16],['week-score',16],['budget-panel',16],['score-panel',16]]) {
      const node = el(id);
      if (!node || node.hidden || !node.getClientRects().length || !node.animate) continue;
      weekMotion.push(node.animate([
        {transform:'translateX('+direction*distance+'px)',opacity:.25},
        {transform:'translateX(0)',opacity:1}
      ],timing));
    }
    if (arrow?.animate) weekMotion.push(arrow.animate([
      {transform:'scale(1)'},{transform:'scale(.88)'},{transform:'scale(1)'}
    ],{duration:240,easing:'ease-out'}));
  }
  signal.addEventListener('abort',()=>[...weekMotion,...dayMotion].forEach(animation=>animation.cancel()),{once:true});
  el('previous').onclick = () => changeWeek(new Date(selected.getFullYear(),selected.getMonth()-1,1,12),el('previous'));
  el('next').onclick = () => changeWeek(new Date(selected.getFullYear(),selected.getMonth()+1,1,12),el('next'));
  load();
}
await init().catch(() => { if(signal.aborted)return; el('days').textContent = 'Impossible de charger le carnet. Recharge la page.'; });
}


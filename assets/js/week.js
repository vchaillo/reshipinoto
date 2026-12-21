import { setupMealPicker } from './meal-picker.js?v=reel1';
import { prepareSheet,dismissSheet } from './dialogs.js';
import { slotFor } from './recipe-calendar.js?v=reel1';
import { icon } from './ink.js';
import { minutes, duration, mealMinutes, prepTag } from './prep.js';
import { dietFilter,preferredDiet } from './diet.js?v=book2';
import { suggestMeal,sequence,alternatives } from './single-meal.js?v=prep1';
import { catalog,profile,account,readPlan,savePlan } from './account.js?v=flow1';
import { conflicts,warning } from './preferences.js';
import { courses, courseFor, sections, openMenu } from './meal-menu.js?v=export1';
import { planPrice } from './estimates.js';
import { generate, extras, shoppingItems, sideAmounts } from './plan.js?v=prep1';
import { addItems, readCart } from './cart.js?v=flow1';
import { families, sides, meal, week, hint } from './balance.js?v=flow1';
import { priceTag } from './budget.js?v=prices1';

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
  const preferred=preferredDiet(account,profile,el('veg-week'),el('single-veg'));
  el('veg-week').value=preferred;
  const lookup = new Map(recipes.map(r => [r.id,r]));
  const prep=ids=>'Temps total ≈ '+duration(mealMinutes(ids,lookup));
  const titleOf = id => lookup.get(id)?.name ?? sides[id]?.[0] ?? id;
  const accepts=dietFilter(recipes,id=>extras[id]?.[1]||sideAmounts[id]||[],{...account.food,base:profile.diet});
  const conflict=id=>lookup.has(id)?warning(lookup.get(id),profile):conflicts(extras[id]?.[1]||sideAmounts[id]||[],profile);
  const flag=id=>conflict(id)?'<small class="food-warning">⚠ '+escape(conflict(id))+'</small>':'';
  const name = id => escape(titleOf(id));
  const pickerDialog=document.getElementById('view-home').content.querySelector('#meal-picker').cloneNode(true);
  el('main').after(pickerDialog);
  const picker=setupMealPicker(recipes,accepts,preferred,profile);
  for(const id of ['generator','compose','serving-dialog']){
    const sheet=prepareSheet(el(id));sheet.classList.add('always-sheet');
    const form=sheet.querySelector('form[method=dialog]');
    if(form)form.onsubmit=event=>{event.preventDefault();dismissSheet(sheet);};
  }
  let assignments, draftCourses, orderSlot=null;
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
  for(const [id,glyph] of Object.entries({generate:'dice','week-cart':'panier/'})){
    el(id).insertAdjacentHTML?.('afterbegin',icon(glyph));
  }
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
    el('dates').textContent = format(selected,{month:'long',year:'numeric'});
    const w = week(slots);
    const budget = w.count ? price(slots) : '';
    el('week-budget').textContent = budget || 'Budget à estimer';
    el('total-price').textContent = budget ? budget.split(' · ')[0]+(budget.includes('partiel')?' (partiel)':'') : '—';
    el('pending-recipe').textContent = pending ? 'Choisis un repas pour ajouter '+titleOf(pending)+'.' : '';
    el('week-cart').disabled=!w.count;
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

  function choice(id) {
    return `<label><input type="checkbox" value="${encodeURIComponent(id)}" ${draft.has(id)?'checked':''}><span>${name(id)}${flag(id)}</span></label>`;
  }
  function choices() {
    const query = clean(el('find').value);
    const filtered = recipes.filter(r => clean(r.name+' '+r.category).includes(query)).sort((a,b) => Number(draft.has(b.id))-Number(draft.has(a.id)));
    el('choices').innerHTML = filtered.map(r => `<div>${choice(r.id)}${prepTag(r)}${priceTag(r)}<small>${meal([r.id]).score}/3 · ${hint([r.id])}</small></div>`).join('') || 'Aucun résultat';
  }
  function preview() {
    const ids = [...draft];
    el('draft').innerHTML = `${ids.length ? '<div class="estimate">'+price([ids])+'</div>' : ''}<p>${ids.length ? meal(ids).score+'/3 · '+hint(ids) : 'Repas vide'}</p><div>${Object.keys(sides).filter(id=>!extras[id] || draft.has(id)).map(choice).join('')}</div>`;
    if(ids.length){
      const fields=ids.map(id=>{
        const current=courseFor(id,lookup.get(id),draftCourses);
        return `<label class="meal-field"><span>${name(id)}</span><select data-course="${encodeURIComponent(id)}" aria-label="Service pour ${name(id)}">${courses.map(c=>`<option ${current===c?'selected':''}>${c}</option>`).join('')}</select></label>`;
      });
      el('draft').innerHTML+=`<section class="meal-fields"><h3>Ordre du menu</h3>${fields.join('')}</section>`;
    }
    el('save').textContent = ids.length ? 'Enregistrer le repas' : 'Laisser le créneau vide';
    el('manual-actions').hidden=!!pending||!ids.length||ids.length!==slots[active].length||ids.some(id=>!slots[active].includes(id));
  }
  let target,selection;
  function describe(){
    el('single-info').textContent=meal(selection).score+'/3 · '+price([selection])+' · '+prep(selection);
  }
  function propose(){
    const limit=Number(el('single-time').value)||Infinity;
    const result=suggestMeal(recipes,{
      limit,
      veg:false,allowed:id=>accepts(id,el('single-veg').value)&&!conflict(id),
      used:new Set(slots.flat()),month:shift(start,Math.floor(target/2)).getMonth()+1,previous:selection
    });
    const container=el('single-courses');
    el('apply-single').disabled=el('reshuffle').disabled=!!result.missing;
    container.replaceChildren();
    if(result.missing){
      el('single-info').textContent=result.tooLong?'Aucun repas complet dans ce délai. Augmente la durée.':'Choix insuffisant pour ces services · '+result.missing.join(', ')+'. Tu peux composer le repas à la main avec Ajouter ou Modifier.';
      return;
    }
    selection=result.ids;
    const selects=result.groups.map((group,i)=>{
      const label=document.createElement('label');
      label.textContent=sequence[i];
      const select=document.createElement('select');
      for(const r of group)select.add(new Option(duration(minutes(r))+" · "+r.name,r.id));
      select.value=selection[i];
      select.onchange=()=>{selection[i]=select.value;refreshChoices();};
      label.append(select);
      container.append(label);
      return select;
    });
    function refreshChoices(){
      const selected=selection.map(id=>lookup.get(id));
      selects.forEach((select,i)=>{
        const valid=new Set(alternatives(result.groups[i],selected,i,limit).map(r=>r.id));
        for(const option of select.options)option.disabled=!valid.has(option.value);
      });
      describe();
    }
    refreshChoices();
  }
  function single(index){
    target=index;
    selection=slots[index];
    el('single-date').textContent=labelOf(index);
    el('single-veg').value=preferred;
    el('apply-single').textContent=selection.length?'Remplacer ce repas':'Ajouter ce repas';
    el('single-note').textContent=(selection.length?'Seul ce repas sera remplacé. ':'')+
      (profile.allergies||profile.intolerances?'Vérifie les ingrédients et les traces éventuelles.':'Tu peux changer chaque recette avant de valider.');
    propose();
    el('single').showModal();
  }
  el('single-time').onchange=el('single-veg').onchange=el('reshuffle').onclick=propose;
  el('apply-single').onclick=()=>{
    slots[target]=selection.slice();
    assignments[target]=Object.fromEntries(selection.map((id,i)=>[id,sequence[i]]));
    el('single').close();
    storeWeek();
  };
  function manual(index){
    active=index;
    draftCourses={...assignments[active]};
    draft=new Set(slots[active]);
    if(pending)draft.add(pending);
    el('slot-title').textContent=labelOf(index);
    el('find').value='';
    preview();choices();el('choices').scrollTop=0;el('compose').showModal();
  }
  function shareSlot(i){openMenu(periods[i%2],dateOf(i),groupsAt(i).map(({title,ids})=>({title,names:ids.map(titleOf)})));}
  el('manual-share').onclick=()=>dismissSheet(el('compose'),()=>shareSlot(active));
  el('manual-cart').onclick=()=>dismissSheet(el('compose'),()=>order(active));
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
    if(pending||slots[i].some(id=>!['Entrées','Plats','Desserts'].includes(lookup.get(id)?.category))||new Set(slots[i].map(id=>lookup.get(id)?.category)).size!==slots[i].length)return manual(i);
    picker.open({title:periods[i%2]+' · '+dayName(selected),month:selected.getMonth()+1,initial:slots[i],onManual:()=>manual(i),onShare:()=>shareSlot(i),onOrder:()=>order(i),
      onSave:ids=>{slots[i]=ids;assignments[i]={};storeWeek();}});
  };
  el('compose').onchange = ({target}) => {
    if(target.dataset?.course){
      draftCourses[decodeURIComponent(target.dataset.course)]=target.value;
      return;
    }
    if (target.type !== 'checkbox') return;
    const id = decodeURIComponent(target.value);
    if (target.checked) draft.add(id); else draft.delete(id);
    preview();
  };
  el('find').oninput = choices;
  function storeWeek() {
    persistWeek();
    draw();
  }
  let suggestion;
  function suggest() {
    const period=el('period').value;
    const diet=el('veg-week').value;
    suggestion=generate(slots,recipes,period,['vegetarian','vegan'].includes(diet),el('replace-week').checked,id=>accepts(id,diet)&&!conflict(id),
      ids=>!el('week-time').value||mealMinutes(ids,lookup)<=Number(el('week-time').value));
    const {indices,next}=suggestion;
    el('confirm-week').disabled=!indices.length;
    el('proposal').innerHTML=indices.map(i=>{
      const ids=next[i];
      return `<div><small>${dayName(shift(start,Math.floor(i/2)))} · ${periods[i%2]}</small>
      <strong>${ids.map(name).join(' + ')}</strong><div class="estimate">${price([ids])} · ${prep(ids)}</div>${extras[ids[0]]?'<em>Exemple</em>':''}</div>`;
    }).join('') || '<p>Ces créneaux sont déjà remplis. Coche « Remplacer » pour les recomposer.</p>';
    if(suggestion.blocked)el('proposal').textContent='Aucune suggestion compatible trouvée. Compose les repas manuellement.';
    else if(profile.allergies||profile.intolerances)el('proposal').insertAdjacentHTML('afterbegin','<p>Vérifie les ingrédients et les traces éventuelles avant de valider.</p>');
    el('proposal').scrollTop=0;
    el('proposal-count').textContent=indices.length+' repas proposés · '+(14-indices.length)+' créneaux inchangés';
  }
  el('generate').onclick=()=>{
    el('replace-week').checked=false;
    suggest();
    el('generator').showModal();
  };
  el('generator').onchange=suggest;
  el('shuffle').onclick=suggest;
  el('confirm-week').onclick=()=>{
    for(const i of suggestion.indices)assignments[i]={};
    slots=suggestion.next;
    dismissSheet(el('generator'));
    storeWeek();
  };
  el('week-cart').onclick=()=>order(null);
  function order(index){
    orderSlot=index;
    const single=index!==null;
    el('order-title').textContent=single?labelOf(index):'Courses de la semaine';
    el('party-label').textContent=single?'Nombre de personnes':'Personnes par repas';
    const legacy=single && readCart().entries.some(e=>e.source===key() && e.slot==null);
    el('order-scope').textContent=!single?'Cet ajout remplace les courses de cette semaine.':
      legacy?'Un ancien panier contient déjà cette semaine sans détail par repas. Cet ajout peut faire doublon.':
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
    if(addItems(items,key(),size,orderSlot)) navigate('panier/');
    else el('basket-error').textContent='Stockage du panier indisponible.';
  };
  el('save').onclick = () => {
    slots[active] = [...draft];
    assignments[active]=Object.fromEntries([...draft].filter(id=>courses.includes(draftCourses[id])).map(id=>[id,draftCourses[id]]));
    if (pending) history.replaceState(null,'',location.pathname);
    pending = null;
    dismissSheet(el('compose'));
    storeWeek();
    el('days').querySelector('[data-slot="'+active+'"]').focus({preventScroll:true});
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
  el('generate').disabled=false;
}
await init().catch(() => { if(signal.aborted)return; el('days').textContent = 'Impossible de charger le carnet. Recharge la page.'; });
}


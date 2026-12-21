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
let start=monday(Number.isNaN(initialDate.getTime())?new Date():initialDate), slots, active, draft, pending;
const key = () => 'reshipinoto.week.'+format(start,{year:'numeric',month:'2-digit',day:'2-digit'});
const storageError = () => el('storage').textContent = 'Stockage indisponible. Les changements seront perdus en fermant cette page.';

async function init() {
  const recipes=(await catalog()).filter(r=>!r.incomplete);
  if(signal.aborted)return;
  const preferred=preferredDiet(account,profile,el('veg-week'),el('single-veg'));
  el('veg-week').value=preferred;
  const lookup = new Map(recipes.map(r => [r.id,r]));
  const prep=ids=>'Prépa ≈ '+duration(mealMinutes(ids,lookup));
  const titleOf = id => lookup.get(id)?.name ?? sides[id][0];
  const accepts=dietFilter(recipes,id=>extras[id]?.[1]||sideAmounts[id]||[],{...account.food,base:profile.diet});
  const conflict=id=>lookup.has(id)?warning(lookup.get(id),profile):conflicts(extras[id]?.[1]||sideAmounts[id]||[],profile);
  const flag=id=>conflict(id)?'<small class="food-warning">⚠ '+escape(conflict(id))+'</small>':'';
  const name = id => escape(titleOf(id));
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
  for(const [id,glyph] of Object.entries({today:'menu/',generate:'dice','week-cart':'panier/'})){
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
    el('dates').textContent = format(start,{day:'numeric',month:'short'})+' au '+format(end,{day:'numeric',month:'long',year:'numeric'});
    const w = week(slots);
    const budget = w.count ? price(slots) : '';
    el('week-budget').textContent = budget || 'Budget à estimer';
    el('total-price').textContent = budget ? budget.split(' · ')[0]+(budget.includes('partiel')?' (partiel)':'') : '—';
    el('week-count').textContent = w.count+' / 14 repas';
    el('pending-recipe').textContent = pending ? 'Choisis un repas pour ajouter '+titleOf(pending)+'.' : '';
    el('week-cart').disabled=!w.count;
    const average = w.count ? w.mean.toFixed(1).replace('.',',')+' / 3' : '— / 3';
    el('week-score').textContent=average;
    el('summary').innerHTML = `<div><strong>${average}</strong><br>Indice de la semaine · ${w.count}/14 repas</div>
      <div>${Object.entries(families).map(([k,label]) => `<div class="meter">${label}<progress value="${w.totals[k]}" max="${w.count||1}"></progress>${w.totals[k]}/${w.count||'–'}</div>`).join('')}</div>
      <div class="full">${pending ? 'Choisis un repas pour ajouter '+name(pending)+'.' : w.count ? `Repas avec légumes secs · ${w.legumes} &nbsp; / &nbsp; Poisson · ${w.fish} &nbsp; / &nbsp; Charcuterie · ${w.processed}` : 'Choisis un créneau pour composer ton premier repas.'}</div>`;
    el('days').innerHTML = Array.from({length:7},(_,i) => {
      const day = dayName(shift(start,i));
      const date=shift(start,i);
      const current=date.toDateString()===new Date().toDateString();
      return `<section class="day${current?' current-day':''}"><h2><span>${day}</span><b>${day.slice(0,3)}<em>${date.getDate()}</em></b></h2>${periods.map((title,j) => {
        const index = i*2+j, ids = slots[index];
        const main=groupsAt(index).find(group=>group.title==='Plat')?.ids[0] || ids[0];
        const compact=main ? name(main) : '+';
        const extra=ids.length>1 ? '<sup>+'+(ids.length-1)+'</sup>' : '';
        return `<div class="slot"><button data-slot="${index}" aria-label="${title} · ${day}" aria-description="${ids.map(name).join(', ').replaceAll('"','&quot;')}"><b class="short-meal"><span>${compact}</span>${extra}</b><b class="period">${title}</b><span>${ids.length ? meal(ids).score+'/3 · Modifier' : '＋ Ajouter'}</span></button>
          <button data-single="${index}" aria-label="Composer · ${title} · ${day}">Composer</button>
          ${groupsAt(index).map(({title,ids})=>`<div class="course"><h3>${title}</h3>${ids.map(id => lookup.has(id) ? `<a href="./#recette/${encodeURIComponent(id)}">${lookup.get(id).noPhoto?'':'<img loading="lazy" alt="" src="'+escape(lookup.get(id).photo||'assets/images/'+id+'.webp')+'">'}${name(id)}${flag(id)}</a>` : extras[id] ? `<details class="example"><summary>${name(id)} · Exemple</summary><p>${extras[id][1].join(', ')} par personne. ${extras[id][2]}</p></details>` : `<p>+ ${name(id)}</p>`).join('')}</div>`).join('')}
          ${ids.length ? `<div class="estimate">${price([ids])} · ${prep(ids)}</div><small>${hint(ids)}</small>
            <div class="meal-actions">
              <button data-share="${index}" aria-label="Partager le repas · ${title} · ${day}">Partager ↗</button>
              <button data-buy="${index}" aria-label="Ajouter au panier · ${title} · ${day}">＋ Panier</button>
            </div>` : ''}</div>`;
      }).join('')}</section>`;
    }).join('');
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
  el('days').onclick = e => {
    const button = e.target.closest('[data-slot],[data-single],[data-share],[data-buy]');
    if (!button) return;
    if(button.dataset.single!==undefined)return single(Number(button.dataset.single));
    if(button.dataset.share!==undefined){
      const i=Number(button.dataset.share);
      openMenu(periods[i%2],dateOf(i),groupsAt(i).map(({title,ids})=>({title,names:ids.map(titleOf)})));
      return;
    }
    if(button.dataset.buy!==undefined)return order(Number(button.dataset.buy));
    active = Number(button.dataset.slot);
    draftCourses={...assignments[active]};
    draft = new Set(slots[active]);
    if (pending) draft.add(pending);
    el('slot-title').textContent = button.getAttribute('aria-label');
    el('find').value = '';
    preview();
    choices();
    el('choices').scrollTop = 0;
    el('compose').showModal();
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
    el('generator').close();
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
    el('compose').close();
    storeWeek();
    el('days').querySelector('[data-slot="'+active+'"]').focus({preventScroll:true});
  };
  window.addEventListener('plan-update',event=>{if(event.detail===weekId())load();},{signal});
  // Animate only explicit week navigation, not background plan updates.
  let weekMotion = [];
  function changeWeek(target, arrow) {
    const direction = Math.sign(target.getTime() - start.getTime());
    if (!direction) return;
    weekMotion.forEach(animation => animation.cancel());
    weekMotion = [];
    start = target;
    load();
    if (!window.matchMedia?.('(prefers-reduced-motion: no-preference)')?.matches) return;
    const timing = {duration:320,easing:'cubic-bezier(.22,.75,.22,1)'};
    for (const [id, distance] of [['dates',24],['days',28],['week-count',24],['total-price',16],['week-score',16],['budget-panel',16],['score-panel',16]]) {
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
  signal.addEventListener('abort',()=>weekMotion.forEach(animation=>animation.cancel()),{once:true});
  el('previous').onclick = () => changeWeek(shift(start,-7),el('previous'));
  el('next').onclick = () => changeWeek(shift(start,7),el('next'));
  el('today').onclick = () => changeWeek(monday(new Date()));
  load();
  if(requestedDate&&Number.isFinite(initialDate.getTime())){
    const day=el('days').children[(initialDate.getDay()+6)%7];
    day?.classList.add('scheduled-day');
    day?.scrollIntoView({block:'center'});
  }
  el('generate').disabled=false;
}
await init().catch(() => { if(signal.aborted)return; el('days').textContent = 'Impossible de charger le carnet. Recharge la page.'; });
}


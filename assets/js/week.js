import { planPrice } from './estimates.js';
import { generate, extras, shoppingItems } from './plan.js';
import { addItems } from './cart.js?v=groceries1';
import { families, sides, meal, week, hint } from './balance.js?v=plan1';
import { priceTag } from './budget.js?v=prices1';

const el = id => document.getElementById(id);
const shift = (date,days) => new Date(date.getFullYear(),date.getMonth(),date.getDate()+days,12);
const monday = date => shift(date,-((date.getDay()+6)%7));
const format = (date,options) => date.toLocaleDateString('fr-FR',options);
const dayName = date => format(date,{weekday:'long',day:'numeric',month:'short'});
const clean = str => str.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replaceAll('œ','oe');
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const periods = ['Déjeuner','Dîner'];
const memory = new Map();
let start = monday(new Date()), slots, active, draft, pending;
const key = () => 'reshipinoto.week.'+format(start,{year:'numeric',month:'2-digit',day:'2-digit'});
const storageError = () => el('storage').textContent = 'Stockage indisponible. Les changements seront perdus en fermant cette page.';

async function init() {
  const response = await fetch('data/recipes.json');
  if (!response.ok) throw Error('Catalog unavailable');
  const recipes = (await response.json()).filter(r => !r.incomplete);
  const lookup = new Map(recipes.map(r => [r.id,r]));
  const name = id => escape(lookup.get(id)?.name ?? sides[id][0]);
  const valid = id => lookup.has(id) || Object.hasOwn(sides,id);
  const requested = new URLSearchParams(location.search).get('recipe');
  pending = lookup.has(requested) ? requested : null;

  let people = 2;
  const price = (menu, size = people) => planPrice(menu, lookup, size);
  function setPeople(size) {
    people = size;
    try { localStorage.setItem(key()+'.people', String(size)); } catch { storageError(); }
    el('guests').value = size;
    draw();
  }
  el('guests').oninput = e => {
    if (e.target.validity.valid) setPeople(Number(e.target.value));
  };
  el('guests').onchange = () => { el('guests').value = people; };
  function load() {
    people = 2;
    try {
      const size = Number(localStorage.getItem(key()+'.people'));
      if (Number.isInteger(size) && size >= 1 && size <= 100) people = size;
    } catch { storageError(); }
    el('guests').value = people;
    let saved = memory.get(key());
    try { saved ??= JSON.parse(localStorage.getItem(key())); } catch { storageError(); }
    slots = Array.from({length:14},(_,i) => Array.isArray(saved?.[i]) ? saved[i].filter(valid) : []);
    draw();
  }
  function draw() {
    const end = shift(start,6);
    el('dates').textContent = format(start,{day:'numeric',month:'short'})+' au '+format(end,{day:'numeric',month:'long',year:'numeric'});
    const w = week(slots);
    el('week-budget').textContent = w.count ? 'Semaine ' + price(slots) : 'Budget à estimer';
    el('week-cart').disabled=!w.count;
    const average = w.count ? w.mean.toFixed(1).replace('.',',')+' / 3' : '— / 3';
    el('summary').innerHTML = `<div><strong>${average}</strong><br>Indice de la semaine · ${w.count}/14 repas</div>
      <div>${Object.entries(families).map(([k,label]) => `<div class="meter">${label}<progress value="${w.totals[k]}" max="${w.count||1}"></progress>${w.totals[k]}/${w.count||'–'}</div>`).join('')}</div>
      <div class="full">${pending ? 'Choisis un repas pour ajouter '+name(pending)+'.' : w.count ? `Repas avec légumes secs · ${w.legumes} &nbsp; / &nbsp; Poisson · ${w.fish} &nbsp; / &nbsp; Charcuterie · ${w.processed}` : 'Choisis un créneau pour composer ton premier repas.'}</div>`;
    el('days').innerHTML = Array.from({length:7},(_,i) => {
      const day = dayName(shift(start,i));
      return `<section class="day"><h2>${day}</h2>${periods.map((title,j) => {
        const index = i*2+j, ids = slots[index];
        return `<div class="slot"><button data-slot="${index}" aria-label="${title} · ${day}">${title} <span>${ids.length ? meal(ids).score+'/3 · Modifier' : '＋ Ajouter'}</span></button>
          ${ids.map(id => lookup.has(id) ? `<a href="index.html#recette/${encodeURIComponent(id)}"><img loading="lazy" alt="" src="assets/images/${encodeURIComponent(id)}.webp">${name(id)}</a>` : extras[id] ? `<details class="example"><summary>${name(id)} · Exemple</summary><p>${extras[id][1].join(', ')} par personne. ${extras[id][2]}</p></details>` : `<p>+ ${name(id)}</p>`).join('')}
          ${ids.length ? `<div class="estimate">${price([ids])}</div><small>${hint(ids)}</small>` : ''}</div>`;
      }).join('')}</section>`;
    }).join('');
  }
  function choice(id) {
    return `<label><input type="checkbox" value="${encodeURIComponent(id)}" ${draft.has(id)?'checked':''}><span>${name(id)}</span></label>`;
  }
  function choices() {
    const query = clean(el('find').value);
    const filtered = recipes.filter(r => clean(r.name+' '+r.category).includes(query)).sort((a,b) => Number(draft.has(b.id))-Number(draft.has(a.id)));
    el('choices').innerHTML = filtered.map(r => `<div>${choice(r.id)}${priceTag(r)}<small>${meal([r.id]).score}/3 · ${hint([r.id])}</small></div>`).join('') || 'Aucun résultat';
  }
  function preview() {
    const ids = [...draft];
    el('draft').innerHTML = `${ids.length ? '<div class="estimate">'+price([ids])+'</div>' : ''}<p>${ids.length ? meal(ids).score+'/3 · '+hint(ids) : 'Repas vide'}</p><div>${Object.keys(sides).filter(id=>!extras[id] || draft.has(id)).map(choice).join('')}</div>`;
    el('save').textContent = ids.length ? 'Enregistrer le repas' : 'Laisser le créneau vide';
  }
  el('days').onclick = e => {
    const button = e.target.closest('[data-slot]');
    if (!button) return;
    active = Number(button.dataset.slot);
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
    if (target.type !== 'checkbox') return;
    const id = decodeURIComponent(target.value);
    if (target.checked) draft.add(id); else draft.delete(id);
    preview();
  };
  el('find').oninput = choices;
  function storeWeek() {
    memory.set(key(),slots);
    try { localStorage.setItem(key(),JSON.stringify(slots)); } catch { storageError(); }
    draw();
  }
  let suggestion;
  function suggest() {
    const period=el('period').value;
    const veg=el('veg-week').checked;
    suggestion=generate(slots,recipes,period,veg,el('replace-week').checked);
    const {indices,next}=suggestion;
    el('confirm-week').disabled=!indices.length;
    el('proposal').innerHTML=indices.map(i=>{
      const ids=next[i];
      return `<div><small>${dayName(shift(start,Math.floor(i/2)))} · ${periods[i%2]}</small>
      <strong>${ids.map(name).join(' + ')}</strong><div class="estimate">${price([ids])}</div>${extras[ids[0]]?'<em>Exemple</em>':''}</div>`;
    }).join('') || '<p>Ces créneaux sont déjà remplis. Coche « Remplacer » pour les recomposer.</p>';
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
    slots=suggestion.next;
    el('generator').close();
    storeWeek();
  };
  el('week-cart').onclick=()=>{
    el('basket-error').textContent='';
    el('people').value = people;
    el('people').oninput();
    el('serving-dialog').showModal();
  };
  el('people').oninput = () => {
    const input = el('people');
    el('order-budget').textContent = input.validity.valid ? price(slots, Number(input.value)) : '';
  };
  el('week-order').onsubmit=event=>{
    event.preventDefault();
    setPeople(Number(el('people').value));
    const items=shoppingItems(slots,lookup,people);
    if(addItems(items,key(),people)) location.href='panier.html';
    else el('basket-error').textContent='Stockage du panier indisponible.';
  };
  el('save').onclick = () => {
    slots[active] = [...draft];
    if (pending) history.replaceState(null,'',location.pathname);
    pending = null;
    el('compose').close();
    storeWeek();
    el('days').querySelector('[data-slot="'+active+'"]').focus({preventScroll:true});
  };
  el('previous').onclick = () => { start = shift(start,-7); load(); };
  el('next').onclick = () => { start = shift(start,7); load(); };
  el('today').onclick = () => { start = monday(new Date()); load(); };
  load();
  el('generate').disabled=false;
}
init().catch(() => { el('days').textContent = 'Impossible de charger le carnet. Recharge la page.'; });

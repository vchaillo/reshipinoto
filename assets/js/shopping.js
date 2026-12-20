import { decorate, printOnly } from './exports.js';
import { ask } from './dialogs.js';
import { groceries } from './groceries.js';
import { euros } from './budget.js?v=prices1';
import { estimate, priceLine } from './estimates.js';
import { readCart, persist, shoppingList } from './cart.js?v=flow1';

export async function mount(signal,navigate) {
const el=id=>document.getElementById(id);
const node=(tag,text)=>{
  const n=document.createElement(tag);
  n.textContent=text;
  return n;
};
let cart=readCart();
let lines=[];
function save() {
  const valid=new Set(shoppingList(cart.entries));
  cart.checked=cart.checked.filter(text=>valid.has(text));
  if(!persist(cart)) {
    cart=readCart();
    el('issue').textContent='Impossible de sauvegarder les modifications.';
    draw();
  }
}
function progress() {
  const count=cart.checked.length;
  el('remaining').textContent=count===lines.length?'Courses terminées !':(lines.length-count)+' sur '+lines.length+' à acheter';
  el('progress').max=lines.length;
  el('progress').value=count;
  el('progress').nextElementSibling.style.transform='scaleX('+(count/lines.length||0)+')';
}
function cartItem({id, base, unit, count}) {
  return {recipe:{id, yield:{base, unit}}, count};
}
function defaultSplit() {
  const sources = new Set(cart.entries.map(e => e.source));
  const source = cart.entries[0]?.source;
  if (sources.size === 1 && source && cart.entries[0].people && cart.entries.every(e=>e.people===cart.entries[0].people)) return cart.entries[0].people;
  const size = cart.entries[0]?.count;
  return cart.entries.every(e => e.unit === 'personne' && e.count === size) ? size : null;
}
function drawBudget() {
  const result = estimate(cart.entries.map(cartItem));
  const label = result.missing ? 'Sous-total estimé' : 'Total estimé';
  el('cart-budget').replaceChildren(node('strong',label),node('span',priceLine(result, cart.split || defaultSplit())));
  if (result.missing) el('cart-budget').append(node('small',result.missing+' sans estimation · hors total'));
}
el('split').oninput = e => {
  if (!e.target.validity.valid) return;
  cart.split = Number(e.target.value) || null;
  save();
  drawBudget();
};
function draw() {
  const empty=!cart.entries.length;
  el('contents').hidden=empty;
  el('empty-cart').hidden=empty;
  el('no-cart').hidden=!empty;
  if(empty){ el('cart-budget').replaceChildren(); return; }
  el('split').value = cart.split || '';
  el('split').placeholder = defaultSplit() || '—';
  drawBudget();
  el('source-count').textContent='Recettes et quantités · '+cart.entries.length;
  el('portions').replaceChildren(...cart.entries.map(entry=>{
    if (['beef-wellington-classique','beef-wellington-noel'].includes(entry.id)) {
      entry.name = entry.id === 'beef-wellington-noel' ? 'Bœuf Wellington de Noël' : 'Bœuf Wellington';
    }
    const row=node('div','');
    const label=node('span',entry.name);
    if(entry.source)label.append(node('small',entry.mealLabel || 'Semaine du '+entry.source.split('.').pop()));
    const cost = node('small',priceLine(estimate([cartItem(entry)]),entry.count,entry.unit==='personne'?'pers.':entry.unit));
    cost.className = 'estimate';
    label.append(cost);
    const stepper=node('div','');
    function change(amount) {
      entry.count+=amount;
      if(!entry.count)cart.entries=cart.entries.filter(e=>e!==entry);
      if (!cart.entries.length) cart.split = null;
      save();
      draw();
    }
    function button(symbol,title,amount) {
      const b=node('button',symbol);
      b.setAttribute('aria-label',title+' · '+entry.name);
      b.onclick=()=>change(amount);
      return b;
    }
    const less=button('−','Diminuer',-1);
    less.disabled=entry.count<=1;
    stepper.append(less,node('span',entry.count+' '+(entry.count===1?entry.unit:entry.plural)),button('+','Augmenter',1),button('×','Retirer',-entry.count));
    const image=new Image();
    image.alt='';
    image.loading='lazy';
    const fallback='assets/images/recipe-notebook.webp';
    image.onerror=()=>{image.onerror=null;image.src=fallback;};
    image.src=entry.photo||(entry.noPhoto?fallback:'assets/images/'+encodeURIComponent(entry.id)+'.webp');
    row.append(image,label,stepper);
    return row;
  }));
  const rows=groceries(cart.entries);
  lines=rows.map(row=>row.text);
  cart.checked=cart.checked.filter(text=>lines.includes(text));
  el('groceries').replaceChildren(...rows.map(({text,cost})=>{
    const label=node('label','');
    const box=document.createElement('input');
    box.type='checkbox';
    box.checked=cart.checked.includes(text);
    box.onchange=()=>{
      cart.checked=cart.checked.filter(x=>x!==text);
      if(box.checked)cart.checked.push(text);
      save();
      progress();
    };
    const price=node('small',cost===null?'—':cost<.005?'< 0,01 €':'≈ '+euros(cost));
    price.title=cost===null?'Quantité ou tarif indisponible':'Coût estimé de la quantité indiquée';
    label.append(box,node('span',text),price);
    return label;
  }));
  progress();
}
let rawText='';
function updateShare() {
  const list=lines.filter(text=>!el('pending').checked || !cart.checked.includes(text));
  const rows=list.map(line=>({line,checked:cart.checked.includes(line)}));
  const text=rows.map(({line,checked})=>(checked?'☑ ':'☐ ')+line).join('\n');
  rawText=list.join('\n');
  el('reminders').hidden=!list.length;
  el('reminder-count').textContent=list.length+' rappel'+(list.length===1?'':'s')+' à créer. Chaque envoi ajoute de nouveaux rappels, même pour les articles déjà envoyés.';
  el('run-reminders').href='shortcuts://run-shortcut?name=Courses%20Reshipinoto&input=text&text='+encodeURIComponent(rawText);
  el('plain').value=text;
  el('export-info').textContent=text?'':'Tout est coché. Décoche le filtre pour partager la liste complète.';
  document.querySelector('.exports').hidden=!text;
  el('native').disabled=!navigator.share;
  el('native').title=navigator.share?'Partager':'Partage indisponible sur ce navigateur';
}
decorate(el('share'));
el('print-list').onclick=()=>{
  const paper=document.createElement('section');
  const title=document.createElement('h1');
  title.textContent='Liste de courses';
  paper.append(title);
  for(const line of el('plain').value.split('\n')){
    const item=document.createElement('p');
    item.textContent=line;
    paper.append(item);
  }
  printOnly(paper);
};
el('export').onclick=()=>{
  el('pending').checked=cart.checked.length<lines.length;
  updateShare();
  el('share').showModal();
};
el('pending').onchange=updateShare;
el('native').onclick=async()=>{
  try {await navigator.share({title:'Liste de courses',text:el('plain').value});}
  catch(error) {if(error.name!=='AbortError') el('export-info').textContent='Partage indisponible. Essaie de copier la liste.';}
};
async function copyList(text){
  try {
    await navigator.clipboard.writeText(text);
    el('export-info').textContent='Liste copiée.';
  } catch {
    el('plain').value=text;
    el('plain').select();
    el('plain').onblur=()=>{el('plain').onblur=null;updateShare();};
    el('export-info').textContent='Utilise « Copier » sur le texte sélectionné.';
  }
};
el('copy').onclick=()=>copyList(el('plain').value);
function help(show){
  el('shortcut-help').hidden=!show;
  el('reminder-help').setAttribute('aria-expanded',String(show));
}
el('reminder-help').onclick=()=>help(el('shortcut-help').hidden);
el('share').onclose=()=>{if(!signal.aborted)help(false);};
el('empty-cart').onclick=async()=>{
  if(await ask('Vider le panier et sa liste de courses ?', 'Vider le panier')){
    cart={entries:[],checked:[]};save();draw();
  }
};
window.addEventListener('plan-update',event=>{if(event.detail==='basket'){cart=readCart();draw();}},{signal});
for(const event of ['pageshow']) window.addEventListener(event,()=>{cart=readCart();draw();},{signal});
draw();


}

import {createCartShare} from './account.js?v=compat1';
import { decorate } from './exports.js?v=compat1';
import { ask,prepareSheet,dismissSheet } from './dialogs.js?v=compat1';
import { groceries } from './groceries.js?v=compat1';
import { icon } from './ink.js?v=compat1';
import { euros } from './budget.js?v=compat1';
import { estimate, priceLine } from './estimates.js?v=compat1';
import { readCart, persist, shoppingList } from './cart.js?v=compat1';

export async function mount(signal,navigate) {
const el=id=>document.getElementById(id);
const node=(tag,text)=>{
  const n=document.createElement(tag);
  n.textContent=text;
  return n;
};
let cart=readCart();
let lines=[];
let lineNodes=new Map();
const rowMoves=new Map();
const motionAllowed=()=>matchMedia('(prefers-reduced-motion: no-preference)').matches;
const sources=el('sources'),summary=el('source-count'),sourceBody=sources.querySelector('.cart-source-body');
let expanded=sources.open,sourceMotion,reorderTimer,copyTimer;
// Animate the actual height in both directions. Keep details open until the
// closing animation finishes so Safari and older browsers can animate it too.
function finishSources(open){
  sources.open=open;
  sourceBody.inert=!open;
  sourceBody.style.removeProperty('height');
  sourceBody.style.removeProperty('overflow');
  sourceMotion=null;
}
summary.onclick=event=>{
  event.preventDefault();
  expanded=!expanded;
  const from=sources.open?sourceBody.getBoundingClientRect().height:0;
  sourceMotion?.cancel();
  sources.dataset.expanded=String(expanded);
  summary.setAttribute('aria-expanded',String(expanded));
  if(!motionAllowed()||!sourceBody.animate){finishSources(expanded);return;}
  sources.open=true;
  sourceBody.inert=!expanded;
  sourceBody.style.overflow='hidden';
  sourceBody.style.height=from+'px';
  const to=expanded?sourceBody.firstElementChild.getBoundingClientRect().height:0;
  const animation=sourceBody.animate([{height:from+'px',opacity:from===0?.45:1},{height:to+'px',opacity:expanded?1:.45}],
    {duration:340,easing:'cubic-bezier(.22,.75,.22,1)',fill:'forwards'});
  sourceMotion=animation;
  animation.onfinish=()=>{
    if(sourceMotion!==animation)return;
    animation.cancel();
    finishSources(expanded);
  };
};
sources.dataset.expanded=String(expanded);
summary.setAttribute('aria-expanded',String(expanded));
el('export').innerHTML=icon('share');
function cancelRowMoves(){
  rowMoves.forEach(animation=>animation.cancel());
  rowMoves.clear();
}
signal.addEventListener('abort',()=>{
  sourceMotion?.cancel();
  clearTimeout(reorderTimer);clearTimeout(copyTimer);
  cancelRowMoves();
},{once:true});
// A resize can change the number of grid columns mid-flight.
window.addEventListener('resize',cancelRowMoves,{signal});

// Keep the existing checkbox elements and animate their change in layout
// position (FLIP), including when a row moves between the two desktop grids.
function reorderLines(animate=false){
  const pending=el('groceries-pending'),checked=el('groceries-checked');
  const focus=document.activeElement;
  const useMotion=animate&&motionAllowed();
  const first=new Map();
  if(useMotion)for(const label of lineNodes.values()){
    if(label.isConnected)first.set(label,label.getBoundingClientRect());
  }
  cancelRowMoves();
  const done=new Set(cart.checked),remainingRows=[],doneRows=[];
  for(const [text,label] of lineNodes){
    const isDone=done.has(text);
    label.classList.toggle('is-checked',isDone);
    label.querySelector('input').checked=isDone;
    (isDone?doneRows:remainingRows).push(label);
  }
  pending.replaceChildren(...remainingRows);
  checked.replaceChildren(...doneRows);
  pending.hidden=!remainingRows.length;
  checked.hidden=!doneRows.length;
  if(focus?.isConnected&&focus.closest('#groceries'))focus.focus({preventScroll:true});
  if(!useMotion)return;
  for(const label of lineNodes.values()){
    const previous=first.get(label);
    if(!previous||!label.animate)continue;
    const next=label.getBoundingClientRect();
    const x=previous.left-next.left,y=previous.top-next.top;
    if(Math.abs(x)+Math.abs(y)<1)continue;
    const animation=label.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'none'}],
      {duration:390,easing:'cubic-bezier(.22,.75,.22,1)'});
    rowMoves.set(label,animation);
    animation.onfinish=()=>{if(rowMoves.get(label)===animation)rowMoves.delete(label);};
  }
}

function save() {
  const valid=new Set(shoppingList(cart.entries));
  cart.checked=cart.checked.filter(text=>valid.has(text));
  if(!persist(cart)) {
    cart=readCart();
    el('issue').textContent='Impossible de sauvegarder les modifications.';
    draw();
    return false;
  }
  return true;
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
  const label = result.missing&&result.priced ? 'Sous-total estimé' : 'Total estimé';
  const main=node('div','');
  main.className='cart-budget-main';
  main.append(node('span',label),node('strong',result.priced?'≈ '+euros(result.total):'Prix indisponible'));
  const glyph=node('div','');
  glyph.className='cart-budget-icon';
  glyph.innerHTML=icon('coin');
  const value=el('cart-budget');
  value.replaceChildren(glyph,main);
  const people=cart.split||defaultSplit();
  if(people&&result.priced){
    const share=node('span',euros(result.total/people)+' / pers.');
    share.className='cart-budget-share';
    value.append(share);
  }
  if(result.missing)value.append(node('small',result.missing+' sans estimation · hors total'));
}
el('split').oninput = e => {
  if (!e.target.validity.valid) return;
  cart.split = Number(e.target.value) || null;
  save();
  drawBudget();
};
function draw() {
  clearTimeout(reorderTimer);
  const empty=!cart.entries.length;
  el('contents').hidden=empty;
  el('empty-cart').hidden=empty;
  el('export').hidden=empty;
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
    const fallback='assets/images/recipe-notebook.webp?v=2';
    image.onerror=()=>{image.onerror=null;image.src=fallback;};
    image.src=entry.photo||(entry.noPhoto?fallback:'assets/images/'+encodeURIComponent(entry.id)+'.webp');
    row.append(image,label,stepper);
    return row;
  }));
  const rows=groceries(cart.entries);
  lines=rows.map(row=>row.text);
  cart.checked=cart.checked.filter(text=>lines.includes(text));
  lineNodes=new Map(rows.map(({text,cost})=>{
    const label=node('label','');
    const box=document.createElement('input');
    box.type='checkbox';
    box.checked=cart.checked.includes(text);
    box.onchange=()=>{
      cart.checked=cart.checked.filter(x=>x!==text);
      if(box.checked)cart.checked.push(text);
      if(save()){
        label.classList.toggle('is-checked',box.checked);
        progress();
        clearTimeout(reorderTimer);
        // Let the check and strikethrough finish before moving the rows.
        if(motionAllowed())reorderTimer=setTimeout(()=>reorderLines(true),220);
        else reorderLines();
      }
    };
    const price=node('small',cost===null?'—':cost<.005?'< 0,01 €':'≈ '+euros(cost));
    price.title=cost===null?'Quantité ou tarif indisponible':'Coût estimé de la quantité indiquée';
    label.append(box,node('span',text),price);
    return [text,label];
  }));
  reorderLines();
  progress();
}
let shareText='';
function updateShare() {
  const purchased=new Set(cart.checked);
  const pending=lines.filter(line=>!purchased.has(line));
  shareText='';el('share-link-actions').hidden=true;
  // The Apple shortcut creates new unchecked reminders; never recreate bought items.
  el('reminders').hidden=!pending.length;
  el('run-reminders').hidden=!pending.length;
  el('reminder-count').textContent=pending.length+' rappel(s) pour les articles restant à acheter.';
  el('run-reminders').href='shortcuts://run-shortcut?name=Courses%20Reshipinoto&input=text&text='+encodeURIComponent(pending.join('\n'));
  el('export-info').textContent='';
  el('native').disabled=!navigator.share;
  el('native').title=navigator.share?'Partager':'Partage indisponible sur ce navigateur';
}
const share=prepareSheet(el('share'));
share.classList.add('always-sheet');
decorate(share);
el('run-reminders').innerHTML=icon('done')+'<span>Rappels Apple</span>';
share.querySelector('form[method=dialog]').onsubmit=event=>{event.preventDefault();dismissSheet(share);};
el('copy').innerHTML=icon('copy');
el('share-editable').onchange=()=>{el('share-explain').textContent=el('share-editable').checked?'Les articles cochés par les visiteurs se synchronisent avec ton panier.':'Les visiteurs peuvent cocher les articles sur leur appareil.';};
for(const id of ['share-editable','share-days'])el(id).addEventListener('change',()=>{shareText='';el('share-link-actions').hidden=true;});
el('share-create').onclick=async()=>{
  const button=el('share-create'),days=el('share-days'),editable=el('share-editable');
  button.disabled=days.disabled=editable.disabled=true;el('export-info').textContent='';
  try{
    const token=await createCartShare(lines,cart.checked,el('share-editable').checked,Number(el('share-days').value));
    shareText=new URL('courses/?list='+token,document.baseURI).href;
    el('share-link-actions').hidden=false;
    el('native').disabled=!navigator.share;
  }catch(error){el('export-info').textContent=error.code==='permission-denied'?'Le partage nécessite l’activation des règles Firebase.':'Impossible de créer le lien. Réessaie.';}
  finally{button.disabled=days.disabled=editable.disabled=false;}
};
el('export').onclick=()=>{
  updateShare();
  share.showModal();
};
el('native').onclick=async()=>{
  try {await navigator.share({title:'Liste de courses',url:shareText});}
  catch(error) {if(error.name!=='AbortError') el('export-info').textContent='Partage indisponible. Essaie de copier le lien.';}
};
async function copyList(){
  const button=el('copy');
  try {
    try{await navigator.clipboard.writeText(shareText);}
    catch{
      const field=document.createElement('textarea');
      field.value=shareText;field.style.cssText='position:fixed;opacity:0;pointer-events:none';
      share.append(field);field.select();
      let copied;
      try{copied=document.execCommand('copy');}finally{field.remove();button.focus();}
      if(!copied)throw Error('Clipboard unavailable');
    }
    clearTimeout(copyTimer);
    button.innerHTML=icon('done');button.classList.add('copied');
    button.setAttribute('aria-label','Lien copié');
    if(motionAllowed())button.animate([{transform:'scale(.84)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:280,easing:'ease-out'});
    copyTimer=setTimeout(()=>{button.classList.remove('copied');button.innerHTML=icon('copy');button.setAttribute('aria-label','Copier');},2200);
  }catch{el('export-info').textContent='Impossible de copier le lien sur ce navigateur.';}
}
el('copy').onclick=copyList;
function help(show){
  el('shortcut-help').hidden=!show;
  el('reminder-help').setAttribute('aria-expanded',String(show));
}
el('reminder-help').onclick=()=>help(el('shortcut-help').hidden);
el('share').onclose=()=>{if(!signal.aborted)help(false);};
el('empty-cart').onclick=async()=>{
  if(await ask('Vider le panier et sa liste de courses ?', 'Vider le panier',true)){
    const button=el('empty-cart');
    button.disabled=true;
    cart={entries:[],checked:[]};
    if(save()&&motionAllowed()){
      const glyph=button.querySelector('svg');
      glyph.animate([{transform:'rotate(0)'},{transform:'rotate(-24deg) scale(1.15)'},{transform:'rotate(12deg)'},{transform:'none'}],{duration:380,easing:'ease-out'});
      const rows=el('contents').animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(12px) scale(.98)'}],{duration:340,easing:'ease-in',fill:'forwards'});
      try{await rows.finished;}catch{}
      rows.cancel();
    }
    button.disabled=false;
    if(!signal.aborted)draw();
  }
};
window.addEventListener('plan-update',event=>{if(event.detail==='basket'){cart=readCart();draw();}},{signal});
for(const event of ['pageshow']) window.addEventListener(event,()=>{cart=readCart();draw();},{signal});
draw();


}


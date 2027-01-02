import { account,mealScheduled } from './account.js?v=variants55';
import { readCart,addItems } from './cart.js?v=variants55';
import { openCalendar } from './recipe-calendar.js?v=variants55';
import { openMenu } from './meal-menu.js?v=variants55';
import {shareText} from './notebook.js?v=variants55';
import {prepareSheet,dismissSheet} from './dialogs.js?v=compat1';
import { minutes, duration, shortDescription } from './prep.js?v=compat1';
import { icon } from './ink.js?v=compat1';
import { suggestMeal, sequence as coreSequence, alternatives } from './single-meal.js?v=gorg53';
import { seasonalRecipes } from './catalog.js?v=compat1';
import { warning } from './preferences.js?v=compat1';
import {preferredDiet} from './diet.js?v=compat1';
import { budget, euros, budgetBadge } from './budget.js?v=gorg53';
import { escape, cover } from './recipe-view.js?v=variants55';

// Keep the catalogue categories and the picker positions aligned with saved meals.
export const mealCategories=['Apéritifs','Entrées','Plats','Desserts'];
const sequence=['Apéritif',...coreSequence];
const services=['un apéritif','une entrée','un plat','un dessert'];
const defaultEnabled=[false,false,true,false];

export function setupMealPicker(recipes,accepts,preferred,profile,signal){
  const dialog=document.querySelector('#meal-picker');
  if(!dialog?.showModal)return;
  prepareSheet(dialog).classList.add('always-sheet');
  dialog.querySelector('form').onsubmit=event=>{event.preventDefault();dismissSheet(dialog);};
  const get=id=>dialog.querySelector('#meal-'+id);
  for(const item of dialog.querySelectorAll('[data-meal-icon]'))item.innerHTML=icon(item.dataset.mealIcon);
  get('back').innerHTML=icon('sliders');
  const veg=get('veg'),season=get('season'),cheap=get('cheap');
  const courses=get('courses'),again=get('again'),feedback=get('feedback');
  dialog.querySelector('form button').innerHTML=icon('close');
  again.innerHTML=icon('refresh')+'<span>Un autre repas</span>';
  let eligible=[],prices=new Map();
  function refreshEligible(){
    preferred=preferredDiet(account,profile);
    eligible=recipes.filter(r=>!r.incomplete&&!r.review&&!warning(r,profile)&&accepts(r.id,preferred));
    prices=new Map(eligible.map(r=>[r.id,budget(r)]));
    const vegetarian=['vegetarian','vegan'].includes(preferred)||(preferred==='custom'&&profile.diet==='vegetarian');
    veg.disabled=vegetarian;
    if(vegetarian)veg.checked=true;
  }
  refreshEligible();
  const time=get('time');
  const chips=[...dialog.querySelectorAll('[data-meal-time]')];
  for(const chip of chips)chip.onclick=()=>{
    time.value=chip.dataset.mealTime;
    chips.forEach(b=>b.setAttribute('aria-pressed',String(b===chip)));
  };
  let context={};
  const choicesFor=i=>alternatives(groups[i],selection,i,Number(time.value));
  const enabled=[...defaultEnabled];
  let groups,selection;
  const sum=items=>items.reduce((total,r)=>total+(r?minutes(r):0),0);

  const selected=()=>selection?.filter(Boolean)||[];
  const ids=()=>selected().map(r=>r.id).concat(context.extraIds||[]);
  const source=()=> 'meal-'+selected().map(r=>r.id).join('-');
  const cartAdded=()=>context.cartStatus?.()??(selected().length>0&&selected().every(r=>readCart().entries.some(e=>e.source===source()&&e.id===r.id)));
  function actionStatus(button,added,glyph,label){
    const was=button.classList.contains('added');
    button.innerHTML=icon(added?'done':glyph);
    button.classList.toggle('added',added);
    button.setAttribute('aria-label',added?label+' · déjà ajouté':label);
    button.setAttribute('aria-pressed',String(added));
    if(added&&!was&&motion())button.animate([{transform:'scale(.7)'},{transform:'scale(1.13)'},{transform:'none'}],{duration:320});
  }
  function status(){
    actionStatus(get('cart'),cartAdded(),'panier/','Ajouter à la liste de courses');
    actionStatus(get('calendar'),mealScheduled(ids()),'menu/','Ajouter au menu');
  }
  function commit(){
    if(context.onSave&&!enabled.some((on,i)=>on&&!selection[i]))context.onSave(ids());
    status();
  }
  if(signal)for(const event of ['plan-update','cartchange'])window.addEventListener(event,()=>{if(dialog.open&&selection)status();},{signal});
  const send=get('send');
  send.innerHTML=icon('share');
  get('details').innerHTML=icon('list');
  send.onclick=()=>{
    const groups=selection.flatMap((r,i)=>r?[{title:sequence[i],names:[r.name],ids:[r.id]}]:[]);
    for(const id of context.extraIds||[]){const r=recipes.find(r=>r.id===id);if(r)groups.push({title:'Accompagnement',names:[r.name],ids:[id]});}
    const text=groups.map(g=>g.title+' · '+g.names.join(', ')+'\n'+g.ids.map(id=>new URL('./#recette/'+encodeURIComponent(id),document.baseURI).href).join('\n')).join('\n\n');
    if(!document.getElementById('meal-share'))dialog.after(document.getElementById('view-menu').content.querySelector('#meal-share').cloneNode(true));
    openMenu(context.title||'On mange quoi ?',context.date||'',groups,text);
  };
  get('details').onclick=()=>{
    const sheet=prepareSheet(document.createElement('dialog'));
    sheet.className='bottom-sheet always-sheet meal-details';
    sheet.innerHTML='<header><h2>Détails du repas</h2><button class="action-round" aria-label="Fermer">'+icon('close')+'</button></header><ul>'+selected().map(r=>'<li>'+escape(r.name)+' · '+duration(minutes(r))+'</li>').join('')+(context.extraIds||[]).map(id=>'<li>'+escape(recipes.find(r=>r.id===id)?.name||id)+'</li>').join('')+'</ul><p>'+escape(get('total').textContent)+'</p>';
    sheet.querySelector('button').onclick=()=>dismissSheet(sheet);
    sheet.onclose=()=>sheet.remove();
    document.body.append(sheet);sheet.showModal();
  };
  get('cart').onclick=()=>{
    if(!account.user){location.href='connexion/';return;}
    if(cartAdded())return;
    if(context.onOrder){context.onOrder(status);return;}
    if(addItems(selected().map(recipe=>({recipe,count:recipe.yield?.base||1})),source()))status();
  };
  get('calendar').onclick=()=>{
    if(!account.user){location.href='connexion/';return;}
    openCalendar(get('calendar'),selected(),signal||new AbortController().signal,status);
  };
  function render(){
    send.disabled=!selection.some(Boolean);
    get('calendar').hidden=!!context.onSave;
    for(const id of ['cart','calendar','details'])get(id).disabled=!selection.some(Boolean);
    status();
    const total=sum(selection);
    const missing=sequence.filter((_,i)=>enabled[i]&&!selection[i]);
    get('total').textContent=!enabled.some(Boolean)?'Choisis au moins un service.':missing.length?'Augmente la durée ou retire un filtre.':'≈ '+duration(total)+' au total';
    courses.innerHTML=groups.map((group,i)=>{
      const label=sequence[i];
      const service=services[i];
      if(!enabled[i])return `<button type="button" class="add-course" data-toggle="${i}"><span aria-hidden="true">＋</span> Ajouter ${service}</button>`;
      const remove=`<button type="button" data-toggle="${i}" aria-label="Retirer ${service}">${icon('close')}</button>`;
      const r=selection[i];
      if(!r)return `<div class="course"><span class="no-choice">${label} · Aucun choix compatible</span>${remove}</div>`;
      const cost=prices.get(r.id);
      return `<div class="course">
        <a href="${escape(context.onSave?"./":location.pathname+location.search)}#recette/${encodeURIComponent(r.id)}">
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
    const month=context.month||new Date().getMonth()+1;
    const pool=season.checked?seasonalRecipes(eligible,month,{includeUnpictured:true}).map(item=>item.recipe):eligible;
    const previous=selection||[];
    const limit=Number(time.value)||Infinity;
    const allowed=id=>(!veg.checked||accepts(id,'vegetarian'))&&(!cheap.checked||prices.get(id)?.level===1);
    const available=pool.filter(r=>allowed(r.id));
    groups=mealCategories.map(type=>available.filter(r=>r.category===type));
    // Reserve enough time for each remaining course before choosing a main.
    const order=[2,0,1,3].filter(i=>enabled[i]);
    const shortest=groups.map(group=>group.reduce((n,r)=>Math.min(n,minutes(r)),Infinity));
    const required=order.reduce((n,i)=>n+shortest[i],0);
    const feasible=Number.isFinite(required)&&required<=limit;
    const full=feasible&&enabled.slice(1).every(Boolean)&&(repeat||!previous[2])?
      suggestMeal(available,{month,used:new Set(),allowed:()=>true,limit:limit-(enabled[0]?shortest[0]:0),previous:previous.slice(1).map(r=>r?.id)}):null;
    selection=mealCategories.map(()=>null);
    for(const [pos,i] of order.entries()){
      const reserve=feasible?order.slice(pos+1).reduce((n,j)=>n+shortest[j],0):0;
      const candidates=groups[i].filter(r=>sum(selection)+minutes(r)+reserve<=limit);
      if(!candidates.length)continue;
      const preferred=candidates.find(r=>r.id===full?.ids?.[i-1]);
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
      propose();commit();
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
    render();commit();
    const replacement=courses.querySelector('[data-change="'+i+'"]');
    spin(replacement);
    reveal(courses.children[i].querySelector('a'));
    replacement.focus({preventScroll:true});
  };
  function showStep(result){
    get('questions').hidden=result;
    get('result').hidden=!result;
    dialog.dataset.step=result?'result':'questions';
    if(result){
      const criteria=[veg.checked?'Végétarien':'',season.checked?'De saison':'',cheap.checked?'Petit budget':'',time.value?time.selectedOptions[0].textContent:'Sans limite'].filter(Boolean);
      get('criteria').innerHTML=criteria.map(label=>'<span>'+escape(label)+'</span>').join('');
      reveal(get('result'));
      if(motion())Array.from(courses.children).forEach((row,i)=>row.animate(
        [{opacity:0,transform:'translateY(12px) scale(.96)'},{opacity:1,transform:'none'}],
        {duration:350,delay:80+i*85,easing:'cubic-bezier(.2,.8,.25,1)',fill:'backwards'}));
    }else reveal(get('questions'));
    dialog.scrollTop=0;
  }
  function open(options={}){
    refreshEligible();
    context=options;
    get('heading').textContent=options.title||'On mange quoi ?';
    context.extraIds=[];
    get('cart').hidden=false;
    get('calendar').hidden=!!options.onSave;
    enabled.splice(0,enabled.length,...defaultEnabled);
    selection=undefined;
    if(options.initial?.length){
      selection=mealCategories.map(()=>null);
      groups=mealCategories.map(type=>eligible.filter(r=>r.category===type));
      options.initial.forEach(id=>{
        const r=recipes.find(r=>r.id===id);
        const i=mealCategories.indexOf(r?.category);
        if(i>=0&&!selection[i])selection[i]=r;
        else context.extraIds.push(id);
      });
      enabled.splice(0,enabled.length,...selection.map(Boolean));
      if(selection.some(Boolean)){render();showStep(true);}else showStep(false);
    }else showStep(false);
    dialog.showModal();
  }
  const trigger=document.querySelector('#meal-idea');
  if(trigger)trigger.onclick=()=>open();
  get('generate').onclick=()=>{
    propose();commit();
    showStep(true);
    get('back').focus({preventScroll:true});
  };
  get('back').onclick=()=>{showStep(false);get('generate').focus({preventScroll:true});};
  again.onclick=()=>{
    spin(again);
    propose(true);commit();
    if(motion())Array.from(courses.children).forEach((row,i)=>row.animate(
      [{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
      {duration:300,delay:i*65,easing:'ease-out',fill:'backwards'}));
  };
  return {open};
}

// A single continuous reel moves complete recipe cards through a curved perspective.
export function setupRandomRecipe(getChoices,signal){
  const dialog=prepareSheet(document.querySelector('#random-recipe'));
  const result=dialog.querySelector('#random-result'),again=dialog.querySelector('#random-again');
  const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
  dialog.querySelector('#random-close').innerHTML=icon('close');
  dialog.querySelector('#random-close').onclick=()=>dismissSheet(dialog);
  again.innerHTML=icon('refresh')+'<span>Relancer</span>';
  let previous,animation,generation=0;
  function cancel(){
    cancelAnimationFrame(animation);
    generation++;
    result.removeAttribute('data-rolling');
    result.removeAttribute('aria-busy');
  }
  dialog.addEventListener('close',cancel);
  signal.addEventListener('abort',cancel,{once:true});
  function card(r){
    const link=document.createElement('a');
    link.className='random-card';
    link.href=location.pathname+location.search+'#recette/'+encodeURIComponent(r.id);
    link.innerHTML=`<div class="random-photo">${cover(r)}</div><div class="card-copy"><span class="card-category">${escape(r.category)}</span><h3 class="card-title">${escape(r.name)}</h3><p>${escape(shortDescription(r))}</p><div class="card-metadata"><span>${duration(minutes(r))}</span>${budgetBadge(r)}</div></div>`;
    link.querySelector('img')?.setAttribute('loading','eager');
    link.onclick=()=>dialog.close();
    return link;
  }
  function draw(){
    const current=result.dataset.ready==='true'?result.querySelector('.random-card'):null;
    cancel();
    const pool=getChoices(),choices=pool.filter(r=>r.id!==previous);
    const candidates=choices.length?choices:pool;
    const picked=candidates[Math.floor(Math.random()*candidates.length)];
    if(!picked){result.textContent='Aucune recette disponible avec ces filtres.';again.disabled=true;return;}
    again.disabled=true;result.dataset.ready='false';
    const animate=motion()&&pool.length>1;
    if(animate)again.querySelector('svg')?.animate([{transform:'rotate(0)'},{transform:'rotate(360deg)'}],{duration:500,easing:'ease-in-out'});
    const token=generation;
    const selected=card(picked);
    function finish(){
      if(token!==generation||!dialog.open)return;
      previous=picked.id;
      selected.inert=false;
      selected.removeAttribute('style');
      result.replaceChildren(selected);
      result.removeAttribute('data-rolling');
      result.removeAttribute('aria-busy');
      result.dataset.ready='true';
      again.disabled=pool.length<2;
    }
    if(!animate){finish();return;}

    const frames=[current||card(pool[Math.floor(Math.random()*pool.length)])];
    let last=frames[0].getAttribute('href');
    // Keep neighboring cards distinct and create the complete reel before it starts.
    for(let i=0;i<8;i++){
      const options=pool.filter(r=>!last.endsWith('/'+encodeURIComponent(r.id))&&(i!==7||r.id!==picked.id));
      const recipe=options[Math.floor(Math.random()*options.length)]||pool.find(r=>r.id!==picked.id)||picked;
      const next=card(recipe);
      frames.push(next);
      last=next.getAttribute('href');
    }
    frames.push(selected);
    frames.forEach(node=>{node.inert=true;node.style.visibility='hidden';});
    result.replaceChildren(...frames);
    frames[0].style.visibility='visible';
    result.dataset.rolling='true';
    result.setAttribute('aria-busy','true');
    const height=result.clientHeight;
    const steps=frames.length-1;
    const shrink=120,travel=1220,settle=210;
    const smooth=t=>t*t*(3-2*t);
    let began;
    function tick(now){
      if(token!==generation||!dialog.open)return;
      began??=now;
      const elapsed=now-began;
      let position,depth;
      if(elapsed<shrink){
        position=0;depth=smooth(elapsed/shrink);
      }else if(elapsed<shrink+travel){
        const t=(elapsed-shrink)/travel;
        // A continuous velocity curve: accelerate quickly, then slow to a gentle stop.
        position=steps*(1-Math.pow(1-t,3)*(1+3*t));
        depth=1;
      }else{
        position=steps;
        depth=1-smooth(Math.min(1,(elapsed-shrink-travel)/settle));
      }
      for(const [i,node] of frames.entries()){
        const delta=i-position;
        if(Math.abs(delta)>1.22){node.style.visibility='hidden';continue;}
        node.style.visibility='visible';
        const curve=Math.max(-1,Math.min(1,delta));
        const spacing=height*(1-.18*depth)+8;
        const scale=1-depth*(.10+.07*Math.abs(curve));
        const y=delta*spacing;
        const z=-depth*Math.abs(curve)*85;
        node.style.transform=`translate3d(0,${y}px,${z}px) rotateX(${-curve*38*depth}deg) scale(${scale})`;
        node.style.opacity=String(1-depth*.24*Math.abs(curve));
        node.style.zIndex=String(10-Math.round(Math.abs(delta)*4));
      }
      if(elapsed>=shrink+travel+settle){finish();return;}
      animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
  }
  document.querySelector('.surprise').onclick=()=>{dialog.showModal();draw();};
  again.onclick=draw;
}

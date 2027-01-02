import {icon} from './ink.js?v=compat1';
import {cover,escape} from './recipe-view.js?v=variants55';
import {ask,prepareSheet,dismissSheet} from './dialogs.js?v=compat1';

const fold=value=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('œ','oe');
export function featured(recipes){
  return [['Noël',/noel|buche|gravlax|wellington|pain d.epices|foie gras/],
    ['Les œufs',/\boeufs?\b|omelette|huevos|shakshuka|chakchouka|frittata/],
    ['Tout chocolat',/chocolat|cacao|brownie/],['Les pâtes',/\bpasta\b|pates|lasagne|spaghetti|linguine|raviol|tagliatelle|penne/]]
    .map(([name,re],i)=>({id:String(i),name,ids:recipes.filter(r=>re.test(fold(r.name))).map(r=>r.id)}))
    .filter(group=>group.ids.length);
}

export function gallery(host,groups,recipes,open,edit){
  const index=new Map(recipes.map(r=>[r.id,r]));
  const cards=groups.map((group,i)=>{
    const rows=group.ids.map(id=>index.get(id)).filter(Boolean);
    if(!edit&&!rows.length)return '';
    const photos=rows.sort((a,b)=>Number(!!a.noPhoto)-Number(!!b.noPhoto)).slice(0,3);
    return `${edit?'<div class="album-wrap">':''}<button type="button" class="album" data-group="${i}">
      <span class="album-art" data-size="${photos.length}">${photos.map(r=>cover(r,true)).join('')||'＋'}</span>
      <strong>${escape(group.name)}</strong><small>${rows.length} recette${rows.length===1?'':'s'}</small></button>${edit?`<button class="more" data-manage="${i}" aria-label="Actions pour ${escape(group.name)}" aria-haspopup="dialog">•••</button></div>`:''}`;
  }).join('');
  host.hidden=!edit&&!cards;
  host.innerHTML=(cards?`<div class="album-grid">${cards}</div>`:'<p class="fine">Regroupe tes recettes par occasion, par ingrédient ou selon tes envies.</p>');
  host.onclick=e=>{
    const button=e.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-manage'))actions(button,groups[button.dataset.manage].name,[
      ['Gérer les recettes',()=>edit(groups[button.dataset.manage])],
      ['Renommer',()=>edit(groups[button.dataset.manage],null,'rename')],
      ['Supprimer',()=>edit(groups[button.dataset.manage],null,'delete')]
    ]);
    else open(groups[button.dataset.group]);
  };
}

export function heading(host,group,back,edit){
  host.hidden=false;
  host.innerHTML='<div class="album-bar"><button class="filter">‹ Collections</button><strong></strong>'+
    (edit?'<button class="filter" data-edit>Modifier</button>':'')+'</div>';
  host.querySelector('strong').textContent=group.name;
  host.onclick=e=>{
    const button=e.target.closest('button');
    if(button)button.hasAttribute('data-edit')?edit(group):back();
  };
}

export function editGroup(group,recipes,save,signal,book=null,initial=null,mode=''){
  const dialog=document.createElement('dialog');
  dialog.className='book-dialog album-dialog';
  prepareSheet(dialog);
  dialog.setAttribute('aria-labelledby','album-title');
  dialog.innerHTML=`<form><header><h2 id="album-title">${group?'Modifier la collection':'Nouvelle collection'}</h2>
    <button type="button" aria-label="Fermer">${icon('close')}</button></header>
    <input required maxlength="60" aria-label="Nom de la collection" placeholder="Nom de la collection" autofocus>
    <div class="collection-visibility"><span id="collection-visibility-label"></span><button type="button" class="publish-switch" role="switch" aria-label="Collection publique"><span></span></button></div>
    <input type="search" aria-label="Chercher une recette" placeholder="Chercher une recette…">
    <output></output><div class="album-picker"></div>
    <p role="alert"></p><footer>${group?'<button type="button" class="book-danger">Supprimer</button>':''}
    <button class="book-cta">Enregistrer</button></footer></form>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form'),name=form.querySelector('input'),search=form.querySelector('[type=search]');
  const choices=form.querySelector('.album-picker'),selected=new Set(group?.ids||(initial?[initial.id]:[]));
  name.value=group?.name||'';
  const toggle=form.querySelector('.publish-switch');
  let publicCollection=!!group?.site;
  const visibility=()=>{
    toggle.disabled=!book?.active;
    toggle.setAttribute('aria-checked',String(!!book?.active&&publicCollection));
    form.querySelector('#collection-visibility-label').textContent=book?.active&&publicCollection?'Collection publique':'Collection privée';
    toggle.title=book?.active?'':'Publie ton carnet pour rendre cette collection publique';
  };
  toggle.onclick=()=>{publicCollection=!publicCollection;visibility();};
  const bookChanged=e=>{if(e.detail==='book')visibility();};
  window.addEventListener('member-update',bookChanged,{signal});
  visibility();
  const count=()=>form.querySelector('output').textContent=selected.size+' sélectionnée'+(selected.size===1?'':'s');
  const list=recipes.slice().sort((a,b)=>Number(selected.has(b.id))-Number(selected.has(a.id)));
  function draw(){
    choices.innerHTML=list.filter(r=>fold(r.name).includes(fold(search.value.trim()))).map(r=>
      `<label><input type="checkbox" value="${escape(r.id)}" ${selected.has(r.id)?'checked':''}>${cover(r,true)}<span>${escape(r.name)}${!['published','private'].includes(r.status)?'<small class="album-draft-label">Brouillon</small>':''}</span></label>`
    ).join('')||'<p class="fine">Aucune recette disponible.</p>';
    count();
  }
  choices.onchange=e=>{const box=e.target;selected[box.checked?'add':'delete'](box.value);count();};
  search.oninput=draw;
  search.onkeydown=e=>{if(e.key==='Enter')e.preventDefault();};
  form.querySelector('header button').onclick=()=>dismissSheet(dialog);
  async function submit(remove){
    const error=form.querySelector('[role=alert]');
    if(!remove&&!name.value.trim()){error.textContent='Donne un nom à ta collection.';return;}
    if(remove&&!await ask('Supprimer cette collection ? Les recettes resteront dans ton carnet.','Supprimer')){if(mode==='delete')dialog.remove();return;}
    if(signal.aborted)return;
    const buttons=form.querySelectorAll('button');
    buttons.forEach(b=>b.disabled=true);
    try{
      await save({id:group?.id||crypto.randomUUID(),name:name.value.trim(),site:book?.active?publicCollection:!!group?.site,ids:[...selected]},remove);
      if(dialog.open)dismissSheet(dialog);else dialog.remove();
    }catch(reason){
      console.warn('Collection save failed',reason.code||reason.message);
      if(!dialog.open)dialog.showModal();
      error.textContent=reason.code==='permission-denied'?'Accès au carnet refusé. Vérifie le compte connecté.':
        'Enregistrement impossible. Vérifie ta connexion puis réessaie sans fermer cette fenêtre.';
    }
    finally{buttons.forEach(b=>b.disabled=false);visibility();}
  }
  form.onsubmit=e=>{e.preventDefault();submit(false);};
  if(group)form.querySelector('.book-danger').onclick=()=>submit(true);
  const close=()=>dialog.close();
  signal.addEventListener('abort',close,{once:true});
  dialog.onclose=()=>{signal.removeEventListener('abort',close);window.removeEventListener('member-update',bookChanged);dialog.remove();};
  draw();
  if(mode!=='delete')dialog.showModal();
  if(mode==='rename')name.select();
  if(mode==='delete')submit(true);
  if(group&&!mode)search.focus();
}

export function actions(trigger,title,items,kind=''){
  const dialog=document.createElement('dialog');
  dialog.className='book-dialog action-sheet'+(kind?' '+kind:'');
  prepareSheet(dialog);
  dialog.setAttribute('aria-label',title);
  const header=document.createElement('header');
  header.innerHTML=`<strong></strong><button type="button" aria-label="Fermer">${icon('close')}</button>`;
  header.querySelector('strong').textContent=title;
  header.querySelector('button').onclick=()=>dismissSheet(dialog);
  dialog.append(header);
  for(const [label,run,checked] of items){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=label;
    if(kind==='create-sheet')button.insertAdjacentHTML('afterbegin',icon(label==='Une recette'?'carnet/':'grid'));
    if(kind==='membership-sheet'&&label==='Nouvelle collection'){button.className='new-collection';button.insertAdjacentHTML('afterbegin',icon('grid'));}
    if(typeof checked==='number'&&checked>0){
      const badge=document.createElement('span');
      badge.className='album-count';
      badge.textContent=String(checked);
      button.append(badge);
    }
    if(typeof checked==='boolean'){
      button.className='collection-choice';
      button.setAttribute('aria-pressed',String(checked));
      button.onclick=async()=>{
        button.disabled=true;
        const next=button.getAttribute('aria-pressed')!=='true';
        button.setAttribute('aria-pressed',String(next));
        try{await run(next);}
        catch{
          button.setAttribute('aria-pressed',String(!next));
          const error=document.createElement('small');
          error.setAttribute('role','alert');
          error.textContent='Échec de l’enregistrement. Réessaie.';
          button.after(error);
          button.addEventListener('click',()=>error.remove(),{once:true});
        }finally{button.disabled=false;}
      };
    }else{
      if(label==='Supprimer')button.className='danger';
      button.onclick=()=>dismissSheet(dialog,run);
    }
    dialog.append(button);
  }
  trigger.closest('main').append(dialog);
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dismissSheet(dialog);
  };
  dialog.onclose=()=>dialog.remove();
  dialog.showModal();
}

// Move the outgoing and incoming content by a full viewport in opposite directions.
export function slideMotion(stage,from,to,forward,cleanup){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){cleanup();return ()=>{};}
  const distance=innerWidth*(forward?1:-1);
  const options={duration:390,easing:'cubic-bezier(.25,.78,.26,1)'};
  stage.classList.add('sliding');
  from.classList.add('departing');
  from.inert=true;
  const slide=(el,x,y)=>el.animate([{transform:'translateX('+x+'px)'},{transform:'translateX('+y+'px)'}],options);
  const exit=slide(from,0,-distance),entry=slide(to,distance,0);
  let finished=false;
  function finish(){
    if(finished)return;
    finished=true;
    exit.cancel();entry.cancel();
    from.inert=false;
    from.classList.remove('departing');
    stage.classList.remove('sliding');
    cleanup();
  }
  entry.onfinish=entry.oncancel=finish;
  return finish;
}
export function slideTabs(recipes,collections){
  const stage=recipes?.parentElement;
  let finish;
  return (forward,render)=>{
    finish?.();
    const [from,to]=forward?[recipes,collections]:[collections,recipes];
    const animate=!from.hidden&&to.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    render();
    if(!animate||to.hidden||!from.hidden)return;
    finish=slideMotion(stage,from,to,forward,()=>{finish=null;});
  };
}

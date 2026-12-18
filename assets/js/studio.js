import {controls} from './notebook.js?v=book1';
import { minutes, prepTag } from './prep.js';
import { icon } from './ink.js?v=tiles1';
import { recipeFilters } from './filters.js?v=rice1';
import { account,profile,cloud,isDraft,listFavorite,saveOptions,catalog,writeRecipe,mine,moderate } from './account.js?v=flow1';
import { ask } from './dialogs.js';
import { createEditor } from './editor.js?v=editor4';
import { escape,cover } from './recipe-view.js?v=rice1';

const get=id=>document.getElementById(id);
const labels={submitted:'Soumise',rejected:'Refusée',find:'À rechercher',try:'À tester',refine:'À peaufiner',incomplete:'Brouillon',review:'À vérifier',private:'Terminée',published:'Publiée sur le site'};
const fields={ingredients:['Ingrédients','check'],notes:['Préparation','step'],tips:['Notes','text'],cooking:['Cuisson','text']};
function editable(r){
  const values={prepMinutes:minutes(r),name:r.name,summary:r.summary,chef:r.chef,stage:r.status,category:r.category,url:r.source,
    servings:r.yield?.unit==='personne'?r.yield.base:'',vegetarian:r.vegetarian,
    photo:r.noPhoto?'':r.photo||'assets/images/'+r.id+'.webp'};
  for(const [key,[section]] of Object.entries(fields)){
    values[key]=(r.sections[section]||[]).map(line=>(line.kind==='group'?'## ':'')+line.text).join('\n');
  }
  return values;
}
function merge(draft,r){
  const original=r?editable(r):{};
  const next=r?structuredClone(r):{id:'recipe-'+crypto.randomUUID(),addedAt:new Date().toISOString(),sections:{},yield:null,portions:''};
  Object.assign(next,{prepMinutes:Number(draft.prepMinutes)||null,name:draft.name,chef:draft.chef,source:draft.url,summary:draft.summary,photo:draft.photo,
    noPhoto:!draft.photo,category:draft.category,vegetarian:draft.vegetarian,status:draft.stage,
    review:draft.stage==='review',incomplete:draft.stage==='incomplete'});
  if(!r || r.category!==draft.category)next.categories=[draft.category];
  if(String(original.servings||'')!==draft.servings){
    const base=Number(draft.servings);
    next.yield=base?{base,unit:'personne',plural:'personnes'}:null;
    next.portions=base?base+' personne'+(base>1?'s':''):'';
  }
  for(const [key,[section,kind]] of Object.entries(fields)){
    if(r && original[key]===draft[key])continue;
    next.sections[section]=draft[key].split('\n').map(s=>s.trim()).filter(Boolean).map(text=>
      text.startsWith('## ')?{kind:'group',text:text.slice(3)}:{kind,text});
  }
  return next;
}
const complete=r=>!isDraft({...r,status:'private'});
export async function studio(notebook,signal,navigate){
  const openEditor=createEditor(signal);
  const filter=get('workflow'),search=get('studio-search'),list=get('records'),status=get('studio-status');
  const admin=account.owner;
  if(!account.user)return;
  if(cloud&&!account.seeded)throw Error('Missing catalogue');
  const scopeButtons=document.querySelectorAll('[data-scope]');
  const views=document.querySelectorAll('[data-view]');
  for(const button of views)button.innerHTML=icon(button.dataset.view);
  if(notebook){
    const label=get('view-home').content.querySelector('.search').cloneNode(true);
    label.querySelector('input').remove();
    search.replaceWith(label);
    label.append(search);
    document.querySelector('[data-scope="saved"]').innerHTML=icon('save')+'Sauvegardées';
  }
  const params=new URLSearchParams(location.search);
  let scope=['saved','created'].includes(params.get('scope'))?params.get('scope'):'all';

  const inScope=(r,key)=>key==='all'||(key==='saved'?profile.saved.includes(r.id):mine(r));
  let rows=[];
  let drafts=params.get('tab')==='drafts'||['pending','find','try','refine','review','incomplete'].includes(params.get('status'));
  const book=notebook?await controls(signal):null;
  if(signal.aborted)return;
  const tabs=document.querySelectorAll('[data-tab]');
  const draft=r=>mine(r)&&isDraft(r);
  const listed=r=>mine(r)?r.inBook:book?.saved.includes(r.id);
  for(const tab of tabs)tab.onclick=()=>{
    drafts=tab.dataset.tab==='drafts';
    scope='all';filter.value='all';search.value='';draw();
  };
  if(!cloud)status.title='Démo locale';
  function draw(){
    for(const tab of tabs){
      const pending=tab.dataset.tab==='drafts';
      tab.setAttribute('aria-pressed',String(pending===drafts));
      tab.textContent=(pending?'Brouillons':'Carnet')+' · '+rows.filter(r=>draft(r)===pending).length;
    }
    document.querySelector('.collection-tabs').hidden=drafts;
    if(drafts)scope='all';
    for(const button of scopeButtons){
      button.setAttribute('aria-pressed',String(button.dataset.scope===scope));
    }
    const visible=options.getResults().map(item=>item.recipe).filter(r=>
      draft(r)===drafts && inScope(r,scope) && (filter.value==='all' || (filter.value==='pending'?r.status!=='published':r.status===filter.value))
    );
    status.textContent=visible.length+' fiche'+(visible.length===1?'':'s');
    list.innerHTML=visible.map(r=>{
      const owned=mine(r),published=r.status==='published',waiting=r.status==='submitted';
      const editable=owned;
      const url='./'+(published?'':'?preview=1')+'#recette/'+encodeURIComponent(r.id);
      return `<article><a class="record-link" href="${url}">
        <div class="record-photo">${cover(r,true)}</div>
        <div><small>${profile.saved.includes(r.id)?'★ ':''}${!owned?'Recette du site':draft(r)?'Brouillon':published?'Publiée sur le site':'Personnelle'}${book&&!draft(r)?listed(r)?' · Sur le lien':' · Hors lien':''}</small><h3>${escape(r.name)}</h3>${prepTag(r)}</div>
        </a><div data-id="${escape(r.id)}">
        ${admin&&r.status==='find'?'<button data-op="find">Rechercher ↗</button>':''}
        ${editable?'<button data-op="edit">Modifier</button>':''}
        ${book&&!draft(r)?`<button data-op="visibility">${listed(r)?'Retirer du partage':'Partager dans le carnet'}</button>`:''}
        ${admin?`<button data-op="toggle">${published?'Dépublier du site':waiting?'Accepter et publier':'Publier sur le site'}</button>`:''}
        ${admin&&!owned&&waiting?'<button data-op="reject">Refuser</button>':''}
        ${editable?'<button data-op="delete">Supprimer</button>':''}</div></article>`;
    }).join('') || (drafts?'<p class="fine">Aucun brouillon pour cette sélection.</p>':'<p class="fine">Crée une recette ou sauvegarde une fiche du site.</p><a class="action" href="./">Explorer les recettes</a>');
  }
  async function save(record,remove=false){
    if(mine(record)||!record.ownerId)await writeRecipe(record,remove);
    else await moderate(rows.find(r=>r.id===record.id),record.status);
    if(signal.aborted)return;
    if(!notebook){
      navigate('carnet/?status='+encodeURIComponent(record.status));
      return;
    }
    rows=rows.filter(r=>r.id!==record.id);
    if(!remove && (mine(record)||record.status==='published'))rows.unshift(record);
    if(!remove)drafts=draft(record);
    filter.value='all';
    search.value='';
    setupFilters();
    draw();
    if(!remove&&!inScope(record,scope)){scope='all';draw();}
  }
  function edit(r=null,idea=null){
    get('stage').replaceChildren(...Object.entries(labels).filter(([v])=>v!=='rejected'&&v!=='submitted'&&(admin||v!=='published')).map(([v,t])=>new Option(t,v)));
    const data=r?editable(r):{...idea,stage:idea?.stage==='done'?'refine':idea?.stage||'private'};
    if(['submitted','rejected'].includes(data.stage)||data.stage==='incomplete'&&!complete(r||{}))data.stage='private';
    openEditor(data,{editing:!!r,managed:true},async draft=>{
      const record=merge(draft,r);
      if(record.status==='published'&&isDraft(record))throw Error('Ajoute des ingrédients et une préparation avant publication.');
      if(isDraft(record)){
        if(record.status==='private')record.status='incomplete';
        record.inBook=false;
      }
      await save(record);
      return true;
    });
  }
  if(!notebook)return item=>edit(null,item);
  filter.append(...Object.entries(labels).map(([v,t])=>new Option(t,v)));
  const initial=params.get('status');
  if(initial && [...filter.options].some(o=>o.value===initial))filter.value=initial;
  for(const button of scopeButtons)button.onclick=()=>{
    scope=button.dataset.scope;
    filter.value='all';
    filter.dispatchEvent(new Event('change',{bubbles:true}));
  };
  function setView(mode){
    list.dataset.view=mode;
    for(const button of views)button.setAttribute('aria-pressed',String(button.dataset.view===mode));
  }
  setView(account.view||'grid');
  for(const button of views)button.onclick=()=>{
    setView(button.dataset.view);
    saveOptions({view:button.dataset.view}).catch(()=>{status.textContent='Affichage non enregistré.';});
  };
  list.onclick=async event=>{
    const button=event.target.closest('button');
    if(!button)return;
    const r=rows.find(item=>item.id===button.parentElement.dataset.id);
    if(!r)return;
    const op=button.dataset.op;
    if(op==='visibility'&&book&&!draft(r)){
      const include=!listed(r);
      if(include&&book.active&&!await ask('Cette recette sera visible immédiatement par toutes les personnes ayant le lien.','Inclure'))return;
      button.disabled=true;
      try{
        if(mine(r))await save({...r,inBook:include});
        else {await listFavorite(r.id,include);draw();}
      }catch{status.textContent='Modification impossible. Réessaie.';button.disabled=false;}
      return;
    }
    if(op==='edit')return edit(r);
    if(op==='find'){
      navigate('importer/?title='+encodeURIComponent(r.name));
      return;
    }
    const remove=op==='delete';
    const next=op==='reject'?'rejected':op==='submit'?(r.status==='submitted'?'private':'submitted'):
      r.status==='published'?'private':'published';
    if(!remove && ['submitted','published'].includes(next) && !complete(r)){
      status.textContent='Ingrédients et préparation requis avant envoi.';
      return;
    }
    const prompt=button.textContent+' « '+r.name+' » ?'+(next==='submitted'?' La fiche complète sera visible par le responsable du carnet et pourra devenir publique.':'');
    if(!await ask(prompt,button.textContent))return;
    button.disabled=true;
    try{await save({...r,status:next,review:false,incomplete:false},remove);}
    catch{status.textContent='Action impossible. Recharge la fiche et vérifie les règles Firestore.';button.disabled=false;}
  };
  filter.onchange=draw;
  let options;
  function setupFilters(){
    const source=get('view-home').content.querySelector('.filters-row');
    const bar=source.cloneNode(true);
    bar.querySelector('#result-count').replaceWith(status);
    const field=document.createElement('label');
    filter.classList.add('filter');
    field.append('Statut',filter);
    bar.querySelector('.filter-fields').append(field);
    const tools=search.closest('.record-tools');
    tools.parentNode.querySelector('.filters-row')?.remove();
    tools.after(bar);
    options=recipeFilters(rows,search,draw,{notebook:true});
  }
  rows=(await catalog(true)).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  if(signal.aborted)return;
  setupFilters();
  draw();
  get('create').disabled=false;
  get('create').onclick=()=>edit();
  return item=>edit(null,item);
}

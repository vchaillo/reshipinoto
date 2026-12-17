import { account,profile,cloud,catalog,writeRecipe,mine,moderate } from './account.js?v=gate1';
import { ask } from './dialogs.js';
import { createEditor } from './editor.js?v=gate1';
import { escape,cover } from './recipe-view.js?v=gate1';

const get=id=>document.getElementById(id);
const labels={submitted:'Soumise',rejected:'Refusée',find:'À rechercher',try:'À tester',refine:'À peaufiner',incomplete:'Incomplète',review:'À vérifier',private:'Privée',published:'Publiée'};
const fields={ingredients:['Ingrédients','check'],notes:['Préparation','step'],tips:['Notes','text'],cooking:['Cuisson','text']};
function editable(r){
  const values={name:r.name,summary:r.summary,chef:r.chef,stage:r.status,category:r.category,url:r.source,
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
  Object.assign(next,{name:draft.name,chef:draft.chef,source:draft.url,summary:draft.summary,photo:draft.photo,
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
const complete=r=>r.sections.Ingrédients?.some(l=>l.kind==='check')&&r.sections.Préparation?.some(l=>l.kind!=='group');
export async function studio(notebook,signal,navigate){
  const openEditor=createEditor(signal);
  const filter=get('workflow'),search=get('studio-search'),list=get('records'),status=get('studio-status');
  const admin=account.owner;
  if(!admin)return;
  if(cloud&&!account.seeded)throw Error('Missing catalogue');
  const scopeButtons=document.querySelectorAll('[data-scope]');
  const views=document.querySelectorAll('[data-view]');
  const params=new URLSearchParams(location.search);
  let scope=['saved','created'].includes(params.get('scope'))?params.get('scope'):'all';
  const normalize=value=>value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replaceAll('œ','oe');
  const inScope=(r,key)=>key==='all'||(key==='saved'?profile.saved.includes(r.id):mine(r));
  let rows=[];
  const message=cloud?'':' · Démo locale';
  function draw(){
    for(const button of scopeButtons){
      button.setAttribute('aria-pressed',String(button.dataset.scope===scope));
    }
    const terms=normalize(search.value.trim()).split(/\s+/);
    const visible=rows.filter(r=>{
      if(!inScope(r,scope))return false;
      if(filter.value!=='all' && (filter.value==='pending'?r.status==='published':r.status!==filter.value))return false;
      const text=normalize([r.name,r.chef,r.category,...(r.sections.Ingrédients||[]).map(l=>l.text)].join(' '));
      return terms.every(term=>text.includes(term));
    });
    status.textContent=visible.length+' fiche'+(visible.length===1?'':'s')+message;
    list.innerHTML=visible.map(r=>{
      const owned=mine(r),published=r.status==='published',waiting=r.status==='submitted';
      const editable=owned&&(admin||!published);
      const url='./'+(published?'':'?preview=1')+'#recette/'+encodeURIComponent(r.id);
      return `<article><a class="record-link" href="${url}">
        <div class="record-photo">${cover(r,true)}</div>
        <div><small>${profile.saved.includes(r.id)?'★ ':''}${labels[r.status]||'À vérifier'}${owned?'':' · Contribution'}</small><h3>${escape(r.name)}</h3></div>
        </a><div data-id="${escape(r.id)}">
        ${r.status==='find'?'<button data-op="find">Rechercher ↗</button>':''}
        ${editable?'<button data-op="edit">Modifier</button>':''}
        ${admin?`<button data-op="toggle">${published?'Dépublier':waiting?'Accepter et publier':'Publier'}</button>`:
          editable?`<button data-op="submit">${waiting?'Retirer la proposition':'Soumettre'}</button>`:''}
        ${admin&&!owned&&waiting?'<button data-op="reject">Refuser</button>':''}
        ${editable?'<button data-op="delete">Supprimer</button>':''}</div></article>`;
    }).join('') || '<p class="fine">Aucune fiche pour cette sélection.</p><a class="action" href="importer/">Importer une recette</a>';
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
    filter.value=remove?filter.value:record.status==='published'?'published':'pending';
    search.value='';
    draw();
    if(!remove&&!inScope(record,scope)){scope='all';draw();}
  }
  function edit(r=null,idea=null){
    get('stage').replaceChildren(...Object.entries(labels).filter(([v])=>v!=='rejected'&&v!=='submitted'&&(admin||v!=='published')).map(([v,t])=>new Option(t,v)));
    const data=r?editable(r):{...idea,stage:idea?.stage==='done'?'refine':idea?.stage||'find'};
    if(['submitted','rejected'].includes(data.stage))data.stage='private';
    openEditor(data,{editing:!!r,managed:true},async draft=>{
      const record=merge(draft,r);
      if(record.status==='published'&&!complete(record))throw Error('Ajoute des ingrédients et une préparation avant publication.');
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
    draw();
  };
  function setView(mode){
    list.dataset.view=mode;
    for(const button of views)button.setAttribute('aria-pressed',String(button.dataset.view===mode));
  }
  setView('grid');
  try{if(localStorage.getItem('reshipinoto.view')==='list')setView('list');}catch{}
  for(const button of views)button.onclick=()=>{
    setView(button.dataset.view);
    try{localStorage.setItem('reshipinoto.view',button.dataset.view);}catch{}
  };
  list.onclick=async event=>{
    const button=event.target.closest('button');
    if(!button)return;
    const r=rows.find(item=>item.id===button.parentElement.dataset.id);
    if(!r)return;
    const op=button.dataset.op;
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
  search.oninput=filter.onchange=draw;
  rows=(await catalog(true)).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  if(signal.aborted)return;
  draw();
  get('create').disabled=false;
  get('create').onclick=()=>edit();
  return item=>edit(null,item);
}

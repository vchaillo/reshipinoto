import { account,cloud,catalog,writeRecipe } from './account.js';
import { ask } from './dialogs.js';
import { openEditor } from './editor.js?v=account1';
import { escape } from './recipe-view.js?v=account1';

const get=id=>document.getElementById(id);
const labels={find:'À rechercher',try:'À tester',refine:'À peaufiner',incomplete:'Incomplète',review:'À vérifier',private:'Privée',published:'Publiée'};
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
export async function studio(show){
  const filter=get('workflow'),search=get('studio-search'),list=get('records'),status=get('studio-status');
  const options=Object.entries(labels).map(([v,t])=>new Option(t,v));
  filter.append(...options);
  let rows=[];
  const message=cloud?'':' · Démo locale';
  function draw(){
    const visible=rows.filter(r=>(filter.value==='all'||(filter.value==='pending'?r.status!=='published':r.status===filter.value)) &&
      r.name.toLocaleLowerCase('fr').includes(search.value.trim().toLocaleLowerCase('fr')));
    status.textContent=visible.length+' fiche'+(visible.length===1?'':'s')+message;
    list.innerHTML=visible.map(r=>`<article><div><small>${labels[r.status]}</small><h3>${escape(r.name)}</h3></div>
      <div data-id="${escape(r.id)}">
      ${r.status==='find'?'<button data-op="find">Rechercher ↗</button>':''}
      <button data-op="edit">Modifier</button>
      <button data-op="toggle">${r.status==='published'?'Dépublier':'Publier'}</button>
      <button data-op="delete">Supprimer</button></div></article>`).join('');
  }
  async function save(record,remove=false){
    await writeRecipe(record,remove);
    rows=rows.filter(r=>r.id!==record.id);
    if(!remove)rows.unshift(record);
    filter.value=remove?filter.value:record.status==='published'?'published':'pending';
    search.value='';
    draw();
    show('studio');
  }
  function edit(r=null,idea=null){
    get('stage').replaceChildren(...Object.entries(labels).map(([v,t])=>new Option(t,v)));
    openEditor(r?editable(r):{...idea,stage:idea?.stage==='done'?'refine':idea?.stage||'find'},
      {editing:!!r,managed:true},async draft=>{
        const record=merge(draft,r);
        if(record.status==='published'&&!complete(record))throw Error('Ajoute des ingrédients et une préparation avant publication.');
        await save(record);
        return true;
      });
  }
  list.onclick=async event=>{
    const button=event.target.closest('button');
    if(!button)return;
    const r=rows.find(item=>item.id===button.parentElement.dataset.id);
    if(!r)return;
    const op=button.dataset.op;
    if(op==='edit')return edit(r);
    if(op==='find'){
      show('explore');
      get('term').value=r.name.slice(0,100);
      get('mode').value='title';
      get('searchIdeas').requestSubmit();
      return;
    }
    const remove=op==='delete',publish=r.status!=='published';
    if(!remove && publish && !complete(r))return edit(r);
    const verb=remove?'Supprimer':publish?'Publier':'Dépublier';
    if(!await ask(verb+' « '+r.name+' » ?',verb))return;
    button.disabled=true;
    try{await save({...r,status:publish?'published':'private',review:false,incomplete:false},remove);}
    catch{status.textContent='Enregistrement impossible. Vérifie les autorisations du compte.';button.disabled=false;}
  };
  search.oninput=filter.onchange=draw;
  if(cloud && !account.seeded){
    status.textContent='Initialise le catalogue depuis ton profil.';
    return;
  }
  rows=(await catalog(true)).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  draw();
  get('create').onclick=()=>edit();
  return item=>edit(null,item);
}

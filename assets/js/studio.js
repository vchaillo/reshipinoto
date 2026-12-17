import { account,cloud,catalog,writeRecipe,mine,moderate } from './account.js?v=admin1';
import { ask } from './dialogs.js';
import { openEditor } from './editor.js?v=account1';
import { escape } from './recipe-view.js?v=account1';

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
export async function studio(show){
  const filter=get('workflow'),search=get('studio-search'),list=get('records'),status=get('studio-status');
  const admin=account.owner;
  const options=Object.entries(labels).map(([v,t])=>new Option(t,v));
  filter.append(...options);
  let rows=[];
  const message=cloud?'':' · Démo locale';
  function draw(){
    const visible=rows.filter(r=>(filter.value==='all'||(filter.value==='pending'?r.status!=='published':r.status===filter.value)) &&
      r.name.toLocaleLowerCase('fr').includes(search.value.trim().toLocaleLowerCase('fr')));
    status.textContent=visible.length+' fiche'+(visible.length===1?'':'s')+message;
    list.innerHTML=visible.map(r=>{
      const owned=mine(r),published=r.status==='published',waiting=r.status==='submitted';
      const editable=owned&&(admin||!published);
      return `<article><div><small>${labels[r.status]}${owned?'':' · Contribution'}</small><h3>${escape(r.name)}</h3></div>
        <div data-id="${escape(r.id)}">
        <a href="index.html${published?'':'?preview=1'}#recette/${encodeURIComponent(r.id)}">Voir</a>
        ${r.status==='find'?'<button data-op="find">Rechercher ↗</button>':''}
        ${editable?'<button data-op="edit">Modifier</button>':''}
        ${admin?`<button data-op="toggle">${published?'Dépublier':waiting?'Accepter et publier':'Publier'}</button>`:
          editable?`<button data-op="submit">${waiting?'Retirer la proposition':'Soumettre'}</button>`:''}
        ${admin&&!owned&&waiting?'<button data-op="reject">Refuser</button>':''}
        ${editable?'<button data-op="delete">Supprimer</button>':''}</div></article>`;
    }).join('') || '<p class="fine">Aucune fiche pour cette sélection.</p><a class="action" href="#import">Importer une recette</a>';
  }
  async function save(record,remove=false){
    if(mine(record)||!record.ownerId)await writeRecipe(record,remove);
    else await moderate(rows.find(r=>r.id===record.id),record.status);
    rows=rows.filter(r=>r.id!==record.id);
    if(!remove && (mine(record)||record.status==='published'))rows.unshift(record);
    filter.value=remove?filter.value:record.status==='published'?'published':'pending';
    search.value='';
    draw();
    show('studio');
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
  list.onclick=async event=>{
    const button=event.target.closest('button');
    if(!button)return;
    const r=rows.find(item=>item.id===button.parentElement.dataset.id);
    if(!r)return;
    const op=button.dataset.op;
    if(op==='edit')return edit(r);
    if(op==='find'){
      show('import');
      get('term').value=r.name.slice(0,100);
      get('mode').value='title';
      get('searchIdeas').requestSubmit();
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
  if(cloud && !account.seeded){
    status.textContent='Catalogue en cours d’initialisation.';
    return;
  }
  rows=(await catalog(true)).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  draw();
  get('create').onclick=()=>edit();
  return item=>edit(null,item);
}

import {award} from './awards.js?v=variants55';
import {readOnly} from './offline.js?v=variants55';
import {slideTabs,gallery,heading,editGroup,actions} from './collections.js?v=variants55';
import {saveGroup} from './account.js?v=variants55';
import {controls} from './notebook.js?v=variants55';
import { minutes, prepTag, duration, activeMinutes, shortDescription } from './prep.js?v=compat1';
import { icon } from './ink.js?v=compat1';
import { recipeFilters } from './filters.js?v=variants55';
import { account,profile,cloud,isDraft,listFavorite,saveOptions,catalog,writeRecipe,mine,proposals,propose,decide,privateRecipe } from './account.js?v=variants55';
import { ask } from './dialogs.js?v=compat1';
import { createEditor } from './editor.js?v=variants55';
import { budgetBadge } from './budget.js?v=gorg53';
import { escape,cover,creationDate } from './recipe-view.js?v=variants55';
import {variantParent,mergeVariantRows,recipeFamily,baseOptions,hasVariants,validVariantChoice} from './variants.js?v=variants55';
import {hasMissingPhoto} from './missing-photos.js?v=compat1';

const get=id=>document.getElementById(id);
const labels={incomplete:'Brouillon',try:'À tester',refine:'À améliorer',published:'Publiée sur le site'};
const fields={ingredients:['Ingrédients','check'],notes:['Préparation','step'],tips:['Notes','text'],cooking:['Cuisson','text']};
function editable(r){
  const values={prepMinutes:activeMinutes(r),name:r.name,summary:shortDescription(r),chef:r.chef,stage:r.status==='review'?'try':r.status==='find'?'incomplete':r.status,category:r.category,url:r.source,
    servings:r.yield?.unit==='personne'?r.yield.base:'',vegetarian:r.vegetarian,variantOf:variantParent(r),
    photo:hasMissingPhoto(r)?'':r.photo||'assets/images/'+r.id+'.webp'};
  for(const [key,[section]] of Object.entries(fields)){
    values[key]=(r.sections[section]||[]).map(line=>(line.kind==='group'?'## ':'')+line.text).join('\n');
  }
  return values;
}
function merge(draft,r){
  const original=r?editable(r):{};
  const next=r?(typeof structuredClone==='function'?structuredClone(r):JSON.parse(JSON.stringify(r))):{id:'recipe-'+crypto.randomUUID(),addedAt:new Date().toISOString(),sections:{},yield:null,portions:''};
  Object.assign(next,{prepMinutes:Number(draft.prepMinutes)||null,name:draft.name,chef:draft.chef,source:draft.url,summary:draft.summary,photo:draft.photo,
    noPhoto:!draft.photo,category:draft.category,vegetarian:draft.vegetarian,status:draft.stage,variantOf:draft.variantOf||'',
    review:false,incomplete:draft.stage==='incomplete'});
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
  const scope=get('book-scope');
  const views=document.querySelectorAll('[data-view]');
  for(const button of views)button.innerHTML=icon(button.dataset.view);
  const params=new URLSearchParams(location.search);
  if(notebook&&['saved','created','hidden'].includes(params.get('scope')))scope.value=params.get('scope');
  const inScope=(r,key)=>key==='all'||(key==='hidden'?privateCard(r):key==='saved'?profile.saved.includes(r.id):mine(r));
  let rows=notebook?(await catalog(true)).sort((a,b)=>(b.addedAt||'').localeCompare(a.addedAt||'')||a.name.localeCompare(b.name,'fr')):[];
  if(signal.aborted)return;
  const publishedBases=notebook?await catalog().catch(()=>[]):[];
  const variantRows=()=>mergeVariantRows(publishedBases.filter(r=>!mine(r)),rows);
  const book=notebook?await controls(signal,rows):null;
  if(signal.aborted)return;
  const tabs=document.querySelectorAll('[data-tab]');
  let inbox=[];
  const feedback=document.createElement('div');
  feedback.setAttribute('role','status');
  feedback.className='review-feedback';
  const review=document.createElement('section');
  review.className='review-list';
  if(notebook&&cloud&&!readOnly()){
    document.querySelector('.book-tabs').after(feedback,review);
    review.hidden=true;
    proposals().then(items=>{
      if(signal.aborted)return;
      inbox=items;
      if(admin)paintInbox();else draw();
    }).catch(error=>console.warn('Submission status unavailable',error.code));
  }
  function paintInbox(){
    review.hidden=!inbox.length;
    review.innerHTML='<h2>À valider · '+inbox.length+'</h2>'+inbox.map(({recipe:r},i)=>{
      if(!r)return '';
      return `<details><summary>${escape(r.name)}</summary>
        <p>${[r.category,r.chef,r.portions,r.prepMinutes?r.prepMinutes+' min':'',r.source].filter(Boolean).map(escape).join(' · ')}</p>
        ${r.photo?cover(r):''}<p>${escape(shortDescription(r))}</p>
        ${['Ingrédients','Préparation','Cuisson'].map(key=>r.sections[key].length?
          '<h3>'+key+'</h3><ul>'+r.sections[key].map(line=>'<li>'+escape(line.text)+'</li>').join('')+'</ul>':'').join('')}
        <div class="album-bar" data-index="${i}"><button class="filter">Refuser</button>
        <button class="book-cta" data-approve>Accepter et publier</button></div></details>`;
    }).join('');
    review.onclick=async event=>{
      const button=event.target.closest('button');
      if(!button||!book)return;
      const item=inbox[Number(button.parentElement.dataset.index)];
      const accept=button.hasAttribute('data-approve');
      if(!await ask(button.textContent+' « '+item.recipe.name+' » ?',button.textContent)||signal.aborted)return;
      button.disabled=true;
      try{
        const published=await decide(item,accept,book);
        if(signal.aborted)return;
        inbox=inbox.filter(entry=>entry!==item);
        if(published){rows.unshift(published);setupFilters();draw();}
        paintInbox();
        feedback.textContent=published?'Recette ajoutée au site et à ton carnet.':'Proposition refusée.';
      }catch{feedback.textContent='Décision impossible. Recharge le carnet pour vérifier la proposition.';button.disabled=false;}
    };
  }
  const draft=r=>mine(r)&&isDraft(r);
  const privateCard=r=>{
    if(draft(r)||!book)return !!r.privateInBook;
    return !book.saved.includes(r.id)&&!(mine(r)&&r.inBook);
  };
  const albums=get('my-albums');
  let browsing=false,active=null;
  const available=()=>rows.slice();
  function reveal(direction=1){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const target=browsing&&!active?albums:get('studio');
    // Keep controls and their hit targets stationary during layout switches.
    const previews=target.querySelectorAll('.record-photo,.album img');
    for(const preview of Array.from(previews).slice(0,12)){
      preview.animate([{opacity:.3,transform:'translateX('+direction*8+'px)'},{opacity:1,transform:'none'}],
        {duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
  }
  function openGroup(group){
    browsing=true;
    active=group;
    scope.value=filter.value='all';search.value='';
    setupFilters();
    draw();
    reveal(group?1:-1);
  }
  async function persistGroup(item,remove,membership){
    const synced=await saveGroup(book,item,remove,rows,membership);
    if(!signal.aborted)feedback.textContent=synced===false?
      'Collection enregistrée dans le carnet. Synchronisation du site en attente.':'';
  }
  function editAlbum(group,initial=null,mode){
    editGroup(group,available(),async (item,remove)=>{
      await persistGroup(item,remove);
      if(signal.aborted)return;
      if(initial)draw();else openGroup(remove?null:item);
    },signal,book,initial,mode);
  }
  let writes=Promise.resolve();
  function memberships(trigger,r){
    const choices=(book.groups||[]).map(({id,name,ids})=>[name,selected=>{
      const save=writes.then(async()=>{
        const group=book.groups.find(item=>item.id===id);
        if(!group||signal.aborted)throw Error('Collection unavailable');
        await persistGroup(group,false,{id:r.id,selected});
        if(signal.aborted)return;
        if(active)active=book.groups.find(g=>g.id===active.id)||null;
        draw();
      });
      writes=save.catch(()=>{
        if(!signal.aborted)feedback.textContent='Collection non modifiée. Réessaie.';
      });
      return save;
    },ids.includes(r.id)]);
    actions(trigger,r.name,[['Nouvelle collection',()=>editAlbum(null,r)],...choices],'membership-sheet');
  }
  const switchTab=slideTabs(get('studio'),albums);
  for(const tab of tabs)tab.onclick=()=>{
    const next=tab.dataset.tab==='groups';
    switchTab(next,()=>{
      browsing=next;
      active=null;
      scope.value=filter.value='all';search.value='';
      setupFilters();
      draw();
    });
  };
  if(!cloud)status.title='Démo locale';
  function draw(){
    for(const tab of tabs){
      if(tab.dataset.tab==='groups'){
        tab.hidden=!book;
        tab.textContent='Collections · '+(book?.groups?.length||0);
        tab.setAttribute('aria-pressed',String(browsing));
        continue;
      }
      tab.setAttribute('aria-pressed',String(!browsing));
      tab.textContent='Recettes · '+rows.length;
    }
    albums.hidden=!browsing;
    get('studio').hidden=browsing&&!active;
    if(browsing&&!active)return gallery(albums,book.groups||[],available(),openGroup,editAlbum);
    if(active)heading(albums,active,()=>openGroup(null),editAlbum);
    const blank=!active&&!rows.length;
    document.querySelector('.record-tools').hidden=blank;
    document.querySelector('#studio .filters-row').hidden=blank;
    const matchesStatus=r=>filter.value==='all'||(filter.value==='drafts'?draft(r):
      filter.value==='pending'?r.status!=='published':filter.value==='no-photo'?mine(r)&&hasMissingPhoto(r):r.status===filter.value);
    const visible=options.getResults().map(item=>item.recipe).filter(r=>
      (!active||active.ids.includes(r.id)) && inScope(r,scope.value) && matchesStatus(r)
    );
    status.textContent=visible.length+' fiche'+(visible.length===1?'':'s');
    const familyCatalog=variantRows();
    list.innerHTML=visible.map(r=>{
      const owned=mine(r),published=r.status==='published';
      const decision=!admin&&owned?inbox.find(item=>item.sourceId===r.id)?.status:null;
      const label={pending:'En attente de validation',accepted:'Acceptée sur le site',rejected:'Proposition refusée'}[decision];
      const editable=owned;
      const created=creationDate(r.addedAt);
      const family=recipeFamily(r,familyCatalog);
      const relation=family?(family.base.id===r.id?family.variants.length+' variante'+(family.variants.length===1?'':'s'):'Variante de '+family.base.name):'';


      const url='carnet/?preview=1#recette/'+encodeURIComponent(r.id);
      return `<article><a class="record-link" href="${url}">
        <div class="record-photo card-photo">${cover(r,true)}</div>
        <div class="record-copy card-copy"><span class="card-category">${escape(r.category||"Autres")}</span><small>${draft(r)?'<span class="draft-tag">Brouillon</span>'+(['try','refine','review'].includes(r.status)?' · '+escape(labels[r.status==='review'?'try':r.status]):''):!owned?'Sauvegardée':published?'Publiée sur le site':'Personnelle'}${!draft(r)&&privateCard(r)?' <span class="private-tag">Privée</span>':''}${label?' · '+label:''}</small><h3 class="card-title">${escape(r.name)}</h3>${relation?'<span class="variant-card-label">'+escape(relation)+'</span>':''}${created?'<p class="record-created" title="Date de création">'+created+'</p>':''}${list.dataset.view==="grid"&&shortDescription(r)?'<p class="card-summary">'+escape(shortDescription(r))+'</p>':''}<div class="card-metadata">${list.dataset.view==="list"?prepTag(r):'<span>'+duration(minutes(r))+'</span>'}${budgetBadge(r)}</div></div>
        </a><div data-id="${escape(r.id)}">
        <button class="more" data-op="more" aria-label="Actions pour ${escape(r.name)}" aria-haspopup="dialog">•••</button>
        <template>
        ${editable?'<button data-op="edit">Modifier</button>':''}
        ${(!variantParent(r)||familyCatalog.some(base=>base.id===variantParent(r)&&!variantParent(base)))?'<button data-op="variant">Créer une variante</button>':''}
        ${book&&!draft(r)&&!owned?`<button data-op="privacy" aria-pressed="${privateCard(r)}">${privateCard(r)?'Rendre publique':'Garder privée'}</button>`:''}
        ${admin?`<button data-op="toggle">${published?'Dépublier du site':'Publier sur le site'}</button>`:''}
        ${cloud&&!admin&&owned&&decision!=='accepted'&&(!draft(r)||decision==='pending')?`<button data-op="submit">${decision==='pending'?'Retirer la proposition':decision==='rejected'?'Proposer à nouveau':'Proposer au site'}</button>`:''}
        ${editable?'<button data-op="delete">Supprimer</button>':''}</template></div></article>`;
    }).join('') || (blank?`<div class="blank-book">
      <span class="brand-icon" aria-hidden="true"></span>
      <h2>À toi de remplir ces pages</h2>
      <p>Sauvegarde tes coups de cœur du site ou écris ta première recette.</p>
      <div><a class="book-cta" href="./">Explorer les recettes</a>
      </div></div>`:
      active&&!available().some(r=>active.ids.includes(r.id))?'<button class="empty-album-add" type="button" data-add-to-album><span aria-hidden="true">＋</span>Ajouter une recette</button>':'<p class="fine">Aucune recette ne correspond à ces filtres.</p>');
  }
  async function save(record,remove=false){
    await writeRecipe(record,remove);
    if(!remove&&!isDraft(record)&&record.id.startsWith('recipe-'))award('author');
    if(signal.aborted)return;
    if(!notebook){
      navigate('carnet/?status='+encodeURIComponent(record.status));
      return;
    }
    rows=rows.filter(r=>r.id!==record.id);
    if(!remove && (mine(record)||record.status==='published'))rows.unshift(record);
    if(!remove){
      if(!inScope(record,scope.value))scope.value='all';
      if(browsing&&(!active?.ids.includes(record.id))){
        browsing=false;active=null;scope.value='all';
      }
    }
    filter.value='all';
    search.value='';
    setupFilters();
    draw();

  }
  function createVariant(r){
    const base=variantParent(r)||r.id;
    if(!baseOptions(variantRows()).some(option=>option.id===base))return;
    edit(null,{...editable(r),name:(r.name+' – variante').slice(0,160),photo:'',variantOf:base,stage:'incomplete',notice:''});
  }
  function edit(r=null,idea=null){
    const choices=Object.entries(labels).filter(([v])=>admin||v!=='published');
    // Keep an existing personal recipe personal; membership is not a workflow status.
    if(r?.status==='private'||!admin)choices.push(['private','Dans mon carnet']);
    get('stage').replaceChildren(...choices.map(([v,t])=>new Option(t,v)));
    const data=r?editable(r):{...idea,stage:'incomplete'};
    if(!choices.some(([v])=>v===data.stage))data.stage='incomplete';
    const privacy=get('private-recipe');
    if(admin)privacy.closest('label').querySelector('small').textContent='Masquée dans ce carnet uniquement';
    privacy.checked=r?privateCard(r):false;
    const available=variantRows();
    const isBase=hasVariants(available,r?.id);
    const bases=isBase?[]:baseOptions(available,r?.id);
    openEditor(data,{editing:!!r,managed:true,notice:idea?.notice,stats:idea?.stats,bases,isBase},async draft=>{
      if(!validVariantChoice(variantRows(),r?.id||'',draft.variantOf||'',r?variantParent(r):''))throw Error('Cette recette ne peut pas être liée à cette base.');
      if(r&&cloud){
        const latest=await privateRecipe(r.id);
        if(!latest||JSON.stringify(editable(latest))!==JSON.stringify(editable(r))||latest.privateInBook!==r.privateInBook){
          throw Error('Cette recette a changé sur un autre appareil. Ferme l’éditeur et ouvre de nouveau la fiche.');
        }
      }
      const record=merge(draft,r);
      if(notebook&&cloud&&!book)throw Error('Impossible de vérifier la confidentialité. Recharge le carnet avant de réessayer.');
      record.privateInBook=privacy.checked;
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
  filter.append(new Option('Sans photo','no-photo'));
  filter.append(...Object.entries(labels).filter(([v])=>v!=='incomplete'&&(admin||v!=='published')).map(([v,t])=>new Option(t,v)));
  const initial=params.get('tab')==='drafts'?'drafts':params.get('status');
  if(initial && [...filter.options].some(o=>o.value===initial))filter.value=initial;
  scope.onchange=draw;
  function setView(mode){
    list.dataset.view=mode;
    for(const button of views)button.setAttribute('aria-pressed',String(button.dataset.view===mode));
  }
  setView(account.view||'grid');
  for(const button of views)button.onclick=()=>{
    setView(button.dataset.view);
    draw();
    reveal(button.dataset.view==='grid'?-1:1);
    saveOptions({view:button.dataset.view}).catch(()=>{status.textContent='Affichage non enregistré.';});
  };
  list.onclick=async event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-add-to-album'))return editAlbum(active);
    if(button.hasAttribute('data-new'))return choose();
    const r=rows.find(item=>item.id===button.parentElement.dataset.id);
    if(!r)return;

    if(button.dataset.op==='more'){
      const items=[...button.parentElement.querySelector('template').content.children].map(action=>
        [action.textContent,()=>perform(action,r)]);
      if(book){
        const count=(book.groups||[]).filter(group=>group.ids.includes(r.id)).length;
        items.unshift(['Gérer les collections',()=>memberships(button,r),count]);
      }
      return actions(button,r.name,items);
    }
  };
  async function perform(button,r){
    if(!r)return;
    const op=button.dataset.op;
    if(op==='privacy'&&book&&!mine(r)&&!draft(r)){
      button.disabled=true;
      try{await listFavorite(r.id,privateCard(r));draw();}
      catch{status.textContent='Modification impossible. Réessaie.';button.disabled=false;}
      return;
    }
    if(op==='submit'){
      const cancel=inbox.some(item=>item.sourceId===r.id&&item.status==='pending');
      const message=cancel?'Retirer la proposition ? Ta recette restera dans ton carnet.':
        'Envoyer une copie de « '+r.name+' » à l’admin ? Après validation, elle pourra être publiée sur le site avec ton prénom, la photo et le nom du chef. Tes notes personnelles restent privées. Les modifications ultérieures ne changent pas la copie envoyée.';
      if(!await ask(message,button.textContent)||signal.aborted)return;
      button.disabled=true;
      try{
        await propose(r,cancel);
        inbox=await proposals();
        if(signal.aborted)return;
        draw();
        feedback.textContent=cancel?'Proposition retirée.':'Proposition envoyée.';
      }catch{feedback.textContent='Action impossible. Recharge le carnet et réessaie.';button.disabled=false;}
      return;
    }
    if(op==='edit')return edit(r);
    if(op==='variant')return createVariant(r);
    const remove=op==='delete';
    if(remove&&inbox.some(item=>item.sourceId===r.id&&item.status==='pending')){
      feedback.textContent='Retire la proposition avant de supprimer la recette.';
      return;
    }
    const next=r.status==='published'?'incomplete':'published';
    if(!remove&&next==='published'&&!complete(r)){
      status.textContent='Ingrédients et préparation requis avant publication.';
      return;
    }
    const prompt=button.textContent+' « '+r.name+' » ?';
    if(!await ask(prompt,button.textContent))return;
    button.disabled=true;
    try{await save({...r,status:next,privateInBook:next!=='published',review:false,incomplete:false},remove);}
    catch{status.textContent='Action impossible. Recharge la fiche et réessaie.';button.disabled=false;}
  };
  filter.onchange=draw;
  let options;
  function setupFilters(){
    const source=get('view-home').content.querySelector('.filters-row');
    const bar=source.cloneNode(true);
    bar.querySelector('#sort').value='recent';
    bar.querySelector('#result-count').replaceWith(status);
    const field=document.createElement('label');
    filter.classList.add('filter');
    field.append('Statut',filter);
    const selection=document.createElement('label');
    selection.append('Recettes du carnet',scope);
    bar.querySelector('.filter-fields').prepend(selection,field);
    const tools=search.closest('.record-tools');
    tools.parentNode.querySelector('.filters-row')?.remove();
    tools.after(bar);
    options=recipeFilters(rows,search,draw,{notebook:true});
  }

  if(signal.aborted)return;
  setupFilters();
  draw();
  let updateSequence=0;
  window.addEventListener('member-update',async event=>{
    const kind=event.detail;
    if(kind==='theme')return;
    if(kind==='options'){setView(account.view||'grid');options.refresh();draw();return;}
    if(kind==='book'){
      if(active)active=book?.groups.find(group=>group.id===active.id)||null;
      draw();return;
    }
    const sequence=++updateSequence;
    try{
      const latest=await catalog(true);
      if(signal.aborted||sequence!==updateSequence)return;
      rows.splice(0,rows.length,...latest);
      options.refresh();draw();
    }catch(error){console.warn('Notebook refresh unavailable',error.code||error.message);}
  },{signal});
  function choose(){
    const items=[];
    if(book)items.push(['Une collection',()=>editAlbum()]);
    items.push(['Une recette',()=>edit()]);
    actions(get('create'),'Ajouter',items,'create-sheet');
  }
  get('create').disabled=false;
  get('create').onclick=choose;
  if(params.has('edit')&&!readOnly()){
    const target=rows.find(row=>row.id===params.get('edit')&&mine(row));
    if(target)edit(target);
    else feedback.textContent='Cette recette ne peut pas être modifiée avec ce compte.';
  }
  if(params.has('variant')&&!readOnly()){
    const target=variantRows().find(row=>row.id===params.get('variant'));
    if(target)createVariant(target);
  }
  if(params.has('new')&&!readOnly())edit(null,{name:params.get('title')||'',ingredients:params.get('ingredient')||''});
  return item=>edit(null,item);
}


import { account,ready,cloud,connect } from './account.js';
import { studio } from './studio.js?v=month2';
import { ask } from './dialogs.js';
import { key, readIdeas } from './local-recipes.js?v=chef1';
import { setupDemo } from './import-demo.js?v=account1';
import { openEditor } from './editor.js?v=account1';
const get = id => document.getElementById(id);
let targetId;
const active = () => items.find(i=>i.id===targetId);
let items = [];

let request;
let available = true;
try {
  items = readIdeas();
} catch {
  available = false;
  items = [];
  get('feedback').textContent = 'Stockage local indisponible.';
}

function element(tag, label) {
  const node = document.createElement(tag);
  node.textContent = label;
  return node;
}
function link(label, url) {
  const a = element('a', label+' ↗');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
function action(label, run) {
  const button = element('button', label);
  button.onclick = run;
  return button;
}
function save(next) {
  try {
    if (!available) return false;
    const dates=new Map(items.map(item=>[item.id,item.addedAt]));
    next=next.map(item=>({...item,addedAt:dates.get(item.id)||item.addedAt||
      (item.stage==='done'?new Date().toISOString():undefined)}));
    localStorage.setItem(key,JSON.stringify(next));
    items = next;
    render();
    return true;
  } catch { return false; }
}
await ready;
let manage;
const owner=!!account.user&&!account.error;
const reader=cloud&&!owner;
document.querySelector('[data-panel="studio"]').hidden=!owner&&!cloud;
get('studio-login').hidden=get('import-login').hidden=!reader;
get('studio-content').hidden=reader;
for(const id of ['login-import','login-studio'])get(id).onclick=async()=>{
  try{await connect();}
  catch{get(id).textContent='Réessayer la connexion';}
};
document.querySelector('[data-panel="wishes"]').hidden=cloud;

get('create').hidden=reader;

const tabs=[...document.querySelectorAll('[data-panel]')].filter(tab=>!tab.hidden);
const initial=owner?'studio':'import';
const stop=setupDemo((item,id,stats)=>edit(item,items.find(i=>i.url===item.url) || item,{demo:true,id,stats}));
function show(panel,remember=true) {
  if(panel==='explore')panel='import';
  if(!tabs.some(t=>t.dataset.panel===panel))panel=initial;
  if(panel!=='import')stop();
  tabs.forEach(tab=>{
    const selected=tab.dataset.panel===panel;
    tab.setAttribute('aria-pressed',String(selected));
    get(tab.dataset.panel).hidden=!selected;
  });
  if(remember)history.replaceState(null,'','#'+panel);
}
tabs.forEach(t=>t.onclick=()=>show(t.dataset.panel));
window.addEventListener('hashchange',()=>show(location.hash.slice(1),false));
show(location.hash.slice(1),false);
async function edit(item={}, original=item, options={}) {
  if(reader){
    get('import-login').scrollIntoView({block:'center'});
    get('login-import').focus();
    return;
  }
  if(owner && (options.demo||cloud||!item.id))return manage?.({...item,photo:options.id?'assets/images/'+options.id+'.webp':item.photo});
  get('stage').innerHTML=localStages;
  const editing=items.indexOf(original);
  if(options.demo && editing>=0) {
    if(!await ask('Une fiche existe déjà pour ce lien. Préparer une nouvelle copie ?', 'Créer une copie')) return;
  }
  const replace=editing>=0 && !options.demo;
  openEditor(item,{...options,editing:replace},draft=>{
    draft.id=replace?items[editing].id:crypto.randomUUID();
    const next=[...items];
    if(replace)next[editing]=draft;
    else next.unshift(draft);
    if(!save(next)) return false;
    if(options.demo && draft.stage==='done') {
      get('start-import').hidden=true;
      get('success').hidden=false;
      get('success').querySelector('h2').textContent=draft.name;
      get('success').querySelector('a').href='index.html#recette/local-'+draft.id;
    } else {
      show('wishes');
      if(draft.stage==='done')get('finished').open=true;
    }
    window.scrollTo(0,0);
    return true;
  });
}
const localStages=get('stage').innerHTML;
if(!owner&&!reader)get('create').onclick=()=>edit({stage:'done'});
if(owner){
  get('create').disabled=true;
  try{
    manage=await studio(show);
    get('create').disabled=!manage;
  }catch{get('studio-status').textContent='Catalogue indisponible.';}
}
function download(item) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(item,null,2)],{type:'application/json'}));
  a.download = item.name.replace(/[^\p{L}\d]+/gu,'-')+'.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
// LIST
let results = [];
function update(item, stage) {
  if (stage==='done' && !item.url && !item.ingredients && !item.notes) {
    render();
    edit({...item,stage},item);
    return;
  }
  if (!save(items.map(i => i===item ? {...i,stage} : i))) {
    render();
    get('feedback').textContent='Enregistrement impossible.';
    return;
  }
  get('feedback').textContent = stage==='done' ? 'Fiche ajoutée au carnet de ce navigateur.' : '';
  if (stage==='done') get('finished').open=true;
}
function task(item) {
  const div = element('div','');
  div.className = 'task';
  const done = item.stage==='done';
  const check = document.createElement('input');
  check.type='checkbox';
  check.checked=done;
  check.setAttribute('aria-label',(done?'Remettre dans mes envies · ':'Ajouter à mon carnet · ')+item.name);
  check.title=done?'Remettre dans mes envies':'Ajouter à mon carnet local';
  check.onchange=()=>update(item,done?'refine':'done');
  const label = element('strong',item.name);
  if (done) {
    const a=element('a',item.name+' →');
    a.href='index.html#recette/local-'+item.id;
    label.replaceChildren(a);
  }
  div.append(check,label);
  if (!done) {
    const select=get('stage').cloneNode(true);
    select.innerHTML=localStages;
    select.removeAttribute('id');
    select.setAttribute('aria-label','Étape · '+item.name);
    select.value=item.stage;
    select.onchange=()=>update(item,select.value);
    div.append(select);
  }
  const commands=element('div','');
  commands.className='commands';
  if (!done) commands.append(action('Rechercher ↗',()=>{
    show('import');
    targetId=item.id;
    get('mode').value='title';
    get('term').value=item.name.slice(0,100);
    search();
    get('explore').scrollIntoView({block:'start'});
  }));
  if (/^https?:\/\//i.test(item.url)) commands.append(link('Source',item.url));
  commands.append(action('Modifier',()=>edit(item)),action('Exporter',()=>download(item)), action('Supprimer',async()=>{
    if (await ask('Supprimer « '+item.name+' » de ta liste et du carnet local ?', 'Supprimer') && !save(items.filter(x=>x!==item))) {
      const error=element('p','Suppression impossible.');
      error.setAttribute('role','alert');
      div.append(error);
    }
  }));
  div.append(commands);
  return div;
}
function result(item) {
  const div=element('div','');
  div.className='idea';
  const existing=items.find(i=>i.url===item.url);
  const target=active();
  div.append(link(item.name,item.url));
  if (target) div.append(action('Associer à mon idée',()=>edit({...target,url:item.url,stage:target.stage==='find'?'try':target.stage},target)));
  if(!reader)div.append(action(existing?'Voir ma fiche':'+ Nouvelle fiche',()=>edit(existing || item)));
  return div;
}
function render() {
  const pending=items.filter(i=>i.stage!=='done');
  const done=items.filter(i=>i.stage==='done');
  get('count').textContent = pending.length ? pending.length+' en cours' : '';
  get('saved').replaceChildren(...pending.map(task));
  get('finished').hidden=!done.length;
  get('done-count').textContent='Au carnet local · '+done.length;
  get('done').replaceChildren(...done.map(task));
  if (active()?.stage==='done' || !active()) targetId=null;
  get('target').hidden=!targetId;
  get('target-name').textContent=targetId?'Pour « '+active().name+' »':'';
  get('results').replaceChildren(...results.map(result));
}
get('quick').onsubmit = event => {
  event.preventDefault();
  const name=get('wish').value.trim();
  if (!name) return get('wish').focus();
  if (items.some(i=>i.name.localeCompare(name,'fr',{sensitivity:'base'})===0)) {
    get('feedback').textContent='Cette idée est déjà dans ta liste.';
    return;
  }
  const item={id:crypto.randomUUID(),name,stage:'find',url:'',ingredients:'',notes:''};
  if (!save([item,...items])) {
    get('feedback').textContent='Enregistrement impossible. Vérifie le stockage du navigateur.';
    return;
  }
  get('feedback').textContent='';
  get('wish').value='';
  get('wish').focus();
};
get('attach').onclick=()=>{
  const item=active();
  if (!item) return;
  edit({...item,stage:item.stage==='find'?'try':item.stage},item);
  get('url').focus();
};
get('detach').onclick=()=>{targetId=null;render();};
async function search() {
  const term = get('term').value.trim();
  if (!term) return;
  request?.abort();
  const controller = request = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),9000);
  const title = get('mode').value === 'title';
  const query = 'recette '+(title?'"'+term+'"':term);
  const web = get('web');
  web.replaceChildren();
  for (const [label,domain] of Object.entries({'Tout le Web':'','Marmiton':'marmiton.org','750g':'750g.com','Cuisine d’Aubéry':'cuisinedaubery.com'})){
    web.append(link(label,'https://www.google.com/search?q='+encodeURIComponent(query+(domain?' site:'+domain:''))));
  }
  results = [];
  render();
  get('status').textContent = 'Recherche sur Wikilivres…';
  const words = term.replace(/[^\p{L}\d ]/gu,' ').trim().split(/\s+/).filter(Boolean);
  const params = new URLSearchParams({action:'query',list:'search',format:'json',origin:'*',
    srsearch:words.map(w=>(title?'intitle:':'')+w).join(' ')+' prefix:Livre de cuisine/',srlimit:12,srprop:''});
  try {
    const response = await fetch('https://fr.wikibooks.org/w/api.php?'+params,{signal:controller.signal});
    if (!response.ok) throw Error();
    const data = await response.json();
    if (request!==controller) return;
    results = data.query.search.filter(x=>x.title.startsWith('Livre de cuisine/')).map(x=>({
      name:x.title.slice('Livre de cuisine/'.length),url:'https://fr.wikibooks.org/wiki/'+encodeURIComponent(x.title.replaceAll(' ','_')).replaceAll('%2F','/')
    }));
    render();
    get('status').textContent = results.length ? 'Wikilivres · '+results.length+' résultat'+(results.length>1?'s':'') : 'Aucune fiche trouvée. Essaie les liens ci-dessus ou un autre terme.';
  } catch {
    if (request===controller) get('status').textContent='Wikilivres indisponible. Les liens ci-dessus restent accessibles.';
  } finally { clearTimeout(timeout); }
}
get('searchIdeas').onsubmit = event => {event.preventDefault();search();};
render();
const ingredient = new URLSearchParams(location.search).get('ingredient');
if (ingredient && (!location.hash||location.hash==='#import')) {
  show('import',false);
  get('term').value=ingredient.slice(0,100);
  get('mode').value='ingredient';
  get('term').focus({preventScroll:true});
  if(!location.hash)search();
}
const editId=new URLSearchParams(location.search).get('edit');
const requested=items.find(i=>i.id===editId);
if (!cloud && requested) {history.replaceState(null,'',location.pathname);show('wishes');edit(requested);}

if(cloud && account.owner){
  get('rules-panel').hidden=false;
  const rules=fetch('firestore.rules?v=members1').then(async response=>{
    if(!response.ok)return '';
    const source=await response.text();
    return source.includes('REMPLACER_PAR_MON_UID')?source.replace('REMPLACER_PAR_MON_UID',account.user.uid):'';
  }).catch(()=>'');
  get('copy-rules').onclick=async()=>{
    try{
      const text=await rules;
      if(!text)throw Error('Missing rules');
      await navigator.clipboard.writeText(text);
      get('rules-message').textContent='Règles copiées avec ton identifiant. Colle-les dans Firestore puis clique sur Publier.';
    }catch{get('rules-message').textContent='Copie impossible. Utilise le fichier firestore.rules du dépôt avec ton UID.';}
  };
}

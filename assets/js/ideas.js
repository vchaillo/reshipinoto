import {account,ready,cloud} from './account.js?v=flow1';
import {studio} from './studio.js?v=book1';
import {setupDemo} from './import-demo.js?v=flow1';

export async function mount(signal,navigate) {
const get=id=>document.getElementById(id);
let results=[],request;
await ready;
if(signal.aborted)return;
const token=new URLSearchParams(location.search).get('book');
if(token && get('studio')){
  const {visitBook}=await import('./notebook.js?v=book1');
  if(!signal.aborted)await visitBook(token,signal);
  return;
}
if(!account.user||account.error){
  return navigate('profil/',true);
}else if(location.hash==='#studio'){
  return navigate('carnet/',true);
}else{
  get('main').hidden=false;
  await start().catch(()=>{
    if(signal.aborted)return;
    (get('studio-status')||get('import-error')).textContent='Carnet indisponible. Recharge la page.';
  });
}
async function start(){
  const notebook=!!get('studio');
  const edit=await studio(notebook,signal,navigate);
  if(signal.aborted)return;
  if(notebook){if(account.owner)configureRules();return;}
  if(!edit)throw Error('Missing editor');
  const stop=setupDemo((item,id)=>edit({...item,photo:id?'assets/images/'+id+'.webp':item.photo}));
  signal.addEventListener('abort',()=>{stop();request?.abort();request=null;},{once:true});
  const params=new URLSearchParams(location.search);
  get('term').value=(params.get('ingredient')||params.get('title')||'').slice(0,100);
  if(params.has('ingredient'))get('mode').value='ingredient';
  get('searchIdeas').onsubmit=event=>{event.preventDefault();search();};
}
function link(label, url) {
  const a=document.createElement('a');
  a.textContent=label+' ↗';
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

function render(){
  const output=get('results');
  output.replaceChildren();
  for(const item of results){
    const row=document.createElement('div');
    row.className='idea';
    const button=document.createElement('button');
    button.textContent='Importer';
    button.onclick=()=>{
      get('recipe-url').value=item.url;
      get('url-form').requestSubmit();
      get('start-import').scrollIntoView({block:'center'});
    };
    row.append(link(item.name,item.url),button);
    output.append(row);
  }
}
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

function configureRules(){
  if(!cloud)return;
  get('rules-panel').hidden=false;
  if(get('book-settings').disabled)get('book-state').after(get('rules-panel'));
  const rules=fetch('firestore.rules?v=book1').then(async response=>{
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
}

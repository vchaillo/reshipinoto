const get = id => document.getElementById(id);
const key = 'reshipinoto.ideas.v1';
const fields = ['name','url','ingredients','notes'];
let items = [];
let editing;
let request;
let available = true;
try {
  items = JSON.parse(localStorage.getItem(key) || '[]');
  if (!Array.isArray(items) || items.some(item => !item || fields.some(f => typeof item[f] !== 'string'))) throw Error();
} catch {
  available = false;
  items = [];
  get('status').textContent = 'Stockage local indisponible.';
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
    localStorage.setItem(key,JSON.stringify(next));
    items = next;
    render();
    return true;
  } catch { return false; }
}
function edit(item = {}) {
  editing = items.indexOf(item);
  for (const field of fields) get(field).value = item[field] || '';
  get('error').textContent = '';
  get('editor').showModal();
}
get('draft').onsubmit = event => {
  event.preventDefault();
  const item = Object.fromEntries(fields.map(f => [f,get(f).value.trim()]));
  if (!item.name) return get('name').focus();
  const next = [...items];
  if (editing < 0) next.unshift(item);
  else next[editing] = item;
  if (!save(next)) {
    get('error').textContent = 'Enregistrement impossible. Vérifie le stockage de ce navigateur.';
    return;
  }
  get('editor').close();
  get('saved').scrollIntoView({block:'center'});
};
get('create').onclick = () => edit();
get('cancel').onclick = () => get('editor').close();

function download(item) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(item,null,2)],{type:'application/json'}));
  a.download = item.name.replace(/[^\p{L}\d]+/gu,'-')+'.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function row(item, saved) {
  const div = element('div','');
  div.className = 'idea';
  div.append(/^https?:\/\//.test(item.url) ? link(item.name,item.url) : element('strong',item.name));
  if (saved) {
    div.append(action('Modifier',()=>edit(item)),action('Exporter',()=>download(item)), action('Supprimer',()=>{
      if (confirm('Supprimer « '+item.name+' » ?') && !save(items.filter(x=>x!==item))) alert('Suppression impossible.');
    }));
  } else {
    const existing = items.find(x=>x.url===item.url);
    div.append(action(existing?'Voir ma fiche':'+ À tester',()=>edit(existing || item)));
  }
  return div;
}
let results = [];
function render() {
  get('count').textContent = items.length;
  get('saved').replaceChildren(...items.map(item=>row(item,true)));
  get('results').replaceChildren(...results.map(item=>row(item,false)));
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
get('searchIdeas').onsubmit = event => {event.preventDefault();search();};
render();
const ingredient = new URLSearchParams(location.search).get('ingredient');
if (ingredient) {
  get('term').value=ingredient.slice(0,100);
  get('mode').value='ingredient';
  search();
}

import { dictionary, normalize } from './glossary.js?v=compat1';

export async function mount(signal,navigate) {
const get = id => document.getElementById(id);
const sorted = [...dictionary].sort((a,b)=>a[1].name.localeCompare(b[1].name,'fr'));
const letters = [...new Set(sorted.map(([id])=>id[0]))];
let category = 'Tout';
let initial = '';
const compact=matchMedia('(max-width:1024px)');
compact.addEventListener('change',()=>{
  if(compact.matches&&initial){initial='';update();}
},{signal});
const button = (label,selected) => `<button aria-pressed="${selected}">${label}</button>`;

function render() {
  const query = normalize(get('lookup').value.trim());
  const matches = sorted.filter(([id,item]) =>
    (category==='Tout' || item.category===category) && id.startsWith(initial) &&
    normalize([item.name,...(item.aliases || []),item.definition].join(' ')).includes(query));
  get('types').innerHTML = ['Tout','Gestes','Ustensiles','Termes'].map(n=>button(n,n===category)).join('');
  get('alphabet').innerHTML = ['A–Z',...letters.map(x=>x.toUpperCase())].map(n=>button(n,n===(initial.toUpperCase()||'A–Z'))).join('');
  get('number').textContent = matches.length ? matches.length+' définition'+(matches.length>1?'s':'') : 'Aucun résultat. Essaie un autre mot ou réinitialise les filtres.';
  get('definitions').innerHTML = matches.map(([id,item])=>`
    <section id="${id}" tabindex="-1">
      <small>${item.category}</small>
      <h2><a href="dictionnaire/#${id}">${item.name}</a></h2>
      <p>${item.definition}</p>
    </section>`).join('');
}
function update() {
  if (location.hash) history.replaceState(null,'',location.pathname);
  render();
}
for (const group of ['types','alphabet']) {
  get(group).onclick = event => {
    const target = event.target.closest('button');
    if (!target) return;
    const value = target.textContent;
    if (group==='types') category=value;
    else initial=value==='A–Z'?'':value.toLowerCase();
    update();
    [...get(group).children].find(b=>b.textContent===value)?.focus({preventScroll:true});
  };
}
get('lookup').oninput = () => { initial=''; update(); };
function reset() {
  initial='';
  category='Tout';
  get('lookup').value='';
}
get('reset').onclick = () => {reset();update();get('lookup').focus();};
function route() {
  const id=location.hash.slice(1);
  if (!id || !dictionary.has(id)) return;
  if (!get(id)) { reset(); render(); }
  get(id).focus({preventScroll:true});
  get(id).scrollIntoView({block:'center'});
}
window.addEventListener('hashchange',route,{signal});
render();
route();
}



import { catalog as published } from './account.js?v=admin1';
import { chefFor } from './chefs.js';
import { budget, euros } from './budget.js';
import { meal } from './balance.js';
const get = id=>document.getElementById(id);
const examples=['quiche-lorraine','houmous','carrot-cake'];
const normalize=url=>new URL(url).pathname.replace(/\/$/,'');
function titleFrom(url) {
  let slug = normalize(url).split('/').pop();
  try { slug = decodeURIComponent(slug); } catch { return ''; }
  slug = slug.replace(/\.[a-z]+$/i,'').replace(/^(recette|recipe)[-_]/i,'').replace(/[-_]?\d+$/,'').replace(/[-_]+/g,' ').trim();
  return (slug.charAt(0).toUpperCase()+slug.slice(1)).slice(0,160);
}
export function setupDemo(review) {
  let recipes = [], timer;
  const form=get('url-form');
  const input=get('recipe-url');
  const busy=get('processing');
  const catalog=published().then(data=>{
    recipes=data.filter(r=>r.source?.startsWith('http') && !r.incomplete);
    for(const id of examples) {
      const recipe=recipes.find(r=>r.id===id);
      if(!recipe)continue;
      const button=document.createElement('button');
      const img=document.createElement('img');
      img.alt='';
      img.src='assets/images/'+id+'.webp';
      const label=document.createElement('span');
      label.textContent=recipe.name+' ↗';
      button.append(img,label);
      button.onclick=()=>{input.value=recipe.source;form.requestSubmit();};
      get('examples').append(button);
    }
  }).catch(()=>{get('import-error').textContent='Exemples indisponibles. Tu peux toujours préparer une fiche manuellement.';});
  function stop(){
    clearTimeout(timer);
    busy.hidden=true;
    input.disabled=false;
    form.querySelector('button').disabled=false;
    get('examples').inert=false;
  }
  get('stop').onclick=stop;
  get('again').onclick=()=>{
    get('success').hidden=true;
    get('start-import').hidden=false;
    input.value='';
    input.focus();
  };
  form.onsubmit=async event=>{
    event.preventDefault();
    let url;
    try {
      url=new URL(input.value);
      if(!['http:','https:'].includes(url.protocol)||url.username||url.password) throw Error();
    } catch {
      get('import-error').textContent='Utilise un lien de recette en http ou https.';
      return;
    }
    get('import-error').textContent='';
    get('success').hidden=true;
    await catalog;
    const r=recipes.find(x=>new URL(x.source).hostname===url.hostname && normalize(x.source)===normalize(url));
    const steps=['Lecture du lien', 'Association des ingrédients', 'Préparation de la fiche'];
    if(!r) steps[1]='Préparation des champs à compléter';
    let index=0;
    busy.hidden=false;
    input.disabled=true;
    form.querySelector('button').disabled=true;
    get('examples').inert=true;
    function advance() {
      if(index<steps.length) {
        busy.querySelector('p').textContent='Démo · '+steps[index];
        busy.querySelector('progress').value=++index;
        timer=setTimeout(advance,420);
        return;
      }
      stop();
      const text=section=>r.sections[section]?.map(line=>line.text).join('\n')||'';
      const item={chef:r?chefFor(r.id):"",url:url.href,name:r?.name||titleFrom(url),category:r?.category,stage:'done',
        servings:r?.yield?.unit==='personne'?r.yield.base:null,
        ingredients:r?text('Ingrédients'):'',notes:r?text('Préparation'):'',cooking:r?text('Cuisson'):'',tips:r?text('Notes'):'',summary:r?.summary};
      const price=r && budget(r);
      const stats=price ? '≈ '+euros(price.amount)+' / '+price.unit+' · '+meal([r.id]).score+'/3 familles alimentaires' : '';
      review(item,r?.id,stats);
    }
    advance();
  };
  return stop;
}

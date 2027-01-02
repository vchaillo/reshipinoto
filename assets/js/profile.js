import {award,badges} from './awards.js?v=variants55';
import {icon} from './ink.js?v=compat1';
const symbols={
  leaf:'M4 20C2 4 14 8 21 3c0 11-2 17-13 16M3 22l12-12M10 15l4 .5',
  sprout:'M12 21v-7C6 14 3 11 3 6c6 0 9 2 9 8Zm0-3c0-6 4-8 9-8 0 6-4 8-9 8ZM6 21h12',
  plate:'M4 3v6q0 3 3 3t3-3V3M7 3v18M19 21V3c-3 2-4 6-4 10h4'
};
import { account,cloud,ready,connect,disconnect,profile,saveProfile,catalog,mine,isDraft } from './account.js?v=variants55';

export async function mount(signal,navigate) {
const get=id=>document.getElementById(id);
function action(id,run){
  const button=get(id);
  button.onclick=async()=>{
    button.disabled=true;
    const login=id==='login';
    if(login){
      get('guest').hidden=true;
      get('login-heading').hidden=true;
      get('account-status').hidden=true;
      get('auth-progress').hidden=false;
    }
    try{await run();}
    catch(error){
      if(login){
        get('guest').hidden=false;
        get('login-heading').hidden=false;
        get('account-status').hidden=false;
        get('auth-progress').hidden=true;
      }
      get('account-status').textContent=({
        'auth/unauthorized-domain':'Ajoute vchaillo.github.io dans les domaines autorisés de Firebase.',
        'auth/operation-not-allowed':'Ce mode de connexion doit être activé dans Firebase Authentication.',
        'auth/popup-blocked':'Autorise les fenêtres de connexion pour ce site.',
        'auth/popup-closed-by-user':'Connexion annulée.'
      })[error.code]||'Action impossible. Vérifie ta connexion et réessaie. '+(error.code||'');
    }
    finally{button.disabled=false;}
  };
}
await ready;
if(signal.aborted)return;
const user=account.user;
get('account-status').textContent=account.denied?'Accès refusé pour ce compte.':account.error?'Connexion indisponible. Réessaie dans un instant.':cloud&&user&&!account.seeded?'Catalogue en cours de configuration.':'';
if(!user){
  if(!cloud){
    get('demo-note').hidden=false;
    get('login').textContent='Continuer sur cet appareil';
  }
  action('login',connect);
  return;
}
get('member').hidden=false;
get('admin-link').hidden=!account.owner||!cloud;
badges(get('profile-badges'));
if(!cloud)get('demo-active').hidden=false;
action('logout',disconnect);
if(user){
  get('profile-heading').textContent='Mon profil';
  get('display-name').textContent=user.displayName||'Mon compte';
  get('email').textContent=user.email||'';
  const names=(user.displayName||'').trim().split(/\s+/);
  get('profile-avatar').textContent=[names[0],names.length>1?names.at(-1):''].map(s=>Array.from(s)[0]||'').join('').toUpperCase()||'R';
  for(const node of document.querySelectorAll('[data-symbol]')){
    const name=node.dataset.symbol;
    node.innerHTML=symbols[name]?`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[name]}"/></svg>`:icon(name);
  }
  const fields=['allergies','intolerances','dislikes'];
  let base=profile.diet==='fish'?'vegetarian':profile.diet;
  const allow={fish:profile.diet==='fish',dairy:!account.food?.noDairy,eggs:!account.food?.noEggs};
  const diet=()=>base==='vegetarian'&&allow.fish?'fish':base;
  const descriptions={
    all:'Toutes les recettes sont proposées.',
    noFish:'Sans poisson ni fruits de mer.',
    fish:'Pescétarien · sans viande. Choisis les aliments autorisés.',
    vegetarian:'Sans viande. Choisis les aliments autorisés.',
    vegan:'Sans produits animaux, y compris les œufs, les produits laitiers et le miel.'
  };
  function drawDiet(){
    for(const button of document.querySelectorAll('[data-base]')){
      button.setAttribute('aria-pressed',String(base===button.dataset.base));
      button.onclick=()=>{base=button.dataset.base;drawDiet();};
    }
    for(const button of document.querySelectorAll('[data-extra]')){
      const key=button.dataset.extra;
      button.disabled=base!=='vegetarian';
      const enabled=base==='vegetarian'?allow[key]:base==='all'||(base==='noFish'&&key!=='fish');
      button.setAttribute('aria-pressed',String(enabled));
      button.onclick=()=>{allow[key]=!allow[key];drawDiet();};
    }
    get('food-options').hidden=base!=='vegetarian';
    get('diet-info').textContent=descriptions[diet()];
    // Preserve legacy no-fish preferences until the user chooses another diet.
  }
  drawDiet();
  const controls=fields.map(key=>preferenceField(key));
  const form=get('preferences');
  const save=form.querySelector('button[type="submit"]');
  let changed=false;
  const dirty=()=>{changed=true;get('saved-message').textContent='Modifications non enregistrées';};
  form.oninput=dirty;
  form.addEventListener('click',e=>{if(e.target.closest('[data-base],[data-extra]'))dirty();});
  form.onsubmit=async e=>{
    e.preventDefault();
    const out=get('saved-message');
    save.disabled=true;
    out.textContent='Enregistrement…';
    try{
      await saveProfile({diet:diet(),vegetarian:['vegetarian','vegan'].includes(diet()),...Object.fromEntries(controls.map(read=>read()))},
        {noDairy:!allow.dairy,noEggs:!allow.eggs});
      if(out.textContent==='Enregistrement…'){changed=false;out.textContent='Préférences enregistrées.';}
    }catch(error){out.textContent=error.code==='permission-denied'?'Tu ne peux pas modifier ce profil avec ce compte.' :'Enregistrement impossible.';}
    finally{save.disabled=false;}
  };
  async function refreshCounts(){
  try{
    const rows=await catalog(true);
    const publicRows=account.owner?rows:await catalog();
    if(signal.aborted)return;
    if(rows.some(r=>mine(r)&&!isDraft(r)&&r.id.startsWith('recipe-')))award('author');
    badges(get('profile-badges'));
    const saved=publicRows.filter(r=>profile.saved.includes(r.id));
    get('saved-count').textContent=saved.length;
    get('created-count').textContent=rows.filter(r=>mine(r)&&!isDraft(r)).length;
    if(account.user){
      get('created-link').href='carnet/?scope=created';
      get('waiting-link').hidden=false;
      get('waiting-count').textContent=rows.filter(r=>mine(r)&&isDraft(r)).length;
    }
  }catch{if(!signal.aborted)get('account-status').textContent='Catalogue indisponible.';}
  }
  await refreshCounts();
  window.addEventListener('member-update',event=>{
    if(event.detail==='profile'||event.detail==='options'){
      if(!changed&&!save.disabled){
        base=profile.diet==='fish'?'vegetarian':profile.diet;
        Object.assign(allow,{fish:profile.diet==='fish',dairy:!account.food?.noDairy,eggs:!account.food?.noEggs});
        drawDiet();controls.forEach(read=>read.refresh?.());
      }
    }
    if(['profile','recipes','catalog'].includes(event.detail))refreshCounts();
  },{signal});
}

// Keep the existing string format for Firestore and ingredient matching.
function preferenceField(key){
  const input=get(key);
  const container=input.parentElement;
  const tags=new Map();
  function add(raw){
    const value=raw.trim().replace(/\s+/g,' ');
    const id=value.normalize().toLocaleLowerCase('fr');
    if(!value||tags.has(id))return;
    const chip=document.createElement('button');
    chip.type='button';
    chip.textContent=value+' ×';
    chip.setAttribute('aria-label','Retirer '+value);
    chip.onclick=()=>{
      tags.delete(id);
      chip.remove();
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.focus();
    };
    tags.set(id,value);
    container.insertBefore(chip,input);
  }
  function commit(){
    input.value.split(/[,;\n]/).forEach(add);
    input.value='';
  }
  function refresh(){
    for(const chip of container.querySelectorAll('button'))chip.remove();
    tags.clear();input.value='';
    (profile[key]||'').split(/[,;\n]/).forEach(add);
  }
  refresh();
  input.onkeydown=event=>{
    if(event.isComposing)return;
    if(['Enter',',',';'].includes(event.key)){
      event.preventDefault();
      commit();
    }else if(event.key==='Backspace'&&!input.value&&!event.repeat){
      input.previousElementSibling?.click();
    }
  };
  input.onblur=commit;
  input.onpaste=event=>{
    const text=event.clipboardData.getData('text');
    if(!/[,;\n]/.test(text))return;
    event.preventDefault();
    input.setRangeText(text,input.selectionStart,input.selectionEnd,'end');
    commit();
    input.dispatchEvent(new Event('input',{bubbles:true}));
  };
  container.onclick=event=>{if(event.target===container)input.focus();};
  const read=()=>{
    commit();
    return [key,[...tags.values()].join(', ')];
  };
  read.refresh=refresh;return read;
}
}


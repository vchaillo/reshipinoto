import { account,cloud,ready,connect,disconnect,profile,saveProfile,catalog,mine } from './account.js?v=gate1';

export async function mount(signal,navigate) {
const get=id=>document.getElementById(id);
function action(id,run){
  const button=get(id);
  button.onclick=async()=>{
    button.disabled=true;
    try{await run();}
    catch(error){
      get('account-status').textContent=({
        'auth/unauthorized-domain':'Ajoute vchaillo.github.io dans les domaines autorisés de Firebase.',
        'auth/operation-not-allowed':'Active Google dans Firebase Authentication.',
        'auth/popup-blocked':'Autorise les fenêtres de connexion pour ce site.',
        'auth/popup-closed-by-user':'Connexion annulée.'
      })[error.code]||'Action impossible. Vérifie ta connexion et les règles Firebase. '+(error.code||'');
    }
    finally{button.disabled=false;}
  };
}
await ready;
if(signal.aborted)return;
const user=account.user;
if(!user){
  document.title='Connexion · Reshipinoto';
  get('main').classList.add('welcome');
}
get('account-status').textContent=account.denied?'Accès réservé à l’administrateur. Ce compte a été déconnecté.':account.error?'Firestore indisponible. Vérifie la création de la base et ses règles.':cloud&&user&&!account.seeded?'Catalogue en cours de configuration.':'';
get('guest').hidden=!!user;
get('member').hidden=!user;
if(!cloud){
  get('demo-note').hidden=get('demo-active').hidden=false;
  get('login').textContent='Essayer le profil de démonstration';
}
action('login',connect);
action('logout',disconnect);
if(user){
  get('profile-heading').textContent='Mon profil';
  get('display-name').textContent=user.displayName||'Mon compte';
  get('email').textContent=user.email;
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
    get('diet-info').textContent=descriptions[diet()];
  }
  drawDiet();
  const controls=fields.map(key=>preferenceField(key));
  get('preferences').onsubmit=async e=>{
    e.preventDefault();
    const out=get('saved-message');
    try{
      await saveProfile({diet:diet(),vegetarian:['vegetarian','vegan'].includes(diet()),...Object.fromEntries(controls.map(read=>read()))});
      account.food={noDairy:!allow.dairy,noEggs:!allow.eggs};
      try{localStorage.setItem('reshipinoto.food.'+user.uid,JSON.stringify(account.food));}
      catch{out.textContent='Régime enregistré. Options locales indisponibles.';return;}
      out.textContent='Préférences enregistrées.';
    }catch(error){out.textContent=error.code==='permission-denied'?'Mets à jour les règles Firestore depuis Mon carnet.':'Enregistrement impossible.';}
  };
  try{
    const rows=await catalog(true);
    const publicRows=account.owner?rows:await catalog();
    if(signal.aborted)return;
    const saved=publicRows.filter(r=>profile.saved.includes(r.id));
    get('saved-count').textContent=saved.length;
    get('created-count').textContent=rows.filter(mine).length;
    if(account.user){
      get('created-link').href='carnet/?scope=created';
      get('waiting-link').hidden=false;
      get('waiting-count').textContent=rows.filter(r=>r.status!=='published').length;
    }
  }catch{if(!signal.aborted)get('account-status').textContent='Catalogue indisponible.';}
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
      input.focus();
    };
    tags.set(id,value);
    container.insertBefore(chip,input);
  }
  function commit(){
    input.value.split(/[,;\n]/).forEach(add);
    input.value='';
  }
  (profile[key]||'').split(/[,;\n]/).forEach(add);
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
  };
  container.onclick=event=>{if(event.target===container)input.focus();};
  return ()=>{
    commit();
    return [key,[...tags.values()].join(', ')];
  };
}
}

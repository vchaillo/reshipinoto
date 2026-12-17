import { account,cloud,ready,connect,disconnect,profile,saveProfile,catalog,mine } from './account.js?v=admin1';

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
const user=account.user;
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
  get('display-name').textContent=user.displayName||'Mon compte';
  get('email').textContent=user.email;
  const fields=['allergies','intolerances','dislikes'];
  const descriptions={
    all:'Aucune restriction par défaut.',
    noFish:'Sans poisson ni fruits de mer. La viande reste autorisée.',
    fish:'Poisson, œufs et produits laitiers autorisés. Sans viande ni fruits de mer.',
    vegetarian:'Sans viande, poisson ni fruits de mer. Œufs et produits laitiers autorisés.',
    vegan:'Sans ingrédients d’origine animale, y compris les œufs, les produits laitiers et le miel.'
  };
  get('plant').value=profile.diet;
  get('plant').onchange=()=>{get('diet-info').textContent=descriptions[get('plant').value];};
  get('plant').onchange();
  const controls=fields.map(key=>preferenceField(key));
  get('preferences').onsubmit=async e=>{
    e.preventDefault();
    const out=get('saved-message');
    try{
      await saveProfile({diet:get('plant').value,vegetarian:['vegetarian','vegan'].includes(get('plant').value),...Object.fromEntries(controls.map(read=>read()))});
      out.textContent='Préférences enregistrées.';
    }catch(error){out.textContent=error.code==='permission-denied'?'Mets à jour les règles Firestore depuis Mes fiches.':'Enregistrement impossible.';}
  };
  try{
    const rows=await catalog(true);
    const publicRows=account.owner?rows:await catalog();
    const saved=publicRows.filter(r=>profile.saved.includes(r.id));
    get('saved-count').textContent=saved.length;
    get('created-count').textContent=rows.filter(mine).length;
    if(account.user){
      get('created-link').href='idees.html#studio';
      get('waiting-link').hidden=false;
      get('waiting-count').textContent=rows.filter(r=>r.status!=='published').length;
    }
    for(const recipe of saved){
      const a=document.createElement('a');
      a.href=recipe.status==='published'?'index.html#recette/'+recipe.id:'idees.html#studio';
      a.textContent=recipe.name+' ↗';
      get('bookmarks').append(a);
    }
    if(!saved.length)get('bookmarks').textContent='Utilise « Sauvegarder » sur une fiche pour la retrouver ici.';
  }catch{get('account-status').textContent='Catalogue indisponible.';}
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

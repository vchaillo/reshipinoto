import { account,cloud,ready,connect,disconnect,profile,saveProfile,catalog,seed,mine } from './account.js';
import { ask } from './dialogs.js';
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
get('account-status').textContent=account.error?'Firestore indisponible. Vérifie la création de la base et ses règles.':cloud&&user&&!account.seeded?'Catalogue en cours de configuration.':'';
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
  get('seed').hidden=!cloud||!account.owner||account.seeded||account.error;
  action('seed',async()=>{
    if(await ask('Rattacher 86 fiches à ton compte et en publier 66 ? Les 20 autres resteront à vérifier ou à compléter.','Importer'))await seed();
  });
  const fields=['allergies','intolerances','dislikes'];
  get('plant').checked=profile.vegetarian;
  for(const key of fields)get(key).value=profile[key];
  get('preferences').onsubmit=async e=>{
    e.preventDefault();
    const out=get('saved-message');
    try{
      await saveProfile({vegetarian:get('plant').checked,...Object.fromEntries(fields.map(k=>[k,get(k).value.trim()]))});
      out.textContent='Préférences enregistrées.';
    }catch{out.textContent='Enregistrement impossible.';}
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

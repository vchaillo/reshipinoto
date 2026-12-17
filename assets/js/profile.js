import { account,cloud,ready,connect,disconnect,profile,saveProfile,catalog,seed } from './account.js';
import { ask } from './dialogs.js';
const get=id=>document.getElementById(id);
function action(id,run){
  const button=get(id);
  button.onclick=async()=>{
    button.disabled=true;
    try{await run();}
    catch{get('account-status').textContent='Action impossible. Vérifie ta connexion et les autorisations Firebase.';}
    finally{button.disabled=false;}
  };
}
await ready;
const user=account.user;
get('account-status').textContent=account.error?'Compte indisponible. Vérifie la configuration et les règles Firestore.':'';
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
  get('uid').textContent=cloud?'UID · '+user.uid:'';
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
    const rows=await catalog(account.owner);
    const saved=rows.filter(r=>profile.saved.includes(r.id));
    get('saved-count').textContent=saved.length;
    get('created-count').textContent=account.owner?rows.length:0;
    if(account.owner){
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

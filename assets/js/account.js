import { firebaseConfig } from './firebase-config.js';
import { chefFor } from './chefs.js';
import { localRecipes } from './local-recipes.js?v=dates1';

export const cloud=Boolean(firebaseConfig && typeof window!=='undefined' && window.document);
const demoKey='reshipinoto.demo';
const changesKey=demoKey+'.changes';
const profileKey=demoKey+'.profile';
export const account={user:null,owner:false,seeded:false,error:false};
export const profile={vegetarian:false,allergies:'',intolerances:'',dislikes:'',saved:[]};
let db,auth,identity,api,profileRef,marker;
function restore(data){
  if(!data)return;
  for(const field of Object.keys(profile)){
    if(typeof data[field]==='string' && typeof profile[field]==='string')profile[field]=data[field];
  }
  profile.vegetarian=data.vegetarian===true;
  profile.saved=Array.isArray(data.saved)?data.saved.filter(s=>typeof s==='string'):[];
}
async function initialize(){
  if(!cloud){
    if(typeof localStorage==='undefined' || !localStorage.getItem(demoKey))return;
    account.user={displayName:'Valentin',email:'Démonstration locale',uid:'demo'};
    account.owner=true;
    restore(JSON.parse(localStorage.getItem(profileKey)));
    return;
  }
  const base='https://www.gstatic.com/firebasejs/11.10.0/firebase-';
  const [app,authModule,store]=await Promise.all(['app','auth','firestore'].map(name=>import(base+name+'.js')));
  api=store;
  identity=authModule;
  const instance=app.initializeApp(firebaseConfig);
  db=api.getFirestore(instance);
  auth=identity.getAuth(instance);
  await auth.authStateReady();
  account.user=auth.currentUser;
  identity.onAuthStateChanged(auth,user=>{
    if(user?.uid!==account.user?.uid)location.reload();
  });
  marker=api.doc(db,'system/catalog');
  // Stay on the public snapshot until the atomic import has committed.
  const snapshot=await Promise.race([
    api.getDocFromServer(marker),
    new Promise((_,reject)=>setTimeout(()=>reject(Error('Firestore timeout')),5000))
  ]);
  account.seeded=snapshot.exists();
  if(!account.user)return;
  profileRef=api.doc(db,'users',account.user.uid);
  // A deliberately forbidden read must fail, even for the owner. Block test mode.
  try{
    await api.getDocFromServer(api.doc(db,'system/forbidden'));
    throw Error('Open database');
  }catch(error){if(error.code!=='permission-denied')throw error;}
  try{
    await api.getDocFromServer(api.doc(db,'system/owner'));
    account.owner=true;
  }catch(error){if(error.code!=='permission-denied')throw error;}
  restore((await api.getDocFromServer(profileRef)).data());
}
export const ready=initialize().catch(()=>{account.error=true;});
export async function connect(){
  if(cloud && !auth)throw Error("Unavailable");
  if(cloud)await identity.signInWithPopup(auth,new identity.GoogleAuthProvider());
  else localStorage.setItem(demoKey,'1');
  location.reload();
}
export async function disconnect(){
  if(cloud)await identity.signOut(auth);
  else localStorage.removeItem(demoKey);
  location.reload();
}
export async function saveProfile(changes){
  if(!account.user || account.error)throw Error('Profile unavailable');
  const next={...profile,...changes};
  if(cloud)await api.setDoc(profileRef,next);
  else localStorage.setItem(profileKey,JSON.stringify(next));
  Object.assign(profile,next);
}
async function originals(){
  const response=await fetch('data/recipes.json');
  if(!response.ok)throw Error('Catalogue unavailable');
  return (await response.json()).map(r=>({...r,chef:chefFor(r.id),
    status:r.incomplete?'incomplete':r.review?'review':'published'}));
}
export async function seed(){
  if(!cloud || !account.owner || account.seeded || account.error)throw Error('Import disabled');
  const rows=await originals();
  if(rows.length!==86 || new Set(rows.map(r=>r.id)).size!==86)throw Error('Unexpected seed');
  const collection=api.collection(db,'recipes');
  if(!(await api.getDocsFromServer(api.query(collection,api.limit(1)))).empty)throw Error('Non-empty catalogue');
  const batch=api.writeBatch(db);
  for(const r of rows)batch.set(api.doc(collection,r.id),{...r,ownerId:account.user.uid});
  batch.set(marker,{count:rows.length,createdAt:api.serverTimestamp()});
  await batch.commit();
  location.reload();
}
function changes(){return JSON.parse(localStorage.getItem(changesKey)||'{}');}
// Treat member recipes as untrusted input even after editorial review.
function readRecipe(snapshot){
  const r=snapshot.data(),id=snapshot.id;
  if(!/^[a-z0-9-]+$/.test(id))return null;
  if(!id.startsWith('recipe-'))return {...r,id,managed:true};
  const text=v=>typeof v==='string'?v:'';
  const sections={};
  for(const key of ['Ingrédients','Préparation','Cuisson','Notes']){
    const lines=r.sections?.[key];
    sections[key]=(Array.isArray(lines)?lines:[]).filter(l=>text(l?.text)).map(l=>({
      text:l.text,kind:['group','check','text','step'].includes(l.kind)?l.kind:'text'
    }));
  }
  const base=r.yield?.base;
  const amount=Number.isInteger(base)&&base>0&&base<=100?base:0;
  const photo=/^(assets\/images\/[a-z0-9-]+\.webp(?:\?v=\d+)?|data:image\/jpeg;base64,[A-Za-z0-9+/=]+)$/.test(text(r.photo))?r.photo:'';
  return {id,ownerId:text(r.ownerId),managed:true,status:text(r.status),name:text(r.name),chef:text(r.chef),
    category:text(r.category),categories:[text(r.category)],summary:text(r.summary),photo,noPhoto:!photo,
    source:/^https?:\/\//i.test(text(r.source))?r.source:'',addedAt:text(r.addedAt),sections,
    vegetarian:r.vegetarian===true,incomplete:r.status==='incomplete',review:r.status==='review',
    portions:amount?amount+' personne'+(amount>1?'s':''):'',
    yield:amount?{base:amount,unit:'personne',plural:'personnes'}:null};
}
export function mine(r){return !!account.user && (!cloud||r.ownerId===account.user.uid);}
export async function catalog(manage=false){
  await ready;
  if(manage && !account.user)throw Error('Sign in first');
  if(cloud){
    const ref=api.collection(db,'recipes');
    const load=async constraint=>(await api.getDocsFromServer(api.query(ref,constraint))).docs.map(readRecipe).filter(Boolean);
    if(!manage)return load(api.where('status','==','published'));
    const own=await load(api.where('ownerId','==',account.user.uid));
    if(!account.owner)return own;
    const queue=await load(api.where('status','in',['submitted','published']));
    return [...own,...queue.filter(r=>!mine(r))];
  }
  const rows=await originals();
  if(!account.owner)return [...rows,...localRecipes()];
  const map=new Map(rows.map(r=>[r.id,r]));
  for(const [id,value] of Object.entries(changes()))value?map.set(id,value):map.delete(id);
  const items=[...map.values()].filter(r=>manage||r.status==='published').map(r=>({...r,managed:true}));
  return manage?items:[...items,...localRecipes()];
}
export async function privateRecipe(id){
  if(!account.user||!cloud||!/^[a-z0-9-]+$/.test(id))return null;
  const doc=await api.getDocFromServer(api.doc(db,'recipes',id));
  return doc.exists()?readRecipe(doc):null;
}
export async function writeRecipe(recipe,remove=false){
  if(!account.user||account.error||(cloud&&!account.seeded))throw Error('Sign in first');
  const {managed,allergens,...record}=recipe;
  if(record.ownerId && !mine(record))throw Error('Not your recipe');
  record.ownerId=account.user.uid;
  if(cloud){
    const ref=api.doc(db,'recipes',record.id);
    if(remove)await api.deleteDoc(ref);
    else await api.setDoc(ref,record);
  }else localStorage.setItem(changesKey,JSON.stringify({...changes(),[record.id]:remove?null:record}));
  recipe.ownerId=record.ownerId;
}
export async function importRecipe(recipe){
  const photo=recipe.noPhoto?'':recipe.photo||'assets/images/'+recipe.id+'.webp';
  await writeRecipe({...recipe,id:'recipe-'+crypto.randomUUID(),photo,ownerId:account.user.uid,
    status:'private',review:false,incomplete:false,addedAt:new Date().toISOString()});
}
export async function moderate(record,status){
  if(!account.owner || !cloud)throw Error('Owner only');
  const ref=api.doc(db,'recipes',record.id);
  await api.runTransaction(db,async transaction=>{
    const current=await transaction.get(ref);
    if(!current.exists() || JSON.stringify(readRecipe(current))!==JSON.stringify(record))throw Error('Recipe changed');
    transaction.update(ref,{status});
  });
}

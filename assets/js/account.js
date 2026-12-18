import { firebaseConfig } from './firebase-config.js';
import { chefFor } from './chefs.js?v=flow1';
import { localRecipes } from './local-recipes.js?v=dates1';

export const cloud=Boolean(firebaseConfig && typeof window!=='undefined' && window.document);
const demoKey='reshipinoto.demo';
const changesKey=demoKey+'.changes';
const profileKey=demoKey+'.profile';
export const account={user:null,owner:false,seeded:false,error:false};
export const profile={diet:"all",vegetarian:false,allergies:'',intolerances:'',dislikes:'',saved:[]};
let db,auth,identity,api,profileRef,marker;
function restore(data){
  if(!data)return;
  for(const field of Object.keys(profile)){
    if(typeof data[field]==='string' && typeof profile[field]==='string')profile[field]=data[field];
  }
  profile.diet=data.diet|| (data.vegetarian?'vegetarian':'all');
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
  const user=auth.currentUser;
  marker=api.doc(db,'system/catalog');
  // Stay on the public snapshot until the atomic import has committed.
  const snapshot=await Promise.race([
    api.getDocFromServer(marker),
    new Promise((_,reject)=>setTimeout(()=>reject(Error('Firestore timeout')),5000))
  ]);
  account.seeded=snapshot.exists();
  if(!user)return;
  profileRef=api.doc(db,'users',user.uid);
  // A deliberately forbidden read must fail, even for the owner. Block test mode.
  try{
    await api.getDocFromServer(api.doc(db,'system/forbidden'));
    throw Error('Open database');
  }catch(error){if(error.code!=='permission-denied')throw error;}
  try{
    await api.getDocFromServer(api.doc(db,'system/owner'));
  }catch(error){
    if(error.code!=='permission-denied')throw error;
    account.member=true;
  }
  try{ restore((await api.getDocFromServer(profileRef)).data()); }
  catch(error){
    if(error.code!=='permission-denied')throw error;
    account.denied=true;
    await identity.signOut(auth);
    return;
  }
  account.user=user;
  account.owner=!account.member;
  await openPlanner(user.uid);
  identity.onAuthStateChanged(auth,next=>{
    if(next?.uid!==user.uid)location.reload();
  });
}
export const ready=initialize().then(async()=>{
  if(!account.user)return;
  if(!cloud){
    applyOptions(JSON.parse(localStorage.getItem(demoKey+'.options')||'{}'));
    return;
  }
  // Migrate only preferences scoped to the authenticated user, never a guest cart.
  if(!plannerRef||account.food)return;
  const key='reshipinoto.food.'+account.user.uid;
  try{
    const previous=JSON.parse(localStorage.getItem(key)||'null');
    if(!previous)return;
    await saveOptions({food:{noEggs:!!previous.noEggs,noDairy:!!previous.noDairy}});
    localStorage.removeItem(key);
  }catch{ /* Storage may be disabled or the previous browser value invalid. */ }
}).catch(()=>{account.error=true;});
export async function connect(){
  if(cloud && !auth)throw Error("Unavailable");
  if(cloud){
    const provider=new identity.GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    await identity.signInWithPopup(auth,provider);
  }
  else localStorage.setItem(demoKey,'1');
  location.reload();
}
export async function disconnect(){
  if(cloud)await identity.signOut(auth);
  else localStorage.removeItem(demoKey);
  location.reload();
}
export async function saveProfile(changes,food){
  if(!account.user || account.error)throw Error('Profile unavailable');
  const next={...profile,...changes};
  if(food)await saveOptions({food},next);
  else if(cloud){
    const removed=changes.saved && profile.saved.filter(id=>!changes.saved.includes(id));
    const batch=api.writeBatch(db);
    batch.set(profileRef,next);
    let book;
    if(removed?.length && !account.owner){
      book=await loadBook();
      batch.update(book.ref,{saved:api.arrayRemove(...removed)});
    }
    await batch.commit();
    if(book)book.saved=book.saved.filter(id=>!removed.includes(id));
  }
  if(!cloud)localStorage.setItem(profileKey,JSON.stringify(next));
  Object.assign(profile,next);
}
async function originals(){
  const response=await fetch('data/recipes.json');
  if(!response.ok)throw Error('Catalogue unavailable');
  return (await response.json()).map(r=>({...r,chef:chefFor(r.id),
    status:r.incomplete?'incomplete':r.review?'review':'published'}));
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
  const unit=text(r.yield?.unit)||'personne',plural=text(r.yield?.plural)||'personnes';
  const photo=/^(assets\/images\/[a-z0-9-]+\.webp(?:\?v=\d+)?|data:image\/jpeg;base64,[A-Za-z0-9+/=]+)$/.test(text(r.photo))?r.photo:'';
  return {id,inBook:r.inBook===true,prepMinutes:Number(r.prepMinutes)||null,ownerId:text(r.ownerId),managed:true,status:text(r.status),name:text(r.name),chef:text(r.chef),
    category:text(r.category),categories:[text(r.category)],summary:text(r.summary),photo,noPhoto:!photo,
    source:/^https?:\/\//i.test(text(r.source))?r.source:'',addedAt:text(r.addedAt),sections,
    vegetarian:r.vegetarian===true,incomplete:r.status==='incomplete',review:r.status==='review',
    portions:amount?amount+' '+(amount===1?unit:plural):text(r.portions),
    yield:amount?{base:amount,unit,plural}:null};
}
export function mine(r){return !!account.user && (!cloud||r.ownerId===account.user.uid);}
// Share a short-lived public snapshot between views. Never cache private records.
let snapshot,expires=0;
export async function catalog(manage=false){
  if(manage||!cloud)return readCatalog(manage);
  if(!snapshot||Date.now()>=expires){
    expires=Date.now()+45000;
    const pending=readCatalog(false);
    snapshot=pending;
    pending.catch(()=>{if(snapshot===pending)snapshot=null;});
  }
  return (await snapshot).map(recipe=>({...recipe}));
}
async function readCatalog(manage){
  await ready;
  if(manage && !account.user)throw Error('Sign in first');
  if(cloud){
    const ref=api.collection(db,'recipes');
    const load=async constraint=>(await api.getDocsFromServer(api.query(ref,constraint))).docs.map(readRecipe).filter(Boolean);
    if(!manage)return load(api.where('status','==','published'));
    if(!account.owner){
      const privateRows=(await api.getDocsFromServer(api.collection(profileRef,'recipes'))).docs.map(readRecipe).filter(Boolean);
      if(!profile.saved.length)return privateRows;
      const saved=new Set(profile.saved);
      return privateRows.concat((await catalog()).filter(r=>saved.has(r.id)));
    }
    const own=await load(api.where('ownerId','==',account.user.uid));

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
  if(account.owner&&!cloud)return (await catalog(true)).find(r=>r.id===id);
  if(!account.user||!cloud||!/^[a-z0-9-]+$/.test(id))return null;
  const doc=await api.getDocFromServer(recipeRef(id));
  return doc.exists()?readRecipe(doc):null;
}
export async function writeRecipe(recipe,remove=false){
  if(!account.user||account.error||(cloud&&!account.seeded))throw Error('Sign in first');
  const {managed,allergens,...record}=recipe;
  if(record.ownerId && !mine(record))throw Error('Not your recipe');
  record.ownerId=account.user.uid;
  if(isDraft(record))record.inBook=false;
  if(cloud){
    const ref=recipeRef(record.id);
    const batch=api.writeBatch(db);
    if(remove)batch.delete(ref);
    else batch.set(ref,record);
    if(!bookState && !account.owner)await loadBook();
    if(bookState){
      const entry=api.doc(bookState.ref,'entries',record.id);
      if(!remove && record.inBook && !isDraft(record)){
        const {name,category,summary,sections,portions,photo}=record;
        const lines=key=>(sections[key]||[]).map(line=>String(line.text||''));
        batch.set(entry,{name,category,summary:summary||'',portions:portions||'',
          photo:photo||(!record.noPhoto?'assets/images/'+record.id+'.webp':''),
          ingredients:lines('Ingrédients'),steps:lines('Préparation'),cooking:lines('Cuisson')});
      }else batch.delete(entry);
    }else if(record.inBook || recipe.inBook)throw Error('Book unavailable');
    await batch.commit();
  }else localStorage.setItem(changesKey,JSON.stringify({...changes(),[record.id]:remove?null:record}));
  snapshot=null;
  recipe.ownerId=record.ownerId;
  recipe.inBook=record.inBook===true;
}
export async function moderate(record,status){
  if(!account.owner || !cloud)throw Error('Owner only');
  const ref=api.doc(db,'recipes',record.id);
  await api.runTransaction(db,async transaction=>{
    const current=await transaction.get(ref);
    if(!current.exists() || JSON.stringify(readRecipe(current))!==JSON.stringify(record))throw Error('Recipe changed');
    transaction.update(ref,{status});
  });
  snapshot=null;
}

// One account document per week and one for the shopping list.
const plans=new Map();
let plannerRef;
let writes=Promise.resolve();
let pendingCart=0;
function applyOptions(options){
  if(options?.food)account.food=options.food;
  account.view=options?.view==='list'?'list':'grid';
}
// The deployed rules allow a single non-week document. Keep settings separate
// from its grocery fields, including when a different device empties the cart.
function updateBasket(cart,options,nextProfile){
  if(!plannerRef)return Promise.reject(Error('Planner unavailable'));
  const ref=api.doc(plannerRef,'basket');
  const task=writes.then(()=>api.runTransaction(db,async transaction=>{
    const snapshot=await transaction.get(ref);
    const previous=JSON.parse(snapshot.data()?.json||'{}');
    const settings={...previous.settings,...options};
    const value={...(cart??previous),settings};
    transaction.set(ref,{json:JSON.stringify(value)});
    if(nextProfile)transaction.set(profileRef,nextProfile);
    return settings;
  }));
  writes=task.catch(plannerWarning);
  return task;
}
export async function saveOptions(options,nextProfile){
  if(!account.user)throw Error('Sign in first');
  if(cloud)applyOptions(await updateBasket(null,options,nextProfile));
  else{
    const next={food:account.food,view:account.view,...options};
    localStorage.setItem(demoKey+'.options',JSON.stringify(next));
    applyOptions(next);
  }
}
function plannerWarning(){
  const notice=document.getElementById('planner-notice');
  if(notice)notice.hidden=false;
}
async function openPlanner(uid){
  const ref=api.collection(db,'users',uid,'planner');
  await new Promise(resolve=>{
    const timeout=setTimeout(()=>{
      stop();
      plannerWarning();
      resolve();
    },6500);
    const stop=api.onSnapshot(ref,{includeMetadataChanges:true},snapshot=>{
      if(snapshot.metadata.fromCache)return;
      clearTimeout(timeout);
      plannerRef=ref;
      for(const doc of snapshot.docs){
        const {id}=doc;
        if(doc.metadata.hasPendingWrites)continue;
        let json=doc.data().json;
        if(id==='basket'){
          const {settings,...cart}=JSON.parse(json);
          applyOptions(settings);
          if(pendingCart)continue;
          json=JSON.stringify(cart);
        }
        if(plans.get(id)===json)continue;
        plans.set(id,json);
        window.dispatchEvent(new CustomEvent('plan-update',{detail:id}));
      }
      resolve();
    },()=>{
      clearTimeout(timeout);
      plannerRef=null;
      plannerWarning();
      resolve();
    });
  });
}
export function readPlan(id){
  if(!cloud)return JSON.parse(localStorage.getItem('demo.'+id)||'null');
  if(!account.user)return null;
  return JSON.parse(plans.get(id)||'null');
}
export function savePlan(id,value){
  const json=JSON.stringify(value);
  if(!cloud){localStorage.setItem('demo.'+id,json);return;}
  if(!account.user)throw Error('Sign in first');
  plans.set(id,json);
  if(!plannerRef){plannerWarning();return;}
  if(id==='basket'){
    pendingCart++;
    updateBasket(JSON.parse(json)).finally(()=>pendingCart--).catch(plannerWarning);
  }else api.setDoc(api.doc(plannerRef,id),{json}).catch(plannerWarning);
}

// Append to the latest week, including changes made on another device.
export async function appendToWeek(id,index,recipeId){
  if(!account.user||!/^week-\d{4}-\d{2}-\d{2}$/.test(id)||!Number.isInteger(index)||index<0||index>=14)throw Error('Invalid planner slot');
  function merge(state){
    const slots=Array.from({length:14},(_,i)=>[...(state?.slots?.[i]||[])]);
    const added=!slots[index].includes(recipeId);
    if(added)slots[index].push(recipeId);
    return {added,week:{people:2,assignments:Array.from({length:14},()=>({})),...state,slots}};
  }
  if(!cloud){
    const result=merge(readPlan(id));
    if(result.added)savePlan(id,result.week);
    return result.added;
  }
  if(!plannerRef)throw Error('Planner unavailable');
  const ref=api.doc(plannerRef,id);
  const result=await api.runTransaction(db,async transaction=>{
    const snapshot=await transaction.get(ref);
    const next=merge(JSON.parse(snapshot.data()?.json||'null'));
    if(next.added)transaction.set(ref,{json:JSON.stringify(next.week)});
    return next;
  });
  plans.set(id,JSON.stringify(result.week));
  window.dispatchEvent(new CustomEvent('plan-update',{detail:id}));
  return result.added;
}

function recipeRef(id){
  return account.owner?api.doc(db,'recipes',id):api.doc(profileRef,'recipes',id);
}
export function isDraft(r){
  const hasContent=key=>r.sections?.[key]?.some(line=>line.kind!=='group' && line.text?.trim());
  return !['private','published'].includes(r.status)||!hasContent('Ingrédients')||!hasContent('Préparation');
}
let bookState;
export async function loadBook(){
  if(!account.user||!cloud)throw Error('Cloud account required');
  const pointer=api.doc(profileRef,'books','main');
  const token=await api.runTransaction(db,async tx=>{
    const current=await tx.get(pointer);
    if(current.exists())return current.data().token;
    const token=crypto.randomUUID();
    tx.set(pointer,{token});
    tx.set(api.doc(db,'bookKeys',token),{uid:account.user.uid});
    tx.set(api.doc(db,'books',token),{title:'Mon carnet',color:'clay',font:'serif',active:false,saved:[]});
    return token;
  });
  const ref=api.doc(db,'books',token);
  const data=(await api.getDocFromServer(ref)).data();
  return bookState={...data,ref,token};
}
export async function updateBook(settings){
  if(!bookState)throw Error('No book');
  await api.updateDoc(bookState.ref,settings);
  Object.assign(bookState,settings);
}
export async function listFavorite(id,include){
  const update=include?api.arrayUnion(id):api.arrayRemove(id);
  await api.updateDoc(bookState.ref,{saved:update});
  bookState.saved=bookState.saved.filter(key=>key!==id);
  if(include)bookState.saved.push(id);
}
export async function readBook(token){
  if(!cloud||!/^[-a-f0-9]{36}$/.test(token))throw Error('Invalid link');
  const ref=api.doc(db,'books',token);
  const data=(await api.getDocFromServer(ref)).data();
  if(!data?.active)throw Error('Not published');
  const entries=(await api.getDocsFromServer(api.collection(ref,'entries'))).docs.map(doc=>doc.data());
  const ids=new Set(data.saved);
  if(ids.size){
    for(const recipe of await catalog()){
      if(ids.has(recipe.id))entries.push({name:recipe.name,category:recipe.category,link:recipe.id,
        photo:recipe.photo||(!recipe.noPhoto?'assets/images/'+recipe.id+'.webp':'')});
    }
  }
  return {...data,entries};
}

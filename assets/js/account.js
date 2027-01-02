import {shoppingList} from './groceries.js?v=gorg53';
import {readCache,saveCache,clearMember,readOnly,markOffline} from './offline.js?v=variants55';
import { firebaseConfig } from './firebase-config.js?v=compat1';
import { chefFor } from './chefs.js?v=compat1';
import { localRecipes } from './local-recipes.js?v=compat1';
import {draftEditionId,editionTargets,editionRecord,photoEditionId,editionPhoto,rollEditionId,rollTargets,rollRecord} from './draft-edition.js?v=compat1';
import {missingPhotoTargets,missingPhotoPatch} from './missing-photos.js?v=compat1';

export const cloud=Boolean(firebaseConfig && typeof window!=='undefined' && window.document);
const demoKey='reshipinoto.demo';
const changesKey=demoKey+'.changes';
const profileKey=demoKey+'.profile';
export const account={user:null,owner:false,seeded:false,error:false};
export const profile={diet:"all",vegetarian:false,allergies:'',intolerances:'',dislikes:'',saved:[]};
let db,auth,identity,api,profileRef,marker;
let connecting=false;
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
  identity.onAuthStateChanged(auth,async next=>{
    if(next?.uid!==user?.uid&&!connecting){
      signedOut=true;
      stopMemberLive();
      await clearMember();
      location.reload();
    }
  });
  const previous=await readCache('member');
  if(previous&&previous.uid!==user?.uid)await clearMember();
  if(readOnly())return restoreMember(user);
  marker=api.doc(db,'system/catalog');
  // Stay on the public snapshot until the atomic import has committed.
  const markerTask=Promise.race([
    api.getDocFromServer(marker),
    new Promise((_,reject)=>setTimeout(()=>reject(Error('Firestore timeout')),5000))
  ]);
  if(!user){account.seeded=(await markerTask).exists();return;}
  // Fetch independent account documents in parallel, but verify permissions before exposing member data.
  const forbidden=api.getDocFromServer(api.doc(db,'system/forbidden')).then(()=>{throw Error('Open database');},error=>{if(error.code!=='permission-denied')throw error;});
  const owner=api.getDocFromServer(api.doc(db,'system/owner')).then(()=>true,error=>{if(error.code!=='permission-denied')throw error;return false;});
  const details=api.getDocFromServer(api.doc(db,'users',user.uid));
  profileRef=api.doc(db,'users',user.uid);
  // The forbidden read must still fail; do not bypass the database safety check.
  const [snapshot,permission,ownership,result]=await Promise.allSettled([markerTask,forbidden,owner,details]);
  for(const entry of [snapshot,permission,ownership])if(entry.status==='rejected')throw entry.reason;
  account.seeded=snapshot.value.exists();
  account.member=!ownership.value;
  if(result.status==='rejected'){
    if(result.reason.code!=='permission-denied')throw result.reason;
    account.denied=true;
    await identity.signOut(auth);
    return;
  }
  restore(result.value.data());
  account.user=user;
  account.owner=!account.member;
  trackActivity();
  await openPlanner(user.uid);

}
let signedOut=false;
const liveStops=[];
let liveStarted=false,bookWatchStop,bookWatchToken,liveCacheTimer;
const memberEvent=kind=>window.dispatchEvent(new CustomEvent('member-update',{detail:kind}));
function stopMemberLive(){
  for(const stop of liveStops.splice(0))stop();
  bookWatchStop?.();bookWatchStop=null;bookWatchToken=null;
  clearTimeout(liveCacheTimer);
}
function refreshMemberCache(){
  clearTimeout(liveCacheTimer);
  liveCacheTimer=setTimeout(()=>syncLater(),400);
}
function watchServer(ref,receive){
  return api.onSnapshot(ref,{includeMetadataChanges:true},snapshot=>{
    if(signedOut||!account.user||snapshot.metadata?.fromCache||snapshot.metadata?.hasPendingWrites)return;
    receive(snapshot);
  },error=>console.warn('Live account update unavailable',error.code||error.message));
}
function startMemberLive(){
  if(liveStarted||!cloud||!account.user||signedOut||readOnly())return;
  liveStarted=true;
  const uid=account.user.uid;
  liveStops.push(watchServer(profileRef,snapshot=>{
    if(typeof snapshot.data!=='function')return;
    const before=JSON.stringify(profile);
    restore(snapshot.data()||{saved:[],allergies:'',intolerances:'',dislikes:''});
    if(before===JSON.stringify(profile))return;
    managedRows.clear();memberEvent('profile');refreshMemberCache();
  }));
  function watchRecipes(ref,kind){
    let signature;
    liveStops.push(watchServer(ref,snapshot=>{
      if(!Array.isArray(snapshot.docs))return;
      const next=JSON.stringify(snapshot.docs.map(doc=>[doc.id,doc.data()]));
      if(next===signature)return;
      signature=next;
      if(kind==='catalog')publicCatalog.clear();
      managedRows.clear();migratedMembership.clear();bookPreparedAt=0;memberEvent(kind);refreshMemberCache();
      if(bookState)warmMember();
    }));
  }
  const main=api.collection(db,'recipes');
  watchRecipes(api.query(main,api.where('status','==','published')),'catalog');
  watchRecipes(account.owner?api.query(main,api.where('ownerId','==',uid)):api.collection(profileRef,'recipes'),'recipes');
  window.addEventListener('theme-change',event=>{
    if(!['light','dark','system'].includes(event.detail)||signedOut)return;
    saveOptions({theme:event.detail}).catch(()=>plannerWarning());
  });
}
function watchBook(ref,token,initial){
  if(bookWatchToken===token)return;
  bookWatchStop?.();
  bookWatchToken=token;
  let signature=JSON.stringify(initial);
  bookWatchStop=watchServer(ref,snapshot=>{
    const data=snapshot.data?.();
    if(!data||!Array.isArray(data.saved))return;
    const next=JSON.stringify(data);
    if(next===signature)return;
    signature=next;
    const decoded={...decodeBook(data),...(privateGroups?{groups:privateGroups}:{}),ref,token};
    if(bookState)Object.assign(bookState,decoded);
    else bookState=decoded;
    memberEvent('book');refreshMemberCache();
  });
}
async function restoreMember(user){
  markOffline();
  if(!user)return;
  const saved=await readCache('member');
  if(!saved||saved.uid!==user.uid||signedOut)return;
  Object.assign(account,{user,owner:saved.owner,seeded:true,view:saved.view});
  profile.saved=saved.saved;
}
async function memberCache(){
  const data=await readCache('member');
  if(!signedOut&&data&&data.uid===auth?.currentUser?.uid&&data.uid===account.user?.uid)return data;
  throw Error('Notebook unavailable offline');
}
let syncTask;
async function syncMember(current){
  if(!account.user||!cloud||readOnly()||signedOut)return;
  const uid=account.user.uid;
  let book=current?.book,personal=current?.rows;
  if(!current){
    const pointer=await api.getDocFromServer(api.doc(profileRef,'books','main'));
    book=pointer.exists()?decodeBook((await api.getDocFromServer(api.doc(db,'books',pointer.data().token))).data()):null;
    if(book&&privateGroups)book.groups=privateGroups;
    // The catalog already holds all published recipes, including the admin's.
    const source=account.owner?api.query(api.collection(db,'recipes'),api.where('status','in',
      ['private','incomplete','review','find','try','refine','submitted'])):api.collection(profileRef,'recipes');
    personal=(await api.getDocsFromServer(source)).docs.map(readRecipe).filter(Boolean);
  }
  if(signedOut||auth.currentUser?.uid!==uid||readOnly())return;
  const saved=[...profile.saved];
  const rows=personal.filter(r=>mine(r)&&r.status!=='published');
  await saveCache('member',{uid,owner:account.owner,saved,rows,view:account.view,book,time:Date.now()});
}
function syncLater(current){
  if(!cloud||readOnly()||signedOut)return;
  syncTask=(syncTask||Promise.resolve()).then(()=>syncMember(current)).catch(()=>window.dispatchEvent(new Event('offline-storage-error')));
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
 }).catch(async error=>{
  if(!cloud||error.code==='permission-denied'||error.message==='Open database'){
    account.error=true;
    if(cloud)await clearMember();
    return;
  }
  await restoreMember(auth?.currentUser);
});
// Start after initialization so all Firestore paths and caches are ready.
ready.then(()=>{
  if(!account.error){
    startMemberLive();
    if(cloud&&account.user&&!readOnly()&&!account.theme&&plannerRef){
      const choice=window.getAccountTheme?.()||'system';
      updateBasket(null,{theme:choice},null,true).then(applyOptions).catch(()=>{});
    }
  }
});
export async function connect(){
  if(cloud&&readOnly())throw Error('Connection required');
  if(cloud && !auth)throw Error("Unavailable");
  connecting=true;
  try{
    if(cloud){
      const provider=new identity.GoogleAuthProvider();
      provider.setCustomParameters({prompt:"select_account"});
      await identity.signInWithPopup(auth,provider);
    }else localStorage.setItem(demoKey,'1');
    // Keep the transition visible until the authenticated profile is ready.
    try{sessionStorage.setItem('reshipinoto.auth-transition','1');}catch{}
    location.replace(new URL('profil/',document.baseURI).href);
  }catch(error){connecting=false;throw error;}
}
export async function disconnect(){
  if(cloud){
    signedOut=true;
    stopMemberLive();
    await clearMember();
    await identity.signOut(auth);
  }
  else localStorage.removeItem(demoKey);
  location.reload();
}
export async function saveProfile(changes,food){
  if(cloud&&readOnly())throw Error('Connection required');
  if(!account.user || account.error)throw Error('Profile unavailable');
  let next={...profile,...changes};
  if(cloud){
    const removed=changes.saved?profile.saved.filter(id=>!changes.saved.includes(id)):[];
    const added=changes.saved?changes.saved.filter(id=>!profile.saved.includes(id)):[];
    const book=!account.owner&&(removed.length||added.length)?await loadBook():null;
    const apply=(data)=>{
      const result={...profile,...data,...changes};
      if(changes.saved)result.saved=[...new Set([...(data?.saved||[]).filter(id=>!removed.includes(id)),...added])];
      return result;
    };
    const write=()=>api.runTransaction(db,async tx=>{
      const snapshot=await tx.get(profileRef);
      const result=apply(snapshot.data());
      let settings;
      if(food){
        if(!plannerRef)throw Error('Planner unavailable');
        const basket=api.doc(plannerRef,'basket');
        const current=JSON.parse((await tx.get(basket)).data()?.json||'{}');
        settings={...current.settings,food};
        tx.set(basket,{json:JSON.stringify({...current,settings})});
      }
      tx.set(profileRef,result);
      if(book){
        if(removed.length)tx.update(book.ref,{saved:api.arrayRemove(...removed)});
        if(added.length)tx.update(book.ref,{saved:api.arrayUnion(...added)});
      }
      return {result,settings};
    });
    const task=food?writes.then(write):write();
    if(food)writes=task.catch(plannerWarning);
    const saved=await task;
    next=saved.result;
    if(saved.settings)applyOptions(saved.settings);
    if(book)book.saved=[...new Set([...book.saved.filter(id=>!removed.includes(id)),...added])];
  }else{
    if(food)await saveOptions({food});
    localStorage.setItem(profileKey,JSON.stringify(next));
  }
  Object.assign(profile,next);
  if(changes.saved){managedRows.clear();warmMember();}
  syncLater();
}
let originalTask;
async function originals(){
  originalTask??=fetch('data/recipes.json').then(response=>{
    if(!response.ok)throw Error('Catalogue unavailable');
    return response.json();
  }).catch(error=>{originalTask=null;throw error;});
  return (await originalTask).map(r=>({...r,chef:chefFor(r.id),
    status:r.incomplete?'incomplete':r.review?'try':'published'}));
}
function changes(){return JSON.parse(localStorage.getItem(changesKey)||'{}');}
// Treat member recipes as untrusted input even after editorial review.
const adminName='Valentin';
function publicName(value){
  if(typeof value!=='string'||value.includes('@'))return '';
  return value.trim().split(/\s+/)[0].slice(0,40);
}
function currentName(){
  return account.owner?adminName:publicName(account.user?.displayName)||'Membre';
}
function attributed(row){
  const author=publicName(row.creatorName)||(row.status==='published'?adminName:mine(row)?currentName():'');
  return {...row,creatorName:author};
}
function readRecipe(snapshot){
  const source=snapshot.data(),id=snapshot.id;
  const r=source.status==='review'?{...source,status:'try',review:false}:source.status==='find'?{...source,status:'incomplete',incomplete:true}:source;
  if(!/^[a-z0-9-]+$/.test(id))return null;
  if(!id.startsWith('recipe-'))return attributed({...r,id,managed:true});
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
  return attributed({id,creatorName:r.creatorName,privateInBook:r.privateInBook===true,inBook:r.inBook===true,prepMinutes:Number(r.prepMinutes)||null,ownerId:text(r.ownerId),managed:true,status:text(r.status),name:text(r.name),chef:text(r.chef),
    category:text(r.category),categories:[text(r.category)],summary:text(r.summary),photo,noPhoto:!photo,
    variantOf:/^[a-z0-9-]{1,160}$/.test(text(r.variantOf))&&r.variantOf!==id?r.variantOf:'',
    source:/^https?:\/\//i.test(text(r.source))?r.source:'',addedAt:text(r.addedAt),sections,
    vegetarian:r.vegetarian===true,incomplete:r.status==='incomplete',review:r.status==='review',
    portions:amount?amount+' '+(amount===1?unit:plural):text(r.portions),
    yield:amount?{base:amount,unit,plural}:null});
}
export function mine(r){return !!account.user && (!cloud||r.ownerId===account.user.uid);}
// Keep one in-flight request and one resolved value per resource. Clearing a
// resource discards results from any requests that started before a write.
function resource(ttl=120000){
  let value,pending,time=0;
  return {
    clear(){value=undefined;pending=null;time=0;},
    get(read,{stale=false}={}){
      if(value!==undefined&&Date.now()-time<ttl)return Promise.resolve(value);
      if(!pending){
        const task=Promise.resolve().then(read);
        pending=task;
        task.then(result=>{
          if(pending===task){value=result;time=Date.now();pending=null;}
        },()=>{if(pending===task)pending=null;});
      }
      return stale&&value!==undefined?Promise.resolve(value):pending;
    }
  };
}
const publicCatalog=resource(),managedRows=resource(),groupsResource=resource();
const migratedMembership=new Map();
export async function catalog(manage=false){
  if(!cloud)return readCatalog(manage);
  if(manage){
    await ready;
    if(signedOut||!account.user)throw Error('Sign in first');
    if(readOnly())return readCatalog(true);
    return (await managedRows.get(()=>readCatalog(true))).map(recipe=>({...recipe,
      ...(migratedMembership.has(recipe.id)?{inBook:migratedMembership.get(recipe.id)}:{})}));
  }
  return (await publicCatalog.get(publicRows,{stale:!readOnly()})).map(recipe=>({...recipe}));
}
async function publicRows(){
  await ready;
  if(!readOnly()&&!account.error){
    try{
      const rows=await readCatalog(false);
      void saveCache('catalog',{rows,time:Date.now()});
      return rows;
    }catch(error){
      if(error.code==='permission-denied')throw error;
      markOffline();
    }
  }
  const stored=await readCache('catalog');
  if(stored)return stored.rows;
  throw Error('First visit requires a connection');
}
// Serve the published edition until an authenticated admin imports it once.
// Keep a receipt even after deletion so an unpublished dessert cannot reappear.
const releases=['entremets-chocolat-clementine','okonomiyaki','sauce-madere-annie','coquilles-saint-jacques-gratinees','verrines-courgettes-tomates-confites-fromage-frais','pates-au-gorgonzola'];
const imported=(groups,id)=>groups.some(g=>g.imported===id);
const collectionRef=()=>api.doc(db,'system/collections');
async function pendingEditions(rows,publicView=false){
  const missing=releases.filter(id=>!rows.some(r=>r.id===id));
  if(!missing.length)return [];
  let groups=[];
  try{
    groups=(await api.getDocFromServer(collectionRef())).data()?.groups||[];
  }catch(error){
    // Legacy deployments deny public reads of the collection registry.
    // Only the explicit public edition is available there. Never import without a receipt check.
    if(!publicView||error.code!=='permission-denied')throw error;
  }
  const pending=missing.filter(id=>!imported(groups,id));
  if(!pending.length)return [];
  const response=await fetch('data/editions.json?v=gorgonzola1');
  if(!response.ok)throw Error('Release unavailable');
  return (await response.json()).filter(item=>pending.includes(item.id));
}
async function publicEdition(rows){
  const additions=await pendingEditions(rows,true).catch(error=>{
    console.warn('Public edition unavailable',error.code||error.message);
    return [];
  });
  return rows.concat(additions.map(item=>({...item,creatorName:adminName,managed:true})));
}
// The older rules allow the owner's recipe and book writes but not system/collections.
// Record imported IDs in the owner's layout when the shared registry is unavailable.
async function importEdition(items){
  if(!items.length)return;
  const book=await loadBook();
  const registry=collectionRef();
  async function commit(item,legacy){
    return api.runTransaction(db,async tx=>{
      const target=legacy?book.ref:registry;
      const data=(await tx.get(target)).data();
      const options=legacy?layoutOf(data):null;
      const groups=data?.groups||[];
      if(legacy?options?.editions?.includes(item.id):imported(groups,item.id))return;
      const ref=recipeRef(item.id);
      const existing=await tx.get(ref);
      if(!existing.exists()){
        const {managed,...record}=item;
        tx.set(ref,{...record,ownerId:account.user.uid,creatorName:adminName});
      }
      else if(existing.data().status==='published'&&existing.data().ownerId!==account.user.uid)
        tx.update(ref,{ownerId:account.user.uid,creatorName:publicName(existing.data().creatorName)||adminName});
      const include=!existing.exists()||existing.data().status==='published'&&!existing.data().privateInBook;
      if(legacy){
        const saved=data.saved.filter(v=>v?.kind!=='layout');
        if(include&&!saved.includes(item.id))saved.push(item.id);
        saved.push({...layout(data.color,false),...options,editions:[...(options?.editions||[]),item.id]});
        tx.update(book.ref,{saved});
      }else{
        if(include)tx.update(book.ref,{saved:api.arrayUnion(item.id)});
        tx.set(registry,{groups:[...groups,{imported:item.id}]});
      }
    });
  }
  for(const item of items){
    try{await commit(item,false);}
    catch(error){
      if(error.code!=='permission-denied')throw error;
      await commit(item,true);
    }
    publicCatalog.clear(); groupsResource.clear();
  }
}
// Only an authenticated administrator can materialize these unpublished records.
// A registry receipt makes the import idempotent, including after a draft is deleted.
let draftEditionDone=false;
async function importDraftEdition(own){
  if(draftEditionDone||!account.owner||!account.user||readOnly())return false;
  const registry=collectionRef();
  const existing=await api.getDocFromServer(registry);
  if(imported(existing.data()?.groups||[],draftEditionId)){draftEditionDone=true;return false;}
  const response=await fetch('data/drafts-20261221.json?v=2');
  if(!response.ok)throw Error('Draft edition unavailable');
  const items=await response.json();
  const targets=editionTargets(items,own);
  const uid=account.user.uid;
  const changed=await api.runTransaction(db,async tx=>{
    const marker=await tx.get(registry);
    const groups=marker.data()?.groups||[];
    if(imported(groups,draftEditionId))return false;
    const refs=targets.map(target=>recipeRef(target.id));
    const docs=await Promise.all(refs.map(ref=>tx.get(ref)));
    for(let i=0;i<targets.length;i++){
      const record=editionRecord(targets[i],docs[i].exists()?docs[i].data():null,uid);
      if(record)tx.set(refs[i],record);
    }
    tx.set(registry,{groups:[...groups,{imported:draftEditionId}]});
    return true;
  });
  draftEditionDone=true;
  if(changed){groupsResource.clear();publicCatalog.clear();}
  return changed;
}
// Existing drafts may already have been imported before their pictures were ready.
let photoEditionDone=false;
async function importDraftPhotos(own){
  if(photoEditionDone||!account.owner||!account.user||readOnly())return false;
  const registry=collectionRef();
  const existing=await api.getDocFromServer(registry);
  const existingGroups=existing.data()?.groups||[];
  if(imported(existingGroups,photoEditionId)){photoEditionDone=true;return false;}
  if(!imported(existingGroups,draftEditionId))return false;
  const response=await fetch('data/drafts-20261221.json?v=2');
  if(!response.ok)throw Error('Draft photos unavailable');
  const items=await response.json();
  const targets=editionTargets(items,own).filter(target=>target.row.photo&&target.row.id!=='gateau-roule-de-maman'&&target.row.name!=='Gâteau roulé de Maman');
  const uid=account.user.uid;
  const changed=await api.runTransaction(db,async tx=>{
    const marker=await tx.get(registry);
    const groups=marker.data()?.groups||[];
    if(imported(groups,photoEditionId))return false;
    const refs=targets.map(target=>recipeRef(target.id));
    const docs=await Promise.all(refs.map(ref=>tx.get(ref)));
    let updated=false;
    for(let i=0;i<targets.length;i++){
      const patch=editionPhoto(targets[i],docs[i].exists()?docs[i].data():null,uid);
      if(patch){tx.update(refs[i],patch);updated=true;}
    }
    tx.set(registry,{groups:[...groups,{imported:photoEditionId}]});
    return updated;
  });
  photoEditionDone=true;
  if(changed){groupsResource.clear();publicCatalog.clear();}
  return changed;
}
// Apply the requested variants once, after the original family recipes exist.
let rollEditionDone=false;
async function importRollVariants(own){
  if(rollEditionDone||!account.owner||!account.user||readOnly())return false;
  const registry=collectionRef();
  const existing=await api.getDocFromServer(registry);
  const existingGroups=existing.data()?.groups||[];
  if(imported(existingGroups,rollEditionId)){rollEditionDone=true;return false;}
  if(!imported(existingGroups,draftEditionId))return false;
  const response=await fetch('data/roll-variants-20261221.json?v=1');
  if(!response.ok)throw Error('Family roll variants unavailable');
  const targets=rollTargets(await response.json(),own);
  const uid=account.user.uid;
  const changed=await api.runTransaction(db,async tx=>{
    const marker=await tx.get(registry);
    const groups=marker.data()?.groups||[];
    if(imported(groups,rollEditionId))return false;
    const refs=targets.map(target=>recipeRef(target.id));
    const docs=await Promise.all(refs.map(ref=>tx.get(ref)));
    for(let i=0;i<targets.length;i++)tx.set(refs[i],rollRecord(targets[i],docs[i].exists()?docs[i].data():null,uid));
    tx.set(registry,{groups:[...groups,{imported:rollEditionId}]});
    return true;
  });
  rollEditionDone=true;
  if(changed){groupsResource.clear();publicCatalog.clear();}
  return changed;
}
// Backfill explicitly named owner recipes, never replacing an existing custom image.
async function importMissingDraftPhotos(own){
  if(!account.owner||!account.user||readOnly())return false;
  const uid=account.user.uid;
  const registry=collectionRef();
  const existing=await api.getDocFromServer(registry);
  const candidates=missingPhotoTargets(own,uid,existing.data()?.groups||[]);
  if(!candidates.length)return false;
  const changed=await api.runTransaction(db,async tx=>{
    const marker=await tx.get(registry);
    const groups=marker.data()?.groups||[];
    const targets=candidates.filter(t=>!imported(groups,t.receipt));
    const refs=targets.map(target=>recipeRef(target.id));
    const docs=await Promise.all(refs.map(ref=>tx.get(ref)));
    const receipts=[];
    for(let i=0;i<targets.length;i++){
      const patch=missingPhotoPatch(targets[i],docs[i].exists()?docs[i].data():null,uid);
      if(!patch)continue;
      tx.update(refs[i],patch);
      receipts.push({imported:targets[i].receipt});
    }
    if(receipts.length)tx.set(registry,{groups:[...groups,...receipts]});
    return Boolean(receipts.length);
  });
  if(changed){groupsResource.clear();publicCatalog.clear();}
  return changed;
}
function mergeAdminRows(own,site){
  const rows=new Map(own.map(r=>[r.id,r]));
  for(const row of site)if(!rows.has(row.id))rows.set(row.id,{...row,ownerId:account.user.uid,creatorName:row.creatorName||adminName});
  return [...rows.values()];
}
// Migrate legacy drafts only when their authenticated owner loads the notebook.
async function migrateReviewStatus(docs){
  const uid=account.user?.uid;
  if(!uid)return;
  await Promise.allSettled(docs.filter(doc=>doc.data().status==='review'&&doc.data().ownerId===uid).map(doc=>
    api.runTransaction(db,async tx=>{
      const ref=recipeRef(doc.id),current=await tx.get(ref);
      if(current.data()?.status==='review'&&current.data()?.ownerId===uid)tx.update(ref,{status:'try',review:false});
    })
  ));
}
async function readCatalog(manage){
  await ready;
  if(cloud&&manage&&readOnly()){
    const data=await memberCache();
    const publicRows=await catalog();
    return data.owner?mergeAdminRows(data.rows,publicRows):data.rows.concat(publicRows.filter(r=>data.saved.includes(r.id)));
  }
  if(manage && !account.user)throw Error('Sign in first');
  if(cloud){
    const ref=api.collection(db,'recipes');
    const load=async constraint=>{
      const docs=(await api.getDocsFromServer(api.query(ref,constraint))).docs;
      if(manage) await migrateReviewStatus(docs);
      return docs.map(readRecipe).filter(Boolean);
    };
    if(!manage)return publicEdition(await load(api.where('status','==','published')));
    if(!account.owner){
      const docs=(await api.getDocsFromServer(api.collection(profileRef,'recipes'))).docs;
      await migrateReviewStatus(docs);
      const privateRows=docs.map(readRecipe).filter(Boolean);
      if(!profile.saved.length)return privateRows;
      const saved=new Set(profile.saved);
      return privateRows.concat((await catalog()).filter(r=>saved.has(r.id)));
    }
    const published=await catalog();
    await importEdition(published.filter(r=>releases.includes(r.id)&&!r.ownerId))
      .catch(error=>console.warn('Catalog import deferred',error.code));
    let own=await load(api.where('ownerId','==',account.user.uid));
    if(await importDraftEdition(own).catch(error=>{console.warn('Draft edition import deferred',error.code||error.message);return false;}))
      own=await load(api.where('ownerId','==',account.user.uid));
    if(await importDraftPhotos(own).catch(error=>{console.warn('Draft photo import deferred',error.code||error.message);return false;}))
      own=await load(api.where('ownerId','==',account.user.uid));
    if(await importRollVariants(own).catch(error=>{console.warn('Family roll variants deferred',error.code||error.message);return false;}))
      own=await load(api.where('ownerId','==',account.user.uid));
    if(await importMissingDraftPhotos(own).catch(error=>{console.warn('Missing recipe photos deferred',error.code||error.message);return false;}))
      own=await load(api.where('ownerId','==',account.user.uid));

    const external=published.filter(r=>!mine(r)&&(!releases.includes(r.id)||r.ownerId));
    // Only claim records still published at commit time. Never touch member documents.
    for(const row of external){
      const ref=api.doc(db,'recipes',row.id);
      const claimed=await api.runTransaction(db,async tx=>{
        const current=await tx.get(ref);
        if(current.data()?.status!=='published')return null;
        tx.update(ref,{ownerId:account.user.uid,creatorName:row.creatorName||adminName});
        return {...readRecipe(current),ownerId:account.user.uid};
      });
      if(claimed)own.push(claimed);
    }
    return mergeAdminRows(own,published.filter(r=>releases.includes(r.id)&&!r.ownerId));
  }
  const rows=(await originals()).map(attributed);
  if(!account.owner)return [...rows,...localRecipes()];
  const map=new Map(rows.map(r=>[r.id,r]));
  for(const [id,value] of Object.entries(changes()))value?map.set(id,value):map.delete(id);
  const items=[...map.values()].filter(r=>manage||r.status==='published').map(r=>({...r,managed:true}));
  return manage?items:[...items,...localRecipes()];
}
export async function privateRecipe(id){
  if(account.owner&&!cloud)return (await catalog(true)).find(r=>r.id===id);
  if(!account.user||!cloud||!/^[a-z0-9-]+$/.test(id))return null;
  if(readOnly())return (await memberCache()).rows.find(r=>r.id===id);
  const doc=await api.getDocFromServer(recipeRef(id));
  return doc.exists()?readRecipe(doc):null;
}
export async function writeRecipe(recipe,remove=false){
  if(cloud&&readOnly())throw Error('Connection required');
  if(!account.user||account.error||(cloud&&!account.seeded))throw Error('Sign in first');
  const {managed,allergens,...record}=recipe;
  if(!account.owner&&record.status==='published')throw Error('Admin required');
  if(record.ownerId && !mine(record))throw Error('Not your recipe');
  record.creatorName=account.owner?publicName(record.creatorName)||adminName:currentName();
  record.ownerId=account.user.uid;
  record.inBook=!isDraft(record) && record.privateInBook!==true;
  record.privateInBook=record.privateInBook===true;
  if(cloud){
    const ref=recipeRef(record.id);
    const batch=api.writeBatch(db);
    if(remove)batch.delete(ref);
    else batch.set(ref,record);
    const book=bookState||await loadBook();
    const entry=api.doc(book.ref,'entries',record.id);
    // Site recipes use references, so unpublishing a source cannot leave a public copy.
    const reference=record.status==='published' && record.inBook && !remove;
    if(account.owner)batch.update(book.ref,{saved:reference?api.arrayUnion(record.id):api.arrayRemove(record.id)});
    if(!remove && record.inBook && !reference)batch.set(entry,publicEntry(record));
    else batch.delete(entry);
    await batch.commit();
    if(account.owner){
      book.saved=book.saved.filter(id=>id!==record.id);
      if(reference)book.saved.push(record.id);
    }
  }else localStorage.setItem(changesKey,JSON.stringify({...changes(),[record.id]:remove?null:record}));
  publicCatalog.clear(); managedRows.clear(); migratedMembership.delete(record.id); bookPreparedAt=0;
  recipe.creatorName=record.creatorName;
  recipe.ownerId=record.ownerId;
  recipe.inBook=record.inBook;
  recipe.privateInBook=record.privateInBook;
  refreshCopies();
}
export async function proposals(){
  if(cloud&&readOnly())throw Error('Connection required');
  if(!account.user||!cloud)return [];
  const constraint=account.owner?api.where('status','==','pending'):api.where('ownerId','==',account.user.uid);
  const docs=await api.getDocsFromServer(api.query(api.collection(db,'submissions'),constraint));
  return docs.docs.map(doc=>{
    const {sourceId,status,version,recipe}=doc.data();
    return {key:doc.id,sourceId,status,version,recipe:readRecipe({id:sourceId,data:()=>recipe})};
  });
}
export async function propose(row,cancel){
  if(cloud&&readOnly())throw Error('Connection required');
  if(account.owner||!mine(row)||(!cancel&&isDraft(row)))throw Error('Invalid proposal');
  const ownerId=account.user.uid;
  const ref=api.doc(db,'submissions',ownerId+'_'+row.id);
  if(cancel)return api.deleteDoc(ref);
  const {name,category,summary,chef,source,photo,portions,vegetarian,prepMinutes}=row;
  const recipe=JSON.parse(JSON.stringify({creatorName:currentName(),name,category,summary,chef,source,photo,portions,vegetarian,prepMinutes,
    yield:row.yield,sections:{...row.sections,Notes:[]}}));
  await api.setDoc(ref,{sourceId:row.id,ownerId,recipe,status:'pending',version:crypto.randomUUID()});
}
export async function decide(item,accept,book){
  if(cloud&&readOnly())throw Error('Connection required');
  if(!account.owner||!book)throw Error('Admin required');
  const ref=api.doc(db,'submissions',item.key);
  const id='recipe-'+crypto.randomUUID();
  const result=await api.runTransaction(db,async tx=>{
    const current=(await tx.get(ref)).data();
    if(current?.status!=='pending'||current.version!==item.version)throw Error('Stale proposal');
    tx.update(ref,{status:accept?'accepted':'rejected'});
    if(!accept)return null;
    const record=readRecipe({id,data:()=>current.recipe});
    Object.assign(record,{creatorName:publicName(current.recipe.creatorName)||'Membre',status:'published',ownerId:account.user.uid,addedAt:new Date().toISOString(),
      incomplete:false,review:false,inBook:true,privateInBook:false});
    record.sections.Notes=[];
    if(isDraft(record)||!record.name.trim())throw Error('Incomplete recipe');
    tx.set(recipeRef(id),record);
    tx.update(book.ref,{saved:api.arrayUnion(id)});
    return record;
  });
  if(result){book.saved.push(id);publicCatalog.clear();managedRows.clear();bookPreparedAt=0;refreshCopies();}
  return result;
}

// One account document per week and one for the shopping list.
const plans=new Map();
let plannerRef;
let writes=Promise.resolve();
let pendingCart=0;
let privateGroups;
function applyOptions(options){
  if(Array.isArray(options?.collections)){
    const before=JSON.stringify(privateGroups);
    privateGroups=cleanGroups(options.collections);
    if(bookState&&before!==JSON.stringify(privateGroups)){bookState.groups=privateGroups;memberEvent('book');}
  }
  const previous=JSON.stringify([account.food,account.view]);
  if(options?.food)account.food=options.food;
  account.view=options?.view==='list'?'list':'grid';
  if(['light','dark','system'].includes(options?.theme)&&account.theme!==options.theme){
    account.theme=options.theme;
    window.setAccountTheme?.(account.theme);
    memberEvent('theme');
  }
  if(previous!==JSON.stringify([account.food,account.view]))memberEvent('options');
  account.cartShare=options?.cartShare||null;
  watchCartShare(account.cartShare);
}
// The deployed rules allow a single non-week document. Keep settings separate
// from its grocery fields, including when a different device empties the cart.
function updateBasket(cart,options,nextProfile,initialTheme=false){
  if(!plannerRef)return Promise.reject(Error('Planner unavailable'));
  const ref=api.doc(plannerRef,'basket');
  const task=writes.then(()=>api.runTransaction(db,async transaction=>{
    const snapshot=await transaction.get(ref);
    const previous=JSON.parse(snapshot.data()?.json||'{}');
    const settings={...previous.settings,...options};
    if(initialTheme&&['light','dark','system'].includes(previous.settings?.theme))settings.theme=previous.settings.theme;
    const value={...(cart??previous),settings};
    transaction.set(ref,{json:JSON.stringify(value)});
    if(nextProfile)transaction.set(profileRef,nextProfile);
    return settings;
  }));
  writes=task.catch(plannerWarning);
  return task;
}
export async function saveOptions(options,nextProfile){
  if(cloud&&readOnly())throw Error('Connection required');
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
export function mealScheduled(ids){
  if(!ids.length)return false;
  const contains=state=>state?.slots?.some(slot=>ids.every(id=>slot.includes(id)));
  if(!cloud){
    try{return Object.keys(localStorage).some(key=>key.startsWith('demo.week-')&&contains(JSON.parse(localStorage.getItem(key))));}catch{return false;}
  }
  return [...plans.entries()].some(([key,json])=>key.startsWith('week-')&&contains(JSON.parse(json)));
}
export function readPlan(id){
  if(!cloud)return JSON.parse(localStorage.getItem('demo.'+id)||'null');
  if(!account.user)return null;
  return JSON.parse(plans.get(id)||'null');
}
export function savePlan(id,value){
  if(cloud&&readOnly())throw Error('Connection required');
  const json=JSON.stringify(value);
  if(!cloud){localStorage.setItem('demo.'+id,json);return;}
  if(!account.user)throw Error('Sign in first');
  const previous=plans.get(id);
  plans.set(id,json);
  if(!plannerRef){plannerWarning();return;}
  if(id==='basket'){
    pendingCart++;
    const sync=applyingShare?Promise.resolve():syncCartChecks(JSON.parse(previous||'{}').checked||[],value.checked||[]);
    Promise.allSettled([updateBasket(JSON.parse(json)),sync]).then(results=>{
      pendingCart--;
      if(results.some(result=>result.status==='rejected'))plannerWarning();
      else if(!pendingCart&&sharedState)applySharedCart(sharedState);
    });
  }else api.setDoc(api.doc(plannerRef,id),{json}).catch(plannerWarning);
}

// A share contains only a snapshot of grocery labels, never account information.
let activeShare,shareStop,sharedState,lastAppliedChecks,applyingShare=false;
function shareRef(token){return api.doc(db,'cartShares',token);}
function validShare(token){return typeof token==='string'&&/^[a-f0-9-]{36}$/.test(token);}
function watchCartShare(token){
  if(!cloud||token===activeShare)return;
  shareStop?.();activeShare=token;sharedState=null;lastAppliedChecks=undefined;
  if(!validShare(token))return;
  shareStop=api.onSnapshot(shareRef(token),{includeMetadataChanges:true},snapshot=>{
    if(snapshot.metadata.hasPendingWrites||snapshot.metadata.fromCache||!snapshot.exists())return;
    const data=snapshot.data();sharedState=data;
    applySharedCart(data);
  },()=>{sharedState=null;});
}
function applySharedCart(data){
  if(!data.editable||pendingCart)return;
  // Do not reapply a stale snapshot after a local check or after expiry.
  const signature=JSON.stringify([...data.checked].sort());
  if(signature===lastAppliedChecks)return;
  const cart=readPlan('basket');
  if(!cart?.entries||!Array.isArray(cart.checked))return;
  lastAppliedChecks=signature;
  const labels=new Set(shoppingList(cart.entries)), shared=new Set(data.lines);
  const checked=[...new Set([...cart.checked.filter(line=>!shared.has(line)),...data.checked.filter(line=>labels.has(line))])];
  if(checked.length===cart.checked.length&&checked.every(line=>cart.checked.includes(line)))return;
  applyingShare=true;
  try{savePlan('basket',{...cart,checked});window.dispatchEvent(new CustomEvent('plan-update',{detail:'basket'}));}finally{applyingShare=false;}
}
async function syncCartChecks(before,after){
  if(!activeShare||!sharedState?.editable||sharedState.expiresAt.toMillis()<=Date.now())return;
  const token=activeShare,labels=new Set(sharedState.lines);
  const added=after.filter(line=>labels.has(line)&&!before.includes(line));
  const removed=before.filter(line=>labels.has(line)&&!after.includes(line));
  if(!added.length&&!removed.length)return;
  await api.runTransaction(db,async transaction=>{
    const ref=shareRef(token),snap=await transaction.get(ref);
    if(!snap.exists()||!snap.data().editable||snap.data().expiresAt.toMillis()<=Date.now())return;
    const checked=[...new Set([...snap.data().checked.filter(line=>!removed.includes(line)),...added])];
    transaction.update(ref,{checked});
  });
}
export async function createCartShare(lines,checked,editable,days){
  await ready;
  if(!cloud||!account.user||!plannerRef||readOnly())throw Error('Connection required');
  if(![1,7,30].includes(days)||!lines.length||lines.length>300)throw Error('Invalid list');
  const token=crypto.randomUUID(),owner=api.doc(db,'cartShareOwners',token);
  const basketRef=api.doc(plannerRef,'basket');
  const task=writes.then(()=>api.runTransaction(db,async transaction=>{
    const snapshot=await transaction.get(basketRef);
    const previous=JSON.parse(snapshot.data()?.json||'{}');
    const old=previous.settings?.cartShare;
    const settings={...previous.settings,cartShare:token};
    transaction.set(owner,{uid:account.user.uid});
    transaction.set(shareRef(token),{lines:[...new Set(lines)],checked:checked.filter(line=>lines.includes(line)),editable,createdAt:api.serverTimestamp(),expiresAt:api.Timestamp.fromMillis(Date.now()+days*86400000)});
    if(validShare(old)){transaction.delete(shareRef(old));transaction.delete(api.doc(db,'cartShareOwners',old));}
    transaction.set(basketRef,{json:JSON.stringify({...previous,settings})});
    return settings;
  }));
  writes=task.catch(()=>{});
  applyOptions(await task);
  return token;
}
export async function observePublicCart(token,receive,fail){
  await ready;
  if(!cloud||!db||!validShare(token)){fail();return ()=>{};}
  return api.onSnapshot(shareRef(token),{includeMetadataChanges:true},snapshot=>{
    if(snapshot.metadata.fromCache)return;
    if(snapshot.exists())receive(snapshot.data());else fail();
  },fail);
}
export async function togglePublicCart(token,line,checked){
  if(!validShare(token))throw Error('Invalid list');
  await api.updateDoc(shareRef(token),{checked:checked?api.arrayUnion(line):api.arrayRemove(line)});
}

// Append to the latest week, including changes made on another device.
export async function appendToWeek(id,index,recipeId){
  if(cloud&&readOnly())throw Error('Connection required');
  if(!account.user||!/^week-\d{4}-\d{2}-\d{2}$/.test(id)||!Number.isInteger(index)||index<0||index>=14)throw Error('Invalid planner slot');
  function merge(state){
    const slots=Array.from({length:14},(_,i)=>[...(state?.slots?.[i]||[])]);
    const ids=Array.isArray(recipeId)?recipeId:[recipeId];
    const missing=ids.filter(id=>!slots[index].includes(id));
    const added=missing.length>0;
    slots[index].push(...missing);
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
let bookState,bookTask,bookPreparedAt=0,memberWarm;
function refreshCopies(){
  if(!cloud)return;
  syncLater();
  if(account.owner)catalog().catch(()=>{});
  warmMember();
}
// Prepare the notebook once, not on every visit. Keep the same mutable book
// object for its settings and collection writes.
export async function loadBook(rows){
  if(readOnly())return readBookState(rows);
  if(!account.user||!cloud||signedOut)throw Error('Cloud account required');
  if(bookState&&(!rows||Date.now()-bookPreparedAt<120000)){
    for(const row of rows||[])if(migratedMembership.has(row.id))row.inBook=migratedMembership.get(row.id);
    return bookState;
  }
  if(bookTask){
    await bookTask;
    return loadBook(rows);
  }
  const task=readBookState(rows);
  bookTask=task;
  try{
    const book=await task;
    if(rows)bookPreparedAt=Date.now();
    return book;
  }finally{if(bookTask===task)bookTask=null;}
}
function warmMember(){
  if(!cloud||readOnly()||signedOut||!account.user||!account.seeded)return Promise.resolve();
  if(memberWarm)return memberWarm;
  const task=catalog(true).then(rows=>loadBook(rows)).catch(()=>{});
  memberWarm=task;
  task.finally(()=>{if(memberWarm===task)memberWarm=null;});
  return task;
}
// Called by the router after authentication; all views share these requests.
export async function warmData(){
  await ready;
  if(account.error||signedOut)return;
  const notebook=warmMember();
  const rows=await catalog();
  if(readOnly())return;
  const {featured}=await import('./collections.js?v=variants55');
  await Promise.all([siteGroups(featured(rows)),notebook]);
}
async function readBookState(rows){
  if(cloud&&readOnly())return (await memberCache()).book||{title:'Mon carnet',groups:[],saved:[],font:'serif',color:'clay'};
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
  let data=(await api.getDocFromServer(ref)).data();
  // Upgrade once. Never expose a previously hidden card on an existing live link.
  if(rows && !layoutOf(data)){
    await api.runTransaction(db,async tx=>{
      const current=(await tx.get(ref)).data();
      if(layoutOf(current))return;
      const saved=new Set(current.saved);
      if(!current.active){
        for(const row of rows){
          if(isDraft(row)||row.privateInBook)continue;
          if(row.status==='published')saved.add(row.id);
          else if(!account.owner && mine(row)){
            tx.set(api.doc(ref,'entries',row.id),publicEntry(row));
            tx.update(recipeRef(row.id),{inBook:true});
          }
        }
      }
      tx.update(ref,{saved:[...saved,layout(current.color,false)]});
    });
    data=(await api.getDocFromServer(ref)).data();
    const entries=await api.getDocsFromServer(api.collection(ref,'entries'));
    const included=new Set(entries.docs.map(d=>d.id));
    for(const row of rows)if(mine(row)){row.inBook=included.has(row.id);migratedMembership.set(row.id,row.inBook);}
  }
  if(rows&&account.owner&&!privateGroups){
    const {featured}=await import('./collections.js?v=variants55');
    const defaults=await siteGroups(featured(rows.filter(r=>r.status==='published')));
    data=await api.runTransaction(db,async tx=>{
      const current=(await tx.get(ref)).data();
      const options=layoutOf(current);
      const before=JSON.stringify(current.saved);
      const saved=new Set(decodeBook(current).saved);
      for(const row of rows)if(row.status==='published'&&!row.privateInBook&&(!current.active||row.inBook))saved.add(row.id);
      const groups=decodeBook(current).groups;
      for(const group of options?.collectionsManaged?[]:defaults){
        const found=groups.find(g=>g.id===group.id||g.name===group.name);
        if(!found)groups.push({...group,site:true});
        else if(found.site)found.ids=[...new Set([...found.ids,...group.ids])];
      }
      const next=[...saved,{...options,adminCatalog:true,groups}];
      if(before===JSON.stringify(next))return current;
      tx.update(ref,{saved:next});
      return {...current,saved:next};
    });
  }
  if(rows&&plannerRef){
    const result=await storeCollections(ref,rows);
    data=result.data;
    privateGroups=result.groups;
  }
  if(rows&&account.owner&&layoutOf(data)?.collectionsPending){
    try{await syncCollections(ref,rows);}
    catch(error){console.warn('Collection index pending',error.code);}
  }
  if(rows)syncLater({rows,book:{...decodeBook(data),...(privateGroups?{groups:privateGroups}:{})}});
  const decoded={...decodeBook(data),...(privateGroups?{groups:privateGroups}:{}),ref,token};
  if(bookState)Object.assign(bookState,decoded);
  else bookState=decoded;
  watchBook(ref,token,data);
  return bookState;
}

// The public index accepts recipe IDs and one versioned presentation record.
// Keep this compatible with previously published books and their access rules.
const layout=(accent,shortcuts)=>({kind:'layout',version:2,accent,shortcuts});
const layoutOf=data=>data.saved.find(value=>value?.kind==='layout');
function cleanGroups(groups){
  return Array.isArray(groups)?groups.filter(g=>g&&typeof g.id==='string'&&typeof g.name==='string'&&Array.isArray(g.ids))
    .map(g=>({id:g.id,site:g.site===true,name:g.name.slice(0,60),ids:[...new Set(g.ids.filter(id=>typeof id==='string'))]})):[];
}
function publicCollectionProjection(groups,rows,book){
  if(!book.active)return [];
  const saved=new Set(book.saved.filter(id=>typeof id==='string'));
  const visible=new Set(rows.filter(r=>!isDraft(r)&&
    (r.status==='published'?saved.has(r.id):mine(r)&&r.inBook&&!r.privateInBook)).map(r=>r.id));
  return groups.filter(g=>g.site).map(g=>({...g,ids:g.ids.filter(id=>visible.has(id))}));
}
// The private basket already has an owner-only rule; keep collection metadata
// there alongside account preferences and atomically publish a filtered projection.
async function storeCollections(ref,rows,change,active){
  if(!plannerRef)throw Error('Private collections unavailable');
  const basket=api.doc(plannerRef,'basket');
  return api.runTransaction(db,async tx=>{
    const current=(await tx.get(ref)).data();
    const previous=JSON.parse((await tx.get(basket)).data()?.json||'{}');
    const stored=previous.settings?.collections;
    let groups=cleanGroups(Array.isArray(stored)?stored:layoutOf(current)?.groups);
    if(change){
      let {group,remove,membership}=change;
      const existing=groups.find(g=>g.id===group.id);
      if(membership){
        if(!existing)throw Error('Collection unavailable');
        const ids=new Set(existing.ids);
        if(membership.selected)ids.add(membership.id);else ids.delete(membership.id);
        group={...existing,ids:[...ids]};
      }
      groups=groups.filter(g=>g.id!==group.id);
      if(!remove)groups.unshift({...group,site:current.active?group.site===true:existing?.site===true});
      groups=cleanGroups(groups);
    }
    const next={...current,...(typeof active==='boolean'?{active}:{})};
    const options=layoutOf(current)||layout(current.color,false);
    const projection=publicCollectionProjection(groups,rows,next);
    const changed=JSON.stringify(options.groups||[])!==JSON.stringify(projection)||!Array.isArray(stored)||typeof active==='boolean'||!!change;
    if(changed){
      next.saved=[...current.saved.filter(id=>typeof id==='string'),{...options,kind:'layout',groups:projection,
        collectionsManaged:change?true:options.collectionsManaged===true,
        collectionsPending:account.owner===true}];
      tx.update(ref,{saved:next.saved,...(typeof active==='boolean'?{active}:{})});
    }
    if(!Array.isArray(stored)||change)tx.set(basket,{json:JSON.stringify({...previous,settings:{...previous.settings,collections:groups}})});
    return {data:next,groups};
  });
}
function decodeBook(data){
  const options=layoutOf(data);
  return {...data,intro:typeof options?.intro==='string'?options.intro.slice(0,160):'',
    font:['serif','sans','editorial','classic','humanist','mono'].includes(options?.typeface)?options.typeface:(data.font==='sans'?'sans':'serif'),
    layoutMode:'grid',corners:'round',
    color:typeof options?.accent==='string'?options.accent:data.color,
    groups:cleanGroups(options?.groups),
    shortcuts:options?.shortcuts===true,saved:data.saved.filter(id=>typeof id==='string')};
}
function publicEntry(record){
  const {name,category,summary,sections,photo}=record;
  const lines=key=>(sections[key]||[]).map(({text,kind})=>({text:String(text||''),kind:kind||'text'}));
  return {name,category,summary:summary||'',photo:photo||(!record.noPhoto?'assets/images/'+record.id+'.webp':''),
    portions:{label:record.portions||'',base:record.yield?.base||0,creatorName:publicName(record.creatorName)||currentName()},
    ingredients:lines('Ingrédients'),steps:lines('Préparation'),cooking:lines('Cuisson')};
}
export async function updateBook(settings){
  if(cloud&&readOnly())throw Error('Connection required');
  const book=bookState;
  if(!book)throw Error('No book');
  if('active' in settings){
    const rows=await catalog(true);
    const result=await storeCollections(book.ref,rows,null,settings.active);
    privateGroups=result.groups;
    book.groups=result.groups;
    if(account.owner)try{await syncCollections(book.ref,rows);}catch(error){console.warn('Collection index pending',error.code);}
  }
  else await api.runTransaction(db,async tx=>{
    const current=(await tx.get(book.ref)).data();
    const next={...decodeBook(current),...settings};
    const saved=current.saved.filter(id=>typeof id==='string');
    saved.push({...layoutOf(current),...layout(next.color,next.shortcuts),
      intro:next.intro??'',layoutMode:'grid',corners:'round',typeface:next.font,groups:decodeBook(current).groups});
    // The deployed rules restrict the legacy font field to serif/sans. Store the
    // richer typography in the existing layout record without broadening access.
    tx.update(book.ref,{title:next.title,font:['sans','humanist','mono'].includes(next.font)?'sans':'serif',saved});
  });
  Object.assign(book,settings);
  syncLater();
}
export async function siteGroups(fallback){
  if(!cloud)return fallback;
  if(readOnly())return await readCache('groups')||fallback;
  const remote=await groupsResource.get(async()=>{
    try{return (await api.getDocFromServer(collectionRef())).data()?.groups||null;}
    catch{return null;}
  },{stale:true});
  const visible=remote?.filter(g=>Array.isArray(g.ids));
  const groups=!remote||(!visible.length&&remote.some(g=>g.imported)&&!remote.some(g=>g.curated))?fallback:visible;
  void saveCache('groups',groups);
  return groups;
}
// The notebook is authoritative. A missing permission on the optional
// site index must never roll back a successful personal collection edit.
async function syncCollections(ref,rows){
  const ids=new Set(rows.filter(r=>r.status==='published'&&!isDraft(r)).map(r=>r.id));
  const registry=collectionRef();
  await api.runTransaction(db,async tx=>{
    const current=(await tx.get(ref)).data();
    const options=layoutOf(current);
    if(!options?.collectionsPending)return;
    const previous=(await tx.get(registry)).data()?.groups||[];
    const visible=(current.active?decodeBook(current).groups:[]).filter(g=>g.site)
      .map(g=>({id:g.id,name:g.name,ids:g.ids.filter(id=>ids.has(id))})).filter(g=>g.ids.length);
    tx.set(registry,{groups:[...previous.filter(g=>g.imported),{curated:true},...visible]});
    tx.update(ref,{saved:current.saved.map(value=>value?.kind==='layout'?{...options,collectionsPending:false}:value)});
  });
  groupsResource.clear();
  await siteGroups([]);
}
export async function saveGroup(book,group,remove,rows,membership){
  if(readOnly())throw Error('Connection required');
  const result=await storeCollections(book.ref,rows,{group,remove,membership});
  privateGroups=result.groups;
  book.groups=result.groups;
  syncLater();
  if(account.owner){
    try{await syncCollections(book.ref,rows);}
    catch(error){console.warn('Collection index pending',error.code);return false;}
  }
  return true;
}
export async function listFavorite(id,include){
  if(cloud&&readOnly())throw Error('Connection required');
  const update=include?api.arrayUnion(id):api.arrayRemove(id);
  await api.updateDoc(bookState.ref,{saved:update});
  bookState.saved=bookState.saved.filter(key=>key!==id);
  if(include)bookState.saved.push(id);
  syncLater();
}
function sharedRecipe(doc){
  const data=doc.data();
  if(!/^[a-z0-9-]+$/.test(doc.id))return null;
  const text=v=>typeof v==='string'?v:'';
  const lines=(values,kind)=>(Array.isArray(values)?values:[]).map(line=>({
    kind:line?.kind==='group'?'group':kind,text:text(line?.text??line)
  })).filter(line=>line.text);
  const sections={Ingrédients:lines(data.ingredients,'check'),Préparation:lines(data.steps,'step'),Cuisson:lines(data.cooking,'text'),Notes:[]};
  const portions=text(data.portions?.label??data.portions);
  const base=Number(data.portions?.base||portions.match(/^(\d+) personnes?$/)?.[1]);
  const photo=/^(assets\/images\/[a-z0-9-]+\.webp(?:\?v=\d+)?|data:image\/jpeg;base64,[A-Za-z0-9+/=]+)$/.test(text(data.photo))?data.photo:'';
  const category=text(data.category)||'Autres';
  const recipe={id:doc.id,creatorName:publicName(data.portions?.creatorName)||'Membre',name:text(data.name),category,categories:[category],summary:text(data.summary),managed:true,
    photo,noPhoto:!photo,portions,sections,status:'published',chef:'',source:'',addedAt:'',
    yield:Number.isInteger(base)&&base>0&&base<=100?{base,unit:'personne',plural:'personnes'}:null};
  return recipe.name&&!isDraft(recipe)?recipe:null;
}
export async function readBook(token){
  if(cloud&&readOnly())throw Error('Connection required');
  await ready;
  if(!cloud||!/^[-a-f0-9]{36}$/.test(token))throw Error('Invalid link');
  const ref=api.doc(db,'books',token);
  const data=(await api.getDocFromServer(ref)).data();
  if(!data?.active)throw Error('Not published');
  const book=decodeBook(data);
  const entries=(await api.getDocsFromServer(api.collection(ref,'entries'))).docs.map(sharedRecipe).filter(Boolean);
  const recipes=new Map(entries.map(r=>[r.id,r]));
  const ids=new Set(book.saved);
  if(ids.size)for(const recipe of await catalog()){
    if(ids.has(recipe.id)&&!isDraft(recipe))recipes.set(recipe.id,recipe);
  }
  return {...book,groups:book.groups.filter(g=>g.site).map(g=>({...g,ids:g.ids.filter(id=>recipes.has(id))})),recipes:[...recipes.values()]};
}

// Activity is deliberately separate from private preferences and planner data.
async function directoryName(){
  const {claims}=await auth.currentUser.getIdTokenResult();
  return claims.name||'';
}
let activityStarted=false;
export function trackActivity(){
  if(activityStarted||!account.user||!cloud||!api?.serverTimestamp)return;
  activityStarted=true;
  let last=0,busy=false;
  async function pulse(){
    if(busy||signedOut||document.hidden||readOnly()||Date.now()-last<110000)return;
    busy=true;
    try{
      const name=await directoryName();
      await api.setDoc(api.doc(db,'activity',account.user.uid),{name,seen:api.serverTimestamp()});
      last=Date.now();
    }catch{ /* Presence must not block a session. */ }
    finally{busy=false;}
  }
  pulse();
  document.addEventListener('visibilitychange',pulse);
  window.addEventListener('online',pulse);
  setInterval(pulse,120000);
}
export async function sendReport(text){
  if(!account.user||!cloud||readOnly()||signedOut)throw Error('Connection required');
  const message=text.trim();
  if(!message||message.length>1200)throw Error('Invalid report');
  await api.addDoc(api.collection(db,'reports'),{
    uid:account.user.uid,name:await directoryName(),message,
    page:location.pathname.slice(0,100),created:api.serverTimestamp(),resolved:false
  });
}
function checkAdmin(){
  if(!cloud||!account.owner||!account.user||signedOut||readOnly())throw Error('Admin required');
}
export async function adminRows(group){
  checkAdmin();
  if(!['activity','reports'].includes(group))throw Error('Unknown group');
  const snap=await api.getDocsFromServer(api.collection(db,group));
  return snap.docs.map(d=>({...d.data(),id:d.id}));
}
// Subscribe only to the same collections and queries allowed by the administrator rules.
export function watchAdmin(group,receive,fail){
  checkAdmin();
  if(!['activity','reports','submissions'].includes(group))throw Error('Unknown group');
  const collection=api.collection(db,group);
  const source=group==='submissions'?api.query(collection,api.where('status','==','pending')):collection;
  return api.onSnapshot(source,{includeMetadataChanges:true},snapshot=>{
    try{
      receive(snapshot.docs.map(doc=>{
        if(group!=='submissions')return {...doc.data(),id:doc.id};
        const {sourceId,status,version,recipe}=doc.data();
        return {key:doc.id,sourceId,status,version,recipe:readRecipe({id:sourceId,data:()=>recipe})};
      }),!snapshot.metadata.fromCache);
    }catch(error){fail(error);}
  },fail);
}
export async function resolveReport(id,resolved){
  checkAdmin();
  await api.updateDoc(api.doc(db,'reports',id),{resolved});
}


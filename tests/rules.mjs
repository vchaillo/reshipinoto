import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {Timestamp,serverTimestamp,writeBatch,collection,query,getDocs,where,getDoc,doc,setDoc,updateDoc,deleteDoc} from 'firebase/firestore';
const rules=readFileSync('firestore.rules','utf8').replace('REMPLACER_PAR_MON_UID','admin');
const env=await initializeTestEnvironment({projectId:'demo-reshipinoto',firestore:{rules}});
const [admin,writer,other]=['admin','writer','other'].map(uid=>env.authenticatedContext(uid).firestore());
const publicDb=env.unauthenticatedContext().firestore();
const id='recipe-'+crypto.randomUUID();
const ref=db=>doc(db,'recipes',id);
const recipe={id,name:'Soupe',ownerId:'writer',status:'private',category:'Entrées',sections:{Ingrédients:[],Préparation:[]}};
try{
  const planner=(db,uid='admin')=>collection(db,'users',uid,'planner');
  const data={json:'{"entries":[],"checked":[]}'};
  await assertSucceeds(setDoc(doc(planner(admin),'basket'),data));
  await assertSucceeds(setDoc(doc(planner(admin),'week-2026-12-14'),{json:'{}'}));
  await assertSucceeds(getDocs(planner(admin)));
  await assertFails(setDoc(doc(planner(admin),'bad'),data));
  await assertFails(setDoc(doc(planner(admin),'basket'),{json:123}));
  for(const db of [writer,other,publicDb]){
    await assertFails(getDocs(planner(db)));
    await assertFails(getDoc(doc(planner(db),'basket')));
    await assertFails(setDoc(doc(planner(db),'basket'),data));
    if(db!==writer)await assertFails(setDoc(doc(planner(db,'writer'),'basket'),data));
  }
  console.log('Private planner access passed');
  // Expiring shares expose only grocery labels; allow guest checks only on editable links.
  const share=key=>db=>doc(db,'cartShares',key);
  const ownerKey=key=>db=>doc(db,'cartShareOwners',key);
  async function createShare(editable){
    const key=crypto.randomUUID(),ref=share(key),ownerRef=ownerKey(key);
    const value={lines:['Pain','Lait'],checked:[],editable,createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+86400000)};
    await assertFails(setDoc(ref(publicDb),value));
    await assertFails(setDoc(ref(writer),value));
    const batch=writeBatch(writer);
    batch.set(ownerRef(writer),{uid:'writer'});
    batch.set(ref(writer),value);
    await assertSucceeds(batch.commit());
    return {key,ref,ownerRef};
  }
  const editable=await createShare(true),readonly=await createShare(false);
  for(const entry of [editable,readonly]){
    await assertSucceeds(getDoc(entry.ref(publicDb)));
    await assertFails(getDoc(entry.ownerRef(publicDb)));
    await assertFails(getDoc(entry.ownerRef(other)));
    await assertFails(getDocs(collection(publicDb,'cartShares')));
    await assertFails(getDocs(collection(other,'cartShareOwners')));
    await assertFails(updateDoc(entry.ref(publicDb),{lines:['Other']}));
    await assertFails(updateDoc(entry.ref(publicDb),{editable:true,expiresAt:Timestamp.fromMillis(Date.now()+86400000)}));
    await assertFails(updateDoc(entry.ref(publicDb),{checked:['Other']}));
    await assertFails(deleteDoc(entry.ref(other)));
  }
  await assertSucceeds(updateDoc(editable.ref(publicDb),{checked:['Pain']}));
  await assertSucceeds(updateDoc(editable.ref(other),{checked:[]}));
  await assertFails(updateDoc(readonly.ref(publicDb),{checked:['Pain']}));
  await assertFails(updateDoc(readonly.ref(other),{checked:['Pain']}));
  await env.withSecurityRulesDisabled(async context=>{
    await updateDoc(editable.ref(context.firestore()),{expiresAt:Timestamp.fromMillis(Date.now()-10000)});
  });
  await assertFails(getDoc(editable.ref(publicDb)));
  await assertFails(updateDoc(editable.ref(publicDb),{checked:['Pain']}));
  await assertSucceeds(getDoc(editable.ref(writer)));
  const revoke=writeBatch(writer);
  revoke.delete(editable.ref(writer));revoke.delete(editable.ownerRef(writer));
  await assertSucceeds(revoke.commit());
  console.log('Expiring cart sharing, guest checks and owner isolation passed');
  const own={...recipe,ownerId:'admin'};
  const profile={vegetarian:false,diet:'fish',allergies:'',intolerances:'',dislikes:'',saved:[]};
  await assertSucceeds(setDoc(doc(admin,'users','admin'),profile));
  await assertFails(updateDoc(doc(admin,'users','admin'),{diet:'unknown'}));
  await assertSucceeds(setDoc(doc(writer,'users','writer'),profile));
  await assertSucceeds(setDoc(doc(planner(writer,'writer'),'basket'),data));
  const privateRef=db=>doc(db,'users','writer','recipes',id);
  await assertSucceeds(setDoc(privateRef(writer),recipe));
  await assertFails(updateDoc(privateRef(writer),{status:'published'}));
  const proposal=db=>doc(db,'submissions','writer_'+id);
  const pending={sourceId:id,ownerId:'writer',status:'pending',recipe,version:crypto.randomUUID()};
  await assertFails(setDoc(proposal(other),pending));
  await assertSucceeds(setDoc(proposal(writer),pending));
  await assertFails(getDoc(proposal(other)));
  await assertFails(getDoc(proposal(publicDb)));
  await assertFails(updateDoc(proposal(writer),{status:'accepted'}));
  await assertSucceeds(getDocs(query(collection(admin,'submissions'),where('status','==','pending'))));
  await assertSucceeds(getDocs(query(collection(writer,'submissions'),where('ownerId','==','writer'))));
  await assertSucceeds(deleteDoc(proposal(writer)));
  await assertSucceeds(setDoc(proposal(writer),pending));
  await assertSucceeds(updateDoc(proposal(admin),{status:'rejected'}));
  await assertSucceeds(setDoc(proposal(writer),{...pending,version:crypto.randomUUID()}));
  await assertSucceeds(updateDoc(proposal(admin),{status:'accepted'}));
  await assertFails(setDoc(proposal(writer),pending));
  await assertFails(setDoc(doc(writer,'system','collections'),{groups:[]}));
  await assertSucceeds(setDoc(doc(admin,'system','collections'),{groups:[]}));
  await assertSucceeds(getDoc(doc(publicDb,'system','collections')));
  const token=crypto.randomUUID();
  const book=db=>doc(db,'books',token);
  const items=db=>collection(book(db),'entries');
  const batch=writeBatch(writer);
  batch.set(doc(writer,'users','writer','books','main'),{token});
  batch.set(doc(writer,'bookKeys',token),{uid:'writer'});
  batch.set(book(writer),{active:false,title:'Notebook',font:'serif',color:'sage',saved:[]});
  await assertSucceeds(batch.commit());
  const item={name:'Soup',ingredients:['Water'],steps:['Heat']};
  await assertSucceeds(setDoc(doc(items(writer),id),item));
  await assertFails(updateDoc(doc(items(writer),id),{notes:'Private'}));
  for(const db of [admin,other,publicDb]){
    await assertFails(getDoc(doc(db,'users','writer')));
    await assertFails(getDoc(privateRef(db)));
    await assertFails(setDoc(privateRef(db),recipe));
    await assertFails(getDoc(book(db)));
    await assertFails(getDocs(items(db)));
  }
  await assertSucceeds(updateDoc(book(writer),{active:true}));
  for(const db of [publicDb,other]){
    await assertSucceeds(getDoc(book(db)));
    await assertSucceeds(getDocs(items(db)));
    await assertFails(getDocs(collection(db,'books')));
    await assertFails(getDoc(doc(db,'bookKeys',token)));
    await assertFails(updateDoc(book(db),{title:'Changed'}));
    await assertFails(setDoc(doc(items(db),id),item));
    await assertFails(deleteDoc(doc(items(db),id)));
  }
  await assertSucceeds(updateDoc(book(writer),{active:false}));
  await assertFails(getDocs(items(publicDb)));
  await assertFails(getDoc(doc(items(publicDb),id)));
  console.log('Private notebooks, read-only sharing and unpublishing passed');
  await assertSucceeds(getDoc(doc(admin,'system','owner')));
  await assertSucceeds(setDoc(ref(admin),own));
  for(const db of [writer,other,publicDb]){
    await assertFails(getDoc(doc(db,'system','owner')));
    await assertFails(getDoc(doc(db,'users','admin')));
    await assertFails(getDoc(ref(db)));
    await assertFails(setDoc(doc(db,'recipes','new'),{...recipe,id:'new'}));
    await assertFails(updateDoc(ref(db),{status:'published'}));
    await assertFails(deleteDoc(ref(db)));
  }
  await assertSucceeds(updateDoc(ref(admin),{status:'published'}));
  await assertSucceeds(getDocs(query(collection(publicDb,'recipes'),where('status','==','published'))));
  await assertFails(getDocs(collection(publicDb,'recipes')));
  await assertSucceeds(updateDoc(ref(admin),{status:'private'}));
  await assertFails(getDoc(ref(publicDb)));
  await assertSucceeds(deleteDoc(ref(admin)));
  await assertFails(setDoc(ref(writer),recipe));
  console.log('Admin-only writes, diets and public reads passed');
  const actor=env.authenticatedContext('actor',{name:'Alice'}).firestore();
  const presence={name:'Alice',seen:serverTimestamp()};
  await assertSucceeds(setDoc(doc(actor,'activity/actor'),presence));
  await assertFails(setDoc(doc(actor,'activity/other'),presence));
  await assertFails(setDoc(doc(actor,'activity/actor'),{...presence,name:'Other'}));
  const report={uid:'actor',name:'Alice',page:'/panier/',message:'Test',created:serverTimestamp(),resolved:false};
  await assertSucceeds(setDoc(doc(actor,'reports/example'),report));
  await assertFails(setDoc(doc(publicDb,'reports/anon'),report));
  await assertFails(setDoc(doc(actor,'reports/other'),{...report,uid:'other'}));
  for(const name of ['reports','activity']){
    await assertFails(getDocs(collection(actor,name)));
    await assertFails(getDocs(collection(other,name)));
    await assertFails(getDocs(collection(publicDb,name)));
    await assertSucceeds(getDocs(collection(admin,name)));
  }
  await assertFails(getDoc(doc(actor,'reports/example')));
  await assertFails(updateDoc(doc(actor,'reports/example'),{resolved:true}));
  await assertFails(updateDoc(doc(admin,'reports/example'),{message:'Changed'}));
  await assertSucceeds(updateDoc(doc(admin,'reports/example'),{resolved:true}));
  console.log('Private activity and report rules passed');
}finally{await env.cleanup();}



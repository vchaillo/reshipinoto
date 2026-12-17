import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {collection,query,getDocs,where,getDoc,doc,setDoc,updateDoc,deleteDoc} from 'firebase/firestore';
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
    await assertFails(setDoc(doc(planner(db,'writer'),'basket'),data));
  }
  console.log('Private planner access passed');
  const own={...recipe,ownerId:'admin'};
  const profile={vegetarian:false,diet:'fish',allergies:'',intolerances:'',dislikes:'',saved:[]};
  await assertSucceeds(setDoc(doc(admin,'users','admin'),profile));
  await assertFails(updateDoc(doc(admin,'users','admin'),{diet:'unknown'}));
  await assertFails(setDoc(doc(writer,'users','writer'),profile));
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
}finally{await env.cleanup();}

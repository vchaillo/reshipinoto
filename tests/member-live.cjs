const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const raw=fs.readFileSync('assets/js/account.js','utf8');
const source=raw.replace(/^import .*$/gm,'').replace(/\bexport (?=(?:async )?(?:function|const|let|class)\b)/g,'').replace("import(base+name+'.js')","Promise.resolve(fake[name])");
const clone=v=>v===undefined?undefined:structuredClone(v);
const db={ 'system/catalog':{}, 'system/collections':{groups:[{imported:'entremets-chocolat-clementine'},{imported:'okonomiyaki'}]}, 'users/alice':{diet:'all',vegetarian:false,allergies:'',intolerances:'',dislikes:'',saved:[]},'users/alice/books/main':{token:'token'},'books/token':{title:'Original',color:'clay',font:'serif',active:false,saved:[{kind:'layout',groups:[]}]},'users/alice/planner/basket':{json:JSON.stringify({entries:[],settings:{theme:'light',view:'grid'}})}};
const row={id:'recipe-test',ownerId:'alice',status:'incomplete',name:'Initial',category:'Plats',sections:{Ingrédients:[],Préparation:[],Cuisson:[],Notes:[]}};
db['users/alice/recipes/recipe-test']=row;
const listeners=[];
const doc=(...params)=>params.filter(v=>typeof v==='string').join('/');
const metadata={fromCache:false,hasPendingWrites:false};
const snap=path=>({id:path.split('/').at(-1),data:()=>clone(db[path]),metadata,exists:()=>db[path]!==undefined});
function querySnap(source){const {path,filters=[]}=typeof source==='string'?{path:source}:source;return {metadata,docs:Object.keys(db).filter(k=>k.startsWith(path+'/')&&!k.slice(path.length+1).includes('/')&&filters.every(({key,op,value})=>op==='=='?db[k][key]===value:op==='in'?value.includes(db[k][key]):true)).map(snap)}}
function receive(ref){return typeof ref==='string'&&ref.split('/').length%2===0?snap(ref):querySnap(ref)}
function notify(){for(const l of [...listeners])l.next(receive(l.ref))}
function update(path,patch){const prev=db[path]||{};for(const [k,v] of Object.entries(patch)){prev[k]=v&&v.add?[...new Set([...(prev[k]||[]),...v.add])]:v&&v.remove?(prev[k]||[]).filter(x=>!v.remove.includes(x)):clone(v);}db[path]=prev}
const api={doc,collection:doc,getFirestore:()=>({}),query:(path,...filters)=>({path,filters}),where:(key,op,value)=>({key,op,value}),getDocFromServer:async path=>{if(['system/owner','system/forbidden'].includes(path))throw {code:'permission-denied'};return snap(path)},getDocsFromServer:async ref=>querySnap(ref),onSnapshot:(ref,opts,next)=>{const entry={ref,next};listeners.push(entry);setTimeout(()=>next(receive(ref)),1);return ()=>listeners.splice(listeners.indexOf(entry),1)},runTransaction:async(_,fn)=>{const result=await fn({get:async p=>snap(p),set:(p,v)=>{db[p]=clone(v)},update,delete:p=>delete db[p]});notify();return result},updateDoc:async(p,v)=>{update(p,v);notify()},arrayUnion:(...add)=>({add}),arrayRemove:(...remove)=>({remove}),setDoc:async(p,v)=>{db[p]=clone(v)},serverTimestamp:()=>new Date()};
class CE extends Event{constructor(name,o){super(name);this.detail=o?.detail}}
const win=new EventTarget();
win.document={};const themes=[];win.setAccountTheme=v=>themes.push(v);win.getAccountTheme=()=> 'light';
const auth={currentUser:{uid:'alice',displayName:'Alice',getIdTokenResult:async()=>({claims:{name:'Alice'}})},authStateReady:async()=>{}};
const cache=new Map();
const context={window:win,document:Object.assign(new EventTarget(),{hidden:false,getElementById:()=>null}),localStorage:{getItem:()=>null,removeItem(){},setItem(){}},navigator:{onLine:true},firebaseConfig:{},fake:{app:{initializeApp:()=>({})},auth:{getAuth:()=>auth,onAuthStateChanged(){}},firestore:api},readCache:async k=>cache.get(k),saveCache:async(k,v)=>cache.set(k,v),clearMember:async()=>{},readOnly:()=>false,markOffline:()=>{},shoppingList:()=>[],localRecipes:()=>[],chefFor:()=>'',console,crypto:globalThis.crypto,CustomEvent:CE,Event,setTimeout,clearTimeout,setInterval:()=>0,location:{pathname:'/'},fetch:async()=>({ok:true,json:async()=>[]}),structuredClone};
vm.createContext(context);
vm.runInContext(source+'\nglobalThis.testAPI={ready,account,profile,catalog,loadBook,updateBook,saveProfile,saveOptions,saveGroup,storeCollections,stopMemberLive};',context);
const tick=()=>new Promise(r=>setTimeout(r,25));
(async()=>{
 const t=context.testAPI;
 await t.ready;await tick();assert.equal(t.account.user.uid,'alice');assert.equal(themes.at(-1),'light');
 const book=await t.loadBook();await tick();
 const events=[];win.addEventListener('member-update',e=>events.push(e.detail));
 assert.equal((await t.catalog(true))[0].name,'Initial');
 db['users/alice/recipes/recipe-test']={...row,name:'Changed'};notify();await tick();assert.equal((await t.catalog(true))[0].name,'Changed');assert(events.includes('recipes'));
 delete db['users/alice/recipes/recipe-test'];notify();await tick();assert.equal((await t.catalog(true)).length,0);
 db['books/token']={...db['books/token'],title:'Remote title',saved:[{kind:'layout',typeface:'classic',groups:[]}]};notify();await tick();assert.equal(book.title,'Remote title');assert.equal(book.font,'classic');
 await t.updateBook({font:'mono'});assert.equal(db['books/token'].font,'sans');assert.equal(db['books/token'].saved[0].typeface,'mono');
 db['users/alice/planner/basket']={json:JSON.stringify({entries:[],settings:{theme:'dark',view:'list'}})};notify();await tick();assert.equal(themes.at(-1),'dark');assert.equal(t.account.view,'list');
 await t.saveOptions({theme:'system'});assert.equal(JSON.parse(db['users/alice/planner/basket'].json).settings.theme,'system');
 db['users/alice'].saved=['other'];notify();await tick();assert.equal(t.profile.saved[0],'other');
 // Simulate a remote write that has not reached this device yet.
 db['users/alice'].saved.push('remote');await t.saveProfile({saved:['other','mine']});assert.deepEqual([...db['users/alice'].saved].sort(),['mine','other','remote']);
 // Legacy collection metadata is migrated out of the visitor-readable book.
 const complete={...row,id:'recipe-ready',status:'private',inBook:true,sections:{Ingrédients:[{kind:'check',text:'1 egg'}],Préparation:[{kind:'step',text:'Cook'}]}};
 const publicGroup={id:'g1',name:'Public',site:true,ids:[row.id,complete.id]};
 const privateGroup={id:'g2',name:'Private secret',site:false,ids:[row.id]};
 db['books/token'].active=true;
 db['books/token'].saved=[{kind:'layout',groups:[publicGroup,privateGroup]}];
 const basket=JSON.parse(db['users/alice/planner/basket'].json);
 delete basket.settings.collections;
 db['users/alice/planner/basket'].json=JSON.stringify(basket);
 const migrate=await t.storeCollections('books/token',[row,complete]);
 assert.equal(migrate.groups.length,2);
 assert.equal(JSON.stringify(db['books/token']).includes('Private secret'),false);
 assert.equal(JSON.stringify(db['books/token']).includes(row.id),false);
 assert.equal(db['books/token'].saved[0].groups[0].ids[0],complete.id);
 assert.equal(JSON.parse(db['users/alice/planner/basket'].json).settings.collections[0].ids.length,2);
 await t.saveOptions({theme:'dark'});
 assert.equal(JSON.parse(db['users/alice/planner/basket'].json).settings.collections.length,2);
 await t.storeCollections('books/token',[row,complete],null,false);
 assert.equal(db['books/token'].saved[0].groups.length,0);
 await t.storeCollections('books/token',[row,complete],{group:{id:'g3',name:'New',site:true,ids:[row.id]},remove:false});
 assert.equal(JSON.parse(db['users/alice/planner/basket'].json).settings.collections.find(g=>g.id==='g3').site,false);
 console.log('PASS remote create/update/delete, book font/title, theme and view, atomic favorite merge, private collections and filtered publication');
 t.stopMemberLive();process.exit(0);
})().catch(err=>{console.error(err);process.exit(1)});

// Keep structured data separate from the service worker's public asset cache.
const namespace='reshipinoto:'+new URL('../../',import.meta.url).pathname;
let connection;
function database(){
  return connection??=new Promise((resolve,reject)=>{
    const request=indexedDB.open(namespace,1);
    request.onupgradeneeded=()=>request.result.createObjectStore('snapshots');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
async function run(mode,action){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('snapshots',mode);
    const request=action(tx.objectStore('snapshots'));
    tx.oncomplete=()=>resolve(request?.result);
    tx.onabort=()=>reject(tx.error);
  });
}
export const readCache=key=>run('readonly',store=>store.get(key)).catch(()=>undefined);
export async function saveCache(key,value){
  try{
    await run('readwrite',store=>store.put(value,key));
    window.dispatchEvent(new Event('offline-data'));
  }catch{window.dispatchEvent(new Event('offline-storage-error'));}
}
export async function clearMember(){
  await run('readwrite',store=>store.delete('member')).catch(()=>{});
}
export function readOnly(){
  return typeof navigator!=='undefined'&&(navigator.onLine===false||document.documentElement?.classList.contains('offline-mode'));
}
export function markOffline(){
  document.documentElement.classList.add('offline-mode');
  window.dispatchEvent(new Event('offline-data'));
}
export function install(root){
  const html=document.documentElement;
  let problem=false,ready=false,partial=false;
  async function paint(){
    const node=document.getElementById('offline-info');
    if(!node)return;
    const {ready:loaded,account}=await import('./account.js?v=variants55');
    await loaded;
    const [catalog,saved]=await Promise.all([readCache('catalog'),account.user?readCache('member'):null]);
    const member=saved&&saved.uid===account.user?.uid?saved:null;
    const size=member&&catalog?member.rows.length+catalog.rows.filter(r=>member.owner||member.saved.includes(r.id)).length:0;
    const date=catalog?new Date(catalog.time).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}):'';
    const count=catalog?.rows.length;
    node.textContent=problem?'Stockage hors ligne indisponible sur cet appareil.':
      !catalog||!ready||(account.user&&!member)?(readOnly()?'Copie hors ligne incomplète. Reconnecte-toi pour la préparer.':'Préparation de la lecture hors ligne…'):
      (partial?'Téléchargement incomplet':'Disponible hors ligne')+' · '+count+' recettes'+
      (member?' · Carnet : '+size+' fiches':'')+' · '+date;
  }
  const banner=document.createElement('div');
  banner.className='offline-banner';
  banner.setAttribute('role','status');
  banner.textContent='Hors ligne · Lecture seule';
  document.body.prepend(banner);
  function refresh(){
    if(!navigator.onLine){
      html.classList.add('offline-mode');
      banner.textContent='Hors ligne · Lecture seule';
    }
    // Never close an open editor and lose unsaved changes on a connection drop.
    paint();
  }
  refresh();
  window.addEventListener('offline',refresh);
  window.addEventListener('online',()=>{
    banner.innerHTML='Connexion rétablie · <button type="button">Actualiser</button>';
    banner.querySelector('button').onclick=()=>location.reload();
  });
  window.addEventListener('offline-data',paint);
  window.addEventListener('routechange',paint);
  window.addEventListener('offline-storage-error',()=>{problem=true;paint();});
  if(!('serviceWorker' in navigator)){problem=true;paint();return;}
  navigator.serviceWorker.addEventListener('message',e=>{
    if(e.data?.type==='offline-ready'){
      ready=true;partial=e.data.partial;paint();
    }
  });
  // Avoid competing with the initial route for bandwidth on a cold launch.
  const register=()=>navigator.serviceWorker.register(new URL('sw.js',root),{scope:root.href,updateViaCache:'none'})
    .then(()=>navigator.serviceWorker.ready)
    .then(reg=>reg.active.postMessage('offline-status'))
    .catch(()=>{problem=true;paint();});
  let registrationStarted=false;
  const start=()=>{if(!registrationStarted){registrationStarted=true;register();}};
  // A fallback also covers an error or an offline-only route.
  const fallback=setTimeout(start,3500);
  window.addEventListener('route-rendered',()=>{clearTimeout(fallback);setTimeout(start,150);},{once:true});
  window.addEventListener('route-rendered',paint);
}


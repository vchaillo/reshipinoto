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
    const [catalog,member]=await Promise.all([readCache('catalog'),readCache('member')]);
    const date=catalog?new Date(catalog.time).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}):'';
    const count=catalog?.rows.length;
    node.textContent=problem?'Stockage hors ligne indisponible sur cet appareil.':
      !catalog||!ready?(readOnly()?'Copie hors ligne incomplète. Reconnecte-toi pour la préparer.':'Préparation de la lecture hors ligne…'):
      (partial?'Téléchargement incomplet':'Disponible hors ligne')+' · '+count+' recettes'+
      (member?' · Carnet : '+member.rows.length+' fiches':'')+' · '+date;
  }
  const banner=document.createElement('div');
  banner.className='offline-banner';
  banner.setAttribute('role','status');
  banner.textContent='Hors ligne · Lecture seule';
  document.body.prepend(banner);
  function refresh(){
    html.classList.toggle('offline-mode',!navigator.onLine);
    for(const modal of document.querySelectorAll('dialog[open]:not(#meal-picker):not(#cook)'))if(!navigator.onLine)modal.close();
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
  navigator.serviceWorker.register(new URL('sw.js',root),{scope:root.href,updateViaCache:'none'})
    .then(()=>navigator.serviceWorker.ready)
    .then(reg=>reg.active.postMessage('offline-status'))
    .catch(()=>{problem=true;paint();});
  window.addEventListener('route-rendered',paint);
}

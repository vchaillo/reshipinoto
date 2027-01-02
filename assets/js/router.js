window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();window.installOffer=event;});
import {install,readOnly} from './offline.js?v=variants55';
const root=new URL('../../',import.meta.url);
const pages=new Map(Object.entries({
  missing:'missing',home:'app',menu:'week',panier:'shopping',courses:'public-cart',connexion:'profile',profil:'profile',carnet:'ideas',importer:'ideas',
  admin:'admin',apprendre:'school',monde:'world',techniques:'techniques',dictionnaire:'dictionary',saisons:'seasons',nutrition:'learn',nutriments:'learn',
  assiette:'learn',etiquettes:'learn'
}));
const aliases={index:'',semaine:'menu',idees:'importer'};
const modules=new Map();
const load=name=>{
  const file=pages.get(name);
  if(!modules.has(file)){
    const task=import('./'+file+'.js?v='+(["missing","app","week","shopping","public-cart","profile","ideas","admin","school","world","seasons"].includes(file)?'variants55':[].includes(file)?'gorg53':'compat1'));
    modules.set(file,task);
    task.catch(()=>{if(modules.get(file)===task)modules.delete(file);});
  }
  return modules.get(file);
};
const accountModule=()=>import('./account.js?v=variants55');
const idle=callback=>window.requestIdleCallback?requestIdleCallback(callback,{timeout:1000}):setTimeout(callback,80);
const budget=()=>!navigator.connection?.saveData&&!['slow-2g','2g'].includes(navigator.connection?.effectiveType);
let warming;
function warm(){
  if(warming)return warming;
  const task=accountModule().then(async m=>{
    await m.ready;
    if(!budget())return;
    // The primary routes share the same catalog and planner state.
    await Promise.allSettled([
      m.warmData?.(),
      ...['home','profil',...(m.account.user?['carnet','menu','panier']:[])].map(load)
    ]);
  }).catch(()=>{});
  warming=task;
  task.finally(()=>{if(warming===task)warming=null;});
  return task;
}
function warmGuides(){
  if(!budget())return;
  const guides=['apprendre','monde','techniques','dictionnaire','saisons','nutrition'];
  // Yield between secondary modules rather than competing with the first view.
  function next(){if(guides.length)load(guides.shift()).catch(()=>{}).finally(()=>idle(next));}
  idle(next);
}
const base=document.querySelector('base');
base.href=root.href;
let current,controller,progress,outlet;
function identify(url){
  if(url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return;
  const slug=url.pathname.slice(root.pathname.length).replace(/\/index\.html$|\/$|\.html$/,'');
  const name=Object.prototype.hasOwnProperty.call(aliases,slug)?aliases[slug]:slug;
  if(name==='importer'){
    const target=new URL('carnet/',root);
    target.search=url.search;
    target.searchParams.set('new','1');
    return identify(target);
  }
  if(!pages.has(name||'home')){
    return {name:'missing',path:url.pathname,key:url.pathname+url.search,href:url.pathname+url.search+url.hash};
  }
  const path=root.pathname+(name?name+'/':'');
  return {name:name||'home',path,key:path+url.search,href:path+url.search+url.hash};
}
function activeLinks(){
  window.dispatchEvent(new Event('routechange'));
  for(const a of document.querySelectorAll('.masthead nav a,.footer nav a')){
    if(a.pathname===location.pathname)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
}
function failure(error){
  console.error(error);
  if(window.reshipinotoStartupFailure){window.reshipinotoStartupFailure(error);return;}
  const target=outlet||document.body;
  target.innerHTML='<main class="shell catalog"><p>Cette page n’a pas pu être chargée.</p><button class="filter">Réessayer</button></main>';
  target.querySelector('button').onclick=()=>location.reload();
}
async function render(route, direction=0){
  controller?.abort();
  const next=controller=new AbortController();
  const {signal}=next;
  current=route.key;
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
  progress.hidden=true;
  const wait=setTimeout(()=>{if(!signal.aborted)progress.hidden=false;},240);
  signal.addEventListener('abort',()=>clearTimeout(wait),{once:true});
  outlet.inert=true;
  activeLinks();
  try{
    const reading=route.name==='carnet' && new URLSearchParams(location.search).get('book');
    if(!reading && ['connexion','profil','menu','panier','importer','carnet'].includes(route.name)){
      const {account,ready}=await import('./account.js?v=variants55');
      await ready;
      if(signal.aborted)return;
      if(!account.user&&route.name!=='connexion')return navigate('connexion/',true);
      if((account.user&&route.name==='connexion')||(route.name==='importer'&&!account.owner))return navigate('profil/',true);
    }
    if(readOnly()&&(reading||['menu','panier','importer'].includes(route.name))){
      outlet.innerHTML='<main class="shell book"><h1>Connexion nécessaire</h1><p>Cette rubrique nécessite Internet.</p><a class="filter" href="./">Mes recettes hors ligne</a></main>';
      return;
    }
    const ownReader=route.name==='carnet'&&!reading&&new URLSearchParams(location.search).get('preview')==='1';
    const view=reading||ownReader?'home':route.name;
    const {mount}=await load(view);
    if(signal.aborted)return;
    const template=document.getElementById('view-'+view);
    document.title=template.dataset.title;
    document.querySelector('meta[name=description]').content=template.dataset.description;
    for(const style of document.querySelectorAll('link[data-pages]')){
      style.media=style.dataset.pages.split(' ').includes(view)?'all':'not all';
    }
    outlet.replaceChildren(document.importNode(template.content,true));
    window.scrollTo({top:0,behavior:'instant'});
    const main=document.getElementById('main');
    main.tabIndex=-1;
    await mount(signal,navigate,reading||null,ownReader);
    if(signal.aborted)return;
    outlet.inert=false;
    if(!document.querySelector('dialog[open]'))main.focus({preventScroll:true});
    window.dispatchEvent(new Event('route-rendered'));
    // Animate the incoming view without delaying navigation or moving the fixed dock.
    if(!direction && !document.documentElement.classList.contains('launching') &&
       main.animate && matchMedia('(prefers-reduced-motion: no-preference)').matches){
      const entrance=main.animate([{opacity:.3,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
        {duration:270,easing:'cubic-bezier(.2,.8,.2,1)'});
      signal.addEventListener('abort',()=>entrance.cancel(),{once:true});
    }
    // Keep chapter arrows stationary while the new chapter slides into place.
    if(direction && window.matchMedia('(prefers-reduced-motion: no-preference)').matches){
      const targets=main.querySelectorAll('.chapter-title h2, .tabs, .lead p, article, .next');
      const animations=[...targets].filter(node=>node.getClientRects().length && node.animate).map(node=>node.animate([
        {transform:'translateX('+direction*24+'px)',opacity:.25},
        {transform:'translateX(0)',opacity:1}
      ],{duration:320,easing:'cubic-bezier(.22,.75,.22,1)'}));
      signal.addEventListener('abort',()=>animations.forEach(animation=>animation.cancel()),{once:true});
    }
    if(route.name==='home'&&location.hash==='#recettes')document.getElementById('recettes')?.scrollIntoView();
  }catch(error){
    if(!signal.aborted)failure(error);
  }finally{
    clearTimeout(wait);
    if(!signal.aborted){progress.hidden=true;outlet.inert=false;idle(warm);}
  }
}
function navigate(href,replace=false,direction=0){
  const url=new URL(href,root);
  const route=identify(url);
  if(!route)return;
  const oldURL=location.href;
  history[replace?'replaceState':'pushState'](null,'',route.href);
  if(current!==route.key)return render(route,direction);
  if(oldURL!==location.href)window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:location.href}));
  else window.scrollTo({top:0,behavior:'smooth'});
}
function internal(event){
  const a=event.target.closest?.('a[href]');
  if(!a||a.hasAttribute('download')||a.target&&a.target!=='_self')return;
  const raw=a.getAttribute('href');
  if(!raw||raw.startsWith('#'))return;
  return identify(new URL(a.href));
}
async function boot(){
  // Clean URLs and older bookmarks enter through small static GitHub Pages files.
  const route=identify(new URL(location.href));
  history.replaceState(null,'',route.href);
  if(!document.getElementById('outlet')){
    const response=await fetch(new URL('index.html?v=variants55',root));
    if(!response.ok)throw Error('Missing application shell');
    const shell=new DOMParser().parseFromString(await response.text(),'text/html');
    for(const node of shell.head.querySelectorAll('meta[name=description],link:not([rel=manifest]):not([rel=apple-touch-icon])')){
      if(node.getAttribute('href')?.startsWith('assets/css/styles.css'))continue;
      document.head.append(document.importNode(node,true));
    }
    // The splash screen is only initialized by the main document.
    shell.getElementById('launch-screen')?.remove();
    document.body.replaceChildren(...Array.from(shell.body.children,node=>document.importNode(node,true)));
  }
  document.addEventListener('error',event=>{
    const img=event.target;
    if(!(img instanceof HTMLImageElement)||!img.matches('.card-photo img,.record-photo img,#recipe .recipe-header img,#meal-courses img,#season-carousel img,#month-cards img,.course img,.random-photo img,.planned-course img,.global-search-photo img'))return;
    if(img.classList.contains('notebook-cover')||/\/recipe-notebook\.webp(?:\?|$)/.test(img.src))return;
    img.classList.add('notebook-cover');
    img.alt='';
    img.src='assets/images/recipe-notebook.webp?v=2';
  },true);
  let authTransition=false;
  try{authTransition=sessionStorage.getItem('reshipinoto.auth-transition')==='1';sessionStorage.removeItem('reshipinoto.auth-transition');}catch{}
  if(authTransition){
    const overlay=document.createElement('div');
    overlay.className='auth-progress auth-transition';
    overlay.setAttribute('role','status');
    overlay.innerHTML='<span class="brand-icon" aria-hidden="true"></span><span class="auth-spinner" aria-hidden="true"></span><h2>Connexion en cours…</h2><p>Ton carnet se prépare.</p>';
    document.body.append(overlay);
    const finish=()=>overlay.remove();
    window.addEventListener('route-rendered',finish,{once:true});
    window.addEventListener('startup-ready',finish,{once:true});
    setTimeout(finish,15000);
  }
  install(root);
  progress=document.getElementById('route-progress');
  outlet=document.getElementById('outlet');
  import('./navigation.js?v=variants55').then(activeLinks).catch(console.error);
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const anchor=event.target.closest?.('a[href]');
    if(anchor?.getAttribute('href')?.startsWith('#recette/')){
      event.preventDefault();
      location.hash=anchor.getAttribute('href');
      return;
    }
    if(anchor?.classList.contains('skip')){
      event.preventDefault();
      document.getElementById('main')?.focus();
      return;
    }
    const target=internal(event);
    if(!target||target.name==='missing')return;
    event.preventDefault();
    const chapter=anchor?.closest('.nutrition-guide');
    const direction=chapter && anchor.matches('.chapter-back') ? -1 :
      chapter && anchor.matches('.chapter-forward,.next') ? 1 : 0;
    navigate(target.href,false,direction);
  });
  for(const name of ['pointerover','focusin','pointerdown'])document.addEventListener(name,event=>{
    const route=internal(event);
    if(route&&route.name!=='missing'&&route.key!==current){
      load(route.name).catch(()=>{});
      if(['home','carnet','menu','panier','profil'].includes(route.name))warm();
    }
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)idle(warm);});
  window.addEventListener('popstate',()=>{
    const route=identify(new URL(location.href));
    if(route&&route.key!==current)render(route);
  });
  if(document.documentElement.classList.contains('launching'))document.documentElement.classList.add('warming');
  const start=performance.now();
  const preparing=warm();
  // On launch, allow a small head start but never delay the first useful view
  // solely because a speculative request is slow.
  const first=render(route);
  await first;
  if(document.documentElement.classList.contains('launching')){
    await Promise.race([preparing,new Promise(resolve=>setTimeout(resolve,Math.max(0,2400-(performance.now()-start))))]);
  }
  document.documentElement.classList.remove('warming');
  window.dispatchEvent(new Event('startup-ready'));
  warmGuides();
}
boot().catch(failure);


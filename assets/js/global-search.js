import {catalog} from './account.js?v=variants55';
import {icon} from './ink.js?v=compat1';
import {cover,escape} from './recipe-view.js?v=variants55';
import {prepareSheet,dismissSheet} from './dialogs.js?v=compat1';
import {bindSearchClear,searchIndex,searchMatches} from './search-control.js?v=compat1';

export function installGlobalSearch(){
  const dialog=document.createElement('dialog');
  dialog.id='global-search';
  dialog.className='book-dialog global-search';
  dialog.setAttribute('aria-labelledby','global-search-title');
  prepareSheet(dialog);
  dialog.innerHTML=`<header><h2 id="global-search-title">Rechercher une recette</h2><button type="button" aria-label="Fermer">${icon('close')}</button></header>
    <div class="search">${icon('search')}<input type="search" aria-label="Recette, chef ou ingrédient" placeholder="Recette, chef, ingrédient…" autocomplete="off" enterkeyhint="search" autofocus></div>
    <p class="search-status" role="status" aria-live="polite"></p><div class="global-search-results"></div>`;
  document.body.append(dialog);
  const input=dialog.querySelector('input'),status=dialog.querySelector('[role=status]'),results=dialog.querySelector('.global-search-results');
  bindSearchClear(input);
  let rows=[],index=[],loading=false,failed=false,sequence=0,trigger;
  function paint(){
    if(!dialog.open)return;
    const query=input.value.trim();
    const matches=query?searchMatches(index,query):rows.slice().sort((a,b)=>String(b.addedAt||'').localeCompare(String(a.addedAt||''))).slice(0,6);
    status.textContent=loading?'Chargement des recettes…':failed?'Recherche indisponible. Réessaie dans un instant.':query?matches.length+' recette'+(matches.length===1?'':'s'):matches.length?'Recettes récentes':'Aucune recette disponible';
    results.innerHTML=matches.map(r=>`<a href="./#recette/${encodeURIComponent(r.id)}" class="global-search-result"><span class="global-search-photo">${cover(r,true)}</span><span class="global-search-copy"><strong>${escape(r.name)}</strong><small>${escape(r.category||'Autres')}${r.chef?' · '+escape(r.chef):''}</small></span>${icon('next')}</a>`).join('');
  }
  async function load(){
    const token=++sequence;
    loading=true;failed=false;paint();
    try{
      const data=await catalog();
      if(token!==sequence)return;
      rows=data;index=searchIndex(rows,r=>window.recipeLabel?.(r.name)||r.name);
    }catch{if(token===sequence)failed=true;}
    finally{if(token===sequence){loading=false;paint();}}
  }
  function fitKeyboard(){
    if(!dialog.open||!window.visualViewport)return;
    const viewport=window.visualViewport;
    dialog.style.setProperty('--search-viewport',viewport.height+'px');
    dialog.style.setProperty('--search-keyboard',Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)+'px');
  }
  window.visualViewport?.addEventListener('resize',fitKeyboard);
  window.visualViewport?.addEventListener('scroll',fitKeyboard);
  function open(event){
    if(dialog.open)return;
    if(document.querySelector('dialog[open]'))return;
    trigger=event?.currentTarget||document.activeElement;
    input.value='';
    input.dispatchEvent(new Event('input',{bubbles:true}));
    dialog.showModal();
    input.focus({preventScroll:true});
    fitKeyboard();
    void load();
  }
  input.addEventListener('input',paint);
  input.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.isComposing){event.preventDefault();results.querySelector('a')?.click();}
  });
  dialog.querySelector('header button').onclick=()=>dismissSheet(dialog);
  results.addEventListener('click',event=>{
    const a=event.target.closest('a[href]');
    if(!a||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    // Allow the existing delegated router to follow the same click.
    trigger=null;
    dialog.close();
  });
  dialog.addEventListener('close',()=>{
    sequence++;loading=false;
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
  });
  window.addEventListener('member-update',event=>{
    if(dialog.open&&['catalog','recipes'].includes(event.detail))void load();
  });
  document.addEventListener('keydown',event=>{
    if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){
      event.preventDefault();open();
    }
  });
  return open;
}

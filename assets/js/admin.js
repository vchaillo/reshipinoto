import {account,ready,watchAdmin,resolveReport,decide,loadBook} from './account.js?v=flow1';
import {escape} from './recipe-view.js?v=rice1';
import {ask} from './dialogs.js';
import {icon} from './ink.js';
import {readOnly} from './offline.js';
import {slideMotion} from './collections.js?v=offline1';

export async function mount(signal){
  await ready;
  if(signal.aborted)return;
  const host=document.getElementById('ops');
  if(!account.user||!account.owner||readOnly()){
    host.textContent='Accès réservé à l’administrateur en ligne.';
    return;
  }
  const sources=['activity','reports','submissions'];
  const titles=['Comptes','Bugs','Recettes'];
  const keys=['profil/','bug','carnet/'];
  const date=t=>t?.toDate?.().toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})||'—';
  const millis=t=>t?.toMillis?.()||0;
  const active=item=>Date.now()-millis(item.seen)<300000;
  let tab=0,busy=false,search='',visibleRows=[];
  const data=Array(3).fill(undefined),connected=Array(3).fill(false);
  host.innerHTML=`<div class="ops-tabs" role="tablist" aria-label="Administration">${titles.map((t,i)=>`<button id="ops-tab-${i}" role="tab" aria-controls="ops-panel">${icon(keys[i])}<span>${t}</span><b>…</b></button>`).join('')}</div>
    <div class="tab-stage ops-stage"><section id="ops-panel" role="tabpanel"><div class="ops-bar"><h2></h2><span class="ops-live" hidden><i></i> En direct</span></div>
    <p class="ops-status" role="status"></p><div class="ops-search" hidden><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg><input type="search" aria-label="Rechercher un compte" placeholder="Rechercher un compte"></div><div id="ops-list" class="ops-list"></div></section></div>`;
  const tabs=[...host.querySelectorAll('[role=tab]')],list=host.querySelector('#ops-list');
  const panel=host.querySelector('#ops-panel'),status=host.querySelector('[role=status]');
  const searchBox=host.querySelector('.ops-search'),input=searchBox.querySelector('input');
  const live=host.querySelector('.ops-live');
  function updateTabs(){
    host.querySelector('.ops-tabs').style.setProperty('--selected',tab);
    tabs.forEach((b,i)=>{
      b.setAttribute('aria-selected',String(tab===i));
      b.tabIndex=tab===i?0:-1;
      b.querySelector('b').textContent=data[i]?.filter(r=>i!==1||!r.resolved).length??'—';
    });
  }
  function draw(){
    const rows=data[tab];
    updateTabs();
    panel.setAttribute('aria-labelledby','ops-tab-'+tab);
    panel.querySelector('h2').textContent=['Utilisateurs','Signalements','Recettes à valider'][tab];
    live.hidden=!Array.isArray(rows);
    live.classList.toggle('disconnected',!connected[tab]);
    live.lastChild.textContent=connected[tab]?' En direct':' Données en cache';
    searchBox.hidden=tab!==0||!rows?.length;
    if(rows===undefined){list.textContent='Chargement…';return;}
    if(rows===null){list.textContent='Lecture indisponible. Vérifie ta connexion.';return;}
    if(tab===0){
      const people=rows.slice().sort((a,b)=>millis(b.seen)-millis(a.seen));
      const filtered=people.filter(r=>(r.name||'Membre').toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr'))||r.id.toLowerCase().includes(search.toLowerCase()));
      list.innerHTML=`<div class="ops-metrics"><div><strong>${people.length}</strong><span>Comptes recensés</span></div><div><strong>${people.filter(active).length}</strong><span>Actifs ces 5 dernières minutes</span></div></div>
        <div class="ops-people">${filtered.map(r=>{
          const name=r.name||'Membre';
          const initials=name.trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]||'').join('').toUpperCase();
          return `<article class="ops-person"><span class="ops-avatar">${escape(initials||'M')}</span><div class="ops-person-info"><strong>${escape(name)}</strong><span>Dernière activité · ${date(r.seen)}</span></div><span class="ops-presence ${active(r)?'online':''}"><i></i>${active(r)?'Actif':'Inactif'}</span></article>`;
        }).join('')||'<p class="ops-empty">'+(people.length?'Aucun résultat.':'Aucun compte recensé.')+'</p>'}</div>`;
      return;
    }
    visibleRows=rows.slice();
    if(tab===1)visibleRows.sort((a,b)=>Number(a.resolved)-Number(b.resolved)||millis(b.created)-millis(a.created));
    const opened=new Set([...list.querySelectorAll('details[open]')].map(e=>e.dataset.key));
    list.innerHTML=visibleRows.map((r,i)=>{
      if(tab===1)return `<article class="ops-record"><header><strong>${escape(r.name||'Membre')}</strong><span class="ops-presence ${r.resolved?'online':''}">${r.resolved?'Résolu':'Ouvert'}</span></header>
        <p class="fine">${date(r.created)} · ${escape(r.page)}</p><p>${escape(r.message)}</p>
        <button class="filter" data-item="${i}">${r.resolved?'Rouvrir':'Marquer comme résolu'}</button></article>`;
      const recipe=r.recipe;
      return `<article class="ops-record"><strong>${escape(recipe.name)}</strong><p class="fine">${escape(recipe.creatorName||'Membre')} · ${escape(recipe.category)}</p>
        <details data-key="${escape(r.key)}" ${opened.has(r.key)?'open':''}><summary>Lire la fiche</summary><p>${escape(recipe.summary||'')}</p>
        ${Object.entries(recipe.sections).filter(([,v])=>v.length).map(([k,v])=>`<h3>${escape(k)}</h3><ul>${v.map(l=>'<li>'+escape(l.text)+'</li>').join('')}</ul>`).join('')}</details>
        <div class="ops-actions"><button class="filter" data-item="${i}">Refuser</button><button class="primary-button" data-accept data-item="${i}">Publier</button></div></article>`;
    }).join('')||`<p class="ops-empty">${tab===1?'Aucun signalement.':'Aucune recette en attente.'}</p>`;
  }
  let finishSlide;
  function select(i,focus=false){
    if(busy||tab===i)return;
    finishSlide?.();
    const forward=i>tab;
    let previous;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      previous=panel.cloneNode(true);
      previous.removeAttribute('id');
      previous.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
      previous.setAttribute('aria-hidden','true');
      previous.removeAttribute('role');
      panel.before(previous);
    }
    tab=i;status.textContent='';draw();
    if(focus)tabs[i].focus();
    if(previous)finishSlide=slideMotion(panel.parentElement,previous,panel,forward,()=>{previous.remove();finishSlide=null;});
  }
  tabs.forEach((button,i)=>{
    button.onclick=()=>select(i);
    button.onkeydown=e=>{
      const next={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];
      if(next!==undefined){e.preventDefault();select(next,true);}
    };
  });
  input.oninput=()=>{search=input.value;draw();};
  function lock(value){
    busy=value;
    host.querySelectorAll('button').forEach(button=>button.disabled=value);
  }
  list.onclick=async e=>{
    const button=e.target.closest('[data-item]');
    if(!button||busy)return;
    const row=visibleRows[+button.dataset.item];
    if(!row)return;
    lock(true);
    try{
      if(tab===1)await resolveReport(row.id,!row.resolved);
      else{
        const accept=button.hasAttribute('data-accept'),action=accept?'Publier':'Refuser';
        if(!await ask(action+' « '+row.recipe.name+' » ?',action)||signal.aborted)return;
        await decide(row,accept,await loadBook());
      }
      if(!signal.aborted)status.textContent='Modification enregistrée.';
    }catch{if(!signal.aborted)status.textContent='Action non confirmée. Réessaie dans un instant.';}
    finally{if(!signal.aborted){draw();lock(false);}}
  };
  draw();
  const stops=sources.map((source,i)=>watchAdmin(source,(rows,online)=>{
    if(signal.aborted)return;
    data[i]=rows;connected[i]=online;
    if(!busy){if(i===tab)draw();else updateTabs();}
  },()=>{
    if(signal.aborted)return;
    data[i]=null;connected[i]=false;
    if(!busy){if(i===tab)draw();else updateTabs();}
  }));
  const timer=setInterval(()=>{if(tab===0&&!busy&&!document.hidden)draw();},30000);
  signal.addEventListener('abort',()=>{finishSlide?.();stops.forEach(stop=>stop());clearInterval(timer);},{once:true});
}

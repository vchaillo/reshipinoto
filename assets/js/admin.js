import {account,ready,adminRows,resolveReport,proposals,decide,loadBook} from './account.js?v=flow1';
import {escape} from './recipe-view.js?v=rice1';
import {ask} from './dialogs.js';
import {icon} from './ink.js';
import {readOnly} from './offline.js';

export async function mount(signal){
  await ready;
  if(signal.aborted)return;
  const host=document.getElementById('ops');
  if(!account.user||!account.owner||readOnly()){
    host.textContent='Accès réservé à l’administrateur en ligne.';
    return;
  }
  const sources=[()=>adminRows('activity'),()=>adminRows('reports'),proposals];
  const titles=['Comptes','Bugs','Recettes'];
  const keys=['profil/','bug','carnet/'];
  const date=t=>t?.toDate?.().toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})||'—';
  let tab=0,data=[],busy=false;
  host.innerHTML=`<div class="ops-tabs">${titles.map((t,i)=>`<button>${icon(keys[i])}<b>…</b>${t}</button>`).join('')}</div>
    <div class="ops-bar"><h2></h2><button class="filter" aria-label="Actualiser">${icon('refresh')}</button></div>
    <p role="status"></p><div id="ops-list"></div>`;
  const tabs=[...host.querySelectorAll('.ops-tabs button')],list=host.querySelector('#ops-list');
  const status=host.querySelector('[role=status]'),refresh=host.querySelector('.ops-bar button');
  const active=item=>Date.now()-item.seen?.toMillis?.()<300000;
  function draw(){
    const rows=data[tab];
    tabs.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(tab===i));
      b.querySelector('b').textContent=data[i]?.filter(r=>i!==1||!r.resolved).length??'—';
    });
    host.querySelector('h2').textContent=['Dernière activité','Signalements','À valider'][tab];
    if(!rows){
      list.innerHTML='<p>Lecture impossible. Vérifie la connexion et les règles Firestore.</p><a href="https://github.com/vchaillo/reshipinoto/blob/main/admin-access.rules" target="_blank" rel="noopener">Voir les règles complémentaires ↗</a>';
      return;
    }
    if(!rows.length){list.textContent=['Aucun compte recensé.','Aucun signalement.','Aucune recette en attente.'][tab];return;}
    if(tab===0){
      const people=rows.slice().sort((a,b)=>b.seen.toMillis()-a.seen.toMillis());
      list.innerHTML=`<p class="fine">${people.filter(active).length} actifs sur 5 min · Comptes vus depuis l’activation du suivi.</p>
        <input type="search" aria-label="Rechercher un compte" placeholder="Rechercher un compte">
        ${people.map(r=>`<article><strong>${escape(r.name||'Membre')} ${active(r)?'<small>Actif</small>':''}</strong><p>${date(r.seen)} · …${escape(r.id.slice(-6))}</p></article>`).join('')}`;
      list.querySelector('input').oninput=e=>list.querySelectorAll('article').forEach(el=>el.hidden=!el.textContent.toLowerCase().includes(e.target.value.toLowerCase()));
      return;
    }
    if(tab===1)rows.sort((a,b)=>Number(a.resolved)-Number(b.resolved)||b.created.toMillis()-a.created.toMillis());
    list.innerHTML=rows.map((r,i)=>{
      if(tab===1)return `<article><strong>${escape(r.name||'Membre')} · ${r.resolved?'Résolu':'Ouvert'}</strong>
        <p class="fine">${date(r.created)} · ${escape(r.page)}</p><p>${escape(r.message)}</p>
        <button class="filter" data-item="${i}">${r.resolved?'Rouvrir':'Marquer comme résolu'}</button></article>`;
      const recipe=r.recipe;
      return `<article><strong>${escape(recipe.name)}</strong><p>${escape(recipe.creatorName||'Membre')} · ${escape(recipe.category)}</p>
        <details><summary>Lire la fiche</summary><p>${escape(recipe.summary||'')}</p>
        ${Object.entries(recipe.sections).filter(([,v])=>v.length).map(([k,v])=>`<h3>${escape(k)}</h3><ul>${v.map(l=>'<li>'+escape(l.text)+'</li>').join('')}</ul>`).join('')}</details>
        <button class="filter" data-item="${i}">Refuser</button> <button class="primary-button" data-accept data-item="${i}">Publier</button></article>`;
    }).join('');
  }
  function lock(value){
    busy=value;
    for(const button of host.querySelectorAll('button'))button.disabled=value;
  }
  async function reload(message=''){
    lock(true);status.textContent='Actualisation…';
    const results=await Promise.allSettled(sources.map(run=>run()));
    if(signal.aborted)return;
    data=results.map(r=>r.value);
    status.textContent=message;
    draw();lock(false);
  }
  tabs.forEach((button,i)=>button.onclick=()=>{tab=i;status.textContent='';draw();});
  refresh.onclick=()=>reload();
  list.onclick=async e=>{
    const button=e.target.closest('[data-item]');
    if(!button||busy)return;
    const row=data[tab][+button.dataset.item];
    lock(true);
    try{
      if(tab===1)await resolveReport(row.id,!row.resolved);
      else{
        const accept=button.hasAttribute('data-accept'),action=accept?'Publier':'Refuser';
        if(!await ask(action+' « '+row.recipe.name+' » ?',action)||signal.aborted)return;
        await decide(row,accept,await loadBook());
      }
      if(!signal.aborted)await reload('Modification enregistrée.');
    }catch{status.textContent='Action non confirmée. Actualise avant de réessayer.';}
    finally{lock(false);}
  };
  await reload();
  const timer=setInterval(()=>{if(!document.hidden&&!busy&&tab===0&&!list.querySelector('input')?.value&& !list.contains(document.activeElement))reload();},120000);
  signal.addEventListener('abort',()=>clearInterval(timer),{once:true});
}

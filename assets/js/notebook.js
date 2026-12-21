import {award} from './awards.js';
import {readOnly} from './offline.js';
import {loadBook,updateBook,cloud} from './account.js?v=flow1';
import {icon} from './ink.js';
import {ask,prepareSheet,dismissSheet} from './dialogs.js';

const byId=id=>document.getElementById(id);
const colors={
  clay:['Terre cuite','#a63d27','#ffab94'],
  amber:['Miel','#91500c','#ffbe65'],
  olive:['Olive','#646629','#ccd574'],
  sage:['Sauge','#38634d','#a9d8b8'],
  teal:['Lagune','#106968','#77d5cc'],
  blue:['Bleu encre','#355982','#a8cdfb'],
  iris:['Iris','#5e509b','#c4b8ff'],
  plum:['Prune','#7b3d73','#eeb2e4'],
  berry:['Framboise','#9d3159','#ffaac6'],
  cherry:['Cerise','#9f2538','#ff9d9a'],
  cocoa:['Cacao','#674333','#e6bb9f'],
  slate:['Ardoise','#465461','#bfd2dc']
};
function palette(host,color,font){
  const [,day,night]=colors[Object.hasOwn(colors,color)?color:'clay'];
  host.dataset.paper=color;
  host.dataset.type=font;
  host.style.setProperty('--book-day',day);
  host.style.setProperty('--book-night',night);
}
export function styleBook(host,book){
  palette(host,book.color,book.font);
  host.querySelector('h1').textContent=book.title;
  if(host.classList.contains('public-catalog')){
    host.dataset.cards=book.layoutMode||'grid';
    host.dataset.corners=book.corners||'round';
    if(book.intro){
      const intro=document.createElement('p');
      intro.className='book-intro';intro.textContent=book.intro;
      host.querySelector('h1').after(intro);
    }
  }
}
export async function shareText(title,text,url){
  if(navigator.share){
    try{await navigator.share({title,text,...(url?{url}:{})});return '';}
    catch(error){if(error.name==='AbortError')return '';}
  }
  await navigator.clipboard.writeText(url||text);
  return url?'Lien copié.':'Repas copié.';
}
export async function controls(signal,rows){
  const settings=byId('book-settings'),state=byId('book-state');
  settings.innerHTML=icon('sliders');
  let book;
  try{book=await loadBook(rows);}
  catch{
    state.hidden=false;
    state.textContent=cloud?'Paramètres indisponibles. Recharge le carnet pour réessayer.':'Le partage nécessite une connexion Google.';
    return null;
  }
  if(signal.aborted)return null;
  book.intro??='';book.layoutMode??='grid';book.corners??='round';
  if(book.active)award('publisher');
  const host=byId('main');
  if(readOnly()){styleBook(host,book);state.hidden=true;return book;}
  const dialog=document.createElement('dialog');
  dialog.className='book-dialog';
  dialog.setAttribute('aria-labelledby','book-heading');
  host.append(dialog);
  const url=new URL('carnet/?book='+book.token,document.baseURI).href;
  function refresh(){
    styleBook(host,book);
    state.hidden=false;
    state.innerHTML=`<button id="book-visibility" class="book-visibility ${book.active?'live':''}" type="button" aria-haspopup="dialog" aria-label="${book.active?'En ligne':'Privé'} · Partager le carnet"><i></i>${book.active?'En ligne':'Privé'} ${icon('next')}</button>`;
    state.querySelector('button').onclick=()=>open(false);
  }
  refresh();
  let busy=false;
  function open(config){
    dialog.classList.toggle('book-settings-dialog',config);
    dialog.innerHTML=`<header><h2 id="book-heading">${config?'Paramètres du carnet':'Partager le carnet'}</h2><button aria-label="Fermer">${icon('close')}</button></header>`+
      (config?`<form>
      <label>Titre du carnet<input required maxlength="60" name="title"></label>
      <label>Présentation publique<input name="intro" maxlength="160" placeholder="Un mot pour tes lecteurs…"></label>
      <label>Recettes<select name="layoutMode"><option value="grid">Galerie</option><option value="list">Liste compacte</option></select></label>
      <label>Photos<select name="corners"><option value="round">Angles arrondis</option><option value="square">Angles droits</option></select></label>
      <fieldset><legend>Couleur · <span id="current-color"></span></legend>
      <div class="book-swatches">${Object.entries(colors).map(([key,[name,day,night]])=>`<label title="${name}" style="--day:${day};--night:${night}"><input type="radio" name="color" value="${key}" aria-label="${name}"><span></span></label>`).join('')}</div></fieldset>
      <label>Typographie<select name="font"><option value="serif">Classique</option><option value="sans">Moderne</option></select></label>
      <label class="book-option"><input name="shortcuts" type="checkbox"><span>Afficher les raccourcis<small>Au hasard, De saison, On mange quoi ? et Toutes les recettes</small></span></label>
      <button type="submit" class="book-cta">Enregistrer</button></form>`:
      `<div class="book-publish-control">
        <div><strong>Publier le carnet</strong><small id="publish-description"></small></div>
        <button id="publish-book" class="publish-switch" role="switch" aria-label="Publier le carnet" aria-checked="${book.active?'true':'false'}"><span></span></button>
      </div>
      <a class="book-public-status visit-book" href="${url}" target="_blank" rel="noopener" hidden>
        <i></i><span><strong>Ton carnet est en ligne</strong><small>Voir en tant que visiteur</small></span>${icon('next')}
      </a>
      <div class="book-public-status private-status"><i></i><strong>Ton carnet est privé</strong></div>
      <div class="book-url" hidden><input aria-label="Lien du carnet" readonly>
        <button id="copy-book" title="Copier le lien" aria-label="Copier le lien">${icon('copy')}</button>
        <button id="send-book" title="Partager le lien" aria-label="Partager le lien">${icon('share')}</button></div>`)+
      '<p role="status"></p>';
    const report=dialog.querySelector('[role=status]');
    const form=dialog.querySelector('form');
    const values=()=>({title:form.elements.namedItem('title').value.trim(),color:form.elements.namedItem('color').value,
      intro:form.elements.intro.value.trim(),layoutMode:form.elements.layoutMode.value,corners:form.elements.corners.value,
      font:form.elements.namedItem('font').value,shortcuts:form.elements.namedItem('shortcuts').checked});
    function close(){
      if(busy)return;
      if(form && Object.entries(values()).some(([key,value])=>value!==book[key])){
        if(dialog.querySelector('.pending-settings'))return;
        form.hidden=true;
        report.textContent='';
        const prompt=document.createElement('section');
        prompt.className='pending-settings';
        prompt.innerHTML='<p>Enregistrer les modifications du carnet ?</p><button class="book-cta">Enregistrer</button><button class="book-secondary">Ne pas enregistrer</button><button class="resume">Continuer à modifier</button>';
        dialog.append(prompt);
        const [save,discard,resume]=prompt.querySelectorAll('button');
        resume.onclick=()=>{prompt.remove();form.hidden=false;form.querySelector('input').focus();};
        save.onclick=()=>{resume.click();form.requestSubmit();};
        discard.onclick=()=>dismissSheet(dialog);
        save.focus();
      }else dismissSheet(dialog);
    }
    dialog.oncancel=event=>{event.preventDefault();close();};
    dialog.querySelector('header button').onclick=close;
    dialog.onclick=event=>{
      if(event.target!==dialog)return;
      const rect=dialog.getBoundingClientRect();
      if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom){
        event.stopPropagation();close();
      }
    };
    function renderShare(){
      const active=!!book.active;
      byId('publish-book').setAttribute('aria-checked',String(active));
      byId('publish-description').textContent=active?'Accessible à toute personne ayant le lien.':'Toi seul peux consulter ton carnet.';
      const visit=dialog.querySelector('.visit-book');
      visit.hidden=!active;visit.classList.toggle('live',active);
      dialog.querySelector('.private-status').hidden=active;
      dialog.querySelector('.book-url').hidden=!active;
    }
    async function save(button,changes){
      if(busy)return;
      busy=true;button.disabled=true;
      try{
        await updateBook(changes);
        if(changes.active)award('publisher');
        if(signal.aborted)return;
        refresh();
        if(config)dismissSheet(dialog);else renderShare();
      }catch{report.textContent='Enregistrement impossible. Vérifie ta connexion.';}
      finally{busy=false;button.disabled=false;}
    }
    if(config){
      for(const key of ['title','color','font','intro','layoutMode','corners'])form.elements.namedItem(key).value=book[key];
      form.elements.namedItem('shortcuts').checked=book.shortcuts;
      form.oninput=()=>{
        const draft=values();
        palette(dialog,draft.color,draft.font);
        byId('current-color').textContent=colors[draft.color][0];
      };
      form.oninput();
      form.onsubmit=event=>{
        event.preventDefault();
        const draft=values();
        if(!draft.title){report.textContent='Choisis un titre.';return;}
        save(form.querySelector('button'),draft);
      };
    }else{
      palette(dialog,book.color,book.font);
      const field=dialog.querySelector('input');
      field.value=url;
      field.onclick=()=>field.select();
      const manual=()=>{report.textContent='Sélectionne le lien pour le copier.';field.select();};
      let copyTimer;
      const copy=byId('copy-book');
      copy.onclick=async()=>{
        try{
          await navigator.clipboard.writeText(url);
          report.textContent='';
          clearTimeout(copyTimer);
          copy.innerHTML=icon('done');copy.classList.add('copied');
          copy.setAttribute('aria-label','Lien copié');
          if(!matchMedia('(prefers-reduced-motion: reduce)').matches)copy.animate([{transform:'scale(.84)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:280,easing:'ease-out'});
          copyTimer=setTimeout(()=>{copy.innerHTML=icon('copy');copy.classList.remove('copied');copy.setAttribute('aria-label','Copier le lien');},2200);
        }catch{manual();}
      };
      byId('send-book').onclick=async()=>{
        try{report.textContent=await shareText(book.title,book.title,url);}catch{manual();}
      };
      byId('publish-book').onclick=event=>{report.textContent='';save(event.currentTarget,{active:!book.active});};
      renderShare();
    }
    if(!dialog.classList.contains('bottom-sheet'))prepareSheet(dialog);
    dialog.showModal();
  }
  settings.disabled=false;
  settings.onclick=()=>open(true);
  return book;
}


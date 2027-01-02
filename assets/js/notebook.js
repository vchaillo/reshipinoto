import {award} from './awards.js?v=variants55';
import {readOnly} from './offline.js?v=variants55';
import {loadBook,updateBook,cloud} from './account.js?v=variants55';
import {icon} from './ink.js?v=compat1';
import {ask,prepareSheet,dismissSheet} from './dialogs.js?v=compat1';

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
const fonts={serif:'Fraunces',sans:'DM Sans',editorial:'Georgia',classic:'Palatino',humanist:'Trebuchet MS',mono:'Monospace'};
function palette(host,color,font){
  const [,day,night]=colors[Object.hasOwn(colors,color)?color:'clay'];
  host.dataset.paper=color;
  host.dataset.type=Object.hasOwn(fonts,font)?font:'serif';
  host.style.setProperty('--book-day',day);
  host.style.setProperty('--book-night',night);
}
export function styleBook(host,book){
  palette(host,book.color,book.font);
  host.querySelector('h1').textContent=book.title;
  if(host.classList.contains('public-catalog')){
    host.dataset.cards='grid';
    host.dataset.corners='round';
    host.querySelector('.book-intro')?.remove();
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
  book.intro??='';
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
  window.addEventListener('member-update',event=>{
    if(event.detail!=='book'||signal.aborted)return;
    refresh();
    // Never overwrite settings that the user is currently editing.
  },{signal});
  let busy=false;
  function open(config){
    dialog.classList.toggle('book-settings-dialog',config);
    dialog.innerHTML=`<header><h2 id="book-heading">${config?'Paramètres du carnet':'Partager le carnet'}</h2><button aria-label="Fermer">${icon('close')}</button></header>`+
      (config?`<form>
      <label>Titre du carnet<input required maxlength="60" name="title"></label>
      <label>Présentation publique<input name="intro" maxlength="160" placeholder="Un mot pour tes lecteurs…"></label>
      <fieldset><legend>Couleur · <span id="current-color"></span></legend>
      <div class="book-swatches">${Object.entries(colors).map(([key,[name,day,night]])=>`<label title="${name}" style="--day:${day};--night:${night}"><input type="radio" name="color" value="${key}" aria-label="${name}"><span></span></label>`).join('')}</div></fieldset>
      <label>Typographie<select name="font">${Object.entries(fonts).map(([key,name])=>`<option value="${key}">${name}</option>`).join('')}</select></label>
      <label class="book-option"><input name="shortcuts" type="checkbox"><span>Afficher les raccourcis</span></label>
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
    const baseline={...book};
    const values=()=>({title:form.elements.namedItem('title').value.trim(),color:form.elements.namedItem('color').value,
      intro:form.elements.intro.value.trim(),
      font:form.elements.namedItem('font').value,shortcuts:form.elements.namedItem('shortcuts').checked});
    function close(){
      if(busy)return;
      if(form && Object.entries(values()).some(([key,value])=>value!==baseline[key])){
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
      for(const key of ['title','color','font','intro'])form.elements.namedItem(key).value=book[key];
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
        save(form.querySelector('button'),Object.fromEntries(Object.entries(draft).filter(([key,value])=>value!==baseline[key])));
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


import {loadBook,updateBook,readBook,cloud} from './account.js?v=flow1';
import {icon} from './ink.js';
import {ask} from './dialogs.js';

const byId=id=>document.getElementById(id);
function styleBook(host,book){
  host.dataset.paper=book.color;
  host.dataset.type=book.font;
  host.querySelector('h1').textContent=book.title;
}
export async function shareText(title,text,url){
  if(navigator.share){
    try{await navigator.share({title,text,...(url?{url}:{})});return '';}
    catch(error){if(error.name==='AbortError')return '';}
  }
  await navigator.clipboard.writeText(url||text);
  return url?'Lien copié.':'Repas copié.';
}
export async function controls(signal){
  const settings=byId('book-settings'),share=byId('book-share'),state=byId('book-state');
  settings.innerHTML=icon('sliders');
  share.innerHTML=icon('share');
  let book;
  try{book=await loadBook();}
  catch{
    state.textContent=cloud?'Les paramètres et le partage sont indisponibles. Recharge le carnet pour réessayer.':'Le partage nécessite une connexion Google.';
    return null;
  }
  if(signal.aborted)return null;
  const host=byId('main');
  const dialog=document.createElement('dialog');
  dialog.className='book-dialog';
  dialog.setAttribute('aria-labelledby','book-heading');
  host.append(dialog);
  const url=new URL('carnet/?book='+book.token,document.baseURI).href;
  function refresh(){
    styleBook(host,book);
    state.textContent=book.active?'Publié · Lecture seule avec le lien':'Carnet privé · Toi uniquement';
  }
  refresh();
  function open(config){
    dialog.innerHTML='<header><h2 id="book-heading"></h2><button aria-label="Fermer">'+icon('close')+'</button></header>'+
      (config?`<form>
      <label>Titre du carnet<input required maxlength="60" name="title"></label>
      <label>Couleur<select name="color"><option value="clay">Terre cuite</option><option value="sage">Sauge</option><option value="blue">Bleu encre</option></select></label>
      <label>Typographie<select name="font"><option value="serif">Classique</option><option value="sans">Moderne</option></select></label>
      <button class="primary-button">Enregistrer</button></form>`:
      `<p>Choisis « Partager dans le carnet » sur chaque fiche à inclure. Seules les fiches marquées « Sur le lien » seront visibles. Les brouillons et les notes personnelles restent privés.</p>
      ${book.active?'<input aria-label="Lien du carnet" readonly><button id="send-book" class="primary-button">Partager le lien</button>':''}
      <button id="publish-book" class="${book.active?'filter':'primary-button'}">${book.active?'Dépublier le carnet':'Publier sur le Web'}</button>`)+
      '<p role="status"></p>';
    dialog.querySelector('h2').textContent=config?'Paramètres du carnet':'Partager le carnet';
    dialog.querySelector('header button').onclick=()=>dialog.close();
    const report=dialog.querySelector('[role=status]');
    async function save(button,values){
      button.disabled=true;
      try{
        await updateBook(values);
        if(signal.aborted)return;
        refresh();
        dialog.close();
        if(values.active)open(false);
      }catch{report.textContent='Enregistrement impossible. Vérifie ta connexion.';}
      finally{button.disabled=false;}
    }
    if(config){
      const form=dialog.querySelector('form');
      for(const key of ['title','color','font'])form.elements.namedItem(key).value=book[key];
      form.onsubmit=event=>{
        event.preventDefault();
        const values=Object.fromEntries(new FormData(form));
        values.title=values.title.trim();
        if(!values.title){report.textContent='Choisis un titre.';return;}
        save(form.querySelector('button'),values);
      };
    }else{
      if(book.active){
        dialog.querySelector('input').value=url;
        byId('send-book').onclick=async()=>{
          try{report.textContent=await shareText(book.title,book.title,url);}
          catch{report.textContent='Sélectionne le lien pour le copier.';dialog.querySelector('input').select();}
        };
      }
      byId('publish-book').onclick=async event=>{
        const button=event.currentTarget,active=!book.active;
        if(await ask(active?'Toute personne disposant du lien pourra lire le carnet et les recettes sélectionnées, sans compte. Elle ne pourra rien modifier. Publier ce carnet ?':'Le lien ne donnera plus accès au carnet. Tu conserves tes fiches et ta sélection.',active?'Publier':'Dépublier')){
          await save(button,{active});
        }
      };
    }
    dialog.showModal();
  }
  settings.disabled=share.disabled=false;
  settings.onclick=()=>open(true);
  share.onclick=()=>open(false);
  return book;
}
export async function visitBook(token,signal){
  const main=byId('main');
  main.hidden=false;
  main.className='shell book shared-book';
  main.innerHTML='<p role="status">Ouverture du carnet…</p>';
  document.title='Carnet partagé · Reshipinoto';
  try{
    const book=await readBook(token);
    if(signal.aborted)return;
    main.innerHTML='<p class="eyebrow">Carnet partagé · Lecture seule</p><h1 class="page-title"></h1><div class="book-pages"></div>';
    styleBook(main,book);
    const pages=main.querySelector('.book-pages');
    const add=(parent,tag,text)=>{
      const el=document.createElement(tag);
      if(text!=null)el.textContent=String(text);
      parent.append(el);
      return el;
    };
    if(!book.entries.length)add(pages,'p','Aucune recette partagée pour le moment.');
    for(const entry of book.entries.sort((a,b)=>String(a.name).localeCompare(String(b.name),'fr'))){
      const card=add(pages,entry.link?'a':'details');
      if(entry.link)card.href='./#recette/'+encodeURIComponent(entry.link);
      const head=add(card,entry.link?'div':'summary');
      if(/^(assets\/images\/[a-z0-9-]+\.webp(?:\?v=\d+)?|data:image\/jpeg;base64,[A-Za-z0-9+/=]+)$/.test(entry.photo)){
        const photo=add(head,'img');
        photo.alt='';photo.loading='lazy';photo.src=entry.photo;
      }
      const title=add(head,'span');
      add(title,'small',entry.category);
      add(title,'strong',entry.name);
      add(head,'span',entry.link?'↗':'+');
      if(entry.link)continue;
      if(entry.summary)add(card,'p',entry.summary);
      if(entry.portions)add(card,'p',entry.portions);
      for(const [key,label] of [['ingredients','Ingrédients'],['steps','Préparation'],['cooking','Cuisson']]){
        if(!Array.isArray(entry[key])||!entry[key].length)continue;
        add(card,'h3',label);
        const list=add(card,key==='steps'?'ol':'ul');
        for(const line of entry[key])add(list,'li',line);
      }
    }
  }catch{main.innerHTML='<h1>Carnet indisponible</h1><p>Ce lien est privé, invalide ou temporairement inaccessible.</p><a class="filter" href="./">Voir les recettes</a>';}
}

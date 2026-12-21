import {icon} from './ink.js?v=compat1';
import {catalog} from './account.js?v=compat1';
import {budget,euros} from './budget.js?v=compat1';
import {prepareSheet,dismissSheet} from './dialogs.js?v=compat1';

const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const headings={ingredients:'ingredients',preparation:'notes',etapes:'notes',instructions:'notes',cuisson:'cooking',notes:'tips',astuces:'tips'};
export function parseRecipe(text){
  const item={name:'',ingredients:[],notes:[],cooking:[],tips:[]};
  let key='';
  for(let line of text.split(/\r?\n/)){
    line=line.trim().replace(/^[-•*]\s+/,'');
    if(!line)continue;
    const clean=line.replace(/^#+\s*/,'').replace(/\s*:$/,'').trim();
    const label=normalize(clean);
    const count=label.match(/^(?:pour )?(\d+) (?:personnes?|portions?|pers\.?)$/);
    if(count){item.servings=+count[1];continue;}
    if(Object.hasOwn(headings,label)){key=headings[label];continue;}
    if(!key&&!item.name&&!/^\d/.test(line)){item.name=clean.slice(0,160);continue;}
    if(/^\d+[.)]\s/.test(line)&&key==='ingredients')key='notes';
    key||='ingredients';
    const group=key!=='tips'&&(/^##\s/.test(line)||line.endsWith(':'));
    item[key].push(group?'## '+clean:line.replace(/^\d+[.)]\s+/,''));
  }
  for(const name of ['ingredients','notes','cooking','tips'])item[name]=item[name].join('\n');
  return {...item,notice:'Découpage local du texte · Vérifie les sections et les quantités.'};
}

async function example(url){
  const rows=await catalog();
  const match=url&&rows.find(r=>r.source?.split(/[?#]/)[0]===url.split(/[?#]/)[0]);
  const r=match;
  if(!r)return {name:'',url:url||'',notice:'Ce lien n’a pas été analysé. Complète la fiche manuellement ou colle le texte de la recette.'};
  const lines=key=>(r.sections[key]||[]).map(l=>(l.kind==='group'?'## ':'')+l.text).join('\n');
  const price=budget(r);
  return {name:r.name,category:r.category,summary:r.summary,servings:r.yield?.unit==='personne'?r.yield.base:'',
    ingredients:lines('Ingrédients'),notes:lines('Préparation'),cooking:lines('Cuisson'),tips:lines('Notes'),
    vegetarian:r.vegetarian,url:url||'',notice:'Fiche du catalogue correspondant au lien · Vérifie les informations.',
    stats:price?'Budget indicatif · '+euros(price.amount)+' / '+price.unit:''};
}

export function recipeCreator(signal,edit){
  return ({title='',ingredient=''}={})=>{
    const dialog=document.createElement('dialog');
    dialog.className='book-dialog creator';
    dialog.setAttribute('aria-labelledby','creator-title');
    prepareSheet(dialog);
    dialog.innerHTML=`<header><h2 id="creator-title">Nouvelle recette</h2><button aria-label="Fermer">${icon('close')}</button></header>
      <form>
        <div class="source-row">
          <input type="text" name="paste" aria-label="Lien ou texte de la recette (valider avec Entrée)" placeholder="Lien ou texte…" maxlength="60000" autocomplete="off" enterkeyhint="go">
          <button type="button" class="source-icon" data-method="file" aria-label="Ajouter une photo ou un fichier" title="Ajouter une photo ou un fichier"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
          <button type="submit" class="source-submit" hidden disabled>Préparer la fiche</button>
        </div>
        <input hidden type="file" name="file" accept="image/*,.txt,.md,text/plain">
        <img hidden alt="Aperçu de la source"><output></output><p role="alert"></p>
        <button type="button" class="manual-create" data-method="manual"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16L17 3l4 4L8 20l-5 1z M14 6l4 4"/></svg> Rédiger manuellement</button>
      </form>`;
    document.body.append(dialog);
    const form=dialog.querySelector('form'),choices=dialog.querySelector('.source-row'),image=form.querySelector('img');
    const error=form.querySelector('[role=alert]'),submit=form.querySelector('.source-submit');
    let method,objectURL,pastedText;
    function cleanup(){
      if(objectURL)URL.revokeObjectURL(objectURL);
      objectURL=null;
      image.hidden=true;
    }
    const close=()=>dialog.close();
    signal.addEventListener('abort',close,{once:true});
    dialog.onclose=()=>{cleanup();signal.removeEventListener('abort',close);dialog.remove();};
    dialog.querySelector('header button').onclick=()=>dismissSheet(dialog);
    const paste=form.elements.paste,filename=form.querySelector('output');
    form.querySelector('[data-method=manual]').onclick=()=>dismissSheet(dialog,()=>{
      if(!signal.aborted)edit({name:title||'',ingredients:ingredient||''});
    });
    form.querySelector('[data-method=file]').onclick=()=>{
      form.elements.file.value='';
      form.elements.file.click();
    };
    function updateText(){
      cleanup();filename.textContent='';error.textContent='';
      const value=(pastedText??paste.value).trim();
      method=/^https?:\/\/\S+$/i.test(value)?'url':'text';
      submit.disabled=!value;
    }
    paste.oninput=()=>{pastedText=undefined;updateText();};
    paste.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(!submit.disabled)form.requestSubmit();}};
    // A one-line control must still retain the line breaks of a pasted recipe.
    paste.onpaste=e=>{
      const text=e.clipboardData?.getData('text/plain');
      if(!text||!(/[\r\n]/.test(text)||/^https?:\/\/\S+$/i.test(text.trim())))return;
      e.preventDefault();
      if(text.length>60000){error.textContent='Le texte dépasse 60 000 caractères.';return;}
      pastedText=text;
      paste.value=text.replace(/\s+/g,' ').trim();
      updateText();
      if(!submit.disabled)form.requestSubmit();
    };
    form.onchange=e=>{
      const file=e.target.files?.[0];
      if(!file)return;
      method=e.target.name;paste.value='';pastedText=undefined;
      cleanup();filename.textContent=file.name;error.textContent='';submit.disabled=false;
      if(file.type.startsWith('image/')){
        image.src=objectURL=URL.createObjectURL(file);
        image.hidden=false;
      }
      form.requestSubmit();
    };
    form.onsubmit=async e=>{
      e.preventDefault();
      if(submit.disabled)return;
      error.textContent='';
      submit.disabled=true;submit.setAttribute('aria-busy','true');
      choices.inert=true;paste.readOnly=true;
      try{
        let item;
        if(method==='url'){
          const url=new URL(paste.value.trim());
          if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error('Lien non valide');
          item=await example(url.href);
        }else{
          let text=pastedText??paste.value;
          if(method!=='text'){
            const file=form.elements[method].files[0];
            if(file.type.startsWith('image/')||/\.(?:jpe?g|png|heic|heif|webp|gif)$/i.test(file.name)){
              item={name:title||'',ingredients:ingredient||'',notice:'Image sélectionnée · La reconnaissance automatique n’est pas encore disponible. Complète la fiche à partir de ta photo.'};
            }else if(method==='file'&&/\.(txt|md)$/i.test(file.name)&&file.size<=240000)text=await file.text();
            else throw Error('Format non valide');
          }
          if(!item){
            if(!text.trim()||text.length>60000||text.includes('\0'))throw Error('Texte non valide');
            item=parseRecipe(text);
          }
        }
        if(!dialog.open||signal.aborted)return;
        dismissSheet(dialog,()=>{if(!signal.aborted)edit({...item,stage:'incomplete'});});
      }catch{error.textContent='Source illisible. Vérifie le lien, l’image ou le texte (60 000 caractères maximum).';}
      finally{submit.disabled=false;submit.removeAttribute('aria-busy');choices.inert=false;paste.readOnly=false;}
    };
    dialog.showModal();
  };
}


import {icon} from './ink.js?v=compat1';
import {catalog} from './account.js?v=variants55';
import {budget,euros} from './budget.js?v=gorg53';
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

// Keep source import in the current editor; an image is a reference, never a dish photo.
export function recipeCreator(signal,apply){
  return ()=>{
    const dialog=document.createElement('dialog');
    dialog.className='book-dialog creator assistant-source';
    dialog.setAttribute('aria-labelledby','creator-title');
    prepareSheet(dialog);
    dialog.innerHTML=`<header><h2 id="creator-title">Importer une recette</h2><button type="button" aria-label="Fermer">${icon('close')}</button></header>
      <form>
        <div class="assistant-choices">
          <button type="button" data-file="gallery">${icon('image')} Galerie ou fichier</button>
          <button type="button" data-file="camera">${icon('camera')} Prendre une photo</button>
        </div>
        <input hidden type="file" name="gallery" accept="image/*,.txt,.md,text/plain">
        <input hidden type="file" name="camera" accept="image/*" capture="environment">
        <label>Lien ou texte de la recette<textarea name="paste" rows="3" maxlength="60000" placeholder="Colle un lien ou le texte…"></textarea></label>
        <p role="alert"></p>
        <button type="submit" class="book-cta">Importer</button>
      </form>`;
    document.body.append(dialog);
    const form=dialog.querySelector('form'),error=form.querySelector('[role=alert]');
    let busy=false;
    const close=()=>dialog.close();
    signal.addEventListener('abort',close,{once:true});
    dialog.onclose=()=>{signal.removeEventListener('abort',close);dialog.remove();};
    dialog.querySelector('header button').onclick=()=>dismissSheet(dialog);
    function done(item,file){
      if(!dialog.open||signal.aborted)return;
      dismissSheet(dialog,()=>{if(!signal.aborted)apply(item,file);});
    }
    function setBusy(value){
      busy=value;
      form.querySelectorAll('button').forEach(button=>button.disabled=value);
    }
    async function importFile(file){
      if(!file||busy)return;
      error.textContent='';
      setBusy(true);
      try{
        if(file.type.startsWith('image/')||/\.(?:jpe?g|png|heic|heif|webp|gif)$/i.test(file.name)){
          // OCR is optional and local; keep the original as a reference if unavailable.
          if(typeof globalThis.TextDetector==='function'){
            let bitmap;
            try{
              bitmap=await createImageBitmap(file);
              const lines=await new globalThis.TextDetector().detect(bitmap);
              const text=lines.map(line=>line.rawValue).join('\n').trim();
              if(text){done(parseRecipe(text),file);return;}
            }catch{/* Fall back to the source reference. */}
            finally{bitmap?.close();}
          }
          done({notice:'Photo source conservée. La reconnaissance automatique n’est pas disponible sur cet appareil.'},file);
        }else if(/\.(txt|md)$/i.test(file.name)&&file.size<=240000){
          const text=await file.text();
          if(!text.trim()||text.length>60000||text.includes('\0'))throw Error('Invalid text');
          done(parseRecipe(text));
        }else throw Error('Invalid file');
      }catch{error.textContent='Ce fichier ne peut pas être importé.';}
      finally{setBusy(false);}
    }
    form.querySelectorAll('[data-file]').forEach(button=>button.onclick=()=>{
      const field=form.elements[button.dataset.file];
      field.value='';
      field.click();
    });
    form.onchange=e=>{if(e.target.files?.[0])importFile(e.target.files[0]);};
    form.onsubmit=async e=>{
      e.preventDefault();
      if(busy)return;
      const text=form.elements.paste.value.trim();
      if(!text){error.textContent='Colle un lien ou le texte de la recette.';return;}
      setBusy(true);
      try{
        if(/^https?:\/\/\S+$/i.test(text)){
          const url=new URL(text);
          if(url.username||url.password)throw Error('Invalid link');
          done(await example(url.href));
        }else done(parseRecipe(text));
      }catch{error.textContent='Source illisible. Vérifie le lien ou le texte.';}
      finally{setBusy(false);}
    };
    dialog.showModal();
  };
}

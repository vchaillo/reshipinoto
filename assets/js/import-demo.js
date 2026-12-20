import {icon} from './ink.js?v=tiles1';
import {catalog} from './account.js?v=flow1';
import {budget,euros} from './budget.js';

const methods=[
  ['url','Coller un lien','Adresse d’une recette','M10 14l4-4M7 12l-2 2a4 4 0 005 6l4-4M17 12l2-2a4 4 0 00-5-6l-4 4'],
  ['camera','Prendre une photo','Livre ou fiche manuscrite','M3 7h5l2-3h4l2 3h5v13H3z M16 13a4 4 0 11-8 0 4 4 0 018 0'],
  ['file','Choisir un fichier','Image ou texte (.txt, .md)','M5 3h9l5 5v13H5z M14 3v6h5M8 13h8m-8 4h6'],
  ['text','Coller du texte','Ingrédients et préparation','M4 5h16M4 10h12M4 15h16M4 20h8'],
  ['manual','Créer manuellement','Commencer avec une fiche vierge','M4 16L17 3l4 4L8 20l-5 1z M14 6l4 4']
];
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
  const r=match||rows.find(r=>r.id==='quiche-lorraine')||rows.find(r=>r.sections?.Préparation?.length);
  if(!r)throw Error('Aucun exemple disponible. Essaie la saisie manuelle.');
  const lines=key=>(r.sections[key]||[]).map(l=>(l.kind==='group'?'## ':'')+l.text).join('\n');
  const price=budget(r);
  return {name:r.name,category:r.category,summary:r.summary,servings:r.yield?.unit==='personne'?r.yield.base:'',
    ingredients:lines('Ingrédients'),notes:lines('Préparation'),cooking:lines('Cuisson'),tips:lines('Notes'),
    vegetarian:r.vegetarian,url:url||'',notice:match?'Démo · Fiche du catalogue correspondant au lien.':'Démo · Exemple du catalogue. Ta source n’a pas été analysée.',
    stats:price?'Budget indicatif de l’exemple · '+euros(price.amount)+' / '+price.unit:''};
}

export function recipeCreator(signal,edit){
  return ({title='',ingredient=''}={})=>{
    const dialog=document.createElement('dialog');
    dialog.className='book-dialog creator';
    dialog.setAttribute('aria-labelledby','creator-title');
    dialog.innerHTML=`<header><h2 id="creator-title">Nouvelle recette</h2><button aria-label="Fermer">${icon('close')}</button></header>
      <div class="methods">${methods.map(([id,name,hint,path])=>`<button data-method="${id}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>
        <span>${name}<small>${hint}</small></span>${icon('next')}</button>`).join('')}</div>
      <form hidden>
        <label data-source="url">Lien de la recette<input type="url" name="link" placeholder="https://…" maxlength="2048"></label>
        <label data-source="text">Texte de la recette<textarea name="paste" rows="7" placeholder="Titre, ingrédients, préparation…" maxlength="60000"></textarea></label>
        <label data-source="camera">Photo<input type="file" name="camera" accept="image/*" capture="environment"></label>
        <label data-source="file">Fichier<input type="file" name="file" accept="image/*,.txt,.md,text/plain"></label>
        <img hidden alt="Aperçu de la source"><p role="alert"></p>
        <div><button type="button" class="back">Retour</button><button class="book-cta">Préparer la fiche</button></div>
      </form>
      <p class="fine">Import IA · Démonstration. Le texte est découpé sur cet appareil. Pour les liens et photos, une fiche exemple est proposée. Aucun fichier n’est envoyé.</p>`;
    document.body.append(dialog);
    const form=dialog.querySelector('form'),choices=dialog.querySelector('.methods'),image=form.querySelector('img');
    const error=form.querySelector('[role=alert]'),submit=form.querySelector('.book-cta');
    let method,objectURL;
    function cleanup(){
      if(objectURL)URL.revokeObjectURL(objectURL);
      objectURL=null;
      image.hidden=true;
    }
    const close=()=>dialog.close();
    signal.addEventListener('abort',close,{once:true});
    dialog.onclose=()=>{cleanup();signal.removeEventListener('abort',close);dialog.remove();};
    dialog.querySelector('header button').onclick=close;
    form.querySelector('.back').onclick=()=>{
      cleanup();form.reset();form.hidden=true;choices.hidden=false;error.textContent='';
      choices.querySelector('[data-method="'+method+'"]').focus();
    };
    choices.onclick=e=>{
      method=e.target.closest('button')?.dataset.method;
      if(!method)return;
      if(method==='manual'){close();edit({name:title||'',ingredients:ingredient||''});return;}
      choices.hidden=true;form.hidden=false;
      for(const field of form.querySelectorAll('label')){
        field.hidden=field.dataset.source!==method;
        const input=field.lastElementChild;
        input.disabled=field.hidden;input.required=!field.hidden;
        if(!field.hidden){input.focus();if(input.type==='file')input.click();}
      }
    };
    form.onchange=e=>{
      const file=e.target.files?.[0];
      cleanup();
      if(file?.type.startsWith('image/')){
        image.src=objectURL=URL.createObjectURL(file);
        image.hidden=false;
      }
    };
    form.onsubmit=async e=>{
      e.preventDefault();
      if(submit.disabled)return;
      error.textContent='';
      submit.disabled=true;submit.textContent='Préparation…';
      form.querySelector('.back').disabled=true;
      try{
        let item;
        if(method==='url'){
          const url=new URL(form.elements.link.value.trim());
          if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error('Lien non valide');
          item=await example(url.href);
        }else{
          let text=form.elements.paste.value;
          if(method!=='text'){
            const file=form.elements[method].files[0];
            if(file.type.startsWith('image/')){
              await image.decode();
              item=await example();
            }else if(method==='file'&&/\.(txt|md)$/i.test(file.name)&&file.size<=240000)text=await file.text();
            else throw Error('Format non valide');
          }
          if(!item){
            if(!text.trim()||text.length>60000||text.includes('\0'))throw Error('Texte non valide');
            item=parseRecipe(text);
          }
        }
        if(!dialog.open||signal.aborted)return;
        close();edit({...item,stage:'review'});
      }catch{error.textContent='Source illisible. Vérifie le lien, l’image ou le texte (60 000 caractères maximum).';}
      finally{submit.disabled=false;submit.textContent='Préparer la fiche';form.querySelector('.back').disabled=false;}
    };
    dialog.showModal();
  };
}

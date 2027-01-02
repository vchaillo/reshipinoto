import {recipeCreator} from './import-demo.js?v=variants55';
import {icon} from './ink.js?v=compat1';
import {prepareSheet,dismissSheet} from './dialogs.js?v=compat1';
import { suggestChefs } from './chefs.js?v=compat1';
import { toRecipe, readIdeas } from './local-recipes.js?v=compat1';
import { renderRecipe } from './recipe-view.js?v=variants55';

export function createEditor(signal) {
const get=id=>document.getElementById(id);
const form=get('draft');
const inputs=['name','chef','url','prepMinutes','servings','category','stage','summary','tips'];
let photo='', session=0, pending=false, sourceURL;
function resize(area) {
  area.style.height='auto';
  area.style.height=area.scrollHeight+3+'px';
}
function resizeAll() {
  if(get('editor').open && !get('form-view').hidden) form.querySelectorAll('textarea').forEach(resize);
}
window.addEventListener('resize',resizeAll,{signal});
form.oninput=event=>{
  if(event.target.matches('textarea')) resize(event.target);
};
function rows(root,field,action,label,text=''){
  const host=get(root),addLine=get(action);
  host.className='compose-rows';
  host.replaceChildren();
  const addGroup=addLine.nextElementSibling||document.createElement('button');
  addGroup.type='button';
  addGroup.className='add-section';
  addGroup.textContent='＋ Section';
  addLine.after(addGroup);
  function refresh(){
    let number=0;
    for(const block of host.children){
      const heading=block.querySelector('.compose-heading');
      if(heading){
        heading.querySelector('.up').disabled=!block.previousElementSibling?.querySelector('.compose-heading');
        heading.querySelector('.down').disabled=!block.nextElementSibling;
      }
      for(const row of block.querySelectorAll('.compose-line')){
        const area=row.querySelector('textarea');
        area.removeAttribute('id');
        if(!number)area.id=field;
        row.dataset.number=String(++number);
        row.querySelector('.up').disabled=!row.previousElementSibling?.classList.contains('compose-line')&&!block.previousElementSibling;
        row.querySelector('.down').disabled=!row.nextElementSibling&&!block.nextElementSibling;
      }
    }
    const first=host.firstElementChild;
    const unnamed=first&&!first.querySelector('.compose-heading');
    let nameButton=host.previousElementSibling;
    if(!nameButton?.classList.contains('name-block')){
      nameButton=control('Nommer cette section','Nommer cette section','name-block',()=>{});
      host.before(nameButton);
    }
    nameButton.hidden=!unnamed||!host.querySelector('.compose-heading');
    nameButton.onclick=()=>{
      const title=makeRow(first,'',true);
      first.prepend(title.parentElement);
      focus(title);
    };
    resizeAll();
  }
  function focus(node){
    refresh();
    node.focus({preventScroll:true});
    node.scrollIntoView({block:'nearest'});
  }
  function control(symbol,name,cls,fn){
    const button=document.createElement('button');
    button.type='button';
    button.className=cls;
    button.textContent=symbol;
    button.setAttribute('aria-label',name);
    button.title=name;
    button.onclick=fn;
    return button;
  }
  function makeRow(block,value,heading=false,after=null){
    const row=document.createElement('div');
    row.className=heading?'compose-heading':'compose-line';
    const area=document.createElement('textarea');
    area.rows=1;
    area.value=value;
    area.placeholder=heading?'Nom de la section':label;
    area.setAttribute('aria-label',heading?'Nom de la section':label);
    if(heading)area.required=true;
    function move(up){
      const current=row.parentElement;
      const adjacent=up?current.previousElementSibling:current.nextElementSibling;
      if(heading){
        if(!adjacent)return;
        if(up)adjacent.before(current);else adjacent.after(current);
      }else if(up&&row.previousElementSibling?.classList.contains('compose-line')){
        row.previousElementSibling.before(row);
      }else if(!up&&row.nextElementSibling){
        row.nextElementSibling.after(row);
      }else if(adjacent){
        if(up)adjacent.append(row);
        else adjacent.querySelector('.compose-heading').after(row);
      }
      refresh();
      row.scrollIntoView({block:'nearest'});
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        (heading?current:row).animate([{opacity:.55,transform:'translateY('+(up?8:-8)+'px)'},{opacity:1,transform:'none'}],{duration:210});
    }
    function remove(){
      const current=row.parentElement;
      if(heading){
        row.remove();
        if(current.previousElementSibling){
          current.previousElementSibling.append(...current.children);
          current.remove();
        }else if(!current.childElementCount)current.remove();
      }else row.remove();
      if(!host.querySelector('.compose-line'))appendLine();
      if(!current.childElementCount)current.remove();
      refresh();
    }
    const target=heading?'la section':'la ligne';
    row.append(area,control('↑','Monter '+target,'up',()=>move(true)),
      control('↓','Descendre '+target,'down',()=>move(false)),
      control('×',heading?'Retirer le titre et conserver les lignes':'Supprimer la ligne','remove',remove));
    if(heading){
      row.append(control(addLine.textContent,'Ajouter une ligne dans cette section','add-here',
        ()=>focus(makeRow(row.parentElement,''))));
    }
    if(after)after.after(row);else block.append(row);
    area.onkeydown=e=>{
      if(e.key!=='Enter'||e.isComposing)return;
      e.preventDefault();
      if(heading&&row.nextElementSibling)return focus(row.nextElementSibling.querySelector('textarea'));
      const tail=area.value.slice(area.selectionEnd);
      area.value=area.value.slice(0,area.selectionStart);
      focus(makeRow(row.parentElement,tail,false,row));
    };
    return area;
  }
  function group(title){
    const block=document.createElement('div');
    host.append(block);
    if(title!==undefined)makeRow(block,title,true);
    return block;
  }
  function appendLine(){
    return makeRow(host.lastElementChild||group(),'');
  }
  let block;
  for(const line of String(text||'').split('\n')){
    if(line.startsWith('## '))block=group(line.slice(3));
    else makeRow(block||=group(),line);
  }
  addLine.onclick=()=>focus(appendLine());
  addGroup.onclick=()=>{
    if(host.childElementCount===1&&host.querySelectorAll('textarea').length===1&&!host.querySelector('textarea').value.trim())host.replaceChildren();
    const next=group('');
    makeRow(next,'');
    focus(next.querySelector('textarea'));
  };
  refresh();
}
function picture(src) {
  photo=src||'';
  get('photo').hidden=get('remove-photo').hidden=!photo;
  if(photo) get('photo').src=photo;
  else get('photo').removeAttribute('src');
}
get('remove-photo').onclick=()=>picture('');
get('upload').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  const token=session;
  pending=true;
  try {
    const image=await createImageBitmap(file);
    const scale=Math.min(1,1152/Math.max(image.width,image.height));
    const canvas=document.createElement('canvas');
    canvas.width=image.width*scale;
    canvas.height=image.height*scale;
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    image.close();
    if(token===session) picture(canvas.toDataURL('image/jpeg',.78));
  } catch {
    get('error').textContent='Photo illisible. Essaie une image JPEG ou PNG.';
  } finally {if(token===session) pending=false;e.target.value='';}
};
function values() {
  const read=id=>Array.from(get(id).querySelectorAll('textarea'),area=>area.value.trim()?(area.closest('.compose-heading')?'## ':'')+area.value.trim():'').filter(Boolean).join('\n');
  return {...Object.fromEntries(inputs.map(id=>[id,get(id).value.trim()])),photo,variantOf:get('variant-base')?.value||'',
    ingredients:read('ingredient-rows'),notes:read('step-rows'),cooking:read('heat-rows')};
}
function preview(show) {
  get('form-view').hidden=show;
  get('preview').hidden=!show;
  const toggle=get('toggle-view');
  const label=show?'Modifier':'Aperçu';
  toggle.setAttribute('aria-label',label);toggle.title=label;toggle.setAttribute('aria-pressed',String(show));
  toggle.innerHTML=show?'<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16L17 3l4 4L8 20l-5 1z M14 6l4 4"/></svg>':'<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
  if(show) {
    const item=values();
    item.name ||= 'Sans titre';
    get('preview').innerHTML=renderRecipe(toRecipe({...item,id:'preview'}),{preview:true,printing:true});
  } else {
    get('preview').replaceChildren();
    resizeAll();
  }
  form.querySelector('.sheet-inner').scrollTop=0;
}
get('toggle-view').onclick=()=>preview(get('preview').hidden);
prepareSheet(get('editor'));
get('cancel').innerHTML=icon('close');
get('cancel').onclick=()=>dismissSheet(get('editor'));
form.noValidate=true;
function clearSource(){
  if(sourceURL)URL.revokeObjectURL(sourceURL);
  sourceURL=null;
  get('source-reference').hidden=true;
  get('source-reference-image').removeAttribute('src');
}
get('editor').addEventListener('close',clearSource,{signal});
signal.addEventListener('abort',clearSource,{once:true});
get('source-reference-remove').onclick=clearSource;
function applySource(item,file){
  if(!get('editor').open)return;
  preview(false);
  for(const id of inputs)if(id!=='stage'&&item[id]!==undefined&&item[id]!=='')get(id).value=item[id];
  if(item.vegetarian!==undefined)get('recipe-veg').checked=!!item.vegetarian;
  for(const [key,root,field,action,label] of [
    ['ingredients','ingredient-rows','ingredients','add-ingredient','Quantité et ingrédient'],
    ['notes','step-rows','notes','add-step','Décris cette étape…'],
    ['cooking','heat-rows','cooking','add-heat','Durée, température…']
  ])if(item[key])rows(root,field,action,label,item[key]);
  if(file){
    clearSource();
    sourceURL=URL.createObjectURL(file);
    get('source-reference-image').src=sourceURL;
    get('source-reference').hidden=false;
  }
  get('mock').hidden=!item.notice;
  get('mock-info').textContent=item.notice||'';
  get('mock-stats').textContent=item.stats||'';
  resizeAll();
}
const assistant=get('recipe-assistant');
assistant.innerHTML=icon('sparkles');
assistant.onclick=recipeCreator(signal,applySource);
function openEditor(item, options, commit) {
  session++;
  clearSource();
  get('veg-label').hidden=!options.managed;
  get('recipe-veg').checked=!!item.vegetarian;
  try { suggestChefs(readIdeas()); } catch { suggestChefs([]); }
  pending=false;
  for(const id of inputs) get(id).value=item[id] || '';
  get('category').value ||= 'Autres';
  const base=get('variant-base'),baseField=get('variant-field');
  if(base&&baseField){
    baseField.hidden=!options.managed;
    const selected=item.variantOf||'';
    base.replaceChildren(new Option('Aucune · recette autonome',''),...(options.bases||[]).map(row=>new Option(row.name,row.id)));
    if(selected&&![...base.options].some(option=>option.value===selected))base.append(new Option('Recette de base indisponible',selected));
    base.value=selected;
    base.disabled=!!options.isBase;
    get('variant-help').hidden=!options.isBase;
  }
  get('stage').value=item.stage || 'incomplete';
  get('heading').textContent=options.editing?'Modifier la recette':'Nouvelle recette';
  get('mock').hidden=!options.notice;
  get('mock-info').textContent=options.notice||'';
  get('mock-stats').textContent=options.stats||'';
  get('error').textContent='';
  picture(options.id?'assets/images/'+options.id+'.webp':item.photo);
  rows('ingredient-rows','ingredients','add-ingredient','Quantité et ingrédient',item.ingredients);
  rows('step-rows','notes','add-step','Décris cette étape…',item.notes);
  rows('heat-rows','cooking','add-heat','Durée, température…',item.cooking);
  get('editor').showModal();
  preview(Boolean(options.id));
  if(!options.editing&&!options.id)get('name').focus({preventScroll:true});
  const submit=form.querySelector('.action');
  function label(){ submit.textContent=options.demo && get('stage').value==='done'?'Ajouter au carnet':'Enregistrer'; }
  get('stage').onchange=label;
  label();
  form.onsubmit=async e=>{
    e.preventDefault();
    const item=values();
    item.vegetarian=get("recipe-veg").checked;
    const message=get('error');
    message.textContent='';
    if([...form.querySelectorAll('.compose-heading textarea')].some(a=>!a.value.trim())){
      preview(false);
      message.textContent='Donne un nom à chaque section.';
      [...form.querySelectorAll('.compose-heading textarea')].find(a=>!a.value.trim()).focus();
      return;
    }
    if(!form.checkValidity() || !item.name) {
      preview(false);
      if(!item.name) get('name').focus();
      form.reportValidity();
      return;
    }
    if(pending) message.textContent='La photo est en cours de chargement.';
    else if(item.stage==='done' && !item.ingredients && !item.notes && (!item.url || options.demo))
      message.textContent='Ajoute des ingrédients ou une étape, ou garde cette idée à tester.';
    else {
      submit.disabled=true;
      try{
        if(await commit(item)){if(!signal.aborted)dismissSheet(get('editor'));return;}
        message.textContent='Enregistrement impossible. Vérifie le stockage local ou retire la photo.';
      }catch(error){message.textContent=(/^(Ajoute|Cette recette)/.test(error.message))?error.message:'Enregistrement impossible. Vérifie la connexion ou réduis la taille de la photo.';}
      finally{submit.disabled=false;}
    }
    form.querySelector('.sheet-inner').scrollTop=0;
  };
}
return openEditor;
}


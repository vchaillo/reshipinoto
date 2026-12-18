import { suggestChefs } from './chefs.js';
import { toRecipe, readIdeas } from './local-recipes.js?v=chef1';
import { renderRecipe } from './recipe-view.js?v=spa1';

export function createEditor(signal) {
const get=id=>document.getElementById(id);
const form=get('draft');
const inputs=['name','chef','url','prepMinutes','servings','category','stage','summary','tips','cooking'];
let photo='', session=0, pending=false;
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
function rows(isStep, text) {
  const parent=get(isStep?'step-rows':'ingredient-rows');
  const field=isStep?'notes':'ingredients';
  function add(value='',after=null) {
    const row=document.createElement(isStep?'li':'div');
    if(!isStep) row.className='check-row';
    const area=document.createElement('textarea');
    area.rows=1;
    area.value=value;
    area.placeholder=isStep?'Décris cette étape…':'Quantité et ingrédient';
    area.setAttribute('aria-label',isStep?'Étape':'Ingrédient');
    const remove=document.createElement('button');
    remove.type='button';
    remove.textContent='×';
    remove.setAttribute('aria-label',isStep?'Supprimer cette étape':'Supprimer cet ingrédient');
    remove.onclick=()=>{
      if(parent.childElementCount===1) {area.value='';area.focus();resize(area);}
      else row.remove();
      parent.querySelector('textarea').id=field;
    };
    area.onkeydown=e=>{
      if(e.key==='Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        const tail=area.value.slice(area.selectionEnd);
        area.value=area.value.slice(0,area.selectionStart);
        resize(area);
        add(tail,row).focus();
      }
    };
    row.append(area,remove);
    if(after) after.after(row); else parent.append(row);
    if(parent.firstElementChild===row) area.id=field;
    resize(area);
    return area;
  }
  parent.replaceChildren();
  (text||'').split('\n').forEach(value=>add(value));
  get(isStep?'add-step':'add-ingredient').onclick=()=>add().focus();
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
  const read=id=>Array.from(get(id).querySelectorAll('textarea'),area=>area.value.trim()).filter(Boolean).join('\n');
  return {...Object.fromEntries(inputs.map(id=>[id,get(id).value.trim()])),photo,
    ingredients:read('ingredient-rows'),notes:read('step-rows')};
}
function preview(show) {
  get('form-view').hidden=show;
  get('preview').hidden=!show;
  get('toggle-view').textContent=show?'Modifier':'Aperçu';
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
get('cancel').onclick=()=>get('editor').close();
form.noValidate=true;
function openEditor(item, options, commit) {
  session++;
  get('veg-label').hidden=!options.managed;
  get('recipe-veg').checked=!!item.vegetarian;
  try { suggestChefs(readIdeas()); } catch { suggestChefs([]); }
  pending=false;
  for(const id of inputs) get(id).value=item[id] || '';
  get('category').value ||= 'Autres';
  get('stage').value=item.stage || (item.url?'try':'find');
  get('heading').textContent=options.editing?'Modifier la recette':options.demo?'Importer une recette':'Nouvelle recette';
  get('mock').hidden=!options.demo;
  get('mock-info').textContent=options.id?'Exemple du carnet. Les repères ci-dessous concernent la fiche de départ.':'Lien conservé sans analyse en ligne. Complète ta fiche avant de l’ajouter.';
  get('mock-stats').textContent=options.stats||'';
  get('error').textContent='';
  picture(options.id?'assets/images/'+options.id+'.webp':item.photo);
  rows(false,item.ingredients);
  rows(true,item.notes);
  get('editor').showModal();
  preview(Boolean(options.id));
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
        if(await commit(item)){if(!signal.aborted)get('editor').close();return;}
        message.textContent='Enregistrement impossible. Vérifie le stockage local ou retire la photo.';
      }catch(error){message.textContent=error.message.startsWith('Ajoute')?error.message:'Enregistrement impossible. Vérifie la connexion ou réduis la taille de la photo.';}
      finally{submit.disabled=false;}
    }
    form.querySelector('.sheet-inner').scrollTop=0;
  };
}
return openEditor;
}

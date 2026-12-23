import {icon} from './ink.js?v=compat1';

export const normalizeSearch=value=>String(value??'').toLocaleLowerCase('fr')
  .replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'');

export function bindSearchClear(input){
  const host=input.closest('.search')||input.parentElement;
  let button=host.querySelector('.clear-search');
  if(!button){
    button=document.createElement('button');
    button.type='button';
    button.className='clear-search';
    button.setAttribute('aria-label','Effacer la recherche');
    button.title='Effacer la recherche';
    button.innerHTML=icon('close');
    input.after(button);
  }
  const paint=()=>{button.hidden=!input.value.length;};
  if(input._paintClear)input.removeEventListener('input',input._paintClear);
  input._paintClear=paint;
  input.addEventListener('input',paint);
  // Keep the keyboard open when the clear button is tapped.
  button.onpointerdown=event=>event.preventDefault();
  button.onclick=event=>{
    event.preventDefault();
    input.value='';
    input.focus({preventScroll:true});
    input.dispatchEvent(new Event('input',{bubbles:true}));
  };
  paint();
  return paint;
}

export function searchIndex(recipes,label=r=>r.name){
  return recipes.map(recipe=>{
    const name=normalizeSearch(recipe.name+' '+label(recipe));
    return {recipe,name,text:normalizeSearch([
      name,recipe.chef,recipe.summary,recipe.category,...(recipe.categories||[]),
      ...(recipe.sections?.Ingrédients||[]).map(line=>line.text)
    ].join(' '))};
  });
}
export function searchMatches(index,query){
  const normalized=normalizeSearch(query).trim();
  const words=normalized.split(/\s+/).filter(Boolean);
  if(!words.length)return [];
  const score=item=>item.name.includes(normalized)?2:words.every(word=>item.name.includes(word))?1:0;
  return index.filter(item=>words.every(word=>item.text.includes(word)))
    .sort((a,b)=>score(b)-score(a)||a.recipe.name.localeCompare(b.recipe.name,'fr'))
    .map(item=>item.recipe);
}

import { minutes, fitsTime } from './prep.js?v=compat1';
import { icon } from './ink.js?v=compat1';
import { dietFilter,preferredDiet } from './diet.js?v=compat1';
import { seasonalRecipes } from './catalog.js?v=compat1';
import { names } from './chefs.js?v=compat1';
import { account,profile } from './account.js?v=compat1';
import { escape } from './recipe-view.js?v=compat1';
import { budget } from './budget.js?v=compat1';
const normalize = (value) => value.toLocaleLowerCase('fr')
  .replaceAll('œ', 'oe').normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function recipeFilters(recipes,search,updateCatalog,{notebook=false}={}){
  const filters=document.querySelector('#filters');
  const searchHost=search.closest('.search')||search.parentElement;
  let clear=searchHost.querySelector('.clear-search');
  if(!clear){
    clear=document.createElement('button');
    clear.className='clear-search';clear.type='button';
    clear.setAttribute('aria-label','Effacer la recherche');clear.title='Effacer la recherche';
    clear.innerHTML=icon('close');
    searchHost.append(clear);
  }
  const paintSearch=()=>{clear.hidden=!search.value;};
  if(search._paintClear)search.removeEventListener('input',search._paintClear);
  search._paintClear=paintSearch;
  search.addEventListener('input',paintSearch);
  clear.onclick=event=>{
    event.preventDefault();search.value='';
    search.dispatchEvent(new Event('input',{bubbles:true}));search.focus();
  };
  paintSearch();
  const season=document.querySelector('#season-filter');
  let seasonal=false;
  season.innerHTML=icon('season');
  document.querySelector('#vegetarian').innerHTML=icon('carrot');
  document.querySelector('#vegan').innerHTML=icon('sprig');
  season.addEventListener('click',()=>{
    seasonal=!seasonal;
    season.setAttribute('aria-pressed',String(seasonal));
    updateCatalog();
  });
  let acceptDiet=dietFilter(recipes,undefined,{...account.food,base:profile.diet});
  const accepts=(id,diet)=>acceptDiet(id,diet);
  let preferred=preferredDiet(account,profile);
  const order=document.querySelector('#sort');
  order.addEventListener('change',updateCatalog);
  const types=['Apéritifs','Entrées','Plats','Desserts','Sauces','Condiments','Pâtes'];
  const rank=r=>types.includes(r.category)?types.indexOf(r.category):types.length;
  const cost=r=>budget(r)?.amount ?? Infinity;
  function compare({recipe:a},{recipe:b}) {
    const byName=a.name.localeCompare(b.name,'fr');
    switch(order.value){
      case 'name': return byName;
      case 'chef': return Number(!a.chef)-Number(!b.chef) || (a.chef||'').localeCompare(b.chef||'','fr') || byName;
      case 'type': return rank(a)-rank(b) || byName;
      case 'fast': return minutes(a)-minutes(b)||byName;
      case 'slow': return minutes(b)-minutes(a)||byName;
      case 'budget': return cost(a)-cost(b) || byName;
      case 'oldest': return (a.addedAt||'z').localeCompare(b.addedAt||'z') || byName;
      default: return (b.addedAt||'').localeCompare(a.addedAt||'') || byName;
    }
  }
  const chefFilter=document.querySelector('#chef-filter');
  function refreshChefs() {
    const current=chefFilter.value;
    const options=names(recipes).map(name=>`<option value="${escape(name)}">${escape(name)}</option>`).join('');
    chefFilter.innerHTML='<option value="">Tous les chefs</option>'+options+'<option value=":none">Sans chef</option>';
    chefFilter.value=current;
    if(chefFilter.selectedIndex<0)chefFilter.value='';
    if(!notebook)document.querySelector('#chef-names').innerHTML=options;
  }
  refreshChefs();
  chefFilter.addEventListener('change',updateCatalog);
  const dietButtons=['vegetarian','vegan','preferred'].map(id=>document.querySelector('#'+id));
  let diet=preferred;
  function paintDiet(){
    for(const [index,value] of ['vegetarian','vegan',preferred].entries()){
      const button=dietButtons[index];
      button.setAttribute?.('aria-pressed',String(diet===value&&diet!=='all'));
      if(index===2)button.hidden=['all','vegetarian','vegan'].includes(preferred);
    }
  }
  dietButtons.forEach((button,index)=>button.addEventListener('click',()=>{
    const choice=['vegetarian','vegan',preferred][index];
    diet=diet===choice?'all':choice;
    paintDiet();
    updateCatalog();
  }));
  paintDiet();
  const prep=document.querySelector('#prep-filter');
  prep.addEventListener('change',updateCatalog);
  const priceFilter = document.querySelector('#price-filter');
  priceFilter.addEventListener('change', updateCatalog);

  const favoriteFilter=document.querySelector('#saved-only');
  favoriteFilter.hidden=notebook||!account.user;
  favoriteFilter.innerHTML=icon('save');
  let savedOnly=false;
  favoriteFilter.addEventListener('click',()=>{
    savedOnly=!savedOnly;
    favoriteFilter.setAttribute('aria-pressed',String(savedOnly));
    favoriteFilter.innerHTML=icon('save',savedOnly);
    updateCatalog();
  });
  const allCategory = 'Tout';
  const categories = ()=>[allCategory, ...new Set([...types,...recipes.flatMap((recipe) => recipe.categories)])];
  const index = ()=>recipes.slice().sort((a,b) => Number(a.incomplete) - Number(b.incomplete) || a.name.localeCompare(b.name, "fr")).map((recipe) => ({
    recipe,
    text: normalize([recipe.name, recipe.summary, ...recipe.categories,
      ...(recipe.sections['Ingrédients']||[]).map(({text}) => text)].join(' ')),
  }));
  const searchable=index();
  let category = allCategory;
  function getResults() {
    paintSearch();
    const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    const current=seasonal?new Set(seasonalRecipes(recipes,new Date().getMonth()+1,
      {includeUnpictured:true}).map(item=>item.recipe.id)):null;
    return searchable.filter(({recipe, text}) =>
      (!current || current.has(recipe.id)) &&
      (!chefFilter.value || (recipe.chef || ':none')===chefFilter.value) &&
      fitsTime(recipe,prep.value) &&
      (!priceFilter.value || budget(recipe)?.level === Number(priceFilter.value)) &&
      accepts(recipe.id,diet) && (!savedOnly || profile.saved.includes(recipe.id)) &&
      (category === allCategory || recipe.categories.includes(category)) && words.every((word) => text.includes(word) || normalize(window.recipeLabel?.(recipe.name)||"").includes(word) || normalize(recipe.chef || "").includes(word))).sort(compare);
  }
  filters.innerHTML = categories().map(item =>
    `<option value="${escape(item)}">${item===allCategory?'Tous les types':escape(item)}</option>`).join('');
  filters.addEventListener('change', () => {
    category = filters.value;
    updateCatalog();
  });
  if(notebook)search.oninput=updateCatalog;
  else search.addEventListener('input',updateCatalog);

  const bar=order.closest?.('.filters-row');
  if(bar){
    const toggle=bar.querySelector('#toggle-filters');
    const panel=bar.querySelector('#filter-panel');
    const badge=toggle.querySelector('b');
    const workflow=bar.querySelector('#workflow');
    const selects=[filters,prep,chefFilter,priceFilter];
    if(notebook)selects.push(bar.querySelector('#book-scope'));
    toggle.insertAdjacentHTML('afterbegin',icon('sliders'));
    order.parentNode.insertAdjacentHTML('afterbegin',icon('sort'));
    const paint=()=>{
      const count=selects.filter(select=>select.selectedIndex>0).length+
        Number(diet!=='all')+Number(savedOnly)+Number(seasonal)+Number(!!workflow&&workflow.value!=='all');
      badge.hidden=!count;
      badge.textContent=String(count);
      toggle.classList.toggle('active',count>0);
      order.parentNode.classList.toggle('active',order.selectedIndex>0);
      order.parentNode.title=order.selectedOptions[0].textContent;
    };
    function expand(open){
      toggle.setAttribute('aria-expanded',String(open));
      panel.inert=!open;
    }
    toggle.onclick=()=>expand(panel.inert);
    bar.onkeydown=event=>{
      if(event.key==='Escape'&&!panel.inert){expand(false);toggle.focus();}
    };
    bar.querySelector('#reset-filters').onclick=()=>{
      for(const select of selects)select.selectedIndex=0;
      if(workflow)workflow.value='all';
      category=allCategory;
      seasonal=false;
      season.setAttribute('aria-pressed','false');
      savedOnly=false;
      favoriteFilter.setAttribute('aria-pressed','false');
      favoriteFilter.innerHTML=icon('save');
      diet='all';
      paintDiet();
      updateCatalog();
    };
    bar.addEventListener('change',paint);
    bar.addEventListener('click',paint);
    paint();
  }

  function refresh(){
    searchable.splice(0,searchable.length,...index());
    acceptDiet=dietFilter(recipes,undefined,{...account.food,base:profile.diet});
    const old=preferred;preferred=preferredDiet(account,profile);
    if(diet===old)diet=preferred;
    filters.innerHTML=categories().map(item=>`<option value="${escape(item)}">${item===allCategory?'Tous les types':escape(item)}</option>`).join('');
    filters.value=category;
    if(filters.selectedIndex<0){category=allCategory;filters.value=category;}
    refreshChefs();paintDiet();paintSearch();
  }
  return {getResults,searchable,refreshChefs,accepts,preferred,refresh};
}

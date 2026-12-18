import { minutes, fitsTime } from './prep.js';
import { icon } from './ink.js?v=tiles1';
import { dietFilter,preferredDiet } from './diet.js?v=book2';
import { seasonalRecipes } from './catalog.js?v=season2';
import { names } from './chefs.js?v=flow1';
import { account,profile } from './account.js?v=flow1';
import { escape } from './recipe-view.js?v=ink1';
import { budget } from './budget.js';
const normalize = (value) => value.toLocaleLowerCase('fr')
  .replaceAll('œ', 'oe').normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function recipeFilters(recipes,search,updateCatalog,{notebook=false}={}){
  const filters=document.querySelector('#filters');
  const season=document.querySelector('#season-filter');
  let seasonal;
  season.addEventListener('change',()=>{
    const first=Number(season.value);
    const months=first?[first,first%12+1,(first+1)%12+1]:[new Date().getMonth()+1];
    seasonal=season.value?new Set(months.flatMap(month=>
      seasonalRecipes(recipes,month,{includeUnpictured:true}).map(item=>item.recipe.id)
    )):null;
    updateCatalog();
  });
  const accepts=dietFilter(recipes,undefined,{...account.food,base:profile.diet});
  const preferred=preferredDiet(account,profile);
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
    favoriteFilter.innerHTML=icon('save',savedOnly)+'Sauvegardées';
    updateCatalog();
  });
  const allCategory = 'Tout';
  const categories = [allCategory, ...new Set([...types,...recipes.flatMap((recipe) => recipe.categories)])];
  const searchable = recipes.slice().sort((a,b) => Number(a.incomplete) - Number(b.incomplete) || a.name.localeCompare(b.name, "fr")).map((recipe) => ({
    recipe,
    text: normalize([recipe.name, recipe.summary, ...recipe.categories,
      ...(recipe.sections['Ingrédients']||[]).map(({text}) => text)].join(' ')),
  }));
  let category = allCategory;
  function getResults() {
    const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    return searchable.filter(({recipe, text}) =>
      (!seasonal || seasonal.has(recipe.id)) &&
      (!chefFilter.value || (recipe.chef || ':none')===chefFilter.value) &&
      fitsTime(recipe,prep.value) &&
      (!priceFilter.value || budget(recipe)?.level === Number(priceFilter.value)) &&
      accepts(recipe.id,diet) && (!savedOnly || profile.saved.includes(recipe.id)) &&
      (category === allCategory || recipe.categories.includes(category)) && words.every((word) => text.includes(word) || normalize(recipe.chef || "").includes(word))).sort(compare);
  }
  filters.innerHTML = categories.map(item =>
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
    const selects=[filters,prep,season,chefFilter,priceFilter];
    toggle.insertAdjacentHTML('afterbegin',icon('sliders'));
    order.parentNode.insertAdjacentHTML('afterbegin',icon('sort'));
    for(const button of [dietButtons[0],dietButtons[1],favoriteFilter]){
      button.append(button===favoriteFilter?'Sauvegardées':button.getAttribute('aria-label'));
    }
    const paint=()=>{
      const count=selects.filter(select=>select.selectedIndex>0).length+
        Number(diet!=='all')+Number(savedOnly)+Number(!!workflow&&workflow.value!=='all');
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
      seasonal=null;
      savedOnly=false;
      favoriteFilter.setAttribute('aria-pressed','false');
      favoriteFilter.innerHTML=icon('save')+'Sauvegardées';
      diet='all';
      paintDiet();
      updateCatalog();
    };
    bar.addEventListener('change',paint);
    bar.addEventListener('click',paint);
    paint();
  }

  return {getResults,searchable,refreshChefs,accepts,preferred};
}

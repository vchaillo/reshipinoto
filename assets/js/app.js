import { cookingMode } from './cooking.js';
import { suggest } from './missing.js';
import { recipeScreen } from './screen.js?v=flow1';
import { dietFilter,preferredDiet } from './diet.js?v=book2';
import { attachAllergens } from './allergens.js';
import { seasonalRecipes, ingredientLinks } from './catalog.js?v=season2';
import { carousel } from './carousel.js?v=flow1';
import { addItems } from './cart.js?v=flow1';
import { chefFor, setChef, names } from './chefs.js?v=flow1';
import { catalog,account,profile,saveProfile,privateRecipe } from './account.js?v=flow1';
import { warning } from './preferences.js';
import { renderRecipe, section, cover, escape, byline } from './recipe-view.js?v=cook1';
import { budget, priceTag, breakdown } from './budget.js';
import { setupPrinting } from "./printing.js?v=flow1";
import { dictionary } from './glossary.js?v=flow1';

export async function mount(signal,navigate) {
function notice(recipe){
  const found=warning(recipe,profile);
  return found?'<span class="food-warning">⚠ '+escape(found)+'</span>':'';
}


const home = document.querySelector('#home');
const detail = document.querySelector('#recipe');
const search = document.querySelector('#search');
const filters = document.querySelector('#filters');
const grid = document.querySelector('#recipe-grid');
const count = document.querySelector('#result-count');
const empty = document.querySelector('#empty');

const normalize = (value) => value.toLocaleLowerCase('fr')
  .replaceAll('œ', 'oe').normalize('NFD').replace(/\p{Diacritic}/gu, '');

function card(recipe) {
  return `<a class="recipe-card" href="#recette/${escape(recipe.id)}">
    <div class="card-photo">${cover(recipe, true)}</div>
    <div class="card-copy">
      <span class="card-category">${escape(recipe.category)}</span>
      <h3 class="card-title">${escape(recipe.name)}</h3>
      ${byline(recipe)}${notice(recipe)}
      ${priceTag(recipe)}
      ${recipe.summary ? `<p class="card-summary">${escape(recipe.summary)}</p>` : ''}
      ${recipe.incomplete ? '<span class="card-status">Fiche incomplète</span>' : recipe.review ? '<span class="card-status">À vérifier</span>' : ''}
    </div>
  </a>`;
}

async function start() {
  const recipes=await catalog();
  if(signal.aborted)return;
  let preview;
  if(location.search==='?preview=1' && location.hash.startsWith('#recette/')){
    const id=location.hash.slice(9);
    if(!recipes.some(r=>r.id===id)){
      const item=await privateRecipe(id).catch(()=>null);
      if(signal.aborted)return;
      if(item)preview=item;
    }
  }
  const linkIngredient = ingredientLinks(recipes, escape);
  attachAllergens(preview?[...recipes,preview]:recipes,linkIngredient);
  const accepts=dietFilter(recipes,undefined,{...account.food,base:profile.diet});
  const preferred=preferredDiet(account,profile);
  if(account.owner && empty.querySelector('a'))empty.querySelector('a').hidden=false;
  carousel(seasonalRecipes(recipes.filter(r=>accepts(r.id,preferred) && !warning(r,profile)),new Date().getMonth()+1),signal);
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
    document.querySelector('#chef-names').innerHTML=options;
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
  const priceFilter = document.querySelector('#price-filter');
  priceFilter.addEventListener('change', updateCatalog);

  const favoriteFilter=document.querySelector('#saved-only');
  favoriteFilter.hidden=!account.user;
  let savedOnly=false;
  favoriteFilter.addEventListener('click',()=>{
    savedOnly=!savedOnly;
    favoriteFilter.setAttribute('aria-pressed',String(savedOnly));
    favoriteFilter.textContent=savedOnly?'★':'☆';
    updateCatalog();
  });
  document.querySelector('.surprise').addEventListener('click', () => {
    const choices = getResults().map(item => item.recipe).filter(recipe => !recipe.incomplete && !recipe.review);
    const pick = choices[Math.floor(Math.random() * choices.length)];
    if (pick) location.hash = '#recette/' + pick.id;
  });
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  if(preview)byId.set(preview.id,preview);
  const checks = new Map();
  const selectedYield = new Map();
  const allCategory = 'Tout';
  const categories = [allCategory, ...new Set([...types,...recipes.flatMap((recipe) => recipe.categories)])];
  const searchable = recipes.slice().sort((a,b) => Number(a.incomplete) - Number(b.incomplete) || a.name.localeCompare(b.name, "fr")).map((recipe) => ({
    recipe,
    text: normalize([recipe.name, recipe.summary, ...recipe.categories,
      ...recipe.sections['Ingrédients'].map(({text}) => text)].join(' ')),
  }));
  let category = allCategory;
  let activeRecipe;
  let homePosition = 0;
  const recipeView = (recipe, printing=false) => renderRecipe(recipe, {member:!!account.user,printing, checks, selectedYield, ingredient: printing ? escape : text => linkIngredient(text, recipe.id)});
  const printRecipes = setupPrinting({signal,selectedYield,searchable, normalize, escape, render: (recipe, options) => renderRecipe(recipe,{printing:true,selectedYield,...options}), current: () => activeRecipe, results: getResults});

  function getResults() {
    const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    return searchable.filter(({recipe, text}) =>
      (!chefFilter.value || (recipe.chef || ':none')===chefFilter.value) &&
      (!priceFilter.value || budget(recipe)?.level === Number(priceFilter.value)) &&
      accepts(recipe.id,diet) && (!savedOnly || profile.saved.includes(recipe.id)) &&
      (category === allCategory || recipe.categories.includes(category)) && words.every((word) => text.includes(word) || normalize(recipe.chef || "").includes(word))).sort(compare);
  }

  function updateCatalog() {
    const results = getResults();
    document.querySelector('.surprise').disabled = !results.some(({recipe}) => !recipe.incomplete && !recipe.review);
    grid.innerHTML = results.map(({recipe}) => card(recipe)).join('');
    count.textContent = `${results.length} recette${results.length === 1 ? '' : 's'}`;
    empty.hidden = results.length > 0;
  }

  filters.innerHTML = categories.map(item =>
    `<option value="${escape(item)}">${item===allCategory?'Tous les types':escape(item)}</option>`).join('');
  filters.addEventListener('change', () => {
    category = filters.value;
    updateCatalog();
  });
  search.addEventListener('input', updateCatalog);

  const credit=document.querySelector('#credit');
  const chefInput=document.querySelector('#credit-name');
  const chefError=document.querySelector('#credit-error');
  document.querySelector('#credit-cancel').addEventListener('click',()=>credit.close());
  detail.addEventListener('click',event=>{
    if(!event.target.closest('#edit-chef') || !activeRecipe || activeRecipe.local || !credit.showModal)return;
    chefInput.value=activeRecipe.chef;
    chefError.textContent='';
    credit.showModal();
  });
  document.querySelector('#credit-form').addEventListener('submit',event=>{
    event.preventDefault();
    if(!activeRecipe || activeRecipe.local)return;
    try { activeRecipe.chef=setChef(activeRecipe.id,chefInput.value.trim()); }
    catch { chefError.textContent='Enregistrement impossible.'; return; }
    credit.close();
    detail.querySelector('#edit-chef').outerHTML=byline(activeRecipe,true);
    detail.querySelector('#edit-chef').focus({preventScroll:true});
    refreshChefs();
    updateCatalog();
  });

  detail.addEventListener('click',event=>{
    const button=event.target.id==='add-cart';
    if(!account.user || !button || !activeRecipe)return;
    const count=selectedYield.get(activeRecipe.id) ?? activeRecipe.yield?.base ?? 1;
    const ok=addItems([{recipe:activeRecipe,count}]);
    detail.querySelector('#basket-status').innerHTML=ok
      ? 'Ajout effectué · <a href="panier/">Voir le panier →</a>' : 'Enregistrement impossible.';
  });

  let parent;
  detail.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.target.closest('[data-harissa]')) {
      event.preventDefault();
      dialog.querySelector('#word-type').textContent = '✷ Couscous boulettes';
      dialog.querySelector('#word-title').textContent = 'Sauce à la harissa';
      dialog.querySelector('#word-meaning').textContent = 'Délayer 1 cuillère à café de harissa dans une louche de bouillon du couscous. Servir à part.';
      dialog.querySelector('#word-link').hidden = true;
      dialog.showModal();
    } else if (event.target.closest('#ingredients-list a[href^="#recette/"]')) {
      parent = activeRecipe;
    }
  });

  const cook=cookingMode(detail,signal);
  const keepAwake=recipeScreen(signal);
  function route() {
    cook(null);
    if(credit.open)credit.close();
    const prefix = '#recette/';
    const wasOpen = Boolean(activeRecipe);
    activeRecipe = location.hash.startsWith(prefix) ? byId.get(location.hash.slice(prefix.length)) : undefined;
    keepAwake(Boolean(activeRecipe));
    home.hidden = Boolean(activeRecipe);
    detail.hidden = !activeRecipe;
    if(!activeRecipe&&location.hash.startsWith(prefix)){
      home.hidden=true;
      detail.hidden=false;
      document.title='Recette introuvable · Reshipinoto';
      detail.replaceChildren(document.getElementById('missing-content').content.cloneNode(true));
      suggest(detail,recipes);
      window.scrollTo(0,0);
      return;
    }
    if (!activeRecipe) {
      parent = undefined;
      document.title = 'レシピノート';
      const target = location.hash === '#recettes' ? document.querySelector('#recettes') : null;
      if (target) target.scrollIntoView();
      else if (wasOpen) window.scrollTo(0, homePosition);
      return;
    }
    if (!wasOpen) homePosition = window.scrollY;
    const recipe = activeRecipe;
    detail.innerHTML = `
      <div class="recipe-actions">
        ${parent ? `<a class="back-link" href="#recette/${escape(parent.id)}">${escape(parent.name)}</a>` : ''}
        <button class="filter" id="share-one"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V2m-5 5 5-5 5 5M7 10H4v11h16V10h-3"/></svg>Partager</button>
        ${account.user && recipe!==preview && !recipe.local?'<button class="filter" id="bookmark"></button>':''}
      </div>
      ${recipe===preview?'<p class="eyebrow">Aperçu privé · <a href="carnet/">Mon carnet ↗</a></p>':''}
      ${notice(recipe)}${recipeView(recipe)}
      `;
    if(account.user && recipe!==preview && !recipe.local){
      const button=detail.querySelector('#bookmark');
      const saved=()=>profile.saved.includes(recipe.id);
      function label(){
        button.textContent=saved()?'★ Sauvegardée':'☆ Sauvegarder';
        button.setAttribute?.('aria-pressed',String(saved()));
      }
      label();
      button.onclick=async()=>{
        button.title='Mes favoris';
        button.disabled=true;
        try{
          await saveProfile({saved:saved()?profile.saved.filter(id=>id!==recipe.id):[...profile.saved,recipe.id]});
          label();
          if(savedOnly)updateCatalog();
        }catch{button.textContent='Échec · Réessayer';}
        finally{button.disabled=false;}
      };
    }
    cook(recipe);
    detail.querySelector('#share-one').onclick=()=>printRecipes(true);
    parent = undefined;
    document.title = `${recipe.name} — レシピノート`;
    detail.querySelector('h1').focus({preventScroll: true});
    window.scrollTo(0, 0);
  }

  detail.addEventListener('click', (event) => {
    const button = event.target.closest('[data-yield]');
    const recipe = activeRecipe;
    const base = recipe?.yield;
    if (!button || !base) return;
    const current = selectedYield.get(recipe.id) ?? base.base;
    const next = Math.max(1, Math.min(100, current + Number(button.dataset.yield)));
    if (next === current) return;
    selectedYield.set(recipe.id, next);
    const label = detail.querySelector('.portions');
    if (label) label.textContent = next + ' ' + (next === 1 ? base.unit : base.plural);
    const panel = detail.querySelector('#recipe-budget');
    if (panel) {
      const expanded = panel.querySelector('details')?.open;
      panel.innerHTML = breakdown(recipe,next);
      if (expanded) panel.querySelector('details').open = true;
    }
    detail.querySelector('#yield-output').textContent = `${next} ${next === 1 ? base.unit : base.plural}`;
    detail.querySelector('[data-yield="-1"]').disabled = next <= 1;
    detail.querySelector('[data-yield="1"]').disabled = next >= 100;
    detail.querySelector('#ingredients-list').innerHTML = section('Ingrédients', recipe.sections['Ingrédients'], checks.get(recipe.id), next/base.base, text => linkIngredient(text, recipe.id));
  });

  detail.addEventListener('change', (event) => {
    const input = event.target.closest('[data-ingredient]');
    if (!input || !activeRecipe) return;
    const checked = checks.get(activeRecipe.id) ?? new Set();
    const index = Number(input.dataset.ingredient);
    if (input.checked) checked.add(index);
    else checked.delete(index);
    checks.set(activeRecipe.id, checked);
  });

  window.addEventListener('hashchange', route,{signal});
  updateCatalog();
  route();
}

await start().catch(() => {
  if(signal.aborted)return;
  empty.textContent = 'Le carnet est momentanément indisponible.';
  empty.hidden = false;
});

const dialog = document.querySelector('#definition');
detail.addEventListener('click', event => {
  const link = event.target.closest('a[data-word]');
  if (!link || !dialog?.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const entry = dictionary.get(link.dataset.word);
  if (!entry) return;
  event.preventDefault();
  dialog.querySelector('#word-type').textContent = '✷ ' + entry.category;
  dialog.querySelector('#word-title').textContent = entry.name;
  dialog.querySelector('#word-meaning').textContent = entry.definition;
  dialog.querySelector('#word-link').hidden = false;
  dialog.querySelector('#word-link').href = link.href;
  dialog.showModal();
});
}

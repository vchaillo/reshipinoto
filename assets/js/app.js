import {slideTabs,gallery,heading,featured} from './collections.js?v=variants55';
import { openCalendar } from './recipe-calendar.js?v=variants55';
import { duration, minutes, shortDescription } from './prep.js?v=compat1';
import { setupMealPicker, setupRandomRecipe } from './meal-picker.js?v=variants55';
import { icon } from './ink.js?v=compat1';
import { cookingMode } from './cooking.js?v=variants55';
import { suggest } from './missing.js?v=variants55';
import { recipeScreen } from './screen.js?v=compat1';
import { recipeFilters } from './filters.js?v=variants55';
import { attachAllergens } from './allergens.js?v=compat1';
import { seasonalRecipes, ingredientLinks } from './catalog.js?v=compat1';
import { carousel } from './carousel.js?v=variants55';
import { addItems } from './cart.js?v=variants55';
import { chefFor, setChef } from './chefs.js?v=compat1';
import { catalog,account,ready,mine,profile,saveProfile,privateRecipe,readBook,siteGroups } from './account.js?v=variants55';
import { warning } from './preferences.js?v=compat1';
import { renderRecipe, section, cover, escape, byline } from './recipe-view.js?v=variants55';
import { budget, breakdown, budgetBadge } from './budget.js?v=gorg53';
import { setupPrinting } from "./printing.js?v=compat1";
import { dictionary } from './glossary.js?v=compat1';
import {mergeVariantRows,recipeFamily} from './variants.js?v=variants55';
import {prepareSheet,dismissSheet} from './dialogs.js?v=compat1';

export async function mount(signal,navigate,token=null,ownReader=false) {
function notice(recipe){
  const found=warning(recipe,profile);
  return found?'<span class="food-warning">⚠ '+escape(found)+'</span>':'';
}


const home = document.querySelector('#home');
if(ownReader)home.hidden=true;
const detail = document.querySelector('#recipe');
const search = document.querySelector('#search');
const grid = document.querySelector('#recipe-grid');
const count = document.querySelector('#result-count');
const empty = document.querySelector('#empty');

const normalize = (value) => value.toLocaleLowerCase('fr')
  .replaceAll('œ', 'oe').normalize('NFD').replace(/\p{Diacritic}/gu, '');

function card(recipe,family=null) {
  const relation=family?(family.base.id===recipe.id?family.variants.length+' variante'+(family.variants.length===1?'':'s'):'Variante de '+family.base.name):'';
  return `<a class="recipe-card" href="#recette/${escape(recipe.id)}">
    <div class="card-photo">${cover(recipe, true)}</div>
    <div class="card-copy">
      <span class="card-category">${escape(recipe.category)}</span>
      <h3 class="card-title">${escape(recipe.name)}</h3>
      ${relation?'<span class="variant-card-label">'+escape(relation)+'</span>':''}
      ${byline(recipe)}${notice(recipe)}
      ${shortDescription(recipe) ? `<p class="card-summary">${escape(shortDescription(recipe))}</p>` : ''}
      ${recipe.incomplete ? '<span class="card-status">Fiche incomplète</span>' : recipe.review ? '<span class="card-status">À vérifier</span>' : ''}
      <div class="card-metadata"><span title="Temps total estimé, cuisson et repos inclus">${duration(minutes(recipe))}</span>${budgetBadge(recipe)}</div>
    </div>
  </a>`;
}

async function start() {
  const browse=document.querySelector('#browse-all');
  const landing=!token&&!ownReader;
  const hero=home.querySelector('.hero');
  const guides=home.querySelector('.home-guides');
  const catalogue=home.querySelector('#recettes');
  function landingView(){
    if(!landing)return;
    // The catalog is part of the home page; its hash is only a scroll target.
    hero.hidden=false;
    guides.hidden=false;
    catalogue.hidden=false;
  }
  if(landing){
    home.classList.add('app-home');
    for(const link of guides.querySelectorAll('[data-home-icon]'))link.insertAdjacentHTML('afterbegin',icon(link.dataset.homeIcon));
    landingView();
  }
  function scrollToCatalog(seasonal){
    const toggle=document.querySelector('#season-filter');
    if((toggle.getAttribute('aria-pressed')==='true')!==seasonal)toggle.click();
    document.querySelector('.catalog-sections button')?.click();
    if(landing&&location.hash!=='#recettes'){
      location.hash='recettes';
      return;
    }
    document.querySelector('#catalog-title').focus({preventScroll:true});
    document.querySelector('#recettes').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  if(browse?.insertAdjacentHTML){
    for(const [selector,name] of [['#meal-idea','hat'],['.surprise','dice'],['a','season'],['#browse-all','carnet/']]){
      browse.parentElement.querySelector(selector)?.insertAdjacentHTML('afterbegin',icon(name));
    }
    browse.onclick=()=>scrollToCatalog(false);
  }
  let book;
  if(token){
    try{book=await readBook(token);}
    catch{
      if(signal.aborted)return;
      document.title='Carnet indisponible';
      home.className='shell book';
      home.innerHTML='<h1>Carnet indisponible</h1><p>Ce lien est privé, invalide ou temporairement inaccessible.</p><a class="filter" href="./">Voir les recettes</a>';
      return;
    }
    if(signal.aborted)return;
    const {styleBook}=await import('./notebook.js?v=variants55');
    if(signal.aborted)return;
    const host=home.closest('main');
    host.classList.add('public-catalog');
    home.querySelector('.roman-name').remove();
    home.querySelector('#season-carousel').remove();
    home.querySelector('#home-title').removeAttribute('lang');
    home.querySelector('#home-title').removeAttribute('aria-label');
    home.querySelector('.featured-meal').hidden=!book.shortcuts;
    const shortcuts=home.querySelector('.carnet-links');
    const surpriseLabel=shortcuts.querySelector('.surprise span');
    if(surpriseLabel)surpriseLabel.textContent='Une recette au hasard';
    shortcuts.prepend(shortcuts.querySelector('.surprise'),shortcuts.querySelector('a'));
    home.querySelector('.hero').classList.toggle('title-only',!book.shortcuts);
    styleBook(host,book);
    empty.textContent='Aucune recette à afficher.';
  }
  await ready;
  if(signal.aborted)return;
  if(!account.user){
    const invite=document.createElement('a');
    invite.href='connexion/';invite.className='guest-invite';
    invite.textContent=book?'Crée et partage ton propre carnet →':'Garde tes recettes préférées dans ton carnet →';
    home.querySelector('#catalog-recipes').append(invite);
  }
  const recipes=book?book.recipes:await catalog();
  if(signal.aborted)return;
  let personalRows=ownReader?await catalog(true).catch(()=>[]):[];
  if(signal.aborted)return;
  let preview;
  if(location.search==='?preview=1' && location.hash.startsWith('#recette/')){
    const id=location.hash.slice(9);
    if(!recipes.some(r=>r.id===id)){
      const item=personalRows.find(r=>r.id===id)||await privateRecipe(id).catch(()=>null);
      if(signal.aborted)return;
      if(item)preview=item;
    }
  }
  let linkIngredient = ingredientLinks(recipes, escape);
  attachAllergens(preview?[...recipes,preview]:recipes,linkIngredient);
  const groups=book?(book.groups||[]):await siteGroups(featured(recipes));
  if(signal.aborted)return;
  const albumHost=document.querySelector('#albums'),sections=document.querySelector('.catalog-sections');
  const ids=new Set(recipes.map(r=>r.id));
  sections.hidden=!groups.some(g=>g.ids.some(id=>ids.has(id)));
  const recipePanel=document.getElementById('catalog-recipes');
  const switchTab=slideTabs(recipePanel,albumHost);
  let selection=null;
  function showGroups(browse,group=null){
    selection=group?new Set(group.ids):null;
    const overview=browse&&!group;
    sections.querySelector('button:first-child').setAttribute('aria-pressed',String(!browse));
    sections.querySelector('button:last-child').setAttribute('aria-pressed',String(browse));
    albumHost.hidden=!browse;
    if(overview){
      gallery(albumHost,groups,recipes,g=>showGroups(true,g));
      const title=document.createElement('h2');
      title.textContent='Les collections';
      title.className='catalog-heading';
      albumHost.prepend(title);
    }
    if(group)heading(albumHost,group,()=>showGroups(true));
    recipePanel.hidden=overview;
    updateCatalog();
  }
  sections.querySelector('button:first-child').onclick=()=>switchTab(false,()=>showGroups(false));
  sections.querySelector('button:last-child').onclick=()=>switchTab(true,()=>showGroups(true));
  const getResults=()=>allResults().filter(({recipe})=>!selection||selection.has(recipe.id));
  const {getResults:allResults,searchable,refreshChefs,accepts,preferred,refresh}=recipeFilters(recipes,search,updateCatalog);
  if(book)document.querySelector('#saved-only').hidden=true;
  if(!book && account.owner && empty.querySelector('a'))empty.querySelector('a').hidden=false;
  const season=home.querySelector('.carnet-links a');
  season.href=location.pathname+location.search+'#recettes';
  season.onclick=event=>{
    event.preventDefault();
    event.stopPropagation();
    scrollToCatalog(true);
  };
  setupMealPicker(recipes,accepts,preferred,profile,signal);
  if(!book)carousel(seasonalRecipes(recipes.filter(r=>accepts(r.id,preferred) && !warning(r,profile)),new Date().getMonth()+1),signal);
  setupRandomRecipe(()=>getResults().map(item=>item.recipe).filter(recipe=>!recipe.incomplete&&!recipe.review&&!warning(recipe,profile)),signal);
  const familyRows=()=>mergeVariantRows(recipes,personalRows,preview?[preview]:[]);
  const byId = new Map(familyRows().map(recipe=>[recipe.id,recipe]));
  const isPrivate=recipe=>ownReader&&!recipes.some(r=>r.id===recipe.id);
  const checks = new Map();
  const selectedYield = new Map();
  let activeRecipe;
  let homePosition = 0;
  const recipeView = (recipe, printing=false) => renderRecipe(recipe, {family:printing?null:recipeFamily(recipe,familyRows()),member:!!account.user&&!book,printing, checks, selectedYield, ingredient: printing ? escape : text => linkIngredient(text, recipe.id)});
  const printRecipes = setupPrinting({signal,selectedYield,searchable, normalize, escape, render: (recipe, options) => renderRecipe(recipe,{printing:true,selectedYield,...options}), current: () => activeRecipe, results: getResults});


  function updateCatalog() {
    const results = getResults();
    document.querySelector('.surprise').disabled = !results.some(({recipe}) => !recipe.incomplete && !recipe.review && !warning(recipe,profile));
    grid.innerHTML = results.map(({recipe}) => card(recipe,recipeFamily(recipe,recipes))).join('');
    if(book)for(const link of grid.querySelectorAll('a.recipe-card')){
      link.href=location.pathname+location.search+link.hash;
    }
    count.textContent = `${results.length} recette${results.length === 1 ? '' : 's'}`;
    empty.hidden = results.length > 0;
  }


  const credit=prepareSheet(document.querySelector('#credit'));
  const chefInput=document.querySelector('#credit-name');
  const chefError=document.querySelector('#credit-error');
  document.querySelector('#credit-cancel').addEventListener('click',()=>dismissSheet(credit));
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
    const calendar=event.target.closest('#open-calendar');
    if(calendar&&activeRecipe)return openCalendar(calendar,activeRecipe,signal);
    const fact=event.target.closest('.quick-facts button');
    if(fact){
      const expand=fact.getAttribute('aria-expanded')!=='true';
      for(const item of fact.parentElement.querySelectorAll('button')){
        const open=item===fact&&expand;
        item.setAttribute('aria-expanded',String(open));
        document.getElementById(item.getAttribute('aria-controls')).hidden=!open;
      }
      return;
    }
    const button=event.target.closest('#add-cart');
    if(!account.user||!button||!activeRecipe||button.disabled)return;
    const count=selectedYield.get(activeRecipe.id) ?? activeRecipe.yield?.base ?? 1;
    const ok=addItems([{recipe:activeRecipe,count}]);
    button.disabled=true;
    button.classList.toggle('added',ok);
    button.querySelector('span').textContent=ok?'Ajouté à la liste de courses':'Échec · Réessayer';
    if(ok)animateBasket(button);
    setTimeout(()=>{
      button.disabled=false;
      button.classList.remove('added');
      button.querySelector('span').textContent='Ajouter à la liste de courses';
    },1700);
  });

  let parent;
  detail.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.target.closest('[data-harissa]')) {
      event.preventDefault();
      dialog.querySelector('#word-type').textContent = 'Couscous boulettes';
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
  let sticky;
  function stopSticky(){
    sticky?.disconnect();
    sticky=null;
  }
  signal.addEventListener('abort',stopSticky,{once:true});
  function route() {
    stopSticky();
    document.querySelector('#recipe-calendar')?.close?.();
    cook(null);
    if(credit.open)credit.close();
    const prefix = '#recette/';
    const wasOpen = Boolean(activeRecipe);
    activeRecipe = location.hash.startsWith(prefix) ? byId.get(location.hash.slice(prefix.length)) : undefined;
    keepAwake(Boolean(activeRecipe));
    home.hidden = Boolean(activeRecipe);
    detail.hidden = !activeRecipe;
    landingView();
    if(!activeRecipe&&location.hash.startsWith(prefix)){
      home.hidden=true;
      detail.hidden=false;
      document.title='Recette introuvable · Reshipinoto';
      detail.replaceChildren(document.getElementById('missing-content').content.cloneNode(true));
      if(book||ownReader)detail.innerHTML='<h1>Recette indisponible</h1><a class="back-link" href="carnet/'+(book?'?book='+token:'')+'">Retour au carnet</a>';
      else suggest(detail,recipes);
      window.scrollTo(0,0);
      return;
    }
    if (!activeRecipe) {
      parent = undefined;
      if(ownReader){navigate('carnet/',true);return;}
      document.title = book?.title||'Reshipinoto';
      const target = location.hash === '#recettes' ? document.querySelector('#recettes') : null;
      if (wasOpen) window.scrollTo(0,homePosition);
      else if (target) target.scrollIntoView();
      else if (landing) window.scrollTo(0,0);
      return;
    }
    if (!wasOpen) homePosition = window.scrollY;
    const recipe = activeRecipe;
    detail.innerHTML = `
      <div class="recipe-actions">
        <strong class="sticky-recipe-name" aria-hidden="true">${escape(recipe.name)}</strong>
        ${parent ? `<a class="back-link" href="#recette/${escape(parent.id)}">${escape(parent.name)}</a>` : ''}
        ${ownReader&&!parent?'<a class="back-link" href="carnet/">‹ Mon carnet</a>':''}
        ${book&&!parent?`<a class="back-link" href="carnet/?book=${token}">‹ Retour au carnet</a>`:''}
        ${!book&&account.user&&mine(recipe)&&!recipe.local?`<a class="filter edit-direct" aria-label="Modifier la recette" href="carnet/?edit=${encodeURIComponent(recipe.id)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 16L17 3l4 4L8 20l-5 1z M14 6l4 4"/></svg></a>`:''}
        <button class="filter" id="share-one" aria-label="Partager">${icon("share")}<span>Partager</span></button>
        ${!book && account.user && !isPrivate(recipe) && !recipe.local?'<button class="filter" id="bookmark"></button>':''}
      </div>
      ${isPrivate(recipe)?'<p class="eyebrow">Aperçu privé · <a href="carnet/">Mon carnet ↗</a></p>':''}
      ${notice(recipe)}${recipeView(recipe)}
      ${!account.user?'<a class="guest-invite" href="connexion/">Connecte-toi pour sauvegarder cette recette et préparer tes menus →</a>':''}
      `;
    if(!book && account.user && !isPrivate(recipe) && !recipe.local){
      const button=detail.querySelector('#bookmark');
      const saved=()=>profile.saved.includes(recipe.id);
      function label(){
        const text=saved()?'Sauvegardée':'Sauvegarder';
        button.innerHTML=icon('save',saved())+'<span>'+text+'</span>';
        button.setAttribute('aria-label',text);
        button.setAttribute?.('aria-pressed',String(saved()));
      }
      label();
      button.onclick=async()=>{
        button.title='Mes favoris';
        button.disabled=true;
        try{
          await saveProfile({saved:saved()?profile.saved.filter(id=>id!==recipe.id):[...profile.saved,recipe.id]});
          label();
          updateCatalog();
        }catch{button.textContent='Échec · Réessayer';}
        finally{button.disabled=false;}
      };
    }
    if(book){
      const back=detail.querySelector('.back-link[href^="carnet/"]');
      if(back)back.onclick=event=>{
        event.preventDefault();
        event.stopPropagation();
        location.hash='';
      };
    }
    if(typeof IntersectionObserver!=='undefined'){
      const actions=detail.querySelector('.recipe-actions');
      sticky=new IntersectionObserver(([entry])=>{
        actions.classList.toggle('pinned',!entry.isIntersecting&&entry.boundingClientRect.bottom<=entry.rootBounds?.top);
      });
      sticky.observe(detail.querySelector('.recipe-header h1'));
    }
    cook(recipe);
    detail.querySelector('#share-one').onclick=()=>printRecipes(true);
    parent = undefined;
    document.title = `${recipe.name} — ${book?.title||'Reshipinoto'}`;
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
    const panel = detail.querySelector('#recipe-budget');
    if (panel) {
      panel.innerHTML = breakdown(recipe,next);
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

  let liveRevision=0;
  window.addEventListener('member-update',async event=>{
    if(event.detail==='theme'||event.detail==='book')return;
    if(book)return; // A public read-only book is independent of the member's private data.
    const revision=++liveRevision;
    try{
      const latest=await catalog();
      let nextPreview=preview;
      const nextPersonal=ownReader?await catalog(true).catch(()=>personalRows):[];
      if(ownReader&&location.hash.startsWith('#recette/')){
        const id=location.hash.slice(9);
        nextPreview=latest.some(r=>r.id===id)?null:nextPersonal.find(r=>r.id===id)||await privateRecipe(id).catch(()=>null);
      }
      if(signal.aborted||revision!==liveRevision)return;
      const previous=activeRecipe;
      const previousFamily=previous&&JSON.stringify(recipeFamily(previous,familyRows()));
      recipes.splice(0,recipes.length,...latest);
      personalRows=nextPersonal;
      preview=nextPreview;
      linkIngredient=ingredientLinks(recipes,escape);
      attachAllergens(preview?[...recipes,preview]:recipes,linkIngredient);
      byId.clear();for(const recipe of familyRows())byId.set(recipe.id,recipe);
      refresh();updateCatalog();
      const current=previous&&byId.get(previous.id);
      if(previous&&(!current||JSON.stringify(previous)!==JSON.stringify(current)||previousFamily!==JSON.stringify(recipeFamily(current,familyRows()))||event.detail==='profile')){
        const position=window.scrollY;
        // Don't close an open cooking session or a dialog just to redraw a recipe.
        const redraw=()=>{if(!signal.aborted&&location.hash==='#recette/'+previous.id){route();window.scrollTo(0,position);}};
        const open=[...document.querySelectorAll('dialog[open]')].at(-1);
        if(open&&current)open.addEventListener('close',redraw,{once:true,signal});else redraw();
      }
    }catch(error){console.warn('Live catalog refresh unavailable',error.code||error.message);}
  },{signal});
  window.addEventListener('hashchange', route,{signal});
  updateCatalog();
  route();
}

await start().catch(error => {
  if(signal.aborted)return;
  if(!token&&!ownReader)throw error;
  empty.textContent = 'Le carnet est momentanément indisponible.';
  empty.hidden = false;
});

if(signal.aborted)return;
const dialog = prepareSheet(document.querySelector('#definition'));
dialog.querySelector('form[method=dialog]').onsubmit=event=>{event.preventDefault();dismissSheet(dialog);};
detail.addEventListener('click', event => {
  const link = event.target.closest('a[data-word]');
  if (!link || !dialog?.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const entry = dictionary.get(link.dataset.word);
  if (!entry) return;
  event.preventDefault();
  dialog.querySelector('#word-type').textContent = entry.category;
  dialog.querySelector('#word-title').textContent = entry.name;
  dialog.querySelector('#word-meaning').textContent = entry.definition;
  dialog.querySelector('#word-link').hidden = false;
  dialog.querySelector('#word-link').href = link.href;
  dialog.showModal();
});
}

// Aim at the visible navigation basket, falling back to the button on small screens.
function animateBasket(button){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!button.animate)return;
  const source=button.querySelector('svg');
  const target=[...document.querySelectorAll('#app-dock a[href="panier/"] svg,.masthead .basket svg')].find(node=>{
    const rect=node.getBoundingClientRect();
    return rect.width&&rect.top>=0&&rect.bottom<=innerHeight;
  })||source;
  const start=source.getBoundingClientRect(),end=target.getBoundingClientRect();
  const x=end.left+end.width/2-start.left-start.width/2;
  const y=end.top+end.height/2-start.top-start.height/2;
  const shapes=[
    '<path fill="#ea873b" d="M5 8Q10 1 17 9L5 22Z"/><path fill="#477548" d="M11 6Q5-3 15 5Q24-3 16 8Z"/>',
    '<circle cx="12" cy="14" r="8" fill="#cb4d33"/><path fill="#38603e" d="M12 2l2 5h5l-5 2-2 4-2-4-5-2h5Z"/>',
    '<path fill="#598254" d="M4 20Q-2 5 21 3Q20 22 4 20Z"/><path stroke="#fff4dd" fill="none" d="M4 20L16 9"/>'
  ];
  shapes.forEach((shape,i)=>{
    const part=document.createElement('span');
    part.setAttribute('aria-hidden','true');
    part.className='basket-flight';
    part.innerHTML='<svg viewBox="0 0 24 24">'+shape+'</svg>';
    part.style.left=start.left+'px';
    part.style.top=start.top+'px';
    document.body.append(part);
    const flight=part.animate([
      {transform:'scale(.4)',opacity:0},
      {transform:`translate(${x*.4+(i-1)*40}px,${Math.max(-start.top+4,y*.4-68)}px) rotate(${(i-1)*65}deg)`,opacity:1,offset:.4},
      {transform:`translate(${x}px,${y}px) scale(.38)`,opacity:.9}
    ],{duration:620,delay:i*95,easing:'ease-in-out',fill:'backwards'});
    flight.onfinish=flight.oncancel=()=>part.remove();
  });
  target.animate([{transform:'scale(1)'},{transform:'scale(1.34) rotate(-8deg)'},{transform:'scale(1)'}],{delay:580,duration:390});
}


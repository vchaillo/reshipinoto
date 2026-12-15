import { scaleIngredient } from './portions.js';

const home = document.querySelector('#home');
const detail = document.querySelector('#recipe');
const search = document.querySelector('#search');
const filters = document.querySelector('#filters');
const grid = document.querySelector('#recipe-grid');
const count = document.querySelector('#result-count');
const empty = document.querySelector('#empty');

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

const normalize = (value) => value.toLocaleLowerCase('fr')
  .replaceAll('œ', 'oe').normalize('NFD').replace(/\p{Diacritic}/gu, '');

function linkAllowed(url) {
  return /^#recette\/[a-z\d-]+$/.test(url) || /^https?:\/\//i.test(url);
}

function inline(value) {
  const pattern = /\[([^\]]+)\]\(([^\s)]+)\)/g;
  let html = '';
  let offset = 0;
  for (const match of value.matchAll(pattern)) {
    const [full, label, url] = match;
    html += escape(value.slice(offset, match.index));
    html += linkAllowed(url) ? `<a href="${escape(url)}">${escape(label)}</a>` : escape(label);
    offset = match.index + full.length;
  }
  return html + escape(value.slice(offset));
}

const tiles = [
  "aioli",
  "blanquette-de-veau",
  "boeuf-bourguignon",
  "boeuf-effiloche-a-la-mexicaine",
  "cake-aux-olives-et-au-jambon",
  "cake-chorizo-feta",
  "cake-citron-pavot",
  "carrot-cake",
  "coleslaw",
  "cookies-au-chocolat",
  "couscous-boulettes",
  "creme-vichyssoise",
  "cremes-brulees",
  "el-pebre",
  "empanadas-chorizo",
  "filets-de-cabillaud-a-la-moutarde",
  "fondant-au-chocolat",
  "fondue-savoyarde",
  "gateau-au-yaourt",
  "gateau-banane-noisette",
  "gateau-michoko-petits-beurres",
  "gougeres",
  "houmous",
  "huevos-rancheros",
  "lemon-curd-creme-au-citron",
  "marinade-mexicaine",
  "mayonnaise",
  "melange-d-epices-fajitas",
  "melange-depices-guacamole",
  "muffins-chorizo-parmesan",
  "muffins-schoko-bons",
  "oignons-rouges-confits",
  "pain-de-poisson",
  "pasta-al-ragu",
  "pasta-alla-carbonara",
  "pate-a-choux",
  "pate-a-crepes",
  "pate-a-pizza",
  "pate-brisee",
  "pate-galettes-sarrasin",
  "pirouette-cacahuete",
  "poulet-basquaise-a-l-huile-de-chorizo",
  "quiche-lorraine",
  "ravioli-tomates-poivrons-epinards",
  "risotto",
  "rougail-saucisses",
  "rumstecks-flambes-au-poivre",
  "salmorejo",
  "sauce-burger",
  "sauce-ranchero",
  "sauce-yaourt-tahini",
  "semoule-aux-herbes",
  "shepherd-s-pie",
  "sofrito",
  "soupe-de-courgettes",
  "tarte-au-sucre",
  "tarte-aux-noix",
  "tarte-chocolat-poire-frangipane",
  "tarte-tatin",
  "tchoutchouka-aux-oeufs",
  "oeufs-cocotte",
  "veloute-de-potimarron",
  "welsh-rarebit"
];

function cover(recipe, lazy = false) {
  const tile = tiles.indexOf(recipe.id);
  if (tile >= 0 && recipe.id !== 'couscous-boulettes') {
    return `<div class="tile" aria-hidden="true" style="--x:${tile % 8};--y:${Math.floor(tile / 8)}"></div>`;
  }
  if (tile < 0 || !recipe.image) return '<div class="no-cover" aria-hidden="true"><span>✷</span></div>';
  return `<img src="images/${escape(recipe.id)}.webp" alt="${escape(recipe.name)}"${lazy ? ' loading="lazy" decoding="async"' : ''}>`;
}

function card(recipe) {
  return `<a class="recipe-card" href="#recette/${escape(recipe.id)}">
    <div class="card-photo">${cover(recipe, true)}</div>
    <div class="card-copy">
      <span class="card-category">${escape(recipe.category)}</span>
      <h3 class="card-title">${escape(recipe.name)}</h3>
      ${recipe.summary ? `<p class="card-summary">${escape(recipe.summary)}</p>` : ''}
      ${recipe.incomplete ? '<span class="card-status">Fiche incomplète</span>' : recipe.review ? '<span class="card-status">À vérifier</span>' : ''}
    </div>
  </a>`;
}

function section(name, lines, checked = new Set(), factor = 1) {
  if (!lines?.length) return '';
  let content = '';
  let steps = 0;
  let listOpen = false;
  for (const [index, line] of lines.entries()) {
    const value = inline(line.kind === 'check' ? scaleIngredient(line.text, factor) : line.text);
    if (line.kind === 'step') {
      if (!listOpen) {
        content += `<ol class="steps" start="${steps + 1}" style="--step-start:${steps}">`;
        listOpen = true;
      }
      content += `<li>${value}</li>`;
      steps += 1;
      continue;
    }
    if (listOpen) {
      content += '</ol>';
      listOpen = false;
    }
    if (line.kind === 'check') {
      content += `<label class="check-row"><input type="checkbox" data-ingredient="${index}"${checked.has(index) ? ' checked' : ''}><span>${value}</span></label>`;
    } else if (line.kind === 'group') {
      content += `<h3>${value}</h3>`;
    } else {
      content += `<p>${value}</p>`;
    }
  }
  if (listOpen) content += '</ol>';
  return `<section class="recipe-section"><h2>${escape(name)}</h2>${content}</section>`;
}

async function start() {
  const response = await fetch('recipes.json');
  if (!response.ok) throw new Error('Recipe data could not be loaded');
  const recipes = await response.json();
  document.querySelector('.surprise').addEventListener('click', () => {
    const choices = recipes.filter(recipe => !recipe.incomplete && !recipe.review);
    const pick = choices[Math.floor(Math.random() * choices.length)];
    if (pick) location.hash = '#recette/' + pick.id;
  });
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const checks = new Map();
  const selectedYield = new Map();
  const allCategory = 'Tout';
  const categories = [allCategory, ...new Set(recipes.flatMap((recipe) => recipe.categories))];
  const searchable = recipes.slice().sort((a,b) => Number(a.incomplete) - Number(b.incomplete) || a.name.localeCompare(b.name, "fr")).map((recipe) => ({
    recipe,
    text: normalize([recipe.name, recipe.summary, ...recipe.categories,
      ...recipe.sections['Ingrédients'].map(({text}) => text)].join(' ')),
  }));
  let category = allCategory;
  let activeRecipe;
  let homePosition = 0;

  function updateCatalog() {
    const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    const results = searchable.filter(({recipe, text}) =>
      (category === allCategory || recipe.categories.includes(category)) && words.every((word) => text.includes(word)));
    grid.innerHTML = results.map(({recipe}) => card(recipe)).join('');
    count.textContent = `${results.length} recette${results.length === 1 ? '' : 's'}`;
    empty.hidden = results.length > 0;
  }

  filters.innerHTML = categories.map((item) =>
    `<button class="filter" type="button" aria-pressed="${item === category}">${escape(item)}</button>`).join('');
  filters.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    category = button.textContent;
    for (const item of filters.children) item.setAttribute('aria-pressed', item === button);
    updateCatalog();
  });
  search.addEventListener('input', updateCatalog);

  function route() {
    const prefix = '#recette/';
    const wasOpen = Boolean(activeRecipe);
    activeRecipe = location.hash.startsWith(prefix) ? byId.get(location.hash.slice(prefix.length)) : undefined;
    home.hidden = Boolean(activeRecipe);
    detail.hidden = !activeRecipe;
    if (!activeRecipe) {
      document.title = 'レシピノート';
      const target = location.hash === '#recettes' ? document.querySelector('#recettes') : null;
      if (target) target.scrollIntoView();
      else if (wasOpen) window.scrollTo(0, homePosition);
      return;
    }
    if (!wasOpen) homePosition = window.scrollY;
    const recipe = activeRecipe;
    const source = recipe.source && linkAllowed(recipe.source)
      && !recipe.sections.Notes?.some(({text}) => text.includes(recipe.source));
    const portions = recipe.portions ? `<p class="portions">${escape(recipe.portions)}</p>` : '';
    const review = recipe.incomplete ? '<p class="review">Fiche incomplète dans Notion</p>' : recipe.review ? '<p class="review">Fiche à vérifier</p>' : '';
    const checked = checks.get(recipe.id);
    const yieldData = recipe.yield;
    const currentYield = selectedYield.get(recipe.id) ?? yieldData?.base;
    const ingredients = recipe.sections['Ingrédients'];
    const servingControls = yieldData ? `<div class="portion-picker" role="group" aria-label="Adapter les quantités">
      <button type="button" data-yield="-1" aria-label="Diminuer la quantité" ${currentYield <= 1 ? 'disabled' : ''}>−</button>
      <output id="yield-output" aria-live="polite">${currentYield} ${escape(currentYield === 1 ? yieldData.unit : yieldData.plural)}</output>
      <button type="button" data-yield="1" aria-label="Augmenter la quantité" ${currentYield >= 100 ? 'disabled' : ''}>+</button>
      </div>${yieldData.estimate ? `<p class="portion-help">Calcul sur une base d’environ ${yieldData.base} ${escape(yieldData.plural)}.</p>` : ''}` : ingredients.length ? '<p class="portion-help">Le rendement de départ n’est pas chiffré : les quantités Notion sont conservées.</p>' : '';
    detail.innerHTML = `
      <a class="back-link" href="#recettes">Toutes les recettes</a>
      <header class="recipe-header">
        <div>
          <p class="eyebrow">${escape(recipe.category)}</p>
          <h1 tabindex="-1">${escape(recipe.name)}</h1>
          ${recipe.summary ? `<p class="hero-intro">${escape(recipe.summary)}</p>` : ''}
          ${portions}${review}
        </div>
        ${cover(recipe)}
      </header>
      <div class="recipe-body">
        <aside class="ingredient-panel">${servingControls}<div id="ingredients-list">${section('Ingrédients', ingredients, checked, yieldData ? currentYield/yieldData.base : 1) || '<p>Les ingrédients ne sont pas encore renseignés.</p>'}</div></aside>
        <div>
          ${section('Préparation', recipe.sections['Préparation'])}
          ${section('Cuisson', recipe.sections.Cuisson)}
          ${section('Notes', recipe.sections.Notes)}
          ${source ? `<a class="recipe-source" href="${escape(recipe.source)}">Source de la recette</a>` : ''}
        </div>
      </div>`;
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
    detail.querySelector('#yield-output').textContent = `${next} ${next === 1 ? base.unit : base.plural}`;
    detail.querySelector('[data-yield="-1"]').disabled = next <= 1;
    detail.querySelector('[data-yield="1"]').disabled = next >= 100;
    detail.querySelector('#ingredients-list').innerHTML = section('Ingrédients', recipe.sections['Ingrédients'], checks.get(recipe.id), next/base.base);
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

  window.addEventListener('hashchange', route);
  updateCatalog();
  route();
}

start().catch(() => {
  empty.textContent = 'Le carnet est momentanément indisponible.';
  empty.hidden = false;
});

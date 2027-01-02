import {relatedTechniques} from './recipe-techniques.js?v=compat1';
import { minutes, duration, timeBreakdown, shortDescription } from './prep.js?v=compat1';
import { icon } from './ink.js?v=compat1';
import { allergens } from './allergens.js?v=compat1';
import { nutrition, nutritionLabel } from './nutrition.js?v=gorg53';
import { breakdown, budget, euros } from './budget.js?v=gorg53';
import { annotate } from './glossary.js?v=compat1';
import { scaleIngredient } from './portions.js?v=compat1';
import {hasMissingPhoto,fallbackPhoto} from './missing-photos.js?v=compat1';

export const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

// Existing recipes carry their original creation timestamp in addedAt.
export function creationDate(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value))return '';
  const date=new Date(value);
  if(!Number.isFinite(date.getTime()))return '';
  const label=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Paris'}).format(date);
  return '<time datetime="'+escape(value)+'">'+escape(label)+'</time>';
}

function linkAllowed(url) {
  return /^#recette\/[a-z\d-]+$/.test(url) || /^https?:\/\//i.test(url);
}

function inline(value, enabled, ingredient) {
  const renderText = text => enabled ? annotate(text, escape) : ingredient(text);
  const pattern = /\[([^\]]+)\]\(([^\s)]+)\)/g;
  let html = '';
  let offset = 0;
  for (const match of value.matchAll(pattern)) {
    const [full, label, url] = match;
    html += renderText(value.slice(offset, match.index));
    html += linkAllowed(url) ? `<a href="${escape(url)}">${escape(label)}</a>` : escape(label);
    offset = match.index + full.length;
  }
  return html + renderText(value.slice(offset));
}

export function byline(recipe, editable=false) {
  if(!recipe.chef && !editable) return '';
  const tag=editable?'button':'span';
  const label=recipe.chef?escape(recipe.chef):'Ajouter un chef';
  return `<${tag} class="byline${recipe.chef?'':' unset'}" ${editable?'type="button" id="edit-chef" aria-haspopup="dialog"':''}>
    ${icon('hat')}
    <span>${label}</span></${tag}>`;
}

export function cover(recipe, lazy = false) {
  if(hasMissingPhoto(recipe))return '<img class="notebook-cover" src="'+fallbackPhoto+'" alt="">';
  if(recipe.photo) return `<img src="${escape(recipe.photo)}" alt="${escape(recipe.name)}"${lazy ? ' loading="lazy" decoding="async"' : ''}>`;
  return `<img src="assets/images/${escape(recipe.id)}.webp" alt="${escape(recipe.name)}"${lazy ? ' loading="lazy" decoding="async"' : ''}>`;
}

export function section(name, lines, checked = new Set(), factor = 1, ingredient = escape, plain = false) {
  if (!lines?.length) return '';
  let content = '';
  let steps = 0;
  let listOpen = false;
  for (const [index, line] of lines.entries()) {
    const value = inline(line.kind === 'check' ? scaleIngredient(line.text, factor) : line.text, !plain && name !== 'Ingrédients', ingredient);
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

function paperPrice(recipe, count) {
  const b = budget(recipe, count);
  if (!b) return '';
  const share = count > 1 ? ' · '+euros(b.amount)+' / '+escape(b.unit) : '';
  return '<p class="paper-price">Budget estimé · '+euros(b.total)+share+'</p>';
}

function quickFacts(recipe,count){
  const cost=budget(recipe);
  const cooking=(recipe.sections.Cuisson||[]).map(line=>escape(line.text)).join(' ');
  const info=nutritionLabel(recipe);
  const t=timeBreakdown(recipe);
  const items=[
    ['time','clock','Temps total',duration(t.total),
      [['Temps actif',t.active],['Cuisson',t.cooking],['Repos',t.rest],['Temps total estimé',t.total]].map(([label,n])=>'<div class="time-row"><strong>'+label+'</strong><b>'+duration(n)+'</b></div>').join('')+'<p>Durées estimées, incluant la cuisson et les temps d’attente.</p>'+(cooking?'<h3>Cuisson et repos</h3><p>'+cooking+'</p>':'')],
    ['budget','coin','Budget',cost?euros(cost.amount)+' / '+escape(cost.unit):'—',breakdown(recipe,count,true)],
    ['nutrition','leaf','Nutrition',info.replace(' ajoutés',' sucre ajouté'),nutrition(recipe,false)||'Repères indisponibles.']
  ];
  return `<div class="quick-facts">
    ${items.map(([id,glyph,label,value])=>`<button type="button" aria-expanded="false" aria-controls="recipe-${id}" title="${id==='nutrition'?'Repères nutritionnels':label}">
      <i>${icon(glyph)}</i><span>${label}</span><strong>${value}</strong></button>`).join('')}
    ${items.map(([id,,,,body])=>`<div hidden id="recipe-${id}">${body}</div>`).join('')}
  </div>`;
}

export function renderFamily(recipe,family){
  if(!family)return '';
  const cards=[family.base,...family.variants];
  return `<nav class="recipe-family" aria-label="Recettes de la même famille">
    <div class="recipe-family-heading"><h2>Variantes</h2><span>${family.variants.length} variante${family.variants.length===1?'':'s'}</span></div>
    <div class="recipe-family-list">${cards.map((item,index)=>{
      const active=item.id===recipe.id;
      const tag=active?'div':'a';
      return `<${tag} class="recipe-family-card${active?' current':''}" ${active?'aria-current="page"':'href="#recette/'+escape(item.id)+'"'}>
        <div class="recipe-family-photo">${cover(item,true)}</div>
        <div class="recipe-family-copy"><small>${index===0?'Recette de base':active?'Variante actuelle':'Variante'}</small><strong>${escape(item.name)}</strong></div>
        ${active?'':icon('next')}
      </${tag}>`;
    }).join('')}</div>
  </nav>`;
}

export function renderRecipe(recipe, {family=null,member=false, printing=false, showPrice=false, showNutrition=false, preview=false, checks=new Map(), selectedYield=new Map(), ingredient=escape} = {}) {
    const source = !printing && recipe.source && linkAllowed(recipe.source)
      && !recipe.sections.Notes?.some(({text}) => text.includes(recipe.source));
    const review = recipe.incomplete ? '<p class="review">Fiche incomplète dans Notion</p>' : recipe.review ? '<p class="review">Fiche à vérifier</p>' : '';
    const block = (name, lines, marks, factor, link) => {
      if (!printing) return section(name,lines,marks,factor,link);
      const clean = lines?.filter(({text}) => name !== 'Notes' || !/^(?:\[?(?:recette source|source|photos? |couverture illustrative|adapté de)|\[.*?\]\(https?:)/i.test(text.trim()))
        .map(line => ({...line,text:line.text.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/https?:\/\/\S+/g,'')}))
        .filter(line => line.text.trim());
      return section(name, clean, marks, factor, escape, true);
    };
    const checked = printing ? new Set() : checks.get(recipe.id);
    const yieldData = recipe.yield;
    const currentYield = selectedYield.get(recipe.id) ?? yieldData?.base;
    const portionLabel = yieldData && (printing || currentYield !== yieldData.base)
      ? currentYield + ' ' + (currentYield === 1 ? yieldData.unit : yieldData.plural)
      : recipe.portions;
    const portions = portionLabel ? `<p class="portions">${escape(portionLabel)}</p>` : '';
    const guides=printing?[]:relatedTechniques(recipe);
    const author=recipe.creatorName||(!recipe.local&&recipe.status==='published'?'Valentin':'');
    const created=printing?'':creationDate(recipe.addedAt);
    const risks=recipe.allergens??allergens(recipe);
    const ingredients = recipe.sections['Ingrédients'];
    const servingControls = printing ? '' : yieldData ? `<div class="portion-picker" role="group" aria-label="Adapter les quantités">
      <button type="button" data-yield="-1" aria-label="Diminuer la quantité" ${currentYield <= 1 ? 'disabled' : ''}>−</button>
      <output id="yield-output" aria-live="polite">${currentYield} ${escape(currentYield === 1 ? yieldData.unit : yieldData.plural)}</output>
      <button type="button" data-yield="1" aria-label="Augmenter la quantité" ${currentYield >= 100 ? 'disabled' : ''}>+</button>
      </div>${yieldData.estimate ? `<p class="portion-help">Calcul sur une base d’environ ${yieldData.base} ${escape(yieldData.plural)}.</p>` : ''}` : ingredients.length && !recipe.local ? '<p class="portion-help">Le rendement de départ n’est pas chiffré : les quantités Notion sont conservées.</p>' : '';
    return `
      <header class="recipe-header">
        <div>
          <div class="recipe-intro"><p class="eyebrow">${escape(recipe.category)}</p>
          <h1 tabindex="-1">${escape(recipe.name)}</h1>
          ${!printing&&(author||created)?`<p class="recipe-author">${author?'Recette créée par <strong>'+escape(author)+'</strong>':''}${created?'<span class="recipe-created">'+(author?' · ':'Créée le ')+created+'</span>':''}</p>`:''}
          ${byline(recipe,!recipe.managed && !printing && !preview && !recipe.local)}
          ${shortDescription(recipe) ? `<p class="hero-intro">${escape(shortDescription(recipe))}</p>` : ''}
          ${printing||recipe.local?`<p class="prep-detail">Temps total ≈ ${duration(minutes(recipe))} <small>cuisson et repos inclus</small></p>` : ''}
          ${printing ? portions : ''}${review}
          </div>
          <div class="recipe-info">
          ${printing || preview ? '' : '<button type="button" id="cook-start" hidden></button>'}
          ${recipe.local ? (printing || preview ? '' : '<a class="recipe-source" href="importer/?edit='+recipe.id.slice(6)+'">Modifier ma fiche</a>') :
            printing ? (showPrice ? paperPrice(recipe,currentYield) : '') + (showNutrition ? nutrition(recipe,true) : '') :
            `${quickFacts(recipe,currentYield)}
            ${!member || recipe.incomplete || preview || (recipe.managed && recipe.status!=='published') ? '' : `<div class="schedule-row"><button id="open-calendar" type="button" aria-haspopup="dialog">${icon('menu/')}<span>Ajouter au menu</span></button><a hidden>Voir le menu →</a></div>`}`}
          </div>
        </div>
        ${cover(recipe)}
      </header>
      ${printing||preview?'':renderFamily(recipe,family)}
      <div class="recipe-body">
        <aside class="ingredient-panel">${servingControls}
          ${member && !printing && !preview && ingredients.some(i=>i.kind==='check') ? `<button id="add-cart" type="button" aria-live="polite">${icon('panier/')}<span>Ajouter à la liste de courses</span></button>` : ''}
          <div ${printing ? '' : 'id="ingredients-list"'}>${block('Ingrédients', ingredients, checked, yieldData ? currentYield/yieldData.base : 1, ingredient) || '<p>Les ingrédients ne sont pas encore renseignés.</p>'}</div>
          <div class="allergen-note"><strong>Allergènes possibles</strong>
          <p>${risks.length?risks.map(escape).join(' · '):'Aucun repéré automatiquement'}</p>
          <small>Détection indicative. Vérifie les étiquettes, les ingrédients composés et les traces.</small></div>
          ${guides.length?`<nav class="recipe-guides" aria-label="Techniques culinaires">
            <h2>Techniques culinaires</h2>
            ${guides.map(g=>`<a href="techniques/#${g.slug}">${icon('hat')}<span>${escape(g.title)}</span>${icon('next')}</a>`).join('')}
          </nav>`:''}</aside>
        <div>
          ${block('Préparation', recipe.sections['Préparation'])}
          ${block('Cuisson', recipe.sections.Cuisson)}
          ${block('Notes', recipe.sections.Notes)}
          ${source ? `<a class="recipe-source" href="${escape(recipe.source)}">Source de la recette</a>` : ''}
        </div>
      </div>`;
  }


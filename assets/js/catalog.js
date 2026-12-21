import { produce } from '../../data/produce.js?v=compat1';

// Use the defining produce, so a clove of garlic cannot qualify a summer dish in winter.
const highlights = {
  'lemon-curd-creme-au-citron':['Citron'],
  'carrot-cake':['Carotte'],
  'tarte-aux-noix':['Noix'],
  'gateau-banane-noisette':['Noisette'],
  'oignons-rouges-confits':['Oignon'],
  'rougail-saucisses':['Tomate'],
  'empanadas-chorizo':['Tomate'],
  'pasta-al-ragu':['Tomate'],
  'couscous-boulettes':['Courgette','Poivron'],
  'sofrito':['Carotte','Céleri'],
  'beef-wellington-noel':['Châtaigne'],
  'blinis-avocat-citron-aneth':['Citron'],
  'blinis-saumon-citron-aneth':['Citron'],
  'gaspacho-de-pasteque': ['Pastèque'],
  'soupe-froide-aux-poivrons-et-chevre': ['Concombre'],
  'veloute-de-potimarron': ['Potimarron'],
  'tarte-tatin': ['Pomme'],
  'tarte-chocolat-poire-frangipane': ['Poire'],
  'cake-citron-pavot': ['Citron'],
  'creme-vichyssoise': ['Poireau'],
  coleslaw: ['Chou', 'Carotte'],
  'ravioli-tomates-poivrons-epinards': ['Épinard'],
  'soupe-de-courgettes': ['Courgette'],
  'poulet-basquaise-a-l-huile-de-chorizo': ['Poivron'],
  'tchoutchouka-aux-oeufs': ['Tomate', 'Poivron'],
  'el-pebre': ['Tomate'],
  salmorejo: ['Tomate']
};

const calendar=Object.assign({},...produce);
// Detect fresh produce in new recipes without treating seasoning or preserves as seasonal.
const matchers=Object.keys(calendar).map(name=>{
  const term=name==='Petit pois'?'petits? pois':name==='Champignon de Paris'?'champignons?(?: de paris)?':keyName(name)+'[sx]?';
  return [name,new RegExp('(?:^|[^a-z])'+term+'(?![a-z])'+(name==='Pomme'?'(?! de terre)':''))];
});
function keyName(text){
  return text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
}
function freshIngredients(recipe){
  const found=new Set();
  for(const line of recipe.sections.Ingrédients){
    if(line.kind!=='check')continue;
    const text=keyName(line.text).replace(/\]\([^)]+\)/g,'');
    if(/sech[eé]|boite|conserve|confit|concentre|en poudre|jus de|huile|vinaigre|coulis|bouillon|puree de|sauce |pelees|zeste|noix de |muscade|fecule|meringue|facultatif|optionnel/.test(text))continue;
    for(const [name,pattern] of matchers){
      if(['Ail','Échalote','Oignon','Citron','Orange','Salade'].includes(name) && !pattern.test(keyName(recipe.name)))continue;
      if(name==='Chou' && /chou[- ](fleur|chinois|de bruxelles)/.test(text))continue;
      if(pattern.test(text))found.add(name);
    }
  }
  return [...found];
}
export function seasonalRecipes(recipes,month,{includeUnpictured=false}={}) {
  return recipes.filter(r=>!r.incomplete && !r.review && (includeUnpictured || (!r.noPhoto && (!r.local || r.photo)))).map(recipe=>{
    const ingredients=highlights[recipe.id] || freshIngredients(recipe);
    const inSeason=ingredients.filter(name=>calendar[name]?.includes(month));
    return {recipe,inSeason,complete:inSeason.length===ingredients.length};
  }).filter(item=>item.inSeason.length)
    .sort((a,b)=>Number(b.complete)-Number(a.complete) || b.inSeason.length-a.inSeason.length ||
      a.recipe.name.localeCompare(b.recipe.name,'fr'));
}

const key = s => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replaceAll('œ','oe');
const words = s => [...s.matchAll(/[\p{L}\p{M}\d]+/gu)];
export function ingredientLinks(recipes, escape) {
  const titles = new Map();
  let longest = 0;
  for (const recipe of recipes) {
    const tokens = words(recipe.name);
    if (!tokens.length) continue;
    const title = tokens.map(m => key(m[0])).join(' ');
    if (!titles.has(title)) titles.set(title, recipe.id);
    longest = Math.max(longest, tokens.length);
  }
  return (text, owner) => {
    const tokens = words(text);
    let html = '', offset = 0;
    for (let i = 0; i < tokens.length; i++) {
      const start = tokens[i].index;
      let title = '', match;
      for (let j = i; j < Math.min(i + longest, tokens.length); j++) {
        const token = tokens[j];
        title += (j === i ? '' : ' ') + key(token[0]);
        const id = titles.get(title);
        if (id && id !== owner) match = { id, j, end: token.index + token[0].length };
      }
      if (!match && owner === 'tarte-chocolat-poire-frangipane' && key(tokens[i][0]) === 'brisee' && titles.has('pate brisee')) {
        match = { id: titles.get('pate brisee'), j: i, end: start + tokens[i][0].length };
      }
      if (!match && owner === 'couscous-boulettes' && key(tokens[i][0]) === 'harissa') {
        match = { j: i, end: start + tokens[i][0].length };
      }
      if (!match) continue;
      const target = match.id ? 'href="#recette/' + escape(match.id) + '"' : 'href="#harissa" data-harissa aria-haspopup="dialog"';
      html += escape(text.slice(offset, start)) + '<a ' + target + '>' + escape(text.slice(start, match.end)) + '</a>';
      offset = match.end;
      i = match.j;
    }
    return html + escape(text.slice(offset));
  };
}


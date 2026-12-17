import { produce } from '../../data/produce.js';

// Use the defining produce, so a clove of garlic cannot qualify a summer dish in winter.
const highlights = {
  'gaspacho-de-pasteque': ['Pastèque'],
  'soupe-froide-aux-poivrons-et-chevre': ['Concombre', 'Poivron'],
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

export function featured(recipes, month, previous) {
  const calendar = Object.assign({}, ...produce);
  const ready = recipes.filter(r => !r.incomplete && !r.review && (!r.local || r.photo));
  const seasonal = ready.filter(r => highlights[r.id]?.every(item => calendar[item]?.includes(month)));
  const pool = seasonal.length ? seasonal : ready;
  const choices = pool.length > 1 ? pool.filter(r => r.id !== previous) : pool;
  return { recipe: choices[Math.floor(Math.random() * choices.length)], seasonal: !!seasonal.length };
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

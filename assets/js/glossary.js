import { entries } from '../../data/glossary.js?v=compat1';

export const normalize = text => text.toLowerCase().replaceAll('œ','oe').replaceAll('’',"'")
  .normalize('NFD').replace(/\p{Diacritic}/gu,'');
export const slug = text => normalize(text).replace(/[^a-z0-9]+/g,'-');
export const dictionary = new Map();
const forms = new Map();

for (const item of entries) {
  const id = slug(item.name);
  dictionary.set(id,item);
  const variants = new Set([item.name,...(item.aliases || [])]);
  if (item.category === 'Gestes' && item.name.endsWith('er') && !item.name.includes(' ')) {
    variants.add(item.name.slice(0,-1)+'z');
  }
  if (item.category !== 'Gestes' && !item.name.includes(' ') && !/[sx]$/.test(item.name)) {
    variants.add(item.name+'s');
  }
  for (const word of variants) {
    for (const spelling of [word.toLowerCase(),normalize(word)]) forms.set(spelling,id);
  }
}

// Match longer expressions first and never split an existing word.
const alternatives = [...forms.keys()].sort((a,b)=>b.length-a.length)
  .map(word=>word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
const pattern = new RegExp('(^|[^\\p{L}\\p{N}])('+alternatives+')(?![\\p{L}\\p{N}])','giu');

export function annotate(text, escape) {
  let html = '';
  let offset = 0;
  for (const match of text.matchAll(pattern)) {
    const word = match[2];
    const index = match.index + match[1].length;
    const id = forms.get(word.toLowerCase());
    const before = text.slice(0,index);
    const after = text.slice(index+word.length);
    if (!id || (id==='pousse' && /^ de |^ d[’']/i.test(after)) || (id==='chinois' && /chou[x]? $/i.test(before)) ||
      (id==='roux' && /sucre $/i.test(before)) ||
      (id==='reduire' && /^ (le feu|la température)/i.test(after)) ||
      (id==='lever' && /poudre à $/i.test(before))) continue;
    html += escape(text.slice(offset,index));
    html += `<a class="word" data-word="${id}" href="dictionnaire/#${id}" aria-haspopup="dialog">${escape(word)}</a>`;
    offset = index+word.length;
  }
  return html + escape(text.slice(offset));
}


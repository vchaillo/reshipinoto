export const key = 'reshipinoto.ideas.v1';
export const fields = ['name','url','ingredients','notes'];
export function readIdeas() {
  const items = JSON.parse(localStorage.getItem(key) || '[]');
  if (!Array.isArray(items) || items.some(item => !item || fields.some(f => typeof item[f] !== 'string'))) throw Error('Invalid ideas');
  return items.map(item => ({
    ...item, id: /^[a-z0-9-]+$/.test(item.id || '') ? item.id : crypto.randomUUID(),
    stage: ['find','try','refine','done'].includes(item.stage) ? item.stage :
      item.notes || item.ingredients ? 'refine' : item.url ? 'try' : 'find'
  }));
}
export function localRecipes() {
  const lines = (text,kind) => text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(text=>({text,kind}));
  try {
    return readIdeas().filter(i=>i.stage==='done').map(i=>({
      id:'local-'+i.id, name:i.name, local:true, category:'Mon carnet local', categories:['Mon carnet local'],
      source:i.url, incomplete:false, sections:{
        'Ingrédients':lines(i.ingredients,'check'), 'Préparation':lines(i.notes,'step'), Cuisson:[], Notes:[]
      }
    }));
  } catch { return []; }
}

// Refresh stale views when returning via the browser back/forward cache.
if (typeof window !== 'undefined') {
  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });
}

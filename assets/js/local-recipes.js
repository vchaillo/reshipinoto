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
export function toRecipe(i) {
  const lines = (text,kind) => (text || '').split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(text=>text.startsWith('## ')?{text:text.slice(3),kind:'group'}:{text,kind});
  const category = i.category || 'Mon carnet local';
  const base = Number(i.servings);
  return {
    id:'local-'+i.id, addedAt:i.addedAt || '', name:i.name, chef:typeof i.chef==='string'?i.chef:'', local:true, category, categories:[...new Set(['Mon carnet local',category])],
    photo:/^(assets\/images\/[a-z0-9-]+\.webp$|data:image\/jpeg;base64,)/.test(i.photo) ? i.photo : '',
    summary:i.summary || '', source:i.url, incomplete:false,
    portions:base ? base+' personne'+(base>1?'s':''):'',
    yield:base ? {base,unit:'personne',plural:'personnes'} : null,
    sections:{'Ingrédients':lines(i.ingredients,'check'),'Préparation':lines(i.notes,'step'),
      Cuisson:lines(i.cooking,'text'),Notes:lines(i.tips,'text')}
  };
}
export function localRecipes() {
  try { return readIdeas().filter(i=>i.stage==='done').map(toRecipe); }
  catch { return []; }
}

// Refresh stale views when returning via the browser back/forward cache.
if (typeof window !== 'undefined') {
  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });
}

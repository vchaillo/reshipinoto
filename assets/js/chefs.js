// Public attributions from the recipe database, followed by explicit recipe credits.
const credits = {
  'beef-wellington-noel':'Maman',
  'beef-wellington-classique':'Papilles et Pupilles',
  'ravioli-tomates-poivrons-epinards':'Emilie',
  'sauce-yaourt-tahini':'Maman',
  'muffins-schoko-bons':'Maman',
  'boeuf-bourguignon':'Maman',
  'labne-poires-miel-zaatar':'Luna',
  'cake-citron-pavot':'Gwen Fesste',
  'bugnes-de-mamie':'Mamie Jeanine',
  mayonnaise:'Alain Ducasse',
  sofrito:'Roberta',
  'blanquette-de-veau':'Maman',
  'tarte-tatin':'Maman',
  'pate-a-choux':'Maman',
  'semoule-aux-herbes':'Maman',
  'pain-de-poisson':'Mamie Jeanine',
  'empanadas-chorizo':'Damien',
  'pate-a-pizza':'Gabriel',
  'oignons-rouges-confits':'Luna',
  'gateau-roule-de-maman':'Maman',
  gougeres:'Maman',
  'gratin-dauphinois':'Paul Bocuse',
  'cake-chorizo-feta':'Isabelle Bonneau',
  'el-pebre':'Cécilia',
  houmous:'Florence Cailloux',
  'huevos-rancheros':'Sommer Collier',
  'sauce-ranchero':'Sommer Collier',
  'pirouette-cacahuete':'Chef Philippe',
  'poulet-basquaise-a-l-huile-de-chorizo':'Kak',
  'tchoutchouka-aux-oeufs':'Stella'
};
const key = id => 'reshipinoto.chef.'+id;
export function chefFor(id) {
  try { return localStorage.getItem(key(id)) ?? credits[id] ?? ''; }
  catch { return credits[id] || ''; }
}
export function setChef(id, name) {
  if(name) localStorage.setItem(key(id),name);
  else localStorage.removeItem(key(id));
  return chefFor(id);
}
export function names(recipes) {
  return [...new Set(recipes.map(r=>r.chef).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
}
export function suggestChefs(local) {
  const values=names([...Object.keys(credits).map(id=>({chef:chefFor(id)})),...local]);
  const list=document.getElementById('chef-names');
  list.replaceChildren(...values.map(name=>new Option(name,name)));
}

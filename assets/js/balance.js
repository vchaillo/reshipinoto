import { groups } from '../../data/groups.js?v=compat1';

export const families = {produce:'Fruits et légumes',protein:'Protéines',starch:'Féculents'};
export const sides = {
  tofu:['Tofu poêlé au brocoli','protein','produce'], beans:['Salade de haricots blancs et tomates','protein','produce','legumes'],
  chickpea:['Pois chiches aux épinards','protein','produce','legumes'], squash:['Patate douce et champignons rôtis','produce','starch'],
  salad:['Légumes de saison','produce'], fruit:['Fruit frais','produce'],
  eggs:['Œufs','protein'], lentils:['Lentilles','protein','legumes'],
  grain:['Riz complet','starch'], bread:['Pain complet','starch']
};
export function meal(ids) {
  const has = key => ids.some(id => groups[key].includes(id) || sides[id]?.includes(key));
  const missing = Object.keys(families).filter(key => !has(key));
  return {score:3-missing.length, missing, processed:has('processed'), fish:has('fish'), legumes:has('legumes')};
}
export function week(slots) {
  const meals = slots.filter(ids => ids.length).map(meal);
  const count = meals.length;
  const mean = count ? meals.reduce((sum,m) => sum + m.score,0)/count : null;
  const totals = Object.fromEntries(Object.keys(families).map(key =>
    [key,meals.filter(m => !m.missing.includes(key)).length]));
  const occurrences = key => meals.filter(m => m[key]).length;
  return {count,mean,totals,processed:occurrences('processed'),fish:occurrences('fish'),legumes:occurrences('legumes')};
}
export function hint(ids) {
  const m = meal(ids);
  return (m.missing.length ? 'À compléter · '+m.missing.map(k => families[k].toLowerCase()).join(', ') : 'Trois familles présentes')
    + (m.processed ? ' · Charcuterie à limiter' : '');
}
// Compatibility for cached recipe views.
export function recipeBalance(recipe) {
  return recipe.incomplete ? '' : '<div class="balance">'+hint([recipe.id])+'<br><a href="menu/?recipe='+encodeURIComponent(recipe.id)+'">Ajouter à ma semaine →</a></div>';
}


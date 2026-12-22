import { families, meal } from './balance.js?v=compat1';
import { bills } from '../../data/costs.js?v=compat1';

// Ingredient quantities are recipe inputs, never measured nutrient totals.
const highlights = {
  'gaspacho-de-pasteque': ['Pastèque fraîche', 'Le bacon est déjà salé'],
  'soupe-froide-aux-poivrons-et-chevre': ['Poivron et concombre', 'Goûter avant de saler le mélange au chèvre'],
  'crostinis-au-boeuf-et-aux-olives': ['Protéines du bœuf', 'La tapenade apporte déjà du sel'],
  'saumon-gravlax': ['Poisson gras', 'Salaison · sel et sucre en partie retirés au rinçage'],
  'beef-wellington-noel': ['Châtaignes et champignons', 'Foie gras et pâte feuilletée'],
  'beef-wellington-classique': ['Champignons', 'Jambon cru et pâte feuilletée'],
  'gratin-dauphinois': ['Pommes de terre et lait', 'Crème entière, comté et beurre'],
  'fondue-savoyarde': ['Fromages et pain', 'Fromages riches en sel et en graisses saturées'],
  'melange-depices-guacamole': ['Épices et aromates', 'Vérifier le sel avant de rectifier'],
  'melange-d-epices-fajitas': ['Épices et aromates', 'Sucre ajouté dans le mélange'],
  'pate-galettes-sarrasin': ['Farine de sarrasin', 'Le choix de la garniture compte aussi'],
  'aioli': ['Huile d’olive', 'Sauce à base d’huile · doser à la cuillère'],
  'mayonnaise': ['Œuf et huile végétale', 'Sauce à base d’huile · doser à la cuillère'],
  'sauce-burger': ['Oignon et aromates', 'Base de mayonnaise'],
  'sauce-yaourt-tahini': ['Yaourt et sésame', 'Tahini et huile · adapter la quantité servie'],
  'sauce-madere-annie': ['', 'Bouillon de veau et beurre · goûter avant de saler'],
  'sauce-madere': ['Carotte et échalotes', 'Fond de veau salé et beurre'],
  'sauce-gravy': ['', 'Bouillon et beurre · goûter avant de saler'],
  'sauce-ranchero': ['Poivrons et tomates', 'Crème et bouillon'],
  'houmous': ['Pois chiches · fibres et protéines végétales', 'Adapter la quantité d’huile et de tahini'],
  'gateau-michoko-petits-beurres': ['Fruits à coque', 'Confiseries, chocolat, beurre et crème'],
  'sofrito': ['Carotte, céleri et oignon', ''],
  'marinade-mexicaine': ['Ail et citron vert', 'La quantité de marinade consommée varie'],
  'oignons-rouges-confits': ['Oignons', 'Sucre ajouté et ketchup'],
  'pate-a-pizza': ['Huile d’olive', 'Le sel dépend aussi de la garniture']
};

export function nutritionLabel(recipe){
  const b=bills[recipe.id];
  if(!b||recipe.local||recipe.incomplete)return '—';
  if(['Plats','Entrées'].includes(recipe.category))return meal([recipe.id]).score+'/3 familles';
  if(b.sugar&&recipe.yield?.unit==='personne')return Math.round(b.sugar/recipe.yield.base)+' g ajoutés';
  if(b.apple||b.pear||b.banana)return 'Fruits';
  if(b.pistachio||b.walnuts||b.almond||b.hazelnuts)return 'Fruits à coque';
  return 'Repères';
}

export function nutrition(recipe, printing) {
  if (recipe.incomplete || recipe.local || !bills[recipe.id]) {
    return printing ? '' : '<div class="balance">Repères nutritionnels · données insuffisantes</div>';
  }
  const m = meal([recipe.id]);
  const main = recipe.category === 'Plats';
  const portion = recipe.yield?.unit === 'personne';
  const b = bills[recipe.id];
  const [strength, caution] = highlights[recipe.id] || [];
  const good = [], watch = [];
  if (strength) good.push(strength);
  if (!strength && m.legumes) good.push('Légumes secs · fibres et protéines végétales');
  if (!strength && m.fish) good.push('Poisson');
  if (!strength && (b.pistachio || b.walnuts || b.almond || b.hazelnuts)) good.push('Fruits à coque');
  if (b.apple || b.pear || b.banana) good.push('Fruits');
  if (!good.length && !m.missing.includes('produce')) good.push('Légumes présents');
  if (!good.length && b.egg && recipe.category !== 'Desserts') good.push('Protéines des œufs');
  if (!good.length && (b.yogurt || b.milk) && recipe.category !== 'Desserts') good.push('Produits laitiers');
  if (!good.length && b.olive) good.push('Huile d’olive');

  const meat = b.fillet || b.beef || b.mince || b.steak || b.veal || b.pork;
  if (meat) watch.push(portion ? '≈ '+Math.round(meat/recipe.yield.base)+' g de viande crue / pers.' : 'Viande hors volaille');
  if (caution) watch.push(caution);
  else {
    if (m.processed) watch.push('Charcuterie');
    if (b.sugar) watch.push(portion ? '≈ '+Math.round(b.sugar/recipe.yield.base)+' g de sucre ajouté / pers.' : 'Sucre ajouté');
    if (b.cream || b.butter || b.cheddar || b.pastry || b.mayo || b.reblochon) {
      const rich = [['cream','crème'],['butter','beurre'],['cheddar','cheddar'],['pastry','pâte'],['mayo','mayonnaise'],['reblochon','reblochon']];
      watch.push('Matières grasses · '+rich.filter(([k])=>b[k]).map(([,label])=>label).join(', '));
    } else if (b.oil && b.sugar) watch.push('Huile ajoutée');
    if (b.stock && !watch.length) watch.push('Sel du bouillon');
  }
  if (!good.length && !watch.length) return '';
  const chips = Object.entries(families).map(([key,label]) => {
    const present = !m.missing.includes(key);
    return `<span class="${present?'present':'absent'}"><span aria-hidden="true">${present?'✓':'–'}</span> ${label}<span class="sr-nutri">${present?' présent':' à compléter'}</span></span>`;
  }).join('');
  const summary = main ? (m.score===3 ? '3 familles réunies' : 'À compléter · '+m.score+'/3') : recipe.category;
  const tip = main && m.missing.length ? 'En complément, essayer '+m.missing.map(k=>({produce:'des légumes',protein:'des lentilles ou un œuf',starch:'du pain complet'})[k]).join(' et ')+'.' : '';
  return `<section class="balance nutrition-card">
    <div class="nutrition-head"><strong>Repères nutritionnels</strong><span>${summary}</span></div>
    ${main || recipe.category==='Entrées' ? '<div class="nutrition-chips">'+chips+'</div>' : ''}
    ${good.length ? '<p class="strength"><b>＋ Atouts</b> '+good.join(' · ')+'</p>' : ''}
    ${watch.length ? '<p class="caution"><b>À surveiller</b> '+watch.join(' · ')+'</p>' : ''}
    ${tip?'<p>'+tip+'</p>':''}
    ${printing ? '' : `<details><summary>Comment lire ces repères ?</summary>
      <p>Pour les plats et entrées, on repère les familles principales du semainier, hors petites garnitures. Trois familles indiquent de la variété, sans garantir les bonnes proportions.</p>
      <p>Les quantités estimées concernent les ingrédients avant cuisson. Le sucre ajouté indiqué ne comprend pas celui des produits composés. Ces repères du carnet ne constituent ni un bilan nutritionnel ni un Nutri-Score.</p>
      <a href="nutrition/">Comprendre la nutrition →</a></details>`}
  </section>`;
}

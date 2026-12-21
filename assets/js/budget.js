import { bills, references } from '../../data/costs.js?v=compat1';
import { market } from '../../data/market.js?v=compat1';

const currency = new Intl.NumberFormat('fr-FR', {style:'currency',currency:'EUR'});
export const euros = amount => currency.format(amount);
const levels = ['Économique','Modéré','Onéreux'];
export function budget(recipe, count = recipe.yield?.base) {
  const bill = bills[recipe.id];
  if (!bill) return null;
  const base = recipe.yield?.base || 1;
  const items = Object.entries(bill).map(([key,qty]) => {
    const [name,unit,reference] = references[key];
    const observed = market.prices[key];
    const price = observed ?? reference;
    const quantity = qty * (count || 1) / base;
    const cost = quantity * price / (['g','ml'].includes(unit) ? 1000 : 1);
    return {name,unit,quantity,cost,observed};
  }).sort((a,b) => b.cost-a.cost);
  const total = items.reduce((sum,item) => sum + item.cost,0);
  const amount = Math.round(total*100/(count||1))/100;
  const level = count ? (amount < 2 ? 1 : amount < 4 ? 2 : 3) : 0;
  const unit = recipe.yield?.unit === 'personne' ? 'pers.' : recipe.yield?.unit || 'recette';
  return {items,total,amount,unit,level};
}

// Keep the same three tiers as the recipe detail.
export function budgetBadge(recipe) {
  const b=budget(recipe);
  return b?.level?`<span class="budget-badge" title="${levels[b.level-1]} · ${euros(b.amount)} par unité" aria-label="Budget ${levels[b.level-1]}">${'€'.repeat(b.level)}</span>`:'<span class="budget-unknown" title="Budget par unité indisponible" aria-label="Budget indisponible">—</span>';
}

export function priceTag(r) {
  const b = budget(r);
  if (!b) return '';
  return `<span class="price-tag"><b>≈ ${euros(b.amount)} / ${b.unit}</b> ${b.level ? `<span class="level-${b.level}">${'€'.repeat(b.level)} · ${levels[b.level-1]}</span>` : ''}</span>`;
}

export function breakdown(r, count) {
  const b = budget(r,count);
  if (!b) return '<p>Budget indisponible · ingrédients à compléter</p>';
  const lines = b.items.map(i => {
    const q = i.quantity.toLocaleString('fr-FR',{maximumFractionDigits:1});
    const qty = i.unit === 'cent' ? 'forfait' : q + (i.unit==='piece' ? ' ×' : ' '+i.unit);
    return `<li><span>${i.name} · ${qty}${i.observed ? ' *' : ''}</span><b>${euros(i.cost)}</b></li>`;
  });
  const date = market.date.split('-').reverse().join('/');
  return `<section class="budget">
    <div class="cost-total"><strong>Total estimé</strong><b>≈ ${euros(b.total)}</b></div>
    ${priceTag(r)}
    <ul>${lines.join('')}</ul>
    <details><summary>Comment ce prix est estimé</summary>
    <p>Coût des quantités utilisées, hors énergie. Poids moyens, alternatives et assaisonnements estimés. Les arrondis peuvent modifier le total affiché.</p>
    <p>* Médianes françaises hors promotions sur 180 jours, calculées le ${date} avec <a href="https://prices.openfoodfacts.org/">Open Prices · Open Food Facts</a> (ODbL). Autres prix indicatifs fixés dans le carnet.</p>
    <p>Par personne ou unité affichée · € moins de 2 € · €€ de 2 à moins de 4 € · €€€ dès 4 €. Sans rendement connu, seul le coût total est indiqué.</p></details></section>`;
}


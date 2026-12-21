import { budget, euros } from './budget.js?v=compat1';
import { shoppingItems } from './plan.js?v=compat1';

export function estimate(items) {
  let total = 0, missing = 0;
  for (const {recipe, count} of items) {
    const price = budget(recipe, count);
    if (price && Number.isFinite(price.total)) total += price.total;
    else missing++;
  }
  return {total, missing, priced: items.length - missing};
}

export function priceLine({total, missing, priced}, people, unit = 'pers.') {
  if (!priced) return 'Prix indisponible';
  const share = people ? ' · ' + euros(total / people) + ' / ' + unit : '';
  return '≈ ' + euros(total) + share + (missing ? ' · partiel' : '');
}

export function planPrice(slots, lookup, people) {
  return priceLine(estimate(shoppingItems(slots, lookup, people)), people);
}


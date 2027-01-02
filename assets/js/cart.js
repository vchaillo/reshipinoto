import { shoppingList } from './groceries.js?v=gorg53';
export { shoppingList };
import { readCart, persist } from './basket-store.js?v=variants55';
export { readCart, persist };
export function addItems(items,source='',people=null,replaceSlot=null) {
  const cart=readCart();
  if(source) cart.entries=cart.entries.filter(e=>e.source!==source || (replaceSlot!==null && e.slot!==replaceSlot));
  for(const {recipe:r,count,slot,mealLabel} of items) {
    const lines=r.sections['Ingrédients'].filter(l=>l.kind==='check').map(l=>l.text);
    if(!lines.length)continue;
    const existing=cart.entries.find(e=>e.source===source && e.slot===slot && e.id===r.id && e.base===(r.yield?.base||1) && JSON.stringify(e.lines)===JSON.stringify(lines));
    if(existing)existing.count+=count;
    else cart.entries.push({id:r.id,name:r.name,photo:r.photo||'',noPhoto:!!r.noPhoto,source,slot,mealLabel,people,lines,count,base:r.yield?.base||1,
      unit:r.yield?.unit||'recette',plural:r.yield?.plural||'recettes'});
  }
  const lines=new Set(shoppingList(cart.entries));
  cart.checked=cart.checked.filter(line=>lines.has(line));
  return persist(cart);
}


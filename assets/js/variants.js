// Store only the parent ID. The reverse relation is derived from the accessible catalog.
const initialParents = {
  'beef-wellington-noel':'beef-wellington-classique',
  'gateau-roule-de-maman-chocolat':'gateau-roule-de-maman'
};
const validId=value=>typeof value==='string'&&/^[a-z0-9-]{1,160}$/.test(value);
export function variantParent(recipe){
  const value=recipe?.variantOf??initialParents[recipe?.id];
  return validId(value)&&value!==recipe.id?value:'';
}
export function mergeVariantRows(...lists){
  const rows=new Map();
  for(const list of lists)for(const recipe of list||[])if(validId(recipe?.id))rows.set(recipe.id,recipe);
  return [...rows.values()];
}
const sortNames=(a,b)=>a.name.localeCompare(b.name,'fr',{sensitivity:'base'})||a.id.localeCompare(b.id);
export function recipeFamily(recipe,accessible){
  if(!recipe)return null;
  const rows=mergeVariantRows(accessible,[recipe]);
  const parent=variantParent(recipe);
  const base=parent?rows.find(row=>row.id===parent):recipe;
  // Do not expose a dangling link, a chain, or a family outside the current view.
  if(!base||variantParent(base))return null;
  const variants=rows.filter(row=>row.id!==base.id&&variantParent(row)===base.id).sort(sortNames);
  return variants.length?{base,variants}:null;
}
export function baseOptions(rows,currentId=''){
  return mergeVariantRows(rows).filter(row=>row.id!==currentId&&!variantParent(row)).sort(sortNames);
}
export function hasVariants(rows,id){
  return !!id&&rows.some(row=>row.id!==id&&variantParent(row)===id);
}
export function validVariantChoice(rows,id,parent,previous=''){
  if(!parent)return true;
  if(!validId(parent)||parent===id||hasVariants(rows,id))return false;
  const base=rows.find(row=>row.id===parent);
  // Preserve a previously saved relationship if its parent is temporarily inaccessible.
  return base?!variantParent(base):parent===previous;
}

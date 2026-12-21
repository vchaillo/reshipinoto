// The fallback is an illustration, not a recipe photograph.
export const fallbackPhoto='assets/images/recipe-notebook.webp?v=2';
export function hasMissingPhoto(recipe){
  if(recipe.photo)return /(?:^|\/)recipe-notebook\.webp(?:\?|$)/i.test(recipe.photo);
  return Boolean(recipe.noPhoto||recipe.local||recipe.image!==true||String(recipe.id||'').startsWith('recipe-'));
}
const normalize=value=>String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const photos=[
  ['Chutney d’oignons','chutney-oignons'],
  ['Céleri rémoulade','celeri-remoulade'],
  ['Potatoes','potatoes'],
  ['Concombres yaourt à la grecque','concombres-yaourt-grecque'],
  ['Guacamole','guacamole'],
  ['Chili con carne','chili-con-carne'],
  ['Fajitas','fajitas'],
  ['Burritos','burritos'],
  ['Cabillaud sauce beurre blanc','cabillaud-beurre-blanc'],
  ['Poulet à la crème champignons et lardons','poulet-creme-champignons-lardons'],
  ['Glace à la pistache','glace-pistache'],
  ['Velouté de potimarron','veloute-potimarron'],
  ['Purée de pommes de terre','puree-pommes-de-terre']
];
const assets=new Map(photos.map(([name,id])=>[normalize(name),'assets/images/draft-'+id+'.webp']));
export function missingPhotoTargets(owned,uid,groups=[]){
  const imported=new Set(groups.map(g=>g.imported));
  return owned.filter(r=>r.ownerId===uid&&r.status!=='published'&&hasMissingPhoto(r)&&assets.has(normalize(r.name)))
    .map(r=>({id:r.id,photo:assets.get(normalize(r.name)),receipt:'draft-photo-list-20261221:'+r.id}))
    .filter(r=>!imported.has(r.receipt));
}
export function missingPhotoPatch(target,current,uid){
  if(!current||current.ownerId!==uid||current.status==='published'||!hasMissingPhoto(current))return null;
  if(assets.get(normalize(current.name))!==target.photo)return null;
  return {photo:target.photo,image:true,noPhoto:false};
}

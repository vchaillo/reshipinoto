// The fallback is an illustration, not a recipe photograph.
export const fallbackPhoto='assets/images/recipe-notebook.webp?v=2';
export function hasMissingPhoto(recipe){
  if(recipe.photo)return /(?:^|\/)recipe-notebook\.webp(?:\?|$)/i.test(recipe.photo);
  return Boolean(recipe.noPhoto||recipe.local||recipe.image!==true||String(recipe.id||'').startsWith('recipe-'));
}
const normalize=value=>String(value||'').toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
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
const eggPhotos=[
  ['poches',['Œuf poché','Œufs pochés','Œuf poché classique','Œufs pochés classiques']],
  ['mollets',['Œuf mollet','Œufs mollets']],
  ['coque',['Œuf à la coque','Œufs à la coque','Œuf coque','Œufs coque']],
  ['durs',['Œuf dur','Œufs durs']],
  ['plat',['Œuf au plat','Œufs au plat','Œuf sur le plat','Œufs sur le plat']],
  ['brouilles',['Œuf brouillé','Œufs brouillés']],
  ['omelette',['Omelette','Omelette nature','Omelette classique']]
];
const eggs=new Map(eggPhotos.flatMap(([id,names])=>names.map(name=>[normalize(name),'assets/images/egg-'+id+'.webp'])));
// These photographs already belong to the catalogue and can fill exact duplicate drafts.
for(const [id,names] of [
  ['oeufs-cocotte',['Œuf cocotte','Œufs cocotte','Œufs en cocotte']],
  ['oeufs-meurette',['Œufs meurette','Œufs en meurette','Œuf meurette','Œuf en meurette']],
  ['oeufs-mimosa',['Œufs mimosa','Œuf mimosa']]
])for(const name of names)eggs.set(normalize(name),'assets/images/'+id+'.webp');
function targetPhoto(recipe){
  const key=normalize(recipe.name);
  return eggs.get(key)|| (recipe.status!=='published'?assets.get(key):undefined);
}
export function missingPhotoTargets(owned,uid,groups=[]){
  const imported=new Set(groups.map(g=>g.imported));
  return owned.filter(r=>r.ownerId===uid&&hasMissingPhoto(r)&&targetPhoto(r))
    .map(r=>({id:r.id,photo:targetPhoto(r),receipt:(eggs.has(normalize(r.name))?'egg-photo-list-20261224:':'draft-photo-list-20261221:')+r.id}))
    .filter(r=>!imported.has(r.receipt));
}
export function missingPhotoPatch(target,current,uid){
  if(!current||current.ownerId!==uid||!hasMissingPhoto(current))return null;
  if(targetPhoto(current)!==target.photo)return null;
  return {photo:target.photo,image:true,noPhoto:false};
}

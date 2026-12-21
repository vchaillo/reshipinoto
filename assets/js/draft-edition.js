// The owner-only migration imports the requested recipes once, in a single transaction.
export const draftEditionId='draft-recipes-20261221';
const normalize=value=>String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const sameName=(a,b)=>normalize(a)===normalize(b);
export function editionTargets(items,owned){
  const family=items.find(r=>r.id==='genoise');
  const existingGenoise=owned.find(r=>r.id==='genoise')||
    owned.find(r=>sameName(r.name,family.name))||
    owned.find(r=>['genoise pour gateau roule','genoise de maman','genoise pour roule','biscuit genoise','genoise classique'].includes(normalize(r.name)));
  const genoiseId=existingGenoise?.id||family.id;
  return items.map(row=>{
    const existing=row.id==='genoise'?existingGenoise:owned.find(r=>r.id===row.id)||owned.find(r=>sameName(r.name,row.name));
    const id=existing?.id||row.id;
    const sections=Object.fromEntries(Object.entries(row.sections).map(([name,lines])=>[name,lines.map(line=>({...line,text:line.text.replace(/#recette\/genoise(?=\))/g,'#recette/'+genoiseId) }))]));
    return {id,row:{...row,id,sections},family:row.id==='genoise'||row.id==='gateau-roule-de-maman'};
  });
}
export function editionRecord(target,current,uid){
  if(current&&!target.family)return null;
  if(current&&current.ownerId!==uid)throw Error('Recipe owner mismatch');
  const row=target.row;
  if(!current)return {...row,ownerId:uid,creatorName:'Valentin'};
  // Preserve status, dates, pictures, attribution, categories, and personal layout
  // from an existing family recipe. Replace only the explicitly requested content.
  const patch={id:target.id,ownerId:uid,summary:row.summary,sections:row.sections,portions:row.portions,yield:row.yield,prepMinutes:row.prepMinutes,vegetarian:row.vegetarian};
  if(!current.chef)patch.chef=row.chef;
  return {...current,...patch};
}

export const photoEditionId='draft-photos-20261221';
export function editionPhoto(target,current,uid){
  if(!current||current.ownerId!==uid||current.photo||target.row.id==='gateau-roule-de-maman'||!target.row.photo)return null;
  return {photo:target.row.photo,image:true,noPhoto:false};
}

// The two family variants share the actual génoise ID, even if it already existed.
export const rollEditionId='family-roll-variants-20261221';
export function rollTargets(items,owned){
  const legacy=owned.find(r=>r.id==='gateau-roule-de-maman')||owned.find(r=>sameName(r.name,'Gâteau roulé de Maman'));
  const lookup=legacy?owned.map(r=>r.id===legacy.id?{...r,name:items.find(x=>x.id==='gateau-roule-de-maman').name}:r):owned;
  return editionTargets(items,lookup).filter(target=>target.row.category==='Desserts');
}
export function rollRecord(target,current,uid){
  const row=target.row;
  if(!current)return {...row,ownerId:uid,creatorName:'Valentin'};
  if(current.ownerId!==uid)throw Error('Recipe owner mismatch');
  const patch={name:row.name,summary:row.summary,sections:row.sections,portions:row.portions,yield:row.yield,prepMinutes:row.prepMinutes};
  if(!current.chef)patch.chef=row.chef;
  if(!current.photo&&row.id!=='gateau-roule-de-maman'&&row.name.endsWith('au chocolat'))Object.assign(patch,{photo:row.photo,image:true,noPhoto:false});
  return {...current,...patch};
}

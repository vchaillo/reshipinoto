const normalize=s=>s.toLowerCase().replaceAll('œ','oe').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
const families={
  lait:'lait|beurre|creme|fromage|chevre|parmesan|ricotta|mozzarella|yaourt|emmental|feta|comte|gruyere|mascarpone|reblochon',
  gluten:'ble|farine|orge|seigle|pain|baguette|semoule|chapelure|pates|pate feuilletee|pate brisee|gressin',
  arachide:'cacahuete|arachide',
  'fruits a coque':'noix|amande|noisette|pistache|pecan|macadamia|cajou',
  poisson:'poisson|saumon|thon|cabillaud|lieu noir|anchois|truite'
};
families.lactose=families.lait;
families.cacahuete=families.arachide;
export function conflicts(lines,prefs){
  const text=normalize(lines.join(' '));
  const result=[];
  for(const [field,label] of [['allergies','Allergie'],['intolerances','Intolérance'],['dislikes','À éviter']]){
    for(const term of (prefs[field]||'').split(/[,;\n]/).map(s=>s.trim())){
      const key=normalize(term);
      if(!key)continue;
      const base=key.replace(/s$/,'');
      const words=Object.hasOwn(families,key)?families[key]:Object.hasOwn(families,base)?families[base]:base||key;
      if(new RegExp('(?:^| )(?:'+words+')s?(?: |$)').test(text))result.push(label+' possible · '+term);
    }
  }
  return result.join(' / ');
}
export const warning=(r,prefs)=>conflicts([r.name,...(r.sections.Ingrédients||[]).map(i=>i.text)],prefs);

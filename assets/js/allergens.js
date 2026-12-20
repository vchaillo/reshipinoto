// Ingredient clues, including common compound ingredients. Never assert absence.
const sources={
  'Gluten':'ble|orge|seigle|avoine|epeautre|chapelure|farine|baguette|pain|semoule|pates|spaghetti|ravioli|lasagne|pate (?:brisee|feuilletee|sablee)|gressin|biscuit|petits lu|biere|sauce soja',
  'Crustacés':'crevette|crabe|homard|langoustine|langouste|ecrevisse|crustace',
  'Œufs':'oeuf|mayonnaise|aioli|pate a blinis|ravioli',
  'Poisson':'poisson|bonite|katsuobushi|saumon|thon|cabillaud|lieu noir|anchois|truite|sardine|saumonette|worcestershire|tapenade',
  'Arachides':'arachide|cacahuete|cacahouete',
  'Soja':'soja|tofu|miso|tempeh|edamame|tamari',
  'Lait':'lait|beurre|creme|fromage|chevre|parmesan|ricotta|mozzarella|yaourt|emmental|feta|comte|gruyere|mascarpone|reblochon|cheddar|philadelphia|appenzeller|beaufort|labneh?|lactose|queso|chocolat blanc|kiri|vache qui rit',
  'Fruits à coque':'noix|amande|noisette|pistache|pecan|macadamia|cajou|pralin|praline',
  'Céleri':'celeri',
  'Moutarde':'moutarde|mayonnaise',
  'Sésame':'sesame|tahini?',
  'Sulfites':'sulfite|vin|cidre|vinaigre|madere|champagne|raisins secs|e22[0-8]',
  'Lupin':'lupin',
  'Mollusques':'mollusque|moule|huitre|coque|poulpe|seiche|calamar|encornet|escargot|palourde|saint jacques'
};
const tests=Object.entries(sources).map(([label,pattern])=>[label,new RegExp('(?:^| )(?:'+pattern+')s?(?: |$)')]);
export function allergens(recipe){
  const words=(recipe.sections.Ingrédients||[]).map(l=>l.text).join(' ').toLowerCase()
    .replaceAll('œ','oe').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]+/g,' ')
    .replace(/\b(?:noix de (?:beurre|muscade|coco)|noix muscade|beurre de cacao|(?:lait|creme) de coco|farine de (?:sarrasin|riz|mais|pois chiches)|ble noir|pour le moule|en coque)\b/g,' ');
  return tests.filter(([,test])=>test.test(words)).map(([label])=>label);
}
export function attachAllergens(recipes,link){
  const byId=new Map(recipes.map(r=>[r.id,r]));
  function visit(r,seen){
    if(!r||seen.has(r.id))return [];
    seen.add(r.id);
    const found=allergens(r);
    for(const line of r.sections.Ingrédients||[]){
      for(const match of link(line.text,r.id).matchAll(/href="#recette\/([a-z0-9-]+)"/gi)){
        found.push(...visit(byId.get(match[1]),seen));
      }
    }
    return [...new Set(found)];
  }
  for(const r of recipes)r.allergens=visit(r,new Set());
}

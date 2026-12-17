import { ingredientLinks } from './catalog.js?v=season2';

const meat=/\b(?:viande|boeuf|veau|porc|agneau|volaille|canard|poulet|dinde|lapin|jambon|lardon|bacon|chorizo|saucisse|saindoux|pancetta|guanciale|magret|foie gras|gelatine|boudin|rillettes|charcuterie|merguez|steak|rumsteck|fond de veau)s?\b/;
const fish=/\b(?:poisson|saumon|thon|cabillaud|lieu noir|anchois|truite|sardine|maquereau|hareng|merlu|colin|morue|dorade|bar|haddock|fletan|gravlax|surimi|nuoc mam|worcestershire|bonite|dashi)s?\b/;
const seafood=/\b(?:fruits? de mer|crevette|crabe|homard|langoustine|langouste|ecrevisse|crustace|mollusque|moule|huitre|poulpe|seiche|calamar|encornet|escargot|palourde|saint jacques)s?\b/;
const animal=/\b(?:oeuf|jaune d oeuf|blanc d oeuf|miel|lait|beurre|creme|fromage|chevre|parmesan|ricotta|mozzarella|yaourt|yogourt|emmental|feta|comte|gruyere|mascarpone|reblochon|cheddar|philadelphia|appenzeller|beaufort|labneh?|lactose|queso|chocolat blanc|kiri|mayonnaise|aioli|ravioli|ghee|pecorino|skyr|burrata|poudre de lait|cire d abeille)s?\b/;
function inspect(lines){
  const words=lines.join(' ').toLowerCase().replaceAll('œ','oe').normalize('NFD')
    .replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]+/g,' ')
    .replace(/\b(?:(?:lait|creme|beurre) (?:de |d )?(?:coco|cacao|cacahuetes?|amandes?|soja|avoine|riz|noisettes?|vegetal[e]?)|creme de tartre|pour le moule|citron jaune|sucre glace|jaune d or)\b/g,' ');
  return {meat:meat.test(words),fish:fish.test(words),seafood:seafood.test(words),animal:animal.test(words)};
}
// Follow the same linked sub-recipes as the recipe view, including cyclic references.
export function dietFilter(recipes,extras=()=>[]){
  const lookup=new Map(recipes.map(r=>[r.id,r]));
  const link=ingredientLinks(recipes,s=>s);
  const cache=new Map();
  function linesFor(id,seen){
    if(seen.has(id))return [];
    seen.add(id);
    const recipe=lookup.get(id);
    if(!recipe)return extras(id);
    const lines=(recipe.sections.Ingrédients||[]).map(l=>l.text);
    return lines.concat(lines.flatMap(line=>Array.from(link(line,id).matchAll(/href="#recette\/([a-z0-9-]+)"/gi),m=>linesFor(m[1],seen)).flat()));
  }
  return (id,diet)=>{
    if(!diet||diet==='all')return true;
    if(!cache.has(id)){
      const lines=linesFor(id,new Set());
      cache.set(id,lines.length?inspect(lines):null);
    }
    const flags=cache.get(id);
    if(!flags)return false;
    if(diet==='noFish')return !flags.fish&&!flags.seafood;
    if(flags.meat||flags.seafood)return false;
    if(flags.fish)return diet==='fish';
    if(lookup.has(id)&&!lookup.get(id).vegetarian)return false;
    return diet!=='vegan'||!flags.animal;
  };
}

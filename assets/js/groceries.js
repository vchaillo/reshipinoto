import { readQuantity, scaleIngredient } from './portions.js?v=compat1';
import { references } from '../../data/costs.js?v=compat1';
import { market } from '../../data/market.js?v=compat1';

const metric = { kg:['g',1000], g:['g',1], mg:['g',.001], l:['ml',1000], dl:['ml',100], cl:['ml',10], ml:['ml',1] };
const format = n => n.toLocaleString('fr-FR',{maximumFractionDigits:3});
const upper = s => s[0].toUpperCase()+s.slice(1);
const words = {un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6};
const aliases = [
  [/^citrons? jaunes?$/, 'citron'],
  [/^citrons verts$/, 'citron vert'],
  [/^pâtes feuilletées rectangulaires$/, 'pâte feuilletée rectangulaire'],
  [/^pâtes brisées$/, 'pâte brisée'],
  [/^baguettes$/, 'baguette'],
  [/^fécule de maïs \(maïzena\)$/, 'maïzena'],
  [/^cheddar râpé$/, 'cheddar'],
  [/^yaourt grec nature$/, 'yaourt grec'],
  [/^poivrons (rouge|vert|jaune)s$/,'poivron $1'],
  [/^parmesan \(ou plus selon les gouts\)$/, 'parmesan'],
  [/^crème fraiche/, 'crème fraîche'],
  [/^crème entière liquide$/, 'crème liquide entière'],
  [/^crème fraîche liquide$/, 'crème liquide'],
  [/^beurre demi sel$/, 'beurre demi-sel'],

  [/^extrait de vanille liquide$/, 'extrait de vanille'],
  [/^concentré de tomate$/, 'concentré de tomates'],
  [/^chocolat noir pâtissier$/, 'chocolat noir'],

  [/^carottes râpées$/, 'carotte'],
  [/^poivre noir en grains$/, 'poivre'],
  [/^muscade en poudre$/, 'muscade'],
  [/^cannelle en poudre$/, 'cannelle'],
  [/^branches de céleri$/, 'branche de céleri'],
  [/^clous de girofle$/, 'clou de girofle'],
  [/^pâtes feuilletées$/, 'pâte feuilletée'],

  [/^beurre(?: doux)?(?: mou| fondu| tendre| pommade| ramolli| pour .*)?$/, 'beurre'],
  [/^huile d’olive(?: vierge extra| extra vierge| vierge| pour .*)?$/, 'huile d’olive'],
  [/^huile(?: neutre| végétale)?(?: pour .*)?$/, 'huile végétale'],
  [/^sel(?: fin| de table| au goût)?$/, 'sel'],
  [/^poivre(?: noir)?(?: moulu| du moulin| au goût)?$/, 'poivre'],
  [/^sucre(?: en poudre| blanc| semoule)$/, 'sucre'],
  [/^farine de blé$/, 'farine'],
  [/^lait tiède$/, 'lait'],
  [/^eau pour .*/, 'eau'],
  [/^(?:gros )?œufs?(?: entiers?| durs?| extra-frais)?(?: \(.*\))?$/, 'œuf'],
  [/^jaunes? d’œufs?$/, 'jaune d’œuf'],
  [/^gousses? d’ail(?: pilées?)?$/, 'gousse d’ail'],
  [/^pommes? de terre$/, 'pomme de terre'],
  [/^(oignon|carotte|tomate|courgette|échalote|citron|poivron|avocat|sachet)s$/,'$1'],
  [/^crème liquide entière à 35 %, froide$/, 'crème liquide entière à 35 %'],
  [/^chocolat nestlé dessert noir classique pour les copeaux du décor$/, 'chocolat nestlé dessert noir classique'],
  [/^cumin (moulu|en poudre)$/, 'cumin'],
  [/^sachets de /,'sachet de '],
  [/^tahin$/, 'tahini']
];
const splitLines = new Map([
  ['beurre, huile',['Beurre','Huile']],
  ['coriandre et persil',['Coriandre','Persil']],
  ['un peu d’huile et de farine pour le moule',['Huile','Farine']],
  ['pour la sauce : 50 g de beurre, 4 cuillères de farine, sel, poivre',['50 g de beurre','4 cuillères de farine','Sel','Poivre']]
]);
function split(line) {
  const lower=line.toLowerCase();
  if(splitLines.has(lower)) return splitLines.get(lower);
  if(/^jus de ½ citron/.test(lower))return ['½ citron'];
  if(lower==='2 poivrons verts, 2 rouges, 2 jaunes')return ['2 poivrons verts','2 poivrons rouges','2 poivrons jaunes'];
  const items=lower.split(/\s*[,;]\s*| et | \/ /);
  return items.every(x=>/^(sel|poivre(?: noir| du moulin)?|muscade|laurier|huile d’olive)$/.test(x)) ? items : [line];
}

// Approximate grams per level tablespoon. Unknown ingredients keep volume units.
const spoonWeights = {
  'estragon séché':3,tapenade:15,
  'moutarde de dijon':15,'poivre noir en grains':8,'concentré de tomates':15,'sésame':9,'sésame noir':9,
  'ail émincé':9,'ail semoule':9,'oignon en poudre':7,'flocons de piments de cayenne':5,
  'maïzena':9,'fécule de maïs (maïzena)':9,'persil plat ciselé':4,'ciboulette ciselée':3,
  'baies roses':6,'chapelure de pain':7,'mélange d’épices thaï thiriet':6,'thym':3,
  'persil séché':3,'coriandre':4,
  parmesan:5,beurre:15,'beurre salé':15,farine:10,sucre:12.5,'sucre glace':10,cassonade:12,
  'sucre roux':12,miel:21,sel:18,poivre:7,moutarde:15,mayonnaise:15,tahini:15,'graines de pavot':9};
const spices=/^(cumin|paprika|cannelle|muscade|origan|piment|curry|gingembre|cardamome|ail en poudre|curcuma|chili|épices|coriandre en poudre)/;
function parse(line) {
  const text=line.toLowerCase().replace(/oeuf/g,'œuf').replace(/boeuf/g,'bœuf')
    .replace(/^(un|une|deux|trois|quatre|cinq|six) (?=(?:cuill|c[.aà]|pincée|noix de))/,(_,w)=>words[w]+' ')
    .replace(/^un peu (?:de |d’)/,'').replace(/^environ (?=\d)/,'');
  // Keep the entire interval, even when adding a fixed amount from another recipe.
  const range=text.match(/^(\d+(?:[,.]\d+|\/\d+)?|[¼½¾])\s*(kg|g|ml|cl|dl|l)?\s*(?:à|[-–—])\s*(\d+(?:[,.]\d+|\/\d+)?|[¼½¾])\s+(.+)$/);
  if(range){
    const [,lo,unit,hi,rest]=range;
    const low=parse(lo+' '+(unit?' '+unit+' '+rest.replace(/^(kg|g|ml|cl|dl|l) /,''):rest));
    const high=parse(hi+' '+rest);
    if(!low || !high || low.name!==high.name || low.unit!==high.unit || low.amount>high.amount)return null;
    return {...low,max:high.amount};
  }
  const q=readQuantity(text);
  if((!q && /^[0-9¼½¾⅓⅔⅛⅜⅝⅞]/.test(text)) || /\bou\b|[,;+]\s*\d/.test(q?.rest??text)) return null;
  let amount=q?.amount||0, unit='', extra=!q;
  let rest=q?q.rest:text;
  const match=rest.match(/^(kg|mg|g|cl|ml|dl|l|(?:de )?litres?|(?:cuillères?|cuillerées?|c\.?)\s*à\s*(?:soupe|café|thé|dessert|[sc]\.?)|c[aà][sc]|(?:petites? )?noix(?= de beurre)|pincées?)(?=\s|$)/);
  if(match && q){
    const u=match[1];
    rest=rest.slice(u.length).trim().replace(/^rases? /,'');
    if(metric[u]){unit=metric[u][0];amount*=metric[u][1];}
    else if(u.includes('litre')){unit='ml';amount*=1000;}
    else if(u.includes('noix')){unit='g';amount*=u.includes('petite')?5:15;}
    else if(u.startsWith('pincée'))unit='pincée';
    else {unit='spoon';amount*=/(soupe|s\.?)$/.test(u)?15:u.endsWith('dessert')?10:5;}
  }
  let name=rest.replace(/^(?:de |d’)/,'');
  if(!name)return null;
  if(name==='parmesan + copeaux pour servir'){name='parmesan';extra=true;}
  if(name.includes(' + un peu')) {name=name.split(' + un peu')[0];extra=true;}
  for(const [pattern,replacement] of aliases)name=name.replace(pattern,replacement);
  if(unit==='spoon'){
    const grams=Object.hasOwn(spoonWeights,name)?spoonWeights[name]: (spices.test(name)?6:null);
    if(grams)amount*=grams/15;
    unit=grams?'g':'ml';
  }
  if(unit==='pincée' && /^(sel|poivre|muscade|sucre|fleur de sel|vanille en poudre|thym)$/.test(name)){
    amount*=name.includes('sel')?.4:.2;
    unit='g';
  }
  if(unit==='g' && /^(lait|eau|crème liquide|crème fraîche)/.test(name))unit='ml';
  if(unit==='g' && name.startsWith('huile')){amount=amount/.92;unit='ml';}
  return {name,unit,amount,extra};
}

// The first matching aisle wins. Check prepared products before fresh produce.
const aisles = {
  preserves: /châtaignes cuites|en conserve|en boîte|boîte de|en bocal|pot de (?:poivrons|tomates)|tomates? (?:séchées|pelées)|piquillos|purée de tomate|concentré de tomate|pulpe|coulis de tomate|olives? (?:vertes|noires)|cornichon|tapenade|sauce tomate|oignons rouges confits/,
  seasonings: /(?:ail|oignon|épices|coriandre|gingembre|chili) en poudre|séché|moulu|semoule d’ail|ail semoule|épices|huile|vinaigre|^jus de citron|^piment (?:fort|de |d’)|sauce |^bouillon|^fond de |poivre|^sel$|^gros sel|fleur de sel|^moutarde|^mayonnaise|^cumin|^paprika|^muscade|^cardamome|^curry|^cannelle|^curcuma|^chili|ketchup|^tahini|^harissa|^baies roses|^flocons de piment|^clou de girofle|fumée liquide|sofrito/,
  baking: /chocolat|vanille|farine|sucre|pavot|levure|gélatine|cassonade|maïzena|fécule|amande|noisette|noix|pistache|pralin|cacao|caramel|confite|sirop|miel|glucose|raisins? secs|cacahuète|sésame|nappage|meringue|michoko|schoko-bons|petits lu|paillettes/,
  bakery: /pain|baguette|gressin|tortilla|brioche|chapelure/,
  fish: /saumon|cabillaud|lieu noir|thon|crevette|poisson|truite|sardine/,
  meat: /bœuf|veau|porc|agneau|poulet|dinde|canard|jambon|lard|bacon|chorizo|merguez|saucisse|foie gras|rumsteck|viande|charcuterie/,
  chilled: /œuf|lait(?!ue)|crème|yaourt|beurre|fromage|parmesan|gruyère|feta|mozzarella|chèvre|ricotta|comté|cheddar|emmental|reblochon|beaufort|appenzeller|vache qui rit|queso|pâte (?:feuilletée|brisée|sablée)|ravioli|tofu/,
  drinks: /^(?:vin |bière|rhum|cognac|jus |eau|madère|grand marnier)|verre de cognac/,
  produce: /pomme|poire|citron|orange|banane|pastèque|fraise|framboise|mangue|raisin|abricot|melon|pêche|kiwi|avocat|tomate|courgette|concombre|aubergine|poivron|piment|courge|potiron|potimarron|patate|carotte|navet|chou|brocoli|céleri|épinard|salade|laitue|champignon|girolle|radis|légume|oignon|échalote|\bail\b|gingembre|persil|coriandre|aneth|ciboulette|basilic|menthe|thym|origan|bouquet garni|laurier|estragon|herbes fraîches|haricots verts/,
  pantry: /riz|pâtes|semoule|lentille|pois chiches|haricot|quinoa|boulgour|nouilles/
};
const route = ['produce', 'bakery', 'fish', 'meat', 'chilled', 'pantry', 'preserves', 'seasonings', 'baking', 'drinks'];
function aisle(name) {
  const match=Object.keys(aisles).find(key=>aisles[key].test(name));
  return match ? route.indexOf(match) : route.length;
}

// Keep floating-point noise from turning three units into four.
function purchaseAmount(n) {
  return Math.max(1,Math.ceil(n - Number.EPSILON * 32 * n));
}
function purchaseText(n,tail) {
  const unit=tail.trimStart().match(/^(kg|dl|cl|l|ml|mg|g)\b/i)?.[1].toLowerCase();
  const scale=metric[unit]?.[1]??1;
  return format(purchaseAmount(n*scale)/scale);
}

function labelFor(name,unit,n,max){
  const big=n>=1000 && n%10===0 && max%10===0 && ['ml','g'].includes(unit);
  const qty=format(big?n/1000:n)+(max>n?' à '+format(big?max/1000:max):'');
  if(!unit){
    const label=max>=2?name.replace(/^(œuf|jaune|oignon|tomate|carotte|courgette|échalote|citron|poivron|avocat|gousse|sachet|pomme|bouquet|clou|branche|baguette|concombre|navet|potimarron|pot|paquet|tranche|brin)(?= |$)/,'$1s'):name;
    if(max>=2 && name.startsWith('poivron '))return qty+' poivrons '+name.slice(8)+'s';
    if(n>=2 && name==='bouquet garni')return qty+' bouquets garnis';
    if(max>=2 && name==='citron vert')return qty+' citrons verts';
    if(max>=2 && /^pâte (feuilletée|brisée|sablée)/.test(name))return qty+' '+name.split(' ').map(word=>word+'s').join(' ');
    if(n>=2 && name==='rumsteck')return qty+' rumstecks';
    return qty+' '+label;
  }
  const suffix=big?(unit==='ml'?'l':'kg'):unit==='pincée'&&n>=2?'pincées':unit;
  const label=name==='pomme de terre'?'pommes de terre':/^(tomate|carotte|oignon|œuf|courgette|échalote)$/.test(name)?name+'s':name;
  return qty+' '+suffix+(/^(?:[aeiouœéè]|huile|herbe)/.test(label)?' d’':' de ')+label;
}

// Prices use the same market snapshot and fallback catalogue as the recipe cards.
const products=new Map(Object.entries(references).map(([id,[label]])=>[label.toLowerCase(),id]));
const variants=[
  [/^poivrons en boîte égouttés$/,'roastpepper'],[/^estragon séché$/,'spices'],
  [/^sésame noir$/,'sesame'],
  [/^pulpe/,'puree'],[/^piquillos/,'roastpepper'],[/^comté,/,'comte'],[/^semoule moyenne/,'semolina'],[/^sofrito/,'vegetables'],[/^gélatine/,'gelatin'],[/^vanille en poudre/,'vanillaPowder'],
  [/^veau pour/,'veal'],[/^viande de bœuf/,'beef'],[/^pommes calville/,'apple'],
  [/^oignons rouges/,'onion'],[/^dés de jambon/,'ham'],[/^ail (semoule|émincé)/,'garlic'],
  [/^(baies roses|thym|mélange d’épices|oignon en poudre|persil séché)/,'spices'],
  [/^(persil plat|ciboulette|coriandre$)/,'herbs'],[/^moutarde de/,'mustard'],
  [/^concentré de tomates/,'puree'],[/^purée de tomates|^sauce tomate|^tomates pelées/,'puree'],
  [/^tomates séchées/,'sundried'],[/^noisettes/,'hazelnuts'],[/^noix concassées/,'walnuts'],
  [/^nappage miroir/,'glaze'],[/^pain rassi|^chapelure/,'bread'],[/^parmesan/,'parmesan'],
  [/^cacahuètes/,'peanuts'],[/^pâte d’amande/,'marzipan'],[/^cheddar/,'cheddar'],
  [/^reblochon/,'reblochon'],[/^girolles/,'chanterelle'],[/^mozzarella/,'mozzarella'],
  [/^blanc de poireau/,'leek'],[/^effiloché de porc/,'pork'],[/^chorizo/,'chorizo'],
  [/^fond de veau/,'stock'],[/^bière/,'beer'],[/^pépites de chocolat/,'chocolate'],
  [/^poivron/,'pepper'],[/^fromage râpé/,'emmental'],[/^praliné pistache/,'pistachio'],
  [/^huile de sésame/,'sesameOil'],[/^huile de colza/,'oil'],[/^maïzena|^fécule de maïs/,'starch'],
  [/^beurre (?:salé|demi-sel)$/,'butter'],[/^huile d’olive$/,'olive'],[/^huile de tournesol$/,'oil'],
  [/^crème (liquide|fraîche|fraiche|fleurette|entière)/,'cream'],[/^farine (t\d+|fluide)/,'flour'],
  [/^(sucre (glace|roux)|cassonade)$/,'sugar'],[/^chocolat (noir|nestlé|spécial)/,'chocolate'],
  [/^chocolat blanc/,'white'],[/^pistaches/,'pistachio'],[/^filet de saumon/,'salmon'],
  [/^filet de bœuf/,'fillet'],[/^champignons?/,'mushroom'],[/^bouillon de/,'stock'],
  [/^yaourt grec/,'yogurt'],[/^vin /,'wine'],[/^vinaigre /,'vinegar'],[/^pâte feuilletée/,'puff'],
  [/^graines de pavot/,'poppy'],[/^poivre/,'spices'],[/^cacao en poudre/,'cocoa'],
  [/^extrait de vanille/,'vanilla'],[/^jus de citron vert/,'lime'],[/^jus de citron/,'lemon'],
  [/^olives vertes/,'olives'],[/^dés de jambon/,'ham'],[/^œufs? entiers/,'egg'],
  [/^poudre d’amandes/,'almond'],[/^châtaignes/,'chestnuts'],[/^pois chiches/,'chickpeas'],
  [/^bœuf$/,'beef'],[/^gruyère/,'emmental'],[/^flocons de piment/,'spices'],[spices,'spices']
];
const pieces={
  'tranches de bacon croustillant cuit':['slicedBacon',15],'tranches de baguette':['bread',20],
  'baguette':['bread',250],'botte de basilic':['herbs',30],'portions de carpaccio de bœuf':['carpaccio',1],
  'pâte feuilletée, sablée ou brisée':['pastry',1],'potimarron':['pumpkin',1000],
  'portions de vache qui rit':['cheese',1],'oignon de taille française':['onion',100],
  'poires conférences bien mûres':['pear',150],'pot d’huile de tournesol':['oil',125],
  'tasse de queso fresco émietté':['feta',120],'piment vert aji cristal':['chili',20],
  'grosses pincées de coriandre':['herbs',1],'gousse de vanille (facultatif)':['pod',1],'gros citron jaune (zeste et jus)':['lemon',160],
  'citron jaune bio (zeste, facultatif)':['lemon',130],'grosse tomate':['tomato',180],
  'navet':['turnip',100],'clou de girofle':['spices',.2],'poivron jaune':['pepper',150],
  'poivron rouge':['pepper',150],'poivron vert':['pepper',150],'chou blanc':['cabbage',1000],
  'pot de yaourt':['yogurt',125],'pot de tomates séchées':['sundried',150],
  'pot de poivrons grillés':['roastpepper',200],'grosse boîte de tomates pelées':['puree',800],
  'bouquet garni':['herbs',15],'bouquet d’aneth frais':['herbs',25],'bouquet d’origan frais':['herbs',25],
  'brin de thym':['herbs',2],'sachet de levure boulangère':['yeast',1],'paquet de levure':['yeast',1],
  'sachet de sucre vanillé':['vanillaSugar',1],'avocats mûrs':['avocado',1],
  'baguettes':['bread',250],'chorizo forts':['chorizo',200],'rumsteck':['steak',150],
  'salade verte pour accompagner':['salad',250],'potimarron ou potiron':['pumpkin',1000],
  'carrés de chocolat noir':['chocolate',5],'bonbons michoko':['sweets',8],'schoko-bons':['sweets',6],
  'petits lu':['biscuits',8],'tranches fines de jambon cru':['cured',12],'tranches de jambon de bayonne':['cured',25],
  'grosses poignées d’épinards':['spinach',40],'petite échalote, épluchée et émincée':['shallot',20],
  'petite càc de noix de muscade moulue':['spices',2],'demi verre de cognac':['cognac',60],
  'pots de sucre':['sugar',100],'pots de farine':['flour',65],'bouillon de volaille':['stock',500],
  'jaune d’œuf':['egg',1],'gousse d’ail':['garlic',5],'pomme de terre':['potato',150],
  'oignon':['onion',100],'oignon jaune':['onion',100],'petits oignons':['onion',40],'petit oignon':['onion',60],
  'carotte':['carrot',100],'tomate':['tomato',120],'citron jaune':['lemon',120],'citron':['lemon',120],'citron vert':['lime',80],
  'échalote':['shallot',30],'courgette':['zucchini',200],'poivron':['pepper',150],
  'sachet de levure chimique':['yeast',1],'pâte feuilletée':['pastry',1],'pâte feuilletée rectangulaire':['pastry',1],
  'pâte brisée':['pastry',1],'escalopes de poulet':['chicken',150],'filets de cabillaud':['cod',150],
  'bananes environ':['banana',120],'feuilles de laurier':['herbs',.3],'bouquet de basilic':['herbs',25],
  'branches de céleri':['celery',50],'branche de céleri':['celery',50],'tortillas de blé':['tortilla',1],
  'saucisses fumées':['sausage',120],'tranche de jambon':['ham',40],'tranche de pain':['bread',35]
};
function costFor({name,amount,unit}) {
  if(!amount)return null;
  if(name==='eau' && unit==='ml')return 0;
  if(unit==='g' && ['sel','gros sel','fleur de sel'].includes(name))return amount*(name==='fleur de sel'?25:1.5)/1000;
  const piece=!unit && Object.hasOwn(pieces,name) && pieces[name];
  const id=piece?.[0] || products.get(name) || variants.find(([pattern])=>pattern.test(name))?.[1];
  if(name==='levure' && unit==='g')return amount*references.yeast[2]/7;
  if(!id)return null;
  const [,basis,price]=references[id];
  if(name.startsWith('jus de citron') && unit==='ml')return amount*3*(market.prices[id]??price)/1000;
  const rate=market.prices[id]??price;
  if(piece)return amount*piece[1]*rate/(basis==='piece'?1:1000);
  if(name==='œuf' && unit==='g')return amount*rate/50;
  if((unit||'piece')!==basis)return null;
  return amount*rate/(basis==='piece'?1:1000);
}

// Keep alternatives legible and price only the first option when it is identifiable.
function optionPrice(line,factor){
  if(!/\bou\b/.test(line))return null;
  const first=line.toLowerCase().split(/,? ou /)[0].replace('pulpe','pulpe de tomate');
  const part=parse(first);
  if(!part)return null;
  return costFor({...part,amount:purchaseAmount(part.amount*factor)});
}

export function groceries(entries){
  const groups=new Map();
  for(const entry of entries){
    const factor=entry.count/entry.base;
    for(const original of entry.lines){
      const clean=original.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replaceAll("'",'’').replace(/\s+/g,' ').trim();
      if(!clean||clean.startsWith('Mélanger toutes les épices ensemble et conserver'))continue;
      for(const line of split(clean)){
        const part=parse(line);
        const key=part?.name || 'raw|'+line.toLowerCase();
        if(!groups.has(key))groups.set(key,{name:key,parts:new Map(),raw:null,extra:false});
        const group=groups.get(key);
        if(!part){group.raw={line,factor:(group.raw?.factor??0)+factor};continue;}
        group.extra ||= part.extra;
        if(!part.amount)continue;
        const old=group.parts.get(part.unit);
        group.parts.set(part.unit,{...part,amount:(old?.amount||0)+part.amount*factor,
          max:(old?.max||0)+(part.max??part.amount)*factor});
      }
    }
  }
  return [...groups.values()].map(group=>{
    const key=group.raw ? group.raw.line.toLowerCase().replace(/^[\d.,¼½¾⅓⅔ ]+((?:kg|g|ml|cl|l|càs|càc) )?(?:de |d’)?/,'') : group.name;
    return {...group,key,rank:aisle(key)};
  }).sort((a,b)=>a.rank-b.rank || a.key.localeCompare(b.key,'fr')).map(({name,parts,raw,extra})=>{
    if(raw){
      const text=scaleIngredient(raw.line,raw.factor,purchaseText)
        .replace(/(\d+) pâte (feuilletée, sablée ou brisée|feuilletée|brisée)/g,(label,n,type)=>
          Number(n)>1 ? n+' pâtes '+type.replace(/ée/g,'ées') : label);
      return {text,cost:optionPrice(raw.line,raw.factor)};
    }
    const values=[...parts.values()].map(p=>({...p,amount:purchaseAmount(p.amount),max:purchaseAmount(p.max)}));
    if(!values.length)return {text:upper(name),cost:null};
    const text=values.map(p=>labelFor(name,p.unit,p.amount,p.max)).join(' + ')+(extra?' + un peu':'');
    const display=text.replace(/philadelphia/g,'Philadelphia').replace(/nestlé dessert noir classique/g,'Nestlé Dessert Noir classique')
      .replace(/grand marnier/g,'Grand Marnier').replace(/de paris/g,'de Paris').replace(/schoko-bons/g,'Schoko-Bons');
    const prices=values.map(p=>costFor({...p,amount:(p.amount+p.max)/2}));
    return {text:display,cost:prices.includes(null)?null:prices.reduce((a,b)=>a+b,0)};
  });
}
export const shoppingList=entries=>groceries(entries).map(row=>row.text);


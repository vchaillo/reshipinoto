// Active minutes only. Shared defaults also cover older Firestore records.
const defaults=new Map([
  ['aioli',10],
  ['blanquette-de-veau',35],
  ['boeuf-bourguignon',30],
  ['boeuf-effiloche-a-la-mexicaine',10],
  ['cake-aux-olives-et-au-jambon',15],
  ['cake-chorizo-feta',20],
  ['cake-citron-pavot',15],
  ['carrot-cake',15],
  ['coleslaw',15],
  ['cookies-au-chocolat',15],
  ['couscous-boulettes',60],
  ['creme-vichyssoise',15],
  ['cremes-brulees',15],
  ['el-pebre',30],
  ['empanadas-chorizo',45],
  ['filets-de-cabillaud-a-la-moutarde',10],
  ['fondant-au-chocolat',15],
  ['fondue-savoyarde',20],
  ['gateau-au-yaourt',10],
  ['gateau-banane-noisette',20],
  ['gateau-michoko-petits-beurres',20],
  ['gougeres',25],
  ['houmous',10],
  ['huevos-rancheros',20],
  ['lemon-curd-creme-au-citron',15],
  ['marinade-mexicaine',10],
  ['mayonnaise',10],
  ['melange-d-epices-fajitas',5],
  ['melange-depices-guacamole',5],
  ['muffins-chorizo-parmesan',20],
  ['muffins-schoko-bons',15],
  ['oignons-rouges-confits',10],
  ['pain-de-poisson',20],
  ['pasta-al-ragu',25],
  ['pasta-alla-carbonara',15],
  ['pate-a-choux',20],
  ['pate-a-crepes',10],
  ['pate-a-pizza',15],
  ['pate-brisee',10],
  ['pate-galettes-sarrasin',10],
  ['pirouette-cacahuete',45],
  ['poulet-basquaise-a-l-huile-de-chorizo',25],
  ['quiche-lorraine',20],
  ['ravioli-tomates-poivrons-epinards',45],
  ['risotto',20],
  ['rougail-saucisses',20],
  ['rumstecks-flambes-au-poivre',15],
  ['salmorejo',15],
  ['sauce-burger',10],
  ['sauce-ranchero',15],
  ['sauce-yaourt-tahini',5],
  ['semoule-aux-herbes',10],
  ['shepherd-s-pie',35],
  ['sofrito',15],
  ['soupe-de-courgettes',15],
  ['tarte-au-sucre',30],
  ['tarte-aux-noix',30],
  ['tarte-chocolat-poire-frangipane',25],
  ['tarte-tatin',35],
  ['tchoutchouka-aux-oeufs',15],
  ['oeufs-cocotte',10],
  ['veloute-de-potimarron',15],
  ['welsh-rarebit',15],
  ['bugnes-de-mamie',30],
  ['gateau-roule-de-maman',30],
  ['labne-poires-miel-zaatar',10],
  ['oeufs-meurette',25],
  ['oeufs-mimosa',15],
  ['salade-folle-aux-lardons',15],
  ['tarte-soleil',20],
  ['variantes-risotto',20],
  ['gratin-dauphinois',25],
  ['sauce-gravy',5],
  ['sauce-madere',15],
  ['saumon-gravlax',15],
  ['beef-wellington-noel',40],
  ['beef-wellington-classique',60],
  ['buche-grand-marnier',60],
  ['pate-a-blinis',5],
  ['praline-pistache',20],
  ['buche-praline-pistache-chocolat',75],
  ['blinis-saumon-citron-aneth',20],
  ['blinis-avocat-citron-aneth',20],
  ['gaspacho-de-pasteque',10],
  ['soupe-froide-aux-poivrons-et-chevre',5],
  ['crostinis-au-boeuf-et-aux-olives',5],
]);
const sides=new Map(Object.entries({
  tofu:10,beans:5,chickpea:5,squash:10,salad:5,fruit:2,eggs:3,lentils:5,grain:3,bread:1
}));

export function minutes(recipe){
  const value=Number(recipe.prepMinutes);
  if(Number.isInteger(value)&&value>0&&value<=1440)return value;
  if(defaults.has(recipe.id))return defaults.get(recipe.id);
  const steps=recipe.sections?.Préparation?.filter(line=>line.kind!=='group').length||0;
  const ingredients=recipe.sections?.Ingrédients?.length||0;
  return steps?Math.max(5,Math.round((steps*2+ingredients)/5)*5):15;
}

export function duration(value){
  const hours=Math.floor(value/60),rest=value%60;
  return hours?hours+' h'+(rest?' '+String(rest).padStart(2,'0'):''):value+' min';
}

export function prepTag(recipe){
  return '<span class="prep-time" title="Temps de préparation estimé, hors cuisson et repos">Prépa ≈ '+duration(minutes(recipe))+'</span>';
}

export function mealMinutes(ids,lookup){
  return ids.reduce((total,id)=>total+(lookup.has(id)?minutes(lookup.get(id)):sides.get(id)??0),0);
}

export function fitsTime(recipe,filter){
  const time=minutes(recipe);
  return !filter || (filter==='long'?time>45:time<=Number(filter));
}

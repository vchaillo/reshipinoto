// Active work remains separate from estimated elapsed time.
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
  ['huevos-rancheros',5],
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
  ['pirouette-cacahuete',168],
  ['poulet-basquaise-a-l-huile-de-chorizo',25],
  ['quiche-lorraine',20],
  ['ravioli-tomates-poivrons-epinards',45],
  ['risotto',20],
  ['rougail-saucisses',20],
  ['rumstecks-flambes-au-poivre',15],
  ['salmorejo',15],
  ['sauce-burger',10],
  ['sauce-ranchero',3],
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

export function activeMinutes(recipe){
  const value=Number(recipe.prepMinutes);
  if(Number.isInteger(value)&&value>0&&value<=1440)return value;
  if(defaults.has(recipe.id))return defaults.get(recipe.id);
  const steps=recipe.sections?.Préparation?.filter(line=>line.kind!=='group').length||0;
  const ingredients=recipe.sections?.Ingrédients?.length||0;
  return steps?Math.max(5,Math.round((steps*2+ingredients)/5)*5):15;
}

// Catalog estimates reflect cooking and required waiting, including overnight rests.
const elapsed = {
"verrines-courgettes-tomates-confites-fromage-frais": [15,0],
"coquilles-saint-jacques-gratinees": [20,0],
"aioli": [
0,
0
],
"blanquette-de-veau": [
120,
0
],
"boeuf-bourguignon": [
210,
0
],
"boeuf-effiloche-a-la-mexicaine": [
150,
0
],
"cake-aux-olives-et-au-jambon": [
45,
0
],
"cake-chorizo-feta": [
45,
0
],
"cake-citron-pavot": [
25,
20
],
"carrot-cake": [
40,
20
],
"coleslaw": [
0,
60
],
"cookies-au-chocolat": [
20,
10
],
"couscous-boulettes": [
35,
0
],
"creme-vichyssoise": [
30,
60
],
"cremes-brulees": [
35,
240
],
"el-pebre": [
0,
30
],
"empanadas-chorizo": [
12,
0
],
"filets-de-cabillaud-a-la-moutarde": [
8,
0
],
"fondant-au-chocolat": [
23,
0
],
"fondue-savoyarde": [
10,
0
],
"gateau-au-yaourt": [
30,
15
],
"gateau-banane-noisette": [
30,
15
],
"gateau-michoko-petits-beurres": [
0,
360
],
"gougeres": [
20,
0
],
"houmous": [
0,
0
],
"huevos-rancheros": [
20,
0
],
"lemon-curd-creme-au-citron": [
5,
30
],
"marinade-mexicaine": [
25,
30
],
"mayonnaise": [
0,
0
],
"melange-d-epices-fajitas": [
0,
0
],
"melange-depices-guacamole": [
0,
0
],
"muffins-chorizo-parmesan": [
25,
0
],
"muffins-schoko-bons": [
15,
0
],
"oignons-rouges-confits": [
30,
0
],
"pain-de-poisson": [
40,
20
],
"pasta-al-ragu": [
45,
0
],
"pasta-alla-carbonara": [
12,
0
],
"pate-a-choux": [
20,
0
],
"pate-a-crepes": [
20,
0
],
"pate-a-pizza": [
10,
120
],
"pate-brisee": [
0,
30
],
"pate-galettes-sarrasin": [
20,
120
],
"pirouette-cacahuete": [
12,
1440
],
"poulet-basquaise-a-l-huile-de-chorizo": [
60,
15
],
"quiche-lorraine": [
50,
0
],
"ravioli-tomates-poivrons-epinards": [
15,
0
],
"risotto": [
20,
0
],
"rougail-saucisses": [
35,
0
],
"rumstecks-flambes-au-poivre": [
6,
0
],
"salmorejo": [
0,
30
],
"sauce-burger": [
0,
0
],
"sauce-ranchero": [
14,
0
],
"sauce-yaourt-tahini": [
0,
0
],
"semoule-aux-herbes": [
0,
5
],
"shepherd-s-pie": [
38,
0
],
"sofrito": [
20,
0
],
"soupe-de-courgettes": [
25,
0
],
"tarte-au-sucre": [
15,
120
],
"tarte-aux-noix": [
40,
30
],
"tarte-chocolat-poire-frangipane": [
30,
20
],
"tarte-tatin": [
25,
10
],
"tchoutchouka-aux-oeufs": [
40,
0
],
"oeufs-cocotte": [
15,
0
],
"veloute-de-potimarron": [
30,
0
],
"welsh-rarebit": [
5,
0
],
"gratin-dauphinois": [
60,
30
],
"sauce-gravy": [
5,
0
],
"sauce-madere-annie": [20,0],
"sauce-madere": [
20,
0
],
"saumon-gravlax": [
0,
1440
],
"beef-wellington-noel": [
40,
10
],
"beef-wellington-classique": [
45,
70
],
"buche-grand-marnier": [
10,
240
],
"pate-a-blinis": [
15,
60
],
"praline-pistache": [
8,
20
],
"buche-praline-pistache-chocolat": [
10,
960
],
"blinis-saumon-citron-aneth": [
15,
60
],
"blinis-avocat-citron-aneth": [
15,
60
],
"gaspacho-de-pasteque": [
3,
0
],
"soupe-froide-aux-poivrons-et-chevre": [
0,
0
],
"crostinis-au-boeuf-et-aux-olives": [
3,
0
],
"entremets-chocolat-clementine": [
19,
1920
],
"okonomiyaki": [
24,
0
]
};
const descriptions = {
"blanquette-de-veau": "Du veau mijoté dans une sauce crémeuse.",
"boeuf-bourguignon": "Du bœuf mijoté au vin rouge.",
"cake-aux-olives-et-au-jambon": "Un cake salé aux olives et au jambon.",
"cake-chorizo-feta": "Un cake salé au chorizo et à la feta.",
"coleslaw": "Une salade croquante de chou et de carottes.",
"cookies-au-chocolat": "Des cookies généreux au chocolat.",
"creme-vichyssoise": "Un velouté froid de poireaux et de pommes de terre.",
"cremes-brulees": "Des crèmes onctueuses sous une croûte de caramel.",
"el-pebre": "Un condiment chilien frais et parfumé.",
"empanadas-chorizo": "Des chaussons dorés garnis de chorizo.",
"filets-de-cabillaud-a-la-moutarde": "Du cabillaud nappé de sauce à la moutarde.",
"fondant-au-chocolat": "Un gâteau au chocolat au cœur fondant.",
"fondue-savoyarde": "Une fondue au fromage à partager.",
"gateau-au-yaourt": "Un gâteau au yaourt simple et moelleux.",
"gateau-banane-noisette": "Un gâteau moelleux à la banane et aux noisettes.",
"gateau-michoko-petits-beurres": "Un gâteau gourmand aux Michoko et aux petits-beurres.",
"gougeres": "Des petits choux salés au fromage.",
"houmous": "Une purée de pois chiches à tartiner.",
"lemon-curd-creme-au-citron": "Une crème au citron, douce et acidulée.",
"marinade-mexicaine": "Une marinade mexicaine aux épices.",
"melange-d-epices-fajitas": "Un mélange d’épices pour les fajitas.",
"melange-depices-guacamole": "Un mélange d’épices pour relever le guacamole.",
"muffins-chorizo-parmesan": "Des muffins salés au chorizo et au parmesan.",
"muffins-schoko-bons": "Des muffins gourmands aux Schoko-Bons.",
"oignons-rouges-confits": "Des oignons rouges lentement confits.",
"pain-de-poisson": "Un pain de poisson à servir en tranches.",
"pasta-al-ragu": "Des pâtes accompagnées d’un ragù mijoté.",
"pasta-alla-carbonara": "Des pâtes à la carbonara crémeuses.",
"pate-a-choux": "Une pâte légère pour choux et éclairs.",
"pate-a-crepes": "Une pâte à crêpes pour les garnitures sucrées ou salées.",
"pate-a-pizza": "Une pâte à pizza maison à faire lever.",
"pate-brisee": "Une pâte brisée maison pour tartes et quiches.",
"pate-galettes-sarrasin": "Une pâte à galettes de sarrasin.",
"quiche-lorraine": "Une quiche aux lardons et à la crème.",
"ravioli-tomates-poivrons-epinards": "Des ravioli aux tomates, poivrons et épinards.",
"risotto": "Un risotto crémeux à personnaliser.",
"rougail-saucisses": "Des saucisses mijotées dans une sauce tomate épicée.",
"rumstecks-flambes-au-poivre": "Des rumstecks flambés, relevés de poivre.",
"salmorejo": "Une soupe froide espagnole à la tomate.",
"sauce-burger": "Une sauce maison pour les burgers.",
"shepherd-s-pie": "Un hachis gratiné sous une purée de pommes de terre.",
"sofrito": "Une base aromatique de légumes mijotés.",
"soupe-de-courgettes": "Une soupe de courgettes douce et légère.",
"tarte-au-sucre": "Une tarte levée et dorée au sucre.",
"tarte-aux-noix": "Une tarte gourmande garnie de noix.",
"tarte-chocolat-poire-frangipane": "Une tarte aux poires, chocolat et frangipane.",
"tarte-tatin": "Une tarte renversée aux pommes caramélisées.",
"tchoutchouka-aux-oeufs": "Des œufs cuits dans des poivrons et tomates mijotés.",
"welsh-rarebit": "Des tartines gratinées au fromage fondu.",
"beef-wellington-classique": "Un filet de bœuf en croûte, aux champignons et au jambon cru.",
"beef-wellington-noel": "Un filet de bœuf en croûte au foie gras et aux champignons.",
"buche-grand-marnier": "Une bûche roulée à la crème au beurre et au Grand Marnier.",
"buche-praline-pistache-chocolat": "Une bûche roulée au praliné pistache et au chocolat.",
"entremets-chocolat-clementine": "Un entremets au chocolat noir, cœur clémentine et biscuit noisette.",
"okonomiyaki": "Une galette japonaise au chou et à la poitrine de porc.",
"blinis-saumon-citron-aneth": "Des blinis au gravlax, citron et aneth.",
"blinis-avocat-citron-aneth": "Des blinis à l’avocat, au citron et à l’aneth.",
"soupe-froide-aux-poivrons-et-chevre": "Une soupe froide aux poivrons, concombre et chèvre.",
"crostinis-au-boeuf-et-aux-olives": "Des crostinis au carpaccio de bœuf et à la tapenade."
};

export function shortDescription(recipe){
  return descriptions[recipe.id] || recipe.summary || recipe.name || '';
}

// For personal recipes use explicit time values and infer distinct cooking/waiting instructions when possible.
function inferred(recipe){
  let cooking=0,rest=0;
  const seen=new Set();
  for(const [section,lines] of Object.entries(recipe.sections||{})){
    if(!['Préparation','Cuisson'].includes(section))continue;
    for(const {text='' } of lines||[]){
      for(const sentence of text.split(/[.;\n]/)){
        const key=sentence.trim().toLowerCase();
        if(seen.has(key)||/temps total|au total|préparation\s*:/i.test(key))continue;
        seen.add(key);
        const waiting=/repos|reposer|réfrigér|congel|lever|mariner|refroidir|au frais|une nuit/i.test(key);
        if(!waiting&&section!=='Cuisson'&&!/cuir|cuisson|mijot|enfourn|bouillir|four|poêle/i.test(key))continue;
        const matches=[...key.matchAll(/(\d+)(?:\s*(?:à|[-–])\s*(\d+))?\s*(heures?|h\b|minutes?|min\b|mn\b)/g)];
        const amount=matches.reduce((n,m)=>n+Number(m[2]||m[1])*(/^h/.test(m[3])?60:1),0)||(/une nuit/.test(key)?720:0);
        if(waiting)rest+=amount;else cooking+=amount;
      }
    }
  }
  return [cooking,rest];
}
export function timeBreakdown(recipe){
  const active=activeMinutes(recipe);
  const [cooking,rest]=elapsed[recipe.id]||inferred(recipe);
  return {active,cooking,rest,total:active+cooking+rest};
}
export function minutes(recipe){return timeBreakdown(recipe).total;}

export function duration(value){
  const hours=Math.floor(value/60),rest=value%60;
  return hours?hours+' h'+(rest?' '+String(rest).padStart(2,'0'):''):value+' min';
}

export function prepTag(recipe){
  return '<span class="prep-time" title="Temps total estimé, cuisson et repos inclus">≈ '+duration(minutes(recipe))+'</span>';
}

export function mealMinutes(ids,lookup){
  return ids.reduce((total,id)=>total+(lookup.has(id)?minutes(lookup.get(id)):sides.get(id)??0),0);
}

export function fitsTime(recipe,filter){
  const time=minutes(recipe);
  return !filter || (filter==='long'?time>45:time<=Number(filter));
}


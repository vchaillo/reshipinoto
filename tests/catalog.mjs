import data from '../data/recipes.json' with {type:'json'};
import assert from 'node:assert/strict';
const nodes={},get=k=>nodes[k]??={value:'',addEventListener(k,f){const old=this[k]; this[k]=e=>{old?.(e);f(e)}},focus(){},scrollTo(){},querySelector:get};
global.document=get('doc');global.window=get('win');global.location={hash:''};global.fetch=async()=>({ok:true,json:async()=>data});
await (await import('../assets/js/app.js')).mount(new AbortController().signal);
await new Promise(r=>setImmediate(r));
assert.equal(get('#result-count').textContent,data.length+' recettes')
get('#search').value='couscous';get('#search').input();console.log(get('#result-count').textContent)
for(const r of data){
 location.hash='#recette/'+r.id;window.hashchange();assert(document.title.includes(r.name))
 if(r.yield){
 get('#recipe').click({target:{closest:selector=>selector==="[data-yield]" ? {dataset:{yield:1}} : null}})
 assert.equal(parseInt(get('#yield-output').textContent),r.yield.base+1)
 }
}
console.log('All passed')
get('#search').value='';get('#filters').children=[]
get('#filters').value='Sauces';get('#filters').change()
assert.equal(parseInt(get('#result-count').textContent),data.filter(r=>r.categories.includes('Sauces')).length)
console.log(get('#result-count').textContent)
const veg=get('#vegetarian')
veg.setAttribute=()=>{}
veg.click()
for(const category of ['Tout','Plats','Desserts']){
 get('#filters').value=category;get('#filters').change()
 const matches=data.filter(r=>r.vegetarian && (category==='Tout'||r.categories.includes(category)))
 assert.equal(parseInt(get('#result-count').textContent),matches.length)
 console.log(category,matches.length)
}
get('#search').value='chocolat';get('#search').input();console.log(get('#result-count').textContent)
const {existsSync} = await import('node:fs');
const {produce, icons} = await import('../data/produce.js');
assert.equal(new Set(data.map(r=>r.id)).size,data.length);
for (const recipe of data) assert(existsSync('assets/images/'+recipe.id+'.webp'));
const products = Object.assign({}, ...produce);
assert.deepEqual(Object.keys(products).sort(),Object.keys(icons).sort());
assert.equal(new Set(Object.values(icons).map(String)).size,Object.keys(products).length);
for (const [name, months] of Object.entries(products)) {
  const [sheet,x,y] = icons[name];
  assert(existsSync('assets/produce/'+sheet+'.webp'));
  assert(x>=0 && x<3 && y>=0 && y<4);
  assert(months.every(m=>m>=1 && m<=12));
}
const {annotate, dictionary} = await import('../assets/js/glossary.js');
const {entries} = await import('../data/glossary.js');
assert.equal(dictionary.size,entries.length);
const markup = text => annotate(text, x=>x);
for (const [id,entry] of dictionary) {
  assert(markup(entry.name).includes('data-word="'+id+'"'),entry.name);
}
assert.match(markup('Émincez-les'), /#emincer"/);
assert.match(markup('Ecaler'), /#ecaler"/);
assert.match(markup('Poche à douille'), /#poche-a-douille"/);
assert.equal(markup('sucre roux et pousses d’épinard'),'sucre roux et pousses d’épinard');
location.hash='#recette/couscous-boulettes';
window.hashchange();
assert.match(get('#recipe').innerHTML,/dictionnaire\/#emincer/);
assert.match(get('#recipe').innerHTML,/data-word="faire-revenir"/);
assert.doesNotMatch(get('#recipe').innerHTML,/<label[^>]*>[^<]*<a class="word"/);

const sheets = get('#sheets');
sheets.children = [];
const sheetCount = () => {
  window.beforeprint();
  return sheets.innerHTML.match(/<article>/g)?.length ?? 0;
};
assert.equal(sheetCount(), 1);
assert.match(sheets.innerHTML, /Couscous boulettes/);
location.hash = '';
window.hashchange();
get('#binder').showModal = () => { get('#binder').open = true; };
get('#print-picker').click();
get('#pick-all').click();
assert.equal(sheetCount(), data.length);
assert.equal(sheets.innerHTML.match(/class="recipe-header"/g).length, data.length);
assert.equal(sheets.innerHTML.match(/<img /g).length, data.length);
assert.doesNotMatch(sheets.innerHTML,/data-yield=|id="recipe-budget"|id="ingredients-list"/);
assert.equal(sheets.innerHTML.match(/Fiche incomplète/g).length, 8);
get('#pick-none').click();
assert.equal(get('#print-now').disabled, true);
for (const recipe of data.slice(0,2)) {
  get('#pick-list').change({target:{checked:true, value:recipe.id}});
}
assert.equal(sheetCount(), 2);

const { budget } = await import('../assets/js/budget.js');
const { meal, week } = await import('../assets/js/balance.js');
for (const recipe of data) {
  const b = budget(recipe);
  if (recipe.incomplete) { assert.equal(b,null); continue; }
  assert.ok(b.total>0 && Number.isFinite(b.amount));
  if (recipe.yield) {
    const doubled = budget(recipe, recipe.yield.base*2);
    assert.equal(doubled.amount,b.amount);
    assert.ok(Math.abs(doubled.total-2*b.total)<1e-6);
  } else assert.equal(b.level,0);
}
assert.equal(week([[],[]]).mean,null);
assert.equal(meal(['gratin-dauphinois','bread']).score,1);
assert.equal(meal(['gratin-dauphinois','salad','lentils']).score,3);
assert.equal(week([['gratin-dauphinois'],[],['salad','eggs','grain']]).mean,2);
assert.equal(week([['lentils','houmous']]).legumes,1);
assert.equal(meal(['pasta-alla-carbonara']).processed,true);

// Exercise adding a recipe from its detail page and switching weeks.
global.location = {search:'?recipe=gratin-dauphinois',pathname:'/semaine.html'};
global.history = {replaceState(){}};
const storage = new Map();
global.localStorage = {getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
document.getElementById = get;
get('compose').showModal = () => {};
get('compose').close = () => {};
await (await import('../assets/js/week.js')).mount(new AbortController().signal);
await new Promise(r=>setImmediate(r));
assert.equal(get('days').innerHTML.match(/data-slot=/g).length,14);
get('days').onclick({target:{closest:()=>({dataset:{slot:'0'},getAttribute:()=>''})}});
for (const value of ['salad','lentils']) get('compose').onchange({target:{type:'checkbox',value,checked:true}});
get('save').onclick();
assert.match(get('summary').innerHTML,/3,0 \/ 3/);
get('next').onclick();
assert.match(get('summary').innerHTML,/0\/14 repas/);
get('previous').onclick();
assert.match(get('days').innerHTML,/gratin-dauphinois/);
assert.equal(storage.size,1);

const {generate, extras, shoppingItems} = await import('../assets/js/plan.js');
const {shoppingList,readCart,addItems} = await import('../assets/js/cart.js');
const lookup = new Map(data.map(r=>[r.id,r]));
const blank = Array.from({length:14},()=>[]);
for(const veg of [true,false]) for(const period of ['0','1','both']) {
  const {next,indices}=generate(blank,data,period,veg,false);
  assert.equal(indices.length,period==='both'?14:7);
  assert.equal(week(next).mean,3);
  assert.equal(new Set(indices.map(i=>next[i][0])).size,indices.length);
  for(const [index,ids] of next.entries()) {
    if(!indices.includes(index))assert.equal(ids.length,0);
    if(veg) for(const id of ids) if(lookup.has(id))assert.equal(lookup.get(id).vegetarian,true);
  }
  assert.ok(shoppingItems(next,lookup,2).every(e=>e.recipe.sections.Ingrédients.length));
}
const savedSlots=blank.slice();
savedSlots[0]=['quiche-lorraine'];
assert.deepEqual(generate(savedSlots,data,'0',true,false).next[0],savedSlots[0]);
assert.equal(generate(savedSlots,data,'0',true,true).indices.length,7);
assert.deepEqual(shoppingList([{lines:['1 kg de farine','200 g de farine','1 œuf','2 œufs','10 cl de lait','200 ml de lait'],base:1,count:1}]),['300 ml de lait','3 œufs','1,2 kg de farine']);
window.dispatchEvent=()=>{};
const order=shoppingItems([['gratin-dauphinois','eggs']],lookup,3);
assert.ok(addItems(order,'sample'));
assert.ok(addItems(order,'sample'));
assert.equal(readCart().entries.length,2);
assert.equal(readCart().entries[0].count,3);
assert.ok(shoppingList(readCart().entries).includes('500 g de pommes de terre'));

const {seasonalRecipes, ingredientLinks} = await import('../assets/js/catalog.js');
const {escape, renderRecipe} = await import('../assets/js/recipe-view.js');
const link = ingredientLinks(data,escape);
for (let month=1;month<=12;month++) {
  const matches=seasonalRecipes(data,month);
  assert(matches.length>=2);
  assert(matches.every(item=>item.inSeason.every(name=>products[name].includes(month))));
}
assert.equal(link("PATE brisée", "quiche"), '<a href="#recette/pate-brisee">PATE brisée</a>');
assert.equal(link("riz à risotto", "risotto"), "riz à risotto");
assert.equal(link("mayonnaises", "x"), "mayonnaises");
for (const recipe of data) {
  const html = renderRecipe(recipe,{ingredient: text=>link(text,recipe.id)});
  const ids = [...html.matchAll(/href="#recette\/([^"]+)"/g)].map(m=>m[1]);
  if (ids.length) console.log(recipe.id,ids);
  if (recipe.id==='huevos-rancheros') assert(ids.includes('sauce-ranchero'));
  if (recipe.id==='couscous-boulettes') assert.deepEqual(ids,['sauce-yaourt-tahini','semoule-aux-herbes']);
}

const {estimate,priceLine,planPrice} = await import('../assets/js/estimates.js');
const holiday = [['saumon-gravlax','beef-wellington-noel'],['eggs','grain']];
const priced = estimate(shoppingItems(holiday,lookup,4));
assert.equal(priced.priced,4);
assert.equal(priced.total,2*estimate(shoppingItems(holiday,lookup,2)).total);
assert.match(planPrice(holiday,lookup,4),/€.*pers/);
assert.match(priceLine(estimate([{recipe:{id:'local-test'},count:2}])),/indisponible/);
assert.match(priceLine(estimate([...shoppingItems(holiday,lookup,2),{recipe:{id:'local-test'},count:2}])),/partiel/);
for (const id of ['beef-wellington-noel','beef-wellington-classique']) assert.match(lookup.get(id).name,/^Bœuf Wellington/);

for(const r of data) {
  const clean = renderRecipe(r,{printing:true});
  assert.doesNotMatch(clean, /<a |data-word|https?:|Source de la recette|paper-price|nutrition-card/);
  const full = renderRecipe(r,{printing:true,showNutrition:true,showPrice:true});
  assert.doesNotMatch(full, /<a |data-word|https?:|Source de la recette/);
  if (!r.incomplete) {
    assert.match(full, /paper-price/);
    assert.match(full, /nutrition-card/);
    assert.match(full, /strength|caution/);
  }
}
assert.doesNotMatch(renderRecipe(lookup.get('saumon-gravlax')), /g de sucre ajouté/);
assert.match(renderRecipe(lookup.get('beef-wellington-noel')), /150 g de viande crue/);

const {groceries}=await import('../assets/js/groceries.js');
const listOf=(...lines)=>groceries([{lines,count:1,base:1}]);
const butter=listOf('10 g de beurre','deux cuillères à soupe de beurre','Beurre pour le plat');
assert.equal(butter.length,1);
assert.equal(butter[0].text,'40 g de beurre + un peu');
assert.ok(butter[0].cost>0);
assert.equal(listOf('Sel','Sel, poivre','1 pincée de sel','Poivre du moulin','Sel et poivre noir').length,2);
assert.equal(listOf('Sel','sel','Sel')[0].text,'Sel');
assert.equal(listOf('2 c. à s. d’huile d’olive',"10 cl d'huile d'olive",'1 càc d’huile d’olive')[0].text,'135 ml d’huile d’olive');
assert.equal(listOf('1 càs d’huile d’olive','1 càs d’huile de sésame','1 càs d’huile de tournesol').length,3);
assert.equal(listOf('Sucre glace','130 g de sucre','Cassonade').length,3);
assert.equal(listOf('10 g de beurre','25 g de beurre salé','1 g de beurre de cacao').length,3);
assert.equal(listOf('2,5 dl de lait','125 ml de lait tiède')[0].text,'375 ml de lait');
assert.equal(listOf('3 à 4 œufs','1 œuf')[0].text,'4 à 5 œufs');
assert.equal(listOf('200 g à 300 g de semoule moyenne')[0].text,'200 à 300 g de semoule moyenne');
assert.equal(listOf('1 g de sel','1 g de gros sel','1 g de fleur de sel').length,3);
assert.equal(listOf('Poivre')[0].cost,null);
assert.equal(groceries([{lines:['1 càs de beurre'],count:2,base:1}])[0].cost,listOf('30 g de beurre')[0].cost);
for(const recipe of data){
  const lines=recipe.sections.Ingrédients.filter(x=>x.kind==='check').map(x=>x.text);
  assert.ok(lines.every(line=>!/^\p{Ll}/u.test(line)));
  for(const row of listOf(...lines))assert.ok(row.cost===null || Number.isFinite(row.cost) && row.cost>=0);
}

// Round purchases once, after combining exact recipe amounts.
assert.deepEqual(listOf('1,233 pâte feuilletée','1,28 citrons','233,333 g de gros sel').map(row=>row.text),
  ['2 citrons','2 pâtes feuilletées','234 g de gros sel']);
assert.equal(listOf('½ citron','½ citron jaune')[0].text,'1 citron');
assert.equal(listOf('1,28 citrons')[0].cost,listOf('2 citrons')[0].cost);
assert.equal(listOf('0,1 cl de lait','0,3 ml de lait')[0].text,'2 ml de lait');
assert.equal(listOf('½ à 1 avocat')[0].text,'1 avocat');
assert.equal(listOf('1,2 à 2,3 œufs')[0].text,'2 à 3 œufs');
assert.equal(listOf('1 pâte feuilletée ou 1 pâte brisée','1 pâte feuilletée ou 1 pâte brisée')[0].text,'2 pâtes feuilletées ou 2 pâtes brisées');
assert.equal(listOf(...Array(10).fill('0,3 g de sel'))[0].text,'3 g de sel');
const mixedCart=['1 g de sel','500 g de carottes','2 œufs','1 baguette','1 citron','500 g de saumon','30 g de beurre','1 kg de poulet'];
const orderedCart=['500 g de carottes','1 citron','1 baguette','500 g de saumon','1 kg de poulet','30 g de beurre','2 œufs','1 g de sel'];
for(const lines of [mixedCart,[...mixedCart].reverse()])assert.deepEqual(listOf(...lines).map(row=>row.text),orderedCart);
const {conflicts}=await import('../assets/js/preferences.js');
assert.ok(conflicts(['2 œufs'],{allergies:'oeuf'}));
assert.ok(conflicts(['du fromage'],{intolerances:'lactose'}));
assert.ok(!conflicts(['laitue'],{intolerances:'lactose'}));
assert.ok(conflicts(['des cacahuètes'],{allergies:'arachides'}));
assert.ok(!conflicts(['travail'],{dislikes:'ail'}));
assert.ok(generate(Array.from({length:14},()=>[]),data,'both',false,true,()=>false).blocked);
const {suggestMeal}=await import('../assets/js/single-meal.js');
for(const veg of [true,false]){
  for(let month=1;month<=12;month++){
    const result=suggestMeal(data,{veg,month,used:new Set(),allowed:id=>id!=='tarte-tatin'});
    const chosen=result.ids.map(id=>data.find(r=>r.id===id));
    assert.deepEqual(chosen.map(r=>r.category),['Entrées','Plats','Desserts']);
    assert.ok(chosen.every(r=>!r.incomplete&&!r.review&&(!veg||r.vegetarian)&&r.id!=='tarte-tatin'));
  }
}
assert.deepEqual(suggestMeal(data,{allowed:()=>false}).missing,['Entrée','Plat','Dessert']);
const {allergens,attachAllergens}=await import('../assets/js/allergens.js');
assert.deepEqual(allergens(data.find(r=>r.id==='aioli')),['Œufs']);
assert.ok(allergens(data.find(r=>r.id==='houmous')).includes('Sésame'));
const example=(id,name,text)=>({id,name,sections:{Ingrédients:[{text,kind:'check'}]}});
const nested=[example('one','Roulé','Sauce vanillée'),example('two','Sauce vanillée','Roulé, 3 œufs et lait')];
attachAllergens(nested,ingredientLinks(nested,escape));
assert.ok(nested.every(r=>r.allergens.includes('Œufs') && r.allergens.includes('Lait')));

const {dietFilter}=await import('../assets/js/diet.js');
const dietRow=(id,text,vegetarian=true)=>({id,name:id,vegetarian,sections:{Ingrédients:[{text}]}});
const accepts=dietFilter([
  dietRow('cream','Beurre, œufs et crème fraîche'),
  dietRow('fish','Saumon',false),dietRow('beef','Bœuf',false),
  dietRow('lentils','Lentilles et lait de coco'),dietRow('sweet','Miel'),
  dietRow('cake','1 portion de sweet'),dietRow('combo','Poulet et saumon',false)
],id=>id==='eggs'?['2 œufs']:[]);
assert.ok(accepts('cream','vegetarian')&&!accepts('cream','vegan'));
assert.ok(accepts('fish','fish')&&!accepts('fish','vegetarian')&&!accepts('fish','noFish'));
assert.ok(accepts('beef','noFish')&&!accepts('beef','fish')&&!accepts('combo','fish'));
assert.ok(accepts('lentils','vegan')&&!accepts('eggs','vegan')&&!accepts('cake','vegan'));

const {cookingSteps}=await import('../assets/js/cooking.js');
for(const recipe of data){
  const steps=cookingSteps(recipe);
  const cooking=recipe.sections.Cuisson.map(line=>line.text).join(' ');
  if(cooking && !/aucune|sans cuisson/i.test(cooking)){
    assert(steps.at(-1).group.startsWith('Cuisson'),recipe.id);
    assert(steps.at(-1).text.includes(cooking.split(' ')[0]),recipe.id);
  }
  if(/aucune|sans cuisson/i.test(cooking))assert(!steps.at(-1)?.group.startsWith('Cuisson'),recipe.id);
}

const prep=await import('../assets/js/prep.js');
const {alternatives}=await import('../assets/js/single-meal.js');
for(const recipe of data){
  assert(prep.minutes(recipe)>0);
  assert.equal(prep.activeMinutes({...recipe,prepMinutes:37}),37);
}
assert.equal(prep.minutes(lookup.get('saumon-gravlax')),1455);
assert.equal(prep.duration(75),'1 h 15');
assert(prep.fitsTime({prepMinutes:15},'15'));
assert(!prep.fitsTime({prepMinutes:16},'15'));
assert(prep.fitsTime({prepMinutes:46},'long'));
for(const limit of [15,30,45,60,90]){
  const result=suggestMeal(data,{limit,month:12,used:new Set(),allowed:()=>true});
  if(result.ids){
    const selected=result.ids.map(id=>lookup.get(id));
    assert(prep.mealMinutes(result.ids,lookup)<=limit);
    result.groups.forEach((group,i)=>{
      for(const swap of alternatives(group,selected,i,limit)){
        const ids=result.ids.slice();
        ids[i]=swap.id;
        assert(prep.mealMinutes(ids,lookup)<=limit);
      }
    });
  }else assert(result.tooLong&&limit<30);
  const weekPlan=generate(Array.from({length:14},()=>[]),data,'both',false,true,
    ()=>true,ids=>prep.mealMinutes(ids,lookup)<=limit);
  assert.equal(weekPlan.indices.length,14);
  for(const ids of weekPlan.next)assert(prep.mealMinutes(ids,lookup)<=limit);
}

// Weeks start on Monday even when the selected date belongs to a new year.
const {slotFor}=await import('../assets/js/recipe-calendar.js');
const planner=await import('../assets/js/account.js?v=flow1');
const friday=slotFor(new Date(2027,0,1,12),1);
assert.deepEqual(friday,{week:'week-2026-12-28',index:9});
assert.deepEqual(slotFor(new Date(2027,0,3,12),0),{week:friday.week,index:12});
assert.deepEqual(slotFor(new Date(2027,0,4,12),0),{week:'week-2027-01-04',index:0});
assert.deepEqual(slotFor(new Date(2028,1,29,12),1),{week:'week-2028-02-28',index:3});
planner.account.user={uid:'demo'};
const planned={people:4,slots:Array.from({length:14},()=>[]),assignments:Array.from({length:14},()=>({}))};
planned.slots[9]=['risotto'];
planned.assignments[9]={risotto:'Plat'};
planned.slots[8]=['houmous'];
planner.savePlan(friday.week,planned);
assert.equal(await planner.appendToWeek(friday.week,9,'cake-citron-pavot'),true);
assert.equal(await planner.appendToWeek(friday.week,9,'cake-citron-pavot'),false);
planned.slots[9].push('cake-citron-pavot');
assert.deepEqual(planner.readPlan(friday.week),planned);

const {featured}=await import('../assets/js/collections.js');
const examples=['Bœuf Wellington','Œuf poché','Oeufs mimosa','Pasta alla carbonara'].map((name,id)=>({name,id}));
const selections=featured(examples);
assert.deepEqual(selections.find(group=>group.name==='Les œufs').ids,[1,2]);
assert.deepEqual(selections.find(group=>group.name==='Les pâtes').ids,[3]);


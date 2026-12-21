import { meal, sides } from './balance.js?v=compat1';

// Examples are editable meal components, kept separate from published recipes.
export const extras = {
  tofu:['Tofu poêlé au brocoli', ['150 g de tofu','180 g de brocoli','1 càs de sauce soja'], 'Faire sauter le brocoli et les dés de tofu avec la sauce soja.'],
  beans:['Salade de haricots blancs et tomates', ['150 g de haricots blancs cuits','2 tomates','1 càs d’huile d’olive'], 'Mélanger les haricots égouttés, les tomates et l’huile.'],
  chickpea:['Pois chiches aux épinards', ['150 g de pois chiches cuits','150 g d’épinards','1 gousse d’ail'], 'Poêler les épinards avec l’ail, puis ajouter les pois chiches.'],
  squash:['Patate douce et champignons rôtis', ['200 g de patate douce','150 g de champignons','1 càs d’huile d’olive'], 'Rôtir les légumes en morceaux avec l’huile jusqu’à ce qu’ils soient tendres.']
};
export const sideAmounts = {
  salad:['180 g de légumes de saison'], fruit:['1 fruit frais'], eggs:['2 œufs'],
  lentils:['70 g de lentilles sèches'], grain:['65 g de riz complet'], bread:['70 g de pain complet']
};
const vegetarian = [
  ['houmous','salad','bread'],['coleslaw','eggs','grain'],['soupe-de-courgettes','lentils','bread'],
  ['tchoutchouka-aux-oeufs','bread'],['semoule-aux-herbes','salad','lentils'],
  ['veloute-de-potimarron','eggs'],['ravioli-tomates-poivrons-epinards','lentils'],
  ['pate-galettes-sarrasin','eggs','salad'],['fondue-savoyarde','salad'],
  ['gratin-dauphinois','salad','lentils']
];
const mixed = [
  ['blanquette-de-veau','salad','grain'],['shepherd-s-pie','salad'],
  ['pasta-al-ragu','bread'],['rumstecks-flambes-au-poivre','salad','grain'],
  ['filets-de-cabillaud-a-la-moutarde','salad','grain']
];
const cured = [
  ['couscous-boulettes'],['huevos-rancheros','salad'],['poulet-basquaise-a-l-huile-de-chorizo','grain'],
  ['quiche-lorraine','salad'],['rougail-saucisses','grain'],['pasta-alla-carbonara','salad']
];
const examples = [['tofu','grain'],['beans','bread'],['chickpea','grain'],['squash','eggs']];
function shuffle(values) {
  const copy=values.slice();
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
export function generate(slots,recipes,period,veg,replace,allowed=()=>true,withinTime=()=>true) {
  const indices=slots.map((_,i)=>i).filter(i=>(period==='both'||i%2===Number(period)) && (replace||!slots[i].length));
  const kept=new Set(slots.flatMap((ids,i)=>indices.includes(i)?[]:ids));
  const valid=new Set(recipes.filter(r=>!r.incomplete && (!veg||r.vegetarian===true)).map(r=>r.id));
  const pool=veg?vegetarian:[...vegetarian,...mixed,...shuffle(cured).slice(0,2)];
  const options=shuffle(pool.filter(ids=>withinTime(ids) && ids.every(id=>allowed(id) && (valid.has(id)||Object.hasOwn(sides,id))) && meal(ids).score===3));
  const fresh=options.filter(([id])=>!kept.has(id));
  const compatible=examples.filter(ids=>withinTime(ids) && ids.every(allowed));
  const reserve=shuffle(compatible.filter(([id])=>!kept.has(id)));
  const sequence=[...fresh,...reserve,...options,...compatible];
  if(!sequence.length && indices.length)return {next:slots,indices:[],blocked:true};
  if(sequence.length)while(sequence.length<indices.length)sequence.push(...shuffle(sequence));
  const next=slots.map(ids=>ids.slice());
  // Spread vegetable-based meals through the week and avoid two meat dishes in a day when possible.
  const plant=ids=>vegetarian.includes(ids)||examples.includes(ids);
  const chosen=shuffle(sequence.slice(0,indices.length));
  for(const i of indices){
    const preferred=period==="both"?chosen.findIndex(ids=>plant(ids)===(i%2===1)):0;
    const [ids]=chosen.splice(preferred<0?0:preferred,1);
    next[i]=ids.slice();
  }
  return {next,indices};
}

export function shoppingItems(slots,lookup,people) {
  return slots.flat().map(id=>{
    const recipe=lookup.get(id);
    if(recipe){
      const count=recipe.yield?.unit==='personne'?people:id==='pate-galettes-sarrasin'?people*2:recipe.yield?.base||1;
      return {recipe,count};
    }
    const lines=extras[id]?.[1]||sideAmounts[id];
    return {recipe:{id,name:sides[id][0],yield:{base:1,unit:'personne',plural:'personnes'},
      sections:{'Ingrédients':lines.map(text=>({kind:'check',text}))}},count:people};
  });
}

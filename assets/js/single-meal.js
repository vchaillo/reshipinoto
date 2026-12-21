import { minutes } from './prep.js?v=compat1';

export function alternatives(group,selection,index,limit){
  if(!limit)return group;
  const other=selection.reduce((sum,r,i)=>sum+(r&&i!==index?minutes(r):0),0);
  return group.filter(r=>other+minutes(r)<=limit);
}

import { meal } from './balance.js?v=compat1';
import { seasonalRecipes } from './catalog.js?v=compat1';

export const sequence=['Entrée','Plat','Dessert'];
const categories=['Entrées','Plats','Desserts'];
const soups=/soupe|velouté|gaspacho|vichyssoise|salmorejo/i;
const rich=/fondue|carbonara|welsh|wellington|quiche|risotto/i;
const fruit=/fruit|citron|pomme|poire|tatin|orange|fraise/i;

// Score pairs first so a growing catalogue doesn't require enumerating every triple.
export function suggestMeal(recipes,{veg,allowed,used,month,previous=[],limit=Infinity}){
  const valid=recipes.filter(r=>!r.incomplete && !r.review && (!veg||r.vegetarian===true) && allowed(r.id));
  const groups=categories.map(type=>valid.filter(r=>r.category===type));
  const missing=sequence.filter((_,i)=>!groups[i].length);
  if(missing.length)return {missing,groups};
  const minimumDessert=Math.min(...groups[2].map(minutes));
  const seasonal=new Set(seasonalRecipes(valid,month).map(x=>x.recipe.id));
  const rank=r=>Number(seasonal.has(r.id))*2-Number(used.has(r.id))*3-Number(previous.includes(r.id))*5+Math.random()*4;
  let best=-Infinity,pair;
  for(const starter of groups[0]){
    for(const main of groups[1]){
      if(minutes(starter)+minutes(main)+minimumDessert>limit)continue;
      const ids=[starter.id,main.id];
      let score=meal(ids).score*6+rank(starter)+rank(main);
      if(soups.test(main.name))score-=soups.test(starter.name)?40:7;
      if(meal([starter.id]).fish && meal([main.id]).fish)score-=7;
      if(meal([starter.id]).processed && meal([main.id]).processed)score-=5;
      if(starter.vegetarian && !main.vegetarian)score+=1;
      if(score>best){best=score;pair=[starter,main];}
    }
  }
  if(!pair)return {tooLong:true,missing:sequence,groups};
  const remaining=limit-minutes(pair[0])-minutes(pair[1]);
  const desserts=groups[2].filter(r=>minutes(r)<=remaining).map(r=>({r,score:rank(r)+(fruit.test(r.name)?rich.test(pair[1].name)?6:2:0)
    -(/bûche/i.test(r.name)&&month!==12?9:0)}));
  const dessert=desserts.sort((a,b)=>b.score-a.score)[0].r;
  return {groups,ids:[...pair,dessert].map(r=>r.id)};
}

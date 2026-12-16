import { scaleIngredient, readQuantity } from './portions.js';
const key='reshipinoto.cart.v1';
export function readCart() {
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved?.entries) && Array.isArray(saved.checked)) return saved;
  } catch {}
  return {entries:[],checked:[]};
}
export function persist(cart) {
  try {
    localStorage.setItem(key,JSON.stringify(cart));
    window.dispatchEvent(new Event('cartchange'));
    return true;
  } catch {return false;}
}
const units={kg:['g',1000],g:['g',1],mg:['g',.001],l:['ml',1000],dl:['ml',100],cl:['ml',10],ml:['ml',1]};
const clean=text=>text.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\s+/g,' ').trim();
function parse(text) {
  const q=readQuantity(text);
  if(!q || /\bou\b|[,;+]\s*\d/i.test(q.rest)) return null;
  const unit=q.rest.match(/^(kg|mg|g|cl|ml|dl|l)\b/i);
  const [basis,multiplier]=unit?units[unit[1].toLowerCase()]:['',1];
  let label=q.rest.slice(unit?.[0].length||0).trim();
  if(!label) return null;
  const name=label.toLowerCase().replaceAll('’',"'").replaceAll('œ','oe').replace(/^(de |d')/,'')
    .replace(/^(oeuf|tomate|oignon|carotte|courgette|citron|poivron|avocat|gousse|sachet|pincée)s?\b/,'$1')
    .replace(/^pommes? de terre/,'pomme de terre');
  return {key:basis+'|'+name,amount:q.amount*multiplier,basis,label};
}
const format=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:3});
export function shoppingList(entries) {
  const sums=new Map();
  entries.forEach(entry=>{
    for(const original of entry.lines){
      const line=clean(original);
      const part=parse(line);
      const key=part?.key||'raw|'+line.toLowerCase();
      const sum=sums.get(key)||{...part,line,count:0,amount:0};
      sum.count++;
      sum.amount+=(part?.amount||0)*entry.count/entry.base;
      if(sum.count===1) sum.line=scaleIngredient(line,entry.count/entry.base);
      else if(part && sum.amount>=.001) {
        const unit=part.basis;
        const big=unit && sum.amount>=1000;
        const number=format(sum.amount/(big?1000:1));
        const suffix=big?(unit==='ml'?'l':'kg'):unit;
        const label=part.label.replace(/^(œuf|oeuf|tomate|oignon|carotte|courgette|citron|poivron|avocat|gousse|sachet|pincée)\b/i,'$1s');
        sum.line=[number,suffix,label].filter(Boolean).join(' ');
      } else if(!part) {
        // Keep ambiguous quantities visible, including the scale of each recipe.
        const portion=scaleIngredient(line,entry.count/entry.base);
        sum.line+=' + '+portion;
      }
      sums.set(key,sum);
    }
  });
  return [...sums.values()].map(s=>s.line).sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}));
}
export function addItems(items,source='') {
  const cart=readCart();
  if(source) cart.entries=cart.entries.filter(e=>e.source!==source);
  for(const {recipe:r,count} of items) {
    const lines=r.sections['Ingrédients'].filter(l=>l.kind==='check').map(l=>l.text);
    if(!lines.length)continue;
    const existing=cart.entries.find(e=>e.source===source && e.id===r.id && e.base===(r.yield?.base||1) && JSON.stringify(e.lines)===JSON.stringify(lines));
    if(existing)existing.count+=count;
    else cart.entries.push({id:r.id,name:r.name,source,lines,count,base:r.yield?.base||1,
      unit:r.yield?.unit||'recette',plural:r.yield?.plural||'recettes'});
  }
  const lines=new Set(shoppingList(cart.entries));
  cart.checked=cart.checked.filter(line=>lines.has(line));
  return persist(cart);
}

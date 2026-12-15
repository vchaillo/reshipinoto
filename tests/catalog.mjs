import data from '../data/recipes.json' with {type:'json'};
import assert from 'node:assert/strict';
const nodes={},get=k=>nodes[k]??={value:'',addEventListener(k,f){this[k]=f},focus(){},scrollTo(){},querySelector:get};
global.document=get('doc');global.window=get('win');global.location={hash:''};global.fetch=async()=>({ok:true,json:async()=>data});
await import('../assets/js/app.js');
await new Promise(r=>setImmediate(r));
assert.equal(get('#result-count').textContent,'72 recettes')
get('#search').value='couscous';get('#search').input();console.log(get('#result-count').textContent)
for(const r of data){
 location.hash='#recette/'+r.id;window.hashchange();assert(document.title.includes(r.name))
 if(r.yield){
 get('#recipe').click({target:{closest:()=>({dataset:{yield:1}})}})
 assert.equal(parseInt(get('#yield-output').textContent),r.yield.base+1)
 }
}
console.log('All passed')
get('#search').value='';get('#filters').children=[]
get('#filters').click({target:{closest:()=>({textContent:'Sauces'})}})
assert.equal(parseInt(get('#result-count').textContent),data.filter(r=>r.categories.includes('Sauces')).length)
console.log(get('#result-count').textContent)
const veg=get('#vegetarian')
veg.setAttribute=()=>{}
veg.click()
for(const category of ['Tout','Plats','Desserts']){
 get('#filters').click({target:{closest:()=>({textContent:category})}})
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

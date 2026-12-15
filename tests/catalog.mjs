import data from '../data/recipes.json' with {type:'json'};
import assert from 'node:assert/strict';
const nodes={},get=k=>nodes[k]??={value:'',addEventListener(k,f){const old=this[k]; this[k]=e=>{old?.(e);f(e)}},focus(){},scrollTo(){},querySelector:get};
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
assert.match(get('#recipe').innerHTML,/dictionnaire.html#emincer/);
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
assert.equal(sheets.innerHTML.match(/Fiche incomplète/g).length, 8);
get('#pick-none').click();
assert.equal(get('#print-now').disabled, true);
for (const recipe of data.slice(0,2)) {
  get('#pick-list').change({target:{checked:true, value:recipe.id}});
}
assert.equal(sheetCount(), 2);

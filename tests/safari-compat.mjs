import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const NativeRegExp=globalThis.RegExp;
// Old Safari rejects lookbehind at RegExp construction, before the route can mount.
globalThis.RegExp=function(pattern,flags){
  assert.ok(!String(pattern).includes('(?<!')&&!String(pattern).includes('(?<='));
  return new NativeRegExp(pattern,flags);
};
const {annotate}=await import('../assets/js/glossary.js');
globalThis.RegExp=NativeRegExp;
const html=annotate('Émincer, blanchir, saisir et resaisir. Sucre roux et roux.',x=>x);
assert.deepEqual([...html.matchAll(/data-word="([^"]+)"/g)].map(match=>match[1]),['emincer','blanchir','saisir','roux']);
assert.ok(html.includes('resaisir'));
const variantRelease=new Set(["account.js","admin.js","app.js","awards.js","basket-store.js","carousel.js","cart.js","collections.js","cooking.js","dock.js","editor.js","filters.js","global-search.js","ideas.js","import-demo.js","meal-menu.js","meal-picker.js","missing.js","navigation.js","notebook.js","offline.js","profile.js","public-cart.js","recipe-calendar.js","recipe-view.js","router.js","school.js","seasons.js","shopping.js","studio.js","variants.js","week.js","world.js"]);
const gorgonzolaRelease=new Set(["account.js","admin.js","app.js","awards.js","balance.js","basket-store.js","budget.js","carousel.js","cart.js","collections.js","cooking.js","costs.js","dock.js","editor.js","estimates.js","filters.js","global-search.js","groceries.js","groups.js","ideas.js","import-demo.js","meal-menu.js","meal-picker.js","missing.js","navigation.js","notebook.js","nutrition.js","offline.js","plan.js","profile.js","public-cart.js","recipe-calendar.js","recipe-view.js","router.js","school.js","seasons.js","shopping.js","single-meal.js","studio.js","week.js","world.js"]);
const cookingRelease=new Set(['app.js','cooking.js','router.js']);
const revised=new Set(['navigation.js','dock.js','languages.js']);
for(const file of readdirSync('assets/js').filter(x=>x.endsWith('.js'))){
  const source=readFileSync('assets/js/'+file,'utf8');
  for(const match of source.matchAll(/['"](\.{1,2}\/[^'"]+\.js)(\?v=[\w.-]+)?['"]/g)){
    assert.equal(match[2],variantRelease.has(match[1].split('/').pop())?'?v=variants55':gorgonzolaRelease.has(match[1].split('/').pop())?'?v=gorg53':cookingRelease.has(match[1].split('/').pop())?'?v=cook52':revised.has(match[1].split('/').pop())?'?v=home50':'?v=compat1',file+': '+match[0]);
  }
}
const pages=['index.html','404.html',...readdirSync('.', {withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name+'/index.html')];
for(const file of pages){
  let html;
  try{html=readFileSync(file,'utf8');}catch{continue;}
  if(!html.includes('assets/js/router.js'))continue;
  assert.ok(!html.includes('type="importmap"'));
  assert.ok(html.indexOf('startup.js?v=compat1')<html.indexOf('router.js?v=variants55'));
}
assert.ok(readFileSync('sw.js','utf8').includes('"assets/js/startup.js"'));
console.log('PASS Safari-compatible dictionary, canonical module URLs and independent startup fallback');

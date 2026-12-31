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
const cookingRelease=new Set(['app.js','cooking.js','router.js']);
const revised=new Set(['navigation.js','dock.js','languages.js']);
for(const file of readdirSync('assets/js').filter(x=>x.endsWith('.js'))){
  const source=readFileSync('assets/js/'+file,'utf8');
  for(const match of source.matchAll(/['"](\.{1,2}\/[^'"]+\.js)(\?v=[\w.-]+)?['"]/g)){
    assert.equal(match[2],cookingRelease.has(match[1].split('/').pop())?'?v=cook52':revised.has(match[1].split('/').pop())?'?v=home50':'?v=compat1',file+': '+match[0]);
  }
}
const pages=['index.html','404.html',...readdirSync('.', {withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name+'/index.html')];
for(const file of pages){
  let html;
  try{html=readFileSync(file,'utf8');}catch{continue;}
  if(!html.includes('assets/js/router.js'))continue;
  assert.ok(!html.includes('type="importmap"'));
  assert.ok(html.indexOf('startup.js?v=compat1')<html.indexOf('router.js?v=cook52'));
}
assert.ok(readFileSync('sw.js','utf8').includes('"assets/js/startup.js"'));
console.log('PASS Safari-compatible dictionary, canonical module URLs and independent startup fallback');

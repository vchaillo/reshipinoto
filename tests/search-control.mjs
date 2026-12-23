import assert from 'node:assert/strict';
import {bindSearchClear,searchIndex,searchMatches} from '../assets/js/search-control.js';
const recipes=[
  {id:'one',name:'Bœuf Wellington',chef:'Annie',category:'Plats',sections:{Ingrédients:[{text:'Échalotes'}]}},
  {id:'two',name:'Sauce échalote',sections:{Ingrédients:[]}}
];
const index=searchIndex(recipes);
assert.equal(searchMatches(index,'boeuf')[0].id,'one');
assert.deepEqual(searchMatches(index,'échalo').map(r=>r.id),['two','one']);
assert.equal(searchMatches(index,'annie echalotes')[0].id,'one');
assert.equal(searchMatches(index,'not here').length,0);
const button={hidden:false};
const input=new EventTarget();
input.value='';
input.closest=()=>({querySelector:()=>button});
input.focus=()=>{input.focused=true;};
let changes=0;input.addEventListener('input',()=>changes++);
bindSearchClear(input);
assert.equal(button.hidden,true);
input.value='Sauce';input.dispatchEvent(new Event('input'));
assert.equal(button.hidden,false);
button.onclick({preventDefault(){}});
assert.equal(input.value,'');assert.equal(button.hidden,true);assert.equal(input.focused,true);assert.equal(changes,2);
console.log('PASS accent-insensitive recipe matching, rank, clear control and restored focus');

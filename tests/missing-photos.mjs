import assert from 'node:assert/strict';
import {hasMissingPhoto,missingPhotoTargets,missingPhotoPatch} from '../assets/js/missing-photos.js';
const titles=['Chutney d’oignons','Céleri rémoulade','Potatoes','Concombres yaourt à la grecque','Guacamole','Chili con carne','Fajitas','Burritos','Cabillaud sauce beurre blanc','Poulet à la crème champignons et lardons','Glace à la pistache','Velouté de potimarron','Purée de pommes de terre'];
const rows=titles.map((name,i)=>({name,id:'recipe-'+i,ownerId:'owner',status:'incomplete',photo:i%2?'assets/images/recipe-notebook.webp':'',noPhoto:true}));
const targets=missingPhotoTargets(rows,'owner');
assert.equal(targets.length,13);
assert.equal(new Set(targets.map(r=>r.photo)).size,13);
for(const [i,t] of targets.entries()){
  assert.equal(missingPhotoPatch(t,rows[i],'owner').photo,t.photo);
  assert.equal(missingPhotoPatch(t,{...rows[i],photo:'custom.webp'},'owner'),null);
  assert.equal(missingPhotoPatch(t,{...rows[i],status:'published'},'owner'),null);
  assert.equal(missingPhotoPatch(t,{...rows[i],ownerId:'other'},'owner'),null);
}
assert.equal(missingPhotoTargets(rows,'owner',[{imported:targets[0].receipt}]).length,12);
assert.equal(hasMissingPhoto({id:'historic',image:true}),false);
assert.equal(hasMissingPhoto({photo:'assets/images/recipe-notebook.webp?v=2'}),true);
assert.equal(hasMissingPhoto({photo:'assets/images/genuine.webp',noPhoto:true}),false);
console.log('PASS all 13 exact titles, generic fallback detection, preserve custom and published photos, idempotency');

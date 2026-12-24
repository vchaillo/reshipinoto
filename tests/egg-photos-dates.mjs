import assert from 'node:assert/strict';
import {creationDate} from '../assets/js/recipe-view.js';
import {missingPhotoTargets,missingPhotoPatch} from '../assets/js/missing-photos.js';
const titles=['Œufs pochés','Oeuf mollet','Œufs à la coque','Œufs durs','Œuf au plat','Œufs brouillés','Omelette nature'];
const rows=titles.map((name,i)=>({name,id:'recipe-'+i,ownerId:'owner',status:i%2?'published':'incomplete',photo:i%2?'':'assets/images/recipe-notebook.webp?v=2'}));
const targets=missingPhotoTargets(rows,'owner');
assert.equal(targets.length,7);
assert.equal(new Set(targets.map(r=>r.photo)).size,7);
for(const [i,t] of targets.entries()){
  assert.equal(missingPhotoPatch(t,rows[i],'owner').photo,t.photo);
  assert.equal(missingPhotoPatch(t,{...rows[i],photo:'custom.webp'},'owner'),null);
  assert.equal(missingPhotoPatch(t,{...rows[i],ownerId:'other'},'owner'),null);
  assert.equal(missingPhotoPatch(t,{...rows[i],name:'Bœuf bourguignon'},'owner'),null);
}
assert.equal(missingPhotoTargets(rows,'owner',[{imported:targets[0].receipt}]).length,6);
assert.equal(missingPhotoTargets([{...rows[0],name:'Œufs au chocolat'}],'owner').length,0);
assert.match(creationDate('2026-12-23T12:15:00Z'),/23 décembre 2026/);
assert.match(creationDate('2023-08-20T16:52:40Z'),/20 août 2023/);
assert.equal(creationDate(''), '');
assert.equal(creationDate('bad'), '');
assert.equal(creationDate('2026-88-25'), '');
console.log('PASS exact egg photo matching, draft/public safety, no image replacement, creation dates');

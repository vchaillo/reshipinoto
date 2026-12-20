import assert from 'node:assert/strict';
import {lessons} from '../data/techniques.js';
import {plate} from '../assets/js/technique-art.js';
import {readFileSync,existsSync} from 'node:fs';
const assets=JSON.parse(readFileSync('sw.js','utf8').split('const files=')[1].split(';')[0]);
for(const path of assets) assert(existsSync(path),path);
for(const path of ['techniques/index.html','assets/js/techniques.js','assets/js/technique-art.js','assets/css/techniques.css','data/techniques.js'])assert(assets.includes(path));
assert.equal(new Set(lessons.map(l=>l.title)).size,lessons.length);
const images=new Set();
for(const lesson of lessons){
  assert(lesson.group&&lesson.kit&&lesson.steps.length>=3,lesson.title);
  for(const s of lesson.steps){
    assert(s.label&&s.body.length>30,lesson.title);
    assert(plate(s.image).startsWith('<svg'));
    images.add(s.image);
  }
}
console.log(lessons.length,'lessons,',lessons.flatMap(l=>l.steps).length,'steps,',images.size,'plates');
const {relatedTechniques,patterns,slug}=await import('../assets/js/recipe-techniques.js');
assert.deepEqual(Object.keys(patterns).sort(),lessons.map(slug).sort());
const recipes=JSON.parse(readFileSync('data/recipes.json'));
const guidesFor=id=>relatedTechniques(recipes.find(r=>r.id===id)).map(g=>g.slug);
assert(guidesFor('entremets-chocolat-clementine').includes('hydrater-de-la-gelatine-en-feuilles'));
assert(guidesFor('saumon-gravlax').includes('desareter-un-filet-de-saumon'));
assert(!guidesFor('gateau-au-yaourt').includes('foncer-une-pate-a-tarte'));
assert.equal(relatedTechniques({name:'Test',sections:{Préparation:[{text:'Lever les filets de daurade.'}]}})[0].slug,'lever-les-filets-d-un-poisson-rond');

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

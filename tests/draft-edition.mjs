import assert from 'node:assert/strict';
import fs from 'node:fs';
import {editionTargets,editionRecord,draftEditionId} from '../assets/js/draft-edition.js';
const items=JSON.parse(fs.readFileSync('data/drafts-20261221.json'));
const owned=[{id:'recipe-existing-geo',name:'Génoise',status:'published',ownerId:'owner',photo:'existing.webp'},{id:'gateau-roule-de-maman',name:'Gâteau roulé de Maman',status:'incomplete',ownerId:'owner',photo:'family.webp'}];
const targets=editionTargets(items,owned);
assert.equal(draftEditionId,'draft-recipes-20261221');
assert.equal(items.length,7);
assert.equal(targets[5].id,'recipe-existing-geo');
assert.ok(targets[6].row.sections.Ingrédients[0].text.includes('#recette/recipe-existing-geo'));
assert.ok(targets[6].row.sections.Préparation[0].text.includes('#recette/recipe-existing-geo'));
const updated=editionRecord(targets[6],owned[1],'owner');
assert.equal(updated.photo,'family.webp');
assert.equal(updated.status,'incomplete');
assert.equal(editionRecord(targets[5],owned[0],'owner').status,'published');
for(const t of targets.slice(0,5)){
  const r=editionRecord(t,null,'owner');
  assert.equal(r.status,'incomplete');
  assert.equal(r.ownerId,'owner');
  assert.ok(r.sections.Ingrédients.length&&r.sections.Préparation.length);
  assert.equal(editionRecord(t,r,'owner'),null);
}
console.log('PASS drafts, reuse existing génoise, correct link, existing photo and status, no duplicate writes');

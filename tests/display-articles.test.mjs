import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the article in front of a place or faction fits the name the player sees',()=>{
 const {run}=game({startFree:false});
 const text=run('DisplayNames.text');
 const names=[...run('[...Universe.factions,...[...Universe.systems,...Universe.systems.flatMap(s=>s.ports||[])].map(e=>e.name)]'),
  'Liberty','Bretonia','Kusari','Rheinland'];
 // These start with a vowel and not with the sound of one.
 const you=/^(?:Universal|Unity|Unicorn|Euro|One )/;
 let vowels=0;
 for(const name of names){
  const seen=text(name),vowel=/^[AEIOU]/.test(seen)&&!you.test(seen);if(vowel)vowels++;
  for(const article of ['a','an'])assert.equal(text(`from ${article} ${name} ship`),`from ${vowel?'an':'a'} ${seen} ship`);
  assert.equal(text(`A ${name} ship`),`${vowel?'An':'A'} ${seen} ship`);
 }
 assert.ok(vowels>=10,`${vowels} names start with a vowel`);
 assert.equal(text('A Rheinland warship opens fire in Liberty.'),'An Iron Directorate warship opens fire in Concord.');
 assert.equal(text('A RHEINLAND WARSHIP'),'AN IRON DIRECTORATE WARSHIP');
 assert.equal(text('a Rheinland admiral'),'an Iron Directorate admiral');
 assert.equal(text('The Alpha and a Liberty ship'),'The Alpha and a Concord ship');
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('every named campaign speaker has a portrait and the newswire keeps a plain caption',()=>{
 const run=game();
 const roles=run(`[...Story,...ClassicStory].flatMap(c=>[...c.scenes,...c.outro].map(f=>f.speaker))`);
 const portrait=run('cinemaPortrait');
 for(const name of new Set(roles)){
  if(name==='Meridian Wire')assert.equal(portrait(name),null);
  else assert.match(portrait(name),/background-position:/,name);
 }
 assert.equal(portrait('Rook'),portrait('Elias Rook'));
 assert.equal(roles.filter(name=>name==='Marta Yarrow').length,7);
 assert.match(portrait('Marta Yarrow'),/marta-yarrow\.webp/);
 assert.match(portrait('Nell'),/nell-vale\.webp/);
 assert.equal(portrait('Nell Armitage'),null);
 assert.match(portrait('Freeport survivor'),/hearth-kez-arrival\.webp/);
});

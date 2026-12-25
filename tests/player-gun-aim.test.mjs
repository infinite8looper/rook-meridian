import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';
import {gunArcs,pack,coneEdge} from '../scripts/play/player-gun-arcs.mjs';

// Bearings that fired before the gun mounts were refitted, at cbff811c.
const before=JSON.parse(readFileSync(new URL('./player-gun-arcs.json',import.meta.url),'utf8'));
const arcs=gunArcs(game());

test('the recorded firing arcs cover every ship a pilot can fly',()=>{
 assert.deepEqual(Object.keys(before).sort(),[...arcs.ships].sort());
});
for(const [index,name] of arcs.ships.entries())test(name+' fires every gun at its aim point over its original arc',()=>{
 const volleys=arcs.fire(index);
 assert.deepEqual(volleys.map(v=>v.id),Object.keys(before[name]));
 for(const v of volleys){
  assert.ok(v.shots>0&&v.worst<.06,`${v.gun}, ${v.id}: shot passes ${v.worst} m wide at mount/bearing ${v.at}`);
  // A gun may gain a bearing it could not hit before, but never lose one.
  // Three Goshawk mounts moved in the refit and now sit level. Their arcs may
  // differ from the old tilted ones, but only past 57 degrees off the bow.
  const old=before[name][v.id].split(' '),lost=[];
  assert.equal(v.fired.length,old.length);
  v.fired.forEach((bits,mount)=>[...bits].forEach((bit,i)=>{
   const could=parseInt(old[mount][i>>2],16)>>(3-(i&3))&1;
   if(could&&bit==='0'&&!(name==='Goshawk'&&[1,3,4].includes(mount)&&i*v.step>=coneEdge))lost.push([mount,i*v.step]);
  }));
  assert.deepEqual(lost,[],`${v.gun}, ${v.id}: lost bearings [mount, ray]`);
 }
});

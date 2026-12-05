// Fire from a stationary cockpit at two marked distances using each actual gun mount.
import assert from 'node:assert/strict';
import {clearShips,giveShip,parkTarget,placePlayer,screenOf} from './staging.mjs';

export const name='prototype-range';
export default async function prototypeRange(play){
 await play.freeFlight();
 await placePlayer(play,{pos:[37000,46000,22000],speed:0,throttle:0});
 await clearShips(play,60000);
 for(const [registry,hull,metres,shouldHit] of [
  ['Justice Mk I','Starflier',500,true],
  ['Justice Mk I','Starflier',660,false],
  ['PROMETHEUS','Eagle',660,true],
  ['PROMETHEUS','Eagle',755,false],
 ]){
  const fit=await play.stage((gun,hull)=>({
   gun:U.guns.findIndex(g=>g.registry===gun),hull:U.ships.findIndex(s=>s.registry===hull)
  }),registry,hull);
  await giveShip(play,fit.hull,{gun:fit.gun});
  await parkTarget(play,{ahead:metres,hull:10000,shield:600});
  const mark=await screenOf(play);assert.ok(mark.onScreen);
  await play.mouseMove(mark.x,mark.y);
  const before=await play.evaluate('({shield:target().shield,time:simTime})');
  await play.mouseDown('right');
  try{
   await play.waitFor("bolts.some(b=>b.who==='player')",10000);
   const shot=await play.evaluate("(()=>{const b=bolts.find(b=>b.who==='player');return {speed:V.len(b.vel),life:b.ttl}})()");
   const speed=registry==='PROMETHEUS'?600.299988:750;
   assert.ok(Math.abs(shot.speed-speed)<.001);assert.equal(shot.life,registry==='PROMETHEUS'?1.166:.8);
   await play.waitFor('simTime>'+ (before.time+2.2),20000);
  }finally{await play.mouseUp('right')}
  const shield=await play.evaluate('target().shield');
  assert.equal(shield<before.shield,shouldHit,registry+' at '+metres+' m, shield '+shield);
  play.note(registry+' from '+hull+' at '+metres+' m, shields '+before.shield+' → '+shield);
  await play.shot(registry.replaceAll(' ','-')+'-'+metres);
  await play.waitFor("!bolts.some(b=>b.who==='player')",12000);
 }
 play.assertNoErrors();
}

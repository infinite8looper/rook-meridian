// Time an actual campaign gun bank against one full-health final supply.
// Stage only the starting range and loadout. Flight and weapons run on rAF.
import assert from 'node:assert/strict';
import {giveShip,placePlayer,screenOf} from './staging.mjs';

export const name='sphere-city-supply';
export default async function citySupply(play){
 const pilot=await play.stage(()=>{
  const record=newPilot('classic');
  Object.assign(record,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
   mission:{source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  return record;
 });
 await play.loadSave(pilot);
 const ids=await play.stage(()=>({hull:U.ships.findIndex(s=>s.registry==='Anubis'),
  gun:U.guns.findIndex(g=>g.registry==="Death's Hand Mk II")}));
 const fit=await giveShip(play,ids.hull,{gun:ids.gun});
 // An elevated pass has a clear line through the top lobe. The sight must
 // settle on this position before the held mouse button starts firing.
 const range=555,height=500;
 const station=await play.stage((range,height)=>{
  const e=expeditionShip('crystal0');focusId=e.id;
  return {id:e.id,hull:e.health,pos:V.add(e.pos,[0,height,-Math.sqrt(range**2-height**2)])};
 },range,height);
 assert.equal(station.hull,11250);
 await placePlayer(play,{pos:station.pos,yaw:0,pitch:-Math.asin(height/range),throttle:0,speed:0});
 await play.waitFor('(()=>{const q=renderer.project(expeditionShip("crystal0").pos);return q.z>0&&Math.abs(q.x-.5)<.02&&Math.abs(q.y-.5)<.07})()');
 const aim=await screenOf(play,station.id);assert.ok(aim.onScreen);
 await play.mouseMove(aim.x,aim.y);const start=await play.evaluate('simTime');
 await play.mouseDown('right');
 try{
  await play.waitFor('expeditionShip("crystal0")?.health<11250',12000);
  await play.shot('first-volley');
  while(await play.evaluate('mode==="flight"&&!!expeditionShip("crystal0")')){
   if(await play.evaluate('simTime')-start>180)throw Error('Three simulation minutes elapsed with the supply still active');
   await play.wait(250);
   const integrity=await play.evaluate('({shield:p.shield/maxShield(),hull:p.hull/maxHull(),bats:p.bats,bots:p.bots})');
   if(integrity.bats&&integrity.shield<.45)await play.tap('KeyF');
   if(integrity.bots&&integrity.hull<.6)await play.tap('KeyG');
  }
 }finally{await play.mouseUp('right')}
 assert.equal(await play.evaluate('mode'),'flight','The pilot must survive the firing pass');
 assert.equal(await play.evaluate('expeditionState().lost.includes("crystal0")'),true);
 const elapsed=await play.evaluate('simTime')-start;
 play.note(fit.ship+' with '+fit.mounts.length+' × '+fit.mounts[0]+', 555 m centre range, one crystal destroyed in '+Math.round(elapsed)+' simulation seconds');
 assert.equal(await play.evaluate('!!world.find(e=>e.spherePart==="cityField")'),true);
 await play.shot('supply-destroyed');play.assertNoErrors();
}

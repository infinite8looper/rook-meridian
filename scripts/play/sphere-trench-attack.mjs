import assert from 'node:assert/strict';
import {giveShip,placePlayer,screenOf} from './staging.mjs';

export const name='sphere-trench-attack';

// Start beside the lip of the southwest approach to the (+X,+Z) generator.
// After staging, the pilot uses the game's live clock, gun bank and supplies.
export default async function trenchAttack(play){
 const pilot=await play.stage(()=>{
  const record=newPilot('classic');
  record.chapter=12;record.system='Omicron Major';record.port=null;record.folioMounted=true;
  record.mission={source:'story',index:12,step:6,n:0,system:record.system,evacRevision:1,sphereRevision:1,
   insideWall:false,sphereWing:{ward:{},kade:{},otto:{},orrel:{}}};
  return record;
 });
 await play.loadSave(pilot);
 const ids=await play.stage(()=>({hull:U.ships.findIndex(h=>h.registry==='Anubis'),
  gun:U.guns.findIndex(g=>g.registry==="Death's Hand Mk II")}));
 const fit=await giveShip(play,ids.hull,{gun:ids.gun});
 const point=await play.stage(()=>{
  const generator=expeditionShip('feed0'),pos=[650,-133,760],axis=V.unit(V.sub(generator.pos,pos));
  focusId=generator.id;
  return {id:generator.id,hp:generator.health,pos,yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1])};
 });
 assert.equal(point.hp,7500);
 await placePlayer(play,{...point,throttle:0,speed:0});
 const state=()=>play.stage(()=>({clock:simTime,mode,pos:flight.pos.slice(),hull:p.hull,shield:p.shield,
  bots:p.bots,bats:p.bats,hullCap:maxHull(),shieldCap:maxShield(),generator:expeditionShip('feed0')?.health??0,
  destroyed:expeditionState().lost.includes('feed0')}));
 const start=await state();
 await play.waitFor('(()=>{const q=renderer.project(expeditionShip("feed0").pos);return q.z>0&&Math.abs(q.x-.5)<.035&&Math.abs(q.y-.5)<.07})()');
 const aim=await screenOf(play,point.id);assert.ok(aim.onScreen);
 await play.mouseMove(aim.x,aim.y);
 await play.shot('sheltered-approach');
 const beforeFire=await state();let last=beforeFire,minimumHull=last.hull,minimumShield=last.shield,firstHit;
 await play.mouseDown('right');
 try{
  // Fly the last metres under the lip, then hold the firing position.
  await play.hold('KeyW',1200);
  await play.hold('KeyS',1450);
  while(!last.destroyed){
   last=await state();
   minimumHull=Math.min(minimumHull,last.hull);minimumShield=Math.min(minimumShield,last.shield);
   assert.equal(last.mode,'flight',JSON.stringify(last));
   if(firstHit==null&&last.generator<point.hp){firstHit=last.clock;await play.shot('gun-bank-impact')}
   if(last.destroyed)break;
   if(last.hull<last.hullCap*.72&&last.bots>0)await play.tap('KeyG');
   if(last.shield<last.shieldCap*.48&&last.bats>0)await play.tap('KeyF');
   assert.ok(last.clock-beforeFire.clock<115,'Generator still active: '+JSON.stringify(last));
   await play.wait(200);
  }
 }finally{await play.mouseUp('right')}
 assert.ok(firstHit!=null&&last.destroyed&&last.hull>0);
 const travel=Math.hypot(...last.pos.map((x,i)=>x-start.pos[i]));
 assert.ok(travel>35&&travel<160,'Expected a short flown approach under the lip, travelled '+travel+' m');
 await play.shot('generator-destroyed');
 play.note(JSON.stringify({fit,start,beforeFire,firstHit,finish:last,elapsed:last.clock-beforeFire.clock,
  minimumHull,minimumShield,travel}));
 play.assertNoErrors();
}

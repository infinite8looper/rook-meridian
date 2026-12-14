// Fly the same Go To that previously cut eight kilometres through the belt.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {gotoSystem,placePlayer} from './staging.mjs';

export default async function frostlinePassage(play){
 await play.freeFlight();
 await gotoSystem(play,'New York');
 const scene=await play.stage(()=>{
  const gate=laneRoutePort('gate:Alaska'),axis=V.sub(frostlineLanePoint(0),frostlineLanePoint(9000));
  focusId=gate.id;
  return {outside:slateSurveyPoint(55800,0,8000),center:frostlineLanePoint(6500),
   high:frostlineLanePoint(5200,490),yaw:Math.atan2(axis[0],axis[2]),gate:gate.id};
 });
 await placePlayer(play,{pos:scene.center,yaw:scene.yaw,pitch:0,speed:0,throttle:0});
 await play.wait(1400);
 const reading=await play.evaluate('frostlineLaneReading()');
 assert.ok(reading&&!reading.warning);
 const pilot=await play.stage(()=>{save();return JSON.parse(localStorage.getItem(slotKey(p.slot)))});
 await writeFile(join(play.output,'lane.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 await play.shot('center');
 await play.keyDown('KeyV');await play.waitFor('lookingBack()');await play.wait(350);
 await play.shot('reverse');
 await play.keyUp('KeyV');await play.waitFor('!lookingBack()');
 await play.tap('F5');await play.waitFor("flight.view==='chase'");await play.wait(500);
 await play.shot('chase');
 await play.tap('F5');await play.waitFor("flight.view==='cockpit'");
 await placePlayer(play,{pos:scene.high,yaw:scene.yaw,pitch:.58,speed:170,throttle:1});
 await play.waitFor("frostlineLaneReading()?.label.includes('TO EDGE')",1200,25);
 await play.shot('drift');
 await placePlayer(play,{pos:scene.outside,yaw:scene.yaw,pitch:0,speed:0,throttle:0});
 await play.stage(id=>{focusId=id},scene.gate);
 await play.tap('F2');
 await play.waitFor('flight.autoMode==="goto"&&flight.auto===focusId');
 let channel=false,basin=false;
 for(let i=0;i<800;i++){
  const status=await play.stage(()=>{
   const pos=frostlineMinefieldPoint(flight.pos),reading=frostlineLaneReading();
   return {flying:mode==='flight',auto:flight.auto,risk:insideFrostlineMines(pos),
    along:reading?.along,range:dist(flight.pos,laneRoutePort('gate:Alaska').pos)};
  });
  assert.ok(status.flying&&!status.risk,JSON.stringify(status));
  if(!channel&&status.along<7000){channel=true;await play.shot('passage')}
  if(!status.auto){
   assert.ok(status.range<850,JSON.stringify(status));
   await play.shot('basin');basin=true;break;
  }
  await play.wait(125);
 }
 assert.ok(channel&&basin);
 if(process.env.FROSTLINE_RETURN){
  await play.stage(()=>{focusId=laneRoutePort('Norfolk Shipyard').id});
  await play.tap('F2');
  await play.waitFor('flight.autoMode==="goto"&&flight.auto===focusId');
  let outbound=false,clear=false;
  for(let i=0;i<750;i++){
   const status=await play.stage(()=>{
    const pos=frostlineMinefieldPoint(flight.pos);
    return {risk:insideFrostlineMines(pos),flight:mode==='flight',along:frostlineLaneReading()?.along,x:pos[0]};
   });
   assert.ok(status.flight&&!status.risk,JSON.stringify(status));
   if(!outbound&&status.along>4200){outbound=true;await play.shot('leaving')}
   if(status.x<61000){clear=true;break}
   await play.wait(125);
  }
  assert.ok(outbound&&clear);
 }
 play.assertNoErrors();
}

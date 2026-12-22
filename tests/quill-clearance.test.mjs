import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

for(const [name,system,step] of [['Juniper Hollow','Tau-29',3],['Verdant Gate','Tau-23',6]]){
 function approach(){
  const run=wagerVisit();
  run(`p=newPilot('classic');Object.assign(p,{system:'${system}',port:null,chapter:6,
   mission:{source:'story',step:${step},index:6,n:0,system:'${system}',krellRevision:3}});
   spawnLocal();enterFlight();
   const state=()=>expeditionState(),arrival=()=>state().hollowFlight||state().verdantApproach;
   const updateApproach=state().hollowFlight?updateHollowApproach:updateVerdantApproach;
   Object.assign(arrival(),{marked:true,hailed:true,cleared:true,landing:true,
    heard:state().hollowFlight?Object.keys(hollowClipSeconds):Object.keys(verdantClipSeconds)});
   const port=krellPort(),berth=berthFrame(port);
   flight.pos=V.add(berth.exit,V.mul(berth.axis,120));
   selectExpedition();maneuver('dock',port);
   const quillLands=()=>{arrival().docked=true;expeditionShip('quill').docked=true;updateApproach(state())}`);
  assert.ok(run("!arrival().waiting&&flight.auto===port.id&&flight.autoMode==='dock'"));
  return run;
 }

 test(name+' keeps the active landing request when Quill arrives first, including Continue',()=>{
  for(const restore of [false,true]){
   const run=approach();
   if(restore)run('resume()');
   run('quillLands()');
   assert.equal(run('p.mission.step'),step+1);
   assert.ok(run("flight.auto===obj().id&&flight.autoMode==='dock'"));
   run("advanceUntil(()=>mode==='approach',20);if(mode==='approach')finishApproach()");
   assert.ok(run("mode==='station'&&p.port===port.name"));
  }
 });

 test(name+' respects a cancelled approach when Quill lands',()=>{
  const run=approach();
  run('manualFlight();quillLands()');
  assert.ok(run("mode==='flight'&&flight.auto==null&&!flight.sequence"));
 });
}

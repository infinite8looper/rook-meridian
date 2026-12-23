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

 if(system==='Tau-23')test('Shear clearance covers the station and its lookouts through final capture only',()=>{
  const run=approach();
  run(`p.rep.Outcasts=-85;
   const lookout=world.find(e=>e.verdantBattery&&e.faction==='Outcasts');
   const admitted=()=>[port,lookout].every(e=>contactDisposition(e)==='Friendly')&&dockingAllowed(port)`);
  assert.ok(run('admitted()'));
  run('quillLands()');
  assert.ok(run("admitted()&&step().kind==='dock'&&factionStanding('Outcasts')===-85"));
  assert.ok(run("lookout.aggressed=true;isHostile(lookout)"));
  assert.ok(run("lookout.aggressed=false;objectiveId=null;contactDisposition(port)==='Hostile'&&!dockingAllowed(port)"));
 });

 test(name+' queues the pilot behind Long Measure before later traffic, without trapping the leader',()=>{
  for(const earlier of [false,true]){
   const run=approach();
   run(`const lead=expeditionShip('quill'),pending=arrival();
    pending.waiting=true;flight.auto=null;lead.pos=berth.exit.slice();
    if(${earlier})flight.portRequest={port:port.id,kind:'inbound',ticket:++portQueueTicket};
    moveQuillToBerth(lead,pending,.05);
    const reserved=flight.portRequest?.ticket;
    const late={npcPort:{port:port.id,phase:'queue',ticket:++portQueueTicket}};
    world.push(late);
    moveQuillToBerth(lead,pending,.05)`);
   assert.ok(run("lead.npcPort.phase==='approach'&&lead.npcPort.ticket<reserved&&reserved<late.npcPort.ticket"));
   assert.ok(run("flight.portRequest.ticket===reserved&&portCorridorBusy(port,late)"));
   run("lead.npcPort.phase='docked';quillLands()");
   assert.ok(run("flight.portRequest?.ticket===reserved&&!portCorridorBusy(port)&&portCorridorBusy(port,late)"));
   assert.ok(run("manualFlight();!flight.portRequest&&!portCorridorBusy(port,late)"));
  }
 });

 test(name+' respects a cancelled approach when Quill lands',()=>{
  const run=approach();
  run('manualFlight();quillLands()');
  assert.ok(run("mode==='flight'&&flight.auto==null&&!flight.sequence"));
 });
}

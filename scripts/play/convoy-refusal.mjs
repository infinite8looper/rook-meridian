// Fly from a real final-buoy save. Check the roster and docking handoff
// after a direct hit closes the lead carrier's formation slot.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';

export default async function refusal(play){
 const read=play.evaluate,press=paperControl(play);
 await play.loadSave(process.env.AMBER_PILOT);
 const status=async()=>play.note(JSON.stringify(await read(`(()=>{
  const e=passageShip('lead');
  return [flight.autoMode,getE(flight.auto)?.passageRole,target()?.passageRole,flight.cruise,
   Math.round(flight.speed),Math.round(dist(flight.pos,e.pos)),e.health,isHostile(e),passageOrders()];
 })()`)));
 const save=async name=>{
  const pilot=await read("save();JSON.parse(localStorage.getItem(slotKey('classic')))");
  const file=play.output+'/'+name+'.json';
  await writeFile(file,JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  return file;
 };
 const roster=async role=>{
  if(!await read('flight.consolePage'))await press('console:Helm');
  if(!await read("flight.consolePage==='Nav'"))await press('console:Nav');
  await press('flightcmd:convoy','.flight-console');
  await press('livereturn:'+await read("passageShip('"+role+"').id"));
 };
 const joined="flight.autoMode==='formation'&&getE(flight.auto)===passageShip('wing')";
 await status();
 const closeSlot=async role=>{
  assert.equal(await read("target()?.passageRole"),role);
  const aim=async()=>read(`(()=>{
   const e=target(),g=gun(),sol=aimSolution(e,g.projectileSpeed||600,flight.pos,!!g.beam);
   const q=renderer.project(sol||e.pos);
   return {x:q.x*innerWidth,y:q.y*innerHeight,z:q.z};
  })()`);
  await play.waitFor('flight.cruise&&dist(flight.pos,target().pos)<105',26000);
  await play.wait(2500);await status();
  await play.tap('F4');
  await status();
  const q=await aim();play.note(JSON.stringify(q));
  await play.mouseMove(q.x,q.y);await play.wait(100);
  const at=await aim();await play.click(at.x,at.y,'right',100);await play.wait(800);
  await status();await play.shot('after-'+role);
  assert.ok(await read("isHostile(passageShip('"+role+"'))"));
 };
 if(!await read("isHostile(passageShip('lead'))")){
  await closeSlot('lead');
  assert.ok(await read("isHostile(passageShip('lead'))&&passageOrders()[1].includes('Iona → Form up')"));
  await play.loadSave(await save('closed'));
 }
 const both=process.env.BOTH==='1';
 // A resumed independent approach already has two closed slots.
 if(!await read(joined)&&!(both&&await read("isHostile(passageShip('wing'))"))){
  await roster('lead');
  assert.ok(await read(`(()=>{
   const b=document.querySelector('[data-action="flightcmd:convoywing"]');
   return b.disabled&&b.textContent==='Slot closed'&&b.title.includes('Iona');
  })()`));
  await play.shot('refused');
  await press('livereturn:'+await read("passageShip('wing').id"));
  await press('flightcmd:convoywing');
  await play.waitFor(joined);
  await play.loadSave(await save('joined'));
  assert.ok(await read(joined+"&&isHostile(passageShip('lead'))"));
  await play.shot('resumed');
 }
 if(process.env.JOIN_ONLY){play.assertNoErrors();return}
 const approach=both?"flight.autoMode==='goto'&&getE(flight.auto)===defenseStation()":joined;
 if(both&&!await read("isHostile(passageShip('wing'))")){
  await play.waitFor("p.mission.passage.approachCall",210000);
  await closeSlot('wing');
 }
 if(!await read('flight.berthQueued')){
  await play.waitFor("p.mission.passage.approachCall",210000);
  await status();await play.tap('KeyN');await play.tap('F3');
  await play.waitFor('flight.berthQueued',3000);
  assert.ok(await read(approach));await play.shot('queued');
  await play.loadSave(await save('queued'));
 }
 assert.ok(await read(approach+"&&flight.berthQueued&&isHostile(passageShip('lead'))"));
 await status();
 await play.waitFor("!!step()?.convoyStop",105000);
 await play.shot('inbound');
 const ahead="world.filter(e=>e.paleArrivalRole&&e.npcPort?.ticket<flight.portRequest?.ticket).map(e=>e.paleArrivalRole).sort()";
 assert.deepEqual(await read(ahead),['kade','lead','wing']);
 await play.loadSave(await save('inbound'));
 await play.wait(500);
 assert.deepEqual(await read(ahead),['kade','lead','wing']);
 assert.ok(await read("world.some(e=>e.paleArrivalRole==='lead'&&e.aggressed&&e.npcPort?.committed)"));
 await play.waitFor("p.port==='Willard Research Station'",105000);
 assert.equal(await read('p.passageArrival'),'both');
 await play.shot('landed');await save('landed');play.assertNoErrors();
}

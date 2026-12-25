// Fly to the seven Crownwell, Greenwater and Four Winds wrecks. Placement starts
// each approach 1.8 km out. The throttle, Go To, beam and tractor use live input;
// the save is reopened through startPilot.
import assert from 'node:assert/strict';
import {giveShip,gotoSystem,listGuns,placePlayer,screenOf,setTarget} from './staging.mjs';
export const name='crown-wrecks';

const sites=[
 ['New London','Peat Money',10],['New London','Late Attribution',3],['New London','Clean Bandages',4],
 ['Dublin','Short Assay',4],['Dublin','Dry Powder',13],
 ['Shikoku','Unlisted Lot',3],['Shikoku','Paper Lantern',3]
];
export default async function crownWrecks(play){
 await play.freeFlight();
 const pilot=await play.sample('before expedition');
 const beam=(await listGuns(play)).find(g=>g.name==='Sunline I');
 await giveShip(play,pilot.ship,{gun:beam.id});
 let system=null;
 for(const [next,wreckName,count] of sites){
  const shot=wreckName.toLowerCase().replaceAll(' ','-');
  if(next!==system)await gotoSystem(play,system=next);
  await play.stage(()=>{p.cargo={}});
  const wreck=await play.stage(name=>{
   const w=world.find(e=>e.kind==='wreck'&&e.name===name);
   return {id:w.id,serial:w.burialSerial,eye:V.add(w.pos,[0,0,-1800])};
  },wreckName);
  await placePlayer(play,{pos:wreck.eye,yaw:0,pitch:0,speed:0,throttle:0});
  // The local interference hides each hull from 1.8 km. Fly the bearing until it reads.
  assert.ok(!await play.evaluate('sensorVisible(getE('+wreck.id+'))'),wreckName+' starts beyond the scanner');
  await play.keyDown('KeyW');
  try{await play.waitFor('sensorVisible(getE('+wreck.id+'))',60000)}finally{await play.keyUp('KeyW')}
  const seen=await play.stage(id=>Math.round(dist(flight.pos,getE(id).pos)),wreck.id);
  await setTarget(play,wreck.id);
  await play.tap('F2');
  await play.waitFor('flight.auto==='+wreck.id,5000);
  await play.waitFor('dist(flight.pos,getE('+wreck.id+').pos)<getE('+wreck.id+').r+450&&flight.speed<8',90000);
  const reached=await play.stage(id=>Math.round(dist(flight.pos,getE(id).pos)),wreck.id);
  // Close on the hull for the picture and the shot.
  const hold=range=>play.stage((id,range)=>{const w=getE(id);flight.auto=null;flight.pos=V.add(w.pos,[0,0,-range]);flight.yaw=0;flight.pitch=0;flight.roll=0;flight.speed=0;flight.throttle=0;focusId=id},wreck.id,range);
  await hold(24);await play.wait(300);await play.shot(shot+'-hull');
  await hold(52);
  await play.waitFor('Math.abs(renderer.project(target().pos).x-.5)<.04&&Math.abs(renderer.project(target().pos).y-.5)<.21&&renderer.project(target().pos).z>0');
  await play.shot(shot+'-sealed');
  const at=await screenOf(play,wreck.id);
  await play.mouseMove(at.x,at.y);
  await play.mouseDown('right');
  try{await play.waitFor('graveState(getE('+wreck.id+'))?.open',20000)}finally{await play.mouseUp('right')}
  const lots=await play.stage(serial=>world.filter(e=>e.kind==='salvage'&&e.burialSerial===serial&&!e.dead).map(e=>e.name),wreck.serial);
  assert.equal(lots.length,count,wreckName);
  await play.shot(shot+'-open');
  await play.tap('KeyB');
  await play.waitFor('getE('+wreck.id+').salvaged',20000);
  // Save and reopen the flight.
  const kept=await play.stage(name=>{save();startPilot('free');const w=world.find(e=>e.name===name&&e.kind==='wreck');
   return {salvaged:!!w.salvaged,found:!!p.discovered[w.entry],loose:world.filter(e=>e.kind==='salvage'&&e.burialSerial===w.burialSerial&&!e.dead).length}},wreckName);
  assert.deepEqual(kept,{salvaged:true,found:true,loose:0},wreckName);
  play.note(wreckName+' · scanner contact at '+seen+' m · Go To held at '+reached+' m · recovered '+lots.join(', '));
 }
 play.assertNoErrors();
}

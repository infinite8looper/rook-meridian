// Stage the approach; fire and tractor through real mouse and keyboard events.
import assert from 'node:assert/strict';
import {giveShip,gotoSystem,listGuns,placePlayer,screenOf,setTarget} from './staging.mjs';
export const name='drift-salvage';

export default async function driftSalvage(play){
 await play.freeFlight();
 const pilot=await play.sample('before expedition');
 const beam=(await listGuns(play)).find(g=>g.name==='Sunline I');
 await giveShip(play,pilot.ship,{gun:beam.id});
 for(const [system,name,count] of [['Tau-23','Deep Pocket',8],['Tau-31','Pressed Flower',3]]){
  await gotoSystem(play,system);
  const wreck=await play.stage(name=>{
   const w=world.find(e=>e.kind==='wreck'&&e.name===name);
   return {id:w.id,eye:V.add(w.pos,[0,0,-52]),serial:w.burialSerial};
  },name);
  await placePlayer(play,{pos:wreck.eye,yaw:0,pitch:0,speed:0,throttle:0});
  await setTarget(play,wreck.id);
  await play.waitFor('Math.abs(renderer.project(target().pos).x-.5)<.04 && Math.abs(renderer.project(target().pos).y-.5)<.21 && renderer.project(target().pos).z>0');
  const at=await screenOf(play,wreck.id);
  play.note(name+' sight '+JSON.stringify(at));
  await play.mouseMove(at.x,at.y);
  await play.mouseDown('right');
  try{await play.waitFor('graveState(getE('+wreck.id+'))?.open',20000)}finally{await play.mouseUp('right')}
  const lots=await play.stage(serial=>world.filter(e=>e.kind==='salvage'&&e.burialSerial===serial&&!e.dead).map(e=>e.name),wreck.serial);
  assert.equal(lots.length,count);
  await play.shot(system+'-open');
  await play.tap('KeyB');
  await play.waitFor('getE('+wreck.id+').salvaged',10000);
  await play.shot(system+'-tractored');
  play.note(name+' recovered '+lots.join(', '));
 }
 const manifest=await play.stage(()=>{
  const idx=U.secondaries.findIndex(g=>g.registry==='Wasp');
  return {disruptor:p.launcherOwned.includes(idx),rounds:roundsAboard(cartridges.get('launcher/'+idx)),
   dropper:p.hardwareOwned.mine.includes('mooring'),mines:roundsAboard(cartridges.get('mine/mooring')),
   dispenser:p.hardwareOwned.countermeasure.includes('spangle'),spares:p.hardwareSpares.spangle,decoys:roundsAboard(cartridges.get('countermeasure/spangle'))};
 });
 assert.deepEqual(manifest,{disruptor:true,rounds:5,dropper:true,mines:5,dispenser:true,spares:1,decoys:40});
 play.assertNoErrors();
}

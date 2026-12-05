// Hold the cockpit trigger for eight simulation seconds on three fitted ships.
import assert from 'node:assert/strict';
import {clearShips,giveShip,placePlayer} from './staging.mjs';
export const name='reactor-endurance';

export default async function reactorEndurance(play){
 await play.freeFlight();
 await placePlayer(play,{pos:[37000,46000,22000],speed:0,throttle:0});
 await clearShips(play,60000);
 await play.mouseMove(Math.round(play.width/2),Math.round(play.height/2));
 for(const [hull,gun] of [['Starflier','Justice Mk I'],['Eagle','Justice Mk I'],['Eagle','PROMETHEUS']]){
  const [model,index]=await play.stage((hull,gun)=>[U.ships.findIndex(s=>s.registry===hull),U.guns.findIndex(g=>g.registry===gun)],hull,gun);
  await giveShip(play,model,{gun:index});
  await play.mouseDown('right');
  try{
   await play.waitFor("flight.energy<100 && bolts.some(b=>b.who==='player')",10000);
   const start=await play.evaluate('simTime');
   await play.waitFor('simTime>='+ (start+8),30000);
  }finally{await play.mouseUp('right')}
  const sample=await play.evaluate('({reserve:flight.energy,fired:Object.keys(flight.mountFired).length,sockets:p.mounts.length})');
  assert.ok(sample.fired>=sample.sockets,hull+' mounts fired');
  if(hull==='Starflier')assert.ok(sample.reserve>62&&sample.reserve<90,'Starter reserve '+sample.reserve);
  else if(gun==='Justice Mk I')assert.ok(sample.reserve>97,'Light guns on Eagle '+sample.reserve);
  else assert.ok(sample.reserve<18,'Prototype bank reserve '+sample.reserve);
  play.note(hull+' with '+sample.sockets+' '+gun+' mounts, '+sample.reserve.toFixed(1)+'% reserve after eight seconds of firing');
  await play.shot(hull+'-'+gun.replaceAll(' ','-'));
 }
 play.assertNoErrors();
}

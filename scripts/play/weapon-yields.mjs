// Time a shield break and a hull kill with the real cockpit trigger. Each pair
// uses the same regional target fitting and range so hits remain comparable.
import assert from 'node:assert/strict';
import {clearShips,giveShip,parkTarget,placePlayer,screenOf} from './staging.mjs';

export const name='weapon-yields';
export default async function weaponYields(play){
 await play.freeFlight();
 const times=new Map();
 for(const [system,hull,opponent,gun] of [
  ['New York','Starflier','Starflier','Justice Mk I'],
  ['New York','Starflier','Starflier','Stunpulse'],
  ['New London','Crusader','Crusader','Justice Mk III'],
  ['Omicron Alpha','Eagle','Titan','Wyrm Type 2'],
 ]){
  const ids=await play.stage((system,hull,opponent,gun)=>{
   if(p.system!==system)arrive(system);
   return {hull:U.ships.findIndex(s=>s.registry===hull),opponent:U.ships.findIndex(s=>s.registry===opponent),gun:U.guns.findIndex(g=>g.registry===gun)};
  },system,hull,opponent,gun);
  assert.ok(Object.values(ids).every(i=>i>=0));
  await placePlayer(play,{pos:[37000,46000,22000],speed:0,throttle:0});
  await clearShips(play,60000);
  await giveShip(play,ids.hull,{gun:ids.gun});
  const {id}=await parkTarget(play,{ahead:420,model:ids.opponent});
  const before=await play.stage((id,model)=>{
   const e=getE(id);fitRegionalFighter(e,U.ships[model],1,0);
   e.maxShield=e.shield;e.shieldType='balanced';return {shield:e.shield,hull:e.health};
  },id,ids.opponent);
  await play.waitFor('(()=>{const q=renderer.project(getE('+id+').pos);return q.z>0&&Math.abs(q.x-.5)<.12&&Math.abs(q.y-.5)<.18})()',10000);
  const mark=await screenOf(play,id);
  assert.ok(mark.onScreen);await play.mouseMove(mark.x,mark.y);
  const start=await play.evaluate('simTime');
  await play.mouseDown('right');
  let field,kill;
  try{
   await play.waitFor('!getE('+id+') || getE('+id+').shield<=0',60000,45);
   field=await play.evaluate('simTime');
   await play.waitFor('!getE('+id+') || getE('+id+').dead',90000,45);
   kill=await play.evaluate('simTime');
  }finally{await play.mouseUp('right')}
  assert.ok(kill>=field&&field>start);
  times.set(gun,{shield:field-start,hull:kill-field,total:kill-start});
  play.note(system+' / '+hull+' / '+gun+' against '+opponent+' ('+before.shield+' shield, '+before.hull+' hull): shield down at '+(field-start).toFixed(2)+' s, destroyed at '+(kill-start).toFixed(2)+' s');
  await play.waitFor("!bolts.some(b=>b.who==='player')",12000);
 }
 const laser=times.get('Justice Mk I'),pulse=times.get('Stunpulse');
 assert.ok(pulse.shield<laser.shield/2,'Pulse bank should bring down the same field much sooner');
 assert.ok(pulse.hull>3*laser.hull,'Laser bank should remove the exposed armour much sooner');
 assert.ok(times.get('Wyrm Type 2').total>2,'A full-health frontier heavy fighter should survive the first Wyrm salvos');
 play.assertNoErrors();
}

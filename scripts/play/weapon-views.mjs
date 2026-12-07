/* Weapon and tractor visuals: fire a projectile gun and each beam family at a
   parked target with the real trigger (right mouse button, then J) in the
   cockpit, chase and look-back views, then tractor loose canisters with B and
   Shift+B in each view. Staging places the target, the gun and the canister;
   every shot and every pickup comes from a real input event.
     node scripts/play-driver.mjs --scenario scripts/play/weapon-views.mjs --output <dir> [--canvas] */
import assert from 'node:assert/strict';
import {listGuns,placePlayer,clearShips,giveShip,setCondition,spawnLoot,setTarget,parkTarget,screenOf} from './staging.mjs';
export const name='weapon-views';

const families=['Sunline I','Ionshear I','Violet Lance I','Quarry I'];
// Page-side reads only.
const combat=play=>play.stage(()=>{const t=target();return {beams:beamShots.filter(b=>!b.tractor&&simTime-b.born<b.life).length,tethers:beamShots.filter(b=>b.tractor&&simTime-b.born<b.life).length,bolts:bolts.filter(b=>b.who==='player').length,energy:Math.round(flight.energy),lastShot:Math.max(-1,...Object.values(flight.mountFired||{})),view:flight.view,rear:lookingBack(),target:t?{name:t.name,hull:Math.round(t.health),shield:Math.round(t.shield||0),dist:Math.round(dist(t.pos,flight.pos))}:null,loot:world.filter(e=>e.kind==='salvage'&&!e.dead).length,bots:p.bots,bats:p.bats,toast:document.querySelector('#toast')?.textContent||''}});
export default async function weaponViews(play){
 const cx=Math.round(play.width/2),cy=Math.round(play.height*.5);
 await play.freeFlight();
 const guns=await listGuns(play);
 const start=await play.sample('start');
 await clearShips(play,60000);
 await placePlayer(play,{speed:0,throttle:0});
 await play.hold('KeyS',1200);
 const hull=start.ship;
 const loadouts=[{label:'projectile',gun:null},...families.map(f=>({label:f,gun:guns.find(g=>g.name===f)?.id}))];
 for(const l of loadouts)if(l.label!=='projectile')assert.ok(l.gun!=null,'No gun named '+l.label);
 const views=[
  {label:'cockpit',chase:false,rear:false},
  {label:'cockpit-rear',chase:false,rear:true},
  {label:'chase',chase:true,rear:false},
  {label:'chase-rear',chase:true,rear:true}
 ];
 let n=0;
 for(const l of loadouts){
  const fitted=await giveShip(play,hull,l.gun==null?{}:{gun:l.gun});
  play.note(l.label+': mounts '+JSON.stringify(fitted.mounts));
  for(const v of views){
   await clearShips(play,60000);await setCondition(play,{hull:1,shield:1,energy:1});
   await placePlayer(play,{speed:0,throttle:0});
   await parkTarget(play,{ahead:260});
   const want=v.chase?'chase':'cockpit';
   if((await combat(play)).view!==want){await play.tap('F5');await play.wait(700)}
   assert.equal((await combat(play)).view,want,'F5 did not reach the '+want+' view');
   if(v.rear){await play.keyDown('KeyV');await play.wait(450)}
   // Put the cursor where a pilot would: on the target's bracket (dead ahead sits above screen centre in the chase view).
   const mark=v.rear?null:await screenOf(play);
   await play.mouseMove(mark?.x??cx,mark?.y??cy,{steps:6,ms:150});await play.wait(250);
   const before=await combat(play);
   await play.mouseDown('right');await play.wait(200);
   const frames=await play.sequence(String(++n).padStart(2,'0')+'-'+l.label.replace(/\s+/g,'-')+'-'+v.label,4,140);
   const during=await combat(play);
   await play.mouseUp('right');
   if(v.rear)await play.keyUp('KeyV');
   await play.wait(350);
   const after=await combat(play);
   await play.sheet(String(n).padStart(2,'0')+'-'+l.label.replace(/\s+/g,'-')+'-'+v.label+'-sheet',frames,{cols:2,width:2200});
   await play.sample(l.label+' '+v.label);
   play.note(l.label+' / '+v.label+': before '+JSON.stringify(before.target)+' during beams '+during.beams+' bolts '+during.bolts+' energy '+before.energy+'->'+during.energy+' after '+JSON.stringify(after.target));
   // Fast-recharging guns can refill the capacitor between browser samples.
   const fired=during.lastShot>before.lastShot;
   if(v.rear)play.note(l.label+' / '+v.label+': trigger held while looking back '+(fired?'FIRED':'did not fire')+'; toast "'+during.toast+'"');
   else assert.ok(fired,l.label+' / '+v.label+': no fitted mount fired');
   if(!v.rear)assert.ok(after.target&&(after.target.shield<before.target.shield||after.target.hull<before.target.hull),l.label+' / '+v.label+': the parked target took no damage');
  }
 }
 if((await combat(play)).view!=='cockpit'){await play.tap('F5');await play.wait(700)}

 // Tractor: B takes everything in range, Shift+B the selected canister only.
 await giveShip(play,hull,{});
 for(const v of views){
  for(const mode of ['B','Shift+B']){
   await clearShips(play,60000);await placePlayer(play,{speed:0,throttle:0});
   const want=v.chase?'chase':'cockpit';
   if((await combat(play)).view!==want){await play.tap('F5');await play.wait(700)}
   const can=await spawnLoot(play,{kind:mode==='B'?'bots':'bats',count:1,ahead:85,side:mode==="B"?14:-14,up:6});
   if(mode==='Shift+B')await setTarget(play,can.id);
   if(v.rear){await play.keyDown('KeyV');await play.wait(450)}
   const before=await combat(play);
   const pre=await play.sequence(String(n+1).padStart(2,'0')+'-tractor-'+mode.replace('+','-')+'-'+v.label+'-before',1,40);
   if(mode==='B')await play.tap('KeyB');else await play.chord(['ShiftLeft','KeyB'],80);
   const frames=await play.sequence(String(++n).padStart(2,'0')+'-tractor-'+mode.replace('+','-')+'-'+v.label,6,220);
   const during=await combat(play);
   if(v.rear)await play.keyUp('KeyV');
   await play.wait(900);
   const after=await combat(play);
   await play.sheet(String(n).padStart(2,'0')+'-tractor-'+mode.replace('+','-')+'-'+v.label+'-sheet',[...pre,...frames.slice(0,5)],{cols:3,width:2400});
   play.note('tractor '+mode+' / '+v.label+': canister '+can.name+' at '+can.dist+' m; loot '+before.loot+'->'+after.loot+' tethers during '+during.tethers+' bots '+before.bots+'->'+after.bots+' bats '+before.bats+'->'+after.bats+' toast "'+during.toast+'"');
   assert.ok(after.loot<before.loot,'tractor '+mode+' / '+v.label+': the canister was not recovered');
  }
 }
 if((await combat(play)).view!=='cockpit'){await play.tap('F5');await play.wait(700)}
 await clearShips(play,60000);
 await play.measureRate(2000,'after the weapon and tractor views');
 play.assertNoErrors();
}

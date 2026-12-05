/* Turret view: fit a hull that carries turrets, enter the turret view with U,
   swing the camera by keeping the real cursor on a parked target (the view turns
   at a rate set by the cursor's offset from centre, as a pilot would use it) and
   fire with the right mouse button at targets astern, abeam and ahead, with a
   projectile turret and a beam turret.
     node scripts/play-driver.mjs --scenario scripts/play/turret-view.mjs --output <dir> [--canvas] */
import assert from 'node:assert/strict';
import {listHulls,listGuns,placePlayer,clearShips,giveShip,setCondition,parkTarget,screenOf} from './staging.mjs';
export const name='turret-view';

const state=play=>play.stage(()=>{const t=target(),b=flight.direction;return {view:flight.view,yaw:+(flight.turretYaw||0).toFixed(3),pitch:+(flight.turretPitch||0).toFixed(3),energy:Math.round(flight.energy),beams:beamShots.filter(b=>!b.tractor&&simTime-b.born<b.life).length,bolts:bolts.filter(b=>b.who==='player').length,
 // Closest any live player shot's line passes to the pilot's own hull centre, and whether it started inside the hull sphere.
 target:t?{shield:Math.round(t.shield||0),hull:Math.round(t.health),dist:Math.round(dist(t.pos,flight.pos))}:null,toast:document.querySelector('#toast')?.textContent||''}});

// Keep the cursor on the target for `ms`: the turret camera turns toward it and settles with the target under the cursor.
async function track(play,ms){
 const until=Date.now()+ms;let last=null;
 while(Date.now()<until){
  const q=await screenOf(play);if(!q)break;
  // Behind the camera: push the cursor to the side the target is on so the view keeps turning.
  const x=q.z>0?Math.max(20,Math.min(play.width-20,q.x)):(q.x<play.width/2?play.width-20:20),y=q.z>0?Math.max(20,Math.min(play.height-20,q.y)):play.height/2;
  await play.mouseMove(x,y);last={x,y,z:q.z};await play.wait(50);
 }
 return last;
}

export default async function turretView(play){
 await play.freeFlight();
 const hulls=await listHulls(play),guns=await listGuns(play);
 const hull=hulls.filter(h=>h.turrets>=2).sort((a,b)=>a.weaponClass-b.weaponClass||a.id-b.id)[0];
 assert.ok(hull,'No player hull with two turrets');
 play.note('hull '+JSON.stringify(hull));
 const fits=h=>guns.filter(g=>g.turret&&g.tier<=h.weaponClass);
 const beamTurret=fits(hull).filter(g=>/Evening Lance/.test(g.name)).sort((a,b)=>b.tier-a.tier)[0];
 const boltTurret=fits(hull).filter(g=>/Watchlight|Stormguard/.test(g.name)).sort((a,b)=>b.tier-a.tier)[0]||fits(hull).find(g=>g!==beamTurret);
 assert.ok(boltTurret,'No projectile turret fits '+hull.name);
 const loadouts=[boltTurret,beamTurret].filter(Boolean);
 await clearShips(play,60000);await placePlayer(play,{speed:0,throttle:0});await play.hold('KeyS',1200);
 const spots=[{label:'astern',ahead:-300},{label:'abeam',ahead:0,side:300},{label:'ahead',ahead:300},{label:'below-ahead',ahead:220,up:-160}];
 let n=0;
 for(const turret of loadouts){
  const fitted=await giveShip(play,hull.id,{gun:'best',turret:turret.id});
  play.note('fitted '+JSON.stringify(fitted));
  assert.ok(fitted.turrets.length>=1,'Turret did not fit');
  await play.shot(String(++n).padStart(2,'0')+'-'+turret.name.replace(/\s+/g,'-')+'-fitted-flight-view');
  await play.tap('KeyU');await play.wait(900);
  const entered=await state(play);
  assert.equal(entered.view,'turret','U did not enter the turret view: '+entered.toast);
  play.note('U: '+entered.toast);
  for(const spot of spots){
   await clearShips(play,60000);await setCondition(play,{hull:1,shield:1,energy:1});await placePlayer(play,{speed:0,throttle:0});
   await parkTarget(play,spot);
   const tag=String(++n).padStart(2,'0')+'-'+turret.name.replace(/\s+/g,'-')+'-'+spot.label;
   const swing=await play.sequence(tag+'-swing',1,40);
   const aimed=await track(play,2600);
   const before=await state(play);
   await play.mouseDown('right');
   const settle=track(play,1500);
   await play.wait(250);
   const frames=await play.sequence(tag,3,170);
   const during=await state(play);
   await settle;await play.mouseUp('right');await play.wait(500);
   const after=await state(play);
   await play.sheet(tag+'-sheet',[...swing,...frames],{cols:2,width:2200});
   const hit=after.target&&(after.target.shield<before.target.shield||after.target.hull<before.target.hull);
   play.note(turret.name+' / '+spot.label+': cursor '+JSON.stringify(aimed)+' turret yaw '+before.yaw+' pitch '+before.pitch+' energy '+before.energy+'->'+after.energy+' beams '+during.beams+' bolts '+during.bolts+' target '+JSON.stringify(before.target)+' -> '+JSON.stringify(after.target)+(hit?' HIT':' no hit'));
   await play.sample(turret.name+' '+spot.label);
  }
  await play.tap('KeyU');await play.wait(700);
  const left=await state(play);
  assert.notEqual(left.view,'turret','U did not leave the turret view');
 }
 await clearShips(play,60000);
 await play.measureRate(2000,'after the turret passes');
 play.assertNoErrors();
}

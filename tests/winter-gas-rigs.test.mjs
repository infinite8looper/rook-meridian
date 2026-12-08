import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(){
 const {run}=game();
 run(`arrive('Hokkaido');p.rep[winterGasOwner]=0;renderer.card=()=>{};mountViewer=()=>{};
 const rig=()=>laneRoutePort(winterGasName(1)),choose=k=>p.ship=k?U.ships.findIndex(s=>s.mooring===k):0;`);
 return run;
}
test('the three Shiden refineries keep their translated source locations, equipment, notebook and original export counter',()=>{
 const run=setup();
 assert.ok(run(`world.filter(e=>e.winterRig).length===3&&winterGasSites.every((xyz,i)=>{
  const e=laneRoutePort(winterGasName(i+1));return e.faction===winterGasOwner&&portOwner(e.name)===winterGasOwner&&
  dist(e.pos,nativeWreckPoint('Hokkaido',xyz))<1e-6&&e.yaw===0&&e.stationGuns.length===9&&
  CommodityMarkets.stock(p.system,e.name).join()==='H-Fuel'&&CommodityMarkets.price(p.system,e.name,'H-Fuel')===Math.round(U.goods.find(g=>g.name==='H-Fuel').base*.02)
 })`));
 run(`let e=rig();flight.pos=V.add(e.pos,[0,0,500]);focusId=e.id;keyFlight('KeyO',{});
 const book=()=>p.notebook[JSON.stringify(['installation',[p.system,rig().name]])],models=[];
 notebookModel(book(),{mesh:key=>models.push(key)}).extra();`);
 assert.ok(run(`e.scanReport.weapons.length===9&&notebookNote(book()).includes('large coupling')&&
 models.includes('Winter Lotus gas refinery true')&&models.filter(x=>x==='Lens station gun').length===9`));
});
test('both freighter sizes use the named external clamps and restore their actual fuel purchase and launch',()=>{
 const run=setup();
 assert.ok(run(`choose(null);!dockingAllowed(rig())&&!queueNpcBerth({mooring:null,pos:flight.pos},rig())`));
 for(const [kind,slot] of [['medium',2],['medium',3],['medium',4],['medium',5],['large',6]]){
  run(`choose('${kind}');flight.pos=cobaltDockFrame(rig(),${slot}).exit.slice();assignCobaltBay(rig(),flight)`);
  assert.ok(run(`dockingAllowed(rig())&&cobaltBaySlot(flight,rig())===${slot}&&cobaltDockFrame(rig(),${slot}).trigger===${slot===6?2:2.5}`));
 }
 run(`let e=rig();focusId=e.id;keyFlight('F3',{});approachFrame(.2);const progress=JSON.stringify([flight.sequence.t,flight.pos,p.cobaltBay]);save();startPilot('free');`);
 assert.ok(run(`mode==='approach'&&flight.sequence.port===rig()&&JSON.stringify([flight.sequence.t,flight.pos,p.cobaltBay])===progress`));
 run(`while(mode==='approach')approachFrame(.1);const fuel=U.goods.findIndex(g=>g.name==='H-Fuel'),c=p.credits,amount=p.cargo['H-Fuel']||0;doAction('pickware:'+fuel);doAction('transact');save();startPilot('free');`);
 assert.ok(run(`mode==='station'&&p.port===rig().name&&p.cobaltBay===6&&ui.innerHTML.includes('Large freight moor')&&p.cargo['H-Fuel']===amount+1&&p.credits===c-CommodityMarkets.price(p.system,p.port,'H-Fuel')`));
 assert.ok(run(`doAction('launch');while(mode==='approach')approachFrame(.1);mode==='flight'&&!p.port&&dist(rig().pos,flight.pos)>395`));
});
test('each original turret and mooring is accessible on the live exterior, and case damage survives a cold Continue',()=>{
 const run=setup();
 const errors=run(`(()=>{const e=rig(),miss=[];for(const m of npcWeaponMounts(e)){
  const q=rift5StationGunPose(e,m),start=V.add(q.muzzle,V.mul(q.axis,5));
  const hit=weaponRayContact(start,V.mul(q.axis,-1),e,8);if(hit?.mount!==m)miss.push(m.key)}
  for(let i=2;i<=6;i++){const b=cobaltDockFrame(e,i,null),delta=V.sub(b.mount,b.entry);
   if(berthSurface(e,b.entry,V.unit(delta),V.len(delta)-b.trigger))miss.push('clamp '+i)}
  return miss.join(',')})()`);
 assert.equal(errors,'');
 run(`let e=rig();const m=npcWeaponMounts(e)[5];const q=rift5StationGunPose(e,m),start=V.add(q.muzzle,V.mul(q.axis,5)),
 end=V.sub(q.muzzle,V.mul(q.axis,2)),shot={who:'player',vel:V.mul(q.axis,-1000),pos:start,age:0,ttl:1,damage:31,shieldDamage:0};
 const hit=projectileImpact(shot,start,end);resolveProjectileContact(shot,hit);save();startPilot('free');`);
 assert.ok(run(`hit.mount===m&&rig().fittingHealth.t5===npcFittingStrength(m)-31&&isHostile(rig())`));
});
test('each of the nine live mounts can fire a clear outward salvo from the surveyed hull',()=>{
 const run=setup();const bores=JSON.parse(run(`(()=>{
  Math.random=()=>.5;const port=rig(),fired=[];port.aggressed=true;flight.vel=[0,0,0];
  for(const m of npcWeaponMounts(port)){
   bolts=[];delete port.riftGunState;port.iceGunScan=0;
   const pose=rift5StationGunPose(port,m),away=V.unit(V.add(pose.axis,V.mul(pose.base[1],.42)));
   flight.pos=V.add(pose.muzzle,V.mul(away,430));
   for(let i=0;i<68;i++)updateRift5StationGuns(port,.1);
   const b=bolts.find(b=>b.mount===m.key&&b.source===port.id);
   if(b)fired.push([m.key,Math.round(V.len(b.vel)),b.ttl,b.damage]);
  }return JSON.stringify(fired)})()`));
 assert.deepEqual(bores.map(b=>b[0]),Array.from({length:9},(_,i)=>'t'+i));
 assert.ok(bores.every(b=>b[1]===1000&&b[2]===1.2&&b[3]===39.525));
});
test('an old airborne save inside the future tower keeps its former chart until the next visit',()=>{
 const run=setup();run(`flight.pos=rig().pos.slice();save();const old=readStore(slotKey('free'),null);delete old.winterGasSurvey;
 localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free');const before=world.filter(e=>e.winterRig).length;
 arrive('New Tokyo');arrive('Hokkaido');`);
 assert.equal(run('before'),0);assert.equal(run('world.filter(e=>e.winterRig).length'),3);
});

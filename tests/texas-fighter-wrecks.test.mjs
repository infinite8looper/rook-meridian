import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const manifests=[
 ['Winchester Mk I','Winchester Mk I','Gunslinger Mk I Turret','launcher/Catapult:1','launcher/Catapult:10','launcher/Catapult:1','launcher/Catapult:10','countermeasure/spangle:1','countermeasure/spangle:20'],
 ['Usiel','Usiel','Vengeance Turret','Diamonds:20','launcher/Wasp:1','launcher/Wasp:5','mine/mooring:1','mine/mooring:5','countermeasure/spangle:1','countermeasure/spangle:20']
];
function pilot(){
 const {run}=game();run(`arrive('Texas');
 const wreck=n=>world.find(q=>q.kind==='wreck'&&q.outerWreck&&q.burialSerial===n);
 const loose=(n,i)=>world.find(q=>q.kind==='salvage'&&!q.dead&&q.burialSerial===n&&q.burialSlot===i);
 const lots=w=>dawnManifest(w).map(l=>{if(l.index!=null)return U.guns[l.index].registry;
   const item=cartridges.get(l.cartridge),key=item?.type==='launcher'?'launcher/'+item.spec.registry:l.cartridge;
   return (key||l.name)+':'+l.count});
 const strike=(n,damage)=>resolveProjectileContact({who:'player',damage,weaponKind:'laser'},{entity:wreck(n),point:wreck(n).pos});
 const read=code=>JSON.stringify(code);`);return run;
}

test('the two Texas fighters retain their wings, source attitudes, mounted hardware and native stores',()=>{
 const run=pilot();
 assert.deepEqual(JSON.parse(run('read([lots(wreck(1)),lots(wreck(2))])')),manifests);
 const result=JSON.parse(run(`read([1,2].map(n=>{
  const w=wreck(n),intact=shipMesh(w.model),cut=wreckContactMesh(w),whole=contactTree(intact),damaged=contactTree(cut);
  const direction=[0,0,1];let through=0;
  for(let x=whole.lo[0];x<whole.hi[0];x+=.04)for(let y=whole.lo[1];y<whole.hi[1];y+=.025){
   const start=[x,y,whole.lo[2]-.1];
   if(meshContact(intact,start,direction)&&!meshContact(cut,start,direction))through++;
  }
  const racks=dawnManifest(w).filter(l=>l.socket).map(l=>wreckOrdnanceFrame(w,V.basis(w.yaw,w.pitch,w.roll),l));
  return [w.name,Models.names[w.model],w.pos,V.basis(w.yaw,w.pitch,w.roll)[2],through,
   whole.lo[0]===damaged.lo[0]&&whole.hi[0]===damaged.hi[0],racks.length,new Set(racks.map(r=>r.pos.join())).size,
   environmentAt(w.pos).radiation>0];
 }))`));
 for(const [i,[name,model,pos,nose,rays,wings,seats,distinct,radiation]] of result.entries()){
  assert.equal(name,['Last Writ','Glass Dividend'][i]);assert.equal(model,['Piranha','Bloodhound'][i]);
  assert.deepEqual(pos,[[-40071,-500,-32779],[-32268,-500,-45867]][i]);
  const [x,y,z]=(i?[0,0,0]:[-27,45,9]).map(d=>d*Math.PI/180);
  const expected=[-Math.cos(z)*Math.sin(y)*Math.cos(x)-Math.sin(z)*Math.sin(x),Math.cos(z)*Math.sin(x)-Math.sin(z)*Math.sin(y)*Math.cos(x),-Math.cos(y)*Math.cos(x)];
  assert.ok(nose.every((axis,j)=>Math.abs(axis-expected[j])<1e-12));assert.ok(rays>20);
  assert.ok(wings&&radiation);assert.equal(seats,3);assert.equal(distinct,3);
 }
});

test('the cumulative fuse, two Catapult racks and a partly recovered diamond case survive separate tractor saves',()=>{
 const run=pilot();
 run(`strike(1,.7);save();startPilot('free');const pre=graveState(wreck(1)).fuseDamage;strike(1,.8);
  const selector=(n,i)=>{const e=loose(n,i);flight.pos=V.add(e.pos,[0,40,360]);flight.vel=[0,0,0];
   flight.throttle=flight.speed=0;focusId=e.id;keyFlight('KeyB',{shiftKey:true})};
  const cartridge='launcher/'+U.secondaries.findIndex(s=>s.registry==='Catapult'),item=cartridges.get(cartridge);
  const initial=p.launcherOwned.filter(k=>k===item.index).length;
  selector(1,3);updateFlight(.2);const pos=loose(1,3).pos.slice(),haul=loose(1,3).tractor.haul;save();startPilot('free');
  const same=dist(loose(1,3).pos,pos)===0&&loose(1,3).tractor.haul===haul;
  updateSalvageTractor(2);save();startPilot('free');const second=!!loose(1,5)&&!loose(1,3);
  selector(1,5);updateSalvageTractor(2);writeRounds(item,roundLimit-5);selector(1,4);updateSalvageTractor(2);
  strike(2,1.5);p.cargo={Water:holdSize()-3};selector(2,3);updateSalvageTractor(2);
  save();startPilot('free');`);
 assert.ok(run('pre===.7&&same&&second&&p.launcherOwned.filter(k=>k===item.index).length===initial+2'));
 assert.ok(run("roundsAboard(item)===roundLimit&&loose(1,4).name.endsWith('× 5')&&loose(1,6).name.endsWith('× 10')"));
 assert.ok(run("p.cargo.Diamonds===3&&loose(2,3).name==='Diamonds × 17'&&!!loose(2,0)&&!!loose(2,9)"));
});

test('an old airborne Cinder Reach pilot keeps its solar layout and independent relic until a fresh visit',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=10;Object.assign(p,{system:'Texas',port:null,texasLaneSurvey:1,texasWorldSurvey:1,loc:{pos:[-30000,90,5000]}});spawnLocal(true);enterFlight();
 const oldRelic=world.find(e=>e.artifact).pos.slice(),oldRing=laneRoutePort('Houston').pos.slice();
 const before=!world.some(e=>e.outerWreck);save();startPilot('classic');const old=flight.pos.slice();
 const left=!world.some(e=>e.outerWreck)&&dist(world.find(e=>e.artifact).pos,oldRelic)===0;
 arrive('Bering');arrive('Texas');save();startPilot('classic');`);
 assert.ok(run("before&&left&&dist(old,[-30000,90,5000])===0&&p.outerWreckSurveys.Texas===2"));
 assert.ok(run("world.filter(e=>e.outerWreck&&e.kind==='wreck').length===3&&world.filter(e=>e.artifact).length===1&&dist(laneRoutePort('Houston').pos,oldRing)===0"));
});

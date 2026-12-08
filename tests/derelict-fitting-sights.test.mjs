import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the four equipped Castaways share the mounted mine shoe, preserve the selected socket and eject only their original stores',()=>{
 const storage=new Map(),run=game({storage}).run;
 run(`arrive('Omicron Alpha');const ships=world.filter(e=>e.kind==='wreck'&&e.burialSerial<=23);
 const fitted=ships.filter(e=>wreckSelectableFittings(e).length);
 const views=e=>{const draws=[];drawWreckFittings(e,{cam:{eye:e.pos},mesh:(key,build,pos,size,axes)=>draws.push({key,pos,mesh:build(),size,axes})},V.basis(e.yaw,e.pitch,e.roll));return draws};
 const close=w=>{flight.pos=V.add(w.pos,[0,0,-90]);focusId=w.id;updateEnvironment(0);updateDiscoveries()};
 const w=fitted[0];close(w);
 for(const e of fitted){
  const rows=wreckSelectableFittings(e),b=V.basis(e.yaw,e.pitch,e.roll),m=rows.find(r=>r.lot?.socket==='mine'),rack=wreckOrdnanceFrame(e,b,m.lot);
  if(rows.length!==3||rows.some(r=>r.rack)||wreckContactMesh(e)!==Models.strippedFighter(e.model,'wings')||!views(e).some(x=>x.mesh===rack.model()&&dist(x.pos,wreckFittingPosition(e,m))<1e-8))throw Error(e.name);
  const from=V.add(rack.pos,V.mul(rack.normal,10)),axis=V.mul(rack.normal,-1);
  const hit=weaponRayContact(from,axis,e,11),caseHit=orientedMeshContact(rack.model(),rack.pos,rack.axes,rack.size,from,axis,11);
  if(!hit||!caseHit||Math.abs(hit.distance-caseHit.distance)>1e-6)throw Error('missed mine casing '+e.name);
 }
 keyFlight('Semicolon',{});save();`);
 assert.deepEqual(Array.from(run('fitted.map(e=>e.burialSerial)')),[16,17,18,23]);
 const cold=game({storage}).run;cold(`doAction('slot:free');const wreck=target(),tracked=wreck.trackedGun;observeContact(wreck,'Direct sighting');openDawnStores(wreck,wreck.pos)`);
 assert.equal(cold("tracked==='wreck-socket-1'&&!wreck.trackedGun&&wreckSelectableFittings(wreck).length===0"),true);
 assert.deepEqual(Array.from(cold("world.filter(e=>e.kind==='salvage'&&e.burialSerial===16).map(e=>e.lotKind||'gun')")),['gun','dropper','mines','warheads']);
});

for(const [system,name,total] of [['Tau-23','Milk Run',4],['Omega-7','Aster Chain',4],['Galileo','Night Dispensary',2],['Hokkaido','Thomas Morrel',4],['Texas','Switch Tender',2],['Kepler','Kiln Ledger',2],['Kepler','Long Spool',4]]){
 test(name+' exposes each attached freight shell to its own sight without disclosing the hold',()=>{
  const run=game().run;
  run(`arrive(${JSON.stringify(system)});const w=world.find(e=>e.name===${JSON.stringify(name)}),axes=V.basis(w.yaw,w.pitch,w.roll);
  const rows=wreckSelectableFittings(w).filter(r=>r.bay!==undefined);
  const draw=()=>{const parts=[];drawWreckFittings(w,{cam:{eye:w.pos},mesh:(key,build,pos)=>{if(key.includes('pod'))parts.push(pos)}},axes);return parts};
  const before=draw(),sights=rows.map(row=>wreckFittingPosition(w,row));
  const match=rows.every((row,i)=>row.label==='Freight pod '+(i+1)&&row.name==='Sealed freight pod'&&!row.lot&&dist(sights[i],before[i])<1e-8);
  const exposed=rows.map((row,i)=>{
   const center=sights[i],mesh=freightCaseMesh({...w,trainBay:row.bay,trainPaint:wreckSurveySite(w).trainPaint});
   for(const normal of [...axes,...axes.map(a=>V.mul(a,-1))]){
    const origin=V.add(center,V.mul(normal,w.r+50)),axis=V.mul(normal,-1);
    const pod=orientedMeshContact(mesh,center,axes,w.scale,origin,axis,w.r+100);
    const whole=weaponRayContact(origin,axis,w,w.r+100);
    if(pod&&whole&&Math.abs(pod.distance-whole.distance)<.02)return true;
   }
   return false;
  });
  openDawnStores(w,w.pos);const released=world.filter(e=>e.kind==='salvage'&&e.burialSerial===w.burialSerial&&e.trainBay!==undefined);
  const agree=rows.every((row,i)=>dist(released.find(q=>q.trainBay===row.bay).pos,sights[i])<1e-8);`);
  if(system==='Omega-7'){run('updateEnvironment(.2)');assert.equal(run('graveState(w).bayReleaseAge'),.2)}
  assert.equal(run('rows.length'),total);assert.ok(run('exposed.every(Boolean)&&match&&agree&&!draw().length&&!wreckSelectableFittings(w).some(r=>r.bay!==undefined)'));
 });
}

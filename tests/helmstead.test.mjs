import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function returnFlight(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,zone21Survey:1,prisonSurvey:1,hearthSurvey:1,vigilSurvey:1,iversAboard:true,striderFell:true,downriverBoats:{escaped:[],lost:[]}});
 p.mission={source:'story',index:10,step:9,system:p.system,rescueRevision:1,prisonWing:{kade:{},ward:{}},ferryOrigin:'Texas'};
 spawnLocal();enterFlight();flight.pos=V.add(rescueGate().pos,[0,225,150]);updateFlight(.02);
 const flag=()=>expeditionShip('helmstead'),resume=()=>{save();startPilot('classic')};
 const pose=m=>cedarGunPose(flag(),m),mounts=helmsteadLayout.mounts;
 // Reach the interior of the largest physical barrel, 3.1 metres behind its aperture.
 const ray=m=>{const a=pose(m);return weaponRayContact(V.add(a.muzzle,V.mul(a.axis,3)),V.mul(a.axis,-1),flag(),7)};
 const sight=()=>{flight.pos=V.add(flag().pos,[0,180,20]);focusId=flag().id;keyFlight('KeyO',{})};`);
 return run;
}
test('the surveyed Helmstead uses the M11 hull, attitude, ten physical sockets and two single flak tubes',()=>{
 const r=returnFlight();
 r(`sight();const tree=contactTree(vesselHullMesh(flag())),dims=V.sub(tree.hi,tree.lo),actual=V.basis(flag().yaw,flag().pitch,flag().roll);
 const original=surveyFormation(recoveryCapitals[0][2],recoveryCapitals[0][3].map(n=>n/Math.hypot(...recoveryCapitals[0][3])));
 const errors=mounts.map(m=>dist(pose(m).anchor,original.position(m.origin)));
 const hit=mounts.map(m=>ray(m)?.mount?.key);const report=flag().scanReport;`);
 assert.ok(r("dims.every((d,i)=>Math.abs(d-[97.699,118.418,496.167][i])<.35)&&Math.max(...errors)<1e-7"),r('JSON.stringify([dims,errors])'));
 assert.deepEqual([...r('hit')],[...r('mounts.map(m=>m.key)')]);
 assert.deepEqual([...r('mounts.map(m=>pose(m).muzzles.length)')],[1,1,1,2,2,1,1,2,2,2]);
 assert.ok(r("report.weapons.length===10&&report.ship==='Liberty dreadnought'&&report.capacitor===null&&!flag().shield"));
});
test('each physical turret can engage and the tracked condition, flak flight and owner continue exactly',()=>{
 const r=returnFlight();
 r(`const emitted=new Set();let round;
 const fire=launchBolt;launchBolt=(pos,vel,shot)=>{if(shot.recoveryGun){emitted.add(shot.mount);if(shot.warhead)round=shot}return fire(pos,vel,shot)};
 for(const m of mounts){
  const g=pose(m);flight.pos=V.add(g.muzzle,V.add(V.mul(g.base[2],470),V.mul(g.base[1],300)));
  for(let n=0;n<130;n++){updateRecoveryCapitalGuns(flag(),flight,.04);if(emitted.has(m.key))break}
 }
 const ids=[...emitted];const physical=ray(mounts[0]);resolveProjectileContact({who:'player',damage:12,shieldDamage:0,weaponKind:'laser'},{entity:flag(),point:pose(mounts[0]).muzzle,...physical});
 sight();doAction('trackgun:'+flag().id+':l403');const condition=flag().fittingHealth[mounts[0].key];const savedRound=bolts.find(b=>b.recoveryGun&&b.warhead);savedRound.age=.16;savedRound.pos=V.add(savedRound.pos,V.mul(savedRound.vel,.16));
 const flightSample=b=>JSON.stringify([b.mount,b.age,b.vel,b.pos,b.warhead.range,b.victimRole,b.track]);const sample=flightSample(savedRound);resume();
 const after=bolts.find(b=>b.recoveryGun&&b.warhead&&b.age===.16);`);
 assert.equal(r('ids.length'),10,r('JSON.stringify(ids)'));assert.ok(r("flag().trackedGun==='l403'&&condition===708&&flag().fittingHealth.l101===condition&&after.source===flag().id&&flightSample(after)===sample"));
});
test('a previous shield-bearing save keeps its remaining protection, mission landmark and original actor roster',()=>{
 const r=returnFlight();r(`flag().shield=23;flag().health=701;flag().yaw=.62;flag().roll=.07;const before=expeditionShips().map(e=>e.expeditionRole).sort().join();const location=flag().pos.slice();resume();`);
 assert.ok(r("flag().shield===23&&flag().health===701&&flag().yaw===.62&&flag().roll===.07&&flag().helmstead&&dist(location,flag().pos)===0&&expeditionShips().map(e=>e.expeditionRole).sort().join()===before"));
});

test('the forward windows follow both tapered flanks without floating or disappearing under the armour',()=>{
 const r=returnFlight();
 r(`const hull=vesselHullMesh(flag()),lit=[0,0],bridge=[0,0],blocked=[],unsupported=[];
 for(let i=0;i<hull.e.length;i+=3){
  if(hull.e[i]<.2)continue;
  const at=j=>hull.p.slice(3*(i+j),3*(i+j)+3);
  const point=V.mul(V.add(at(0),V.add(at(1),at(2))),1/3),normal=hull.n.slice(3*i,3*i+3);
  const [x,y,z]=point;
  if(y>40&&y<57&&normal[2]>.99)bridge[y>50?1:0]++;
  if(z<0||Math.abs(y)>15)continue;
  if(z>196)lit[x<0?0:1]++;
  if(!meshContact(hull,V.sub(point,V.mul(normal,.004)),V.mul(normal,-1),.2))unsupported.push(point);
  if(meshContact(hull,V.add(point,V.mul(normal,.001)),normal,2))blocked.push(point);
 }`);
 assert.ok(r('lit.every(n=>n>20)&&bridge.every(n=>n>8)'));
 assert.equal(r('unsupported.length'),0,r('JSON.stringify(unsupported.slice(0,3))'));
 assert.equal(r('blocked.length'),0,r('JSON.stringify(blocked.slice(0,3))'));
});

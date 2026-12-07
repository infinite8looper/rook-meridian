import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function flightUnderFire(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,zone21Survey:1,prisonSurvey:1,hearthSurvey:1,vigilSurvey:1,iversAboard:true,striderFell:true,downriverBoats:{escaped:[],lost:[]}});
 p.mission={source:'story',index:10,step:9,system:p.system,rescueRevision:1,prisonWing:{kade:{},ward:{}},ferryOrigin:'Texas'};
 spawnLocal();enterFlight();flight.pos=V.add(rescueGate().pos,[0,225,150]);updateRescueFlight(.01);const r=()=>expeditionState().prisonReturn,role='recoveryCruiser0',victim=()=>expeditionShip(role);
 r().clock=36;r().mouthAt=1;r().revealAt=5;bringCarrierToMeridian();
 const shard=()=>world.filter(e=>e.cruiserFragment&&!e.dead);
 const snapshot=()=>JSON.stringify(shard().map(e=>[e.name,e.pos,e.vel,e.fragmentAxes,e.cruiserFragment.life]).sort());
 const again=()=>{save();startPilot('classic')};
 const hit=id=>carrierHullStrike(expeditionShip(id),{source:laneRoutePort(ferryName).id},expeditionShip(id).pos);
 const advance=age=>{const s=expeditionState(),prev=r().clock;r().clock=36+age;syncRecoveryDebris(s);
  for(const [id,t] of Object.entries(r().breaches||{})){const e=expeditionShip(id);if(e)updateRecoveryBreach(s,e,r().clock-t,r().clock-prev)}};
 const attached=()=>{const ids=[];if(victim())visitRecoveryHull(victim(),k=>ids.push(k));return ids};`);
 return run;
}
test('both sides of every burn boundary transfer their real mesh from the live ship into a separate drifting body exactly once',()=>{
 const run=flightUnderFire();run('hit(role)');
 for(const [time,name] of [[.10,'engine 02'],[1.55,'engine 03'],[2.15,'engine 01'],[2.30,'engine 04'],[4.95,'bow']]){
  run(`advance(${time}-.0001)`);assert.ok(run(`attached().includes('${name}')&&!shard().some(e=>e.cruiserFragment.part==='${name}')`));
  run(`advance(${time});syncRecoveryDebris(expeditionState())`);
  assert.ok(run(`!attached().includes('${name}')&&shard().filter(e=>e.cruiserFragment.part==='${name}').length===1`));
 }
 assert.ok(run(`attached().join()==='root'&&shard().filter(e=>e.cruiserFragment.part!=='bow').every(e=>dist(e.cruiserFragment.origin,e.pos)>12)`));
 run('advance(5);const before=snapshot();again()');
 assert.ok(run('!victim()&&!!expeditionShip("recoveryCruiser1")&&before===snapshot()&&shard().length===5'));
});
test('detached surfaces stop incoming fire, leave no loot or kill credit, and individually disappear on their saved deadlines',()=>{
 const run=flightUnderFire();run(`for(const [id] of recoveryCapitals.slice(1))hit(id);advance(6);const all=shard().length;
 const part=shard().find(e=>e.cruiserFragment.part==='bow'),axis=part.fragmentAxes[0];
 const hoop=V.add(part.pos,V.mul(part.fragmentAxes[2],12.24)),start=V.add(hoop,V.mul(axis,-30)),finish=V.add(hoop,V.mul(axis,30));
 const b={who:'player',damage:10000,vel:V.mul(axis,600)},impact=projectileImpact(b,start,finish);
 const money=p.credits,kills=p.kills,loot=world.filter(e=>e.kind==='salvage').length;
 if(impact)resolveProjectileContact(b,impact);
 const unchanged=money===p.credits&&kills===p.kills&&loot===world.filter(e=>e.kind==='salvage').length;
 const deadlines=shard().map(e=>e.cruiserFragment.born-36+e.cruiserFragment.life).sort((a,b)=>a-b);
 advance(deadlines[0]+.001);const before=snapshot();again();const resumed=before===snapshot();advance(187);`);
 assert.ok(run('all===15&&impact?.entity===part&&unchanged&&deadlines[0]>90&&deadlines.at(-1)<185&&resumed&&shard().length===0'));
});
test('a crossing at the former bow stops on its plate before release and passes through its empty seat afterwards',()=>{
 const run=flightUnderFire();run(`const cruiser=victim(),axes=V.basis(cruiser.yaw,cruiser.pitch,cruiser.roll);
 const lateral=axes[0],from=mountToWorld([-32,-4.8441,87.613],cruiser.pos,axes,1),range=2*cruiser.scale;
 cruiser.shield=0;hit(role);advance(4.949);
 const attachedHit=weaponRayContact(from,lateral,cruiser,range);
 advance(4.951);const missingHit=weaponRayContact(from,lateral,cruiser,range);
 const bow=shard().find(e=>e.cruiserFragment.part==='bow'),transferred=weaponRayContact(from,lateral,bow,range);
 advance(6.5);const old=bow.pos.slice();flight.pos=V.add(old,V.mul(bow.fragmentAxes[0],-40));const to=V.add(old,V.mul(bow.fragmentAxes[0],40));
 const crash=movingVesselHit(bow,flight.pos,to,V.mul(bow.vel,.1));
 const aged=shard().map(e=>[e.cruiserFragment.role,e.cruiserFragment.part,dist(e.pos,e.cruiserFragment.origin)]);
 `);
 assert.ok(run('attachedHit&&missingHit===null&&transferred&&Math.abs(attachedHit.distance-transferred.distance)<.03'));
 assert.ok(run('crash&&crash.hit.distance>10&&crash.hit.distance<60&&aged.every(row=>row[2]>0)'));
});
test('a previous-format save with only its breach clock recovers the spent cruiser’s active pieces without reviving its root',()=>{
 const run=flightUnderFire();run(`hit(role);advance(12);const live=snapshot();delete r().fragments;again();
 const migrated=snapshot(),missing=!victim(),correct=shard().length===5&&live===migrated;
 advance(200);delete r().fragments;again();`);
 assert.ok(run('correct&&missing&&!victim()&&!shard().length'));
});
test('each detached nozzle loses its idle drive while four navigation lights stay with the ship and both bow headlights leave with the nose',()=>{
 const run=flightUnderFire();run(`const jets=[],lights=[],rdr={cam:{eye:victim().pos,basis:V.basis()},gl:true,canvas:{height:900},lens:[1,1],project(){return {z:80}},jets,mesh(){},glow(pos,color){lights.push(color)}};
 const measure=()=>{jets.length=0;lights.length=0;drawRecoveryHull(victim(),rdr,2);return [jets.length,lights.filter(c=>typeof c==='string').length]};
 const sequence=[measure()];hit(role);
 for(const seconds of [.101,1.551,2.151,2.301,4.96]){advance(seconds);sequence.push(measure())}`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(sequence)')),[[4,6],[3,6],[2,6],[1,6],[0,6],[0,4]]);
});
test('a flying ship transfers momentum to a separated part, and Continue keeps its deflected course and original expiry',()=>{
 const run=flightUnderFire();run(`hit(role);advance(10);const bow=shard().find(e=>e.cruiserFragment.part==='bow');
 const axis=bow.fragmentAxes[0],start=V.add(bow.pos,V.mul(axis,-36)),end=V.add(bow.pos,V.mul(axis,36));
 flight.pos=end.slice();flight.vel=V.mul(axis,144);flight.direction=V.basis();
 const v0=bow.vel.slice(),old=bow.pos.slice(),deadline=bow.cruiserFragment.born+bow.cruiserFragment.life;
 resolveMovingTraffic([[bow,old]],start,.5);
 const changed=dist(bow.vel,v0)>1&&dist(bow.pos,old)>1,state=JSON.stringify([bow.pos,bow.vel,bow.fragmentAxes]);
 again();const resumed=shard().find(e=>e.cruiserFragment.part==='bow');
 const same=JSON.stringify([resumed.pos,resumed.vel,resumed.fragmentAxes])===state;
 advance(10.5);const flightContinues=dist(resumed.pos,resumed.cruiserFragment.origin)>1;`);
 assert.ok(run('changed&&same&&flightContinues&&resumed.cruiserFragment.born+resumed.cruiserFragment.life===deadline'));
});

test('the three fitted cruisers have the measured dimensions, a clear axial bore and their eight independently hittable source sockets',()=>{
 const run=flightUnderFire();
 const rows=JSON.parse(run(`JSON.stringify(recoveryCapitals.slice(1).map(([role])=>{
  const e=expeditionShip(role),tree=contactTree(vesselHullMesh(e)),axes=V.basis(e.yaw,e.pitch,e.roll);
  return {size:tree.hi.map((x,i)=>(x-tree.lo[i])*e.scale),shield:e.shield,seats:cedarBatteryMounts(e).map(m=>{
   const q=cedarGunPose(e,m),hit=weaponRayContact(V.add(q.muzzle,V.mul(q.axis,12)),V.mul(q.axis,-1),e,15);
   return [m.key,q.muzzles.length,hit?.mount?.key,dist(q.anchor,mountToWorld(recoveryLocal(m.origin),e.pos,axes,1))];
  }),spine:(()=>{const q=cedarGunPose(e,cedarBatteryMounts(e)[0]);return !!orientedMeshContact(vesselHullMesh(e),e.pos,axes,e.scale,q.muzzle,q.axis,190)})()};
 }))`));
 for(const row of rows){
  assert.ok(row.size.every((n,i)=>Math.abs(n-[36.05,38.27,193.37][i])<.01));
  assert.equal(row.shield,0);assert.equal(row.spine,false);
  assert.deepEqual(row.seats.map(r=>r[1]),[1,2,2,1,1,2,2,2]);
  assert.ok(row.seats.every(([key,count,hit,error])=>key===hit&&error<.00001));
 }
});

test('damage to one twin case, course and the lock of an accelerating round survive Continue',()=>{
 const run=flightUnderFire();
 run(`const e=victim(),m=recoveryCruiserLayout.mounts.find(q=>q.key==='l503'),pose=cedarGunPose(e,m),
 wing=expeditionShip('ward'),bearing=V.unit(V.add(pose.base[2],pose.base[1]));
 wing.pos=V.add(pose.muzzle,V.mul(bearing,620));wing.vel=[0,0,0];e.vel=[0,0,0];
 const twin=recoveryCruiserLayout.mounts[1],tip=cedarGunPose(e,twin),shot={who:'player',damage:50,vel:V.mul(tip.axis,-600)},
 hitCase=projectileImpact(shot,V.add(tip.muzzle,V.mul(tip.axis,10)),V.add(tip.muzzle,V.mul(tip.axis,-2)));
 resolveProjectileContact(shot,hitCase);
 let missile;for(let i=0;i<900&&!missile;i++){updateRecoveryCapitalGuns(e,wing,1/60);missile=bolts.find(b=>b.recoveryGun&&b.mount===m.key)}
 if(!missile)throw Error('The exposed launcher never fired');
 updateProjectile(missile,.05,flight.pos);const savedRound=JSON.stringify([missile.pos,missile.vel,missile.age,missile.track]);
 const before=e.fittingHealth[twin.key],savedAims=JSON.stringify(e.cedarGunStates);again();
 const restored=bolts.find(b=>b.recoveryGun&&b.mount===m.key),againOwner=victim();`);
 assert.ok(run(`hitCase.entity===e&&hitCase.mount?.key===twin.key&&before>0&&againOwner.fittingHealth.l501===before&&
  againOwner.fittingHealth.l502==null&&savedAims===JSON.stringify(againOwner.cedarGunStates)`));
 assert.ok(run(`restored&&restored.source===againOwner.id&&restored.victim===expeditionShip('ward').id&&restored.warhead===m.spec&&
  restored.track===2.90333&&savedRound===JSON.stringify([restored.pos,restored.vel,restored.age,restored.track])`));
 run(`const previousRole=e.expeditionRole,preDeath=JSON.stringify([restored.pos,restored.vel,restored.age]);
 hit(previousRole);advance(5.01);again();
 const tail=bolts.find(b=>b.recoveryGun&&b.mount===m.key);
 const hasLock=tail?.victim===expeditionShip('ward').id&&tail?.track===2.90333;
 const victimRole=tail?.victimRole;const ward=expeditionShip(victimRole);
 if(ward){ward.dead=true;expeditionState().lost.push(victimRole)}
 again();const orphan=bolts.find(b=>b.recoveryGun&&b.mount===m.key);`);
 assert.ok(run(`!victim()&&tail?.warhead===m.spec&&hasLock&&preDeath===JSON.stringify([tail.pos,tail.vel,tail.age])&&orphan&&orphan.track===0&&orphan.victim==null`));
});

test('an already detached part in a prior pilot keeps its earlier mesh and recorded trajectory',()=>{
 const run=flightUnderFire();run(`hit(role);advance(5.5);
 const old=r().fragments[role].bow;delete old.nativeHull;old.origin=V.add(flight.pos,[29,15,85]);old.velocity=[34,12,-1];
 const pose=e=>JSON.stringify([e.pos,e.vel,e.fragmentAxes,e.cruiserFragment.life]);
 again();const q=shard().find(x=>x.cruiserFragment.part==='bow'),state=pose(q),bound=contactTree(Models.recoverySection(recoveryFragmentModel(q.cruiserFragment)));
 again();const restored=shard().find(x=>x.cruiserFragment.part==='bow');`);
 assert.ok(run("recoveryFragmentModel(restored.cruiserFragment)==='legacy bow'&&q.r===32*bound.radius&&pose(restored)===state&&!victim()"));
});

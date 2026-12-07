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
 const start=V.add(part.pos,V.mul(axis,-30)),finish=V.add(part.pos,V.mul(axis,30));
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
 const lateral=axes[0],from=mountToWorld([-1,0,1.95],cruiser.pos,axes,cruiser.scale),range=2*cruiser.scale;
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
test('each detached nozzle loses its idle drive while both navigation lamps follow the surviving bridge',()=>{
 const run=flightUnderFire();run(`const jets=[],lights=[],rdr={cam:{eye:victim().pos,basis:V.basis()},gl:true,canvas:{height:900},lens:[1,1],project(){return {z:80}},jets,mesh(){},glow(pos,color){lights.push(color)}};
 const measure=()=>{jets.length=0;lights.length=0;drawRecoveryHull(victim(),rdr,2);return [jets.length,lights.filter(c=>typeof c==='string').length]};
 const sequence=[measure()];hit(role);
 for(const seconds of [.101,1.551,2.151,2.301]){advance(seconds);sequence.push(measure())}`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(sequence)')),[[4,2],[3,2],[2,2],[1,2],[0,2]]);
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

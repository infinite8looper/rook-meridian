import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function start(){
 const run=game();
 run(`p=newPilot('register');p.chapter=4;p.system=Story[4].system;p.port=null;
 spawnLocal();enterFlight();startMission('story',4);advanceScene(true);
 const tender=()=>world.find(e=>e.reliefFreighter&&!e.dead);
 const recorder=()=>world.find(e=>e.routeRecorder&&!e.dead);
 const raider=()=>world.find(e=>e.registerRaider&&!e.dead);
 const restore=()=>{
  snapshotRegisterCrossing();p.mission=JSON.parse(JSON.stringify(p.mission));buildStage(false,true);
 };
 const tones=[];sound=name=>tones.push(name);
 const complete=()=>advanceReliefFreighter(tender(),50,fareDuration-tender().progress);`);
 return run;
}

test('freighter and raider keep their damage, positions and relative motion on a curved crossing',()=>{
 const r=start();
 assert.ok(r('tender()===obj()&&raider()&&recorder()'));
 r(`const first=recorder().pos.slice(),origin=tender().pos.slice(),axis=tender().axis.slice();
 interact(recorder());advanceReliefFreighter(tender(),501,2)`);
 assert.ok(r('!flight.auto&&tender().progress===0&&tones.length===0'));
 r(`advanceReliefFreighter(tender(),70,18);tender().health=63;raider().shield=0;raider().health=21;focusId=raider().id;
 const point=tender().pos.slice(),attack=raider().pos.slice();restore()`);
 assert.ok(r('dist(point,tender().pos)<.001&&dist(attack,raider().pos)<.001&&dist(first,recorder().pos)<.001'));
 assert.ok(r('target()===raider()&&obj()===tender()&&tender().progress===18&&tender().health===63&&raider().health===21&&raider().shield===0'));
 assert.ok(r('V.dot(axis,tender().axis)<.95&&dist(origin,point)>600'));
 r(`advanceReliefFreighter(tender(),90,24);withdrawFareRaider(raider(),tender(),.1);
 const fix=p.mission.fareRoute.exit.slice();restore();withdrawFareRaider(raider(),tender(),.1)`);
 assert.equal(r('dist(fix,p.mission.fareRoute.exit)'),0);
 r('complete();restore()');
 assert.ok(r('recorder()===obj()&&tender().fareBerthed&&tender().health===63&&dist(first,recorder().pos)<.001'));
});

test('the recorder can be read only once and a saved scan never winds the strikers back',()=>{
 const r=start();
 r(`complete();readRouteRecorder(recorder());const before=step().kind;
 flight.pos=V.add(recorder().pos,[0,0,-70]);interact(recorder());
 updateFlight(.1);const age=p.mission.fareRoute.age;restore();interact(recorder())`);
 assert.ok(r("before==='scan'&&step().kind==='dock'&&age>0&&p.mission.fareRoute.age===age&&recorder().recorded"));
 assert.equal(r("tones.filter(n=>n==='routeKnocks').length"),1);
});

test('a lost freighter can be retried and killing its attacker survives the next save',()=>{
 const r=start();
 r(`const startPos=tender().pos.slice();
 advanceReliefFreighter(tender(),72,41);withdrawFareRaider(raider(),tender(),.1);damageEscort(tender(),900)`);
 assert.ok(r("step().kind==='escort'&&!p.mission.fareRoute.exit&&tender().progress===0&&tender().health===150&&dist(startPos,tender().pos)<.001"));
 r('hurt(raider(),1e5);restore()');
 assert.ok(r('!raider()&&tender()===obj()'));
});

test('the freighter and recorder render their collision meshes and stay inside the broad phase',()=>{
 const r=start();
 assert.ok(r("vesselHullMesh(tender())===Landmarks.fareHardware('ship')&&freightCaseMesh(recorder())===Landmarks.fareHardware('recorder')"));
 for(const [part,obj] of [['ship','tender()'],['recorder','recorder()'],['hammer',null]]){
  const pos=r("Landmarks.fareHardware('"+part+"').p");
  assert.ok(pos.length>200&&pos.length%9===0&&pos.every(Number.isFinite));
  if(obj){
   const radius=r(obj+'.r');
   for(let i=0;i<pos.length;i+=3)assert.ok(Math.hypot(pos[i],pos[i+1],pos[i+2])<radius);
  }
 }
});

test('carried orders, jumps between dialogue and replay keep evidence behind the final line',()=>{
 const r=start();
 const ids=r(`JSON.stringify([{inProgress:true},...Story[4].scenes,...Story[4].outro].map(cue=>
  fareCamera({chapter:Story[4],frames:[cue],index:0},2).fare.shot))`);
 assert.deepEqual(JSON.parse(ids),[2,0,1,2,3,4,5]);
});

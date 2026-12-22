import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function start(){
 const r=game();
 r(`p=newPilot('register');p.chapter=2;p.system=Story[2].system;p.port=null;
 spawnLocal();enterFlight();startMission('story',2);advanceScene(true);
 const wreck=()=>world.find(e=>e.claimWreck&&!e.dead);
 const cell=i=>world.find(e=>!e.dead&&e.sealCell===i);
 const approach=()=>{const s=p.mission.sealSite;
  flight.pos=mountToWorld([0,0,-101],s.origin,V.basis(s.yaw,s.pitch),1)};
 const scan=()=>{approach();interact(wreck())};
 const reload=()=>{saveRegisterCases();p.mission=JSON.parse(JSON.stringify(p.mission));buildStage(false,true)};`);
 return r;
}

test('the scanner identifies two rotating casings in place, once',()=>{
 const r=start();
 r(`const tones=[];sound=name=>tones.push(name);approach();
 const before=[wreck(),cell(0),cell(1)].map(e=>e.pos.slice());
 interact(cell(0));advanceSealField(3.1);const roll=cell(0).roll;reload()`);
 assert.ok(r("step().kind==='scan'&&obj()===wreck()&&cell(0).unreadSeal&&!tractorSalvage(cell(1))"));
 r('scan();interact(wreck())');
 assert.ok(r("step().kind==='salvage'&&wreck().readSeal&&p.mission.sealSite.readAt===3.1"));
 assert.equal(r("tones.filter(t=>t==='sealReturn').length"),1);
 assert.ok(r('[wreck(),cell(0),cell(1)].every((e,i)=>dist(e.pos,before[i])<1e-9)&&cell(0).roll===roll'));
 assert.ok(r("cell(0).name.endsWith('Stamp')&&cell(1).name.endsWith('Time')"));
});

test('recorders use their visible hulls and the beam cannot pass through the casing',()=>{
 const r=start();
 r('scan()');
 for(const [actor,part] of [['wreck()','body'],['cell(0)','stamp'],['cell(1)','clock']]){
  assert.ok(r(`(()=>{
   const e=${actor},shape=Landmarks.claimBuoy('${part}');let found=false;
   drawContact(e,{gl:true,mesh:(key,make,pos,size,basis)=>{
    if(make()===shape&&pos===e.pos&&size===1&&basis.every((v,i)=>dist(v,V.basis(e.yaw,e.pitch,e.roll)[i])<1e-8))found=true;
   },glow(){}},{eye:flight.pos},77);
   return found&&isFreightCase(e)&&freightCaseMesh(e)===shape;
  })()`));
 }
 r(`const q=cell(0),saved=q.pos.slice(),toWreck=V.unit(V.sub(wreck().pos,tractorOrigin()));
 q.pos=V.add(wreck().pos,V.mul(toWreck,33));startSalvageTractor(q)`);
 assert.ok(r('registerTowBlocked(q,tractorOrigin())&&!q.tractor'));
 r('q.pos=saved;startSalvageTractor(q);updateSalvageTractor(.2)');
 assert.ok(r('obj()===q&&q.tractor.haul>0'));
 r('q.pos=V.add(wreck().pos,V.mul(toWreck,33));updateSalvageTractor(.1)');
 assert.ok(r('!q.tractor&&!flight.tractorTargets.has(q)&&p.mission.n===0'));
});

test('a single pull retains the pilot’s choice, pose and count across saves',()=>{
 for(const i of [0,1]){
  const r=start();
  r(`scan();const i=${i};startSalvageTractor(cell(i));advanceSealField(.31);updateSalvageTractor(.31);
  const pos=cell(i).pos.slice(),a=cell(i).roll;reload()`);
  assert.ok(r('obj()===cell(i)&&obj().roll===a&&obj().tractor.haul>0&&dist(obj().pos,pos)<1e-9'));
  r('updateSalvageTractor(1);reload()');
  assert.ok(r('p.mission.n===1&&!cell(i)&&obj()===cell(1-i)'));
  r('startSalvageTractor(obj());updateSalvageTractor(2)');
  assert.ok(r("step().kind==='dock'&&obj().name==='Los Angeles'&&p.mission.sealSite.cases.every(q=>q.aboard)"));
 }
});

test('a pre-upgrade save with one generic case only needs the remaining half',()=>{
 const r=start();
 r('scan();delete p.mission.sealSite;p.mission.n=1;buildStage(false,true)');
 assert.ok(r('!cell(0)&&cell(1)===obj()&&inTractorRange(obj())'));
 r('startSalvageTractor(obj());updateSalvageTractor(2)');
 assert.equal(r("step().kind"),'dock');
});

test('all six shots keep finite camera transforms during playback and pause',()=>{
 const r=start();
 for(const end of [false,true]){
  r(`playScene(Story[2].${end?'outro':'scenes'},Story[2],()=>{})`);
  for(let i=0;i<3;i++)assert.ok(r(`[0,1.2,4,20].every(t=>{
   cinema.index=${i};cinema.shotAge=t;
   const c=cinemaCam();return c.seal.index===${i}&&c.seal.reader===${end}&&
   [...c.eye,...c.basis.flat(),c.fov].every(Number.isFinite)
  })`));
 }
});

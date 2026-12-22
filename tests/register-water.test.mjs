import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function play(){
 const r=game();
 r(`p=newPilot('register');p.chapter=10;p.port=null;p.system=Story[10].system;
 spawnLocal();enterFlight();startMission('story',10);advanceScene(true);
 const modules=()=>world.filter(e=>e.condenser&&!e.dead);
 const ice=()=>world.filter(e=>e.waterIce&&!e.dead);
 const tug=()=>world.find(e=>e.waterTender&&!e.dead);`);
 return r;
}
test('the working plant accepts exactly the three physical cylinders found in the field',()=>{
 const r=play();
 assert.equal(r('modules().length'),3);
 assert.ok(r("modules().every(e=>freightCaseMesh(e)===Landmarks.condenser('module'))"));
 assert.ok(r("ice().length>=40&&ice().every(e=>asteroidTemplate(e)===Landmarks.driftIce(e.model))"));
 r(`const berth=tug().pos.slice(),rocks=ice().map(e=>e.pos);
 const third=modules()[2];focusId=third.id;collect(true);updateSalvageTractor(2);
 const remaining=modules().map(e=>e.pos);
 flight.pos=V.add(flight.pos,[25,14,42]);saveRegisterCases();buildStage(false)`);
 assert.equal(r('modules().map(e=>e.condenser).join()'),'1,2');
 assert.ok(r("modules().every((e,i)=>dist(e.pos,remaining[i])===0)&&ice().every((e,i)=>dist(e.pos,rocks[i])===0)"));
 r('collect(false);updateSalvageTractor(2)');
 assert.equal(r("step().kind"),'escort');
 assert.ok(r("p.mission.waterSite.cases.every(q=>q.aboard)&&tug()===obj()&&tug().registerLead"));
 assert.ok(r("dist(berth,tug().pos)===0&&vesselHullMesh(tug())===Landmarks.waterTender()"));
 assert.ok(r(`ice().every(q=>segmentGap(berth,V.add(berth,V.mul(tug().axis,432)),q.pos)>q.r+19)`));
 assert.match(r('registerHint(step())'),/R targets hostiles/);
});
test('an older pilot keeps its count and receives only the outstanding modules',()=>{
 const r=play();
 r('delete p.mission.waterSite;p.mission.n=2;buildStage(false)');
 assert.equal(r('modules().length'),1);
 assert.ok(r('obj().condenser===3'));
 r('collect(false);updateSalvageTractor(2)');
 assert.equal(r('step().kind'),'escort');
});
test('a safety warning cannot swallow a queued escort instruction or replay it during combat',()=>{
 for(const advance of [false,true]){
  const r=play();
  r(`let speaking=true;AudioDeck.isSpeaking=()=>speaking;buildStage(true);
   collect(false);updateSalvageTractor(2);
   say('Incoming missile. Deploy countermeasures.','Ship computer',1)`);
  assert.equal(r('radio.speaker'),'Ship computer');
  if(advance)r('progressStage()');
  r('speaking=false;updateRadio(.3)');
  assert.equal(r('radio.speaker'),'Ship computer');
  r('updateRadio(10)');
  assert.equal(r('radio.speaker'),advance?'Kade':'Vale');
  assert.ok(r('!radio.wardQueue?.length'));
 }
});
test('hull and progress survive a save during the escort',()=>{
 const r=play();
 r(`collect(false);updateSalvageTractor(2);
 damageEscort(tug(),47);tug().progress=7;tug().pos=V.add(tug().pos,V.mul(tug().axis,189));
 const where=tug().pos.slice();snapshotRegisterCrossing();buildStage(false)`);
 assert.equal(r('tug().health'),103);
 assert.equal(r('tug().progress'),7);
 assert.equal(r('dist(tug().pos,where)'),0);
 assert.equal(r('world.filter(e=>e.registerRaider&&!e.dead).length'),1);
});
test('the plant camera uses the same three solid meshes, a rising level and a depth-tested fallback',()=>{
 const r=play();
 r(`const view=(t,shot)=>{
  const chapter=Story[10],frames=chapter.outro;
  const camera=waterCamera({chapter,frames,index:shot},t);
  let count=0,depth=false,level;
  renderWater({begin(){},finish(opaque){depth=opaque},glow(){},
   mesh(key,make,at,size){
    if(key==='condenser-module'&&make()===Landmarks.condenser('module'))count++;
    if(key==='condenser-liquid')level=size[1];
   }
  },camera);
  return {count,depth,level};
 }`);
 assert.equal(r('view(0,0).count'),3);
 assert.ok(r('view(0,0).depth&&view(1,0).level>view(0,0).level&&view(0,2).level>view(1,0).level'));
});
test('the large fractures stay inside their bounds and distant ice uses fewer triangles',()=>{
 const r=play();
 assert.ok(r(`ice().every(e=>contactTree(asteroidMesh(e)).radius*e.scale<=e.r)`));
 for(let i=0;i<9;i++){
  const near=r('Landmarks.driftIce('+i+')'),far=r('Landmarks.driftIce('+i+',true)');
  assert.ok(near.p.every(Number.isFinite)&&far.p.every(Number.isFinite));
  assert.ok(near.p.length>10*far.p.length&&far.p.length>0);
 }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function start(){
 const r=game();
 r(`p=newPilot('register');p.chapter=5;p.system=Story[5].system;p.port=null;
 p.visited.push(p.system);spawnLocal();enterFlight();startMission('story',5);advanceScene(true);
 const capsule=id=>world.find(e=>!e.dead&&e.acousticSample===id);
 const array=()=>world.find(e=>!e.dead&&e.acousticArray);
 const wing=()=>world.filter(e=>!e.dead&&e.arraySlot!=null);
 const restore=()=>{
  saveRegisterCases();rememberClaimsFight();p.mission=JSON.parse(JSON.stringify(p.mission));buildStage(false,true);
 };
 const reach=e=>{flight.pos=V.add(e.pos,[0,0,-65]);flight.vel=[0,0,0];flight.throttle=0};
 const take=i=>{reach(capsule(i));interact(capsule(i));updateSalvageTractor(2)};
 const calibrate=()=>{take(3);take(1);take(2);reach(array());interact(array())};
 AudioDeck.unlock=()=>{};const tones=[];sound=name=>tones.push(name);`);
 return r;
}

test('the three receiver clocks give one bearing independent of collection order and clock origin',()=>{
 const r=start();
 assert.equal(r('carbonBearing(carbonStations.slice(0,2))'),null);
 assert.equal(r('carbonBearing([carbonStations[0],carbonStations[1],carbonStations[1]])'),null);
 assert.equal(r('carbonBearing(carbonStations.map(q=>({...q,arrival:q.arrival+3200})).reverse())'),73);
 assert.ok(r('carbonBearing(carbonStations.map((q,i)=>({...q,arrival:q.arrival+3500*i})))!==73'));
 assert.ok(r('carbonStations.every((q,i)=>carbonStations.every((v,j)=>i===j||dist(capsule(i+1).pos,capsule(j+1).pos)>tractorReach*2))'));
 r('const start=array().pos.slice();interact(array());readCarbonArray(array())');
 assert.ok(r("!flight.auto&&step().kind==='salvage'&&!tones.length"));
 r('calibrate();restore();interact(array());readCarbonArray(array())');
 assert.ok(r("step().kind==='kill'&&dist(start,array().pos)===0&&p.mission.arraySite.bearing===73"));
 assert.equal(r("tones.filter(n=>n==='carbonReference').length"),1);
});

test('the array turns toward the receiver and keeps its physical pose through a reload',()=>{
 const r=start();
 r(`take(1);take(2);take(3);const site=p.mission.arraySite;
 const from=array().yaw;
 pointCarbonArray(array(),site,2.5);
 const halfway=array().yaw;
 restore()`);
 assert.ok(r('Math.abs(from-halfway)>.5&&array().yaw===halfway'));
 r('pointCarbonArray(array(),p.mission.arraySite,2.5)');
 assert.ok(r('V.dot(V.unit(V.sub(flight.pos,array().pos)),V.basis(array().yaw,array().pitch)[2])<-.9999'));
});

test('the latch keeps an out of order pull and the sample clock through a split haul and reload',()=>{
 const r=start();
 r('reach(capsule(3));interact(capsule(3));updateSalvageTractor(.44);const before=capsule(3).pos.slice();restore()');
 assert.ok(r('obj()===capsule(3)&&flight.tractorTargets.has(capsule(3))&&dist(capsule(3).pos,before)<.001'));
 r('updateSalvageTractor(.7);restore()');
 assert.ok(r('p.mission.n===1&&!capsule(3)&&capsule(1)&&capsule(2)&&p.mission.arraySite.cases[2].time===14538'));
 r('const sample=capsule(1);flight.vel=[0,0,562];flight.pos=V.add(sample.pos,[0,0,-120])');
 assert.ok(r('dist(freightTransferPoint(sample,tractorOrigin()),flight.pos)>=freightClearance(sample)+4.68'));
});

test('array wings obstruct a tether and the fitted sample mesh stays inside its contact radius',()=>{
 const r=start();
 const mesh=r('freightCaseMesh(capsule(1))');
 assert.ok(mesh.p.every(Number.isFinite)&&mesh.n.length===mesh.p.length);
 const limit=r('capsule(1).r');
 for(let i=0;i<mesh.p.length;i+=3)assert.ok(Math.hypot(...mesh.p.slice(i,i+3))<limit);
 r(`const axis=V.basis(array().yaw,array().pitch);
 const local=z=>mountToWorld([14.2,0,z],array().pos,axis,1);
 flight.pos=local(-55);capsule(1).pos=local(55);startSalvageTractor(capsule(1))`);
 assert.ok(r("!capsule(1).tractor&&registerTowBlocked(capsule(1),flight.pos)"));
});

test('the surviving wing keeps damage and the independent lock, and releases the recording only after victory',()=>{
 const r=start();
 r(`calibrate();hurt(wing()[1],1e5);const [one,two]=wing();
 one.shield=0;two.health=23;focusId=one.id;objectiveId=two.id;restore()`);
 assert.ok(r('wing().length===2&&obj().arraySlot===2&&target().arraySlot===0&&target().shield===0&&obj().health===23'));
 assert.ok(!r("valeLog().includes('carbonplay')"));
 r("for(const e of wing())hurt(e,1e5);advanceScene(true);openPage('log');doAction('carbonplay')");
 assert.ok(r("p.chapter===6&&p.carbonBearing===73&&valeLog().includes('073°')&&tones.at(-1)==='carbonPlate'"));
 r("p.bats=0;page='';enterFlight();doAction(valeHelmControl().action);advanceScene(true)");
 assert.ok(r('p.mission.index===6&&valeServiceOffer()?.berth&&obj().destination'));
});

test('timed plate buzz stays with its picture across skips and repeated render calls',()=>{
 const r=start();
 r(`const frames=[...Story[5].scenes,...Story[5].outro];
 for(const [index,cue] of frames.entries()){
  const c={chapter:Story[5],frames,index,age:0};
  for(let i=0;i<24;i++){
   carbonCamera(c,c.age);carbonCamera(c,c.age);
   carbonPlayback(c,.09);c.age+=.09;
  }
 }`);
 assert.equal(r("tones.filter(n=>n==='carbonPlate').length"),3);
});

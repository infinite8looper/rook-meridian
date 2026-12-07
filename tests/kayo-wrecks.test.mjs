import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(){
 const {run}=game();
 run(`arrive('Hokkaido');const site=n=>world.find(e=>e.kind==='wreck'&&e.outerWreck&&e.burialSerial===n),
   loose=n=>world.filter(e=>!e.dead&&e.kind==='salvage'&&e.outerWreck&&e.burialSerial===n);`);
 return run;
}

test('three Navy Dragons lie at their surveyed positions with two independent guns on each exposed keel',()=>{
 const run=pilot();
 const rows=JSON.parse(run(`JSON.stringify([1,2,3].map(n=>{
  const e=site(n),m=wreckContactMesh(e),basis=V.basis(e.yaw,e.pitch,e.roll);
  const seats=[0,1].map(i=>kayoGunSocket(m,i));
  return [Models.names[e.model],V.sub(e.pos,laneRoutePort('hole:Chugoku').pos),basis[2],
   strippedWreck(e),dawnManifest(e).map(l=>[U.guns[l.index].registry,l.count,l.mountSlot]),
   seats.every(s=>s.normal[1]<-.8&&s.surface[1]<0)&&seats[0].surface[0]*seats[1].surface[0]<0,
   dawnWreckHull(e).p===m.p];
 }))`));
 for(const [i,r] of rows.entries()){
  const [x,y,z]=[[60,-15,0],[10,40,20],[100,40,30]][i].map(a=>a*Math.PI/180);
  const nose=[-Math.cos(z)*Math.sin(y)*Math.cos(x)-Math.sin(z)*Math.sin(x),Math.cos(z)*Math.sin(x)-Math.sin(z)*Math.sin(y)*Math.cos(x),-Math.cos(y)*Math.cos(x)];
  const gun=['Disinfector 1','Sunfury 2','Scrambler 2'][i];
  assert.equal(r[0],'Dragon');
  assert.deepEqual(r[1],[[-1708,-1000,-6055],[-1597,500,-4900],[-3088,-200,-3956]][i]);
  assert.ok(r[2].every((v,j)=>Math.abs(v-nose[j])<1e-12));
  assert.deepEqual(r.slice(3),['wingsAndTail',[[gun,1,0],[gun,1,1]],true,true]);
 }
});

test('a Kayo rock cube retains its three ten-metre rocks, empty neighbouring cubes, visibility pockets and sensor attenuation',()=>{
 const run=pilot();
 run(`const at=site(1).pos;flight.pos=at.slice();updateFlight(.05);
  const rocks=()=>world.filter(e=>e.name==='Kayo rock'),stored=()=>JSON.stringify(rocks().map(e=>[e.riftCubeKey,e.pos,e.riftAxes]));
  const first=rocks()[0],key=first.riftCubeKey,center=key.split('/').map(Number);
  const cube=rift41Cube(center),group=rocks().filter(e=>e.riftCubeKey===key);
  const occupied=group.every((e,i)=>dist(e.pos,mountToWorld(kayoStones[i].offset,nativeWreckPoint(p.system,center),cube.basis,200))<1e-9);
  const knownEmpty=[...flight.riftCells.entries()].find(([k,v])=>v.length===0);
  const cloud=hazardZones.find(z=>z.name==='Kayo Cloud'&&z.kind==='nebula');
  const fog=cloud.pockets.map(q=>passageVisibility(cloud,q.pos));
  const before=stored();save();startPilot('free');updateFlight(.001);const after=stored();`);
 assert.ok(run('group.length===3&&occupied&&knownEmpty&&!rift41Cube(knownEmpty[0].split("/").map(Number))'));
 assert.ok(run('before===after&&rocks().every(e=>e.r===5&&e.ore===0)&&liveMining.length===2'));
 assert.ok(run('JSON.stringify(fog)==="[9000,9000,9000,3000]"&&passageVisibility(cloud,at)===2000'));
 assert.ok(run('environmentAt(at).sensorRange===1000&&environmentAt(cloud.pockets[1].pos).sensorRange===1000'));
});

test('a saved fuse, a selected moving gun, and the untouched partner survive reopening and revisiting the cluster',()=>{
 const run=pilot();
 run(`const hit=(n,d)=>resolveProjectileContact({who:'player',damage:d,weaponKind:'laser'},{entity:site(n),point:site(n).pos});
  flight.pos=V.add(site(2).pos,[0,25,90]);updateFlight(.05);hit(2,.69);save();startPilot('free');
  const savedFuse=graveState(site(2)).fuseDamage,known=Object.values(p.notebook).filter(e=>e.system==='Hokkaido'&&e.type==='wreck').map(e=>e.name);
  hit(2,.81);const guns=loose(2),e=guns[1],firedFromTwoSeats=dist(guns[0].pos,e.pos)>2;
  flight.pos=V.add(e.pos,[0,0,370]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=e.id;
  const old=inventoryCounts()[e.burialGun]||0;
  keyFlight('KeyB',{shiftKey:true});for(let i=0;i<8;i++)updateFlight(.05);
  const pose=e.pos.slice(),age=e.tractor.haul;
  save();startPilot('free');const same=loose(2).find(s=>s.burialSlot===1),restored=dist(same.pos,pose)===0&&same.tractor.haul===age;
  updateSalvageTractor(2);save();arrive('Chugoku');arrive('Hokkaido');
  const survivor=loose(2);hit(2,5);hit(1,1.5);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([savedFuse,restored,age>0,firedFromTwoSeats])')),[.69,true,true,true]);
 assert.ok(run("known.includes('Kayo Flight Two')&&!known.includes('Kayo Flight Three')"));
 assert.ok(run('survivor.length===1&&survivor[0].burialSlot===0&&loose(2).length===1&&inventoryCounts()[e.burialGun]===old+1'));
 assert.ok(run('loose(1).length===2&&loose(3).length===0&&!graveState(site(3))?.open'));
});

test('older airborne pilots finish their original visit, and a fresh passage restores the naval wreck chart',()=>{
 const {run}=game();
 run(`p=newPilot('free');Object.assign(p,{system:'Hokkaido',port:null,loc:{pos:[3950,45,0],yaw:0,pitch:0}});
  spawnLocal(true);enterFlight();const oldGate=laneRoutePort('hole:Chugoku').pos.slice(),
  count=()=>world.filter(e=>e.outerWreck&&e.kind==='wreck'&&Models.names[e.model]==='Dragon').length,old=count();
  save();startPilot('free');const kept=count()===0&&dist(oldGate,laneRoutePort('hole:Chugoku').pos)===0;
  arrive('Chugoku');arrive('Hokkaido');const fresh=count();save();startPilot('free');`);
 assert.ok(run('old===0&&kept&&fresh===3&&count()===3&&p.outerWreckSurveys.Hokkaido===2'));
 assert.ok(run('dist(oldGate,laneRoutePort("hole:Chugoku").pos)>10000'));
});

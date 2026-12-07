import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(){
 const {run}=game();
 run(`arrive('Hokkaido');const wreck=()=>world.find(e=>e.name==='Thomas Morrel');
  const pod=bay=>world.find(e=>e.outerWreck&&e.burialSerial===4&&e.trainBay===bay&&!e.dead);
  const hit=d=>resolveProjectileContact({who:'player',weaponKind:'laser',damage:d},{entity:wreck(),point:wreck().pos});`);
 return run;
}
test('Thomas Morrel lies in Unyo, with three surviving turrets and four source-sized pods along the keel',()=>{
 const run=pilot();
 run(`const w=wreck(),rows=dawnManifest(w),env=environmentAt(w.pos),cloud=hazardZones.find(z=>z.name==='Unyo Cloud'&&z.kind==='nebula');
  const hull=Landmarks.unyoTransport('frame'),loaded=Landmarks.unyoTransport('loaded'),crate=Landmarks.unyoTransport('pod');
  const render=[],visit={cam:{eye:w.pos},mesh:(key,build,pos,scale,basis)=>render.push({key,pos,scale,basis,data:build()})};
  drawWreckFittings(w,visit,V.basis(w.yaw,w.pitch,w.roll));
  const sockets=render.filter(q=>q.key.startsWith('loose freight')),guns=render.filter(q=>q.key.startsWith('Unyo '));
  const nose=V.basis(w.yaw,w.pitch,w.roll)[2];`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(w.pos)')),[26864,50,-35010]);
 assert.ok(run('env.sensorRange===1000&&passageVisibility(cloud,w.pos)===2000&&cloud.pockets.every(q=>passageVisibility(cloud,q.pos)===9000)'));
 assert.deepEqual(JSON.parse(run('JSON.stringify(rows.map(q=>[q.name,q.count,q.bay]))')),[[2,0],[3,1],[4,2],[1,3]].map(([n,b])=>['Gate/Lane Parts',n,b]));
 assert.ok(run('Math.abs(nose[0]-.33036608955)<1e-8&&Math.abs(nose[1]-.2588190451)<1e-8&&Math.abs(nose[2]+.90767337119)<1e-8'));
 assert.ok(run("sockets.length===4&&guns.filter(q=>q.key==='Unyo small turret').length===2&&guns.filter(q=>q.key==='Unyo twin turret').length===1"));
 assert.ok(run('sockets.every((q,i)=>dist(q.pos,mountToWorld(unyoPodSeats[i],w.pos,V.basis(w.yaw,w.pitch,w.roll),1))<1e-10)&&sockets.every(q=>q.data===crate)'));
 assert.ok(run(`wreckContactMesh(w)===loaded&&dawnWreckHull(w).p===hull.p&&w.r>96&&
  unyoPodSeats.every(at=>{const start=V.add(at,[0,-15,0]);const solid=meshContact(loaded,start,[0,1,0],14),empty=meshContact(hull,start,[0,1,0],14);return solid&&!empty})`));
});
test('the cargo fuse, four physical releases, partial transfer, and empty freight frame persist after a return to Hokkaido',()=>{
 const run=pilot();
 run(`flight.pos=V.add(wreck().pos,[0,80,250]);hit(.75);save();startPilot('free');
  const wear=graveState(wreck()).fuseDamage,closed=!pod(0);
  hit(.75);const origin=[0,1,2,3].map(i=>pod(i).pos.slice());
  for(let i=0;i<10;i++)updateFlight(.05);const travelled=origin.map((pos,i)=>dist(pos,pod(i).pos)),released=pod(2).pos.slice();
  save();startPilot('free');const placed=dist(released,pod(2).pos);
  for(let i=0;i<36;i++)updateFlight(.05);p.cargo={Water:holdSize()-2};focusId=pod(2).id;keyFlight('KeyB',{shiftKey:true});
  for(let i=0;i<12;i++)updateFlight(.05);const moving=pod(2).pos.slice(),time=pod(2).tractor?.haul;
  save();startPilot('free');const restored=dist(moving,pod(2).pos)===0&&pod(2).tractor?.haul===time;
  updateSalvageTractor(2);const partial=pod(2).name;save();arrive('Tohoku');arrive('Hokkaido');
  const balance=[0,1,2,3].map(i=>pod(i).name);delete p.cargo.Water;flight.pos=V.add(wreck().pos,[0,35,170]);
  keyFlight('KeyB',{});updateSalvageTractor(2);save();startPilot('free');`);
 assert.ok(run('wear===.75&&closed&&placed<1e-10&&travelled.every(n=>n>0&&Math.abs(n-travelled[0])<1e-9)'));
 assert.ok(run('restored&&time>0&&time<1&&partial==="Gate/Lane Parts × 2"'));
 assert.deepEqual(JSON.parse(run('JSON.stringify(balance)')),[2,3,2,1].map(n=>'Gate/Lane Parts × '+n));
 assert.ok(run('p.cargo["Gate/Lane Parts"]===10&&wreck().salvaged&&wreckContactMesh(wreck())===Landmarks.unyoTransport("frame")&&[0,1,2,3].every(i=>!pod(i))'));
});
test('a previously surveyed pilot stays beside the same Kayo hull until a clean arrival enables Unyo',()=>{
 const {run}=game();
 run(`p=newPilot('free');Object.assign(p,{system:'Hokkaido',port:null,outerWreckSurveys:{Hokkaido:2},loc:{pos:[26864,50,-35010],yaw:0,pitch:0}});
  spawnLocal(true);enterFlight();const count=()=>world.filter(e=>e.kind==='wreck'&&e.outerWreck).length;
  const old=count();save();startPilot('free');const saved=count(),fog=hazardZones.some(z=>z.name==='Unyo Cloud');
  arrive('Chugoku');arrive('Hokkaido');`);
 assert.ok(run('old===3&&saved===3&&!fog&&count()===4&&p.unyoSurvey===1'));
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(){
 const {run}=game();
 run(`eventsFX=[];world=[];mode='flight';flight.pos=[0,0,0];
 const testShip={pos:[0,0,42],r:8,vel:[2,0,0]};
 const r={project:SpaceRenderer.prototype.project,canvas:{height:800},lens:[.8,.5],
  cam:{basis:V.basis(),eye:[0,0,0]}};
 function sample(age,web=true){
  const f=eventsFX[0];f.age=age;r.faces=[];r.jets=[];r.gl=web;
  renderDetonations(r,[f]);
  const marks=[];
  for(const jet of web?r.jets:r.faces.map(o=>o.jet)){
   visitDrivePackets(jet,(pos,dir,w,h,color,a)=>marks.push({pos,dir,w,h,color,a}));
  }
  return marks;
 }`);
 return run;
}
test('the leading pressure front travels along the vessel field and the glint follows the eye',()=>{
 const run=setup();
 run('vesselImpactLight(testShip,[8,0,42],true,false)');
 const a=run('sample(.18)');
 assert.equal(a.length,72);
 assert.deepEqual(a,run('sample(.18,false)'));
 const next=run('sample(.27)');
 for(const [i,m] of a.entries()){
  assert.ok([...m.pos,...m.dir,...m.color,m.a,m.w,m.h].every(Number.isFinite));
  assert.ok(m.a>=0&&m.w>0&&m.h>0);
  if(i>=36)continue;
  assert.ok(Math.abs(Math.hypot(m.pos[0],m.pos[1],m.pos[2]-42)-8)<1e-8);
  assert.ok(next[i].pos[0]<m.pos[0]);
 }
 const b=run('r.cam.eye=[4,2,2];sample(.18)');
 assert.deepEqual(a.slice(0,36),b.slice(0,36));
 assert.notDeepEqual(a[36].pos,b[36].pos);
 assert.equal(run('sample(.55).length'),0);
});
test('translation carries the wave with the ship but a jump clears it',()=>{
 const run=setup();
 run('fieldContact(testShip,[0,0,34],3)');
 const a=run('sample(.18)');
 const b=run('testShip.pos[0]+=.36;sample(.18)');
 assert.ok(Math.abs(b[0].pos[0]-a[0].pos[0]-.36)<1e-9);
 assert.equal(run('testShip.pos=[0,0,4000];sample(.21).length'),0);
});
test('pilot impacts consume no extra random draw and need a damaged field and a contact point',()=>{
 const run=setup();
 run('p.shield=45;const random=Math.random;let draws=0;Math.random=()=>{draws++;return .5};fieldContact(flight,[0,0,4],3,true)');
 assert.equal(run('draws'),0);
 assert.ok(run('sample(.22).every(m=>m.pos.every(Number.isFinite))&&sample(.22).length>0'));
 run("Math.random=random;eventsFX=[];takeHit(1,'laser',1,{point:[0,0,4]})");
 assert.equal(run('eventsFX.filter(e=>e.cap).length'),1);
 run("eventsFX=[];p.shield=0;takeHit(1,'laser',1,{point:[0,0,4]})");
 assert.equal(run('eventsFX.filter(e=>e.cap).length'),0);
 run("p.shield=45;takeHit(1,'laser',1)");
 assert.equal(run('eventsFX.filter(e=>e.cap).length'),0);
});

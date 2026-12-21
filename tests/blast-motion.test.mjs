import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function runImpact(){
 const {run}=game();
 run(`Math.random=seeded('Burst');
 eventsFX=[];effect3D('detonation',[0,0,40],16);const f=eventsFX[0];
 const r={project:SpaceRenderer.prototype.project,canvas:{height:800},lens:[.8,.5],
  cam:{basis:V.basis(),eye:[0,0,0]},mesh(){},beam(){},card(){},glow(){}};
 function at(t,web=true){
  r.jets=[];r.faces=[];r.gl=web;f.age=t;
  renderDetonations(r,[f]);
  const marks=[];
  for(const jet of web?r.jets:r.faces.map(o=>o.jet)){
   visitDrivePackets(jet,(p,d,w,l,c,a)=>marks.push({p,d,w,l,c,a}));
  }
  return marks;
 }`);
 return run;
}

test('flash rays travel ballistically, with finite depth and the same timing from either camera',()=>{
 const run=runImpact();
 const early=run('at(.16)');
 assert.equal(early.length,72);
 assert.deepEqual(early,run('at(.16,false)'));
 assert.deepEqual(early,run('r.cam.eye=[3,2,4];at(.16)'));
 assert.ok(early.some(m=>m.p[2]<37)&&early.some(m=>m.p[2]>43));
 const late=run('at(.21)');
 for(const [i,m] of early.entries()){
  assert.ok([...m.p,...m.c,...m.d,m.w,m.l,m.a].every(Number.isFinite));
  if(i%2)continue;
  const next=late[i],trail=early[i+1];
  const ahead=(a,b)=>a.reduce((sum,v,j)=>sum+(v-b[j])*m.d[j],0);
  assert.ok(ahead(m.p,trail.p)>0);
  assert.ok(ahead(next.p,m.p)>0);
  assert.deepEqual(m.d,next.d);
 }
 assert.equal(run('at(f.ttl).length'),0);
 assert.equal(run('r.cam.eye=[0,0,80];at(.12).length'),0);
 assert.equal(run('r.cam.eye=[0,0,-10000];at(.12).length'),0);
});

test('nearby blast light falls off with age and only warms exposed metal',()=>{
 const run=runImpact();
 const start=run('detonationLight([f],r.cam.eye)');
 assert.ok(start.reach>16&&start.reach<32);
 assert.ok(run('f.age=.37;detonationLight([f],r.cam.eye).reach')<start.reach);
 assert.equal(run('f.age=.8;detonationLight([f],r.cam.eye)'),null);
 assert.equal(run('detonationLight([{...f,type:"emp",age:.01}],r.cam.eye)'),null);
 run('const plate=[0,0,0,1,0,0,0,1,0],lit=(z,n=1)=>blastOnTriangle([0,0,z],20,plate,0,[2,3,1],0,0,n)');
 assert.ok(run('lit(3)>lit(9)&&lit(9)>0&&lit(22)===0&&lit(3,-1)===0'));
});

test('rendering a blank frame or repeating one cannot affect subsequent random encounters',()=>{
 const run=runImpact();
 run('const rand=seeded("traffic");Math.random=seeded("traffic");at(0);at(.18);at(.18,false)');
 assert.ok(run('rand()===Math.random()'));
});

test('the two clouds separate in 3D and merge to a single glow in the distance',()=>{
 const run=runImpact();
 run(`const cards=[];r.card=(path,pos,width,roll,flip,intensity)=>cards.push({pos,width,intensity});
 const sample=()=>{cards.length=0;scatterVapor(r,f,f.pos,16,.24,.8);return cards.slice()}`);
 const lobes=run('sample()');
 assert.equal(lobes.length,3);
 assert.ok(lobes.every(q=>q.intensity>0&&q.width>0));
 assert.ok(lobes[1].pos[2]!==lobes[2].pos[2]);
 assert.ok(run('V.dot(V.sub(cards[1].pos,f.pos),V.sub(cards[2].pos,f.pos))<0'));
 assert.equal(run('r.cam.eye=[0,0,-900];sample().length'),1);
});

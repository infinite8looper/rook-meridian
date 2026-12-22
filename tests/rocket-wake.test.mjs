import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function range(gl){
 const {run}=game();
 run(`world=[];flight.pos=[0,0,0];flight.vel=[0,0,0];flight.direction=V.basis();
 focusId=makeEnemy([0,0,510],false,0).id;secondary();
 const shot=bolts.at(-1),model=Items.projectile(U.secondaries[shot.missileIndex]);
 const r={gl:${gl},canvas:{width:1280,height:800},lens:[.31,.19],project:SpaceRenderer.prototype.project,
  mesh(){},glow(){},beam(){throw Error('rigid shaft drawn on the packet renderer')}};
 function view(){
  r.cam=lookAt(V.add(shot.pos,[3.7,.94,-1.18]),shot.pos,.38);r.faces=[];r.jets=[];
  drawFlyingRound(r,shot);
  const jet=r.jets[0]||r.faces[0]?.jet;
  if(!jet)return {flux:0,light:0};
  const axis=V.unit(shot.vel),mouth=V.add(shot.pos,V.mul(axis,contactTree(model).lo[2]*.22));
  const packets=[];
  visitDrivePackets(jet,(pos,dir,width,length,tint,alpha)=>packets.push({pos,dir,width,length,tint,alpha}));
  return {flux:jet.flux,light:packets.reduce((sum,q)=>sum+q.alpha,0),gap:dist(mouth,jet.origin),
   alignment:V.dot(jet.axis,axis),root:dist(packets[0].pos,mouth)-packets[0].length,
   rootLight:packets[0].alpha,packetCount:packets.length,packets};
 }
 function next(){worldClock+=1/60;simTime+=1/60;updateProjectile(shot,1/60);return view()}
 `);
 return run;
}
for(const gl of [true,false])test('Flight Dart releases cold, stays attached in a turn, then coasts on '+(gl?'WebGL':'Canvas'),()=>{
 const run=range(gl);
 assert.equal(run('view().light'),0);
 for(let i=1;i<=3;i++)assert.equal(run('next().light'),0);
 const ignition=run('next().light');
 const hot=run('for(let k=5;k<=11;k++)next();next()');
 assert.ok(ignition>=0&&hot.light>5&&hot.light>ignition);
 assert.ok(hot.gap<1e-7&&hot.alignment<-.99999&&hot.root<0&&hot.rootLight>.99);
 assert.ok(hot.packetCount<=72);
 assert.deepEqual(hot,run('view()'));
 run('shot.vel=V.mul(V.unit([.1,.1,1]),shot.speed)');
 const turned=run('next()');
 assert.ok(turned.gap<1e-7&&turned.alignment<-.99999&&turned.root<0);
 assert.ok(turned.packets.every(q=>[...q.pos,...q.dir,q.width,q.length,q.alpha].every(Number.isFinite)));
 const spent=run('while(shot.age<shot.burn)next();view()');
 assert.ok(spent.flux===0&&spent.rootLight===0&&spent.light>0);
 assert.equal(run('for(let i=0;i<12;i++)next();view().light'),0);
 assert.equal(run('shot.age<shot.ttl'),true);
});

test('the full tracer pass leaves cold, burning and spent missiles to the nozzle renderer',()=>{
 const run=range(true);
 run(`const streaks=[],pass={beam:(...args)=>streaks.push(args)};
 function trace(age){shot.age=age;streaks.length=0;renderBeams(pass);return streaks.length}`);
 for(const age of [.03,.2,'shot.burn+.1'])assert.equal(run('trace('+age+')'),0);
 run('bolts.push({pos:[10,0,1],vel:[0,0,280],age:.05,col:"#ffaa22"})');
 assert.equal(run('trace(.2)'),1);
 assert.deepEqual(Array.from(run('streaks[0][1]')),[10,0,1]);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function flightRange(){
 const {run}=game();
 run(`world=[];bolts=[];p.port=null;mode='flight';flight.pos=[0,300,0];flight.vel=[0,0,0];flight.direction=V.basis();
 const index=U.secondaries.findIndex(s=>s.registry==='Javelin'),spec=U.secondaries[index];
 const probe={who:'player',missileIndex:index,age:1,ttl:12};`);
 return run;
}

test('a live fitted round catches a bare wing that the centreline misses',()=>{
 const run=flightRange();
 run(`const start=missileLaunchPosition(),heading=missileRackFrame().basis[2];
 const targetShip=makeEnemy(V.add(start,V.mul(heading,450)),false,0);focusId=targetShip.id;
 p.secondary=index;p.launcherOwned=[index];p.missiles=2;flight.missileCD=0;secondary();
 const round=bolts[0];if(round?.missileIndex!==index)throw Error('Launch did not use the fitted rack');
 // The fitted wing now crosses the ray at 5 m. Use the middle of
 // the measured clearance between the wing and the 9 m fuse limit.
 const lineEnd=V.add(round.pos,V.mul(heading,100)),wing=makeEnemy(V.add(V.mix(round.pos,lineEnd,.65),[7,0,0]),false,0,{model:0});
 wing.shield=0;wing.yaw=wing.pitch=wing.roll=0;
 const direct=projectileImpact({who:'player'},round.pos,lineEnd),graze=projectileImpact(round,round.pos,lineEnd);`);
 assert.ok(run('!direct&&graze?.proximity&&graze.entity===wing&&graze.fraction>0&&graze.fraction<1'));
 assert.ok(run(`const before=wing.health;for(let i=0;i<200&&round.age<round.ttl;i++)updateProjectile(round,.02);
  round.age===round.ttl&&dist(round.pos,graze.point)<1e-5&&wing.health<before`));
});

test('the earliest moving-body touch returns the missile world position during its shortened last step',()=>{
 const run=flightRange();
 run(`const start=[0,0,-50],end=[0,0,50],shipFrom=[-22,0,0],shipTo=[66,0,0];
 const crossing=makeEnemy(shipTo,false,0);crossing.shield=100;crossing.scale=.02;crossing.r=5;
 const far=makeEnemy([0,0,34],false,1);far.scale=.02;far.r=5;far.shield=100;world.reverse();
 vesselStepOrigins=new Map([[crossing,shipFrom]]);const hit=projectileImpact(probe,start,end,null,.5,.5);
 const at=V.mix(shipFrom,shipTo,hit.fraction*.5);`);
 assert.ok(run('hit.proximity&&hit.entity===crossing&&Math.abs(dist(at,hit.point)-9)<1e-7'));
 assert.ok(run('dist(hit.point,V.mix(start,end,hit.fraction))<1e-8'));
 // A legacy round still hits the moving shield, later than the wider fuse.
 assert.ok(run(`const direct=projectileImpact({who:'player'},start,end,null,.5);
  direct.entity===crossing&&!direct.proximity&&direct.fraction>hit.fraction&&dist(direct.point,V.mix(start,end,direct.fraction))<1e-8`));
});

test('volley bounds include a crossing ship’s whole step and each round’s own trigger radius',()=>{
 const run=flightRange();
 run(`const crossing=makeEnemy([300,0,0],false,0);crossing.shield=100;crossing.scale=.02;crossing.r=5;
 vesselStepOrigins=new Map([[crossing,[-100,0,0]]]);
 const trace=()=>projectileImpact(probe,[0,0,-10],[0,0,10],null,.5,.5);
 const hit=trace(),far=()=>projectileImpact(probe,[0,0,1000],[0,0,1010]);
 const sphere=guidedSphereFraction;let visits=0;
 guidedSphereFraction=(...args)=>{visits++;return sphere(...args)};
 volleyBounds=new Map();far();far();`);
 assert.equal(run('visits'),0);
 assert.ok(run('hit.proximity&&hit.entity===crossing&&trace().fraction===hit.fraction'));
 assert.ok(run(`const wide={...probe,warhead:{fuse:20}},near=add('decoy','Passing beacon',[15,0,0],{r:1});
 crossing.dead=true;
 const short=round=>projectileImpact(round,[0,0,0],[0,0,1]);
 short(probe)===null&&short(wide)?.entity===near&&short(probe)===null`));
});

test('the city debris index preserves direct impacts and proximity triggers while excluding distant cells',()=>{
 const run=flightRange();
 run(`const stone=(x,i)=>add('rock','Mantle fragment',[x,0,0],
  {fieldRock:true,mantleCell:'mantle-'+i,model:0,r:15,scale:15,spin:0});
 const rock=stone(0,0),direct={who:'player'},guided={...probe,warhead:{fuse:40}};
 const trace=round=>projectileImpact(round,[0,0,-180],[0,0,45]);
 const a=trace(direct),b=trace(guided);
 for(let i=1;i<1300;i++)stone(5000+i*100,i);
 volleyBounds=new Map();`);
 assert.ok(run('a.entity===rock&&b.entity===rock&&b.proximity&&b.fraction<a.fraction'));
 assert.ok(run('!flightActors().includes(rock)&&nearbyFlightScene(rock.pos,225).length<=12'));
 assert.ok(run('trace(direct).fraction===a.fraction&&trace(guided).fraction===b.fraction'));
 run('world=world.slice(1)');
 assert.ok(run('!trace(direct)&&!trace(guided)'));
});

test('owner immunity does not postpone other contacts, and positive owner safety can end midway through travel',()=>{
 const run=flightRange();
 run(`flight.pos=[0,0,0];p.shield=100;const a=[0,0,-1],z=[0,0,1];
 const tracer={...probe,age:1.1};`);
 assert.equal(run('projectileImpact(tracer,a,z)'),null);
 assert.ok(run(`const other=add('decoy','Countermeasure',[0,0,2],{r:1});const contact=projectileImpact(tracer,a,z);
  contact.entity===other&&contact.fraction===0`));
 assert.ok(run(`other.dead=true;const old=spec.ownerSafe;spec.ownerSafe=1;
  const self=projectileImpact(tracer,a,z,null,1,.2);spec.ownerSafe=old;
  self.player&&self.proximity&&Math.abs(self.fraction-.5)<1e-8&&dist(self.point,[0,0,0])<1e-8`));
});

test('moving pilot, parallel travel, and an empty lane bore use physical collision geometry',()=>{
 const run=flightRange();
 assert.ok(run(`p.shield=100;flight.pos=[30,0,0];
 const a=[0,0,-30],z=[0,0,30],prior=[-30,0,0];const b={...probe,who:'enemy'};
 const contact=projectileImpact(b,a,z,prior,1,.2);
 contact.player&&contact.proximity&&Math.abs(dist(contact.point,V.mix(prior,flight.pos,contact.fraction))-(pilotModelRadius()+.8+spec.fuse))<1e-7`));
 assert.ok(run(`const parallel=projectileImpact(b,[0,0,1],[30,0,1],[0,0,0],1,.1);parallel.player&&parallel.fraction===0`));
 assert.ok(run(`const ring=add('lane','Trade lane',[0,0,300],{scale:20,r:45,yaw:0,pitch:0,roll:0});
  !projectileImpact(probe,[0,0,210],[0,0,390])`));
});


test('a launched missile detonates alongside a floating commodity canister before reaching its lock',()=>{
 const run=flightRange();
 assert.ok(run(`const origin=missileLaunchPosition(),forward=missileRackFrame().basis[2];
  const lock=makeEnemy(V.add(origin,V.mul(forward,350)));focusId=lock.id;
  p.secondary=index;p.launcherOwned=[index];p.missiles=2;flight.missileCD=0;secondary();
  const shot=bolts[0],can=add('salvage','Water canister',V.add(V.add(origin,V.mul(forward,60)),[4,0,0]),{good:'Water',amount:2,r:2,scale:2});
  const contact=projectileImpact(shot,origin,V.add(origin,V.mul(forward,100)));
  for(let i=0;i<165&&shot.age<shot.ttl;i++)updateProjectile(shot,.02);
  contact.entity===can&&shot.age===shot.ttl&&dist(shot.pos,contact.point)<1e-5`));
});

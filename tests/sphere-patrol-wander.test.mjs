import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function patrol(outer){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
  mission:{source:'story',index:12,step:${outer?6:7},n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:${!outer},sphereWing:{}}});
  spawnLocal();enterFlight();const state=()=>expeditionState(),r=()=>state().${outer?'outerFlight':'innerFlight'};
  const memberKey='${outer?'outerRaid':'innerRaid'}',patrol=()=>expeditionShips().filter(e=>e[memberKey]===0);
  const record=()=>r().raids[0],point=[12000,1150,3200];flight.pos=point.slice();flight.vel=[0,0,0];r().raids=[];
  const rng=seeded('M13 drift');Math.random=rng;
  cityCruiseFormation(state(),false,rng);const entry=record();flight.pos=[-11500,2400,-5000];
  const move=(e,dt)=>${outer?'moveOuterPatrol':'moveInnerActor'}(e,state(),dt),tick=(n,dt=.1)=>{for(let i=0;i<n;i++){
   r().clock+=dt;for(const e of patrol()){advanceNpcWeapons(e,dt);move(e,dt)}
  }};const reopen=()=>{save();startPilot('classic')};`);
 return run;
}
for(const outer of [false,true])test(`the ${outer?'exterior':'city'} formation leaves cruise, wanders at engine speed and promotes its surviving wingman`,()=>{
 const run=patrol(outer);
 run(`tick(300);const before=patrol().map(e=>e.pos.slice()),first=record().wanderOrder?.point.slice();
  tick(12);const displacements=patrol().map((e,i)=>dist(e.pos,before[i]));const leader=patrol()[0],course=record().wanderOrder.point.slice();
  const rotated=patrol().slice(1).map(e=>dist(e.pos,mountToWorld(cityPatrolSeats[e.passSlot],leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1)));
  const memo=JSON.stringify([record().wanderOrder,patrol().map(e=>[e.pos,e.vel])]);reopen();
  const resumed=JSON.stringify([record().wanderOrder,patrol().map(e=>[e.pos,e.vel])]);
  hurt(patrol()[0],1e6);const promoted=patrol()[0],at=promoted.pos.slice();tick(3);const savedTarget=record().wanderOrder.point;
  const displacement=dist(at,promoted.pos),aligned=V.dot(V.unit(V.sub(savedTarget,at)),V.unit(V.sub(promoted.pos,at)));
  const newRoute=dist(savedTarget,course)>.01;reopen();`);
 assert.ok(run('entry.joined.length===4&&first[1]===500&&course[1]===500'));
 assert.ok(run('displacements.every(v=>v>89&&v<=96.001)'));
 assert.ok(run('rotated.every(v=>v<60)'));
 assert.equal(run('memo'),run('resumed'));
 assert.ok(run('!newRoute&&patrol().length===3&&patrol()[0].passSlot===1&&displacement>23.9&&aligned>.999'));
});

test('a blocked rock escape preserves its retry delay through reload and uses safe city geometry',()=>{
 const run=patrol(false);
 run(`const g=record();g.joined=[0,1,2,3];for(const e of patrol()){
   e.cruise=false;e.pos=mountToWorld(cityPatrolSeats[e.passSlot],[12000,600,3150],V.basis(),1);
  }
  // This rock lies above the lead and contains all the wings; the nearer
  // 200 m escape path is blocked by a second overlapping rock beneath it.
  const center=patrol()[0].pos,rock=add('rock','Upper mantle',V.add(center,[0,45,0]),{r:70});
  const floor=add('rock','Lower mantle',V.add(center,[0,-55,0]),{r:75});
  flySpherePatrolWander(patrol()[0],state(),.1);
  const waiting=g.wanderOrder.delay,still=V.len(patrol()[0].vel);
  flySpherePatrolWander(patrol()[0],state(),.2);const remaining=g.wanderOrder.delay;reopen();const restored=record().wanderOrder.delay;
  tick(6);const escape=record().wanderOrder.point;
  const home=[0,0,0];const solarClear=cityPatrolClear([-3600,0,0],[3600,0,0],[],12,false);
  `);
 assert.ok(run('waiting===.5&&still===0&&Math.abs(remaining-.3)<1e-9&&remaining===restored'));
 assert.ok(run('escape&&escape[1]===500&&!solarClear'));
});

test('a legacy outer destination is inherited without another random draw and the active airlock exclusion blocks the path',()=>{
 const run=patrol(true);
 run(`const g=record(),roster=patrol();g.joined=[0,1,2,3];g.wander=[4000,500,500];const goal=g.wander.slice();
  for(const e of roster){e.cruise=false;e.pos=mountToWorld(cityPatrolSeats[e.passSlot],[1000,500,500],V.basis(),1)}
  flySpherePatrolWander(roster[0],state(),.1);const retained=dist(g.wanderOrder.point,goal),migrated=!g.wander;
  r().wingsAt=0;roster[0].pos=[0,0,715];g.wanderOrder={point:[0,0,-1500],range:500};const from=roster[0].pos.slice();
  flySpherePatrolWander(roster[0],state(),1);const protectedLock=dist(from,roster[0].pos)===0;
  `);
 assert.ok(run('retained===0&&migrated&&protectedLock&&g.wanderOrder.delay===.5'));
});

test('the idle guide protects the near edge of a hull against the shield and the 10 km stellar death zone',()=>{
 const run=patrol(false);
 run(`const g=record();g.joined=[0,1,2,3];const lead=patrol()[0];lead.cruise=false;lead.pos=[10018,0,0];
  g.wanderOrder={point:[9400,0,0],range:500};const start=lead.pos.slice();flySpherePatrolWander(lead,state(),1);
  const protectedStar=dist(start,lead.pos)===0&&g.wanderOrder.delay===.5;
  const field=world.find(e=>e.spherePart==='cityField'),above=V.add(field.pos,[0,field.r+3,0]);
  const left=V.add(above,[-100,0,0]),right=V.add(above,[100,0,0]);
  const through=!cityPatrolClear(left,right,[field],10,false,true);
  const past=cityPatrolClear(V.add(left,[0,16,0]),V.add(right,[0,16,0]),[field],10,false,true);
  `);
 assert.ok(run('protectedStar&&through&&past'));
});

test('sterile search rings halve on schedule and a patrol stranded inside the stellar hazard can retreat outward',()=>{
 const run=patrol(false);
 run(`const g=record();g.joined=[0,1,2,3];const place=at=>{for(const e of patrol()){
   e.cruise=false;e.pos=mountToWorld(cityPatrolSeats[e.passSlot],at,V.basis(),1);
  }};
  place([90000,500,3000]);flySpherePatrolWander(patrol()[0],state(),.1);
  const initial=g.wanderOrder.min;flySpherePatrolWander(patrol()[0],state(),.49);const remainder=g.wanderOrder.delay;
  flySpherePatrolWander(patrol()[0],state(),.02);const smaller=g.wanderOrder.min;
  delete g.wanderOrder;place([0,500,9870]);const from=V.len(patrol()[0].pos);
  tick(25);const escaped=V.len(patrol()[0].pos);
  `);
 assert.ok(run('initial===750&&Math.abs(remainder-.01)<1e-8&&smaller===375'));
 assert.ok(run('from<10000&&escaped>10000'),run('JSON.stringify({from,escaped,order:g.wanderOrder,members:patrol().map(e=>e.pos)})'));
});

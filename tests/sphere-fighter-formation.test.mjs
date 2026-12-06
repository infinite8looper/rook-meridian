import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function sphereWing(interior=false){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:${interior?7:6},n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:${interior},
  sphereWing:{orrel:{},kade:{},ward:{},otto:{}}}});spawnLocal();enterFlight();updateSphereFlight(.02);
  const state=()=>expeditionState(),runState=()=>state().outerFlight||state().innerFlight;
  if(state().outerFlight){expeditionShip('otto').pos=outerMoonFix.slice();updateSphereFlight(.02)}
  else updateCityPatrols(state(),seeded('city break test'));
  const group=()=>expeditionShips().filter(e=>state().outerFlight?e.outerGuard===0:e.innerRaid===0).sort((a,b)=>a.passSlot-b.passSlot);
  const leader=()=>group()[0],wing=()=>group()[1],rest=()=>group()[2],actor=e=>npcWeaponBank(e).formation;
  if(state().innerFlight)state().innerFlight.raids[0].joined=[0,1,2,3];
  for(const e of group()){e.vel=[0,0,0];e.yaw=e.pitch=e.roll=0;e.cruise=false}
  flight.pos=[5000,1800,5000];flight.direction=V.basis();flight.yaw=flight.pitch=flight.roll=0;flight.vel=[0,0,0];
  const seats=state().innerFlight?cityPatrolSeats:sphereGuardSeats;
  leader().pos=V.add(flight.pos,[0,0,500]);
  const slot=e=>mountToWorld(V.sub(seats[e.passSlot],seats[0]),leader().pos,V.basis(leader().yaw,leader().pitch,leader().roll),1);
  for(const e of group().slice(1))e.pos=slot(e);
  const tick=(e,dt)=>{updateSphereInterceptor(e,dt);return flySphereCombatStation(e,flight,dt)};
  const reopen=()=>{save();startPilot('classic')};`);
 return run;
}

test('actual gun damage above the decaying 30% threshold releases just the struck D13 ship for ten seconds',()=>{
 const run=sphereWing();
 run(`function strike(e,damage){
   const start=V.add(e.pos,[0,0,-100]),end=V.add(e.pos,[0,0,100]),b={who:'player',vel:[0,0,750],damage,shieldDamage:damage,age:0,ttl:2,weaponKind:'laser'};
   const hit=projectileImpact(b,start,end);if(hit?.entity!==e||hit.mount)throw Error('Expected a physical bare hull hit');
   resolveProjectileContact(b,hit);
  }
  const item=wing(),hp=item.maxHealth,first=item.pos.slice();item.vel=[60,0,0];
  strike(item,hp*.30);tick(item,.2);
  const boundary=actor(item).hitTime==null,remaining=actor(item).damage/hp;
  strike(item,hp*.11);item.vel=[60,0,0];tick(item,.5);tick(rest(),.5);
  const damagedOnly=actor(item).breakTime===.5&&actor(rest()).breakTime==null&&dist(item.pos,first)>29;
  const held=JSON.stringify([actor(item),item.pos,item.vel]);reopen();
  const exact=JSON.stringify([actor(wing()),wing().pos,wing().vel])===held;
  tick(wing(),9.5);const end=actor(wing()).breakTime;
  tick(wing(),.01);const returning=actor(wing()).breakTime==null&&actor(wing()).returning;
  for(let i=0;i<400&&actor(wing()).returning;i++)tick(wing(),.01);
  const onStation=dist(wing().pos,slot(wing()))<1e-8;
  `);
 assert.ok(run('boundary&&Math.abs(remaining-.2)<1e-8&&damagedOnly&&exact&&end===10&&returning&&onStation'));
});

test('a launched player missile survives an interior save and releases only its original D10 target on a closing approach',()=>{
 const run=sphereWing(true);
 run(`const index=U.secondaries.findIndex(s=>s.registry==='Javelin');
  p.secondary=index;p.launcherOwned=[index];p.missiles=3;flight.missileCD=0;
  flight.pos=V.add(wing().pos,[0,0,-430]);focusId=wing().id;secondary();
  const round=()=>bolts.find(b=>b.sphereLockRole===wing().expeditionRole);
  if(!round()||round().lock!==wing().id)throw Error('no flying Javelin');
  for(let i=0;i<300&&!actor(wing())?.breakTime;i++){updateProjectile(round(),.02);tick(wing(),.02)}
  const broken=actor(wing()).breakTime>0&&sphereIncomingTime(rest())===Infinity;
  const snapshot=JSON.stringify([round().pos,round().vel,round().age,actor(wing())]);reopen();
  const rebound=round().lock===wing().id&&JSON.stringify([round().pos,round().vel,round().age,actor(wing())])===snapshot;
  round().vel=V.mul(round().vel,-1);const receding=sphereIncomingTime(wing())===Infinity;
  tick(wing(),.03);const released=actor(wing()).breakTime==null;
  `);
 for(const check of ['broken','rebound','receding','released','p.missiles===2'])assert.ok(run(check),check);
});

test('incoming checks require a positive closing estimate inside 1000 m and return to station at fifteen seconds',()=>{
 const run=sphereWing(true);
 run(`const e=wing(),b={who:'player',lock:e.id,missileIndex:0,age:0,ttl:125,pos:V.add(e.pos,[0,0,-1000]),vel:[0,0,500]};
  bolts.push(b);const excluded=sphereIncomingTime(e)===Infinity;
  b.pos=V.add(e.pos,[0,0,-800]);b.vel=[0,0,400];tick(e,.5);
  const atTwo=actor(e).breakTime===.5&&sphereIncomingTime(e)===2;
  e.vel=[0,0,1];const slower=sphereIncomingTime(e)>2;e.vel=[0,0,0];
  const before=e.pos.slice();e.pos=V.add(e.pos,[5,0,0]);b.pos=V.add(e.pos,[0,0,-799]);
  tick(e,14.499);const still=dist(e.pos,before)>4;
  tick(e,.001);const capped=actor(e).breakTime>=15&&dist(e.pos,before)<5;
  leader().dead=true;tick(e,.01);const promoted=actor(e).breakTime==null&&!actor(e).returning;
  `);
 assert.ok(run('excluded&&atTwo&&slower&&still&&capped&&promoted'));
});

test('physical equipment damage feeds the same timer and successive hits do not extend an active ten-second hold',()=>{
 const run=sphereWing();
 run(`const e=wing(),gunCase=npcWeaponMounts(e)[0],capacity=e.maxHealth;
  const remaining=hitNpcFitting(e,gunCase,.31*capacity,e.pos,true);
  const health=e.health;tick(e,.25);
  const caseOnly=!remaining&&e.health===capacity&&actor(e).breakTime===.25;
  tick(e,4);hurt(e,capacity*.31,0,'laser');tick(e,5.75);
  const atTen=actor(e).hitTime===10;tick(e,.001);
  const duration=actor(e).hitTime==null&&actor(e).breakTime==null;`);
 assert.ok(run('caseOnly&&atTen&&duration'));
});

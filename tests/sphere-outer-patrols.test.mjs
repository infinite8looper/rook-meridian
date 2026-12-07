import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function wall(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
  mission:{source:'story',index:12,step:6,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:false,sphereWing:{}}});
  spawnLocal();enterFlight();const state=()=>expeditionState(),r=()=>state().outerFlight,raid=()=>expeditionShips().filter(q=>q.outerRaid!=null);
  const rand=seeded('exterior D10 patrol');const place=v=>{flight.pos=v;flight.vel=[0,0,0];flight.direction=V.basis()};
  const beat=(clock,roll=0)=>{r().clock=clock;let first=true;updateOuterPatrols(state(),()=>{if(!first)return rand();first=false;return roll})};
  const rows=()=>r().raids?.length||0,reopen=()=>{save();startPilot('classic')};`);
 return run;
}

test('only the exterior box can supply an arrival and the near-moon order excludes its airlock',()=>{
 const run=wall();
 assert.ok(run(`outerPopulationDistance([26750.5,4000,29233.5])===0&&outerPopulationDistance([-26526.5,0,-28139.5])===0&&
  outerPopulationDistance([112,4000.1,547])>.09&&Math.abs(outerPopulationDistance([112,-.1,547])-.1)<1e-9`));
 run(`place([0,6500,1000]);const away=outerPatrolRequest(r());flight.direction=V.basis(0,-Math.PI/2);const ahead=outerPatrolRequest(r());
  place([0,4004,1000]);const nearby=outerPatrolRequest(r());place([0,0,0]);const gate=outerPatrolRequest(r());
  r().wingsAt=0;const excluded=outerPatrolRequest(r());place([700,0,0]);const boundary=outerPatrolRequest(r());`);
 assert.ok(run('away===null&&ahead.density===9&&ahead.pos[1]===1500&&nearby.density===30&&gate&&excluded===null&&boundary&&outerPatrolPlacement(r(),[700,0,0])&&!outerPatrolPlacement(r(),[699.99,0,0])'));
});

test('four real unshielded D10 ships enter along a shared course and the damaged scanned survivor resumes',()=>{
 const run=wall();
 run(`place([11000,2300,2500]);beat(10);beat(12.999);const before=rows();beat(13,.999);
  const four=raid(),w=four[1],role=w.expeditionRole,initial=w.pos.slice(),savedGoal=r().raids[0].goal.slice();
  place(V.add(w.pos,[0,350,0]));scanShip(w);moveOuterActor(w,state(),.23);const at=w.pos.slice(),v=w.vel.slice();hurt(w,17);const hp=w.health;
  hurt(four[3],1e6);reopen();const a=expeditionShip(role),pending=w.cruise&&a.cruise,still=dist(a.pos,at);
  moveOuterActor(a,state(),.2);`);
 assert.ok(run(`before===0&&four.length===4&&raid().length===3&&hp===a.health&&still<1e-8&&dist(initial,at)>1&&dist(a.pos,at)>1&&pending&&dist(v,a.vel)<1e-8&&dist(savedGoal,r().raids[0].goal)<1e-8`));
 assert.ok(run(`a.pilotLevel===10&&a.outerGuard==null&&!a.innerRaid&&a.scanReport.activity.includes('D10')&&a.scanReport.weapons.length===3
 &&U.guns[a.gunIndex].registry==='Nomad Laser D10'&&a.maxShield===0&&U.guns[a.gunIndex].projectileSpeed===750&&raid().every(e=>outerPopulationDistance(e.pos)===0)`));
});

test('eight existing hostiles still allow a group, nine stop it and eight quiet seconds permit the next beat',()=>{
 const run=wall();
 run(`place([9000,1500,3000]);beat(0);
  const hosts=expeditionShips().filter(q=>q.outerBattery!=null).slice(0,9);
  hosts.slice(0,8).forEach((e,i)=>{e.pos=V.add(flight.pos,[0,500+i,100])});beat(3);const eight=rows();
  hosts[8].pos=V.add(flight.pos,[0,509,100]);beat(6);const nine=rows();
  hosts.forEach(e=>{e.pos=[-6000,1000,-7000]});raid().forEach(e=>{e.pos=[-6500,1000,-7000]});beat(9);const calm=r().population.calmAt;
  reopen();beat(16.99);const waiting=rows();beat(18);const after=rows();`);
 assert.ok(run('eight===1&&nine===1&&calm===9&&waiting===1&&after===2'));
});

test('late legacy saves preserve underway objectives; crossing the exclusion leaves acquired fighters alive',()=>{
 const run=wall();
 run(`r().clock=72;place([11000,1800,2300]);reopen();beat(72);const due=r().population.nextBeat;beat(74.99);const early=rows();beat(75);
  const oldRoles=raid().map(e=>e.expeditionRole);r().wingsAt=72;buildOuterSphere(state());const scripted=expeditionShips().filter(e=>e.outerGuard!=null).length;
  place([0,100,0]);beat(78);const inside=rows();state().phase='cross';place([-12000,1800,-2600]);beat(84);beat(93);`);
 assert.ok(run('due===75&&!early&&oldRoles.length===4&&oldRoles.every(k=>expeditionShip(k))&&scripted===12&&inside===1&&rows()>1'));
});

test('old D10 group capacity, wounded condition, dated scan and missing pilot migrate once in both systems',()=>{
 for(const inside of [false,true])for(const [old,hull] of [[109,408],[160,600],[216,810]]){
  const {run}=game({startFree:false});
  const initial=run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
   mission:{source:'story',index:12,step:${inside?7:6},n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,
   insideWall:${inside},sphereWing:{}}});spawnLocal();enterFlight();const root=()=>expeditionState(),field=()=>root().innerFlight||root().outerFlight;
   const prefix=${JSON.stringify(inside?'innerRaid0-':'outerRaid0-')};const old=${old},group={id:0,count:4,yaw:0,at:[-6500,1500,2500],goal:[-6000,1500,3700],joined:[0],health:old};
   field().raids=[group];root().lost.push(prefix+'3');root().ships[prefix+'0']={health:old*.25,scanned:true,scanReport:{hull:old*.75,maxHull:old}};
   const revive=()=>{save();startPilot('classic')};revive();
   const lead=()=>expeditionShip(prefix+'0');[field().raids[0].health,lead().health,lead().maxHealth,lead().scanReport.hull,lead().scanReport.maxHull,!!expeditionShip(prefix+'3')]`);
  assert.deepEqual(Array.from(initial),[hull,hull*.25,hull,hull*.75,hull,false]);
  assert.ok(run('revive();lead().health===field().raids[0].health*.25&&lead().scanReport.hull===lead().maxHealth*.75&&!expeditionShip(prefix+"3")'));
 }
});

test('the shared pilot can consume a real repair canister without changing an ambient D10 identity',()=>{
 const run=wall();
 run(`place([11000,2300,2500]);beat(0);beat(3);
  const guy=()=>raid()[0],e=guy();e.health=e.maxHealth*.19;place(V.add(e.pos,[20,0,0]));scanShip(e);
  moveOuterActor(e,state(),.1);moveOuterActor(e,state(),.1);reopen();
  const partial=guy().weaponBank.guard.repairDelay;moveOuterActor(guy(),state(),.11);reopen();`);
 assert.ok(run(`partial>0&&partial<=.1&&guy().guardBots===3&&Math.abs(guy().health-guy().maxHealth*.34)<1e-8
  &&guy().scanReport.magazines.includes('3 repair nanobots')&&guy().scanReport.activity.includes('D10')`));
});

test('the 29th nearby ship leaves a one-in-eight opening while the 30th blocks it',()=>{
 const run=wall();
 run(`place([11000,2300,2500]);beat(0);const swarm=[];
  for(let i=0;i<30;i++)swarm.push(rescueActor('friendly'+i,'Test escort '+i,38,V.add(flight.pos,[i*10,120,300]),250,false,{}));
  beat(3,0);const full=rows();swarm[29].pos=V.add(flight.pos,[0,3751,0]);beat(6,.125);const equal=rows();beat(9,.12499);`);
 assert.ok(run('!full&&!equal&&rows()===1&&raid().length===4'));
});

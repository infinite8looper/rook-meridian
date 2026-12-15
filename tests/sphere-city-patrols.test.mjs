import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function innerFlight(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
  mission:{source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();const state=()=>expeditionState(),r=()=>state().innerFlight;
  const wings=()=>expeditionShips().filter(e=>e.innerRaid!=null),rng=seeded('city patrol regression');
  function beat(at,roll){r().clock=at;let first=true;updateCityPatrols(state(),()=>{if(!first)return rng();first=false;return roll})}
  function reopen(){save();startPilot('classic')}`);
 return run;
}

test('entry seeds four-seat D10 cruise formations at the receiving lock before the bearing, with three fitted guns and a persistent approach',()=>{
 const run=innerFlight();
 run(`updateCityPatrols(state(),rng);const count=wings().length,group=r().raids[0];
  const placed=group&&wings().filter(e=>e.innerRaid===0).every(e=>
   dist(e.pos,mountToWorld(cityPatrolSeats[e.passSlot],group.at,V.basis(group.yaw),1))<1e-8);
  const fighter=wings().find(e=>dist(e.pos,flight.pos)<2000);scanShip(fighter);
  const emitter=U.guns[fighter.gunIndex],report=fighter.scanReport;
  const role=fighter.expeditionRole,first=fighter.pos.slice();moveInnerActor(fighter,state(),.25);
  const at=fighter.pos.slice(),vel=fighter.vel.slice(),hp=fighter.health-9;
  hurt(fighter,9);reopen();const resumed=expeditionShip(role),saved=dist(resumed.pos,at);
  const bearing=r().bearing;moveInnerActor(resumed,state(),.25);`);
 assert.ok(run('count>=4&&count%4===0&&placed&&!bearing&&dist(flight.pos,innerInlet)<6000'));
 assert.ok(run("report.weapons.length===3&&report.weapons.every(w=>w.name===emitter.name)&&report.role.startsWith('Assault')&&report.activity.includes('D10')&&report.shield===0"));
 assert.ok(run('emitter.hitPoints===2632&&emitter.projectileSpeed===750&&emitter.range===600&&Math.abs(emitter.rate-1/.33)<1e-8&&report.maxHull===Math.round(4000*.15*(prefs.difficulty==="Cadet"?.68:prefs.difficulty==="Ace"?1.35:1))'));
 assert.ok(run('saved<1e-8&&dist(first,at)>70&&resumed.health===hp&&dist(vel,resumed.vel)<1e-8&&dist(resumed.pos,at)>70&&r().raids.length===count/4'));
});

test('three-second population checks use nearby ship density, the sole weighted encounter, and the 80 km zone',()=>{
 const run=innerFlight();
 run(`delete r().population.arrival;flight.pos=[-50000,0,15000];flight.vel=[0,0,0];
  beat(2.999,0);const before=(r().raids?.length||0);beat(3,16/22);const equal=r().raids?.length||0;
  beat(6,16/22-1e-9);const arrival=r().raids[0],radius=arrival&&dist(arrival.at,flight.pos);
  for(const e of wings())e.pos=V.add(flight.pos,[200,0,0]);
  beat(9,12/22);const occupied=r().raids.length;
  flight.pos=[80001,0,0];beat(27,0);const outside=r().raids.length;
  flight.pos=[-50000,0,15000];beat(30,12/22-1e-9);const after=r().raids.length;`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([before,equal,occupied,outside,after])')),[0,0,1,1,2]);
 assert.ok(run('radius>=2500&&radius<=2550&&Math.abs(arrival.at[1]-arrival.goal[1])<1e-9'));
});

test('the eight-contact battle cap survives individual losses and restarts only after the fifteen-second all-clear',()=>{
 const run=innerFlight();
 run(`delete r().population.arrival;flight.pos=[-50000,0,15000];flight.vel=[0,0,0];
  for(let i=0;i<2;i++)cityCruiseFormation(state(),true,rng);
  for(const e of wings())e.pos=V.add(flight.pos,[500+e.innerRaid*300,e.passSlot*70,200]);
  beat(1,0);const first=r().population.hostiles;
  for(const e of wings().slice(1))hurt(e,1e6);beat(3,0);
  const one=[r().population.hostiles,wings().length,r().raids.length];
  hurt(wings()[0],1e6);beat(6,0);const calm=r().population.calmAt;
  reopen();beat(18,0);const wait=wings().length;beat(21,0);const replacement=wings();`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([first,...one,calm,wait,replacement.length,r().raids.length])')),[8,8,1,2,6,0,4,3]);
 assert.ok(run('replacement.every(e=>e.innerRaid===2)'));
});

test('a previous underway flight keeps its damaged survivors and due time, while two destroyed generators stop all new traffic',()=>{
 const run=innerFlight();
 run(`delete r().population;r().clock=40;r().nextRaid=42;
  r().raids=[{id:0,count:3,at:[-50000,0,15000]}];state().lost.push('innerRaid0-1');buildInnerSphere(state());
  const old=expeditionShip('innerRaid0-2');old.health=75;old.pos=[-48000,100,15000];
  flight.pos=[-39000,0,10000];reopen();beat(41.999,0);
  const restored=expeditionShip('innerRaid0-2'),kept=[wings().length,r().population.nextBeat,restored.health,restored.pos[0]];
  beat(42,0);const after=wings().length,goal=r().raids[1].goal;
  hurt(expeditionShip('crystal0'),1e6);hurt(expeditionShip('crystal1'),1e6);
  beat(81,0);const stopped=r().raids.length;updateSphereFlight(.01);reopen();
  beat(101,0);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(kept)')),[2,42,75,-48000]);
 assert.ok(run('after===6&&goal.length===3&&stopped===2&&r().raids.length===2&&r().opened!=null&&!expeditionShip("innerRaid0-1")'));
});

test('the alternate entry flyby uses a raised seat and a 401 m breakoff, then fires three independent native emitters',()=>{
 const run=innerFlight();
 run(`let firstDraw=true;
  cityCruiseFormation(state(),true,()=>{if(!firstDraw)return rng();firstDraw=false;return .97});
  const formation=r().raids[0],leader=wings()[0],axis=V.basis(formation.yaw)[2];
  const elevated=formation.at[1]-formation.goal[1],sweep=dist(formation.goal,flight.pos);
  const collar=world.find(e=>e.spherePart==='outerAirlock'),axes=V.basis(collar.yaw,collar.pitch,collar.roll);
  const face=mountToWorld([370,-155,0],collar.pos,axes,1),other=mountToWorld([370,-250,0],collar.pos,axes,1);
  const housingBlocks=!cityPatrolClear(face,other,[collar],8);
  leader.pos=V.sub(formation.goal,V.mul(axis,402));const arriving=flyCityPatrolArrival(leader,state(),.01);
  const joined=flyCityPatrolArrival(leader,state(),.01);
  flight.pos=V.add(leader.pos,V.mul(axis,400));
  innerVictim(leader,state());r().clock+=1.01;
  const fire=dt=>{r().clock+=dt;advanceNpcWeapons(leader,dt);moveInnerActor(leader,state(),dt);fireCombatSalvo(leader,flight.pos,null,dt)};
  const fired=()=>bolts.filter(b=>b.source===leader.id).length;
  fire(.01);const shots=bolts.filter(b=>b.source===leader.id),n=shots.length;
  fire(.02);const early=fired()-n;
  fire(.32);const again=fired()-n-early;`);
 assert.ok(run('formation.flyby&&housingBlocks&&dist(formation.goal,innerInlet)<650&&elevated===50&&sweep<=Math.hypot(50,25)&&arriving&&!joined&&!leader.cruise'));
 assert.ok(run('n===3&&early===0&&again===3&&shots.length===3&&new Set(shots.map(b=>b.mount)).size===3&&shots.every(b=>Math.abs(b.damage-232.300003*.15)<1e-7&&Math.abs(V.len(b.vel)-750)<1e-7&&b.ttl===.8)'));
});

test('a city patrol saves its remaining repair canisters, repair delay and three separately fired rounds',()=>{
 const run=innerFlight();
 run(`delete r().population.arrival;cityCruiseFormation(state(),true,rng);
  const group=r().raids[0],e=wings()[0],role=e.expeditionRole,get=()=>expeditionShip(role);
  e.health=.2*e.maxHealth;scanShip(e);
  const scannedWing=Object.values(p.notebook).find(v=>v.type==='vessel'&&v.name===e.name);
  moveInnerActor(e,state(),.02);moveInnerActor(e,state(),.10);
  const full=e.guardBots,delay=e.weaponBank.guard.repairDelay;reopen();
  if(!validNotebookEntry(scannedWing)||scannedWing.shipName!=='Choir interceptor')throw Error('Missing first scan of city patrol');
  const hull=get().health;moveInnerActor(get(),state(),.11);
  const healed=get().health,stock=get().guardBots,reading=get().scanReport.magazines;
  r().raids[0].joined.push(0);get().cruise=false;
  get().pos=V.sub(flight.pos,[0,0,785]);get().yaw=get().pitch=get().roll=0;flight.vel=[0,0,0];
  const bank=get().weaponBank;bank.guard.range=800;
  innerVictim(get(),state());r().clock+=1.01;
  bank.guard.slots.forEach(slot=>{slot.phase=0;slot.burst=2;slot.rest=1});
  for(let n=0;n<18&&bolts.filter(b=>b.emitterRole===role).length<3;n++){
   r().clock+=.02;advanceNpcWeapons(get(),.02);moveInnerActor(get(),state(),.02);
  }
  const pulses=bolts.filter(b=>b.emitterRole===role),sample=pulses[0];
  for(const pulse of pulses)updateProjectile(pulse,.015);
  if(!sample)throw Error('City patrol failed to fire during closing approach');
  const at=sample.pos.slice(),vel=sample.vel.slice();reopen();
  const resumed=bolts.filter(b=>b.emitterRole===role);
  const same=resumed.find(b=>b.mount===sample.mount);
  const delta=dist(same.pos,at)+dist(same.vel,vel),owner=same.source===get().id,age=same.age;
  const index=same.weaponIndex,restored=get().guardBots;
  hurt(expeditionShip('crystal0'),1e6);hurt(expeditionShip('crystal1'),1e6);
  moveInnerActor(get(),state(),1);const frozen=bolts.filter(b=>b.emitterRole===role).length;`);
 assert.ok(run("full===4&&Math.abs(delay-.1)<1e-9&&healed===hull+.15*get().maxHealth&&stock===3&&reading==='7 shield batteries · 3 repair nanobots'"));
 assert.ok(run("resumed.length===3&&frozen===3&&restored===3&&delta===0&&owner&&age===.015&&U.guns[index].registry==='Nomad Laser D10'"));
});

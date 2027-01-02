import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function sortie(){
 const {run}=game();
 run(`p=newPilot('free');p.hullRegistry=123;
  arrive('New Tokyo');p.port='Shinagawa Station';spawnLocal();launch();finishApproach();
  flight.pos=[24000,7200,13500];flight.throttle=0;flight.vel=[0,0,0];
  const raiders=()=>world.filter(e=>e.ambientRaider&&!e.dead);
  const reload=()=>{save();startPilot('free')};
  const next=()=>JSON.stringify([spawnClock,flight.raiderSeed,p.raiderVisit]);
 `);
 return run;
}

test('Continue preserves the free flight timetable and approach even before the first encounter',()=>{
 const run=sortie();
 run(`spawnClock-=8.75;const before=next(),approach=()=>raiderApproach(seeded('bearing/'+flight.raiderSeed));
  const planned=approach();reload();reload()`);
 assert.ok(run('before===next()&&planned&&dist(planned,approach())<1e-6'));
 run('spawnClock=-4;reload()');
 assert.equal(run('spawnClock'),-1);
 run('updateFlight(.05)');
 assert.ok(run('raiders().length===1&&spawnClock>30'));
});

test('a hostile without a demand keeps its ship, target, damage and cargo until destroyed',()=>{
 const run=sortie();
 run(`introduceRaider();const foe=raiders()[0];focusId=foe.id;
  const relay=world.find(e=>e.kind==='lane');foe.laneTarget=relay.id;
  foe.health-=4;foe.shield=0;foe.fittingHealth={'0':2};foe.cargoAge={Water:12};
  const fingerprint=e=>JSON.stringify([e.model,e.gunIndex,e.pos,e.vel,e.yaw,e.health,e.maxHealth,e.shield,
   e.fittingHealth,npcCargo(e),e.cargoAge,e.fire,e.faction]);
  const before=fingerprint(foe),clock=next();reload();reload()`);
 assert.ok(run('raiders().length===1&&raiders()[0]===target()&&isHostile(target())'));
 assert.ok(run('!flight.inspector&&!p.policeWatch.order&&fingerprint(target())===before&&next()===clock'));
 assert.ok(run("getE(target().laneTarget)===escortRing(escortLaneKey(relay))&&getE(target().laneTarget)?.kind==='lane'"));
 run('target().laneTarget=null;reload()');
 assert.ok(run('!target().laneTarget'));
 run('target().dead=true;reload();reload()');
 assert.ok(run('!raiders().length&&!Object.values(p.policeWatch.ships).some(record=>record.raider)&&next()===clock'));
});

test('fresh departures vary and blocked bearings retry without placing a ship inside the scenery',()=>{
 const run=sortie();
 run(`const first=next(),firstPoint=raiderApproach(seeded('bearing/'+flight.raiderSeed));
  const rock=add('rock','Obstacle',firstPoint.slice(),{r:60});
  const second=raiderApproach(seeded('bearing/'+flight.raiderSeed));`);
 assert.ok(run('second&&segmentGap(flight.pos,second,rock.pos)>rock.r+25'));
 run(`rock.r=2000;introduceRaider()`);
 assert.ok(run('!raiders().length&&spawnClock===3'));
 run(`rock.dead=true;const points=new Set(),times=new Set();
  for(let i=0;i<12;i++){beginRaiderWatch();times.add(Math.round(spawnClock));
   const point=raiderApproach(seeded('bearing/'+flight.raiderSeed));
   points.add(Math.round(point[0]))}`);
 assert.ok(run('next()!==first&&points.size>=8&&times.size>=6'));
});

test('the designated frontier patrol owns its crossing even when a free encounter is overdue',()=>{
 const run=sortie();
 run(`p.system='Omicron Alpha';p.dawnBurialChart=true;spawnLocal();enterFlight();
  flight.pos=frontierArea().center.slice();spawnClock=-1;updateFlight(.05)`);
 assert.ok(run('p.frontierPatrol&&spawnClock<0&&!raiders().length'));
});

test('a save from another system or a malformed delay cannot set the next encounter',()=>{
 const run=sortie();
 run(`beginRaiderWatch({system:'Elsewhere',seed:7,remaining:0});
  const firstWait=spawnClock;beginRaiderWatch({system:p.system,seed:1,remaining:NaN});`);
 assert.ok(run('firstWait>=28&&spawnClock>=28&&Number.isFinite(spawnClock)'));
});

test('stopping at a port never gives the next interceptor an occupied save slot',()=>{
 const run=sortie();
 run(`mountViewer=()=>{};renderPortVista=()=>{};introduceRaider();save();
  const first=raiders()[0].pirateSlot,visit=p.raiderVisit;
  dockAt(laneRoutePort('Shinagawa Station'));launch();finishApproach();
  flight.pos=[24000,7200,13500];introduceRaider();save();
  const positions=()=>JSON.stringify(raiders().map(e=>[e.pirateSlot,e.pos]).sort()),before=positions()`);
 assert.ok(run('p.raiderVisit>visit&&raiders().length===2&&raiders()[1].pirateSlot!==first'));
 run('reload();reload()');
 assert.ok(run('raiders().length===2&&positions()===before'));
});

test('higher security spaces out the first contacts over repeated visits',()=>{
 const run=sortie();
 run(`const average=name=>{
   arrive(name);p.raiderVisit=0;let total=0;
   for(let i=0;i<100;i++){beginRaiderWatch();total+=spawnClock}
   return total/100;
  };
  const hub=average('New Tokyo'),outer=average('Omicron Alpha')`);
 assert.ok(run('hub>outer+10&&outer>25&&hub<90'));
});

test('a raider on a ferry crossing sheds closure, keeps lateral speed and releases when clear',()=>{
 const run=sortie();
 run(`const ferry={kind:'traffic',pos:[0,0,0],vel:[0,0,60],r:13,scale:4.8};
 const attacker={kind:'enemy',ambientRaider:true,pos:[0,0,55],vel:[20,0,-110],r:8,scale:3};
 world=[ferry,attacker];
 const stepPass=()=>{
  const start=attacker.pos;
  attacker.pos=V.add(start,V.mul(attacker.vel,.05));
  clearCivilianTraffic(attacker,start,.05);
 };
 for(let i=0;i<20;i++){
  stepPass();ferry.pos=V.add(ferry.pos,V.mul(ferry.vel,.05));
  if(dist(ferry.pos,attacker.pos)<30)throw Error('cut across the ferry');
 }`);
 assert.ok(run("attacker.pos[0]>=20&&ferry.pos[2]===60"));
 run("attacker.vel=[20,0,90];stepPass()");
 assert.equal(run("attacker.vel[2]"),90);
});

test('the wait for the next raider starts when the last one is gone, however long the fight takes',()=>{
 const run=sortie();
 run(`spawnClock=-1;updateFlight(.05);const foe=raiders()[0],wait=spawnClock;
  const fight=seconds=>{for(let i=0;i<seconds*20;i++){p.hull=p.shield=100;
   if(!foe.dead){foe.health=foe.maxHealth;foe.pos=V.add(flight.pos,[0,0,400]);foe.vel=[0,0,0]}updateFlight(.05)}};
  fight(150)`);
 assert.ok(run('wait>30&&raiders().length===1&&spawnClock===wait'));
 run('foe.dead=true;fight(wait-2)');
 assert.equal(run('raiders().length'),0);
 run('fight(4)');
 assert.equal(run('raiders().length'),1);
 run('raiders()[0].pos=V.add(flight.pos,[0,0,9000]);const far=spawnClock;spawnClock-=0;updateFlight(.05)');
 assert.ok(run('spawnClock<far'),'a raider left far behind does not hold the clock');
});

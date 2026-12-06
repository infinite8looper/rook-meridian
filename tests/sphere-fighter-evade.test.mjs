import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function sortie(interior){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,port:null,system:'Omicron Major',folioMounted:true,
  mission:{source:'story',index:12,n:0,step:${interior?7:6},system:'Omicron Major',evacRevision:1,sphereRevision:1,
   insideWall:${interior},sphereWing:{kade:{},ward:{},orrel:{},otto:{}}}});spawnLocal();enterFlight();updateSphereFlight(.02);
  const s=()=>expeditionState(),city=${interior};
  if(city)updateCityPatrols(s(),seeded('city evade'));else{expeditionShip('otto').pos=outerMoonFix.slice();updateSphereFlight(.02)}
  const team=()=>expeditionShips().filter(q=>city?q.innerRaid===0:q.outerGuard===0).sort((a,b)=>a.passSlot-b.passSlot);
  const lead=()=>team()[0],wing=()=>team()[1],other=()=>team()[2],at=[-22000,1200,1000];
  if(city)s().innerFlight.raids[0].joined=[0,1,2,3];
  const seats=city?cityPatrolSeats:sphereGuardSeats;
  for(const q of team()){q.pos=V.add(at,V.sub(seats[q.passSlot],seats[0]));q.vel=[0,0,0];q.yaw=q.pitch=q.roll=0;q.cruise=false}
  for(const q of expeditionShips())if(!q.expeditionFoe)q.pos=[15000,3000,5000];
  flight.pos=V.add(wing().pos,[0,0,-180]);flight.vel=[0,0,0];flight.yaw=flight.pitch=flight.roll=0;flight.direction=V.basis();
  const tick=dt=>{updateSphereInterceptor(wing(),dt);flySphereCombatStation(wing(),flight,dt)},form=()=>npcWeaponBank(wing()).formation;
  const mount=U.secondaries.findIndex(q=>q.registry==='Javelin');p.secondary=mount;p.launcherOwned=[mount];p.missiles=3;flight.missileCD=0;
  const fire=()=>{focusId=wing().id;secondary()},round=()=>bolts.find(q=>q.sphereLockRole===wing().expeditionRole);
  const snap=()=>[wing().pos,wing().vel,wing().yaw,wing().pitch,wing().roll,form(),round().pos,round().age];`);
 return run;
}

for(const interior of [false,true]){
 test(`${interior?'D10 city':'D13 exterior'} fighter turns under its own thruster and resumes the same turn from a saved live Javelin`,()=>{
  const run=sortie(interior);
  run(`flight.vel=[0,0,340];fire();if(!round())throw Error('no launched Javelin');
   const origin=wing().pos.slice();
   function advanceRound(){updateProjectile(round(),1/120);tick(1/120)}
   for(let i=0;i<550&&!form()?.evade;i++)advanceRound();
   const entered=form()?.evade?.watch,watchOthers=team().filter(q=>q!==wing()).every(q=>!q.weaponBank?.formation?.evade);
   for(let i=0;i<12;i++)advanceRound();
   const curve=[wing().pos[0]-origin[0],wing().yaw,wing().roll,V.len(wing().vel)],saved=JSON.stringify(snap());
   save();for(let i=0;i<8;i++)advanceRound();const uninterrupted=JSON.stringify(snap());
   startPilot('classic');const exact=JSON.stringify(snap())===saved;
   for(let i=0;i<8;i++)advanceRound();const replay=JSON.stringify(snap())===uninterrupted;`);
  assert.ok(run('entered==="pilot"&&watchOthers&&exact&&replay'),JSON.stringify(run('({entered,watchOthers,exact,replay})')));
  assert.ok(run('curve[0]>0&&curve[1]>0&&curve[2]<0&&curve[3]>30'),JSON.stringify(run('curve')));
 });
}

test('formation and missile reaction timers, watched ship cone, independent missile bearing and release',()=>{
 const run=sortie(true);
 run(`const e=wing(),b={who:'player',missileIndex:0,ttl:100,age:0,lock:e.id,pos:V.add(e.pos,[0,0,-400]),vel:[0,0,280]};bolts.push(b);
  tick(.02);const loneBreak=form().returning&&!form().evade&&wing().yaw===0;
  function place(ship,delta){ship.pos=V.add(e.pos,delta)}
  place(b,[0,0,-100]);place(flight,[0,0,120]);tick(.02);const ahead=!form().evade;
  place(flight,[0,0,-400]);tick(.02);const distant=!form().evade;
  const ward=expeditionShip('ward');place(ward,[0,0,-110]);place(b,[0,100,0]);b.vel=[0,-400,0];
  const abeam=sphereMissileBreakDirection(e,b);tick(.05);const otherWatch=form().evade?.watch;
  b.vel=V.mul(b.vel,-1);tick(.02);const released=!form().evade&&!form().breakTime;
  `);
 assert.ok(run('loneBreak&&ahead&&distant&&released'));
 assert.equal(run('otherWatch'),'ward');
 assert.ok(run('dist(abeam,[-1,0,0])<1e-10'));
});

test('a banked fighter obeys the one-second boundary and its physical shell stops the turn at the city shield',()=>{
 const run=sortie(true);
 run(`const e=wing(),field=world.find(q=>q.spherePart==='cityField'),radius=contactTree(vesselHullMesh(e)).radius*e.scale;
  e.pos=V.add(field.pos,[0,field.r+radius+.1,0]);e.vel=[0,-120,0];e.pitch=-Math.PI/2;e.roll=Math.PI/6;
  const fwd=V.basis(e.yaw,e.pitch,e.roll)[2];flight.pos=V.sub(e.pos,V.mul(fwd,150));
  const incoming={round:{pos:flight.pos},time:1.00000001},state={};
  const tooEarly=flySphereMissileEvade(e,state,incoming,.05);
  incoming.time=1;const before=e.pos.slice(),response=flySphereMissileEvade(e,state,incoming,.05);
  const held=dist(before,e.pos)===0&&V.len(e.vel)===0&&state.evade.watch==='pilot';`);
 assert.ok(run('!tooEarly&&response&&held'));
});

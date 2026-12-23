import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function flightTest(interior=false){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:${interior?7:6},n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:${interior},
  sphereWing:{orrel:{},kade:{},ward:{},otto:{}}}});
  spawnLocal();enterFlight();updateSphereFlight(.02);
  const state=()=>expeditionState(),r=()=>state().outerFlight||state().innerFlight;
  if(state().outerFlight){expeditionShip('otto').pos=outerMoonFix.slice();updateSphereFlight(.02)}
  const patrolRandom=seeded('sphere target manager');
  cityCruiseFormation(state(),false,patrolRandom,{pos:[6000,500,1000],vel:[0,0,0]});
  const hostiles=()=>expeditionHostiles().filter(isFlightVessel),allies=()=>expeditionShips().filter(e=>isFlightVessel(e)&&!e.expeditionFoe);
  const wing=e=>e.outerGuard??e.outerRaid??e.innerRaid,patrol=e=>e.cityPatrol;
  const select=(e,roll=.99)=>sphereFighterTarget(e,r(),()=>roll),role=e=>npcWeaponBank(e).targetWatch?.role;
  function due(e,old=null){npcWeaponBank(e).targetWatch={next:r().clock-.1,role:old}}
  for(const e of hostiles()){e.pos=[20000,400,0];e.cruise=false}
  for(const e of allies())e.pos=[11000,400,0];
  flight.pos=[0,400,0];`);
 return run;
}

test('wall wings share live target counts and the order survives the randomized one-second reconsideration and reload',()=>{
 const run=flightTest();
 run(`const guards=()=>hostiles().filter(e=>e.outerGuard!=null),a=guards()[0],leader=()=>expeditionShip(a.expeditionRole);
  const group=guards().filter(e=>wing(e)===wing(a));for(const e of group)e.pos=[200,400,0];
  const patrolShips=hostiles().filter(patrol).sort((a,b)=>a.passSlot-b.passSlot);
  if(patrolShips.length!==4)throw Error('missing four-ship exterior patrol');
  for(const e of patrolShips)e.pos=[300,400,0];
  const companion=allies()[0];companion.pos=[250,400,0];
  const initial=select(a,.75)===null,firstAt=npcWeaponBank(a).targetWatch.next;
  r().clock=firstAt;const strict=select(a)===null;r().clock+=.001;
  const assigned=select(a)===flight&&group.every(e=>role(e)==='pilot');
  due(patrolShips[0]);const alternate=select(patrolShips[0])===companion&&patrolShips.every(e=>role(e)===companion.expeditionRole);
  // One additional fighter may acquire at four. The next independent flight
  // must take an alternative, even when Rook is closer and was its last target.
  for(const e of guards().slice(3,5)){e.pos=[350,400,0];due(e,'pilot')}
  due(patrolShips[0],'pilot');const shared=select(patrolShips[0],0)===companion;
  const before=JSON.stringify(npcWeaponBank(a).targetWatch);save();startPilot('classic');
  const resumed=JSON.stringify(npcWeaponBank(leader()).targetWatch)===before;
  const repeated=select(leader())===flight;`);
 for(const key of ['initial','strict','assigned','alternate','shared','resumed','repeated'])assert.ok(run(key),key);
});

test('city interceptors keep a lone pilot as a valid target and replace a lost wing leader and a dead target',()=>{
 const run=flightTest(true);
 run(`const ships=hostiles().filter(patrol).sort((a,b)=>a.innerRaid-b.innerRaid||a.passSlot-b.passSlot);
  const team=ships.filter(e=>e.innerRaid===ships[0].innerRaid);if(team.length!==4)throw Error('expected city four-ship');
  for(const e of team){e.pos=[4999,400,0];due(e,'pilot')}
  const first=team[0],mate=team[1],alone=select(first)===flight;
  first.dead=true;const ally=expeditionShip('ward');ally.pos=[4990,400,0];
  flight.pos=[-1,400,0];due(mate);const promoted=select(mate)===ally&&team.slice(1).every(e=>role(e)==='ward');
  ally.dead=true;const lost=select(mate)===null;r().clock+=1.1;
  const outside=!select(mate);
  flight.pos=[.01,400,0];r().clock+=1.1;const acquired=select(mate)===flight;`);
 for(const key of ['alone','promoted','lost','outside','acquired'])assert.ok(run(key),key);
});

test('the fifth targeter may choose the pilot, and a lone pilot remains eligible when already outnumbered',()=>{
 const run=flightTest();
 run(`const g=hostiles().filter(e=>e.outerGuard!=null),testShip=g[9];
  for(const e of g.slice(0,4))due(e,'pilot');testShip.pos=[380,400,0];
  const partner=expeditionShip('kade');partner.pos=[400,400,0];due(testShip);
  const fifth=select(testShip,0)===flight;due(testShip,'pilot');
  const diverted=select(testShip,0)===partner;
  partner.pos=[10500,400,0];for(const e of g.slice(0,7))due(e,'pilot');due(testShip);
  const lone=select(testShip,.9)===flight;`);
 assert.ok(run('fifth&&diverted&&lone'));
});

test('a separated member tests each enemy against both its own range and the lead’s range',()=>{
 const run=flightTest();
 run(`const team=hostiles().filter(e=>e.outerGuard===0);flight.pos=[0,400,0];
  team[0].pos=[10000.01,400,0];team[1].pos=[4000,400,0];team[2].dead=true;due(team[0],'pilot');
  due(team[1]);const tooFar=!select(team[1]);
  team[0].pos=[10000,400,0];due(team[1]);const boundary=select(team[1])===flight;due(team[0]);due(team[1],'pilot');const released=!select(team[1]);`);
 assert.ok(run('tooFar&&boundary&&released'));
});

test('ambient D10 wingmen wait for their lead and use its 2500 m assault-job radius',()=>{
 const run=flightTest(true);
 run(`const wingmates=hostiles().filter(patrol).sort((a,b)=>a.innerRaid-b.innerRaid||a.passSlot-b.passSlot);
  const lead=wingmates[0],follower=wingmates[1];follower.pos=[300,400,0];lead.pos=[2500,400,0];
  due(follower);const waited=!select(follower);
  due(lead);const acquired=select(lead)===flight;due(follower);const within=select(follower)===flight;
  lead.pos[0]+=.01;due(follower,'pilot');const beyond=!select(follower);
  expeditionShip('ward').pos=[2500,400,0];due(follower);const ordered=select(follower)===flight;`);
 assert.ok(run('waited&&acquired&&within&&beyond&&ordered'));
});

for(const interior of [false,true])test((interior?'City':'Wall')+' · R agrees with the threat strip while N keeps the power supply',()=>{
 const run=flightTest(interior);
 run(`
  const pilot=hostiles()[0],supply=world.find(e=>e.${interior?'innerCrystal':'feedIndex'}!=null);
  flight.pos=V.add(supply.pos,[0,600,1100]);
  flight.vel=[0,0,0];flight.speed=0;flight.throttle=.5;flight.direction=V.basis();
  flight.pitch=flight.yaw=flight.roll=0;flight.auto=null;flight.autoMode=null;
  pilot.pos=V.add(flight.pos,[190,0,-210]);pilot.cloak=0;
  objectiveId=focusId=supply.id;
  const fireKey=code=>keyFlight(code,{});
 `);
 assert.ok(run('radioThreat(pilot)&&contactObjective(supply)'));
 run("fireKey('KeyR')");
 assert.ok(run('target()===pilot&&obj()===supply'));
 assert.ok(run("pilotControlState('goto',pilot,'manual').available"));
 run("fireKey('F2')");
 assert.ok(run("flight.autoMode==='track'&&flight.auto===pilot.id"));
 if(!interior){
  assert.ok(run("!pilotControlState('goto',supply,'manual').available&&flight.throttle===0"));
  run("const at=flight.pos.slice();for(let n=0;n<10;n++)updateFlight(.04)");
  assert.ok(run("dist(flight.pos,at)<.01&&V.dot(flight.direction[2],[0,0,1])<.98"));
 }
 run("fireKey('KeyN')");
 assert.ok(run('target()===supply'));
});

test('the live threat key differentiates selection, steering and release during a call',()=>{
 const run=flightTest(false);
 run(`const pilot=hostiles()[0];
  mode='flight';flight.view='cockpit';flight.auto=null;flight.autoMode=null;
  flight.pos=[0,500,1000];pilot.pos=[0,500,650];pilot.cloak=0;
  focusId=null;radio={time:5};const key={dataset:{}};
  ui.deck={threat:key};updateRadioThreat(key);
  const tap=()=>operateDeckInstrument('threat')`);
 assert.ok(run("key.contact===pilot&&key.dataset.compact.endsWith('TARGET')"));
 run('tap()');
 assert.ok(run("target()===pilot&&flight.auto==null&&key.dataset.compact.endsWith('TRACK')"));
 run('tap()');
 assert.ok(run("flight.auto===pilot.id&&flight.autoMode==='track'&&key.dataset.compact.endsWith('RELEASE')"));
 run('tap()');
 assert.ok(run("flight.auto==null&&target()===pilot&&key.dataset.compact.endsWith('TRACK')"));
});

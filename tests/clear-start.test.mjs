import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// The Second Register ends in Omicron Gamma, home of the Corsairs. A pilot they
// shoot on sight used to come back from every rescue 460 m from four of them.
function gamma(){
 const {run,context}=game({startFree:false});
 run(`mountViewer=()=>{};updateFlightConsole=()=>{};Math.random=seeded('clear start');
  p=newPilot('register');Object.assign(p,{chapter:12,rank:17,system:'Omicron Gamma',port:null,mission:null});
  p.rep.Corsairs=-90;
  var passing=()=>world.filter(e=>e.regionalSlot!=null&&!e.mission&&!e.dead&&isHostile(e));
  var nearestPass=()=>Math.min(...passing().map(e=>dist(e.pos,flight.pos)));
  var fly=s=>{for(let i=0;i<s*20&&mode==='flight';i++)updateFlight(.05)};`);
 return {run,context};
}
const safe=(run,how)=>{
 assert.ok(run('passing().length>=3'),how+' has no hostile traffic to test');
 run('updateFlight(.05)');
 assert.ok(run('nearestPass()>2500'),how+' starts '+run('Math.round(nearestPass())')+' m from a hostile');
 run('fly(55)');
 assert.equal(run('mode'),'flight',how);
 assert.equal(run('p.hull===maxHull()&&p.shield===maxShield()'),true,how+' was fired on within a minute');
};

test('a rescue, a saved game, a launch and the end of a chapter all start clear of passing hostiles',()=>{
 {const {run}=gamma();run('spawnLocal();enterFlight();respawn()');safe(run,'rescue')}
 {const {run}=gamma();
  run(`spawnLocal();enterFlight();updateFlight(.05);passing()[0].pos=V.add(flight.pos,[200,0,0]);save();
   const kept=JSON.stringify(p);readStore=()=>JSON.parse(kept);startPilot('register')`);
  safe(run,'Continue');
 }
 {const {run}=gamma();
  run(`spawnLocal();p.port=world.find(e=>e.kind==='station').name;flight.pos=V.add(laneRoutePort(p.port).pos,[0,0,400]);
   passing().forEach((e,i)=>{e.pos=V.add(flight.pos,[200+i*80,0,0])});finishLaunch()`);
  safe(run,'launch');
 }
 {const {run}=gamma();
  run(`spawnLocal();enterFlight();updateFlight(.05);passing().forEach((e,i)=>{e.pos=V.add(flight.pos,[200+i*80,0,0])});
   p.registerDebrief={chapter:11,index:0,balance:0,previousRank:16};playRegisterDebrief()`);
  assert.equal(run('mode'),'cine');
  run("for(let i=0;i<40&&mode==='cine';i++)advanceScene(true)");
  assert.equal(run('mode'),'flight');
  safe(run,'chapter end');
 }
});

test('a passing hostile fights back when Rook opens fire on it',()=>{
 const {run}=gamma();
 run(`spawnLocal();enterFlight();updateFlight(.05);const foe=passing()[0];foe.pos=V.add(flight.pos,[0,0,500]);`);
 assert.equal(run('lettingPilotPass(foe,500)'),true);
 run("hurt(foe,5,5,'gun',true)");
 assert.equal(run('lettingPilotPass(foe,500)'),false);
});

test('the free flight timetable and an open inspection carry on through a clear start',()=>{
 const {run}=gamma();
 run(`spawnLocal();enterFlight();const officer=passing()[0],place=officer.pos=V.add(flight.pos,[300,0,0]);
  flight.inspector=officer;spawnClock=-1;clearFlightStart()`);
 assert.equal(run('spawnClock'),-1);
 assert.equal(run('officer.pos===place&&officer.passingUntil===undefined'),true);
});

test('story, contract and pursuit contacts keep the places they were given',()=>{
 const {run}=gamma();
 run(`spawnLocal();enterFlight();
  const raider=makeEnemy(V.add(flight.pos,[300,0,0]),true),stranger=makeEnemy(V.add(flight.pos,[0,0,400]));
  const cargo=passing()[0];cargo.mission=true;cargo.pos=V.add(flight.pos,[0,0,-350]);
  const before=[raider,stranger,cargo].map(e=>e.pos.slice());clearFlightStart()`);
 assert.equal(run('JSON.stringify([raider,stranger,cargo].map(e=>e.pos))===JSON.stringify(before)'),true);
});

test('a rescue never ends under the guns of a hostile base',()=>{
 for(const [system,faction] of [['Tohoku','Blood Dragons'],['Galileo','Lane Hackers']]){
  const {run}=game({startFree:false});
  run(`mountViewer=()=>{};updateFlightConsole=()=>{};Math.random=seeded('base guns');
   p=newPilot('free');p.system='${system}';p.port=null;p.rep['${faction}']=-90;spawnLocal();enterFlight();respawn();
   var guns=()=>world.filter(e=>e.structure&&!e.dead&&isHostile(e)&&['enemy','traffic'].includes(e.kind)).map(e=>dist(e.pos,flight.pos));`);
  assert.ok(run('Math.min(...guns())<1000'),system+' has no base guns near the old rescue point');
  run('updateFlight(.05)');
  assert.ok(run('Math.min(...guns())>=3150'),system+' '+run('Math.round(Math.min(...guns()))'));
  run("for(let i=0;i<1200&&mode==='flight';i++)updateFlight(.05)");
  assert.equal(run("mode+' '+(p.hull===maxHull())"),'flight true',system);
  // A pilot who flew to the base and saved there continues from the same place.
  run(`flight.pos=V.add(world.find(e=>e.structure&&isHostile(e)).pos,[600,0,0]);save();const at=p.loc.pos.slice(),kept=JSON.stringify(p);
   readStore=()=>JSON.parse(kept);startPilot('free');updateFlight(.001)`);
  assert.ok(run('dist(flight.pos,at)<20'),system+' moved a saved ship');
 }
});

test('the supply haulers at Silver Spire also let a rescued pilot go for a minute',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};updateFlightConsole=()=>{};Math.random=seeded('spire rescue');
  p=newPilot('classic');Object.assign(p,{chapter:9,rank:17,system:'Tohoku',port:null,mission:null});p.rep['Blood Dragons']=-90;
  spawnLocal();enterFlight();flight.pos=V.add(world.find(e=>e.structure&&!e.dead&&isHostile(e)).pos,[0,150,350]);respawn();
  var haulers=()=>world.filter(e=>e.silverSupply&&!e.dead);`);
 assert.ok(run('haulers().length===2&&haulers().every(isHostile)'));
 run("for(let i=0;i<55*20&&mode==='flight';i++)updateFlight(.05)");
 assert.equal(run("mode==='flight'&&p.hull===maxHull()&&p.shield===maxShield()"),true);
});

test('a ship placed near a base before its first frame stays where it was put',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('free');p.system='Galileo';p.port=null;p.rep['Lane Hackers']=-90;spawnLocal();enterFlight();
  flight.pos=V.add(world.find(e=>e.structure&&isHostile(e)).pos,[600,0,0]);flight.vel=[0,0,0];flight.throttle=0;
  const put=flight.pos.slice();updateFlight(.001)`);
 assert.ok(run('dist(flight.pos,put)<20'),run('Math.round(dist(flight.pos,put))')+' m away');
});

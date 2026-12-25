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

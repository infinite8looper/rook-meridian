import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function depart(formation=false,loseTrailer=false){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.foundryReturnSurvey=1;
  p.mission={source:'story',index:0,step:3,n:0,system:p.system,foundryRevision:6};spawnLocal();enterFlight();
  const lead=()=>world.find(e=>e.convoy&&!e.dead),ring=()=>laneRoutePort('Pittsburgh').landingRing;
  function move(metres){flight.pos=V.add(ring(),[metres,0,0]);updateFoundryBounty()}
  const funds=p.credits;
  for(const e of world.filter(e=>e.ambushSlot!=null&&!e.dead))hurt(e,1e6,1e6,'explosive',false);
  if(${loseTrailer}){const e=lead().freighters[1];igniteFoundryTransport(e);advanceFoundryBreakup(e,2.5)}
  advanceFoundryConvoy(lead(),4.1);advanceFoundryConvoy(lead(),80);
  if(${formation}){flight.pos=V.add(lead().pos,[0,50,-40]);maneuver('formation',lead())}
  else move(6000);
  advanceFoundryConvoy(lead(),.05);
  function lose(n){for(const e of world.filter(e=>e.pursuer!=null&&!e.dead).slice(0,n))hurt(e,1e6,1e6,'explosive',false)}
  function reload(){save();startPilot('classic')}
  function clearance(){
   advanceFoundryConvoy(lead(),60);flight.pos=lead().pos.slice();advanceFoundryConvoy(lead(),.1);advanceFoundryConvoy(lead(),21);
  }`);
 return run;
}

for(const lost of [false,true]){
 test('three pursuit losses earn the detached pilot 750 credits at 500 m with Rowan '+(lost?'lost':'alive'),()=>{
  const run=depart(false,lost);
  run('lose(3);move(3800);move(501);reload()');
  assert.ok(run("p.mission.foundryBounty==='earned'&&p.credits===funds&&p.kills===0"));
  run('move(500);move(700);reload();move(499)');
  assert.ok(run("p.mission.foundryBounty==='paid'&&p.credits===funds+750&&p.log.filter(t=>t.includes('pursuit bounty')).length===1"));
  run("clearance();dockAt(obj());reload()");
  assert.ok(run("p.credits===funds+750+1500&&p.mission.advancePaid===1500"));
 });
}

test('the detached check-in closes the bounty at 3,800 m if only two pursuit ships have been destroyed',()=>{
 const run=depart();
 run('lose(2);move(3801);const waiting=p.mission.foundryBounty;move(3800);lose(1);move(500);reload()');
 assert.ok(run("waiting==='watch'&&p.mission.foundryBounty==='closed'&&p.credits===funds"));
});

test('a pilot in formation when Alder departs earns the normal contract installment',()=>{
 const run=depart(true);
 assert.ok(run('transit?.formation===lead().id'));
 run('lose(3);move(500);reload()');
 assert.ok(run("p.mission.foundryBounty==='closed'&&p.credits===funds"));
});

test('an earned bounty can settle at the Pittsburgh berth after Alder is released',()=>{
 const run=depart();
 run('lose(3);move(3700);clearance();reload()');
 assert.ok(run("!p.mission.convoy&&p.mission.foundryBounty==='earned'&&p.credits===funds"));
 run("dockAt(obj());reload()");
 assert.ok(run("p.mission.foundryBounty==='paid'&&p.credits===funds+2250"));
});

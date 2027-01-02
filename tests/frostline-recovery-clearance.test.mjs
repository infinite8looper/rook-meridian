import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function atMouth(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');
 Object.assign(p,{chapter:10,system:'New York',port:null,zone21Survey:1,prisonSurvey:1,
  hearthSurvey:1,vigilSurvey:1,iversAboard:true,striderFell:true,downriverBoats:{escaped:[0,1,2],lost:[]}});
 p.mission={source:'story',index:10,step:9,system:p.system,rescueRevision:1,
  prisonWing:{kade:{},ward:{},cruiserEscort0:{},selvedge0:{}},ferryOrigin:'Texas'};
 spawnLocal();enterFlight();
 const s=expeditionState(),r=s.prisonReturn;
 flight.pos=V.add(slateSurveyPoint(...recoveryMouthFix),[-4700,0,0]);flight.vel=[0,0,0];
 flight.speed=flight.throttle=0;
 Object.assign(r,{clock:40,mouthAt:34,heard:['homePursuit','count','homeCapital']});
 rescuePhase('challenge');`);
 return run;
}

test('the return helm selects and tracks a fighter during cover and retires the action on reveal',()=>{
 const run=atMouth();
 run(`buildFrostlineRecovery(s);clearFlightTarget();
  const helm=()=>rescueHelmControl(),tap=()=>doAction(helm().action);
  const pursuit=expeditionShip('mouthScreen0'),closer=expeditionShip('helmstead');
  pursuit.pos=V.add(flight.pos,[0,0,600]);closer.pos=V.add(flight.pos,[0,0,380]);`);
 assert.ok(run('!helm()'));
 run("r.heard.push('askIvers');finishRecoveryOrder(r,'askIvers')");
 assert.match(run('helm().action'),/^rescuehelm:KeyR/);
 assert.match(run('assignmentText()'),/\[R\] to select/);
 run('tap()');
 assert.ok(run('target()===pursuit'));
 assert.match(run('helm().action'),/^rescuehelm:F2/);
 run('const previous=helm().action;tap()');
 assert.ok(run("flight.auto===pursuit.id&&flight.autoMode==='track'&&!helm()"));
 run("manualFlight();r.revealAt=r.clock;rescuePhase('reveal');doAction(previous)");
 assert.ok(run('!flight.auto&&!helm()'));
 assert.match(run('assignmentText()'),/Stay clear of Night Ferry/);
});

test('the return orders distinguish the challenge, defense, carrier guns and landing light',()=>{
 const run=atMouth();
 assert.match(run('assignmentText()'),/Hold at the mouth/);
 run("r.heard.push('holdPresident','askIvers')");
 assert.match(run('assignmentText()'),/Fire on approaching fighters/);
 run("r.revealAt=r.clock;rescuePhase('reveal');r.heard.push('carrierWake')");
 assert.match(run('assignmentText()'),/Stay clear of Night Ferry/);
 run("r.heard.push('carrierInvitation');finishRecoveryOrder(r,'carrierInvitation')");
 assert.match(run('assignmentText()'),/\[N\] → \[2\]/);
 assert.ok(run('obj()===laneRoutePort(ferryName)'));
});

test('the mouth screen and the two principals have separation on their respective combat passes',()=>{
 for(const roles of [['mouthScreen0','mouthScreen1'],['kade','ward']]){
  const run=atMouth();
  run(`r.heard.push('holdPresident','askIvers');r.fightAt=r.clock-7;
  r.pursuitOrders={mouthScreen:{arrived:true}};
  const pair=${JSON.stringify(roles)}.map(expeditionShip);
  const threat=expeditionShip('homeChoir0');
  threat.pos=V.add(flight.pos,[0,0,780]);
  for(const [i,e] of pair.entries()){
   const side=i?1:-1;
   e.pos=V.add(flight.pos,[side*20,0,470]);e.yaw=-side*Math.PI/2;e.pitch=0;e.vel=[-side*94,0,0];
  }
  let closest=Infinity;
  for(let i=0;i<16;i++){
   updateFlight(.05);
   closest=Math.min(closest,dist(pair[0].pos,pair[1].pos));
  }`);
  assert.ok(run('closest>20&&closest<40'),roles.join(' and ')+' minimum '+run('closest'));
 }
});

test('a Selvedge fighter passing the carrier cannot cross the flight deck',()=>{
 const run=atMouth();
 run(`r.revealAt=r.clock;rescuePhase('reveal');
 const ferry=laneRoutePort(ferryName),scout=expeditionShip('selvedge0'),dt=.05;
 scout.pos=V.add(ferry.pos,[0,0,-ferry.r-50]);
 let closest=Infinity;
 for(let i=0;i<20;i++){
  const start=scout.pos;
  scout.vel=[0,0,300];scout.pos=V.add(start,V.mul(scout.vel,dt));
  clearRecoveryTraffic(scout,start,dt,r);
  closest=Math.min(closest,dist(ferry.pos,scout.pos));
 }`);
 assert.ok(run("closest>ferry.r+scout.r&&closest<ferry.r+50"),run('closest'));
});

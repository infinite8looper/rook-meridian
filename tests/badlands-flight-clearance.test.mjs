import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function launch(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'New York',port:'Buffalo Base',chapter:10,vigilSurvey:1,hearthSurvey:1});
 p.mission={source:'story',index:10,step:4,n:0,system:p.system,ferryOrigin:'Texas',rescueRevision:1};
 spawnLocal();stationPage('concourse');doAction('launch');finishApproach();
 const state=expeditionState(),fold=state.vigilFold,inner=rescuePortal();
 const wing=()=>['kade','ward'].map(expeditionShip);`);
 return run;
}

test('Selvedge clears Buffalo and changes leader without cutting through the other pair',()=>{
 for(const hz of [20,60]){
  const run=launch();
  run(`const dt=1/${hz},base=laneRoutePort('Buffalo Base');
  const watch=expeditionShips().filter(e=>e.watchSlot!=null||e.expeditionRole==='striderFighter');
  let gap=Infinity,hit=false;
  for(let i=0;i<40*${hz};i++){
   updateRadio(dt);updateRescueFlight(dt);
   const before=watch.map(e=>e.pos);
   for(const e of watch)moveBadlandsFold(e,state,dt);
   for(const [j,e] of watch.entries()){
    if(dist(e.pos,base.pos)<350&&dist(before[j],e.pos)>.001&&
     sweepFlightSolids(before[j],e.pos,0,{solids:[base],craft:e,route:true,radius:vesselReach(e)}))hit=true;
    // Sweep the two moving hulls relative to one another through the whole tick.
    for(let k=0;k<j;k++){
     const other=watch[k],from=V.add(before[j],V.sub(other.pos,before[k]));
     gap=Math.min(gap,segmentGap(from,e.pos,other.pos));
    }
   }
  }`);
  assert.equal(run('watch.length'),5);
  assert.ok(run('fold.splitAt>0'));
  assert.equal(run('hit'),false);
  assert.ok(run('gap')>20,`${hz} Hz separation ${run('gap')} m`);
 }
});

test('a wing at the inner mouth exits on Rook’s heading and Continue preserves its actual course',()=>{
 const run=launch();
 run(`flight.pos=V.add(inner.pos,[70,0,0]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;
 for(const [i,e] of wing().entries())e.pos=V.add(flight.pos,[0,0,i?45:-45]);
 focusId=inner.id;keyFlight('F3',{});
 for(let i=0;transit&&i<400;i++)updateFlight(.05);
 const aligned=()=>wing().every((e,i)=>dist(e.pos,mountToWorld([i?45:-45,0,-14],flight.pos,flight.direction,1))<4&&
  V.dot(V.basis(e.yaw,e.pitch,e.roll)[2],flight.direction[2])>.999);
 const together=aligned()&&wing().every(e=>dist(e.vel,flight.vel)<.001);
 for(let i=0;i<40;i++)updateFlight(.05);
 const escort=aligned();
 const k=wing()[0];k.pos=V.add(k.pos,[0,33,0]);k.yaw+=.45;
 const pose=()=>JSON.stringify(wing().map(e=>[e.pos,e.vel,e.yaw,e.pitch]));
 const held=pose(),notes=[];notify=message=>notes.push(message);save();startPilot('classic');`);
 assert.equal(run('p.mission.step'),5);
 assert.ok(run('together'));
 assert.ok(run('escort'));
 assert.equal(run('pose()'),run('held'));
 assert.equal(run('notes.at(-1)'),run("'Flight log restored · '+rescueOrders()[0]"));
 assert.doesNotMatch(run("notes.at(-1)"),/Disable the listening station/);
});

test('a close firing pass clears the receiver and the muster order keeps both wing seats',()=>{
 const run=launch();
 run(`flight.pos=V.add(inner.pos,[70,0,0]);maneuver('dock',inner);
 while(transit)updateTransit(.1);
 const lower=expeditionState();
 for(let i=0;i<90;i++)updateRescueFlight(.1);
 flight.pos=V.add(arrayFix(),[0,0,-500]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;
 for(let i=0;i<400&&lower.phase!=='scramble';i++){updateRadio(.1);updateRescueFlight(.1)}
 const dish=expeditionShip('dish'),k=wing()[0];
 Object.assign(k,{pos:V.add(dish.pos,[0,0,-93]),yaw:0,pitch:0,vel:[0,0,90]});
 let closest=Infinity;
 for(let i=0;i<20;i++){
  updateFlight(.05);
  closest=Math.min(closest,dist(k.pos,dish.pos));
 }`);
 assert.equal(run('lower.phase'),'scramble');
 assert.ok(run('closest<92&&closest>dish.r+k.r'),`closest approach ${run('closest')} m`);
 run(`lower.phase='muster';releaseVigilWing();
 const slots=wing().map(e=>e.pos.slice());
 for(let i=0;i<40;i++)for(const ship of wing())moveRescueShip(ship,.05);`);
 assert.ok(run('wing().every((ship,i)=>dist(ship.pos,slots[i])<1)'));
});

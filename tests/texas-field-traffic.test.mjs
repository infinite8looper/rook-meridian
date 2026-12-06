import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function fieldFlight(){
 const {run}=game();
 run(`arrive('Texas');const pop=dallasPopulations[2],route=pop.entries[0].factions[0].route,field=route.field,state={system:'Texas',next:0,wait:{}},routes=activePatrolRoutes();
 const fieldShips=()=>world.filter(e=>e.saffronPatrol===route.key&&!e.dead);
 const tick=dt=>updateTexasGuildPatrols(routes,state,dt),at=()=>{flight.pos=V.add(field.pos,[0,1200,0]);flight.vel=[0,0,0];flight.throttle=flight.speed=0};
 at();`);
 return run;
}

test('East Dallas uses a five-ship local target, a strict density roll and separate 35-second relief',()=>{
 const run=fieldFlight();
 run(`Math.random=()=>.25;tick(2.999);const pre=!fieldShips().length;tick(.002);const exact=!fieldShips().length;
 Math.random=()=>.001;const foes=Array.from({length:4},(_,i)=>add('traffic','Hostile',V.add(flight.pos,[0,i*11+50,0]),{aggressed:true}));
 tick(3);const battle=!fieldShips().length;foes.forEach(e=>e.dead=true);tick(34.99);const relief=!fieldShips().length;tick(3);
 const accepted=fieldShips().length;`);
 assert.ok(run('pre&&exact&&battle&&relief&&accepted===2'));
 run(`const nearby=Array.from({length:3},(_,i)=>add('traffic','Prospector',V.add(flight.pos,[0,i*31+50,0]),{faction:'Zoners'}));tick(3);
 const capped=fieldShips().length;nearby[0].dead=true;Math.random=()=>.049;tick(3);`);
 assert.equal(run('capped'),2);assert.equal(run('fieldShips().length'),4);
});

test('the ellipsoid excludes its edge, counts field and corridor roles separately, and never spawns twice on an overlapping heartbeat',()=>{
 const run=fieldFlight();
 run(`flight.pos=V.add(field.pos,[0,3000,0]);Math.random=()=>0;const outside=!tick(3)&&!fieldShips().length;
 flight.pos=V.mix(...routes[0].legs[0],.5);const overlap=insideMining(field,flight.pos)&&insideSaffronLeg(routes[0].legs[0],flight.pos);
 tick(3);const first=fieldShips().length;
 // Pick the patrol cylinder before the area this time; an area leader is a wanderer.
 let dice=[.999,.01,0];Math.random=()=>dice.shift()??.01;tick(3);
 const corridor=world.filter(e=>e.saffronPatrol===routes[0].key&&!e.dead);`);
 assert.ok(run('outside&&overlap&&first===2&&fieldShips().length===2&&corridor.length===2'));
});

test('both retail in-space arrivals clear existing ships and switch to actual wander orders',()=>{
 for(const [draw,buzz] of [[.17,false],[.93,true]]){
  const run=fieldFlight();
  run(`Math.random=()=>${draw};spawnDallasEncounter(pop,state);var crew=fieldShips(),lead=crew[0],start=lead.pos.slice(),incoming=lead.wanderOrder;
   const gap=dist(V.sub(start,[0,${buzz?50:0},0]),flight.pos);
   const offsets=crew.map(e=>dist(e.pos,mountToWorld(saffronWingOffset(e.patrolPlace,route),V.sub(start,[0,${buzz?50:0},0]),V.basis(lead.yaw),1)));
   const clean=dallasClear(start,incoming.point,dallasObstacles());lead.pos=incoming.point.slice();flySaffronPatrol(lead,.01);
   const next=lead.wanderOrder;`);
  assert.ok(run(`crew.length===${buzz?3:2}&&gap>=2500-1e-7&&gap<2550&&offsets.slice(1).every(v=>v<1e-8)&&clean&&incoming.range===${buzz?401:100}`));
  assert.ok(run('next.range===500&&next.point[1]===500&&insideMining(field,next.point)&&Math.hypot(next.point[0]-incoming.point[0],next.point[2]-incoming.point[2])>=1499'));
 }
});

test('wandering pilots scan, hand off formation, save their active directive and stay out of Chapter Eleven',()=>{
 const run=fieldFlight();
 run(`Math.random=seeded('East Dallas away from paths');for(let i=0;i<1800&&!fieldShips().length;i++)updateFlight(.05);
 let [lead,wing]=fieldShips();flight.pos=V.add(wing.pos,[0,75,0]);focusId=wing.id;keyFlight('KeyO',{});const report=wing.scanReport;
 keyFlight('F4',{});const followed=flight.auto===lead.id;
 let elapsed=0;while(elapsed<.5){updateFlight(.05);elapsed+=.05}
 const before=JSON.stringify(lead.wanderOrder),pos=lead.pos.slice(),v=lead.vel.slice();save();startPilot('free');[lead,wing]=fieldShips();
 const resumed=JSON.stringify(lead.wanderOrder)===before&&dist(lead.pos,pos)===0&&dist(v,lead.vel)===0&&flight.auto===lead.id;
 lead.dead=true;releasePatrolLeader(lead);const promoted=flight.auto===wing.id;updateFlight(.05);save();startPilot('free');
 const carried=fieldShips().find(e=>e.patrolPlace===1).wanderOrder;
 arrive('New York');arrive('Texas');at();p.mission={source:'story',index:10,step:0,n:0,system:'Texas'};updateSaffronPatrols(600);`);
 assert.ok(run("report.weapons.length===5&&report.activity.includes('D2')&&report.destination==='East Dallas debris field'&&followed&&resumed&&promoted&&!!carried.point&&!fieldShips().length"));
});

test('the field guide flies clear of a nearby object and retries an unreachable zone before returning toward its center',()=>{
 const run=fieldFlight();
 run(`var pos=V.add(field.pos,[0,1500,0]),craft={saffronPatrol:route.key,pos,vel:[0,0,0],yaw:0};
 var object=add('rock','Drifting panel',V.add(pos,[33,0,0]),{r:5});dallasWander(craft,.05);
 var escaped=dist(craft.wanderOrder.point,V.sub(pos,[200,0,0]))<1e-6&&craft.wanderOrder.range===100;object.dead=true;
 craft.pos=V.add(field.pos,[31000,500,0]);delete craft.wanderOrder;dallasWander(craft,.05);
 var waiting=craft.wanderOrder.min===750&&craft.wanderOrder.delay===.5;dallasWander(craft,.25);
 var held=craft.wanderOrder.delay===.25;for(let i=0;i<6&&!craft.wanderOrder.point;i++)dallasWander(craft,.5);
 var home=craft.wanderOrder;`);
 assert.ok(run('escaped&&waiting&&held&&home.range===250&&Math.abs(dist(home.point,craft.pos)-1000)<1e-7&&dist(home.point,field.pos)<dist(craft.pos,field.pos)'));
});

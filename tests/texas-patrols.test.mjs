import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Texas');const routes=activePatrolRoutes(),group=()=>world.filter(e=>e.saffronPatrol&&!e.dead);
 const at=(n,i=0,t=n===0?.2:.5)=>{flight.pos=V.mix(...routes[n].legs[i],t);flight.vel=[0,0,0];flight.throttle=flight.speed=0};`);
 return run;
}
test('the eight Texas warrant routes retain all original volume centres, labels, joins and open ends',()=>{
 const run=visit();
 assert.deepEqual(JSON.parse(run('JSON.stringify(routes.filter(r=>r.fleet==="hunter").map(r=>[r.zones.length,r.order.length,r.closed]))')),
  [[4,4,false],[6,6,true],[4,4,false],[8,10,true],[6,7,true],[6,7,true],[6,7,true],[6,7,true]]);
 const begin=[[12723,24158],[33535,29139],[4196,64797],[36626,-17826],[24701,1887],[29859,-24734],[28637,-30873],[31913,-28986]];
 for(const [i,[x,z]] of begin.entries()){
  run(`var route=routes[${i}],legs=route.legs,guides=route.guideLegs,center=V.mix(...legs[0],.5);`);
  assert.ok(run(`dist(center,[${x},0,${z}])<1e-8&&insideSaffronLeg(legs[0],V.add(center,[0,750,0]))&&!insideSaffronLeg(legs[0],V.add(center,[0,750.001,0]))`));
  assert.ok(run('guides.slice(1).every(([start],j)=>dist(start,guides[j][1])<1e-8&&dist(start,V.mix(legs[j][1],legs[j+1][0],.5))<1e-8)'));
  assert.ok(run('route.closed?dist(guides.at(-1)[1],guides[0][0])<1e-8:dist(guides.at(-1)[1],guides[0][0])>90000'));
 }
 assert.deepEqual(JSON.parse(run('JSON.stringify(routes[3].order)')),[1,2,3,4,5,6,7,8,-2,-1]);
});
test('normal flight spawns the two original Piranha loadouts, scans actual stores and restores a selected formation',()=>{
 for(const [index,levels,hulls,shields] of [[0,[4,3],[99,62],[169,123]],[1,[3,2],[62,62],[123,123]]]){
  const run=visit();
  run(`at(${index});Math.random=()=>.01;for(let i=0;i<62;i++)updateFlight(.05);var ships=group(),leader=ships[0];
   var rosters=ships.map(e=>e.gunLoadout.map(id=>U.guns[id].registry));`);
  assert.deepEqual(JSON.parse(run('JSON.stringify(ships.map(e=>e.pilotLevel))')),levels);
  assert.deepEqual(JSON.parse(run('JSON.stringify(ships.map(e=>e.maxHealth))')),hulls);
  assert.deepEqual(JSON.parse(run('JSON.stringify(ships.map(e=>e.maxShield))')),shields);
  const scout=['Gunslinger Mk I','Gunslinger Mk I','Gunslinger Mk I','Gunslinger Mk II'];
  assert.deepEqual(JSON.parse(run('JSON.stringify(rosters)')),[index?scout:['Winchester Mk I','Gunslinger Mk I','Gunslinger Mk II','Gunslinger Mk II'],scout]);
  run(`flight.pos=V.add(leader.pos,[0,90,0]);focusId=leader.id;keyFlight('KeyO',{});const mail=leader.scanReport.magazines;
   focusId=ships[1].id;keyFlight('F4',{});const start=leader.pos.slice();for(let i=0;i<12;i++)updateFlight(.05);
   const moved=dist(start,leader.pos),pos=leader.pos.slice(),health=leader.health-=10,leg=leader.patrolLeg,clock=p.saffronPatrols.guildHeartbeat;
   save();startPilot('free');leader=group().find(e=>e.patrolPlace===0);`);
  assert.ok(run("mail.includes('20 ×')&&!mail.includes('mine')&&group().length===2&&moved>35&&leader.health===health&&dist(pos,leader.pos)<1e-6&&leader.patrolLeg===leg&&p.saffronPatrols.guildHeartbeat===clock&&flight.auto===leader.id"));
 }
});
test('an open beat turns back and a closed circuit crosses its final joint at the patrol guide range',()=>{
 const run=visit();
 for(const index of [0,1,3]){
  run(`var r=routes[${index}],last=r.guideLegs.length-1,leg=r.guideLegs[last],dir=V.unit(V.sub(leg[1],leg[0]));
   var state={system:'Texas',next:100*${index},wait:{}};
   at(${index},last);Math.random=()=>.01;placeSaffronWing(r,last,state,2);
   var lead=group().find(e=>e.saffronPatrol===r.key&&e.patrolPlace===0);lead.patrolReverse=false;
   lead.pos=V.sub(leg[1],V.mul(dir,501));flySaffronPatrol(lead,0);var far=lead.patrolLeg===last&&!lead.patrolReverse;
   lead.pos=V.sub(leg[1],V.mul(dir,499));flySaffronPatrol(lead,0);`);
  assert.ok(run('far&&(r.closed?lead.patrolLeg===0&&!lead.patrolReverse:lead.patrolLeg===last&&lead.patrolReverse)'));
 }
});
test('Guild densities are rolled on a three-second heartbeat, with a lawful cap, relief interval and chapter flight exclusion',()=>{
 const run=visit();
 run(`at(0);var r=routes[0],state={system:'Texas',next:0,wait:{}};
 const dice=n=>{Math.random=()=>n};
 dice(2/90);updateTexasGuildPatrols(routes,state,2.99);var waiting=!group().length;
 var bystander=add('traffic','Neutral freighter',V.add(flight.pos,[0,3000,0]),{faction:'Liberty Navy'});
 updateTexasGuildPatrols(routes,state,.011);var exact=!group().length;
 dice(.999);updateTexasGuildPatrols(routes,state,3);var noShip=!group().length;
 dice(.01);bystander.aggressed=true;updateTexasGuildPatrols(routes,state,.5);bystander.dead=true;
 updateTexasGuildPatrols(routes,state,3);var calm=!group().length;for(let k=0;k<11;k++)updateTexasGuildPatrols(routes,state,3);
 var formed=group().length;updateTexasGuildPatrols(routes,state,3);var same=group().length===formed;
 for(const e of group())e.dead=true;p.mission={source:'story',index:10,step:0,n:0,system:'Texas'};updateSaffronPatrols(100);var protectedRoute=activePatrolRoutes()===null&&!group().length;`);
 assert.ok(run('waiting&&exact&&noShip&&calm&&formed===2&&same&&protectedRoute'));
});
test('two nearby lawful ships admit a pair of Guild fighters and exclude a three-ship wing',()=>{
 const run=visit();
 run(`at(0);var state={system:'Texas',next:0,wait:{}};
 for(const height of [1100,2200])add('traffic','Civilian',V.add(flight.pos,[0,height,0]),{faction:'Liberty Navy'});
 var draws=[.001,.9];Math.random=()=>draws.shift()??.01;updateTexasGuildPatrols(routes,state,3);var excluded=!group().length;
 Math.random=()=>.001;updateTexasGuildPatrols(routes,state,3);`);
 assert.ok(run('excluded&&group().length===2'));
});

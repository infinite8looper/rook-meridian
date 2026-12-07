import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Kepler');flight.pos=V.add(asterCobaltCenter,[0,1500,0]);p.rep.Xenos=30;
 const living=()=>world.filter(e=>e.asterTrade&&!e.dead);
 const atNome=asterPopulationZones.find(z=>z.name==='Nome');
 const request={zone:atNome,pos:flight.pos,limit:9};
 const state={heartbeat:3,next:0};
 const rng=(values)=>{Math.random=()=>values.shift()??.15};
 const fixture=(offset,attrs)=>add('traffic','Test contact',V.add(flight.pos,offset),attrs);
 const reload=()=>{save();startPilot('free')};`);
 return run;
}
test('one physical three-second heartbeat survives an unoccupied interval and an airborne reload',()=>{
 const run=visit();
 run(`rng([]);updateAsterPopulation(1.25);reload();const held=p.asterTraffic.heartbeat;
 updateAsterPopulation(1.749);const quiet=!living().length;updateAsterPopulation(.001);
 const poses=JSON.stringify(living().map(e=>[e.pos,e.vel,e.asterGroup,e.asterSlot]));reload();`);
 assert.ok(run("held===1.75&&quiet&&living().length===2&&living().every(e=>e.asterTrade==='cobalt-guard')"));
 assert.ok(run('poses===JSON.stringify(living().map(e=>[e.pos,e.vel,e.asterGroup,e.asterSlot]))&&p.asterTraffic.heartbeat===3'));
});
test('density samples the request sphere at 3,750 metres, gates before the draw and can admit a whole wing past density',()=>{
 const run=visit();
 run(`const probes=Array.from({length:8},(_,i)=>fixture([3750,0,0],{faction:'Zoners'}));
 const beyond=fixture([3750.01,0,0],{faction:'Zoners'});Math.random=()=>.1;
 const equal=tryAsterPopulation(request,state);rng([.09999,.2,.8]);const admitted=tryAsterPopulation(request,state);`);
 assert.ok(run("!equal&&admitted&&living().length===3&&living().every(e=>e.asterTrade==='cobalt-guard')"));
});
test('relative weights include the upper boundary and retry remaining rows when placement fails',()=>{
 const run=visit();
 run(`const selected=[];const originalSpawn=spawnAsterPopulationRow;
 spawnAsterPopulationRow=(z,s,role)=>{selected.push(role);if(selected.length>1)s.next++};
 rng([0,7/63,.99]);const placed=tryAsterPopulation(request,state);spawnAsterPopulationRow=originalSpawn;`);
 assert.equal(run('placed'),true);
 assert.deepEqual(JSON.parse(run('JSON.stringify(selected)')),['cobalt-scout','cobalt-trader']);
});
test('tradelane gets first try beside Ames, then its additive neighbor, with a separate forward request outside 2 km',()=>{
 const run=visit();
 run(`const north=asterPopulationZones[1],axis=V.basis(asterNorthYaw)[2],nearEnd=V.add(north.center,V.mul(axis,-15000));
 const overlap=asterPopulationRequests(nearEnd,V.basis(0));const toward=V.basis(0,-Math.PI/2,0);
 const above=V.add(atNome.center,[0,10000,0]);
 const forward=asterPopulationRequests(above,toward),behind=asterPopulationRequests(above,V.basis(0,Math.PI/2));
 const margin=asterPopulationRequests(V.add(atNome.center,[0,8999.99,0]),toward);
 const edge=asterPopulationRequests(V.add(atNome.center,[0,9000,0]),toward);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(overlap.map(r=>r.zone.name))')),['North lane','South lane','Ames']);
 assert.ok(run('overlap[0].limit===6&&overlap[1].limit===6'));
 assert.ok(run("forward.find(r=>r.zone===atNome)?.limit===2&&!behind.some(r=>r.zone===atNome)&&margin[0].limit===9&&edge[0].limit===2"));
 assert.ok(run('dist(above,forward.find(r=>r.zone===atNome).pos)===5000'));
});
test('hostile contacts accumulate through one fight and calm relief survives a reload',()=>{
 const run=visit();
 run(`const craft=Array.from({length:6},(_,i)=>fixture([0,2400+i,0],{faction:'Xenos'}));
 p.rep.Xenos=-59;updateAsterPopulation(.1);const green=!p.asterTraffic.battleCount;
 p.rep.Xenos=-60;updateAsterPopulation(.1);const six=p.asterTraffic.battleCount;
 craft[0].dead=true;updateAsterPopulation(.1);const stillSix=p.asterTraffic.battleCount;
 craft.forEach(e=>e.dead=true);updateAsterPopulation(.1);const justCalm=p.asterTraffic.calmAge;
 Math.random=()=>.999;updateAsterPopulation(14.9);reload();const savedCalm=p.asterTraffic.calmAge;
 rng([]);const denied=tryAsterPopulation(request,p.asterTraffic);
 updateAsterCombat(p.asterTraffic,5.1);const allowed=tryAsterPopulation(request,p.asterTraffic);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([green,six,stillSix,justCalm,savedCalm,denied,allowed])')),[true,6,6,0,14.9,false,true]);
});
test('an older in-flight zone countdown finishes the visit and a new entry uses the shared heartbeat',()=>{
 const run=visit();
 run(`p.asterTraffic={next:2,wait:12,cobaltWait:.4};reload();rng([]);updateAsterPopulation(.39);const quiet=!living().length;
 updateAsterPopulation(.02);const restored=living().length===2&&living()[0].asterGroup===2;
 arrive('Colorado');arrive('Kepler');updateAsterPopulation(.1);`);
 assert.ok(run('quiet&&restored&&p.asterTraffic.next===0&&p.asterTraffic.heartbeat===2.9'));
});

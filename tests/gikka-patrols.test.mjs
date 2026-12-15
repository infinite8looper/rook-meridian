import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function survey(){
 const {run}=game();
 run(`p.rep.Corsairs=0;arrive('Sigma-19');const route=activePatrolRoutes()[0],ships=()=>world.filter(e=>e.saffronPatrol&&!e.dead);
 const stop=(at)=>{flight.pos=at.slice();flight.auto=null;flight.vel=[0,0,0];flight.throttle=0};
 const scoutAt=V.add(gikkaField.pos,[5000,650,-4000]),beatAt=V.mix(...route.legs[2],.5);
 const tick=dt=>updateSaffronPatrols(dt),resume=()=>{save();startPilot('free')};`);return run;
}
test('the five physical Corsair cylinders use their own translated centres, signed bearings and closed guide',()=>{
 const r=survey();
 const points=[[19049,22904],[18368,14841],[23008,12600],[21614,16421],[20601,22985]];
 for(const [i,[x,z]] of points.entries()){
  assert.ok(r(`(()=>{const [a,b]=route.legs[${i}],center=veil19Point([${x},0,${z}]);
   return dist(V.mix(a,b,.5),center)<1e-8&&insideSaffronLeg([a,b],V.add(center,[0,749.999,0]))&&
    !insideSaffronLeg([a,b],V.add(center,[0,750.001,0]))&&dist(b,route.legs[(${i}+1)%5][0])<50&&
    dist(route.guideLegs[${i}][1],route.guideLegs[(${i}+1)%5][0])<1e-8})()`));
 }
 r('stop(beatAt);recordPatrolDiscoveries();resume()');
 assert.equal(r("knownPatrolSegments().map(q=>q.key+':'+q.weights).join()"),'bw07/corsairs2/3:Corsairs,10');
});
test('a D10 patrol lead and D9 wings arrive in cruise with four individual guns, keep F4, and follow the next leg after Continue',()=>{
 const r=survey();
 r(`stop(beatAt);Math.random=()=>.01;tick(2.99);
 const delayed=ships().length===0;tick(.011);
 const wing=ships(),lead=wing[0],pos=lead.pos.slice(),origin=lead.patrolLeg;
 const order=wing.map(e=>e.pilotLevel);const stores=[lead.disruptorStock,lead.mineStock,lead.cmStock];
 const guns=lead.gunLoadout.map(i=>U.guns[i].registry);
 flight.pos=V.add(lead.pos,[0,160,0]);focusId=lead.id;keyFlight('KeyO',{});keyFlight('F4',{});
 const scan=lead.scanReport;lead.health-=17;lead.fittingHealth={g0:20};const hp=lead.health;
 for(let i=0;i<6;i++)updateFlight(.04);const pose=JSON.stringify([lead.pos,lead.vel,lead.yaw,lead.cruise]);resume();
 const e=ships()[0];const recovered=JSON.stringify([e.pos,e.vel,e.yaw,e.cruise])===pose;
 const dir=V.unit(V.sub(route.guideLegs[origin][1],route.guideLegs[origin][0]));e.patrolReverse=false;
 e.pos=V.sub(route.guideLegs[origin][1],V.mul(dir,499));flySaffronPatrol(e,0);`);
 assert.deepEqual([...r('order')],[10,9,9]);assert.deepEqual([...r('stores')],[5,5,20]);
 assert.deepEqual([...r('guns')],['Angelito Mk II','Angelito Mk II','Angelito Mk II','Angelito Mk I']);
 assert.ok(r("delayed&&scan.weapons.length>=4&&recovered&&e.health===hp&&e.fittingHealth.g0===20&&e.patrolLeg===3&&flight.auto===e.id"),r('JSON.stringify([delayed,scan.weapons,recovered,e.health,hp,e.fittingHealth,e.patrolLeg,flight.auto,e.id])'));
});
test('the field uses its own scout permutation, density and relief time, apart from the attack path',()=>{
 const r=survey();
 r(`stop(scoutAt);const pop=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 const roll=n=>Math.random=()=>n;roll(6/17);tick(3);const exact=ships().length===0;
 roll(.01);tick(3);const solo=ships().map(e=>e.pilotLevel);const scouts=ships()[0];
 const fix=scouts.wanderOrder.point.slice();resume();const kept=dist(fix,ships()[0].wanderOrder.point);
 const bad=add('traffic','Hostile test ship',V.add(flight.pos,[800,0,0]),{faction:'Corsairs',retaliating:true});
 tick(.05);bad.dead=true;tick(.05);const n=ships().length;for(let i=0;i<9;i++)tick(3);
 const calm=ships().length===n;let rolls=[.001,.001,.8];Math.random=()=>rolls.shift()??.02;
 tick(3);const levels=ships().map(e=>e.pilotLevel);`);
 assert.ok(r('exact&&calm&&kept===0'));assert.deepEqual([...r('solo')],[10]);assert.deepEqual([...r('levels')],[10,10,10]);
});
test('an old airborne pilot and active story retain the previous traffic until an eligible visit',()=>{
 const r=survey();r(`stop(beatAt);delete p.gikkaPatrolSurvey;resume();const old=activePatrolRoutes()===null;
 p.mission={source:'story',index:10,step:0,system:'New York'};arrive('Sigma-17');arrive('Sigma-19');
 const quiet=activePatrolRoutes()===null;delete p.mission;arrive('Sigma-17');arrive('Sigma-19');`);
 assert.ok(r('old&&quiet&&activePatrolRoutes()?.length===2&&!ships().length'));
});
test('surrendered Gold stays aboard the same scanned Corsair after Continue',()=>{
 const r=survey();
 r(`stop(beatAt);Math.random=()=>.01;tick(3);const corsair=ships()[0];
 stop(V.add(corsair.pos,[0,60,70]));radio=null;p.cargo={Gold:3};customsTimer=0;ambient(.05);
 const requested=p.policeWatch?.order?.good,callerSlot=flight.inspector?.patrolSlot;
 keyFlight('F7',{});for(let i=0;i<10;i++)updateFlight(.04);resume();
 const receiver=ships().find(e=>e.patrolSlot===callerSlot);
 const resumedPull=flight.inspector===receiver&&p.policeWatch?.order?.tow?.haul>0&&!receiver.cargo.Gold;
 for(let i=0;i<40&&p.policeWatch.order;i++)updateFlight(.04);
 resume();const received=ships().find(e=>e.patrolSlot===callerSlot);scanShip(received);`);
 assert.ok(r("requested==='Gold'&&resumedPull&&!p.cargo.Gold&&!p.policeWatch.order&&received.scanReport.cargo.Gold===3"));
 assert.ok(r("received.demandReceipt?.count===3"));
});

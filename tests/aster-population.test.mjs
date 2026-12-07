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
for(const port of ['Ames Research Station','Nome Base']){
 test(port+' launches into local traffic at the ship’s release position before the first heartbeat',()=>{
  const run=visit();
  run(`const port=laneRoutePort('${port}');p.port=port.name;mode='station';page='concourse';rng([]);
   const draws=[],populate=populateAsterArrival;
   populateAsterArrival=pos=>{draws.push(pos.slice());return populate(pos)};
   launch();const inBay=flight.sequence?.kind==='launch'&&draws.length===0;
   finishApproach();const released=draws.length===1&&dist(draws[0],flight.pos)<.001;
   const manifest=()=>JSON.stringify(living().map(e=>[e.asterGroup,e.asterSlot,e.pos,e.vel]));
   const groups=p.asterTraffic.next,before=manifest();reload();`);
  assert.ok(run('inBay&&released&&groups>0&&living().length>0'));
  assert.ok(run('p.asterTraffic.next===groups&&manifest()===before&&draws.length===1'));
 });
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
 spawnAsterPopulationRow=(z,s,role)=>{selected.push(role);if(selected.length>1){s.next++;fixture([100,0,0],{})}};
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

test('arrival fills relative zone shares with whole formations, refreshing contacts between batches',()=>{
 const run=visit();
 run(`const admitted=[];const north=asterPopulationZones[1],axis=V.basis(asterNorthYaw)[2];
 const nearEnd=V.add(north.center,V.mul(axis,-15000));
 const originalDraw=drawAsterPopulation;drawAsterPopulation=(zone,pos,s,limit)=>{admitted.push([zone.name,limit]);return limit};
 populateAsterArrival(nearEnd);drawAsterPopulation=originalDraw;`);
 // Budget 6; 15/15/10 repop gives targets 1.714/1.714/2.571.
 assert.deepEqual(JSON.parse(run('JSON.stringify(admitted)')),[['North lane',1],['North lane',1],['South lane',1],['South lane',1],['Ames',2],['Ames',2]]);
});
test('the initial single-player fill ignores existing neutral density and the view-ahead pool',()=>{
 const run=visit();
 run(`Math.random=()=>.15;const existing=Array.from({length:12},(_,i)=>fixture([0,300+i*3,0],{faction:'Zoners'}));
 const from=V.add(atNome.center,[0,10000,0]);populateAsterArrival(from);const aheadOnly=living().length;
 populateAsterArrival(flight.pos);const filled=living().length;
 const overlap=living().some((e,i)=>living().slice(i+1).some(q=>dist(e.pos,q.pos)<1));`);
 assert.ok(run('aheadOnly===0&&filled>=9&&!overlap&&p.asterTraffic.heartbeat===3'));
});
test('arrival honors the job exclusion, older local timers and story isolation',()=>{
 const run=visit();run(`Math.random=()=>.15;
 p.mission={source:'job',asterFieldTraffic:true,step:0,system:'Kepler',def:{steps:[{kind:'courierCheck'}]},asterBattleSites:[asterCobaltCenter]};
 populateAsterArrival(asterCobaltCenter);const protectedSite=!living().length;
 p.mission=null;p.asterTraffic={next:2,wait:4};populateAsterArrival(asterCobaltCenter);const oldClock=p.asterTraffic.wait===4&&!living().length;
 delete p.asterTraffic;p.mission={source:'story'};populateAsterArrival(asterCobaltCenter);`);
 assert.ok(run('protectedSite&&oldClock&&!p.asterTraffic&&!living().length'));
});

test('a south lane convoy cannot enter an armed job site through its trailing seat',()=>{
 const run=visit();
 run(`flight.pos=asterTradeCenter.slice();Math.random=()=>.1;
 const south=asterPopulationZones.find(z=>z.name==='South lane');
 spawnAsterPopulationRow(south,state,'company',flight.pos);
 const [lead,tail]=living(),site=V.add(tail.pos,V.mul(V.unit(V.sub(tail.pos,lead.pos)),9999));
 const positions=[flight.pos,lead.pos,tail.pos].map(pos=>dist(pos,site));
 const group=state.next;living().forEach(e=>e.dead=true);
 p.mission={source:'job',asterFieldTraffic:true,step:0,system:'Kepler',def:{steps:[{kind:'courierCheck'}]},asterBattleSites:[site]};
 const blocked=drawAsterPopulation(south,flight.pos,state,1);
 const denied=blocked===0&&state.next===group&&living().length===0;
 delete p.mission.asterBattleSites;const clear=drawAsterPopulation(south,flight.pos,state,1);`);
 assert.ok(run('positions[0]>10000&&positions[1]>10000&&Math.abs(positions[2]-9999)<1e-6'));
 assert.ok(run('denied&&clear===2&&living().length===2'));
});

test('only a real pilot coupling fills the endpoint, and a saved formation ride never fills it twice',()=>{
 const run=visit();run(`const entry=asterLaneEnd(true,true),exit=getE(entry.mate),wingPos=entry.pos.slice();
 const leader=createAsterTrader(4,'freighter',0,27,false,false,wingPos);
 p.asterTraffic={next:28,heartbeat:2.25};Math.random=()=>.15;
 const other=createAsterTrader(4,'freighter',0,26,false,false,V.add(wingPos,[0,60,0]));
 startNpcLane(other,entry,exit);const npcAlone=p.asterTraffic.next===28&&!transit;
 flight.pos=V.add(entry.pos,[5,0,-10]);flight.vel=[0,0,0];focusId=leader.id;
 keyFlight('F4',{});startNpcLane(leader,entry,exit);const coupled=!!transit?.formation;
 const dispatched=p.asterTraffic.next;updateNpcLane(leader,.2);updateFormationLane(.2);
 const pilotState=()=>JSON.stringify([transit.age,transit.startAge,transit.offset,transit.slot,flight.pos,flight.vel]);
 const before=pilotState();reload();const resumed=pilotState()===before&&!!getE(transit.formation)?.asterTrade;
 keyFlight('Escape',{});save();reload();`);
 assert.ok(run('npcAlone&&coupled&&dispatched>28&&resumed&&p.asterTraffic.next===dispatched&&!transit'));
});

test('Best Path across both Kepler lanes resumes its two couplings and the final gate approach',()=>{
 const run=visit();
 run(`Math.random=()=>.15;
 const first=asterLaneEnd(true,true),axis=V.unit(V.sub(getE(first.mate).pos,first.pos));
 flight.pos=V.sub(first.pos,V.mul(axis,8));flight.speed=flight.throttle=0;flight.vel=[0,0,0];
 flight.yaw=Math.atan2(axis[0],axis[2]);flight.pitch=Math.asin(axis[1]);flight.direction=V.basis(flight.yaw,flight.pitch);
 const destination=()=>world.find(e=>e.kind==='gate'&&e.destination==='Shikoku');
 const courseShape=()=>{const c=flight.localCourse;
  return c&&JSON.stringify([getE(c.destination)?.name,c.used.map(id=>gridKey(getE(id))),c.itinerary.map(id=>gridKey(getE(id)))])};
 const fill=populateAsterArrival,ends=[];
 populateAsterArrival=pos=>{ends.push(pos.slice());return fill(pos)};
 const ordered=plotLocalCourse(destination());
 for(let i=0;i<120&&!transit;i++)updateFlight(.02);
 const plans=flight.localCourse.itinerary.map(id=>gridKey(getE(id)));
 updateFlight(.2);const firstPlan=courseShape(),firstAge=transit.age;reload();`);
 assert.ok(run('ordered&&plans.length===2&&ends.length===1&&transit?.age===firstAge&&courseShape()===firstPlan'));
 run(`while(transit)updateTransit(.1);
 startPilot('free'); // use the automatic release save before any further flight
 const next=gridKey(getE(flight.auto));
 for(let i=0;i<800&&!transit;i++)updateFlight(.05);`);
 assert.ok(run('JSON.stringify(next)===JSON.stringify(plans[1])&&JSON.stringify(gridKey(transit?.e))===JSON.stringify(plans[1])&&ends.length===2'));
 run(`updateFlight(.2);const secondPlan=courseShape(),secondAge=transit.age;reload();`);
 assert.ok(run('flight.localCourse?.used.length===2&&transit?.age===secondAge&&courseShape()===secondPlan&&ends.length===2'));
 run(`while(transit)updateTransit(.1);startPilot('free');`);
 assert.ok(run("flight.autoMode==='goto'&&getE(flight.auto)===destination()&&flight.localCourse.itinerary.length===0&&ends.length===2"));
 run(`const beginRange=dist(flight.pos,navigationPoint(destination()));
 for(let i=0;i<3000&&flight.auto;i++)updateFlight(.05);
 const endRange=dist(flight.pos,navigationPoint(destination()));`);
 assert.ok(run("!flight.auto&&!flight.localCourse&&!transit&&p.system==='Kepler'&&endRange<beginRange&&ends.length===2"));
});

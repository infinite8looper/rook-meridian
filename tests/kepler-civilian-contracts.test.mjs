import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function coloradoCourier(slot='free'){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('${slot}');p.chapter=${slot==='classic'?13:0};arrive('Colorado');
 const pier=world.find(e=>e.kind==='station');p.port=pier.name;mode='station';let offer;
 for(boardSeed=0;!offer&&boardSeed<1500;boardSeed++)offer=jobs().find(j=>j.kind==='Courier'&&j.system==='Kepler'&&j.steps[0].variant===0);
 if(!offer)throw Error('Missing Colorado to Kepler offer');startMission('job',0,offer);finishApproach();
 const look=e=>{flight.pos=V.add(e.pos,[0,0,-40]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=e.id};
 look(world.find(e=>e.courierRole==='loader'));hail();updateCourier(1);
 look(world.find(e=>e.courierPacket&&!e.dead));keyFlight('KeyB',{shiftKey:true});updateSalvageTractor(1.1);
 const seal=p.mission.courier.seal;
 function flyToKepler(kind){
  const mouth=world.find(e=>e.kind===kind&&e.destination==='Kepler');
  flight.pos=kind==='gate'?builtGatePoint(mouth,builtGateDockMount):holeDockMount(mouth);focusId=mouth.id;keyFlight('F3',{});
  for(let i=0;i<100&&!transit;i++)updateFlight(.02);
  if(!transit?.passagePhase)throw Error('No surveyed transit');
  for(let i=0;i<150&&transit?.passagePhase!=='in';i++)updateTransit(.1);
 }
 const shape=()=>[world.filter(e=>e.gridRings).length,world.filter(e=>e.burialSerial&&e.kind==='wreck').length,
  world.filter(e=>e.kind==='brokenRelay').length,world.filter(e=>e.kind==='planet').length,
  laneRoutePort('Nome Base').stationGuns?.length,laneRoutePort('Ames Research Station').stationGuns?.length];`);
 return run;
}
for(const [slot,kind] of [['free','gate'],['classic','hole']]){
 test(slot+' courier activates Kepler on first '+kind+' entry and restores the new population and its sealed dispatch during arrival',()=>{
  const run=coloradoCourier(slot);
  assert.ok(run("!p.visited.includes('Kepler')&&p.mission.asterFieldTraffic&&courierLoad()===1"));
  run(`p.rep.Xenos=30;const original=Math.random;Math.random=()=>.15;
   flyToKepler('${kind}');const residents=()=>world.filter(e=>e.asterTrade&&!e.dead);
   const poses=()=>JSON.stringify(residents().map(e=>[e.asterSerial,e.asterTrade,e.pos,e.vel,e.health]));
   const firstArrival=poses(),nextSerial=p.asterTraffic.next,initialClock=p.asterTraffic.heartbeat;
   for(let i=0;i<65;i++)updateFlight(.05);
   const beforeRestore=poses(),incoming=flight.pos.slice();save();startPilot('${slot}')`);
  assert.deepEqual(JSON.parse(run('JSON.stringify(shape())')),[11,3,9,0,4,6]);
  assert.ok(run("dist(incoming,flight.pos)===0&&transit?.passagePhase==='in'&&dist(laneRoutePort('Ames Research Station').pos,[-174,50,620])===0"));
  assert.ok(run('initialClock===3&&nextSerial>0&&beforeRestore!==firstArrival&&poses()===beforeRestore&&p.asterTraffic.next===nextSerial'));
  run(`while(transit)updateFlight(.05);
   const released=p.asterTraffic.next===nextSerial;const exitPos=flight.pos.slice();
   const firstSeen=residents().filter(e=>dist(e.pos,exitPos)<5000);
   look(firstSeen[0]);keyFlight('KeyO',{});
   const read=!!firstSeen[0].scanReport;
   Math.random=original;look(world.find(e=>e.courierRelay));keyFlight('KeyO',{});`);
  assert.ok(run("released&&read&&courierLoad()===1&&p.mission.courier.seal===seal&&p.mission.step===2"));
 });
}
test('a Colorado job predating the Kepler survey keeps its original planetary chart and stored contract fix',()=>{
 const run=coloradoCourier();run(`delete p.mission.asterFieldTraffic;flyToKepler('gate');
 for(let i=0;i<80&&transit;i++)updateTransit(.1);const old=p.mission.courier.site.slice();save();startPilot('free');
 const legacy=!chartedAster()&&!!laneRoutePort('Kepler I')&&dist(p.mission.courier.site,old)===0;
 arrive('Colorado');arrive('Kepler');look(world.find(e=>e.courierRelay));keyFlight('KeyO',{});`);
 assert.ok(run("legacy&&!chartedAster()&&p.mission.step===2&&courierLoad()===1"));
});
test('an armed Kepler battle exclusion follows the job across saves and keeps separate Texas coordinates',()=>{
 const {run}=game();
 run(`arrive('Kepler');const site=asterGateZones.Shikoku.center.slice();
 p.mission={source:'job',asterFieldTraffic:true,texasFieldTraffic:true,system:'Kepler',step:0,def:{steps:[{kind:'bounty',leg:0}]},
  bounty:{sites:[site],leg:0},texasBattleSites:[[0,0,0]]};
 const tick=dt=>updateAsterPopulation(dt);Math.random=()=>.001;
 flight.pos=V.add(site,[0,10001,0]);tick(.1);const before=!p.mission.asterBattleSites;
 flight.pos=V.add(site,[0,9999,0]);tick(.1);const armed=dist(p.mission.asterBattleSites[0],site)===0;
 flight.pos=V.add(site,[100,0,0]);tick(10);const blocked=!world.some(e=>e.asterTrade);
 flight.pos=V.add(asterGateZones.Colorado.center,[0,2400,0]);tick(3);
 const independent=world.some(e=>e.asterGate==='Colorado')&&p.mission.texasBattleSites.length===1;
 save();const record=JSON.parse(localStorage.getItem(slotKey('free'))).mission;`);
 assert.ok(run('before&&armed&&blocked&&independent&&record.asterBattleSites.length===1&&dist(record.asterBattleSites[0],site)===0'));
});

test('a lane convoy cannot materialize inside a battle sphere just across its boundary from the pilot',()=>{
 const {run}=game();
 run(`arrive('Kepler');const state={next:0};
 flight.pos=asterTradeCenter.slice();Math.random=()=>.1;
 spawnAsterTrade(state,6,true);const baseline=world.filter(e=>e.asterTrade);
 const lead=baseline.find(e=>!e.asterSlot),axis=V.unit(V.sub(lead.pos,flight.pos));
 const edge=V.add(lead.pos,V.mul(axis,9999));baseline.forEach(e=>e.dead=true);
 p.mission={source:'job',system:'Kepler',asterFieldTraffic:true,step:0,def:{steps:[{kind:'courierCheck'}]},asterBattleSites:[edge]};
 const pilotClear=!asterBattleAtPilot()&&dist(flight.pos,edge)>10000;
 spawnAsterTrade(state,6,true);const denied=state.next===1&&!world.some(e=>e.asterTrade&&!e.dead);
 delete p.mission.asterBattleSites;spawnAsterTrade(state,6,true);const resumedConvoy=world.find(e=>e.asterTrade&&!e.dead);
 `);
 assert.ok(run('pilotClear&&denied&&resumedConvoy?.npcLane&&dist(resumedConvoy.pos,lead.pos)<1e-8'));
});

for(const [south,gateward] of [[true,false],[false,true]]){
 test('signed courier prepares the '+(south?'southern Ames':'northern gate')+' lane exit on coupling and resumes the ride once',()=>{
  const run=coloradoCourier();run(`Math.random=()=>.15;flyToKepler('gate');while(transit)updateTransit(.05);
   const entry=asterLaneEnd(${south},${!gateward}),exit=getE(entry.mate);
   const bearing=V.unit(V.sub(exit.pos,entry.pos));flight.pos=V.sub(entry.pos,V.mul(bearing,6));
   flight.yaw=Math.atan2(bearing[0],bearing[2]);flight.pitch=Math.asin(bearing[1]);flight.direction=V.basis(flight.yaw,flight.pitch);
   flight.speed=flight.throttle=0;flight.vel=[0,0,0];focusId=entry.id;
   const neighbor=getE(exit.gridRings[exit.gridIndex===0?1:exit.gridIndex-1]);
   const expected=V.add(exit.pos,V.mul(V.unit(V.sub(exit.pos,neighbor.pos)),1200));
   const start=p.asterTraffic.next,sameClock=p.asterTraffic.heartbeat,requests=[];
   const realFill=populateAsterArrival;populateAsterArrival=pos=>{requests.push(pos.slice());return realFill(pos)};
   keyFlight('F3',{});for(let i=0;i<120&&!transit;i++)updateFlight(.01);
   const newer=()=>world.filter(e=>!e.dead&&e.asterGroup>=start);
   const closeAtCoupling=newer().filter(e=>dist(e.pos,expected)<5000).length;
   const beforeBeat=p.asterTraffic.heartbeat<=sameClock&&p.asterTraffic.heartbeat>2;
   const finish=p.asterTraffic.next,renderState=()=>JSON.stringify([transit.age,flight.pos,flight.vel,newer().map(e=>[e.asterSerial,e.pos,e.vel,e.health])]);
   for(let i=0;i<24;i++)updateFlight(.05);const flying=renderState();save();startPilot('free');const exact=renderState()===flying;
   for(let i=0;i<800&&transit;i++)updateFlight(.05);const exitCount=p.asterTraffic.next;save();startPilot('free');`);
  assert.ok(run('closeAtCoupling>0&&finish>start&&exact&&exitCount===finish&&p.asterTraffic.next===finish&&!transit&&beforeBeat&&requests.length===1&&dist(requests[0],expected)<1e-8'));
  assert.ok(run('courierLoad()===1&&p.mission.courier.seal===seal&&dist(flight.pos,expected)<1200'));
 });
}

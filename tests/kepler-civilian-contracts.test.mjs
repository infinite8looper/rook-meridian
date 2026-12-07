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
 test(slot+' courier activates Kepler on first '+kind+' entry and resumes its physical dispatch and guard patrol',()=>{
  const run=coloradoCourier(slot);
  assert.ok(run("!p.visited.includes('Kepler')&&p.mission.asterFieldTraffic&&courierLoad()===1"));
  run(`flyToKepler('${kind}');updateTransit(3.25);const incoming=flight.pos.slice();save();startPilot('${slot}')`);
  assert.deepEqual(JSON.parse(run('JSON.stringify(shape())')),[11,3,9,0,4,6]);
  assert.ok(run("dist(incoming,flight.pos)===0&&transit?.passagePhase==='in'&&dist(laneRoutePort('Ames Research Station').pos,[-174,50,620])===0"));
  run(`for(let i=0;i<60&&transit;i++)updateTransit(.1);
   flight.pos=V.add(asterCobaltCenter,[0,1500,0]);p.rep.Xenos=30;
   const guards=()=>world.filter(e=>e.asterCobalt&&!e.dead);
   const original=Math.random;Math.random=()=>.15;
   updateAsterHoleTraffic(9.9);const quiet=!guards().length;updateAsterHoleTraffic(.11);Math.random=original;
   const pose=()=>JSON.stringify(guards().map(e=>[e.asterSerial,e.pos,e.vel,e.health]));
   const before=pose();save();startPilot('${slot}');const resumed=before===pose();
   look(world.find(e=>e.courierRelay));keyFlight('KeyO',{});`);
  assert.ok(run("quiet&&guards().length===2&&resumed&&courierLoad()===1&&p.mission.courier.seal===seal&&p.mission.step===2"));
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
 const tick=dt=>updateAsterGateTraffic(dt);Math.random=()=>.001;
 flight.pos=V.add(site,[0,10001,0]);tick(.1);const before=!p.mission.asterBattleSites;
 flight.pos=V.add(site,[0,9999,0]);tick(.1);const armed=dist(p.mission.asterBattleSites[0],site)===0;
 flight.pos=V.add(site,[100,0,0]);tick(10);const blocked=!world.some(e=>e.asterTrade);
 flight.pos=V.add(asterGateZones.Colorado.center,[1000,0,0]);tick(10);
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

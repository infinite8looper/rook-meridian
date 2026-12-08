import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Texas');const gate=laneRoutePort('gate:Hudson'),port=laneRoutePort('Houston'),
 terminal=hudsonLaneEnd(true),first=hudsonLaneEnd(false),gateAxis=V.unit(V.sub(terminal.pos,first.pos));
 const state=p.saffronPatrols={system:'Texas',next:0,wait:{},guildHeartbeat:2.25};
 const ships=()=>world.filter(e=>e.saffronPatrol&&!e.dead),group=()=>ships().filter(e=>e.hudsonOrder);
 const pilotAt=point=>{flight.pos=point.slice();flight.vel=[0,0,0];flight.throttle=flight.speed=0};
 pilotAt(V.add(gate.pos,[0,600,0]));Math.random=seeded('Hudson test flight');`);
 return run;
}

test('the Hudson gate, Navy cylinder, lane box and eastern scouts keep their own density and geometry',()=>{
 const run=visit();
 assert.deepEqual(JSON.parse(run('JSON.stringify(hudsonLocalZones.map(z=>[z.density,z.repop,z.battle,z.relief]))')),[[10,10,4,15],[6,15,4,15],[3,90,4,30],[3,25,4,35]]);
 assert.ok(run(`regionalPopulationRequests(hudsonLocalZones,gate.pos).some(r=>r.zone===hudsonDistrictGate&&r.limit===10)&&
  regionalPopulationRequests(hudsonLocalZones,terminal.pos).some(r=>r.zone===hudsonDistrictLane)&&
  hudsonDistrictLane.priorityRadius===0&&gikkaPopulationDistance(hudsonDistrictLane,mountToWorld([810,0,0],hudsonDistrictLane.center,hudsonDistrictLane.basis,1))>10&&
  hudsonPatrol.legs.length===1&&Math.abs(dist(...hudsonPatrol.legs[0])-105017)<1e-6&&activePatrolSegments().find(s=>s.key==='li04/navy1/1').weights[0][0]==='Liberty Navy'`));
 run(`const counts=new Set(),fleets=new Set();for(let n=0;n<300;n++){
  const pat=hudsonManifest('transport');counts.add(pat.route.hudsonCargo);fleets.add(pat.route.fleet)
 }const q={zone:hudsonDistrictGate,pos:flight.pos,arrival:true};state.battleCount=4;const fighting=drawHudsonEncounter(q,state);state.battleCount=0;state.calmAge=14.999;const relief=drawHudsonEncounter(q,state);`);
 assert.ok(run('counts.size===2&&fleets.size===5&&fighting===0&&relief===0'));
});

test('actual cargo and return manifests distinguish the Houston and Hudson directions and survive cold Continue',()=>{
 const run=visit();
 run(`for(let n=0;n<120&&!(group().some(e=>e.hudsonOrder.end==='gate'&&e.hudsonOrder.job==='transport')&&group().some(e=>e.hudsonOrder.end==='Houston'));n++)
  drawHudsonShips({zone:hudsonDistrictGate,pos:flight.pos,arrival:true},['transport'],state);
 const sh=group().find(e=>e.hudsonOrder.end==='gate'&&e.hudsonOrder.job==='transport'),empty=group().find(e=>e.hudsonOrder.end==='Houston'&&e.hudsonOrder.job==='transport');
 const before={...sh.cargo};pilotAt(V.add(sh.pos,[0,140,0]));focusId=sh.id;keyFlight('KeyO',{});const result=sh.scanReport;
 const ids=group().map(e=>[e.patrolSlot,e.hudsonOrder,e.cargo,e.pos,e.vel]);
 save();startPilot('free');const restored=group().map(e=>[e.patrolSlot,e.hudsonOrder,e.cargo,e.pos,e.vel]);`);
 assert.ok(run(`result.ship==='Four-pod Transport'&&result.role==='Transport pilot'&&result.destination===gate.name&&result.weapons.length===5&&
  Object.values(before)[0]===799999&&CommodityMarkets.stock('Texas','Houston').includes(Object.keys(before)[0])&&
  empty.hudsonOrder.good&&!Object.keys(empty.cargo).length&&JSON.stringify(ids)===JSON.stringify(restored)&&p.saffronPatrols.guildHeartbeat===2.25`));
});

test('lane passengers move forward in the surveyed bore, including cargo, escort, and the pilot attached on Continue',()=>{
 const run=visit();
 run(`const along=V.sub(terminal.pos,V.mul(gateAxis,2000));pilotAt(V.add(along,[0,600,0]));
 const req={zone:hudsonDistrictLane,pos:flight.pos,arrival:true};
 for(let n=0;n<20&&!group().length;n++)drawHudsonShips(req,['freighter'],state);
 const leader=group()[0],lane=leader.npcLane,route=currentPatrolRoute(leader.saffronPatrol),before=leader.pos.slice();
 updateNpcLane(leader,.03);const advance=V.dot(V.sub(leader.pos,before),lane.axis);
 pilotAt(V.add(leader.pos,[0,12,-54]));flight.auto=leader.id;flight.autoMode='formation';coupleFormation(leader,getE(lane.entry));
 const read=()=>JSON.stringify([flight.pos,flight.vel,transit.age,transit.offset,group().map(e=>[e.pos,e.vel,e.hudsonOrder,e.cargo,e.npcLane.age])]);
 const flightRecord=read();save();startPilot('free'); const reloaded=read();`);
 assert.ok(run(`advance>0&&advance<=75.01&&leader.hudsonOrder.job==='freighter'&&leader.gunLoadout.length===2&&leader.turretLoadout.length===5&&
  (leader.hudsonOrder.end==='gate'?Object.values(leader.cargo)[0]===63:!Object.keys(leader.cargo).length)&&flightRecord===reloaded`));
});

test('fresh visits opt in, old saved approaches retain their existing population, and filed battle sites protect approaching crews',()=>{
 const run=visit();
 run(`const mark=flight.pos.slice();p.mission={source:'job',system:'Texas',step:0,texasFieldTraffic:true,def:{steps:[{kind:'bounty',leg:0}]},bounty:{sites:[mark]}};
 populateHudsonArrival(flight.pos);const quiet=!ships().length&&texasBattleExclusions().length===1;
 p.mission=null;delete p.texasHudsonSurvey;save();startPilot('free');const legacy=!p.texasHudsonSurvey&&activePatrolSegments().length===46;
 arrive('Hudson');arrive('Texas');const fresh=p.texasHudsonSurvey;pilotAt(gate.pos);p.mission={source:'story'};populateHudsonArrival(flight.pos);`);
 assert.ok(run('quiet&&legacy&&fresh===1&&!ships().length'));
});

test('a Houston-bound commercial ship and its wing keep station, unload at the physical ring, then take the other bore back to Hudson',()=>{
 const run=visit();
 run(`const req={pos:flight.pos,zone:hudsonDistrictGate,arrival:true};
 for(let i=0;i<45&&!group().some(e=>e.patrolPlace>0&&e.hudsonOrder.end==='Houston');i++)drawHudsonShips(req,['freighter'],state);
 const mate=group().find(e=>e.patrolPlace>0&&e.hudsonOrder.end==='Houston');
 const chief=group().find(e=>e.patrolGroup===mate.patrolGroup&&!e.patrolPlace);
 const wing=group().filter(e=>e.patrolGroup===chief.patrolGroup),rides=new Set(),phases=new Set();
 const tick=()=>{for(const e of wing)if(!e.dead){if(e.npcLane)rides.add(getE(e.npcLane.entry).texasRing);if(e.npcPort)phases.add(e.npcPort.phase);
  if(!updateNpcLane(e,.05))flySaffronPatrol(e,.05)}};
 for(let i=0;i<100;i++)tick();const separation=dist(mate.pos,chief.pos);
 for(let i=0;i<5000&&!chief.dead;i++)tick();`);
 assert.ok(run(`separation<500&&chief.dead&&chief.hudsonOrder.aligned&&
  rides.has(33)&&rides.has(20)&&phases.has('docked')&&phases.has('launch')&&Object.values(chief.cargo)[0]===63`));
});

test('a disabled commercial relay releases the NPC ride and reopens the search for the next live ring',()=>{
 const run=visit();
 run(`const q={pos:V.sub(terminal.pos,V.mul(gateAxis,3300)),zone:hudsonDistrictLane,arrival:true};pilotAt(q.pos);
 drawHudsonShips(q,['freighter'],state);const e=group()[0],lane=e.npcLane,depart=getE(lane.entry);
 depart.disabledUntil=simTime+90;updateNpcLane(e,.05);
 const interrupted=!e.npcLane&&!e.hudsonOrder.lane&&V.len(e.vel)<=90.00001;`);
 assert.ok(run('interrupted'));
});

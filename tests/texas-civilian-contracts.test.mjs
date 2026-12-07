import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function signWaybill(slot='free'){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('${slot}');p.chapter=${slot==='classic'?13:0};spawnLocal();enterFlight();
 const pier=world.find(e=>e.kind==='station');p.port=pier.name;mode='station';let offer;
 for(boardSeed=0;!offer&&boardSeed<1500;boardSeed++)offer=jobs().find(j=>j.kind==='Courier'&&j.system==='Texas'&&j.steps[0].variant===0);
 if(!offer)throw Error('No inbound Texas waybill');startMission('job',0,offer);finishApproach();
 const select=e=>{flight.pos=V.add(e.pos,[0,0,-40]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=e.id};
 select(world.find(e=>e.courierRole==='loader'));hail();updateCourier(1);
 select(world.find(e=>e.courierPacket&&!e.dead));keyFlight('KeyB',{shiftKey:true});updateSalvageTractor(1.1);
 const seal=p.mission.courier.seal;
 function cross(){const gate=world.find(e=>e.kind==='gate'&&e.destination==='Texas');flight.pos=builtGatePoint(gate,builtGateDockMount);
  focusId=gate.id;keyFlight('F3',{});for(let i=0;i<200&&!transit;i++)updateFlight(.02);
  if(transit?.passagePhase!=='launch')throw Error('Gate failed to admit pilot');
  for(let i=0;i<150&&transit?.passagePhase!=='in';i++)updateTransit(.1)}
 function finishTransit(){for(let i=0;i<80&&transit;i++)updateTransit(.1)}
 const texasCounts=()=>[world.filter(e=>e.texasRing).length,world.filter(e=>e.texasSun).length,world.filter(e=>e.texasWorld).length,
  liveMining.length,world.filter(e=>e.texasDepot).length,world.filter(e=>Number.isInteger(e.burialSerial)&&e.kind==='wreck').length];
 `);
 return run;
}

for(const slot of ['free','classic']){
 test('a newly signed '+slot+' waybill enters the physical Texas chart for the first time and reopens during receiving flight',()=>{
  const run=signWaybill(slot);
  assert.ok(run("!p.visited.includes('Texas')&&p.mission.texasFieldTraffic&&courierLoad()===1"));
  run(`cross();const expected=JSON.stringify(texasCounts());save();startPilot('${slot}');`);
  assert.ok(run("transit?.passagePhase==='in'&&JSON.stringify(texasCounts())===expected"));
  run('finishTransit();');
  assert.deepEqual(JSON.parse(run('JSON.stringify(texasCounts())')),[33,1,4,6,1,3]);
  assert.ok(run("courierLoad()===1&&p.mission.courier.seal===seal&&p.mission.step===1&&environmentAt(p.mission.courier.site).stellarDamage===undefined"));
  run("select(world.find(e=>e.courierRelay));keyFlight('KeyO',{});");
  assert.ok(run('p.mission.step===2&&courierLoad()===1'));
 });
}

test('a waybill issued on the previous build keeps the old Texas layout and its saved rendezvous',()=>{
 const run=signWaybill();
 run("delete p.mission.texasFieldTraffic;cross();finishTransit();const site=p.mission.courier.site.slice(),position=flight.pos.slice();save();startPilot('free');");
 assert.ok(run("p.mission.surveyedPassages&&!chartedTexasWorlds()&&!p.texasLaneSurvey&&!liveMining.length&&dist(site,p.mission.courier.site)===0&&dist(position,flight.pos)===0"));
 run("arrive('New York');arrive('Texas');select(world.find(e=>e.courierRelay));keyFlight('KeyO',{});");
 assert.ok(run('!p.texasLaneSurvey&&p.mission.step===2&&courierLoad()===1&&p.mission.courier.seal===seal'));
});

test('a civilian Dallas scavenger tows jettisoned freight across a saved job and leaves the bonded dispatch aboard',()=>{
 const run=signWaybill();
 run(`cross();finishTransit();p.rep.Junkers=80;p.rep['Liberty Rogues']=80;p.rep.Xenos=80;
 const worker=()=>world.find(e=>e.patrolFleet==='junker'&&!e.dead),lot=()=>world.find(e=>e.good==='MOX'&&!e.dead);
 flight.pos=V.add(dallasPopulations[0].field.pos,[0,1600,0]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;
 Math.random=seeded('local Dallas field salvage picker');
 for(let i=0;i<4000&&!worker();i++)updateFlight(.05);
 if(!worker())throw Error('The North Dallas zone did not dispatch its worker');
 select(worker());p.cargo.MOX=3;(p.cargoAge??={}).MOX=64;jettison(U.goods.findIndex(g=>g.name==='MOX'),3);
 for(let i=0;i<60&&!(lot()?.dallasTow?.haul>0&&lot().dallasTow.haul<.85);i++)updateFlight(.02);
 const snap=()=>JSON.stringify([lot().pos,lot().dallasTow,worker().pos]);
 const inTow=lot().dallasTow?.haul>0,held=snap();save();startPilot('free');const restored=snap()===held;
 for(let i=0;i<120&&lot();i++)updateFlight(.02);
 save();startPilot('free');select(worker());keyFlight('KeyO',{});`);
 assert.ok(run("inTow&&restored&&!lot()&&!p.cargo.MOX&&worker().scanReport.cargo.MOX===3&&worker().cargoAge.MOX>=64"));
 assert.ok(run('p.mission.step===1&&courierLoad()===1&&p.mission.courier.seal===seal'));
});

test('a reached bounty fix keeps new Texas traffic outside its 10 km sphere for the job',()=>{
 const {run}=game();
 run(`arrive('Texas');const region=dallasPopulations[0],hub=region.field.pos,site=V.add(hub,[0,1600,0]);
 const st={kind:'bounty',leg:0};p.mission={source:'job',system:'Texas',step:0,texasFieldTraffic:true,
  def:{steps:[st]},bounty:{sites:[site]}};const state={system:'Texas',next:0,wait:{}};
 flight.pos=V.add(site,[10001,0,0]);const outside=texasBattleExclusions().length;
 flight.pos=V.add(site,[9999,0,0]);const entered=texasBattleExclusions().length;
 flight.pos=site.slice();Math.random=seeded('Dallas battle exclusion');const routes=activePatrolRoutes();
 for(let i=0;i<500;i++)updateTexasGuildPatrols(routes,state,3);
 const blocked=state.next===0&&texasBattleExclusions().length===1;
 flight.pos=V.add(site,[11500,0,0]);for(let i=0;i<500&&!state.next;i++)updateTexasGuildPatrols(routes,state,3);
 const fresh=world.filter(e=>e.saffronPatrol&&!e.dead);const clear=fresh.length&&fresh.every(e=>dist(e.pos,site)>=10000);
 p.mission=null;const released=texasBattleExclusions().length===0;`);
 assert.ok(run('outside===0&&entered===1&&blocked&&clear&&released'));
});

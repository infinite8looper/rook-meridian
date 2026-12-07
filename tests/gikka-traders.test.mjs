import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const r=game().run;
 r(`p.rep.Corsairs=0;arrive('Sigma-19');const crews=()=>world.filter(e=>e.saffronPatrol&&!e.dead);
 const center=gikkaHoleField.pos,liner=gikkaTradeEndpoint(true),mouth=gikkaTradeEndpoint(false);
 const halt=pos=>{flight.pos=pos.slice();flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.auto=null};
 const resume=()=>{save();startPilot('free')};
 const atHole=V.add(center,[0,2250,0]),atPath=V.mix(...gikkaTradePath.legs[0],.5);
 const heartbeat=dt=>updateSaffronPatrols(dt),roller=(sequence,fallback=.02)=>Math.random=()=>sequence.shift()??fallback;`);
 return r;
}
test('the smaller hole sphere and the commercial cylinder have separate boundaries, rolls and relief',()=>{
 const r=visit();r(`halt(atHole);const req=gikkaPopulationRequests(flight.pos);roller([0,.9],.999);heartbeat(3);
 const none=crews().length===0;roller([0,.1,24/65,.8]);heartbeat(3);
 const guards=crews().map(e=>e.pilotLevel);const w=crews()[0];halt(V.add(w.pos,[0,100,0]));scanShip(w);
 const pinfo=gikkaPopulationRequests(atPath),l=gikkaTradePath.legs[0];`);
 assert.ok(r("none&&guards.join()==='10,9,9'&&w.scanReport.role==='Hole defense'"));
 assert.ok(r('req[0].zone.density===9&&req[0].zone.repop===10&&req[0].zone.relief===15&&pinfo.length===1&&pinfo[0].zone.density===5&&pinfo[0].zone.repop===30&&pinfo[0].zone.relief===20'));
 assert.ok(r('dist(...l)>23685.99&&dist(l[1],liner.pos)<500&&dist(l[0],mouth.pos)<500&&insideSaffronLeg(l,V.add(atPath,[0,749.99,0]))&&!insideSaffronLeg(l,V.add(atPath,[0,750.01,0]))'));
});
test('the solo trade guide services the liner, carries its original export out and keeps the berth and course across Continue',()=>{
 const r=visit();r(`halt(atHole);roller([0,0,24/65+.00001]);heartbeat(3);
 let t=crews().find(e=>e.gikkaTrade);const parts=t.gunLoadout.map(i=>U.guns[i].registry);const inbound={...t.cargo};
 t.pos=V.add(liner.pos,[0,0,liner.r+140]);delete t.wanderOrder;halt(V.add(t.pos,[0,100,0]));
 const next=()=>{if(!updateNpcPort(t,.04))flySaffronPatrol(t,.04)};
 for(let i=0;i<300&&t.npcPort?.phase!=='docked';i++)next();
 const parked=JSON.stringify([t.pos,t.npcPort?.phase,t.npcPort?.duration,t.cargo]);resume();t=crews().find(e=>e.gikkaTrade);
 const restored=JSON.stringify([t.pos,t.npcPort?.phase,t.npcPort?.duration,t.cargo]);for(let i=0;i<1000&&t.gikkaTrade.portward;i++)next();
 const freight={...t.cargo},expected=Math.floor(U.ships[t.hullIndex].cargo*.8)-1;scanShip(t);
 const destination=t.scanReport.destination;resume();t=crews().find(e=>e.gikkaTrade);
 while(t.npcPort)next();t.pos=V.add(holeDockMount(mouth),[0,0,210]);for(let i=0;i<100&&!t.dead;i++)next();`);
 assert.deepEqual([...r('parts')],['Angelito Mk II','Angelito Mk II','Angelito Mk II','Angelito Mk I']);
 assert.ok(r("!Object.keys(inbound).length&&parked===restored&&JSON.parse(parked)[1]==='docked'&&JSON.parse(parked)[2]>=20&&JSON.parse(parked)[2]<=30"));
 assert.ok(r('freight.Artifacts===expected&&destination===mouth.name&&t.dead&&gikkaTradeEndpoint(false).holeDoor'));
});
test('the patrol-guide trader cruises alone, occupies the single patroller slot and keeps its physical course and scan',()=>{
 const r=visit();r(`halt(atPath);roller([],0.02);heartbeat(2.995);const partial=p.saffronPatrols.heartbeat;recordPatrolDiscoveries();resume();
 const kept=p.saffronPatrols.heartbeat;heartbeat(.006);let t=crews()[0];
 const gear=[t.disruptorStock,t.mineStock,t.cmStock],course=JSON.stringify(t.gikkaTrade);focusId=t.id;
 halt(V.add(t.pos,[0,100,0]));keyFlight('KeyO',{});keyFlight('F4',{});
 t.fittingHealth={g0:18};const saved=JSON.stringify([t.pos,t.vel,t.cruise,t.scanReport]);
 resume();t=crews()[0];const exact=saved===JSON.stringify([t.pos,t.vel,t.cruise,t.scanReport]);
 const solo=crews().length===1&&!createGikkaGroup(gikkaTradePath,p.saffronPatrols,0,[t]);
 const good=Object.keys(t.cargo).length===0;
 const nearMiner=add('traffic','Mining flight',V.add(t.pos,[70,0,0]),{faction:'Gas Miners Guild'});
 const spa=add('traffic','Tour flight',V.add(t.pos,[10,0,0]),{faction:'Orbital Spa and Cruise'});`);
 assert.deepEqual([...r('gear')],[5,5,20]);assert.ok(r("knownPatrolSegments().some(s=>s.key==='bw07/corsairs1/1')&&partial===kept&&solo&&good&&t.scanReport.activity==='Trade path · D10'&&t.fittingHealth.g0===18&&course===JSON.stringify(t.gikkaTrade)&&exact&&flight.auto===t.id&&npcOpponent(t)===nearMiner"));
});
test('old airborne pilots retain their earlier patrol schedule and signed campaign pilots keep their chart',()=>{
 const r=visit();r(`halt(atHole);p.gikkaPatrolSurvey=1;resume();Math.random=()=>.01;
 const version=p.gikkaPatrolSurvey;populateGikkaHoleArrival('Sigma-17');const quiet=crews().length===0;
 p.mission={source:'story',index:10,step:0,system:'Texas'};arrive('Sigma-17');arrive('Sigma-19');
 const signed=!activePatrolRoutes()&&p.gikkaPatrolSurvey===1;
 delete p.mission;arrive('Sigma-17');arrive('Sigma-19');`);assert.ok(r('version===1&&quiet&&signed&&p.gikkaPatrolSurvey===2'));
});
test('the hole and trade corridor respect distinct battle relief, additive layers and the traders’ damage breakoff',()=>{
 const r=visit();
 r(`const at=V.add(center,[0,2250,0]);halt(at);const requests=gikkaPopulationRequests(at);
 const pocket=requests.find(q=>q.zone.role===gikkaWatch),commercial=requests.find(q=>q.zone.role===gikkaTradePath);
 const pop=p.saffronPatrols={system:p.system,next:0,battleCount:4};roller([],0.02);
 const inBattle=!drawGikkaEncounter(pocket,pop,[]);
 pop.battleCount=0;pop.calmAge=14.999;const noWatch=!drawGikkaEncounter(pocket,pop,[]);
 pop.calmAge=15;const watch=drawGikkaEncounter(pocket,pop,[]);
 halt(atPath);pop.calmAge=19.999;const noTrader=!drawGikkaEncounter(commercial,pop,[]);pop.calmAge=20;
 const local=gikkaPopulationRequests(atPath)[0],trade=drawGikkaEncounter(local,pop,[]);
 const solo=crews().find(e=>e.gikkaTrade);solo.retaliating=true;solo.cruise=false;solo.shield=0;
 const fresh=!asterDamageBreakoff({...solo,shield:solo.maxShield},'trader_job');
 const escapes=updateNpcEscape(solo,.03);const wait=solo.cruiseCharge;resume();const restored=crews().find(e=>e.gikkaTrade);`);
 assert.ok(r('pocket.limit===9&&commercial.limit===9&&inBattle&&noWatch&&watch&&noTrader&&trade&&fresh&&escapes&&wait>0&&restored.fleeing&&restored.cruiseCharge===wait'),r('JSON.stringify([pocket.limit,commercial.limit,inBattle,noWatch,watch,noTrader,trade,fresh,escapes,wait,restored?.fleeing])'));
});

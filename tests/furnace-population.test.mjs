import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function atRift(){
 const r=game().run;
 r("p=newPilot('free');p.system='Omega-11';p.port=null;spawnLocal();enterFlight();const zones=furnacePopulationZones(),at=key=>zones.find(z=>z.key===key)");
 return r;
}

test('Rift-11 shares all 81 physical zones and keeps only additive neighbors at a port',()=>{
 const r=atRift();
 assert.equal(r('zones.length'),81);
 assert.equal(r('zones.filter(q=>q.axis).length'),64);
 assert.ok(r("['sun_death','Schutz_death','Deidus_death'].every(key=>regionalPopulationRequests(zones,at(key).center).length===0)"));
 r("const gate=at('stuttgart_gate'),requests=regionalPopulationRequests(zones,gate.center),locals=requests.map(r=>r.zone)");
 assert.ok(r("locals.includes(gate)&&locals.includes(at('NordostRiemen'))&&locals.some(q=>q.role?.key==='bw04/hessians11')"));
 assert.ok(r("!locals.includes(at('ambient'))&&!locals.includes(at('Riemen_Von_Rohe'))&&requests.every(q=>q.limit===10&&q.budget===10)"));
 r("const empty=at('Deidus_death'),surface=V.add(empty.center,[empty.radius+9,0,0])");
 assert.equal(r('regionalPopulationRequests(zones,surface).length'),0);
 assert.ok(r("gikkaPopulationDistance(at('NordostRiemen'),V.add(at('NordostRiemen').center,[0,4000,0]))===2000"));
});

test('an inhabited inbound passage supplies several independent flights and Continue preserves their shared clock',()=>{
 const r=game().run;
 r(`p=newPilot('free');p.system='Omega-5';p.port=null;spawnLocal();enterFlight();
 const mouth=world.find(e=>e.kind==='hole'&&e.destination==='Omega-11');
 Math.random=seeded('BW04 joint arrival 11');finishPortalTransit({e:mouth,axis:[1,0,0]});
 const occupants=()=>world.filter(e=>!e.dead&&(e.saffronPatrol||e.walkerPacket||e.claimTrain||e.claimEscort));
 const names=()=>occupants().map(e=>[e.name,e.saffronPatrol||e.walkerPacket||e.claimRoute]).sort((a,b)=>a[0].localeCompare(b[0]));
 const original=JSON.stringify(names());
 const size=occupants().length;
 const records=occupants().map(e=>e.saffronPatrol||e.walkerPacket);
 updateFurnaceAreas(1.1);save();startPilot('free');`);
 assert.ok(r("size>3&&records.some(k=>k==='bw04/hessians2')&&records.some(k=>k?.startsWith('bw04/area/omega5_hole/'))"));
 assert.equal(r('JSON.stringify(names())===original'),true);
 assert.ok(r('Math.abs(p.saffronPatrols.furnaceClock-1.9)<1e-8'));
 r(`const old=JSON.stringify(p.saffronPatrols.wait);
 updateClaimTraffic(.6);updateWalkerPackets(.6);updateSaffronPatrols(.6);`);
 assert.equal(r("JSON.stringify(p.saffronPatrols.wait)===old&&occupants().length===size"),true);
});

test('an unsuccessful local encounter can pass the same heartbeat to an overlapping flight, and a success ends the pass',()=>{
 const r=atRift();
 r(`const gate=at('stuttgart_gate');flight.pos=gate.center.slice();
 p.saffronPatrols={system:p.system,next:0,wait:{},furnaceClock:3};world=world.filter(e=>!isFlightVessel(e));
 const tried=[];const realDraw=drawFurnacePopulation;
 drawFurnacePopulation=req=>{tried.push(req.zone);return tried.length===2?1:0};
 Math.random=()=>0;updateFurnaceAreas(2.99);const early=tried.length;updateFurnaceAreas(.01);
 const onePass=tried.length;updateFurnaceAreas(.1);drawFurnacePopulation=realDraw;`);
 assert.ok(r("early===0&&onePass===2&&tried.length===2&&tried[0]===gate&&tried[1].axis&&Math.abs(p.saffronPatrols.furnaceClock-2.9)<1e-8"));
});

test('a busy approach can produce a flight of the same faction and crossing patrols can share a path',()=>{
 const r=atRift();
 r(`const state=p.saffronPatrols={system:p.system,next:0,wait:{},furnaceClock:3};
 const gate=at('stuttgart_gate');flight.pos=gate.center.slice();
 for(let i=0;i<4;i++)add('traffic','Returning patrol '+i,V.add(gate.center,[100+i*40,0,0]),{faction:'Red Hessians'});
 Math.random=seeded('gate raid with four friendly pilots');
 const count=drawFurnacePopulation({zone:{...gate,encounters:gate.encounters.filter(row=>row[0]==='assault')},pos:flight.pos},state);
 const path=zones.find(z=>z.role?.key==='bw04/hessians11');
 flight.pos=path.center.slice();
 const blocker=add('traffic','Earlier leader',V.add(path.center,[0,150,0]),{saffronPatrol:path.role.key,patrolPlace:0});
 const passing=drawFurnacePopulation({zone:path,pos:flight.pos},state);
 const entrants=world.filter(e=>e.saffronPatrol===path.role.key&&e!==blocker);
 world=world.filter(e=>!isFlightVessel(e));flight.pos=at('Schutz_death').center.slice();
 const survivor=add('traffic','Existing ship',flight.pos.slice());updateFurnaceAreas(3);`);
 assert.ok(r('count>=3&&passing>=3&&entrants.length===passing&&entrants.every(e=>e.cruise&&Math.abs(V.len(e.vel)-565)<1e-6)'));
 assert.ok(r('world.filter(isFlightVessel).length===1&&!survivor.dead'));
});

test('freight paths dispatch complete formations at cruise while armored port arrivals can travel alone',()=>{
 const r=atRift();
 r(`const state=p.saffronPatrols={system:p.system,next:0,wait:{},furnaceClock:3};
 const freight=zones.find(z=>z.kind==='dispatch'),port=at('solarius');
 const sample=(zone,kind,roll)=>{
  flight.pos=zone.center.slice();world=world.filter(e=>!isFlightVessel(e));Math.random=()=>roll;
  const row=zone.encounters.find(e=>e[0]===kind),n=spawnFurnaceEncounter({zone,pos:flight.pos},row,state);
  return {n,ships:world.filter(e=>e.claimTrain||e.claimEscort)};
 };
 const train=sample(freight,'transport',.99),armored=sample(freight,'armored',.01),lone=sample(port,'armored',.01);`);
 assert.ok(r('train.n===5&&train.ships.filter(e=>e.claimTrain).length===2&&train.ships.every(e=>e.cruise)'));
 assert.ok(r('armored.n===2&&armored.ships.some(e=>e.claimEscort)&&lone.n===1&&!lone.ships[0].cruise'));
});

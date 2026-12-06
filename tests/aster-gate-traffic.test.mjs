import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../scripts/play/seed-chapter.mjs';

function chart(){
 const {run}=game();
 run(`arrive('Kepler');const group=()=>world.filter(e=>e.asterGate&&!e.dead);
 const place=key=>{flight.pos=V.add(asterGateZones[key].center,[0,720,0]);flight.vel=[0,0,0]};
 const roll=(values,dt=10)=>{const rng=Math.random;Math.random=()=>values.shift()??.8;try{updateAsterGateTraffic(dt)}finally{Math.random=rng}};
 const clean=()=>{world=world.filter(e=>!e.asterGate);delete p.asterTraffic};
 const move=(e,dt)=>{if(!e.dead&&!updateNpcLane(e,dt))flyAsterTrade(e,dt)};`);
 return run;
}
const json=(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'));

test('the original two gate spheres arbitrate their paired lanes in opposite priority orders',()=>{
 const run=chart();
 for(const [key,xyz] of [['Shikoku',[-6030,0,-35450]],['Colorado',[-646,0,35560]]]){
  assert.ok(run(`dist(asterPoint(${JSON.stringify(xyz)}),asterGateZones.${key}.center)===0`));
  assert.ok(run(`asterGateAt(V.add(asterGateZones.${key}.center,[0,4000,0]))==='${key}'&&!asterGateAt(V.add(asterGateZones.${key}.center,[0,4000.01,0]))`));
 }
 assert.ok(run("flight.pos=asterLaneEnd(false,true).pos;insideAsterTrade(flight.pos,false)&&!updateAsterTrade(9,false);roll([.99],1);p.asterTraffic.gates.Shikoku===9"));
 assert.ok(run("flight.pos=asterLaneEnd(true,true).pos;insideAsterTrade(flight.pos)&&updateAsterTrade(1);roll([.99],1);!p.asterTraffic.gates.Colorado"));
 assert.ok(run("place('Colorado');roll([.99],6);save();startPilot('free');p.asterTraffic.gates.Colorado===4&&p.asterTraffic.gates.Shikoku===9"));
 assert.ok(run("p.mission={};roll([0],10);p.asterTraffic.gates.Colorado===4;p.mission=null;delete p.outerWreckSurveys.Kepler;roll([0],10);!group().length"));
});

test('the native gate tables choose the navy, weighted companies, and Shikoku Zoners at their exact bounds',()=>{
 const run=chart();
 for(const [key,roll,expect] of [
  ['Shikoku',.079999,'Kusari Naval Forces'],['Shikoku',.08,'Kishiro Technologies'],['Shikoku',.269999,'Kishiro Technologies'],
  ['Shikoku',.27,'Zoners'],['Shikoku',.359999,'Zoners'],['Shikoku',.36,null],['Colorado',.109999,'Liberty Navy'],
  ['Colorado',.11,'Kishiro Technologies'],['Colorado',.349999,'Kishiro Technologies'],['Colorado',.35,null]]){
  run(`clean();place('${key}');roll([${roll},.1,.1,.1,.8,.1]);`);
  assert.equal(run('group()[0]?.faction??null'),expect);
 }
});

test('gate defenders keep the source D8/D7 hulls, guns, magazines, formation and worn case on reload',()=>{
 for(const [key,hull,grade] of [['Shikoku','Dragon',8],['Colorado','Defender',7]]){
  const run=chart();run(`place('${key}');roll([0,.99]);const [lead,wing,tail]=group();`);
  assert.deepEqual(json(run,'group().map(e=>[U.ships[e.hullIndex].registry,e.pilotLevel,e.mineStock,e.cmStock,e.disruptorStock])'),
   [[hull,8,20,20,5],[hull,grade,20,20,5],[hull,grade,20,20,5]]);
  assert.deepEqual(json(run,'npcWeaponMounts(lead).map(m=>U.guns[m.index].registry)'),key==='Colorado'?
   [...Array(5).fill('Vengeance Mk II'),'Justice Mk I Turret']:['Disinfector 1','Disinfector 1','Disinfector 1','Scrambler 2']);
  assert.ok(run("flight.pos=V.add(lead.pos,[0,100,0]);scanShip(lead)&&lead.scanReport.role==='Naval patrol'&&lead.scanReport.destination===laneRoutePort('gate:'+lead.asterGate).name"));
  assert.ok(run("const frame=V.basis(lead.yaw,lead.pitch,lead.roll);[wing,tail].every((e,i)=>dist(e.pos,mountToWorld([i?45:-45,0,-14],lead.pos,frame,1))<1e-7)"));
  assert.ok(run("flight.pos=V.add(wing.pos,[0,5,15]);maneuver('formation',wing);flight.auto===lead.id&&asterPlayerSeat(lead).join()==='0,-50,-105'"));
  assert.ok(run("const name=lead.name,at=lead.pos.slice();for(let i=0;i<20;i++)for(const e of group())move(e,.05);lead.fittingHealth={'0':21};lead.cmStock=0;save();startPilot('free');group().length===3&&getE(flight.auto)===group()[0]&&group()[0].name===name&&group()[0].cmStock===0&&group()[0].fittingHealth['0']===21&&dist(group()[0].pos,at)>60"));
 }
});

test('gate groups fit the remaining ten seats atomically and wait for battle relief',()=>{
 const run=chart();run("place('Shikoku');const local=()=>add('traffic','test',V.add(flight.pos,[20,20,20]),{faction:'Zoners'});const occupants=Array.from({length:8},local);roll([0,.9]);");
 assert.equal(run('group().length'),0);
 assert.equal(run('roll([0,0]);group().length'),2);
 run("clean();for(const e of occupants)e.dead=true;const foes=Array.from({length:4},local);foes.forEach(e=>e.aggressed=true);roll([0,0]);");
 assert.equal(run('group().length'),0);
 assert.ok(run("foes.forEach(e=>e.dead=true);roll([0,0],10);!group().length&&p.asterTraffic.gateRelief===5"));
 assert.equal(run("save();startPilot('free');flight.pos=asterFreeportCenter.slice();roll([0],5);p.asterTraffic.gateRelief"),0);
 assert.equal(run("place('Colorado');roll([0,0],10);group().length"),2);
});

test('commercial ships travel from a gate onto the correct physical chain and travel out through the gate in reverse',()=>{
 for(const key of ['Shikoku','Colorado']){
  const run=chart(),south=key==='Colorado',outbound=south?.8:.1,approach=south?.1:.8;
  run(`place('${key}');roll([.16,.1,.1,${outbound},.8,.1,.8]);const fromGate=group()[0],entry=asterLaneEnd(${south},true),exit=asterLaneEnd(${south},false);`);
  assert.ok(run("fromGate.asterLeg==='gate-entry'&&!fromGate.npcLane"));
  assert.ok(run("const birth=fromGate.pos.slice();for(let i=0;i<1400&&!fromGate.npcLane;i++)move(fromGate,.05);fromGate.npcLane?.entry===entry.id&&fromGate.npcLane?.exit===exit.id&&dist(birth,fromGate.pos)>250"));
  assert.ok(run("move(fromGate,.3);save();startPilot('free');const live=group()[0];live.asterGate===fromGate.asterGate&&Math.abs(live.npcLane.age-fromGate.npcLane.age)<.001"));
  run(`clean();place('${key}');roll([.16,.1,.1,${approach},.8,.1]);const returning=group()[0],gate=asterTradeGate(returning);`);
  assert.ok(run("returning.asterLeg==='gate';for(let i=0;i<1700&&!returning.dead;i++)move(returning,.05);returning.dead&&dist(returning.pos,gate.pos)<22"));
 }
});

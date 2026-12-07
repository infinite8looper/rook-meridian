import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Kepler');p.rep['Lane Hackers']=0;flight.pos=V.add(asterGalileoCenter,[0,500,0]);flight.vel=[0,0,0];flight.throttle=0;
 const hackers=()=>world.filter(e=>e.asterHacker&&!e.dead),reload=()=>{save();startPilot('free')};
 const draw=(values,dt=10)=>{const orig=Math.random;Math.random=()=>values.shift()??.83;try{updateAsterHoleTraffic(dt)}finally{Math.random=orig}};
 const hole=()=>laneRoutePort('hole:Galileo'),port=()=>laneRoutePort('Ames Research Station');
 const snap=e=>[e.pos,e.vel,e.health,e.disruptorStock,e.cmStock,e.mineStock,e.fittingHealth,e.cargo,e.asterLeg,e.asterDestination];
 const move=(e,dt)=>flyAsterTrade(e,dt);`);
 return run;
}
const json=(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'));

test('Galileo encounters use the translated off-center 4 km sphere and an older pilot’s saved ten-second clock',()=>{
 const run=visit();
 assert.ok(run("dist(asterGalileoCenter,asterPoint([33697,0,-7286]))===0&&dist(asterGalileoCenter,hole().pos)>490"));
 assert.ok(run("flight.pos=V.add(asterGalileoCenter,[0,4000.01,0]);draw([0]);!p.asterTraffic"));
 assert.ok(run("flight.pos=V.add(asterGalileoCenter,[0,4000,0]);draw([0],6);reload();p.asterTraffic.galileoWait===4&&!hackers().length"));
 assert.ok(run("p.mission={};draw([0],4);p.mission=null;const survey=p.outerWreckSurveys.Kepler;delete p.outerWreckSurveys.Kepler;draw([0],4);p.outerWreckSurveys.Kepler=survey;p.asterTraffic.galileoWait===4"));
 assert.ok(run("draw([.239999,0],4);hackers().length===2"));
 for(const [roll,roles] of [[.24,['hole-trader']],[.649999,['hole-trader']],[.65,[]]]){
  const attempt=visit();attempt(`draw([${roll},.7])`);assert.deepEqual(json(attempt,'hackers().map(e=>e.asterTrade)'),roles);
 }
});

test('capacity counts whole formations and the existing battle before a draw',()=>{
 const run=visit();
 run(`const locals=Array.from({length:7},(_,i)=>add('traffic','Neutral '+i,V.add(flight.pos,[200+i*20,0,0]),{faction:'Zoners'}));draw([0,.99]);`);
 assert.equal(run('hackers().length'),0);
 assert.equal(run('draw([0,0]);hackers().length'),2,'four or more lawful ships do not bar unlawful Hackers');
 assert.equal(run('draw([.4]);hackers().length'),2);
 run("locals.forEach((e,i)=>{e.dead=i>=4;e.aggressed=true});p.rep['Lane Hackers']=-45;for(const e of hackers())e.dead=true;draw([0,0]);");
 assert.equal(run('hackers().length'),0);
 assert.equal(run('locals[3].dead=true;draw([0,.99]);hackers().length'),3,'three existing hostiles allow a whole new wing');
 run("updateAsterGateTraffic(.05);locals.forEach(e=>e.dead=true);for(const e of hackers())e.dead=true;updateAsterGateTraffic(10);draw([0,0]);reload();");
 assert.ok(run("!hackers().length&&p.asterTraffic.gateRelief===5"));
 assert.equal(run("updateAsterGateTraffic(5);draw([0,0]);hackers().length"),2);
});

test('a scanned defense wing keeps its native fittings, formation, cargo demand and pursuit identity on reload',()=>{
 const run=visit();run("draw([0,.9]);const [boss,left,right]=hackers();const regs=e=>npcWeaponMounts(e).map(m=>U.guns[m.index].registry);");
 assert.deepEqual(json(run,'hackers().map(e=>[U.ships[e.hullIndex].registry,e.pilotLevel,e.mineStock,e.cmStock,e.disruptorStock,e.missileStock])'),[['Stiletto',9,20,20,5,0],['Dagger',8,0,20,5,0],['Dagger',8,0,20,5,0]]);
 assert.deepEqual(json(run,'regs(boss)'),[...Array(5).fill('Hellflurry Mk II'),'Hellflurry Mk III','Hellflurry Mk I Turret']);
 assert.deepEqual(json(run,'regs(left)'),Array(4).fill('Hellflurry Mk II'));
 assert.ok(run("const axes=V.basis(boss.yaw,boss.pitch,boss.roll);dist(left.pos,mountToWorld([-45,0,-14],boss.pos,axes,1))<1e-6&&dist(right.pos,mountToWorld([45,0,-14],boss.pos,axes,1))<1e-6"));
 assert.ok(run("flight.pos=V.add(left.pos,[0,25,5]);focusId=left.id;keyFlight('KeyO',{});left.scanReport.role==='Hole defense'&&left.scanReport.destination===hole().name"));
 assert.ok(run("keyFlight('F4',{});flight.auto===boss.id&&asterPlayerSeat(boss).join()==='0,-50,-105'"));
 assert.ok(run("boss.cmStock=3;boss.mineStock=7;boss.disruptorStock=1;boss.fittingHealth={'0':21};const before=JSON.stringify(snap(boss));reload();JSON.stringify(snap(hackers()[0]))===before&&flight.auto===hackers()[0].id"));
 assert.ok(run("manualFlight();p.cargo={Gold:3};Math.random=()=>.1;radio=null;findPoliceScan();flight.inspector===hackers()[0]&&p.policeWatch.order.good==='Gold'"));
 assert.ok(run("keyFlight('F8',{});reload();hackers().every(isHostile)&&flight.inspector===hackers()[0]&&p.rep['Lane Hackers']===0"));
});

test('the solo trader flies to Ames, reloads at its small berth, changes freight, and exits at the hole',()=>{
 const run=visit();run("draw([.3,.1]);const original=hackers()[0];flight.pos=V.add(original.pos,[0,80,0]);");
 assert.ok(run("scanShip(original)&&original.scanReport.role==='Independent trader'&&original.scanReport.destination===port().name&&Object.keys(original.cargo).length===0&&asterHackerGoods.includes(original.asterHackerGood)"));
 assert.ok(run("const birth=original.pos.slice();for(let i=0;i<80;i++)move(original,.05);!original.cruise&&Math.abs(original.cruiseCharge-4)<1e-6"));
 assert.ok(run("for(let i=0;i<100;i++)move(original,.05);original.cruise&&dist(original.pos,birth)>1500&&dist(original.pos,port().pos)<dist(birth,port().pos)"));
 assert.ok(run("let t=original;for(let i=0;i<5000&&t.asterVisit?.phase!=='service';i++)move(t,.1);t.asterVisit?.phase==='service'&&t.asterVisit.slot<'E'&&t.docked"));
 assert.ok(run("move(t,2);const berth=JSON.stringify([t.pos,t.asterVisit,t.cargo]);reload();t=hackers()[0];t.docked&&JSON.stringify([t.pos,t.asterVisit,t.cargo])===berth"));
 assert.ok(run("for(let i=0;i<2000&&t.asterLeg!=='hole-trade';i++)move(t,.1);const [good,count]=Object.entries(t.cargo)[0];t.asterDestination==='Galileo'&&asterHackerGoods.includes(good)&&CommodityMarkets.stock('Kepler',port().name).includes(good)&&good===original.asterHackerGood&&count===35"));
 assert.ok(run("for(let i=0;i<1500&&!t.dead;i++)move(t,.1);t.dead&&dist(t.pos,hole().pos)<22"));
 assert.ok(run("reload();!hackers().length"));
 run("flight.pos=V.add(asterGalileoCenter,[0,500,0]);draw([.3,.8]);const returning=hackers()[0],cargo=Object.entries(returning.cargo);");
 assert.ok(run("returning.asterDestination==='Galileo'&&cargo.length===1&&cargo[0][1]===35&&CommodityMarkets.stock('Kepler',port().name).includes(cargo[0][0])"));
});

test('ordinary free flight spawns and steers the local wing without an overlapping ambient raider',()=>{
 const run=visit();
 run("Math.random=()=>.19;spawnClock=-1;const fly=n=>{for(let i=0;i<n;i++)updateFlight(.05)};fly(59);");
 assert.equal(run('hackers().length'),0);
 assert.ok(run("fly(2);hackers().length===2&&!world.some(e=>e.ambientRaider&&!e.dead)"));
 assert.ok(run("const leader=hackers()[0],origin=leader.pos.slice();fly(20);dist(origin,leader.pos)>65"));
 assert.ok(run("flight.pos=V.add(leader.pos,[0,60,0]);focusId=leader.id;keyFlight('KeyO',{});leader.scanReport.activity==='Wandering patrol · D9'"));
 assert.ok(run("const pos=leader.pos.slice();reload();hackers().length===2&&dist(hackers()[0].pos,pos)===0&&hackers()[0].scanReport.role==='Hole defense'"));
});

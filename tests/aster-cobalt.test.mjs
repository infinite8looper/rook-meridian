import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function anchor(){
 const {run}=game();
 run(`arrive('Kepler');const home=()=>laneRoutePort('Nome Base'),fold=()=>laneRoutePort('hole:Colorado');
 const contacts=()=>world.filter(e=>e.asterCobalt&&!e.dead),reload=()=>{save();startPilot('free')};
 const fly=n=>{for(let i=0;i<n;i++)updateFlight(.05)};
 const draw=(values,dt=10)=>{const rng=Math.random;Math.random=()=>values.shift()??.86;try{updateAsterHoleTraffic(dt)}finally{Math.random=rng}};
 const clear=()=>{world=world.filter(e=>!e.asterCobalt);delete p.asterTraffic};
 const faction='Xenos';p.rep[faction]=0;flight.pos=V.add(asterCobaltCenter,[0,500,0]);flight.vel=[0,0,0];flight.throttle=0;`);
 return run;
}
const result=(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'));

test('the 7 km western volume covers both physical objects, excludes missions, and restores its own ten-second clock',()=>{
 const run=anchor();
 assert.ok(run("dist(asterCobaltCenter,asterPoint([-34427,0,21888]))===0&&insideAsterCobalt(home().pos)&&insideAsterCobalt(fold().pos)"));
 assert.ok(run("flight.pos=V.add(asterCobaltCenter,[0,7000.01,0]);draw([0]);!p.asterTraffic"));
 assert.ok(run("flight.pos=V.add(asterCobaltCenter,[0,7000,0]);draw([0],4);reload();p.asterTraffic.cobaltWait===6"));
 assert.ok(run("p.mission={};draw([0],6);p.mission=null;const native=p.outerWreckSurveys.Kepler;delete p.outerWreckSurveys.Kepler;draw([0],6);p.outerWreckSurveys.Kepler=native;p.asterTraffic.cobaltWait===6&&!contacts().length"));
 assert.ok(run("draw([0,0],6);contacts().length===1&&!p.asterTraffic.galileoWait"));
});

test('original weights give one or two D9 scouts, a D9 defense leader and D8 wings, or one D9 fighter trader',()=>{
 const run=anchor();
 for(const [roll,size,role,levels] of [[0,0,'cobalt-scout',[9]],[.069999,3/7,'cobalt-scout',[9,9]],[.07,0,'cobalt-guard',[9,8]],[.299999,.99,'cobalt-guard',[9,8,8]],[.30,.9,'cobalt-trader',[9]],[.629999,.9,'cobalt-trader',[9]],[.63,0,null,[]]]){
  run(`clear();draw([${roll},${size}])`);assert.deepEqual(result(run,'contacts().map(e=>e.pilotLevel)'),levels);
  if(!role)continue;
  assert.ok(run(`contacts().every(e=>e.asterTrade==='${role}'&&e.faction==='Xenos'&&U.ships[e.hullIndex].registry==='Hawk'&&e.shieldType==='Molecular'&&e.mineStock===20&&e.cmStock===20&&e.disruptorStock===5&&e.launcherIndex===null)`));
 }
 assert.ok(run("clear();draw([.1,.9]);const [lead,left,right]=contacts();const axes=V.basis(lead.yaw,lead.pitch,lead.roll);dist(left.pos,mountToWorld([-45,0,-14],lead.pos,axes,1))<1e-6&&dist(right.pos,mountToWorld([45,0,-14],lead.pos,axes,1))<1e-6"));
 assert.deepEqual(result(run,'npcWeaponMounts(left).map(m=>U.guns[m.index].registry)'),['Tarantula','Tarantula','Tarantula','Adv. Scorpion']);
 assert.ok(run("flight.pos=V.add(left.pos,[0,20,50]);focusId=left.id;keyFlight('KeyO',{});keyFlight('F4',{});flight.auto===lead.id&&left.scanReport.destination===home().name&&left.scanReport.role==='Base defense'"));
 assert.ok(run("lead.fittingHealth={0:22};lead.disruptorStock=2;const at=lead.pos.slice();reload();getE(flight.auto)===contacts()[0]&&contacts()[0].fittingHealth[0]===22&&contacts()[0].disruptorStock===2&&dist(at,contacts()[0].pos)===0"));
});

test('Xenos join a five-contact fight, wait at six, respect nine density slots, and allow twenty seconds of relief',()=>{
 const run=anchor();
 run("const near=Array.from({length:7},(_,i)=>add('traffic','Escort '+i,V.add(flight.pos,[70*i,0,500]),{faction:'Zoners'}));draw([.1,.9]);");
 assert.equal(run('contacts().length'),0);
 assert.equal(run('draw([.1,0]);contacts().length'),2);
 run("for(const q of contacts())q.dead=true;near[6].dead=true;near.forEach(e=>e.aggressed=true);draw([.1,0]);");
 assert.equal(run('contacts().length'),0);
 assert.equal(run("near[5].dead=true;draw([.1,.99]);contacts().length"),3);
 run("updateAsterGateTraffic(.05);near.forEach(e=>e.dead=true);contacts().forEach(e=>e.dead=true);updateAsterGateTraffic(15);draw([0,0]);reload();");
 assert.ok(run("!contacts().length&&!p.asterTraffic.gateRelief&&p.asterTraffic.cobaltRelief===5"));
 assert.equal(run("updateAsterGateTraffic(5);draw([0,0]);contacts().length"),1);
});

test('an incoming Xeno physically uses Cobalt Anchor, saves in the berth, and carries its return cargo through the Colorado hole',()=>{
 const run=anchor();run("draw([.36,.1]);Math.random=()=>.99;let trader=contacts()[0];const name=trader.cobaltGood,pos=trader.pos.slice();");
 assert.ok(run("Object.keys(trader.cargo).length===0&&asterXenoGoods.includes(name)&&CommodityMarkets.stock('Kepler',home().name).includes(name)"));
 assert.ok(run("for(let i=0;i<900&&!trader.docked;i++)fly(1);trader.docked&&trader.npcPort.phase==='docked'&&dist(trader.pos,berthFrame(home(),trader).inside)<.01&&dist(trader.pos,pos)>1500"));
 assert.ok(run("fly(14);const old=JSON.stringify([trader.pos,trader.npcPort.age,trader.cobaltGood,trader.cargo]);reload();trader=contacts()[0];trader.docked&&trader.npcPort.port===home().id&&JSON.stringify([trader.pos,trader.npcPort.age,trader.cobaltGood,trader.cargo])===old"));
 assert.ok(run("for(let i=0;i<400&&trader.asterDestination!=='Colorado';i++)fly(1);trader.npcPort.phase==='launch'&&trader.cargo[name]===35"));
 assert.ok(run("fly(2);reload();trader=contacts()[0];trader.npcPort.phase==='launch'&&trader.cargo[name]===35"));
 assert.ok(run("for(let i=0;i<1000&&!trader.dead;i++)fly(1);trader.dead&&dist(trader.pos,fold().pos)<22"));
 assert.ok(run("reload();!contacts().length"));
});

test('a pilot with clearance can use the second berth during a trader arrival, land, and buy from the base market',()=>{
 const run=anchor();run("renderer.card=()=>{};mountViewer=()=>{counter.view=null};draw([.4,.1]);Math.random=()=>.99;let trader=contacts()[0];for(let i=0;i<450&&!trader.npcPort;i++)fly(1);");
 assert.ok(run("trader.npcPort?.phase==='approach'"));
 run("flight.pos=berthFrame(home()).exit.slice();focusId=home().id;p.rep.Xenos=-45;keyFlight('F3',{});");
 assert.ok(run("!dockingAllowed(home())&&!flight.portRequest&&!flight.sequence"));
 assert.ok(run("p.rep.Xenos=0;keyFlight('F3',{});mode==='approach'&&flight.sequence.berthRoute.frame.slot!==trader.harborBay"));
 assert.ok(run("for(let i=0;i<900&&mode==='flight';i++)fly(1);mode==='approach'&&flight.sequence.port===home()"));
 assert.ok(run("finishApproach();p.port==='Nome Base'&&mode==='station'"));
 assert.ok(run("const oxygen=U.goods.findIndex(g=>g.name==='Oxygen'),before=p.credits;tradeCommodity(oxygen,1,false)&&p.cargo.Oxygen===1&&p.credits<before"));
});

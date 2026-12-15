import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(){
 const {run}=game();
 run(`mountViewer=renderWorld=overlayFlight=resizeOverlay=renderPortVista=()=>{};
 Math.random=seeded('pump');arrive('Tau-29');
 const act=doAction,restore=()=>{save();act('slot:'+p.slot)};
 const watches=()=>world.filter(e=>e.saffronPatrol?.startsWith('sound/')&&!e.dead);
 const crew=()=>world.find(e=>e.cedarHaul?.hollow===5&&!e.dead),job=()=>p.nightRegister;
 const wing=()=>world.filter(e=>e.registerWing&&!e.dead);
 function advance(target){
  for(let i=0;i<1100;i++){
   // This clock only advances the carrier. Keep the fixture pilot
   // abeam so that the formation controller doesn't slow down for it.
   if(flight.auto===crew().id)flight.pos=V.add(crew().pos,[0,125,0]);
   worldClock+=.1;flySaffronPatrol(crew(),.1);
   if(target())return true;
  }
  throw Error('Missed '+target);
 }
 function patrol(){
  flight.pos=laneRoutePort(registerHome).pos.slice();startHollowHaulage();
  advance(()=>!crew().npcPort);
  flight.pos=V.add(crew().pos,[0,430,0]);
  act('log');act('hollowscan:'+crew().id);act('register:ride'+crew().id);
  advance(()=>job().phase==='loading');
  advance(()=>!crew().npcPort);
  flight.pos=V.add(crew().pos,[0,430,0]);updateNightRegister(.05);
 }
 function choose(key){
  act('log');act('hollowscan:'+crew().id);act('register:'+key);act('contactwing:'+crew().id);
 }
 function atCashier(){
  flight.pos=[-18000,1800,4200];
  advance(()=>crew().docked);dockAt(laneRoutePort(registerHome));
 }`);
 return input=>run(input,90000);
}
test('ten local watches have working flights, readable scans and stable crews across reload',()=>{
 const r=setup();
 assert.equal(r('hollowWatchZones.length'),10);
 const issues=r(`startHollowHaulage();
 const issues=[];
 for(const zone of hollowWatchZones)for(const [key] of zone.encounters){
  const route=currentPatrolRoute(key);flight.pos=zone.center.slice();
  if(!spawnDriftWatch({zone,pos:flight.pos,arrival:true},[key],p.saffronPatrols)){issues.push(key);continue}
  const group=watches().filter(e=>e.saffronPatrol===key),lead=group[0];
  if(!route.field.contains(lead.pos)||dist(lead.pos,flight.pos)<800)issues.push('placement '+key);
  flight.pos=V.add(lead.pos,[0,-120,0]);
  if(!scanShip(lead)||lead.scanReport.destination!==zone.label||lead.scanReport.activity.includes('undefined'))issues.push('scan '+key);
  for(const e of group)flySaffronPatrol(e,.05);
 }
 const snapshot=()=>JSON.stringify(watches().map(e=>[e.name,e.pos,e.patrolGroup,e.patrolPlace,e.health,e.wanderOrder,e.scanReport?.destination]));
 const old=snapshot();restore();if(old!==snapshot())issues.push('restore');
 issues.join(', ')`);
 assert.equal(issues,'');
});
test('fresh arrival rolls only once, pauses during respite and leaves campaign scenes alone',()=>{
 const r=setup();
 assert.ok(r(`const port=laneRoutePort(registerHome);flight.pos=port.pos.slice();
 p.mission={source:'story'};populateHollowWatch(flight.pos);delete p.mission;
 p.slot='classic';p.chapter=12;populateHollowWatch(flight.pos);!watches().length`));
 assert.ok(r(`p.chapter=13;populateHollowWatch(flight.pos);
 const count=watches().length;populateHollowWatch(flight.pos);
 count>0&&count===watches().length`));
 assert.ok(r(`updateSaffronPatrols(1.75);restore();p.saffronPatrols.soundClock===1.25&&watches().length===count`));
 assert.equal(r(`p.saffronPatrols.calmAge=10;
 drawDriftWatch({zone:hollowWatchZones[0],pos:flight.pos},p.saffronPatrols)`),0);
 assert.ok(r("arrive('Tau-31');!watches().length&&!p.saffronPatrols?.soundClock"));
});
test('the full claim and both ships survive a reload and the bond can only be paid once',()=>{
 const r=setup();
 assert.ok(r(`patrol();updateNightRegister(6);
 const before=JSON.stringify(wing().map(e=>e.pos));restore();
 job().phase==='claim'&&job().left===16&&wing().length===2&&JSON.stringify(wing().map(e=>e.pos))===before`));
 assert.ok(r(`act('log');act('register:bond');job().phase==='claim'&&!ui.innerHTML.includes('register:bond')`));
 assert.equal(r(`ui.innerHTML.split('data-action="hollowscan:'+crew().id+'"').length-1`),1);
 assert.ok(r(`act('hollowscan:'+crew().id);act('register:bond');act('register:guard');act('contactwing:'+crew().id);restore();
 job().choice==='bond'&&wing().every(e=>!isHostile(e))&&flight.auto===crew().id`));
 assert.ok(r(`atCashier();restore();const cash=p.credits;
 job().phase==='filed'&&ui.innerHTML.includes('register:collect')&&p.asterWaybills.length===2`));
 assert.ok(r(`ui.innerHTML.indexOf('register:collect')<ui.innerHTML.indexOf('First draw')`));
 assert.ok(r(`act('register:collect');act('register:collect');restore();
 p.credits===cash+1160&&job().phase==='paid'&&ui.innerHTML.includes(registerStory.bond)`));
});
test('the clerk checks pledged stock on delivery, with an explicit fallback for a short hold',()=>{
 const r=setup();
 assert.ok(r(`patrol();p.cargo.Water=8;choose('hold');job().choice==='hold'&&p.cargo.Water===8`));
 assert.ok(r(`atCashier();const cash=p.credits;p.cargo.Water=7;act('register:collect');
 job().phase==='filed'&&p.credits===cash&&p.cargo.Water===7`));
 assert.ok(r(`act('register:cover');act('register:collect');p.credits===cash+1160&&p.cargo.Water===7&&job().choice==='bond'`));
});
test('water and cost basis are removed once when the clerk actually receives the cargo',()=>{
 const r=setup();
 assert.ok(r(`patrol();p.cargo.Water=8;p.basis={Water:24};choose('hold');atCashier();restore();
 const cash=p.credits;act('register:collect');act('register:collect');restore();
 p.credits===cash+1800&&!p.cargo.Water&&!p.basis.Water&&ui.innerHTML.includes(registerStory.hold)`));
});
test('an unanswered claim becomes a real interception and losing a ship ends the job without a fee',()=>{
 const r=setup();
 assert.ok(r(`patrol();updateNightRegister(22);restore();
 job().phase==='guard'&&wing().every(isHostile)`));
 assert.ok(r(`const lead=wing()[0];lead.pos=V.add(crew().pos,[510,0,0]);
 npcOpponent(lead)===crew()&&npcOpponent(crew())===lead`));
 assert.ok(r(`const cash=p.credits;crew().dead=true;updateNightRegister(.1);restore();
 job().phase==='failed'&&wing().every(e=>!isHostile(e))&&p.asterWaybills.length===1`));
 assert.ok(r(`dockAt(laneRoutePort(registerHome));act('register:collect');act('register:reset');
 !job()&&cash===p.credits`));
});
test('a missed rendezvous has a short grace period, saved across reloads',()=>{
 const r=setup();
 assert.ok(r(`patrol();flight.pos=V.add(crew().pos,[0,3200,0]);updateNightRegister(7);restore();
 job().away===7&&job().phase==='claim'&&registerLog().includes('within 5 s')`));
 assert.ok(r(`flight.pos=V.add(crew().pos,[0,2000,0]);updateNightRegister(.05);!job().away`));
 assert.ok(r(`flight.pos=V.add(crew().pos,[0,3500,0]);updateNightRegister(12);job().phase==='failed'`));
});
test('landing before the signature closes the watch and releases the flight',()=>{
 const r=setup();
 assert.ok(r(`patrol();choose('guard');dockAt(laneRoutePort(registerHome));restore();
 job().phase==='failed'&&wing().every(e=>!isHostile(e))&&!ui.innerHTML.includes('register:collect')`));
});
test('Lantern Hollow quotes only missing water and respects money, cargo space and repeat taps',()=>{
 const r=setup();
 assert.ok(r(`patrol();choose('hold');atCashier();
 const lantern=laneRoutePort(registerMarket);
 p.cargo.Water=3;dockAt(lantern);restore();
 ui.innerHTML.includes('Buy 5 Water')&&ui.innerHTML.includes('register:buy')`));
 assert.ok(r(`const before=p.credits;
 const cost=counterQuote(U.goods.find(g=>g.name==='Water')).buy*5;
 p.credits=cost-1;act('register:buy');p.credits===cost-1&&p.cargo.Water===3`));
 assert.ok(r(`p.credits=before;p.cargo.Polymers=holdSize()-4;
 act('register:buy');p.cargo.Water===3&&p.credits===before`));
 assert.ok(r(`delete p.cargo.Polymers;act('register:buy');act('register:buy');restore();
 p.cargo.Water===8&&p.credits===before-cost&&!ui.innerHTML.includes('register:buy')`));
 assert.ok(r(`dockAt(laneRoutePort(registerHome));act('register:collect');restore();
 p.cargo.Water===0&&p.credits===before-cost+1800&&job().phase==='paid'`));
});

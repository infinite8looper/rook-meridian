import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function drift(){
 const {run}=game();
 run(`mountViewer=renderPortVista=renderWorld=overlayFlight=resizeOverlay=()=>{};
 Math.random=seeded('torch');arrive('Tau-23');
 const workers=()=>world.filter(e=>e.driftWorker&&!e.dead);
 const nearZone=id=>driftWatchZones.find(q=>q.id===id);
 const restore=()=>{save();startPilot(p.slot)};
 function addCrew(key){
  const route=currentPatrolRoute('drift/'+key),zone=route.area;
  const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
  flight.pos=zone.center.slice();
  const n=spawnDriftWatch({zone,pos:flight.pos,arrival:true},[route.key],state);
  return n&&workers().find(e=>e.saffronPatrol===route.key);
 }`);
 return (src)=>run(src,90000);
}

test('all eleven local areas offer working ships, independent of the seventeen patrol chart cylinders',()=>{
 const r=drift();
 assert.equal(r('driftWatchZones.length'),11);
 assert.equal(r('activePatrolRoutes().reduce((n,q)=>n+q.zones.length,0)'),17);
 const failed=r(`const watchKeys=driftWatchZones.flatMap(z=>z.encounters.map(row=>row[0]));
 const problems=[];
 for(const key of watchKeys){
  const e=addCrew(key.slice(6));
  if(!e){problems.push(key);continue}
  const route=currentPatrolRoute(key);
  if(!route.field.contains(e.pos)||dist(e.pos,flight.pos)<800||e.pilotLevel!==route.level)problems.push('placement '+key);
  flight.pos=V.add(e.pos,[0,-110,0]);
  if(!scanShip(e)||!e.scanReport.role||!e.scanReport.destination||e.scanReport.activity.includes('undefined'))problems.push('scan '+key);
 }
 const snapshot=()=>JSON.stringify(workers().map(q=>[q.name,q.pos,q.patrolGroup,q.patrolPlace,q.pilotLevel,q.cargo,q.scanReport?.role]));
 const original=snapshot();restore();
 if(snapshot()!==original)problems.push('reload');
 problems.join(', ')`);
 assert.equal(failed,'');
 assert.equal(r('new Set(workers().map(e=>currentPatrolRoute(e.saffronPatrol).kind)).size'),7);
});

test('the local clock respects occupation, relief, mid-flight saves and story isolation',()=>{
 const r=drift();
 r(`const area=nearZone('amber');flight.pos=area.center.slice();
 p.mission={source:'story'};populateDriftWatch(flight.pos);p.mission=null;`);
 assert.ok(r('!workers().length'));
 r(`p.slot='classic';p.chapter=12;populateDriftWatch(flight.pos)`);
 assert.ok(r('!workers().length'));
 r(`p.chapter=13;populateDriftWatch(flight.pos);const cut=workers().length;populateDriftWatch(flight.pos);
 const state=p.saffronPatrols;const request={zone:area,pos:flight.pos};
 const roll=()=>drawDriftWatch(request,state);
 state.battleCount=area.battle;`);
 assert.ok(r('cut>0&&cut===workers().length&&roll()===0'));
 assert.ok(r('state.battleCount=0;state.calmAge=area.relief-.1;roll()===0'));
 assert.ok(r("state.calmAge=null;updateSaffronPatrols(1.5);state.driftHeartbeat===1.5"));
 r("restore()");
 assert.ok(r('workers().length===cut&&p.saffronPatrols.driftHeartbeat===1.5'));
 r("arrive('Tau-31')");
 assert.ok(r('!workers().length&&!p.saffronPatrols?.driftHeartbeat'));
});

test('a skiff takes ordinary flotsam through a visible tow and releases it on pilot priority',()=>{
 const r=drift();
 r(`const salvage=()=>workers().find(e=>e.ironmereScavenger);
 const start=addCrew('seam/salvage');start.yaw=start.roll=start.pitch=0;start.vel=[0,0,0];
 p.saffronPatrols.driftHeartbeat=3;
 const parcel=(good,z)=>add('salvage',good+' canister',V.add(start.pos,[0,0,z]),{good,r:3,amount:4});
 const water=parcel('Water',250),sealed=parcel('Oxygen',100);sealed.mission=true;
 const stolen=parcel('Food Rations',200);stolen.tractor={reach:0,haul:null};
 const update=()=>updateIronmereScavengers(.05);
 for(let i=0;i<6;i++)update();
 let beam;
 drawDallasTractor(water,{beam:(a,b)=>beam=[a,b]});`);
 assert.ok(r("beam&&dist(beam[1],water.pos)<.01&&water.dallasTow.haul>0&&!sealed.dallasTow&&!stolen.dallasTow"));
 r("stolen.dead=true;restore()");
 assert.ok(r("world.some(e=>e.dallasTow?.route==='drift/seam/salvage')"));
 assert.equal(r("for(let i=0;i<30;i++)update();salvage().cargo.Water"),4);
 assert.ok(r("restore();salvage().cargo.Water===4&&!world.some(q=>q.good==='Water'&&!q.dead&&q.kind==='salvage')"));
});

for(const id of ['amber/company','amber/engineers','indigo/stores','indigo/bonded','east/east','coast/coast','north/north']){
 test('scan, reload on the rail and check both freight legs · '+id,()=>{
  const r=drift();
  r(`const code='${id}';Math.random=seeded('parcel-'+code);
  const key='drift/'+code,route=currentPatrolRoute(key),service=route.service;
  const live=()=>world.find(e=>e.saffronPatrol===key);
  let e=addCrew(code);
  const book=()=>p.notebook[JSON.stringify(['vessel',scannedVesselId(e)])];
  flight.pos=V.add(e.pos,[0,0,110]);doAction('log');`);
  assert.ok(r("ui.innerHTML.includes('driftscan:'+e.id)&&!ui.innerHTML.includes('undefined · D')"));
  r("doAction('driftscan:'+e.id)");
  assert.ok(r('e.scanReport.cargo[service.inbound]===service.quantity&&book().waybills.length===0'));
  r(`back();flight.pos=V.add(route.area.center,[0,3300,0]);
  const phases=new Set();let copy;
  for(let i=0;i<5200&&!e.dead;i++){
   worldClock+=.05;flySaffronPatrol(e,.05);
   const step=e.npcPort?.phase||(e.returnMouth?'gate':e.driftRun.returning?'out':'in');
   if(phases.has(step))continue;
   phases.add(step);
   if(step==='approach'||step==='launch'||step==='docked'||step==='gate'){
    const before=JSON.stringify([e.pos,e.npcPort?.phase,e.npcPort?.age,e.cargo,e.docked||false,e.returnMouth]);
    restore();e=live();
    if(before!==JSON.stringify([e.pos,e.npcPort?.phase,e.npcPort?.age,e.cargo,e.docked||false,e.returnMouth]))throw Error(step+' restore');
   }
   if(step==='out'){
    flight.pos=V.add(e.pos,[0,0,100]);scanShip(e);copy=book();
   }
  }`);
  assert.ok(r('e.dead&&dist(e.pos,driftDestination(e,route).pos)<220'),r('Array.from(phases).join()'));
  assert.ok(r("['in','approach','docked','launch','out'].every(k=>phases.has(k))"));
  assert.ok(r("copy?.waybills.length===1&&copy.waybills[0].lines[0].received===service.quantity&&copy.returning"));
  assert.ok(r("e.scanReport.cargo[service.outbound]===service.quantity&&p.asterWaybills.length===1&&!p.asterDispatches?.length"));
  assert.ok(r("arrive('Tau-31');notebookNote(copy).includes('clerk signed')"));
 });
}

test('a short load keeps both counts on the signed page after a new scan and a change of system',()=>{
 const r=drift();
 r(`const shipIn=addCrew('amber/company');
 flight.pos=V.add(shipIn.pos,[0,0,120]);scanShip(shipIn);
 shipIn.cargo['Construction Machinery']-=7;
 receiveDriftWorker(shipIn,laneRoutePort(berylReceiver));
 loadDriftWorker(shipIn);scanShip(shipIn);
 arrive('Tau-31');restore();doAction('log');doAction('freightbook:0');`);
 assert.ok(r("page==='notebook'&&ui.innerHTML.includes('48 scanned · 41 received · 7 short')"));
 assert.ok(r("notebookNote(p.notebook[notebookChoice]).includes('I counted 48 on the way in. The clerk signed for 41.')"));
});

test('a returning carrier keeps its own book when the next arrival takes its old slot',()=>{
 const r=drift();
 r(`const scanNear=e=>{flight.pos=V.add(e.pos,[0,0,100]);scanShip(e)};
 const first=addCrew('amber/company');scanNear(first);
 const key=JSON.stringify(['vessel',scannedVesselId(first)]);
 receiveDriftWorker(first,laneRoutePort(berylReceiver));
 arrive('Tau-31');arrive('Tau-23');
 const other=addCrew('amber/engineers');scanNear(other);
 const again=addCrew('amber/company');scanNear(again);`);
 assert.ok(r("other.patrolSlot===first.patrolSlot&&first.model===other.model&&again.patrolSlot!==first.patrolSlot"));
 assert.ok(r("p.notebook[key].name==='Bearing West'&&p.notebook[key].waybills.length===1&&JSON.stringify(['vessel',scannedVesselId(again)])===key"));
 assert.ok(r("p.notebook[JSON.stringify(['vessel',scannedVesselId(other)])].waybills.length===0"));
});

test('all three station desks carry their registered stock and each freight order matches actual local demand',()=>{
 const r=drift();
 const checks=r(`const problems=[];
 for(const port of ['Cali Base','Java Station',berylReceiver]){
  const current=p.system;
  p.port=port;
  const sale=CommodityMarkets.stock(current,port),guns=GunMarkets.stock(current,port),launchers=LauncherMarkets.stock(port);
  const loaded=(type,i)=>dealerStock(type).includes(i);
  for(const name of sale){
   const i=U.goods.findIndex(g=>g.name===name);
   if(!loaded('goods',i)||counterQuote(U.goods[i]).buy!==CommodityMarkets.price(current,port,name))problems.push(name);
  }
  if(!guns?.length||guns.some(i=>!loaded('gun',i)))problems.push(port+' guns');
  if(!launchers?.length||launchers.some(i=>!loaded('launcher',i)))problems.push(port+' launchers');
  for(const type of ['shield','thruster','mine','countermeasure']){
   const offered=Hardware[type].filter(o=>dealerHardwareOffer(type,o));
   if(!offered.length)problems.push(port+' '+type);
  }
  const freight=CommodityMarkets.freight(port);
  for(const job of Object.values(driftFreight).filter(s=>s.station===port)){
   if(!freight.demand.includes(job.inbound)||!sale.includes(job.outbound))problems.push(job.name);
  }
 }
 problems.join(', ')`);
 assert.equal(checks,'');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(){
 const {run}=game();run(`arrive('Tau-31');renderer.card=()=>{};mountViewer=()=>{};const rig=n=>world.find(e=>e.cedarRig===n);
 const done=()=>{for(let k=0;k<700&&mode==='approach';k++)approachFrame(.05)};`);return run;
}
const rows=[
 [1,[-9536,0,24374],170,[-9557,-30,24508],'Water','Independent Miners Guild'],
 [3,[-9488,30,22423],-5,[-9476,-10,22277],'Oxygen','Independent Miners Guild'],
 [4,[-10722,0,23384],110,[-10849,-30,23435],'Water','Independent Miners Guild'],
 [5,[-26878,0,8998],-140,[-26798,-30,9104],'Water','Planetform, Inc.']
];
for(const [slot,pos,yaw,face,ore,faction] of rows)test('Drift-31 work '+slot+' has two physical berths, its source face and its own market',()=>{
 const run=setup();const expected=[pos,yaw,face,ore,faction];
 assert.deepEqual(JSON.parse(run(`let e=rig(${slot});JSON.stringify([e.pos,Math.round(e.yaw*180/Math.PI),getE(e.walkerFaceId).pos,e.walkerMineral,portOwner(e)])`)),expected);
 assert.ok(run(`!dockingAllowed(e)&&e.cutterSeats.length===2&&excavatorMoorOccupied(getE(e.walkerFaceId).pos,20)&&defenseGunCount(e)===10`));
 run(`p.ship=U.ships.findIndex(h=>h.mooring==='${slot===3?'large':'medium'}');p.rep[e.faction]=0;flight.pos=berthFrame(e).exit;focusId=e.id;keyFlight('F3',{});approachFrame(.85);
 const prior=JSON.stringify([flight.pos,flight.vel,flight.sequence.t]);save();startPilot('free');e=rig(${slot});`);
 assert.ok(run(`flight.sequence?.port===e&&JSON.stringify([flight.pos,flight.vel,flight.sequence.t])===prior`));
 assert.ok(run(`done();dockedWalkerRig()===e&&CommodityMarkets.stock(p.system,p.port).join()===e.walkerMineral&&
  !!p.notebook[JSON.stringify(['installation',[p.system,e.name]])]?.cedarRig`));
 assert.ok(run(`const good=U.goods.find(g=>g.name===e.walkerMineral),cash=p.credits,quote=quoteAt(good);doAction('pickware:'+U.goods.indexOf(good));doAction('transact');doAction('dock:cutWindow');
  p.credits===cash-quote.buy&&p.cargo[e.walkerMineral]===1&&lastPortTab==='cutWindow'`));
 assert.ok(run(`doAction('launch');done();mode==='flight'&&dist(flight.pos,e.pos)>460`));
});
test('legacy airborne and active story pilots keep their prior sky until ordinary re-entry',()=>{
 const run=setup();assert.ok(run(`save();let prior=readStore(slotKey('free'));delete prior.drift31ExtractionSurvey;prior.loc.pos=[-9536,0,24374];localStorage.setItem(slotKey('free'),JSON.stringify(prior));startPilot('free');!rig(1)&&flight.pos.join()==='-9536,0,24374'`));
 assert.ok(run(`arrive('Tau-29');arrive('Tau-31');!!rig(1)`));
 assert.ok(run(`p=newPilot('classic');p.chapter=6;p.port=null;arrive('Tau-31');!rig(1)&&p.cedarSurvey`));
});
test('both routes use the original surface elevations, directed axes, guild or company berths and fitted formation sizes',()=>{
 const run=setup();assert.ok(run(`cedarFreightZones.length===6&&cedarFreightZones.every(z=>z.density===5&&z.repop===90&&z.relief===20&&z.battle===4)&&
  cedarFreightZones.map(z=>z.center[1]).join()==='0,0,60,120,120,120'&&cedarFreightSurvey.routes.every(r=>r.guideLegs.every(([a,b],i)=>!i||dist(r.guideLegs[i-1][1],a)<.001))`));
 assert.ok(run(`cedarFreightSurvey.routes.every(route=>{
  const first=cedarFreightCenter(cedarFreightStops[route.fleet][0][0]);return dist(route.guideLegs[0][0],first)<1000&&dist(route.guideLegs[2][1],rig(3).pos)<2000
 })`));
 assert.ok(run(`cedarFreightSurvey.routes.every(r=>{
  const pair=cedarFreightSurvey.byKey.get(r.key+'/pair'),ships=[0,1,2].map(n=>cedarFreightHull(pair,[n*100,0,0],n,n));
  return ships[0].mooring==='medium'&&ships[1].model===ships[0].model&&ships[0].turretLoadout.length===(r.fleet==='cedarGuild'?6:5)&&ships[2].vesselClass===U.ships.find(h=>h.registry==='Hawk').name&&pair.wingOffsets[1].join()==='0,-50,-300'
 })`));
});
test('cargo, company, physical approach, stranding protection and return manifest survive Continue',()=>{
 const run=setup();run(`const route=cedarFreightSurvey.routes[1],port=rig(3),bay=berthFrame(port,{...ship(),mooring:'medium'}),state=p.saffronPatrols={system:p.system,next:1,wait:{}};
 let e=createSaffronPatroller(route,route.fleet,0,0,0,2,false,bay.exit.slice());e.cedarHaul={job:'transport',from:'Holman Outpost',to:port.name,final:true};e.cargo={};e.vel=[0,0,0];e.patrolLeg=2;flight.pos=V.add(e.pos,[1600,0,0]);
 cedarFreightOrder(e,route,null,.05);updateNpcPort(e,.75);const prior=JSON.stringify([e.pos,e.vel,e.npcPort.age,e.cedarHaul,e.cargo]);save();startPilot('free');e=world.find(q=>q.cedarHaul);`);
 assert.ok(run(`e&&JSON.stringify([e.pos,e.vel,e.npcPort.age,e.cedarHaul,e.cargo])===prior`));
 assert.ok(run(`for(let i=0;i<1300&&e.npcPort?.phase!=='docked';i++)updateNpcPort(e,.05);
  !e.docked&&e.npcPort.phase==='docked'&&e.npcPort.duration>=20&&e.npcPort.duration<=30&&dist(e.pos,berthFrame(rig(3),e).inside)<.001`));
 assert.ok(run(`const waiter={pos:bay.exit.slice(),mooring:'medium',npcPort:{ticket:2,phase:'queue',port:rig(3).id}};world.push(waiter);const blocked=cedarCouplingBusy(rig(3),waiter);for(let i=0;i<1000&&e.npcPort;i++)updateNpcPort(e,.05);
  blocked&&!e.npcPort&&e.cedarHaul.to==='Holman Outpost'&&e.patrolReverse&&Object.keys(e.cargo).length===0`));
});
test('a source-admitted freight patrol scans as its fitted utility hull and keeps empty commerce holds on Continue',()=>{
 const run=setup();run(`const savedRandom=Math.random;Math.random=seeded('Drift-31 dispatch audit');
 flight.pos=cedarFreightZones[4].center.slice();for(let i=0;i<900&&!world.some(q=>q.cedarHaul);i++)updateSaffronPatrols(3);Math.random=savedRandom;
 let lead=world.find(q=>q.cedarHaul&&!q.patrolPlace);flight.pos=V.add(lead.pos,[0,180,0]);focusId=lead.id;keyFlight('KeyO',{});
 const readout=lead.scanReport,crew=()=>JSON.stringify(world.filter(q=>q.cedarHaul).map(q=>[q.patrolPlace,q.pilotLevel,q.cedarHaul.job,q.cargo,q.pos,q.vel]));
 const crewBefore=crew();save();startPilot('free');lead=world.find(q=>q.cedarHaul&&!q.patrolPlace);`);
 assert.ok(run(`lead.vesselClass==='Ore train'&&readout.ship==='Ore train'&&readout.role==='Mining freight transport'&&readout.destination===lead.cedarHaul.to&&
 Object.keys(readout.cargo).length===0&&readout.weapons.length===6&&crew()===crewBefore`));
});

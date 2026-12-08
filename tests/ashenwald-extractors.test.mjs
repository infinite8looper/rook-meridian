import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const sources=[
 [1,[31059,0,553],-50,[31172,-40,459],'Diamonds',22],
 [2,[31436,0,2325],-115,[31566,-40,2384],'Diamonds',22],
 [3,[30422,0,3423],180,[30424,-40,3559],'Diamonds',22],
 [4,[-21772,0,8118],25,[-21829,-40,7974],'Cobalt',12],
 [6,[-18379,0,7054],-30,[-18298,-40,6920],'Copper',4],
 [7,[-17736,0,9283],-70,[-17596,-40,9231],'Copper',4],
 [9,[-23426,0,11148],115,[-23563,-40,11202],'Cobalt',12]
];
function setup(){
 const {run}=game();
 run(`arrive('Dresden');renderer.card=()=>{};mountViewer=()=>{};
 const rig=n=>world.find(e=>e.ashenwaldRig===n);
 const finish=()=>{for(let i=0;i<900&&mode==='approach';i++)approachFrame(.05)};
 const course=n=>{const r=rig(n);flight.pos=berthFrame(r).exit.slice();focusId=r.id;keyFlight('F3',{})};`);
 return run;
}
test('both independent pilot charts match all seven original working sites, distinct faces, two fixed operators and seven tank rows',()=>{
 const run=setup();
 for(const slot of ['free','classic']){
  run(`p=newPilot('${slot}');if(p.slot==='classic')p.chapter=13;arrive('Dresden')`);
  const census=JSON.parse(run(`JSON.stringify(world.filter(e=>e.ashenwaldRig).map(e=>{
   const face=getE(e.walkerFaceId),stock=CommodityMarkets.stock(p.system,e.name);return [e.ashenwaldRig,
   V.sub(e.pos,[19458,50,-18863]),Math.round(e.yaw*180/Math.PI),V.sub(face.pos,[19458,50,-18863]),stock.join(),CommodityMarkets.price(p.system,e.name,stock[0])]}))`));
  assert.deepEqual(census,sources);
  assert.equal(run(`world.filter(e=>e.walkerBuilding&&['single rack','tank rack'].includes(e.veilPart)).length`),7);
  assert.ok(run(`dist(laneRoutePort('Leipzig Station').pos,[-174,50,620])<.001&&dist(laneRoutePort('Bautzen Station').pos,[39932,50,-25164])<.001`));
 }
 assert.ok(run(`ashenwaldExtractors.every(s=>{const e=rig(s.slot),face=getE(e.walkerFaceId);
  return face.walkerGeology===({'Diamonds':'lava','Cobalt':'Cobalt','Copper':'Copper'})[s.product]&&
  face.ore===0&&face.hp===Infinity&&e.faction===(s.slot<4?'Daumann Heavy Construction':'Kruger Minerals')&&
  portOwner(e.name)===e.faction&&e.cutterSeats.every((point,i)=>dist(point,[i?16:-16,-12,-45])<116)&&
  e.pilotLevel===(s.slot===4?12:13)&&e.solarPilot===(s.slot===4?'pilot_solar_hard':'pilot_solar_hardest')&&
  scanWalkerRig(e)&&e.scanReport.weapons.map(w=>w.tier).join()==='1,1,1,1,2,2,2,2,3,3'})`));
 assert.ok(run(`const old=walkerArms(rig(4),miningClock(rig(4)),V.basis(rig(4).yaw))[0].tip;updateEnvironment(.4);
  dist(old,walkerArms(rig(4),miningClock(rig(4)),V.basis(rig(4).yaw))[0].tip)>.02`));
});
test('medium and large freight clearances reopen the selected operation and preserve its purchased product',()=>{
 const run=setup();
 for(const [role,n,product,cost] of [['large',1,'Diamonds',22],['medium',4,'Cobalt',12],['medium',6,'Copper',4]]){
  run(`p.ship=U.ships.findIndex(s=>s.mooring==='${role}');course(${n});approachFrame(.3);save();`);
  const saved=run('JSON.stringify([flight.pos,flight.sequence.t,flight.sequence.port.name])');
  run("startPilot('free')");
  assert.equal(run('JSON.stringify([flight.pos,flight.sequence.t,flight.sequence.port.name])'),saved);
  run(`finish();if(dockedWalkerRig()!==rig(${n}))throw Error('Wrong freight desk')`);
  const balance=run('p.credits');
  run(`doAction('pickware:'+U.goods.findIndex(g=>g.name==='${product}'));doAction('transact');save();startPilot('free');`);
  assert.equal(run('p.credits'),balance-cost);
  assert.ok(run(`mode==='station'&&p.cargo['${product}']===1&&dockedWalkerRig()===rig(${n})&&portOwner(p.port)===rig(${n}).faction`));
  assert.ok(run(`doAction('dock:cutWindow');lastPortTab==='cutWindow'&&(doAction('dock:skidWindow'),lastPortTab==='skidWindow')&&
   (doAction('launch'),finish(),mode==='flight'&&dist(flight.pos,rig(${n}).pos)>450)`));
 }
 run(`course(7);finish();const balanceBeforeSale=p.credits;
  doAction('stock:hold');doAction('pickware:'+U.goods.findIndex(g=>g.name==='Diamonds'));doAction('transact');save();startPilot('free')`);
 assert.ok(run(`!p.cargo.Diamonds&&p.credits-balanceBeforeSale===Math.round(U.goods.find(g=>g.name==='Diamonds').base*.8333)`));
 assert.ok(run(`p.ship=0;!dockingAllowed(rig(1))`));
});
test('a previous airborne chart and a previously signed contract keep their geography until independent re-entry',()=>{
 const run=setup();
 run(`flight.pos=[965,-185,288];save();const old=readStore(slotKey('free'));delete old.ashenwaldExtractionSurvey;
 localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free')`);
 assert.ok(run(`!rig(1)&&dist(flight.pos,[965,-185,288])<.001&&dist(laneRoutePort('Bautzen Station').pos,flight.pos)<1`));
 assert.ok(run(`p.port='Leipzig Station';mode='station';const offer=jobs()[0];p.rep[offer.employer]=60;
  startMission('job',0,offer);finishApproach();spawnLocal();p.mission.source==='job'&&!p.mission.ashenwaldFreightChart&&!rig(4)`));
 assert.ok(run(`p.mission=null;arrive('New Berlin');arrive('Dresden');!!rig(9)`));
 assert.ok(run(`arrive('New Berlin');p.port=world.find(e=>e.kind==='station').name;mode='station';
  const fresh=jobs()[0];p.rep[fresh.employer]=60;startMission('job',0,fresh);finishApproach();delete p.ashenwaldExtractionSurvey;
  arrive('Dresden');!!p.mission.ashenwaldFreightChart&&!!rig(4)`));
 assert.ok(run(`p=newPilot('classic');p.chapter=4;arrive('Dresden');!rig(4)`));
});
test('hard and ace miners hold their different source aim cones for the original target-switch times',()=>{
 const run=setup();
 assert.ok(run(`const victim={id:9,pos:[0,0,900],vel:[30,0,0]},anchor=[0,0,0],point=victim.pos;Math.random=()=>.95;
  const hard=rig(4),ace=rig(9);ashenwaldBatteryAim(hard,0,victim,anchor,point,.01);ashenwaldBatteryAim(ace,0,victim,anchor,point,.01);
  const h=hard.ashenwaldFire[0],a=ace.ashenwaldFire[0];ashenwaldBatteryAim(hard,0,victim,anchor,point,.26);
  ashenwaldBatteryAim(ace,0,victim,anchor,point,.26);h===hard.ashenwaldFire[0]&&a!==ace.ashenwaldFire[0]&&V.len(h.offset)>V.len(a.offset)*1.49`));
});

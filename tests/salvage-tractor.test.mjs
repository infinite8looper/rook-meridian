import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function rig(){
 const {run}=game();run(`world=[];p.cargo={};flight.pos=[0,0,0];flight.direction=V.basis();
  const at=d=>V.add(tractorOrigin(),[0,0,d]);
  const drop=(name,n,d)=>add('salvage',name,at(d),{r:3,good:name,amount:n});
  const select=e=>{focusId=e.id;collect(true)};
  const trace=()=>{const lines=[];drawSalvageTractor({beam:(from,to,color)=>lines.push({from,to,color}),glow:()=>{}});return lines};`);return run;
}

test('the retail tractor extends to its exact range and hauls only the selected canister into the moving emitter',()=>{
 const run=rig();run(`const drift=drop('Water',3,1500),far=drop('Food Rations',1,1500.01),start=drift.pos.slice();
  select(far);const rejected=!far.tractor;select(drift);select(drift);const one=flight.tractorTargets.size;
  updateSalvageTractor(.25);const outgoing=trace()[0],reach=dist(outgoing.from,outgoing.to);
  updateSalvageTractor(.5);const caught=dist(drift.pos,start)===0&&!p.cargo.Water;
  updateSalvageTractor(.25);const hauling=trace()[0],remaining=dist(hauling.from,hauling.to);
  flight.pos=[6,4,8];flight.direction=V.basis(.3,.1,.4);updateSalvageTractor(.75);`);
 assert.equal(run('rejected&&one===1&&caught'),true);
 assert.equal(run('reach'),500);assert.equal(run('remaining'),1125);
 assert.equal(run('outgoing.color'), '#b3b3ff');assert.ok(run('dist(drift.pos,tractorOrigin())<1e-9'));
 assert.equal(run('drift.dead&&p.cargo.Water===3&&!far.dead&&!far.tractor&&trace().length===0'),true);
});

test('collect all rechecks cargo and repair room on contact and keeps the exact wear of a gun',()=>{
 const run=rig();run(`p.cargo.Water=holdSize()-1;p.bats=ship().repairCapacity-1;
  const food=drop('Food Rations',3,500),water=drop('Water',4,500),repair=repairSupplyCanister('bats',3,at(500));
  const guns=inventoryCounts()[0],gunPod=equipmentCanister(0,at(500),5);collect();collect();
  const count=flight.tractorTargets.size;updateSalvageTractor(2);collect();updateSalvageTractor(2);`);
 assert.equal(run('count'),4);assert.equal(run('food.amount'),2);assert.equal(run('water.amount'),4);
 assert.equal(run('p.cargo["Food Rations"]===1&&p.bats===ship().repairCapacity&&repair.amount===2'),true);
 assert.equal(run('gunPod.dead&&inventoryCounts()[0]===guns+1&&gunWear(0,guns)===5'),true);
 assert.equal(run('trace().length'),0);
});

test('loading mid-haul restores one live canister and settles the partial inventory snapshot exactly once',()=>{
 const run=rig();run(`p.cargo.Water=holdSize()-2;const can=drop('Food Rations',5,1000);
  select(can);updateSalvageTractor(.8);const midway=can.pos.slice();save();startPilot('free');
  const restored=world.filter(e=>e.good==='Food Rations'&&e.kind==='salvage');
  const wasRestored=restored.length===1&&dist(midway,restored[0].pos)<1e-9&&flight.tractorTargets.size===1;
  updateSalvageTractor(1);startPilot('free');const left=world.filter(e=>e.good==='Food Rations'&&e.kind==='salvage');
  const partial=p.cargo['Food Rations']===2&&left.length===1&&left[0].amount===3&&!left[0].tractor;
  p.cargo.Water-=3;select(left[0]);updateSalvageTractor(2);startPilot('free');`);
 assert.equal(run('wasRestored&&partial'),true);
 assert.equal(run('p.cargo["Food Rations"]'),5);
 assert.equal(run('world.some(e=>e.good==="Food Rations"&&e.kind==="salvage")'),false);
});

test('broken, spoiled and mission-specific contacts leave the pilot inventory alone',()=>{
 const run=rig();run(`const selected=drop('Water',1,1000),food=drop('Luxury Food',1,900);
  const stowed=add('salvage','Packet',at(900),{r:4,mission:true,courierPacket:true,stowed:true});
  select(selected);select(food);select(stowed);updatePerishables(100);flight.pos=[0,0,-900];
  updateSalvageTractor(2);const broken=!selected.tractor&&!selected.dead&&food.dead&&!stowed.tractor;
  flight.pos=[0,0,0];select(selected);transit={};updateSalvageTractor(.1);transit=null;updateSalvageTractor(2);`);
 assert.equal(run('broken&&!selected.dead&&!selected.tractor&&!load()'),true);
});

test('a canister touching the emitter and a partial remainder both require the full pickup time',()=>{
 const run=rig();run(`const can=drop('Water',2,0);p.cargo.Water=holdSize()-1;select(can);
  updateSalvageTractor(.999);const first=can.amount;updateSalvageTractor(.001);
  const clear=dist(can.pos,flight.pos)>pilotModelRadius()+can.r;
  p.cargo.Water-=1;select(can);updateSalvageTractor(.999);const second=can.amount;updateSalvageTractor(.001);`);
 assert.equal(run('clear'),true);assert.equal(run('first'),2);assert.equal(run('second'),1);
 assert.equal(run('can.dead&&p.cargo.Water===holdSize()'),true);
});

test('loose freight keeps its case markings through a mid-haul reload and shares its shell profile at distance',()=>{
 const run=rig();
 run(`const cargo=drop('Scrap Metal',3,52),water=drop('Water',2,44);
  const inspect=(e,range)=>{let drawn;drawLooseCase(e,{mesh(key,build){drawn={key,shape:build()}},glow(){}},0,range);return drawn};
  const near=inspect(cargo,30),far=inspect(cargo,200),stamp=looseCaseFinish(cargo);
  const waterPaint=inspect(water,30);
  select(cargo);updateSalvageTractor(.15);save();startPilot('free');
  const restored=world.find(e=>e.good==='Scrap Metal'&&e.tractor);
  const after=inspect(restored,30);`);
 assert.ok(run('near.shape.p.length>far.shape.p.length*4&&near.shape.p.slice(0,far.shape.p.length).every((x,i)=>x===far.shape.p[i])'));
 assert.ok(run("near.key.includes('#858064')&&waterPaint.key.includes('#c8c7b8')"));
 assert.ok(run('looseCaseFinish(restored)===stamp&&near.key===after.key&&near.shape===after.shape'));
 assert.ok(run('new Set(enamelByGood.values()).size===6'));
});

test('the tractor reaches a wreck fitting, resumes mid-haul and grants one item after contact',()=>{
 const {run}=game();run(`arrive('Cambridge');const wreck=world.find(e=>e.name==='Two Signatures');openDawnStores(wreck,wreck.pos);
  const findPod=()=>world.find(e=>wreckSalvage(e)&&e.burialSlot===0&&!e.dead);
  let pod=findPod();const index=pod.burialGun,owned=inventoryCounts()[index]||0;
  flight.pos=V.sub(pod.pos,V.add(tractorOrigin([0,0,0]),[0,0,1200]));focusId=pod.id;collect(true);
  updateSalvageTractor(.25);const line=[];drawSalvageTractor({glow(){},beam:(a,b)=>line.push(dist(a,b))});
  updateSalvageTractor(.6);const midway=pod.pos.slice(),clock=pod.tractor.haul;
  save();startPilot('free');pod=findPod();
  const resumed=dist(pod.pos,midway)<1e-8&&pod.tractor.haul===clock&&flight.tractorTargets.size===1;
  updateSalvageTractor(2);save();startPilot('free');`);
 assert.ok(run('line.length===1&&Math.abs(line[0]-500)<1e-8&&resumed'));
 assert.ok(run('!findPod()&&inventoryCounts()[index]===owned+1&&world.filter(e=>wreckSalvage(e)&&!e.dead).length===6'));
});

test('a partial medical pod stays where its beam leaves it while the other pod finishes ejecting',()=>{
 const {run}=game();run(`arrive('Galileo');const site=world.find(e=>e.name==='Night Dispensary');openDawnStores(site,site.pos);
  const pod=i=>world.find(e=>e.trainBay===i&&!e.dead),secondStart=pod(1).pos.slice();
  p.cargo={Water:holdSize()-3};flight.pos=V.sub(pod(0).pos,[0,0,320]);focusId=pod(0).id;collect(true);
  for(let i=0;i<20;i++){updateEnvironment(.06);updateSalvageTractor(.06)}
  const deposited=pod(0).pos.slice(),angles=[pod(0).yaw,pod(0).pitch,pod(0).roll];save();startPilot('free');
  updateEnvironment(.85);const stationary=dist(pod(0).pos,deposited)<1e-7&&[pod(0).yaw,pod(0).pitch,pod(0).roll].every((v,i)=>v===angles[i]);
  const apart=dist(secondStart,pod(1).pos),partial=pod(0).name;
  focusId=pod(0).id;collect(true);const refused=!pod(0).tractor;p.cargo.Water-=7;collect(true);updateSalvageTractor(2);save();startPilot('free');`);
 assert.ok(run("stationary&&apart>5&&partial==='Pharmaceuticals × 7'&&refused"));
 assert.ok(run("!pod(0)&&pod(1)&&p.cargo.Pharmaceuticals===10"));
});

test('the cockpit follows the advancing beam tip and reverses its pulse at contact',()=>{
 const run=rig();
 run(`const box=drop('Water',1,900),seen=[],pulses=[],locks=[];
 const origin=tractorOrigin(),optics={contact:q=>[q.x,q.y]};
 renderer.clipBeam=line=>line;
 renderer.project=pos=>({x:dist(pos,origin),y:0,z:1});
 const ink={save(){},restore(){},beginPath(){},moveTo(x){seen.push(x)},lineTo(){},stroke(){},
  arc(x){locks.push(x)},setLineDash(d){},set lineDashOffset(v){pulses.push(v)}};
 const traceLink=()=>projectTractorLinks(ink,optics);
 select(box);simTime=1;updateSalvageTractor(.1);traceLink();`);
 assert.ok(run('pulses[0]>0&&Math.abs(seen[0]-200)<.01&&!locks.length'));
 run('updateSalvageTractor(.85);traceLink()');
 assert.ok(run('pulses[1]<0&&Math.abs(seen[1]-450)<.01&&locks.length===4&&locks.every(x=>x===seen[1])'));
 run('updateSalvageTractor(.6);traceLink()');
 assert.ok(run('p.cargo.Water===1&&seen.length===2'));
});

test('Contacts checks what fits and orders the real beam on just the selected paid canister',()=>{
 const run=rig();
 run(`p.visited=[p.system];receiveCommodity('Luxury Food',4,160);
  p.cargoAge={'Luxury Food':62};const lot=ejectCommodity('Luxury Food',4);
  p.cargo.Water=holdSize()-2;const nearby=drop('Food Rations',1,10),money=p.credits;
  doAction('contacts');doAction('contactband:Loot');doAction('contact:'+lot.id);
  const card=contactSummary(lot);`);
 assert.match(run('card'),/4 × Luxury Food.*Room for 2 · 2 left adrift.*Tractor 2 units.*No confirmed local buyer.*38s until next loss/);
 run("doAction('status:'+lot.id)");
 assert.match(run('ui.innerHTML'),/Tractor 2 units.*Target canister/);
 run("doAction('contactpull:'+nearby.id)");
 assert.ok(run("mode==='menu'&&!nearby.tractor&&!lot.tractor"));
 run("doAction('contactpull:'+lot.id);updateSalvageTractor(.2)");
 assert.ok(run("mode==='flight'&&target()===lot&&lot.tractor&&!nearby.tractor&&!p.cargo[lot.good]&&trace().length===1"));
 run("updateSalvageTractor(2)");
 assert.ok(run("p.credits===money&&lot.amount===2&&p.cargo[lot.good]===2&&p.basis[lot.good]===160&&p.cargoAge[lot.good]===62"));
 assert.match(run('contactSummary(lot)'),/Cargo hold full/);
 assert.doesNotMatch(run('contactSummary(lot)'),/contactpull:/);
});

test('a stale contact command cannot take a claimed, distant or protected lot',()=>{
 const run=rig();
 run(`const lot=drop('Water',3,100);doAction('contacts');doAction('contact:'+lot.id);
  const order=()=>doAction('contactpull:'+lot.id);
  const blocked=()=>{order();return mode==='menu'&&!lot.tractor&&!contactSummary(lot).includes('contactpull:')}`);
 assert.ok(run('lot.dallasTow=true;blocked()'));
 assert.ok(run("delete lot.dallasTow;flight.inspector={name:'Harbor'};p.policeWatch={order:{tow:{name:lot.name,haul:.6}}};blocked()"));
 assert.ok(run('delete p.policeWatch;delete flight.inspector;lot.pos=at(1500.01);blocked()'));
 assert.ok(run('lot.pos=at(90);lot.mission=true;blocked()'));
 assert.ok(run("delete lot.mission;lot.dead=true;order();mode==='menu'&&!lot.tractor"));
});

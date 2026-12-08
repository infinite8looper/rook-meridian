import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();run(`arrive('Texas');const state=p.saffronPatrols={system:'Texas',next:0,wait:{}};
 const crews=()=>world.filter(e=>e.saffronPatrol&&!e.dead),at=pop=>{flight.pos=V.add(pop.field.pos,[0,1600,0]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;};
 const form=(i,role,fleet,n)=>{let pop=dallasPopulations[i];at(pop);let route=pop.entries.flatMap(q=>q.factions).map(q=>q.route).find(r=>r.kind===role&&r.fleet===fleet);
 Math.random=seeded('Dallas '+i+role+fleet);spawnDallasWing(route,state,n);return crews().filter(e=>e.saffronPatrol===route.key)};`);
 return run;
}
test('each Dallas table retains the encounter weights and the two distinct Rogue versus Xeno scout draws',()=>{
 const run=visit();
 const result=JSON.parse(run('JSON.stringify(dallasPopulations.map(p=>p.entries.map(e=>[e.weight,e.factions.map(f=>[f.route.fleet,f.weight])])) )'));
 assert.deepEqual(result,[
 [[30,[['rogue',100]]],[4,[['hunter',100]]],[44,[['junker',100]]]],
 [[59,[['rogue',33],['xeno',67]]],[5,[['hunter',100]]]],
 [[40,[['hunter',100]]]],[[43,[['rogue',44],['xeno',56]]],[3,[['hunter',100]]],[29,[['junker',100]]]]]);
 for(const [i,weight] of [[1,.33],[3,.44]]){
  assert.ok(run(`(()=>{const f=dallasPopulations[${i}].entries[0].factions;Math.random=()=>${weight}-.00001;const a=dallasWeighted(f).route.fleet;Math.random=()=>${weight}+.00001;return a==='rogue'&&dallasWeighted(f).route.fleet==='xeno'})()`));
 }
});
test('the full field scheduler admits both scout formations at their exact size boundary and a solitary scavenger',()=>{
 for(const [field,draws,fleet,n] of [[0,[.01,0,3/7-.00001],'rogue',1],[1,[0,.01,0,.8,3/7],'xeno',2],[3,[.01,.99],'junker',1]]){
  const run=visit();
  // Sample the scout table clear of the western Xeno corridor and the West Dallas radiation exclusion.
  const offset=field===0?[462,0,-191]:field===3?[191,0,-462]:[0,0,0];
  const response=run(`at(dallasPopulations[${field}]);flight.pos=V.add(flight.pos,${JSON.stringify(offset)});const rolls=${JSON.stringify(draws)},normal=seeded('scheduled arrival');
   Math.random=()=>rolls.shift()??normal();updateTexasGuildPatrols(activePatrolRoutes(),state,3);
   JSON.stringify([crews().map(q=>q.patrolFleet),crews().map(q=>q.patrolPlace),state.next]);`);
  assert.deepEqual(JSON.parse(response),[Array(n).fill(fleet),Array.from({length:n},(_,i)=>i),n]);
 }
});
test('all local hull grades, forward mounts, turrets, shields, racks and formation sizes survive a real scan',()=>{
 const fits=[
  [0,'scout','rogue',2,'Bloodhound',3,76,123,['Drail','Drail','Zaphiel Turret'],'Javelin'],
  [0,'scavenger','junker',1,'CSV',2,76,90,['Barrager Mk I','Barrager Mk I','Barrager Mk I Turret']],
  [3,'scout','rogue',2,'Bloodhound',4,122,169,['Raphael','Raphael','Usiel','Badariel Turret']],
  [1,'scout','xeno',2,'Startracker',4,115,123,['Scorpion','Scorpion','Adv. Scorpion']],
  [3,'scavenger','junker',1,'CSV',4,122,169,['Barrager Mk II','Barrager Mk III Turret'],'Slingshot'],
  [1,'hunterAssault','hunter',3,'Piranha',4,99,169,['Winchester Mk I','Gunslinger Mk I','Gunslinger Mk II','Gunslinger Mk II','Gunslinger Mk I Turret']]
 ];
 for(const [i,job,fleet,n,model,grade,hp,shield,tools,launcher] of fits){
  const run=visit();
  run(`const ships=form(${i},'${job}','${fleet}',${n}),lead=ships[0];flight.pos=V.add(lead.pos,[0,75,0]);focusId=lead.id;keyFlight('KeyO',{});`);
  assert.equal(run('Models.names[lead.model]'),model);
  assert.deepEqual(JSON.parse(run('JSON.stringify([ships.length,lead.pilotLevel,lead.maxHealth,lead.maxShield])')),[n,grade,hp,shield]);
  assert.deepEqual(JSON.parse(run('JSON.stringify(lead.scanReport.weapons.map(w=>U.guns[w.index].registry))')),tools);
  assert.equal(run('U.secondaries[lead.launcherIndex]?.registry'),launcher);assert.equal(run('lead.missileStock'),launcher?20:0);
  assert.equal(run('lead.scanReport.launchers.length'),launcher?1:0);
  assert.equal(run('lead.cmStock'),20);
  assert.ok(run('ShieldMarkets.reactor(npcWeaponHull(lead))===50000&&npcWeaponRecharge(lead)===100'));
  assert.ok(run('ships.slice(1).every(e=>e.pilotLevel===lead.pilotLevel-(lead.patrolFleet==="hunter"?1:0))'));
  if(model==='CSV')assert.ok(run("lead.scanReport.ship==='Cargo salvage vehicle'&&npcHullSpec(lead).cargo===1000000"));
 }
});
test('Junker freight reaches the hull before it enters the manifest, with one saved receipt and no loss of cargo age',()=>{
 const run=visit();
 run(`var [worker]=form(0,'scavenger','junker',1),item=add('salvage','Fuel lot',V.add(worker.pos,[0,240,0]),{good:'MOX',amount:3,cargoAge:64,r:3,scale:2});
 flight.pos=V.add(worker.pos,[95,20,0]);updateDallasScavengers(.05);const cast=item.dallasTow.reach>0&&!worker.cargo.MOX;
 updateDallasScavengers(.3);const before=JSON.stringify([item.pos,item.dallasTow]);save();startPilot('free');
 worker=crews().find(e=>e.patrolFleet==='junker');item=world.find(e=>e.name==='Fuel lot');
 const restored=JSON.stringify([item.pos,item.dallasTow])===before;focusId=item.id;startSalvageTractor(item);const exclusive=!item.tractor;
 updateDallasScavengers(.5);const pending=!worker.cargo.MOX;updateDallasScavengers(.51);updateDallasScavengers(1);
 save();startPilot('free');worker=crews().find(e=>e.patrolFleet==='junker');
 flight.pos=V.add(worker.pos,[0,40,0]);focusId=worker.id;keyFlight('KeyO',{});`);
 assert.ok(run("cast&&restored&&exclusive&&pending&&worker.scanReport.cargo.MOX===3&&worker.cargoAge.MOX===64&&!world.some(q=>q.name==='Fuel lot'&&!q.dead)"));
});
test('a salvager leaves sealed goods and an existing player pull alone; losing the owner releases its cargo',()=>{
 const run=visit();
 run(`const [worker]=form(3,'scavenger','junker',1),pos=V.add(worker.pos,[70,0,0]);flight.pos=pos.slice();
 const sealed=add('salvage','Bonded',pos.slice(),{good:'Gold',amount:2,mission:true});
 const pilot=add('salvage','Player beam',pos.slice(),{good:'Water',amount:1});startSalvageTractor(pilot);
 const open=add('salvage','Unclaimed',pos.slice(),{good:'Scrap Metal',amount:1,r:3});updateDallasScavengers(.01);
 const chosen=!!open.dallasTow;worker.dead=true;updateDallasScavengers(.1);startSalvageTractor(open);`);
 assert.ok(run('chosen&&!sealed.dallasTow&&!pilot.dallasTow&&pilot.tractor&&!open.dallasTow&&open.tractor'));
});

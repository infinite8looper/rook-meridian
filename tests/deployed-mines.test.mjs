import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function equip(run){
 run(`p.hardware.mine='mooring';p.hardwareOwned.mine=['mooring'];p.mines=4;
  flight.pos=[10000,23000,-26000];flight.vel=[8,-4,60];flight.direction=V.basis(.31,.15,-.23);
  const press=code=>keyFlight(code,{preventDefault(){}});
  const rounds=()=>world.filter(e=>e.kind==='mine'&&!e.dead);
  const spec=hardwareSpec('mine');`);
}

test('H deploys one live cartridge and a fresh browser restores its hull, motion, interlock and rack cycle',()=>{
 const storage=new Map(),first=game({storage});equip(first.run);
 const expected=first.run(`(()=>{
  simTime=230;press('F7');const idle=rounds().length;press('KeyH');const m=rounds()[0];
  simTime+=.3;updateMine(m,.3);m.blastHitPoints=.65;save();
  return {idle,pos:JSON.stringify(m.pos),vel:JSON.stringify(m.vel),life:m.life,phase:m.motionLeft||0,ammo:p.mines};
 })()`);
 const {run}=game({storage,startFree:false});
 run(`startPilot('free');const live=()=>world.filter(e=>e.kind==='mine'&&!e.dead),m=live()[0];
  keyFlight('KeyH',{});const interlocked=p.mines===3&&live().length===1;`);
 assert.equal(expected.idle,0);assert.equal(expected.ammo,3);
 assert.equal(run('JSON.stringify(m.pos)'),expected.pos);assert.equal(run('JSON.stringify(m.vel)'),expected.vel);
 assert.equal(run('m.motionLeft||0'),expected.phase);
 assert.equal(run('m.life'),expected.life);assert.ok(run("m.owner==='player'&&m.mineSpec===hardwareSpec('mine')&&m.blastHitPoints===.65"));
 assert.ok(run('interlocked&&mineOwnerSafe(m,flight)&&Math.abs(m.safeUntil-simTime-3.7)<1e-8&&Math.abs(flight.mineReady-simTime-.7)<1e-8&&flight.mineFeed===1'));
 run(`m.dead=true;save();startPilot('free')`);assert.ok(run('live().length===0&&p.mines===3'));
});

test('an NPC cartridge remaps its owner after reload and retains attribution after the shooter dies',()=>{
 const {run}=game();equip(run);
 run(`const owner=world.find(e=>e.regionalSlot===0),oldId=owner.id;
  const m=add('mine','Watch mine',flight.pos.slice(),{mineSpec:spec,owner:'npc',ownerId:owner.id,
   vel:[3,-5,11],life:8,armedAt:simTime+.6,safeUntil:simTime+2.1,blastHitPoints:1.3});
  const key=m.damageOwner;save();startPilot('free');const restored=rounds()[0],shooter=world.find(e=>e.regionalSlot===0);
  const protectedOwner=mineOwnerSafe(restored,shooter)&&!mineOwnerSafe(restored,flight)&&!mineOwnerSafe(restored,shooter,simTime+2.2);
  shooter.dead=true;save();const item=readStore(slotKey('free')).deployedMineFields[0].items[0];
  startPilot('free');const orphan=rounds()[0],replacement=world.find(e=>e.regionalSlot===0);`);
 assert.ok(run('restored.ownerId===shooter.id&&restored.ownerId!==oldId&&protectedOwner&&restored.damageOwner===key&&item.damageOwner===key'));
 assert.ok(run("item.owner==='npc'&&restored.blastHitPoints===1.3&&Math.abs(restored.armedAt-simTime-.6)<1e-8&&p.mines===4"));
 assert.ok(run('item.ownerGone&&orphan.damageOwner===key&&orphan.ownerId==null&&!mineOwnerSafe(orphan,replacement)'));
});

test('named patrol and ordinary mines restore through their separate records, and legacy, workshop and scripted items stay separate',()=>{
 const {run}=game();equip(run);
 run(`p.system='Omicron Alpha';p.dawnWorldSurvey=1;p.siltPatrol={wait:200,nextSlot:1};world=[];
  const e=buildSiltPilot('scout',0,[300,200,55]);const tagged=patrolMine(spec,e.pos,[1,0,0],7.5,2.1,0);
  tagged.blastHitPoints=.7;tagged.armedAt=simTime+.45;tagged.motionLeft=.009;press('KeyH');
  add('mine','Workshop',[20,0,0],{owner:'player',mineSpec:Hardware.mine[0],life:8});
  add('mine','Mission charge',[40,0,0],{owner:'npc',mission:true,mineSpec:spec,life:8});
  save();const archive=readStore(slotKey('free')),count=archive.deployedMineFields[0].items.length;
  startPilot('free');const saved=rounds().find(m=>m.siltMine);
  const oneEach=rounds().length===2&&rounds().filter(m=>m.owner==='player').length===1&&saved.ownerId===world.find(e=>e.siltRole==='scout').id;
  delete archive.deployedMineFields;delete archive.siltPatrol.mines[0].blastHitPoints;delete archive.siltPatrol.mines[0].arm;delete archive.siltPatrol.mines[0].motionLeft;
  localStorage.setItem(slotKey('free'),JSON.stringify(archive));startPilot('free');`);
 assert.ok(run('count===1&&oneEach&&saved.blastHitPoints===.7&&saved.motionLeft===.009&&Math.abs(saved.armedAt-.45)<1e-8'));
 assert.ok(run('rounds().length===1&&rounds()[0].siltMine&&rounds()[0].blastHitPoints==null&&p.mines===3'));
});

test('a quick system revisit restores a coasting live mine while a later revisit leaves the expired field clear',()=>{
 const {run}=game();equip(run);
 run(`press('KeyH');const m=rounds()[0],start=m.pos.slice(),vel=m.vel.slice();m.blastHitPoints=1.25;
  const home=p.system;arrive('Colorado');const out=rounds().length===0;
  ageDistantMineFields(2);save();startPilot('free');const empty=rounds().length===0;
  arrive(home);const returned=rounds()[0],coast={pos:start.slice(),vel:vel.slice()};coastRetailMine(coast,spec,2);
  const moved=dist(returned.pos,coast.pos)<1e-7&&dist(returned.vel,coast.vel)<1e-7;
  arrive('Colorado');ageDistantMineFields(8.01);save();startPilot('free');arrive(home);`);
 assert.ok(run('out&&empty&&moved&&returned.life===8&&returned.blastHitPoints===1.25'));
 assert.ok(run('rounds().length===0&&p.mines===3&&!p.deployedMineFields'));
});

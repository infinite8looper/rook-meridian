import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function warrantFlight(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:3,system:'Magellan',port:null,wayfarerSurvey:1});
 p.mission={source:'story',index:3,step:4,system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};spawnLocal();enterFlight();
 let s=outlawState();flight.pos=outlawShip('kade').pos.slice();updateOutlaw(.1);updateOutlaw(3.01);
 let e=outlawShip('wing0');const cold=()=>{save();startPilot('classic');s=outlawState();e=outlawShip('wing0')};`);
 return run;
}

test('all eight warrant pilots fly the issued D4 light fighter and show the three distinct gun cases and actual stores on O',()=>{
 const run=warrantFlight();
 assert.ok(run(`outlawGroup().filter(q=>q.outlawFoe).length===8&&outlawGroup().filter(q=>q.outlawFoe).every(q=>
 npcHullSpec(q).registry==='Piranha'&&q.model===npcHullSpec(q).model&&q.pilotLevel===4&&
 npcWeaponMounts(q).map(m=>U.guns[m.index].registry).join('|')==='Winchester Mk I|Gunslinger Mk II|Gunslinger Mk I'&&
 npcLauncherMounts(q).length===1&&U.secondaries[q.disruptorIndex].registry==='Wasp'&&q.health===270&&Math.abs(q.shield-123.15)<1e-8&&
 q.shieldType==='molecular'&&q.npcHull.powerPlant.capacity===50000&&q.mineStock===5&&q.disruptorStock===5&&q.cmStock===20&&q.missileStock===0)&&!outlawShip('cutter0').writFit`));
 run(`flight.pos=V.add(e.pos,[0,0,-180]);scanShip(e);const report=e.scanReport;`);
 assert.equal(run('report.ship'),'Needlefish');assert.match(run('report.magazines'),/5 × Yellowjacket.*5 × Mooring.*20 × Spangle/);
});

test('the real mine emitter checks speed, heading and range, consumes stock and carries its live mine and remaining interlock through Continue',()=>{
 const run=warrantFlight();
 run(`s.ice.battle=true;e.pos=[4000,1500,2000];e.yaw=e.pitch=e.roll=0;e.vel=[0,0,60];
 flight.yaw=flight.pitch=flight.roll=0;flight.vel=[0,0,80];flight.pos=V.add(e.pos,[0,0,-250]);flyIceInterception(e,s,.1);
 flight.pos=V.add(e.pos,[0,0,-180]);flight.yaw=Math.PI;flyIceInterception(e,s,.1);
 flight.yaw=0;e.vel=[0,0,20];flyIceInterception(e,s,.1);const rejected=e.mineStock===5;e.vel=[0,0,60];
 const outlet=writDispenser(e,'mine').outlet;flyIceInterception(e,s,.1);flyIceInterception(e,s,.3);
 const mine=world.find(m=>m.mineSpec&&m.ownerId===e.id),before={pose:mine.pos.slice(),id:e.damageId,delay:e.mineDelay};
 e.fittingHealth={'1':0};e.shield=7;e.health=19;cold();const after=world.find(m=>m.mineSpec&&m.damageOwner===before.id);`);
 assert.ok(run('rejected&&dist(outlet,mine.pos)<1e-8&&mine.mineSpec.id==="mooring"&&before.delay===9.7'));
 assert.ok(run('e.mineStock===4&&e.mineDelay===before.delay&&e.shield===7&&e.health===19&&npcWeaponMounts(e).length===2&&after.ownerId===e.id&&dist(after.pos,before.pose)<1e-8'));
});

test('the fitted Yellowjacket and Spangle launch from the rendered hull, retaining empty rounds on reload',()=>{
 const run=warrantFlight();
 run(`e.pos=[4000,1500,2000];e.yaw=e.pitch=e.roll=0;e.vel=[0,0,40];flight.pos=V.add(e.pos,[0,0,400]);
 flight.charge=1;e.disruptorStock=1;e.fire=0;const rack=npcLauncherRack(e,'disruptor');fireCombatSalvo(e,flight.pos,null,.02);
 const shot=bolts.find(b=>b.source===e.id&&b.disrupt);
 e.cmStock=1;const lastDispenser=writDispenser(e,'countermeasure');
 launchBolt(V.add(e.pos,[0,0,180]),[0,0,-80],{who:'player',lock:e.id,track:1,ttl:4});updateNpcCountermeasures(e,.02);
 const flare=world.find(f=>f.flareSpec&&f.ownerEntity===e);cold();`);
 assert.ok(run('shot&&dist(shot.pos,rack.pos)<1e-6&&U.secondaries[shot.missileIndex].registry==="Wasp"'));
 assert.ok(run('flare&&flare.flareSpec.id==="spangle"&&dist(flare.pos,lastDispenser.outlet)<1e-6&&e.cmStock===0&&e.disruptorStock===0'));
});

test('a pilot continuing an already-issued legacy warrant retains the former hulls, wear and roster',()=>{
 const run=warrantFlight();
 run(`delete s.ice.warrantFit;e.health=11;e.shield=2;e.fittingHealth={'0':0};s.lost.push('wing7');cold();`);
 assert.ok(run("!e.writFit&&e.model===18&&e.health===11&&e.shield===2&&npcWeaponMounts(e,true).length===2&&e.fittingHealth['0']===0&&!outlawShip('wing7')"));
});

test('the molecular field resists plasma, loses charge to tachyons and retains its twelve-second restart through Continue',()=>{
 const run=warrantFlight();
 run(`const full=e.shield;hurt(e,10,10,'plasma',false);const afterPlasma=e.shield;hurt(e,10,10,'tachyon',false);const afterTachyon=e.shield;
 hurt(e,1,e.shield-18,'laser',false);const dropped=e.shield===0&&e.writShield.charge===18;
 flyIceInterception(e,s,5);const started={...e.writShield};cold();const retained=e.writShield.charge===started.charge&&e.writShield.rebuild===7;
 flyIceInterception(e,s,6.99);const waiting=e.shield===0;flyIceInterception(e,s,.02);`);
 assert.ok(run('afterPlasma===full-8&&afterTachyon===full-20&&dropped&&retained&&waiting&&e.shield>19.79&&e.writShield.charge===undefined'));
});

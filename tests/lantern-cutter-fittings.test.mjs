import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function cutterFlight(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:3,system:'Magellan',port:null,wayfarerSurvey:1});
 p.mission={source:'story',index:3,step:4,system:p.system,n:0,departureRevision:2};
 spawnLocal();enterFlight();let s=outlawState();flight.pos=outlawShip('kade').pos.slice();updateOutlaw(.1);updateOutlaw(3.01);
 const correct=e=>e.cutterFit&&npcHullSpec(e).registry==='Dagger'&&e.model===npcHullSpec(e).model&&e.maxHealth===270&&
 e.shieldType==='graviton'&&e.cmStock<=20&&!npcLauncherMounts(e,true).length&&e.disruptorStock===0&&e.missileStock===0&&
 npcWeaponMounts(e,true).map(m=>U.guns[m.index].registry).join(',')==='Hellflurry Mk I,Hellflurry Mk I,Hellflurry Mk I,Hellflurry Mk II,Hellflurry Mk I Turret';
 const guide=role=>world.find(e=>e.lanternGuide===role&&!e.dead);
 const cold=()=>{save();startPilot('classic');s=p.mission.outlaw};`);
 return run;
}

test('all four initial allied Dirks carry the difficult tachyon fit and O lists only the actual twenty decoys',()=>{
 const run=cutterFlight();
 run(`const crew=outlawGroup().filter(e=>e.outlawRole.startsWith('cutter')),mair=crew[0];
 flight.pos=V.add(mair.pos,[0,0,-200]);scanShip(mair);const report=mair.scanReport;
 const turret=npcWeaponMounts(mair).find(m=>m.turret),meshKeys=[];
 const exposed=guidedFittingSpheres(mair,mair.pos);
 visitNpcEquipment(mair,{mesh(key){meshKeys.push(key)},glow(){},line(){}});
 const foe=outlawShip('wing2');mair.pos=[0,2000,0];mair.yaw=mair.pitch=mair.roll=0;foe.pos=[0,2000,330];
 updateNpcEquipment(mair,[0,0,1],.2,foe);fireNpcGuns(mair,[0,0,1],foe,false,foe.pos,.2);
 const rounds=bolts.filter(b=>b.source===mair.id&&b.victim===foe.id);
 `);
 assert.ok(run('crew.length===4&&crew.every(correct)&&turret&&exposed.size===7&&[...exposed.keys()].some(m=>m.key==="shield")&&[...exposed.keys()].every(m=>m.key!=null)&&report.ship==="Dirk"&&report.weapons.length===5'));
 assert.match(run('report.magazines'),/^20 × Spangle decoy$/);
 assert.ok(run('meshKeys.some(key=>key.startsWith("mounted-shield-graviton"))&&meshKeys.includes("mounted-thruster-yard")&&meshKeys.includes("dispenser-spangle")&&!meshKeys.includes("dispenser-mooring")&&rounds.length>0&&rounds.every(b=>b.damage===U.guns[b.weaponIndex].damage)'));
});

test('a battered cutter retains its turret, empty decoys and shield restart through approach and the next sortie; six berth launches have fresh individual stores',()=>{
 const run=cutterFlight();
 run(`const bell=outlawShip('cutter0');s.ice.battle=s.ice.joined=true;bell.health=53;bell.cmStock=0;bell.fittingHealth={t0:0};hurt(bell,1,bell.shield-12,'tachyon',false);
 const reset=bell.cutterShield.rebuild===12;for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5,1e5,'laser',false);
 s.ice.heard.push('invite');updateOutlaw(.05);const pilot=guide('cutter0');
 const inbound=correct(pilot)&&pilot.health===53&&pilot.cmStock===0&&pilot.cutterShield.charge===12&&npcWeaponMounts(pilot).length===4;
 cold();const resumed=guide('cutter0'),at=resumed.pos.slice();
 const oldShield={...resumed.cutterShield};recordLanternDeparture('after');
 p.mission.step=6;spawnLocal();enterFlight();s=outlawState();const savedBell=outlawShip('cutter0');
 const carried=correct(savedBell)&&savedBell.health===53&&savedBell.cmStock===0&&savedBell.fittingHealth.t0===0&&dist(savedBell.pos,at)<1e-8&&savedBell.cutterShield.rebuild===oldShield.rebuild;
 s.raid.launched=6;buildLanternRaid(s);const emitted=raidShips().filter(e=>e.outlawRole.startsWith('relief'));
 emitted[1].cmStock=1;emitted[2].fittingHealth={t0:0};cold();const ships=raidShips().filter(e=>e.outlawRole.startsWith('relief'));
 `);
 assert.deepEqual([...run('[reset,inbound,carried,emitted.length,emitted.every(correct)]')],[true,true,true,6,true]);
 assert.ok(run('ships.length===6&&ships.every(correct)&&ships[1].cmStock===1&&ships[0].cmStock===20&&ships[2].fittingHealth.t0===0&&npcWeaponMounts(ships[0]).length===5&&ships.every(e=>e.npcPort.phase==="launchqueue")'));
});

test('a pilot who met the old cutter roster keeps its hulls and original second sortie after Continue',()=>{
 const run=cutterFlight();
 run(`delete s.ice.cutterFit;
 const mair=outlawShip('cutter0'),three=outlawShip('cutter2');
 mair.health=64;mair.shield=2;three.health=51;
 cold();const after=outlawShip('cutter0'),wing=outlawShip('cutter2');
 const oldRoster=after.model===25&&after.maxHealth===490&&after.health===64&&after.shield===2&&!after.cutterFit&&wing.model===24&&wing.maxHealth===230&&wing.health===51;
 recordLanternDeparture('after');const oldTransfer=!p.mission.lanternDeparture.cutters;
 p.mission.step=6;spawnLocal();enterFlight();s=outlawState();s.raid.launched=1;buildLanternRaid(s);const departing=raidShips().find(e=>e.outlawRole==='relief0');
 `);
 assert.ok(run("oldRoster&&oldTransfer&&outlawShip('cutter0').model===25&&outlawShip('cutter2').model===24&&departing.model===24&&!departing.cutterFit"));
});

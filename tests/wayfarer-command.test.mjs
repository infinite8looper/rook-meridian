import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function hearth(fitted=true){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:3,port:null,hearthSurvey:1,cressetSurvey:1});p.mission={source:'story',index:3,step:1,system:p.system,n:0,departureRevision:2};
 if(${fitted})p.mission.commandVariant=true;spawnLocal();enterFlight();let k=escapeShip('kade');`);
 return run;
}
test('the Hearth command fighter has a tall single tail, stacked engines and six guns fitted to ten physical service stations',()=>{
 const run=hearth();
 run(`flight.pos=V.add(k.pos,[0,0,59]);scanShip(k);const mesh=vesselHullMesh(k),{lo,hi}=contactTree(mesh),span=hi.map((n,i)=>(n-lo[i])*k.scale);
 const seats=Object.fromEntries(Object.keys(commandMounts).map(key=>[key,commandSeat(k,key)]));
 const guns=npcWeaponMounts(k),rendered=[];visitNpcEquipment(k,{mesh(key){rendered.push(key)},line(){},glow(){}});
 const record=Object.values(p.notebook).find(o=>o.type==='vessel'&&o.model===k.model);`);
 assert.ok(run("span.every((n,i)=>Math.abs(n-[13.161,8.648,15.591][i])<.05)&&k.faction==='Liberty Security Force'"));
 assert.ok(run("Math.abs(k.health-615.63936)<.001&&Math.abs(k.shield-230.85)<.001&&npcLauncherMounts(k).length===0&&guns.length===6"));
 assert.deepEqual([...run('guns.map(m=>U.guns[m.index].registry)')],['Vengeance Mk I','Vengeance Mk I','Magma Hammer Mk I','Lavablade Mk II','Lavablade Mk I','Justice Mk I Turret']);
 assert.ok(run("Object.values(seats).every(s=>{const h=meshContact(mesh,V.add(s.surface,V.mul(s.normal,.02)),V.mul(s.normal,-1),.03);return h&&Math.abs(.02-h.distance)<.00001})"));
 assert.ok(run("seats.t0.surface[1]>seats[4].surface[1]+1&&seats.mine.surface[0]<0&&seats.countermeasure.surface[0]>0&&seats[0].surface[0]>0&&seats[1].surface[0]<0"));
 assert.ok(run("k.scanReport.ship==='Breakwater Command'&&record.shipName===k.scanReport.ship&&record.fit.commandFit&&record.fit.guns.length===6&&/20 × Heelhook.*20 × Spangle.*20 × Nanobot.*20 × Shield battery/.test(k.scanReport.magazines)&&rendered.includes('mounted-thruster-yard')"));
});
test('the command generator rebuilds with real power, and case damage, remaining rounds and untouched repair stores survive Continue',()=>{
 const run=hearth();
 run(`const expected=k.maxHealth;k.fittingHealth={t0:0};k.cmStock=15;k.mineStock=18;k.shield=5;updateKadeCommand(k,.5);const before=k.commandFit.field.rebuild;
 save();startPilot('classic');k=escapeShip('kade');const loaded=k.commandFit.field.rebuild;
 updateKadeCommand(k,loaded-.01);const dark=k.shield;updateKadeCommand(k,.02);const restoredShield=k.shield;
 flight.pos=V.add(k.pos,[0,0,170]);scanShip(k);`);
 assert.ok(run("loaded===before&&dark===0&&restoredShield>=k.maxShield*.15&&k.fittingHealth.t0===0&&k.mineStock===18&&k.cmStock===15&&k.commandFit.bots===20&&k.commandFit.bats===20&&k.health===expected"));
 assert.ok(run("k.scanReport.weapons[5].condition===0&&k.scanReport.magazines.startsWith('18 × Heelhook')"));
});
test('the original arriving ship keeps its saved field and gun cases at Beckford and Wayfarer, and the separately launched workshop hull starts whole',()=>{
 const run=hearth();
 run(`k.health=310;k.shield=71;k.fittingHealth={2:0};k.mineStock=12;rememberCommandCrossing(k);
 p.mission.step=3;p.mission.collectorSurvey=true;buildStage(true);let siege=outlawShip('kade');
 const depart=siege.health===310&&siege.shield===71&&siege.mineStock===12&&siege.fittingHealth[2]===0;
 siege.cmStock=3;rememberCommandCrossing(siege);p.mission.step=4;p.mission.system=p.system='Magellan';p.wayfarerSurvey=1;spawnLocal();enterFlight();
 const ice=outlawShip('kade'),crossed=ice.cmStock===3&&ice.fittingHealth[2]===0&&ice.mineStock===12;
 snapshotOutlaws();p.mission.step=5;buildStage(true);const guide=world.find(e=>e.lanternGuide==='kade');
 const guided=guide.cmStock===3&&guide.fittingHealth[2]===0;
 recordLanternDeparture('before');p.mission.step=6;buildStage(true);
 let s=outlawState(),old=outlawShip('inbound');const inbound=old?.fittingHealth?.[2]===0&&old.cmStock===3;
 s.age=7.1;s.raid.launchKade=true;buildLanternRaid(s);const fresh=raidShips().find(e=>e.outlawRole==='kade');
 save();startPilot('classic');const again=raidShips().find(e=>e.outlawRole==='kade');`);
 assert.ok(run('depart&&crossed&&guided&&inbound'));
 assert.ok(run("fresh.health===fresh.maxHealth&&fresh.shield===fresh.maxShield&&fresh.fittingHealth?.[2]==null&&fresh.mineStock===20&&fresh.cmStock===20&&fresh.faction==='fc_uk_grp'&&DisplayNames.text(fresh.faction)==='Unidentified'&&again.mineStock===20"));
});
test('already airborne Chapter Four pilots retain the ordinary escort and their saved case and hull damage',()=>{
 const run=hearth(false);
 run("k.health=82;k.fittingHealth={0:0};save();startPilot('classic');k=escapeShip('kade')");
 assert.ok(run("!k.commandFit&&k.maxHealth===480&&k.health===82&&k.model===6&&k.fittingHealth[0]===0"));
});

test('under an active flight order a seeker triggers one fitted Spangle, while the six separate gun circuits actually fire in an engagement',()=>{
 const run=hearth();
 run(`const lock={age:0,ttl:5,track:1,who:'enemy',victim:k.id,pos:V.add(k.pos,[0,0,-35]),vel:[0,0,40]};bolts.push(lock);
 updateLocalWorld(.05);const diverted=world.find(e=>e.kind==='decoy'&&e.ownerEntity===k),delay=k.cmCooldown;updateLocalWorld(.05);
 const after=k.cmCooldown;lock.decoy=diverted.id;const pos=diverted.pos.slice(),burn=diverted.life;
 save();startPilot('classic');k=escapeShip('kade');
 const restoredSeeker=bolts.find(b=>b.victim===k.id&&b.track),flare=getE(restoredSeeker?.decoy);
 const restoredFlare=flare?.ownerEntity===k&&flare.life===burn&&dist(flare.pos,pos)===0;
 bolts=[];k.pos=[0,80000,0];k.yaw=k.pitch=k.roll=0;k.vel=[0,0,0];
 const opponent=add('enemy','Exercise contact',[0,80020,290],{model:3,r:8,scale:2,vel:[0,0,0],yaw:0,pitch:0,roll:0,health:1000});
 const keysFired=new Set();
 for(let i=0;i<80;i++){
  advanceNpcWeapons(k,.05);updateNpcEquipment(k,V.unit(V.sub(opponent.pos,k.pos)),.05,opponent);fireCombatSalvo(k,opponent.pos,opponent,.05);
  for(const b of bolts)if(b.source===k.id)keysFired.add(b.mount);
 }`);
 assert.ok(run("k.cmStock===19&&restoredFlare&&diverted?.flareSpec.id==='spangle'&&Math.abs(delay-after-.05)<.00001"));
 assert.deepEqual([...run('Array.from(keysFired).sort()')],['0','1','2','3','4','t0']);
});

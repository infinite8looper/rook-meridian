import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function sortie(legacy=false){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Magellan',chapter:3,wayfarerSurvey:1,port:null});
 p.mission={source:'story',index:3,step:6,system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};
 spawnLocal();enterFlight();let s=outlawState(),u=s.raid;
 s.age=22;u.launchKade=true;buildLanternRaid(s);const k=raidShips().find(e=>e.outlawRole==='kade');k.docked=false;delete k.npcPort;k.pos=V.add(raidPort().pos,[90,30,220]);flight.pos=V.add(k.pos,[0,0,300]);
 if(${legacy}){u.incoming=true;u.incomingAt=15;buildLanternRaid(s)}else{u.heard.push('papers');updateLanternRaid(s,.01)}
 const cold=()=>{save();startPilot('classic');s=outlawState();u=s.raid};`);
 return run;
}
test('all four post-workshop Sturmkrone fighters show their actual lighter third gun, molecular field, two independent launchers and four finite bins',()=>{
 const run=sortie();
 run(`const foes=raidFoes(),e=foes[0];flight.pos=V.add(e.pos,[0,0,160]);scanShip(e);const m=npcWeaponMounts(e),light=U.guns[m[2].index],meshKeys=[];
 visitNpcEquipment(e,{mesh(key){meshKeys.push(key)},line(){},glow(){}});
 const exposed=guidedFittingSpheres(e,e.pos);
 `);
 assert.ok(run("foes.length===4&&foes.every(e=>e.lanternHeavy&&npcHullSpec(e).registry==='Valkyrie'&&e.health===870&&e.pilotLevel===4&&e.shieldType==='molecular'&&Math.abs(e.shield-123.15)<.01)"));
 assert.deepEqual([...run('m.map(m=>U.guns[m.index].registry)')],['Stealthblade Mk I','Stealthblade Mk I','rh_gun01_mark01_m3','Stealthblade Mk I Turret']);
 assert.ok(run('light.tier===3&&light.hitPoints===750&&light.powerUsage===12.45&&light.munitionHull===33.200001&&Math.abs(light.range-700)<.001&&exposed.size===9&&[...exposed.keys()].some(m=>m.key==="shield")'));
 assert.ok(run("e.scanReport.launchers.length===2&&e.scanReport.ship==='Sturmkrone'&&e.scanReport.magazines.includes('4 × ')&&e.scanReport.magazines.includes('2 × ')&&e.scanReport.magazines.includes('20 × Mooring')&&e.scanReport.magazines.includes('20 × Spangle')&&meshKeys.includes('mounted-thruster-yard')&&meshKeys.some(k=>k.startsWith('mounted-shield-molecular'))"));
});
test('only a station or capital draws a torpedo; hardpoint losses, missile flight and shield interlock continue from the saved attack',()=>{
 const run=sortie();
 run(`armLanternRaid(s);const e=outlawShip('wing0'),port=raidPort();e.yaw=e.pitch=e.roll=0;e.vel=[0,0,50];
 e.pos=V.add(port.pos,[0,0,-490]);flight.pos=V.add(e.pos,[0,0,250]);e.lanternHeavy.launcher.delay=e.lanternHeavy.torpedo.delay=0;
 advanceLanternHeavy(e,flight,.01);const justMissile=e.missileStock===3&&e.torpedoStock===2;
 advanceLanternHeavy(e,port,.01);const rounds=bolts.filter(b=>b.lanternHeavyRound==='wing0');
 hurt(e,1,e.shield-10,'laser',false);e.fittingHealth={torpedo:0};e.lanternHeavy.torpedo.delay=0;advanceLanternHeavy(e,port,.1);
 const orig=rounds.map(b=>[b.mount,b.pos.slice(),b.vel.slice(),b.age]);
 updateNpcEquipment(e,V.unit([.3,.6,-.4]),.27,port);const aim=JSON.stringify(e.mountAim);
 const delay=e.lanternHeavy.launcher.delay,field=e.lanternHeavy.field.rebuild;
 cold();const r=outlawShip('wing0'),again=bolts.filter(b=>b.lanternHeavyRound==='wing0');
 `);
 assert.ok(run("justMissile&&rounds.length===2&&r.torpedoStock===1&&r.missileStock===3&&r.fittingHealth.torpedo===0&&r.lanternHeavy.launcher.delay===delay&&r.lanternHeavy.field.rebuild===field&&JSON.stringify(r.mountAim)===aim&&r.shield===0&&again.length===2&&again.every(b=>b.source===r.id)"));
 assert.ok(run("JSON.stringify(orig)===JSON.stringify(again.map(b=>[b.mount,b.pos,b.vel,b.age]))&&again.find(b=>b.mount==='torpedo').victim===raidPort().id&&again.find(b=>b.mount==='launcher').victim==null"));
});
test('an already-issued previous heavy wave keeps its hull and accumulated damage on cold Continue',()=>{
 const run=sortie(true);
 run("outlawShip('wing1').health=49;cold();const r=outlawShip('wing1')");
 assert.ok(run("!r.lanternHeavy&&r.model===22&&r.health===49&&r.maxHealth===195&&!u.heavyFit&&raidFoes().length===4"));
});
test('the outer wing pair, asymmetric upper rail and lower bow tube sit on the authored hull and launch along its fore axis',()=>{
 const run=sortie();
 run(`const e=raidFoes()[0],mesh=vesselHullMesh(e),axes=V.basis(e.yaw,e.pitch,e.roll),seats=Object.fromEntries(Object.keys(lanternHardpoints).map(k=>[k,lanternSeat(e,k)]));
 const upper=npcLauncherRack(e,'launcher'),lower=npcLauncherRack(e,'torpedo');
 const mounted=npcWeaponMounts(e).map(m=>({m,pose:npcMountPose(e,m)}));`);
 assert.ok(run("Math.abs((contactTree(mesh).hi[2]-contactTree(mesh).lo[2])*e.scale-16.649)<.000001"));
 assert.ok(run("Object.entries(seats).every(([k,s])=>{const hit=meshContact(mesh,V.add(s.surface,V.mul(s.normal,.05)),V.mul(s.normal,-1),.06);return hit&&Math.abs(hit.distance-.05)<.00001&&(k==='torpedo'?-1:1)*s.normal[1]>.2})"));
 assert.ok(run("seats[0].surface[0]<seats[2].surface[0]&&seats[2].surface[0]<0&&seats[1].surface[0]>seats.launcher.surface[0]&&seats.launcher.surface[0]>0&&Math.abs(seats.torpedo.surface[0])<.06&&seats.torpedo.surface[2]>seats.launcher.surface[2]+.9&&seats.t0.surface[2]>seats.shield.surface[2]&&seats.shield.surface[2]>seats.thruster.surface[2]&&seats.mine.surface[0]<0&&seats.countermeasure.surface[0]>0"));
 assert.ok(run("mounted.every(({m,pose})=>dist(pose.anchor,mountToWorld(seats[m.key].surface,e.pos,axes,e.scale))<.55)&&upper.feet.length>0&&lower.feet.length>0&&V.dot(upper.basis[2],lower.basis[2])>.99999"));
});
test('a diverted round restores its live Spangle while a missile whose assigned cutter fell coasts without retargeting the pilot',()=>{
 const run=sortie();
 run(`armLanternRaid(s);const e=outlawShip('wing0'),cutter=outlawShip('cutter0');
 const flare=deployCountermeasure(e,Hardware.countermeasure.find(h=>h.id==='spangle'),iceDispenser(e,'countermeasure'));
 const entry={age:.2,ttl:4,pos:e.pos.slice(),vel:[0,0,83],track:1.1};
 bolts.push({...entry,who:'player',lanternHeavyLock:e.outlawRole,lock:e.id,decoy:flare.id},
  {...entry,who:'enemy',lanternHeavyRound:e.outlawRole,lanternHeavyTarget:cutter.outlawRole,source:e.id,victim:cutter.id});
 const pos=flare.pos.slice(),velocity=flare.vel.slice(),life=flare.life;cutter.dead=true;outlawLoss(cutter,false);
 cold();const seeker=bolts.find(b=>b.lanternHeavyLock),coast=bolts.find(b=>b.lanternHeavyTarget==='cutter0'),again=getE(seeker.decoy);`);
 assert.ok(run("again&&again.ownerEntity===outlawShip('wing0')&&again.life===life&&dist(again.pos,pos)===0&&dist(again.vel,velocity)===0&&seeker.lock===outlawShip('wing0').id&&seeker.track===1.1"));
 assert.ok(run("coast&&coast.track===0&&coast.victim===-1&&coast.source===outlawShip('wing0').id"));
});

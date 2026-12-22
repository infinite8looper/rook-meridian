import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function siege(){
 const {run}=game();run(`p=newPilot('classic');p.chapter=3;p.port=null;p.cressetSurvey=true;p.hearthSurvey=true;
 p.mission={source:'story',index:3,step:3,n:0,system:p.system,collectorSurvey:true,departureRevision:2};
 spawnLocal();enterFlight();flight.pos=slateSurveyPoint(-10157,150,77236);
 const s=()=>outlawState(),u=()=>s().collector,kade=()=>outlawShip('kade'),lab=()=>laneRoutePort('Beckford Research Station');
 const navy=()=>outlawShip('inspect0'),fix=()=>slateSurveyPoint(-15623,0,84268);
 const again=()=>{save();startPilot('classic')},age=t=>{s().age=t;updateCollectorAssault(s(),.001)};
 const hit=(who,e)=>applyProjectileImpact({who,weaponKind:'pulse',damage:1,shieldDamage:1,ttl:1},{entity:e,point:e.pos});
 u().attack=true;u().heard.push('fire');age(0);collectorImpact(lab(),{source:outlawShip('cruiser0').id},lab().pos);
 collectorImpact(lab(),{source:outlawShip('cruiser0').id},lab().pos);`);return run;
}

test('the inspection wing changes from hostile to friendly to neutral. Only a direct player hit breaks the armed standoff',()=>{
 const run=siege();
 assert.equal(run("isHostile(navy())"),true);
 run("age(7);again()");assert.ok(run("isFriendly(navy())&&!isHostile(navy())"));
 run("age(12);age(15);age(29.999);hit('player',navy());age(30);hit('ally',navy());again()");
 assert.ok(run("!isFriendly(navy())&&!isHostile(navy())&&!s().pursuit&&p.beckfordDestroyed"));
 run("hit('player',navy());again()");
 assert.ok(run("s().pursuit&&isHostile(navy())"));
});

test('Kade holds a formation seat on Rook until the gate. Her completed answer also releases the fleet, and the gate gives a capped additive repair once',()=>{
 const run=siege();run(`maneuver('formation',kade());age(15);const released=flight.auto==null;age(30);const pos=flight.pos.slice();flight.direction=V.basis(.2,.1,.35);flight.vel=[0,0,0];
 for(let i=0;i<300;i++)moveCollectorShip(kade(),s(),.05);
 const slot=mountToWorld([-50,0,50],pos,flight.direction,1);`);
 assert.ok(run("released&&dist(kade().pos,slot)<.01&&!u().atGate&&!s().pursuit"));
 run(`u().heard.push('gate');age(31);again();const officer=kade();officer.health=officer.maxHealth*.2;
 officer.pos=V.add(fix(),[800,0,0]);age(32);const outside=!u().atGate;officer.pos=V.add(fix(),[799.99,0,0]);age(33);age(34);again()`);
 assert.ok(run("outside&&s().pursuit&&u().atGate&&Math.abs(kade().health/kade().maxHealth-.9)<1e-9"));
});

test('the registered cruisers and two fighter wings return to the lab at 5 km while both reserve flights keep their own orders',()=>{
 const run=siege();run(`age(15);age(30);hit('player',navy());
 const nearFix=()=>V.unit(V.sub(beckfordSite(),fix()));flight.pos=V.add(fix(),V.mul(nearFix(),5001));age(31);
 const before=!u().gaveUp;flight.pos=V.add(fix(),V.mul(nearFix(),4999));age(32);
 const recalled=outlawGroup().filter(e=>['line','inspect'].includes(e.collectorWing)),reserve=outlawShip('reserve0');
 const from=reserve.pos.slice();for(let i=0;i<6000;i++)for(const e of recalled)moveCollectorShip(e,s(),.04);
 const allHome=recalled.every(e=>dist(e.pos,beckfordSite())<500.01);
 moveCollectorShip(reserve,s(),.04);again()`);
 assert.ok(run("before&&u().gaveUp&&recalled.length===15&&allHome&&dist(outlawShip('reserve0').pos,from)>0&&isHostile(outlawShip('reserve0'))"));
});

test('the fuse releases the first two cruisers and protects Kade, without healing past damage on an older pilot',()=>{
 const run=siege();
 run(`const first=outlawShip('cruiser0'),third=outlawShip('cruiser2');hurt(first,1e4,1e4,'pulse',false);
 const protectedHull=first.health/first.maxHealth,protectedShield=first.shield/first.maxShield;
 third.health=third.maxHealth*.22;third.shield=0;kade().health=kade().maxHealth*.3;
 age(15);hurt(first,1e4,1e4,'pulse',false);hurt(third,1e4,1e4,'pulse',false);hurt(kade(),1e4,1e4,'pulse',false);
 again()`);
 assert.ok(run("protectedHull===.6&&protectedShield===.6&&!outlawShip('cruiser0')&&outlawShip('cruiser2').health/outlawShip('cruiser2').maxHealth===.22&&outlawShip('cruiser2').shield===0&&kade().health/kade().maxHealth===.3&&Number.isFinite(kade().shield)"));
});

test('an early arrival at the gate recalls the fleet before the later pursuit order, and issued older escape routes keep their guide',()=>{
 const run=siege();run(`age(15);flight.pos=V.add(fix(),[4900,0,0]);age(16);
 const recalledFirst=u().gaveUp&&!s().pursuit;age(30);hit('player',navy());again();
 const reassigned=u().pursuitAfterRecall===true;
 delete u().leadEscape;again();
 const wingPilot=kade(),before=dist(wingPilot.pos,fix());moveCollectorShip(wingPilot,s(),.05);`);
 assert.ok(run("recalledFirst&&reassigned&&!u().leadEscape&&dist(wingPilot.pos,fix())<before"));
});

test('the physical display can release Kade’s formation under fire and explains the queued crossing',()=>{
 const run=siege();
 run(`u().hits=0;delete u().struck;p.projectorIntegrity=0;
 focusId=kade().id;maneuver('formation',kade());
 const command=()=>sensorAction(kade(),dist(kade().pos,flight.pos))`);
 assert.ok(run("sensorReadout().includes('KEEP MOVING')&&outlawOrders()[1].includes('Break formation')"));
 assert.equal(run("command()[0]"),'sensorcmd:manual');
 run("consoleCommand(command()[0].split(':')[1])");
 assert.ok(run("flight.auto==null&&!sensorReadout().includes('KEEP MOVING')"));
 run("s().open=true;p.beckfordDestroyed=true;const gate=surveyGate('Magellan');focusId=gate.id;flight.pos=V.add(gate.pos,[0,0,100])");
 assert.ok(run("sensorReadout().includes('LEAD KADE')"));
 run("holdOutlawRoute(gate)");
 assert.ok(run("u().waiting&&sensorReadout().includes('QUEUED')&&outlawOrders()[1].includes('automatically')"));
 run("delete u().waiting;u().cleared=true");
 assert.ok(run("sensorReadout().includes('CLEARED TO CROSS')&&!outlawOrders()[1].includes('automatically')"));
});

test('an early gate request confirms the queue, survives Continue and releases on manual control',()=>{
 const run=siege();
 run(`s().open=true;p.beckfordDestroyed=true;selectOutlawObjective();
 let notice='';notify=line=>{notice=line};
 flight.pos=V.add(surveyGate('Magellan').pos,[0,0,100]);flight.charge=.5;
 maneuver('dock',surveyGate('Magellan'))`);
 assert.match(run('notice'),/Crossing queued.*Kade.*automatically/);
 assert.ok(run('u().waiting&&!flight.charge&&!flight.autoMode'));
 run('again()');
 assert.match(run('assignmentText()'),/Kade goes first.*automatically/);
 run('manualFlight()');
 assert.ok(run('!u().waiting'));
 assert.match(run('assignmentText()'),/Objective.*Dock/);
});

test('a queued pilot at the physical ring releases Kade from her wing slot even outside the chart fix',()=>{
 const run=siege();
 run(`p.beckfordReferral=true;u().skippedOpening=true;age(15);age(31);s().open=true;u().leadEscape=true;
 const gate=surveyGate('Magellan'),away=V.unit(V.sub(gate.pos,fix()));
 flight.pos=V.add(gate.pos,V.mul(away,100));
 holdOutlawRoute(gate);
 kade().pos=V.add(gate.pos,V.mul(away,160));
 const outside=dist(kade().pos,fix())>800;
 again();age(32);`);
 assert.ok(run("outside&&u().waiting&&u().atGate"));
 run("u().heard.push('firstThrough');kade().pos=surveyGate('Magellan').pos.slice();moveCollectorShip(kade(),s(),.05);age(33)");
 assert.ok(run("s().departed&&u().cleared&&!u().waiting&&flight.autoMode==='dock'"));
});

test('the pressure hull cutaway damps an outbound burn without stopping the attack clock',()=>{
 const run=siege();
 run(`u().skippedOpening=true;age(7.1);const start=kade().pos.slice();
 flight.pos=V.add(start,[5400,0,0]);flight.vel=[94,0,0];flight.speed=94;flight.throttle=1;
 const cut=collectorCameraShot(s());
 for(let i=0;i<80;i++)updateFlight(.05);`);
 assert.equal(run('cut'),'final');
 assert.ok(run("mode==='flight'&&s().age>11&&flight.speed<1&&dist(flight.pos,start)<5450"));
 run("flight.pos=V.add(kade().pos,[5640,0,0]);age(12)");
 assert.ok(run("mode==='flight'&&u().skippedFinal&&!collectorCameraShot(s())&&outlawOrders()[0].includes('Return to Kade')"));
});

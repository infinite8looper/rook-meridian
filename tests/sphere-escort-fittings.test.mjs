import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function gateSortie(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,
  mission:{source:'story',index:12,step:5,n:0,system:'Omicron Minor',sortieChart:1,evacRevision:1}});
  stationFerry(p.system);spawnLocal();enterFlight();const actor=role=>expeditionShip(role);
  const close=(x,y)=>Math.abs(x-y)<1e-7;
  const detail=e=>({h:e.health,max:e.maxHealth,shield:e.shield,missiles:e.missileStock,cm:e.cmStock,mines:e.mineStock,
   stores:e.escortFit,wear:e.fittingHealth,energy:e.weaponBank?.energy});
  const openBattle=()=>{flight.pos=actor('orrel').pos.slice();updateEvacuationFlight(.02);
   flight.pos=V.add(evacGate().pos,[0,0,2000]);updateEvacuationFlight(.02);updateEvacuationFlight(2.1);
   for(const hostile of expeditionHostiles())moveSortieShip(hostile,expeditionState(),.02)};
 `);
 return run;
}

test('the gate sortie fits all twelve source pilots with their actual guns, rails, shield and finite magazines',()=>{
 const run=gateSortie();
 assert.ok(run(`expeditionShips().length===12&&expeditionShips().every(e=>{
  const k=e.expeditionRole,wing=k.startsWith('sortie'),otto=k==='otto',kade=k==='kade';
  const guns=npcWeaponMounts(e,true),rails=npcLauncherMounts(e,true);
  const [hp,shield]=otto?[1393.40331,484.5]:kade?[1579.21608,645.4979736]:wing?[630,592.2]:[1381.24224,645.4979736];
  return close(e.health,hp)&&close(e.maxShield,shield)&&e.shieldType===(otto?'molecular':'graviton')&&
   guns.filter(m=>!m.turret).map(m=>m.slot+1).join(',')===(otto?'1,2,5':'1,2,3,4')&&
   guns.every(m=>U.guns[m.index].registry===(otto?(m.turret?'Hornviper Turret':'HornViper Mk I'):(m.turret?"Death's Hand Mk I Turret":"Death's Hand Mk I")))&&
   rails.map(m=>m.slot+1).join(',')===(otto?'3,4':kade?'5':'5,6')&&rails.every(m=>U.secondaries[m.index].registry===(kade?'Catapult':'Cannonball'))&&
   (kade||dist(sphereEscortRack(e,'launcher').pos,sphereEscortRack(e,'launcher2').pos)>.5)&&
   e.missileStock===(kade?20:40)&&e.mineStock===20&&e.cmStock===20&&e.torpedoStock===0&&e.escortFit.bots===(wing?0:30)&&e.escortFit.bats===(wing?0:30)&&
   ShieldMarkets.powerPlant(e.npcHull).capacity===50000;
 })`));
});

test('Ward and Otto fire the last missile from the rail that visibly carries it',()=>{
 const run=gateSortie();
 run(`openBattle();
  const foe=actor('gateRaid0-0');foe.cloak=0;foe.pos=[0,2000,380];
  const loaded=e=>{
   const rounds=[];
   visitNpcEquipment(e,{glow(){},mesh(key,make,pos){if(key.startsWith('rack-round-'))rounds.push(pos)}});
   return rounds;
  };
  const place=e=>{e.pos=[0,2000,0];e.vel=[0,0,0];e.yaw=e.pitch=e.roll=0};
  const check=['ward','otto'].map(role=>{
   const e=actor(role);place(e);
   e.missileStock=1;e.escortFit.rails[0].delay=7;e.escortFit.rails[1].delay=0;
   const visible=loaded(e),before=bolts.length;
   updateSphereEscortOrdnance(e,foe,.02);
   const shots=bolts.slice(before).filter(b=>b.source===e.id&&b.missileModel);
   return visible.length===1&&shots.length===1&&shots[0].mount==='launcher2'&&
    dist(shots[0].pos,visible[0])<1e-6&&e.missileStock===0&&!loaded(e).length;
  });`);
 assert.deepEqual(Array.from(run('check')),[true,true]);
});

test('the unspent escort round stays on the second rail through cooldown and reload',()=>{
 const run=gateSortie();
 run(`openBattle();
  const e=actor('ward'),foe=actor('gateRaid0-0');foe.cloak=0;foe.pos=[0,2000,380];
  e.pos=[0,2000,0];e.vel=[0,0,0];e.yaw=e.pitch=e.roll=0;
  e.missileStock=2;e.escortFit.rails[0].delay=0;e.escortFit.rails[1].delay=2;
  updateSphereEscortOrdnance(e,foe,.02);
  const remaining=()=>{
   const ship=actor('ward'),rounds=[];
   visitNpcEquipment(ship,{glow(){},mesh(key,make,pos){if(key.startsWith('rack-round-'))rounds.push(pos)}});
   return ship.missileStock===1&&rounds.length===1&&dist(rounds[0],sphereEscortRack(ship,'launcher2').pos)<1e-6;
  };
  const seated=remaining();updateSphereEscortOrdnance(e,null,20);
  const cooled=remaining();save();startPilot('classic');`);
 assert.ok(run('seated&&cooled&&remaining()'));
});

test('a remaining missile rail, rear mine and advanced decoy fire from their physical sockets and spend finite stocks',()=>{
 const run=gateSortie();
 run(`openBattle();const e=actor('ward'),enemy=actor('gateRaid0-0');enemy.cloak=0;e.pos=[0,2000,0];e.yaw=e.pitch=e.roll=0;e.vel=[0,0,48];
  enemy.pos=[0,2000,420];e.fittingHealth={launcher:0};e.escortFit.rails[1].delay=0;
  const rail=sphereEscortRack(e,'launcher2');updateSphereEscortOrdnance(e,enemy,.02);
  const round=bolts.find(b=>b.source===e.id&&b.missileModel);
  const aft=sphereEscortDispenser(e,'mine');enemy.pos=[0,2000,-200];enemy.yaw=enemy.pitch=enemy.roll=0;enemy.vel=[0,0,100];e.escortFit.mineDelay=0;updateSphereEscortOrdnance(e,enemy,.02);
  const mine=world.find(m=>m.ownerId===e.id&&m.mineSpec);
  const dispenser=sphereEscortDispenser(e,'countermeasure');
  launchBolt([0,2000,998],[0,0,-20],{who:'enemy',source:enemy.id,victim:e.id,track:.5,ttl:5});
  updateNpcCountermeasures(e,.02,npcLureChance,true);
  const flare=world.find(d=>d.ownerEntity===e&&d.flareSpec);
  const reserve=actor('sortie0-1');for(const rail of reserve.escortFit.rails)rail.delay=0;updateSphereEscort(reserve,.02);
  `);
 assert.ok(run("round&&round.mount==='launcher2'&&dist(round.pos,rail.pos)<1e-6&&round.victim===enemy.id&&e.missileStock===39&&round.missileIndex===e.launcherIndex"));
 assert.ok(run("mine?.mineSpec.id==='klaxon'&&dist(mine.pos,aft.outlet)<1e-6&&mine.ownerId===e.id&&e.mineStock===19"));
 assert.ok(run("flare?.flareSpec.id==='whitecap'&&dist(flare.pos,dispenser.outlet)<1e-6&&e.cmStock===19&&close(e.cmCooldown,.25)"));
 assert.ok(run("reserve.missileStock===40&&reserve.torpedoStock===0&&!bolts.some(b=>b.source===reserve.id)"));
});

test('Otto spends a bot and battery across reload while the three aces hold their stores and the pairs carry none',()=>{
 const run=gateSortie();
 run(`const injured=expeditionShips();for(const e of injured){e.health=e.maxHealth*.2;e.shield=e.maxShield*.10;updateSphereEscort(e,.02);updateSphereEscort(e,.18)}
  const before=JSON.stringify(detail(actor('otto')));save();startPilot('classic');const after=JSON.stringify(detail(actor('otto')));
  const o=actor('otto'),oldCharge=o.escortFit.charge;for(const e of expeditionShips())updateSphereEscort(e,.02);
  const w=actor('ward');`);
 assert.equal(run('after'),run('before'));
 assert.ok(run('o.escortFit.bots===29&&o.escortFit.bats===29&&close(o.health,o.maxHealth*.2+90)&&close(o.escortFit.charge,oldCharge+45+o.shieldRegen*.02)&&o.shield===0'));
 assert.ok(run("['ward','orrel','kade'].every(k=>actor(k).escortFit.bots===30&&actor(k).escortFit.bats===30&&close(actor(k).health,actor(k).maxHealth*.2))"));
 assert.ok(run("actor('sortie1-0').escortFit.bots===0&&actor('sortie1-0').escortFit.bats===0"));
 run('updateSphereEscort(o,11.9)');
 assert.ok(run('o.shield>o.maxShield*.15&&o.escortFit.charge==null'));
});

test('a lost wingman and a damaged magazine cross both mission boundaries without refilling, and the entry recorder rewinds once',()=>{
 const run=gateSortie();
 run(`openBattle();const e=actor('otto');e.missileStock=3;e.cmStock=0;e.mineStock=2;e.escortFit.bots=4;e.escortFit.bats=7;
  e.fittingHealth={'0':0,launcher:0};e.escortFit.rails[1].delay=5.125;e.weaponBank={time:2,ready:{'1':3},energy:43,first:0,recharge:100};
  hurt(actor('sortie3-1'),1e6);hurt(actor('gateCapital'),1e6);updateEvacuationFlight(.02);
  const gate=evacGate(),crossing=expeditionCrossing(gate);finishExpeditionLeg();arrive(gate.destination);
  const stock=()=>{const e=actor('otto');return [e.missileStock,e.cmStock,e.mineStock,e.escortFit.bots,e.escortFit.bats,e.fittingHealth[0],e.fittingHealth.launcher,e.escortFit.rails[1].delay,e.weaponBank.energy]};
  const first=JSON.stringify(stock()),credits=p.credits;updateSphereFlight(.02);actor('otto').missileStock=0;respawn();
  const rewound=JSON.stringify(stock());expeditionState().crossed=true;updateSphereFlight(.02);save();startPilot('classic');`);
 assert.ok(run("crossing&&expeditionLeg()==='sphereCity'&&!actor('sortie3-1')&&expeditionShips().filter(e=>e.escortFit).length===11"));
 assert.equal(run('first'),'[3,0,2,4,7,0,0,5.125,43]');
 assert.equal(run('rewound'),run('first'));
 assert.equal(run('JSON.stringify(stock())'),run('first'));
 assert.ok(run('p.credits===credits'));
});

test('the gate officer keeps the incoming evacuation hull fraction and the controller preserves independently timed bursts',()=>{
 const run=gateSortie();
 run(`const initial=actor('kade');p.mission.expeditionHull={kade:495};world=world.filter(e=>e!==initial);
  delete expeditionState().ships.kade;buildGateSortie(expeditionState());const k=actor('kade');
  const o=actor('otto');advanceNpcWeapons(k,.02);advanceNpcWeapons(o,.02);const a=k.escortFit,d=o.escortFit;
  const between=(v,lo,hi)=>v>=lo&&v<=hi;
  const clocks=JSON.stringify([a.guns,a.rangeFactor,a.rails,d.guns,d.rangeFactor,d.rails]);save();startPilot('classic');
  const after=[actor('kade').escortFit,actor('otto').escortFit];`);
 assert.ok(run('close(k.health/k.maxHealth,.5)'));
 assert.ok(run("Object.entries(a.guns).every(([key,g])=>key==='t0'?between(g.burst,.8,1.2)&&between(g.rest,1.6,2.4):between(g.burst,1.5,2.5)&&between(g.rest,.375,.625))"));
 assert.ok(run("Object.entries(d.guns).every(([key,g])=>key==='t0'?between(g.burst,1.8,4.2)&&between(g.rest,.9,2.1):between(g.burst,2.4,3.6)&&between(g.rest,1.6,2.4))"));
 assert.ok(run("a.rails.every(r=>between(r.interval,7.5,12.5))&&d.rails.every(r=>between(r.interval,12,18))"));
 assert.equal(run('JSON.stringify(after.flatMap(a=>[a.guns,a.rangeFactor,a.rails]))'),run('clocks'));
});

test('a legacy reserve keeps hull and shield fractions, hardware wear, spent rounds and its absent wingman',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');const lucero=U.guns.findIndex(g=>g.name==='Lucero Mk II'),tube=U.secondaries.find(s=>s.kind==='torpedo');
  const reserve={health:485,shield:75,torpedoStock:1,missileStock:0,mineStock:0,cmStock:0,
   fittingHealth:{'0':gunConditionScale(lucero)*.25,'1':0,launcher:tube.hitPoints*.15*.3}};
  Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{source:'story',index:12,step:6,n:0,
   system:'Omicron Major',evacRevision:1,sphereRevision:1,sphereWing:{'sortie0-0':reserve}}});
  spawnLocal();enterFlight();const e=expeditionShip('sortie0-0'),first=npcLauncherMounts(e,true)[0],caps=npcFittingStrength(first);
  const survey=()=>[e.health/e.maxHealth,e.shield/e.maxShield,e.fittingHealth[0]/gunConditionScale(e.gunIndex),
   e.fittingHealth[1],e.fittingHealth.launcher/caps,e.missileStock,e.cmStock,e.mineStock,!!expeditionShip('sortie0-1')];`);
 const actual=JSON.parse(run('JSON.stringify(survey())'));
 assert.deepEqual(actual.slice(0,4),[.5,.5,.25,0]);
 assert.ok(Math.abs(actual[4]-.3)<1e-9);
 assert.deepEqual(actual.slice(5),[10,0,0,false]);
});

test('an expended last missile and physical decoy resume in sector without a second shot or an unintended pilot lock',()=>{
 const run=gateSortie();
 run(`openBattle();const w=actor('ward'),victim=actor('gateRaid0-0');victim.cloak=0;w.yaw=w.pitch=w.roll=0;
  victim.pos=V.add(w.pos,[0,0,365]);w.missileStock=1;w.escortFit.rails[0].delay=0;updateSphereEscortOrdnance(w,victim,.01);
  const old=bolts.find(b=>b.escortRound&&b.missileIndex!=null),spec=Hardware.countermeasure.find(s=>s.id==='whitecap');
  const flare=deployCountermeasure(victim,spec);old.decoy=flare.id;old.age=.14;const pos=old.pos.slice(),vel=old.vel.slice();
  save();startPilot('classic');const count=()=>bolts.filter(b=>b.missileIndex!=null&&b.escortRound==='ward');
  const resumed=count()[0],lure=getE(resumed.decoy),one=count().length;
  const correct=resumed.source===actor('ward').id&&resumed.victim===actor('gateRaid0-0').id&&lure?.ownerEntity===actor('gateRaid0-0');
  hurt(actor('gateRaid0-0'),1e6,1e6,'kinetic',true);resumed.decoy=null;save();startPilot('classic');const final=count()[0];`);
 assert.ok(run("one===1&&correct&&lure.flareSpec.id==='whitecap'&&resumed.age===.14&&dist(resumed.pos,pos)<1e-8&&dist(resumed.vel,vel)<1e-8"));
 assert.ok(run("count().length===1&&actor('ward').missileStock===0&&final.victim===-1&&final.track===0"));
});

test('a lost escort’s flare retains the same-shooter protection through repeated saves and expires on its own clock',()=>{
 const run=gateSortie();
 run(`openBattle();const pilot=actor('sortie1-0'),targetShip=actor('gateRaid0-0');targetShip.cloak=0;
  pilot.yaw=pilot.pitch=pilot.roll=0;targetShip.pos=V.add(pilot.pos,[0,0,350]);
  pilot.missileStock=1;pilot.escortFit.rails[0].delay=0;updateSphereEscortOrdnance(pilot,targetShip,.02);
  deployCountermeasure(pilot,Hardware.countermeasure.find(s=>s.id==='whitecap'));
  hurt(pilot,1e6,1e6,'kinetic',false);const examine=()=>{
   const b=bolts.find(q=>q.escortRound==='sortie1-0'),f=world.find(e=>!e.dead&&e.flareSpec);
   return b&&f&&flareShooterMatches(b,f)&&!b.decoy&&f.safeUntil-simTime>1.9;};
  const checks=[];for(let i=0;i<3;i++){checks.push(examine());save();startPilot('classic')}
  const flare=world.find(e=>e.flareSpec);updateCountermeasure(flare,flare.life+.01);save();startPilot('classic');`);
 assert.equal(run("checks.join(',')"),'true,true,true');
 assert.ok(run("!actor('sortie1-0')&&!world.some(e=>e.flareSpec)"));
});

test('the empty-sky exchange has time to finish before the gate patrol appears',()=>{
 const run=gateSortie();
 run(`const s=expeditionState(),r=s.gateSortie;
  flight.pos=actor('orrel').pos.slice();updateEvacuationFlight(.02);
  const at=d=>{flight.pos=V.add(evacGate().pos,[0,0,d]);updateEvacuationFlight(.1)};
  updateEvacuationFlight(50);at(10499);`);
 assert.ok(run("r.calls.concat(r.heard).includes('gateStone')&&!actor('gateCapital')&&r.seenAt==null"));
 run("at(6501);at(6499);at(3000)");
 assert.ok(run("actor('gateCapital').cloak===1&&expeditionHostiles().length===1&&r.calls.filter(k=>k==='gateLook').length===1"));
 run("at(2499);updateEvacuationFlight(2.1)");
 assert.ok(run("r.marked&&expeditionHostiles().length===7&&r.calls.indexOf('gateHeavy')>r.calls.indexOf('gateLook')"));
});

test('both gate patrols keep separate leaders, damage, repairs and scans when a combat save reopens',()=>{
 const run=gateSortie();
 run(`prefs.difficulty='Normal';openBattle();
  const a=actor('gateRaid0-0'),b=actor('gateRaid1-0'),c=actor('gateRaid1-1');
  const guards=expeditionHostiles().filter(e=>e.gatePatrol);`);
 assert.ok(run("guards.length===6&&guards.every(e=>e.health===600&&!e.shield&&e.weaponBank.guard&&e.guardBots===4)"));
 assert.ok(run("sphereCombatLead(c)===b&&sphereCombatLead(a)===a&&a.cargo!==b.cargo"));
 run(`c.pos=V.add(flight.pos,[0,0,180]);scanShip(c);c.health=105;
  updateSphereInterceptor(c,.01);updateSphereInterceptor(c,.21);
  const hp=c.health;save();prefs.difficulty='Ace';startPilot('classic');
  const restored=actor('gateRaid1-1');`);
 assert.ok(run("restored.health===hp&&hp===195&&restored.maxHealth===600&&restored.guardBots===3"));
 assert.ok(run("restored.scanReport.activity==='Home gate patrol · D13'&&restored.scanReport.magazines.includes('3 repair')"));
 run("hurt(actor('gateRaid1-0'),1e6);");
 assert.ok(run("sphereCombatLead(restored)===restored"));
});

test('Ward goes back to the reserve and Kade helps a wounded leader after the screen clears',()=>{
 const run=gateSortie();
 run(`openBattle();const s=expeditionState(),kade=actor('kade'),ward=actor('ward'),cap=actor('gateCapital');
  const before=sortieVictim(ward,s);
  for(const foe of expeditionHostiles())if(foe.gatePatrol)hurt(foe,1e6);
  const wing=expeditionShips().filter(e=>!e.expeditionFoe);`);
 assert.ok(run('before?.gatePatrol&&wing.length===12&&wing.every(e=>!sortieVictim(e,s))'));
 run("p.hull=maxHull()*.4;moveSortieShip(ward,s,.1);moveSortieShip(actor('sortie2-0'),s,.1)");
 assert.ok(run("sortieVictim(kade,s)===cap&&!sortieVictim(ward,s)&&actor('sortie2-0').slotLeader==='pilot'"));
});

test('the reserve follows Rook even with a patrol still present, and a lost seat stays vacant across the gate',()=>{
 const run=gateSortie();
 run(`openBattle();hurt(actor('sortie3-1'),1e6);hurt(actor('gateCapital'),1e6);updateEvacuationFlight(.02);
  const gate=evacGate(),wing=()=>expeditionShips().filter(e=>e.escortFit);
  // openBattle jumps the player alone. Put Alpha at the end of its
  // approach, with the reserve still two kilometres from the gate.
  flight.pos=V.add(gate.pos,[-1050,0,0]);
  const axis=gateTravelAxis(gate,V.sub(gate.pos,flight.pos),flight.direction[2]);
  const frame=V.basis(Math.atan2(axis[0],axis[2]),Math.asin(axis[1]));
  for(const e of wing())e.pos=mountToWorld(e.sortiePair===0?
   [780,100,-950-e.passSlot*45]:e.sortieSlot,flight.pos,frame,1);
  flight.vel=[0,0,0];
  const seats=()=>wing().map(e=>e.expeditionRole+'@'+e.escortFit.gateSeat).sort().join(';');
  const pullIn=()=>{for(const e of wing())moveSortieShip(e,expeditionState(),1/60)};
  pullIn();const order=seats();
  const assigned=wing().every(e=>e.slotLeader==='pilot'&&e.escortFit.gateSeat[2]<0);
  save();startPilot('classic');
  const restored=seats()===order;
  flight.direction=V.basis(0,0,Math.PI);
  for(let i=0;i<660;i++)pullIn();`);
 assert.ok(run("assigned&&restored&&wing().length===11&&expeditionHostiles().length===6"));
 assert.ok(run(`wing().every(e=>dist(e.pos,mountToWorld(e.escortFit.gateSeat,flight.pos,frame,1))<1&&
   wing().every(q=>e===q||dist(q.pos,e.pos)>60))`));
 run(`finishExpeditionLeg();arrive(gate.destination);
   const out=expeditionState(),fwd=V.unit(V.sub(outerMoonFix,outerGateFix));
   const aim=V.basis(Math.atan2(fwd[0],fwd[2]),Math.asin(fwd[1]));`);
 assert.ok(run("order===seats()&&!actor('sortie3-1')&&wing().every(e=>dist(e.pos,mountToWorld(e.escortFit.gateSeat,out.origin,aim,1))<.01)"));
 run(`const ships=wing();let closest=Infinity;
  for(let i=0;i<400;i++){
   out.outerFlight.clock+=.05;
   for(const e of ships)moveOuterActor(e,out,.05);
   for(const [i,e] of ships.entries())for(const q of ships.slice(i+1))closest=Math.min(closest,dist(q.pos,e.pos));
  }
  const pos=actor('ward').pos.slice();save();startPilot('classic')`);
 assert.ok(run("closest>60&&order===seats()&&dist(pos,actor('ward').pos)<.01"));
});

test('the gate echo remembers the original spot across Continue and clears on a lateral escape',()=>{
 const run=gateSortie();
 run(`openBattle();const mark=actor('gateCapital'),way=V.add(mark.pos,[0,0,700]);
  flight.pos=way.slice();updateEvacuationFlight(.02);
  const echo=()=>expeditionState().gateSortie.echo;
  const initial=JSON.stringify(echo());
  flight.pos[0]+=60;updateEvacuationFlight(.75);
  const before=gateEchoReading();
  save();startPilot('classic');`);
 assert.ok(run("JSON.stringify(echo())===initial&&before.left===gateEchoReading().left&&gateEchoReading().text.includes('MOVE 105 M')"));
 assert.match(run('evacuationOrders().join(" ")'),/Strafe.*105 M/);
 run(`flight.pos=V.add(way,[0,165,0]);const clear=gateEchoReading(),directive=evacuationOrders()[0];
  const hp=p.hull,power=p.shield;updateEvacuationFlight(4.1);`);
 assert.match(run("directive"),/Stay clear and fire/);
 assert.match(run("evacuationOrders()[0]"),/Destroy the Choir battleship/);
 assert.ok(run("clear.clear&&echo().settled&&!gateEchoReading()&&hp===p.hull&&power===p.shield"));
 assert.ok(run("!p.ferryWatch&&expeditionState().gateSortie.echoCleared"));
 run("fileFerryWatch(expeditionState());save();startPilot('classic');p.pardonGranted=true");
 assert.match(run('hearthReunionLog()'),/wet ring/);
});

test('the helm and windshield agree on escape, re-entry and the last tenth of an echo',()=>{
 const run=gateSortie();
 run(`openBattle();const r=expeditionState().gateSortie;
  r.echo={origin:flight.pos.slice(),due:r.clock+1.49};
  const reading=()=>lateralReading(gateEchoReading());
  const shift=m=>flight.pos=V.add(r.echo.origin,[0,m,0]);`);
 assert.ok(run("reading().state==='urgent'&&reading().value==='MOVE 165 M'&&reading().fraction===0"));
 run('shift(164.9)');
 assert.ok(run("reading().value==='MOVE 1 M'&&reading().fraction<1"));
 run('shift(165)');
 assert.ok(run("reading().value==='CLEAR'&&reading().fraction===1&&gateEchoReading().clear"));
 run('shift(-60);r.clock=r.echo.due-.02');
 assert.ok(run("reading().value==='MOVE 105 M'&&reading().title==='ECHO · 0.1 S'&&!gateEchoReading().clear"));
 run('r.echo.settled=true');
 assert.equal(run("reading().state"),'drift');
});

test('an echo discharges once, respects the cooldown, and dies with its source',()=>{
 const run=gateSortie();
 run(`openBattle();const mark=actor('gateCapital'),r=expeditionState().gateSortie;
  flight.pos=V.add(mark.pos,[0,0,905]);updateEvacuationFlight(.1);
  const outside=!r.echo;
  flight.pos=V.add(mark.pos,[0,0,830]);updateEvacuationFlight(.05);
  const first=r.echo;flight.pos[0]+=180;
  const left=gateEchoReading().clear;flight.pos[0]-=180;
  p.up.armor=3;p.hull=maxHull();const hp=p.hull;p.shield=0;
  updateEvacuationFlight(4.61);const after=p.hull;
  updateEvacuationFlight(2.9);
  const quiet=r.echo===first&&after===p.hull;
  updateEvacuationFlight(.2);const armed=!!gateEchoReading()&&r.echo!==first;
  hurt(mark,1e6);updateEvacuationFlight(5);`);
 assert.ok(run("outside&&left&&after<hp&&quiet&&armed&&p.hull===after&&!r.echo&&expeditionState().phase==='open'"));
 run("fileFerryWatch(expeditionState());p.pardonGranted=true");
 assert.match(run('hearthReunionLog()'),/echo that caught me/);
});

test('the moving Choir fringes stay on the marked sphere with finite light in either renderer',()=>{
 const run=gateSortie();
 run(`openBattle();const mark=actor('gateCapital'),r=expeditionState().gateSortie;
  flight.pos=V.add(mark.pos,[0,0,750]);updateEvacuationFlight(.02);
  const {origin,due}=r.echo;
  const capture=(t,gl)=>{
   const points=[];r.clock=due+t;
   drawGateEcho({gl,cam:{eye:flight.pos},glow(q,c,size){points.push({q,c,size})}},r);
   return points;
  };`);
 for(const gl of [true,false]){
  assert.ok(run(`[-4.4,-.92,.23].every(t=>{
   const shots=capture(t,${gl});
   return shots.length>400&&shots.every(({q,size})=>size>0&&Math.abs(dist(origin,q)-165*(1+Math.max(0,t)*.76))<1e-7);
  })&&capture(.6,${gl}).length===0`));
 }
});

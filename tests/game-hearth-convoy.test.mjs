import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('the Foundry payment and conversation survive reload and change the next briefing',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');spawnLocal();startMission('story',0);advanceScene(true);
 p.mission.step=allStory()[0].steps.findIndex(s=>s.landingBrief);buildStage(false);let port=obj(),before=p.credits;dockAt(port);
 let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
 assert.equal(run('p.credits-before'),1500);
 assert.equal(run('wardOnPad()'),true);
 assert.match(run('assignmentText()'),/answer Ward before launch/);
 assert.match(run('wardBriefingBody()'),/Escort payment received · 1,500 cr/);
 assert.deepEqual(JSON.parse(run("lastPortTab='concourse';JSON.stringify([portTask(null).label,portTask(null).press])")),['Answer Ward before launch','launch']);
 assert.match(run('assignmentText()'),/outside Pittsburgh\. Read to the end of the page and answer/);
 run("launch()");assert.equal(run('mode'),'station');
 run("answerWard('crew');answerWard('warn');stored=JSON.stringify(p);startPilot('classic')");
 assert.match(run('assignmentText()'),/Launch to help Ward/);
 run("launch();finishApproach()");
 assert.match(run('assignmentText()'),/260 m/);
 assert.equal(run('initialPortDisplay()'),'orders');
 assert.equal(run("flight.portDisplay='ship';initialPortDisplay()"),'ship');
 run('delete flight.portDisplay');
 assert.doesNotMatch(run('wardLogEntry()'),/answer Ward before launch/);
 assert.ok(run('wardLogEntry().includes(wardReplies.crew.answer)'));assert.equal(run('p.wardReply'),'crew');assert.equal(run('mode'),'flight');
 assert.equal(run('step().kind'),'sweep');
 run("while(step().kind==='sweep'){flight.pos=obj().pos.slice();updateLocalWorld(.1)}");
 assert.equal(run('step().kind'),'rescue');
 assert.match(run('assignmentText()'),/Intercept Cinder 19 .*Go To \(F2\)/);
 run("let rescue=obj();flight.pos=V.add(rescue.pos,[0,0,-500]);updateLocalWorld(.01);damageEscort(rescue,37);let enemy=obj();hurt(enemy,9999);stored=JSON.stringify(p);startPilot('classic')");
 assert.match(run('assignmentText()'),/Protect Cinder 19 .*1\/8 cleared/);
 assert.equal(run('world.find(e=>e.rescue).health'),run('cinderBurningHull-37'));
 assert.equal(run('world.filter(e=>e.rescueAttacker&&!e.dead).length'),3);
 run("hurt(obj(),9999)");assert.equal(run('world.filter(e=>e.rescueAttacker&&!e.dead).length'),6);
 run("damageEscort(world.find(e=>e.rescue),9999,9999,'laser',true)");assert.equal(run('p.mission.n'),0);
 assert.equal(run('world.find(e=>e.rescue).health'),run('cinderBurningHull'));assert.equal(run('p.credits>=before+1500'),true);
 run("startMission('story',1)");assert.ok(run("ashbyDialogue('bar').some(([speaker,line])=>speaker==='Ward'&&line===wardReplies.crew.callback)"));
});

test('a pilot saved on the old final landing keeps that destination and balance',()=>{
 const run=game();
 run(`p=newPilot('classic');p.mission={source:'story',index:0,step:5,n:0,system:p.system};
 let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')`);
 assert.equal(run('step().kind'),'dock');assert.equal(run('p.mission.step'),run('currentDef().steps.length-1'));
 assert.equal(run('p.mission.advancePaid'),undefined);
});

test('formation carries the Alder to the ambush with the same hull and identity',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();p.mission={source:'story',index:0,step:2,system:p.system,n:0};buildStage(false);
 let alder=obj();damageEscort(alder,45);flight.pos=V.add(alder.pos,[-60,0,0]);maneuver('formation',alder);
 for(let i=0;i<7200&&step().kind==='escort';i++)updateFlight(1/60)`);
 assert.equal(run('step().kind'),'kill');assert.equal(run('world.includes(alder)'),true);
 assert.ok(run('alder.health>0&&alder.health<=405&&p.mission.convoy.checkpoint[0]===alder.health'));assert.ok(run('dist(alder.pos,obj().pos)')<500);
});

test('Foundry requires both batteries, a surviving torpedo run, an impact and fighter clearance',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();const stage=allStory()[0].steps.findIndex(s=>s.kind==='assault');
 p.mission={source:'story',index:0,step:stage,n:1,system:p.system,foundryRevision:1};buildStage(false);
 const center=patrolAnchor(step());flight.pos=V.add(center,[0,280,-160]);updateLocalWorld(.01);
 let depot=world.find(e=>e.depot);hurt(depot,1e6);
 const remaining=world.filter(e=>e.depotSlot<2&&!e.dead).length;
 hurt(obj(),1e6);updateLocalWorld(.01);
 let lead=world.find(e=>e.bomber===0);damageEscort(lead,500);buildStage(false);
 depot=world.find(e=>e.depot);
 `);
 assert.equal(run('remaining'),1);
 assert.ok(run('!depot.dead&&world.filter(e=>e.bomber!==undefined&&!e.dead).length===1'));
 run(`for(let i=0;i<4000&&!bolts.some(b=>b.depotTorpedo);i++)updateDepotAssault(.01);
 let fish=bolts.find(b=>b.depotTorpedo);let range=dist(fish.pos,depot.pos);
 for(let i=0;i<1000&&fish.age<fish.ttl;i++)updateProjectile(fish,.01);`);
 assert.ok(run('range>100'));assert.ok(run('p.mission.assault.destroyed'));
 run('buildStage(false);updateLocalWorld(.01)');
 assert.equal(run('step().kind'),'assault');
 assert.equal(run('world.some(e=>e.depot)'),false);
 run('for(const e of world.filter(e=>Number.isInteger(e.depotSlot)))hurt(e,1e6);updateLocalWorld(.01)');
 assert.equal(run('step().kind'),'dock');assert.equal(run('p.chapter'),0);
});

test('the Foundry wings fly from their own sectors, recover a lost bearing and preserve a launched torpedo',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:allStory()[0].steps.findIndex(s=>s.kind==='assault'),n:0,system:p.system,foundryRevision:3};
 buildStage(false);const center=patrolAnchor(step()),mark=obj().pos.slice();
 const firstKiln=depotRallyShip(2).pos.slice();
 flight.pos=mark.slice();
 for(let i=0;i<340;i++)updateDepotAssault(.1);
 const scout=world.find(e=>e.scout);hurt(scout,1e5);
 damageEscort(depotRallyShip(2),200);damageEscort(depotRallyShip(3),32);
 const before=depotRallyShip(3).pos.slice();
 save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
 assert.ok(run('dist(center,mark)>9000&&dist(firstKiln,before)>1000'));
 assert.ok(run('depotRallyShip(3).health===108&&dist(depotRallyShip(3).pos,before)===0&&!depotRallyShip(2)'));
 assert.equal(run('world.filter(e=>e.scout&&!e.dead).length'),1);
 run(`hurt(world.find(e=>e.scout&&!e.dead),1e5);updateDepotAssault(.1);
 const bearing=obj();flight.pos=V.add(center,[0,200,-400]);updateDepotAssault(.1);
 let core=world.find(e=>e.depot);hurt(core,1e5);hurt(world.find(e=>e.depotSlot===1),1e5);updateDepotAssault(.05);`);
 assert.ok(run('bearing.searchFix&&dist(bearing.pos,center)===0&&!core.dead&&p.mission.assault.rally.relief&&!p.mission.assault.inbound'));
 run(`hurt(world.find(e=>e.depotSlot===0),1e5);updateDepotAssault(.05);
 const bomber=depotRallyShip(3),startRun=bomber.pos.slice();
 for(let i=0;i<2500&&!bolts.some(b=>b.depotTorpedo);i++)updateDepotAssault(.1);
 const fish=bolts.find(b=>b.depotTorpedo),gunner=fish.source,firstPosition=fish.pos.slice();
 save();stored=JSON.stringify(p);startPilot('classic');core=world.find(e=>e.depot);
 let shot=bolts.find(b=>b.depotTorpedo);`);
 assert.ok(run('gunner===bomber.id&&dist(startRun,bomber.pos)>1000&&shot.source===depotRallyShip(3).id&&shot.victim===core.id&&shot.missileKind==="torpedo"'));
 assert.ok(run('dist(firstPosition,shot.pos)===0&&depotCameraActive()'));
 run(`leaveFlightBroadcast();for(let i=0;i<1000&&shot.age<shot.ttl;i++)updateProjectile(shot,.01);
 for(const e of world.filter(e=>Number.isInteger(e.depotSlot)&&!e.dead))hurt(e,1e5);
 const wreck=world.find(e=>e.siteKey===depotWreckKey),axis=[];
 visitStrikeCore(wreck,(_key,_mesh,pos)=>axis.push(pos));updateDepotAssault(2);
 const after=[];visitStrikeCore(wreck,(_key,_mesh,pos)=>after.push(pos));
 for(let i=0;i<1000&&step().kind==='assault';i++)updateDepotAssault(.1);
 save();stored=JSON.stringify(p);startPilot('classic');`);
 assert.ok(run('dist(axis[0],after[0])>2&&step().homeward&&!depotCameraActive()'));
 assert.ok(run('!patrolActor("kiln0")&&patrolActor("kiln1").health===108&&world.filter(q=>q.siteKey===depotWreckKey).length===1'));
});

test('Hearth has a solid tangent horizon beyond the finite cloud around the Foundry depot',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();const cloud=hazardZones.find(z=>z.name==='Foundry particle cloud');
 const eye=V.add(cloud.pos,[1.13,99.35,-199.84]),fog=environmentAt(eye),planet=world.find(e=>e.name==='Manhattan');
 const limb=orbitalLimb(eye,planet.pos,planet.r);
 const samples=limb.map(point=>{
  const ray=V.unit(V.sub(point,eye)),normal=V.unit(V.sub(point,planet.pos)),column=dustColumn(fog,ray);
  return [dist(point,planet.pos),V.dot(ray,normal),dist(cloud.pos,V.add(eye,V.mul(ray,column))),dist(point,eye)-column];
 });`);
 assert.ok(run('samples.length===128&&samples.every(([r,d,exit,gap])=>Math.abs(r-planet.r)<1e-6&&Math.abs(d)<1e-10&&Math.abs(exit-cloud.r)<1e-6&&gap>1000)'));
});

test('the surveyed depot appears on the approach and its two platforms bracket the freight spine',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:5};buildStage(false);
 let s=p.mission.assault,r=s.rally;const center=patrolAnchor(step());s.approach='trail';r.heard=3;r.contact=true;
 const approach=range=>{flight.pos=V.add(center,[0,0,-range]);updateDepotAssault(.02)};
 approach(3001);const unseen=!world.some(e=>e.depot);
 approach(2999);const west=world.find(e=>e.depotSlot===0),east=world.find(e=>e.depotSlot===1),health=west.health;
 hurt(west,1e6);const held=west.health===health&&!s.engaged&&r.sighted;
 const distances=dist(west.pos,V.add(center,[-420,-200,281]))+dist(east.pos,V.add(center,[115,200,-491]));
 save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');s=p.mission.assault;r=s.rally;
 approach(1901);const outside=!s.engaged;approach(1899);
 const count=world.filter(e=>e.depot&&!e.dead).length,bays=world.filter(e=>e.depotSlot===0&&!e.dead).length;
 hurt(world.find(e=>e.depotSlot===0),1e6);hurt(world.find(e=>e.depotSlot===1),1e6);
 updateDepotAssault(.01);updateDepotAssault(6.98);const waiting=!s.inbound;updateDepotAssault(.03);`);
 assert.ok(run('unseen&&held&&distances===0&&outside&&s.engaged&&count===1&&bays===1&&waiting&&s.inbound'));
});

test('Ward warns once on the tenth player hit to the depot and keeps her place on a busy radio after a reload',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:5};buildStage(false);
 let s=p.mission.assault,r=s.rally;s.approach='base';s.engaged=true;buildStage(false);
 let core=world.find(e=>e.depot);r.calls=[];r.voiceUntil=r.age+20;
 const bolt=(who)=>applyProjectileImpact({who,damage:100,ttl:1},{entity:core,point:core.pos});
 for(let i=0;i<12;i++)bolt('ally');
 for(let i=0;i<8;i++)bolt('player');
 hurt(core,100);
 const nine=r.platingHits===9&&!r.calls.length;
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 s=p.mission.assault;r=s.rally;core=world.find(e=>e.depot);
 for(let i=0;i<20;i++)bolt('player');
 const once=r.calls.filter(k=>k==='plating').length===1&&r.platingHits===10;
 r.age=r.voiceUntil;transmitDepotCall(s);const warned=radio.line===depotCalls.plating[1];
 s.inbound=true;r.platingHits=9;hurt(core,100);`);
 assert.ok(run('nine&&once&&warned&&r.platingHits===9&&core.health===core.maxHealth'));
});

test('three Foundry scouts arrive on independent bearings and break after the same scout lands three hits',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:5};buildStage(false);
 let s=p.mission.assault,r=s.rally;const absent=!world.some(e=>e.scout);
 flight.pos=obj().pos.slice();const eye=flight.pos.slice();r.heard=3;r.age=34;updateDepotAssault(.001);
 const scouts=world.filter(e=>e.scout&&!e.dead),ranges=r.wings.scoutOrigins.map(pt=>Math.round(dist(pt,eye)));
 const loadout=npcWeaponMounts(scouts[0]).map(m=>U.guns[m.index].registry);
 const round=(attacker,target)=>applyProjectileImpact({who:'enemy',source:attacker.id,damage:.01,vel:[0,0,1],ttl:1},
   {player:target===flight,entity:target,point:target.pos});
 round(scouts[0],flight);round(scouts[1],flight);round(scouts[0],patrolActor('ward'));round(scouts[0],flight);
 const stays=s.approach==='signal'&&!r.wings.scoutBreak;
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 s=p.mission.assault;r=s.rally;const lead=world.find(e=>e.depotSlot===2);
 round(lead,flight);updateDepotAssault(.01);`);
 assert.ok(run("absent&&scouts.length===3&&ranges.join()==='3000,3100,3200'&&loadout.join()==='Azrael,Azrael,Drail,Badariel Turret'&&stays&&s.approach==='trail'&&r.wings.scoutBreak"));
});

test('Slate and Kiln enter on their assigned bearings and Kiln Two launches from its fitted rail',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:5};buildStage(false);
 let s=p.mission.assault,r=s.rally;const center=patrolAnchor(step()),mark=obj().pos.slice();
 const roster=()=>world.filter(e=>e.depotFlight!=null&&!e.dead),absent=!roster().length;
 flight.pos=mark.slice();flight.yaw=.6;flight.pitch=.25;r.age=15;r.heard=1;updateDepotAssault(.01);
 const remote=radio.line===depotCalls.slateSection[1]&&!roster().length;
 r.heard=3;r.age=36;updateDepotAssault(.01);r.wings.scoutBreak=true;updateDepotAssault(.01);
 const slate=r.wings.support.slate.map(pt=>Math.round(dist(pt,mark))).join();
 const armed=roster().length===3&&roster().every(e=>e.model===6&&e.maxHealth===240&&npcWeaponMounts(e).length===5);
 flight.pos=V.add(center,[0,0,-800]);updateDepotAssault(.01);
 hurt(world.find(e=>e.depotSlot===0),1e6);hurt(world.find(e=>e.depotSlot===1),1e6);
 updateDepotAssault(.01);updateDepotAssault(6.98);const wait=roster().length===3;
 updateDepotAssault(.04);
 const kiln=r.wings.support.kiln.map(pt=>Math.round(dist(pt,flight.pos))).join(),escort=depotRallyShip(2),tube=depotRallyShip(3);
 const banks=[escort,tube].map(e=>npcWeaponMounts(e).map(m=>U.guns[m.index].registry).join());
 damageEscort(tube,1e5,1e5,'laser',false);const held=tube.health===216;
 r.runJoined=true;s.runTime=8;
 for(let i=0;i<700&&!bolts.some(b=>b.depotTorpedo);i++)updateDepotAssault(.05);
 const fish=bolts.find(b=>b.depotTorpedo),rack=starkillerRack(tube);
 const onRail=fish.source===tube.id&&dist(fish.pos,rack.pos)<1e-7&&V.dot(V.unit(fish.vel),rack.basis[2])>.999999&&fish.roundScale===.34&&tube.torpedoStock===1;
 save();const store=JSON.stringify(p);readStore=()=>JSON.parse(store);startPilot('classic');
 s=p.mission.assault;r=s.rally;const recovered=depotRallyShip(3).torpedoStock===1&&roster().length===5;
 const carrier=depotRallyShip(3);bolts=[];carrier.torpedoStock=0;updateDepotAssault(.01);
 const retry=depotRallyShip(3).torpedoStock===2&&!r.runJoined&&depotRallyShip(2).health===240&&roster().length===5;
 const core=world.find(e=>e.depot&&!e.dead),bolt={source:depotRallyShip(2).id,victim:core.id,pos:core.pos,damage:4};
 strikeDepot(core,bolt);const early=r.impactAt==null;
 r.gunsClear=true;strikeDepot(core,{...bolt,source:depotRallyShip(0).id});const other=r.impactAt==null;
 applyProjectileImpact({...bolt,who:'enemy',ttl:1},{entity:core,point:core.pos});const leadHit=early&&other&&r.impactAt===r.age;`);
 assert.ok(run("absent&&remote&&armed&&wait&&slate==='1800,1900,2000'&&kiln==='2000,2200'"));
 assert.ok(run("banks[0]==='Justice Mk I,Justice Mk I,Justice Mk I,Justice Mk I,Justice Mk I Turret'&&banks[1]==='Justice Mk I,Justice Mk I,Justice Mk I Turret'&&held&&onRail&&recovered&&retry&&leadHit"));
});

test('Foundry launches two three-ship wings, two reserves and a single replacement after seven seconds',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:5};buildStage(false);
 let s=p.mission.assault,r=s.rally,w=r.wings;const center=patrolAnchor(step());
 s.approach='base';s.engaged=true;r.baseAt=0;buildStage(false);updateDepotAssault(.01);
 const foe=i=>world.find(e=>e.depotSlot===i&&!e.dead);
 const kill=i=>hurt(foe(i),1e6,1e6,'laser',false);
 const first=w.lastSlot===7&&[5,6,7].every(i=>foe(i))&&npcWeaponMounts(foe(5)).map(m=>U.guns[m.index].registry).join()==='Azrael,Azrael,Azrael,Zaphiel Turret';
 kill(5);kill(2);const one=w.lastSlot===7;kill(6);const second=w.lastSlot===10&&foe(10);
 kill(0);kill(3);const held=w.lastSlot===10;kill(8);const pair=w.lastSlot===12&&foe(11)&&foe(12);
 for(const i of [7,9,10,11,12])kill(i);
 updateDepotAssault(6.9);const early=w.lastSlot===12;
 save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 s=p.mission.assault;r=s.rally;w=r.wings;updateDepotAssault(.11);
 const replacement=w.lastSlot===13&&world.filter(e=>e.depotSlot>=5&&!e.dead).length===1;
 kill(13);r.impactAt=r.age-3;updateDepotAssault(7.2);`);
 assert.ok(run('first&&one&&second&&held&&pair&&early&&replacement&&w.lastSlot===13'));
});

test('the intact depot recalls distant fighters and keeps pirates off the torpedo run until impact',()=>{
 const run=game();
 const state=run(`(()=>{
  p=newPilot('classic');spawnLocal();enterFlight();
  p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:5};buildStage(false);
  const s=p.mission.assault,r=s.rally,center=patrolAnchor(step());s.approach='base';s.engaged=true;s.inbound=true;r.wings.lastSlot=12;buildStage(false);
  const foe=i=>world.find(q=>q.depotSlot===i&&!q.dead);
  const ward=patrolActor('ward');hurt(ward,1e5,1e5,'laser',false);
  const alive=!ward.dead&&ward.health>0&&ward.health<=ward.maxHealth*.1;
  const recalled=[2,5,8,11].every(i=>{
    const ship=foe(i);ship.pos=V.add(center,[0,0,1400]);
    return holdDepotPerimeter(ship,.05)&&ship.returnToDepot&&dist(center,ship.pos)<1400;
  });
  for(const e of world)if(e.depotFlight!=null||e.patrolRole==='ward')e.pos=V.add(center,[0,0,50]);
  const assignments=Array.from({length:11},(_,i)=>depotWingTarget(foe(i+2)));
  r.impactAt=r.age;
  const after=Array.from({length:11},(_,i)=>depotWingTarget(foe(i+2))).some(q=>q?.bomber!=null);
  s.destroyed=true;
  return {alive,recalled,protected:assignments.every(q=>q?.bomber==null),after,free:!holdDepotPerimeter(foe(5),.05)};
 })()`);
 assert.ok(Object.values(state).every(Boolean),JSON.stringify(state));
});

test('depot survivors have separate post-blast hit counts and old saves retain their original relief fighters',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:5};buildStage(false);
 let s=p.mission.assault,r=s.rally,w=r.wings;s.approach='base';s.engaged=true;s.destroyed=true;s.inbound=true;
 w.lastSlot=10;r.impactAt=7;r.blastAt=20;r.age=27.98;buildStage(false);
 const foe=i=>world.find(e=>e.depotSlot===i&&!e.dead);
 const tap=i=>applyProjectileImpact({who:'ally',damage:.01,ttl:1,vel:[0,0,1]},{entity:foe(i),point:foe(i).pos});
 tap(6);const before=!!foe(5)&&!w.finishingHits;updateDepotAssault(.03);const lead=!foe(5)&&w.released;
 for(const [i,n] of [[6,3],[7,4],[8,3],[9,7]])for(let j=0;j<n-1;j++)tap(i);
 const survivors=[6,7,8,9].every(i=>foe(i));save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 for(const i of [6,7,8,9])tap(i);tap(10);tap(10);const right=[6,7,8,9].every(i=>!foe(i))&&!!foe(10);
 s=p.mission.assault;r=s.rally;delete r.wings;s.inbound=true;s.destroyed=false;s.down=[0,2];r.ships={};buildStage(false);
 const oldSlots=world.filter(e=>e.depotSlot!=null&&!e.dead).map(e=>e.depotSlot).sort().join();`);
 assert.ok(run("before&&lead&&survivors&&right&&oldSlots==='1,3,4,5'"));
});

test('a delayed Foundry strike can launch under fire and resumes its depot fuse after a save',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:5};buildStage(false);
 let s=p.mission.assault,r=s.rally;const center=patrolAnchor(step());
 s.approach='base';s.engaged=true;r.baseAt=0;r.heard=3;r.age=179;buildStage(false);
 updateDepotAssault(.9);const noOrder=r.launchAt==null;updateDepotAssault(.2);const ordered=r.launchAt>r.age;
 updateDepotAssault(6.9);const waiting=!s.inbound;updateDepotAssault(.11);
 let core=world.find(e=>e.depot),bolt={depotTorpedo:true,victim:core.id,pos:core.pos};
 const bothLive=world.filter(e=>e.depotSlot<2&&!e.dead).length===2;
 strikeDepot(core,bolt);const impact=r.impactAt;updateDepotAssault(1.98);strikeDepot(core,bolt);
 const start=!depotCameraActive()&&r.impactAt===impact;updateDepotAssault(.04);
 const camera=depotCameraActive()&&!s.destroyed;updateDepotAssault(5.1);const flashes=r.fuseEvents;
 save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 s=p.mission.assault;r=s.rally;core=world.find(e=>e.depot);
 updateDepotAssault(.01);const resumed=flashes===r.fuseEvents&&core&&!core.dead&&depotCameraActive();
 updateDepotAssault(5.8);const intact=!s.destroyed;updateDepotAssault(.12);
 const split=s.destroyed&&core.dead&&world.filter(e=>e.siteKey===depotWreckKey).length===1&&depotCameraActive();
 updateDepotAssault(7.9);const remaining=world.some(e=>e.depotSlot<2&&!e.dead);
 updateDepotAssault(.1);const released=!depotCameraActive()&&world.every(e=>e.depotSlot==null||e.depotSlot>=2||e.dead);`);
 assert.ok(run('noOrder&&ordered&&waiting&&s.inbound&&bothLive&&start&&camera&&flashes===3&&resumed&&intact&&split&&remaining&&released'));
});

test('Foundry’s four platform crews fire from the same fitted deck and keel seats shown in the notebook',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:5};buildStage(false);
 const s=p.mission.assault;s.approach='base';s.engaged=true;buildStage(false);
 const post=world.find(e=>e.depotSlot===0),hull=Landmarks.foundryBattery(),g=U.guns[post.gunIndex],shots=[];
 let clearance=0;post.fire=0;flight.vel=[0,0,0];
 for(let i=0;i<4;i++){
  const seat=hull.seats[i],{anchor,b}=defenseMount(post,i),direction=worldWeaponAxis(V.unit([seat[0],1.5*seat[1],seat[2]]),V.basis(post.yaw,post.pitch,post.roll));
  const contact=meshContact(hull,V.add(seat,V.mul(b[1],.02)),V.mul(b[1],-1),.1);
  if(!contact)throw Error('Unsupported gun '+i);
  clearance=Math.max(clearance,Math.abs(contact.distance-.02));
  flight.pos=V.add(anchor,V.mul(direction,310));bolts=[];
  for(let j=0;j<130&&!bolts.some(b=>b.mount==='t'+i);j++){simTime+=.025;updateDefenseBattery(post,flight,.025)}
  const shot=bolts.find(b=>b.mount==='t'+i);
  if(shot)shots.push([dist(shot.pos,defenseBatteryPose(post,i).muzzle),V.len(shot.vel),shot.ttl,shot.damage]);
 }
 scanShip(post);const record=Object.values(p.notebook).find(e=>e.foundryBattery),parts=[];
 const model=notebookModel(record,{mesh:(key)=>parts.push(key),glow(){}});model.extra();
 rememberDepotRally();const reloads=s.rally.ships.foe0.batteryReload.slice();
 save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const restored=world.find(e=>e.depotSlot===0);`);
 assert.ok(run('clearance<.0005&&shots.length===4&&shots.every(([gap,v,life,damage])=>gap<1e-6&&Math.abs(v-1222.2)<.001&&Math.abs(life-.9)<1e-6&&damage===81.5*.15)'),run('JSON.stringify({clearance,shots})'));
 assert.ok(run('post.maxHealth===450&&post.shield===0&&post.scanReport.weapons.length===4&&post.scanReport.weapons.every(w=>w.rate===2&&w.index===post.gunIndex)'));
 assert.ok(run("model.key==='foundry-battery'&&model.mesh===hull&&parts.filter(k=>k==='cruiser-gun-barrels').length===4&&reloads.length===4&&reloads.every((t,i)=>t===restored.batteryReload[i])"));
});

test('depot gun crews slew their turrets and fire from the rendered fittings',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();const stage=allStory()[0].steps.findIndex(s=>s.kind==='assault');
 p.mission={source:'story',index:0,step:stage,n:0,system:p.system,foundryRevision:3};
 buildStage(false);const center=patrolAnchor(step());const s=p.mission.assault;s.approach='base';s.engaged=true;buildStage(false);
 const core=world.find(e=>e.depot),west=world.find(e=>e.depotSlot===0);
 flight.pos=V.add(west.pos,[-120,45,-155]);west.fire=0;
 for(let i=0;i<180&&!bolts.some(b=>b.source===west.id);i++)updateDefenseBattery(west,flight,.05);
 const shot=bolts.find(b=>b.source===west.id);const pose=defenseBatteryPose(west,+shot.mount.slice(1));rememberDepotRally();
 const hit=weaponRayContact(V.add(center,[0,0,-250]),[0,0,1],core,500);
 const miss=weaponRayContact(V.add(center,[52,42,-250]),[0,0,1],core,500);`);
 assert.ok(run('west.yardBattery&&shot.who==="enemy"&&dist(shot.pos,pose.muzzle)<1e-8&&hit&&!miss'));
 assert.ok(run('s.rally.ships.foe0.batteries.length===2&&s.rally.ships.foe0.batteryReload.some(t=>t>0)'));
});

test('losing both Foundry bombers restarts their approach without duplicating guns or scouts',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:allStory()[0].steps.findIndex(s=>s.kind==='assault'),n:0,system:p.system,foundryRevision:3};
 buildStage(false);flight.pos=obj().pos.slice();
 for(let i=0;i<500;i++)updateDepotAssault(.1);
 flight.pos=patrolAnchor(step());updateDepotAssault(.1);
 for(const e of world.filter(e=>e.depotSlot<2))hurt(e,1e5);
 updateDepotAssault(.1);
 damageEscort(depotRallyShip(2),1e5);damageEscort(depotRallyShip(3),1e5);updateDepotAssault(.1);`);
 assert.ok(run('world.filter(e=>e.depot&&!e.dead).length===1&&world.filter(e=>e.depotFlight!==undefined&&!e.dead).length===4'));
 assert.ok(run('p.mission.assault.inbound&&!p.mission.assault.rally.runJoined&&dist(depotRallyShip(2).pos,flight.pos)>15000'));
 assert.ok(run('world.filter(e=>e.depotSlot>=2&&!e.dead).length===4&&p.mission.assault.down.length===2'));
});

test('previously saved depot search remembers a lost scout and reaches the depot if both scouts are destroyed',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:allStory()[0].steps.findIndex(s=>s.kind==='assault'),system:p.system,n:0,assault:{down:[],approach:'signal',scoutTravel:0,wingLost:false,engaged:false,inbound:false,destroyed:false,bomberHull:[140,140],runTime:0,nextVolley:[0,0]}};
 buildStage(false);let fix=obj();let center=patrolAnchor(step());flight.pos=fix.pos.slice();
 updateDepotAssault(.1);let first=obj();hurt(first,10000);
 let checkpoint=JSON.stringify(p);p=JSON.parse(checkpoint);spawnLocal(true);
 const scouts=world.filter(e=>e.scout&&!e.dead);
 hurt(scouts[0],10000);
 let course=obj();flight.pos=center.slice();
 for(let i=0;i<500&&p.mission.assault.approach==='trail';i++)updateDepotAssault(.01);
 `);
 assert.equal(run('scouts.length'),1);
 assert.equal(run('course.searchFix'),true);
 assert.equal(run('p.mission.assault.approach'),'base');
 assert.equal(run('world.filter(e=>e.depotSlot>=2&&!e.dead).length'),0);
 assert.equal(run('world.some(e=>e.searchWing&&!e.dead)'),true);
 assert.equal(run('world.filter(e=>e.depotSlot<2&&!e.dead).length'),2);
});

test('Isar incident resumes in flight, retains combat losses and leaves a wreck after the cutters report',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:1,n:0,system:p.system,foundryRevision:1};
 buildStage(false);flight.pos=V.add(isarSite(),[0,0,-980]);updateLocalWorld(.1);
 let approachOnly=p.mission.isar.phase==='approach';flight.pos=V.add(isarSite(),[100,0,-150]);
 for(let i=0;i<435;i++)updateIsarIncident(.1);
 let before=obj().pos.slice();p=JSON.parse(JSON.stringify(p));buildStage(false);let after=obj().pos.slice();
 let trails=0;drawIsarSalvo({mesh:()=>{},glow:()=>{},beam:()=>trails++});
 for(let i=0;i<40;i++)updateIsarIncident(.1);
 const fighters=world.filter(e=>e.isarFoe&&!e.dead);hurt(fighters[1],1e6);
 fighters[2].pos=V.add(fighters[2].pos,[70,0,50]);fighters[2].health=19;updateIsarIncident(.1);
 const lastPos=fighters[2].pos.slice();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 `);
 assert.equal(run('approachOnly'),true);assert.ok(run('dist(before,after)<.001'));
 assert.equal(run('trails'),5);assert.equal(run('fighters.length'),5);
 assert.equal(run('world.filter(e=>e.isarFoe&&!e.dead).length'),4);
 assert.equal(run("dist(lastPos,world.find(e=>e.isarKey==='strike2').pos)"),0);
 assert.equal(run("world.find(e=>e.isarKey==='strike2').health"),19);
 run("for(const e of world.filter(e=>e.isarFoe))hurt(e,1e6);updateIsarIncident(.1)");
 assert.equal(run('step().kind'),'incident');assert.equal(run('p.mission.isar.phase'),'search');
 assert.equal(run("world.filter(e=>e.isarRole==='rescue').length"),2);
 run("for(let i=0;i<300&&step().kind==='incident';i++)updateIsarIncident(.1);spawnLocal(true)");
 assert.equal(run('p.mission.isar.phase'),'lane');
 run("let entry=obj();flight.pos=entry.pos.slice();interact(entry);manualFlight()");
 assert.equal(run('p.mission.isar.leg'),0);
 run("while(step().kind==='incident'){entry=obj();flight.pos=entry.pos.slice();interact(entry);while(transit)updateTransit(.1)}");
 assert.equal(run('step().kind'),'escort');assert.equal(run("world.filter(e=>e.kind==='isarWreck').length"),2);
});

test('the relay jams both directions, the pursuit can survive and the whole convoy reaches Foundry',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:2,n:0,system:p.system,foundryRevision:2};buildStage(false);
 let leader=obj(),cargo=leader.freighters.slice(),[entry,relay]=leader.rings;
 flight.pos=V.add(leader.pos,[40,10,-35]);maneuver('formation',cargo[1]);advanceFoundryConvoy(leader,.02);
 const ride=transit.path;
 while(step().kind==='escort'){updateFormationLane(.05);advanceFoundryConvoy(leader,.05)}`);
 assert.ok(run('!transit&&[entry,relay,getE(entry.mate),getE(relay.mate)].every(laneOffline)'));
 assert.ok(run('dist(leader.pos,getE(entry.mate).pos)<100&&dist(cargo[1].pos,flight.pos)<70'));
 run(`transitStart(relay);let denied=!transit;
 damageEscort(cargo[2],32);for(const e of world.filter(e=>e.mission&&e.kind==='enemy'))hurt(e,1e4);
 let wing=world.filter(e=>e.pursuer!==undefined&&!e.dead);hurt(wing[0],1e4);`);
 assert.ok(run("denied&&step().kind==='escape'&&!laneOffline(relay)&&wing.length===3&&cargo.every(e=>world.includes(e))"));
 run(`flight.pos=V.add(relay.pos,[0,90,-70]);
 for(let i=0;i<2000&&p.mission.convoy.phase!=='arrive';i++)advanceFoundryConvoy(leader,.05);
 let atEnd=dist(leader.pos,getE(relay.mate).pos);advanceFoundryConvoy(leader,30)`);
 assert.ok(run("atEnd<.01&&p.mission.convoy.phase==='arrive'&&step().kind==='escape'"));
 run(`flight.pos=V.add(leader.pos,[0,30,-40]);advanceFoundryConvoy(leader,.1);
 for(let i=0;i<220&&step().kind==='escape';i++)advanceFoundryConvoy(leader,.1)`);
 assert.ok(run("step().landingBrief==='alder'&&cargo.every(s=>s.kind==='traffic'&&s.routeDestination)&&cargo[2].health===418&&wing.slice(1).every(s=>s.fleeing&&!s.dead)"));
});

test('a pilot riding with Alder leaves the lane clear of every hull',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:2,n:0,system:p.system,foundryRevision:4};buildStage(false);
 let leader=obj(),cargo=leader.freighters.slice();
 flight.pos=V.add(leader.pos,[40,10,-35]);maneuver('formation',leader);advanceFoundryConvoy(leader,.02);
 while(step().kind==='escort'){updateFormationLane(.05);advanceFoundryConvoy(leader,.05)}`);
 const gap=run(`Math.min(...cargo.map(e=>{const m=vesselHullMesh(e),axes=V.basis(e.yaw,e.pitch),d=V.sub(flight.pos,e.pos),q=axes.map(a=>V.dot(d,a)/e.scale),
  b=contactTree(m);return e.scale*Math.hypot(...q.map((x,i)=>Math.max(b.lo[i]-x,0,x-b.hi[i])))}))`);
 assert.ok(gap>8,'Rook leaves the lane '+gap.toFixed(1)+' m from a hull');
});

test('a convoy save restores the pursuit and surviving transports, and losing the flagship retries the escape',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:4,n:0,system:p.system,foundryRevision:2};
 buildStage(false);let lead=obj(),escort=world.find(e=>e.pursuer===2);escort.health=29;escort.pos=V.add(escort.pos,[22,43,51]);
 const savedEnemy=escort.pos.slice();hurt(world.find(e=>e.pursuer===1),1e4);damageEscort(lead.freighters[1],24);
 flight.pos=V.add(lead.pos,[0,10,-15]);maneuver('formation',lead);
 while(p.mission.convoy.phase==='evade')advanceFoundryConvoy(lead,.1);
 flight.pos=V.add(lead.pos,[-10,20,-25]);advanceFoundryConvoy(lead,.01);
 for(let i=0;i<20;i++){updateFormationLane(.05);advanceFoundryConvoy(lead,.05)}
 saveFoundryFlight();p.loc={pos:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch};
 let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');lead=obj();`);
 assert.ok(run('transit?.formation===lead.id&&lead.freighters[1].health===426'));
 assert.ok(run('world.filter(e=>e.pursuer!==undefined).length===2&&world.some(e=>e.pursuer===2&&e.health===29&&dist(e.pos,savedEnemy)<.01)'));
 run(`manualFlight();saveFoundryFlight();stored=JSON.stringify(p);startPilot('classic');
 let separate=!transit;damageEscort(obj().freighters[1],1e5)`);
 assert.ok(run("separate&&!transit&&p.mission.convoy.hulls[1]===0&&obj().freighters.length===2&&world.filter(e=>e.pursuer!==undefined).length===2"));
 run(`stored=JSON.stringify(p);startPilot('classic');lead=obj();damageEscort(lead,1e5)`);
 assert.ok(run("lead.health===lead.maxHealth*.09&&lead.freighters[1].freightSlot===2&&!world.some(e=>e.freightSlot===1)"));
 run("damageEscort(lead,1e5,0,'laser',true)");
 assert.ok(run("p.mission.convoy.phase==='evade'&&obj().freighters.every(e=>e.health===450)&&world.filter(e=>e.pursuer!==undefined).length===3"));
});

test('Foundry migrates the played hull and its checkpoint independently and reports the missing transport at port',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:4,n:0,system:p.system,foundryRevision:2};
 buildStage(false);let state=p.mission.convoy;
 delete state.hullCapacity;state.hulls=[8,15,100];state.checkpoint=[75,35,125];
 let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 let lead=obj(),rowan=lead.freighters[1],larch=lead.freighters[2];state=p.mission.convoy;`);
 assert.equal(run('state.hulls.join()'),'24,45,300');
 assert.equal(run('state.checkpoint.join()'),'225,105,375');
 run(`const impact=(ship,who,damage)=>applyProjectileImpact({who,damage,ttl:1,vel:[0,0,1]}, {entity:ship,point:ship.pos.slice()});
 impact(lead,'enemy',500);impact(rowan,'enemy',60);
 const warnings=foundryHint();state.phase='arrive';flight.pos=lead.pos.slice();advanceFoundryConvoy(lead,.1);`);
 assert.equal(run('lead.health'),24);
 assert.ok(run("rowan.dead&&!larch.dead&&warnings.includes('lost')&&p.log.some(s=>s.includes('2 of 3')&&s.includes('Rowan'))"));
 assert.notEqual(run('radio.line'),run('foundryDialogue.land[1]'));
 run(`stored=JSON.stringify(p);startPilot('classic');lead=obj();advanceFoundryConvoy(lead,21);`);
 assert.ok(run("step().landingBrief==='alder'&&world.some(e=>e.name==='USV Larch'&&e.kind==='traffic')&&!world.some(e=>e.name==='USV Rowan')"));
});

test('Foundry crews scan as loaded transports and fire their mounted carriages from either side of the hull',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:3,n:0,system:p.system,foundryRevision:2};buildStage(false);
 const lead=world.find(e=>e.convoy),foe=obj(),rowan=lead.freighters[1];
 flight.pos=V.add(lead.pos,[120,15,0]);scanShip(lead);const manifest=lead.scanReport;
 world=[lead,foe];lead.pos=[0,0,0];lead.yaw=lead.pitch=0;
 flight.pos=[500,0,0];foe.pos=[0,150,280];foe.vel=[0,0,0];
 const mounts=npcWeaponMounts(lead),fired=[];
 for(const side of [1,-1]){
   foe.pos=[0,side*150,280];bolts=[];
   for(let i=0;i<80;i++){advanceNpcWeapons(lead,.05);defendFoundryConvoy(lead,.05);}
   fired.push([...new Set(bolts.map(b=>b.mount))]);
 }
 const source=bolts.every(b=>b.source===lead.id);bolts=[];p.mission.convoy.phase='ride';
 advanceNpcWeapons(lead,5);defendFoundryConvoy(lead,.1);`);
 assert.equal(run('mounts.length'),5);
 assert.equal(run("mounts.filter(m=>U.guns[m.index].registry==='Freight train turret').length"),4);
 assert.equal(run("U.guns[mounts[4].index].projectileSpeed"),1222.2);
 assert.ok(run("source&&!bolts.length&&fired[0].some(m=>['t0','t2','t4'].includes(m))&&fired[1].some(m=>['t1','t3'].includes(m))"));
 assert.ok(run("manifest.weapons.length===5&&manifest.cargo.Pharmaceuticals===2000&&manifest.cargo['Food Rations']===2000&&rowan.cargo['Food Rations']===2000&&!rowan.cargo.Pharmaceuticals"));
});

test('the Foundry scanner, field notebook and collision hull agree on the cargo formation',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:2,n:0,system:p.system,foundryRevision:4};buildStage(false);
 const formation=world.find(e=>e.convoy).freighters, hulls=formation.map(e=>vesselHullMesh(e));
 const lengths=hulls.map((mesh,i)=>{const b=contactTree(mesh);return (b.hi[2]-b.lo[2])*formation[i].scale});
 const first=formation[0].rings[0],aperture=1.31*first.scale;
 const beam=formation.map((e,i)=>Math.max(...hulls[i].p.filter((_,j)=>j%3===0).map(x=>Math.abs(x*e.scale+foundryFreighters[i].side))));
 const outsideWing=Math.abs(foundryFreighters[1].side-36)+pilotModelRadius();
 flight.pos=V.add(formation[0].pos,[90,0,0]);for(const e of formation)scanShip(e);
 const pages=Object.values(p.notebook).filter(e=>e.freightPods);
 const seated=formation.every(e=>npcWeaponMounts(e).every(m=>{
  const s=turretSocket(e.model,m.slot),hit=meshContact(vesselHullMesh(e),V.add(s.surface,V.mul(s.normal,.08)),V.mul(s.normal,-1),.09);
  return hit&&Math.abs(hit.distance-.08)<.002;
 }));`);
 assert.equal(run('hulls.map(h=>h.podSeats.length).join()'),'4,2,2');
 assert.ok(run('Math.abs(dist(formation[0].pos,first.pos)-230)<.01&&Math.max(outsideWing,...beam)<aperture'));
 assert.ok(run('lengths[0]>90&&lengths[1]>55&&lengths[1]===lengths[2]&&lengths[0]>lengths[1]*1.5'));
 assert.ok(run('formation.every((e,i)=>e.scanReport.ship===Models.names[e.model]&&e.scanReport.destination==="Foundry"&&e.scanReport.weapons.length===5)&&seated'));
 assert.ok(run('pages.length===2&&pages.every(e=>e.turretLoadout.length===5)&&hulls.every(h=>h.exhaust.length===1)'));
 run(`const cargoRays=formation.map(e=>{
   const b=V.basis(e.yaw,e.pitch,e.roll),reach=e.scale*8;
   const across=local=>weaponRayContact(mountToWorld(local,e.pos,b,e.scale),b[0],e,reach);
   const empty=across([-4,1.05,0]),pod=across([-4,-.06,.04]);
   return !empty&&pod&&pod.distance>e.scale*2.8&&pod.distance<e.scale*3.3;
 });`);
 assert.ok(run('cargoRays.every(Boolean)'));
 run('const trailer=formation[1];releasePatrolShip(trailer,step());scanShip(trailer)');
 assert.ok(run('trailer.scanReport.ship===Models.names[trailer.model]&&trailer.scanReport.faction==="Deep Space Engineering"&&trailer.scanReport.role==="Freight transport"&&Object.values(p.notebook).filter(e=>e.freightPods).length===2'));
});

test('the disrupted Foundry convoy advances under fire, resumes mid-approach and holds 2.2 km short of the ring',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:2,n:0,system:p.system,foundryRevision:4};buildStage(false);
 let leader=obj(),ring=leader.rings[1];flight.pos=V.add(leader.pos,[45,12,-50]);
 maneuver('formation',leader);advanceFoundryConvoy(leader,.02);
 for(let i=0;i<3000&&step().kind==='escort';i++){updateFormationLane(.02);advanceFoundryConvoy(leader,.02)}
 const start=dist(leader.pos,ring.pos),spacing=dist(leader.pos,leader.freighters[1].pos);
 advanceFoundryConvoy(leader,12);const moving=leader.freighters.map(s=>({pos:s.pos.slice(),vel:s.vel.slice()}));
 saveFoundryFlight();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 leader=world.find(e=>e.convoy);ring=leader.rings[1];const restored=leader.freighters.every((s,i)=>dist(s.pos,moving[i].pos)<.01&&dist(s.vel,moving[i].vel)<.01);
 advanceFoundryConvoy(leader,foundryTimeToHold(dist(leader.pos,ring.pos)-2200)-2);
 const slowing=V.len(leader.vel),beforeStop=dist(leader.pos,ring.pos);advanceFoundryConvoy(leader,2);
 const hold=leader.pos.slice();advanceFoundryConvoy(leader,20);`);
 assert.ok(run('start<=foundryAmbushRange&&start>foundryAmbushRange-50&&Math.abs(start-dist(moving[0].pos,ring.pos)-588)<.01'));
 assert.ok(run('restored&&Math.abs(dist(hold,ring.pos)-2200)<.01&&dist(hold,leader.pos)<.01'));
 assert.ok(run('Math.abs(slowing-20)<.01&&Math.abs(beforeStop-2220)<.01'));
 assert.ok(run('leader.freighters.every(s=>V.len(s.vel)===0)&&Math.abs(dist(leader.pos,leader.freighters[1].pos)-spacing)<.01&&laneOffline(ring)'));
});

test('the six opening Rogues keep their chart fixes, fitted guns and individual losses when the pilot returns',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:3,n:0,system:p.system,foundryRevision:4};buildStage(false);
 let leader=world.find(e=>e.convoy),raiders=world.filter(e=>e.ambushSlot!==undefined),ward=world.find(e=>e.foundryWard);
 flight.pos=V.add(leader.pos,[220,130,-180]);const assignments=raiders.map(e=>foundryAmbushTarget(e,leader)?.name||'pilot');
 const fixes=raiders.map(e=>V.sub(e.pos,leader.pos)),loadout=npcWeaponMounts(raiders[0]).map(m=>U.guns[m.index].registry);
 const enemy=raiders[4];enemy.pos=V.add(enemy.pos,[13,6,-7]);enemy.vel=[15,2,6];enemy.health=57;enemy.cmStock=8;ward.health=90;
 hurt(raiders[2],1e5,1e5);saveFoundryFlight();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 raiders=world.filter(e=>e.ambushSlot!==undefined);ward=world.find(e=>e.foundryWard);const survivor=raiders.find(e=>e.ambushSlot===4);`);
 assert.ok(run('fixes.length===6&&fixes.every((p,i)=>dist(p,foundryRogueFixes[i])<1e-6)'));
 assert.equal(run('loadout.join()'),'Azrael,Azrael,Drail');
 assert.equal(run('assignments.join()'),'pilot,pilot,Ellis Ward · Gamma Six,USV Alder,USV Rowan,USV Larch');
 assert.ok(run("p.mission.n===1&&step().count===6&&raiders.length===5&&!raiders.some(e=>e.ambushSlot===2)&&ward.health===90&&survivor.health===57&&survivor.cmStock===8&&dist(survivor.pos,enemy.pos)<1e-6"));
 run('ward.shield=0;hurt(ward,2,2,"laser",true);const friendlyAfterHit=isFriendly(ward)&&!isHostile(ward)&&!ward.aggressed&&!ward.retaliating;hurt(ward,1e5,1e5,"laser",false)');
 assert.ok(run('friendlyAfterHit&&ward.health===ward.maxHealth*.099&&ward.faction==="Liberty Security Force"&&raiders.every(e=>e.faction==="Liberty Rogues")'));
 run('hurt(ward,1e5,1e5)');
 assert.ok(run("p.mission.n===0&&world.filter(e=>e.ambushSlot!==undefined&&!e.dead).length===6&&world.find(e=>e.foundryWard&&!e.dead).health===180"));
 run("for(const e of world.filter(e=>e.ambushSlot!==undefined))hurt(e,1e5,1e5)");
 assert.equal(run('step().kind'),'escape');
});

test('Rowan counts physical hits until the pursuit arrives and restores a partially broken hull',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:3,n:0,system:p.system,foundryRevision:4};buildStage(false);
 let lead=world.find(e=>e.convoy),rowan=lead.freighters[1],larch=lead.freighters[2];
 const impact=e=>applyProjectileImpact({who:'enemy',damage:.1,ttl:1,vel:[0,0,1]},{entity:e,point:e.pos.slice()});
 for(let i=0;i<59;i++)impact(rowan);damageEscort(rowan,1);impact(larch);
 const armed=p.mission.convoy.rowanHits===59&&!p.mission.convoy.breakups;
 for(const rogue of world.filter(e=>e.ambushSlot!==undefined))hurt(rogue,1e5,1e5);
 impact(rowan);advanceFoundryBreakup(rowan,1.1);
 const pieces=e=>{const keys=[];visitFoundryBreakup(e,{mesh:(k,build)=>{if(k.startsWith('transport break'))keys.push([k,build().p.length])}});return keys};
 const before=pieces(rowan);let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 lead=obj();rowan=lead.freighters.find(e=>e.freightSlot===1);const restored=foundryBreakupAge(rowan);
 const existing=eventsFX.length;advanceFoundryBreakup(rowan,.5);const repeated=eventsFX.length-existing;advanceFoundryBreakup(rowan,.2);
 const after=pieces(rowan);advanceFoundryBreakup(rowan,1);
 const wrecks=world.filter(e=>e.foundryWreck),crewCall=radio.line;
 updateLocalWorld(.1);const moved=dist(wrecks[0].pos,wrecks[1].pos);
 save();stored=JSON.stringify(p);startPilot('classic');
 const returned=world.filter(e=>e.foundryWreck);
 const notebook=observeContact(returned[0],'Rescue beacon');const recorded=Object.values(p.notebook).find(e=>e.foundryPart);`);
 assert.ok(run('armed&&restored===1.1&&before.length===3&&before.every(row=>row[1]>0)&&after.length===2&&repeated===0'));
 assert.ok(run("rowan.dead&&crewCall===foundryDialogue.lostRowan[1]&&moved>1&&returned.length===2&&returned.every(e=>vesselHullMesh(e).p.length>100)&&recorded.foundryPart"));
 run(`lead=obj();advanceFoundryConvoy(lead,4.1);larch=lead.freighters.find(e=>e.freightSlot===2);
 for(let i=0;i<70;i++)impact(larch);damageEscort(lead,1e5,0,'laser',true);advanceFoundryBreakup(lead,2.5);`);
 assert.ok(run('!world.some(e=>e.foundryWreck)&&!p.foundryWrecks["USV Rowan"]&&obj().freighters.length===3&&p.mission.convoy.rowanHits===59'));
 run(`lead=obj();rowan=lead.freighters[1];advanceFoundryConvoy(lead,4.1);impact(rowan)`);
 assert.ok(run('p.mission.convoy.rowanHits===59&&rowan.health>0'));
});

test('Foundry restores a premature lane departure and accepts an independent departure inside two kilometres',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:4,n:0,system:p.system,foundryRevision:4};buildStage(false);
 let lead=obj(),ring=lead.rings[1],state=p.mission.convoy,axis=V.unit(V.sub(getE(ring.mate).pos,ring.pos));
 state.pos=state.checkpointPos=V.sub(ring.pos,V.mul(axis,3300));foundryPose(lead,state.pos,axis);
 flight.pos=ring.pos.slice();transitStart(ring);
 const early=transit?.lane&&foundryBreakupAge(lead)===0;advanceFoundryBreakup(lead,2.5);
 lead=obj();const restored=!transit&&lead.health===450&&dist(flight.pos,lead.pos)<160&&!state.leftConvoy;
 state.pos=V.sub(ring.pos,V.mul(axis,1850));foundryPose(lead,state.pos,axis);
 flight.pos=ring.pos.slice();transitStart(ring);updateTransit(transit.duration+.01);
 advanceFoundryConvoy(lead,40);advanceFoundryConvoy(lead,.01);`);
 assert.ok(run("early&&restored&&state.pilotCleared&&state.phase==='ride'&&lead.health===450"));
});

test('the opening Rogue fires three full-yield guns in timed bursts and keeps its trigger state across saves',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:3,n:0,system:p.system,foundryRevision:4};buildStage(false);
 let rogue=world.find(e=>e.ambushSlot===0);rogue.yaw=rogue.pitch=rogue.roll=0;
 const aim=V.add(rogue.pos,[0,0,220]),shots=[];rogue.fire=0;
 const fireAtMark=()=>{advanceNpcWeapons(rogue,.01);rogue.fire-=.01;fireCombatSalvo(rogue,aim,null,.01)};
 for(let i=0;i<20;i++)fireAtMark();
 const state=JSON.stringify(rogue.weaponBank);saveFoundryFlight();let stored=JSON.stringify(p);
 readStore=()=>JSON.parse(stored);startPilot('classic');rogue=world.find(e=>e.ambushSlot===0);const restored=JSON.stringify(rogue.weaponBank);
 const original=launchBolt;launchBolt=(pos,vel,bolt)=>{shots.push({t:rogue.weaponBank.time,damage:bolt.damage,gun:bolt.weaponIndex});return original(pos,vel,bolt)};
 for(let i=0;i<750;i++)fireAtMark();
 const times=[...new Set(shots.map(s=>s.t))],gaps=times.slice(1).map((t,i)=>t-times[i]);
 const rests=gaps.filter(t=>t>=2),pulses=gaps.filter(t=>t<2);`);
 assert.equal(run('state'),run('restored'));
 assert.ok(run('shots.length>=18&&shots.every(s=>s.damage===U.guns[s.gun].damage)'));
 assert.ok(run('rests.length>=2&&rests.every(t=>t<2.40)&&pulses.length>=5&&pulses.every(t=>t>=.12&&t<.39)'));
});

test('the Foundry pursuit arrives by time and range and its two reserve flights survive a reload',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:4,n:0,system:p.system,foundryRevision:4};buildStage(false);
 let leader=obj(),state=p.mission.convoy,entry=leader.rings[state.leg];
 const axis=V.unit(V.sub(getE(entry.mate).pos,entry.pos));
 state.pos=V.sub(entry.pos,V.mul(axis,2200));foundryPose(leader,state.pos,axis);
 flight.pos=V.add(leader.pos,[4000,0,0]);const live=()=>world.filter(e=>e.pursuer!==undefined&&!e.dead);
 advanceFoundryConvoy(leader,3.9);const quiet=!live().length;advanceFoundryConvoy(leader,.11);
 const pair=live().map(e=>Math.round(dist(e.pos,flight.pos)));while(dist(leader.pos,entry.pos)>801)advanceFoundryConvoy(leader,.1);
 advanceFoundryConvoy(leader,.2);advanceFoundryConvoy(leader,.1);const six=live().length;
 for(const e of live())hurt(e,1e5,1e5);
 advanceFoundryConvoy(leader,7);saveFoundryFlight();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');leader=obj();state=p.mission.convoy;
 const reserveClock=state.reserveTime;advanceFoundryConvoy(leader,7);const stillQuiet=!live().length;
 advanceFoundryConvoy(leader,1.1);const five=live().length;for(const e of live())hurt(e,1e5,1e5);advanceFoundryConvoy(leader,.1);
 const last=live().map(e=>e.pursuer);`);
 assert.ok(run("quiet&&pair.join()==='2400,2500'&&six===6&&reserveClock===7&&stillQuiet&&five===5&&last.join()==='11,12,13,14,15,16'"));
 run(`flight.pos=leader.pos.slice();while(state.phase==='evade')advanceFoundryConvoy(leader,.1);advanceFoundryConvoy(leader,.1);
 while(state.phase==='ride')advanceFoundryConvoy(leader,.2);flight.pos=leader.pos.slice();advanceFoundryConvoy(leader,.1);advanceFoundryConvoy(leader,22);`);
 assert.ok(run("step().landingBrief&&world.filter(e=>e.fleeing&&!e.dead).length>=6"));
});

test('Iona answers Rook on the pad and Ward remembers her gift on the next assignment',()=>{
 const run=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.port='Pittsburgh';mode='station';
 p.mission={source:'story',index:0,landingBrief:'alder'};answerWard('iona');answerWard('crew');`);
 assert.ok(run("p.wardReply==='iona'&&wardLogEntry().includes('<b>Iona</b>')&&wardLogEntry().includes(wardReplies.iona.answer)"));
 run("startMission('story',1)");
 assert.ok(run("ashbyDialogue('bar').some(([speaker,line])=>speaker==='Ward'&&line===wardReplies.iona.callback)"));
});

test('Haven clearance, the strike and the lifeboat keep their time through a pilot reload',()=>{
 const run=game(true);
 run(`let heard=[],cues=[];AudioDeck.speak=(line,speaker,offset=0)=>heard.push({line,speaker,offset});
 AudioDeck.cue=name=>cues.push(name);mountViewer=()=>{};readStore=()=>null;startPilot('classic');`);
 assert.ok(run("mode==='cine'&&cinema.chapter.haven&&!p.recruitment&&havenElapsed()===0"));
 run(`for(let i=0;i<185;i++)updateHavenOpening(.06,false);
 save();const address=JSON.stringify(p);readStore=()=>JSON.parse(address);startPilot('classic');`);
 assert.ok(Math.abs(run('havenElapsed()')-11.1)<1e-6);
 assert.equal(run('heard.at(-1).speaker'),'Nell Armitage');
 assert.ok(Math.abs(run('heard.at(-1).offset')-(11.1-8.92))<1e-6);
 run(`while(cinema?.chapter.haven)updateHavenOpening(.05,false);`);
 assert.equal(run('new Set(heard.filter(h=>havenRadio.some(f=>f.line===h.line)).map(h=>h.line)).size'),6);
 assert.equal(run("cues.filter(c=>c==='explosion').length"),4);
 assert.ok(run("!p.havenOpening&&cinema.chapter.hearthArrival&&p.port==='Manhattan'"));
 run(`while(hearthArrivalElapsed()<55)updateHearthArrival(.05,false);
 save();const admitting=JSON.stringify(p);readStore=()=>JSON.parse(admitting);startPilot('classic');`);
 assert.ok(Math.abs(run('hearthArrivalElapsed()')-55)<.051);
 assert.equal(run('heard.at(-1).speaker'),'Elias Rook');
 assert.ok(Math.abs(run('heard.at(-1).offset')-3)<.051);
 run(`while(cinema?.chapter.hearthArrival)updateHearthArrival(.05,false);`);
 assert.equal(run('new Set(heard.filter(h=>hearthArrivalFrames.some(f=>f.line===h.line)).map(h=>h.line)).size'),12);
 assert.ok(run("!p.hearthArrival&&p.recruitment&&mode==='station'&&p.port==='Manhattan'"));
 run(`const arrived=JSON.stringify(p);readStore=()=>JSON.parse(arrived);startPilot('classic');`);
 assert.ok(run("mode==='station'&&!p.havenOpening"));
 assert.ok(run("dist(havenBoatPose(havenEscape+4).pos,havenBoatPose(havenEscape+5).pos)>99.99&&havenBoatPose(havenOpeningEnd).thrust===0"));
 assert.equal(run('havenPatrol.length+havenIntruders.length'),6);
});
test('Hearth attendants hold both rails, the family keep their hands together and Rook signs the reader',()=>{
 const run=game();
 const errors=run(`(()=>{
   const e={grip:0,family:0,thumb:0,ankle:0,ground:Infinity};let parts;
   renderer.mesh=(key,build,pos,scale,basis)=>{parts[key]={pos,scale,basis}};
   for(const t of [0,9,16,27,32,41,44,65,85,87,89,103,109,115,118]){
     const cart=hearthStretcherPose(t);
     for(const actor of hearthArrivalCast(t,cart)){
       parts={};arrivalActor(actor,t);
       const point=(name,side,local)=>{
         const m=parts['arrival '+name+' '+actor.role+side];return mountToWorld(local,m.pos,m.basis,m.scale);
       };
       for(const s of [-1,1]){
         const hand=point('forearm',s,[0,-.295,0]),foot=point('boot',s,[0,0,0]);
         e.ankle=Math.max(e.ankle,dist(foot,point('shin',s,[0,-.405,0])));
         e.ground=Math.min(e.ground,point('boot',s,[0,-.128,0])[1]);
         if(actor.grips)e.grip=Math.max(e.grip,dist(hand,actor.grips(s)));
         if(actor.hand?.side===s&&actor.hand.weight>.999){
           if(actor.role==='rook'){
             const m=parts['Rook thumb 2'],tip=mountToWorld([0,-m.scale[1],0],m.pos,m.basis,1);
             e.thumb=Math.max(e.thumb,dist(tip,V.add(admissionPad,[0,.008,0])));
           }else e.family=Math.max(e.family,dist(hand,actor.hand.at));
         }
       }
     }
   }
   return e;
 })()`);
 assert.ok(errors.grip<1e-6&&errors.family<1e-6&&errors.thumb<.001,JSON.stringify(errors));
 assert.ok(errors.ankle<.001&&errors.ground>=0,JSON.stringify(errors));
});
test('Hearth speech opens only the speaking face and the lower lip returns to its photograph',()=>{
 const run=game();const state=run(`(()=>{
   const mesh=Landmarks.deckHead('doctor'),skin=new DeckJointSkin(mesh),rot=[0,0,0,1];
   const f=hearthArrivalFrames.find(f=>f.speaker==='Sima Ilyan');let peak=0,other=0;
   for(let t=f.at;t<f.at+f.seconds;t+=.035){
    peak=Math.max(peak,arrivalSpeech(t,'doctor'));other=Math.max(other,arrivalSpeech(t,'rook'),arrivalSpeech(t,'kez'));
   }
   // Probe the top of the lower lip, the opposing upper lip and the nose
   // on the actual donor surface. All coordinates are local to its neck.
   const at=(y,z)=>{
     let best=0,distance=Infinity;
     for(let i=0;i<mesh.speechShape.length/2;i+=3){
       const d=Math.hypot(mesh.p[i],mesh.p[i+1]-y,mesh.p[i+2]-z);
       if(d<distance){best=i;distance=d}
     }
     return best;
   };
   const mouth=at(.057,.118)+1,upper=at(.071,.128)+1,nose=at(.106,.138)+1;
   skin.pose(rot,1);const gap=mesh.p[mouth]-skin.p[mouth],upperMove=Math.abs(mesh.p[upper]-skin.p[upper]),noseMove=Math.abs(mesh.p[nose]-skin.p[nose]);skin.pose(rot,0);
   return {peak,other,gap,upperMove,noseMove,rest:Math.abs(mesh.p[mouth]-skin.p[mouth]),quiet:arrivalSpeech(f.at+f.seconds+.1,'doctor')};
 })()`);
 assert.ok(state.peak>.85&&state.other===0&&state.quiet===0,JSON.stringify(state));
 assert.ok(state.gap>.008&&state.gap<.020&&state.upperMove<.003&&state.noseMove<.0004&&state.rest<1e-6,JSON.stringify(state));
});

test('Senet’s shirt retains its chest volume and rises continuously to the throat',()=>{
 const run=game();
 // Sample the three front meridians of the actual shirt, before the trim
 // triangles. Compare the rise against the undeformed pattern spacing.
 const fit=run(`(()=>{
  const m=Landmarks.hearthCoat('senet'),around=64,levels=36;
  let minRise=Infinity,depth=Infinity;
  for(const i of [0,4,around-4]){
    const at=j=>(j*around+i)*18;
    for(let j=25;j<levels;j++){
      const v=at(j);
      minRise=Math.min(minRise,(m.p[v+16]-m.p[v+1])/(.549/levels));
      if(j===30)depth=Math.min(depth,m.p[v+2]);
    }
  }
  return {minRise,depth};
 })()`);
 assert.ok(fit.minRise>.58&&fit.depth>.099,JSON.stringify(fit));
});

test('Senet’s turned collar meets at the nape with both textured leaves facing out',()=>{
 const run=game();
 const result=run(`(()=>{
   const coat=Landmarks.hearthCoat('senet'),sides=new Set(),nape=new Map();
   let reversed=0,holes=0,high=0;
   for(let i=0;i<coat.e.length;i+=3){
     if(coat.e[i]!==-14)continue;
     const at=i*3,p=coat.p.slice(at,at+3),b=coat.p.slice(at+3,at+6),c=coat.p.slice(at+6,at+9);
     const face=V.unit(V.cross(V.sub(b,p),V.sub(c,p)));
     if(!(V.dot(face,coat.n.slice(at,at+3))>0))reversed++;
     for(let j=i;j<i+3;j++){
       const [x,y,z]=coat.p.slice(j*3,j*3+3),uv=coat.uv.slice(j*2,j*2+2);
       if(uv.length!==2||!uv.every(n=>n>=.5&&n<=1))holes++;
       high=Math.max(high,y);
       if(Math.abs(x)<.00001&&z<0){
         const key=[y,z].map(n=>n.toFixed(5)).join(',');
         if(!nape.has(key))nape.set(key,new Set());
         nape.get(key).add(Math.sign(p[0]+b[0]+c[0]));
       }else sides.add(Math.sign(x));
     }
   }
   return {reversed,holes,high,sides:sides.size,joined:[...nape.values()].filter(s=>s.size===2).length};
 })()`);
 assert.equal(result.sides,2);assert.ok(result.high>1.375&&result.high<1.392);
 assert.ok(result.joined>=6);assert.equal(result.holes,0);assert.equal(result.reversed,0);
});

test('Senet closes her lips over the teeth and opens them over articulated crowns and tongue',()=>{
 const run=game();
 const views=run(`(()=>{
   const head=Landmarks.deckHead('senet'),skin=new DeckJointSkin(head);
   const headEnd=hearthHeadFaces.length,mouthEnd=headEnd+crewMouthFaces.length;
   function inspect(jaw){
     const points=skin.pose([0,0,0,1],jaw).p,counts=[0,0,0];
     // Cast a narrow grid of frontal rays through both lips. Only the foremost
     // triangle on each ray contributes, including the skin and inner lips.
     for(const x of [-.018,-.009,.001,.010,.019]){
       const layers=new Float32Array(160).fill(-Infinity),surface=new Int8Array(160).fill(-1);
       for(let at=0;at<mouthEnd;at+=3){
         const i=at*3,ax=points[i],bx=points[i+3],cx=points[i+6];
         if(x<Math.min(ax,bx,cx)||x>Math.max(ax,bx,cx))continue;
         const ay=points[i+1],by=points[i+4],cy=points[i+7];
         const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
         if(det<=1e-10)continue;
         const low=Math.max(0,Math.ceil((Math.min(ay,by,cy)-.040)/.00025));
         const high=Math.min(159,Math.floor((Math.max(ay,by,cy)-.040)/.00025));
         for(let j=low;j<=high;j++){
           const y=.040+j*.00025;
           const b=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
           const c=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/det;
           if(b<0||c<0||b+c>1)continue;
           const z=points[i+2]+b*(points[i+5]-points[i+2])+c*(points[i+8]-points[i+2]);
           if(z<=layers[j])continue;
           layers[j]=z;
           surface[j]=at<headEnd?-1:crewMouthVertices[13*crewMouthFaces[at-headEnd]+12];
         }
       }
       for(const material of surface)if(material>=0)counts[material]++;
     }
     return counts;
   }
   const closed=inspect(0),open=inspect(.83);
   const motion=[0,1,2].map(material=>{
     let best=-1;
     for(let at=headEnd;at<mouthEnd;at++){
       if(crewMouthVertices[13*crewMouthFaces[at-headEnd]+12]!==material)continue;
       if(best<0||head.p[3*at+2]>head.p[3*best+2])best=at;
     }
     return head.p[3*best+1]-skin.p[3*best+1];
   });
   return [closed,open,inspect(0),motion];
 })()`);
 const [closed,open,closedAgain,[upper,lower,tongue]]=Array.from(views,v=>Array.from(v));
 assert.deepEqual(closed,[0,0,0]);
 assert.ok(open.every(n=>n>0),JSON.stringify(open));
 assert.ok(Math.abs(upper)<1e-6&&lower>.008&&tongue>.007&&Math.abs(tongue-lower)<.004);
 assert.deepEqual(closedAgain,closed);
});

test('Hearth saves the walk across the bar and the window overlooks the actual ward doors',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();beginHearthRecruitment();
   hearthAction('next');hearthAction('next');renderHearthBar(3.2);
   let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')`);
 assert.ok(run("hearthBarVisit.place==='aisle'&&hearthBarVisit.age===3.2&&hearthBarVisit.clock===3.2"));
 run(`hearthAction('next');let spoken=0;AudioDeck.speak=()=>spoken++;
   hearthAction('window');let toggleTime=hearthBarVisit.lineAge`);
 assert.ok(run('p.recruitment.watchingWard&&hearthBarVisit.place==="booth"&&p.recruitment.bar===1&&spoken===0'));
 const obstruction=run(`(()=>{
   const eye=renderer.cam.eye,target=[0,1.48,21.80],axis=V.unit(V.sub(target,eye)),limit=dist(eye,target);
   return [meshContact(Landmarks.hearthArrivalHall(),eye,axis,limit),
    meshContact(Landmarks.hearthBarRoom(),V.sub(eye,hearthBarOrigin),axis,limit)];
 })()`);
 assert.ok(obstruction.every(x=>x===null),JSON.stringify(obstruction));
 run(`stored=JSON.stringify(p);startPilot('classic');hearthAction('window');hearthAction('next');`);
 assert.ok(run("hearthBarVisit.place==='booth'&&p.recruitment.bar===2&&!p.recruitment.watchingWard"));
 run(`delete p.recruitment.barPlace;delete p.recruitment.barMoment;stored=JSON.stringify(p);startPilot('classic')`);
 assert.ok(run("hearthBarVisit.place==='booth'&&p.recruitment.bar===2"));
});

test('the bartender and seated patrons rest their open hands on the cloth and table',()=>{
 const run=game();
 const check=run(`(()=>{
  let clearance=Infinity,high=0,seam=0,strokes=[];
  let alignment=1;
  for(const time of [3,3.6,4.2,5]){
   const room=hearthBarParty('booth',time,'Kade','',0,time);
   for(const actor of room.cast.filter(a=>a.restHands)){
    const parts={};renderer.mesh=(key,build,pos,scale,basis)=>{parts[key]={pos,basis,scale,build}};
    arrivalActor(actor,time);
    for(const side of [-1,1]){
     const gripping=side===1&&actor.cup;
     const palm=parts[gripping?'booth cup grip':(actor.crossed?'resting hand crossed ':actor.role==='bartender'?'Marr hand ':actor.tableEdge?'resting hand oak ':'resting hand ')+side];
     const arm=parts['arrival forearm '+actor.role+side+(actor.barCollar&&side===1?' rolled':actor.boothPortrait?' booth':'')];
     if(actor.tableEdge)alignment=Math.min(alignment,-V.dot(arm.basis[1],palm.basis[2]));
     seam=Math.max(seam,dist(palm.pos,mountToWorld([0,-.241,0],arm.pos,arm.basis,arm.scale)));
     const floor=actor.role==='bartender'?(side===1?1.088:1.081):.780;
     if(gripping)continue; // The rolled grip is checked against the full strap in hearth-guidance.
     const points=palm.build().p;let lowest=Infinity;
     for(let j=0;j<points.length;j+=3)lowest=Math.min(lowest,mountToWorld(points.slice(j,j+3),palm.pos,palm.basis,palm.scale)[1]);
     clearance=Math.min(clearance,lowest-floor);high=Math.max(high,lowest-floor);
     if(actor.role==='bartender'&&side===1)strokes.push({p:palm.pos,cloth:room.rag});
    }
   }
  }
  const drag=strokes.at(-1).p[2]-strokes[0].p[2],cloth=strokes.at(-1).cloth[2]-strokes[0].cloth[2];
  return {clearance,high,seam,drag,cloth,alignment};
 })()`);
 assert.ok(check.alignment>Math.cos(Math.PI/8),JSON.stringify(check));
 assert.ok(check.clearance>=-.001&&check.high<.007&&check.seam<1e-6,JSON.stringify(check));
 assert.ok(Math.abs(check.cloth)>.05&&Math.abs(check.drag-check.cloth)<1e-5,JSON.stringify(check));
});

test('motor pool inspections follow the fitted weapon and preserve the moving handover on reload',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();beginHearthRecruitment();
   hearthAction('skip');hearthAction('lonner');stationPage('outfit');hearthAction('skip');
   renderMotorPool(1.85);let speaks=0;AudioDeck.speak=()=>speaks++;
   hearthAction('view-gun');`);
 const view=run(`(()=>{
   const room=motorPoolParty(p.recruitment,motorPoolVisit),gun=weaponMounts()[0];
   const socket=playerMountPose(+gun.key,false,U.guns[gun.index],room);
   return {aim:V.dot(renderer.cam.basis[2],V.unit(V.sub(socket.center,renderer.cam.eye))),speaks,
     view:p.recruitment.bayView,age:motorPoolVisit.age,position:room.tag};
 })()`);
 assert.ok(view.aim>.999999&&view.speaks===0&&view.view==='gun',JSON.stringify(view));
 run(`hearthAction('view-tag');let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')`);
 assert.equal(run('p.recruitment.bayView'),'tag');
 assert.equal(run('motorPoolVisit.age'),view.age);
 assert.deepEqual(run('motorPoolParty(p.recruitment,motorPoolVisit).tag'),view.position);
 const check=run(`(()=>{
   const record=p.recruitment,moment=motorPoolVisit,track=[];
   for(const time of [1.18,1.83,2.48,3.55,11.4]){
     const room=motorPoolParty(record,{...moment,age:time,clock:time});
     const actor=room.cast.find(a=>a.role==='fitter'),hands={};
     renderer.mesh=(key,m,pos,scale,basis)=>{hands[key]={pos,basis}};
     arrivalActor(actor,time);
     const error=Math.max(...[-1,1].map(side=>{
       const arm=hands['arrival forearm fitter'+side];
       return dist(actor.grips(side),mountToWorld([0,-.295,0],arm.pos,arm.basis,1));
     }));
     track.push({tag:room.tag[2],cart:room.battery[0],error});
   }
   return track;
 })()`);
 assert.ok(check.every(f=>f.error<1e-6),JSON.stringify(check));
 assert.ok(check[0].tag-check[2].tag>.36&&check[0].cart-check[4].cart>5.8);
});

test('both Hearth recruitment conversations survive reload and lead to a docked ship handover',()=>{
 for(const concern of ['lonner','ship']){
  const run=game();
  run(`mountViewer=()=>{};readStore=()=>null;startPilot('classic');advanceScene(true);advanceScene(true);`);
  assert.ok(run("mode==='station'&&lastPortTab==='bar'&&!p.mission&&p.port==='Manhattan'"));
  run("stationPage('outfit');hearthAction('accept');launch()");
  assert.ok(run("mode==='station'&&!p.mission&&p.recruitment.outfit===0"));
  run(`stationPage('bar');hearthAction('next');let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
  while(p.recruitment.bar<hearthMeetings.bar.length)hearthAction('next');
  hearthAction('${concern}');stationPage('outfit');hearthAction('next');stored=JSON.stringify(p);startPilot('classic');`);
  assert.ok(run(`lastPortTab==='outfit'&&p.recruitment.outfit===1&&p.hearthConcern==='${concern}'`));
  run("while(p.recruitment.outfit<=hearthMeetings.outfit.length)hearthAction('next');stationPage('bar');stationPage('outfit');hearthAction('accept')");
  assert.ok(run("mode==='station'&&!p.recruitment&&p.mission.index===0&&step().kind==='meet'"));
  run("stored=JSON.stringify(p);startPilot('classic');launch();finishApproach()");
  assert.ok(run("mode==='flight'&&p.port===null&&step().kind==='meet'&&obj().name.includes('Ward')&&radio.speaker==='Ward'"));
  run("startMission('story',1)");
  assert.ok(run(`ashbyDialogue('bar').some(([speaker,line])=>speaker==='Kade'&&line===hearthConcerns['${concern}'].callback)`));
 }
});

test('the patrol diverts together, keeps Linden with Cinder, and waits for the survivor’s recorder',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 const clearAmbientRaiders=()=>{world=world.filter(e=>e.mission||!isHostile(e))};
 clearAmbientRaiders();const stages=allStory()[0].steps;
 p.mission={source:'story',index:0,step:stages.findIndex(x=>x.kind==='sweep'),n:0,system:p.system,foundryRevision:3};
 buildStage(false);let ward=obj(),start=ward.pos.slice();flight.pos=V.add(start,[0,1300,0]);updatePatrol(step(),50);
 let waited=!p.mission.patrol.met;flight.pos=start.slice();updatePatrol(step(),.1);
 for(let i=0;i<460&&step().kind==='sweep';i++){flight.pos=ward.pos.slice();updateLocalWorld(.1)}
 let craft=obj(),guard=patrolActor('linden'),wingman=patrolActor('lindenTwo');
 flight.pos=V.add(craft.pos,[0,30,-190]);updateLocalWorld(.01);hurt(wingman,9999,9999,undefined,false);
 damageEscort(craft,32);while(step().prison)hurt(obj(),9999);
 flight.pos=V.add(craft.pos,[0,0,-1500]);updatePatrol(step(),50);
 let farReport=assignmentText(),waitedForReport=!p.mission.patrol.reportTime;
 flight.pos=V.add(craft.pos,[0,30,-100]);
 for(let i=0;i<250;i++)updateLocalWorld(.1);
 let nearReport=assignmentText(),savedHull=craft.health,tender=patrolActor('tender'),positions=[tender.pos.slice(),guard.pos.slice(),ward.pos.slice()];
 savePatrol();p=JSON.parse(JSON.stringify(p));spawnLocal(true);clearAmbientRaiders();
 `);
 assert.match(run('farReport'),/Close to 900 m .*Go To/);
 assert.match(run('nearReport'),/Hold within 900 m .*damage report/);
 assert.ok(run('waited&&waitedForReport&&dist(positions[2],start)>700'));
 assert.ok(run("step().kind==='relief'&&patrolActor('cinder').health===savedHull&&savedHull>0&&savedHull<=148&&!patrolActor('lindenTwo')"));
 assert.ok(run("dist(patrolActor('tender').pos,positions[0])<.001&&dist(patrolActor('linden').pos,positions[1])<.001"));
 run(`craft=patrolActor('cinder');ward=patrolActor('ward');flight.pos=V.add(craft.pos,[0,20,-80]);
 while(step().kind==='relief')updateLocalWorld(.1);
 const fix=obj();flight.pos=V.add(fix.pos,[0,6100,0]);
 for(let i=0;i<480;i++)updateLocalWorld(.1);let towerGuide=assignmentText(),neededFix=step().kind==='search';
 flight.pos=fix.pos.slice();for(let i=0;i<80&&step().kind==='search';i++)updateLocalWorld(.1);
 let kestrel=obj();flight.pos=V.add(kestrel.pos,[0,30,-150]);updateLocalWorld(.01);
 while(step().kind==='rescue')hurt(obj(),9999);
 let recorderGuide=assignmentText(),sameKestrel=kestrel===obj();for(let i=0;i<410&&step().kind==='statement';i++)updateLocalWorld(.1);`);
 assert.match(run('towerGuide'),/broken towers .*Go To/);
 assert.match(run('recorderGuide'),/Hold within 900 m .*Kestrel Four/);
 assert.ok(run("neededFix&&sameKestrel&&step().kind==='assault'&&kestrel.kind==='traffic'"));
 assert.ok(run("dist(patrolActor('linden').pos,craft.pos)<180&&p.mission.patrol.serviced&&craft.health===180"));
});

test('Cinder transmits before contact, the wing preserves its diversion and a second section can join a live fight',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();const stages=allStory()[0].steps;
 p.mission={source:'story',index:0,step:stages.findIndex(s=>s.kind==='sweep'),n:0,system:p.system,foundryRevision:3};
 buildStage(false);let ward=patrolActor('ward');flight.pos=ward.pos.slice();maneuver('formation',ward);
 p.mission.patrol.met=true;p.mission.patrol.sweepTime=44.95;updatePatrol(step(),.1);
 let craft=obj(),start=craft.pos.slice(),m=p.mission;
 const firstPair=world.filter(e=>e.rescueAttacker);
 const calls=[];say=(line,speaker)=>calls.push(line);
 flight.pos=V.add(start,[0,60,-9000]);for(let i=0;i<210;i++)updateRescueCraft(craft,dist(flight.pos,start),.1);
 save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 m=p.mission;craft=world.find(e=>e.rescue);ward=patrolActor('ward');`);
 assert.ok(run('m.patrol.outerSweep&&m.intercept.fireReport&&m.intercept.lamp&&!m.rescueEngaged&&flight.auto===ward.id'));
 assert.ok(run('firstPair.length===2&&firstPair.every(e=>dist(e.pos,start)>3500)&&dist(start,patrolPoint([1730,640,690]))>12400'));
 assert.ok(run('calls.includes(patrolRadio.beacon[1])&&calls.includes(step().distress)&&craft.scale===13'));
 run(`flight.pos=V.add(start,[100,45,-1350]);const mergePoint=flight.pos.slice();
 updateRescueCraft(craft,1400,.1);const first=world.find(e=>e.rescueAttacker);
 first.fittingHealth={'0':3};for(let i=0;i<253;i++)updateRescueCraft(craft,1400,.1);
 const wave=world.filter(e=>e.rescueAttacker&&!e.dead);save();stored=JSON.stringify(p);startPilot('classic');`);
 assert.ok(run('!flight.auto&&p.mission.n===0&&p.mission.intercept.reserve&&wave.length===5&&world.filter(e=>e.rescueAttacker).length===5'));
 assert.equal(run("world.find(e=>e.rescueSlot===0).fittingHealth['0']"),3);
 run(`flight.pos=V.add(start,[0,0,-250]);damageEscort(world.find(e=>e.rescue),1e5);`);
 assert.ok(run('p.mission.rescueEngaged&&!p.mission.intercept.reserve&&p.mission.intercept.checkpoint&&dist(flight.pos,mergePoint)===0&&world.filter(e=>e.rescueAttacker&&!e.dead).length===2'));
});

test('the burning Cinder holds five percent hull and the second four-ship wing deploys after two kills',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:7,n:0,system:p.system,foundryRevision:5,patrol:{outerSweep:true,ships:{}}};buildStage(false);
 let craft=world.find(e=>e.rescue);const live=()=>world.filter(e=>e.rescueAttacker&&!e.dead);
 const start=live().map(e=>V.sub(e.pos,craft.pos)),first=live()[0];
 const leaderFit=npcWeaponMounts(first).map(m=>U.guns[m.index].registry),wingFit=npcWeaponMounts(live()[1]).map(m=>U.guns[m.index].registry);
 hurt(first,1e5,1e5,undefined,false);damageEscort(craft,1e5);const shieldedApproach=craft.health===cinderBurningHull&&!first.dead;
 flight.pos=V.add(craft.pos,[200,50,-350]);updateRescueCraft(craft,420,.1);
 for(let i=0;i<260;i++)updateRescueCraft(craft,420,.1);
 const before=live().length;hurt(first,1e5,1e5);const afterOne=live().length;
 hurt(live()[0],1e5,1e5);const reserves=live().filter(e=>e.rescueSlot>=4);
 const entry=V.sub(reserves[0].pos,craft.pos);
 damageEscort(craft,1e5);const floor=craft.health;save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 craft=world.find(e=>e.rescue);const restored=craft.health===floor&&craft.maxHealth===10395&&live().length===6&&p.mission.n===2;
 damageEscort(craft,1e5,1e5,'laser',true);`);
 assert.ok(run('shieldedApproach&&start.length===4&&dist(start[0],[173,-29,-9])<.001'));
 assert.ok(run("leaderFit.join()==='Azrael,Azrael,Drail,Zaphiel Turret'&&wingFit.join()==='Azrael,Azrael,Azrael'&&first.maxHealth===285*.53365"));
 assert.ok(run('before===4&&afterOne===3&&reserves.length===4&&dist(entry,[2417,1836,3916])<.001'));
 assert.ok(run('floor===10395*.005&&restored&&p.mission.n===0&&live().length===4'));
 run(`for(let i=0;i<8;i++)hurt(live()[0],1e5,1e5);const survivor=patrolActor('cinder');
 save();stored=JSON.stringify(p);startPilot('classic');`);
 assert.ok(run("step().kind==='relief'&&survivor.maxHealth===10395&&patrolActor('cinder').maxHealth===10395"));
});

test('Cinder’s two damage calls follow the actual pressure hull and resume between calls',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:7,n:0,system:p.system,foundryRevision:5};buildStage(false);
 let liner=world.find(e=>e.rescue);const calls=[];patrolCall=key=>calls.push(key);
 updateRescueCraft(liner,300,.1);damageEscort(liner,50);updateRescueCraft(liner,300,.1);
 const undamaged=calls.join()==='break';
 damageEscort(liner,270);updateRescueCraft(liner,300,.1);
 const first=calls.join()==='break,bulkhead';save();const data=JSON.stringify(p);readStore=()=>JSON.parse(data);startPilot('classic');
 liner=world.find(e=>e.rescue);updateRescueCraft(liner,300,7);const held=calls.length===2;
 updateRescueCraft(liner,300,1.1);updateRescueCraft(liner,300,10);`);
 assert.ok(run("undamaged&&first&&held&&calls.join()==='break,bulkhead,bridgeAir'"));
});

test('Isar escorts accept a hit meant for the Vigil but recognize a direct attack after the search begins',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:1,n:0,system:p.system,foundryRevision:5,
  isar:{phase:'combat',time:4,losses:[],ships:{},relief:true}};
 buildStage(false);flight.pos=[0,0,0];flight.direction=V.basis();
 const foe=world.find(e=>e.isarFoe),allies=world.filter(e=>e.isarAlly);
 foe.pos=[0,0,250];foe.vel=[0,0,0];focusId=foe.id;bolts=[];firePrimary();
 const shot=bolts.find(b=>b.who==='player');
 const miss=aimingAtPatrolEnemy(flight.pos,[1,0,0],gun());
 const crossing=aimingAtPatrolEnemy(flight.pos,[.6,0,.8],gun());
 const wing=allies.find(e=>e.isarKey==='ward'),before=wing.shield;
 focusId=wing.id;applyProjectileImpact(shot,{entity:wing,point:wing.pos});
 const accepted=wing.shield<before&&!wing.aggressed&&!isHostile(wing);
 for(const e of world.filter(e=>e.isarFoe))hurt(e,1e6);
 updateIsarIncident(.1);respawn();`);
 assert.ok(run('accepted&&shot.patrolCrossfire&&crossing&&!miss'));
 assert.match(run('radio.line'),/recovery cutters/);
 assert.match(run('step().text'),/recovery cutters/);
 run(`const screen=world.find(e=>e.isarKey==='screen1');
 focusId=screen.id;bolts=[];firePrimary();
 const direct=bolts.find(b=>b.who==='player');
 applyProjectileImpact(direct,{entity:screen,point:screen.pos})`);
 assert.ok(run('!direct.patrolCrossfire&&isHostile(screen)&&screen.aggressed'));
});

for(const encounter of ['rescue','assault'])test('a Foundry wingmate crossing fire during the '+encounter+' takes damage and stays friendly',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 const encounter=${JSON.stringify(encounter)},index=allStory()[0].steps.findIndex(s=>s.kind===encounter);
 p.mission={source:'story',index:0,step:index,n:0,system:p.system,foundryRevision:5};buildStage(false);
 const rescue=encounter==='rescue';
 if(!rescue){flight.pos=obj().pos.slice();if(obj().searchFix&&!p.mission.assault.rally.contact&&!/^Hold position/.test(depotHint()))throw Error('The meeting point has no order');p.mission.assault.rally.heard=3;p.mission.assault.rally.age=34;flight.pos=obj().pos.slice();updateDepotAssault(.01);p.mission.assault.rally.wings.scoutBreak=true;updateDepotAssault(.01)}
 const wingmate=rescue?patrolActor('lindenTwo'):depotRallyShip(0);
 const foe=world.find(e=>rescue?e.rescueAttacker:e.scout);
 if(rescue)updateRescueCraft(world.find(e=>e.rescue),200,.1);
 flight.pos=[0,0,0];flight.direction=V.basis();foe.pos=[0,0,250];foe.vel=[0,0,0];
 focusId=foe.id;bolts=[];firePrimary();const shot=bolts.find(b=>b.who==='player');
 const misses=aimingAtPatrolEnemy(flight.pos,[1,0,0],gun()),priorShield=wingmate.shield;
 const traversing=aimingAtPatrolEnemy(flight.pos,[1,0,0],gun(),foe,[0,0,1]);
 focusId=wingmate.id;applyProjectileImpact(shot,{entity:wingmate,point:wingmate.pos});
 const crossed=wingmate.shield<priorShield&&!isHostile(wingmate)&&!wingmate.aggressed;
 simTime+=1;bolts=[];firePrimary();const direct=bolts.find(b=>b.who==='player');
 applyProjectileImpact(direct,{entity:wingmate,point:wingmate.pos});`);
 assert.ok(run('shot.patrolCrossfire&&!misses&&traversing&&crossed&&!direct.patrolCrossfire&&wingmate.aggressed&&isHostile(wingmate)'));
});

test('a Cinder save from the five-ship fight keeps its wing and both health readings when upgraded',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:7,n:1,system:p.system,foundryRevision:4,patrol:{outerSweep:true,ships:{}},
 rescueEngaged:true,rescueHull:90,rescueContacts:{0:{lost:true}},
 intercept:{age:36,merged:19,craft:{health:90,maxHealth:180},checkpoint:{intercept:{craft:{health:150,maxHealth:180}}}}};
 const saved=JSON.stringify(p);readStore=()=>JSON.parse(saved);startPilot('classic');const m=p.mission,e=world.find(e=>e.rescue);`);
 assert.ok(run('m.foundryRevision===5&&m.cinderOldWing&&step().count===5&&m.n===1&&m.rescueContacts[0].lost'));
 assert.ok(run('Math.abs(e.health-cinderBurningHull*.5)<.001&&e.maxHealth===10395&&Math.abs(m.intercept.checkpoint.intercept.craft.health-cinderBurningHull*150/180)<.001'));
});

test('Cinder’s five guns are seated on the pressure hull, track the actual raiders and appear in her manifest',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:7,n:0,system:p.system,foundryRevision:5};buildStage(false);
 const liner=world.find(e=>e.rescue),raider=world.find(e=>e.rescueAttacker),hull=Landmarks.prisonTransport(),mounts=npcWeaponMounts(liner);
 flight.pos=V.add(liner.pos,[90,0,0]);scanShip(liner);const book=Object.values(p.notebook).find(e=>e.prisonBatteries);
 const seats=mounts.map(m=>turretSocket(liner.model,m.slot,hull));
 const attached=seats.every(s=>{const hit=meshContact(hull,V.add(s.surface,V.mul(s.normal,.08)),V.mul(s.normal,-1),.09);return hit&&Math.abs(hit.distance-.08)<.002});
 world=[liner,raider];liner.pos=[0,0,0];liner.yaw=liner.pitch=liner.roll=0;flight.pos=[500,0,0];raider.vel=[0,0,0];
 const hullHit=weaponRayContact([0,0,-150],[0,0,1],liner,200),clear=weaponRayContact([0,35,-150],[0,0,1],liner,200);
 const marked=new Set();for(const side of [1,-1]){
  raider.pos=[0,side*150,255];for(let i=0;i<100;i++){advanceNpcWeapons(liner,.05);fireTransportCarriages(liner,raider,.05)}
  for(const b of bolts)marked.add(b.mount);
 }`);
 assert.ok(run("book&&liner.scanReport.ship==='Prison liner'&&liner.scanReport.faction==='Liberty Police, Inc.'&&liner.scanReport.weapons.length===5"));
 assert.ok(run("mounts.length===5&&mounts.every(m=>U.guns[m.index].registry==='Prison liner turret')&&attached&&new Set(seats.map(s=>s.surface.join())).size===5"));
 assert.ok(run("marked.size>=3&&bolts.every(b=>b.source===liner.id&&b.damage===40.8*.15)&&hullHit&&!clear"));
});

test('Cinder vents smoke from three distinct breaches and the plumes survive the relief handoff',()=>{
 const run=game();const result=run(`(()=>{
  p=newPilot('classic');spawnLocal();enterFlight();
  p.mission={source:'story',index:0,step:7,n:0,system:p.system,foundryRevision:5};buildStage(false);
  const liner=world.find(e=>e.rescue),basis=V.basis(),vents=Landmarks.prisonTransport().vents;
  let cards=[];const r={glow(){},card(path,pos,width,angle,flip,opacity){cards.push({pos,opacity,path})}};
  const frame=t=>{cards=[];p.mission.intercept.age=t;drawPrisonBreach(r,liner,basis,t);return cards};
  const opened=t=>{const plumes=frame(t);return vents.map(v=>plumes.some(c=>dist(c.pos,mountToWorld(v.mouth,liner.pos,basis,liner.scale))<4))};
  const stages=[opened(.9),opened(1.18),opened(5.18),opened(9.18)];
  const atHandoff=frame(20);
  releasePatrolShip(liner,step());delete p.mission.intercept;cards=[];drawPrisonBreach(r,liner,basis,20);
  const continuous=JSON.stringify(cards)===JSON.stringify(atHandoff);
  p.mission.patrol.repairTime=9;cards=[];drawPrisonBreach(r,liner,basis,20);
  const dimmer=cards[0].opacity/atHandoff[0].opacity;
  p.mission.patrol.serviced=true;cards=[];drawPrisonBreach(r,liner,basis,20);
  return {stages,continuous,dimmer,sealed:cards.length===0};
 })()`);
 assert.deepEqual(Array.from(result.stages,row=>Array.from(row)),[[false,false,false],[true,false,false],[true,true,false],[true,true,true]]);
 assert.ok(result.continuous&&result.sealed&&result.dimmer===.5);
});

test('Kestrel crosses the search course with pursuers and resumes the same turn after reloading',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();const stages=allStory()[0].steps;
 p.mission={source:'story',index:0,step:stages.findIndex(s=>s.kind==='search'),n:0,system:p.system,foundryRevision:3,patrol:{outerSweep:true,ships:{},searchTime:30}};
 buildStage(false);const fix=obj();flight.pos=V.add(fix.pos,[0,0,-4400]);maneuver('goto',fix);updatePatrol(step(),.1);
 const heardWithRange=step().kind==='search'&&!p.mission.patrol.swept&&p.mission.patrol.heard;
 for(let i=0;i<72&&step().kind==='search';i++)updatePatrol(step(),.1);
 let scout=obj(),start=scout.pos.slice();const heldCourse=flight.auto===scout.id&&flyingPatrolCourse(scout);
 for(let i=0;i<90;i++)updateRescueCraft(scout,3000,.1);
 damageEscort(scout,20,28,'laser');save();const point=scout.pos.slice(),stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');scout=world.find(e=>e.rescue);`);
 assert.ok(run('heardWithRange&&heldCourse&&dist(start,scout.pos)>500&&dist(scout.pos,point)===0&&scout.health===90&&scout.shield===8'));
 assert.ok(run('world.filter(e=>e.rescueAttacker&&!e.dead).length===5&&world.filter(e=>e.name.startsWith("Broken towers ·")&&e.supplyArm).length===2'));
 run('updateRescueCraft(scout,1000,.1);const merge=p.mission.intercept.merged;damageEscort(scout,20,16,"laser")');
 assert.ok(run('p.mission.rescueEngaged&&merge>9&&scout.health===80&&scout.shield===0&&dist(scout.pos,point)<10'));
});

test('the guard breaks off a pursuit at Cinder and loading tower trusses leave open space between members',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();const stages=allStory()[0].steps;
 const offset=patrolPoint(cinderDistressOffset);
 p.mission={source:'story',index:0,step:stages.findIndex(s=>s.kind==='search'),system:p.system,n:0,patrol:{outerSweep:true,ships:{},transport:{pos:offset,health:120}}};buildStage(false);
 const guard=patrolActor('linden'),cinder=patrolActor('cinder');guard.retaliating=true;
 const assigned=returnToPrisonGuard(guard);for(let i=0;i<600;i++)movePatrolActor(guard,.1);
 const tower=world.find(e=>e.supplyArm&&e.name.includes('lifting head')),basis=V.basis(tower.yaw,tower.pitch,tower.roll);
 const ray=(x,y)=>weaponRayContact(mountToWorld([x,y,-4],tower.pos,basis,tower.scale),basis[2],tower,300);`);
 assert.ok(run('assigned&&dist(guard.pos,cinder.pos)<175'));
 assert.ok(run('ray(-2.15,-.39)&&!ray(0,1.4)'));
});

test('prior convoy saves keep active rescue targets and the pad gains the new outbound sweep',()=>{
 for(const [oldStep,landing,kind,name] of [[6,true,'sweep',undefined],[6,false,'rescue','Prison transport Cinder 19'],[7,false,'rescue','Kestrel Four'],[8,false,'assault',undefined],[9,false,'dock','Pittsburgh']]){
  const run=game();
  run(`mountViewer=()=>{};p=newPilot('classic');p.port=${landing?"'Pittsburgh'":"null"};
  p.mission={source:'story',index:0,step:${oldStep},n:0,system:p.system,foundryRevision:2,advancePaid:1500};
  if(${landing})p.mission.landingBrief='alder';
  let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')`);
  assert.equal(run('step().kind'),kind);assert.equal(run('step().targetName'),name);assert.equal(run('p.mission.advancePaid'),1500);
 }
});

test('raider losses and damage reload by ship, and a lost command fighter retries the rescue checkpoint',()=>{
 const run=game();run(`p=newPilot('classic');spawnLocal();enterFlight();const prison=allStory()[0].steps.findIndex(s=>s.prison);
 p.mission={source:'story',index:0,step:prison,n:0,system:p.system,foundryRevision:3};
 buildStage(false);flight.pos=V.add(obj().pos,[0,20,-400]);updateLocalWorld(.01);
 let raiders=world.filter(e=>e.rescueAttacker);hurt(raiders[1],9999,9999,undefined,false);
 raiders[0].health=83;raiders[0].shield=23;raiders[0].pass=V.add(raiders[0].pos,[230,120,80]);
 const lastPos=raiders[0].pos.slice();savePatrol();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const active=world.filter(e=>e.rescueAttacker);const survivor=active[0];
 let center=world.find(e=>e.rescue),w=patrolActor('ward');
 launchBolt(w.pos,[0,0,1],{source:w.id,victim:center.id});hurt(w,9999,9999,undefined,false);`);
 assert.ok(run("active.length===1&&survivor.rescueSlot===0&&survivor.health===83&&survivor.shield===23&&dist(survivor.pos,lastPos)<.001&&!!survivor.pass"));
 assert.ok(run("step().prison&&p.mission.n===0&&obj().rescue&&!p.mission.rescueContacts&&!bolts.some(b=>b.source===w.id)&&patrolActor('ward').health===120"));
});

test('Cinder has a narrow hittable stern, and hull repair needs the tender to reach the plating',()=>{
 const run=game();run(`p=newPilot('classic');spawnLocal();enterFlight();const stages=allStory()[0].steps,prison=stages.find(s=>s.prison),pos=patrolAnchor(prison);
 p.mission={source:'story',index:0,step:stages.findIndex(s=>s.kind==='relief'),n:0,system:p.system,foundryRevision:3,patrol:{ships:{},reportTime:20,sweepTime:45,repairCalled:true,transport:{health:118,pos}}};
 buildStage(false);let c=patrolActor('cinder'),t=patrolActor('tender');
 let side=entityRayHit(V.add(pos,[20,30,0]),[0,-1,0],c),stern=entityRayHit(V.add(pos,[0,30,-28]),[0,-1,0],c);
 let before=c.health;movePatrolActor(t,.1);let distant=c.health;
 for(let i=0;i<2000&&!p.mission.patrol.repairTime;i++)movePatrolActor(t,.05);
 let seam=prisonBreachPoint(c,V.basis(c.yaw,c.pitch)),nose=V.add(t.pos,V.mul(V.basis(t.yaw,t.pitch)[2],t.scale*2.1));
 for(let i=0;i<380;i++)movePatrolActor(t,.05);`);
 assert.equal(run('side'),null);assert.ok(run('stern>0&&before===distant&&dist(seam,nose)<2.7&&c.health>150&&p.mission.patrol.serviced'));
});

test('Ward leads the return, diverts to his own berth and pays the remaining balance once across reloads',()=>{
 const run=game();
 run(`p=newPilot('classic');p.port=null;spawnLocal();enterFlight();
 const stages=allStory()[0].steps;
 p.mission={source:'story',index:0,step:stages.findIndex(s=>s.homeward),system:p.system,n:0,advancePaid:1500,foundryRevision:3};
 buildStage(false);let ward=patrolActor('ward'),port=obj(),funds=p.credits,initial=dist(ward.pos,port.pos);
 movePatrolActor(ward,.5);maneuver('formation',ward);
 for(let i=0;i<380;i++)tickReturnFlight(.1);`);
 assert.ok(run("dist(ward.pos,port.pos)<initial&&p.mission.patrol.wardDiverted&&flight.auto===port.id&&p.credits===funds"));
 run(`for(let i=0;i<100;i++)tickReturnFlight(.1);const privateChannel=p.mission.patrol.homeHeard;
 for(let i=0;i<10000&&!p.mission.patrol.wardArrived;i++)movePatrolActor(ward,.1);
 let reachedPort=ward.npcPort?.port===world.find(e=>e.name==='Newark Station').id;
 let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')`);
 assert.ok(run("reachedPort&&!patrolActor('ward')&&p.mission.patrol.homeHeard===privateChannel&&p.credits===funds+3000"));
 run(`for(let i=0;i<500;i++)tickReturnFlight(.1);dockAt(obj());`);
 assert.ok(run("cinema.frames.length===ClassicStory[0].outro.length&&p.chapter===1&&p.credits===funds+3000&&homewardLogEntry().includes('sister')"));
});

test('an early landing carries the unheard return calls into the debrief and settles old patrol accounts',()=>{
 const run=game();run(`p=newPilot('classic');spawnLocal();enterFlight();
 const stages=allStory()[0].steps;
 p.mission={source:'story',index:0,step:stages.findIndex(s=>s.homeward),system:p.system,n:0};
 buildStage(false);let funds=p.credits;tickReturnFlight(8);dockAt(obj());`);
 assert.ok(run("p.chapter===1&&p.credits===funds+ClassicStory[0].reward&&cinema.frames[0].speaker==='Elias Rook'"));
 assert.ok(run("cinema.frames.length===homewardCalls.length-1+ClassicStory[0].outro.length&&p.homewardRecorded"));
});

test('Foundry pays first and leaves the job board open until Rook earns the independent dispatch',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');p.port='Pittsburgh';spawnLocal();
 p.mission={source:'story',index:0,step:ClassicStory[0].steps.length-1,n:0,system:p.system,foundryRevision:3};
 buildStage(false);dockAt(obj());advanceScene(true);stationPage('dispatch');
 const firstOrders=ashbyIntervalBrief(),initial=pilotWorth(),locked=ui.innerHTML.includes('3,500 cr in net worth')&&ui.innerHTML.includes('Local contracts');
 const unable=startMission('story',1)===false;let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 p.port='Manhattan';stationPage('bar');const hidden=!ui.innerHTML.includes('Meet Kade and Ward');
 p.credits+=3499;save();const lastCredit=progressionSummary(),remaining=ashbyIntervalBrief();p.credits++;
 const job=jobs()[0];p.mission={source:'job',index:0,def:job,step:0,n:0,system:p.system};
 sendAshbyInvitation();const quiet=belowDispatchRank(3)&&!p.ashbyInvited&&startMission('story',1)===false&&p.mission.source==='job';
 p.mission=null;stationPage('bar');const offered=ui.innerHTML.includes('Meet Kade and Ward')&&radio.speaker==='Kade';
 p.credits-=3400;save();stored=JSON.stringify(p);startPilot('classic');stationPage('bar');
 const notices=p.log.filter(line=>line.includes('Kade and Ward are waiting')).length;
 p.port='Pittsburgh';const plot=ashbyIntervalBrief();startMission('story',1);const route=p.ashbyCourse&&!p.mission&&obj().name==='Manhattan';
 save();stored=JSON.stringify(p);startPilot('classic');const launchGuide=ashbyIntervalBrief(),nav=initialPortDisplay()==='orders'&&p.ashbyCourse&&!p.mission&&invitedPort().name==='Manhattan';
 p.port='Manhattan';stationPage('bar');startMission('story',1);`);
 assert.match(run('firstOrders'),/3,500 cr more in net worth .*Dispatch/);
 assert.match(run('remaining'),/Earn 1 cr more/);
 assert.match(run('plot'),/Plot a course to Hearth/);
 assert.match(run('launchGuide'),/Launch to follow/);
 assert.ok(run('locked&&unable&&hidden&&quiet&&offered'));assert.equal(run('p.storyWork.target'),run('initial+3500'));
 assert.match(run('lastCredit'),/1 cr in net worth/);assert.ok(run('pilotRank()===3&&notices===1&&route&&nav&&!p.ashbyCourse&&ashbyAtHearth()'));
});
test('the pardon releases the wealth table and independent pilots keep earned frontier ranks after spending',()=>{
 const run=game(true);
 run("p=newPilot('classic');p.chapter=13;p.credits=0;const holdings=pilotWorth();beginStoryInterval();");
 assert.ok(run("!p.storyWork&&p.rank===18&&pilotRank()===18"));
 run("p.credits=177493-holdings-1");
 assert.match(run("progressionSummary()"),/1 cr in net worth to rank 19/);
 run("p.credits++;pilotRank();p.credits=0");
 assert.equal(run("pilotRank()"),19);
 run("p=newPilot('free');p.credits=0;const otherAssets=pilotWorth();p.credits=2409599-otherAssets-1");
 assert.equal(run("pilotRank()"),37);
 run("p.credits++;pilotRank()");
 assert.equal(run("p.rank"),38);
 run("p.credits=rankThresholds[39]-otherAssets;pilotRank()");
 assert.equal(run("p.rank"),40);
 assert.match(run('progressionSummary()'),/maximum rank/);
});
test('classic chapter earnings use each paid-off pilot’s worth and direct handoffs keep their ranks',()=>{
 const run=game(true);
 for(const [chapter,gain,rank] of [[1,3500,2],[2,5200,4],[3,7000,6],[4,10000,8],[5,16000,10],[6,0,12],[7,36000,13],[8,30000,15],[9,0,17],[10,0,17],[11,0,17],[12,0,17]]){
  run(`p=newPilot('classic');p.chapter=${chapter};p.credits=400000;beginStoryInterval();`);
  assert.equal(run('pilotRank()'),rank);
  if(!gain){assert.equal(run('currentStoryWork().target'),null);continue}
  run(`p.credits+=${gain}-1`);assert.equal(run('belowDispatchRank('+String(rank+1)+')'),true);
  run('p.credits++;save();p.credits=0');assert.equal(run('pilotRank()'),rank+1);
 }
});

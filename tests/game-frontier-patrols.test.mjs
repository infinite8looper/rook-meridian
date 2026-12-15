import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {game} from './helpers/legacy-game.mjs';
import {furnaceAreaSetup} from './helpers/flight-fixtures.mjs';

test('Rift-11 keeps its six passages, planetary shadow, shelter and both diamond recovery saves',()=>{
 const run=game(true);run(`p=newPilot('free');p.system='Omega-11';p.port='Solarius Station';spawnLocal();enterFlight();
 const contacts=furnacePorts.every(([name,x,z])=>{const e=laneRoutePort(name);return e&&dist(e.pos,furnacePoint([x,0,z]))<1e-7});
 const station=laneRoutePort('Solarius Station'),shadow=environmentAt(furnaceShadow.pos),outer=environmentAt(furnacePoint([25300,0,-2000]));
 const hot=environmentAt(furnaceSun.lethalCenter),safeStart=dist(flight.pos,furnaceSun.lethalCenter)>furnaceSun.lethalRadius;
 const sites=hazardZones.filter(z=>z.surveyField).map(z=>z.site);
 const excluded=sites.every(s=>s.clear.every(gap=>furnaceClearing(s,gap.pos,0)));
 const noRings=!world.some(e=>e.kind==='lane'),ways=world.filter(e=>e.kind==='hole'||e.kind==='gate').length;
 const crateIndex=U.goods.findIndex(g=>g.name==='Diamonds');
 let sample;
 for(let j=0;j<30&&!sample;j++){
  flight.pos=furnacePoint([16800,0,120*j]);updateOuterWreckFields();updateFurnaceDrift(.1);
  sample=world.find(e=>!e.dead&&e.furnaceFragment&&e.ore);
 }
 if(!sample)throw Error('No drifting diamond in sampled belt');
 const bedrock=world.filter(e=>!e.dead&&e.outerRockCell);
 const seenStone=bedrock.length>0&&bedrock.every(e=>e.ore===0)&&sites.length===5;
 const key=sample.spireStone,pos=sample.pos.slice();
 applyProjectileImpact({who:'player',damage:90,ttl:1,vel:[0,0,100]}, {entity:sample,point:pos});
 save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');
 const pending=world.filter(e=>e.furnaceVein===key),restoredVein=dist(pending[0].pos,pos)===0;
 p.cargo.Water=holdSize()-load();const full=recoverCommodity(pending[0]);p.cargo.Water--;
 flight.pos=V.add(pending[0].pos,[0,0,-15]);focusId=pending[0].id;collect(true);updateSalvageTractor(2);
 stored=JSON.stringify(p);startPilot('free');`);
 assert.ok(run('contacts&&ways===6&&noRings&&safeStart&&seenStone&&excluded'));
 assert.ok(run('shadow.radiation===.00012&&outer.radiation>shadow.radiation&&hot.stellarDamage===10000'));
 assert.ok(run('pending.length===1&&restoredVein&&pending[0].dead&&full===false&&p.cargo.Diamonds===1&&p.spireMined[key]&&!p.furnaceDiamonds[key]&&!world.some(e=>e.furnaceVein===key)'));
});

test('the Finch convoy keeps both escorts, its partial specimen hold and the hunter’s fixed rack',()=>{
 const run=game();run(`p.system='Omicron Beta';p.port=null;spawnLocal();enterFlight();
 const hulls=world.filter(e=>e.kind==='wreck'&&e.outerWreck),[finch,lark,petrel,hunter]=hulls;
 const models=hulls.map(w=>U.ships.find(h=>h.model===w.model).registry),manifests=hulls.map(w=>dawnManifest(w).map(l=>l.count));
 const fitted=w=>{const parts=[];drawWreckFittings(w,{cam:{eye:w.pos},mesh:(k)=>parts.push(k)},V.basis(w.yaw,w.pitch,w.roll));return parts};
 const loaded=fitted(finch),cold=fitted(petrel);openDawnStores(petrel,petrel.pos);const neverOpened=!graveState(petrel);
 openDawnStores(finch,finch.pos);p.cargo.Water=holdSize()-3;collectDawnStore(world.find(e=>e.burialSerial===1&&e.lotKind==='freight'));
 openDawnStores(hunter,hunter.pos);const empty=fitted(finch),rail=fitted(hunter),frame=nullLetterRack(hunter,V.basis(hunter.yaw,hunter.pitch,hunter.roll));
 const solid=[];derelictSurface(hunter,mesh=>{solid.push(mesh)});spawnLocal(true);
 const left=world.find(e=>e.burialSerial===1&&e.lotKind==='freight');observeContact(petrel,'Pilot scan');
 const pilotNote=notebookNote(Object.values(p.notebook).find(e=>e.name===petrel.name));`);
 assert.deepEqual(Array.from(run('models')),['Drone','Eagle','Eagle','Hammerhead']);
 assert.equal(run('JSON.stringify(manifests)'),'[[2,4,20],[2],[],[2,1,10]]');
 assert.ok(run('dist(finch.pos,lark.pos)<150&&dist(lark.pos,petrel.pos)<200&&dist(finch.pos,hunter.pos)>11000'));
 assert.ok(run("neverOpened&&cold.length===0&&loaded.length>=12&&empty.length===0&&rail.join()===frame.key&&solid.includes(frame.model())"));
 assert.ok(run("p.cargo['Alien Organisms']===3&&left.name==='Alien Organisms × 17'&&pilotNote.includes('crew chief')"));
});

test('Gloaming Shelf shelters the berth, clears both folds, and distinguishes cultures from barren rocks',()=>{
 const run=game();run(`p.system='Omicron Beta';p.port=null;p.loc={pos:[10,35,60]};spawnLocal(true);
 const deferred=!chartedOuterWrecks();spawnLocal(false,{e:{kind:'hole',portalIndex:0},previous:'Omicron Alpha',axis:[0,0,1]});enterFlight();
 const north=laneRoutePort('hole:Omicron Alpha'),south=laneRoutePort('hole:Sigma-19'),berth=laneRoutePort('Ruiz Base');
 const body=world.find(e=>e.kind==='planet'),finch=world.find(e=>e.name==='Mallow Finch');
 const fixes=[north.pos,south.pos,berth.pos].map(v=>v.join());flight.pos=finch.pos.slice();updateEnvironment(0);
 const solids=world.filter(e=>e.outerRockCell),pieces=world.filter(e=>e.finchDrifter),cloud=environment;
 const gaps=solids.every(e=>!insideFinchClearing(e.pos,e.r)&&dist(e.pos,finch.pos)>e.r+finch.r+60);
 const seed=pieces[0].pos.slice();updateFinchDrift(.5);const speed=dist(pieces[0].pos,seed)*2;
 const dockFog=environmentAt(berth.pos),planetFog=environmentAt(body.orbitalChart.origin);
 flight.pos=north.pos.slice();updateEnvironment(0);const clean=!world.some(e=>e.finchDrifter||e.outerRockCell&&dist(north.pos,e.pos)<440+e.r);`);
 assert.ok(run("deferred&&body.texture==='crater'&&body.r===59000&&dist(finch.pos,body.pos)>body.r+2000"));
 assert.deepEqual(Array.from(run('fixes')),['617,0,-13978','2380,0,13642','1742,0,851']);
 assert.ok(run("gaps&&clean&&solids.length>100&&solids.every(e=>e.ore===0)&&pieces.length>=5&&pieces.every(e=>[0,1].includes(e.ore)&&e.good==='Alien Organisms')&&pieces.some(e=>e.ore)&&pieces.some(e=>!e.ore)&&speed>0&&speed<=10"));
 assert.ok(run("cloud.sensorRange===1500&&cloud.radiation===.6&&dockFog.radiation<.02&&dockFog.sensorRange>6500&&planetFog.sensorRange>6500"));
});

test('the shelf cloud volume wraps through atlas gutters and stays anchored as the pilot turns',()=>{
 const run=game();run(`const v=shelfVolume(),n=gloamingSide,where=[-204.5,10.2,606.7],sample=shelfDensity(...where);
 const periodic=[0,1,2].map(i=>shelfDensity(...where.map((q,k)=>q+(i===k?gloamingTile:0))));
 let gutter=true;for(let z=0;z<n;z++)for(let y=-1;y<=n;y++)for(const x of [-1,0,31,32]){
  const u=z%8*34+x+1,row=Math.floor(z/8)*34+y+1;
  if(v.atlas[row*v.width+u]!==v.values[(z*32+((y+32)%32))*32+(x+32)%32])gutter=false;
 }
 const daylight=shelfWeather(.1,1),fog=shelfScatter(daylight,where,[0,0,1]),reverse=shelfScatter(daylight,where,[0,0,-1]);
 const limits=[Math.min(...v.values),Math.max(...v.values)];`);
 assert.ok(run('gutter&&periodic.every(x=>Math.abs(x-sample)<1e-9)&&limits[0]===0&&limits[1]>180'));
 assert.ok(run('daylight.power>0&&daylight.power<.24&&fog.every(Number.isFinite)&&dist(fog,reverse)>.001'));
});

test('Glass Hollow’s guns use the visible stone seats and cannot shoot through their own rock',()=>{
 const run=game();run(`p.system='Omicron Beta';p.port=null;spawnLocal();enterFlight();
 const base=world.find(e=>e.shelfBerth),posts=world.filter(e=>e.shelfBattery),post=posts[0];
 const simulate=(e,at)=>{bolts=[];flight.pos=V.add(e.pos,at);flight.vel=[0,0,0];e.batteries=null;e.batteryReload=null;e.fire=0;
  for(let i=0;i<40;i++){simTime+=.05;updateDefenseBattery(e,flight,.05)}return bolts.slice()};
 const above=simulate(base,[0,800,0]),below=simulate(base,[0,-800,0]),far=simulate(post,[0,1400,0]),near=simulate(post,[0,600,100]);
 const seats=[base,post].every(e=>Landmarks.gloamingSeats(!!e.shelfBerth).every(([x,y,z])=>{
  const hit=meshContact(Landmarks.gloamingShell(!!e.shelfBerth),[x,y,z],[0,-1,0],20);return hit&&hit.distance>=1.39&&hit.distance<=4.01}));
 const ranges=[base,post].map(e=>{flight.pos=V.add(e.pos,[0,60,-210]);scanShip(e);return e.scanReport.weapons.map(w=>w.range)});
 const originalThreat=isHostile(base);p.rep.Outcasts=45;const permit=dockingAllowed(base)&&!isHostile(base);hurt(post,90,90,'kinetic');
 const damaged=post.health;spawnLocal(true);const resumed=world.find(e=>e.shelfBattery&&e.name===post.name);
 const restored=resumed.health===damaged;hurt(resumed,10000,10000,'kinetic');spawnLocal(true);
 const remaining=world.filter(e=>e.shelfBattery).map(e=>e.name);
 const notes=Object.values(p.notebook).filter(e=>e.shelfBerth||e.shelfBattery);
 const models=notes.map(e=>notebookModel(e,{mesh(){}}));for(const m of models)m.extra();
 const plan=portVistaPlan(sys(),base),frame=berthFrame(base);
 const landing=berthBodyContact(base,(mesh,pos,axes,scale)=>orientedMeshContact(mesh,pos,axes,scale,V.add(base.pos,[0,0,-310]),[0,0,1],600));
 const gallery=berthBodyContact(base,(mesh,pos,axes,scale)=>orientedMeshContact(mesh,pos,axes,scale,V.add(base.pos,[68,0,-310]),[0,0,1],600));`);
 assert.ok(run('seats&&originalThreat&&permit&&restored'));
 assert.equal(run("new Set(above.map(b=>b.mount)).size"),4);assert.equal(run("new Set(near.map(b=>b.mount)).size"),2);
 assert.equal(run('below.length+far.length'),0);
 assert.equal(run('JSON.stringify(ranges)'),'[[1200,1200,1200,1200],[1100,1100]]');
 assert.equal(run('remaining.join()'),'South fold watch');assert.ok(run('models.length===2&&models.every(m=>m.fieldOnly)'));
 assert.ok(run("plan.structure==='asteroid'&&plan.role==='mine'&&dist(base.pos,frame.mouth)===196&&landing.distance>gallery.distance+12"));
});

test('a pilot alongside the former Hollow Dusk berth adopts the larger excavation on a fresh visit',()=>{
 const run=game();run(`p.system='Omicron Beta';p.port=null;p.outerWreckSurveys={[p.system]:true};p.loc={pos:[1742,0,729]};
 spawnLocal(true);const before=laneRoutePort('Ruiz Base');
 const preserved=!before.shelfBerth&&before.r===89&&flight.pos.join()===p.loc.pos.join()&&!world.some(e=>e.shelfBattery);
 p.port='Ruiz Base';spawnLocal(true);const upgraded=laneRoutePort(p.port);
 const center=V.add(upgraded.pos,[0,0,-310]),axis=[0,0,1];
 const contact=berthBodyContact(upgraded,(mesh,pos,basis,size)=>orientedMeshContact(mesh,pos,basis,size,center,axis,500));
 const lifts=[];visitShelfWorks(upgraded,{mesh:(key,build,pos)=>{if(key==='shelf ore lift')lifts.push(pos.slice())}},V.basis(),0);
 visitShelfWorks(upgraded,{mesh:(key,build,pos)=>{if(key==='shelf ore lift')lifts.push(pos.slice())}},V.basis(),4);`);
 assert.ok(run('preserved&&p.shelfWorksChart===1&&upgraded.shelfBerth&&contact.distance>143&&contact.distance<155'));
 assert.ok(run('lifts.length===4&&lifts[0][1]!==lifts[2][1]&&Math.abs(lifts[0][1]+lifts[1][1]-28)<.001'));
});

test('Hollow Dusk selects native formation sizes, areas, ship grades and manifests',()=>{
 const run=game();run(`p.system='Omicron Beta';p.port=null;spawnLocal();enterFlight();
 const hub=world.find(e=>e.shelfBerth),native=shelfZones.map(a=>a.id);
 const cuts=shelfPaths.map(route=>route.segments.length);
 const bearings=shelfPaths.every(route=>route.segments.every(([a,b])=>inShelfArea(route,V.mix(a,b,.5))));
 const kits=[['guard',17],['guard',14],['miner',15],['miner',14]].map(([role,level],i)=>{
  const e=buildShelfPilot(role,level,i,shelfAreas[3],[2000,800+i*40,7000]);const mounts=npcWeaponMounts(e);return [U.ships[e.hullIndex].registry,mounts.length,e.missileStock,e.mineStock,e.disruptorStock]});
 const rolls=[shelfEncounterSize('scout',()=>0),shelfEncounterSize('scout',()=>.99),shelfEncounterSize('guard',()=>0),shelfEncounterSize('guard',()=>.99),shelfEncounterSize('miner',()=>0),shelfEncounterSize('miner',()=>.99),shelfEncounterSize('trader')];
 const manifests=Array.from({length:80},(_,slot)=>shelfFreight(slot,70,false)),goods=new Set(manifests.flatMap(m=>Object.keys(m)));
 const fixed=world.filter(e=>e.kind==='traffic'&&!e.shelfRole&&!e.structure).length;
 const clock={next:20,wait:{}};p.shelfTraffic=clock;flight.pos=[-9500,2000,-6400];updateEnvironment(0);
 Math.random=()=>.35;updateShelfTraffic(19.99);const early=clock.next;updateShelfTraffic(.02);
 const sounders=world.filter(e=>e.shelfRole==='scout'&&e.shelfLevel===16);
 const savedSlots=sounders.map(e=>e.shelfSlot);updateShelfTraffic(1);
 const unchanged=savedSlots.join()===world.filter(e=>e.shelfRole==='scout'&&e.shelfLevel===16).map(e=>e.shelfSlot).join();`);
 assert.equal(run('native.length'),9);assert.equal(run('cuts.join()'),'1,1,5,4');assert.ok(run('bearings&&fixed===0'));
 assert.equal(run('JSON.stringify(kits)'),'[["Sabre",6,20,20,5],["Stiletto",6,8,20,5],["Eagle",6,20,20,5],["Falcon",5,20,20,5]]');
 assert.equal(run('rolls.join()'),'1,2,2,3,3,4,1');
 assert.ok(run('goods.size===14&&[...goods].every(n=>U.goods.some(g=>g.name===n))&&manifests.every(m=>Object.values(m)[0]<=70)'));
 assert.ok(run('early===20&&sounders.length===1&&unchanged'));
});

test('a shelf packet keeps its approach through a save and loads station exports for its outbound fold',()=>{
 const run=game();run(`p.system='Omicron Beta';p.port=null;p.rep.Outcasts=35;spawnLocal();enterFlight();
 const port=world.find(e=>e.shelfBerth),berth=berthFrame(port);flight.pos=V.add(port.pos,[0,100,-500]);
 p.shelfTraffic={next:4,wait:{berth:8}};
 let packet=buildShelfPilot('trader',16,3,shelfAreas[0],V.add(berth.exit,V.mul(berth.axis,600)));packet.shelfOutbound=false;packet.shelfHome=packet.pos.slice();
 const original=JSON.stringify(packet.cargo);
 for(let i=0;i<1000&&!packet.npcPort;i++)sailShelfPilot(packet,.1);
 const approach=packet.npcPort?.phase==='approach';updateNpcPort(packet,.5);const pos=packet.pos.join(),age=packet.npcPort.age;saveShelfTraffic();
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);packet=world.find(e=>e.shelfSlot===3);const fresh=world.find(e=>e.shelfBerth);
 const restored=packet.pos.join()===pos&&packet.npcPort.age===age&&packet.npcPort.port===fresh.id&&packet.npcPort.berthRoute.frame.mesh;
 for(let i=0;i<2000&&packet.npcPort;i++)updateNpcPort(packet,.05);
 sailShelfPilot(packet,.1);const exports=Object.keys(packet.cargo),departed=packet.shelfOutbound;
 const escort=buildShelfPilot('miner',15,4,shelfAreas[2],V.add(packet.pos,[50,0,0]));
 flight.pos=V.add(escort.pos,[0,0,-70]);scanShip(escort);const report=escort.scanReport.magazines;
 escort.vel=[0,0,0];escort.yaw=escort.pitch=escort.roll=0;packet.pos=V.add(escort.pos,[0,0,-90]);
 escort.mineDelay=0;layPatrolMine(escort,.1,escort.shelfMineType);const mine=world.find(e=>e.shelfMine);saveShelfTraffic();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const minerAgain=world.find(e=>e.shelfSlot===4),again=world.find(e=>e.shelfMine);`);
 assert.ok(run('approach&&restored&&departed&&exports.length===1&&["Alien Organisms","Cardamine"].includes(exports[0])'));
 assert.ok(run("report.includes('20 ×')&&mine.ownerId===escort.id&&minerAgain.mineStock===19&&minerAgain.scanned&&again.ownerId===minerAgain.id&&again.shelfMine==='mooring'"));
});

test('the Saffron Bank keeps both native gate lanes, five lost ships and the outer settlement',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;p.loc={pos:[31,162,-790]};spawnLocal(true);
 const legacy=!chartedWalker()&&world.some(e=>e.kind==='planet');p.loc=null;spawnLocal();enterFlight();
 const wrecks=world.filter(e=>e.walkerWreck),layouts=wrecks.map(w=>dawnManifest(w).map(l=>[l.name,l.count]));
 const globe=world.find(e=>e.kind==='planet'),bank=environmentAt([4000,0,-12000]),shelter=environmentAt(walkerCloud.pockets[0].pos);
 const both=walkerLanes.every(l=>l.rings.every(([x,z])=>world.some(e=>e.kind==='lane'&&dist(e.pos,[x,0,z])<.01)));
 const silver=wrecks[0],raider=wrecks[1],train=wrecks[4];
 const mounts=w=>{let n=0;drawWreckFittings(w,{cam:{eye:w.pos},mesh:k=>{if(k.startsWith('mounted-gun')||k==='train utility turret gun')n++}},V.basis());return n};
 const before=[silver,raider,train].map(mounts);openDawnStores(silver,silver.pos);openDawnStores(raider,raider.pos);const after=[silver,raider,train].map(mounts);`);
 assert.ok(run('legacy&&both&&wrecks.length===5&&[...new Set(wrecks.map(e=>e.entry))].length===5'));
 assert.ok(run('dist(globe.landingRing,walkerCloud.pos)>80000&&globe.r===34000'));
 assert.equal(run('world.filter(e=>e.kind==="lane").length'),9);
 assert.ok(run('bank.shelfWeather.walker&&bank.sensorRange<=1700&&shelter.sensorRange===4000&&shelfVolume(true)!==shelfVolume(false)'));
 assert.equal(run('JSON.stringify(layouts)'),JSON.stringify([[['Lucent Turret',6],['Silver',5]],[['Lucero Mk I',2]],[['Lucero Mk I',2]],[['Lucero Mk I',2]],[['Engine Components',5],['Engine Components',5],['Engine Components',5],['Engine Components',4]]]));
 assert.equal(run('before.join()'),'9,2,6');assert.equal(run('after.join()'),'3,0,6');
});

test('Aster Chain releases four physical pods, restores a moving pod and keeps independent partial loads',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();
 let wreck=world.find(e=>e.name==='Aster Chain');flight.pos=V.add(wreck.pos,[0,145,0]);const intact=wreckContactMesh(wreck);
 observeContact(wreck,'Visual identification');openDawnStores(wreck,wreck.pos);const empty=wreckContactMesh(wreck);
 let pods=world.filter(e=>e.trainBay!==undefined),first=pods[0];const start=first.pos.slice();updateWalkerPods(.46);
 const middle=first.pos.slice();p=JSON.parse(JSON.stringify(p));spawnLocal(true);wreck=world.find(e=>e.name==='Aster Chain');pods=world.filter(e=>e.trainBay!==undefined);
 const resumed=dist(middle,pods[0].pos)<.001;updateWalkerPods(2);
 const distinct=pods.every((v,i)=>pods.every((q,j)=>i===j||dist(v.pos,q.pos)>30))&&pods.every(o=>isFreightCase(o)&&freightCaseMesh(o)===Models.trainPod(o.trainBay%2?1:-1));
 const late=dist(middle,pods[0].pos);p.cargo.Water=holdSize()-3;collectDawnStore(pods[3]);const label=pods[3].name;
 p.cargo={};collectDawnStore(pods[1]);p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const left=world.filter(e=>e.trainBay!==undefined).map(e=>[e.trainBay,e.name]);wreck=world.find(e=>e.name==='Aster Chain');
 observeContact(wreck,'Visual identification');const note=Object.values(p.notebook).find(e=>e.name==='Aster Chain');
 for(const o of world.filter(e=>e.trainBay!==undefined))collectDawnStore(o);
 const saved=p.discovered[wreck.entry];p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const final=world.find(e=>e.name==='Aster Chain');`);
 assert.ok(run('intact.p.length>empty.p.length&&resumed&&distinct&&dist(start,middle)>1&&late>5'));
 assert.equal(run('label'),'Engine Components × 1');
 assert.equal(run('JSON.stringify(left)'),JSON.stringify([[0,'Engine Components × 5'],[2,'Engine Components × 5'],[3,'Engine Components × 1']]));
 assert.ok(run('note.rackOpen&&saved&&final.salvaged&&!world.some(e=>e.trainBay!==undefined)&&p.cargo["Engine Components"]===16'));
});

test('Saffron fields separate barren stencils, mineable drift, detection and two-second oxygen recharges',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();
 flight.pos=[8679,0,-16587];for(let i=0;i<3;i++)updateEnvironment(.05);
 const rock=world.find(e=>e.outerRockCell&&e.kind==='rock'),ore=world.filter(e=>e.walkerDrifter&&e.ore>0);
 const size=walkerFields.length;flight.pos=walkerPockets[0].center.slice();updateEnvironment(.1);
 let gas=world.find(e=>e.walkerGas);flight.pos=V.add(gas.pos,[0,100,0]);p.shield=maxShield();p.hull=maxHull();
 const key=gas.walkerGas,shield=p.shield;explodeHazard(gas);const hit=p.shield;explodeHazard(gas);const single=p.shield===hit;
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);flight.pos=V.add(walkerPockets[0].center,[0,0,0]);updateOuterWreckFields();
 gas=world.find(e=>e.walkerGas===key);const firstCooldown=gas.rechargeAt-p.walkerGasTime;flight.pos=[0,10000,0];updateEnvironment(2.01);
 const clear=!p.walkerGasTimers[key];`);
 assert.ok(run('size===9&&rock.ore===0&&ore.length>0&&ore.every(e=>e.good==="Silver"&&e.ore===1)'));
 assert.ok(run('gas.trigger===80&&gas.blastRange===200&&hit<shield&&single&&firstCooldown>1.99&&clear'));
});

test('Saffron cutters articulate on eight physical ore faces and keep their place across a save',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();
 const miners=world.filter(e=>e.walkerRig!=null),working=miners.filter(e=>e.cutterSeats),decks=world.filter(e=>e.walkerBuilding);
 const measurements=working.flatMap(e=>e.cutterSeats.map((seat,i)=>{
  const b=V.basis(e.yaw,e.pitch,e.roll),loaded=(5.5-e.walkerRig*.31-i*.42)/.16,arm=walkerArms(e,loaded,b)[i],loose=walkerArms(e,loaded+3.125,b)[i];
  const face=getE(e.walkerFaceId),axis=V.unit(V.sub(arm.tip,arm.root));
  const surface=orientedMeshContact(asteroidMesh(face),face.pos,asteroidBasis(face),face.scale,arm.root,axis,200);
  p.walkerGasTime=loaded;
  const a=lookAt(arm.root,arm.joint).basis,point=mountToWorld([2.45,0,24],arm.root,a,1),start=V.add(point,V.mul(a[1],5));
  const link=weaponRayContact(start,V.mul(a[1],-1),e,12);
  return [dist(arm.root,arm.joint),dist(arm.joint,arm.tip),Math.abs(surface.distance-dist(arm.root,arm.tip)),dist(loose.tip,arm.tip),link?.distance];
 }));
 const rig=miners[0],b=V.basis(rig.yaw),before=walkerArms(rig,p.walkerGasTime,b)[0].joint;
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);const fresh=world.find(e=>e.walkerRig===0),after=walkerArms(fresh,p.walkerGasTime,b)[0].joint;
 const parked=miners.filter(e=>!e.cutterSeats).every(e=>dist(walkerArms(e,1,V.basis(e.yaw))[0].tip,walkerArms(e,6,V.basis(e.yaw))[0].tip)<.00001);`);
 assert.equal(run("DisplayNames.text('Marta Aster recorded the Aster Chain.')"),'Marta Yarrow recorded the Aster Chain.');
 assert.ok(run('miners.length===10&&working.length===8&&decks.length===11&&parked'));
 assert.ok(run('measurements.every(([a,b,d,stroke,link])=>Math.abs(a-54)<1e-5&&Math.abs(b-62)<1e-5&&d<.001&&stroke>2&&link<6)'));
 assert.ok(run('dist(before,after)<1e-6'));
});

test('Saffron crews identify their work and defend it from individual mounted barrels',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();
 const rig=world.find(e=>e.walkerRig===0),deck=world.find(e=>e.walkerPlatform),subjects=[rig,deck];
 const results=subjects.map(e=>{
  flight.pos=V.add(e.pos,[160,64,100]);focusId=e.id;scanTarget();hail();const hailText=radio.line,report=e.scanReport;hail();
  if(!p.log.some(t=>t.includes(walkerShift(e).lead))||radio.speaker!==walkerShift(e).speaker)throw Error('Missing crew lead');
  observeContact(e,'Installation scan');const book=Object.values(p.notebook).find(q=>q.name===e.name);
  const preview=notebookModel(book,renderer);preview.extra();
  const axis=V.unit(V.sub(e.pos,flight.pos)),hit=weaponRayContact(flight.pos,axis,e,300);
  applyProjectileImpact({who:'player',damage:1e6,ttl:1,col:'#fff',weaponKind:'pulse'},{entity:e,point:V.add(flight.pos,V.mul(axis,hit.distance))});
  for(let i=0;i<24;i++)updateDefenseBattery(e,flight,.1);
  const shots=bolts.filter(q=>q.source===e.id);
  return [report.weapons.length,report.weapons.map(w=>w.tier).join(''),!!report.activity,hailText,e.retaliating,e.health,shots.length,
   shots.every(q=>{const i=Number(q.mount.slice(1));return dist(q.pos,defenseBatteryPose(e,i).muzzle)<1.5&&walkerClearBore(e,i,V.unit(q.vel))})];
 });
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);const angry=subjects.every(e=>world.find(q=>q.name===e.name).retaliating);`);
 assert.equal(run('JSON.stringify(results.map(row=>row.slice(0,2)))'),JSON.stringify([[10,'1111222233'],[7,'3333333']]));
 assert.ok(run("results.every(r=>r[2]&&r[3].length>20&&r[4]&&r[5]===10000&&r[6]>0&&r[7])&&angry"));
});

test('the Saffron commodity desk distinguishes ore on its shelves from offers for incoming freight',()=>{
 const run=game();run(`p.system='Omega-7';p.port='Freistadt Base';spawnLocal();
 const stock=()=>dealerStock('goods').map(i=>U.goods[i]).filter(g=>!g.expansion).map(g=>g.name).sort();
 const quote=name=>quoteAt(U.goods.find(g=>g.name===name));const guild=stock(),prices=[quote('Cobalt'),quote('Silver'),quote('Copper')];
 const silver=U.goods.findIndex(g=>g.name==='Silver');mode='station';lastPortTab='market';refreshCounter=()=>{};
 counter.stock='dealer';counter.type='goods';counter.selected.goods=silver;counter.qty=4;const opening=p.credits;
 checkout('transact');const purchased=[opening-p.credits,p.cargo.Silver,p.basis.Silver];
 p.port='Briesen Mining Facility';const east=stock(),eastern=quote('Silver').sell;counter.stock='dealer';counter.selected.goods=silver;counter.qty=1;checkout('transact');
 const hidden=p.cargo.Silver;counter.stock='hold';counter.selected.goods=silver;counter.qty=3;checkout('transact');
 const settlement=p.credits;const nativeDefault=quote('Boron').sell,minerOffer=CommodityMarkets.price('Omega-7','Union Copper Two','Mining Machinery');
 `);
 assert.equal(run('JSON.stringify(guild)'),JSON.stringify(['Cobalt','Consumer Goods','Copper','Engine Components','Food Rations','H-Fuel','Oxygen','Pharmaceuticals','Silver','Water']));
 assert.equal(run('JSON.stringify(prices)'),JSON.stringify([{buy:120,sell:120},{buy:140,sell:140},{buy:80,sell:80}]));
 assert.equal(run('JSON.stringify(purchased)'),JSON.stringify([560,4,140]));
 assert.equal(run('east.join()'),'Cobalt,Copper');
 assert.ok(run('hidden===4&&eastern===140&&p.cargo.Silver===1&&settlement===opening-140&&nativeDefault===120&&minerOffer===1000'));
});

test('native ports retain their specialist expansion cargo and distant prices form the published smuggling run',()=>{
 const run=game();run(`const good=U.goods.find(g=>g.name==='Cardamine'),malta=systemByName('Omicron Alpha'),hearth=systemByName('New York');
 const source=Regions.dealer(malta,'Malta').goods,dest=Regions.dealer(hearth,'Manhattan').goods;
 const regionalStock=U.goods.find(g=>g.expansion&&g.supply.includes(malta.house));
 const a=quoteAt(good,malta,'Malta'),b=quoteAt(good,hearth,'Manhattan');
 const legacy=U.goods.find(g=>g.artifact);
 const other=quoteAt(legacy,hearth,'Manhattan');
 `);
 assert.ok(run('source.includes(U.goods.indexOf(good))&&!dest.includes(U.goods.indexOf(good))&&source.includes(U.goods.indexOf(regionalStock))'));
 assert.ok(run('a.buy===300&&b.sell===1500&&Number.isFinite(other.sell)&&other.sell>0'));
});

test('all four Saffron mobile counters require a freight coupling and stock the ore they actually cut',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();
 const mines=world.filter(guildMoor),medium=U.ships.find(h=>h.registry==='Sounder'),large=U.ships.find(h=>h.registry==='Anvil Expedition');
 const gaps=mines.map(e=>dist(walkerMoorFrame(e,medium).mouth,walkerMoorFrame(e,large).mouth));
 const ordinary=U.ships.slice(0,31).every((h,i)=>{p.ship=i;return !dockingAllowed(mines[0])});
 p.ship=0;maneuver('dock',mines[0]);const rejected=!flight.auto&&!flight.sequence&&mode==='flight';
 p.ship=U.ships.indexOf(medium);const stock=mines.map(e=>{p.port=e.name;return dealerStock('goods').map(i=>U.goods[i].name).join()});
 const eligible=dockingAllowed(mines[0]);mines[0].retaliating=true;const hostile=!dockingAllowed(mines[0]);
 const fits=U.ships.filter(h=>h.mooring).every(h=>{
  const socket=freightSocket(h),mesh=shipMesh(h.model),start=V.add(V.mul(socket.seat,1/pilotHullScale),[0,0,.5]);
  return Math.abs(meshContact(mesh,start,[0,0,-1],1)?.distance-.5)<.0001&&socket.length>=2;
 });`);
 assert.ok(run('mines.length===4&&gaps.every(n=>Math.abs(n-dist(excavatorMoorPoints.medium.mount,excavatorMoorPoints.large.mount))<1e-7)&&ordinary&&rejected&&eligible&&hostile&&fits'));
 assert.equal(run('stock.join()'),'Silver,Copper,Copper,Silver');
});

test('both side collars release before the outward-facing pilot moves and stay clear throughout launch',()=>{
 const run=game();run(`p.saffronMiningSurvey=0;p.system='Omega-7';p.port=null;spawnLocal();enterFlight();const rig=world.find(e=>e.walkerRig===1);
 const trials=['Sounder','Anvil Expedition'].map(registry=>{
  p.ship=U.ships.findIndex(h=>h.registry===registry);p.port=rig.name;mode='station';
  const b=walkerMoorFrame(rig),side=ship().mooring==='large'?1:-1,socket=freightSocket(ship());
  renderWalkerTransfer(rig,0);
  const tip=mountToWorld(V.add(socket.seat,[0,0,socket.length]),flight.pos,flight.direction,1);
  const latch=walkerJawClosure(rig,side),other=walkerJawClosure(rig,-side);
  const points=[];visitWalkerJaws(rig,{mesh(key,build,pos,k,axes){if(key!=='freight jaw '+side)return;
   const length=Math.hypot((side<0?3:4.6)-.18,1.24);
   const end=mountToWorld([0,0,length],pos,axes,k);
   points.push([dist(end,V.add(b.mouth,V.mul(b.axis,1.24))),orientedMeshContact(build(),pos,axes,k,V.add(end,V.mul(axes[2],1)),V.mul(axes[2],-1),2)?.distance]);
  }},b.basis);
  stationTransition('launch',rig,()=>{});
  const s=flight.sequence;let stationary=true,withdraw=true,outbound=true,previous=0;
  for(let i=0;i<=100;i++){
   const q=i/100;s.t=q*s.duration;approachPose(s,q);const metres=V.dot(V.sub(flight.pos,b.inside),b.axis);
   if(s.t<=freightLatchTime)stationary&&=dist(flight.pos,b.inside)<.0001;
   outbound&&=V.dot(flight.direction[2],b.axis)>.9999&&V.dot(flight.direction[0],b.basis[0])>.9999;
   if(metres>.01)withdraw&&=walkerJawClosure(rig,side)===0;
   withdraw&&=metres>=previous-.0001;previous=metres;
  }
  const result=[dist(tip,b.mouth),latch,other,points.length,points.every(([rad,hit])=>Math.abs(rad-.98)<.0001&&hit<1.01),stationary,withdraw,outbound,dist(flight.pos,b.exit),V.dot(flight.vel,b.axis)];
  finishApproach();return result;
 });`);
 assert.ok(run('trials.every(([gap,latch,other,count,jaws,stationary,withdraw,outbound,out,speed])=>gap<.0001&&latch===1&&other===0&&count===8&&jaws&&stationary&&withdraw&&outbound&&out<.0001&&Math.abs(speed-35)<.0001)'),run('JSON.stringify(trials)'));
});

test('both Saffron freight doglegs carry an equipped six-gun courier to the correct fold after taking on cargo',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;p.rep['Red Hessians']=35;spawnLocal();enterFlight();
 const crosses=walkerPacketRoutes.map((route,k)=>{
  const hub=laneRoutePort('Freistadt Base'),fold=laneRoutePort(route.fold),leg=route.segments[0],pos=V.mix(leg[0],leg[1],.12);
  const e=walkerPacket(route,k,pos,0,false);flight.pos=V.add(pos,[65,8,30]);scanShip(e);
  const load=Object.entries(e.cargo)[0],fit=e.scanReport.weapons.map(g=>U.guns[g.index].registry);
  let dock=false,turned=false,mid=0;const trace=[];
  for(let i=0;i<16000&&!e.dead;i++){
   if(!updateNpcPort(e,.12))flyWalkerPacket(e,.12);if(e.docked)dock=true;
   if(!turned&&e.packetOutbound){turned=true;trace.push(Object.keys(e.cargo)[0])}
   if(e.packetLeg===1&&e.packetOutbound)mid++;
  }
  return [route.id,load,fit.join(','),e.scanReport.magazines,dock,turned,mid,e.dead||false,dist(e.pos,fold.pos),trace[0],e.pos,e.packetLeg];
 });`);
 assert.ok(run("crosses.every(([id,load,fit,stores,dock,turn,mid,dead,range,name])=>load[1]<=45&&walkerPacketGoods.includes(load[0])&&fit==='Natterturn,Natterturn,Natterturn,RoterBlitz,RoterBlitz,RoterBlitz'&&stores.includes('20 ×')&&dock&&turn&&mid>2&&dead&&Math.abs(range-25)<.01&&CommodityMarkets.stock('Omega-7','Freistadt Base').includes(name))"),run('JSON.stringify(crosses)'));
});

test('a Saffron packet retains its filed destination, spent defensive stores and live mine across a flight save',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();const route=walkerPacketRoutes[0];
 flight.pos=V.mix(...route.segments[0],.45);updateWalkerPackets(29.9);const before=world.filter(e=>e.walkerPacket).length;updateWalkerPackets(.11);
 let packet=world.find(e=>e.walkerPacket);const slot=packet.packetSlot;packet.yaw=packet.pitch=packet.roll=0;flight.pos=V.add(packet.pos,[0,0,-100]);
 packet.mineDelay=0;layPatrolMine(packet,.1,'mooring');scanShip(packet);const html=scanReportBody(packet);
 const cargo=JSON.stringify(packet.cargo),here=packet.pos.slice();saveWalkerPackets();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 packet=world.find(e=>e.packetSlot===slot);const mine=world.find(e=>e.packetMine),same=dist(here,packet.pos)<.001&&JSON.stringify(packet.cargo)===cargo;
 const readable=html.includes('Ammunition aboard')&&html.includes('19 × Mooring mine')&&html.includes('Declared destination');
 `);
 assert.ok(run("before===0&&same&&readable&&packet.mineStock===19&&packet.scanReport.destination==='Freistadt Base'&&mine.ownerId===packet.id"));
});

test('the Saffron terminals have twelve separate covered receiving bays with open corridors and working pressure doors',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();const ports=world.filter(e=>e.saffronTerminal);
 const measurements=ports.map(port=>{
  const spec=saffronHarbors[port.saffronTerminal-1];
  const clear=spec.berths.map((_,i)=>{
   const b=saffronBayFrame(port,i),from=V.add(b.mouth,V.mul(b.axis,28)),inward=V.mul(b.axis,-1);
   const before=berthSurface(port,from,inward,145)?.distance;
   reserveShutters(port,2,i);worldClock+=1.4;
   const open=berthSurface(port,from,inward,145)?.distance;
   const next=(i+1)%spec.berths.length,other=shutterOpening(port,next);
   worldClock+=5;
   return [before,open,other,dist(from,b.inside)];
  });
  observeContact(port,'Arrival');const entry=Object.values(p.notebook).find(e=>e.name===port.name),book=notebookModel(entry,renderer);book.extra();
  return [spec.berths.length,spec.moors.filter(m=>m.type==='medium').length,spec.moors.filter(m=>m.type==='large').length,clear,entry.saffronTerminal];
 });
 const amber=ports.find(e=>e.saffronTerminal===3),pose=t=>{const parts=[];visitSaffronTerminal(amber,{mesh:(k,build,pos,size,b)=>{if(k.includes('ore cart')||k.includes('dish'))parts.push([k,pos,b])}},t);return parts};
 const first=pose(5),later=pose(15);p.walkerGasTime=15;p=JSON.parse(JSON.stringify(p));spawnLocal(true);const resumed=pose(p.walkerGasTime);
 `);
 assert.equal(run('JSON.stringify(measurements.map(x=>x.slice(0,3)))'),JSON.stringify([[8,4,1],[2,1,1],[2,1,1]]));
 assert.ok(run('measurements.every(([n,m,l,clear,id])=>id&&clear.every(([closed,open,other,pad])=>closed>26&&closed<32&&open>pad+15&&other===0))'),run('JSON.stringify(measurements)'));
 assert.ok(run('dist(first[1][1],later[1][1])>1&&dist(first[0][2][0],later[0][2][0])>.1&&JSON.stringify(later)===JSON.stringify(resumed)'));
});

test('two ships receive independent Saffron bays and an older in-flight save keeps its original port geometry',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();const port=laneRoutePort('Freistadt Base');
 const a=saffronBayFrame(port,2),b=saffronBayFrame(port,6);
 flight.pos=a.exit.slice();maneuver('dock',port);const assigned=saffronBaySlot(port);
 const packet=walkerPacket(walkerPacketRoutes[0],3,b.exit.slice(),-1,false);queueNpcBerth(packet,port,true);
 const npcBay=packet.harborBay,phase=packet.npcPort.phase,thirdBerthFree=!portCorridorBusy(port,{harborBay:3});
 stationTransition('dock',port,()=>{});const route=flight.sequence.berthRoute;
 const foe=walkerPacket(walkerPacketRoutes[1],4,a.exit.slice(),-1,false);const alternate=assignSaffronBay(port,foe);
 reserveShutters(port,4,assigned);worldClock+=1.4;const lit=shutterOpening(port,assigned);
 p.saffronTerminalChart=0;p.loc={pos:a.inside.slice()};p.port=null;flight.sequence=null;spawnLocal(true);
 const legacy=!laneRoutePort('Freistadt Base').saffronTerminal;p.loc=null;spawnLocal();const upgraded=laneRoutePort('Freistadt Base').saffronTerminal;
 `);
 assert.ok(run("assigned===2&&npcBay===6&&phase==='approach'&&thirdBerthFree&&route.frame.slot===2&&alternate!==2&&alternate!==6&&lit===1&&legacy&&upgraded===1"),run('JSON.stringify([assigned,npcBay,phase,thirdBerthFree,route.frame.slot,alternate,lit,legacy,upgraded])'));
});

test('the two guild weigh trains transfer physical holds at both ends and resume on the loading jaws',()=>{
 for(const route of [0,1]){
  const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:1,wait:{}};
  const route=${route},run=claimRuns[route],mineral=route?'Copper':'Silver';
  let train=createClaimTrain(route,0,0,run.center.slice(),true);
  const measurements=[],seen=new Set();
  let reloads=0,claimed=false,largeFree=false,originalBayFree=false,fullOre=0,partial=0;
  for(let i=0;i<6000&&train.haulTrip<2;i++){
   worldClock+=.12;flyClaimTrain(train,.12);
   const s=train.claimVisit;if(!s)continue;
   const event=train.haulTrip+'/'+s.phase,port=claimFreightPort(train);
   if(s.phase==='unload'||s.phase==='load'){
    const b=claimFreightFrame(port,s.slot,train),socket=freightSocket(train);
    const tip=mountToWorld(V.add(socket.seat,[0,0,socket.length]),train.pos,V.basis(train.yaw,train.pitch,train.roll),1);
    measurements.push(dist(tip,b.mouth));
    if(train.toFace){
     p.ship=U.ships.findIndex(h=>h.registry==='Sounder');claimed=portCorridorBusy(port);
     p.ship=U.ships.findIndex(h=>h.registry==='Anvil Expedition');largeFree=!portCorridorBusy(port);
    }else originalBayFree=!portCorridorBusy(port);
    if(!seen.has(event)&&s.age>3){
     seen.add(event);
     if(train.toFace&&s.phase==='load'){partial=train.cargo[mineral];fullOre=s.outgoing.quantity}
     const saved=JSON.stringify([s,train.cargo]);saveClaimTraffic();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
     train=world.find(e=>e.claimTrain);if(saved!==JSON.stringify([train.claimVisit,train.cargo]))throw Error('Cargo or coupling changed on reload');
     reloads++;
    }
   }
  }
  flight.pos=V.add(train.pos,[0,93,0]);scanShip(train);
  const mounts=npcWeaponMounts(train),seats=mounts.map(m=>npcSocket(train,m,V.basis()).anchor.join('/'));
  const report=train.scanReport,book=Object.values(p.notebook),yard=dropShipEquipment(train,0);
  `);
  assert.ok(run('train.haulTrip===2&&partial>0&&partial<fullOre&&reloads===4&&claimed&&largeFree&&originalBayFree'));
  assert.ok(run('measurements.length>100&&measurements.every(n=>n<.00001)&&!train.cargo[mineral]&&Object.values(train.cargo)[0]>0'));
  assert.ok(run("new Set(seats).size===6&&report.weapons.every(w=>w.range===1200&&w.rate===2)&&book.some(e=>e.claimTrain)&&book.some(e=>e.name==='Foundry carriage turret')&&yard===null"));
 }
});

test('double weigh trains queue for a shared jaw and their fighter escorts retain ammunition and mine ownership',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();flight.pos=claimRuns[0].center.slice();
 const state=p.claimTraffic={next:0,wait:{}},roll=Math.random;
 Math.random=()=>.8;spawnClaimFormation(0,state,1);const refused=state.next===0;spawnClaimFormation(0,state,0);Math.random=roll;
 const trains=world.filter(e=>e.claimTrain),guards=world.filter(e=>e.claimEscort),rig=claimFreightPort(trains[0]);
 const b=claimFreightFrame(rig,0,trains[0]);
 trains[0].pos=b.exit.slice();flyClaimTrain(trains[0],.1);
 trains[1].pos=b.exit.slice();flyClaimTrain(trains[1],.1);
 const queued=trains[0].claimVisit.slot===0&&!trains[1].claimVisit&&freeClaimMoor(rig,trains[1])===null;
 const guard=guards[0];guard.retaliating=true;guard.yaw=0;guard.pitch=0;guard.roll=0;
 flight.pos=V.sub(guard.pos,[0,0,90]);guard.mineDelay=0;layPatrolMine(guard,.1,'mooring');scanShip(guard);
 const scanned=guard.scanReport.weapons.map(w=>U.guns[w.index].registry),magazines=guard.scanReport.magazines;
 const slot=guard.haulSlot;saveClaimTraffic();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const restored=world.find(e=>e.claimEscort&&e.haulSlot===slot),mine=world.find(e=>e.claimMine);
 `);
 assert.ok(run('refused&&trains.length===2&&guards.length===3&&queued'));
 assert.ok(run("scanned.join()===Array(3).fill('Vampire 2').join()&&magazines.includes('19')&&restored.mineStock===19&&restored.missileStock===20&&restored.disruptorStock===5&&restored.cmStock===20&&mine.ownerId===restored.id"));
});

test('guild freight passes the outlaw post peacefully and its escorts defend the train when attacked',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:3,wait:{}};
 const train=createClaimTrain(0,0,0,[0,2500,0],true),wing=createClaimEscort(0,1,0,[150,2500,0],0);
 const packet=walkerPacket(walkerPacketRoutes[0],3,[0,2500,390],0,false);
 const neutral=!isHostile(train)&&!claimOpponent(train);
 packet.faction='Corsairs';const rival=claimOpponent(wing)===packet;packet.dead=true;
 train.yaw=train.pitch=train.roll=0;flight.pos=V.add(train.pos,[0,250,400]);hurt(train,1,1,'laser');
 const axes=V.unit(V.sub(flight.pos,train.pos));for(let i=0;i<40;i++){
  advanceNpcWeapons(train,.05);updateNpcEquipment(train,axes,.05,flight);fireNpcGuns(train,axes,null,true,flight.pos,.05);
 }
 const shots=bolts.filter(b=>b.source===train.id),large=npcWeaponMounts(train);
 const armed=shots.every(b=>large.some(m=>m.key===b.mount)&&b.weaponIndex===train.gunIndex);
 `);
 assert.ok(run('neutral&&rival&&isHostile(train)&&isHostile(wing)&&shots.length>=2&&armed'),run('JSON.stringify([neutral,rival,isHostile(train),isHostile(wing),shots.length,armed])'));
});

test('corporate freight lines exchange local mine exports and enter the Stuttgart ring perpendicular to its face',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:4,wait:{}};
 const gate=laneRoutePort('gate:Stuttgart'),axis=V.basis(gate.yaw)[2],outcomes=[];
 for(const route of [2,3]){
  const line=claimRuns[route],mine=laneRoutePort(line.port),exports=CommodityMarkets.stock(p.system,mine.name);
  const hauler=createClaimTrain(route,route,route,line.center.slice(),true),allowed=Object.keys(hauler.cargo).every(n=>line.goods.includes(n));
  const guard=createClaimEscort(route,route+7,route,V.add(hauler.pos,[90,24,-140]),0);
  const guardFit=npcWeaponMounts(guard).map(m=>U.guns[m.index].registry).join(),gun=U.guns[guard.gunIndex],weapons=npcWeaponMounts(hauler).length;
  let crossed=false,departedCargo=false,previous=-500,atGate=0;
  for(let i=0;i<11000&&!hauler.dead;i++){
   worldClock+=.12;flyClaimTrain(hauler,.12);
   if(!hauler.toFace)departedCargo=Object.keys(hauler.cargo).every(n=>exports.includes(n));
   if(hauler.claimPassage?.age>2.5){
    const delta=V.sub(hauler.pos,gate.pos),along=V.dot(delta,axis);
    if(V.len(V.sub(delta,V.mul(axis,along)))>.001||V.dot(V.basis(hauler.yaw,hauler.pitch,hauler.roll)[2],axis)<.99999)throw Error('Freight missed the gate bore');
    crossed||=previous<0&&along>=0;previous=along;atGate++;
   }
  }
  outcomes.push([allowed,departedCargo,guardFit,guard.shieldType,guard.missileStock,guard.disruptorStock,weapons,crossed,hauler.dead,atGate,gun.name]);
 }`);
 assert.ok(run("outcomes.every(([goods,loaded,fit,shield,missiles,wasps,guns,crossed,departed,samples])=>goods&&loaded&&fit===Array(4).fill('Adv. Flashpoint').join()&&shield==='Graviton'&&missiles===0&&wasps===5&&guns===6&&crossed&&departed&&samples>35)"),run('JSON.stringify(outcomes)'));
});

test('the entire armored transport fits into each mine vault and leaves with its own nine turrets and escorts',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:0,wait:{}};
 const stock=claimRuns.slice(2).every(r=>r.goods.every(n=>U.goods.some(g=>g.name===n))),checks=[];
 for(const route of [2,3]){
  const mine=laneRoutePort(claimRuns[route].port);
  for(const slot of [0,1]){
   const ship=createClaimTrain(route,slot,0,claimRuns[route].center.slice(),true,true),b=claimFreightFrame(mine,slot,ship);
   ship.pos=b.exit.slice();ship.yaw=Math.atan2(-b.axis[0],-b.axis[2]);ship.pitch=ship.roll=0;ship.vel=[0,0,0];
   beginClaimTransfer(ship,mine,slot);const fixed=npcWeaponMounts(ship).map(m=>U.guns[m.index].registry);
   for(let i=0;i<150&&ship.claimVisit.phase==='dock';i++){worldClock+=.1;advanceClaimTransfer(ship,mine,.1)}
   const hull=contactTree(vesselHullMesh(ship)),front=hull.hi[2]*ship.scale,rear=-hull.lo[2]*ship.scale;
   const hadClearance=ship.harborBay===slot&&saffronBayOccupied(mine,slot,flight)&&!claimMoorOwner(mine,slot);
   const rays=[];
   for(const x of [-15,0,15])for(const y of [-6,6]){
    const from=mountToWorld([x,y,6],b.mouth,b.basis,1);
    rays.push(berthSurface(mine,from,V.mul(b.axis,-1),125)?.distance||Infinity);
   }
   const occupied=dist(ship.pos,b.mouth),room=Math.min(...rays)-6;
   checks.push([room-occupied-front,occupied-rear,hadClearance,fixed.join(),ship.health,ship.shield]);
   ship.dead=true;worldClock+=35;
  }
 }
 const roll=Math.random;Math.random=()=>.99;flight.pos=claimRuns[2].center.slice();spawnClaimFormation(2,p.claimTraffic,0,true);Math.random=roll;
 const flotilla=world.filter(e=>!e.dead&&e.haulGroup===0),bond=flotilla.find(e=>e.claimArmored);
 flight.pos=V.add(bond.pos,[0,140,0]);scanShip(bond);const library=Object.values(p.notebook).find(e=>e.claimArmored);
 notebookModel(library,renderer).extra();`);
 assert.ok(run('stock&&checks.every(([front,rear,held,guns,hull,shield])=>front>1&&rear>1&&held&&guns===[...Array(6).fill("Adv. Starbeam Turret"),...Array(3).fill("Starbeam Turret")].join()&&hull>400&&shield===0)'),run('JSON.stringify(checks)'));
 assert.ok(run("flotilla.length===4&&bond.scanReport.ship==='Armored transport'&&!!library"));
});

test('a restored bond carrier keeps the opening of its assigned pressure doors and the load lamps stay mounted to the hull',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:1,wait:{}};
 let bond=createClaimTrain(3,0,0,claimRuns[3].center.slice(),true,true),port=claimFreightPort(bond);
 const bay=claimFreightFrame(port,1,bond);bond.pos=bay.exit.slice();beginClaimTransfer(bond,port,1);worldClock+=.67;advanceClaimTransfer(bond,port,.67);
 const open=shutterOpening(port,1);saveClaimTraffic();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 bond=world.find(e=>e.claimArmored);port=claimFreightPort(bond);
 const resumed=shutterOpening(port,1),other=shutterOpening(port,0);
 const types=[bond,createClaimTrain(2,1,1,claimRuns[2].center.slice(),true)].map(e=>{
  const geom=shipMesh(e.model),marks=manifestPanelSeats(e);
  const gap=marks.map(m=>{const ray=m.basis[2],from=V.add(m.foot,V.mul(ray,.5));return Math.abs(meshContact(geom,from,V.mul(ray,-1),1).distance-.5)});
  const lamps=()=>{let n=0;visitFreightPanels(e,{mesh(){},glow(){n++}});return n};
  e.claimVisit={phase:'unload',age:6,duration:8};const low=lamps();e.claimVisit={phase:'load',age:9,duration:10};return [marks.length,gap,low,lamps()];
 });`);
 assert.ok(run('open>.3&&open<.7&&Math.abs(open-resumed)<.0001&&other===0'));
 assert.ok(run('types.every(([n,gap,low,high])=>n===4&&gap.every(d=>d<1e-6)&&low>0&&high>low)'),run('JSON.stringify(types)'));
});

test('freight captains triangulate Five Bells, remember the identification and keep their own prerecorded voices after a reload',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:9,wait:{}};
 let sal=createClaimTrain(0,0,0,claimRuns[0].center.slice(),true),second=createClaimTrain(0,1,0,V.add(sal.pos,[300,0,0]),true);
 let nell=createClaimTrain(2,2,2,claimRuns[2].center.slice(),true,true),dara=createClaimEscort(3,3,3,claimRuns[3].center.slice(),0);
 const call=e=>{flight.pos=V.add(e.pos,[0,60,36]);focusId=e.id;hail();return [radio.speaker,radio.line]};
 const intros=[sal,nell,dara].map(call),shared=[call(sal),call(dara)];
 let fix=world.find(e=>e.freightSearch&&!e.dead);const visible=chartContactVisible(fix)&&plotLocalCourse(fix);
 const partial=freightCorrespondence({claimTrain:true}),scan=scanShip(dara)&&dara.scanReport.pilot;
 saveClaimTraffic();p=JSON.parse(JSON.stringify(p));spawnLocal(true);fix=world.find(e=>e.freightSearch);
 sal=world.find(e=>e.freightCrew==='guild');nell=world.find(e=>e.freightCrew==='assay');dara=world.find(e=>e.freightCrew==='guard');
 const wreck=world.find(e=>e.walkerWreck&&e.burialSerial===1);flight.pos=fix.pos.slice();focusId=fix.id;flight.notebookCheck=0;updateNotebookSightings();
 const retired=fix.dead&&focusId===wreck.id&&knowsFiveBells(),answers=[sal,nell,dara].map(call),number=p.log.length;call(sal);
 const archive=freightCorrespondence(Object.values(p.notebook).find(e=>e.walkerWreck&&e.name==='Five Bells'));
 const takes=Object.values(freightCrews).flatMap(({speaker,...lines})=>Object.values(lines).map(line=>VoiceBank.clips[VoiceBank.key(line,speaker)]));
 const finalState=JSON.parse(JSON.stringify(p.claimStory));
 `);
 assert.ok(run("!second.freightCrew&&visible&&scan==='Dara Ahn'&&partial.includes('Sal Paredes')&&partial.includes('Dara Ahn')&&!partial.includes('Nell Armitage')&&retired"));
 assert.ok(run("answers.every(([speaker,line])=>Object.values(freightCrews).some(c=>c.speaker===speaker&&c.answer===line))&&archive.includes('close this ledger')&&p.log.length===number&&['guild','assay','guard'].every(k=>finalState[k].answered)"));
 for(const path of run('takes'))assert.ok(path&&fs.existsSync(path),String(path));
});

test('a pilot who already identified Five Bells can tell the family without recreating a search or surrendering the silver',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();const wreck=world.find(e=>e.walkerWreck&&e.burialSerial===1);
 observeContact(wreck,'Visual identification');const cargoBefore=JSON.stringify(p.cargo),credits=p.credits;
 const sal=createClaimTrain(1,0,0,claimRuns[1].center.slice(),true);focusId=sal.id;hail();hail();
 const reply=radio.line,note=freightCorrespondence({claimTrain:true});placeFreightSearch();`);
 assert.ok(run("reply===freightCrews.guild.answer&&p.claimStory.guild.answered&&!p.claimStory.fix&&!world.some(e=>e.freightSearch)&&p.credits===credits&&JSON.stringify(p.cargo)===cargoBefore&&note.includes('Sal Paredes')"));
});

test('the Saffron patrol chart has fifty full cylinders, repeated return legs and two reversible open beats',()=>{
 const run=game();run(`const routes=saffronPatrolRoutes;
 const count=routes.reduce((sum,r)=>sum+r.zones.length,0),visits=routes.reduce((sum,r)=>sum+r.legs.length,0);
 const joins=routes.flatMap(r=>r.legs.slice(1).map((l,i)=>dist(l[0],r.legs[i][1])));
 const loops=routes.filter(r=>r.closed).map(r=>dist(r.legs.at(-1)[1],r.legs[0][0]));
 const bounds=routes.every(r=>r.legs.every(line=>{
  const mid=V.mix(...line,.5),axis=V.unit(V.sub(line[1],line[0]));
  return insideSaffronLeg(line,V.add(mid,[0,749,0]))&&!insideSaffronLeg(line,V.add(mid,[0,751,0]))&&!insideSaffronLeg(line,V.add(line[1],axis));
 }));
 const open=routes.filter(r=>!r.closed).map(r=>r.zones[0][3]).sort((a,b)=>a-b);
 `);
 assert.ok(run('count===50&&visits===52&&routes.length===12&&Math.max(...joins)<151&&Math.max(...loops)<670&&bounds'));
 assert.equal(run('open.join()'),'8329,31354');
});

test('Saffron patrols use fitted fighter hulls, faction-specific magazines and the actual hostile industrial fleets',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();
 const patrol=(key,fleet,place,group)=>{const r=saffronRouteByKey.get(key);return createSaffronPatroller(r,fleet,group+place,group,place,0,false,[31000+place*80,150,21000]);};
 const assay=patrol('kruger2','assay',0,0),miner=patrol('img3','guild',0,10),hunter=patrol('bounty1','hunter',0,20);
 const red=patrol('hessians3','hessian',0,30),wing=patrol('hessians3','hessian',1,30),corsair=patrol('hessians3','corsair',0,40);
 const scans=[assay,miner,hunter,red,wing,corsair].map(e=>{flight.pos=V.add(e.pos,[0,24,-52]);scanShip(e);return [e.scanReport.weapons.length,e.mineStock,e.scanReport.magazines,e.scanReport.destination]});
 const valid=[assay,miner,hunter,red,wing,corsair].every(e=>npcWeaponMounts(e).every(m=>m.index>=0)&&!e.freightCrew&&!e.claimEscort);
 const before=[npcOpponent(assay),npcOpponent(miner),npcOpponent(hunter),npcOpponent(corsair)].map(e=>e?.faction);
 recordAggression(red);
 const kit=e=>npcWeaponMounts(e).map(m=>U.guns[m.index].registry).join('/');
 `);
 assert.ok(run('valid&&scans.every(r=>r[2].length&&r[3].includes("leg 1/"))'));
 assert.equal(run('scans.map(row=>row[0]).join()'),'4,3,6,6,6,6');
 assert.equal(run('scans.map(row=>row[1]).join()'),'20,20,5,20,20,5');
 assert.ok(run(`kit(wing)==='RoterBlitz/Natter Zwei/Natter Zwei/Natter Zwei/Natter Zwei/Natter Zwei'&&kit(red).split('Natterturn').length===4&&kit(corsair).split('Angelito Mk III').length===5`));
 assert.ok(run("before[0]==='Red Hessians'&&before[1]==='Corsairs'&&['Red Hessians','Corsairs'].includes(before[2])&&before[3]&&wing.retaliating&&!assay.retaliating"));
});

test('Saffron patrol pilots reverse at their far endpoint and keep group, fittings, magazines and mine ownership on reload',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.saffronPatrols={next:7,wait:{hessians5:41}};
 const route=saffronRouteByKey.get('hessians5'),line=route.legs[0];
 let red=createSaffronPatroller(route,'hessian',5,5,0,0,false,line[1].slice());
 let wing=createSaffronPatroller(route,'hessian',6,5,1,0,false,V.add(red.pos,[80,0,-110]));
 flySaffronPatrol(red,.06);flySaffronPatrol(wing,.06);
 red.mineStock=12;red.disruptorStock=2;red.fittingHealth={'2':0};red.shield-=42;red.weaponBank={energy:34};red.vel=[11,12,13];
 const mine=Hardware.mine.find(m=>m.id==='mooring');patrolMine(mine,V.add(red.pos,[0,12,0]),[0,0,4],16,3,5,'saffron');
 const pos=red.pos.slice();saveSaffronPatrols();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 red=world.find(e=>e.patrolSlot===5);wing=world.find(e=>e.patrolSlot===6);const restoredMine=world.find(e=>e.saffronMine);
 `);
 assert.ok(run('red.patrolReverse&&wing.patrolReverse&&red.patrolGroup===wing.patrolGroup&&red.patrolPlace===0&&red.patrolLeg===0&&dist(pos,red.pos)<.001'));
 assert.ok(run("red.mineStock===12&&red.disruptorStock===2&&red.fittingHealth['2']===0&&red.weaponBank.energy===34&&red.shield===red.maxShield-42&&red.vel.join()==='11,12,13'&&restoredMine.ownerId===red.id&&p.saffronPatrols.wait.hessians5===41"));
});

test('Saffron patrols draw either faction on the shared circuit, observe the patrol population limit and shoot their rivals',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;p.rep['Red Hessians']=60;spawnLocal();enterFlight();
 const mixed=saffronRouteByKey.get('hessians3'),state=p.saffronPatrols={next:0,wait:{}},base=[-12000,1800,5000];
 flight.pos=V.mix(...mixed.legs[0],.5);const savedRandom=Math.random;
 const pick=roll=>{Math.random=()=>roll;spawnSaffronPatrol(mixed,0,state,[]);const group=world.filter(e=>e.saffronPatrol&&!e.dead);
  const fleet=group[0]?.patrolFleet,count=group.length;spawnSaffronPatrol(mixed,0,state,group);
  const unchanged=world.filter(e=>e.saffronPatrol&&!e.dead).length===count;group.forEach(e=>e.dead=true);return [fleet,count,unchanged]};
 const groups=[pick(.12),pick(.84)];Math.random=savedRandom;
 flight.pos=V.add(base,[500,100,0]);flight.throttle=0;
 const red=createSaffronPatroller(saffronRouteByKey.get('hessians5'),'hessian',50,50,0,0,false,base.slice());
 const blue=createSaffronPatroller(saffronRouteByKey.get('kruger2'),'assay',51,51,0,0,false,V.add(base,[0,0,340]));
 red.yaw=0;blue.yaw=Math.PI;red.pitch=blue.pitch=0;red.vel=blue.vel=[0,0,0];
 const before=blue.shield,mounts=new Set();
 for(let t=0;t<400&&blue.shield>=before;t++){updateFlight(.05);for(const b of bolts)if(b.source===red.id)mounts.add(b.mount);}
 const hit=blue.shield<before;blue.dead=true;p.rep['Red Hessians']=-65;
 flight.pos=V.add(red.pos,V.mul(V.basis(red.yaw,red.pitch)[2],200));flight.vel=[0,0,0];const pilotShield=p.shield;
 for(let t=0;t<500&&p.shield>=pilotShield;t++)updateFlight(.05);
 `);
 assert.equal(run('JSON.stringify(groups)'),JSON.stringify([['corsair',3,true],['hessian',4,true]]));
 assert.ok(run('hit&&mounts.size>0&&p.shield<pilotShield'));
});

test('dosimeter measures actual shielded hull loss per minute at different flight rates',()=>{
 const run=game();
 for(const hz of [30,60,144]){
  for(const charge of [0,.5,1]){
   const result=run(`(()=>{
    world=[];hazardZones=[{name:'Test belt',kind:'radiation',r:4000,pos:[0,0,0],dose:2.64}];
    flight.pos=[0,0,0];p.hull=maxHull();p.shield=maxShield()*${charge};
    const start=p.hull,reading=radiationReading(environmentAt(flight.pos));
    for(let i=0;i<${hz};i++)updateEnvironment(1/${hz});
    return [start-p.hull,reading.loss,reading.band,radiationRate(reading.loss)];
   })()`);
   assert.ok(Math.abs(result[0]-2.64*(1-.45*charge))<1e-8);
   assert.ok(Math.abs(result[1]-result[0])<1e-8);assert.equal(result[2],2);
   assert.equal(result[3],String(Math.round(result[0]*60)));
  }
 }
});

test('radiation caution rearms at stronger fields and independently of a shield alarm',()=>{
 const run=game();run(`
 p.system='Omega-11';spawnLocal();world=[];
 const tone=[];sound=name=>tone.push(name);const messages=[];notify=s=>messages.push(s);
 const visit=(dose,extra={})=>{environment={radiation:dose,labels:[],...extra};radiationAlarm(radiationReading());return cockpitLamps()[2]};
 visit(.18);pressCockpitLamp('caution');const first=flight.cautionAcknowledged;
 visit(.18);const held=flight.cautionAcknowledged;
 visit(2.64);const hotter=!flight.cautionAcknowledged;
 pressCockpitLamp('caution');p.shield=0;cockpitLamps();const low=!flight.cautionAcknowledged;
 pressCockpitLamp('caution');visit(.00012,{radiationShadow:true});const sheltered=flight.cautionAcknowledged;
 const shadow=radiationReport(radiationReading());p.shield=maxShield();const clear=!visit(0)&&!flight.cautionAcknowledged;
 visit(.18);const renewed=!flight.cautionAcknowledged;visit(0,{stellarDamage:10000});const lethal=radiationReading();
 `);
 assert.ok(run('first&&held&&hotter&&low&&sheltered&&clear&&renewed'));
 assert.equal(run('shadow'),'PLANET SHADOW · <0.1 hull/min');
 assert.equal(run('lethal.band===3&&lethal.loss===10000&&lethal.label==="STELLAR HEAT"'),true);
 assert.equal(run('tone.length'),3);assert.ok(run('messages.some(s=>s.includes("Shields low"))'));
});

test('Rift-11 excavator cuts the actual rotated lava face and keeps its shift and assay story on reload',()=>{
 const run=game(true);run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const rig=world.find(e=>e.furnaceMiner),face=getE(rig.walkerFaceId),basis=V.basis(rig.yaw);
 const errors=rig.cutterSeats.map((seat,i)=>{
  const t=(40.5-rig.walkerRig*.31-i*.42)/.16,arm=walkerArms(rig,t,basis)[i];
  const axis=V.unit(V.sub(arm.tip,arm.root)),hit=orientedMeshContact(asteroidMesh(face),face.pos,asteroidBasis(face),face.scale,arm.root,axis,200);
  return Math.abs(dist(arm.root,arm.tip)-hit.distance);
 });
 flight.pos=V.add(rig.pos,[0,90,45]);updateEnvironment(2);const phase=miningClock(rig);
 focusId=rig.id;scanTarget();const report=rig.scanReport,record=Object.values(p.notebook).find(e=>e.name===rig.name);
 hailWalkerRig(rig);const first=radio.line;hailWalkerRig(rig);const second=radio.line;
 const before=walkerArms(rig,phase,basis)[0].joint;
 angerWalkerRig(rig);save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');
 const next=world.find(e=>e.furnaceMiner),after=walkerArms(next,miningClock(next),basis)[0].joint;
 `);
 assert.ok(run('errors.length===2&&errors.every(n=>n<.01)'));
 assert.ok(run('report.weapons.length===10&&report.activity.includes("Diamond")&&record.furnaceMiner'));
 assert.ok(run('first===furnaceShiftRadio.diamond&&second===furnaceShiftRadio.lead&&p.walkerHails[next.name]===2&&p.walkerLeads[next.name]&&next.retaliating'));
 assert.ok(run('dist(before,after)<1e-8&&miningClock(next)===2'));
 assert.ok(run("Object.entries(furnaceShiftRadio).every(([k,line])=>k==='speaker'||VoiceBank.clips[VoiceBank.key(line,furnaceShiftRadio.speaker)])"));
});
test('the station screen protects the launch corridor and both Rift-11 planetary volumes clear the registered flying sites',()=>{
 const run=game();run(`p.system='Omega-11';p.port='Solarius Station';spawnLocal();const port=laneRoutePort(p.port),b=berthFrame(port);
 const inside=radiationReading(environmentAt(flight.pos)),outside=radiationReading(environmentAt(V.add(b.exit,V.mul(b.axis,700))));
 const worlds=world.filter(e=>e.kind==='planet'),sites=world.filter(e=>!worlds.includes(e)&&['wreck','traffic','gate','hole','station'].includes(e.kind));
 const radius=worlds.every(planet=>sites.every(e=>dist(planet.pos,e.pos)>planet.r+e.r));`);
 assert.ok(run('inside.loss===0&&inside.label==="LAUNCH SCREEN"&&outside.loss>0'));
 assert.ok(run('worlds.length===2&&dist(worlds[0].pos,worlds[1].pos)>worlds[0].r+worlds[1].r&&radius'));
});

test('three independent Rift-11 fragment watches share accurate firing, collision and notebook geometry',()=>{
 const run=game();run(`p.system='Omega-11';p.port=null;p.rep['Red Hessians']=25;spawnLocal();enterFlight();
 const guards=world.filter(e=>e.furnaceWatch),results=guards.map(e=>{
  const fort=Landmarks.furnaceWatch(e.furnaceWatch),b=V.basis(e.yaw),seat=defenseMount(e,0);
  const hit=weaponRayContact(V.add(seat.anchor,[0,18,0]),[0,-1,0],e,30);
  const safe=!isHostile(e);focusId=e.id;flight.pos=V.add(seat.anchor,[0,125,0]);scanTarget();hail();maneuver('formation',e);
  const clear=shelfCanTrain(e,seat.anchor,[0,1,0]),blocked=!shelfCanTrain(e,seat.anchor,[0,-1,0]);
  return {name:e.name,x:e.pos,angle:e.yaw,safe,clear,blocked,hit:hit?.distance,count:e.scanReport.weapons.length,
   rate:e.scanReport.weapons[0].rate,range:e.scanReport.weapons[0].range,call:radio.line,auto:flight.auto};
 });
 const shapes=guards.map(e=>contactTree(Landmarks.furnaceWatch(e.furnaceWatch).skin).radius);
 p.rep['Red Hessians']=-70;world=guards.slice();const fort=guards[0],base=defenseMount(fort,0);
 flight.pos=V.add(base.anchor,[0,250,0]);flight.vel=[0,0,0];const shots=[];
 for(let j=0;j<190;j++){simTime+=.02;const prev=bolts.length;updateDefenseBattery(fort,flight,.02);if(bolts.length>prev)shots.push(simTime);}
 const samples=bolts.map(b=>[b.mount,b.ttl,V.len(b.vel),b.damage]);
 const speedTest=trackBatteryAxis([0,0,1],[1,0,0],V.basis(),.1,Math.PI/2);
 `);
 assert.ok(run('results.length===3&&results.every((r,i)=>r.safe&&r.clear&&r.blocked&&r.hit>=0&&r.hit<22&&r.auto==null&&r.count===1&&r.rate===2&&r.range===1100&&r.call===furnaceWatchPosts[i].call&&dist(r.x,furnacePoint(furnaceWatchPosts[i].fix))<1e-8)'));
 assert.equal(run('new Set(shapes).size'),3);assert.equal(run('Object.values(p.notebook).filter(e=>e.furnaceWatch).length'),3);
 assert.ok(run('shots.length>=4&&shots.slice(1).every((t,i)=>t-shots[i]>=.5-1e-8&&t-shots[i]<.53)'));
 assert.ok(run("samples.every(([m,ttl,v,d])=>m==='t0'&&Math.abs(ttl-.9)<1e-8&&Math.abs(v-1222.2)<1e-6&&d===13.18)"));
 assert.ok(run('Math.abs(Math.acos(speedTest[2])-Math.PI*.05)<1e-8'));
});
test('destroying one fragment watch leaves the other crews on station through export and reload',()=>{
 const run=game(true);run(`p.system='Omega-11';p.port=null;p.rep['Red Hessians']=35;spawnLocal();enterFlight();
 const [first,second,third]=world.filter(e=>e.furnaceWatch);
 hurt(first,45,0,'kinetic');hurt(second,1e6,0,'kinetic');
 const before=first.health;save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');
 const guards=world.filter(e=>e.furnaceWatch);
 `);
 assert.ok(run('guards.length===2&&guards.find(e=>e.name===first.name).health===before&&!guards.some(e=>e.name===second.name)&&guards.find(e=>e.name===third.name).health===third.maxHealth'));
});
// Literal fixes and headings from the pinned charts, with each loadout's gun count and
// armour multiplier. An anchored group keeps its surveyed offsets from the named ports.
const surveyedPickets={
 'Omega-5':[
  ['Silent Front west picket','Corsairs',2,7.698679,[['Cadiz Base',[-7861,0,10585]],['Ronneburg Base',[11560,0,-4979]]],
   [[1654,0,13695,0],[-1001,0,11669,0],[-2908,0,10107,0],[-4317,0,8151,0],[-5523,0,5803,0],[-6561,0,3609,0],[-6116,0,4735,0],[-6877,0,2643,0],[-5004,0,7048,0],[-3673,0,9270,0],[-2080,0,10922,0],[256,0,12733,0]]],
  ['Silent Front east picket','Red Hessians',2,7.698679,[['Cadiz Base',[-7861,0,10585]],['Ronneburg Base',[11560,0,-4979]]],
   [[7111,0,-1601,0],[5620,0,-3360,0],[3962,0,-5512,0],[8904,0,308,0],[10895,0,2786,0],[12545,0,4858,0],[13616,0,6001,0],[11712,0,3691,0],[9838,0,1381,0],[7904,0,-747,0],[6298,0,-2632,0],[4751,0,-4425,0],[3026,0,-6006,0]]]],
 'Omicron Alpha':[
  ['Driftside watch','Outcasts',1,14.426456,null,[[-29430,0,11120,45],[-28953,0,11733,0]]],
  ['Duskside watch','Outcasts',1,14.426456,null,[[28604,0,2382,130],[28583,0,3126,-140]]]],
 'Omicron Gamma':[
  ['Lanternside watch','Corsairs',2,14.426456,[['hole:Omicron Theta',[-3886,0,-29147]]],[[-4236,0,-28478,-40],[-3390,0,-28527,40]]],
  ['Ochre watch','Corsairs',2,14.426456,[['hole:Omega-41',[-23445,0,8177]]],[[-22920,0,7846,0],[-22863,0,8481,0]]]]
};
test('frontier pickets stand at their surveyed fixes with the charted owner, hull, gun count and gun figures',()=>{
 const run=game();
 for(const [system,groups] of Object.entries(surveyedPickets)){
  run(`p=newPilot('free');p.system=${JSON.stringify(system)};p.port=null;spawnLocal();enterFlight();`);
  assert.equal(run('world.filter(e=>e.picket).length'),groups.reduce((n,g)=>n+g[5].length,0),system);
  for(const [prefix,faction,guns,armor,anchor,fixes] of groups){
   const shift=anchor?JSON.parse(run(`JSON.stringify((()=>{const ports=${JSON.stringify(anchor)}.map(([name])=>laneRoutePort(name).pos);
    return [0,1,2].map(i=>ports.reduce((s,q)=>s+q[i],0)/ports.length)})())`)).map((n,i)=>n-anchor.reduce((s,[,fix])=>s+fix[i],0)/anchor.length):[0,0,0];
   for(const [i,[x,y,z,yaw]] of fixes.entries()){
    const got=JSON.parse(run(`(()=>{const e=world.find(e=>e.name===${JSON.stringify(prefix+' '+(i+1))});if(!e)return 'null';
     const want=${JSON.stringify([x+shift[0],y+shift[1],z+shift[2]])},body=world.find(b=>b.kind==='planet'&&dist(b.pos,want)<b.r+132);
     focusId=e.id;flight.pos=V.add(e.pos,[0,125,0]);scanTarget();
     return JSON.stringify({off:dist(e.pos,want),lifted:!!body,surface:body?dist(e.pos,body.pos)-body.r:null,yaw:Math.round(e.yaw*180/Math.PI),faction:e.faction,hull:e.maxHealth,health:e.health,shield:e.shield,
      guns:defenseGunCount(e),report:e.scanReport.weapons.map(w=>[w.rate,w.range]),role:e.scanReport.role,
      clear:world.every(o=>o===e||!['planet','station','rock','gate','hole','wreck'].includes(o.kind)||dist(o.pos,e.pos)>o.r+e.r),note:notebookNote(Object.values(p.notebook).find(n=>n.name===e.name))})})()`));
    assert.ok(got,prefix+' '+(i+1));
    if(got.lifted)assert.ok(got.off<200&&Math.abs(got.surface-132)<1e-6,prefix+' '+(i+1)+' lifted '+got.off);
    else assert.ok(got.off<1e-6,prefix+' '+(i+1)+' is '+got.off+' m from its fix');
    assert.deepEqual([got.yaw,got.faction,got.guns,got.report,got.shield,got.clear],[yaw,faction,guns,Array(guns).fill([2,1100]),0,true],prefix+' '+(i+1));
    assert.ok(Math.abs(got.hull-1600*armor/10)<1e-9&&got.health===got.hull,prefix+' hull '+got.hull);
    assert.equal(got.role,guns===1?'Armed rock watch':'Armed rock picket');assert.match(got.note,guns===1?/One gun collar/:/Two gun collars/);
   }
  }
 }
 // Both pairs now clear Crete on the surveyed chart. Retain the earlier
 // surface lift on an airborne save until the pilot makes a clean return.
 run(`const liftedPosts=()=>world.filter(e=>e.picket&&world.some(b=>b.kind==='planet'&&Math.abs(dist(b.pos,e.pos)-b.r-132)<1e-6)).map(e=>e.name).join();
  const thetaOffset=()=>V.sub(world.find(e=>e.name==='Lanternside watch 1').pos,laneRoutePort('hole:Omicron Theta').pos);
  p.system='Omicron Gamma';spawnLocal();`);
 assert.equal(run('liftedPosts()'),'');
 assert.deepEqual(Array.from(run('thetaOffset()')),[-350,0,669]);
 run(`delete p.jumpHoleSurveys;p.port=null;p.loc={pos:[2000,300,6000]};spawnLocal(true);`);
 assert.equal(run('liftedPosts()'),''); // The enlarged globe is already below this traffic plane.
 run(`delete p.gammaOrbitSurvey;delete p.planetRingSurvey;spawnLocal(true);`);
 assert.equal(run('liftedPosts()'),'Ochre watch 2');
 assert.ok(run('dist(thetaOffset(),[-350,0,669])<1e-6'));
 run(`p.port='Tripoli Shipyard';p.loc=null;spawnLocal();`);
 assert.equal(run('liftedPosts()'),'');assert.deepEqual(Array.from(run('thetaOffset()')),[-350,0,669]);
 // Hollow Dusk's two fold watches carry the same grade-seventeen hull at their charted fixes.
 run(`p=newPilot('free');p.system='Omicron Beta';p.port=null;spawnLocal();enterFlight();`);
 assert.deepEqual(JSON.parse(run(`JSON.stringify(world.filter(e=>e.shelfBattery).map(e=>[e.name,e.pos,defenseGunCount(e),Math.round(e.maxHealth*1e6)/1e6]))`)),
  [['North fold watch',[614,0,-13363],2,2308.23296],['South fold watch',[2381,0,13005],2,2308.23296]]);
});
test('a hostile picket fires each gun on the half second at 1,222 m/s and a destroyed one stays down through reload',()=>{
 const run=game(true);
 for(const [system,name,guns] of [['Omicron Alpha','Driftside watch 1',1],['Omega-5','Silent Front east picket 4',2],['Omicron Gamma','Lanternside watch 1',2]]){
  run(`p=newPilot('free');p.system=${JSON.stringify(system)};p.port=null;spawnLocal();enterFlight();
  var post=world.find(e=>e.name===${JSON.stringify(name)}),mate=world.find(e=>e.picket&&e!==post),others=world.filter(e=>e.picket).length;
  p.rep[post.faction]=25;var calm=!isHostile(post);p.rep[post.faction]=-70;var angry=isHostile(post);
  world=[post,mate];var seat=defenseMount(post,0);flight.pos=V.add(seat.anchor,[0,250,0]);flight.vel=[0,0,0];bolts=[];var shots={};
  for(let j=0;j<190;j++){simTime+=.02;const prev=bolts.length;updateDefenseBattery(post,flight,.02);for(const b of bolts.slice(prev))(shots[b.mount]??=[]).push(simTime)}
  var samples=bolts.map(b=>[b.ttl,V.len(b.vel),b.damage]);
  flight.pos=V.add(seat.anchor,[0,1400,0]);bolts=[];post.batteryReload=[0,0];for(let j=0;j<60;j++){simTime+=.02;updateDefenseBattery(post,flight,.02)}var far=bolts.length;
  spawnLocal();post=world.find(e=>e.name===${JSON.stringify(name)});mate=world.find(e=>e.picket&&e!==post);
  hurt(mate,45,0,'kinetic');hurt(post,1e6,0,'kinetic');var worn=mate.health,mateName=mate.name;
  save();var stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');
  var after=world.filter(e=>e.picket);`);
  assert.ok(run('calm&&angry'),name);
  assert.equal(run('Object.keys(shots).sort().join()'),guns===1?'t0':'t0,t1',name);
  assert.ok(run('Object.values(shots).every(times=>times.length>=4&&times.slice(1).every((t,i)=>t-times[i]>=.5-1e-8&&t-times[i]<.53))'),name+' refire');
  assert.ok(run('samples.length>0&&samples.every(([ttl,v,d])=>Math.abs(ttl-.9)<1e-8&&Math.abs(v-1222.2)<1e-6&&d===13.18)'),name+' rounds');
  assert.equal(run('far'),0,name+' fired beyond 1,100 m');
  assert.ok(run(`after.length===others-1&&!after.some(e=>e.name===${JSON.stringify(name)})&&after.find(e=>e.name===mateName).health===worn&&worn<after.find(e=>e.name===mateName).maxHealth`),name+' reload');
 }
 // A story flight and an unsurveyed chart keep the earlier sky.
 run(`p=newPilot('free');p.system='Omicron Alpha';delete p.dawnBurialChart;p.loc={pos:[0,0,0]};p.port=null;spawnLocal(true);var plain=world.filter(e=>e.picket).length+(p.dawnBurialChart?1:0);
 p=newPilot('free');p.system='Omega-5';p.port=null;p.mission={source:'story',index:0,step:0,n:0,system:'Omega-5',def:{title:'Held',reward:0,steps:[{kind:'scan',count:1,text:'Hold'}]}};
 world=[];placeFrontierBatteries();var story=world.length;`);
 assert.equal(run('plain+story'),0);
});

test('fragment watch shutters seal on an approaching enemy and uncover the quarters after it clears the post',()=>{
 const run=game();run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const e=world.find(q=>q.furnaceWatch===1),b=V.basis(e.yaw);world=[e];p.rep['Red Hessians']=-70;
 flight.pos=V.add(e.pos,[0,400,0]);e.fire=99;
 function shutterHeight(){
  let height;visitFurnaceWatch(e,{mesh:(key,build,pos)=>{if(key.endsWith(' shutters'))height=pos[1]}},b,simTime);
  return height;
 }
 const open=shutterHeight();for(let i=0;i<25;i++)updateLocalWorld(.02);const moving=shutterHeight();
 for(let i=0;i<60;i++)updateLocalWorld(.02);const closed=shutterHeight();
 flight.pos=V.add(e.pos,[0,2200,0]);for(let i=0;i<90;i++)updateLocalWorld(.02);
 const again=shutterHeight();`);
 assert.ok(run('open>moving&&moving>closed&&Math.abs(open-closed-2.3)<1e-7&&open===again'));
});

test('Rift-11 charts all thirteen combat paths with original translated cylinders and repeated traversals',()=>{
 const run=game();run(`const routes=furnaceRoutes,visits=routes.flatMap(r=>r.legs);
 const joins=routes.flatMap(r=>r.legs.slice(1).map((line,i)=>dist(line[0],r.legs[i][1])));
 const loops=routes.filter(r=>r.closed).map(r=>dist(r.legs.at(-1)[1],r.legs[0][0]));
 const source=routes.find(r=>r.key==='bw04/bounty2'),start=source.legs[0],end=source.legs.at(-1);
 const mid=V.mix(...start,.5),open=routes.filter(r=>!r.closed).map(r=>r.key);
 `);
 assert.equal(run('routes.length'),13);assert.equal(run('visits.length'),55);
 assert.equal(run('routes.reduce((sum,r)=>sum+r.zones.length,0)'),51);
 assert.ok(run('dist(mid,furnacePoint([-16875,0,-13368]))<.001&&Math.abs(dist(...start)-5988)<.001'));
 assert.ok(run('dist(start[0],end[1])<.001&&dist(start[1],end[0])<.001&&Math.max(...joins)<151&&Math.max(...loops)<750'));
 assert.equal(run('open.join()'),'bw04/hessians8,bw04/daumann2');
 assert.ok(run('insideSaffronLeg(start,V.add(mid,[0,749,0]))&&!insideSaffronLeg(start,V.add(mid,[0,751,0]))'));
});

test('Rift-11 leaders and wings fly and expose their own fitted hull, turret and magazines on scan',()=>{
 const run=game();run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const pilot=(fleet,place)=>{const route=furnaceRoutes.find(r=>r.fleet===fleet);
  return createSaffronPatroller(route,fleet,place,0,place,0,false,V.mix(...route.legs[0],.5))};
 const crews=['hunter','hessian','corsair','furnace'].flatMap(fleet=>[pilot(fleet,0),pilot(fleet,1)]);
 const hulls=crews.map(e=>U.ships[e.hullIndex].registry),kits=crews.map(e=>npcWeaponMounts(e).map(m=>U.guns[m.index].registry));
 const scans=crews.map(e=>{flight.pos=V.add(e.pos,[0,30,20]);scanShip(e);return e.scanReport});
 const company=crews.at(-2),wing=crews.at(-1);`);
 assert.equal(run('hulls.join()'),'Hammerhead,Barracuda,Stiletto,Stiletto,Centurion,Centurion,Falcon,Hawk');
 assert.equal(run('kits[0].join()'),'Reaver Mk I,Reaver Mk I,Winchester Mk II,Winchester Mk II,Reaver Mk I,Reaver Mk I,Gunslinger Mk I Turret');
 assert.ok(run("kits[1].at(-1)==='Gunslinger Mk I Turret'&&kits[2].at(-1)==='Natter Turret'&&kits[2].join()===kits[3].join()&&kits[4].at(-1)==='Angelito Mk I Turret'"));
 assert.ok(run("scans.every((s,i)=>s.weapons.length===kits[i].length&&s.destination.includes('leg 1/'))&&company.disruptorStock===0&&company.disruptorIndex===null&&wing.disruptorStock===5"));
 assert.equal(run('kits[6].join()'),'Heavy Flashpoint,Heavy Flashpoint,Heavy Flashpoint,Heavy Flashpoint,Adv. Flashpoint');
});

test('Rift-11 patrol encounters respect local capacity and survive export in their own system only',()=>{
 const run=game(true);run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const r=furnaceRouteByKey.get('bw04/bounty2');flight.pos=V.mix(...r.legs[0],.57);
 const rand=Math.random;Math.random=()=>.1;const state=p.saffronPatrols={system:p.system,next:0,wait:{}};
 updateSaffronPatrols(.1);const wait=state.wait[r.key],before=world.filter(e=>e.saffronPatrol).length;
 spawnSaffronPatrol(r,0,state,[{saffronPatrol:'bw04/corsairs1'},{saffronPatrol:'bw04/corsairs1'}]);
 const group=world.filter(e=>e.saffronPatrol),lead=group[0];spawnSaffronPatrol(r,0,state,group);
 Math.random=rand;lead.cmStock=7;lead.mineStock=2;lead.disruptorStock=1;lead.fittingHealth={t0:0};
 flight.pos=V.add(lead.pos,[30,20,10]);focusId=lead.id;scanShip(lead);maneuver('formation',lead);save();
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');const restored=world.find(e=>e.patrolSlot===lead.patrolSlot);
 const followed=flight.auto===restored.id&&flight.autoMode==='formation';p.system='Omega-7';p.port=null;spawnLocal(true);
 `);
 assert.ok(run('wait>89&&before===0&&group.length===2&&state.next===2&&restored.scanned&&followed'));
 assert.ok(run("restored.cmStock===7&&restored.mineStock===2&&restored.disruptorStock===1&&!npcWeaponMounts(restored).some(m=>m.turret)&&!p.saffronPatrols&&!world.some(e=>e.saffronPatrol)"));
});

test('the five Rift-11 packet runs connect the outlaw base to five distinct folds through ten trade cylinders',()=>{
 const run=game();run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const paths=localPacketRoutes(),hub=laneRoutePort('Freital Base');
 const result=paths.map(route=>{const lines=route.segments,fold=laneRoutePort(route.fold);
  const adj=lines.slice(1).map((line,i)=>dist(lines[i][1],line[0]));
  const goods=Array.from({length:70},(_,slot)=>Object.keys(walkerPacketManifest(slot,true,route))[0]);
  return [route.fold,lines.length,dist(hub.pos,lines[0][0]),dist(fold.pos,lines.at(-1)[1]),Math.max(0,...adj),goods];
 });`);
 assert.equal(run('new Set(result.map(r=>r[0])).size'),5);assert.equal(run('result.map(r=>r[1]).join()'),'1,1,1,3,4');
 assert.ok(run("result.every(r=>r[2]<450&&r[3]<500&&r[4]<160&&r[5].every(g=>walkerPacketGoods.includes(g)&&CommodityMarkets.stock('Omega-11','Freital Base').includes(g)))"));
});

test('a Rift-11 trader exchanges physical cargo, releases formation and crosses perpendicular to the fold after a save',()=>{
 const run=game(true);run(`p.system='Omega-11';p.port=null;p.rep['Red Hessians']=65;spawnLocal();enterFlight();
 const route=furnacePackets[1],hub=laneRoutePort(route.hub),fold=laneRoutePort(route.fold),bay=berthFrame(hub);
 p.walkerTraffic={system:p.system,next:9,wait:{}};
 let e=walkerPacket(route,8,bay.exit.slice(),-1,false),docked=false;
 const stock=JSON.stringify(e.cargo);flight.pos=V.add(e.pos,[45,6,-32]);scanShip(e);maneuver('formation',e);save();
 let data=JSON.stringify(p);readStore=()=>JSON.parse(data);startPilot('free');e=world.find(q=>q.packetSlot===8);
 const follow=flight.auto===e.id&&e.scanned&&JSON.stringify(e.cargo)===stock&&e.scanReport.weapons.length===7;
 for(let i=0;i<1700&&!e.packetOutbound;i++){if(!updateNpcPort(e,.08))flyWalkerPacket(e,.08);if(e.docked)docked=true}
 const cleared=flight.auto!==e.id,outgoingName=Object.keys(e.cargo)[0];
 for(let i=0;i<6500&&!e.packetPassage;i++)flyWalkerPacket(e,.12);
 // The tick that enters the capture cone already advances the one-second alignment.
 const halfway=e.packetPassage&&Math.abs(e.packetPassage.align-.88)<1e-8;
 flyWalkerPacket(e,.2);save();data=JSON.stringify(p);startPilot('free');e=world.find(q=>q.packetSlot===8);
 const remaining=e.packetPassage?.align;for(let i=0;i<200&&!e.dead;i++)flyWalkerPacket(e,.05);
 const gate=laneRoutePort(route.fold),axis=V.basis(gate.yaw,gate.pitch,gate.roll)[2],face=V.basis(e.yaw,e.pitch)[2];
 const offset=V.sub(e.pos,gate.pos),aligned=Math.abs(V.dot(axis,face))>.99999&&V.len(V.cross(offset,axis))<.001;
 `);
 assert.ok(run("follow&&docked&&cleared&&halfway&&Math.abs(remaining-.68)<1e-8&&e.dead&&aligned&&Math.abs(V.len(offset)-25)<.001&&CommodityMarkets.stock('Omega-11','Freital Base').includes(outgoingName)"));
});

test('Diamond dispatch uses three original trade cylinders, two receiving bays and both registered mooring classes',()=>{
 const run=game();run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const route=diamondDispatch,lines=route.legs,port=laneRoutePort(route.port),gate=laneRoutePort('gate:Stuttgart');
 const spec=saffronHarbors[port.saffronTerminal-1],bayA=saffronBayFrame(port,0),bayB=saffronBayFrame(port,1);
 const stock=CommodityMarkets.stock(p.system,port.name);
 const at=V.mix(...lines[1],.5);flight.pos=at.slice();const rand=Math.random;Math.random=()=>.1;
 const state=p.claimTraffic={system:p.system,next:0,wait:{}};spawnClaimFormation(diamondRun,state,4,false,1);const blocked=state.next===0;
 spawnClaimFormation(diamondRun,state,0,false,1);Math.random=rand;
 const train=world.find(e=>e.claimTrain),escort=world.find(e=>e.claimEscort);
 const points=route.legs.map(line=>insideSaffronLeg(line,V.mix(...line,.5)));`);
 assert.ok(run("spec===diamondHarbor&&spec.berths.length===2&&spec.moors.map(m=>m.type).join()==='medium,large'&&V.dot(bayA.axis,bayB.axis)<-.9999"));
 assert.ok(run('dist(port.pos,lines[0][0])<500&&dist(gate.pos,lines[2][1])<1000&&points.every(Boolean)&&lines.length===3'));
 assert.ok(run("stock.join()==='Diamonds'&&blocked&&train.claimLeg===1&&train.largeTrain&&!escort&&U.ships[train.hullIndex]&&train.faction==='Daumann Heavy Construction'"));
});

test('the long train adds a third pair of full-size pods, extended drive mounts and four navigation lights',()=>{
 const run=game();run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const port=laneRoutePort(diamondDispatch.port),a=createClaimTrain(diamondRun,1,1,[400,0,0],true,false,false),
 b=createClaimTrain(diamondRun,2,2,[400,0,200],true,false,true),armor=createClaimTrain(diamondRun,3,3,[400,100,0],true,true);
 const hulls=[a,b].map(e=>shipMesh(e.model)),bounds=hulls.map(m=>contactTree(m));
 const driver=createClaimEscort(diamondRun,4,2,[400,60,0],0,true),cadet=createClaimEscort(diamondRun,5,2,[450,60,0],1,false);
 const scan=[a,b,armor,driver,cadet].map(e=>{flight.pos=V.add(e.pos,[0,36,40]);scanShip(e);return e.scanReport});
 for(const e of [a,b])observeContact(e,'Visual identification');
 const logs=Object.values(p.notebook).filter(e=>e.claimTrain&&e.claimRoute===diamondRun&&!e.claimArmored);
 const frame=claimFreightFrame(port,0,b),seat=freightSocket(b);
 const expected=mountToWorld([0,0,seat.reach],frame.inside,V.basis(Math.atan2(-frame.axis[0],-frame.axis[2])),1);`);
 assert.equal(run('hulls.map(h=>h.podSeats.length).join()'),'4,6');assert.equal(run('hulls.map(h=>h.runningLights.length).join()'),'15,19');
 assert.ok(run('bounds[1].lo[2]<bounds[0].lo[2]-1.1&&hulls[1].exhaust.every(e=>e.z< -3)&&dist(expected,frame.mouth)<2&&logs.length===2'));
 assert.ok(run("scan.map(s=>s.weapons.length).join()==='6,6,9,5,4'&&U.ships[driver.hullIndex].registry==='Falcon'&&U.ships[cadet.hullIndex].registry==='Hawk'"));
});

test('diamond freight preserves a partial transfer and the actual train type on export',()=>{
 const run=game(true);run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const port=laneRoutePort(diamondDispatch.port),state=p.claimTraffic={system:p.system,next:7,wait:{4:18}};
 const train=createClaimTrain(diamondRun,6,6,[640,35,0],true,false,true),b=claimFreightFrame(port,0,train);
 train.pos=b.exit.slice();train.claimLeg=-1;flyClaimTrain(train,.1);
 for(let i=0;i<300&&!(train.claimVisit?.phase==='load'&&train.claimVisit.age>2);i++)flyClaimTrain(train,.12);
 const partial=train.cargo.Diamonds,age=train.claimVisit.age,goal=train.claimVisit.outgoing.quantity;
 save();const data=JSON.stringify(p);readStore=()=>JSON.parse(data);startPilot('free');const fresh=world.find(e=>e.haulSlot===6);
 const exact=fresh.claimLeg===-1&&fresh.largeTrain&&Models.names[fresh.model]==='Large Train'&&fresh.claimVisit.age===age&&fresh.cargo.Diamonds===partial;
 for(let i=0;i<300&&!fresh.haulTrip;i++)flyClaimTrain(fresh,.12);
 const departed=fresh.haulTrip===1&&fresh.claimLeg===0&&!fresh.toFace&&fresh.cargo.Diamonds===goal;
 p.system='Omega-7';spawnLocal(true);`);
 assert.ok(run('partial>0&&partial<goal&&exact&&departed&&!p.claimTraffic&&!world.some(e=>e.claimTrain)'));
});

test('each diamond freight type flies three inbound cylinders, trades its hold at Solarius and leaves through the gate',()=>{
 for(const [armored,large,inbound] of [[false,true,'Pharmaceuticals'],[false,false,'Pharmaceuticals'],[true,false,'Mining Machinery']]){
  const run=game();run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
  const gate=laneRoutePort('gate:Stuttgart');p.claimTraffic={system:p.system,next:1,wait:{}};
  const hauler=createClaimTrain(diamondRun,0,0,V.mix(...diamondDispatch.legs[2],.9),true,${armored},${large});hauler.claimLeg=2;
  const arrived={...hauler.cargo},phases=[];let clear=Infinity,stalled=0,longest=0,left=null,last=hauler.pos.slice(),time=0;
  for(let i=0;i<4000&&!hauler.dead;i++){
   worldClock+=.12;time+=.12;flyClaimTrain(hauler,.12);flight.pos=V.add(hauler.pos,[0,300,0]);
   clear=Math.min(clear,dist(hauler.pos,furnaceSun.lethalCenter)-furnaceSun.lethalRadius);
   const phase=hauler.claimVisit?hauler.claimVisit.phase:hauler.claimPassage?'gate':'leg '+hauler.claimLeg+(hauler.toFace?' in':' out');
   if(phase!==phases.at(-1))phases.push(phase);
   stalled=dist(hauler.pos,last)<.01&&!hauler.claimVisit?stalled+.12:0;longest=Math.max(longest,stalled);last=hauler.pos.slice();
   if(hauler.haulTrip&&!left)left={...hauler.cargo};
  }`);
  assert.equal(run('phases.join()'),'leg 2 in,leg 1 in,leg 0 in,leg -1 in,dock,unload,load,release,leg 0 out,leg 1 out,leg 2 out,leg 3 out,gate');
  assert.ok(run(`hauler.dead&&dist(hauler.pos,gate.pos)<125&&clear>145&&longest<1&&time<260&&arrived['${inbound}']>0&&left.Diamonds===arrived['${inbound}']&&Object.keys(left).length===1`));
 }
});


test('fourteen Rift-11 population volumes keep their retail shapes, priority and encounter weights',()=>{
 const run=game();run(furnaceAreaSetup+`
 const base=laneRoutePort('Freital Base'),quay=laneRoutePort('Solarius Station'),gate=laneRoutePort('gate:Stuttgart');
 const belt=zone('NordostRiemen'),long=V.add(belt.center,V.mul(belt.basis[2],12900)),wide=V.add(belt.center,V.mul(belt.basis[0],7100));
 const weights=furnaceAreas.map(a=>a.encounters.reduce((sum,e)=>sum+e[1],0));
 const kinds=new Set(furnaceAreas.flatMap(a=>a.encounters.map(e=>e[0])));`);
 assert.equal(run('furnaceAreas.length'),14);
 assert.equal(run("furnaceAreas.map(a=>a.sort).sort((a,b)=>a-b).join()"),'1,2,3,4,5,6,7,8,9,10,11,12,13,50');
 assert.equal(run("furnaceAreas.slice(0,8).every(a=>a.port)&&furnaceAreas.slice(8).map(a=>a.key).join()"),'NordwestRiemen,SudwestRiemen,WestRiemen,NordostRiemen,Riemen_Von_Rohe,ambient');
 assert.equal(run("[base,quay,gate].map(port=>furnaceAreaAt(port.pos).key).join()"),'freital,solarius,stuttgart_gate');
 assert.ok(run("insideFurnaceArea(belt,long)&&!insideFurnaceArea(belt,wide)&&insideFurnaceArea(belt,V.add(belt.center,[0,1990,0]))&&!insideFurnaceArea(belt,V.add(belt.center,[0,2010,0]))"));
 assert.ok(run("weights.every(w=>w>.38&&w<=1)&&Math.abs(zone('NordostRiemen').encounters.reduce((sum,e)=>sum+e[1],0)-.63)<1e-9&&Math.abs(zone('Riemen_Von_Rohe').encounters[2][1]-.73)<1e-9&&kinds.size===10"));
 assert.ok(run("dist(zone('ambient').center,furnacePoint([-9459,0,-7355]))<.001&&furnaceAreaAt(V.add(furnaceSun.lethalCenter,[16500,0,0])).key==='Riemen_Von_Rohe'"));
});

test('Rift-11 area flights take their size, hull and guns from the volume level and keep to a beat outside the furnace',()=>{
 const run=game();run(furnaceAreaSetup+`
 const rand=Math.random,state=p.saffronPatrols={system:p.system,next:0,wait:{}},made={},sizes={};
 const meet=(key,kind,fleet,roll)=>{const area=zone(key);flight.pos=stand(area);world=world.filter(e=>!e.saffronPatrol);
  let n=0;Math.random=()=>n++===0?roll:rand();const group=spawnFurnaceWanderers(area,kind,fleet,state,[]);Math.random=rand;return group};
 for(const [key,kind,fleet] of [['ambient','scout','hessian'],['ambient','hunterScout','hunter'],['Riemen_Von_Rohe','scavenger','hessian'],
  ['omega41_hole','defend','corsair'],['stuttgart_gate','hunterDefend','hunter'],['stuttgart_gate','assault','hessian'],
  ['dresden_hole','hunterAssault','hunter'],['WestRiemen','hunterAssault','hunter'],['solarius','defend','furnace']]){
  sizes[key+'/'+kind]=[meet(key,kind,fleet,0).length,(made[key+'/'+kind]=meet(key,kind,fleet,.999)).length].join('-');
 }
 const hull=e=>U.ships[e.hullIndex].registry,guns=e=>npcWeaponMounts(e).map(m=>U.guns[m.index].registry).join();
 const watch=made['omega41_hole/defend'],raid=made['stuttgart_gate/assault'],sweep=made['dresden_hole/hunterAssault'],belt=made['WestRiemen/hunterAssault'];
 const picker=made['Riemen_Von_Rohe/scavenger'][0],route=currentPatrolRoute(picker.saffronPatrol);
 flight.pos=V.add(picker.pos,[0,30,20]);scanShip(picker);
 let clear=Infinity,stray=0,legs=new Set(),anchor=picker.pos.slice();
 for(let i=0;i<3000;i++){worldClock+=.1;simTime+=.1;flySaffronPatrol(picker,.1);flight.pos=V.add(picker.pos,[0,400,0]);
  clear=Math.min(clear,dist(picker.pos,furnaceSun.lethalCenter)-furnaceSun.lethalRadius);stray=Math.max(stray,dist(picker.pos,anchor));legs.add(picker.patrolLeg)}`);
 assert.deepEqual(run('JSON.stringify(sizes)'),JSON.stringify({'ambient/scout':'1-2','ambient/hunterScout':'1-1','Riemen_Von_Rohe/scavenger':'1-1','omega41_hole/defend':'2-3',
  'stuttgart_gate/hunterDefend':'1-2','stuttgart_gate/assault':'3-4','dresden_hole/hunterAssault':'2-3','WestRiemen/hunterAssault':'2-3','solarius/defend':'2-3'}));
 assert.ok(run("guns(watch[0]).startsWith('Salamanca 1,Salamanca 1,Angelito Mk III')&&watch[0].maxShield>watch[1].maxShield&&guns(watch[1]).startsWith('Angelito Mk III,Angelito Mk III,Angelito Mk III,Angelito Mk III,Angelito Mk II')"));
 assert.ok(run("guns(raid[0]).startsWith('Natterturn')&&guns(raid[1]).startsWith('RoterBlitz,Natter Zwei')&&raid.every(e=>guns(e).endsWith('Natter Turret'))"));
 assert.equal(run("[...sweep,...belt,...made['stuttgart_gate/hunterDefend'],...made['solarius/defend']].map(hull).join()"),
  'Hammerhead,Hammerhead,Hammerhead,Hammerhead,Barracuda,Barracuda,Barracuda,Barracuda,Falcon,Hawk,Hawk');
 assert.ok(run("made['ambient/scout'].every(e=>guns(e)===guns(made['ambient/scout'][0]))"));
 assert.equal(run('picker.personality'),'merchant');
 assert.equal(run('picker.scanReport.destination'),'furnace rim');
 assert.equal(run('picker.scanReport.activity'),'Working the wreck field · D13');
 assert.ok(run('route.legs.length===4&&route.legs.every(([a,b],i)=>dist(b,route.legs[(i+1)%4][0])<.001&&segmentGap(a,b,furnaceSun.lethalCenter)>furnaceSun.lethalRadius+259)'));
 assert.ok(run('clear>100&&stray<6500&&legs.size>=3'),run('[clear,stray,legs.size].join()'));
});

test('Rift-11 area encounters obey repopulation, relief, capacity and legality, call the surveyed freight and survive export',()=>{
 const run=game(true);run(furnaceAreaSetup+`
 const rand=seeded('Rift-11 population fixtures'),fold=zone('omega5_hole'),quayArea=zone('solarius'),gateArea=zone('stuttgart_gate');
 const clearShips=()=>{world=world.filter(e=>!isFlightVessel(e))};
 const rolled=(area,roll,near=[])=>{let n=0;Math.random=()=>n++===0?roll:rand();const out=rollFurnaceArea(area,p.saffronPatrols,near);Math.random=rand;return out};
 clearShips();flight.pos=stand(fold);const state=p.saffronPatrols={system:p.system,next:0,wait:{}};
 Math.random=()=>.999;updateFurnaceAreas(.1);const first=state.wait['area/omega5_hole'];updateFurnaceAreas(10);const reset=state.wait['area/omega5_hole'],quiet=!world.some(isFlightVessel);Math.random=rand;
 const watch=rolled(fold,.1),sweep=rolled(fold,.22),courier=rolled(fold,.3),none=rolled(fold,.7);
 const full=rolled(fold,.1,[{},{},{}]).length;
 clearShips();flight.pos=stand(quayArea);const train=rolled(quayArea,.25);
 clearShips();const carrier=rolled(quayArea,.33);
 clearShips();const base=zone('freital');flight.pos=stand(base);const lawmen=Array(4).fill({faction:'Bounty Hunters Guild'}),outlaws=Array(4).fill({faction:'Red Hessians'});
 const pair=(area,roll,near)=>{let n=0;Math.random=()=>n++===0?roll:n===3?0:rand();const out=rollFurnaceArea(area,p.saffronPatrols,near);Math.random=rand;return out};
 const gateOpen=pair(base,.3,outlaws).length,gateShut=pair(base,.3,lawmen).length,crowded=pair(gateArea,.1,lawmen).length;
 clearShips();flight.pos=stand(fold);const kept=rolled(fold,.1),lead=kept[0],mail=rolled(zone('omega41_hole'),.3)[0]||null;
 flight.pos=stand(zone('omega41_hole'));let n=0;Math.random=()=>n++===0?.3:n===2?0:rand();const corsairMail=rollFurnaceArea(zone('omega41_hole'),state,[])[0];Math.random=rand;
 lead.mineStock=3;const key=lead.saffronPatrol,beat=JSON.stringify(currentPatrolRoute(key).legs);flight.pos=V.add(lead.pos,[40,30,20]);
 save();const stored=JSON.stringify(p);furnaceAreaBeats.clear();readStore=()=>JSON.parse(stored);startPilot('free');
 const again=world.find(e=>e.patrolSlot===lead.patrolSlot&&e.saffronPatrol===key),post=world.find(e=>e.walkerPacket&&e.packetSlot===corsairMail.packetSlot);
 const same=again&&again.mineStock===3&&JSON.stringify(currentPatrolRoute(key).legs)===beat&&U.ships[again.hullIndex].registry==='Stiletto';
 const mailKept=post&&post.faction==='Corsairs'&&U.ships[post.hullIndex].registry==='Centurion';
 p.system='Omega-7';p.port=null;spawnLocal(true);`);
 assert.ok(run("Math.abs(first-9.9)<1e-9&&Math.abs(reset-10)<1e-9&&quiet&&none.length===0&&full===0"),run('[first,reset,quiet,none.length,full].join()'));
 assert.ok(run("watch.length>=2&&watch.every(e=>e.faction==='Red Hessians'&&e.saffronPatrol.startsWith('bw04/area/omega5_hole/defend/'))&&sweep.every(e=>e.faction==='Bounty Hunters Guild')&&sweep.length>=2"));
 assert.ok(run("courier.length===1&&courier[0].walkerPacket==='bw04/hessians2'&&train.length>=1&&train[0].claimTrain&&!train[0].claimArmored&&carrier.some(e=>e.claimArmored)&&carrier.filter(e=>e.claimEscort).length>=1"));
 assert.ok(run("gateOpen===2&&gateShut===0&&crowded===0&&corsairMail.faction==='Corsairs'&&corsairMail.walkerPacket==='bw04/hessians1'"),run("[gateOpen,gateShut,crowded,corsairMail&&corsairMail.faction,corsairMail&&corsairMail.walkerPacket].join()"));
 assert.ok(run("same&&mailKept&&!p.saffronPatrols&&!world.some(e=>e.saffronPatrol)"));
});

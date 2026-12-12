import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function sphereFlight(inside){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');const sphereWing={ward:{},kade:{},otto:{},orrel:{}};
  for(let group=0;group<4;group++)for(let slot=0;slot<2;slot++)sphereWing['sortie'+group+'-'+slot]={};
  Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
   source:'story',index:12,step:${inside?7:6},n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:${inside},sphereWing}});
  spawnLocal();enterFlight();updateSphereFlight(.01);
  const book=()=>expeditionState().innerFlight||expeditionState().outerFlight;
  const loss=role=>hurt(expeditionShip(role),1e6,1e6,'gun',false);
  const reported=()=>[...book().heard,...book().calls].filter(k=>k.startsWith('lost'));
  const reload=()=>{save();startPilot('classic')};`);
 return run;
}

test('Orrel yields the lead slot to Rook even after reloading above a well',()=>{
 const run=sphereFlight(false);
 run(`reload();const lead=expeditionShip('orrel'),s=expeditionState();
 s.outerFlight.wingsAt=1;s.outerFlight.centre=true;
 const seat=lead.outerSlot,clear=expeditionShips().filter(q=>q!==lead&&q.outerSlot).every(q=>dist(q.outerSlot,seat)>50);
 flight.vel=[0,0,0];lead.pos=flight.pos.slice();lead.vel=[0,0,0];
 for(let i=0;i<120;i++)moveOuterActor(lead,s,1/30);`);
 assert.ok(run("clear&&seat[0]<0&&seat[2]<-90&&dist(lead.pos,flight.pos)>100"));
});

test('only the flown crossing enters the personal log and a retry can save a missing ship',()=>{
 const run=sphereFlight(false);
 run("loss('sortie1-0');reload()");
 assert.ok(run("!p.ferryWatch"));
 run("respawn();loss('sortie3-1');fileFerryWatch(expeditionState());reload()");
 assert.equal(run("p.ferryWatch.wall.join()"),'sortie3-1');
 run("fileFerryWatch({innerFlight:{},lost:['sortie0-1','sortie0-1','crystal3','cityGun2']});p.pardonGranted=true");
 const log=run('hearthReunionLog()');
 assert.match(log,/Outside the wall · Amber Two/);
 assert.match(log,/Inside the city · Cinder Two\./);
 assert.doesNotMatch(log,/Kiln Lead|crystal3|Slate’s inbound/);
});

test('the exterior reports each of six named pilots once and remembers queued losses across a reload',()=>{
 const run=sphereFlight(false);
 run(`const destroyed=expeditionShip('sortie1-0');loss('sortie1-0');evacuationCasualty(destroyed);
  loss('sortie1-1');loss('sortie0-0');reload();
  for(const g of [2,3])for(const slot of [0,1])loss('sortie'+g+'-'+slot);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(reported())')),['lostKilnLead','lostKilnTwo','lostLanternLead','lostLanternTwo','lostAmberLead','lostAmberTwo']);
 assert.ok(run("!expeditionShip('sortie1-0')&&expeditionState().lost.filter(k=>k==='sortie1-0').length===1"));
 assert.ok(run("reported().every(k=>sphereTalk[k][0]==='Nami Kade'&&VoiceBank.clips[VoiceBank.key(sphereTalk[k][1],sphereTalk[k][0])]&&outerSeconds[k]>0)"));
});

test('inside the sphere only subsequent watched losses speak, including two pilots of the same wing',()=>{
 const run=sphereFlight(true);
 run(`loss('sortie3-0');reload();updateSphereFlight(2);
  loss('sortie0-1');loss('sortie2-1');reload();loss('sortie2-0');loss('sortie3-1');`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(reported())')),['lostLanternTwo','lostLanternLead','lostAmberTwo']);
 assert.ok(run("expeditionState().lost.includes('sortie3-0')&&reported().every(k=>innerSeconds[k]>0)"));
});

test('a legacy outer radio queue can play out alongside a newly lost wingmate',()=>{
 const run=sphereFlight(false);
 run(`loss('sortie1-0');book().calls=['outerLostKiln'];reload();
  loss('sortie1-1');for(let i=0;i<400&&!book().heard.includes('lostKilnTwo');i++){updateSphereFlight(.1);updateRadio(.1)}`);
 assert.ok(run("book().heard.includes('outerLostKiln')&&book().heard.includes('lostKilnTwo')&&!expeditionShip('sortie1-0')"),run('JSON.stringify([mode,book().calls,book().heard,radio?.time])'));
});

test('Cinder remains in two separated holding orbits until the fourth feed goes out',()=>{
 const run=sphereFlight(false);
 run(`const pair=()=>[expeditionShip('sortie0-0'),expeditionShip('sortie0-1')];
  expeditionShip('ward').pos=outerMoonFix.slice();updateSphereFlight(.01);
  const advance=()=>{
   const s=expeditionState();s.outerFlight.clock+=.1;
   for(const e of pair())moveOuterActor(e,s,.1);
  };
  for(let i=0;i<400;i++)advance();
  const orbit=()=>pair().map(e=>cinderHoldingPoint(e,book()));
  const before=JSON.stringify(orbit());reload();`);
 assert.ok(run('before===JSON.stringify(orbit())&&pair().every(e=>!outerVictim(e,expeditionState()))'));
 run(`let gap=Infinity,drift=0;
 for(let i=0;i<350;i++){
  advance();const [a,b]=pair();gap=Math.min(gap,dist(a.pos,b.pos));
  drift=Math.max(drift,dist(a.pos,orbit()[0]),dist(b.pos,orbit()[1]));
 }
 const strike=key=>{loss('feed'+key);recordOuterGeneratorLoss(expeditionState())};
 [0,1,2].forEach(strike);`);
 assert.ok(run('drift<1&&gap>60&&book().cutAt==null'));
 run('strike(3);reload();for(let i=0;i<200;i++)advance()');
 assert.ok(run('pair().every(e=>dist(e.pos,outerLockFix)<700)&&dist(...pair().map(e=>e.pos))>40'));
});

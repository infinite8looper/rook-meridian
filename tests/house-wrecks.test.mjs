import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the four surveyed wrecks keep their charted altitude, salvage, and field conditions',()=>{
 const {run}=game();
 for(const [system,expected] of [
  ['Leeds',[
   ['Walking Wages','Dagger',[-25288,-500,47727],['Dragoon Type 2','Dragoon Type 2','Dragoon Type 1 Turret']],
   ['Borrowed Sunday','Dagger',[-38188,700,-70465],['Pyros Type 2','Pyros Type 2','Dragoon Type 1 Turret','Cardamine × 20']]]],
  ['Cambridge',[
   ['Errata','Legionnaire',[30968,-500,51574],['Angelito Mk I','Angelito Mk I','Artifacts × 20']],
   ['Two Signatures','Armored Transport',[43680,1000,30171],[...Array(6).fill('Starbeam Turret'),'Gold × 10']]]]
 ]){
  run(`arrive('${system}')`);
  const result=JSON.parse(run(`JSON.stringify(world.filter(e=>e.outerWreck&&e.kind==='wreck').map(w=>
   [w.name,Models.names[w.model],w.pos,dawnManifest(w).map(l=>Number.isInteger(l.index)?U.guns[l.index].registry:l.name+' × '+l.count)]))`));
  assert.deepEqual(result,expected);
  assert.ok(run("world.filter(e=>e.outerWreck).every(w=>Math.abs(environmentAt(w.pos).sensorRange-750)<.001)"));
  if(system==='Leeds')assert.ok(run("environmentAt(world.find(e=>e.name==='Borrowed Sunday').pos).radiation===.96"));
  else {
   // At the half-strength edge of the interference sphere the surrounding ice
   // caps the scanner first. Slightly farther in, the wreck sets the range.
   assert.ok(run("environmentAt([32768,-500,51575]).sensorRange===1400"));
   assert.ok(run("Math.abs(environmentAt([32668,-500,51575]).sensorRange-1187.5)<.01"));
  }
 }
});

test('detached racks, cargo and the three retained turrets survive a partial recovery and reload',()=>{
 const {run}=game();
 run(`arrive('Cambridge');const site=()=>world.find(w=>w.name==='Two Signatures'),loose=()=>world.filter(e=>e.outerWreck&&e.kind==='salvage'&&!e.dead);
  const hit=n=>resolveProjectileContact({who:'player',damage:n,weaponKind:'laser'},{entity:site(),point:site().pos});
  hit(.7);const shut=!graveState(site()).open;save();startPilot('free');hit(.8);
  const all=loose(),turrets=all.filter(e=>e.burialGun!=null);
  const points=new Set(turrets.map(e=>e.pos.join(','))).size;
  const sourceWeapon=turrets[0].burialGun,owned=inventoryCounts()[sourceWeapon]||0;
  const first=turrets[0].burialSlot;
  flight.pos=turrets[0].pos.slice();focusId=turrets[0].id;collect(true);updateSalvageTractor(2);
  save();startPilot('free');const remaining=loose();
  `);
 assert.ok(run('shut&&all.length===7&&turrets.length===6&&points===6&&site().fixedTurrets===3'));
 assert.ok(run('remaining.length===6&&remaining.every(e=>e.burialSlot!==first)&&inventoryCounts()[sourceWeapon]===owned+1'));
 assert.ok(run("dist(remaining.find(e=>e.good==='Gold').pos,site().pos)>site().r"));
});

test('a surveyed campaign pilot can find wrecks and its collision mesh agrees with the stripped fighter in the notebook',()=>{
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:4,system:'Leeds',greyhavenSurvey:1,port:'Leeds'});spawnLocal();
  const site=world.find(e=>e.name==='Walking Wages'),m=wreckContactMesh(site),full=shipMesh(site.model);
  const notebookWreck={...site,system:'Leeds',type:'wreck'},stripped=dawnWreckHull(notebookWreck);
  const reach=contactTree(m).hi[0],wing=contactTree(full).hi[0];
  const ray=[(reach+wing)/2,4,0];
  const missed=!meshContact(m,ray,[0,-1,0]);const crossed=meshContact(full,ray,[0,-1,0]);
  const model=notebookModel(notebookWreck,{});
  p.outerWreckSurveys={};p.port=null;p.loc={pos:[20,0,0]};spawnLocal(true);
  const oldFlight=world.every(e=>!e.outerWreck);p.loc=null;p.greyhavenSurvey=0;spawnLocal(false);
  const unsurveyed=world.every(e=>!e.outerWreck);`);
 assert.ok(run('wing>reach*1.2&&missed&&crossed&&stripped.p===m.p&&model.mesh===stripped&&typeof model.extra==="function"'));
 assert.ok(run('oldFlight&&unsurveyed'));
});

test('Azure Coast and Heartwater retain their four hulls, independent fittings and navigable landmarks',()=>{
 const {run}=game();
 for(const [system,rows] of [
  ['Kyushu',[
   ['Seventh Bell','Dagger',[79504,-500,-19443],['Wakizashi','Wakizashi','Tanto Turret']],
   ['Kite String','Hawk',[11213,0,-75383],['Suncannon B','Suncannon B']]]],
  ['Honshu',[
   ['Blind Hem','Dagger',[-43949,-1000,-57822],['Tanto','Tanto','Tanto Turret']],
   ['Last Impression','Legionnaire',[40956,600,69874],['Angelito Mk II','Angelito Mk II']]]]
 ]){
  run(`arrive('${system}')`);
  const actual=JSON.parse(run(`JSON.stringify(world.filter(w=>w.kind==='wreck'&&w.outerWreck).map(w=>[
   w.name,Models.names[w.model],w.pos,dawnManifest(w).map(lot=>U.guns[lot.index].registry)]))`));
  assert.deepEqual(actual,rows);
  assert.ok(run(`world.filter(w=>w.kind==='wreck'&&w.outerWreck).every(w=>strippedWreck(w)&&
   world.filter(e=>e.kind==='planet'||e.kind==='station').every(e=>dist(w.pos,e.pos)-e.r>1300))`));
 }
 assert.ok(run("world.some(e=>e.shorePunch||e.loot==='Night Watch Punch')"));
 assert.equal(run("Math.round(environmentAt(world.find(e=>e.name==='Last Impression').pos).sensorRange)"),500);
 run("p=newPilot('classic');p.system='Honshu';p.heartwaterSurvey=1;p.mission={source:'story',index:7,step:0,n:0,system:'Honshu',yardRevision:1}");
 assert.ok(run("world=[];placeOuterWrecks(false,null);!chartedOuterWrecks()&&!world.length"));
});

test('surveyed wrecks face along the original nose and canopy axes, including mirrored Coast coordinates',()=>{
 const {run}=game();
 function rotated(vector,[x,y,z],east){
  for(const [a,b,deg] of [[1,2,x],[2,0,y],[0,1,z]]){
   const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
   [vector[a],vector[b]]=[c*vector[a]-s*vector[b],s*vector[a]+c*vector[b]];
  }
  vector[0]*=east;return vector;
 }
 for(const system of ['Leeds','Cambridge','Kyushu','Honshu']){
  run(`arrive('${system}')`);
  const rows=JSON.parse(run(`JSON.stringify(world.filter(w=>w.kind==='wreck'&&w.outerWreck).map(w=>
   [frontierSurveys[p.system][w.burialSerial-1].angles,V.basis(w.yaw,w.pitch,w.roll)]))`));
  const east=system==='Kyushu'?-1:1;
  for(const [angles,basis] of rows)for(const [i,unit] of [[1,[0,1,0]],[2,[0,0,-1]]])
   assert.ok(rotated(unit,angles,east).every((v,k)=>Math.abs(v-basis[i][k])<1e-8));
 }
 run(`arrive('Leeds');save();p.outerWreckSurveys.Leeds=true;localStorage.setItem(slotKey('free'),JSON.stringify(p));startPilot('free');
 const first=()=>world.find(w=>w.name==='Walking Wages');const legacyYaw=first().yaw;
 arrive('Cambridge');arrive('Leeds');`);
 assert.ok(run("Math.abs(legacyYaw+16*Math.PI/180)<1e-8&&Math.abs(first().yaw-legacyYaw)>1&&p.outerWreckSurveys.Leeds===2"));
});

test('the Coast and Heartwater clouds attenuate along their surveyed long axes',()=>{
 const {run}=game();
 run(`arrive('Kyushu');const field=(sys,name)=>hazardZones.find(z=>z.name===name&&z.kind==='sensor interference');
 const west=field('Kyushu','Western ferry drift'),east=field('Kyushu','Eastern ferry drift');
 const westDepth=zoneDepth(west,[61002.59,0,24474.13]);
 arrive('Honshu');const south=field('Honshu','Southern veil'),southDepth=zoneDepth(south,[32050.16,0,75572.84]);`);
 assert.ok(run('!east&&Math.abs(westDepth-.352)<.001&&Math.abs(southDepth-.352)<.001'));
});

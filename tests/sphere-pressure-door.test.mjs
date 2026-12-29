import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
 mission:{source:'story',index:12,step:6,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,
 sphereWing:{orrel:{},kade:{},ward:{},otto:{}}}});spawnLocal();enterFlight();updateSphereFlight(.02);
 const state=()=>expeditionState(),runDoor=()=>state().outerFlight,door=()=>world.find(e=>e.exteriorAirlock);
 const ray=(x,z)=>sphereContact(door(),[x,500,z],[0,-1,0],1000)?.distance;
 const panels=()=>{const pieces=[];visitOuterDoor(door(),(part,pos,basis)=>{if(part==='outerPressureLeaf')pieces.push({pos,basis})});return pieces};
 function clearLock(){for(let i=0;i<4;i++)hurt(expeditionShip('feed'+i),1e6);updateSphereFlight(5.1)}
 `);
 return run;
}

test('ten hinged leaves share one pose for rendering, ship contacts and projectile impact',()=>{
 const run=setup();
 assert.equal(run('panels().length'),10);
 assert.ok(run('panels().every(({pos,basis})=>Math.abs(Math.hypot(pos[0],pos[2])-129.142)<.0001&&basis[1][1]===1)'));
 run('clearLock()');
 assert.equal(run("state().phase"),'cross');
 assert.ok(run('ray(0,40)>470&&ray(0,40)<480'));
 assert.ok(run('Math.abs(ray(0,205)-498.7)<.001')); // Raised radial rib.
 assert.equal(run('ray(10,205)'),514); // Recessed deck between the ribs.
 run('flight.pos=[0,330,0];updateSphereFlight(1.6)');
 assert.ok(run('Math.abs(outerDoorAngle(runDoor().doorTravel)-.8256)<1e-6'));
 assert.equal(run('ray(0,20)'),undefined);
 assert.ok(run('ray(0,75)>510')); // The shot now strikes the sloping panel farther down.
 run('const stage=runDoor().doorTravel;save();startPilot("classic")');
 assert.equal(run('runDoor().doorTravel'),run('stage'));
 assert.ok(run('Math.abs(panels()[0].basis[2][1]-Math.sin(.8256))<1e-6'));
 run('updateSphereFlight(2);');
 assert.equal(run('ray(0,75)'),undefined);
 assert.ok(run('Math.abs(ray(0,165)-470.1)<.001')); // Crown of the actuator sleeve.
 run('flight.pos=[0,850,0];updateSphereFlight(.5);const closing=runDoor().doorTravel;save();startPilot("classic");updateSphereFlight(.5)');
 assert.ok(run('Math.abs(runDoor().doorTravel-(closing-.5))<1e-9'));
 run('flight.pos=[0,330,0];updateSphereFlight(.5)');
 assert.ok(run('Math.abs(runDoor().doorTravel-closing)<1e-9'));
});

test('the fitted hull hits a sealed petal and can fly through the opened aperture',()=>{
 const run=setup();
 run('clearLock();flight.pos=[4,-500,24];sweepSphereFlight([4,170,24]);');
 assert.ok(run('flight.pos[1]>20&&!state().crossed'));
 run('flight.pos=[0,330,0];updateSphereFlight(4);flight.pos=[4,-500,24];sweepSphereFlight([4,170,24]);');
 assert.ok(run('flight.pos[1]<=-410&&state().crossed'));
 run("updateSphereFlight(.01)");
 assert.equal(run('expeditionLeg()'),'sphereCity');
 assert.ok(run("world.some(e=>e.spherePart==='outerAirlock')&&!world.some(e=>e.exteriorAirlock)"));
});

test('a legacy pilot inside a cleared lock has a fully open first contact',()=>{
 const run=setup();
 run('clearLock();flight.pos=[0,-80,24];delete runDoor().doorTravel;save();startPilot("classic");');
 assert.equal(run('outerDoorTravel(state())'),run('outerDoorDuration'));
 assert.equal(run('ray(0,24)'),undefined);
});

test('the pressure latch sounds only when it reverses and the two transfer lights appear behind the opening leaves',()=>{
 const run=setup();
 run(`const cues=[],lights=[];soundAt=(cue,pos)=>cues.push([cue,pos]);
 const sample=()=>{lights.length=0;drawOuterDoorLight({field:f=>lights.push(f)},state());return lights.length};
 clearLock();flight.pos=[0,415,0];updateSphereFlight(1.6);
 const initial=sample(),once=cues.filter(([name])=>name==='pressureOpen').length;
 flight.pos=[0,619,0];updateSphereFlight(1.9);const lit=sample();
 save();startPilot('classic');updateSphereFlight(.1);flight.pos=[0,651,0];updateSphereFlight(1);updateSphereFlight(1);`);
 assert.equal(run('initial'),0);assert.equal(run('once'),1);assert.equal(run('lit'),2);
 assert.ok(run("lights.every(f=>f.kind==='airlockRim'&&f.basis[2][1]===-1)&&lights[0].charge===1&&lights[1].pos[1]===-129.556"));
 assert.equal(run("cues.filter(([name])=>name==='pressureOpen').length"),1);
 assert.equal(run("cues.filter(([name])=>name==='pressureClose').length"),1);
 assert.equal(run('sample()'),0);
});

test('the descent sees the receiving skyline in the same frame as the exit',()=>{
 const run=setup();
 assert.equal(run('outerLockWindow([0,330,0])'),null);
 run(`clearLock();flight.pos=[0,330,0];updateSphereFlight(4);
  const through=outerLockWindow(flight.pos),meshes=[];
  drawReceivingCity({cam:{eye:[0,-240,0]},mesh:(name,make,point,size,basis)=>meshes.push({name,point,size,basis})},0);
  const receive=([x,y,z])=>[x,z,-y],view=meshes[0];`);
 assert.ok(run("through.down&&through.sky==='art/sky-dyson.webp'&&through.z>440"));
 assert.ok(run('dist(V.add(innerInlet,receive(view.point)),innerCity)<1e-6'));
 assert.ok(run('view.basis.every((axis,i)=>dist(receive(axis),V.basis()[i])<1e-6)'));
 assert.ok(run("meshes[1].name==='cityField'&&meshes[1].size===4650/920"));
 // Below the moving petals the full transfer cylinder remains clear.
 assert.equal(run('sphereContact(door(),[245,-165,0],[0,-1,0],270)?.distance'),undefined);
});

test('the release tick cannot offer another descent, even on Continue',()=>{
 for(const reload of [false,true]){
  const run=setup();
  run('clearLock();flight.pos=[0,330,0];requestOuterLock(door());updateSphereFlight(4);updateSphereFlight(3.5);');
  if(reload)run('startPilot("classic")');
  assert.ok(run('state().crossed&&!runDoor().lock'));
  assert.equal(run('sphereHelmControl()'),undefined);
  assert.equal(run('sphereOrders()[0]'),'Airlock clear.');
  run('requestOuterLock(door())');
  assert.ok(run('!runDoor().lock&&flight.speed===154'));
  run('updateSphereFlight(1/30)');
  assert.equal(run('expeditionLeg()'),'sphereCity');
 }
});

test('the first saved city frame is already through the lock, and old mid-transfer saves recover there',()=>{
 const run=setup();
 run(`clearLock();flight.pos=[0,330,0];requestOuterLock(door());updateSphereFlight(4);updateSphereFlight(3.5);
  const entries=[],write=localStorage.setItem;
  localStorage.setItem=function(k,v){
   if(k===slotKey('classic')&&p.mission.step===7)entries.push(JSON.parse(v));
   write.call(this,k,v);
  };
  updateSphereFlight(1/30);`);
 assert.ok(run('entries.length>0&&entries.every(entry=>dist(entry.loc.pos,innerInlet)<600)'));
 run(`const before=flight.pos.slice();startPilot('classic')`);
 assert.ok(run("mode==='flight'&&dist(before,flight.pos)<1&&state().innerFlight"));
 run(`const old=entries[0];old.loc.pos=[0,-440,0];old.mission.expeditionState.innerFlight.clock=0;
  localStorage.setItem(slotKey('classic'),JSON.stringify(old));startPilot('classic');updateSphereFlight(.02)`);
 assert.ok(run("mode==='flight'&&dist(flight.pos,innerInlet)<600&&dist(state().innerCheckpoint.loc.pos,innerInlet)<600"));
});

test('debris through the open lock matches the city on entry without adding contacts',()=>{
 const run=setup();
 run(`clearLock();flight.pos=[0,330,0];requestOuterLock(door());updateSphereFlight(4);updateSphereFlight(3.5);
  const id=entityId,count=world.length,preview=receivingStones();`);
 assert.ok(run('preview.length>0&&entityId===id&&world.length===count&&preview===receivingStones()'));
 run(`updateSphereFlight(1/30);updateInnerDebris(0);
  const actual=new Map(world.filter(e=>e.mantleCell).map(e=>[e.spireStone,e]));`);
 assert.ok(run(`preview.every(stone=>{
  const e=actual.get(stone.spireStone);
  return e&&e.geologySeed===stone.geologySeed&&e.r===stone.r&&
   dist(receivingFrame(V.sub(e.pos,innerInlet)),stone.pos)<1e-6&&
   asteroidBasis(e).every((v,i)=>dist(receivingFrame(v),stone.riftAxes[i])<1e-6)
 })`));
});

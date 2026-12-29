import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function bridge(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',port:null,yardPromise:'warn',
   mission:{source:'story',index:7,step:2,n:0,system:'Honshu',yardRevision:2}});
 spawnLocal();enterFlight();yardCheckpoint('assault');openYardPods();
 const pod=name=>world.find(o=>o.yardPatient===name&&!o.dead);
 const crew=name=>p.mission.yardPatients.find(w=>w.name===name);
 const tow=dt=>{updateSalvageTractor(dt,true);updateYardPods(dt,false)};
 flight.pos=V.add(yardBerth(),[0,0,750]);
 p.cargo={'Food Rations':holdSize()};`);
 return run;
}
test('Both bridge workers can be pulled with a full hold, with separate beams through a reload',()=>{
 const run=bridge();
 run(`collect();tow(.1);const fix=pod('Masu').pos.slice(),arrival=pod('Iri').tractor.reach;
 save();startPilot('classic');`);
 assert.ok(run("flight.tractorTargets.size===2&&arrival===200&&pod('Iri').tractor.reach===arrival&&dist(fix,pod('Masu').pos)<.001"));
 run(`tow(.6);const mid=pod('Iri').pos.slice(),remaining=pod('Iri').tractor.haul;
 const air=crew('Iri').oxygen;save();startPilot('classic');`);
 assert.ok(run("remaining>0&&remaining<1&&pod('Iri').tractor.haul===remaining&&dist(mid,pod('Iri').pos)<.001&&crew('Iri').oxygen===air"));
 run("tow(.9);save();startPilot('classic')");
 assert.ok(run("!pod('Iri')&&!pod('Masu')&&yardRollCall()==='bothSafe'&&load()===holdSize()"));
});

test('A lock saves both live beams and a cut clears them without a manual save',()=>{
 const run=bridge();
 run(`collect();tow(.65);const fix=pod('Iri').pos.slice();startPilot('classic')`);
 assert.ok(run("flight.tractorTargets.size===2&&pod('Iri').tractor.haul>0&&dist(pod('Iri').pos,fix)<.001&&crew('Masu').oxygen===134.35"));
 run("flight.pos[2]+=2400;tow(.1);startPilot('classic')");
 assert.ok(run("!pod('Iri').tractor&&!pod('Masu').tractor&&!crew('Iri').pull&&!crew('Masu').pull"));
});

test('The air clocks keep running on the beam and a cut line resumes free drift',()=>{
 const run=bridge();
 run(`crew('Masu').oxygen=.9;collect();tow(.75);const last=pod('Iri').pos.slice();tow(.19);
 const before=pod('Iri').pos.slice();flight.pos[2]+=2400;tow(.2);save();startPilot('classic')`);
 assert.ok(run("!pod('Masu')&&crew('Masu').state==='lost'&&!pod('Iri').tractor&&!crew('Iri').pull"));
 assert.ok(run("dist(before,last)>5&&dist(pod('Iri').pos,V.add(before,V.mul(crew('Iri').vel,.2)))<.001"));
 run("flight.pos=V.add(pod('Iri').pos,[0,40,0]);collect();tow(1.2)");
 assert.equal(run("yardRollCall()"),'iriSafe');
});

test('Orders show lock, tow and individual air until the last opportunity to collect',()=>{
 const run=bridge();
 run("collect();tow(.1)");
 assert.match(run('yardPodOrders()'),/Masu 135s · locking.*Iri 155s · locking/);
 run("tow(.6);const s=expeditionState();s.phase='release';Object.assign(s.heartwaterFlight,{marked:true,revealed:true,weapons:true})");
 assert.match(run('heartwaterOrders(s)[1]'),/Masu 135s · tow \d+%.*Iri 155s · tow \d+%/);
 run("tow(.9)");
 assert.equal(run('heartwaterOrders(s)[1]'),'Sumi has the helm.');
});

test('No late radio request for rescued workers or warnings about the second platform after it falls',()=>{
 const run=bridge();
 run(`const s=expeditionState(),r=s.heartwaterFlight;
 Object.assign(r,{first:true,weapons:true,calls:['signal','one','breach','yardGunReply']});
 collect();tow(2);hurt(yardShip('battery1'),5000);hurt(yardShip('battery0'),5000);
 updateYardFlight(.01);`);
 assert.ok(run("r.second&&!['one','breach','yardGunReply'].some(key=>r.calls.includes(key)||r.heard.includes(key))"));
});

test('Only attached lines can bring a survivor past the departure boundary',()=>{
 const run=bridge();
 run(`collect();tow(.37);updateYardPods(.01,true)`);
 assert.equal(run("crew('Masu').state"),'lost');
 assert.equal(run("crew('Iri').state"),'adrift');
 run("startPilot('classic');tow(1.1)");
 assert.equal(run("yardRollCall()"),'iriSafe');
});

test('The pilot sees air and available tractor on the glass during a transmission',()=>{
 const run=bridge();
 run(`const ink=[],occupied=[],g={save(){},restore(){},setLineDash(){},strokeText(){},fillText(text){ink.push(text)}};
 const visible=(x,y)=>x>600;
 drawBridgeAir(960,540,g,visible,occupied);`);
 assert.ok(run("occupied.length===2&&occupied.every(slot=>slot.x>600)&&ink.join(' ').includes('MASU 135s [B] TOW IRI 155s [B] TOW')"));
 run(`swapPilotKey('KeyB','KeyG');ink.length=0;drawBridgeAir(960,540,g,visible,[])`);
 assert.ok(run("ink.join(' ').includes('[G] TOW')"));
 run(`ink.length=0;collect();tow(.5);drawBridgeAir(960,540,g,null,occupied)`);
 assert.ok(run("ink.filter(line=>line.includes('TOW ')).length===2"));
 run(`ink.length=0;tow(1);drawBridgeAir(960,540,g,null,occupied)`);
 assert.equal(run('ink.length'),0);
});

test('Retreat drops pending guard instructions while retaining a saved recording and actual crew losses',()=>{
 const run=bridge();
 run(`const s=expeditionState(),r=s.heartwaterFlight;
 Object.assign(r,{first:true,weapons:true,six:true,calls:['yardGuardOne','yardGuardTwo','yardGuardThree','yardWingOne','yardSix'],
   orderRecording:{key:'yardGuardOne',remaining:2}});
 updateYardFlight(.01)`);
 assert.equal(run("r.calls.slice(0,3).join(',')"),'yardGuardOne,yardWingOne,yardSix');
});

test('Four magnetic pads seat under the real Glasswing cargo bays and retract ahead of thrust',()=>{
 const run=bridge();
 run(`const h=yardShip('heron'),yard=laneRoutePort('Yukawa Shipyard'),s=expeditionState(),
   axes=V.basis(yard.yaw,yard.pitch,yard.roll),skin=shipMesh(h.model),b=V.basis(h.yaw,h.pitch,h.roll);
 function gaps(age){
  s.phase='release';s.age=age;
  const pads=[],ends=[];
  visitYardHardware(yard,{mesh(key,make,pos,size,rot){
   if(key==='yard-cradle-ram'){
    const face=mountToWorld([0,contactTree(make()).hi[1],0],pos,rot,size);
    const ray=orientedMeshContact(skin,h.pos,b,h.scale,V.add(face,[0,-1,0]),[0,1,0]);
    pads.push(ray?.distance-1);
   }
   if(key==='yard-pressure-bridge')ends.push(pos[0]+contactTree(make()).hi[0]*size-h.pos[0]);
  }},axes);
  return {pads,edge:Math.max(...ends)};
 }
 const start=gaps(0),partial=gaps(1.6),ready=gaps(yardBridgeTime);`);
 assert.ok(run('start.pads.length===4&&start.pads.every(d=>Math.abs(d)<1e-6)'));
 assert.ok(run('start.edge<contactTree(skin).lo[0]*h.scale&&start.edge>-9'));
 assert.ok(run('partial.pads.filter(d=>d>.1).length===2&&ready.pads.every(d=>d>6)'));
});

test('The release tracking shot keeps Glass Heron in sight through the crane line',()=>{
 const run=bridge();
 run(`const h=yardShip('heron'),yard=laneRoutePort('Yukawa Shipyard'),s=expeditionState(),cam=chaseCam(0),hidden=[];
 s.phase='release';
 for(let n=1;n<=115;n++){
  s.age=n/10;moveYardShip(h,.1);if(s.age<1.5)continue;
  const eye=heronCamera(cam).eye,delta=V.sub(h.pos,eye);
  if(berthSurface(yard,eye,V.unit(delta),V.len(delta)-9))hidden.push(n/10);
 }`);
 assert.deepEqual(Array.from(run('hidden')),[]);
});

test('Glass Heron lights the drives only after the cradle has opened',()=>{
 const run=bridge();
 run(`const h=yardShip('heron'),s=expeditionState(),heronMesh=shipMesh(43);
 s.phase='release';s.age=yardBridgeTime;moveYardShip(h,.1);`);
 assert.ok(run("h.thrust===0&&heronMesh.runningLights.length>=2&&heronMesh.wearFaces.length>0&&heronMesh.p.every(Number.isFinite)"));
 run('s.age+=1.4;moveYardShip(h,.1)');
 assert.ok(run("h.thrust>1"));
});

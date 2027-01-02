import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function fixture(){
 const {run}=game();
 run(`p.slot='free';arrive('Hamburg');const port=world.find(e=>e.kind==='hole'&&e.destination==='Frankfurt');
 function park(pos,nose,roll=0){
  flight.pos=pos.slice();flight.yaw=Math.atan2(nose[0],nose[2]);flight.pitch=Math.asin(clamp(nose[1],-1,1));
  flight.roll=roll;flight.controlBank=0;flight.direction=V.basis(flight.yaw,flight.pitch,roll);
  flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.cruise=false;flight.charge=0;
 }
 function flyToClearance(){let n=0;while(!transit&&n++<3000)updateFlight(.01);return n}`);
 return run;
}

test('the entrance measures the jump docking sphere at its rotated hardpoint, from either face',()=>{
 const run=fixture();
 assert.ok(run(`port.pitch=.93;port.roll=-.81;
  const basis=V.basis(port.yaw,port.pitch,port.roll),mount=holeDockMount(port),offset=V.sub(mount,port.pos);
  const xyz=basis.map(axis=>V.dot(axis,offset));
  const native=[.146,-.438,-28.1581].every((v,i)=>Math.abs(xyz[i]-v)<1e-9);
  const on=d=>V.sub(V.add(mount,V.mul(basis[2],d)),pilotHoleDockPoint([0,0,0]));
  native&&holeDockDatums.length===31&&holeDockArrivalRange===90&&holeDockSphereRadius===150&&!inInteractionRange(port,on(150.001))&&!inInteractionRange(port,on(-150.001))&&
   inInteractionRange(port,on(149.999))&&inInteractionRange(port,on(-149.999))`));
 assert.ok(run(`park(mount,basis[1],.72);const nose=flight.direction[2].slice();maneuver('dock',port);
  transit?.hole&&dist(flight.direction[2],nose)<1e-10&&dist(flight.pos,mount)<1e-10`));
});

test('the helm turns in place outside its strict twenty-degree thrust cone and accepts an inside pilot facing away',()=>{
 for(const angle of [19.99,20.01,180]){
  const run=fixture();
  const speed=run(`const mount=holeDockMount(port),angle=${angle}*Math.PI/180;
   park(V.add(mount,[0,0,-180]),[Math.sin(angle),0,Math.cos(angle)]);
   maneuver('dock',port);updateFlight(.01);V.len(flight.vel)`);
  if(angle<20)assert.ok(speed>0);else assert.equal(speed,0);
  assert.ok(run('flyToClearance()<3000&&dist(pilotHoleDockPoint(flight.pos),mount)<150'));
 }
 const run=fixture();
 assert.ok(run(`park(V.add(holeDockMount(port),[0,0,-125]),[0,0,-1]);interact(port);!!transit`));
});

test('an aborted request and a resumed approach steer to the correct member of a double passage',()=>{
 const run=fixture();
 assert.ok(run(`const second=world.filter(e=>e.kind==='hole'&&e.destination==='Frankfurt')[1],name=second.name;
  const mount=holeDockMount(second),retreatAxis=V.unit([.7,-.6,.1]);park(V.add(mount,V.mul(retreatAxis,720)),retreatAxis,.93);
  maneuver('dock',second);for(let k=0;k<20;k++)updateFlight(.02);
  manualFlight();save();const cancelled=!p.loc.holeApproach&&!transit;
  interact(second);for(let k=0;k<65;k++)updateFlight(.02);const oldPos=flight.pos.slice(),oldVel=flight.vel.slice();
  save();startPilot('free');const fresh=getE(flight.auto);
  cancelled&&fresh?.name===name&&flight.autoMode==='use'&&dist(flight.pos,oldPos)===0&&dist(flight.vel,oldVel)===0&&
  dist(navigationPoint(fresh),mount)===0&&flyToClearance()<3000&&transit?.e===fresh`,180000));
});

test('a legacy airborne survey and a mission-specific crossing keep their established entrance',()=>{
 const run=fixture();
 assert.ok(run(`const edge=V.add(port.pos,[0,0,fieldRange(port)-1]);
  delete p.jumpHoleSurveys.Hamburg;const old=inInteractionRange(port,edge);
  p.jumpHoleSurveys.Hamburg=true;p.mission={source:'story',index:1,step:0};old&&inInteractionRange(port,edge)`));
});

test('all fitted hulls carry their own docking datum through a banked approach',()=>{
 const run=fixture();
 assert.ok(run(`const mount=holeDockMount(port);park(mount,V.unit([.25,-.8,.12]),1.08);
  const checked=U.ships.map((s,i)=>{
   p.ship=i;const worldOffset=pilotHoleDockPoint([0,0,0]),axis=V.unit(worldOffset);
   const inside=V.sub(V.add(mount,V.mul(axis,-149.99)),worldOffset);
   const outside=V.sub(V.add(mount,V.mul(axis,150.01)),worldOffset);
   return dist(inside,mount)>150&&insideHoleDock(port,inside)&&dist(outside,mount)<150&&!insideHoleDock(port,outside);
  });checked.length===59&&checked.every(Boolean)`));
});

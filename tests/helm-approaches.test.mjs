import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function course(){
 const run=game();
 run(`world=[];hazardZones=[];spawnClock=1e8;
 // Only prescribe the leader's trajectory. Use the live controls, drive,
 // collision surfaces, instruments and transit controller.
 updateLocalWorld=()=>{};
 function start(pos,yaw=0,speed=0){
  Object.assign(flight,newFlight(),{pos,yaw,direction:V.basis(yaw),speed,vel:V.mul(V.basis(yaw)[2],speed),throttle:0});
  delete flight.relayApproach;hits=0;
 }
 const impact=resolveHullImpact;
 let hits=0;resolveHullImpact=(...args)=>{hits++;return impact(...args)};
 function fly(dt=.05){simTime+=dt;updateFlight(dt)}
 function approach(target){
  focusId=target.id;keyFlight('F2',{});
  for(let i=0;i<720&&flight.auto&&!transit;i++)fly();
  return !flight.auto&&!transit&&focusId===target.id&&!hits&&flight.speed<8;
 }`);
 return run;
}

for(const key of ['F2','F4']){
 test(key+' holds the rotating slot through left and right turns, then settles after braking',()=>{
  const run=course();
  run(`const lead=add('traffic','Lead',[0,0,0],{r:12,model:0,faction:'Zoners',vel:[0,0,65]});
   const offset='${key}'==='F4'?[-36,0,-54]:[-34,0,-Math.max(65,vesselReach(lead)+56)];
   const axes=()=>V.basis(lead.yaw,lead.pitch,lead.roll);
   const seat=()=>mountToWorld(offset,lead.pos,axes(),1);
   function arc(rate,hz){
    world=[lead];lead.yaw=0;lead.pos=[0,0,0];lead.vel=[0,0,65];
    start(seat(),0,65);focusId=lead.id;keyFlight('${key}',{});
    let error=0,parallel=1,nearest=Infinity;
    for(let i=0;i<hz*12;i++){
     lead.vel=V.mul(axes()[2],65);
     if(i>hz*6){
      error=Math.max(error,dist(flight.pos,seat()));
      parallel=Math.min(parallel,V.dot(flight.direction[2],axes()[2]));
     }
     nearest=Math.min(nearest,dist(flight.pos,lead.pos));
     fly(1/hz);lead.pos=V.add(lead.pos,V.mul(lead.vel,1/hz));lead.yaw=normAngle(lead.yaw+rate/hz);
    }
    lead.vel=[0,0,0];for(let i=0;i<hz*8;i++)fly(1/hz);
    return {error,parallel,nearest,rest:dist(flight.pos,seat()),held:flight.auto===lead.id};
   }`);
  for(const [rate,hz] of [[.55,20],[-.35,60]]){
   const r=run(`arc(${rate},${hz})`);
   assert.ok(r.held&&r.nearest>45&&r.error<4&&r.parallel>.99&&r.rest<1,JSON.stringify(r));
  }
 });
}

test('Go To lines up on the entry side and Dock keeps the exit bank in both directions',()=>{
 const run=course();
 run(`const a=add('lane','North',[0,0,0],{scale:16,r:42,roll:.68});
  const b=add('lane','South',[0,0,2400],{scale:16,r:42,roll:-.4});
  a.mate=b.id;b.mate=a.id;
  function cross(entry,exit,x,z){
   start(V.add(entry.pos,[x,0,z]),Math.atan2(-x,-z));
   const axis=V.unit(V.sub(exit.pos,entry.pos));
   const aligned=ring=>V.dot(flight.direction[2],axis)>.999&&V.dot(flight.direction[1],V.basis(0,0,ring.roll)[1])>.995;
   if(!approach(entry)||!aligned(entry)||!inInteractionRange(entry,flight.pos))return false;
   const rel=V.sub(flight.pos,entry.pos);
   if(V.dot(rel,axis)>0||V.len(V.cross(rel,axis))>5)return false;
   keyFlight('F3',{});
   for(let i=0;i<500&&(flight.auto||transit);i++)fly();
   return !hits&&!transit&&aligned(exit)&&dist(flight.pos,V.add(exit.pos,V.mul(axis,95)))<.01;
  }`);
 for(const args of ['a,b,0,470','a,b,580,-110','b,a,440,-200','a,b,5,-15'])
  assert.ok(run('cross('+args+')'),args);
});

test('Go To reaches a usable gate mount and the correct twin-lane socket without initiating travel',()=>{
 for(const system of ['Hamburg','Texas']){
  const run=course();
  run(`arrive('${system}');const gate=world.find(e=>p.system==='Hamburg'?e.kind==='gate'&&e.destination==='New Berlin':e.texasRing===1);
   const b=V.basis(gate.yaw,gate.pitch,gate.roll);
   function align(local){
    start(mountToWorld(local,gate.pos,b,1));
    const axis=gate.texasRing?V.unit(V.sub(getE(gate.mate).pos,gate.pos)):V.mul(b[2],-Math.sign(local[2]));
    return approach(gate)&&inInteractionRange(gate,flight.pos)&&V.dot(flight.direction[2],axis)>.999&&V.dot(flight.direction[1],b[1])>.995;
   }`);
  for(const pos of system==='Texas'?[[10,-610,0],[300,640,560]]:[[760,12,-75],[520,200,100]])
   assert.ok(run('align(['+pos+'])'),system+' '+pos);
 }
});

test('a course change at cruise clears the hangar on the old heading before resuming thrust',()=>{
 const run=course();
 run(`const port=add('station','Dock',[0,0,0],{r:96,scale:65,model:0});
  const fix=add('waypoint','Beacon',[1800,0,0],{r:6});
  function pass(x,z,hz){
   start([0,0,0],0,565);port.pos=[x,0,z];
   maneuver('goto',fix);
   for(let i=0;i<hz*30&&flight.auto;i++)fly(1/hz);
   return !hits&&!flight.auto&&dist(flight.pos,fix.pos)<85;
  }`);
 for(const args of ['0,290,20','60,290,20','105,380,20','-60,290,60','60,290,60'])
  assert.ok(run('pass('+args+')'),args+' impacts '+run('hits'));
});

test('braking between two rocks keeps the escape path over the entire cluster',()=>{
 const run=course();
 run(`const fix=add('waypoint','Beacon',[0,0,2500],{r:6});
  const field=[[-14,-11,485,130],[70,78,367,56],[16,-62,397,72],[-36,5,875,128],[-102,38,395,109]]
   .map(([x,y,z,r])=>add('rock','Stone',[x,y,z],{r,scale:r,model:0}));
  function cross(hz){
   start([0,0,0],0,565);maneuver('goto',fix);flight.cruise=true;
   let gap=Infinity;
   for(let i=0;i<30*hz&&flight.auto;i++){
    const from=flight.pos;fly(1/hz);
    for(const e of field)gap=Math.min(gap,segmentGap(from,flight.pos,e.pos)-e.r);
   }
   return {gap,hits,arrived:!flight.auto&&dist(flight.pos,fix.pos)<85};
  }`);
 for(const hz of [20,60,120]){
  const result=run(`cross(${hz})`);
  assert.ok(result.arrived&&!result.hits&&result.gap>20,JSON.stringify(result));
 }
});
